package com.meudiaadia.app;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Ponte do site para o widget: o app manda o humor de hoje e a sequência. */
@CapacitorPlugin(name = "MeuDiaWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void atualizar(PluginCall call) {
        Context ctx = getContext();
        ctx.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE).edit()
            .putInt("humor", call.getInt("humor", 0))
            .putString("dia", call.getString("dia", HumorWidget.hoje()))
            .putInt("seq", call.getInt("seq", 0))
            .apply();
        HumorWidget.atualizarTodos(ctx);
        call.resolve();
    }
}
