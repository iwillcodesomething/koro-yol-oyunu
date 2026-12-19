import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu } from "@yol/protokol";
import { KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, {
    secimMs: 400,
    sonucMs: 10,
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

describe("Yol Hikâyesi", () => {
  it("3 insan + 2 bot: grup, kahraman ve kim kararlarıyla dallanan hikâye, son ve ödüller", async () => {
    const y = yeniYonetici();
    const { host, insanlar } = odaKur(y, 3, 2);
    host.gonder("oda:ayar", { mod: "hikaye", elSayisi: 8 });
    expect(host.durum.olasilik).toMatch(/\d/);
    expect(insanlar[1]!.gonder("oyun:baslat")?.tamam).toBe(false);
    expect(host.gonder("oyun:baslat")?.tamam).toBe(true);
    const turler = new Set<string>();
    const yerler = new Set<string>();
    for (let no = 1; no <= 8; no++) {
      await fazBekle(host, "secim");
      const h = host.durum.hikaye!;
      expect(h.sahne?.no).toBe(no);
      expect(h.sahne!.anlatim).not.toMatch(/[{}]/);
      expect(h.sahne!.soru).not.toMatch(/[{}]/);
      if (no === 8) expect(h.sahne?.ikiKat).toBe(true);
      turler.add(h.sahne!.tur);
      yerler.add(h.sahne!.yer);
      for (const k of insanlar) {
        const s = k.durum.hikaye!.secim!;
        const sahne = k.durum.hikaye!.sahne!;
        if (sahne.tur === "kahraman") expect(s.rolum).toBe(k.durum.ben.id === sahne.kahraman ? "kahraman" : "tahmin");
        else expect(s.rolum).toBe("oy");
        const secim = sahne.tur === "kim" ? s.adaylar![0]! : "0";
        expect(k.gonder("oyun:sec", { secim: "99" })?.tamam).toBe(false);
        if (k.durum.faz !== "secim") continue;
        expect(k.gonder("oyun:sec", { secim })?.tamam).toBe(true);
        if (k.durum.faz === "secim") expect(k.durum.hikaye!.secim!.secimim).toBe(secim);
      }
      await fazBekle(host, "sonuc");
      const r = host.durum.hikaye!.sonuc!;
      expect(r.satir).not.toMatch(/[{}]/);
      expect(r.satir.length).toBeGreaterThan(10);
      if (r.tur === "kim") {
        expect(r.kisi).toBeDefined();
        expect(r.kahraman).toBe(r.kisi);
        expect(r.satir).toContain(host.durum.oyuncular.find((o) => o.id === r.kisi)!.ad);
      } else expect(r.secenekler![r.secilen]).toBeDefined();
    }
    expect(turler.size).toBeGreaterThanOrEqual(2);
    expect(yerler.size).toBeGreaterThanOrEqual(6);
    await fazBekle(host, "final");
    const final = host.durum.final!;
    expect(final.mod).toBe("hikaye");
    expect(final.siralama).toHaveLength(5);
    // Doruktaki kararın devamı varsa bir "bis" sahnesi eklenir.
    expect([8, 9]).toContain(final.hikaye?.sayfalar.length);
    expect(final.hikaye!.sayfalar.every((p) => p.satirlar.length === 2 && p.satirlar.every((x) => !/[{}]/.test(x)) && p.karar)).toBe(true);
    expect(final.hikaye!.son.satirlar.every((x) => !/[{}]/.test(x))).toBe(true);
    expect(final.oduller.length).toBeGreaterThan(0);
    expect(host.durum.oyuncular.some((o) => o.puan > 0)).toBe(true);
    host.gonder("oyun:lobiyeDon");
    expect(host.durum.faz).toBe("lobi");
    expect(host.durum.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });

  it("40 kişi tek hikâyede oynar; kimde 6 aday, adı az geçenler öne çıkar", async () => {
    const y = yeniYonetici();
    const { host } = odaKur(y, 1, 39);
    host.gonder("oda:ayar", { elSayisi: 12 });
    expect(host.durum.oyuncular).toHaveLength(40);
    host.gonder("oyun:baslat");
    expect(host.durum.ayarlar.grupSayisi).toBe(1);
    const bitis = Date.now() + 8000;
    while (host.durum.faz !== "final") {
      if (Date.now() > bitis) throw new Error(`final gelmedi (${host.durum.faz})`);
      const s = host.durum.hikaye?.secim;
      if (host.durum.faz === "secim" && s?.adaylar) expect(s.adaylar).toHaveLength(6);
      if (host.durum.faz === "secim") {
        expect(s?.toplam).toBe(40);
        // Herkes seçsin: oda kendiliğinden sonuca geçer.
        if (s?.secimim === undefined) host.gonder("oyun:sec", { secim: s?.adaylar?.[0] ?? "0" });
      } else host.gonder("oyun:gec");
      await bekleMs(3);
    }
    const sayfalar = host.durum.final!.hikaye!.sayfalar;
    expect([12, 13]).toContain(sayfalar.length);
    const metin = sayfalar.flatMap((p) => p.satirlar).join(" ");
    const gecen = host.durum.oyuncular.filter((o) => metin.includes(o.ad)).length;
    expect(gecen).toBeGreaterThanOrEqual(12);
    expect(host.durum.final!.takimSiralama).toHaveLength(0);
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
    expect(a.durum.faz).toBe("secim");
    insanlar[1]!.gonder("oyun:gec");
    expect(a.durum.faz).toBe("secim");
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("sonuc");
    expect(a.durum.hikaye!.sonuc!.satir.length).toBeGreaterThan(0);
    a.gonder("oyun:gec");
    expect(a.durum.faz).toBe("secim");
    expect(a.durum.hikaye!.sahne!.no).toBe(2);
  });

  it("oyun sürerken gelen o anki karara katılır", async () => {
    const y = yeniYonetici();
    const { host: a } = odaKur(y, 1, 3);
    a.gonder("oyun:baslat");
    expect(a.durum.faz).toBe("secim");
    const yabanci = istemci(y);
    expect(yabanci.gonder("oda:katil", { kod: a.durum.kod, ad: "Zeki", oyuncuId: "z".repeat(32) })?.tamam).toBe(true);
    expect(yabanci.durum.hikaye?.secim?.rolum).not.toBe("izle");
    const a2 = istemci(y);
    expect(a2.gonder("oda:katil", { kod: a.durum.kod, ad: "Ayşe", oyuncuId: "a".repeat(32) })?.tamam).toBe(true);
    expect(a2.durum.ben.host).toBe(true);
  });
});
