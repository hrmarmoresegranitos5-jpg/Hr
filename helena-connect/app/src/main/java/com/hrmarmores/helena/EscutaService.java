package com.hrmarmores.helena;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;
import org.vosk.LibVosk;
import org.vosk.LogLevel;
import org.vosk.Model;
import org.vosk.Recognizer;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * "Diga Helena": fica ouvindo pelo microfone do celular, com reconhecimento OFFLINE (Vosk),
 * só a palavra "Helena". Nada sai do celular até ouvir o nome. Ao ouvir, grava o pedido,
 * manda para a Helena do worker e responde em voz — como o "Ok Google".
 */
public class EscutaService extends Service {

    static final String ACAO_DESLIGAR = "com.hrmarmores.helena.DESLIGAR_ESCUTA";
    static final String MODELO = "vosk-model-small-pt-0.3";
    private static final String[] URL_MODELO = {
            "https://github.com/hrmarmoresegranitos5-jpg/Hr/releases/download/helena-connect-teste/vosk-pt.zip",
            "https://alphacephei.com/vosk/models/vosk-model-small-pt-0.3.zip"
    };
    private static final int TAXA = 16000, NOTI = 501;
    private static final String CANAL = "escuta";

    /** O app (tela da Helena / botão do relógio) está usando o microfone: a escuta solta o microfone. */
    static volatile boolean pausado;
    static volatile boolean rodando;
    static volatile String estado = "";
    /** Progresso do download da escuta offline (0..100) ou -1. */
    static volatile int baixando = -1;
    /** Diagnóstico ao vivo: nível do microfone (0..1), o que reconheceu por último e quando, e se o som chega. */
    static volatile float nivel;
    static volatile String ouviu = "";
    static volatile long ouviuQuando, ultimoSom;
    static volatile boolean silencioTotal;

    /** Último erro da escuta (fica guardado para aparecer na tela). */
    static String erro(Context c) { return c.getSharedPreferences("escuta", MODE_PRIVATE).getString("erro", ""); }
    private static void erro(Context c, String e) { c.getSharedPreferences("escuta", MODE_PRIVATE).edit().putString("erro", e == null ? "" : e).apply(); }

    private Thread loop;
    private AudioRecord ar;
    private TextToSpeech tts;
    private volatile boolean ttsOk;
    private PowerManager.WakeLock trava;

