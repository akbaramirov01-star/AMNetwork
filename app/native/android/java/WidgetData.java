package io.amnetwork.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Calendar;
import java.util.Iterator;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the widgets know: the last JSON from the website and the taps on the dhikr widget. Nothing leaves the phone. */
final class WidgetData {
    private static final String FILE = "amn_widget", JSON = "json", TAPS = "taps";
    static final int SUNRISE = 1;

    final JSONObject o;

    private WidgetData(JSONObject o) { this.o = o; }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(FILE, Context.MODE_PRIVATE); }

    static WidgetData load(Context c) {
        try { return new WidgetData(new JSONObject(prefs(c).getString(JSON, "{}"))); } catch (JSONException e) { return new WidgetData(new JSONObject()); }
    }

    static void save(Context c, String json) { prefs(c).edit().putString(JSON, json).commit(); }

    static String key(Calendar d) { return String.format(Locale.US, "%04d-%02d-%02d", d.get(Calendar.YEAR), d.get(Calendar.MONTH) + 1, d.get(Calendar.DAY_OF_MONTH)); }

    static Calendar dayPlus(long now, int days) {
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(now);
        d.add(Calendar.DAY_OF_MONTH, days);
        return d;
    }

    JSONObject day(String key) { JSONObject days = o.optJSONObject("days"); return days == null ? null : days.optJSONObject(key); }

    /** The six times of a day ("05:12"), or null when the site has not sent them. */
    String[] times(String key) {
        JSONObject d = day(key);
        JSONArray t = d == null ? null : d.optJSONArray("t");
        if (t == null || t.length() < 6) return null;
        String[] out = new String[6];
        for (int i = 0; i < 6; i++) { out[i] = t.optString(i); if (minutes(out[i]) < 0) return null; }
        return out;
    }

    static int minutes(String hhmm) {
        if (hhmm == null || !hhmm.matches("\\d{1,2}:\\d{2}")) return -1;
        String[] p = hhmm.split(":");
        int h = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]);
        return h < 24 && m < 60 ? h * 60 + m : -1;
    }

    static long at(Calendar day, String hhmm) {
        int m = minutes(hhmm);
        Calendar d = (Calendar) day.clone();
        d.set(Calendar.HOUR_OF_DAY, m / 60);
        d.set(Calendar.MINUTE, m % 60);
        d.set(Calendar.SECOND, 0);
        d.set(Calendar.MILLISECOND, 0);
        return d.getTimeInMillis();
    }

    /** The next of the five prayers (sunrise is shown but is not a prayer): today, else tomorrow's Fajr. */
    static final class Next { int index; long at; String time, dayKey; }

    Next next(long now) {
        for (int plus = 0; plus < 2; plus++) {
            Calendar d = dayPlus(now, plus);
            String[] t = times(key(d));
            if (t == null) continue;
            for (int i = 0; i < 6; i++) {
                if (i == SUNRISE) continue;
                long at = at(d, t[i]);
                if (at > now) { Next n = new Next(); n.index = i; n.at = at; n.time = t[i]; n.dayKey = key(d); return n; }
            }
        }
        return null;
    }

    String name(int i) { JSONArray n = o.optJSONArray("names"); return n == null ? "" : n.optString(i); }

    /** The verse of the day; if the app was not opened for two weeks, the ones it has take turns. */
    JSONObject ayah(long now) {
        JSONObject all = o.optJSONObject("ayah");
        if (all == null || all.length() == 0) return null;
        JSONObject a = all.optJSONObject(key(dayPlus(now, 0)));
        if (a != null) return a;
        int skip = (int) ((now / 86_400_000L) % all.length());
        Iterator<String> it = all.keys();
        String k = it.next();
        while (skip-- > 0 && it.hasNext()) k = it.next();
        return all.optJSONObject(k);
    }

    // ── dhikr: taps are kept per day until the website takes them ──
    static synchronized int tap(Context c, long now) {
        JSONObject t = taps(c);
        String k = key(dayPlus(now, 0));
        try { t.put(k, t.optInt(k) + 1); } catch (JSONException ignored) { }
        prefs(c).edit().putString(TAPS, t.toString()).commit();
        return today(c, load(c), now);
    }

    static synchronized JSONObject takeTaps(Context c) {
        JSONObject t = taps(c);
        // The website is about to add them to its own number; until it answers with set() we show the same sum.
        WidgetData d = load(c);
        JSONObject dh = d.o.optJSONObject("dhikr");
        try {
            if (dh != null && t.has(dh.optString("day"))) { dh.put("n", dh.optInt("n") + t.optInt(dh.optString("day"))); save(c, d.o.toString()); }
        } catch (JSONException ignored) { }
        prefs(c).edit().remove(TAPS).commit();
        return t;
    }

    private static JSONObject taps(Context c) { try { return new JSONObject(prefs(c).getString(TAPS, "{}")); } catch (JSONException e) { return new JSONObject(); } }

    static int today(Context c, WidgetData d, long now) {
        String k = key(dayPlus(now, 0));
        JSONObject dh = d.o.optJSONObject("dhikr");
        return taps(c).optInt(k) + (dh != null && k.equals(dh.optString("day")) ? dh.optInt("n") : 0);
    }
}
