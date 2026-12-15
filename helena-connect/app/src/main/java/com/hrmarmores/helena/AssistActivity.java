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
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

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
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Tela da Helena (fase 2).
 * Acionada pelo relógio/assistente: abre o áudio do relógio pelo Bluetooth, grava até você parar de falar,
 * manda o áudio para a Helena do worker (transcreve, consulta o app e responde) e toca a resposta
 * com a voz da Helena no alto-falante do relógio.
 */
public class AssistActivity extends Activity {

    static final String EXTRA_ORIGEM = "helena_origem";
    private static final int PEDIDO_PERMISSAO = 7, TAXA = 16000;

    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView tStatus, tOuvi, tResposta, tLog;
    private AudioManager am;
    private TextToSpeech tts;
    private boolean ttsOk;
    private BluetoothHeadset headset;
    private BluetoothDevice relogio;
    private boolean scoLigado, receptorLigado, ocupado;
    private Runnable aguardandoSco;
    private MediaPlayer player;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        LinearLayout col = Ui.coluna(this);
        col.addView(Ui.texto(this, "Helena", 30, Ui.TEXTO, true));
        col.addView(Ui.texto(this, "HR Mármores e Granitos", 13, Ui.CINZA, false));
        tStatus = Ui.texto(this, "Preparando…", 20, Ui.OURO, true);
        col.addView(tStatus);
        tOuvi = Ui.texto(this, "", 17, Ui.CINZA, false);
        col.addView(tOuvi);
        tResposta = Ui.texto(this, "", 20, Ui.TEXTO, false);
        tResposta.setTextIsSelectable(true);
        col.addView(tResposta);
        col.addView(Ui.botao(this, "🎤  Falar com a Helena", true, v -> iniciar()));
        col.addView(Ui.botao(this, "Teste do microfone (grava 3 s e repete)", false, v -> testeEco()));
        col.addView(Ui.texto(this, "O que aconteceu:", 14, Ui.CINZA, true));
        tLog = Ui.texto(this, "", 13, Ui.CINZA, false);
        tLog.setTextIsSelectable(true);
        col.addView(tLog);
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Ui.FUNDO);
        sv.addView(col);
        setContentView(sv);

        am = getSystemService(AudioManager.class);
        tts = new TextToSpeech(this, st -> {
            ttsOk = st == TextToSpeech.SUCCESS;
            if (ttsOk) tts.setLanguage(new Locale("pt", "BR"));
        });

        registrarOrigem(getIntent());
        if (temPermissoes()) iniciar();
        else pedirPermissoes();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        registrarOrigem(i);
        if (temPermissoes()) iniciar();
    }

    // ---------- origem do acionamento ----------

    private void registrarOrigem(Intent i) {
        String origem = descreverOrigem(i);
        linha("Aberta por: " + origem);
        Registro.add(this, "Tela aberta por: " + origem);
    }

    private static String descreverOrigem(Intent i) {
        if (i.hasExtra(EXTRA_ORIGEM)) return i.getStringExtra(EXTRA_ORIGEM);
        String a = i.getAction();
        if (a == null) return "toque no app";
        switch (a) {
            case Intent.ACTION_ASSIST: return "botão de assistente (ASSIST)";
            case Intent.ACTION_VOICE_COMMAND: return "comando de voz (VOICE_COMMAND) — Bluetooth";
            case RecognizerIntent.ACTION_VOICE_SEARCH_HANDS_FREE: return "mãos-livres — fone/relógio Bluetooth";
            case Intent.ACTION_SEARCH_LONG_PRESS: return "toque longo de busca";
            case Intent.ACTION_MAIN: return "teste manual pelo app";
            default: return a;
        }
    }

    // ---------- permissões ----------

    private boolean temPermissoes() {
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void pedirPermissoes() {
        status("Preciso do microfone");
        List<String> p = new ArrayList<>();
        p.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 31) p.add(Manifest.permission.BLUETOOTH_CONNECT);
        requestPermissions(p.toArray(new String[0]), PEDIDO_PERMISSAO);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (temPermissoes()) iniciar();
        else status("Sem permissão do microfone. Abra o app Helena Connect e permita.");
    }

    private boolean podeBluetooth() {
        return Build.VERSION.SDK_INT < 31
                || checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED;
    }

    // ---------- fluxo principal ----------

    private void iniciar() {
        if (ocupado) return;
        if (!Config.ligada(this)) {
            status("Falta ligar o app à Helena");
            tResposta.setText("Abra o app Helena Connect e cole o link da Helena (passo 3).");
            falarLocal("Abra o app Helena Connect e cole o link da Helena.");
            return;
        }
        ocupado = true;
        pararPlayer();
        tOuvi.setText("");
        tResposta.setText("");
        status("Conectando ao relógio…");
        conectarRelogio(() -> new Thread(this::gravarEPerguntar).start());
    }

    private void gravarEPerguntar() {
        bip(ToneGenerator.TONE_PROP_BEEP);
        status("Pode falar…");
        short[] voz = gravarAtePararDeFalar();
        if (voz == null || voz.length < TAXA / 3) {
            linha("Não ouvi fala");
            runOnUiThread(() -> { tResposta.setText("Não ouvi nada. Aperte de novo e fale."); falarLocal("Não ouvi nada."); });
            return;
        }
        bip(ToneGenerator.TONE_PROP_ACK);
        status("Pensando…");
        try {
            JSONObject r = enviar(wav(voz));
            String erro = r.optString("erro", "");
            if (!erro.isEmpty()) {
                linha("Helena: " + erro);
                Registro.add(this, "Erro da Helena: " + erro);
                runOnUiThread(() -> { tResposta.setText(erro); falarLocal(erro); });
                return;
            }
            final String ouvi = r.optString("ouvi", "");
            JSONArray rs = r.optJSONArray("respostas");
            StringBuilder t = new StringBuilder();
            for (int i = 0; rs != null && i < rs.length(); i++) t.append(i == 0 ? "" : "\n\n").append(rs.optString(i));
            final String texto = t.toString().replace("*", "");
            Registro.add(this, "Pergunta: " + ouvi);
            runOnUiThread(() -> {
                tOuvi.setText(ouvi.isEmpty() ? "" : "Você: “" + ouvi + "”");
                tResposta.setText(texto.isEmpty() ? "(sem resposta)" : texto);
            });
            String audio = r.optString("audio", "");
            if (!audio.isEmpty()) tocar(Base64.decode(audio, Base64.DEFAULT), r.optString("mime", "audio/ogg"));
            else {
                String fala = r.optString("fala", texto);
                runOnUiThread(() -> falarLocal(fala.length() > 600 ? fala.substring(0, 600) : fala));
            }
        } catch (Exception e) {
            final String m = e.getMessage() == null ? e.toString() : e.getMessage();
            linha("Falha ao falar com a Helena: " + m);
            Registro.add(this, "Falha de conexão: " + m);
            runOnUiThread(() -> { tResposta.setText("Sem conexão com a Helena agora."); falarLocal("Estou sem conexão agora."); });
        }
    }

    /** Grava do relógio (ou celular) até a pessoa parar de falar: espera até 7 s começar, para após 1,3 s de silêncio, máximo 20 s. */
    private short[] gravarAtePararDeFalar() {
        AudioRecord ar = null;
        try {
            ar = abrirGravador();
            ar.startRecording();
            final int quadro = TAXA / 50; // 20 ms
            short[] buf = new short[quadro];
            ByteArrayOutputStream tudo = new ByteArrayOutputStream();
            double ruido = 0;
            int n = 0, quadrosFala = 0, silencio = 0;
            boolean falando = false;
            long ini = System.currentTimeMillis();
            while (true) {
                int lidos = ar.read(buf, 0, quadro);
                if (lidos <= 0) break;
                double soma = 0;
                for (int i = 0; i < lidos; i++) soma += (double) buf[i] * buf[i];
                double rms = Math.sqrt(soma / lidos);
                n++;
                if (n <= 15) { ruido += rms / 15; continue; } // primeiros 300 ms: mede o ruído
                double limiar = Math.max(ruido * 2.2, 60);
                long dt = System.currentTimeMillis() - ini;
                if (!falando) {
                    if (rms > limiar) { if (++quadrosFala >= 3) falando = true; } else quadrosFala = 0;
                    if (dt > 7000 && !falando) break;
                }
                if (falando || quadrosFala > 0) escrever(tudo, buf, lidos);
                if (falando) {
                    silencio = rms > limiar ? 0 : silencio + 1;
                    if (silencio >= 65 || dt > 20000) break;
                }
            }
            ar.stop();
            if (!falando) return null;
            byte[] bs = tudo.toByteArray();
            short[] s = new short[bs.length / 2];
            ByteBuffer.wrap(bs).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(s);
            normalizar(s);
            linha("Gravei " + String.format(Locale.US, "%.1f", s.length / (float) TAXA) + " s " + (scoLigado ? "do relógio" : "do celular"));
            return s;
        } catch (SecurityException | IllegalStateException e) {
            linha("Gravação falhou: " + e.getMessage());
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

    private static void escrever(ByteArrayOutputStream o, short[] b, int n) {
        ByteBuffer bb = ByteBuffer.allocate(n * 2).order(ByteOrder.LITTLE_ENDIAN);
        for (int i = 0; i < n; i++) bb.putShort(b[i]);
        o.write(bb.array(), 0, n * 2);
    }

    /** O microfone do relógio chega baixo: sobe o volume até ~90% sem estourar (máx. 25×). */
    private static void normalizar(short[] s) {
        int pico = 1;
        for (short v : s) pico = Math.max(pico, Math.abs((int) v));
        float g = Math.min(25f, 29500f / pico);
        if (g <= 1.05f) return;
        for (int i = 0; i < s.length; i++) s[i] = (short) Math.max(-32768, Math.min(32767, Math.round(s[i] * g)));
    }

    private static byte[] wav(short[] s) {
        int dados = s.length * 2;
        ByteBuffer b = ByteBuffer.allocate(44 + dados).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes()).putInt(36 + dados).put("WAVE".getBytes());
        b.put("fmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
                .putInt(TAXA).putInt(TAXA * 2).putShort((short) 2).putShort((short) 16);
        b.put("data".getBytes()).putInt(dados);
        for (short v : s) b.putShort(v);
        return b.array();
    }

    private JSONObject enviar(byte[] corpo) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(Config.api(this)).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(90000);
        con.setDoOutput(true);
        con.setRequestMethod("POST");
        con.setRequestProperty("Content-Type", "audio/wav");
        con.setRequestProperty("User-Agent", "HelenaConnect");
        con.setFixedLengthStreamingMode(corpo.length);
        try (OutputStream o = con.getOutputStream()) { o.write(corpo); }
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
        catch (Exception e) { return new JSONObject().put("erro", "Resposta estranha do servidor (HTTP " + st + ")"); }
    }

    // ---------- tocar a resposta no relógio ----------

    private void tocar(byte[] audio, String mime) {
        try {
            File f = new File(getCacheDir(), mime.contains("mpeg") || mime.contains("mp3") ? "resposta.mp3" : "resposta.ogg");
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(audio); }
            runOnUiThread(() -> {
                try {
                    pararPlayer();
                    status("Falando…");
                    player = new MediaPlayer();
                    player.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(scoLigado ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    player.setDataSource(f.getAbsolutePath());
                    player.prepare();
                    AudioDeviceInfo sco = saidaSco();
                    if (sco != null && Build.VERSION.SDK_INT >= 28) player.setPreferredDevice(sco);
                    linha("Respondendo " + (sco != null ? "no relógio" : "no celular") + " com a voz da Helena");
                    player.setOnCompletionListener(mp -> fim());
                    player.setOnErrorListener((mp, w, x) -> { fim(); return true; });
                    player.start();
                } catch (Exception e) {
                    linha("Não consegui tocar a voz: " + e.getMessage());
                    falarLocal(tResposta.getText().toString());
                }
            });
        } catch (Exception e) {
            linha("Não consegui salvar a voz: " + e.getMessage());
            runOnUiThread(() -> falarLocal(tResposta.getText().toString()));
        }
    }

    private AudioDeviceInfo saidaSco() {
        if (!scoLigado) return null;
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS))
            if (d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) return d;
        return null;
    }

    /** Voz do próprio celular — só para avisos quando a Helena não manda áudio. */
    private void falarLocal(String s) {
        if (!ttsOk || s == null || s.isEmpty()) { fim(); return; }
        status("Falando…");
        tts.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(scoLigado ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) { runOnUiThread(() -> fim()); }
            @Override public void onError(String id) { runOnUiThread(() -> fim()); }
        });
        tts.speak(s, TextToSpeech.QUEUE_FLUSH, null, "r" + System.currentTimeMillis());
    }

    private void bip(int tom) {
        try {
            ToneGenerator tg = new ToneGenerator(scoLigado ? AudioManager.STREAM_VOICE_CALL : AudioManager.STREAM_MUSIC, 70);
            tg.startTone(tom, 150);
            Thread.sleep(200);
            tg.release();
        } catch (Exception ignored) {}
    }

    private void pararPlayer() {
        if (player != null) { try { player.stop(); } catch (RuntimeException ignored) {} player.release(); player = null; }
    }

    private void fim() {
        ocupado = false;
        status("Pronta. Aperte o relógio ou toque em 🎤.");
        soltarAudio();
    }

    // ---------- Bluetooth do relógio ----------

    /** Abre o áudio de voz (SCO) do relógio; se não der, segue com o microfone do celular. */
    private void conectarRelogio(Runnable depois) {
        Runnable umaVez = new Runnable() {
            boolean feito;
            @Override public void run() { if (!feito) { feito = true; depois.run(); } }
        };
        BluetoothManager bm = getSystemService(BluetoothManager.class);
        BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
        if (ad == null || !ad.isEnabled()) { linha("Bluetooth desligado — microfone do celular"); umaVez.run(); return; }
        if (!podeBluetooth()) { linha("Sem permissão de Bluetooth — microfone do celular"); umaVez.run(); return; }
        if (headset != null) { pedirSco(umaVez); return; }
        ad.getProfileProxy(this, new BluetoothProfile.ServiceListener() {
            @Override public void onServiceConnected(int perfil, BluetoothProfile proxy) {
                headset = (BluetoothHeadset) proxy;
                pedirSco(umaVez);
            }
            @Override public void onServiceDisconnected(int perfil) { headset = null; }
        }, BluetoothProfile.HEADSET);
        h.postDelayed(() -> { if (headset == null) { linha("Bluetooth não respondeu"); umaVez.run(); } }, 2500);
    }

    private void pedirSco(Runnable depois) {
        List<BluetoothDevice> ds;
        try { ds = headset.getConnectedDevices(); } catch (SecurityException e) { ds = new ArrayList<>(); }
        if (ds.isEmpty()) { linha("Relógio não conectado como fone — microfone do celular"); depois.run(); return; }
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
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(scoRx, f, Context.RECEIVER_EXPORTED);
            else registerReceiver(scoRx, f);
            receptorLigado = true;
        }
        aguardandoSco = depois;
        boolean ok = false;
        try { ok = headset.startVoiceRecognition(relogio); } catch (SecurityException e) { linha("Bluetooth negou: " + e.getMessage()); }
        if (!ok) {
            am.setMode(AudioManager.MODE_IN_COMMUNICATION);
            am.startBluetoothSco();
        }
        h.postDelayed(() -> {
            if (aguardandoSco != null) {
                linha("Áudio do relógio não abriu — microfone do celular");
                Runnable r = aguardandoSco; aguardandoSco = null; r.run();
            }
        }, 4000);
    }

    private final BroadcastReceiver scoRx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1);
            if (st == BluetoothHeadset.STATE_AUDIO_CONNECTED) {
                scoLigado = true;
                linha("✅ Relógio conectado (" + nome(relogio) + ")");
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

    // ---------- teste de eco ----------

    private void testeEco() {
        if (ocupado) return;
        if (!temPermissoes()) { pedirPermissoes(); return; }
        ocupado = true;
        status("Conectando para o teste…");
        conectarRelogio(() -> new Thread(this::gravarEco).start());
    }

    private void gravarEco() {
        short[] dados = new short[TAXA * 3];
        int pico = 0, lidos = 0;
        String mic = "?";
        try {
            AudioRecord ar = abrirGravador();
            status("Fale agora (3 s)…");
            ar.startRecording();
            AudioDeviceInfo rota = ar.getRoutedDevice();
            mic = rota == null ? "desconhecido" : (rota.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ? "Bluetooth do relógio" : "celular");
            while (lidos < dados.length) {
                int n = ar.read(dados, lidos, Math.min(1024, dados.length - lidos));
                if (n <= 0) break;
                lidos += n;
            }
            ar.stop();
            ar.release();
            for (int i = 0; i < lidos; i++) pico = Math.max(pico, Math.abs((int) dados[i]));
        } catch (SecurityException | IllegalStateException e) {
            linha("Gravação falhou: " + e.getMessage());
            runOnUiThread(this::fim);
            return;
        }
        linha("Microfone: " + mic + " · volume máximo " + Math.round(pico * 100f / 32767f) + "% (o app amplia)");
        short[] s = new short[lidos];
        System.arraycopy(dados, 0, s, 0, lidos);
        normalizar(s);
        status("Repetindo…");
        try {
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(scoLigado ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            AudioFormat af = new AudioFormat.Builder().setSampleRate(TAXA)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
            AudioTrack at = new AudioTrack.Builder().setAudioAttributes(aa).setAudioFormat(af)
                    .setBufferSizeInBytes(Math.max(lidos * 2, 4096)).setTransferMode(AudioTrack.MODE_STATIC).build();
            at.write(s, 0, lidos);
            AudioDeviceInfo sco = saidaSco();
            if (sco != null) at.setPreferredDevice(sco);
            at.play();
            Thread.sleep(lidos * 1000L / TAXA + 300);
            at.stop();
            at.release();
        } catch (Exception e) {
            linha("Não consegui tocar: " + e.getMessage());
        }
        runOnUiThread(this::fim);
    }

    // ---------- utilidades ----------

    private void status(String s) { runOnUiThread(() -> tStatus.setText(s)); }

    private void linha(String s) {
        runOnUiThread(() -> {
            CharSequence atual = tLog.getText();
            tLog.setText("• " + s + (atual.length() == 0 ? "" : "\n" + atual));
        });
    }

    @Override
    protected void onDestroy() {
        h.removeCallbacksAndMessages(null);
        pararPlayer();
        if (tts != null) tts.shutdown();
        if (receptorLigado) { try { unregisterReceiver(scoRx); } catch (RuntimeException ignored) {} }
        soltarAudio();
        if (headset != null) {
            BluetoothManager bm = getSystemService(BluetoothManager.class);
            if (bm != null && bm.getAdapter() != null) bm.getAdapter().closeProfileProxy(BluetoothProfile.HEADSET, headset);
        }
        super.onDestroy();
    }
}
