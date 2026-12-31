package com.meudiaadia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import java.io.File;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONObject;

/** O que os widgets têm em comum: os dados que o site manda, as imagens, os toques e as datas em português. */
final class WidgetDados {
    private WidgetDados() {}

    static final String[] DIAS = {"Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"};
    static final String[] DIAS_C = {"dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."};
    static final String[] MESES = {"janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"};
    static final Class<?>[] TODOS = {HumorWidget.class, HojeWidget.class, HabitosWidget.class, PlantaWidget.class, ViagemWidget.class, CalendarioWidget.class, AtalhosWidget.class, JardimHabitosWidget.class, AcademiaWidget.class, TodosWidget.class, NotaWidget.class};

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(HumorWidget.PREFS, Context.MODE_PRIVATE); }

    static JSONObject dados(Context c) {
        try { return new JSONObject(prefs(c).getString("dados", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    /** Os dados são do dia de hoje? (o site manda quando está aberto; de um dia para o outro, listas do dia ficam vazias) */
    static boolean deHoje(Context c) { return hoje().equals(prefs(c).getString("dia", "")); }

    static String iso(Calendar k) { return String.format(Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH)); }
    static String hoje() { return iso(Calendar.getInstance()); }
    static String agoraHm() { Calendar k = Calendar.getInstance(); return String.format(Locale.US, "%02d:%02d", k.get(Calendar.HOUR_OF_DAY), k.get(Calendar.MINUTE)); }
    static String maiuscula(String s) { return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(new Locale("pt", "BR")) + s.substring(1); }

    /** Toque que abre o app numa tela: meudia://abrir/<acao> */
    static PendingIntent abrir(Context c, String acao) {
        Intent it = new Intent(c, MainActivity.class);
        it.setAction(Intent.ACTION_VIEW);
        it.setData(Uri.parse("meudia://abrir/" + acao));
        it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, ("abrir/" + acao).hashCode(), it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static File arquivo(Context c, String nome) { return new File(c.getFilesDir(), "wg_" + nome + ".img"); }

    static Bitmap imagem(Context c, String nome) {
        File f = arquivo(c, nome);
        if (!f.exists()) return null;
        try { return BitmapFactory.decodeFile(f.getPath()); } catch (Throwable e) { return null; }
    }

    static int dp(Context c, float v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    /** O anel do dia (igual ao do cartão Seu dia): fundo azul-escuro, arco dourado, verde quando completa. */
    static Bitmap anel(Context c, int p) {
        int s = dp(c, 50);
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        float esp = dp(c, 5), m = esp / 2f + 0.5f;
        RectF r = new RectF(m, m, s - m, s - m);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        t.setStyle(Paint.Style.STROKE); t.setStrokeWidth(esp); t.setColor(Color.argb(72, 255, 255, 255));
        cv.drawArc(r, 0, 360, false, t);
        t.setColor(p >= 100 ? Color.rgb(34, 197, 94) : Color.rgb(251, 191, 36)); t.setStrokeCap(Paint.Cap.ROUND);
        if (p > 0) cv.drawArc(r, -90, Math.max(4f, Math.min(100, p) * 3.6f), false, t);
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG); f.setColor(Color.rgb(24, 33, 74));
        cv.drawCircle(s / 2f, s / 2f, s / 2f - esp - dp(c, 1), f);
        Paint tx = new Paint(Paint.ANTI_ALIAS_FLAG); tx.setColor(Color.WHITE); tx.setTypeface(Typeface.DEFAULT_BOLD);
        tx.setTextSize(dp(c, p >= 100 ? 11 : 12)); tx.setTextAlign(Paint.Align.CENTER);
        cv.drawText(p + "%", s / 2f, s / 2f - (tx.descent() + tx.ascent()) / 2f, tx);
        return b;
    }

    /** Pede para todos os widgets se redesenharem. */
    static void atualizarTodos(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : TODOS) {
            int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
            if (ids == null || ids.length == 0) continue;
            Intent i = new Intent(c, k);
            i.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            c.sendBroadcast(i);
        }
    }

    static void atualizar(Context c, Class<?> k) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
        if (ids == null || ids.length == 0) return;
        Intent i = new Intent(c, k);
        i.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        c.sendBroadcast(i);
    }

    /** Largura e altura atuais do widget em dp (no celular em pé: largura mínima e altura máxima). */
    static int[] tam(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new int[]{w > 0 ? w : 250, h > 0 ? h : 110};
    }

    interface Montador { android.widget.RemoteViews montar(int[] t); }

    /** Android 12+: entrega uma arrumação para cada tamanho e o próprio celular escolhe a que cabe (sem depender do tamanho informado).
     *  Antes do 12: usa o tamanho informado pelo celular. */
    static android.widget.RemoteViews porTamanho(AppWidgetManager m, int id, Montador f, int[][] tams) {
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            java.util.Map<android.util.SizeF, android.widget.RemoteViews> mp = new java.util.HashMap<>();
            for (int[] t : tams) mp.put(new android.util.SizeF(t[0], t[1]), f.montar(t));
            return new android.widget.RemoteViews(mp);
        }
        return f.montar(tam(m, id));
    }

    static int cor(String hex, int padrao) { try { return Color.parseColor(hex); } catch (Exception e) { return padrao; } }
}
