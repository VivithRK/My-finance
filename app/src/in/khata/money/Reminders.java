package in.khata.money;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/* Bill reminders. The list is written by the app; this wakes up for the next one and shows it. */
public class Reminders extends BroadcastReceiver {
    private static final String CH = "bills";
    private static final int IMMUTABLE = 0x04000000;

    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 33 || c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED; }
    private static SharedPreferences p(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }
    static void replace(Context c, String json) { p(c).edit().putString("rem", json).apply(); schedule(c); }

    private static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, Reminders.class).setAction("due"), PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
        am.cancel(pi);
        try {
            JSONArray a = new JSONArray(p(c).getString("rem", "[]")); long next = Long.MAX_VALUE;
            for (int i = 0; i < a.length(); i++) next = Math.min(next, a.getJSONObject(i).getLong("t"));
            if (next != Long.MAX_VALUE) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(next, System.currentTimeMillis() + 5000), pi);
        } catch (Exception e) { /* nothing to schedule */ }
    }

    @Override public void onReceive(Context c, Intent in) {
        try {
            JSONArray a = new JSONArray(p(c).getString("rem", "[]")), keep = new JSONArray(); long now = System.currentTimeMillis() + 60000;
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                if (o.getLong("t") <= now) { if (now - o.getLong("t") < 36 * 3600000L) show(c, o.getString("title"), o.getString("text")); }
                else keep.put(o);
            }
            p(c).edit().putString("rem", keep.toString()).commit();
        } catch (Exception e) { /* bad list, ignore */ }
        schedule(c);
    }

    private static void show(Context c, String title, String text) throws Exception {
        if (!allowed(c)) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b = new Notification.Builder(c).setSmallIcon(R.drawable.ic_note).setColor(0xFF2456E6).setContentTitle(title).setContentText(text).setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE));
        /* Channels arrived in Android 8; reached by reflection because the build SDK is older. */
        Class<?> k = Class.forName("android.app.NotificationChannel");
        Object ch = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(CH, "Bill reminders", 3);
        NotificationManager.class.getMethod("createNotificationChannel", k).invoke(nm, ch);
        Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CH);
        nm.notify((title + text).hashCode(), b.build());
    }
}
