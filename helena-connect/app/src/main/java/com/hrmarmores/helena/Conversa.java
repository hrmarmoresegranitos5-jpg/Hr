package com.hrmarmores.helena;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Histórico da conversa com a Helena, guardado no celular (últimas 120 mensagens). */
final class Conversa {
    static final String EU = "eu", ELA = "ela", AVISO = "aviso";
    private static final int MAX = 120;

    static final class Msg {
        final String quem, texto;
        final long quando;
        Msg(String quem, String texto, long quando) { this.quem = quem; this.texto = texto; this.quando = quando; }
    }

    static synchronized List<Msg> ler(Context c) {
        List<Msg> l = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(c.getSharedPreferences("conversa", Context.MODE_PRIVATE).getString("msgs", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                l.add(new Msg(o.optString("q"), o.optString("t"), o.optLong("w")));
            }
        } catch (Exception ignored) {}
        return l;
    }

    static synchronized Msg add(Context c, String quem, String texto) {
        Msg m = new Msg(quem, texto, System.currentTimeMillis());
        try {
            JSONArray a = new JSONArray(c.getSharedPreferences("conversa", Context.MODE_PRIVATE).getString("msgs", "[]"));
            a.put(new JSONObject().put("q", quem).put("t", texto).put("w", m.quando));
            JSONArray b = new JSONArray();
            for (int i = Math.max(0, a.length() - MAX); i < a.length(); i++) b.put(a.get(i));
            c.getSharedPreferences("conversa", Context.MODE_PRIVATE).edit().putString("msgs", b.toString()).apply();
        } catch (Exception ignored) {}
        return m;
    }

    static synchronized void limpar(Context c) {
        c.getSharedPreferences("conversa", Context.MODE_PRIVATE).edit().remove("msgs").apply();
    }

    private Conversa() {}
}
