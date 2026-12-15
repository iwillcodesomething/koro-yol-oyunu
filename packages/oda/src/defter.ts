/**
 * Koronun gönderme defteri: grubun bildiği sözler, huylar, anılar ve lakaplar.
 * Oda sahibinin telefonunda kalıcı saklanır (depo), oyunlar arasında birikir; sunucuda oda başına bellekte.
 * Gerçek kişiler hakkında olduğu için herkes kendi hakkında yazılanı görür ve kaldırabilir.
 */
import { GONDERME_TURLERI, GONDERME_UZUNLUGU, type Gonderme, type GondermeTuru } from "@yol/motor";
import { AD_UZUNLUGU, type DefterOgesi } from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface DefterKaydi extends Gonderme {
  id: string;
  yazanId: string;
  yazanAd: string;
  zaman: number;
  /** Kaç oyunda kullanıldı: az kullanılan öne çıkar. */
  kullanim: number;
}

/** Kalıcı saklama: telefonda localStorage, testlerde bellek. */
export interface DefterDeposu {
  oku(): unknown;
  yaz(kayitlar: readonly DefterKaydi[]): void;
}

export const DEFTER_SINIRI = { kisiBasina: 60, toplam: 3000 } as const;

export class DefterHatasi extends Error {}

const kucuk = (m: string) => m.toLocaleLowerCase("tr-TR");
/** Harf ve rakam dışı her şey boşluk: "Ada'nın" → "ada nın". */
const kelimeler = (m: string) => ` ${kucuk(m).replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

function temizle(ham: unknown, enCok: number): string {
  if (typeof ham !== "string") return "";
  // eslint-disable-next-line no-control-regex -- görünmez kontrol karakterlerini bilerek siliyoruz
  return ham.replace(/[\u0000-\u001f<>{}]/g, "").replace(/\s+/g, " ").trim().slice(0, enCok).trim();
}

function kayitGecerli(x: unknown): x is DefterKaydi {
  const k = x as Partial<DefterKaydi>;
  return (
    !!k &&
    typeof k.id === "string" &&
    typeof k.metin === "string" &&
    typeof k.yazanId === "string" &&
    typeof k.yazanAd === "string" &&
    (GONDERME_TURLERI as readonly string[]).includes(k.tur as string) &&
    (k.kisi === undefined || typeof k.kisi === "string")
  );
}

export class Defter {
  private kayitlar: DefterKaydi[];

  constructor(private readonly depo?: DefterDeposu) {
    let ham: unknown;
    try {
      ham = depo?.oku() ?? [];
    } catch {
      ham = [];
    }
    this.kayitlar = Array.isArray(ham)
      ? ham.filter(kayitGecerli).map((k) => ({ ...k, zaman: Number(k.zaman) || 0, kullanim: Number(k.kullanim) || 0 }))
      : [];
  }

  get sayi(): number {
    return this.kayitlar.length;
  }

  hepsi(): readonly DefterKaydi[] {
    return this.kayitlar;
  }

  /** Kayıt bu addaki kişiden söz ediyor mu: söz sahibi ya da lakap sahibi o mu, metinde adı geçiyor mu. */
  hakkinda(k: Gonderme, ad: string): boolean {
    const a = kelimeler(ad);
    if (a.trim() === "") return false;
    return (k.kisi !== undefined && kelimeler(k.kisi) === a) || kelimeler(k.metin).includes(a);
  }

  /** Kaydın adı geçen kişilerinden hangileri bu adlar arasında. */
  gecenler(k: Gonderme, adlar: readonly string[]): string[] {
    return adlar.filter((a) => this.hakkinda(k, a));
  }

  ekle(yazanId: string, yazanAd: string, ham: { tur?: unknown; metin?: unknown; kisi?: unknown }): DefterKaydi {
    const tur = ham.tur as GondermeTuru;
    if (!(GONDERME_TURLERI as readonly string[]).includes(tur)) throw new DefterHatasi("Türü seç");
    const metin = temizle(ham.metin, GONDERME_UZUNLUGU);
    if (metin.length < 3) throw new DefterHatasi("Biraz daha yaz");
    const kisi = temizle(ham.kisi, AD_UZUNLUGU) || undefined;
    if (tur === "lakap" && !kisi) throw new DefterHatasi("Lakap kimin?");
    if (kufurluMu(metin) || (kisi && kufurluMu(kisi))) throw new DefterHatasi("Bu olmaz, başka türlü yaz");
    if (this.kayitlar.filter((k) => k.yazanId === yazanId).length >= DEFTER_SINIRI.kisiBasina) throw new DefterHatasi("Defterde senin yerin doldu, eskilerden birini sil");
    if (this.kayitlar.length >= DEFTER_SINIRI.toplam) throw new DefterHatasi("Defter doldu");
    const anahtar = `${tur}|${kucuk(metin)}|${kucuk(kisi ?? "")}`;
    if (this.kayitlar.some((k) => `${k.tur}|${kucuk(k.metin)}|${kucuk(k.kisi ?? "")}` === anahtar)) throw new DefterHatasi("Bu defterde zaten var");
    const kayit: DefterKaydi = { id: rastgeleKimlik(10), tur, metin, ...(kisi ? { kisi } : {}), yazanId, yazanAd, zaman: Date.now(), kullanim: 0 };
    this.kayitlar.push(kayit);
    this.kaydet();
    return kayit;
  }

  /** Yazan, hakkında yazılan ya da oda sahibi siler. */
  sil(id: string, isteyen: { id: string; ad: string; host: boolean }): void {
    const k = this.kayitlar.find((x) => x.id === id);
    if (!k) throw new DefterHatasi("Bu kayıt artık yok");
    if (!isteyen.host && k.yazanId !== isteyen.id && kucuk(k.yazanAd) !== kucuk(isteyen.ad) && !this.hakkinda(k, isteyen.ad)) throw new DefterHatasi("Bunu yazan ya da hakkında yazılan silebilir");
    this.kayitlar = this.kayitlar.filter((x) => x.id !== id);
    this.kaydet();
  }

  kullanildi(ids: Iterable<string>): void {
    const kume = new Set(ids);
    let degisti = false;
    for (const k of this.kayitlar) {
      if (kume.has(k.id)) {
        k.kullanim++;
        degisti = true;
      }
    }
    if (degisti) this.kaydet();
  }

  /** Bir oyuncunun göreceği hali. */
  oge(k: DefterKaydi, ben: { id: string; ad: string }): DefterOgesi {
    return {
      id: k.id,
      tur: k.tur,
      metin: k.metin,
      ...(k.kisi ? { kisi: k.kisi } : {}),
      yazan: k.yazanAd,
      benim: k.yazanId === ben.id || kucuk(k.yazanAd) === kucuk(ben.ad),
      hakkimda: this.hakkinda(k, ben.ad),
    };
  }

  private kaydet(): void {
    try {
      this.depo?.yaz(this.kayitlar);
    } catch {
      /* depo dolu ya da yazılamıyor: bellekte devam */
    }
  }
}
