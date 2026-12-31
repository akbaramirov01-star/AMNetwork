package io.amnetwork.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.content.res.ResourcesCompat;
import java.util.Calendar;
import org.json.JSONObject;

/** The four home-screen widgets. All texts come from the website, so wording and languages change without a new build. */
public final class AmnWidgets {
    private AmnWidgets() { }

    static final String TICK = "io.amnetwork.app.WIDGET_TICK", TAP = "io.amnetwork.app.DHIKR_TAP";
    private static final int GOLD = 0xFFE2C46C, SOFT = 0xFFB9C6BD, WHITE = 0xFFFFFFFF;
    private static final int[] COL_NAME = { R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5 }, COL_TIME = { R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5 };

    public static class Prayer extends Base { @Override RemoteViews view(Context c, WidgetData d, long now, Bundle o) { return prayer(c, d, now, o); } }
    public static class Hijri extends Base { @Override RemoteViews view(Context c, WidgetData d, long now, Bundle o) { return hijri(c, d, now); } }
    public static class Ayah extends Base { @Override RemoteViews view(Context c, WidgetData d, long now, Bundle o) { return ayah(c, d, now, o); } }

    public static class Dhikr extends Base {
        @Override RemoteViews view(Context c, WidgetData d, long now, Bundle o) { return dhikr(c, d, now); }

        @Override public void onReceive(Context c, Intent i) {
            if (TAP.equals(i.getAction())) { WidgetData.tap(c, System.currentTimeMillis()); update(c, Dhikr.class); } else super.onReceive(c, i);
        }
    }

    abstract static class Base extends AppWidgetProvider {
        abstract RemoteViews view(Context c, WidgetData d, long now, Bundle options);

        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            WidgetData d = WidgetData.load(c);
            long now = System.currentTimeMillis();
            for (int id : ids) m.updateAppWidget(id, view(c, d, now, m.getAppWidgetOptions(id)));
            schedule(c, d, now);
        }

