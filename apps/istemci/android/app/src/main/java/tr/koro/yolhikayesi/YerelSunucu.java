package tr.koro.yolhikayesi;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import fi.iki.elonen.NanoHTTPD;
import fi.iki.elonen.NanoWSD;

/**
 * Oda sahibinin telefonunda çalışan küçük sunucu.
 * - HTTP: oyunun web dosyalarını sunar; arkadaşlar tarayıcıdan katılabilir.
 * - WebSocket (/ws): her bağlantının mesajlarını {@link Dinleyici}'ye (uygulamanın WebView'ine) taşır.
 * Oyun mantığı burada değil, WebView'deki ortak TypeScript kodunda çalışır.
 * Android'e bağımlı değildir; JVM'de birim testiyle denenir.
 */
public class YerelSunucu extends NanoWSD {

    public interface Dinleyici {
        void baglandi(String id, String adres);
        void mesaj(String id, String metin);
        void koptu(String id);
    }

    /** Web dosyalarını açar; dosya yoksa null döner. */
    public interface Dosyalar {
        InputStream ac(String yol) throws IOException;
    }

    public static final String WS_YOLU = "/ws";
    static final String YEREL_ISARETI = "<script>window.YOL_YEREL=1</script>";

    private final Dosyalar dosyalar;
    private final Dinleyici dinleyici;
    private final Map<String, Baglanti> baglantilar = new ConcurrentHashMap<>();
    private ScheduledExecutorService nabiz;

    public YerelSunucu(int port, Dosyalar dosyalar, Dinleyici dinleyici) {
        super(port);
        this.dosyalar = dosyalar;
        this.dinleyici = dinleyici;
    }

    /** Okuma zaman aşımı olmadan başlatır (WebSocket'ler uzun süre açık kalır); kopukları nabızla bulur. */
    public void baslat() throws IOException {
        start(0, false);
        nabiz = Executors.newSingleThreadScheduledExecutor();
        nabiz.scheduleWithFixedDelay(this::nabizGonder, 10, 10, TimeUnit.SECONDS);
    }

    public void durdur() {
        if (nabiz != null) nabiz.shutdownNow();
        for (Baglanti b : baglantilar.values()) b.kapatGuvenli();
        baglantilar.clear();
        stop();
    }

    public int baglantiSayisi() {
        return baglantilar.size();
    }

    public void gonder(String id, String metin) {
        Baglanti b = baglantilar.get(id);
        if (b != null) b.gonderGuvenli(metin);
    }

    public void kapat(String id) {
        Baglanti b = baglantilar.get(id);
        if (b != null) b.kapatGuvenli();
    }

    private void nabizGonder() {
        for (Baglanti b : baglantilar.values()) b.nabiz();
    }

    @Override
    public Response serve(IHTTPSession oturum) {
        if (isWebsocketRequested(oturum) && !WS_YOLU.equals(oturum.getUri())) {
            return metin(Response.Status.NOT_FOUND, "Bulunamadı");
        }
        return super.serve(oturum);
    }

    @Override
    protected WebSocket openWebSocket(IHTTPSession oturum) {
        return new Baglanti(oturum);
    }

