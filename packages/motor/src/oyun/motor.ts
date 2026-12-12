/**
 * Oyun akışı: saf fonksiyonlar. Her fonksiyon yeni bir durum döndürür, girdiyi değiştirmez.
 * Tüm rastgelelik oyun tohumundan, adım adım ayrı akışlarla (Rng.catal) türetilir.
 */
import { genislet, type Degisken, type Havuzlar } from "../gramer";
import type { Eylem, Icerik, Senaryo } from "../icerik/sema";
import { Rng } from "../rng";
import { HEDEF_BONUSU, kosulSaglandiMi } from "./hedefler";
import type {
  Hamle,
  HamleSonucu,
  OyuncuDurumu,
  OyuncuGirdisi,
  OyunAyarlari,
  OyunDurumu,
  SahneDurumu,
  SiralamaSatiri,
} from "./tipler";

export const EL_BUYUKLUGU = 3;
export const BASARI_OLASILIGI = 0.7;
export const OLAY_OLASILIGI = 0.5;
/** Bir bölümde metne giren olay + hamle sayısı. Her şablon 1–2 cümle olduğundan bölüm 3–6 cümle olur. */
export const BOLUM_YUVASI = 3;
export const EN_AZ_TUR = 4;
export const EN_COK_TUR = 10;

export class MotorHatasi extends Error {}

function senaryoBul(icerik: Icerik, id: string): Senaryo {
  const s = icerik.senaryolar.find((x) => x.id === id);
  if (!s) throw new MotorHatasi(`Senaryo bulunamadı: ${id}`);
  return s;
}

function eylemBul(icerik: Icerik, id: string): Eylem {
  const e = icerik.eylemler.find((x) => x.id === id);
  if (!e) throw new MotorHatasi(`Eylem bulunamadı: ${id}`);
  return e;
}

function havuzlar(icerik: Icerik, senaryo: Senaryo): Havuzlar {
  return { ...icerik.sozluk, ...senaryo.sozluk };
}

function adDegiskeni(ad: string): Degisken {
  return { metin: ad, ozelAd: true };
}

/** İki farklı rastgele oyuncu adı (biri, baskasi). */
function rastgeleIkili(rng: Rng, oyuncular: OyuncuDurumu[]): Record<string, Degisken> {
  const [a, b] = rng.ornekle(oyuncular, 2);
  return { biri: adDegiskeni(a!.ad), baskasi: adDegiskeni((b ?? a)!.ad) };
}

/** Dizide, kullanılmışlar dışından seçer; hepsi kullanılmışsa tümünden. */
function tazeSec<T>(rng: Rng, dizi: readonly T[], kimlik: (x: T) => string, kullanilan: readonly string[]): T {
  const k = new Set(kullanilan);
  const taze = dizi.filter((x) => !k.has(kimlik(x)));
  return rng.sec(taze.length > 0 ? taze : dizi);
}

function karakterleriDagit(icerik: Icerik, rng: Rng, girdiler: OyuncuGirdisi[]): OyuncuDurumu[] {
  const r = rng.catal("karakter");
  const arketipler = r.catal("arketip").karistir(icerik.arketipler);
  const tuhafliklar = r.catal("tuhaflik").karistir(icerik.tuhafliklar);
  const hedefler = r.catal("hedef").karistir(icerik.gizliHedefler);
  return girdiler.map((g, i) => ({
    id: g.id,
    ad: g.ad,
    puan: 0,
    karakter: {
      arketipId: arketipler[i % arketipler.length]!.id,
      tuhaflikId: tuhafliklar[i % tuhafliklar.length]!.id,
      hedefId: hedefler[i % hedefler.length]!.id,
    },
  }));
}

