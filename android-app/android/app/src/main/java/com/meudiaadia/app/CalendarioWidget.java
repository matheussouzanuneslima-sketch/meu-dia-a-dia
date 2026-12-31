package com.meudiaadia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget Calendário: hoje em destaque à esquerda e o mês à direita (bolinhas nos dias com compromisso, férias e feriados). */
public class CalendarioWidget extends AppWidgetProvider {
    static final int[] EV = {R.id.e1, R.id.e2}, EQ = {R.id.eq1, R.id.eq2}, ET = {R.id.et1, R.id.et2};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { for (int id : ids) mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, android.os.Bundle novas) { mgr.updateAppWidget(id, WidgetDados.porTamanho(mgr, id, t -> montar(ctx, t), TAMANHOS)); }

    /** Mês mostrado: o escolhido na janelinha (só vale no dia em que foi escolhido) ou o atual. */
    static String mesVisto(Context ctx) {
        SharedPreferences p = WidgetDados.prefs(ctx);
        String m = p.getString("cal_mes", ""), em = p.getString("cal_mes_em", "");
        return m.length() == 7 && WidgetDados.hoje().equals(em) ? m : WidgetDados.hoje().substring(0, 7);
    }

    static Set<String> conjunto(JSONArray a) { Set<String> s = new HashSet<>(); if (a != null) for (int i = 0; i < a.length(); i++) s.add(a.optString(i)); return s; }

    static int id(Context ctx, String nome) { return ctx.getResources().getIdentifier(nome, "id", ctx.getPackageName()); }

    static final int[][] TAMANHOS = {{180, 170}, {180, 250}};

