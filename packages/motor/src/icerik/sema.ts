/**
 * İçerik dosyalarının zod şeması. content/ altındaki her JSON dosyası bununla doğrulanır.
 */
import { z } from "zod";

const kimlik = z.string().regex(/^[a-z0-9-]+$/, "kimlik yalnızca küçük harf, rakam ve tire içermeli");
const metin = z.string().min(2);
const sablonListesi = z.array(metin).min(1);

export const DUYGULAR = ["gergin", "komik", "zafer", "felaket"] as const;
export const ZAMANLAR = ["gece", "gunduz"] as const;

export const ArketipSema = z.object({ id: kimlik, ad: metin, emoji: z.string().min(1) });
export const TuhaflikSema = z.object({ id: kimlik, metin });

export const KosulSema = z.discriminatedUnion("tur", [
  z.object({ tur: z.literal("eylemKullan"), eylem: kimlik, adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("farkliEylem"), adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("hedefOl"), adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("azHedefOl"), enFazla: z.number().int().min(0) }),
  z.object({ tur: z.literal("farkliHedef"), adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("ayniHedef"), adet: z.number().int().min(2) }),
  z.object({ tur: z.literal("basariliHamle"), adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("tersHamle"), adet: z.number().int().min(1) }),
  z.object({ tur: z.literal("puanEsigi"), puan: z.number().int().min(1) }),
]);
export type Kosul = z.infer<typeof KosulSema>;

export const GizliHedefSema = z.object({ id: kimlik, metin, kosul: KosulSema });

const EtkiSema = z.object({ yapan: z.number().int(), hedef: z.number().int() });

export const EylemSema = z.object({
  id: kimlik,
  ad: metin,
  emoji: z.string().min(1),
  aciklama: metin,
  etki: z.object({ basari: EtkiSema, ters: EtkiSema }),
  sablonlar: z.object({ basari: sablonListesi, ters: sablonListesi }),
});

export const SahneSema = z.object({
  id: kimlik,
  ad: metin,
  duygu: z.enum(DUYGULAR),
  zaman: z.enum(ZAMANLAR),
  emojiler: z.array(z.string().min(1)).min(1).max(4),
  metinler: sablonListesi,
  /** Bu sahnede daha sık dağıtılacak eylemler. */
  oneEylemler: z.array(kimlik).default([]),
});

export const FinalSema = z.object({ id: kimlik, metin });

export const SenaryoSema = z.object({
  id: kimlik,
  ad: metin,
  emoji: z.string().min(1),
  aciklama: metin,
  giris: sablonListesi,
  sahneler: z.array(SahneSema).min(1),
  olaylar: z.array(z.object({ id: kimlik, metin })).min(1),
  finaller: z.array(FinalSema).min(1),
  sozluk: z.record(z.string(), z.array(metin).min(1)).default({}),
});

export const SozlukSema = z.record(z.string(), z.array(metin).min(1));

export const IcerikSema = z.object({
  arketipler: z.array(ArketipSema).min(1),
  tuhafliklar: z.array(TuhaflikSema).min(1),
  gizliHedefler: z.array(GizliHedefSema).min(1),
  eylemler: z.array(EylemSema).min(3),
  sozluk: SozlukSema,
  senaryolar: z.array(SenaryoSema).min(1),
});

export type Arketip = z.infer<typeof ArketipSema>;
export type Tuhaflik = z.infer<typeof TuhaflikSema>;
export type GizliHedef = z.infer<typeof GizliHedefSema>;
export type Eylem = z.infer<typeof EylemSema>;
export type Sahne = z.infer<typeof SahneSema>;
export type Senaryo = z.infer<typeof SenaryoSema>;
export type Icerik = z.infer<typeof IcerikSema>;
export type Duygu = (typeof DUYGULAR)[number];
export type Zaman = (typeof ZAMANLAR)[number];

/** Şablon türüne göre kullanılabilecek değişkenler. */
export const BAGLAM_DEGISKENLERI = {
  eylem: ["yapan", "hedef", "yapanKim", "hedefKim"],
  sahne: ["biri", "baskasi"],
  olay: ["biri", "baskasi"],
  giris: ["biri", "baskasi"],
  final: ["birinci", "ikinci", "sonuncu", "biri"],
} as const;
export type BaglamTuru = keyof typeof BAGLAM_DEGISKENLERI;