function sahneHazirla(icerik: Icerik, durum: Pick<OyunDurumu, "tohum" | "senaryoId" | "oyuncular" | "imza">, tur: number): SahneDurumu {
  const senaryo = senaryoBul(icerik, durum.senaryoId);
  const rng = Rng.tohumdan(durum.tohum).catal(`tur${tur}/sahne`);
  const sahne = tazeSec(rng, senaryo.sahneler, (s) => s.id, durum.imza.sahneler);
  const metin = genislet(rng.sec(sahne.metinler), {
    havuzlar: havuzlar(icerik, senaryo),
    degiskenler: rastgeleIkili(rng.catal("kisiler"), durum.oyuncular),
    rng: rng.catal("gramer"),
  });
  return {
    sahneId: sahne.id,
    ad: sahne.ad,
    metin,
    duygu: sahne.duygu,
    zaman: sahne.zaman,
    emojiler: [...sahne.emojiler],
    senaryoId: senaryo.id,
  };
}

function elleriDagit(icerik: Icerik, durum: Pick<OyunDurumu, "tohum" | "senaryoId" | "oyuncular">, tur: number, sahneId: string): Record<string, string[]> {
  const senaryo = senaryoBul(icerik, durum.senaryoId);
  const sahne = senaryo.sahneler.find((s) => s.id === sahneId);
  const one = new Set(sahne?.oneEylemler ?? []);
  const eller: Record<string, string[]> = {};
  for (const o of durum.oyuncular) {
    const rng = Rng.tohumdan(durum.tohum).catal(`tur${tur}/el/${o.id}`);
    const kalan = [...icerik.eylemler];
    const el: string[] = [];
    while (el.length < EL_BUYUKLUGU && kalan.length > 0) {
      const secilen = rng.agirlikliSec(kalan, (e) => (one.has(e.id) ? 3 : 1));
      el.push(secilen.id);
      kalan.splice(kalan.indexOf(secilen), 1);
    }
    eller[o.id] = el;
  }
  return eller;
}

/** Yeni bir oyun başlatır: senaryo seçer, karakterleri dağıtır, 1. turu hazırlar. */
export function oyunOlustur(icerik: Icerik, ayarlar: OyunAyarlari, girdiler: OyuncuGirdisi[]): OyunDurumu {
  if (girdiler.length < 2) throw new MotorHatasi("En az 2 oyuncu gerekir");
  if (new Set(girdiler.map((g) => g.id)).size !== girdiler.length) throw new MotorHatasi("Oyuncu kimlikleri tekil olmalı");
  const turSayisi = Math.min(EN_COK_TUR, Math.max(EN_AZ_TUR, Math.round(ayarlar.turSayisi)));
  const rng = Rng.tohumdan(ayarlar.tohum);
  const senaryo = ayarlar.senaryoId ? senaryoBul(icerik, ayarlar.senaryoId) : rng.catal("senaryo").sec(icerik.senaryolar);
  const oyuncular = karakterleriDagit(icerik, rng, girdiler);

  const girisRng = rng.catal("giris");
  const giris = genislet(girisRng.sec(senaryo.giris), {
    havuzlar: havuzlar(icerik, senaryo),
    degiskenler: rastgeleIkili(girisRng.catal("kisiler"), oyuncular),
    rng: girisRng.catal("gramer"),
  });

  const taban = {
    tohum: ayarlar.tohum,
    senaryoId: senaryo.id,
    oyuncular,
    imza: { senaryo: senaryo.id, sahneler: [], olaylar: [], sablonlar: [] },
  };
  const sahne = sahneHazirla(icerik, taban, 1);
  return {
    ...taban,
    turSayisi,
    tur: 1,
    faz: "secim",
    eller: elleriDagit(icerik, taban, 1, sahne.sahneId),
    hamleler: {},
    sahne,
    gecmis: [],
    hikaye: [
      { tur: 0, tip: "giris", metin: giris },
      { tur: 1, tip: "sahne", metin: sahne.metin },
    ],
    imza: { ...taban.imza, sahneler: [sahne.sahneId] },
  };
}