    @Override
    protected Response serveHttp(IHTTPSession oturum) {
        String yol = oturum.getUri();
        if (yol == null || yol.isEmpty() || yol.equals("/")) yol = "/index.html";
        if (yol.contains("..")) return metin(Response.Status.FORBIDDEN, "Yasak");
        if (yol.equals("/saglik")) return metin(Response.Status.OK, "tamam");
        try {
            if (!yol.equals("/index.html")) {
                InputStream giris = dosyalar.ac(yol.substring(1));
                if (giris != null) {
                    Response r = newChunkedResponse(Response.Status.OK, tur(yol), giris);
                    r.addHeader("Cache-Control", yol.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
                    return r;
                }
                // Uzantılı bir dosya yoksa 404; uzantısız yollar (ör. /?oda=...) uygulamanın kendisine gider.
                if (yol.lastIndexOf('.') > yol.lastIndexOf('/')) return metin(Response.Status.NOT_FOUND, "Bulunamadı");
            }
            InputStream index = dosyalar.ac("index.html");
            if (index == null) return metin(Response.Status.NOT_FOUND, "Oyun dosyaları bulunamadı");
            String html = oku(index).replace("</head>", YEREL_ISARETI + "</head>");
            Response r = newFixedLengthResponse(Response.Status.OK, "text/html; charset=utf-8", html);
            r.addHeader("Cache-Control", "no-cache");
            return r;
        } catch (IOException e) {
            return metin(Response.Status.INTERNAL_ERROR, "Dosya okunamadı");
        }
    }

    private static Response metin(Response.Status durum, String metin) {
        return newFixedLengthResponse(durum, "text/plain; charset=utf-8", metin);
    }

    static String tur(String yol) {
        String k = yol.toLowerCase(Locale.ROOT);
        if (k.endsWith(".html")) return "text/html; charset=utf-8";
        if (k.endsWith(".js") || k.endsWith(".mjs")) return "text/javascript; charset=utf-8";
        if (k.endsWith(".css")) return "text/css; charset=utf-8";
        if (k.endsWith(".svg")) return "image/svg+xml";
        if (k.endsWith(".png")) return "image/png";
        if (k.endsWith(".webp")) return "image/webp";
        if (k.endsWith(".jpg") || k.endsWith(".jpeg")) return "image/jpeg";
        if (k.endsWith(".json")) return "application/json; charset=utf-8";
        if (k.endsWith(".ico")) return "image/x-icon";
        if (k.endsWith(".woff2")) return "font/woff2";
        if (k.endsWith(".woff")) return "font/woff";
        return "application/octet-stream";
    }

    private static String oku(InputStream giris) throws IOException {
        try (InputStream g = giris) {
            ByteArrayOutputStream c = new ByteArrayOutputStream();
            byte[] tampon = new byte[8192];
            int n;
            while ((n = g.read(tampon)) > 0) c.write(tampon, 0, n);
            return new String(c.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** Test ve kolaylık için: bellekteki metni dosya gibi açar. */
    static InputStream metinAkisi(String metin) {
        return new ByteArrayInputStream(metin.getBytes(StandardCharsets.UTF_8));
    }

    private class Baglanti extends WebSocket {
        final String id = UUID.randomUUID().toString();
        final String adres;
        private volatile boolean acik;

        Baglanti(IHTTPSession oturum) {
            super(oturum);
            String a = oturum.getRemoteIpAddress();
            this.adres = a == null ? "" : a;
        }

        @Override
        protected void onOpen() {
            acik = true;
            baglantilar.put(id, this);
            dinleyici.baglandi(id, adres);
        }

        @Override
        protected void onClose(WebSocketFrame.CloseCode kod, String neden, boolean uzaktan) {
            kapandi();
        }

        @Override
        protected void onMessage(WebSocketFrame cerceve) {
            dinleyici.mesaj(id, cerceve.getTextPayload());
        }

        @Override
        protected void onPong(WebSocketFrame pong) {
        }

        @Override
        protected void onException(IOException e) {
            kapandi();
        }

        private void kapandi() {
            if (!acik) return;
            acik = false;
            baglantilar.remove(id);
            dinleyici.koptu(id);
        }

        synchronized void gonderGuvenli(String metin) {
            if (!acik) return;
            try {
                send(metin);
            } catch (IOException e) {
                kapatGuvenli();
            }
        }

        synchronized void nabiz() {
            if (!acik) return;
            try {
                ping(new byte[0]);
            } catch (IOException e) {
                kapatGuvenli();
            }
        }

        void kapatGuvenli() {
            try {
                close(WebSocketFrame.CloseCode.GoingAway, "", false);
            } catch (IOException ignored) {
            }
            kapandi();
        }
    }
}
