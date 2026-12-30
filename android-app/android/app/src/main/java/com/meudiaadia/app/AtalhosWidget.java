package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** Widget Atalhos: lançar gasto, compromisso, anotação ou abrir o Diário. */
public class AtalhosWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_atalhos);
        v.setOnClickPendingIntent(R.id.a_gasto, WidgetDados.abrir(ctx, "gasto"));
        v.setOnClickPendingIntent(R.id.a_comp, WidgetDados.abrir(ctx, "comp"));
        v.setOnClickPendingIntent(R.id.a_nota, WidgetDados.abrir(ctx, "nota"));
        v.setOnClickPendingIntent(R.id.a_diario, WidgetDados.abrir(ctx, "diario"));
        for (int id : ids) mgr.updateAppWidget(id, v);
    }
}
