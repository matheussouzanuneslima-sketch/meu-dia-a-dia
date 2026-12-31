package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Para fazer: o que falta hoje; tocar no círculo conclui sem abrir o app. */
public class TodosWidget extends AppWidgetProvider {
    static final int[] LIN = {R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5}, CK = {R.id.tc1, R.id.tc2, R.id.tc3, R.id.tc4, R.id.tc5}, TT = {R.id.tt1, R.id.tt2, R.id.tt3, R.id.tt4, R.id.tt5}, TS = {R.id.ts1, R.id.ts2, R.id.ts3, R.id.ts4, R.id.ts5};
    static final int[][] TAMANHOS = {{110, 100}, {110, 140}, {110, 175}, {110, 210}, {110, 245}};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_todos);
        JSONArray l = WidgetDados.deHoje(ctx) ? WidgetDados.dados(ctx).optJSONArray("todos") : null;
        int cabem = Math.max(1, Math.min(5, (t[1] - 48) / 36)), n = 0;
        if (l != null) for (int i = 0; i < l.length() && n < cabem; i++) {
            JSONObject x = l.optJSONObject(i);
            if (x == null) continue;
            v.setViewVisibility(LIN[n], View.VISIBLE);
            v.setTextViewText(TT[n], x.optString("t", ""));
            String s = x.optString("s", "");
            v.setTextViewText(TS[n], s);
            v.setViewVisibility(TS[n], s.isEmpty() ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(CK[n], AcaoWidgetReceiver.intent(ctx, "tarefa", x.optString("k", "")));
            v.setOnClickPendingIntent(LIN[n], WidgetDados.abrir(ctx, "todos"));
            n++;
        }
        for (int i = n; i < 5; i++) v.setViewVisibility(LIN[i], View.GONE);
        v.setViewVisibility(R.id.vazio, n == 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.vazio, WidgetDados.deHoje(ctx) ? "Tudo em dia" : "Abra o app para ver");
        v.setOnClickPendingIntent(R.id.mais, WidgetDados.abrir(ctx, "comp"));
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "todos"));
        return v;
    }
}
