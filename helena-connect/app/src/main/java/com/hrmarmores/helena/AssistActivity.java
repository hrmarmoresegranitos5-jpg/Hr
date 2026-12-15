package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothHeadset;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Tela de teste da Helena Connect.
 * 1) registra por qual caminho foi aberta (assistente, VOICE_COMMAND, Bluetooth mãos-livres...)
 * 2) abre o áudio do relógio pelo Bluetooth (microfone + alto-falante)
 * 3) ouve a fala em português e responde em voz, de preferência no relógio.
 */
public class AssistActivity extends Activity {

    static final String EXTRA_ORIGEM = "helena_origem";
    private static final int PEDIDO_PERMISSAO = 7;

    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView tStatus, tOuvi, tLog;
    private AudioManager am;
    private TextToSpeech tts;
    private boolean ttsOk;
    private SpeechRecognizer rec;
    private BluetoothHeadset headset;
    private BluetoothDevice relogio;
    private boolean scoLigado, receptorLigado, ocupado, escutando;
    private List<ComponentName> reconhecedores;
    private Runnable aguardandoSco;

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
        col.addView(Ui.texto(this, "Helena Connect · teste de compatibilidade", 13, Ui.CINZA, false));
        tStatus = Ui.texto(this, "Preparando…", 20, Ui.OURO, true);
        col.addView(tStatus);
        tOuvi = Ui.texto(this, "", 22, Ui.TEXTO, false);
        col.addView(tOuvi);
        col.addView(Ui.botao(this, "🎤  Falar de novo", true, v -> iniciar()));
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
            else linha("Voz do celular (TTS) indisponível");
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
        Bundle ex = i.getExtras();
        if (ex != null && !ex.isEmpty()) {
            StringBuilder s = new StringBuilder();
            for (String k : ex.keySet()) if (!EXTRA_ORIGEM.equals(k)) s.append(k).append(' ');
            if (s.length() > 0) linha("Extras: " + s.toString().trim());
        }
    }

    private static String descreverOrigem(Intent i) {
        if (i.hasExtra(EXTRA_ORIGEM)) return i.getStringExtra(EXTRA_ORIGEM);
        String a = i.getAction();
        if (a == null) return "toque no app";
        switch (a) {
            case Intent.ACTION_ASSIST: return "botão de assistente (ASSIST)";
            case Intent.ACTION_VOICE_COMMAND: return "comando de voz (VOICE_COMMAND) — típico do Bluetooth";
            case RecognizerIntent.ACTION_VOICE_SEARCH_HANDS_FREE: return "mãos-livres (VOICE_SEARCH_HANDS_FREE) — fone/relógio Bluetooth";
            case Intent.ACTION_SEARCH_LONG_PRESS: return "toque longo de busca (SEARCH_LONG_PRESS)";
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
        ocupado = true;
        tOuvi.setText("");
        status("Conectando ao relógio…");
        conectarRelogio(this::ouvir);
    }

    /** Abre o áudio de voz (SCO) do relógio/fone Bluetooth; se não der, segue com o microfone do celular. */
    private void conectarRelogio(Runnable depois) {
        Runnable umaVez = new Runnable() {
            boolean feito;
            @Override public void run() { if (!feito) { feito = true; depois.run(); } }
        };
        BluetoothManager bm = getSystemService(BluetoothManager.class);
        BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
        if (ad == null || !ad.isEnabled()) { linha("Bluetooth desligado — usando o microfone do celular"); umaVez.run(); return; }
        if (!podeBluetooth()) { linha("Sem permissão de Bluetooth — usando o microfone do celular"); umaVez.run(); return; }
        if (headset != null) { pedirSco(umaVez); return; }
        ad.getProfileProxy(this, new BluetoothProfile.ServiceListener() {
            @Override public void onServiceConnected(int perfil, BluetoothProfile proxy) {
                headset = (BluetoothHeadset) proxy;
                pedirSco(umaVez);
            }
            @Override public void onServiceDisconnected(int perfil) { headset = null; }
        }, BluetoothProfile.HEADSET);
        h.postDelayed(() -> { if (headset == null) { linha("Perfil de fone Bluetooth não respondeu"); umaVez.run(); } }, 2500);
    }

    private void pedirSco(Runnable depois) {
        List<BluetoothDevice> ds;
        try { ds = headset.getConnectedDevices(); } catch (SecurityException e) { ds = new ArrayList<>(); }
        if (ds.isEmpty()) { linha("Nenhum relógio/fone conectado como chamada (HFP) — microfone do celular"); depois.run(); return; }
        relogio = ds.get(0);
        linha("Dispositivo de voz: " + nome(relogio));
        try {
            if (headset.isAudioConnected(relogio)) {
                scoLigado = true;
                linha("Áudio do relógio já estava aberto");
                rotearComunicacao();
                depois.run();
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
        linha("Abrir áudio de voz do relógio: " + (ok ? "pedido aceito" : "recusado, tentando modo chamada"));
        if (!ok) {
            am.setMode(AudioManager.MODE_IN_COMMUNICATION);
            am.startBluetoothSco();
        }
        h.postDelayed(() -> {
            if (aguardandoSco != null) {
                linha("Áudio do relógio não abriu em 4 s — usando o microfone do celular");
                Runnable r = aguardandoSco; aguardandoSco = null; r.run();
            }
        }, 4000);
    }

    private final BroadcastReceiver scoRx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1);
            if (st == BluetoothHeadset.STATE_AUDIO_CONNECTED) {
                scoLigado = true;
                linha("✅ Áudio do relógio conectado (microfone e alto-falante)");
                Registro.add(AssistActivity.this, "Áudio do relógio conectado");
                rotearComunicacao();
                if (aguardandoSco != null) { Runnable r = aguardandoSco; aguardandoSco = null; h.postDelayed(r, 900); }
            } else if (st == BluetoothHeadset.STATE_AUDIO_DISCONNECTED) {
                if (scoLigado) linha("Áudio do relógio fechado");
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
        try { String n = d.getName(); return n == null ? d.getAddress() : n; }
        catch (SecurityException e) { return "Bluetooth"; }
    }

    // ---------- reconhecimento de voz ----------

    /** Reconhecedores de voz do celular, do mais confiável ao menos (o app Google primeiro). */
    private List<ComponentName> listarReconhecedores() {
        List<ResolveInfo> l = getPackageManager().queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0);
        String[] ordem = {"com.google.android.googlequicksearchbox", "com.google.android.tts", "com.google.android.as"};
        List<ComponentName> todos = new ArrayList<>(), saida = new ArrayList<>();
        for (ResolveInfo r : l) {
            if (r.serviceInfo == null || getPackageName().equals(r.serviceInfo.packageName)) continue;
            todos.add(new ComponentName(r.serviceInfo.packageName, r.serviceInfo.name));
        }
        for (String pk : ordem) for (ComponentName c : todos) if (c.getPackageName().equals(pk)) saida.add(c);
        for (ComponentName c : todos) if (!saida.contains(c)) saida.add(c);
        StringBuilder s = new StringBuilder();
        for (ComponentName c : saida) s.append(s.length() == 0 ? "" : ", ").append(c.getPackageName());
        linha("Reconhecedores no celular: " + (s.length() == 0 ? "nenhum" : s));
        return saida;
    }

    private void ouvir() { ouvir(0); }

    private void ouvir(final int indice) {
        runOnUiThread(() -> {
            if (indice == 0 || reconhecedores == null) reconhecedores = listarReconhecedores();
            if (indice >= reconhecedores.size()) {
                linha("Nenhum reconhecedor conseguiu ouvir (instale/atualize o app Google)");
                falar("Não consegui usar o reconhecedor de voz do celular.");
                return;
            }
            ComponentName c = reconhecedores.get(indice);
            linha("Usando reconhecedor: " + c.getPackageName());
            if (rec != null) rec.destroy();
            rec = SpeechRecognizer.createSpeechRecognizer(this, c);
            rec.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle p) { status("Pode falar…"); }
                @Override public void onBeginningOfSpeech() { status("Ouvindo…"); }
                @Override public void onRmsChanged(float v) {}
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() { status("Entendendo…"); }
                @Override public void onError(int e) {
                    if (!escutando) return;
                    escutando = false;
                    String t = erroTexto(e);
                    boolean trocar = e == SpeechRecognizer.ERROR_CLIENT || e == SpeechRecognizer.ERROR_SERVER
                            || e == 11 || e == 12 || e == 13 || e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS;
                    if (trocar && indice + 1 < reconhecedores.size()) {
                        linha("Reconhecedor falhou (" + t + "), tentando o próximo");
                        ouvir(indice + 1);
                        return;
                    }
                    linha("Reconhecimento falhou: " + t);
                    Registro.add(AssistActivity.this, "Erro ao ouvir: " + t);
                    falar("Não consegui entender. Toque em falar de novo.");
                }
                @Override public void onResults(Bundle b) {
                    if (!escutando) return;
                    escutando = false;
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String t = r != null && !r.isEmpty() ? r.get(0) : "";
                    tOuvi.setText(t.isEmpty() ? "" : "“" + t + "”");
                    Registro.add(AssistActivity.this, "Ouviu: " + t + (scoLigado ? " (mic do relógio)" : " (mic do celular)"));
                    responder(t);
                }
                @Override public void onPartialResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (r != null && !r.isEmpty()) tOuvi.setText(r.get(0) + "…");
                }
                @Override public void onEvent(int t, Bundle p) {}
            });
            Intent ri = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            ri.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            ri.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
            ri.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            ri.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            status("Ouvindo…");
            escutando = true;
            rec.startListening(ri);
        });
    }

    private static String erroTexto(int e) {
        switch (e) {
            case SpeechRecognizer.ERROR_NO_MATCH: return "não entendi as palavras";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "ninguém falou";
            case SpeechRecognizer.ERROR_AUDIO: return "erro no áudio do microfone";
            case SpeechRecognizer.ERROR_NETWORK: case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: return "sem internet";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "sem permissão";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: return "reconhecedor ocupado";
            case SpeechRecognizer.ERROR_CLIENT: return "erro do cliente";
            case SpeechRecognizer.ERROR_SERVER: return "erro do serviço";
            case 11: return "serviço de voz desconectou (11)";
            case 12: return "português não suportado neste reconhecedor (12)";
            case 13: return "pacote de português não baixado (13)";
            default: return "código " + e;
        }
    }

    // ---------- resposta (será trocada pela inteligência da Helena) ----------

    private void responder(String t) {
        String r = t.isEmpty()
                ? "Não ouvi nada. Toque em falar de novo."
                : "Ouvi você dizer: " + t + ". A Helena Connect está funcionando.";
        falar(r);
    }

    private void falar(String s) {
        escutando = false;
        if (rec != null) { try { rec.cancel(); } catch (RuntimeException ignored) {} }
        status("Falando…");
        if (!ttsOk) { linha("Sem voz (TTS) para responder"); fim(); return; }
        AudioAttributes aa = new AudioAttributes.Builder()
                .setUsage(scoLigado ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_ASSISTANT)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();
        tts.setAudioAttributes(aa);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) { runOnUiThread(() -> fim()); }
            @Override public void onError(String id) { runOnUiThread(() -> fim()); }
        });
        linha("Respondendo " + (scoLigado ? "no alto-falante do relógio" : "no celular"));
        tts.speak(s, TextToSpeech.QUEUE_FLUSH, null, "r" + System.currentTimeMillis());
    }

    private void fim() {
        ocupado = false;
        status("Pronta. Toque em 🎤 para falar de novo.");
        soltarAudio();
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

    // ---------- teste de eco (prova que o microfone do relógio capta) ----------

    private void testeEco() {
        if (ocupado) return;
        if (!temPermissoes()) { pedirPermissoes(); return; }
        ocupado = true;
        status("Conectando para o teste…");
        conectarRelogio(() -> new Thread(this::gravarEco).start());
    }

    private void gravarEco() {
        final int taxa = 16000, seg = 3;
        short[] dados = new short[taxa * seg];
        int pico = 0, lidos = 0;
        try {
            int min = AudioRecord.getMinBufferSize(taxa, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            int fonte = scoLigado ? MediaRecorder.AudioSource.VOICE_COMMUNICATION : MediaRecorder.AudioSource.MIC;
            AudioRecord ar = new AudioRecord(fonte, taxa, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, taxa));
            if (scoLigado) {
                for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_INPUTS))
                    if (d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO) { ar.setPreferredDevice(d); break; }
            }
            runOnUiThread(() -> status("Fale agora (3 s)…"));
            ar.startRecording();
            AudioDeviceInfo rota = ar.getRoutedDevice();
            final String mic = rota == null ? "desconhecido" : (rota.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ? "Bluetooth do relógio" : "tipo " + rota.getType() + " (" + rota.getProductName() + ")");
            runOnUiThread(() -> linha("Microfone em uso: " + mic));
            while (lidos < dados.length) {
                int n = ar.read(dados, lidos, Math.min(1024, dados.length - lidos));
                if (n <= 0) break;
                lidos += n;
            }
            ar.stop();
            ar.release();
            for (int i = 0; i < lidos; i++) pico = Math.max(pico, Math.abs((int) dados[i]));
        } catch (SecurityException | IllegalStateException e) {
            final String m = e.getMessage();
            runOnUiThread(() -> { linha("Gravação falhou: " + m); fim(); });
            return;
        }
        final int pct = Math.round(pico * 100f / 32767f);
        if (pico > 0 && pico < 16000) {
            float g = Math.min(10f, 16000f / pico);
            for (int i = 0; i < lidos; i++) dados[i] = (short) Math.max(-32768, Math.min(32767, Math.round(dados[i] * g)));
        }
        final boolean doRelogio = scoLigado;
        runOnUiThread(() -> {
            linha("Gravei " + (doRelogio ? "do relógio" : "do celular") + ". Volume máximo: " + pct + "%" + (pct < 3 ? " (quase silêncio)" : ""));
            Registro.add(this, "Teste de microfone " + (doRelogio ? "do relógio" : "do celular") + ": " + pct + "%");
            status("Repetindo o que gravei…");
        });
        try {
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(doRelogio ? AudioAttributes.USAGE_VOICE_COMMUNICATION : AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            AudioFormat af = new AudioFormat.Builder().setSampleRate(taxa)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
            AudioTrack at = new AudioTrack.Builder().setAudioAttributes(aa).setAudioFormat(af)
                    .setBufferSizeInBytes(Math.max(lidos * 2, 4096)).setTransferMode(AudioTrack.MODE_STATIC).build();
            at.write(dados, 0, lidos);
            at.play();
            Thread.sleep(lidos * 1000L / taxa + 300);
            at.stop();
            at.release();
        } catch (Exception e) {
            final String m = e.getMessage();
            runOnUiThread(() -> linha("Não consegui tocar: " + m));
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
        if (rec != null) rec.destroy();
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
