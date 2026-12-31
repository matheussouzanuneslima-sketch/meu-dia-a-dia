package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Widget Viagem: nome e descrição do lugar, a data e quantos dias faltam. */
public class ViagemWidget extends AppWidgetProvider {
    static final int[][] TAMANHOS = {{110, 40}};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static long dias(String de, String ate) {
        try { SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US); Date a = f.parse(de), b = f.parse(ate); return Math.round((b.getTime() - a.getTime()) / 86400000.0); }
        catch (Exception e) { return 0; }
    }

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_viagem);
        android.graphics.Bitmap foto = WidgetDados.imagem(ctx, "viagem");
        if (foto != null) v.setImageViewBitmap(R.id.fundo, foto);
        JSONObject g = WidgetDados.dados(ctx).optJSONObject("viagem");
        String hoje = WidgetDados.hoje();
        if (g != null && g.optString("fim", "").compareTo(hoje) < 0) g = null;
        if (g == null) {
            v.setTextViewText(R.id.nome, "Planeje a próxima viagem");
            v.setTextViewText(R.id.quando, "Toque para abrir Lugares");
            v.setTextViewText(R.id.dt, "");
            v.setViewVisibility(R.id.falta, View.GONE);
            v.setViewVisibility(R.id.barra, View.GONE);
            v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "viagem"));
            return v;
        }
        long d = dias(hoje, g.optString("ini", hoje));
        v.setTextViewText(R.id.nome, g.optString("n", ""));
        String desc = g.optString("desc", "");
        v.setTextViewText(R.id.quando, d <= 0 ? "Viajando agora" + (desc.isEmpty() ? "" : " · " + desc) : desc);
        v.setViewVisibility(R.id.quando, d > 0 && desc.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.dt, g.optString("dt", ""));
        v.setViewVisibility(R.id.barra, View.VISIBLE);
        v.setProgressBar(R.id.barra, 100, d <= 0 ? 100 : (int) Math.max(4, Math.min(100, Math.round((1 - d / 60.0) * 100))), false);
        v.setViewVisibility(R.id.falta, d > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.num, String.valueOf(d));
        v.setTextViewText(R.id.numl, d == 1 ? "dia" : "dias");
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "viagem/" + Uri.encode(g.optString("id", ""))));
        return v;
    }
}
