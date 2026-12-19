package tr.koro.yolhikayesi;

import android.Manifest;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** WebView'deki oyuna, telefonda yerel sunucu açma yeteneği verir. */
@CapacitorPlugin(name = "YerelSunucu")
public class YerelSunucuPlugin extends Plugin {

    private YerelSunucu sunucu;
    private int port;
    private final Handler saat = new Handler(Looper.getMainLooper());
    /** Oda açıkken saniyede bir: WebView arka planda zamanlayıcıları yavaşlatsa da oyun akar (yerel-oda.ts). */
    private final Runnable tik = new Runnable() {
        @Override
        public void run() {
            if (sunucu == null) return;
            notifyListeners("tik", new JSObject());
            saat.postDelayed(this, 1000);
        }
    };

    @PluginMethod
    public void baslat(PluginCall call) {
        if (sunucu != null) {
            call.resolve(sonuc());
            return;
        }
        int ilk = call.getInt("port", 8080);
        final AssetManager varliklar = getContext().getAssets();
        YerelSunucu.Dosyalar dosyalar = yol -> {
            try {
                return varliklar.open("public/" + yol);
            } catch (FileNotFoundException e) {
                return null;
            }
        };
        YerelSunucu.Dinleyici dinleyici = new YerelSunucu.Dinleyici() {
            @Override
            public void baglandi(String id, String adres) {
                JSObject o = new JSObject();
                o.put("id", id);
                o.put("adres", adres);
                notifyListeners("baglanti", o);
            }

            @Override
            public void mesaj(String id, String metin) {
                JSObject o = new JSObject();
                o.put("id", id);
                o.put("metin", metin);
                notifyListeners("mesaj", o);
            }

            @Override
            public void koptu(String id) {
                JSObject o = new JSObject();
                o.put("id", id);
                notifyListeners("kopma", o);
            }
        };
        IOException son = null;
        for (int p = ilk; p <= ilk + 10; p++) {
            YerelSunucu s = new YerelSunucu(p, dosyalar, dinleyici);
            try {
                s.baslat();
                sunucu = s;
                port = p;
                arkaPlandaAyaktaTut();
                call.resolve(sonuc());
                return;
            } catch (IOException e) {
                son = e;
            }
        }
        call.reject("Sunucu başlatılamadı: " + (son == null ? "" : son.getMessage()));
    }

    @PluginMethod
    public void durdur(PluginCall call) {
        kapat();
        call.resolve();
    }

    @PluginMethod
    public void adresler(PluginCall call) {
        call.resolve(sonuc());
    }

    @PluginMethod
    public void gonder(PluginCall call) {
        String id = call.getString("id");
        String metin = call.getString("metin");
        if (sunucu != null && id != null && metin != null) sunucu.gonder(id, metin);
        call.resolve();
    }

    @PluginMethod
    public void ekranAcik(PluginCall call) {
        final boolean acik = Boolean.TRUE.equals(call.getBoolean("acik", true));
        getActivity().runOnUiThread(() -> {
            if (acik) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    private JSObject sonuc() {
        JSObject o = new JSObject();
        o.put("calisiyor", sunucu != null);
        o.put("port", port);
        JSArray liste = new JSArray();
        for (String a : yerelAdresler()) liste.put(a);
        o.put("adresler", liste);
        return o;
    }

    /** Hotspot (ap/swlan) adresleri önce, sonra Wi-Fi; mobil veri ve VPN arayüzleri atlanır. */
    static List<String> yerelAdresler() {
        List<String> hotspot = new ArrayList<>();
        List<String> wifi = new ArrayList<>();
        List<String> diger = new ArrayList<>();
        try {
            for (NetworkInterface ag : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ag.isUp() || ag.isLoopback()) continue;
                String ad = ag.getName().toLowerCase(Locale.ROOT);
                if (ad.startsWith("rmnet") || ad.startsWith("ccmni") || ad.startsWith("tun")
                        || ad.startsWith("dummy") || ad.startsWith("v4-") || ad.startsWith("ipsec")) continue;
                for (InetAddress a : Collections.list(ag.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    String ip = a.getHostAddress();
                    if (ad.startsWith("ap") || ad.startsWith("swlan") || ad.contains("softap")) hotspot.add(ip);
                    else if (ad.startsWith("wlan")) wifi.add(ip);
                    else diger.add(ip);
                }
            }
        } catch (Exception ignored) {
        }
        List<String> hepsi = new ArrayList<>(hotspot);
        hepsi.addAll(wifi);
        hepsi.addAll(diger);
        return hepsi;
    }

    /**
     * Ev sahibi ana ekrana dönerse ya da ekranı kapatırsa oda kapanmasın: ön plan servisi (süreç donmaz,
     * Wi-Fi uyumaz), WebView'in görünmezken de önemli sayılması ve saniyelik tik.
     */
    private void arkaPlandaAyaktaTut() {
        try {
            if (Build.VERSION.SDK_INT >= 33
                    && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(getActivity(), new String[] {Manifest.permission.POST_NOTIFICATIONS}, 41);
            }
            OdaServisi.baslat(getContext());
        } catch (Exception ignored) {
            // Servis açılamazsa oda yine çalışır; yalnızca arka planda kapanabilir.
        }
        getActivity().runOnUiThread(() -> {
            WebView w = getBridge().getWebView();
            if (w != null && Build.VERSION.SDK_INT >= 26) w.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        });
        saat.removeCallbacks(tik);
        saat.postDelayed(tik, 1000);
    }

    private void kapat() {
        saat.removeCallbacks(tik);
        if (sunucu != null) {
            sunucu.durdur();
            sunucu = null;
            try {
                OdaServisi.durdur(getContext());
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    protected void handleOnDestroy() {
        kapat();
        super.handleOnDestroy();
    }

}
