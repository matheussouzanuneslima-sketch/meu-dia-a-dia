package com.meudiaadia.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.app.PendingIntent;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Anotação: atalho para uma anotação escolhida ao colocar o widget. */
public class NotaWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, montar(ctx, id)); }

    @Override
    public void onDeleted(Context ctx, int[] ids) { for (int id : ids) WidgetDados.prefs(ctx).edit().remove("nota_" + id).apply(); }

    static JSONObject nota(Context ctx, String nid) {
        JSONArray l = WidgetDados.dados(ctx).optJSONArray("notas");
        if (l != null) for (int i = 0; i < l.length(); i++) { JSONObject x = l.optJSONObject(i); if (x != null && nid.equals(x.optString("id"))) return x; }
        return null;
    }

    static RemoteViews montar(Context ctx, int id) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_nota);
        String nid = WidgetDados.prefs(ctx).getString("nota_" + id, ""), tit = WidgetDados.prefs(ctx).getString("nota_t_" + id, "");
        JSONObject n = nid.isEmpty() ? null : nota(ctx, nid);
        if (n != null) { tit = n.optString("t", tit); WidgetDados.prefs(ctx).edit().putString("nota_t_" + id, tit).apply(); }
        v.setTextViewText(R.id.tit, nid.isEmpty() ? "Anotação" : tit.isEmpty() ? "Anotação" : tit);
        v.setTextViewText(R.id.prev, nid.isEmpty() ? "Toque para escolher qual anotação mostrar" : n == null ? "" : n.optString("p", ""));
        if (nid.isEmpty()) {
            Intent it = new Intent(ctx, NotaEscolhaActivity.class);
            it.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            it.setData(Uri.parse("meudia://nota/" + id));
            it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            v.setOnClickPendingIntent(R.id.raiz, PendingIntent.getActivity(ctx, 9000 + id, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        } else v.setOnClickPendingIntent(R.id.raiz, WidgetDados.abrir(ctx, "nota/" + Uri.encode(nid)));
        return v;
    }
}
