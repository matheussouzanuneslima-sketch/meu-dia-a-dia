package com.meudiaadia.app;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.widget.TextView;

/** Janelinha por cima da tela inicial para escolher o mês do widget Calendário (sem abrir o app). */
public class MesActivity extends Activity {
    private int ano, selAno, selMes;
    private static final int[] M = {R.id.m0, R.id.m1, R.id.m2, R.id.m3, R.id.m4, R.id.m5, R.id.m6, R.id.m7, R.id.m8, R.id.m9, R.id.m10, R.id.m11};

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setContentView(R.layout.mes_escolha);
        String ym = CalendarioWidget.mesVisto(this);
        selAno = Integer.parseInt(ym.substring(0, 4));
        selMes = Integer.parseInt(ym.substring(5, 7)) - 1;
        ano = selAno;
        findViewById(R.id.fora).setOnClickListener(v -> fechar());
        findViewById(R.id.menos).setOnClickListener(v -> { ano--; pintar(); });
        findViewById(R.id.mais).setOnClickListener(v -> { ano++; pintar(); });
        for (int i = 0; i < 12; i++) {
            final int m = i;
            findViewById(M[i]).setOnClickListener(v -> {
                WidgetDados.prefs(this).edit().putString("cal_mes", CalendarioWidget.ym(ano, m)).putString("cal_mes_em", WidgetDados.hoje()).apply();
                WidgetDados.atualizar(this, CalendarioWidget.class);
                fechar();
            });
        }
        findViewById(R.id.hoje).setOnClickListener(v -> {
            WidgetDados.prefs(this).edit().remove("cal_mes").remove("cal_mes_em").apply();
            WidgetDados.atualizar(this, CalendarioWidget.class);
            fechar();
        });
        pintar();
    }

    private void pintar() {
        ((TextView) findViewById(R.id.ano)).setText(String.valueOf(ano));
        int txt = androidx.core.content.ContextCompat.getColor(this, R.color.wg_txt);
        for (int i = 0; i < 12; i++) {
            TextView t = findViewById(M[i]);
            boolean on = ano == selAno && i == selMes;
            t.setBackgroundResource(on ? R.drawable.mes_on : 0);
            t.setTextColor(on ? Color.WHITE : txt);
        }
    }

    private void fechar() {
        finish();
        overridePendingTransition(0, android.R.anim.fade_out);
    }
}
