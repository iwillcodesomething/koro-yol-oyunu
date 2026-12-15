import { icerikYukle } from "@yol/motor/node";
import { rastgeleCevaplar, Rng } from "@yol/motor";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu, Yanit } from "@yol/protokol";
import { Defter, type DefterKaydi, metinKoprusu, OdaYoneticisi } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
afterEach(() => {
  for (const y of yoneticiler.splice(0)) y.kapat();
});

function yeniYonetici(defter?: Defter) {
  const y = new OdaYoneticisi(icerik, { secimMs: 400, sonucMs: 10, anonsMs: 10, botGecikmeMs: 4 }, defter);
  yoneticiler.push(y);
  return y;
}

function istemci(yonetici: OdaYoneticisi) {
  let son: OdaGorunumu | undefined;
  const yanitlar = new Map<number, Yanit>();
  let sayac = 0;
  const kopru = metinKoprusu(yonetici, (m) => {
    const x = JSON.parse(m) as { ad?: string; ack?: number; veri: never };
    if (x.ad === "durum") son = x.veri;
    else if (typeof x.ack === "number") yanitlar.set(x.ack, x.veri);
  });
  return {
    get durum() {
      return son as OdaGorunumu;
    },
    gonder(ad: string, veri?: unknown) {
      const ack = ++sayac;
      kopru.mesaj(JSON.stringify({ ad, veri, ack }));
      return yanitlar.get(ack);
    },
  };
}

const bekleMs = (ms: number) => new Promise((c) => setTimeout(c, ms));

describe("gönderme defteri", () => {
  it("yazar, adı geçen ve oda sahibi siler; başkası silemez; kayıtlar depoda kalır", () => {
    let depo: unknown = [];
    const d = new Defter({ oku: () => depo, yaz: (k) => (depo = JSON.parse(JSON.stringify(k)) as DefterKaydi[]) });
    const k = d.ekle("y1", "Burak", { tur: "huy", metin: "Faruk, Ada'nın her mesajına emoji yapıştırır" });
    expect(d.hakkinda(k, "Ada")).toBe(true);
    expect(d.hakkinda(k, "Faruk")).toBe(true);
    expect(d.hakkinda(k, "Adem")).toBe(false);
    expect(() => d.ekle("y1", "Burak", { tur: "huy", metin: "faruk, ada'nın her mesajına emoji yapıştırır" })).toThrow();
    expect(() => d.ekle("y1", "Burak", { tur: "lakap", metin: "Emoji Bakanı" })).toThrow();
    expect(() => d.sil(k.id, { id: "y9", ad: "Cem", host: false })).toThrow();
    expect(new Defter({ oku: () => depo, yaz: () => {} }).sayi).toBe(1);
    d.sil(k.id, { id: "y9", ad: "Ada", host: false });
    expect(d.sayi).toBe(0);
    const k2 = d.ekle("y1", "Burak", { tur: "soz", metin: "Hadi kızılcık tınlatalım", kisi: "Şef" });
    d.sil(k2.id, { id: "y9", ad: "Cem", host: true });
    expect(d.sayi).toBe(0);
  });

  it("bozuk depo defteri boş başlatır", () => {
    expect(new Defter({ oku: () => "bozuk", yaz: () => {} }).sayi).toBe(0);
    expect(
      new Defter({
        oku: () => {
          throw new Error("x");
        },
        yaz: () => {},
      }).sayi,
    ).toBe(0);
  });

  it("lobide herkes kendi yazdığını ve kendisi hakkındakini görür; bütün liste yalnız oda sahibine", () => {
    const y = yeniYonetici(new Defter());
    const a = istemci(y);
    a.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
    const b = istemci(y);
    b.gonder("oda:katil", { kod: a.durum.kod, ad: "Faruk", oyuncuId: "b".repeat(32) });
    const c = istemci(y);
    c.gonder("oda:katil", { kod: a.durum.kod, ad: "Cem", oyuncuId: "c".repeat(32) });
    expect(c.gonder("defter:ekle", { tur: "huy", metin: "Faruk her mesaja emoji yapıştırır" })?.tamam).toBe(true);
    expect(c.gonder("defter:ekle", { tur: "lakap", metin: "Salak", kisi: "Faruk" })?.tamam).toBe(false);
    expect(b.durum.defter?.toplam).toBe(1);
    expect(b.durum.defter?.ogeler[0]?.hakkimda).toBe(true);
    expect(c.durum.defter?.ogeler[0]?.benim).toBe(true);
    expect(a.durum.defter?.ogeler).toHaveLength(0);
    expect(c.gonder("defter:liste")?.tamam).toBe(false);
    const liste = a.gonder("defter:liste");
    expect(liste?.ogeler).toHaveLength(1);
    expect(b.gonder("defter:sil", { id: liste!.ogeler![0]!.id })?.tamam).toBe(true);
    expect(a.durum.defter?.toplam).toBe(0);
  });
});

