/** Final ödülleri. */
import type { Mod, Odul } from "@yol/protokol";

export interface OyuncuIstatistigi {
  id: string;
  puan: number;
  kazikAtti: number;
  iyilikYapti: number;
  kazikYedi: number;
  ihanetEtti: number;
  ikna: number;
  gorev: number;
  dize: number;
  mirildandi: number;
}

export function bosIstatistik(id: string): OyuncuIstatistigi {
  return { id, puan: 0, kazikAtti: 0, iyilikYapti: 0, kazikYedi: 0, ihanetEtti: 0, ikna: 0, gorev: 0, dize: 0, mirildandi: 0 };
}

const ODULLER: Record<Mod, { alan: keyof OyuncuIstatistigi; baslik: string; aciklama: string; emoji: string }[]> = {
  hikaye: [
    { alan: "ihanetEtti", baslik: "Yılan", aciklama: "iyiliğe kazıkla karşılık veren", emoji: "🐍" },
    { alan: "kazikAtti", baslik: "Kazıkçı", aciklama: "en çok kazık atan", emoji: "🪓" },
    { alan: "iyilikYapti", baslik: "Melek", aciklama: "en çok iyilik yapan", emoji: "😇" },
    { alan: "kazikYedi", baslik: "Kurban", aciklama: "en çok kazık yiyen", emoji: "🥲" },
    { alan: "ikna", baslik: "Hatip", aciklama: "kürsüde otobüsü inandıran", emoji: "🎙️" },
    { alan: "mirildandi", baslik: "Arı Maya", aciklama: "mırıldanınca en çok bildirten", emoji: "🐝" },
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
