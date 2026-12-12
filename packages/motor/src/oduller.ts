/** Final ödülleri. */
import type { Mod, Odul } from "@yol/protokol";

export interface OyuncuIstatistigi {
  id: string;
  puan: number;
  hainKacti: number;
  hainYakalandi: number;
  dogruOy: number;
  suclandi: number;
  tahminDogru: number;
  dize: number;
  mirildandi: number;
}

export function bosIstatistik(id: string): OyuncuIstatistigi {
  return { id, puan: 0, hainKacti: 0, hainYakalandi: 0, dogruOy: 0, suclandi: 0, tahminDogru: 0, dize: 0, mirildandi: 0 };
}

const ODULLER: Record<Mod, { alan: keyof OyuncuIstatistigi; baslik: string; aciklama: string; emoji: string }[]> = {
  hain: [
    { alan: "hainKacti", baslik: "Kaygan hain", aciklama: "en çok kaçan hain", emoji: "🦊" },
    { alan: "dogruOy", baslik: "Dedektif", aciklama: "haini en çok bulan", emoji: "🔍" },
    { alan: "suclandi", baslik: "Masum kurban", aciklama: "suçsuz yere en çok suçlanan", emoji: "😇" },
    { alan: "tahminDogru", baslik: "Son dakika", aciklama: "yakalanıp kelimeyi bilen", emoji: "🎯" },
  ],
  sarki: [
    { alan: "dize", baslik: "Solist", aciklama: "en çok dizeyi başlatan", emoji: "🎤" },
    { alan: "mirildandi", baslik: "Arı Maya", aciklama: "mırıldanınca en çok bildirten", emoji: "🐝" },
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
    sonuc.push({ baslik: o.baslik, aciklama: o.aciklama, emoji: o.emoji, oyuncuId: aday.id });
  }
  return sonuc;
}
