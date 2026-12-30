package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget Planta: a planta que cresce com os hábitos, com o mesmo desenho do Jardim. */
public class PlantaWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static final int[][] TAMANHOS = {{110, 40}, {110, 110}};

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), t[1] < 110 ? R.layout.widget_planta_linha : R.layout.widget_planta);
        JSONObject p = WidgetDados.dados(ctx).optJSONObject("planta");
        boolean vazio = p == null || p.optInt("vazio", 0) == 1;
        v.setTextViewText(R.id.nome, vazio ? "Jardim" : p.optString("n", "Jardim"));
        int d = vazio ? 0 : p.optInt("d", 0);
        v.setTextViewText(R.id.dias, vazio ? "" : d + (d == 1 ? " dia" : " dias"));
        v.setTextViewText(R.id.msg, p == null ? "Abra o app para ver a planta" : p.optString("msg", ""));
        Bitmap b = vazio ? null : WidgetDados.imagem(ctx, "planta");
        if (b != null) { v.setImageViewBitmap(R.id.planta, b); v.setViewVisibility(R.id.planta, View.VISIBLE); }
        else v.setViewVisibility(R.id.planta, View.INVISIBLE);
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "jardim"));
        return v;
    }
}
