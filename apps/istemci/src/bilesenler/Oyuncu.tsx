import type { OyuncuOzeti } from "@yol/protokol";
import type { ReactNode } from "react";

/** Adın baş harfleri: "Ayşe" → "A", "Ali Rıza" → "AR". */
export function basHarf(ad: string): string {
  const parcalar = ad.replace(/^Bot\s+/, "").trim().split(/\s+/).filter(Boolean);
  const harfler = parcalar.slice(0, 2).map((p) => p[0]!.toLocaleUpperCase("tr-TR"));
  return harfler.join("") || "?";
}

/** Baş harfli yuvarlak; rengi otobüsünden ya da takımından gelir. */
export function Bas({ o, boy = "orta" }: { o: OyuncuOzeti; boy?: "kucuk" | "orta" | "buyuk" }) {
  return (
    <span className={`bas g${o.grup} ${boy} ${o.bagli ? "" : "kopuk"}`} aria-hidden>
      {basHarf(o.ad)}
    </span>
  );
}

/** Baş harf ve ad yan yana. */
export function OyuncuRozeti({ o, ben, ek }: { o: OyuncuOzeti; ben?: boolean; ek?: ReactNode }) {
  return (
    <span className={`oyuncu ${o.bagli ? "" : "kopuk"} ${ben ? "ben" : ""}`}>
      <Bas o={o} boy="kucuk" />
      <span className="oyuncu-ad">{o.ad}</span>
      {ek}
    </span>
  );
}

/** Kaç kişinin işini bitirdiğini gösteren ince satır. */
export function Bekleyenler({ oyuncular, yazi = "seçti" }: { oyuncular: OyuncuOzeti[]; yazi?: string }) {
  const hazir = oyuncular.filter((o) => o.tamam).length;
  return (
    <div className="bekleyenler" aria-label={`${oyuncular.length} kişiden ${hazir} kişi ${yazi}`}>
      <div className="bekleyen-sira">
        {oyuncular.map((o) => (
          <span key={o.id} className={`bekleyen ${o.tamam ? "tamam" : ""}`} title={o.ad} />
        ))}
      </div>
      <span className="bekleyen-sayi">
        {hazir}/{oyuncular.length} {yazi}
      </span>
    </div>
  );
}
