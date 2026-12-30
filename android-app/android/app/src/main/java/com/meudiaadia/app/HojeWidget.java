package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Hoje: os próximos compromissos, remédios e entregas do dia. */
public class HojeWidget extends AppWidgetProvider {
    static final int[] LIN = {R.id.r1, R.id.r2, R.id.r3, R.id.r4}, HR = {R.id.rh1, R.id.rh2, R.id.rh3, R.id.rh4}, TT = {R.id.rt1, R.id.rt2, R.id.rt3, R.id.rt4}, PT = {R.id.rp1, R.id.rp2, R.id.rp3, R.id.rp4};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static final int[][] TAMANHOS = {{110, 40}, {110, 95}, {110, 130}, {110, 170}, {110, 210}, {200, 40}, {200, 95}, {200, 130}, {200, 170}, {200, 210}};

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_hoje);
        Calendar k = Calendar.getInstance();
        v.setTextViewText(R.id.data, WidgetDados.DIAS_C[k.get(Calendar.DAY_OF_WEEK) - 1] + ", " + k.get(Calendar.DAY_OF_MONTH));
        JSONArray l = WidgetDados.deHoje(ctx) ? WidgetDados.dados(ctx).optJSONArray("hoje") : null;
        String agora = WidgetDados.agoraHm();
        boolean baixo = t[1] < 80;
        int max = baixo ? 1 : Math.max(1, Math.min(4, (t[1] - 58) / 31));
        v.setViewVisibility(R.id.cab, baixo ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.data, t[0] < 200 ? View.GONE : View.VISIBLE);
        int n = 0;
        if (l != null) for (int i = 0; i < l.length() && n < max; i++) {
            JSONObject x = l.optJSONObject(i);
            if (x == null) continue;
            String h = x.optString("h", "");
            if (!h.isEmpty() && h.compareTo(agora) < 0) continue; // já passou
            v.setViewVisibility(LIN[n], View.VISIBLE);
            v.setTextViewText(HR[n], h.isEmpty() ? "Hoje" : h);
            v.setTextViewText(TT[n], x.optString("t", ""));
            v.setInt(PT[n], "setColorFilter", WidgetDados.cor(x.optString("c", ""), 0xFFC2410C));
            n++;
        }
        for (int i = n; i < 4; i++) v.setViewVisibility(LIN[i], View.GONE);
        v.setViewVisibility(R.id.vazio, n == 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.vazio, WidgetDados.deHoje(ctx) ? "Nada mais marcado para hoje" : "Abra o app para ver o dia");
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "dia/" + WidgetDados.hoje()));
        v.setOnClickPendingIntent(R.id.mais, WidgetDados.abrir(ctx, "comp"));
        return v;
    }
}
