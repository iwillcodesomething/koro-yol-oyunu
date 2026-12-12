/**
 * Şemanın ötesinde içerik denetimi: şablonlardaki havuz ve değişken adları, ekler,
 * kimliklerin tekilliği, gizli hedeflerin geçerli eylemlere bakması.
 */
import { simgeleriBul } from "../gramer";
import { ekMi } from "../turkce";
import { BAGLAM_DEGISKENLERI, IcerikSema, type BaglamTuru, type Icerik } from "./sema";

export interface DenetimSonucu {
  icerik?: Icerik;
  hatalar: string[];
}

function tekil(ad: string, kimlikler: string[], hatalar: string[]) {
  const gorulen = new Set<string>();
  for (const k of kimlikler) {
    if (gorulen.has(k)) hatalar.push(`${ad}: "${k}" kimliği birden fazla kez geçiyor`);
    gorulen.add(k);
  }
}

function sablonDenetle(
  yer: string,
  sablon: string,
  tur: BaglamTuru,
  havuzAdlari: Set<string>,
  hatalar: string[],
) {
  const izinli = new Set<string>(BAGLAM_DEGISKENLERI[tur]);
  const rapor = simgeleriBul(sablon);
  for (const h of rapor.havuzlar) {
    if (!havuzAdlari.has(h.ad)) hatalar.push(`${yer}: bilinmeyen havuz #${h.ad}# → "${sablon}"`);
    for (const e of h.ekler) if (!ekMi(e)) hatalar.push(`${yer}: bilinmeyen ek .${e} → "${sablon}"`);
  }
  for (const d of rapor.degiskenler) {
    if (!izinli.has(d.ad)) {
      hatalar.push(`${yer}: {${d.ad}} burada kullanılamaz (izinli: ${[...izinli].join(", ")}) → "${sablon}"`);
    }
    for (const e of d.ekler) if (!ekMi(e)) hatalar.push(`${yer}: bilinmeyen ek .${e} → "${sablon}"`);
  }
  const acik = sablon.replace(/#[^#]*#|\{[^}]*\}/g, "");
  if (/[#{}]/.test(acik)) hatalar.push(`${yer}: kapanmamış # ya da { } → "${sablon}"`);
}

export function icerikDenetle(hamIcerik: unknown): DenetimSonucu {
  const hatalar: string[] = [];
  const ayrisma = IcerikSema.safeParse(hamIcerik);
  if (!ayrisma.success) {
    for (const s of ayrisma.error.issues) hatalar.push(`şema: ${s.path.join(".")}: ${s.message}`);
    return { hatalar };
  }
  const icerik = ayrisma.data;

  tekil("arketipler", icerik.arketipler.map((x) => x.id), hatalar);
  tekil("tuhafliklar", icerik.tuhafliklar.map((x) => x.id), hatalar);
  tekil("gizliHedefler", icerik.gizliHedefler.map((x) => x.id), hatalar);
  tekil("eylemler", icerik.eylemler.map((x) => x.id), hatalar);
  tekil("senaryolar", icerik.senaryolar.map((x) => x.id), hatalar);

  const eylemKimlikleri = new Set(icerik.eylemler.map((e) => e.id));
  for (const h of icerik.gizliHedefler) {
    if (h.kosul.tur === "eylemKullan" && !eylemKimlikleri.has(h.kosul.eylem)) {
      hatalar.push(`gizliHedefler/${h.id}: bilinmeyen eylem "${h.kosul.eylem}"`);
    }
  }

  // Sözlük havuzlarının kendi içindeki simgeler: yalnızca başka havuzlara bakabilir.
  const genelHavuzlar = new Set(Object.keys(icerik.sozluk));
  for (const [ad, liste] of Object.entries(icerik.sozluk)) {
    for (const s of liste) {
      const r = simgeleriBul(s);
      for (const h of r.havuzlar) if (!genelHavuzlar.has(h.ad)) hatalar.push(`sozluk/${ad}: bilinmeyen havuz #${h.ad}#`);
      if (r.degiskenler.length > 0) hatalar.push(`sozluk/${ad}: sözlükte değişken kullanılamaz → "${s}"`);
    }
  }

  for (const sen of icerik.senaryolar) {
    const havuzlar = new Set([...genelHavuzlar, ...Object.keys(sen.sozluk)]);
    tekil(`${sen.id}/sahneler`, sen.sahneler.map((x) => x.id), hatalar);
    tekil(`${sen.id}/olaylar`, sen.olaylar.map((x) => x.id), hatalar);
    tekil(`${sen.id}/finaller`, sen.finaller.map((x) => x.id), hatalar);
    for (const [ad, liste] of Object.entries(sen.sozluk)) {
      for (const s of liste) {
        const r = simgeleriBul(s);
        for (const h of r.havuzlar) if (!havuzlar.has(h.ad)) hatalar.push(`${sen.id}/sozluk/${ad}: bilinmeyen havuz #${h.ad}#`);
        if (r.degiskenler.length > 0) hatalar.push(`${sen.id}/sozluk/${ad}: sözlükte değişken kullanılamaz → "${s}"`);
      }
    }
    sen.giris.forEach((s, i) => sablonDenetle(`${sen.id}/giris[${i}]`, s, "giris", havuzlar, hatalar));
    for (const sahne of sen.sahneler) {
      sahne.metinler.forEach((s, i) => sablonDenetle(`${sen.id}/sahne/${sahne.id}[${i}]`, s, "sahne", havuzlar, hatalar));
      for (const e of sahne.oneEylemler) {
        if (!eylemKimlikleri.has(e)) hatalar.push(`${sen.id}/sahne/${sahne.id}: bilinmeyen eylem "${e}"`);
      }
    }
    for (const o of sen.olaylar) sablonDenetle(`${sen.id}/olay/${o.id}`, o.metin, "olay", havuzlar, hatalar);
    for (const f of sen.finaller) sablonDenetle(`${sen.id}/final/${f.id}`, f.metin, "final", havuzlar, hatalar);
    for (const ey of icerik.eylemler) {
      for (const sonuc of ["basari", "ters"] as const) {
        ey.sablonlar[sonuc].forEach((s, i) =>
          sablonDenetle(`eylem/${ey.id}/${sonuc}[${i}] (${sen.id})`, s, "eylem", havuzlar, hatalar),
        );
      }
    }
  }

  return { icerik: hatalar.length === 0 ? icerik : undefined, hatalar };
}

/** Kategori başına içerik sayıları (rapor için). */
export function icerikSayilari(icerik: Icerik): Record<string, number> {
  const sayim: Record<string, number> = {
    senaryo: icerik.senaryolar.length,
    arketip: icerik.arketipler.length,
    tuhaflik: icerik.tuhafliklar.length,
    gizliHedef: icerik.gizliHedefler.length,
    eylem: icerik.eylemler.length,
    eylemSablonu: icerik.eylemler.reduce((t, e) => t + e.sablonlar.basari.length + e.sablonlar.ters.length, 0),
    sozlukKelimesi: Object.values(icerik.sozluk).reduce((t, l) => t + l.length, 0),
  };
  for (const s of icerik.senaryolar) {
    sayim[`${s.id}: sahne`] = s.sahneler.length;
    sayim[`${s.id}: olay`] = s.olaylar.length;
    sayim[`${s.id}: final`] = s.finaller.length;
  }
  return sayim;
}
