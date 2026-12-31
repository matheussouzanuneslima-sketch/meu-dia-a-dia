package com.meudiaadia.app;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;

/** Ao colocar o widget Anotação: escolher qual anotação ele abre. */
public class NotaEscolhaActivity extends Activity {
    private int wid = AppWidgetManager.INVALID_APPWIDGET_ID;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setResult(RESULT_CANCELED);
        Bundle ex = getIntent().getExtras();
        if (ex != null) wid = ex.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (wid == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }
        setContentView(R.layout.nota_escolha);
        findViewById(R.id.fora).setOnClickListener(v -> finish());
        LinearLayout lista = findViewById(R.id.lista);
        JSONArray l = WidgetDados.dados(this).optJSONArray("notas");
        int txt = ContextCompat.getColor(this, R.color.wg_txt), mut = ContextCompat.getColor(this, R.color.wg_mut), pad = WidgetDados.dp(this, 10);
        if (l == null || l.length() == 0) {
            TextView t = new TextView(this);
            t.setText("Abra o app uma vez para carregar as suas anotações.");
            t.setTextColor(mut); t.setTextSize(14); t.setPadding(pad, pad, pad, pad);
            lista.addView(t);
            return;
        }
        for (int i = 0; i < l.length(); i++) {
            final JSONObject x = l.optJSONObject(i);
            if (x == null) continue;
            LinearLayout item = new LinearLayout(this);
            item.setOrientation(LinearLayout.VERTICAL);
            item.setPadding(pad, pad, pad, pad);
            item.setBackgroundResource(R.drawable.wg_linha_soft);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.bottomMargin = WidgetDados.dp(this, 6);
            TextView t = new TextView(this); t.setText(x.optString("t", "Sem título")); t.setTextColor(txt); t.setTextSize(15); t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
            TextView p = new TextView(this); p.setText(x.optString("p", "")); p.setTextColor(mut); p.setTextSize(12.5f); p.setMaxLines(2);
            item.addView(t); if (!x.optString("p", "").isEmpty()) item.addView(p);
            item.setOnClickListener(v -> escolher(x.optString("id", ""), x.optString("t", "")));
            lista.addView(item, lp);
        }
    }

    private void escolher(String nid, String tit) {
        WidgetDados.prefs(this).edit().putString("nota_" + wid, nid).putString("nota_t_" + wid, tit).apply();
        AppWidgetManager.getInstance(this).updateAppWidget(wid, NotaWidget.montar(this, wid));
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, wid));
        finish();
    }
}