    static void ligar(Context c) {
        if (c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return;
        try { c.startForegroundService(new Intent(c, EscutaService.class)); }
        catch (RuntimeException e) { Registro.add(c, "Não consegui ligar a escuta: " + e.getMessage()); }
    }

    static void desligar(Context c) { c.stopService(new Intent(c, EscutaService.class)); }

    static File pastaModelo(Context c) { return new File(c.getFilesDir(), MODELO); }

    /**
     * O modelo em português vem no formato antigo (arquivos soltos: final.mdl, HCLr.fst, Gr.fst…);
     * os modelos novos usam am/ e conf/. Aceita os dois — antes só aceitava o novo e descartava o download.
     */
    static boolean modeloPronto(Context c) {
        File d = pastaModelo(c);
        boolean antigo = new File(d, "final.mdl").length() > 0 && new File(d, "HCLr.fst").length() > 0 && new File(d, "Gr.fst").length() > 0;
        boolean novo = new File(d, "am/final.mdl").length() > 0 && new File(d, "conf/model.conf").exists();
        return antigo || novo;
    }

    // =====================================================================

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACAO_DESLIGAR.equals(intent.getAction())) {
            Config.palavraChave(this, false);
            Registro.add(this, "Escuta \"Helena\" desligada pela notificação");
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            Notification n = notificacao("Preparando a escuta…");
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTI, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            else startForeground(NOTI, n);
        } catch (RuntimeException e) {
            Registro.add(this, "Android não deixou ligar a escuta agora: " + e.getMessage());
            stopSelf();
            return START_NOT_STICKY;
        }
        if (loop == null) {
            rodando = true;
            tts = new TextToSpeech(getApplicationContext(), st -> {
                ttsOk = st == TextToSpeech.SUCCESS;
                if (ttsOk) tts.setLanguage(new Locale("pt", "BR"));
            });
            PowerManager pm = getSystemService(PowerManager.class);
            if (pm != null) {
                trava = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "helena:escuta");
                trava.acquire();
            }
            loop = new Thread(this::rodar, "helena-escuta");
            loop.start();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        rodando = false;
        if (loop != null) loop.interrupt();
        fecharGravador();
        if (tts != null) tts.shutdown();
        if (trava != null && trava.isHeld()) trava.release();
        estado = "";
        super.onDestroy();
    }

    // ===================================================================== laço principal

    private void rodar() {
        Model modelo = null;
        Recognizer rec = null;
        try {
            erro(this, "");
            if (!modeloPronto(this)) { estado = "baixando"; baixarModelo(); }
            estado = "carregando";
            LibVosk.setLogLevel(LogLevel.WARNINGS);
            modelo = new Model(pastaModelo(this).getAbsolutePath());
            rec = new Recognizer(modelo, TAXA, "[\"helena\", \"elena\", \"lena\", \"a helena\", \"oi helena\", \"ei helena\", \"ok helena\", \"[unk]\"]");
            Registro.add(this, "Escuta \"Helena\" ligada");
            estado = "ouvindo";
            avisar("Diga \"Helena\" e o que precisa");

            short[] buf = new short[TAXA / 50]; // 20 ms
            short[] anel = new short[TAXA * 2];
            int pos = 0;
            ultimoSom = System.currentTimeMillis();
            double ruido = 300;
            while (rodando) {
                if (pausado) { fecharGravador(); dormir(300); continue; }
                if (ar == null && !abrirGravador()) { dormir(1500); continue; }
                int n = ar.read(buf, 0, buf.length);
                if (n <= 0) { fecharGravador(); dormir(500); continue; }
                double rms = rms(buf, n);
                if (rms < ruido * 1.5) ruido = ruido * 0.98 + rms * 0.02; // acompanha o ruído do ambiente
                nivel = Audio.nivel(rms);
                if (rms > 0) ultimoSom = System.currentTimeMillis();
                boolean mudo = System.currentTimeMillis() - ultimoSom > 4000;
                if (mudo && !silencioTotal) Registro.add(this, "Escuta: o microfone está entregando silêncio total (outro app ou o sistema pegou o microfone?)");
                silencioTotal = mudo;

                for (int i = 0; i < n; i++) { anel[pos] = buf[i]; pos = (pos + 1) % anel.length; }

                String res = rec.acceptWaveForm(buf, n) ? rec.getResult() : rec.getPartialResult();
                String txt = texto(res);
                if (!txt.isEmpty() && !txt.equals("[unk]")) { ouviu = txt; ouviuQuando = System.currentTimeMillis(); }
                if (temHelena(res)) {
                    rec.reset();
                    // 1,6 s antes: deve conter o "Helena" que acabou de ser dito
                    int qtd = TAXA * 16 / 10;
                    short[] antes = new short[qtd];
                    for (int i = 0; i < qtd; i++) antes[i] = anel[(pos - qtd + i + anel.length) % anel.length];
                    atender(Math.max(ruido, 150), antes);
                    rec.reset();
                    if (rodando) avisar("Diga \"Helena\" e o que precisa");
                }
            }
        } catch (Throwable e) { // inclui erro da biblioteca nativa (UnsatisfiedLinkError)
            String m = e.getClass().getSimpleName() + ": " + e.getMessage();
            Registro.add(this, "Escuta parou — " + m);
            erro(this, m);
            avisar("A escuta parou: " + m);
            estado = "";
            stopSelf();
        } finally {
            baixando = -1;
            fecharGravador();
            if (rec != null) rec.close();
            if (modelo != null) modelo.close();
            rodando = false;
        }
    }

    private static String texto(String json) {
        if (json == null || json.length() < 10) return "";
        try {
            JSONObject o = new JSONObject(json);
            return (o.optString("partial", "") + " " + o.optString("text", "")).trim();
        } catch (Exception e) { return ""; }
    }

    private static boolean temHelena(String json) {
        if (json == null || json.length() < 12) return false;
        try {
            JSONObject o = new JSONObject(json);
            String t = (o.optString("partial", "") + " " + o.optString("text", "")).trim();
            return t.matches("(^|.*\\s)(helena|elena|lena)(\\s.*|$)"); // sensível de propósito: quem confirma é o Whisper
        } catch (Exception e) { return false; }
    }

    // ===================================================================== atender um pedido

    /** O texto confirmado tem o nome? (o Whisper às vezes escreve "Elena", "Lena") */
    static boolean temNome(String t) {
        String n = java.text.Normalizer.normalize(t == null ? "" : t, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9 ]+", " ").replaceAll("\\s+", " ").trim();
        return n.matches("(^|.*\\b)(h?elena|lena|helen)(\\b.*|$)");
    }

    /** "Helena, quanto tá…" → "quanto tá…" */
    static String semNome(String t) {
        return t.replaceFirst("(?i)^.*?\\b(h?elena|lena|helen)\\b[\\s,.!?:;-]*", "").trim();
    }

    private void atender(double ruido, short[] antes) throws InterruptedException {
        if (!Config.ligada(this)) return;
        AudioManager am = getSystemService(AudioManager.class);
        android.media.AudioFocusRequest foco = null;
        try { conversar(ruido, antes, am); }
        finally { if (am != null && focoAtual != null) { am.abandonAudioFocusRequest(focoAtual); focoAtual = null; } }
    }

    private android.media.AudioFocusRequest focoAtual;

    private void pedirFoco(AudioManager am) {
        if (focoAtual != null || am == null || !Config.pausarMusica(this)) return;
        focoAtual = new android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).build())
                .setOnAudioFocusChangeListener(x -> {}).build();
        am.requestAudioFocus(focoAtual);
    }

    /**
     * Conversa pela escuta, em duas etapas:
     * 1) manda o "Helena" + o que vier logo depois para o Whisper do worker SÓ transcrever (?so=ouvir);
     *    se o texto não tiver "Helena", foi alarme falso: descarta em silêncio (sem bip, sem resposta, nada executado);
     * 2) confirmado, manda o pedido (sem o nome) para a Helena e fala a resposta. Depois pode continuar sem chamar de novo.
     */
    private void conversar(double ruido, short[] antes, AudioManager am) throws InterruptedException {
        estado = "confirmando";
        short[] depois = gravarPedido(ruido, 3500);
        short[] tudo = juntar(antes, depois);
        pararGravador();
        JSONObject r;
        try { r = postar(Audio.wav(tudo), "audio/wav", "&so=ouvir"); }
        catch (Exception e) { Registro.add(this, "Escuta: sem conexão para confirmar o nome"); return; }
        String ouvi = r.optString("ouvi", "").trim();
        boolean workerAntigo = r.has("respostas");
        if (ouvi.isEmpty() || !temNome(ouvi)) {
            Registro.add(this, "Escuta: alarme falso descartado" + (ouvi.isEmpty() ? "" : " (ouvi \"" + ouvi + "\")"));
            if (workerAntigo) Registro.add(this, "⚠️ O worker ainda não tem a confirmação (pedido #50): ele processou esse áudio, mas a resposta foi descartada");
            retomarGravador();
            return;
        }
        Registro.add(this, "Ouvi \"Helena\" (confirmado)");
        pedirFoco(am);
        bip(ToneGenerator.TONE_PROP_ACK);
        boolean continuar;
        if (workerAntigo) {
            Conversa.add(this, Conversa.EU, ouvi);
            continuar = responder(r);
        } else {
            String pedido = semNome(ouvi);
            if (pedido.length() < 2) { // só chamou: "Helena?"
                falar("Pois não?");
                continuar = true;
            } else {
                Conversa.add(this, Conversa.EU, ouvi);
                continuar = perguntarTexto(pedido);
            }
        }
        // continua a conversa sem precisar chamar de novo
        while (continuar && Config.continuarOuvindo(this) && rodando && !pausado) {
            if (!retomarGravador()) break;
            avisar("Pode continuar…");
            estado = "ouvindo";
            short[] voz = gravarPedido(ruido, Config.continuarMs(this));
            if (voz == null) break;
            bip(ToneGenerator.TONE_PROP_ACK);
            avisar("Pensando…");
            estado = "pensando";
            pararGravador();
            continuar = perguntarVoz(voz);
        }
        estado = "";
        retomarGravador();
    }

    private static short[] juntar(short[] a, short[] b) {
        if (b == null) return a;
        short[] c = new short[a.length + b.length];
        System.arraycopy(a, 0, c, 0, a.length);
        System.arraycopy(b, 0, c, a.length, b.length);
        return c;
    }

    private static boolean encerra(String t) {
        return ComandosLocais.normalizar(t).matches("(obrigad[oa]|valeu|tchau|ate mais|so isso|pode parar|chega)( helena)?");
    }

    /** Continuação por voz: transcreve, e se for pedido manda para a Helena. */
    private boolean perguntarVoz(short[] voz) throws InterruptedException {
        JSONObject r;
        try { r = postar(Audio.wav(voz), "audio/wav", "&so=ouvir"); }
        catch (Exception e) { Registro.add(this, "Escuta: falha de conexão: " + e.getMessage()); falar("Estou sem conexão agora."); return false; }
        if (r.has("respostas")) { Conversa.add(this, Conversa.EU, r.optString("ouvi", "")); return responder(r); } // worker antigo
        String ouvi = r.optString("ouvi", "").trim();
        if (ouvi.isEmpty()) return false;
        Conversa.add(this, Conversa.EU, ouvi);
        if (encerra(ouvi)) { falar("Até mais!"); return false; }
        return perguntarTexto(semNome(ouvi).isEmpty() ? ouvi : (temNome(ouvi) ? semNome(ouvi) : ouvi));
    }

    private boolean perguntarTexto(String pedido) throws InterruptedException {
        avisar("Pensando…");
        estado = "pensando";
        try {
            JSONObject corpo = new JSONObject().put("texto", pedido).put("voz", true);
            return responder(postar(corpo.toString().getBytes("UTF-8"), "application/json", ""));
        } catch (InterruptedException e) {
            throw e;
        } catch (Exception e) {
            Registro.add(this, "Escuta: falha de conexão: " + e.getMessage());
            falar("Estou sem conexão agora.");
            return false;
        }
    }

    /** Mostra e fala a resposta da Helena. Devolve false se a conversa deve terminar. */
    private boolean responder(JSONObject r) throws InterruptedException {
        String erro = r.optString("erro", "");
        if (!erro.isEmpty()) { Conversa.add(this, Conversa.AVISO, erro); falar(erro); return false; }
        JSONArray rs = r.optJSONArray("respostas");
        StringBuilder txt = new StringBuilder();
        for (int i = 0; rs != null && i < rs.length(); i++) {
            String s = rs.optString(i, "").trim().replace("*", "");
            if (s.isEmpty()) continue;
            Conversa.add(this, Conversa.ELA, s);
            txt.append(txt.length() == 0 ? "" : "\n").append(s);
        }
        avisar(txt.length() == 0 ? "Respondi." : txt.toString());
        estado = "falando";
        String audio = r.optString("audio", "");
        if (!audio.isEmpty()) tocar(Base64.decode(audio, Base64.DEFAULT), r.optString("mime", "audio/ogg"));
        else falar(r.optString("fala", txt.toString()));
        return true;
    }

    /** Grava o pedido com o detector testado (HelenaTestes), já sabendo o ruído do ambiente. */
    private short[] gravarPedido(double ruido, int esperaMs) {
        if (ar == null) return null;
        Audio.Detector d = new Audio.Detector(Config.fatorRuido(this), 250, esperaMs, Config.silencioMs(this), 20000).comRuido(ruido);
        short[] buf = new short[Audio.QUADRO];
        int res = Audio.Detector.ESPERANDO;
        while (rodando && !pausado && (res == Audio.Detector.ESPERANDO || res == Audio.Detector.FALANDO)) {
            int n = ar.read(buf, 0, buf.length);
            if (n <= 0) return null;
            res = d.quadro(buf, n);
        }
        if (res != Audio.Detector.FIM_FALA) return null;
        short[] s = d.fala();
        Audio.normalizar(s, 8f);
        return s;
    }

    private JSONObject postar(byte[] corpo, String tipo, String extra) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(Config.api(this) + extra).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(90000);
        con.setDoOutput(true);
        con.setRequestMethod("POST");
        con.setRequestProperty("Content-Type", tipo);
        con.setRequestProperty("User-Agent", "HelenaConnect-escuta");
        con.setFixedLengthStreamingMode(corpo.length);
        try (OutputStream o = con.getOutputStream()) { o.write(corpo); }
        int st = con.getResponseCode();
        InputStream in = st >= 400 ? con.getErrorStream() : con.getInputStream();
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        if (in != null) { byte[] x = new byte[16384]; int n; while ((n = in.read(x)) > 0) b.write(x, 0, n); in.close(); }
        con.disconnect();
        try { return new JSONObject(b.toString("UTF-8")); }
        catch (Exception e) {
            return new JSONObject().put("erro", st == 403 ? "O link da Helena venceu. Cole um link novo no aplicativo." : "A Helena não respondeu direito. Tente de novo.");
        }
    }

    // ===================================================================== voz

    private void tocar(byte[] audio, String mime) throws InterruptedException {
        CountDownLatch fim = new CountDownLatch(1);
        MediaPlayer mp = new MediaPlayer();
        try {
            File f = new File(getCacheDir(), mime.contains("mp") ? "resposta.mp3" : "resposta.ogg");
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(audio); }
            mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            mp.setDataSource(f.getAbsolutePath());
            mp.prepare();
            mp.setOnCompletionListener(x -> fim.countDown());
            mp.setOnErrorListener((x, a, b) -> { fim.countDown(); return true; });
            mp.start();
            fim.await(180, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            throw e;
        } catch (Exception e) {
            Registro.add(this, "Escuta: não consegui tocar a voz: " + e.getMessage());
        } finally {
            try { mp.release(); } catch (RuntimeException ignored) {}
        }
    }

    private void falar(String s) throws InterruptedException {
        if (s == null || s.isEmpty()) return;
        for (int i = 0; i < 20 && !ttsOk; i++) dormir(100);
        if (!ttsOk) return;
        CountDownLatch fim = new CountDownLatch(1);
        tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) { fim.countDown(); }
            @Override public void onError(String id) { fim.countDown(); }
        });
        tts.speak(s.length() > 600 ? s.substring(0, 600) : s, TextToSpeech.QUEUE_FLUSH, null, "e" + System.currentTimeMillis());
        fim.await(60, TimeUnit.SECONDS);
    }

    private void bip(int tom) {
        if (!Config.bips(this)) return;
        try {
            ToneGenerator tg = new ToneGenerator(AudioManager.STREAM_MUSIC, 70);
            tg.startTone(tom, 150);
            Thread.sleep(220);
            tg.release();
        } catch (Exception ignored) {}
    }

    // ===================================================================== microfone

    private boolean abrirGravador() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return false;
        try {
            int min = AudioRecord.getMinBufferSize(TAXA, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            ar = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, TAXA, AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT, Math.max(min * 2, TAXA));
            if (ar.getState() != AudioRecord.STATE_INITIALIZED) { fecharGravador(); return false; }
            ar.startRecording();
            return true;
        } catch (RuntimeException e) {
            fecharGravador();
            return false;
        }
    }

    private void pararGravador() { try { if (ar != null) ar.stop(); } catch (RuntimeException ignored) {} }

    private boolean retomarGravador() {
        if (ar == null) return abrirGravador();
        try { ar.startRecording(); return true; } catch (RuntimeException e) { fecharGravador(); return abrirGravador(); }
    }

    private void fecharGravador() {
        if (ar != null) {
            try { ar.stop(); } catch (RuntimeException ignored) {}
            ar.release();
            ar = null;
        }
    }

    // ===================================================================== modelo offline

    private void baixarModelo() throws Exception {
        Exception ultimo = null;
        for (String u : URL_MODELO) {
            try {
                avisar("Baixando a escuta offline (31 MB, só uma vez)…");
                HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
                con.setConnectTimeout(20000);
                con.setReadTimeout(60000);
                con.setInstanceFollowRedirects(true);
                con.setRequestProperty("User-Agent", "HelenaConnect");
                if (con.getResponseCode() >= 400) throw new Exception("HTTP " + con.getResponseCode());
                long total = con.getContentLengthLong();
                File destino = getFilesDir();
                try (ZipInputStream z = new ZipInputStream(new ContadorStream(con.getInputStream(), total))) {
                    ZipEntry e;
                    byte[] b = new byte[65536];
                    String raiz = destino.getCanonicalPath() + File.separator;
                    while ((e = z.getNextEntry()) != null) {
                        File f = new File(destino, e.getName());
                        if (!f.getCanonicalPath().startsWith(raiz)) throw new Exception("arquivo inválido no modelo");
                        if (e.isDirectory()) { f.mkdirs(); continue; }
                        File pai = f.getParentFile();
                        if (pai != null) pai.mkdirs();
                        try (FileOutputStream o = new FileOutputStream(f)) { int n; while ((n = z.read(b)) > 0) o.write(b, 0, n); }
                    }
                } finally { con.disconnect(); }
                if (modeloPronto(this)) { Registro.add(this, "Escuta offline baixada"); return; }
                throw new Exception("modelo incompleto");
            } catch (Exception e) {
                ultimo = e;
                Registro.add(this, "Download da escuta falhou (" + u.replaceAll("https://([^/]+).*", "$1") + "): " + e.getMessage());
            }
        }
        throw ultimo == null ? new Exception("sem internet") : ultimo;
    }

    /** Mostra a porcentagem do download na notificação. */
    private final class ContadorStream extends java.io.FilterInputStream {
        private final long total;
        private long lido;
        private int ultimo = -1;
        ContadorStream(InputStream in, long total) { super(in); this.total = total; }
        @Override public int read(byte[] b, int o, int l) throws java.io.IOException {
            int n = super.read(b, o, l);
            if (n > 0 && total > 0) {
                lido += n;
                int p = (int) (lido * 100 / total);
                baixando = p;
                if (p / 5 != ultimo) { ultimo = p / 5; avisar("Baixando a escuta offline… " + p + "%"); }
            }
            return n;
        }
    }

    // ===================================================================== notificação

    private Notification notificacao(String texto) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.createNotificationChannel(new NotificationChannel(CANAL, "Escuta \"Helena\"", NotificationManager.IMPORTANCE_LOW));
        PendingIntent abrir = PendingIntent.getActivity(this, 1, new Intent(this, ConversaActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent desligar = PendingIntent.getService(this, 2, new Intent(this, EscutaService.class).setAction(ACAO_DESLIGAR),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(this, CANAL)
                .setSmallIcon(R.drawable.ic_tile)
                .setContentTitle("Helena")
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setContentIntent(abrir)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Desligar escuta", desligar).build())
                .build();
    }

    private void avisar(String texto) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        try { if (nm != null) nm.notify(NOTI, notificacao(texto)); } catch (RuntimeException ignored) {}
    }

    // ===================================================================== utilidades

    private static double rms(short[] b, int n) {
        double s = 0;
        for (int i = 0; i < n; i++) s += (double) b[i] * b[i];
        return Math.sqrt(s / Math.max(1, n));
    }




    private static void dormir(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}
