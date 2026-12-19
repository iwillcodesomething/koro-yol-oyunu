/**
 * Odaları ve bağlantıları yöneten, taşıma katmanından bağımsız sunucu çekirdeği.
 * Aynı kod hem Node sunucusunda (Socket.IO) hem de oda sahibinin telefonunda
 * (Android uygulamasının içindeki yerel sunucu) çalışır.
 */
import type { Icerik } from "@yol/motor";
import type { SunucuOlaylari, Yanit } from "@yol/protokol";
import { Defter } from "./defter";
import { odaKoduUret } from "./kimlik";
import { guvenli, Oda, OdaHatasi, VARSAYILAN_SURELER, type Sureler } from "./oda";

/** Bir istemciye mesaj gönderebilen herhangi bir bağlantı. */
export interface Gonderici {
  gonder<E extends keyof SunucuOlaylari>(ad: E, veri: Parameters<SunucuOlaylari[E]>[0]): void;
}

export type Yanitla = (y: Yanit) => void;

const kimlikGecerli = (id: unknown): id is string =>
  typeof id === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(id) && !id.startsWith("bot-");

const nesne = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export class OdaYoneticisi {
  readonly sureler: Sureler;
  private readonly odalar = new Map<string, Oda>();
  private readonly uyeler = new Map<string, Set<Gonderici>>();
  /** Oda → son yayın zamanı ve bekleyen yayın (yayın aralığı için). */
  private readonly yayinlar = new Map<string, { son: number; faz?: string; zaman?: ReturnType<typeof setTimeout> }>();

  constructor(
    private readonly icerik: Icerik,
    sureler: Partial<Sureler> = {},
    /** Verilirse bütün odalar aynı gönderme defterini kullanır (oda sahibinin telefonunda kalıcı). */
    private readonly defter?: Defter,
  ) {
    this.sureler = { ...VARSAYILAN_SURELER, ...sureler };
  }

  odaSayisi(): number {
    return this.odalar.size;
  }

  oda(kod: string): Oda | undefined {
    return this.odalar.get(kod);
  }

  /** Yeni bir bağlantı için oturum açar. */
  oturumAc(g: Gonderici): Oturum {
    return new Oturum(this, g);
  }

  /** Uzun süredir kimsenin bağlı olmadığı odaları kapatır. */
  temizle(omurMs: number, simdi = Date.now()): void {
    for (const [kod, oda] of this.odalar) {
      if (!oda.bagliInsanVarMi() && simdi - oda.sonEtkinlik > omurMs) {
        oda.kapat();
        this.odalar.delete(kod);
      }
    }
  }

  /** Süresi geçmiş zamanlayıcıları çalıştırır (telefonda arka planda yavaşlayan zamanlayıcılar için). */
  zamanKontrol(): void {
    const simdi = Date.now();
    for (const oda of this.odalar.values()) oda.zamanKontrol(simdi);
    for (const [kod, y] of this.yayinlar) {
      const oda = this.odalar.get(kod);
      if (y.zaman && oda && simdi - y.son >= (this.sureler.yayinAraligiMs ?? 0)) {
        clearTimeout(y.zaman);
        y.zaman = undefined;
        y.son = simdi;
        y.faz = oda.fazAnahtari();
        this.hemenYayinla(oda);
      }
    }
  }

  kapat(): void {
    for (const y of this.yayinlar.values()) clearTimeout(y.zaman);
    this.yayinlar.clear();
    for (const oda of this.odalar.values()) oda.kapat();
    this.odalar.clear();
    this.uyeler.clear();
  }

  // ---- Oturumların kullandığı iç işlemler ----

  /** @internal */
  odaKur(hostId: string, ad: string): Oda {
    const kod = odaKoduUret((k) => this.odalar.has(k));
    const oda = new Oda(kod, hostId, ad, this.icerik, this.sureler, (o) => this.yayinla(o), this.defter ?? new Defter());
    oda.duyuru = (metin) => this.duyur(oda, metin);
    this.odalar.set(kod, oda);
    return oda;
  }

  /** @internal */
  uyeEkle(kod: string, id: string, g: Gonderici): void {
    const anahtar = `${kod}:${id}`;
    let kume = this.uyeler.get(anahtar);
    if (!kume) this.uyeler.set(anahtar, (kume = new Set()));
    kume.add(g);
  }

  /** @internal Üyeliği kaldırır; o oyuncunun başka bağlantısı kalmadıysa true döner. */
  uyeCikar(kod: string, id: string, g: Gonderici): boolean {
    const anahtar = `${kod}:${id}`;
    const kume = this.uyeler.get(anahtar);
    if (!kume) return true;
    kume.delete(g);
    if (kume.size === 0) {
      this.uyeler.delete(anahtar);
      return true;
    }
    return false;
  }

  private duyur(oda: Oda, metin: string): void {
    for (const id of oda.oyuncuKimlikleri()) {
      for (const b of this.uyeler.get(`${oda.kod}:${id}`) ?? []) b.gonder("bildirim", { metin });
    }
  }

  private yayinla(oda: Oda): void {
    const aralik = this.sureler.yayinAraligiMs ?? 0;
    if (aralik <= 0) return this.hemenYayinla(oda);
    const y = this.yayinlar.get(oda.kod) ?? { son: 0 };
    this.yayinlar.set(oda.kod, y);
    const faz = oda.fazAnahtari();
    const gonder = () => {
      clearTimeout(y.zaman);
      y.zaman = undefined;
      y.son = Date.now();
      y.faz = oda.fazAnahtari();
      if (this.odalar.get(oda.kod) === oda) this.hemenYayinla(oda);
    };
    // Faz değişikliği hiç bekletilmez: kısa bir faz yayında atlanmasın.
    if (faz !== y.faz || y.son + aralik <= Date.now()) return gonder();
    y.zaman ??= setTimeout(gonder, y.son + aralik - Date.now());
  }

  private hemenYayinla(oda: Oda): void {
    for (const id of oda.oyuncuKimlikleri()) {
      const kume = this.uyeler.get(`${oda.kod}:${id}`);
      if (!kume?.size) continue;
      const g = oda.gorunum(id);
      for (const b of kume) b.gonder("durum", g);
    }
  }
}

