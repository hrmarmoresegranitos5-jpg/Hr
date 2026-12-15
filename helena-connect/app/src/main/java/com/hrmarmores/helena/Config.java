package com.hrmarmores.helena;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

/** Ligação com a Helena do worker: endereço do bot + chave do link "Helena na tela". */
final class Config {
    private static SharedPreferences p(Context c) { return c.getSharedPreferences("helena", Context.MODE_PRIVATE); }

    /** Aceita o link inteiro que o bot manda no WhatsApp ("link da Helena"). Devolve true se entendeu. */
    static boolean salvarLink(Context c, String texto) {
        if (texto == null) return false;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("https://[^\\s]+/helena\\?k=[A-Za-z0-9_-]+").matcher(texto);
        if (!m.find()) return false;
        Uri u = Uri.parse(m.group());
        String k = u.getQueryParameter("k");
        if (k == null || k.length() < 10) return false;
        p(c).edit().putString("base", u.getScheme() + "://" + u.getHost()).putString("k", k).apply();
        return true;
    }

    static boolean ligada(Context c) { return !k(c).isEmpty(); }
    static String base(Context c) { return p(c).getString("base", ""); }
    static String k(Context c) { return p(c).getString("k", ""); }

    static String api(Context c) { return base(c) + "/helena/api?k=" + Uri.encode(k(c)); }

    private Config() {}
}
