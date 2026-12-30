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
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, montar(ctx)); }

    static RemoteViews montar(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_hoje);
        Calendar k = Calendar.getInstance();
        v.setTextViewText(R.id.data, WidgetDados.DIAS_C[k.get(Calendar.DAY_OF_WEEK) - 1] + ", " + k.get(Calendar.DAY_OF_MONTH));
        JSONArray l = WidgetDados.deHoje(ctx) ? WidgetDados.dados(ctx).optJSONArray("hoje") : null;
        String agora = WidgetDados.agoraHm();
        int n = 0;
        if (l != null) for (int i = 0; i < l.length() && n < 4; i++) {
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
