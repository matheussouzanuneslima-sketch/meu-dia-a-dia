package com.meudiaadia.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import androidx.core.app.RemoteInput;
import org.json.JSONObject;

/** Recebe o "Responder" e o "Marcar como lida" da notificação e passa para o app (que já estava aberto em segundo plano). */
public class RespostaReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent it) {
        String chat = it.getStringExtra("chat");
        if (chat == null) return;
        if ("meudia.responder".equals(it.getAction())) {
            Bundle r = RemoteInput.getResultsFromIntent(it);
            CharSequence cs = r == null ? null : r.getCharSequence(Mensagens.CHAVE);
            final String txt = cs == null ? "" : cs.toString().trim();
            if (txt.isEmpty()) { Mensagens.mostrar(c, chat, null, null, null); return; }
            Mensagens.mostrar(c, chat, null, null, txt); // mostra a sua resposta na hora
            final Context app = c.getApplicationContext();
            MainActivity a = MainActivity.atual();
            if (a == null || !a.rodarJs("(window.mddResponder && window.mddResponder(" + JSONObject.quote(chat) + ", " + JSONObject.quote(txt) + ")) ? 'ok' : 'no'",
                v -> { if (v == null || !v.contains("ok")) Mensagens.guardar(app, chat, txt); })) Mensagens.guardar(app, chat, txt);
        } else if ("meudia.lida".equals(it.getAction())) {
            Mensagens.tirar(c, chat);
            final Context app = c.getApplicationContext();
            MainActivity a = MainActivity.atual();
            if (a == null || !a.rodarJs("(window.mddLida && window.mddLida(" + JSONObject.quote(chat) + ")) ? 'ok' : 'no'",
                v -> { if (v == null || !v.contains("ok")) Mensagens.guardar(app, chat, ""); })) Mensagens.guardar(app, chat, "");
        }
    }
}
