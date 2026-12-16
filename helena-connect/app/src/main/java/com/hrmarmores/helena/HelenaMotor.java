package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothHeadset;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Motor da Helena: abre o áudio do relógio (Bluetooth), grava até a pessoa parar de falar,
 * manda para a Helena do worker (que transcreve, consulta o app e responde) e toca a resposta
 * com a voz da Helena — no relógio ou no celular.
 */
final class HelenaMotor {

    static final int PARADA = 0, CONECTANDO = 1, OUVINDO = 2, PENSANDO = 3, FALANDO = 4;
    private static final int TAXA = 16000;

    interface Ouvinte {
        void fase(int fase, String texto);
        void log(String s);
        void pergunta(String texto);
        void resposta(String texto);
        void aviso(String texto);
        /** Nível da voz 0..1 (quem fala: você ao ouvir, a Helena ao falar) — para a animação. */
        default void nivel(float n) {}
    }

    private final Activity a;
    private final Ouvinte o;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final AudioManager am;
    private TextToSpeech tts;
    private boolean ttsOk;
    private BluetoothHeadset headset;
    private BluetoothDevice relogio;
    private volatile boolean scoLigado, cancelado, turnoPorVoz, naoContinuar;
    private boolean receptorLigado;
    private Runnable aguardandoSco;
    private MediaPlayer player;
    private volatile int fase = PARADA;

    HelenaMotor(Activity a, Ouvinte o) {
        this.a = a;
        this.o = o;
        am = a.getSystemService(AudioManager.class);
        tts = new TextToSpeech(a.getApplicationContext(), st -> {
            ttsOk = st == TextToSpeech.SUCCESS;
            if (ttsOk) tts.setLanguage(new Locale("pt", "BR"));
        });
    }

    boolean ocupado() { return fase != PARADA; }

    // =====================================================================
    // Perguntar por voz
    // =====================================================================

    /** Ouve uma pergunta. continuacao = já estava conversando (espera menos e não reclama se ninguém falar). */
    void ouvir(final boolean continuacao) {
        if (!continuacao && ocupado()) return;
        if (!Config.ligada(a)) { o.aviso("Falta ligar o app à Helena. Abra Ajustes → Colar o link da Helena."); return; }
        if (a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            o.aviso("Falta permitir o microfone. Abra Ajustes → Permissões.");
            return;
        }
        cancelado = false;
        turnoPorVoz = true;
        naoContinuar = false;
        EscutaService.pausado = true; // a escuta "Helena" solta o microfone enquanto a tela usa
        pararPlayer();
        mudar(CONECTANDO, continuacao ? "Pode continuar…" : "Conectando ao relógio…");
        conectarRelogio(() -> new Thread(() -> turnoDeVoz(continuacao)).start());
    }

    private void turnoDeVoz(boolean continuacao) {
        if (cancelado) return;
        bip(ToneGenerator.TONE_PROP_BEEP);
        mudar(OUVINDO, "Ouvindo… pode falar");
        short[] voz = gravarAtePararDeFalar(continuacao ? Config.continuarMs(a) : 7000);
        if (cancelado) return;
        if (voz == null) {
            if (!continuacao) h.post(() -> o.aviso("Não ouvi nada. Aperte de novo e fale."));
            bip(ToneGenerator.TONE_PROP_NACK);
            encerrar();
            return;
        }
        bip(ToneGenerator.TONE_PROP_ACK);
        mudar(PENSANDO, "Entendendo…");
        try {
            JSONObject r = postar(Audio.wav(voz), "audio/wav", "&so=ouvir");
            if (r.has("respostas") || !r.optString("erro", "").isEmpty()) { tratarResposta(r, true); return; } // worker antigo: já respondeu
            String ouvi = r.optString("ouvi", "").trim();
            if (ouvi.isEmpty()) { h.post(() -> o.aviso("Não entendi. Pode repetir?")); falarLocal("Não entendi. Pode repetir?"); return; }
            h.post(() -> o.pergunta(ouvi));
            if (executarLocal(ouvi, true)) return;
            mudar(PENSANDO, "Pensando…");
            JSONObject corpo = new JSONObject().put("texto", ouvi).put("voz", true);
            tratarResposta(postar(corpo.toString().getBytes(StandardCharsets.UTF_8), "application/json", ""), true);
        } catch (Exception e) {
            falhaDeConexao(e);
        }
    }