        @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { onUpdate(c, m, new int[] { id }); }
    }

    /** Our own alarm at the next prayer or at midnight; also after a restart and when the clock or the time zone changes. */
    public static class Tick extends BroadcastReceiver { @Override public void onReceive(Context c, Intent i) { updateAll(c); } }

    static void updateAll(Context c) { update(c, Prayer.class); update(c, Hijri.class); update(c, Dhikr.class); update(c, Ayah.class); }

    private static void update(Context c, Class<? extends Base> k) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
        if (ids.length == 0) return;
        try { k.getDeclaredConstructor().newInstance().onUpdate(c, m, ids); } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }

    static long nextTick(WidgetData d, long now) {
        Calendar mid = WidgetData.dayPlus(now, 1);
        mid.set(Calendar.HOUR_OF_DAY, 0); mid.set(Calendar.MINUTE, 0); mid.set(Calendar.SECOND, 5); mid.set(Calendar.MILLISECOND, 0);
        WidgetData.Next n = d.next(now);
        return n == null ? mid.getTimeInMillis() : Math.min(n.at + 1000, mid.getTimeInMillis());
    }

    private static void schedule(Context c, WidgetData d, long now) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 77, new Intent(c, Tick.class).setAction(TICK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long at = nextTick(d, now);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExact(AlarmManager.RTC, at, pi); else am.set(AlarmManager.RTC, at, pi);
    }

    private static PendingIntent open(Context c, String path) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://amnetwork.io" + path), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, path.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static RemoteViews base(Context c, int layout, WidgetData d, String path) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setInt(R.id.root, "setLayoutDirection", d.o.optBoolean("rtl") ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        if (path != null) v.setOnClickPendingIntent(R.id.root, open(c, path));
        return v;
    }

    private static String stale(Context c, WidgetData d) { String s = d.o.optString("stale"); return s.isEmpty() ? c.getString(R.string.w_open) : s; }

    private static String hijriLine(JSONObject day) {
        JSONObject h = day == null ? null : day.optJSONObject("h");
        return h == null ? "" : h.optInt("d") + " " + h.optString("m") + " " + h.optString("y");
    }

    private static int size(Bundle o, String key, int otherwise) { int v = o == null ? 0 : o.getInt(key); return v > 0 ? v : otherwise; }

    static RemoteViews prayer(Context c, WidgetData d, long now, Bundle o) {
        RemoteViews v = base(c, R.layout.w_prayer, d, "/today/?source=widget");
        WidgetData.Next n = d.next(now);
        v.setTextViewText(R.id.hijri, hijriLine(d.day(WidgetData.key(WidgetData.dayPlus(now, 0)))));
        v.setTextViewText(R.id.place, d.o.optString("label"));
        boolean has = n != null, wide = size(o, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 300) >= 230, tall = size(o, AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 130) >= 100;
        v.setViewVisibility(R.id.stale, has ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.main, has ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.place, wide ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.cols, has && wide && tall ? View.VISIBLE : View.GONE);
        if (!has) { v.setTextViewText(R.id.stale, stale(c, d)); return v; }
        v.setTextViewText(R.id.name, d.name(n.index));
        v.setTextViewText(R.id.time, n.time);
        v.setTextViewTextSize(R.id.time, android.util.TypedValue.COMPLEX_UNIT_SP, wide ? 34 : 22);
        v.setTextViewTextSize(R.id.left, android.util.TypedValue.COMPLEX_UNIT_SP, wide ? 13 : 12);
        v.setChronometerCountDown(R.id.left, true);
        v.setChronometer(R.id.left, SystemClock.elapsedRealtime() + (n.at - System.currentTimeMillis()), "− %s", true);
        String[] t = d.times(n.dayKey);
        for (int i = 0; i < 6; i++) {
            v.setTextViewText(COL_NAME[i], d.name(i));
            v.setTextViewText(COL_TIME[i], t[i]);
            v.setTextColor(COL_NAME[i], i == n.index ? GOLD : SOFT);
            v.setTextColor(COL_TIME[i], i == n.index ? GOLD : WHITE);
        }
        return v;
    }

    static RemoteViews hijri(Context c, WidgetData d, long now) {
        RemoteViews v = base(c, R.layout.w_hijri, d, "/calendar/?source=widget");
        JSONObject day = d.day(WidgetData.key(WidgetData.dayPlus(now, 0))), h = day == null ? null : day.optJSONObject("h");
        v.setTextViewText(R.id.day, h == null ? "" : String.valueOf(h.optInt("d")));
        v.setTextViewText(R.id.month, h == null ? stale(c, d) : h.optString("m"));
        v.setTextViewText(R.id.year, h == null ? "" : h.optString("y"));
        v.setTextViewText(R.id.greg, day == null ? "" : day.optString("g"));
        v.setViewVisibility(R.id.day, h == null ? View.GONE : View.VISIBLE);
        return v;
    }

    static RemoteViews dhikr(Context c, WidgetData d, long now) {
        RemoteViews v = base(c, R.layout.w_dhikr, d, null);
        JSONObject dh = d.o.optJSONObject("dhikr");
        String label = dh == null ? c.getString(R.string.w_dhikr) : dh.optString("label");
        int n = WidgetData.today(c, d, now);
        v.setTextViewText(R.id.count, String.valueOf(n));
        v.setTextViewText(R.id.label, label);
        v.setProgressBar(R.id.ring, 33, n == 0 ? 0 : (n - 1) % 33 + 1, false);
        v.setContentDescription(R.id.root, label + ": " + n);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getBroadcast(c, 78, new Intent(c, Dhikr.class).setAction(TAP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        v.setOnClickPendingIntent(R.id.label, open(c, "/tasbeeh/?source=widget"));
        return v;
    }

    static RemoteViews ayah(Context c, WidgetData d, long now, Bundle o) {
        RemoteViews v = base(c, R.layout.w_ayah, d, "/quran/?source=widget");
        JSONObject a = d.ayah(now);
        v.setViewVisibility(R.id.stale, a == null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.main, a == null ? View.GONE : View.VISIBLE);
        if (a == null) { v.setTextViewText(R.id.stale, c.getString(R.string.w_open)); return v; }
        float dp = c.getResources().getDisplayMetrics().density;
        int w = size(o, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 300) - 36, h = size(o, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 170) - 52;
        String tr = a.optString("tr");
        boolean showTr = !tr.isEmpty() && h >= 90;   // a low widget shows the verse alone, never a cut one
        int trPx = 0;
        TextPaint tp = new TextPaint();
        tp.setTextSize(13 * c.getResources().getDisplayMetrics().scaledDensity);
        if (showTr) {
            trPx = layout(tr, tp, (int) (w * dp), Layout.Alignment.ALIGN_NORMAL, 1.15f).getHeight();
            if (trPx > h * dp * .58f) { showTr = false; trPx = 0; }
        }
        Bitmap b = verse(c, a.optString("ar"), (int) (w * dp), (int) (h * dp) - trPx);
        v.setImageViewBitmap(R.id.ar, b);
        v.setContentDescription(R.id.ar, a.optString("ar"));
        v.setViewVisibility(R.id.tr, showTr ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.tr, tr);
        v.setTextViewText(R.id.ref, a.optString("ref"));
        return v;
    }

    private static StaticLayout layout(CharSequence s, TextPaint p, int w, Layout.Alignment al, float spacing) {
        return StaticLayout.Builder.obtain(s, 0, s.length(), p, w).setAlignment(al).setLineSpacing(0, spacing).setIncludePad(true).setTextDirection(TextDirectionHeuristics.FIRSTSTRONG_LTR).build();
    }

    /** The whole verse in the Amiri Quran font (OFL), as large as fits. Phones without a Quran font drop some of its signs. */
    static Bitmap verse(Context c, String ar, int w, int h) {
        TextPaint p = new TextPaint(TextPaint.ANTI_ALIAS_FLAG);
        p.setColor(Color.WHITE);
        Typeface f = ResourcesCompat.getFont(c, R.font.amiri_quran);
        p.setTypeface(f);
        float sp = c.getResources().getDisplayMetrics().density;
        StaticLayout l = null;
        for (float s = 30; s >= 9; s -= 1) {
            p.setTextSize(s * sp);
            l = layout(ar, p, Math.max(w, 50), Layout.Alignment.ALIGN_CENTER, 1f);
            if (l.getHeight() <= h) break;
        }
        Bitmap b = Bitmap.createBitmap(Math.max(w, 50), Math.max(1, l.getHeight()), Bitmap.Config.ARGB_8888);
        l.draw(new Canvas(b));
        return b;
    }
}
