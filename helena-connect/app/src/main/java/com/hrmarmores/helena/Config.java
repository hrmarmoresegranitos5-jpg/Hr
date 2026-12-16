package com.hrmarmores.helena;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Ligação com a Helena do worker e preferências do app. */
final class Config {
    private static SharedPreferences p(Context c) { return c.getSharedPreferences("helena", Context.MODE_PRIVATE); }

    // ---------- ligação com a Helena ----------

    /** Aceita o link que o bot manda no WhatsApp ("link da Helena"), mesmo no meio de outro texto. */
    static boolean salvarLink(Context c, String texto) {
        if (texto == null) return false;
        Matcher m = Pattern.compile("https://[^\\s]+/helena\\?k=[A-Za-z0-9_-]+").matcher(texto);
        if (!m.find()) return false;
        Uri u = Uri.parse(m.group());
        String k = u.getQueryParameter("k");
        if (k == null || k.length() < 10) return false;
        p(c).edit().putString("base", u.getScheme() + "://" + u.getHost()).putString("k", k).apply();
        return true;
    }

    static void desligar(Context c) { p(c).edit().remove("base").remove("k").apply(); }
    static boolean ligada(Context c) { return !k(c).isEmpty() && !base(c).isEmpty(); }
    static String base(Context c) { return p(c).getString("base", ""); }
    static String k(Context c) { return p(c).getString("k", ""); }
    static String api(Context c) { return base(c) + "/helena/api?k=" + Uri.encode(k(c)); }
    static String pagina(Context c) { return base(c) + "/helena?k=" + Uri.encode(k(c)); }

    // ---------- preferências ----------

    /** Responder no alto-falante do relógio (senão, no celular). */
    static boolean respostaNoRelogio(Context c) { return p(c).getBoolean("respRelogio", true); }
    static void respostaNoRelogio(Context c, boolean v) { p(c).edit().putBoolean("respRelogio", v).apply(); }

    /** Depois de responder, ouvir de novo por alguns segundos (para "mais uma soleira", "pode confirmar"…). */
    static boolean continuarOuvindo(Context c) { return p(c).getBoolean("continuar", true); }
    static void continuarOuvindo(Context c, boolean v) { p(c).edit().putBoolean("continuar", v).apply(); }

    /** Resposta falada com a voz da Helena. */
    static boolean vozLigada(Context c) { return p(c).getBoolean("voz", true); }
    static void vozLigada(Context c, boolean v) { p(c).edit().putBoolean("voz", v).apply(); }

    /** Bip ao começar e terminar de ouvir. */
    static boolean bips(Context c) { return p(c).getBoolean("bips", true); }
    static void bips(Context c, boolean v) { p(c).edit().putBoolean("bips", v).apply(); }

    /** Atualizar sozinho em segundo plano. */
    static boolean autoAtualizar(Context c) { return p(c).getBoolean("autoAtt", true); }
    static void autoAtualizar(Context c, boolean v) { p(c).edit().putBoolean("autoAtt", v).apply(); }

    /** Comandos do próprio celular (ligar, mapa, alarme, timer, lanterna, abrir apps…). */
    static boolean comandosLocais(Context c) { return p(c).getBoolean("locais", true); }
    static void comandosLocais(Context c, boolean v) { p(c).edit().putBoolean("locais", v).apply(); }

    /** Ligar direto, sem abrir o discador para confirmar. */
    static boolean ligarDireto(Context c) { return p(c).getBoolean("ligarDireto", false); }
    static void ligarDireto(Context c, boolean v) { p(c).edit().putBoolean("ligarDireto", v).apply(); }

    // ---------- atalhos da tela (editáveis) ----------

    static final String[] ATALHOS_PADRAO = {
            "Resumo do dia", "Quanto entrou hoje?", "Quem me deve?", "Agenda de hoje", "Agenda de amanhã",
            "Pedidos em produção", "Gastos da semana", "Orçamentos parados"
    };

    static java.util.List<String> atalhos(Context c) {
        java.util.List<String> l = new java.util.ArrayList<>();
        String salvo = p(c).getString("atalhos", null);
        if (salvo == null) { java.util.Collections.addAll(l, ATALHOS_PADRAO); return l; }
        try {
            org.json.JSONArray a = new org.json.JSONArray(salvo);
            for (int i = 0; i < a.length(); i++) l.add(a.getString(i));
        } catch (Exception e) { java.util.Collections.addAll(l, ATALHOS_PADRAO); }
        return l;
    }

    static void atalhos(Context c, java.util.List<String> l) {
        p(c).edit().putString("atalhos", new org.json.JSONArray(l).toString()).apply();
    }

    /** Chamar dizendo "Helena" (escuta offline contínua). */
    static boolean palavraChave(Context c) { return p(c).getBoolean("palavra", false); }
    static void palavraChave(Context c, boolean v) { p(c).edit().putBoolean("palavra", v).apply(); }

    private Config() {}
}