/** Oyuncunun hamlesini kaydeder. Geçersiz hamlede MotorHatasi fırlatır. */
export function hamleKaydet(durum: OyunDurumu, oyuncuId: string, hamle: { kartId: string; hedefId: string }, otomatik = false): OyunDurumu {
  if (durum.faz !== "secim") throw new MotorHatasi("Şu an hamle yapılamaz");
  const el = durum.eller[oyuncuId];
  if (!el) throw new MotorHatasi("Bu oyunda böyle bir oyuncu yok");
  if (!el.includes(hamle.kartId)) throw new MotorHatasi("Bu kart elinde değil");
  if (hamle.hedefId === oyuncuId) throw new MotorHatasi("Kendini hedef seçemezsin");
  if (!durum.oyuncular.some((o) => o.id === hamle.hedefId)) throw new MotorHatasi("Hedef oyuncu bulunamadı");
  const yeni: Hamle = { kartId: hamle.kartId, hedefId: hamle.hedefId, otomatik };
  return { ...durum, hamleler: { ...durum.hamleler, [oyuncuId]: yeni } };
}

/** Tohumdan belirlenen rastgele bir hamle (bot ya da süre dolunca). */
export function rastgeleHamle(durum: OyunDurumu, oyuncuId: string): { kartId: string; hedefId: string } {
  const rng = Rng.tohumdan(durum.tohum).catal(`tur${durum.tur}/oto/${oyuncuId}`);
  const el = durum.eller[oyuncuId];
  if (!el || el.length === 0) throw new MotorHatasi("Oyuncunun eli yok");
  const hedefler = durum.oyuncular.filter((o) => o.id !== oyuncuId);
  return { kartId: rng.sec(el), hedefId: rng.sec(hedefler).id };
}

export function hamlesiEksikler(durum: OyunDurumu): string[] {
  return durum.oyuncular.filter((o) => !durum.hamleler[o.id]).map((o) => o.id);
}

export function eksikleriDoldur(durum: OyunDurumu): OyunDurumu {
  let d = durum;
  for (const id of hamlesiEksikler(durum)) d = hamleKaydet(d, id, rastgeleHamle(d, id), true);
  return d;
}

/** Metinde şimdiye dek kaç kez geçtiği (yapan ya da hedef olarak). */
function gorunmeSayilari(durum: OyunDurumu): Map<string, number> {
  const sayac = new Map(durum.oyuncular.map((o) => [o.id, 0]));
  for (const t of durum.gecmis) {
    for (const h of t.hamleler) {
      if (!h.cumle) continue;
      sayac.set(h.yapanId, (sayac.get(h.yapanId) ?? 0) + 1);
      sayac.set(h.hedefId, (sayac.get(h.hedefId) ?? 0) + 0.5);
    }
  }
  return sayac;
}

