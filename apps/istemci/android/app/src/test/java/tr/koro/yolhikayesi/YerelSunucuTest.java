package tr.koro.yolhikayesi;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class YerelSunucuTest {

    private final BlockingQueue<String> olaylar = new LinkedBlockingQueue<>();
    private YerelSunucu sunucu;
    private int port;

    @Before
    public void baslat() throws IOException {
        try (ServerSocket s = new ServerSocket(0)) {
            port = s.getLocalPort();
        }
        Map<String, String> dosyalar = new HashMap<>();
        dosyalar.put("index.html", "<html><head><title>Yol</title></head><body></body></html>");
        dosyalar.put("assets/uygulama.js", "console.log(1)");
        sunucu = new YerelSunucu(port, yol -> {
            String m = dosyalar.get(yol);
            return m == null ? null : YerelSunucu.metinAkisi(m);
        }, new YerelSunucu.Dinleyici() {
            @Override
            public void baglandi(String id, String adres) {
                olaylar.add("baglandi:" + id);
            }

            @Override
            public void mesaj(String id, String metin) {
                olaylar.add("mesaj:" + id + ":" + metin);
            }

            @Override
            public void koptu(String id) {
                olaylar.add("koptu:" + id);
            }
        });
        sunucu.baslat();
    }

    @After
    public void durdur() {
        sunucu.durdur();
    }

    private String http(String yol) throws IOException {
        try (Socket s = new Socket("127.0.0.1", port)) {
            s.setSoTimeout(5000);
            OutputStream o = s.getOutputStream();
            o.write(("GET " + yol + " HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            o.flush();
            return new String(hepsiniOku(s.getInputStream()), StandardCharsets.UTF_8);
        }
    }

    private static byte[] hepsiniOku(InputStream g) throws IOException {
        ByteArrayOutputStream c = new ByteArrayOutputStream();
        byte[] t = new byte[4096];
        int n;
        while ((n = g.read(t)) > 0) c.write(t, 0, n);
        return c.toByteArray();
    }

    @Test
    public void anaSayfaYerelIsaretiyleGelir() throws IOException {
        String yanit = http("/?oda=ABCD");
        assertTrue(yanit, yanit.startsWith("HTTP/1.1 200"));
        assertTrue(yanit, yanit.contains(YerelSunucu.YEREL_ISARETI + "</head>"));
    }

    @Test
    public void dosyalarVeHatalar() throws IOException {
        String js = http("/assets/uygulama.js");
        assertTrue(js, js.startsWith("HTTP/1.1 200"));
        assertTrue(js, js.toLowerCase().contains("content-type: text/javascript"));
        assertTrue(http("/yok.png").startsWith("HTTP/1.1 404"));
        assertTrue(http("/../gizli").startsWith("HTTP/1.1 403"));
        assertTrue(http("/saglik").contains("tamam"));
    }

    @Test
    public void webSocketMesajTasir() throws Exception {
        try (Socket s = new Socket("127.0.0.1", port)) {
            s.setSoTimeout(5000);
            OutputStream o = s.getOutputStream();
            o.write(("GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                    + "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            o.flush();
            DataInputStream g = new DataInputStream(s.getInputStream());
            String basliklar = basliklariOku(g);
            assertTrue(basliklar, basliklar.startsWith("HTTP/1.1 101"));
            assertTrue(basliklar, basliklar.contains("s3pPLMBiTxaQ9kYGzzhZRbK+xOo="));

            String bag = olaylar.poll(5, TimeUnit.SECONDS);
            assertNotNull(bag);
            assertTrue(bag.startsWith("baglandi:"));
            String id = bag.substring("baglandi:".length());
            assertEquals(1, sunucu.baglantiSayisi());

            cerceveYaz(o, 0x1, "{\"ad\":\"oda:olustur\",\"veri\":{\"ad\":\"Şükrü\"}}".getBytes(StandardCharsets.UTF_8));
            assertEquals("mesaj:" + id + ":{\"ad\":\"oda:olustur\",\"veri\":{\"ad\":\"Şükrü\"}}",
                    olaylar.poll(5, TimeUnit.SECONDS));

            sunucu.gonder(id, "merhaba ğüşıöç");
            int b0 = g.readUnsignedByte();
            int b1 = g.readUnsignedByte();
            assertEquals(0x81, b0);
            int uzunluk = b1 & 0x7f;
            if (uzunluk == 126) uzunluk = g.readUnsignedShort();
            byte[] yuk = new byte[uzunluk];
            g.readFully(yuk);
            assertEquals("merhaba ğüşıöç", new String(yuk, StandardCharsets.UTF_8));

            cerceveYaz(o, 0x8, new byte[] {0x03, (byte) 0xe8});
            assertEquals("koptu:" + id, olaylar.poll(5, TimeUnit.SECONDS));
            assertEquals(0, sunucu.baglantiSayisi());
        }
    }

    @Test
    public void baskaYoldaWebSocketKabulEdilmez() throws IOException {
        try (Socket s = new Socket("127.0.0.1", port)) {
            s.setSoTimeout(5000);
            OutputStream o = s.getOutputStream();
            o.write(("GET /baska HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                    + "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            o.flush();
            String b = basliklariOku(new DataInputStream(s.getInputStream()));
            assertTrue(b, b.startsWith("HTTP/1.1 404"));
        }
    }

    private static String basliklariOku(DataInputStream g) throws IOException {
        StringBuilder sb = new StringBuilder();
        while (!sb.toString().endsWith("\r\n\r\n")) sb.append((char) g.readUnsignedByte());
        return sb.toString();
    }

    private static void cerceveYaz(OutputStream o, int tur, byte[] yuk) throws IOException {
        byte[] maske = {0x12, 0x34, 0x56, 0x78};
        o.write(0x80 | tur);
        if (yuk.length < 126) {
            o.write(0x80 | yuk.length);
        } else {
            o.write(0x80 | 126);
            o.write((yuk.length >> 8) & 0xff);
            o.write(yuk.length & 0xff);
        }
        o.write(maske);
        for (int i = 0; i < yuk.length; i++) o.write(yuk[i] ^ maske[i % 4]);
        o.flush();
    }
}
