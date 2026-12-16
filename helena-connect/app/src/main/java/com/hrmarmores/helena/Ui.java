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
    // Padrão visual HR: segue o tema do celular. Escuro = quase-preto 60 · grafite 30 · dourado 10.
    // Dourado só em ação principal e destaque; verde = deu certo, vermelho = erro, âmbar = atenção.
    static int FUNDO, CARTAO, CARTAO2, BORDA, OURO, OURO_ESCURO, TEXTO, CINZA, VERDE, VERMELHO, AMBAR, BALAO_ELA;
    static boolean escuro = true;

    static { cores(true); }

    private static void cores(boolean e) {
        escuro = e;
        if (e) {
            FUNDO = 0xFF0E0D0C; CARTAO = 0xFF171614; CARTAO2 = 0xFF1F1D1A; BORDA = 0xFF2C2925;
            OURO = 0xFFC8A165; OURO_ESCURO = 0xFF16110A; TEXTO = 0xFFEDE8E1; CINZA = 0xFFA39A8F;
            VERDE = 0xFF6FCF97; VERMELHO = 0xFFFF8A7A; AMBAR = 0xFFF2C94C; BALAO_ELA = 0xFF1C1A18;
        } else {
            FUNDO = 0xFFF4F1EC; CARTAO = 0xFFFFFFFF; CARTAO2 = 0xFFF0EBE3; BORDA = 0xFFE0D8CC;
            OURO = 0xFF8A6420; OURO_ESCURO = 0xFFFFFFFF; TEXTO = 0xFF1B1A17; CINZA = 0xFF5E574F;
            VERDE = 0xFF1E7A46; VERMELHO = 0xFFB3261E; AMBAR = 0xFF8A5A00; BALAO_ELA = 0xFFFFFFFF;
        }
    }

    /** Chamar no onCreate de cada tela: aplica o tema claro/escuro do celular e as barras do sistema. */
    static void tema(Activity a) {
        int modo = a.getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK;
        cores(modo != android.content.res.Configuration.UI_MODE_NIGHT_NO);
        a.getWindow().setStatusBarColor(FUNDO);
        a.getWindow().setNavigationBarColor(FUNDO);
        View d = a.getWindow().getDecorView();
        int f = d.getSystemUiVisibility();
        if (!escuro) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        else f &= ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        d.setSystemUiVisibility(f);
    }

    /** "Reduzir movimento"/animações desligadas no aparelho. */
    static boolean semMovimento(Activity a) {
        try { return android.provider.Settings.Global.getFloat(a.getContentResolver(), android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f; }
        catch (Exception e) { return false; }
    }

    /** Botão que achata ao toque (princípio 4) — resposta em até 100 ms. */
    static void toque(View v) {
        v.setOnTouchListener((x, ev) -> {
            if (ev.getAction() == android.view.MotionEvent.ACTION_DOWN) x.animate().scaleX(.97f).scaleY(.97f).setDuration(90).start();
            else if (ev.getAction() == android.view.MotionEvent.ACTION_UP || ev.getAction() == android.view.MotionEvent.ACTION_CANCEL)
                x.animate().scaleX(1f).scaleY(1f).setDuration(120).setInterpolator(new android.view.animation.OvershootInterpolator(2f)).start();
            return false;
        });
    }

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
        b.setBackground(fundo(principal ? OURO : CARTAO2, dp(a, 22), principal ? 0 : BORDA));
        toque(b);
        b.setGravity(Gravity.CENTER);
        b.setPadding(dp(a, 14), 0, dp(a, 14), 0);
        b.setOnClickListener(ao);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(a, 48));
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
        TextView t = texto(a, (ok ? "✅  " : "⚠️  ") + titulo, 15, ok ? TEXTO : AMBAR, true);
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

    interface Formato { String txt(int v); }
    interface Muda { void valor(int v); }

    /** Controle deslizante com título, explicação e o valor atual escrito. */
    static View controle(Activity a, String titulo, String detalhe, int min, int max, int valor, Formato fmt, Muda muda) {
        LinearLayout l = coluna(a);
        l.setLayoutParams(larguraToda(a, 14));
        LinearLayout topo = linha(a);
        topo.addView(texto(a, titulo, 15, TEXTO, true), new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        TextView v = texto(a, fmt.txt(valor), 15, OURO, true);
        topo.addView(v);
        l.addView(topo);
        if (detalhe != null) l.addView(texto(a, detalhe, 13, CINZA, false));
        android.widget.SeekBar sb = new android.widget.SeekBar(a);
        sb.setMax(max - min);
        sb.setProgress(Math.max(0, Math.min(max - min, valor - min)));
        sb.setMinimumHeight(dp(a, 44));
        sb.setContentDescription(titulo);
        sb.setOnSeekBarChangeListener(new android.widget.SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(android.widget.SeekBar s, int p, boolean u) { v.setText(fmt.txt(p + min)); if (u) muda.valor(p + min); }
            @Override public void onStartTrackingTouch(android.widget.SeekBar s) {}
            @Override public void onStopTrackingTouch(android.widget.SeekBar s) {}
        });
        l.addView(sb);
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
            t.setBackground(fundo(BALAO_ELA, dp(a, 18), BORDA));
            t.setLinkTextColor(OURO);
            Linkify.addLinks(t, Linkify.WEB_URLS | Linkify.PHONE_NUMBERS);
        } else {
            envolve.setGravity(Gravity.CENTER_HORIZONTAL);
            t.setTextSize(13);
            t.setTextColor(AMBAR);
            t.setBackground(fundo(CARTAO2, dp(a, 14), 0));
        }
        envolve.addView(t);
        return envolve;
    }

    /** Chip de atalho. */
    static TextView chip(Activity a, String s, View.OnClickListener ao) {
        TextView t = texto(a, s, 14, TEXTO, false);
        t.setPadding(dp(a, 14), dp(a, 11), dp(a, 14), dp(a, 11));
        t.setMinHeight(dp(a, 44));
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setBackground(fundo(CARTAO, dp(a, 22), BORDA));
        toque(t);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.rightMargin = dp(a, 8);
        t.setLayoutParams(lp);
        t.setOnClickListener(ao);
        return t;
    }

    private Ui() {}
}
