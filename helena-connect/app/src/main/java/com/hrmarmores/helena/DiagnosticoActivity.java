package com.hrmarmores.helena;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Diagnóstico de áudio e Bluetooth: tudo lido do Android na hora (nada de "conectado" inventado)
 * e um teste separado para cada parte: microfone do relógio, alto-falante do relógio e conexão com a Helena.
 */
public class DiagnosticoActivity extends Tela implements HelenaMotor.Ouvinte {

    private HelenaMotor motor;
    private BluetoothEstado bt;
    private BluetoothEstado.Foto foto;
    private TextView tMic, tFalante, tHelena;
    private String rMic = "", rFalante = "", rHelena = ""; // resultados sobrevivem quando a tela se atualiza
    private final StringBuilder resumo = new StringBuilder();

    @Override String titulo() { return "Diagnóstico"; }

    @Override
    protected void onCreate(android.os.Bundle b) {
        super.onCreate(b);
        motor = new HelenaMotor(this, this);
        bt = new BluetoothEstado(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        bt.acompanhar(f -> { foto = f; recarregar(); });
    }

    @Override
    protected void onPause() {
        super.onPause();
        bt.parar();
    }

    @Override
    protected void onDestroy() {
        motor.liberar();
        HelenaMotor.devolverSom(this);
        super.onDestroy();
    }

    private boolean tem(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    private void linha(LinearLayout c, boolean ok, String titulo, String detalhe) {
        c.addView(Ui.checagem(this, ok, titulo, detalhe, null, null));
        resumo.append(ok ? "OK  " : "!!  ").append(titulo).append(detalhe == null || detalhe.isEmpty() ? "" : " — " + detalhe).append('\n');
    }

    @Override
    void montar() {
        resumo.setLength(0);
        resumo.append("Helena ").append(Atualizador.nomeVersao(this)).append(" · Android ").append(Build.VERSION.RELEASE)
                .append(" · ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append('\n');
        BluetoothEstado.Foto f = foto != null ? foto : bt.foto();

        // ---- Bluetooth
        LinearLayout c1 = Ui.cartao(this, "Bluetooth e relógio");
        linha(c1, f.bluetoothLigado, f.bluetoothLigado ? "Bluetooth ligado" : "Bluetooth desligado", null);
        linha(c1, f.permissao, "Permissão de Bluetooth", f.permissao ? null : "Ajustes → Permissões");
        String rel = f.relogio();
        linha(c1, rel != null, rel != null ? "Relógio conectado para chamadas: " + rel : "Nenhum relógio conectado para chamadas",
                rel != null ? "É por aqui que a Helena usa o microfone e o alto-falante do relógio."
                        : "No Bluetooth do celular, toque na ⚙ do relógio e ligue \"Chamadas\".");
        boolean midiaRel = f.midiaNoRelogio();
        linha(c1, !midiaRel, midiaRel ? "Músicas e vídeos estão indo para o relógio" : "Músicas e vídeos ficam no celular",
                midiaRel ? "Desligue \"Áudio de mídia\" do relógio no Bluetooth (deixe \"Chamadas\" ligado)."
                        : (f.midia.isEmpty() ? "Nenhum aparelho de mídia Bluetooth conectado." : "Mídia em: " + String.join(", ", f.midia)));
        if (midiaRel) c1.addView(Ui.botao(this, "Abrir Bluetooth para corrigir", true, v -> startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS))));
        linha(c1, f.bateria >= 0, f.bateria >= 0 ? "Bateria do relógio: " + f.bateria + "%" : "Bateria do relógio: não informada",
                f.bateria >= 0 ? "Informada pelo próprio relógio." : "Este relógio não manda a bateria para o celular (só aparece no app dele).");
        conteudo.addView(c1);

        // ---- Áudio agora
        LinearLayout c2 = Ui.cartao(this, "Áudio do celular agora");
        AudioManager am = getSystemService(AudioManager.class);
        int modo = am.getMode();
        String nomeModo = modo == AudioManager.MODE_NORMAL ? "normal" : modo == AudioManager.MODE_IN_CALL ? "em ligação"
                : modo == AudioManager.MODE_IN_COMMUNICATION ? "modo chamada (de app)" : modo == AudioManager.MODE_RINGTONE ? "tocando" : "modo " + modo;
        boolean normal = modo == AudioManager.MODE_NORMAL || modo == AudioManager.MODE_IN_CALL || motor.ocupado();
        linha(c2, normal, "Modo do áudio: " + nomeModo, normal ? null : "Ficou preso em modo chamada — use \"Devolver o som ao celular\".");
        String com = "—";
        if (Build.VERSION.SDK_INT >= 31) { AudioDeviceInfo d = am.getCommunicationDevice(); if (d != null) com = HelenaMotor.tipoSaida(d.getType()); }
        linha(c2, true, "Saída de chamadas: " + com, null);
        linha(c2, true, am.isMusicActive() ? "Tem música/vídeo tocando agora" : "Nenhuma música tocando agora",
                Config.pausarMusica(this) ? "Durante a conversa a música pausa e volta sozinha no fim." : "Pausar música durante a conversa: desligado.");
        StringBuilder sai = new StringBuilder();
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            String n = HelenaMotor.tipoSaida(d.getType());
            if (sai.indexOf(n) < 0) sai.append(sai.length() == 0 ? "" : ", ").append(n);
        }
        linha(c2, true, "Saídas disponíveis", sai.toString());
        c2.addView(Ui.botao(this, "Devolver o som ao celular", false, v -> { HelenaMotor.devolverSom(this); toast("Som devolvido ao celular"); recarregar(); }));
        conteudo.addView(c2);

        // ---- Helena e app
        LinearLayout c3 = Ui.cartao(this, "Helena e app");
        linha(c3, Config.ligada(this), Config.ligada(this) ? "Ligado à Helena" : "Não ligado à Helena", Config.ligada(this) ? Config.base(this).replace("https://", "") : "Ajustes → Colar o link");
        boolean assist = false;
        if (Build.VERSION.SDK_INT >= 29) { RoleManager rm = getSystemService(RoleManager.class); assist = rm != null && rm.isRoleHeld(RoleManager.ROLE_ASSISTANT); }
        linha(c3, assist, assist ? "Helena é o assistente do celular" : "O assistente do celular é outro", assist ? "O botão de voz do relógio chama a Helena." : "Ajustes → item 2");
        linha(c3, tem(Manifest.permission.RECORD_AUDIO), "Permissão do microfone", null);
        PowerManager pm = getSystemService(PowerManager.class);
        boolean bat = pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        linha(c3, bat, bat ? "Bateria sem restrições" : "Bateria com restrição", bat ? null : "O celular pode fechar a Helena com a tela apagada.");
        if (Config.palavraChave(this))
            linha(c3, EscutaService.rodando, EscutaService.rodando ? "Escuta \"Helena\" rodando (" + EscutaService.estado + ")" : "Escuta \"Helena\" ligada mas parada",
                    (EscutaService.modeloPronto(this) ? "Escuta offline instalada." : "Escuta offline ainda não baixada.")
                    + (EscutaService.erro(this).isEmpty() ? "" : " Último erro: " + EscutaService.erro(this)));
        else linha(c3, true, "Escuta \"Helena\" desligada", "Liga no topo da conversa.");
        if (Config.palavraChave(this)) {
            tEscuta = Ui.texto(this, "", 13, Ui.TEXTO, false);
            tEscuta.setPadding(Ui.dp(this, 28), Ui.dp(this, 6), 0, 0);
            c3.addView(tEscuta);
            conteudo.removeCallbacks(aoVivo);
            conteudo.post(aoVivo);
        }
        conteudo.addView(c3);

        // ---- Testes separados
        LinearLayout c4 = Ui.cartao(this, "Testar cada parte");
        c4.addView(Ui.texto(this, "Cada teste usa o aparelho de verdade e mostra o resultado real.", 13, Ui.CINZA, false));
        c4.addView(Ui.botao(this, "1. Microfone do relógio (grava 3 s e repete)", false, v -> { mostrar(1, "Fale perto do relógio…"); motor.testeMicrofone(); }));
        tMic = Ui.texto(this, rMic, 13, Ui.TEXTO, false); c4.addView(tMic);
        c4.addView(Ui.botao(this, "2. Alto-falante do relógio (toca um tom)", false, v -> { mostrar(2, "Escute o relógio…"); motor.testeAltoFalante(); }));
        tFalante = Ui.texto(this, rFalante, 13, Ui.TEXTO, false); c4.addView(tFalante);
        c4.addView(Ui.botao(this, "3. Conexão com a Helena", false, v -> testarHelena()));
        tHelena = Ui.texto(this, rHelena, 13, Ui.TEXTO, false); c4.addView(tHelena);
        conteudo.addView(c4);

        conteudo.addView(Ui.botao(this, "Copiar diagnóstico (para mandar ao suporte)", true, v -> {
            ClipboardManager cm = getSystemService(ClipboardManager.class);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Diagnóstico Helena", resumo + "\n--- registro ---\n" + Registro.ler(this)));
            toast("Diagnóstico copiado");
        }));
    }

