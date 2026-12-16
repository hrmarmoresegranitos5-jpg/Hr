package com.hrmarmores.helena;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Atualização do app: confere a versão publicada no GitHub, baixa o APK e abre o instalador do Android
 * (funciona em Xiaomi/POCO). Em segundo plano só avisa por notificação.
 */
final class Atualizador {

    private static final String API =
            "https://api.github.com/repos/hrmarmoresegranitos5-jpg/Hr/releases/tags/helena-connect-teste";
    private static final int JOB_ID = 4242, NOTI_ID = 77;
    private static final String CANAL = "atualizacoes";

    static final class Info {
        long versao;
        String url = "", notas = "";
    }

    interface Progresso { void pct(int p); }

    static long versaoAtual(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
        } catch (Exception e) { return 0; }
    }

    static String nomeVersao(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; }
        catch (Exception e) { return "?"; }
    }

    /** Agenda (ou cancela) a conferência de hora em hora, mesmo com o app fechado. */
    static void agendar(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        if (!Config.autoAtualizar(c)) { js.cancel(JOB_ID); return; }
        if (js.getPendingJob(JOB_ID) != null) return;
        js.schedule(new JobInfo.Builder(JOB_ID, new ComponentName(c, AtualizacaoJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(60 * 60 * 1000L)
                .setPersisted(true)
                .build());
    }

    /** Ao abrir o app: confere no máximo a cada 20 min e avisa por notificação se houver versão nova. */
    static void verificarEmSegundoPlano(Context c) {
        SharedPreferences p = c.getSharedPreferences("att", Context.MODE_PRIVATE);
        long agora = System.currentTimeMillis();
        if (agora - p.getLong("ultima", 0) < 5 * 60 * 1000L) return;
        p.edit().putLong("ultima", agora).apply();
        Context app = c.getApplicationContext();
        new Thread(() -> conferirEAvisar(app)).start();
    }

    /** Usado pela tarefa de hora em hora e ao abrir o app. */
    static void conferirEAvisar(Context c) {
        Info i = null;
        try {
            i = buscar();
            if (i.versao <= versaoAtual(c)) return;
            if (!Config.autoAtualizar(c)) { notificar(c, i); return; }
            // baixa e instala sozinho; se o Android pedir confirmação, vira notificação
            File apk = baixar(c, i, null);
            Registro.add(c, "Atualização " + i.versao + " baixada, instalando sozinha");
            instalar(c, apk, i.versao, false);
        } catch (Exception e) {
            Registro.add(c, "Atualização automática falhou: " + e.getMessage());
            if (i != null && i.versao > versaoAtual(c)) notificar(c, i);
        }
    }

    /**
     * Instala pelo instalador de sessão do Android. Depois que o próprio app instalou uma vez
     * (você confirma só a primeira), as próximas atualizações entram sem perguntar (Android 12+).
     * primeiroPlano: a tela de Ajustes está aberta e recebe o resultado (para pedir a confirmação na hora).
     */
    static void instalar(Context c, File apk, long versao, boolean primeiroPlano) throws Exception {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(c.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new java.io.FileInputStream(apk); OutputStream out = s.openWrite("helena.apk", 0, apk.length())) {
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                s.fsync(out);
            }
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent volta = primeiroPlano
                    ? PendingIntent.getActivity(c, 30, new Intent(c, AjustesActivity.class).setAction(AjustesActivity.ACAO_RESULTADO)
                            .putExtra("versao", versao).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), fl)
                    : PendingIntent.getBroadcast(c, 31, new Intent(c, AtualizacaoReceiver.class).putExtra("versao", versao), fl);
            s.commit(volta.getIntentSender());
        }
    }

    /** O Android pediu para você confirmar (atualização em segundo plano): avisa com notificação que já abre a confirmação. */
    static void notificarConfirmacao(Context c, Intent confirmar, long versao) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || confirmar == null) return;
        nm.createNotificationChannel(new NotificationChannel(CANAL, "Atualizações da Helena", NotificationManager.IMPORTANCE_DEFAULT));
        confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(c, 32, confirmar, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CANAL)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("Helena " + versao + " pronta")
                .setContentText("Toque para terminar de atualizar (só desta vez)")
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        try { nm.notify(NOTI_ID, n); } catch (SecurityException ignored) {}
    }

    static Info buscar() throws Exception {
        JSONObject rel = new JSONObject(texto(API));
        Info i = new Info();
        Matcher m = Pattern.compile("teste (\\d+)").matcher(rel.optString("name"));
        i.versao = m.find() ? Long.parseLong(m.group(1)) : 0;
        i.notas = rel.optString("body", "").trim();
        JSONArray as = rel.optJSONArray("assets");
        for (int k = 0; as != null && k < as.length(); k++) {
            JSONObject a = as.getJSONObject(k);
            if (a.optString("name").endsWith(".apk")) { i.url = a.optString("browser_download_url"); break; }
        }
        if (i.url.isEmpty()) throw new Exception("versão publicada sem APK");
        return i;
    }

    /** Baixa o APK para a pasta interna do app (servida ao instalador pelo ApkProvider). */
    private static final Object TRAVA = new Object();

    /** Um download por vez (o automático e o do botão não podem escrever no mesmo arquivo juntos). */
    static File baixar(Context c, Info i, Progresso pr) throws Exception {
        synchronized (TRAVA) { return baixarSo(c, i, pr); }
    }

    private static File baixarSo(Context c, Info i, Progresso pr) throws Exception {
        File dir = new File(c.getCacheDir(), "atualizacao");
        if (!dir.exists() && !dir.mkdirs()) throw new Exception("sem espaço");
        File f = new File(dir, ApkProvider.ARQUIVO);
        File tmp = new File(dir, "baixando-" + System.nanoTime() + ".tmp");
        HttpURLConnection con = abrir(i.url);
        try (InputStream in = con.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
            long total = con.getContentLengthLong(), lido = 0;
            int ultimo = -1, n;
            byte[] b = new byte[64 * 1024];
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                lido += n;
                if (total > 0 && pr != null) {
                    int pct = (int) (lido * 100 / total);
                    if (pct != ultimo) { ultimo = pct; pr.pct(pct); }
                }
            }
        } finally { con.disconnect(); }
        long esperado = con.getContentLengthLong();
        if (tmp.length() < 10_000 || (esperado > 0 && tmp.length() != esperado)) { tmp.delete(); throw new Exception("download incompleto"); }
        if (f.exists() && !f.delete()) throw new Exception("não consegui trocar o arquivo");
        if (!tmp.renameTo(f)) throw new Exception("não consegui salvar o download");
        return f;
    }

    /** Abre a tela "Deseja atualizar este app?" do Android. */
    static boolean abrirInstalador(Activity a, File apk) {
        Uri u = ApkProvider.uri(a);
        Intent i = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(u, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try { a.startActivity(i); return true; }
        catch (RuntimeException e) {
            try {
                Intent j = new Intent(Intent.ACTION_INSTALL_PACKAGE).setData(u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                a.startActivity(j);
                return true;
            } catch (RuntimeException e2) { return false; }
        }
    }

    private static void notificar(Context c, Info i) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        SharedPreferences p = c.getSharedPreferences("att", Context.MODE_PRIVATE);
        if (p.getLong("avisada", 0) == i.versao) return; // já avisou desta versão
        p.edit().putLong("avisada", i.versao).apply();
        nm.createNotificationChannel(new NotificationChannel(CANAL, "Atualizações da Helena", NotificationManager.IMPORTANCE_DEFAULT));
        Intent abrir = new Intent(c, AjustesActivity.class).setAction(AjustesActivity.ACAO_ATUALIZAR)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CANAL)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("Nova versão da Helena (" + i.versao + ")")
                .setContentText("Toque para atualizar")
                .setStyle(new Notification.BigTextStyle().bigText(i.notas.isEmpty() ? "Toque para atualizar." : i.notas))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build();
        try { nm.notify(NOTI_ID, n); } catch (SecurityException ignored) {}
    }

    private static HttpURLConnection abrir(String url) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(60000);
        con.setInstanceFollowRedirects(true);
        con.setRequestProperty("User-Agent", "HelenaConnect");
        con.setRequestProperty("Accept", url.startsWith("https://api.github.com") ? "application/vnd.github+json" : "*/*");
        int st = con.getResponseCode();
        if (st >= 300 && st < 400) { // redirecionamento entre domínios (GitHub → objetos)
            String loc = con.getHeaderField("Location");
            con.disconnect();
            if (loc != null) return abrir(loc);
        }
        if (st >= 400) { con.disconnect(); throw new Exception("GitHub respondeu " + st); }
        return con;
    }

    private static String texto(String url) throws Exception {
        HttpURLConnection con = abrir(url);
        try (InputStream in = con.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
            return o.toString("UTF-8");
        } finally { con.disconnect(); }
    }

    private Atualizador() {}
}
