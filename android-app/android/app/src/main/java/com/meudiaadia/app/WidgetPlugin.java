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

    /** Atualização do app (botão do site): o mesmo caminho da janela nativa. */
    @PluginMethod
    public void instalarApk(final PluginCall call) {
        final android.app.Activity a = getActivity();
        if (a == null) { call.reject("sem tela"); return; }
        a.runOnUiThread(() -> Atualizador.iniciar(a));
        com.getcapacitor.JSObject r = new com.getcapacitor.JSObject(); r.put("nativo", true); call.resolve(r);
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
