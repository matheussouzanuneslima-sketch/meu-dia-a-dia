package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** Widget Atalhos: lançar gasto, compromisso, anotação ou abrir o Diário. */
public class AtalhosWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    /** Largo: ícones com nome numa linha. Quadrado: 2x2 com nome. Estreito e baixo: só os ícones. */
    static final int[][] TAMANHOS = {{110, 40}, {110, 100}, {250, 40}};

    static RemoteViews montar(Context ctx, int[] t) {
        int lay = t[0] >= 250 ? R.layout.widget_atalhos : t[1] >= 100 ? R.layout.widget_atalhos_grade : R.layout.widget_atalhos_icones;
        RemoteViews v = new RemoteViews(ctx.getPackageName(), lay);
        v.setOnClickPendingIntent(R.id.a_gasto, WidgetDados.abrir(ctx, "gasto"));
        v.setOnClickPendingIntent(R.id.a_comp, WidgetDados.abrir(ctx, "comp"));
        v.setOnClickPendingIntent(R.id.a_nota, WidgetDados.abrir(ctx, "nota"));
        v.setOnClickPendingIntent(R.id.a_diario, WidgetDados.abrir(ctx, "diario"));
        return v;
    }
}
