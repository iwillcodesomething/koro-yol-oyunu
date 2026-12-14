/** Final ödülleri. */
import type { Mod, Odul } from "@yol/protokol";

export interface OyuncuIstatistigi {
  id: string;
  puan: number;
  /** Hikâye: kaç durağın yıldızı oldu. */
  yildiz: number;
  /** Hikâye: kaç kez tam bildi. */
  dogru: number;
  /** Hikâye: kaptanken onu bilenlerin toplamı. */
  bilindi: number;
  /** Hikâye: kaptanken onu bilemeyenlerin toplamı. */
  bilinmedi: number;
  /** Şarkı Savaşı. */
  dize: number;
  mirildandi: number;
}

export function bosIstatistik(id: string): OyuncuIstatistigi {
  return { id, puan: 0, yildiz: 0, dogru: 0, bilindi: 0, bilinmedi: 0, dize: 0, mirildandi: 0 };
}

const ODULLER: Record<Mod, { alan: keyof OyuncuIstatistigi; baslik: string; aciklama: string }[]> = {
  hikaye: [
    { alan: "yildiz", baslik: "Otobüsün dilinde", aciklama: "hikâyede adı en çok geçen" },
    { alan: "dogru", baslik: "Herkesi tanıyan", aciklama: "en çok tam bilen" },
    { alan: "bilindi", baslik: "Açık kitap", aciklama: "kaptanken herkesin okuduğu" },
    { alan: "bilinmedi", baslik: "Kapalı kutu", aciklama: "kaptanken kimsenin çözemediği" },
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
