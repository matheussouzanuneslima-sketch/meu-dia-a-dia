package com.meudiaadia.app;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;

/** Toques que resolvem sem abrir o app: marcar hábito e concluir tarefa. Atualiza o widget na hora e avisa o app. */
public class AcaoWidgetReceiver extends BroadcastReceiver {
    static PendingIntent intent(Context c, String tipo, String id) {
        Intent it = new Intent(c, AcaoWidgetReceiver.class);
        it.setAction("meudia.widget");
        it.setData(new Uri.Builder().scheme("meudia").authority("w").appendPath(tipo).appendPath(id).build());
        return PendingIntent.getBroadcast(c, (tipo + id).hashCode(), it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public void onReceive(Context c, Intent it) {
        Uri u = it.getData();
        if (u == null || u.getPathSegments().size() < 2) return;
        String tipo = u.getPathSegments().get(0), id = u.getPathSegments().get(1);
        String acao;
        try {
            JSONObject d = WidgetDados.dados(c);
            if ("hab".equals(tipo)) {
                JSONArray l = d.optJSONArray("habitos");
                if (l != null) for (int i = 0; i < l.length(); i++) { JSONObject x = l.optJSONObject(i); if (x != null && id.equals(x.optString("id"))) x.put("ok", x.optInt("ok", 0) == 1 ? 0 : 1); }
                acao = "habito/" + id;
            } else if ("tarefa".equals(tipo)) {
                JSONArray l = d.optJSONArray("todos"), n = new JSONArray();
                if (l != null) for (int i = 0; i < l.length(); i++) { JSONObject x = l.optJSONObject(i); if (x != null && !id.equals(x.optString("k"))) n.put(x); }
                d.put("todos", n);
                acao = "tarefa/" + Uri.encode(id);
            } else return;
            WidgetDados.prefs(c).edit().putString("dados", d.toString()).apply();
        } catch (Exception e) { return; }
        WidgetDados.atualizarTodos(c);
        final Context app = c.getApplicationContext();
        final String a2 = acao;
        MainActivity a = MainActivity.atual();
        if (a == null || !a.rodarJs("(window.mddWidgetAcao && window.mddWidgetAcao(" + JSONObject.quote(acao) + ")) ? 'ok' : 'no'",
            v -> { if (v == null || !v.contains("ok")) guardar(app, a2); })) guardar(app, acao);
    }

    static synchronized void guardar(Context c, String acao) {
        try {
            JSONArray l = new JSONArray(WidgetDados.prefs(c).getString("acoes_pend", "[]"));
            l.put(acao);
            WidgetDados.prefs(c).edit().putString("acoes_pend", l.toString()).apply();
        } catch (Exception ignored) { }
    }

    static synchronized JSONArray retirar(Context c) {
        JSONArray l;
        try { l = new JSONArray(WidgetDados.prefs(c).getString("acoes_pend", "[]")); } catch (Exception e) { l = new JSONArray(); }
        WidgetDados.prefs(c).edit().remove("acoes_pend").apply();
        return l;
    }
}
