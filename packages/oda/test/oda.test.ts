import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu } from "@yol/protokol";
import { kelimeTemizle, KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, {
    anonsMs: 10,
    kartMs: 400,
    ipucuMs: 400,
    oyMs: 400,
    tahminMs: 400,
    acilisMs: 10,
    siraMs: 400,
    hakemMs: 400,
    mirildanMs: 60,
    sarkiAcilisMs: 10,
    botGecikmeMs: 4,
  });
  yoneticiler.push(y);
  return y;
}
afterEach(() => {
  for (const y of yoneticiler.splice(0)) y.kapat();
});

const bekle = () => new Promise((c) => setTimeout(c, 0));

describe("kimlik ve kod", () => {
  it("kimlik onaltılık ve tekil", () => {
    const a = rastgeleKimlik();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(rastgeleKimlik()).not.toBe(a);
  });

  it("oda kodu 4 harf, alfabeden ve var olanlarla çakışmaz", () => {
    const kullanilan = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const kod = odaKoduUret((k) => kullanilan.has(k));
      expect(kod).toHaveLength(4);
      for (const h of kod) expect(KOD_ALFABESI).toContain(h);
      expect(kullanilan.has(kod)).toBe(false);
      kullanilan.add(kod);
    }
  });

  it("kaba adları reddeder", () => {
    expect(kufurluMu("salak")).toBe(true);
    expect(kufurluMu("Ayşe")).toBe(false);
  });
});

describe("metin köprüsü (telefondaki sunucunun WebSocket mesajları)", () => {
  it("yanıtı aynı ack numarasıyla, durumu olay olarak gönderir", async () => {
    const giden: unknown[] = [];
    const kopru = metinKoprusu(yeniYonetici(), (m) => giden.push(JSON.parse(m)));
    kopru.mesaj(JSON.stringify({ ad: "oda:olustur", veri: { ad: "Ayşe", oyuncuId: "a".repeat(32) }, ack: 7 }));
    await bekle();
    const yanit = giden.find((m) => (m as { ack?: number }).ack === 7) as { veri: { tamam: boolean; kod?: string } };
    expect(yanit.veri.tamam).toBe(true);
    expect(yanit.veri.kod).toHaveLength(4);
    expect(giden.some((m) => (m as { ad?: string }).ad === "durum")).toBe(true);
  });

  it("bozuk ya da tanımsız mesajlar sunucuyu düşürmez", async () => {
    const giden: string[] = [];
    const kopru = metinKoprusu(yeniYonetici(), (m) => giden.push(m));
    kopru.mesaj("{bozuk");
    kopru.mesaj(JSON.stringify({ veri: 1 }));
    kopru.mesaj(JSON.stringify({ ad: "olmayan:olay", ack: 1 }));
    kopru.mesaj(JSON.stringify({ ad: "oda:katil", veri: { kod: 5 }, ack: 2 }));
    await bekle();
    const yanitlar = giden.map((m) => JSON.parse(m) as { ack?: number; veri?: { tamam: boolean } });
    expect(yanitlar.find((y) => y.ack === 2)?.veri?.tamam).toBe(false);
    kopru.kapandi();
  });

  it("bağlantı kopunca oyuncu bağlantısız görünür", async () => {
    const yonetici = yeniYonetici();
    const hostMesajlari: Array<{ ad?: string; veri?: { oyuncular?: Array<{ ad: string; bagli: boolean }> } }> = [];
    const host = metinKoprusu(yonetici, (m) => hostMesajlari.push(JSON.parse(m)));
    host.mesaj(JSON.stringify({ ad: "oda:olustur", veri: { ad: "Ayşe", oyuncuId: "a".repeat(32) }, ack: 1 }));
    await bekle();
    const kod = (hostMesajlari.find((m) => "ack" in m) as unknown as { veri: { kod: string } }).veri.kod;
    const misafir = metinKoprusu(yonetici, () => {});
    misafir.mesaj(JSON.stringify({ ad: "oda:katil", veri: { kod, ad: "Burak", oyuncuId: "b".repeat(32) }, ack: 1 }));
    await bekle();
    misafir.kapandi();
    await bekle();
    const son = hostMesajlari.filter((m) => m.ad === "durum").at(-1);
    expect(son?.veri?.oyuncular?.find((o) => o.ad === "Burak")?.bagli).toBe(false);
  });
});

