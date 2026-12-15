/**
 * Kişilik testi cevapları bu telefonda kalır; odaya her girişte gönderilir.
 * Oyun sonunda oyunun gözlemi (kaç kez çoğunlukla gittin, kaç kez kahraman oldun) profile küçük bir düzeltme olarak eklenir.
 */
import type { KisiselFinal, Profil } from "@yol/protokol";
import { soket } from "./baglanti";

const ANAHTAR = "yol-profil";
const OYUNLAR = "yol-profil-oyunlar";
const AYAR_SINIRI = 6;

export function profilOku(): Profil | undefined {
  try {
    const p = JSON.parse(localStorage.getItem(ANAHTAR) ?? "null") as Profil | null;
    return p && typeof p === "object" && p.cevaplar && typeof p.cevaplar === "object" ? p : undefined;
  } catch {
    return undefined;
  }
}

export function profilYaz(p: Profil): void {
  localStorage.setItem(ANAHTAR, JSON.stringify(p));
  profilGonder();
}

export function profilSil(): void {
  localStorage.removeItem(ANAHTAR);
}

/** Odadaysak profili gönderir. */
export function profilGonder(): void {
  const p = profilOku();
  if (p) soket.emit("oyuncu:profil", p);
}

/** Oyunun gözlemini profile bir kez ekler (aynı oyun iki kez sayılmaz). */
export function gozlemEkle(k: KisiselFinal): void {
  const p = profilOku();
  if (!p || k.kurayla) return;
  let oyunlar: string[];
  try {
    oyunlar = JSON.parse(localStorage.getItem(OYUNLAR) ?? "[]") as string[];
  } catch {
    oyunlar = [];
  }
  if (oyunlar.includes(k.oyun)) return;
  const ayar = { ...(p.ayar ?? {}) };
  for (const [e, v] of Object.entries(k.ayar)) ayar[e] = Math.max(-AYAR_SINIRI, Math.min(AYAR_SINIRI, (ayar[e] ?? 0) + v));
  localStorage.setItem(OYUNLAR, JSON.stringify([...oyunlar, k.oyun].slice(-30)));
  profilYaz({ ...p, ayar });
}
