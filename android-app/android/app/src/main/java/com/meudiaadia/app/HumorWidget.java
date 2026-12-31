package com.meudiaadia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONObject;

/** Widget Seu dia: "Como está seu dia?" com 5 carinhas coloridas, os dias seguidos e os feitos de hoje. */
public class HumorWidget extends AppWidgetProvider {
    static final String PREFS = "mdd_widget";
    static final int[] IDS = {0, R.id.h1, R.id.h2, R.id.h3, R.id.h4, R.id.h5};
    static final int[] ROT = {0, R.id.hl1, R.id.hl2, R.id.hl3, R.id.hl4, R.id.hl5};
    static final int[] FACE = {0, R.drawable.hface_1, R.drawable.hface_2, R.drawable.hface_3, R.drawable.hface_4, R.drawable.hface_5};
    static final int[] BRANCA = {0, R.drawable.face_1, R.drawable.face_2, R.drawable.face_3, R.drawable.face_4, R.drawable.face_5};
    static final int[] BG = {0, R.drawable.hm_bg_1, R.drawable.hm_bg_2, R.drawable.hm_bg_3, R.drawable.hm_bg_4, R.drawable.hm_bg_5};
    static final int[] SEL = {0, R.drawable.hm_sel_1, R.drawable.hm_sel_2, R.drawable.hm_sel_3, R.drawable.hm_sel_4, R.drawable.hm_sel_5};
    static final int[][] TAMANHOS = {{250, 40}, {250, 100}};

    static String hoje() { return WidgetDados.hoje(); }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    static void atualizarTodos(Context ctx) { WidgetDados.atualizarTodos(ctx); }

    static RemoteViews montar(Context ctx, int[] t) {
        SharedPreferences p = WidgetDados.prefs(ctx);
        boolean deHoje = WidgetDados.deHoje(ctx), linha = t[1] < 100;
        int humor = deHoje ? p.getInt("humor", 0) : 0, seq = p.getInt("seq", 0);
        JSONObject sd = WidgetDados.dados(ctx).optJSONObject("sd");
        int ok = deHoje && sd != null ? sd.optInt("ok", 0) : 0, tot = sd != null ? sd.optInt("tot", 0) : 0;
        RemoteViews v = new RemoteViews(ctx.getPackageName(), linha ? R.layout.widget_humor_linha : R.layout.widget_humor);
        if (!linha) {
            Calendar k = Calendar.getInstance();
            v.setTextViewText(R.id.data, WidgetDados.DIAS_C[k.get(Calendar.DAY_OF_WEEK) - 1] + ", " + k.get(Calendar.DAY_OF_MONTH) + " " + WidgetDados.MESES[k.get(Calendar.MONTH)].substring(0, 3));
            v.setTextViewText(R.id.seq, seq == 1 ? "1 dia seguido" : seq + " dias seguidos");
            v.setProgressBar(R.id.barra, 100, tot > 0 ? Math.round(ok * 100f / tot) : 0, false);
            v.setTextViewText(R.id.feitos, ok + " de " + tot);
        }
        for (int n = 1; n <= 5; n++) {
            boolean sel = humor == n;
            v.setImageViewResource(IDS[n], sel ? BRANCA[n] : FACE[n]);
            v.setInt(IDS[n], "setBackgroundResource", sel ? SEL[n] : BG[n]);
            if (!linha) v.setViewVisibility(ROT[n], sel ? View.VISIBLE : View.INVISIBLE);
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
