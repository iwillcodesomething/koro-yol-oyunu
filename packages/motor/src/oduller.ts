/** Final ödülleri. */
import type { Mod, Odul } from "@yol/protokol";

export interface OyuncuIstatistigi {
  id: string;
  puan: number;
  /** Hikâye: kaç sahnede adı geçti. */
  gorunme: number;
  /** Hikâye: kaç kez kahraman oldu. */
  kahraman: number;
  /** Hikâye: kahramanın seçimini kaç kez bildi. */
  dogru: number;
  /** Hikâye: grup kararında kaç kez azınlıkta kaldı. */
  muhalif: number;
  /** Hikâye: grup kararında kaç kez çoğunlukla aynı seçti. */
  cogunluk: number;
  /** Hikâye: kahramanken onu bilemeyenlerin toplamı. */
  bilinmedi: number;
  /** Şarkı Savaşı. */
  dize: number;
  mirildandi: number;
}

export function bosIstatistik(id: string): OyuncuIstatistigi {
  return { id, puan: 0, gorunme: 0, kahraman: 0, dogru: 0, muhalif: 0, cogunluk: 0, bilinmedi: 0, dize: 0, mirildandi: 0 };
}

const ODULLER: Record<Mod, { alan: keyof OyuncuIstatistigi; baslik: string; aciklama: string }[]> = {
  hikaye: [
    { alan: "gorunme", baslik: "Hikâyenin yıldızı", aciklama: "adı en çok geçen" },
    { alan: "dogru", baslik: "Kahin", aciklama: "kahramanı en çok bilen" },
    { alan: "bilinmedi", baslik: "Sürpriz kahraman", aciklama: "kahramanken kimsenin tahmin edemediği" },
    { alan: "muhalif", baslik: "Muhalif", aciklama: "en çok azınlıkta kalan" },
    { alan: "cogunluk", baslik: "Otobüsün sesi", aciklama: "en çok çoğunlukla aynı seçen" },
  ],
  sarki: [
    { alan: "dize", baslik: "Solist", aciklama: "en çok dizeyi başlatan" },
    { alan: "mirildandi", baslik: "Mırıltı ustası", aciklama: "mırıldanınca en çok bildirten" },
  ],
};

/**
 * Her ödül, o alanda en yüksek (sıfırdan büyük) değere sahip oyuncuya; eşitlikte puanı yüksek olana.
 * Ödül almamış biri aynı değerdeyse öne geçer: ödüller mümkün olduğunca farklı kişilere dağılır.
 */
export function odulleriHesapla(mod: Mod, ist: readonly OyuncuIstatistigi[]): Odul[] {
  const sonuc: Odul[] = [];
  const alanlar = new Set<string>();
  for (const o of ODULLER[mod]) {
    const sirali = [...ist].sort((a, b) => (b[o.alan] as number) - (a[o.alan] as number) || b.puan - a.puan);
    const enIyi = sirali[0];
    if (!enIyi || (enIyi[o.alan] as number) <= 0) continue;
    const aday = sirali.find((s) => s[o.alan] === enIyi[o.alan] && !alanlar.has(s.id)) ?? enIyi;
    alanlar.add(aday.id);
    sonuc.push({ baslik: o.baslik, aciklama: o.aciklama, oyuncuId: aday.id });
  }
  return sonuc;
}
