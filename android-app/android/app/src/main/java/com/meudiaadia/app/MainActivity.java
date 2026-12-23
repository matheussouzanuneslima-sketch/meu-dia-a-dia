package com.meudiaadia.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        // a letra grande do sistema quebrava o layout: o tamanho do texto fica com o ajuste do próprio app
        if (getBridge() != null) getBridge().getWebView().getSettings().setTextZoom(100);
        tratar(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        tratar(intent);
    }

    /** Toque numa carinha do widget: grava no widget na hora e avisa o site quando ele estiver pronto. */
    private void tratar(Intent intent) {
        Uri u = intent == null ? null : intent.getData();
        if (u == null || !"meudia".equals(u.getScheme()) || !"humor".equals(u.getHost())) return;
        int n;
        try { n = Integer.parseInt(u.getLastPathSegment()); } catch (Exception e) { return; }
        if (n < 1 || n > 5) return;
        getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE).edit().putInt("humor", n).putString("dia", HumorWidget.hoje()).apply();
        HumorWidget.atualizarTodos(this);
        intent.setData(null);
        avisarSite(n, 0);
    }

    private void avisarSite(final int n, final int tentativa) {
        if (tentativa > 40 || getBridge() == null) return;
        final WebView w = getBridge().getWebView();
        w.postDelayed(() -> w.evaluateJavascript("(window.mddHumorWidget && window.mddHumorWidget(" + n + ")) ? 'ok' : 'no'",
            r -> { if (r == null || !r.contains("ok")) avisarSite(n, tentativa + 1); }), tentativa == 0 ? 400 : 750);
    }
}
