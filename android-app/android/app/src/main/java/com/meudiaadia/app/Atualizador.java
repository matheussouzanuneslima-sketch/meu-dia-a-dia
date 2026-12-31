package com.meudiaadia.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Atualização do app Android sem depender do site: ao abrir, confere a versão nova, pergunta, baixa e abre o instalador. */
final class Atualizador {
    private Atualizador() {}
    static final String VERSAO_URL = "https://raw.githubusercontent.com/matheussouzanuneslima-sketch/meu-dia-a-dia/claude/app-android/android-app/versao.txt";
    static final String APK_URL = "https://github.com/matheussouzanuneslima-sketch/meu-dia-a-dia/releases/download/app-android/MeuDia.apk";
    private static boolean ocupado;

    static int instalada(Context c) {
        try { return Integer.parseInt(c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName.replaceAll("\\D", "")); } catch (Exception e) { return 0; }
    }

    static SharedPreferences p(Context c) { return c.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE); }

    /** Chamado ao abrir/voltar ao app. */
    static void conferir(final Activity a) {
        final SharedPreferences sp = p(a);
        // voltou da tela de permissão: segue a atualização sozinho
        if (sp.getBoolean("atu_pendente", false) && podeInstalar(a)) { sp.edit().putBoolean("atu_pendente", false).apply(); baixar(a); return; }
        long agora = System.currentTimeMillis();
        if (ocupado || agora - sp.getLong("atu_conferido", 0) < 3 * 3600_000L) return;
        sp.edit().putLong("atu_conferido", agora).apply();
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(VERSAO_URL + "?t=" + agora).openConnection();
                c.setUseCaches(false); c.setConnectTimeout(10000); c.setReadTimeout(10000);
                if (c.getResponseCode() != 200) return;
                String s; try (InputStream in = c.getInputStream()) { s = new String(readAll(in), "UTF-8").trim(); }
                final int nova = Integer.parseInt(s.replaceAll("\\D", ""));
                if (nova > instalada(a) && sp.getInt("atu_adiada", 0) != nova) a.runOnUiThread(() -> perguntar(a, nova));
            } catch (Exception ignored) { }
        }).start();
    }

    static byte[] readAll(InputStream in) throws java.io.IOException {
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[4096]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        return o.toByteArray();
    }

    static void perguntar(final Activity a, final int nova) {
        if (a.isFinishing() || a.isDestroyed()) return;
        new AlertDialog.Builder(a, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Versão " + nova + " do Meu Dia")
            .setMessage("Atualiza por cima, sem perder nada.")
            .setPositiveButton("Atualizar", (d, w) -> iniciar(a))
            .setNegativeButton("Agora não", (d, w) -> p(a).edit().putInt("atu_adiada", nova).apply())
            .show();
    }

    static boolean podeInstalar(Context c) { return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls(); }

    /** Pede a permissão (só na primeira vez) ou já baixa. */
    static void iniciar(final Activity a) {
        if (!podeInstalar(a)) {
            p(a).edit().putBoolean("atu_pendente", true).apply();
            Intent it = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()));
            a.startActivity(it);
            return;
        }
        baixar(a);
    }

    static void baixar(final Activity a) {
        if (ocupado) return;
        ocupado = true;
        final ProgressBar pb = new ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal);
        pb.setMax(100);
        final TextView tx = new TextView(a); tx.setText("Baixando a atualização…"); tx.setPadding(0, 0, 0, WidgetDados.dp(a, 8));
        LinearLayout box = new LinearLayout(a); box.setOrientation(LinearLayout.VERTICAL); int pd = WidgetDados.dp(a, 22); box.setPadding(pd, pd, pd, pd / 2);
        box.addView(tx); box.addView(pb);
        final AlertDialog dlg = new AlertDialog.Builder(a, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Atualizando o Meu Dia").setView(box).setCancelable(false).show();
        new Thread(() -> {
            try {
                File f = baixarArquivo(a, APK_URL + "?v=" + System.currentTimeMillis(), pct -> a.runOnUiThread(() -> pb.setProgress(pct)));
                a.runOnUiThread(() -> { try { dlg.dismiss(); } catch (Exception ignored) { } abrirInstalador(a, f); });
            } catch (Exception e) {
                a.runOnUiThread(() -> { try { dlg.dismiss(); } catch (Exception ignored) { }
                    new AlertDialog.Builder(a, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Não deu para baixar").setMessage("Confira a internet e tente de novo.").setPositiveButton("Tentar de novo", (d, w) -> baixar(a)).setNegativeButton("Fechar", null).show(); });
            } finally { ocupado = false; }
        }).start();
    }

    interface Progresso { void p(int pct); }

    static File baixarArquivo(Context ctx, String url, Progresso prog) throws Exception {
        File dir = new File(ctx.getCacheDir(), "apk"), f = new File(dir, "MeuDia.apk");
        dir.mkdirs(); if (f.exists()) f.delete();
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(30000);
        int code = c.getResponseCode();
        for (int i = 0; i < 5 && code >= 300 && code < 400; i++) { String loc = c.getHeaderField("Location"); c.disconnect(); c = (HttpURLConnection) new URL(loc).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(30000); code = c.getResponseCode(); }
        if (code != 200) throw new java.io.IOException("HTTP " + code);
        long tot = c.getContentLengthLong(), lido = 0; int ult = -1;
        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(f)) {
            byte[] b = new byte[65536]; int n;
            while ((n = in.read(b)) > 0) { out.write(b, 0, n); lido += n; int pct = tot > 0 ? (int) (lido * 100 / tot) : 0; if (pct != ult) { ult = pct; if (prog != null) prog.p(pct); } }
        }
        c.disconnect();
        if (f.length() < 500_000) throw new java.io.IOException("arquivo incompleto");
        return f;
    }

    static void abrirInstalador(Context ctx, File f) {
        Uri u = androidx.core.content.FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
        Intent it = new Intent(Intent.ACTION_VIEW);
        it.setDataAndType(u, "application/vnd.android.package-archive");
        it.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(it);
    }
}
