package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget Jardim e Hábitos: a planta de um lado (com o progresso) e os hábitos de hoje do outro. */
public class JardimHabitosWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, montar(ctx)); }

    static RemoteViews montar(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_jardim_habitos);
        PlantaWidget.planta(ctx, v);
        JSONObject p = WidgetDados.dados(ctx).optJSONObject("planta");
        int pct = p == null ? 0 : p.optInt("pct", 0), dias = p == null ? 0 : p.optInt("d", 0);
        v.setProgressBar(R.id.barra, 100, pct, false);
        v.setTextViewText(R.id.jsub, p == null || p.optInt("vazio", 0) == 1 ? "" : "· " + (dias == 1 ? "1 dia" : dias + " dias"));
        HabitosWidget.linhas(ctx, v, 4, 4);
        v.setOnClickPendingIntent(R.id.jardim, WidgetDados.abrir(ctx, "jardim"));
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "habitos"));
        return v;
    }
}
