import qrcode from "qrcode-generator";
import { useMemo } from "react";

/** Metni QR kod olarak çizer (SVG, harici kaynak yok). */
export function QrKod({ metin, boyut = 220 }: { metin: string; boyut?: number }) {
  const yol = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(metin);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { d, n: n + 4 };
  }, [metin]);
  return (
    <svg className="qr" width={boyut} height={boyut} viewBox={`0 0 ${yol.n} ${yol.n}`} role="img" aria-label="Katılım QR kodu" shapeRendering="crispEdges">
      <rect width={yol.n} height={yol.n} fill="#fff" />
      <path d={yol.d} fill="#000" />
    </svg>
  );
}
