/**
 * Yol Hikâyesi ekranları: karar anı ve sonuç.
 * Her ekran telefona sığar; kaydırma yok. Hikâye herkesin ekranında aynı anda ilerler.
 */
import { ekle } from "@yol/motor";
import type { OdaGorunumu, OyuncuOzeti, Yanit } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { Bas } from "../bilesenler/Oyuncu";
import { adBul, GecDugmesi, oyuncuBul } from "../bilesenler/ortak";
import { SahneResmi } from "../bilesenler/Sahne";
import { ses } from "../ses";

function yanitla(setHata: (h?: string) => void) {
  return (y: Yanit) => {
    if (y.tamam) setHata(undefined);
    else {
      ses.hata();
      setHata(y.hata ?? "Olmadı");
    }
  };
}

/** Kalabalıkta uzun ad listesi yerine kısa: "Ayşe, Burak ve 12 kişi". */
function adlarKisa(adlar: string[], enCok = 3): string {
  if (adlar.length <= 1) return adlar[0] ?? "";
  if (adlar.length <= enCok)
    return `${adlar.slice(0, -1).join(", ")} ve ${adlar.at(-1)}`;
  return `${adlar.slice(0, enCok - 1).join(", ")} ve ${adlar.length - enCok + 1} kişi`;
}

