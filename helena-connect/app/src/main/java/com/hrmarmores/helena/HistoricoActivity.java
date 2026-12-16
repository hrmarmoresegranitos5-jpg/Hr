package com.hrmarmores.helena;

import android.content.Intent;
import android.text.Editable;
import android.text.TextWatcher;
import android.widget.EditText;
import android.widget.LinearLayout;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** Histórico das conversas com a Helena, por dia, com busca. */
public class HistoricoActivity extends Tela {

    private String busca = "";
    private LinearLayout lista;

    @Override String titulo() { return "Histórico"; }

    @Override
    void montar() {
        EditText campo = new EditText(this);
        campo.setHint("Buscar nas conversas…");
        campo.setText(busca);
        campo.setTextSize(16);
        campo.setTextColor(Ui.TEXTO);
        campo.setHintTextColor(Ui.CINZA);
        campo.setSingleLine(true);
        campo.setPadding(Ui.dp(this, 16), Ui.dp(this, 10), Ui.dp(this, 16), Ui.dp(this, 10));
        campo.setBackground(Ui.fundo(Ui.CARTAO, Ui.dp(this, 22), Ui.BORDA));
        campo.setLayoutParams(Ui.larguraToda(this, 10));
        campo.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void afterTextChanged(Editable e) { busca = e.toString(); listar(); }
        });
        conteudo.addView(campo);
        lista = Ui.coluna(this);
        conteudo.addView(lista);
        listar();
    }

    private void listar() {
        lista.removeAllViews();
        List<Conversa.Msg> msgs = Conversa.ler(this);
        String b = ComandosLocais.normalizar(busca);
        SimpleDateFormat dia = new SimpleDateFormat("EEEE, d 'de' MMMM", new Locale("pt", "BR"));
        SimpleDateFormat hora = new SimpleDateFormat("HH:mm", Locale.US);
        String diaAtual = null;
        int achadas = 0;
        for (int i = msgs.size() - 1; i >= 0; i--) { // mais recentes primeiro
            Conversa.Msg m = msgs.get(i);
            if (!b.isEmpty() && !ComandosLocais.normalizar(m.texto).contains(b)) continue;
            achadas++;
            String d = rotuloDia(m.quando, dia);
            if (!d.equals(diaAtual)) {
                diaAtual = d;
                android.widget.TextView t = Ui.texto(this, d, 14, Ui.OURO, true);
                t.setPadding(0, Ui.dp(this, 16), 0, Ui.dp(this, 2));
                lista.addView(t);
            }
            Conversa.Msg comHora = new Conversa.Msg(m.quem, hora.format(new Date(m.quando)) + "  ·  " + m.texto, m.quando);
            lista.addView(Ui.balao(this, comHora));
        }
        if (achadas == 0) {
            lista.addView(vazio(msgs.isEmpty()
                    ? "Nenhuma conversa ainda.\nFale com a Helena pelo relógio ou pelo 🎤."
                    : "Nada encontrado para \"" + busca + "\"."));
            if (msgs.isEmpty()) lista.addView(Ui.botao(this, "Falar com a Helena", true, v ->
                    startActivity(new Intent(this, ConversaActivity.class).putExtra(ConversaActivity.EXTRA_OUVIR, true))));
        } else {
            lista.addView(Ui.texto(this, achadas + (achadas == 1 ? " mensagem" : " mensagens") + " · ficam só neste celular (as últimas 120).", 12, Ui.CINZA, false));
        }
    }

    private static String rotuloDia(long t, SimpleDateFormat f) {
        Calendar c = Calendar.getInstance(), h = Calendar.getInstance();
        c.setTimeInMillis(t);
        if (c.get(Calendar.YEAR) == h.get(Calendar.YEAR) && c.get(Calendar.DAY_OF_YEAR) == h.get(Calendar.DAY_OF_YEAR)) return "Hoje";
        h.add(Calendar.DAY_OF_YEAR, -1);
        if (c.get(Calendar.YEAR) == h.get(Calendar.YEAR) && c.get(Calendar.DAY_OF_YEAR) == h.get(Calendar.DAY_OF_YEAR)) return "Ontem";
        return f.format(new Date(t));
    }
}
