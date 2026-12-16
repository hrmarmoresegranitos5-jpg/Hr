package com.hrmarmores.helena;

import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Central de avisos: o que aconteceu com a Helena (do registro real do app), separado por tipo. */
public class CentralActivity extends Tela {

    private String filtro = "todos";

    @Override String titulo() { return "Central de avisos"; }

    static String tipo(String linha) {
        String l = linha.toLowerCase();
        if (l.matches(".*(falhou|falha|erro|recusad|não consegui|nao consegui|parou|vigia|negou|não instalou|vencido).*")) return "erros";
        if (l.contains("atualiz")) return "atualizacoes";
        if (l.matches(".*(relógio|relogio|bluetooth|⌚|microfone|áudio|audio).*")) return "relogio";
        if (l.contains("escuta") || l.contains("ouvi \"helena\"")) return "escuta";
        return "conversa";
    }

    private static String icone(String t) {
        switch (t) {
            case "erros": return "⚠️";
            case "atualizacoes": return "🔄";
            case "relogio": return "⌚";
            case "escuta": return "👂";
            default: return "💬";
        }
    }

    @Override
    void montar() {
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout f = Ui.linha(this);
        f.setPadding(0, Ui.dp(this, 10), 0, Ui.dp(this, 4));
        String[][] fs = {{"todos", "Todos"}, {"erros", "⚠️ Problemas"}, {"relogio", "⌚ Relógio"}, {"atualizacoes", "🔄 Atualizações"}, {"escuta", "👂 Escuta"}, {"conversa", "💬 Conversa"}};
        for (String[] x : fs) {
            TextView c = Ui.chip(this, x[1], v -> { filtro = x[0]; recarregar(); });
            if (x[0].equals(filtro)) { c.setBackground(Ui.fundo(Ui.OURO, Ui.dp(this, 22), 0)); c.setTextColor(Ui.escuro ? 0xFF16110A : 0xFFFFFFFF); }
            f.addView(c);
        }
        hs.addView(f);
        conteudo.addView(hs);

        String reg = Registro.ler(this);
        int n = 0;
        if (!reg.isEmpty()) {
            for (String linha : reg.split("\n")) {
                String t = tipo(linha);
                if (!filtro.equals("todos") && !filtro.equals(t)) continue;
                n++;
                String quando = linha.length() > 16 ? linha.substring(0, 14) : "";
                String texto = linha.length() > 16 ? linha.substring(16).trim() : linha;
                LinearLayout c = Ui.cartao(this, null);
                ((LinearLayout.LayoutParams) c.getLayoutParams()).topMargin = Ui.dp(this, 8);
                c.addView(Ui.texto(this, icone(t) + "  " + texto, 15, t.equals("erros") ? Ui.VERMELHO : Ui.TEXTO, false));
                c.addView(Ui.texto(this, quando, 12, Ui.CINZA, false));
                conteudo.addView(c);
            }
        }
        if (n == 0) conteudo.addView(vazio(filtro.equals("todos") ? "Nenhum aviso ainda." : "Nenhum aviso deste tipo. 👍"));
        else {
            conteudo.addView(Ui.botao(this, "Limpar avisos", false, v -> { Registro.limpar(this); recarregar(); }));
            conteudo.addView(Ui.texto(this, "Os 60 avisos mais recentes ficam guardados só neste celular.", 12, Ui.CINZA, false));
        }
    }
}