/** Tüm hamleleri çözer, puanları uygular, turun hikâye bölümünü yazar. */
export function turuCoz(icerik: Icerik, girdi: OyunDurumu): OyunDurumu {
  if (girdi.faz !== "secim") throw new MotorHatasi("Tur zaten çözüldü");
  const durum = eksikleriDoldur(girdi);
  const senaryo = senaryoBul(icerik, durum.senaryoId);
  const turRng = Rng.tohumdan(durum.tohum).catal(`tur${durum.tur}/coz`);
  const puan = new Map(durum.oyuncular.map((o) => [o.id, o.puan]));
  const oyuncu = new Map(durum.oyuncular.map((o) => [o.id, o]));
  const arketip = new Map(icerik.arketipler.map((a) => [a.id, a]));

  // 1) Sonuçlar ve puanlar
  const sonuclar: HamleSonucu[] = durum.oyuncular.map((o) => {
    const h = durum.hamleler[o.id]!;
    const eylem = eylemBul(icerik, h.kartId);
    const sonuc = turRng.catal(`sonuc/${o.id}`).zar(BASARI_OLASILIGI) ? "basari" : "ters";
    const etki = eylem.etki[sonuc];
    const onceYapan = puan.get(o.id) ?? 0;
    puan.set(o.id, Math.max(0, onceYapan + etki.yapan));
    const onceHedef = puan.get(h.hedefId) ?? 0;
    puan.set(h.hedefId, Math.max(0, onceHedef + etki.hedef));
    return {
      yapanId: o.id,
      hedefId: h.hedefId,
      eylemId: eylem.id,
      sonuc,
      otomatik: h.otomatik,
      puanYapan: (puan.get(o.id) ?? 0) - onceYapan,
      puanHedef: (puan.get(h.hedefId) ?? 0) - onceHedef,
    };
  });

  // 2) Beklenmedik olay olacak mı? Olursa bir yuva kaplar.
  const olayRng = turRng.catal("olay");
  const olayVar = olayRng.zar(OLAY_OLASILIGI);

  // 3) Metne girecek hamleler: en az görünenlere öncelik, eşitlikte rastgele
  const gorunme = gorunmeSayilari(durum);
  const siraRng = turRng.catal("sira");
  const kura = new Map(sonuclar.map((s) => [s.yapanId, siraRng.sayi()]));
  const metindekiler = [...sonuclar]
    .sort((a, b) => (gorunme.get(a.yapanId) ?? 0) - (gorunme.get(b.yapanId) ?? 0) || kura.get(a.yapanId)! - kura.get(b.yapanId)!)
    .slice(0, BOLUM_YUVASI - (olayVar ? 1 : 0));
  // Metin içinde oyuncu sırasını karıştır ki hep aynı kişi başta olmasın
  const metinSirasi = turRng.catal("metinSirasi").karistir(metindekiler);

  const sablonlar = [...durum.imza.sablonlar];
  const cumleler: string[] = [];
  const gramerHavuzu = havuzlar(icerik, senaryo);
  for (const s of metinSirasi) {
    const eylem = eylemBul(icerik, s.eylemId);
    const liste = eylem.sablonlar[s.sonuc];
    const rng = turRng.catal(`cumle/${s.yapanId}`);
    const adaylar = liste.map((_, i) => `${eylem.id}:${s.sonuc}:${i}`);
    const kimlik = tazeSec(rng, adaylar, (x) => x, sablonlar);
    const sablon = liste[Number(kimlik.split(":")[2])]!;
    const yapan = oyuncu.get(s.yapanId)!;
    const hedef = oyuncu.get(s.hedefId)!;
    const kim = (o: OyuncuDurumu) => `${arketip.get(o.karakter.arketipId)?.ad ?? ""} ${o.ad}`.trim();
    s.cumle = genislet(sablon, {
      havuzlar: gramerHavuzu,
      degiskenler: {
        yapan: adDegiskeni(yapan.ad),
        hedef: adDegiskeni(hedef.ad),
        yapanKim: adDegiskeni(kim(yapan)),
        hedefKim: adDegiskeni(kim(hedef)),
      },
      rng: rng.catal("gramer"),
    });
    s.sablonKimligi = kimlik;
    sablonlar.push(kimlik);
    cumleler.push(s.cumle);
  }

  // 4) Beklenmedik olay cümlesi
  let olayKimligi: string | undefined;
  if (olayVar) {
    const olay = tazeSec(olayRng, senaryo.olaylar, (o) => o.id, durum.imza.olaylar);
    olayKimligi = olay.id;
    const cumle = genislet(olay.metin, {
      havuzlar: gramerHavuzu,
      degiskenler: rastgeleIkili(olayRng.catal("kisiler"), durum.oyuncular),
      rng: olayRng.catal("gramer"),
    });
    if (olayRng.zar(0.5)) cumleler.unshift(cumle);
    else cumleler.push(cumle);
  }

  const bolum = cumleler.join(" ");
  return {
    ...durum,
    faz: "hikaye",
    oyuncular: durum.oyuncular.map((o) => ({ ...o, puan: puan.get(o.id) ?? o.puan })),
    gecmis: [...durum.gecmis, { tur: durum.tur, sahne: durum.sahne, hamleler: sonuclar, olayKimligi, bolum }],
    hikaye: [...durum.hikaye, { tur: durum.tur, tip: "bolum", metin: bolum }],
    imza: {
      ...durum.imza,
      sablonlar,
      olaylar: olayKimligi ? [...durum.imza.olaylar, olayKimligi] : durum.imza.olaylar,
    },
  };
}