/** Tek bir bağlantının oturumu: gelen olayları odaya iletir. */
export class Oturum {
  kod?: string;
  oyuncuId?: string;

  constructor(
    private readonly yonetici: OdaYoneticisi,
    private readonly g: Gonderici,
  ) {}

  private odaAl(): Oda {
    const oda = this.kod ? this.yonetici.oda(this.kod) : undefined;
    if (!oda || !this.oyuncuId) throw new OdaHatasi("Bir odada değilsin");
    return oda;
  }

  private bagla(oda: Oda, id: string): void {
    if (this.kod && this.oyuncuId && (this.kod !== oda.kod || this.oyuncuId !== id)) {
      this.yonetici.uyeCikar(this.kod, this.oyuncuId, this.g);
    }
    this.kod = oda.kod;
    this.oyuncuId = id;
    this.yonetici.uyeEkle(oda.kod, id, this.g);
    this.g.gonder("durum", oda.gorunum(id));
  }

  /** İstemciden gelen bir olayı işler. Yanıt bekleyen olaylarda `yanitla` çağrılır. */
  olay(ad: string, hamVeri: unknown, yanitla?: Yanitla): void {
    const cevap = yanitla ?? (() => {});
    const veri = nesne(hamVeri);
    const islem = (is: (oda: Oda, id: string) => void) => {
      const y = guvenli(() => is(this.odaAl(), this.oyuncuId!));
      if (!y.tamam && y.hata) this.g.gonder("bildirim", { metin: y.hata });
    };

    switch (ad) {
      case "oda:olustur": {
        let oda: Oda | undefined;
        const y = guvenli(() => {
          if (!kimlikGecerli(veri.oyuncuId)) throw new OdaHatasi("Cihaz kimliği geçersiz");
          oda = this.yonetici.odaKur(veri.oyuncuId, String(veri.ad ?? ""));
        });
        if (oda) {
          this.bagla(oda, veri.oyuncuId as string);
          cevap({ ...y, kod: oda.kod });
        } else cevap(y);
        return;
      }
      case "oda:katil": {
        const kod = typeof veri.kod === "string" ? veri.kod.trim().toLocaleUpperCase("tr-TR") : "";
        const oda = this.yonetici.oda(kod);
        const y = guvenli(() => {
          if (!kimlikGecerli(veri.oyuncuId)) throw new OdaHatasi("Cihaz kimliği geçersiz");
          if (!oda) throw new OdaHatasi("Bu kodla bir oda bulunamadı");
          oda.katil(veri.oyuncuId, String(veri.ad ?? ""));
        });
        if (y.tamam && oda) {
          this.bagla(oda, veri.oyuncuId as string);
          cevap({ ...y, kod });
        } else cevap(y);
        return;
      }
      case "oda:ayar":
        return islem((oda, id) =>
          oda.ayarDegistir(id, {
            ...(veri.mod === "hikaye" || veri.mod === "sarki" ? { mod: veri.mod } : {}),
            ...(veri.grupSayisi !== undefined ? { grupSayisi: Number(veri.grupSayisi) } : {}),
            ...(veri.elSayisi !== undefined ? { elSayisi: Number(veri.elSayisi) } : {}),
          }),
        );
      case "oda:grup":
        return islem((oda, id) => oda.grupSec(id, veri.grup));
      case "oda:karistir":
        return islem((oda, id) => oda.karistir(id));
      case "oda:botEkle":
        return islem((oda, id) => oda.botEkle(id));
      case "oda:botCikar":
        return islem((oda, id) => oda.botCikar(id));
      case "oyun:gec":
        return islem((oda, id) => oda.gec(id));
      case "oyun:lobiyeDon":
        return islem((oda, id) => oda.lobiyeDon(id));
      case "oda:ayril": {
        islem((oda, id) => oda.ayril(id));
        if (this.kod && this.oyuncuId) this.yonetici.uyeCikar(this.kod, this.oyuncuId, this.g);
        this.kod = undefined;
        this.oyuncuId = undefined;
        return;
      }
      case "oyun:baslat":
        cevap(guvenli(() => this.odaAl().baslat(this.oyuncuId!)));
        return;
      case "oyun:sec":
        cevap(guvenli(() => this.odaAl().sec(this.oyuncuId!, veri.secim)));
        return;
      case "oyun:soyledik":
        return islem((oda, id) => oda.soyledik(id));
      case "oyun:hakem":
        return islem((oda, id) => oda.hakem(id, veri.oy));
      case "oyun:bildi":
        return islem((oda, id) => oda.bildi(id, veri.bildi));
      case "oyuncu:profil":
        return islem((oda, id) => oda.profil(id, veri));
      case "defter:ekle":
        cevap(guvenli(() => this.odaAl().defterEkle(this.oyuncuId!, veri)));
        return;
      case "defter:sil":
        cevap(guvenli(() => this.odaAl().defterSil(this.oyuncuId!, veri.id)));
        return;
      case "defter:liste": {
        let ogeler: ReturnType<Oda["defterListesi"]> = [];
        const y = guvenli(() => {
          ogeler = this.odaAl().defterListesi(this.oyuncuId!);
        });
        cevap(y.tamam ? { ...y, ogeler } : y);
        return;
      }
      default:
        cevap({ tamam: false, hata: "Bilinmeyen istek" });
    }
  }