/** Bir oyuncuyu taklit eden istemci: son durumu tutar, olay gönderir. */
function istemci(yonetici: OdaYoneticisi) {
  let son: OdaGorunumu | undefined;
  const bildirimler: string[] = [];
  const yanitlar = new Map<number, { tamam: boolean; kod?: string; hata?: string }>();
  let sayac = 0;
  const kopru = metinKoprusu(yonetici, (m) => {
    const x = JSON.parse(m) as { ad?: string; ack?: number; veri: never };
    if (x.ad === "durum") son = x.veri;
    else if (x.ad === "bildirim") bildirimler.push((x.veri as { metin: string }).metin);
    else if (typeof x.ack === "number") yanitlar.set(x.ack, x.veri);
  });
  return {
    get durum() {
      return son as OdaGorunumu;
    },
    bildirimler,
    gonder(ad: string, veri?: unknown) {
      const ack = ++sayac;
      kopru.mesaj(JSON.stringify({ ad, veri, ack }));
      return yanitlar.get(ack);
    },
  };
}

const bekleMs = (ms: number) => new Promise((c) => setTimeout(c, ms));
async function fazBekle(i: { durum: OdaGorunumu }, faz: string, enCokMs = 3000) {
  const bitis = Date.now() + enCokMs;
  while (i.durum?.faz !== faz) {
    if (Date.now() > bitis) throw new Error(`faz ${faz} gelmedi, şu an ${i.durum?.faz}`);
    await bekleMs(2);
  }
}

function odaKur(y: OdaYoneticisi, insan: number, bot: number) {
  const host = istemci(y);
  host.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
  const kod = host.durum.kod;
  const adlar = ["Burak", "Cem", "Deniz", "Ece", "Fırat"];
  const insanlar = [host];
  for (let i = 1; i < insan; i++) {
    const k = istemci(y);
    expect(k.gonder("oda:katil", { kod, ad: adlar[i - 1], oyuncuId: String.fromCharCode(97 + i).repeat(32) })?.tamam).toBe(true);
    insanlar.push(k);
  }
  for (let i = 0; i < bot; i++) host.gonder("oda:botEkle");
  return { host, insanlar };
}

describe("kelime temizliği", () => {
  it("boş ve ağır küfür reddedilir, boşluk toparlanır, uzunluk sınırlı", () => {
    expect(() => kelimeTemizle("   ")).toThrow();
    expect(() => kelimeTemizle("siktir")).toThrow();
    expect(kelimeTemizle("  Muavin   Ahmet ")).toBe("Muavin Ahmet");
    expect(kelimeTemizle("x".repeat(80)).length).toBeLessThanOrEqual(22);
  });
});

describe("Hain Kim", () => {
  it("3 insan + 2 bot ile 3 el oynanır; kelime yalnız köylülere gider", async () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 3, 2);
    host.gonder("oda:ayar", { mod: "hain", elSayisi: 3 });
    expect(insanlar[1]!.gonder("oyun:baslat")?.tamam).toBe(false);
    expect(host.gonder("oyun:baslat")?.tamam).toBe(true);
    expect(host.durum.faz).toBe("anons");
    expect(host.durum.hain).toBeUndefined();
    for (let el = 1; el <= 3; el++) {
      await fazBekle(host, "kart");
      expect(host.durum.el?.no).toBe(el);
      const roller = insanlar.map((k) => k.durum.hain!);
      for (const r of roller) {
        expect(r.sira).toHaveLength(5);
        expect(r.hainSayisi).toBe(1);
        if (r.rol === "hain") expect(r.kelime).toBeUndefined();
        else expect(typeof r.kelime).toBe("string");
      }
      const kelimeler = new Set(roller.filter((r) => r.rol === "koylu").map((r) => r.kelime));
      expect(kelimeler.size).toBeLessThanOrEqual(1);
      for (const k of insanlar) k.gonder("oyun:hazir");
      await fazBekle(host, "ipucu");
      for (const k of insanlar) k.gonder("oyun:hazir");
      await fazBekle(host, "oy");
      for (const k of insanlar) {
        const ben = k.durum.ben.id;
        expect(k.gonder("oyun:oy", { secim: ben })?.tamam).toBe(false);
        const hedef = k.durum.hain!.sira.find((x) => x !== ben)!;
        expect(k.gonder("oyun:oy", { secim: hedef })?.tamam).toBe(true);
      }
      const bitis = Date.now() + 3000;
      while (host.durum.faz !== "acilis") {
        if (Date.now() > bitis) throw new Error(`açılış gelmedi (${host.durum.faz})`);
        for (const k of insanlar) {
          const h = k.durum.hain;
          if (k.durum.faz === "tahmin" && h?.tahminEdiyor && !h.benimTahminim) k.gonder("oyun:tahmin", { kelime: h.tahminSecenekleri![0] });
        }
        await bekleMs(2);
      }
      const sonuc = host.durum.hain!.sonuclar![0]!;
      expect(sonuc.hainler).toHaveLength(1);
      expect(sonuc.kelime.length).toBeGreaterThan(0);
      expect(host.durum.elPuanlari).toBeDefined();
    }
    await fazBekle(host, "final");
    const final = host.durum.final!;
    expect(final.mod).toBe("hain");
    expect(final.siralama).toHaveLength(5);
    host.gonder("oyun:lobiyeDon");
    expect(host.durum.faz).toBe("lobi");
    expect(host.durum.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });

  it("grup kelimesi eklenir, silinir; kelime ekleyen kendi kelimesini görür", () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 2, 1);
    expect(insanlar[1]!.gonder("oda:kelime", { kelime: "Muavin Ahmet" })?.tamam).toBe(true);
    expect(insanlar[1]!.durum.benimKelimelerim).toEqual(["Muavin Ahmet"]);
    expect(host.durum.benimKelimelerim).toEqual([]);
    expect(host.durum.ozelKelimeSayisi).toBe(1);
    insanlar[1]!.gonder("oda:kelimeSil", { kelime: "Muavin Ahmet" });
    expect(host.durum.ozelKelimeSayisi).toBe(0);
  });

  it("10 kişilik iki masada her masanın kendi kelimesi ve haini olur", async () => {
    const y = yeniYonetici();
    const { host } = odaKur(y, 1, 9);
    host.gonder("oda:ayar", { grupSayisi: 2, elSayisi: 3 });
    host.gonder("oda:karistir");
    host.gonder("oyun:baslat");
    await fazBekle(host, "kart");
    host.gonder("oyun:gec");
    host.gonder("oyun:gec");
    await fazBekle(host, "oy");
    host.gonder("oyun:gec");
    const bitis = Date.now() + 3000;
    while (host.durum.faz !== "acilis") {
      if (Date.now() > bitis) throw new Error("açılış gelmedi");
      if (host.durum.faz === "tahmin") host.gonder("oyun:gec");
      await bekleMs(2);
    }
    const sonuclar = host.durum.hain!.sonuclar!;
    expect(sonuclar).toHaveLength(2);
    expect(sonuclar[0]!.kelime).not.toBe(sonuclar[1]!.kelime);
  });
});

