package com.hrmarmores.helena;

import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Atualização automática: confere a versão publicada no GitHub e instala por cima.
 * Na 1ª vez o Android pede confirmação; depois disso (Android 12+) atualiza sem perguntar.
 */
final class Atualizador {

    private static final String API =
            "https://api.github.com/repos/hrmarmoresegranitos5-jpg/Hr/releases/tags/helena-connect-teste";
    private static final int JOB_ID = 4242;
    private static volatile boolean rodando;

    interface Aviso { void msg(String s); }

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

    /** Agenda a conferência a cada ~1 hora com internet, mesmo com o app fechado. */
    static void agendar(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null || js.getPendingJob(JOB_ID) != null) return;
        JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(c, AtualizacaoJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(60 * 60 * 1000L)
                .setPersisted(true)
                .build();
        js.schedule(job);
    }

    /** Roda fora da tela (thread própria). aviso pode ser null. */
    static void verificar(Context c, Aviso aviso) {
        if (rodando) return;
        rodando = true;
        try {
            JSONObject rel = new JSONObject(baixarTexto(API));
            Matcher m = Pattern.compile("teste (\\d+)").matcher(rel.optString("name"));
            long nova = m.find() ? Long.parseLong(m.group(1)) : 0, atual = versaoAtual(c);
            if (nova <= atual) { if (aviso != null) aviso.msg("App atualizado (versão " + atual + ")"); return; }
            String url = null;
            JSONArray as = rel.optJSONArray("assets");
            for (int i = 0; as != null && i < as.length(); i++) {
                JSONObject a = as.getJSONObject(i);
                if (a.optString("name").endsWith(".apk")) { url = a.optString("browser_download_url"); break; }
            }
            if (url == null) return;
            if (aviso != null) aviso.msg("Baixando versão " + nova + "…");
            instalar(c, url, nova);
            if (aviso != null) aviso.msg("Instalando versão " + nova + "…");
        } catch (Exception e) {
            if (aviso != null) aviso.msg("Não consegui procurar atualização: " + e.getMessage());
        } finally {
            rodando = false;
        }
    }

    private static void instalar(Context c, String url, long versao) throws Exception {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(c.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            HttpURLConnection con = abrir(url);
            try (InputStream in = con.getInputStream(); OutputStream out = s.openWrite("helena.apk", 0, -1)) {
                byte[] b = new byte[64 * 1024];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                s.fsync(out);
            } finally { con.disconnect(); }
            Intent i = new Intent(c, InstalacaoReceiver.class).putExtra("versao", versao);
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pend = PendingIntent.getBroadcast(c, id, i, fl);
            s.commit(pend.getIntentSender());
        }
        Registro.add(c, "Atualização " + versao + " baixada, instalando");
    }

    private static HttpURLConnection abrir(String url) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(60000);
        con.setInstanceFollowRedirects(true);
        con.setRequestProperty("User-Agent", "HelenaConnect");
        con.setRequestProperty("Accept", url.startsWith("https://api.github.com") ? "application/vnd.github+json" : "*/*");
        return con;
    }

    private static String baixarTexto(String url) throws Exception {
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
