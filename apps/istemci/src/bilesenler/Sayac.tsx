import { useEffect, useRef, useState } from "react";
import { ses } from "../ses";

/** Kalan süre: tabelada LED rakamlar, altta eriyen şerit. Son 5 saniye tıklar. */
export function useKalan(kalanMs: number | undefined, alinma: number) {
  const [simdi, setSimdi] = useState(() => performance.now());
  useEffect(() => {
    if (kalanMs === undefined) return;
    const t = setInterval(() => setSimdi(performance.now()), 200);
    return () => clearInterval(t);
  }, [kalanMs]);
  if (kalanMs === undefined) return undefined;
  return Math.max(0, kalanMs - (simdi - alinma));
}

export function Sayac({ kalanMs, alinma, sesli = true }: { kalanMs?: number; alinma: number; sesli?: boolean }) {
  const kalan = useKalan(kalanMs, alinma);
  const saniye = kalan === undefined ? undefined : Math.ceil(kalan / 1000);
  const son = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!sesli || saniye === undefined || saniye === son.current) return;
    son.current = saniye;
    if (saniye > 0 && saniye <= 5) ses.saniye();
  }, [saniye, sesli]);
  if (saniye === undefined) return null;
  return (
    <span className={`sayac ${saniye <= 5 ? "acil" : ""}`} role="timer" aria-label={`${saniye} saniye kaldı`}>
      {String(saniye).padStart(2, "0")}
    </span>
  );
}

export function SureSeridi({ kalanMs, sureMs, alinma }: { kalanMs?: number; sureMs?: number; alinma: number }) {
  const kalan = useKalan(kalanMs, alinma);
  if (kalan === undefined || !sureMs) return null;
  return (
    <div className="sure-seridi" aria-hidden>
      <div style={{ transform: `scaleX(${Math.min(1, kalan / sureMs)})` }} />
    </div>
  );
}