    static RemoteViews montar(Context ctx, int[] t) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_calendario);
        Calendar hk = Calendar.getInstance();
        String hoje = WidgetDados.hoje();
        v.setTextViewText(R.id.dsem, WidgetDados.DIAS[hk.get(Calendar.DAY_OF_WEEK) - 1]);
        v.setTextViewText(R.id.dnum, String.valueOf(hk.get(Calendar.DAY_OF_MONTH)));
        v.setTextViewText(R.id.dmes, WidgetDados.MESES[hk.get(Calendar.MONTH)]);
        JSONObject cal = WidgetDados.dados(ctx).optJSONObject("cal");
        if (cal == null) cal = new JSONObject();

        // próximos compromissos (só se os dados são de hoje)
        JSONArray pr = WidgetDados.deHoje(ctx) ? cal.optJSONArray("prox") : null;
        String agora = WidgetDados.agoraHm();
        int n = 0;
        if (pr != null) for (int i = 0; i < pr.length() && n < 2; i++) {
            JSONObject x = pr.optJSONObject(i);
            if (x == null) continue;
            String q = x.optString("q", "");
            if (q.matches("\\d{2}:\\d{2}") && q.compareTo(agora) < 0) continue;
            v.setViewVisibility(EV[n], View.VISIBLE);
            v.setTextViewText(EQ[n], q);
            v.setTextViewText(ET[n], x.optString("t", ""));
            n++;
        }
        for (int i = n; i < 2; i++) v.setViewVisibility(EV[i], View.GONE);
        boolean compacto = t[1] < 230; // 3x3: só o dia em cima, o mês ganha o espaço
        if (compacto) { for (int i = 0; i < 2; i++) v.setViewVisibility(EV[i], View.GONE); }
        v.setTextViewTextSize(R.id.dnum, android.util.TypedValue.COMPLEX_UNIT_SP, compacto ? 22 : 30);
        v.setViewVisibility(R.id.evazio, n == 0 && !compacto ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.evazio, WidgetDados.deHoje(ctx) ? "Nada marcado" : "Abra o app");

        // o mês
        String ym = mesVisto(ctx);
        int ano = Integer.parseInt(ym.substring(0, 4)), mes = Integer.parseInt(ym.substring(5, 7)) - 1;
        int acento = androidx.core.content.ContextCompat.getColor(ctx, R.color.wg_lar), corFe = androidx.core.content.ContextCompat.getColor(ctx, R.color.wg_fe_txt);
        String nomeMes = WidgetDados.maiuscula(WidgetDados.MESES[mes]) + (ano != hk.get(Calendar.YEAR) ? " " + ano : "");
        SpannableStringBuilder tm = new SpannableStringBuilder(nomeMes + " ▾");
        tm.setSpan(new ForegroundColorSpan(acento), nomeMes.length() + 1, tm.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        tm.setSpan(new RelativeSizeSpan(0.8f), nomeMes.length() + 1, tm.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        v.setTextViewText(R.id.mes, tm);

        JSONObject ev = cal.optJSONObject("ev");
        if (ev == null) ev = new JSONObject();
        Set<String> fer = conjunto(cal.optJSONArray("fer")), fe = conjunto(cal.optJSONArray("fe"));
        Calendar k = Calendar.getInstance();
        k.clear(); k.set(ano, mes, 1);
        int desloc = k.get(Calendar.DAY_OF_WEEK) - 1, noMes = k.getActualMaximum(Calendar.DAY_OF_MONTH);
        int linhas = (desloc + noMes + 6) / 7;
        k.add(Calendar.DAY_OF_MONTH, -desloc);
        for (int r = 0; r < 6; r++) v.setViewVisibility(id(ctx, "w" + r), r < linhas ? View.VISIBLE : View.GONE);
        for (int i = 0; i < linhas * 7; i++, k.add(Calendar.DAY_OF_MONTH, 1)) {
            int cel = id(ctx, "c" + i), col = i % 7;
            String iso = WidgetDados.iso(k);
            boolean doMes = k.get(Calendar.MONTH) == mes, eHoje = iso.equals(hoje), feriado = doMes && fer.contains(iso);
            String num = String.valueOf(k.get(Calendar.DAY_OF_MONTH));
            SpannableStringBuilder s = new SpannableStringBuilder(num);
            if (eHoje) { s.setSpan(new ForegroundColorSpan(Color.WHITE), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); s.setSpan(new StyleSpan(Typeface.BOLD), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); }
            else if (doMes && fe.contains(iso)) { s.setSpan(new ForegroundColorSpan(corFe), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); s.setSpan(new StyleSpan(Typeface.BOLD), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); }
            else if (feriado) { s.setSpan(new ForegroundColorSpan(Color.rgb(220, 38, 38)), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); s.setSpan(new StyleSpan(Typeface.BOLD), 0, num.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); }
            // bolinhas (até 3), numa linha pequena embaixo do número
            s.append('\n');
            int ini = s.length();
            JSONArray cs = doMes && !eHoje ? ev.optJSONArray(iso) : null;
            if (cs != null && cs.length() > 0) {
                for (int j = 0; j < Math.min(3, cs.length()); j++) {
                    if (j > 0) s.append('\u2009');
                    int a = s.length();
                    s.append('●');
                    s.setSpan(new ForegroundColorSpan(WidgetDados.cor(cs.optString(j), acento)), a, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }
            } else s.append('\u00A0');
            s.setSpan(new RelativeSizeSpan(0.42f), ini, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            v.setTextViewText(cel, s);
            int fundo = 0;
            if (eHoje) fundo = R.drawable.cal_hoje;
            else if (doMes && fe.contains(iso)) {
                Calendar a = (Calendar) k.clone(); a.add(Calendar.DAY_OF_MONTH, -1);
                Calendar d = (Calendar) k.clone(); d.add(Calendar.DAY_OF_MONTH, 1);
                boolean antes = col > 0 && fe.contains(WidgetDados.iso(a)), depois = col < 6 && fe.contains(WidgetDados.iso(d));
                fundo = antes && depois ? R.drawable.cal_fe_meio : antes ? R.drawable.cal_fe_fim : depois ? R.drawable.cal_fe_ini : R.drawable.cal_fe_so;
            }
            v.setInt(cel, "setBackgroundResource", fundo);
            v.setFloat(cel, "setAlpha", !doMes ? 0.3f : eHoje || feriado ? 1f : (col == 0 || col == 6) ? 0.72f : 1f);
            v.setOnClickPendingIntent(cel, WidgetDados.abrir(ctx, "dia/" + iso));
        }
        Intent it = new Intent(ctx, MesActivity.class);
        it.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        v.setOnClickPendingIntent(R.id.mes, PendingIntent.getActivity(ctx, 77, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        v.setOnClickPendingIntent(R.id.mais, WidgetDados.abrir(ctx, "comp"));
        v.setOnClickPendingIntent(R.id.esq, WidgetDados.abrir(ctx, "dia/" + hoje));
        return v;
    }

    static String ym(int ano, int mes0) { return String.format(Locale.US, "%04d-%02d", ano, mes0 + 1); }
}
