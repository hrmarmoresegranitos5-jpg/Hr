package com.hrmarmores.helena;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Telas feitas em código (sem XML), com as cores da Helena. */
final class Ui {
    static final int FUNDO = Color.parseColor("#0B0A09");
    static final int OURO = Color.parseColor("#C8A165");
    static final int TEXTO = Color.parseColor("#F3EFE9");
    static final int CINZA = Color.parseColor("#9A8F83");

    static int dp(Activity a, int v) {
        return Math.round(v * a.getResources().getDisplayMetrics().density);
    }

    static LinearLayout coluna(Activity a) {
        LinearLayout l = new LinearLayout(a);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setBackgroundColor(FUNDO);
        int p = dp(a, 20);
        l.setPadding(p, dp(a, 36), p, p);
        return l;
    }

    static TextView texto(Activity a, String s, int sp, int cor, boolean negrito) {
        TextView t = new TextView(a);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(cor);
        if (negrito) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(a, 6), 0, dp(a, 6));
        return t;
    }

    static Button botao(Activity a, String s, boolean principal, View.OnClickListener ao) {
        Button b = new Button(a);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(principal ? Color.parseColor("#16110A") : TEXTO);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(a, 26));
        g.setColor(principal ? OURO : Color.parseColor("#1A1816"));
        if (!principal) g.setStroke(dp(a, 1), Color.parseColor("#2A2622"));
        b.setBackground(g);
        b.setGravity(Gravity.CENTER);
        b.setOnClickListener(ao);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(a, 52));
        lp.topMargin = dp(a, 10);
        b.setLayoutParams(lp);
        return b;
    }

    private Ui() {}
}
