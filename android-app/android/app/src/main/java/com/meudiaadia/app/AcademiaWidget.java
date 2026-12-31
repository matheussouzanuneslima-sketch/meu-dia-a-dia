package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Academia: o treino de hoje, o botão Começar e a semana (dias treinados). */
public class AcademiaWidget extends AppWidgetProvider {
    static final int[] S = {R.id.s0, R.id.s1, R.id.s2, R.id.s3, R.id.s4, R.id.s5, R.id.s6};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, montar(ctx)); }

    static RemoteViews montar(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_academia);
        JSONObject t = WidgetDados.dados(ctx).optJSONObject("treino");
        String r = t == null ? "" : t.optString("r", "");
        v.setTextViewText(R.id.rot, r.isEmpty() ? "Treino livre" : r);
        JSONArray sem = t == null ? null : t.optJSONArray("sem");
        int hi = t == null ? -1 : t.optInt("hi", -1), n = t == null ? 0 : t.optInt("n", 0);
        for (int i = 0; i < 7; i++) {
            boolean ok = sem != null && sem.optInt(i, 0) == 1;
            v.setImageViewResource(S[i], ok ? R.drawable.wg_dia_ok : i == hi ? R.drawable.wg_dia_hoje : R.drawable.wg_dia_nao);
        }
        v.setTextViewText(R.id.semana, n == 0 ? "Nenhum treino nesta semana" : n == 1 ? "1 treino nesta semana" : n + " treinos nesta semana");
        v.setOnClickPendingIntent(R.id.comecar, WidgetDados.abrir(ctx, "treino/" + Uri.encode(t == null ? "" : t.optString("rid", ""))));
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "treino"));
        return v;
    }
}
