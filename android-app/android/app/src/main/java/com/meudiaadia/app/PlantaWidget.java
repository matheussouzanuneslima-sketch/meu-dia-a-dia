package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget Planta: a planta do Jardim, o progresso até florir e o nome embaixo. */
public class PlantaWidget extends AppWidgetProvider {
    static final int[][] TAMANHOS = {{110, 40}, {110, 110}};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    /** Preenche planta, porcentagem e nome (usado também no Jardim e Hábitos). */
    static void planta(Context ctx, RemoteViews v) {
        JSONObject p = WidgetDados.dados(ctx).optJSONObject("planta");
        boolean vazio = p == null || p.optInt("vazio", 0) == 1;
        v.setTextViewText(R.id.nome, p == null ? "Abra o app" : vazio ? p.optString("msg", "Plante uma semente") : p.optString("n", "Planta"));
        v.setTextViewText(R.id.pct, vazio ? "" : p.optInt("pct", 0) + "%");
        Bitmap b = vazio ? null : WidgetDados.imagem(ctx, "planta");
        if (b != null) { v.setImageViewBitmap(R.id.planta, b); v.setViewVisibility(R.id.planta, View.VISIBLE); }
        else v.setViewVisibility(R.id.planta, View.INVISIBLE);
    }

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), t[1] < 110 ? R.layout.widget_planta_linha : R.layout.widget_planta);
        planta(ctx, v);
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "jardim"));
        return v;
    }
}
