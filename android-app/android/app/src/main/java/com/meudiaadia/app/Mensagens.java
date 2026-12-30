package com.meudiaadia.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.Person;
import androidx.core.app.RemoteInput;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;

/** Notificação de mensagem das Conversas com "Responder" (campo de texto) e "Marcar como lida", sem abrir o app. */
final class Mensagens {
    private Mensagens() {}
    static final String CANAL = "mensagens", CHAVE = "resp";

    static int id(String chat) { return 50000 + (chat.hashCode() & 0x3fff); }

    static void canal(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CANAL) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL, "Mensagens", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Mensagens novas das Conversas");
            nm.createNotificationChannel(ch);
        }
    }

    static boolean pode(Context c) {
        return Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    private static PendingIntent acao(Context c, String chat, String acao, boolean mutavel) {
        Intent it = new Intent(c, RespostaReceiver.class);
        it.setAction("meudia." + acao);
        it.setData(Uri.parse("meudia://" + acao + "/" + Uri.encode(chat)));
        it.putExtra("chat", chat);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (mutavel && Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : PendingIntent.FLAG_IMMUTABLE);
        return PendingIntent.getBroadcast(c, (acao + chat).hashCode(), it, f);
    }

    /** Mostra (ou atualiza) a notificação da conversa. eu != null acrescenta a sua resposta embaixo. */
    @SuppressLint("MissingPermission")
    static void mostrar(Context c, String chat, String nome, String txt, String eu) {
        if (!pode(c)) return;
        canal(c);
        android.content.SharedPreferences p = c.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE);
        if (nome == null) nome = p.getString("msg_nome_" + chat, "Mensagem");
        if (txt == null) txt = p.getString("msg_txt_" + chat, "");
        p.edit().putString("msg_nome_" + chat, nome).putString("msg_txt_" + chat, txt).apply();
        Person ela = new Person.Builder().setName(nome).build(), voce = new Person.Builder().setName("Você").build();
        NotificationCompat.MessagingStyle st = new NotificationCompat.MessagingStyle(voce);
        st.addMessage(txt, System.currentTimeMillis() - 1000, ela);
        if (eu != null) st.addMessage(eu, System.currentTimeMillis(), voce);
        Intent abrir = new Intent(c, MainActivity.class);
        abrir.setAction(Intent.ACTION_VIEW);
        abrir.setData(Uri.parse("meudia://abrir/chat/" + Uri.encode(chat)));
        abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        RemoteInput ri = new RemoteInput.Builder(CHAVE).setLabel("Mensagem").build();
        NotificationCompat.Action responder = new NotificationCompat.Action.Builder(R.drawable.ic_stat_meudia, "Responder", acao(c, chat, "responder", true))
            .addRemoteInput(ri).setAllowGeneratedReplies(true).setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_REPLY).setShowsUserInterface(false).build();
        NotificationCompat.Action lida = new NotificationCompat.Action.Builder(R.drawable.ic_stat_meudia, "Marcar como lida", acao(c, chat, "lida", false))
            .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_MARK_AS_READ).setShowsUserInterface(false).build();
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CANAL)
            .setSmallIcon(R.drawable.ic_stat_meudia).setColor(0xFFC2410C)
            .setStyle(st).setCategory(NotificationCompat.CATEGORY_MESSAGE).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true).setOnlyAlertOnce(eu != null)
            .setContentIntent(PendingIntent.getActivity(c, ("chat" + chat).hashCode(), abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
            .addAction(responder).addAction(lida);
        NotificationManagerCompat.from(c).notify(id(chat), b.build());
    }

    static void tirar(Context c, String chat) { NotificationManagerCompat.from(c).cancel(id(chat)); }

    /** Guarda para enviar quando o app abrir (se ele já tinha sido fechado). txt vazio = só marcar como lida. */
    static synchronized void guardar(Context c, String chat, String txt) {
        android.content.SharedPreferences p = c.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray a = new JSONArray(p.getString("pendentes", "[]"));
            a.put(new JSONObject().put("chat", chat).put("txt", txt == null ? "" : txt));
            p.edit().putString("pendentes", a.toString()).apply();
        } catch (Exception ignored) { }
    }

    static synchronized JSONArray retirar(Context c) {
        android.content.SharedPreferences p = c.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE);
        JSONArray a;
        try { a = new JSONArray(p.getString("pendentes", "[]")); } catch (Exception e) { a = new JSONArray(); }
        p.edit().remove("pendentes").apply();
        return a;
    }
}
