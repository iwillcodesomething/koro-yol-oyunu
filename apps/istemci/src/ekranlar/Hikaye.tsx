/**
 * Yol Hikâyesi ekranları: tanışma, soru, açılış.
 * Her ekran telefona sığar; kaydırma yok. Oyun ağızdan oynanır, telefon soruyu ve cevabı tutar.
 */
import { ekle } from "@yol/motor";
import { CEVAP_UZUNLUGU, type OdaGorunumu, type OyuncuOzeti, type Yanit } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { Bas, Bekleyenler } from "../bilesenler/Oyuncu";
import { adBul, adlariBagla, GecDugmesi, grubum, oyuncuBul } from "../bilesenler/ortak";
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

/** Kişi seçme ızgarası. Satırlar alanı paylaşır, kaydırma yok. */
function KisiIzgarasi({
  g,
  adaylar,
  secili,
  sirali,
  sec,
  kapali,
}: {
  g: OdaGorunumu;
  adaylar: string[];
  secili: string[];
  sirali?: boolean;
  sec: (id: string) => void;
  kapali?: boolean;
}) {
  const kisiler = adaylar.map((id) => oyuncuBul(g, id)).filter((o): o is OyuncuOzeti => !!o);
  const sutun = kisiler.length <= 4 ? 2 : kisiler.length <= 9 ? 3 : 4;
  const satir = Math.max(1, Math.ceil(kisiler.length / sutun));
  return (
    <div className={`izgara s${sutun}`} style={{ gridTemplateRows: `repeat(${satir}, minmax(0, 1fr))` }}>
      {kisiler.map((o) => {
        const sira = secili.indexOf(o.id);
        return (
          <button
            key={o.id}
            className={`kisi ${sira >= 0 ? "secili" : ""}`}
            disabled={kapali}
            aria-pressed={sira >= 0}
            onClick={() => {
              ses.tik();
              sec(o.id);
            }}
          >
            <Bas o={o} />
            <span className="kisi-ad">{o.ad}</span>
            {sirali && sira >= 0 && <span className="kisi-sira">{sira + 1}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Ekranın üstü: durağın çizimi, adı ve açılış cümlesi. */
function DurakBasi({ g, kisa }: { g: OdaGorunumu; kisa?: boolean }) {
  const d = g.hikaye?.durak;
  if (!d) return null;
  return (
    <header className={`durak-basi ${kisa ? "kisa" : ""}`}>
      {!kisa && <SahneResmi resim={d.resim} />}
      <div className="durak-yazi">
        <p className="durak-ad">
          <span className="durak-no">
            {d.no}/{d.toplam}
          </span>
          <span>{d.yer}</span>
          {d.ikiKat && <span className="iki-kat">puanlar iki kat</span>}
        </p>
        {!kisa && <p className="hikaye-satiri giris">{d.giris}</p>}
      </div>
    </header>
  );
}

export function Tanisma({ g }: { g: OdaGorunumu }) {
  const t = g.hikaye?.tanisma;
  const [metin, setMetin] = useState("");
  const [hata, setHata] = useState<string>();
  if (!t) return null;
  const gonder = (m: string) => {
    ses.onay();
    soket.emit("oyun:cevap", { metin: m }, yanitla(setHata));
  };
  return (
    <div className="ekran tanisma">
      <SahneResmi resim="otobus" />
      <div className="orta-blok">
        <p className="etiket">Yola çıkmadan</p>
        <h1 className="soru-metni">{t.soru}</h1>
        {t.cevabim === undefined ? (
          <>
            <form
              className="cevap-formu"
              onSubmit={(e) => {
                e.preventDefault();
                if (metin.trim()) gonder(metin.trim());
              }}
            >
              <input
                value={metin}
                maxLength={CEVAP_UZUNLUGU}
                placeholder="Örnek: bir paket çekirdek"
                aria-label="Cevabın"
                enterKeyHint="send"
                onChange={(e) => setMetin(e.target.value)}
              />
              <button className="dugme ana" disabled={!metin.trim()}>
                Yaz
              </button>
            </form>
            <p className="aciklama">Cevabın yolda bir yerde hikâyeye girer.</p>
            <button className="dugme sade" onClick={() => gonder("")}>
              Aklıma bir şey gelmedi
            </button>
          </>
        ) : (
          <p className="aciklama">{t.cevabim ? `Not aldım: ${t.cevabim}.` : "Sana bir şey uydururum."} Diğerleri yazıyor.</p>
        )}
        {hata && <p className="hata">{hata}</p>}
      </div>
      <footer className="alt">
        <Bekleyenler oyuncular={g.oyuncular} yazi="yazdı" />
        <GecDugmesi g={g} yazi="Beklemeden başla" />
      </footer>
    </div>
  );
}

function soruYonergesi(g: OdaGorunumu): string {
  const s = g.hikaye!.soru!;
  const kaptan = s.kaptan ? adBul(g, s.kaptan) : "";
  if (s.rolum === "izle") return "Bu soruyu izliyorsun. Sonraki durakta sen de varsın.";
  if (s.rolum === "kaptan")
    return s.tur === "sirala" ? "Soruyu yüksek sesle oku. İlk üçü sırayla seç, kimseye gösterme." : "Soruyu yüksek sesle oku. Cevabını kimseye göstermeden seç.";
  if (s.rolum === "tahmin") return s.tur === "sirala" ? `${ekle(kaptan, "in", true)} bir numarası kim? Tahmin et.` : `${kaptan} kimi seçti? Tahmin et.`;
  return "Sen kimi seçersin? Kendine oy veremezsin.";
}

function soruEtiketi(g: OdaGorunumu): string {
  const s = g.hikaye!.soru!;
  if (s.tur === "herkes") return "Herkes oy veriyor";
  const kaptan = s.kaptan ? adBul(g, s.kaptan) : "";
  if (s.rolum === "kaptan") return s.tur === "sirala" ? "Kaptan sensin, ilk üç" : "Kaptan sensin";
  return s.tur === "sirala" ? `Kaptan ${kaptan}, ilk üç` : `Kaptan ${kaptan}`;
}

export function Soru({ g }: { g: OdaGorunumu }) {
  const s = g.hikaye?.soru;
  const [sira, setSira] = useState<string[]>([]);
  const [hata, setHata] = useState<string>();
  const kaptanim = s?.rolum === "kaptan";
  useEffect(() => {
    if (kaptanim) ses.sira();
    else ses.el();
  }, [kaptanim]);
  if (!s) return null;
  const siralama = s.rolum === "kaptan" && s.tur === "sirala";
  const gereken = siralama ? Math.min(3, s.adaylar.length) : 1;
  const gonderildi = !!s.secimim;
  const secili = siralama && !gonderildi ? sira : (s.secimim ?? []);

  const sec = (id: string) => {
    if (siralama) {
      if (gonderildi) return;
      setSira((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length < gereken ? [...x, id] : x));
      return;
    }
    soket.emit("oyun:sec", { kisiler: [id] }, yanitla(setHata));
  };

  return (
    <div className="ekran soru">
      <DurakBasi g={g} />
      <div className="soru-blok">
        <p className="etiket">{soruEtiketi(g)}</p>
        <h1 className="soru-metni">{s.metin}</h1>
        <p className="aciklama">{gonderildi && !siralama ? "Seçtin. Süre bitene kadar değiştirebilirsin." : soruYonergesi(g)}</p>
      </div>
      {s.rolum === "izle" ? (
        <div className="izgara-bos" />
      ) : (
        <KisiIzgarasi g={g} adaylar={s.adaylar} secili={secili} sirali={siralama} sec={sec} kapali={siralama && gonderildi} />
      )}
      <footer className="alt">
        {hata && <p className="hata">{hata}</p>}
        {siralama && !gonderildi ? (
          <button
            className="dugme ana genis"
            disabled={sira.length !== gereken}
            onClick={() => {
              ses.onay();
              soket.emit("oyun:sec", { kisiler: sira }, yanitla(setHata));
            }}
          >
            {sira.length === gereken ? "Sıralamayı gönder" : `${gereken - sira.length} kişi daha seç`}
          </button>
        ) : (
          <Bekleyenler oyuncular={grubum(g)} />
        )}
        <GecDugmesi g={g} yazi="Süre doldu say" />
      </footer>
    </div>
  );
}

/** Açılışın üst yarısı: cevap, hikâye satırı, bilenler. */
function Sonuc({ g }: { g: OdaGorunumu }) {
  const a = g.hikaye!.acilis!;
  const yildiz = oyuncuBul(g, a.yildiz);
  const kaptan = a.kaptan ? adBul(g, a.kaptan) : "";
  const dogrular = a.dogrular.map((id) => adBul(g, id));
  const benim = a.puanlar[g.ben.id] ?? 0;
  let ust: string;
  if (a.tur === "herkes") ust = a.oylar?.[0] ? `En çok oy, ${a.oylar[0].sayi} oy` : "Oy çıkmadı";
  else if (a.tur === "sirala") ust = `${ekle(kaptan, "in", true)} ilk üçü`;
  else ust = `${ekle(kaptan, "in", true)} cevabı`;
  let bilen: string;
  if (a.tur === "herkes") bilen = dogrular.length ? `Çoğunlukla aynı oyu veren: ${adlariBagla(dogrular)}` : "Herkes başka birini seçti";
  else bilen = dogrular.length ? `Bilen: ${adlariBagla(dogrular)}` : "Kimse bilemedi";
  return (
    <section className="sonuc">
      <p className="etiket">{ust}</p>
      {a.tur === "sirala" ? (
        <ol className="ilk-uc">
          {[a.yildiz, a.ikinci, a.ucuncu].map((id, i) => {
            const o = id ? oyuncuBul(g, id) : undefined;
            return o ? (
              <li key={o.id}>
                <span className="no">{i + 1}</span>
                <Bas o={o} boy="kucuk" />
                <span>{o.ad}</span>
              </li>
            ) : null;
          })}
        </ol>
      ) : (
        yildiz && (
          <p className="yildiz">
            <Bas o={yildiz} boy="buyuk" />
            <span>{yildiz.ad}</span>
          </p>
        )
      )}
      <p className="hikaye-satiri">{a.satir}</p>
      <p className="bilenler">
        <span>{bilen}</span>
        {benim > 0 && <span className="puan-artis">+{benim}</span>}
      </p>
    </section>
  );
}

export function Acilis({ g }: { g: OdaGorunumu }) {
  const a = g.hikaye?.acilis;
  const [secenek, setSecenek] = useState<number>();
  const [hata, setHata] = useState<string>();
  const kazandim = (a?.puanlar[g.ben.id] ?? 0) > 0;
  useEffect(() => {
    if (kazandim) ses.acilis();
    else ses.kart();
  }, [kazandim]);
  const hamleVar = !!a?.hamle;
  useEffect(() => {
    if (hamleVar) ses.onay();
  }, [hamleVar]);
  if (!a) return null;
  const benYildiz = a.yildiz === g.ben.id;
  const yildizAd = adBul(g, a.yildiz);

  const hamleYap = (no: number, kisi?: string) => {
    ses.onay();
    soket.emit("oyun:hamle", { no, ...(kisi ? { kisi } : {}) }, yanitla(setHata));
  };

  // Yıldız birini seçen bir hamle seçtiyse ekran kişi ızgarasına döner.
  if (benYildiz && a.secenekler && !a.hamle && secenek !== undefined) {
    const s = a.secenekler.find((x) => x.no === secenek);
    const digerleri = grubum(g)
      .filter((o) => o.id !== g.ben.id)
      .map((o) => o.id);
    return (
      <div className="ekran acilis kisi-sec">
        <DurakBasi g={g} kisa />
        <div className="soru-blok">
          <p className="etiket">{s?.metin}</p>
          <h1 className="soru-metni">Kimi?</h1>
        </div>
        <KisiIzgarasi g={g} adaylar={digerleri} secili={[]} sec={(id) => hamleYap(secenek, id)} />
        <footer className="alt">
          {hata && <p className="hata">{hata}</p>}
          <button className="dugme sade" onClick={() => setSecenek(undefined)}>
            Vazgeç
          </button>
        </footer>
      </div>
    );
  }

  let alt;
  if (a.hamle) {
    alt = (
      <section className="hamle">
        <p className="hikaye-satiri">{a.hamle.satir}</p>
        {a.sonrakiKaptan && (
          <p className="sonraki">
            Sonraki durağın kaptanı: <b>{a.sonrakiKaptan === g.ben.id ? "sen" : adBul(g, a.sonrakiKaptan)}</b>
          </p>
        )}
      </section>
    );
  } else if (benYildiz && a.secenekler) {
    alt = (
      <section className="hamle">
        <p className="etiket">Hikâyede sıra sende. Ne yapıyorsun?</p>
        <div className="hamle-dugmeler">
          {a.secenekler.map((s) => (
            <button
              key={s.no}
              className="dugme ikincil"
              onClick={() => {
                ses.tik();
                if (s.kisi) setSecenek(s.no);
                else hamleYap(s.no);
              }}
            >
              {s.metin}
            </button>
          ))}
        </div>
        {hata && <p className="hata">{hata}</p>}
      </section>
    );
  } else {
    alt = (
      <section className="hamle">
        <p className="aciklama">{yildizAd} ne yapacağını seçiyor.</p>
      </section>
    );
  }

  return (
    <div className="ekran acilis">
      <DurakBasi g={g} kisa />
      <Sonuc g={g} />
      {alt}
      <footer className="alt">
        <GecDugmesi g={g} yazi={a.hamle ? "Sonraki durak" : "Beklemeden geç"} />
      </footer>
    </div>
  );
}