    /** Comando do próprio celular (ligar, mapa, alarme…). Devolve true se resolveu aqui. */
    private boolean executarLocal(String texto, boolean porVoz) {
        ComandosLocais.Resultado l = ComandosLocais.tentar(a, texto);
        if (l == null) return false;
        Registro.add(a, "Comando do celular: " + texto);
        naoContinuar = l.saiDoApp || l.encerra;
        h.post(() -> {
            o.resposta(l.fala);
            if (l.acao != null) { try { l.acao.run(); } catch (RuntimeException e) { o.log("Ação falhou: " + e.getMessage()); } }
        });
        if (porVoz || Config.vozLigada(a)) falarLocal(l.fala); else encerrar();
        return true;
    }

    // =====================================================================
    // Perguntar por texto (digitado ou atalho)
    // =====================================================================

    void perguntarTexto(final String texto) {
        if (texto == null || texto.trim().isEmpty()) return;
        if (!Config.ligada(a)) { o.aviso("Falta ligar o app à Helena. Abra Ajustes → Colar o link da Helena."); return; }
        if (ocupado()) parar();
        cancelado = false;
        turnoPorVoz = false;
        naoContinuar = false;
        o.pergunta(texto.trim());
        mudar(PENSANDO, "Pensando…");
        new Thread(() -> {
            if (executarLocal(texto.trim(), false)) return;
            try {
                JSONObject corpo = new JSONObject().put("texto", texto.trim()).put("voz", Config.vozLigada(a));
                JSONObject r = postar(corpo.toString().getBytes(StandardCharsets.UTF_8), "application/json", "");
                tratarResposta(r, false);
            } catch (Exception e) {
                falhaDeConexao(e);
            }
        }).start();
    }

    // =====================================================================
    // Resposta da Helena
    // =====================================================================

    private void tratarResposta(JSONObject r, boolean porVoz) {
        if (cancelado) return;
        String erro = r.optString("erro", "");
        if (!erro.isEmpty()) {
            Registro.add(a, "Helena recusou: " + erro);
            h.post(() -> o.aviso(erro));
            if (porVoz) falarLocal(erro); else encerrar();
            return;
        }
        String ouvi = r.optString("ouvi", "");
        if (porVoz && !ouvi.isEmpty()) h.post(() -> o.pergunta(ouvi)); // só vem preenchido no caminho antigo (áudio direto)
        JSONArray rs = r.optJSONArray("respostas");
        List<String> partes = new ArrayList<>();
        for (int i = 0; rs != null && i < rs.length(); i++) {
            String s = rs.optString(i, "").trim();
            if (!s.isEmpty()) partes.add(s);
        }
        h.post(() -> { if (partes.isEmpty()) o.resposta("(a Helena não respondeu nada)"); else for (String s : partes) o.resposta(s); });
        Registro.add(a, (porVoz ? "Voz: " : "Texto: ") + (ouvi.isEmpty() ? "-" : ouvi));

        boolean falar = porVoz || Config.vozLigada(a);
        String audio = r.optString("audio", "");
        if (!falar) { encerrar(); return; }
        if (!audio.isEmpty()) tocar(Base64.decode(audio, Base64.DEFAULT), r.optString("mime", "audio/ogg"));
        else {
            String fala = r.optString("fala", partes.isEmpty() ? "" : partes.get(0)).replace("*", "");
            falarLocal(fala.length() > 600 ? fala.substring(0, 600) : fala);
        }
    }