    private TextView tEscuta;

    /** A escuta ao vivo: volume que está chegando e a última palavra que ela reconheceu. */
    private final Runnable aoVivo = new Runnable() {
        @Override public void run() {
            if (tEscuta == null) return;
            long seg = (System.currentTimeMillis() - EscutaService.ouviuQuando) / 1000;
            tEscuta.setText("Ao vivo: volume " + Math.round(EscutaService.nivel * 100) + "%"
                    + (EscutaService.pausado ? " · em pausa (microfone em uso pelo app)" : "")
                    + (EscutaService.silencioTotal ? " · ⚠️ microfone entregando silêncio total" : "")
                    + "\nÚltima palavra reconhecida: " + (EscutaService.ouviu.isEmpty() ? "nenhuma ainda" : "\"" + EscutaService.ouviu + "\" há " + seg + " s")
                    + "\nFale \"Helena\" e veja se aparece aqui.");
            conteudo.postDelayed(this, 500);
        }
    };

    @Override
    protected void onStop() {
        super.onStop();
        conteudo.removeCallbacks(aoVivo);
    }

    private void mostrar(int qual, String t) {
        runOnUiThread(() -> {
            if (qual == 1) { rMic = t; if (tMic != null) tMic.setText(t); }
            else if (qual == 2) { rFalante = t; if (tFalante != null) tFalante.setText(t); }
            else { rHelena = t; if (tHelena != null) tHelena.setText(t); }
        });
    }

