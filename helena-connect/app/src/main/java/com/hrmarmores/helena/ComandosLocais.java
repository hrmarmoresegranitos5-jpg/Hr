package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.provider.AlarmClock;
import android.provider.ContactsContract;

import java.text.Normalizer;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Comandos que o próprio celular resolve, sem ir até a Helena do worker:
 * ligar, mapa/rota, alarme, timer, lanterna, abrir apps, volume, horas, data, bateria, encerrar a conversa.
 * Tudo o que não for reconhecido aqui vai para a Helena normalmente.
 */
final class ComandosLocais {

    static final String APP_HR = "https://hrmarmoresegranitos5-jpg.github.io/Hr/";

    static final class Resultado {
        final String fala;
        final Runnable acao;
        /** A ação abre outro app (ligação, mapa…): não continua ouvindo depois. */
        final boolean saiDoApp;
        /** "Obrigado", "tchau": encerra a conversa contínua. */
        final boolean encerra;
        Resultado(String fala, Runnable acao, boolean saiDoApp, boolean encerra) {
            this.fala = fala; this.acao = acao; this.saiDoApp = saiDoApp; this.encerra = encerra;
        }
    }

    /** Lista para a tela de ajuda. */
    static final String AJUDA =
            "• \"Liga pro Hugo\" — liga para um contato do celular\n"
          + "• \"Como chego na Rua tal\" / \"Abre o mapa do centro\" — abre a rota\n"
          + "• \"Me acorda às 6 e meia\" / \"Alarme às 14h\"\n"
          + "• \"Timer de 10 minutos\"\n"
          + "• \"Liga a lanterna\" / \"Desliga a lanterna\"\n"
          + "• \"Abre o WhatsApp\" / \"Abre o app da HR\"\n"
          + "• \"Aumenta o volume\" / \"Abaixa o volume\"\n"
          + "• \"Que horas são?\", \"Que dia é hoje?\", \"Quanto tem de bateria?\"\n"
          + "• \"Obrigado\" / \"Tchau\" — encerra a conversa";

