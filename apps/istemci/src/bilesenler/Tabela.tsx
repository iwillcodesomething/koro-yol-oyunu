import type { ReactNode } from "react";

/** Otobüsün önündeki kehribar LED hat tabelası: oyunun imza öğesi. */
export function Tabela({ children, sag, alt }: { children: ReactNode; sag?: ReactNode; alt?: ReactNode }) {
  return (
    <div className="tabela" role="banner">
      <div className="tabela-ic">
        <div className="tabela-yazi">{children}</div>
        {sag && <div className="tabela-sag">{sag}</div>}
      </div>
      {alt && <div className="tabela-alt">{alt}</div>}
    </div>
  );
}
