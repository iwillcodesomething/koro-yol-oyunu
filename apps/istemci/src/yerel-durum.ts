import { useSyncExternalStore } from "react";

/** Bu telefonda açılan odanın ağ adresleri (yalnızca oda sahibinin uygulamasında dolu). */
export interface YerelOdaBilgisi {
  port: number;
  adresler: string[];
}

let bilgi: YerelOdaBilgisi | undefined;
const aboneler = new Set<() => void>();

export function yerelOdaGuncelle(yeni: YerelOdaBilgisi) {
  if (bilgi && bilgi.port === yeni.port && bilgi.adresler.join() === yeni.adresler.join()) return;
  bilgi = yeni;
  for (const f of aboneler) f();
}

export function useYerelOda(): YerelOdaBilgisi | undefined {
  return useSyncExternalStore(
    (f) => {
      aboneler.add(f);
      return () => aboneler.delete(f);
    },
    () => bilgi,
  );
}