    static String normalizar(String s) {
        String n = Normalizer.normalize(s == null ? "" : s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        n = n.toLowerCase(Locale.ROOT).replaceAll("[?!.,;]+", " ").replaceAll("\\s+", " ").trim();
        return n.replaceFirst("^(ei |oi |ok )?helena,? ", "");
    }

    /** Parte pura (testada): qual comando do celular é este texto? null = vai para a Helena. */
    static String tipo(String original) {
        String t = normalizar(original);
        if (t.isEmpty() || t.length() > 120) return null;
        if (t.matches(ENCERRAR)) return "encerrar";
        if (t.matches(HORAS)) return "horas";
        if (t.matches(DATA)) return "data";
        if (t.matches(".*\\b(bateria)\\b.*") && t.matches("(quanto|qual|como).*") && t.length() < 50) return "bateria";
        if (t.matches(LANTERNA_ON) || t.matches(LANTERNA_OFF)) return "lanterna";
        if (t.matches(VOL_MAIS) || t.matches(VOL_MENOS)) return "volume";
        if (ALARME.matcher(t).find()) return "alarme";
        if (TIMER.matcher(t).find()) return "timer";
        if (ROTA.matcher(t).find()) return "rota";
        Matcher m = LIGAR.matcher(t);
        if (m.find() && !m.group(3).matches("(o |a )?(lanterna|volume|som|alarme).*")) return "ligar";
        if (ABRIR.matcher(t).find()) return "abrir";
        return null;
    }

    private static final String ENCERRAR = "(obrigad[oa]|valeu|tchau|ate mais|ate logo|so isso|pode parar|chega|para|parar|nada nao|era so isso)( helena)?( obrigad[oa])?";
    private static final String HORAS = "(que horas sao|que hora e|que horas e|horas|me diz as horas)( agora)?";
    private static final String DATA = "(que dia e hoje|qual (e )?a data( de hoje)?|que dia e|hoje e que dia)";
    private static final String LANTERNA_ON = "(liga|ligar|ligue|acende|acender|acenda)( a)? lanterna";
    private static final String LANTERNA_OFF = "(desliga|desligar|desligue|apaga|apagar|apague)( a)? lanterna";
    private static final String VOL_MAIS = "(aumenta|aumentar|sobe|subir|aumente)( o)? (volume|som)( do celular)?";
    private static final String VOL_MENOS = "(abaixa|abaixar|diminui|diminuir|baixa|baixar|abaixe)( o)? (volume|som)( do celular)?";
    private static final Pattern ALARME = Pattern.compile("^(me acorda|me acorde|coloca (um )?alarme|bota (um )?alarme|alarme|despertador|cria (um )?alarme)( pra| para)?( as| a)? ?(\\d{1,2})(?:[:h]| horas?)? ?(?:e )?(\\d{1,2}|meia)?( da (manha|tarde|noite))?$");
    private static final Pattern TIMER = Pattern.compile("^(timer|temporizador|marca|marcar|conta|contar|cronometro)( de| por)? ([a-z0-9]+) (segundos?|minutos?|horas?)$");
    private static final Pattern ROTA = Pattern.compile("^(como (eu )?chego|como chegar|me leva|me levar|navegar|navega|rota|tracar rota|abre o mapa|abrir o mapa|abra o mapa|mapa)( ate| para| pra| pro| no| na| em| do| da| de)? (.{3,})$");
    private static final Pattern LIGAR = Pattern.compile("^(liga|ligar|ligue|telefona|telefonar|chama|faz uma ligacao)( pra| para| pro| p| ao| a| o)? (.{2,40})$");
    private static final Pattern ABRIR = Pattern.compile("^(abre|abrir|abra|abri)( o| a)? (app |aplicativo )?(.{2,30})$");

    static Resultado tentar(Activity a, String original) {
        if (!Config.comandosLocais(a)) return null;
        if (tipo(original) == null) return null;
        String t = normalizar(original);
        if (t.isEmpty() || t.length() > 120) return null;
        Matcher m;

        // ---- encerrar a conversa
        if (t.matches(ENCERRAR))
            return new Resultado("Até mais!", null, false, true);

        // ---- horas / data / bateria
        if (t.matches(HORAS))
            return new Resultado("Agora são " + new SimpleDateFormat("H:mm", new Locale("pt", "BR")).format(new Date()).replace(":", " e ") + ".", null, false, false);
        if (t.matches(DATA))
            return new Resultado("Hoje é " + new SimpleDateFormat("EEEE, d 'de' MMMM", new Locale("pt", "BR")).format(new Date()) + ".", null, false, false);
        if (t.matches(".*\\b(bateria)\\b.*") && t.matches("(quanto|qual|como).*") && t.length() < 50) {
            BatteryManager bm = a.getSystemService(BatteryManager.class);
            int pct = bm == null ? -1 : bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
            return new Resultado(pct < 0 ? "Não consegui ler a bateria." : "O celular está com " + pct + "% de bateria.", null, false, false);
        }

        // ---- lanterna
        if (t.matches(LANTERNA_ON)) return lanterna(a, true);
        if (t.matches(LANTERNA_OFF)) return lanterna(a, false);

        // ---- volume
        if (t.matches(VOL_MAIS)) return volume(a, true);
        if (t.matches(VOL_MENOS)) return volume(a, false);

        // ---- alarme: "me acorda às 6 e meia", "alarme para as 14h", "despertador 5:30"
        m = ALARME.matcher(t);
        if (m.find()) {
            int h = Integer.parseInt(m.group(7));
            String mm = m.group(8);
            int min = mm == null ? 0 : ("meia".equals(mm) ? 30 : Integer.parseInt(mm));
            String periodo = m.group(10);
            if (periodo != null && !periodo.equals("manha") && h < 12) h += 12;
            if (h > 23 || min > 59) return null;
            final int fh = h, fmin = min;
            return new Resultado("Alarme marcado para " + fh + (fmin == 0 ? " horas" : " e " + fmin) + ".", () -> {
                Intent i = new Intent(AlarmClock.ACTION_SET_ALARM)
                        .putExtra(AlarmClock.EXTRA_HOUR, fh).putExtra(AlarmClock.EXTRA_MINUTES, fmin)
                        .putExtra(AlarmClock.EXTRA_MESSAGE, "Helena").putExtra(AlarmClock.EXTRA_SKIP_UI, true);
                abrir(a, i);
            }, false, false);
        }

        // ---- timer: "timer de 10 minutos", "marca 30 segundos"
        m = TIMER.matcher(t);
        if (m.find()) {
            int n = numero(m.group(3));
            if (n <= 0) return null;
            String u = m.group(4);
            int seg = u.startsWith("seg") ? n : u.startsWith("min") ? n * 60 : n * 3600;
            if (seg > 24 * 3600) return null;
            final int fs = seg;
            return new Resultado("Timer de " + n + " " + u + " começando.", () -> {
                Intent i = new Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH, fs)
                        .putExtra(AlarmClock.EXTRA_MESSAGE, "Helena").putExtra(AlarmClock.EXTRA_SKIP_UI, true);
                abrir(a, i);
            }, false, false);
        }

        // ---- rota / mapa
        m = ROTA.matcher(t);
        if (m.find()) {
            String lugar = original.replaceFirst("(?i)^.*?\\b(até|ate|para|pra|pro|no|na|em|do|da|de|mapa|rota|leva|chego|chegar|navegar|navega)\\s+", "").trim();
            if (lugar.length() < 3) lugar = m.group(4);
            final String destino = lugar;
            return new Resultado("Abrindo o caminho para " + destino + ".", () -> {
                if (!abrir(a, new Intent(Intent.ACTION_VIEW, Uri.parse("google.navigation:q=" + Uri.encode(destino)))))
                    abrir(a, new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(destino))));
            }, true, false);
        }

        // ---- ligar: "liga pro Hugo", "ligar para 74 9 9999-0000"
        m = LIGAR.matcher(t);
        if (m.find()) {
            String alvo = m.group(3).replaceFirst("^(o |a |seu |dona |dono )", "").trim();
            if (alvo.matches("(lanterna|volume|som|alarme).*")) return null;
            String digitos = alvo.replaceAll("\\D", "");
            String numero = digitos.length() >= 8 ? digitos : null;
            String nome = alvo;
            if (numero == null) {
                String[] c = contato(a, alvo);
                if (c == null) return null; // não achei nos contatos: deixa a Helena tentar (ela conhece os clientes)
                nome = c[0];
                numero = c[1];
            }
            final String num = numero;
            boolean direto = Config.ligarDireto(a) && a.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
            return new Resultado((direto ? "Ligando para " : "Abrindo a ligação para ") + nome + ".", () ->
                    abrir(a, new Intent(direto ? Intent.ACTION_CALL : Intent.ACTION_DIAL, Uri.parse("tel:" + num))), true, false);
        }

        // ---- abrir apps: "abre o WhatsApp", "abre o app da HR"
        m = ABRIR.matcher(t);
        if (m.find()) {
            String alvo = m.group(4).trim();
            if (alvo.matches("(app|aplicativo|sistema)( da| de)? (hr|hr marmores|marmoraria|empresa)|hr|sistema|app da empresa|meu app|meu aplicativo"))
                return new Resultado("Abrindo o app da HR.", () -> abrir(a, new Intent(Intent.ACTION_VIEW, Uri.parse(APP_HR))), true, false);
            Intent app = appPorNome(a, alvo);
            if (app == null) return null; // "abre o orçamento do João" etc. vai para a Helena
            return new Resultado("Abrindo " + alvo + ".", () -> abrir(a, app), true, false);
        }
        return null;
    }

    // ------------------------------------------------------------------ ajudantes

    private static Resultado lanterna(Activity a, boolean ligar) {
        return new Resultado(ligar ? "Lanterna ligada." : "Lanterna desligada.", () -> {
            try {
                CameraManager cm = a.getSystemService(CameraManager.class);
                for (String id : cm.getCameraIdList()) {
                    Boolean flash = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    if (Boolean.TRUE.equals(flash)) { cm.setTorchMode(id, ligar); break; }
                }
            } catch (Exception ignored) {}
        }, false, false);
    }

    private static Resultado volume(Activity a, boolean subir) {
        return new Resultado(subir ? "Aumentei o volume." : "Abaixei o volume.", () -> {
            AudioManager am = a.getSystemService(AudioManager.class);
            if (am == null) return;
            int dir = subir ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER;
            for (int i = 0; i < 2; i++) {
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, dir, AudioManager.FLAG_SHOW_UI);
                am.adjustStreamVolume(AudioManager.STREAM_VOICE_CALL, dir, 0);
            }
        }, false, false);
    }

    /** Procura o contato pelo nome. Devolve {nome, número} ou null. */
    static String[] contato(Activity a, String nome) {
        if (a.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null;
        Uri u = Uri.withAppendedPath(ContactsContract.CommonDataKinds.Phone.CONTENT_FILTER_URI, Uri.encode(nome));
        String[] cols = {ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER};
        try (Cursor c = a.getContentResolver().query(u, cols, null, null, ContactsContract.CommonDataKinds.Phone.TIMES_CONTACTED + " DESC")) {
            if (c != null && c.moveToFirst()) return new String[]{c.getString(0), c.getString(1)};
        } catch (Exception ignored) {}
        return null;
    }

    private static Intent appPorNome(Activity a, String nome) {
        Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> apps = a.getPackageManager().queryIntentActivities(q, 0);
        String alvo = normalizar(nome);
        ResolveInfo melhor = null;
        for (ResolveInfo r : apps) {
            String rotulo = normalizar(String.valueOf(r.loadLabel(a.getPackageManager())));
            if (rotulo.equals(alvo)) { melhor = r; break; }
            if (melhor == null && (rotulo.startsWith(alvo + " ") || alvo.startsWith(rotulo + " ")) && rotulo.length() > 2) melhor = r;
        }
        if (melhor == null) return null;
        return a.getPackageManager().getLaunchIntentForPackage(melhor.activityInfo.packageName);
    }

    static boolean abrir(Activity a, Intent i) {
        try { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); a.startActivity(i); return true; }
        catch (RuntimeException e) { return false; }
    }

    private static int numero(String s) {
        if (s.matches("\\d+")) return Integer.parseInt(s);
        String[] n = {"zero", "um", "dois", "tres", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez",
                "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove", "vinte"};
        if (s.equals("uma")) return 1;
        if (s.equals("duas")) return 2;
        if (s.equals("catorze")) return 14;
        if (s.equals("meia")) return 30;
        if (s.equals("trinta")) return 30;
        if (s.equals("quarenta")) return 40;
        if (s.equals("cinquenta")) return 50;
        for (int i = 0; i < n.length; i++) if (n[i].equals(s)) return i;
        return -1;
    }

    private ComandosLocais() {}
}
