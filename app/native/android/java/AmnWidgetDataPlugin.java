package io.amnetwork.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** The website (app/bridge/amn-app.js) hands the widgets their data; taps on the dhikr widget go back to it. */
@CapacitorPlugin(name = "AmnWidgetData")
public class AmnWidgetDataPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        String json = call.getString("json");
        if (json == null || json.length() > 400_000) { call.reject("bad-json"); return; }
        WidgetData.save(getContext(), json);
        AmnWidgets.updateAll(getContext());
        call.resolve();
    }

    /** {days: {"2027-01-01": 34}}: taps since the last call. They are handed over once. */
    @PluginMethod
    public void takeDhikr(PluginCall call) {
        JSObject out = new JSObject();
        out.put("days", WidgetData.takeTaps(getContext()));
        call.resolve(out);
    }
}
