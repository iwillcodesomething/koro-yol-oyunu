package tr.koro.yolhikayesi;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

/**
 * Oda açıkken uygulamayı ayakta tutan ön plan servisi.
 * Ev sahibi ana ekrana dönse ya da ekranı kapatsa da Android süreci dondurmasın, Wi-Fi uyumasın:
 * kalıcı bir bildirim, kısmi uyanık kalma kilidi ve Wi-Fi kilidi tutar. Oda kapanınca durur.
 */
public class OdaServisi extends Service {

    static final String KANAL = "oda";
    private static final int BILDIRIM = 1;
    /** En uzun yolculuk bile bundan kısa; kilit unutulursa pili bitirmesin. */
    private static final long KILIT_SURESI_MS = 8L * 60 * 60 * 1000;

    private PowerManager.WakeLock uyanik;
    private WifiManager.WifiLock wifi;

    static void baslat(Context c) {
        Intent i = new Intent(c, OdaServisi.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i);
        else c.startService(i);
    }

    static void durdur(Context c) {
        c.stopService(new Intent(c, OdaServisi.class));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification n = bildirim();
        if (Build.VERSION.SDK_INT >= 34) startForeground(BILDIRIM, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(BILDIRIM, n);
        kilitle();
        return START_NOT_STICKY;
    }

    private Notification bildirim() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Açık oda", NotificationManager.IMPORTANCE_LOW);
            k.setDescription("Oda bu telefonda açıkken görünür.");
            nm.createNotificationChannel(k);
        }
        Intent ac = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, ac, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new NotificationCompat.Builder(this, KANAL)
                .setSmallIcon(getApplicationInfo().icon)
                .setContentTitle("Yol Hikâyesi odası açık")
                .setContentText("Oyun bitene kadar uygulamayı kapatmayın.")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(pi)
                .build();
    }

    private void kilitle() {
        if (uyanik == null) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) {
                uyanik = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "yolhikayesi:oda");
                uyanik.setReferenceCounted(false);
                uyanik.acquire(KILIT_SURESI_MS);
            }
        }
        if (wifi == null) {
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
            if (wm != null) {
                int kip = Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                wifi = wm.createWifiLock(kip, "yolhikayesi:oda");
                wifi.setReferenceCounted(false);
                wifi.acquire();
            }
        }
    }

    @Override
    public void onDestroy() {
        if (uyanik != null && uyanik.isHeld()) uyanik.release();
        if (wifi != null && wifi.isHeld()) wifi.release();
        uyanik = null;
        wifi = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
