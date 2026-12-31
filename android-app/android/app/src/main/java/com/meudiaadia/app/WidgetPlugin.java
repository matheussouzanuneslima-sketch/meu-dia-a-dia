package com.meudiaadia.app;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Ponte do site para os widgets: o app manda o humor, a sequência e os dados de cada widget. */
@CapacitorPlugin(name = "MeuDiaWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void atualizar(PluginCall call) {
        Context ctx = getContext();
        ctx.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE).edit()
            .putInt("humor", call.getInt("humor", 0))
            .putString("dia", call.getString("dia", HumorWidget.hoje()))
            .putInt("seq", call.getInt("seq", 0))
            .putString("dados", call.getString("dados", "{}"))
            .apply();
        WidgetDados.atualizarTodos(ctx);
        call.resolve();
    }

    /** Notificação de mensagem com Responder e Marcar como lida. */
    @PluginMethod
    public void mensagem(PluginCall call) {
        String chat = call.getString("chat", "");
        if (chat.isEmpty()) { call.reject("sem conversa"); return; }
        Mensagens.mostrar(getContext(), chat, call.getString("nome", "Mensagem"), call.getString("txt", ""), null);
        call.resolve();
    }

    /** A resposta escrita na notificação foi enviada: a notificação sai. */
    @PluginMethod
    public void respostaOk(PluginCall call) {
        String chat = call.getString("chat", "");
        if (!chat.isEmpty()) Mensagens.tirar(getContext(), chat);
        call.resolve();
    }

    /** Toques nos widgets (hábito, tarefa) feitos enquanto o app estava fechado. */
    @PluginMethod
    public void acoesPendentes(PluginCall call) {
        try {
            com.getcapacitor.JSObject r = new com.getcapacitor.JSObject();
            r.put("lista", new com.getcapacitor.JSArray(AcaoWidgetReceiver.retirar(getContext()).toString()));
            call.resolve(r);
        } catch (Exception e) { call.reject("sem pendentes"); }
    }

    /** Respostas guardadas enquanto o app estava fechado. */
    @PluginMethod
    public void pendentes(PluginCall call) {
        try {
            com.getcapacitor.JSObject r = new com.getcapacitor.JSObject();
            r.put("lista", new com.getcapacitor.JSArray(Mensagens.retirar(getContext()).toString()));
            call.resolve(r);
        } catch (Exception e) { call.reject("sem pendentes"); }
    }

    /** Atualização do app: baixa o APK aqui dentro e abre a tela de instalar do Android (sem navegador, sem arquivo velho). */
    @PluginMethod
    public void instalarApk(final PluginCall call) {
        final String url = call.getString("url", "");
        if (!url.startsWith("https://")) { call.reject("endereço inválido"); return; }
        final android.content.Context ctx = getContext();
        if (android.os.Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            // primeira vez: o Android pede para permitir que o Meu Dia instale atualizações
            android.content.Intent it = new android.content.Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, android.net.Uri.parse("package:" + ctx.getPackageName()));
            it.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(it);
            com.getcapacitor.JSObject r = new com.getcapacitor.JSObject(); r.put("permissao", true); call.resolve(r);
            return;
        }
        new Thread(() -> {
            java.io.File dir = new java.io.File(ctx.getCacheDir(), "apk"), f = new java.io.File(dir, "MeuDia.apk");
            try {
                dir.mkdirs(); if (f.exists()) f.delete();
                java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(30000);
                int code = c.getResponseCode();
                for (int i = 0; i < 5 && code >= 300 && code < 400; i++) { String loc = c.getHeaderField("Location"); c.disconnect(); c = (java.net.HttpURLConnection) new java.net.URL(loc).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); code = c.getResponseCode(); }
                if (code != 200) throw new java.io.IOException("HTTP " + code);
                long tot = c.getContentLengthLong(), lido = 0; int ult = -1;
                try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream out = new java.io.FileOutputStream(f)) {
                    byte[] b = new byte[65536]; int n;
                    while ((n = in.read(b)) > 0) { out.write(b, 0, n); lido += n; int p = tot > 0 ? (int) (lido * 100 / tot) : -1; if (p != ult && p % 5 == 0) { ult = p; com.getcapacitor.JSObject e = new com.getcapacitor.JSObject(); e.put("p", p); notifyListeners("apk", e); } }
                }
                c.disconnect();
                android.net.Uri u = androidx.core.content.FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
                android.content.Intent it = new android.content.Intent(android.content.Intent.ACTION_VIEW);
                it.setDataAndType(u, "application/vnd.android.package-archive");
                it.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(it);
                call.resolve();
            } catch (Exception e) { call.reject("Não deu para baixar: " + e.getMessage()); }
        }).start();
    }

    /** Versão instalada do app Android (para o site avisar quando houver uma nova). */
    @PluginMethod
    public void versao(PluginCall call) {
        try {
            android.content.pm.PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            com.getcapacitor.JSObject r = new com.getcapacitor.JSObject();
            r.put("nome", pi.versionName);
            call.resolve(r);
        } catch (Exception e) { call.reject("sem versão"); }
    }

    /** Imagens dos widgets (a planta do Jardim e o fundo da viagem), desenhadas pelo site. */
    @PluginMethod
    public void imagem(PluginCall call) {
        String nome = call.getString("nome", ""), png = call.getString("png", "");
        if (!nome.matches("[a-z]{2,20}") || png.isEmpty()) { call.reject("imagem inválida"); return; }
        try {
            byte[] b = android.util.Base64.decode(png, android.util.Base64.DEFAULT);
            java.io.File f = WidgetDados.arquivo(getContext(), nome), tmp = new java.io.File(f.getPath() + ".tmp");
            try (java.io.FileOutputStream o = new java.io.FileOutputStream(tmp)) { o.write(b); }
            if (!tmp.renameTo(f)) { f.delete(); tmp.renameTo(f); }
            WidgetDados.atualizarTodos(getContext());
            call.resolve();
        } catch (Exception e) { call.reject("não salvou a imagem"); }
    }

    /** O site avisa a cor do tema quando ela muda: as barras do celular acompanham na hora, sem ficar perguntando. */
    @PluginMethod
    public void cor(PluginCall call) {
        final String c = call.getString("cor", "");
        if (getActivity() instanceof MainActivity) {
            final MainActivity a = (MainActivity) getActivity();
            a.runOnUiThread(() -> a.corDoSite(c));
        }
        call.resolve();
    }
}