    private void falhaDeConexao(Exception e) {
        if (cancelado) return;
        String m = e.getMessage() == null ? e.toString() : e.getMessage();
        o.log("Falha de conexão: " + m);
        Registro.add(a, "Falha de conexão: " + m);
        h.post(() -> o.aviso("Sem conexão com a Helena agora. Confira a internet e tente de novo."));
        if (turnoPorVoz) falarLocal("Estou sem conexão agora."); else encerrar();
    }

    private JSONObject postar(byte[] corpo, String tipo, String extra) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(Config.api(a) + extra).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(90000);
        con.setDoOutput(true);
        con.setRequestMethod("POST");
        con.setRequestProperty("Content-Type", tipo);
        con.setRequestProperty("User-Agent", "HelenaConnect/" + Atualizador.versaoAtual(a));
        con.setFixedLengthStreamingMode(corpo.length);
        try (OutputStream out = con.getOutputStream()) { out.write(corpo); }
        int st = con.getResponseCode();
        InputStream in = st >= 400 ? con.getErrorStream() : con.getInputStream();
        ByteArrayOutputStream r = new ByteArrayOutputStream();
        if (in != null) {
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) r.write(b, 0, n);
            in.close();
        }
        con.disconnect();
        String txt = r.toString("UTF-8");
        try { return new JSONObject(txt); }
        catch (Exception e) {
            if (st == 403) return new JSONObject().put("erro", "O link da Helena venceu. Peça um novo no WhatsApp (\"link da Helena\") e cole em Ajustes.");
            return new JSONObject().put("erro", "A Helena respondeu de um jeito estranho (HTTP " + st + "). Tente de novo.");
        }
    }

    // =====================================================================
    // Gravação
    // =====================================================================

    /** Grava até a pessoa parar de falar (detector testado em HelenaTestes). */
    private short[] gravarAtePararDeFalar(int esperaMs) {
        AudioRecord ar = null;
        try {
            ar = abrirGravador();
            ar.startRecording();
            Audio.Detector d = new Audio.Detector(Config.fatorRuido(a), scoLigado ? 60 : 200, esperaMs, Config.silencioMs(a), 25000);
            short[] buf = new short[Audio.QUADRO];
            int res = Audio.Detector.ESPERANDO;
            while (!cancelado && (res == Audio.Detector.ESPERANDO || res == Audio.Detector.FALANDO)) {
                int lidos = ar.read(buf, 0, buf.length);
                if (lidos <= 0) break;
                res = d.quadro(buf, lidos);
                // o microfone do relógio chega baixo: a animação mostra o nível já ampliado
                o.nivel(Audio.nivel(Audio.rms(buf, lidos) * (scoLigado ? 6 : 1)));
            }
            ar.stop();
            o.nivel(0);
            if (cancelado || res != Audio.Detector.FIM_FALA) return null;
            short[] s = d.fala();
            if (s.length < Audio.TAXA / 3) return null;
            float g = Audio.normalizar(s, Config.ganhoMax(a));
            o.log("Gravei " + String.format(Locale.US, "%.1f", s.length / (float) Audio.TAXA) + " s "
                    + (scoLigado ? "do relógio" : "do celular") + String.format(Locale.US, " (ganho %.0f×)", g));
            return s;
        } catch (SecurityException | IllegalStateException e) {
            o.log("Gravação falhou: " + e.getMessage());
            return null;
        } finally {
            if (ar != null) ar.release();
        }
    }

    private AudioRecord abrirGravador() {
        int min = AudioRecord.getMinBufferSize(TAXA, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
        int fonte = scoLigado ? MediaRecorder.AudioSource.VOICE_COMMUNICATION : MediaRecorder.AudioSource.MIC;
        AudioRecord ar = new AudioRecord(fonte, TAXA, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, TAXA));
        if (scoLigado) {
            for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_INPUTS))
                if (d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) { ar.setPreferredDevice(d); break; }
        }
        return ar;
    }


    // =====================================================================
    // Tocar a resposta
    // =====================================================================

    private boolean tocarNoRelogio() { return scoLigado && Config.respostaNoRelogio(a); }

    private void tocar(byte[] audio, String mime) {
        if (cancelado) return;
        try {
            File f = new File(a.getCacheDir(), mime.contains("mpeg") || mime.contains("mp3") ? "resposta.mp3" : "resposta.ogg");
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(audio); }
            h.post(() -> {
                if (cancelado) return;
                try {
                    if (scoLigado && !Config.respostaNoRelogio(a)) soltarAudio();
                    pararPlayer();
                    mudar(FALANDO, "Falando…");
                    boolean relogioAgora = tocarNoRelogio();
                    player = new MediaPlayer();
                    player.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(relogioAgora ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    player.setDataSource(f.getAbsolutePath());
                    player.prepare();
                    AudioDeviceInfo sco = relogioAgora ? saidaSco() : null;
                    if (sco != null && Build.VERSION.SDK_INT >= 28) player.setPreferredDevice(sco);
                    o.log("Respondendo " + (sco != null ? "no relógio" : "no celular"));
                    medirFala(player.getAudioSessionId());
                    player.setOnCompletionListener(mp -> depoisDeFalar());
                    player.setOnErrorListener((mp, w, x) -> { depoisDeFalar(); return true; });
                    player.start();
                } catch (Exception e) {
                    o.log("Não consegui tocar a voz: " + e.getMessage());
                    depoisDeFalar();
                }
            });
        } catch (Exception e) {
            o.log("Não consegui salvar a voz: " + e.getMessage());
            depoisDeFalar();
        }
    }

    /** Toca de novo a última resposta falada (no celular). */
    void repetirUltima() {
        File f = new File(a.getCacheDir(), "resposta.ogg");
        if (!f.exists()) f = new File(a.getCacheDir(), "resposta.mp3");
        if (!f.exists() || ocupado()) return;
        cancelado = false;
        turnoPorVoz = false;
        try {
            pararPlayer();
            mudar(FALANDO, "Repetindo…");
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            player.setDataSource(f.getAbsolutePath());
            player.prepare();
            player.setOnCompletionListener(mp -> { pararPlayer(); encerrar(); });
            player.start();
        } catch (Exception e) { pararPlayer(); encerrar(); }
    }

    private AudioDeviceInfo saidaSco() {
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS))
            if (d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) return d;
        return null;
    }

    /** Voz do próprio celular — só para avisos curtos. */
    private void falarLocal(String s) {
        if (cancelado) return;
        if (!ttsOk || s == null || s.isEmpty()) { depoisDeFalar(); return; }
        h.post(() -> {
            mudar(FALANDO, "Falando…");
            boolean relogioAgora = tocarNoRelogio();
            tts.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(relogioAgora ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) { h.post(() -> depoisDeFalar()); }
                @Override public void onError(String id) { h.post(() -> depoisDeFalar()); }
            });
            tts.speak(s, TextToSpeech.QUEUE_FLUSH, null, "r" + System.currentTimeMillis());
        });
    }

    /** Terminou de falar: continua a conversa (se ligado) ou encerra. */
    private void depoisDeFalar() {
        if (cancelado) return;
        pararPlayer();
        if (turnoPorVoz && !naoContinuar && Config.continuarOuvindo(a)) h.postDelayed(() -> { if (!cancelado) ouvir(true); }, 250);
        else encerrar();
    }

    private void bip(int tom) {
        if (!Config.bips(a)) return;
        try {
            ToneGenerator tg = new ToneGenerator(scoLigado ? AudioManager.STREAM_VOICE_CALL : AudioManager.STREAM_MUSIC, 70);
            tg.startTone(tom, 150);
            Thread.sleep(200);
            tg.release();
        } catch (Exception ignored) {}
    }

    private android.media.audiofx.Visualizer medidor;

    /** Mede o volume real da voz que está tocando (para a animação acompanhar a fala). */
    private void medirFala(int sessao) {
        pararMedidor();
        try {
            medidor = new android.media.audiofx.Visualizer(sessao);
            medidor.setCaptureSize(android.media.audiofx.Visualizer.getCaptureSizeRange()[0]);
            medidor.setDataCaptureListener(new android.media.audiofx.Visualizer.OnDataCaptureListener() {
                @Override public void onWaveFormDataCapture(android.media.audiofx.Visualizer v, byte[] w, int t) {
                    double soma = 0;
                    for (byte b : w) { int x = (b & 0xFF) - 128; soma += x * x; }
                    o.nivel((float) Math.min(1, Math.sqrt(soma / Math.max(1, w.length)) / 40.0));
                }
                @Override public void onFftDataCapture(android.media.audiofx.Visualizer v, byte[] f, int t) {}
            }, android.media.audiofx.Visualizer.getMaxCaptureRate() / 2, true, false);
            medidor.setEnabled(true);
        } catch (Throwable t) { medidor = null; } // alguns aparelhos não deixam medir: a animação só pulsa
    }

    private void pararMedidor() {
        if (medidor != null) { try { medidor.setEnabled(false); medidor.release(); } catch (Throwable ignored) {} medidor = null; }
        o.nivel(0);
    }

    private void pararPlayer() {
        pararMedidor();
        if (player != null) {
            try { player.stop(); } catch (RuntimeException ignored) {}
            player.release();
            player = null;
        }
    }

    // =====================================================================
    // Controle
    // =====================================================================

    /** Para tudo (botão do microfone enquanto ela ouve/pensa/fala). */
    void parar() {
        cancelado = true;
        h.removeCallbacksAndMessages(null);
        aguardandoSco = null;
        pararPlayer();
        try { if (tts != null) tts.stop(); } catch (RuntimeException ignored) {}
        soltarAudio();
        mudar(PARADA, "");
        EscutaService.pausado = false;
    }

    private void encerrar() {
        h.post(() -> {
            soltarAudio();
            mudar(PARADA, "");
            EscutaService.pausado = false;
        });
    }

    private int geracao;

    private void mudar(int f, String texto) {
        fase = f;
        final int g = ++geracao;
        h.post(() -> o.fase(f, texto));
        if (f != PARADA) {
            pedirFoco();
            // vigia: nenhuma etapa pode ficar presa (sem internet, Bluetooth caiu…)
            long limite = f == PENSANDO ? 100_000 : f == FALANDO ? 180_000 : 45_000;
            h.postDelayed(() -> {
                if (geracao == g && fase == f) {
                    Registro.add(a, "Sessão encerrada pelo vigia (presa em " + nomeFase(f) + ")");
                    o.aviso("Parei porque demorou demais. Pode tentar de novo.");
                    parar();
                }
            }, limite);
        } else {
            soltarFoco();
        }
    }

    static String nomeFase(int f) {
        switch (f) { case CONECTANDO: return "conectando"; case OUVINDO: return "ouvindo"; case PENSANDO: return "pensando"; case FALANDO: return "falando"; default: return "parada"; }
    }

    // ---- foco de áudio: música/vídeo pausam durante a conversa e voltam sozinhos no fim
    private android.media.AudioFocusRequest foco;

    private void pedirFoco() {
        if (foco != null || !Config.pausarMusica(a)) return;
        try {
            foco = new android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setOnAudioFocusChangeListener(x -> {})
                    .build();
            am.requestAudioFocus(foco);
        } catch (RuntimeException e) { foco = null; }
    }

    private void soltarFoco() {
        if (foco == null) return;
        try { am.abandonAudioFocusRequest(foco); } catch (RuntimeException ignored) {}
        foco = null;
    }

    void liberar() {
        parar();
        if (tts != null) { tts.shutdown(); tts = null; }
        if (receptorLigado) { try { a.unregisterReceiver(scoRx); } catch (RuntimeException ignored) {} receptorLigado = false; }
        if (headset != null) {
            BluetoothAdapter ad = adaptador();
            if (ad != null) ad.closeProfileProxy(BluetoothProfile.HEADSET, headset);
            headset = null;
        }
    }

    // =====================================================================
    // Bluetooth do relógio
    // =====================================================================

    private BluetoothAdapter adaptador() {
        BluetoothManager bm = a.getSystemService(BluetoothManager.class);
        return bm == null ? null : bm.getAdapter();
    }

    private boolean podeBluetooth() {
        return Build.VERSION.SDK_INT < 31
                || a.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
    }

    interface Resultado { void ok(String nome); }

    /** Diz qual relógio/fone está ligado como "chamada" (HFP), ou null. */
    void relogioConectado(Resultado r) {
        BluetoothAdapter ad = adaptador();
        if (ad == null || !ad.isEnabled() || !podeBluetooth()) { r.ok(null); return; }
        Runnable ver = () -> {
            try {
                List<BluetoothDevice> ds = headset.getConnectedDevices();
                r.ok(ds.isEmpty() ? null : nome(ds.get(0)));
            } catch (Exception e) { r.ok(null); }
        };
        if (headset != null) { ver.run(); return; }
        ad.getProfileProxy(a, new BluetoothProfile.ServiceListener() {
            @Override public void onServiceConnected(int p, BluetoothProfile proxy) { headset = (BluetoothHeadset) proxy; h.post(ver); }
            @Override public void onServiceDisconnected(int p) { headset = null; }
        }, BluetoothProfile.HEADSET);
    }

    /** Abre o áudio de voz (SCO) do relógio; se não der, segue com o microfone do celular. */
    private void conectarRelogio(Runnable depois) {
        Runnable umaVez = new Runnable() {
            boolean feito;
            @Override public void run() { if (!feito && !cancelado) { feito = true; depois.run(); } }
        };
        if (scoLigado) { umaVez.run(); return; }
        BluetoothAdapter ad = adaptador();
        if (ad == null || !ad.isEnabled()) { o.log("Bluetooth desligado — usando o microfone do celular"); umaVez.run(); return; }
        if (!podeBluetooth()) { o.log("Sem permissão de Bluetooth — microfone do celular"); umaVez.run(); return; }
        if (headset != null) { pedirSco(umaVez); return; }
        ad.getProfileProxy(a, new BluetoothProfile.ServiceListener() {
            @Override public void onServiceConnected(int perfil, BluetoothProfile proxy) {
                headset = (BluetoothHeadset) proxy;
                pedirSco(umaVez);
            }
            @Override public void onServiceDisconnected(int perfil) { headset = null; }
        }, BluetoothProfile.HEADSET);
        h.postDelayed(() -> { if (headset == null) { o.log("Bluetooth não respondeu"); umaVez.run(); } }, 2500);
    }

    private void pedirSco(Runnable depois) {
        List<BluetoothDevice> ds;
        try { ds = headset.getConnectedDevices(); } catch (SecurityException e) { ds = new ArrayList<>(); }
        if (ds.isEmpty()) { o.log("Relógio não está conectado — usando o microfone do celular"); depois.run(); return; }
        relogio = ds.get(0);
        try {
            if (headset.isAudioConnected(relogio)) {
                scoLigado = true;
                rotearComunicacao();
                h.postDelayed(depois, 400);
                return;
            }
        } catch (SecurityException ignored) {}
        if (!receptorLigado) {
            IntentFilter f = new IntentFilter(BluetoothHeadset.ACTION_AUDIO_STATE_CHANGED);
            if (Build.VERSION.SDK_INT >= 33) a.registerReceiver(scoRx, f, Context.RECEIVER_EXPORTED);
            else a.registerReceiver(scoRx, f);
            receptorLigado = true;
        }
        aguardandoSco = depois;
        boolean ok = false;
        try { ok = headset.startVoiceRecognition(relogio); } catch (SecurityException e) { o.log("Bluetooth negou: " + e.getMessage()); }
        if (!ok) {
            am.setMode(AudioManager.MODE_IN_COMMUNICATION);
            am.startBluetoothSco();
        }
        h.postDelayed(() -> {
            if (aguardandoSco != null) {
                o.log("O áudio do relógio não abriu — usando o microfone do celular");
                Runnable r = aguardandoSco; aguardandoSco = null; r.run();
            }
        }, 4000);
    }

    private final BroadcastReceiver scoRx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1);
            if (st == BluetoothHeadset.STATE_AUDIO_CONNECTED) {
                scoLigado = true;
                o.log("Relógio conectado (" + nome(relogio) + ")");
                rotearComunicacao();
                if (aguardandoSco != null) { Runnable r = aguardandoSco; aguardandoSco = null; h.postDelayed(r, 900); }
            } else if (st == BluetoothHeadset.STATE_AUDIO_DISCONNECTED) {
                scoLigado = false;
            }
        }
    };

    private void rotearComunicacao() {
        try { am.setMode(AudioManager.MODE_IN_COMMUNICATION); } catch (RuntimeException ignored) {}
        am.setBluetoothScoOn(true);
        if (Build.VERSION.SDK_INT >= 31) {
            for (AudioDeviceInfo d : am.getAvailableCommunicationDevices()) {
                if (d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) { am.setCommunicationDevice(d); break; }
            }
        }
    }

    private String nome(BluetoothDevice d) {
        if (d == null) return "Bluetooth";
        try { String n = d.getName(); return n == null ? d.getAddress() : n; }
        catch (SecurityException e) { return "Bluetooth"; }
    }

    /** Devolve o som do celular ao normal (tira do modo chamada / do relógio). Seguro chamar a qualquer hora. */
    static void devolverSom(Context c) {
        AudioManager m = c.getSystemService(AudioManager.class);
        if (m == null) return;
        try {
            m.stopBluetoothSco();
            m.setBluetoothScoOn(false);
            if (Build.VERSION.SDK_INT >= 31) m.clearCommunicationDevice();
            m.setMode(AudioManager.MODE_NORMAL);
        } catch (RuntimeException ignored) {}
    }

    private void soltarAudio() {
        try { if (headset != null && relogio != null) headset.stopVoiceRecognition(relogio); } catch (SecurityException ignored) {}
        try {
            am.stopBluetoothSco();
            am.setBluetoothScoOn(false);
            if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice();
            am.setMode(AudioManager.MODE_NORMAL);
        } catch (RuntimeException ignored) {}
        scoLigado = false;
    }

    // =====================================================================
    // Teste do microfone (grava 3 s e repete)
    // =====================================================================

    /** Teste do alto-falante: abre o áudio do relógio e toca um tom de 1 s. Diz por onde saiu de verdade. */
    void testeAltoFalante() {
        if (ocupado()) return;
        cancelado = false;
        turnoPorVoz = false;
        EscutaService.pausado = true;
        mudar(CONECTANDO, "Conectando ao relógio…");
        conectarRelogio(() -> new Thread(() -> {
            boolean relogio = scoLigado;
            AudioDeviceInfo sco = relogio ? saidaSco() : null;
            mudar(FALANDO, "Tocando…");
            try {
                short[] tom = new short[Audio.TAXA];
                for (int i = 0; i < tom.length; i++) {
                    double env = Math.min(1, Math.min(i, tom.length - i) / 800.0);
                    tom[i] = (short) (Math.sin(2 * Math.PI * 660 * i / Audio.TAXA) * 12000 * env);
                }
                AudioTrack at = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(relogio ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_MEDIA).build())
                        .setAudioFormat(new AudioFormat.Builder().setSampleRate(Audio.TAXA).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(tom.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                at.write(tom, 0, tom.length);
                if (sco != null) at.setPreferredDevice(sco);
                at.play();
                Thread.sleep(1200);
                AudioDeviceInfo saiu = at.getRoutedDevice();
                at.stop();
                at.release();
                boolean peloRelogio = saiu != null && saiu.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO;
                String msg = peloRelogio ? "Alto-falante: o tom saiu pelo relógio ✅"
                        : "Alto-falante: o tom saiu pelo " + (saiu == null ? "celular" : tipoSaida(saiu.getType()))
                        + (relogio ? "" : " — o relógio não abriu o áudio de chamada");
                Registro.add(a, msg);
                h.post(() -> o.aviso(msg));
            } catch (Exception e) {
                h.post(() -> o.aviso("Alto-falante: falhou (" + e.getMessage() + ")"));
            }
            encerrar();
        }).start());
    }

    static String tipoSaida(int t) {
        switch (t) {
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER: return "alto-falante do celular";
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: return "fone de ouvido do celular (de ligação)";
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO: return "relógio (chamada)";
            case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP: return "Bluetooth de mídia";
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_WIRED_HEADSET: return "fone com fio";
            case AudioDeviceInfo.TYPE_BUILTIN_MIC: return "microfone do celular";
            case AudioDeviceInfo.TYPE_USB_HEADSET: case AudioDeviceInfo.TYPE_USB_DEVICE: return "USB";
            default: return "tipo " + t;
        }
    }

    void testeMicrofone() {
        if (ocupado()) return;
        if (a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            o.aviso("Falta permitir o microfone.");
            return;
        }
        cancelado = false;
        turnoPorVoz = false;
        EscutaService.pausado = true;
        mudar(CONECTANDO, "Conectando ao relógio…");
        conectarRelogio(() -> new Thread(this::gravarEco).start());
    }

    private void gravarEco() {
        short[] dados = new short[TAXA * 3];
        int pico = 0, lidos = 0;
        String mic;
        try {
            AudioRecord ar = abrirGravador();
            mudar(OUVINDO, "Fale agora (3 segundos)…");
            ar.startRecording();
            AudioDeviceInfo rota = ar.getRoutedDevice();
            mic = rota == null ? "desconhecido" : (rota.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ? "relógio" : "celular");
            while (lidos < dados.length && !cancelado) {
                int n = ar.read(dados, lidos, Math.min(1024, dados.length - lidos));
                if (n <= 0) break;
                lidos += n;
            }
            ar.stop();
            ar.release();
            for (int i = 0; i < lidos; i++) pico = Math.max(pico, Math.abs((int) dados[i]));
        } catch (SecurityException | IllegalStateException e) {
            o.log("Gravação falhou: " + e.getMessage());
            encerrar();
            return;
        }
        final int pct = Math.round(pico * 100f / 32767f);
        final String m = mic;
        h.post(() -> o.aviso("Teste do microfone: gravei pelo " + m + ", volume " + pct + "%"
                + (pct < 2 ? " — quase nada, fale mais perto." : ". Agora vou repetir o que ouvi.")));
        Registro.add(a, "Teste do microfone (" + m + "): " + pct + "%");
        short[] s = new short[lidos];
        System.arraycopy(dados, 0, s, 0, lidos);
        Audio.normalizar(s, Config.ganhoMax(a));
        mudar(FALANDO, "Repetindo…");
        try {
            boolean relogioAgora = tocarNoRelogio();
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(relogioAgora ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            AudioFormat af = new AudioFormat.Builder().setSampleRate(TAXA)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
            AudioTrack at = new AudioTrack.Builder().setAudioAttributes(aa).setAudioFormat(af)
                    .setBufferSizeInBytes(Math.max(lidos * 2, 4096)).setTransferMode(AudioTrack.MODE_STATIC).build();
            at.write(s, 0, lidos);
            AudioDeviceInfo sco = relogioAgora ? saidaSco() : null;
            if (sco != null) at.setPreferredDevice(sco);
            at.play();
            Thread.sleep(lidos * 1000L / TAXA + 300);
            at.stop();
            at.release();
        } catch (Exception e) {
            o.log("Não consegui tocar: " + e.getMessage());
        }
        encerrar();
    }
}
