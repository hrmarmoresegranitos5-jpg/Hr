package com.hrmarmores.helena;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Diário simples dos acionamentos, para saber por qual caminho o relógio chamou a Helena. */
final class Registro {
    private static final String PREF = "registro", CHAVE = "linhas";
    private static final int MAX = 60;

    static synchronized void add(Context c, String texto) {
        SharedPreferences p = c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        String hora = new SimpleDateFormat("dd/MM HH:mm:ss", Locale.US).format(new Date());
        String atual = p.getString(CHAVE, "");
        String novo = hora + "  " + texto + (atual.isEmpty() ? "" : "\n" + atual);
        String[] l = novo.split("\n");
        if (l.length > MAX) {
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < MAX; i++) s.append(i == 0 ? "" : "\n").append(l[i]);
            novo = s.toString();
        }
        p.edit().putString(CHAVE, novo).apply();
    }

    static String ler(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(CHAVE, "");
    }

    static void limpar(Context c) {
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().remove(CHAVE).apply();
    }

    private Registro() {}
}