    private void testarHelena() {
        if (!Config.ligada(this)) { mostrar(3, "⚠️ Falta ligar o app à Helena (Ajustes → item 1)."); return; }
        mostrar(3, "Testando…");
        new Thread(() -> {
            String r;
            long t = System.currentTimeMillis();
            try {
                HttpURLConnection con = (HttpURLConnection) new URL(Config.pagina(this)).openConnection();
                con.setConnectTimeout(10000);
                con.setReadTimeout(15000);
                int st = con.getResponseCode();
                con.disconnect();
                long ms = System.currentTimeMillis() - t;
                r = st == 200 ? "✅ A Helena respondeu em " + ms + " ms." : st == 403 ? "⚠️ Link vencido: peça um novo e cole em Ajustes." : "⚠️ A Helena respondeu com erro " + st + ".";
            } catch (Exception e) { r = "⚠️ Sem conexão: " + e.getMessage(); }
            final String fr = r;
            Registro.add(this, "Teste da conexão: " + fr);
            mostrar(3, fr);
        }).start();
    }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

    // motor → resultados dos testes
    @Override public void fase(int f, String texto) {}
    @Override public void log(String s) { Registro.add(this, s); }
    @Override public void pergunta(String t) {}
    @Override public void resposta(String t) {}
    @Override public void aviso(String t) { mostrar(t.startsWith("Alto-falante") ? 2 : 1, t); }
}
