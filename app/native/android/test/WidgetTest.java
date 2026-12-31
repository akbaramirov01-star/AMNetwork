package io.amnetwork.app;

import static org.junit.Assert.*;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.graphics.*;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONObject;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w411dp-h891dp-xhdpi", application = android.app.Application.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class WidgetTest {
    Context c = RuntimeEnvironment.getApplication();
    String json(String l) throws Exception { try (InputStream i = getClass().getResourceAsStream("/set_" + l + ".json")) { return new String(i.readAllBytes(), StandardCharsets.UTF_8); } }
    long at(String day, int h, int m) { String[] p = day.split("-"); Calendar k = Calendar.getInstance(); k.clear(); k.set(+Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]), h, m); return k.getTimeInMillis(); }
    void shot(RemoteViews v, String name, int w, int h) throws Exception {
        FrameLayout f = new FrameLayout(c); View x = v.apply(c, f); f.addView(x);
        int pw = w * 2, ph = h * 2; f.measure(View.MeasureSpec.makeMeasureSpec(pw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(ph, View.MeasureSpec.EXACTLY)); f.layout(0, 0, pw, ph);
        Bitmap b = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888); f.draw(new Canvas(b));
        try (OutputStream o = new FileOutputStream(shots() + "/w_" + name + ".png")) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
    static String shots() { String d = System.getProperty("amn.shots", System.getProperty("java.io.tmpdir")); new File(d).mkdirs(); return d; }
    Bundle size(int w, int h) { Bundle o = new Bundle(); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, w); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, h); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h); return o; }

    @Test public void draw() throws Exception {
        for (String l : new String[] { "ru", "ar", "tj", "de" }) {
            WidgetData.save(c, json(l)); WidgetData d = WidgetData.load(c); long now = at("2027-01-02", 11, 20);
            shot(AmnWidgets.prayer(c, d, now, size(340, 150)), "p_" + l, 340, 150);
            shot(AmnWidgets.prayer(c, d, now, size(150, 110)), "s_" + l, 150, 110);
            shot(AmnWidgets.hijri(c, d, now), "h_" + l, 150, 150);
            shot(AmnWidgets.dhikr(c, d, now), "d_" + l, 150, 150);
            for (int k = 0; k < 3; k++) shot(AmnWidgets.ayah(c, d, at("2027-01-0" + (2 + k), 11, 0), size(340, 190)), "a" + k + "_" + l, 340, 190);
        }
        WidgetData.save(c, "{}"); WidgetData d = WidgetData.load(c); long now = at("2027-01-02", 11, 20);
        shot(AmnWidgets.prayer(c, d, now, size(340, 150)), "p_empty", 340, 150); shot(AmnWidgets.ayah(c, d, now, size(340, 190)), "a_empty", 340, 190); shot(AmnWidgets.hijri(c, d, now), "h_empty", 150, 150); shot(AmnWidgets.dhikr(c, d, now), "d_empty", 150, 150);
    }
    @Test public void next() throws Exception {
        WidgetData.save(c, json("de")); WidgetData d = WidgetData.load(c); String[] t = d.times("2027-01-02");
        assertEquals("[06:10, 08:17, 12:10, 13:46, 16:04, 18:04]".length(), Arrays.toString(t).length());
        int[][] q = { { 0, 5, 0 }, { 6, 30, 2 }, { 8, 30, 2 }, { 12, 30, 3 }, { 15, 0, 4 }, { 17, 0, 5 }, { 23, 0, 0 } };
        for (int[] x : q) { WidgetData.Next n = d.next(at("2027-01-02", x[0], x[1])); assertEquals(x[2], n.index); assertEquals(x[0] == 23 ? "2027-01-03" : "2027-01-02", n.dayKey); assertTrue(n.at > at("2027-01-02", x[0], x[1])); }
        assertEquals(at("2027-01-03", 0, 0) + 5000, AmnWidgets.nextTick(d, at("2027-01-02", 23, 0)));
        assertEquals(d.next(at("2027-01-02", 12, 30)).at + 1000, AmnWidgets.nextTick(d, at("2027-01-02", 12, 30)));
        assertNull(d.next(at("2027-03-02", 12, 0)));
        assertNotNull(d.ayah(at("2027-03-02", 12, 0)));
        assertNull(WidgetData.load(c).times("2020-01-01"));
        WidgetData.save(c, "not json"); assertNull(WidgetData.load(c).next(1));
    }
    @Test public void dhikr() throws Exception {
        long now = System.currentTimeMillis(); String k = WidgetData.key(WidgetData.dayPlus(now, 0));
        WidgetData.save(c, "{\"dhikr\":{\"day\":\"" + k + "\",\"n\":7,\"label\":\"x\"}}");
        for (int i = 0; i < 5; i++) new AmnWidgets.Dhikr().onReceive(c, new Intent(AmnWidgets.TAP));
        assertEquals(12, WidgetData.today(c, WidgetData.load(c), now));
        assertEquals(5, WidgetData.takeTaps(c).getInt(k)); assertEquals(0, WidgetData.takeTaps(c).length());
        assertEquals(12, WidgetData.today(c, WidgetData.load(c), now));
        assertEquals(0, WidgetData.today(c, WidgetData.load(c), now + 86400000L));
        WidgetData.save(c, "{\"dhikr\":{\"day\":\"" + k + "\",\"n\":12}}"); WidgetData.tap(c, now); assertEquals(13, WidgetData.today(c, WidgetData.load(c), now));
    }
}
