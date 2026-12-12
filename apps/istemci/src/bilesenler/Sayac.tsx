import { useEffect, useState } from "react";

/** Sunucunun gönderdiği kalan süreden geri sayar. */
export function Sayac({ kalanMs, alinma, toplamMs }: { kalanMs?: number; alinma: number; toplamMs: number }) {
  const [simdi, setSimdi] = useState(() => performance.now());
  useEffect(() => {
    const t = setInterval(() => setSimdi(performance.now()), 250);
    return () => clearInterval(t);
  }, []);
  if (kalanMs === undefined) return null;
  const kalan = Math.max(0, kalanMs - (simdi - alinma));
  const saniye = Math.ceil(kalan / 1000);
  const oran = Math.min(1, kalan / toplamMs);
  return (
    <div className={`sayac ${saniye <= 5 ? "acil" : ""}`} role="timer" aria-label={`${saniye} saniye kaldı`}>
      <div className="sayac-cubuk" style={{ width: `${oran * 100}%` }} />
      <span>{saniye} sn</span>
    </div>
  );
}