/** Sonraki tura geçer ya da oyunu bitirir. */
export function sonrakiTur(icerik: Icerik, durum: OyunDurumu): OyunDurumu {
  if (durum.faz !== "hikaye") throw new MotorHatasi("Önce tur çözülmeli");
  if (durum.tur >= durum.turSayisi) return oyunuBitir(icerik, durum);
  const tur = durum.tur + 1;
  const sahne = sahneHazirla(icerik, durum, tur);
  return {
    ...durum,
    tur,
    faz: "secim",
    sahne,
    hamleler: {},
    eller: elleriDagit(icerik, durum, tur, sahne.sahneId),
    hikaye: [...durum.hikaye, { tur, tip: "sahne", metin: sahne.metin }],
    imza: { ...durum.imza, sahneler: [...durum.imza.sahneler, sahne.sahneId] },
  };
}

function oyunuBitir(icerik: Icerik, durum: OyunDurumu): OyunDurumu {
  const senaryo = senaryoBul(icerik, durum.senaryoId);
  const hedefler = new Map(icerik.gizliHedefler.map((h) => [h.id, h]));
  const satirlar: SiralamaSatiri[] = durum.oyuncular.map((o) => {
    const hedef = hedefler.get(o.karakter.hedefId);
    const tamam = hedef ? kosulSaglandiMi(hedef.kosul, o.id, durum) : false;
    const bonus = tamam ? HEDEF_BONUSU : 0;
    return { id: o.id, puan: o.puan + bonus, hedefTamam: tamam, hedefBonusu: bonus };
  });
  const sira = durum.oyuncular.map((o) => o.id);
  satirlar.sort((a, b) => b.puan - a.puan || sira.indexOf(a.id) - sira.indexOf(b.id));
  const ad = (id: string | undefined) => durum.oyuncular.find((o) => o.id === id)?.ad ?? "";

  const rng = Rng.tohumdan(durum.tohum).catal("final");
  const final = rng.sec(senaryo.finaller);
  const metin = genislet(final.metin, {
    havuzlar: havuzlar(icerik, senaryo),
    degiskenler: {
      birinci: adDegiskeni(ad(satirlar[0]?.id)),
      ikinci: adDegiskeni(ad(satirlar[1]?.id ?? satirlar[0]?.id)),
      sonuncu: adDegiskeni(ad(satirlar[satirlar.length - 1]?.id)),
      biri: adDegiskeni(rng.catal("biri").sec(durum.oyuncular).ad),
    },
    rng: rng.catal("gramer"),
  });

  const puanlar = new Map(satirlar.map((s) => [s.id, s.puan]));
  return {
    ...durum,
    faz: "bitti",
    hamleler: {},
    eller: {},
    oyuncular: durum.oyuncular.map((o) => ({ ...o, puan: puanlar.get(o.id) ?? o.puan })),
    hikaye: [...durum.hikaye, { tur: durum.tur, tip: "final", metin }],
    sonuc: { finalKimligi: final.id, final: metin, siralama: satirlar },
  };
}

/** Bir oyunu baştan sona botlarla oynatır (testler ve simülasyon için). */
export function oyunuSimuleEt(icerik: Icerik, ayarlar: OyunAyarlari, girdiler: OyuncuGirdisi[]): OyunDurumu {
  let d = oyunOlustur(icerik, ayarlar, girdiler);
  while (d.faz !== "bitti") {
    d = turuCoz(icerik, eksikleriDoldur(d));
    d = sonrakiTur(icerik, d);
  }
  return d;
}