/** Kişi seçme ızgarası. Satırlar alanı paylaşır, kaydırma yok. */
function KisiIzgarasi({
  g,
  adaylar,
  secili,
  sec,
}: {
  g: OdaGorunumu;
  adaylar: string[];
  secili?: string;
  sec: (id: string) => void;
}) {
  const kisiler = adaylar
    .map((id) => oyuncuBul(g, id))
    .filter((o): o is OyuncuOzeti => !!o);
  const sutun = kisiler.length <= 4 ? 2 : 3;
  const satir = Math.max(1, Math.ceil(kisiler.length / sutun));
  return (
    <div
      className={`izgara s${sutun}`}
      style={{ gridTemplateRows: `repeat(${satir}, minmax(0, 1fr))` }}
    >
      {kisiler.map((o) => (
        <button
          key={o.id}
          className={`kisi ${secili === o.id ? "secili" : ""}`}
          aria-pressed={secili === o.id}
          onClick={() => {
            ses.tik();
            sec(o.id);
          }}
        >
          <Bas o={o} />
          <span className="kisi-ad">
            {o.ad}
            {o.tip && <small className="kisi-tip">{o.tip}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Ekranın üstü: sahnenin çizimi, yeri ve anlatımı. */
function SahneBasi({ g, kisa }: { g: OdaGorunumu; kisa?: boolean }) {
  const s = g.hikaye?.sahne;
  if (!s) return null;
  const dolu = !!(s.hatirlatma || s.gonderme || g.hikaye?.an);
  return (
    <header className={`durak-basi ${kisa ? "kisa" : ""} ${dolu ? "dolu" : ""} ${s.koro ? "koro-sahnesi" : ""}`}>
      {!kisa && <SahneResmi resim={s.resim} />}
      <div className="durak-yazi">
        <p className="durak-ad">
          <span className="durak-no">
            {s.no}/{s.toplam}
          </span>
          <span>{s.yer}</span>
          {s.ikiKat && (
            <span className="iki-kat">son sahne, puanlar iki kat</span>
          )}
        </p>
        {!kisa && s.hatirlatma && <p className="hatirlatma">{s.hatirlatma}</p>}
        {!kisa && <p className="hikaye-satiri giris">{s.anlatim}</p>}
        {!kisa && s.gonderme && <p className="gonderme">{s.gonderme}</p>}
        {!kisa && g.hikaye?.an && <p className="an-satiri">{g.hikaye.an}</p>}
      </div>
    </header>
  );
}

function yonerge(g: OdaGorunumu): { etiket: string; aciklama: string } {
  const s = g.hikaye!.sahne!;
  const r = g.hikaye!.secim!;
  const ko = oyuncuBul(g, s.kahraman);
  const kahraman = ko?.ad ?? "Biri";
  const kahramanTip = ko?.tip ? ` (${ko.tip})` : "";
  if (r.rolum === "izle")
    return { etiket: "İzliyorsun", aciklama: "Sonraki kararda sen de varsın." };
  if (s.tur === "grup")
    return {
      etiket: "Otobüs karar veriyor",
      aciklama: "Çoğunluk ne derse hikâye o yöne gider.",
    };
  if (s.tur === "kim")
    return {
      etiket: s.koro ? "Koronun defterinden: herkes birini seçiyor" : "Herkes birini seçiyor",
      aciklama: "En çok oyu alan hikâyenin yeni kahramanı olur.",
    };
  if (r.rolum === "kahraman")
    return {
      etiket: "Kahraman sensin",
      aciklama: "Kimseye göstermeden seç. Herkes seni tahmin ediyor.",
    };
  return {
    etiket: `Kahraman: ${kahraman}${kahramanTip}`,
    aciklama: `${kahraman} ne yapar? Tahmin et, bilirsen puan.`,
  };
}

export function Secim({ g }: { g: OdaGorunumu }) {
  const s = g.hikaye?.sahne;
  const r = g.hikaye?.secim;
  const [hata, setHata] = useState<string>();
  // İlk sahnede gizli dilek açık gelir; sonra şeride dokununca açılır.
  const [dilekAcik, setDilekAcik] = useState(s?.no === 1);
  const kahramanim = r?.rolum === "kahraman";
  const no = s?.no;
  useEffect(() => {
    if (kahramanim) ses.sira();
    else ses.el();
  }, [kahramanim, no]);
  if (!s || !r) return null;
  const sec = (secim: string) =>
    soket.emit("oyun:sec", { secim }, yanitla(setHata));
  const y = yonerge(g);
  const dilek = g.hikaye?.dilek;
  const isaret = (i: number) => r.isaretler?.[i];
  return (
    <div className={`ekran secim tur-${s.tur}`}>
      <SahneBasi g={g} />
      <div className="soru-blok">
        <p className="etiket">{y.etiket}</p>
        <h1 className="soru-metni">{s.soru}</h1>
        <p className="aciklama">
          {r.secimim !== undefined
            ? "Seçtin. Süre bitene kadar değiştirebilirsin."
            : y.aciklama}
        </p>
      </div>
      {r.rolum === "izle" ? (
        <div className="izgara-bos" />
      ) : r.adaylar ? (
        <KisiIzgarasi g={g} adaylar={r.adaylar} secili={r.secimim} sec={sec} />
      ) : (
        <div className="secenekler">
          {(r.secenekler ?? []).map((m, i) => (
            <button
              key={m}
              className={`secenek ${r.secimim === String(i) ? "secili" : ""}`}
              aria-pressed={r.secimim === String(i)}
              onClick={() => {
                ses.tik();
                sec(String(i));
              }}
            >
              {m}
              {isaret(i) && <small className={`isaret ${isaret(i)}`}>{isaret(i) === "yarar" ? "dileğine yarar" : "dileğine ters"}</small>}
            </button>
          ))}
        </div>
      )}
      <footer className="alt">
        {hata && <p className="hata">{hata}</p>}
        <p className="secen-sayi">
          <span>
            {r.secen}/{r.toplam} seçti
          </span>
          {dilek && (
            <button className={`dilek-serit ${dilek.tutuyor ? "tutuyor" : ""}`} aria-expanded={dilekAcik} onClick={() => setDilekAcik((x) => !x)}>
              Gizli dileğin {dilek.tutuyor ? "şu an tutuyor" : "henüz tutmuyor"}
            </button>
          )}
        </p>
        {dilek && dilekAcik && (
          <p className="dilek-acik" onClick={() => setDilekAcik(false)}>
            Gizli dileğin, kimseye söyleme: <b>{dilek.metin}</b> Tutarsa finalde +150.
          </p>
        )}
        <GecDugmesi g={g} yazi="Süre doldu say" />
      </footer>
    </div>
  );
}

interface Cubuk {
  ad: string;
  sayi: number;
  kazanan: boolean;
  benim: boolean;
}

/** Oy dağılımı: her seçenek bir çubuk, kazanan vurgulu. */
function Cubuklar({ satirlar, baslik }: { satirlar: Cubuk[]; baslik: string }) {
  const toplam = Math.max(
    1,
    satirlar.reduce((t, x) => t + x.sayi, 0),
  );
  return (
    <>
      <p className="cubuk-baslik">{baslik}</p>
      <ul className="cubuklar">
        {satirlar.map((x) => (
          <li
            key={x.ad}
            className={`${x.kazanan ? "kazanan" : ""} ${x.benim ? "benim" : ""}`}
          >
            <span
              className="cubuk"
              style={{ width: `${Math.round((x.sayi / toplam) * 100)}%` }}
            />
            <span className="cubuk-ad">{x.ad}</span>
            <span className="cubuk-sayi">{x.sayi}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Sonuç bir an bekletilir: önce oylar sayılır, sonra açılır. */
const BEKLETME_MS = 1_700;

export function Sonuc({ g }: { g: OdaGorunumu }) {
  const r = g.hikaye?.sonuc;
  const kazandim = (r?.puanlar[g.ben.id] ?? 0) > 0;
  const no = g.hikaye?.sahne?.no;
  const [acildi, setAcildi] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (acildi) return;
    ses.tik();
    const t = setTimeout(() => setAcildi(true), BEKLETME_MS);
    return () => clearTimeout(t);
  }, [acildi]);
  useEffect(() => {
    if (!acildi) return;
    if (kazandim) ses.acilis();
    else ses.kart();
  }, [kazandim, no, acildi]);
  const s = g.hikaye?.sahne;
  if (!r || !s) return null;
  if (!acildi) {
    const toplam = r.dagilim.reduce((t, x) => t + x.sayi, 0);
    return (
      <div className={`ekran sonuc-ekrani bekliyor tur-${r.tur}`}>
        <SahneBasi g={g} kisa />
        <section className="sonuc">
          <p className="etiket">{r.tur === "kahraman" ? "Kahraman ne seçti?" : r.tur === "kim" ? "Kim seçildi?" : "Otobüs ne dedi?"}</p>
          <h1 className="soru-metni">{r.soru}</h1>
          <p className="sayiliyor">
            {toplam} {r.tur === "kahraman" ? "tahmin" : "oy"} sayılıyor
            <span className="noktalar" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          </p>
        </section>
      </div>
    );
  }
  const benim = r.puanlar[g.ben.id] ?? 0;
  const kahraman = adBul(g, s.kahraman);
  let ust: string;
  let alt: string;
  let govde;
  if (r.tur === "kim") {
    const o = r.kisi ? oyuncuBul(g, r.kisi) : undefined;
    const ilkler: Cubuk[] = r.dagilim.slice(0, 3).map((d) => ({
      ad: adBul(g, d.anahtar),
      sayi: d.sayi,
      kazanan: d.anahtar === r.kisi,
      benim: d.anahtar === r.secimim,
    }));
    ust = "Otobüs seçti";
    alt =
      r.kisi === g.ben.id
        ? "Hikâyenin kahramanı artık sensin."
        : r.secimim && r.secimim === r.kisi
          ? "Sen de onu seçtin."
          : "";
    govde = (
      <>
        {o && (
          <p className="yildiz">
            <Bas o={o} boy="buyuk" />
            <span>{o.ad}</span>
          </p>
        )}
        {ilkler.length > 1 && (
          <Cubuklar satirlar={ilkler} baslik="En çok oy alanlar" />
        )}
      </>
    );
  } else {
    const secenekler = r.secenekler ?? [];
    const benKahraman = r.tur === "kahraman" && g.ben.id === s.kahraman;
    const satirlar: Cubuk[] = secenekler.map((ad, i) => ({
      ad,
      sayi: r.dagilim.find((d) => d.anahtar === String(i))?.sayi ?? 0,
      kazanan: i === r.secilen,
      benim: !benKahraman && r.secimim === String(i),
    }));
    if (r.tur === "grup") {
      ust = "Otobüs seçti";
      alt =
        r.secimim === undefined
          ? ""
          : r.secimim === String(r.secilen)
            ? "Çoğunluktaydın."
            : "Azınlıkta kaldın.";
    } else {
      ust = benKahraman ? "Sen seçtin" : `${kahraman} seçti`;
      const bilenler = r.dogrular.map((id) => adBul(g, id));
      alt = bilenler.length
        ? `Bilen: ${adlarKisa(bilenler)}`
        : `Kimse ${ekle(kahraman, "i", true)} bilemedi.`;
    }
    govde = (
      <>
        <p className="secilen">{secenekler[r.secilen] ?? ""}</p>
        <Cubuklar
          satirlar={satirlar}
          baslik={r.tur === "grup" ? "Oylar" : "Tahminler"}
        />
      </>
    );
  }
  const sonraki = r.kahraman === g.ben.id ? "sen" : adBul(g, r.kahraman);
  return (
    <div className={`ekran sonuc-ekrani tur-${r.tur}`}>
      <SahneBasi g={g} kisa />
      <section className="sonuc">
        <p className="etiket">{ust}</p>
        {govde}
        <p className="hikaye-satiri">{r.satir}</p>
        <p className="bilenler">
          <span>{alt}</span>
          {benim > 0 && <span className="puan-artis">+{benim}</span>}
        </p>
        {(r.hatirlanacak || r.dilegim) && (
          <p className="iz-satiri">
            {r.hatirlanacak && <span>Bu karar hatırlanacak.</span>}
            {r.dilegim && <span className={`dilek-flas ${r.dilegim}`}>{r.dilegim === "yaklasti" ? "Gizli dileğin yaklaştı" : "Gizli dileğin uzaklaştı"}</span>}
          </p>
        )}
      </section>
      <footer className="alt">
        {s.no < s.toplam && (
          <p className="sonraki">
            Sonraki sahnenin kahramanı: <b>{sonraki}</b>
          </p>
        )}
        <GecDugmesi
          g={g}
          yazi={s.no >= s.toplam ? "Sona geç" : "Sonraki sahne"}
        />
      </footer>
    </div>
  );
}
