package com.meudiaadia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;

/** Widget Seu dia: o anel do dia (hábitos e presença), a data, a sequência e as 5 carinhas do humor. */
public class HumorWidget extends AppWidgetProvider {
    static final String PREFS = "mdd_widget";
    static final int[] IDS = {0, R.id.h1, R.id.h2, R.id.h3, R.id.h4, R.id.h5};
    static final int[] CARA = {0, R.drawable.face_1, R.drawable.face_2, R.drawable.face_3, R.drawable.face_4, R.drawable.face_5};
    static final int[] CARA_SEL = {0, R.drawable.face_1s, R.drawable.face_2s, R.drawable.face_3s, R.drawable.face_4s, R.drawable.face_5s};

    static String hoje() { return WidgetDados.hoje(); }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static void atualizarTodos(Context ctx) { WidgetDados.atualizarTodos(ctx); }

    static final int[][] TAMANHOS = {{250, 40}, {250, 100}};

    static RemoteViews montar(Context ctx, int[] t) {
        SharedPreferences p = WidgetDados.prefs(ctx);
        boolean deHoje = WidgetDados.deHoje(ctx);
        int humor = deHoje ? p.getInt("humor", 0) : 0;
        int seq = p.getInt("seq", 0);
        JSONObject sd = WidgetDados.dados(ctx).optJSONObject("sd");
        int pct = deHoje && sd != null ? sd.optInt("p", 0) : 0, ok = deHoje && sd != null ? sd.optInt("ok", 0) : 0, tot = sd != null ? sd.optInt("tot", 0) : 0;
        boolean linha = t[1] < 100;
        Calendar k = Calendar.getInstance();
        RemoteViews v = new RemoteViews(ctx.getPackageName(), linha ? R.layout.widget_humor_linha : R.layout.widget_humor);
        if (!linha) {
        v.setImageViewBitmap(R.id.anel, WidgetDados.anel(ctx, pct));
        v.setTextViewText(R.id.titulo, WidgetDados.DIAS[k.get(Calendar.DAY_OF_WEEK) - 1] + ", " + k.get(Calendar.DAY_OF_MONTH) + " de " + WidgetDados.MESES[k.get(Calendar.MONTH)]);
        String sub = tot > 0 ? ok + " de " + tot + " feitos" : "Como está seu dia?";
        if (seq > 1) sub += " · " + seq + " dias seguidos";
        v.setTextViewText(R.id.sub, sub);
        v.setOnClickPendingIntent(R.id.anel, WidgetDados.abrir(ctx, "habitos"));
        // o próximo compromisso de hoje, no meio
        String ph = "", pt = WidgetDados.deHoje(ctx) ? "Nada mais marcado hoje" : "Abra o app para ver o dia";
        org.json.JSONArray hl = WidgetDados.deHoje(ctx) ? WidgetDados.dados(ctx).optJSONArray("hoje") : null;
        String agora = WidgetDados.agoraHm();
        if (hl != null) for (int i = 0; i < hl.length(); i++) { JSONObject x = hl.optJSONObject(i); if (x == null) continue; String hh = x.optString("h", ""); if (!hh.isEmpty() && hh.compareTo(agora) < 0) continue; ph = hh.isEmpty() ? "Hoje" : hh; pt = x.optString("t", ""); break; }
        v.setTextViewText(R.id.proxh, ph);
        v.setViewVisibility(R.id.proxh, ph.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);
        v.setTextViewText(R.id.proxt, pt);
        v.setOnClickPendingIntent(R.id.prox, WidgetDados.abrir(ctx, "dia/" + WidgetDados.hoje()));
        }
        for (int n = 1; n <= 5; n++) {
            boolean sel = humor == n;
            v.setImageViewResource(IDS[n], sel ? CARA_SEL[n] : CARA[n]);
            v.setInt(IDS[n], "setBackgroundResource", sel ? R.drawable.wg_cara_sel : R.drawable.wg_cara);
            Intent it = new Intent(ctx, MainActivity.class);
            it.setAction(Intent.ACTION_VIEW);
            it.setData(Uri.parse("meudia://humor/" + n));
            it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            v.setOnClickPendingIntent(IDS[n], PendingIntent.getActivity(ctx, n, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "hoje"));
        return v;
    }
}