  /** Bağlantı koptuğunda çağrılır. */
  kapandi(): void {
    const { kod, oyuncuId } = this;
    if (!kod || !oyuncuId) return;
    const sonBaglanti = this.yonetici.uyeCikar(kod, oyuncuId, this.g);
    if (sonBaglanti) this.yonetici.oda(kod)?.baglantiKoptu(oyuncuId);
  }
}

/**
 * Metin tabanlı bir bağlantıyı (WebSocket çerçeveleri) yöneticiye bağlar.
 * Yerel sunucuda Android eklentisi, testlerde `ws` sunucusu bu köprüyü kullanır.
 */
export function metinKoprusu(yonetici: OdaYoneticisi, gonderMetin: (metin: string) => void) {
  const oturum = yonetici.oturumAc({ gonder: (ad, veri) => gonderMetin(JSON.stringify({ ad, veri })) });
  return {
    mesaj(metin: string): void {
      let m: { ad?: unknown; veri?: unknown; ack?: unknown };
      try {
        m = JSON.parse(metin) as typeof m;
      } catch {
        return;
      }
      if (typeof m.ad !== "string") return;
      const ack = typeof m.ack === "number" ? m.ack : undefined;
      oturum.olay(m.ad, m.veri, ack === undefined ? undefined : (y) => gonderMetin(JSON.stringify({ ack, veri: y })));
    },
    kapandi(): void {
      oturum.kapandi();
    },
  };
}