describe("kişilik testi, gizli dilek ve göndermeler oyunda", () => {
  it("test tipi belirler; sahnelerde benim satırım, dileğim ve işaretler; finalde dilekler ve kişisel kapanış", async () => {
    const defter = new Defter();
    const y = yeniYonetici(defter);
    const a = istemci(y);
    a.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
    const b = istemci(y);
    b.gonder("oda:katil", { kod: a.durum.kod, ad: "Faruk", oyuncuId: "b".repeat(32) });
    for (let i = 0; i < 4; i++) a.gonder("oda:botEkle");
    for (const [m, kisi] of [
      ["Hadi kızılcık tınlatalım", "Şef"],
      ["Bir dakika, notamı bulamıyorum", "Faruk"],
    ] as const)
      a.gonder("defter:ekle", { tur: "soz", metin: m, kisi });
    a.gonder("defter:ekle", { tur: "huy", metin: "Faruk, Ayşe'nin her mesajına emoji yapıştırır" });
    a.gonder("defter:ekle", { tur: "ani", metin: "Geçen yıl otobüs yanlış şehre gitti" });
    a.gonder("defter:ekle", { tur: "ani", metin: "Ayşe mola yerinde otobüsü kaçırdı" });
    a.gonder("defter:ekle", { tur: "lakap", metin: "Emoji Bakanı", kisi: "Faruk" });

    a.gonder("oyuncu:profil", { cevaplar: rastgeleCevaplar(Rng.tohumdan("x"), icerik.kisilik) });
    expect(a.durum.ben.tip?.ad).toBeTruthy();
    expect(a.durum.oyuncular.find((o) => o.ad === "Ayşe")?.testli).toBe(true);
    expect(a.durum.oyuncular.find((o) => o.ad === "Faruk")?.testli).toBeUndefined();

    a.gonder("oda:ayar", { mod: "hikaye", elSayisi: 12 });
    expect(a.gonder("oyun:baslat")?.tamam).toBe(true);
    let anGordu = 0;
    let isaretGordu = false;
    const bitis = Date.now() + 8000;
    while (a.durum.faz !== "final") {
      if (Date.now() > bitis) throw new Error(`final gelmedi (${a.durum.faz})`);
      const h = a.durum.hikaye;
      if (a.durum.faz === "secim" && h?.secim) {
        expect(h.dilek?.metin).toBeTruthy();
        expect(a.durum.oyuncular.every((o) => !!o.tip)).toBe(true);
        if (h.an) {
          anGordu++;
          expect(h.an).not.toMatch(/[{}]/);
        }
        if (h.secim.isaretler) {
          expect(h.secim.isaretler).toHaveLength(h.secim.secenekler!.length);
          isaretGordu = true;
        }
        for (const x of [h.sahne!.gonderme, h.sahne!.hatirlatma]) if (x) expect(x).not.toMatch(/[{}]/);
        for (const k of [a, b]) {
          const s = k.durum.hikaye?.secim;
          if (k.durum.faz === "secim" && s && s.secimim === undefined) k.gonder("oyun:sec", { secim: s.adaylar?.[0] ?? "0" });
        }
      } else if (a.durum.faz === "sonuc") a.gonder("oyun:gec");
      await bekleMs(3);
    }
    expect(anGordu).toBeGreaterThan(6);
    expect(isaretGordu).toBe(true);
    const f = a.durum.final!;
    expect(f.hikaye!.dilekler).toHaveLength(6);
    const metin = f.hikaye!.sayfalar.flatMap((p) => p.satirlar).join(" ");
    expect(metin).not.toMatch(/[{}]/);
    // Defterden en az bir şey hikâyeye girdi.
    expect(/kızılcık|notamı|emoji|yanlış şehre|otobüsü kaçırdı/.test(metin)).toBe(true);
    expect(defter.hepsi().some((x) => x.kullanim > 0)).toBe(true);
    const benim = f.benim!;
    expect(benim.kurayla).toBe(false);
    expect(benim.tip.ad).toBe(a.durum.ben.tip?.ad);
    expect(benim.kapanis).not.toMatch(/[{}]/);
    expect(benim.dilek?.satir).toBeTruthy();
    expect(benim.gozlem.length).toBeGreaterThan(10);
    expect(b.durum.final!.benim!.kurayla).toBe(true);
    // Botlara kişisel final yok; ben yalnız kendiminkini görürüm.
    expect(b.durum.final!.benim!.oyun).toBe(benim.oyun);
  });
});
