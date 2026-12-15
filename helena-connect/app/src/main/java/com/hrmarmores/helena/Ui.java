package com.hrmarmores.helena;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.util.Linkify;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.CompoundButton;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.widget.TextView;

/** Peças de tela feitas em código (sem XML), com as cores da Helena. */
final class Ui {
    static final int FUNDO = Color.parseColor("#0B0A09");
    static final int CARTAO = Color.parseColor("#151311");
    static final int BORDA = Color.parseColor("#2A2622");
    static final int OURO = Color.parseColor("#C8A165");
    static final int OURO_ESCURO = Color.parseColor("#16110A");
    static final int TEXTO = Color.parseColor("#F3EFE9");
    static final int CINZA = Color.parseColor("#9A8F83");
    static final int VERDE = Color.parseColor("#6FCF97");
    static final int VERMELHO = Color.parseColor("#FF8A7A");

    static int dp(Activity a, int v) {
        return Math.round(v * a.getResources().getDisplayMetrics().density);
    }

    static GradientDrawable fundo(int cor, float raio, int borda) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        g.setCornerRadius(raio);
        if (borda != 0) g.setStroke(2, borda);
        return g;
    }

    static LinearLayout coluna(Activity a) {
        LinearLayout l = new LinearLayout(a);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    static LinearLayout linha(Activity a) {
        LinearLayout l = new LinearLayout(a);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    static TextView texto(Activity a, String s, int sp, int cor, boolean negrito) {
        TextView t = new TextView(a);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(cor);
        t.setLineSpacing(0, 1.15f);
        if (negrito) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    static LinearLayout.LayoutParams larguraToda(Activity a, int topo) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(a, topo);
        return lp;
    }

    static Button botao(Activity a, String s, boolean principal, View.OnClickListener ao) {
        Button b = new Button(a);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(15);
        b.setTextColor(principal ? OURO_ESCURO : TEXTO);
        b.setBackground(fundo(principal ? OURO : Color.parseColor("#1F1C19"), dp(a, 22), principal ? 0 : BORDA));
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(a, 14), 0, dp(a, 14), 0);
        b.setOnClickListener(ao);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(a, 46));
        lp.topMargin = dp(a, 8);
        b.setLayoutParams(lp);
        return b;
    }

    /** Cartão com título, usado nas seções dos Ajustes. */
    static LinearLayout cartao(Activity a, String titulo) {
        LinearLayout c = coluna(a);
        c.setBackground(fundo(CARTAO, dp(a, 18), BORDA));
        c.setPadding(dp(a, 16), dp(a, 14), dp(a, 16), dp(a, 14));
        c.setLayoutParams(larguraToda(a, 14));
        if (titulo != null) c.addView(texto(a, titulo, 17, OURO, true));
        return c;
    }

    /** Linha de checagem: ✅/⚠️ + título + detalhe + botão para resolver (opcional). */
    static View checagem(Activity a, boolean ok, String titulo, String detalhe, String acao, View.OnClickListener ao) {
        LinearLayout l = coluna(a);
        l.setLayoutParams(larguraToda(a, 10));
        TextView t = texto(a, (ok ? "✅  " : "⚠️  ") + titulo, 15, ok ? TEXTO : Color.parseColor("#F2C94C"), true);
        l.addView(t);
        if (detalhe != null && !detalhe.isEmpty()) {
            TextView d = texto(a, detalhe, 13, CINZA, false);
            d.setPadding(dp(a, 28), dp(a, 2), 0, 0);
            l.addView(d);
        }
        if (acao != null && ao != null) {
            Button b = botao(a, acao, !ok, ao);
            ((LinearLayout.LayoutParams) b.getLayoutParams()).leftMargin = dp(a, 28);
            l.addView(b);
        }
        return l;
    }

    /** Interruptor com título e explicação. */
    static View interruptor(Activity a, String titulo, String detalhe, boolean valor, CompoundButton.OnCheckedChangeListener ao) {
        LinearLayout l = linha(a);
        l.setLayoutParams(larguraToda(a, 12));
        LinearLayout txt = coluna(a);
        txt.addView(texto(a, titulo, 15, TEXTO, true));
        if (detalhe != null) txt.addView(texto(a, detalhe, 13, CINZA, false));
        l.addView(txt, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        Switch s = new Switch(a);
        s.setChecked(valor);
        s.setOnCheckedChangeListener(ao);
        l.addView(s);
        return l;
    }

    /** Balão da conversa. */
    static View balao(Activity a, Conversa.Msg m) {
        LinearLayout envolve = linha(a);
        envolve.setLayoutParams(larguraToda(a, 8));
        TextView t = texto(a, m.texto, 16, TEXTO, false);
        t.setTextIsSelectable(true);
        t.setPadding(dp(a, 14), dp(a, 10), dp(a, 14), dp(a, 10));
        t.setMaxWidth(Math.round(a.getResources().getDisplayMetrics().widthPixels * 0.82f));
        if (Conversa.EU.equals(m.quem)) {
            envolve.setGravity(Gravity.END);
            t.setTextColor(OURO_ESCURO);
            t.setBackground(fundo(OURO, dp(a, 18), 0));
        } else if (Conversa.ELA.equals(m.quem)) {
            envolve.setGravity(Gravity.START);
            t.setBackground(fundo(Color.parseColor("#1A1816"), dp(a, 18), Color.parseColor("#27231F")));
            t.setLinkTextColor(Color.parseColor("#E8C98F"));
            Linkify.addLinks(t, Linkify.WEB_URLS | Linkify.PHONE_NUMBERS);
        } else {
            envolve.setGravity(Gravity.CENTER_HORIZONTAL);
            t.setTextSize(13);
            t.setTextColor(Color.parseColor("#E8C98F"));
            t.setBackground(fundo(Color.parseColor("#1E1A14"), dp(a, 14), 0));
        }
        envolve.addView(t);
        return envolve;
    }

    /** Chip de atalho. */
    static TextView chip(Activity a, String s, View.OnClickListener ao) {
        TextView t = texto(a, s, 14, Color.parseColor("#D9D0C4"), false);
        t.setPadding(dp(a, 14), dp(a, 9), dp(a, 14), dp(a, 9));
        t.setBackground(fundo(Color.parseColor("#171513"), dp(a, 20), BORDA));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.rightMargin = dp(a, 8);
        t.setLayoutParams(lp);
        t.setOnClickListener(ao);
        return t;
    }

    private Ui() {}
}
