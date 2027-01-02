package com.meudiaadia.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.Window;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static java.lang.ref.WeakReference<MainActivity> viva;

    /** A tela do app, se ainda existe (em primeiro ou segundo plano). */
    static MainActivity atual() { MainActivity a = viva == null ? null : viva.get(); return a == null || a.isFinishing() || a.isDestroyed() ? null : a; }

    /** Roda um trecho no site (resposta pela notificação, por exemplo). false se o site ainda não está pronto. */
    boolean rodarJs(final String js, final ValueCallback<String> cb) {
        if (getBridge() == null) return false;
        final WebView w = getBridge().getWebView();
        runOnUiThread(() -> w.evaluateJavascript(js, cb));
        return true;
    }

    @Override
    public void onDestroy() { if (viva != null && viva.get() == this) viva = null; super.onDestroy(); }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        viva = new java.lang.ref.WeakReference<>(this);
        // a letra grande do sistema quebrava o layout: o tamanho do texto fica com o ajuste do próprio app
        if (getBridge() != null) getBridge().getWebView().getSettings().setTextZoom(100);
        // Android 15 desenha até as bordas: o app reserva o espaço das barras do sistema e do teclado (fica igual nas versões antigas)
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View raiz = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, ins) -> {
            Insets b = ins.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets t = ins.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, Math.max(b.bottom, t.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        // abre já com a cor do último tema usado (evita o clarão claro para quem usa o tema escuro)
        int salva = getSharedPreferences(PREFS_COR, Context.MODE_PRIVATE).getInt("fundo", 0);
        if (salva != 0) aplicarCor(salva);
        tratar(getIntent());
        // Botão voltar do celular: pergunta ao site. Ele volta um passo (janela, tela anterior, Início) e só responde "sair" no Início
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                final WebView w = getBridge() == null ? null : getBridge().getWebView();
                if (w == null) { moveTaskToBack(true); return; }
                w.evaluateJavascript("(function(){try{return window.mddVoltar?mddVoltar():'x'}catch(e){return 'x'}})()", r -> {
                    String s = r == null ? "" : r.replace("\"", "");
                    if ("sair".equals(s)) moveTaskToBack(true);
                    else if (!"ok".equals(s)) { if (w.canGoBack()) w.goBack(); else moveTaskToBack(true); }
                });
            }
        });
    }

    /* ===== Barras do celular na cor do tema do app ===== */
    private static final String PREFS_COR = "meudia_cor";
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private int corAtual = 0;
    private boolean siteAvisa = false; // o site novo avisa a cor sozinho; aí a checagem de tempos em tempos para
    // pega a cor da tag theme-color já convertida pelo navegador (rgb ou color(srgb ...))
    private static final String JS_COR = "(function(){var m=document.getElementById('corTema');if(!m||!document.body)return '';var d=document.createElement('i');d.style.color=m.content;document.body.appendChild(d);var c=getComputedStyle(d).color;d.remove();return c;})()";
    private final Runnable checaCor = new Runnable() {
        @Override public void run() {
            if (siteAvisa) return;
            if (getBridge() != null) getBridge().getWebView().evaluateJavascript(JS_COR, r -> { int c = lerCor(r); if (c != 0) aplicarCor(c); });
            relogio.postDelayed(this, 1500);
        }
    };

    @Override
    public void onResume() { super.onResume(); relogio.removeCallbacks(checaCor); if (!siteAvisa) relogio.postDelayed(checaCor, 600); Atualizador.conferir(this); }

    /** Chamado pelo site (plugin MeuDiaWidget.cor) quando o tema muda. */
    public void corDoSite(String r) {
        siteAvisa = true;
        relogio.removeCallbacks(checaCor);
        int c = lerCor(r);
        if (c != 0) aplicarCor(c);
    }

    @Override
    public void onPause() { relogio.removeCallbacks(checaCor); super.onPause(); }

    /** "rgb(250, 246, 242)" ou "color(srgb 0.98 0.96 0.95)" vira uma cor do Android; 0 se não der. */
    private static int lerCor(String r) {
        if (r == null) return 0;
        String t = r.replace("\"", "").trim();
        boolean srgb = t.startsWith("color(srgb");
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("[0-9]*\\.?[0-9]+").matcher(srgb ? t.substring(10) : t);
        float[] v = new float[3];
        int i = 0;
        while (i < 3 && m.find()) { v[i] = Float.parseFloat(m.group()); i++; }
        if (i < 3) return 0;
        if (srgb) { v[0] *= 255f; v[1] *= 255f; v[2] *= 255f; }
        return Color.rgb(Math.round(Math.min(255f, v[0])), Math.round(Math.min(255f, v[1])), Math.round(Math.min(255f, v[2])));
    }

    private void aplicarCor(int c) {
        if (c == corAtual) return;
        corAtual = c;
        Window w = getWindow();
        w.setStatusBarColor(c);
        w.setNavigationBarColor(c);
        boolean claro = (0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c)) > 150;
        WindowInsetsControllerCompat ic = WindowCompat.getInsetsController(w, w.getDecorView());
        ic.setAppearanceLightStatusBars(claro);
        ic.setAppearanceLightNavigationBars(claro);
        w.getDecorView().setBackgroundColor(c);
        if (getBridge() != null) getBridge().getWebView().setBackgroundColor(c);
        getSharedPreferences(PREFS_COR, Context.MODE_PRIVATE).edit().putInt("fundo", c).apply();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        tratar(intent);
    }

    /** Toque numa carinha do widget: grava no widget na hora e avisa o site quando ele estiver pronto. */
    private void tratar(Intent intent) {
        Uri u = intent == null ? null : intent.getData();
        if (u == null || !"meudia".equals(u.getScheme())) return;
        if ("abrir".equals(u.getHost())) { // toque num widget: abre a tela certa quando o site estiver pronto
            String acao = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
            intent.setData(null);
            if (!acao.isEmpty()) abrirNoSite(org.json.JSONObject.quote(acao), 0);
            return;
        }
        if (!"humor".equals(u.getHost())) return;
        int n;
        try { n = Integer.parseInt(u.getLastPathSegment()); } catch (Exception e) { return; }
        if (n < 1 || n > 5) return;
        getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE).edit().putInt("humor", n).putString("dia", HumorWidget.hoje()).apply();
        HumorWidget.atualizarTodos(this);
        intent.setData(null);
        avisarSite(n, 0);
    }

    private void abrirNoSite(final String acaoJs, final int tentativa) {
        if (tentativa > 40 || getBridge() == null) return;
        final WebView w = getBridge().getWebView();
        w.postDelayed(() -> w.evaluateJavascript("(window.mddWidgetAcao && window.mddWidgetAcao(" + acaoJs + ")) ? 'ok' : 'no'",
            r -> { if (r == null || !r.contains("ok")) abrirNoSite(acaoJs, tentativa + 1); }), tentativa == 0 ? 300 : 750);
    }

    private void avisarSite(final int n, final int tentativa) {
        if (tentativa > 40 || getBridge() == null) return;
        final WebView w = getBridge().getWebView();
        w.postDelayed(() -> w.evaluateJavascript("(window.mddHumorWidget && window.mddHumorWidget(" + n + ")) ? 'ok' : 'no'",
            r -> { if (r == null || !r.contains("ok")) avisarSite(n, tentativa + 1); }), tentativa == 0 ? 400 : 750);
    }
}
