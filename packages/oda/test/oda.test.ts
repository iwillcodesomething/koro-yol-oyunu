import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu } from "@yol/protokol";
import { cevapTemizle, KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, {
    tanismaMs: 400,
    soruMs: 400,
    acilisMs: 400,
    hamleSonMs: 10,
    anonsMs: 10,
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

describe("tanışma cevabı", () => {
  it("boşsa boş döner, küfür reddedilir, cümle içine girecek gibi düzeltilir", () => {
    expect(cevapTemizle("   ")).toBe("");
    expect(() => cevapTemizle("siktir")).toThrow();
    expect(cevapTemizle("  Nota   defteri. ")).toBe("nota defteri");
    expect(cevapTemizle("USB kablo")).toBe("USB kablo");
    expect(cevapTemizle("{x} şeker")).toBe("x şeker");
    expect(cevapTemizle("x".repeat(80)).length).toBeLessThanOrEqual(30);
  });
});

/** Açılışa kadar bekler; yıldız insansa hamlesini seçer. Sonra sonraki faza geçilir. */
async function durakOyna(insanlar: ReturnType<typeof istemci>[], secimYap: (k: ReturnType<typeof istemci>) => void) {
  const host = insanlar[0]!;
  await fazBekle(host, "soru");
  for (const k of insanlar) secimYap(k);
  const bitis = Date.now() + 3000;
  while (host.durum.faz === "soru") {
    if (Date.now() > bitis) throw new Error("açılış gelmedi");
    await bekleMs(2);
  }
}

describe("Yol Hikâyesi", () => {
  it("3 insan + 2 bot: tanışma, duraklar, kaptan, tahmin, hamle ve resimli hikâye", async () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 3, 2);
    host.gonder("oda:ayar", { mod: "hikaye", elSayisi: 4 });
    expect(insanlar[1]!.gonder("oyun:baslat")?.tamam).toBe(false);
    expect(host.gonder("oyun:baslat")?.tamam).toBe(true);
    expect(host.durum.faz).toBe("tanisma");
    expect(host.durum.hikaye!.tanisma!.soru.length).toBeGreaterThan(0);
    expect(host.gonder("oyun:cevap", { metin: "Kırmızı termos" })?.tamam).toBe(true);
    expect(host.durum.hikaye!.tanisma!.cevabim).toBe("kırmızı termos");
    insanlar[1]!.gonder("oyun:cevap", { metin: "" });
    insanlar[2]!.gonder("oyun:cevap", { metin: "nota defteri" });
    const turler: string[] = [];
    let kaptanGoruldu = false;
    for (let durak = 1; durak <= 4; durak++) {
      await fazBekle(host, "soru");
      const s0 = host.durum.hikaye!;
      expect(s0.durak?.no).toBe(durak);
      expect(s0.durak?.giris.length).toBeGreaterThan(0);
      if (durak === 1) expect(s0.soru?.tur).toBe("herkes");
      if (durak === 4) expect(s0.durak?.ikiKat).toBe(true);
      turler.push(s0.soru!.tur);
      await durakOyna(insanlar, (k) => {
        const s = k.durum.hikaye!.soru!;
        const ben = k.durum.ben.id;
        if (s.rolum === "oy") expect(s.adaylar).not.toContain(ben);
        if (s.rolum === "kaptan") {
          kaptanGoruldu = true;
          expect(s.adaylar).not.toContain(ben);
          expect(k.gonder("oyun:sec", { kisiler: [ben] })?.tamam).toBe(false);
        }
        const n = s.rolum === "kaptan" && s.tur === "sirala" ? 3 : 1;
        expect(k.gonder("oyun:sec", { kisiler: s.adaylar.slice(0, n) })?.tamam).toBe(true);
        expect(k.durum.hikaye!.soru!.secimim).toEqual(s.adaylar.slice(0, n));
      });
      await fazBekle(host, "acilis");
      const a = host.durum.hikaye!.acilis!;
      expect(a.satir).not.toMatch(/[{}]/);
      expect(a.satir).toContain(host.durum.oyuncular.find((o) => o.id === a.yildiz)!.ad);
      const yildiz = insanlar.find((k) => k.durum.ben.id === a.yildiz);
      for (const k of insanlar) if (k !== yildiz) expect(k.durum.hikaye!.acilis!.secenekler).toBeUndefined();
      if (yildiz) {
        const sec = yildiz.durum.hikaye!.acilis!.secenekler!;
        expect(sec).toHaveLength(2);
        const o = sec[0]!;
        const kisi = o.kisi ? yildiz.durum.oyuncular.find((x) => x.id !== a.yildiz)!.id : undefined;
        expect(yildiz.gonder("oyun:hamle", { no: o.no, kisi })?.tamam).toBe(true);
      }
      const bitis = Date.now() + 3000;
      while (!host.durum.hikaye?.acilis?.hamle && host.durum.faz === "acilis") {
        if (Date.now() > bitis) throw new Error("hamle gelmedi");
        await bekleMs(2);
      }
      if (host.durum.faz === "acilis") expect(host.durum.hikaye!.acilis!.hamle!.satir).not.toMatch(/[{}]/);
    }
    expect(kaptanGoruldu).toBe(true);
    expect(turler[0]).toBe("herkes");
    await fazBekle(host, "final");
    const final = host.durum.final!;
    expect(final.mod).toBe("hikaye");
    expect(final.siralama).toHaveLength(5);
    expect(final.hikaye?.sayfalar).toHaveLength(4);
    expect(final.hikaye!.sayfalar.every((p) => p.satirlar.length === 3 && p.satirlar.every((x) => !/[{}]/.test(x)))).toBe(true);
    expect(final.oduller.length).toBeGreaterThan(0);
    expect(host.durum.oyuncular.some((o) => o.puan > 0)).toBe(true);
    host.gonder("oyun:lobiyeDon");
    expect(host.durum.faz).toBe("lobi");
    expect(host.durum.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });

  it("13 kişi iki otobüse bölünür; her otobüs kendi hikâyesini yazar", async () => {
    const y = yeniYonetici();
    const { host } = odaKur(y, 1, 12);
    host.gonder("oda:ayar", { elSayisi: 4 });
    host.gonder("oyun:baslat");
    expect(host.durum.ayarlar.grupSayisi).toBe(2);
    const bitis = Date.now() + 8000;
    while (host.durum.faz !== "final") {
      if (Date.now() > bitis) throw new Error(`final gelmedi (${host.durum.faz})`);
      host.gonder("oyun:gec");
      await bekleMs(3);
    }
    expect(host.durum.final!.takimSiralama).toHaveLength(2);
    expect(host.durum.final!.hikaye!.sayfalar).toHaveLength(4);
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
    expect(a.durum.faz).toBe("soru");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("acilis");
    a.gonder("oyun:gec");
    expect(a.durum.hikaye!.acilis!.hamle).toBeDefined();
  });

  it("oyun sürerken gelen bir otobüse biner ve sonraki duraktan oynar", async () => {
    const y = yeniYonetici();
    const { host: a } = odaKur(y, 1, 3);
    a.gonder("oyun:baslat");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("soru");
    const yabanci = istemci(y);
    expect(yabanci.gonder("oda:katil", { kod: a.durum.kod, ad: "Zeki", oyuncuId: "z".repeat(32) })?.tamam).toBe(true);
    expect(yabanci.durum.hikaye?.soru?.rolum).toBe("izle");
    a.gonder("oyun:gec");
    a.gonder("oyun:gec");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("soru");
    expect(yabanci.durum.hikaye?.soru?.rolum).not.toBe("izle");
    const a2 = istemci(y);
    expect(a2.gonder("oda:katil", { kod: a.durum.kod, ad: "Ayşe", oyuncuId: "a".repeat(32) })?.tamam).toBe(true);
    expect(a2.durum.ben.host).toBe(true);
  });
});
