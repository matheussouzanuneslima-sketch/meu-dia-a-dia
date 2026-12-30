package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.net.Uri;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Hábitos: os hábitos de hoje; tocar num deles marca no app. */
public class HabitosWidget extends AppWidgetProvider {
    static final int[] LIN = {R.id.k1, R.id.k2, R.id.k3, R.id.k4, R.id.k5}, CK = {R.id.kc1, R.id.kc2, R.id.kc3, R.id.kc4, R.id.kc5}, NM = {R.id.kn1, R.id.kn2, R.id.kn3, R.id.kn4, R.id.kn5};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static final int[][] TAMANHOS = {{110, 40}, {110, 95}, {110, 125}, {110, 155}, {110, 185}, {110, 215}};

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_habitos);
        JSONArray l = WidgetDados.dados(ctx).optJSONArray("habitos");
        boolean deHoje = WidgetDados.deHoje(ctx);
        int cabem = Math.max(1, Math.min(5, (t[1] - 50) / 30));
        int total = l == null ? 0 : Math.min(5, l.length()), n = Math.min(total, cabem), feitos = 0;
        for (int i = 0; i < total; i++) { JSONObject y = l.optJSONObject(i); if (y != null && deHoje && y.optInt("ok", 0) == 1 && i >= n) feitos++; }
        for (int i = 0; i < 5; i++) {
            JSONObject x = i < n ? l.optJSONObject(i) : null;
            if (x == null) { v.setViewVisibility(LIN[i], View.GONE); continue; }
            boolean ok = deHoje && x.optInt("ok", 0) == 1;
            if (ok) feitos++;
            String nome = x.optString("n", "");
            SpannableString s = new SpannableString(nome);
            if (ok) s.setSpan(new StrikethroughSpan(), 0, nome.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            v.setViewVisibility(LIN[i], View.VISIBLE);
            v.setTextViewText(NM[i], s);
            v.setFloat(NM[i], "setAlpha", ok ? 0.55f : 1f);
            v.setImageViewResource(CK[i], ok ? R.drawable.wg_ck_ok : R.drawable.wg_ck);
            v.setOnClickPendingIntent(LIN[i], WidgetDados.abrir(ctx, "habito/" + Uri.encode(x.optString("id", ""))));
        }
        v.setTextViewText(R.id.conta, total > 0 ? feitos + "/" + total : "");
        v.setViewVisibility(R.id.vazio, total == 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "habitos"));
        return v;
    }
}
