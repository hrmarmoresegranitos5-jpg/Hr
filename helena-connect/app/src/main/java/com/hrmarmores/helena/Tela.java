package com.hrmarmores.helena;

import android.app.Activity;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Base das telas secundárias: tema HR, topo com voltar e título, conteúdo rolável. */
abstract class Tela extends Activity {
    LinearLayout conteudo;

    abstract String titulo();
    abstract void montar();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.tema(this);
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Ui.FUNDO);
        sv.setFitsSystemWindows(true);
        conteudo = Ui.coluna(this);
        int p = Ui.dp(this, 16);
        conteudo.setPadding(p, Ui.dp(this, 10), p, Ui.dp(this, 30));
        sv.addView(conteudo);
        setContentView(sv);
    }

    @Override
    protected void onResume() {
        super.onResume();
        recarregar();
    }

    void recarregar() {
        conteudo.removeAllViews();
        LinearLayout topo = Ui.linha(this);
        TextView voltar = Ui.texto(this, "←", 24, Ui.TEXTO, false);
        voltar.setGravity(Gravity.CENTER);
        voltar.setContentDescription("Voltar");
        voltar.setOnClickListener(v -> finish());
        topo.addView(voltar, new LinearLayout.LayoutParams(Ui.dp(this, 44), Ui.dp(this, 44)));
        topo.addView(Ui.texto(this, titulo(), 22, Ui.TEXTO, true));
        conteudo.addView(topo);
        montar();
    }

    /** Estado vazio: diz o que é e o próximo passo (padrão HR). */
    View vazio(String texto) {
        TextView t = Ui.texto(this, texto, 15, Ui.CINZA, false);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, Ui.dp(this, 40), 0, Ui.dp(this, 20));
        return t;
    }
}
