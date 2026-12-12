import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu } from "@yol/protokol";
import { kelimeTemizle, KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, {
    tanismaMs: 400,
    anonsMs: 10,
    hamleMs: 400,
    pazarlikEkMs: 0,
    acilisMs: 10,
    kursuMs: 400,
    kararMs: 10,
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

describe("Yol Hikâyesi", () => {
  it("3 insan + 2 bot: tanışma, bölümler, kürsü ve final; görev yalnız sahibine gider", async () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 3, 2);
    host.gonder("oda:ayar", { mod: "hikaye", elSayisi: 3 });
    expect(insanlar[1]!.gonder("oyun:baslat")?.tamam).toBe(false);
    expect(host.gonder("oyun:baslat")?.tamam).toBe(true);
    expect(host.durum.faz).toBe("tanisma");
    const h0 = host.durum.hikaye!;
    expect(h0.karakter?.rol.length).toBeGreaterThan(0);
    expect(h0.hedef?.length).toBeGreaterThan(0);
    expect(host.durum.oyuncular.every((o) => typeof o.rol === "string")).toBe(true);
    expect(new Set(host.durum.oyuncular.map((o) => o.rol)).size).toBe(5);
    for (const k of insanlar) k.gonder("oyun:hazir");
    await fazBekle(host, "anons");
    let kursuGoruldu = false;
    for (let bolum = 1; bolum <= 3; bolum++) {
      await fazBekle(host, "hamle");
      const h = host.durum.hikaye!;
      expect(h.bolum).toBe(bolum);
      expect(h.sahne?.olay.length).toBeGreaterThan(0);
      expect(h.tersKose?.baslik.length).toBeGreaterThan(0);
      if (bolum === 1) expect(h.tersKose?.id).toBe("pazarlik");
      if (bolum === 3) expect(host.durum.el?.ikiKat).toBe(true);
      for (const [i, k] of insanlar.entries()) {
        const ben = k.durum.ben.id;
        expect(k.gonder("oyun:hamle", { hedef: ben, hamle: "iyilik" })?.tamam).toBe(false);
        const hedef = k.durum.hikaye!.kura ?? k.durum.oyuncular.find((o) => o.id !== ben)!.id;
        // İlk insan herkese kazık atar ki kürsü kurulsun.
        expect(k.gonder("oyun:hamle", { hedef, hamle: i === 0 ? "kazik" : "iyilik" })?.tamam).toBe(true);
        expect(k.durum.hikaye!.benimHamlem?.hedef).toBe(hedef);
      }
      const bitis = Date.now() + 3000;
      while (host.durum.faz === "hamle") {
        if (Date.now() > bitis) throw new Error("açılış gelmedi");
        await bekleMs(2);
      }
      if (host.durum.faz === "acilis") {
        expect(host.durum.hikaye!.satirlar!.length).toBeGreaterThan(0);
        expect(host.durum.hikaye!.satirlar!.every((x) => !/[{}]/.test(x.metin))).toBe(true);
        expect(host.durum.elPuanlari).toBeDefined();
      }
      while (host.durum.faz !== "anons" && host.durum.faz !== "final") {
        if (Date.now() > bitis + 3000) throw new Error(`sonraki bölüm gelmedi (${host.durum.faz})`);
        if (host.durum.faz === "kursu" && host.durum.hikaye?.kursu && !host.durum.hikaye.kursu.sonuc) {
          kursuGoruldu = true;
          const ku = host.durum.hikaye.kursu;
          for (const k of insanlar) if (k.durum.ben.id !== ku.sanik) k.gonder("oyun:kursu", { oy: "inandik" });
          host.gonder("oyun:gec");
        }
        await bekleMs(2);
      }
    }
    expect(kursuGoruldu).toBe(true);
    await fazBekle(host, "final");
    const final = host.durum.final!;
    expect(final.mod).toBe("hikaye");
    expect(final.siralama).toHaveLength(5);
    expect(final.gorevler).toHaveLength(5);
    expect(final.manset?.length).toBeGreaterThan(0);
    expect(final.ozet?.length).toBe(3);
    expect(final.oduller.length).toBeGreaterThan(0);
    host.gonder("oyun:lobiyeDon");
    expect(host.durum.faz).toBe("lobi");
    expect(host.durum.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });

  it("grubun isimleri eklenir, silinir; ekleyen kendi kelimesini görür", () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 2, 1);
    expect(insanlar[1]!.gonder("oda:kelime", { kelime: "Muavin Ahmet" })?.tamam).toBe(true);
    expect(insanlar[1]!.durum.benimKelimelerim).toEqual(["Muavin Ahmet"]);
    expect(host.durum.benimKelimelerim).toEqual([]);
    expect(host.durum.ozelKelimeSayisi).toBe(1);
    insanlar[1]!.gonder("oda:kelimeSil", { kelime: "Muavin Ahmet" });
    expect(host.durum.ozelKelimeSayisi).toBe(0);
  });

  it("takımlı hikâyede araya mırıldan molası girer, takım sıralaması çıkar", async () => {
    const y = yeniYonetici();
    const { host } = odaKur(y, 1, 7);
    host.gonder("oda:ayar", { grupSayisi: 2, elSayisi: 3 });
    host.gonder("oda:karistir");
    host.gonder("oyun:baslat");
    const turler = new Set<string>();
    const bitis = Date.now() + 8000;
    while (host.durum.faz !== "final") {
      if (Date.now() > bitis) throw new Error(`final gelmedi (${host.durum.faz})`);
      if (host.durum.el) turler.add(host.durum.el.tur);
      if (host.durum.faz !== "anons") host.gonder("oyun:gec");
      await bekleMs(3);
    }
    expect(turler).toEqual(new Set(["hikaye", "mirildan"]));
    expect(host.durum.final!.takimSiralama).toHaveLength(2);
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
    expect(a.durum.faz).toBe("tanisma");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("anons");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("hamle");
  });

  it("oyun sürerken gelen unvan alıp oyuna girer, eski oyuncu unvanıyla geri bağlanır", async () => {
    const y = yeniYonetici();
    const { host: a } = odaKur(y, 1, 2);
    a.gonder("oyun:baslat");
    const rol = a.durum.hikaye!.karakter!.rol;
    a.gonder("oyun:gec");
    const yabanci = istemci(y);
    expect(yabanci.gonder("oda:katil", { kod: a.durum.kod, ad: "Zeki", oyuncuId: "z".repeat(32) })?.tamam).toBe(true);
    expect(yabanci.durum.hikaye?.karakter?.rol.length).toBeGreaterThan(0);
    expect(yabanci.durum.hikaye?.hedef?.length).toBeGreaterThan(0);
    const a2 = istemci(y);
    expect(a2.gonder("oda:katil", { kod: a.durum.kod, ad: "Ayşe", oyuncuId: "a".repeat(32) })?.tamam).toBe(true);
    expect(a2.durum.hikaye?.karakter?.rol).toBe(rol);
  });
});