describe("Şarkı Savaşı", () => {
  it("2 takım, 2 insan + 4 bot: kelime ve mırıldan elleri oynanır, takım sıralaması çıkar", async () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 2, 4);
    host.gonder("oda:ayar", { mod: "sarki", grupSayisi: 2, elSayisi: 3 });
    insanlar[1]!.gonder("oda:grup", { grup: 1 });
    host.gonder("oda:grup", { grup: 0 });
    expect(host.gonder("oyun:baslat")?.tamam).toBe(true);
    const gorulen = new Set<string>();
    const bitis = Date.now() + 8000;
    while (host.durum.faz !== "final") {
      if (Date.now() > bitis) throw new Error(`final gelmedi (${host.durum.faz})`);
      const d = host.durum;
      if (d.el) gorulen.add(d.el.tur);
      for (const k of insanlar) {
        const s = k.durum.sarki;
        if (!s) continue;
        if (k.durum.faz === "sira" && s.sira === k.durum.ben.grup) k.gonder("oyun:soyledik");
        if (k.durum.faz === "hakem" && s.hakemim && !s.hakemOyum) k.gonder("oyun:hakem", { oy: "evet" });
        if (k.durum.faz === "mirildan") {
          if (s.mirildanan === k.durum.ben.id) {
            expect(s.sarki).toBeDefined();
            k.gonder("oyun:bildi", { bildi: true });
          } else expect(s.sarki).toBeUndefined();
        }
      }
      await bekleMs(3);
    }
    expect(gorulen).toEqual(new Set(["kelime", "mirildan"]));
    const final = host.durum.final!;
    expect(final.mod).toBe("sarki");
    expect(final.takimSiralama).toHaveLength(2);
    expect(host.durum.takimPuanlari.some((p) => p > 0)).toBe(true);
  });
});

describe("oda kuralları", () => {
  it("oda sahibi fazları geçebilir, başkası geçemez", async () => {
    const y = yeniYonetici();
    const { host: a, insanlar } = odaKur(y, 2, 1);
    a.gonder("oyun:baslat");
    insanlar[1]!.gonder("oyun:gec");
    expect(a.durum.faz).toBe("anons");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("kart");
  });

  it("oyun sürerken gelen izler, eski oyuncu geri bağlanır", async () => {
    const y = yeniYonetici();
    const { host: a } = odaKur(y, 1, 2);
    a.gonder("oyun:baslat");
    a.gonder("oyun:gec");
    const yabanci = istemci(y);
    expect(yabanci.gonder("oda:katil", { kod: a.durum.kod, ad: "Zeki", oyuncuId: "z".repeat(32) })?.tamam).toBe(true);
    expect(yabanci.durum.hain?.rol).toBe("izleyici");
    const a2 = istemci(y);
    expect(a2.gonder("oda:katil", { kod: a.durum.kod, ad: "Ayşe", oyuncuId: "a".repeat(32) })?.tamam).toBe(true);
    expect(a2.durum.hain?.rol).not.toBe("izleyici");
  });
});
