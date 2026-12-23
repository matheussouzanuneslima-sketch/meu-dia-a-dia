package com.meudiaadia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Widget de humor: 5 carinhas. Tocar numa abre o app e marca o humor de hoje. */
public class HumorWidget extends AppWidgetProvider {
    static final String PREFS = "mdd_widget";
    static final String[] NOMES = {"", "Péssimo", "Ruim", "Normal", "Bom", "Ótimo"};
    static final int[] IDS = {0, R.id.h1, R.id.h2, R.id.h3, R.id.h4, R.id.h5};

    static String hoje() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) desenhar(ctx, mgr, id); }

    static void atualizarTodos(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        for (int id : mgr.getAppWidgetIds(new ComponentName(ctx, HumorWidget.class))) desenhar(ctx, mgr, id);
    }

    static void desenhar(Context ctx, AppWidgetManager mgr, int id) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int humor = hoje().equals(p.getString("dia", "")) ? p.getInt("humor", 0) : 0;
        int seq = p.getInt("seq", 0);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_humor);
        v.setTextViewText(R.id.titulo, humor > 0 ? "Hoje: " + NOMES[humor] : "Como está seu dia?");
        v.setTextViewText(R.id.sub, seq > 1 ? seq + " dias seguidos" : humor > 0 ? "Toque para trocar" : "Toque numa carinha");
        for (int n = 1; n <= 5; n++) {
            v.setInt(IDS[n], "setImageAlpha", humor == 0 || humor == n ? 255 : 90);
            Intent it = new Intent(ctx, MainActivity.class);
            it.setAction(Intent.ACTION_VIEW);
            it.setData(Uri.parse("meudia://humor/" + n));
            it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            v.setOnClickPendingIntent(IDS[n], PendingIntent.getActivity(ctx, n, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        Intent abrir = new Intent(ctx, MainActivity.class);
        abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.raiz, PendingIntent.getActivity(ctx, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        mgr.updateAppWidget(id, v);
    }
}
