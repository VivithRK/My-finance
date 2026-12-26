package in.khata.money;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/* Home-screen widget. Shows the numbers from the last time the app was open. */
public class Widget extends AppWidgetProvider {
    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c); int[] ids = m.getAppWidgetIds(new ComponentName(c, Widget.class));
        if (ids.length > 0) draw(c, m, ids);
    }
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c, m, ids); }
    private static void draw(Context c, AppWidgetManager m, int[] ids) {
        SharedPreferences p = c.getSharedPreferences("app", Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.w1, p.getString("w1", "Open the app"));
        v.setTextViewText(R.id.w2, p.getString("w2", "to start"));
        v.setTextViewText(R.id.w3, p.getString("w3", ""));
        v.setProgressBar(R.id.w4, 100, p.getInt("w4", 0), false);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | 0x04000000;
        v.setOnClickPendingIntent(R.id.wroot, PendingIntent.getActivity(c, 3, new Intent(c, MainActivity.class), f));
        v.setOnClickPendingIntent(R.id.wadd, PendingIntent.getActivity(c, 4, new Intent(c, MainActivity.class).setAction("add").putExtra("add", true), f));
        m.updateAppWidget(ids, v);
    }
}
