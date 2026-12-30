package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Widget Viagem: a próxima viagem de Lugares, com a foto do lugar e a contagem de dias. */
public class ViagemWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static long dias(String de, String ate) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            Date a = f.parse(de), b = f.parse(ate);
            return Math.round((b.getTime() - a.getTime()) / 86400000.0);
        } catch (Exception e) { return 0; }
    }

    static final int[][] TAMANHOS = {{110, 40}, {200, 100}};

    static RemoteViews montar(Context ctx, int[] t) {
        boolean linha = t[1] < 100 || t[0] < 200;
        RemoteViews v = new RemoteViews(ctx.getPackageName(), linha ? R.layout.widget_viagem_linha : R.layout.widget_viagem);
        Bitmap b = WidgetDados.imagem(ctx, "viagem");
        if (b != null) v.setImageViewBitmap(R.id.fundo, b);
        JSONObject g = WidgetDados.dados(ctx).optJSONObject("viagem");
        String hoje = WidgetDados.hoje();
        if (g != null && g.optString("fim", "").compareTo(hoje) < 0) g = null; // já passou
        if (g == null) {
            if (!linha) { v.setTextViewText(R.id.tag, "Viagens"); v.setTextViewText(R.id.quando, "Toque para abrir Lugares"); }
            v.setTextViewText(R.id.nome, linha ? "Próxima viagem" : "Planeje a próxima viagem");
            v.setViewVisibility(R.id.falta, View.GONE);
            v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "viagem"));
            return v;
        }
        long d = dias(hoje, g.optString("ini", hoje));
        if (!linha) { v.setTextViewText(R.id.tag, d <= 0 ? "Viajando agora" : "Próxima viagem"); v.setTextViewText(R.id.quando, g.optString("q", "")); }
        v.setTextViewText(R.id.nome, g.optString("n", ""));
        v.setViewVisibility(R.id.falta, d > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.num, String.valueOf(d));
        v.setTextViewText(R.id.numl, d == 1 ? "dia" : "dias");
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "viagem/" + Uri.encode(g.optString("id", ""))));
        return v;
    }
}
