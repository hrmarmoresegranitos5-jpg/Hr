package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Tela principal da Helena: conversa (voz e texto), atalhos e estado do relógio.
 * É a mesma tela que abre quando você aperta o botão de voz do relógio.
 */
public class ConversaActivity extends Activity implements HelenaMotor.Ouvinte {

    static final String EXTRA_OUVIR = "helena_ouvir", EXTRA_ORIGEM = "helena_origem", EXTRA_PERGUNTA = "helena_pergunta";
    private static final Pattern FONE = Pattern.compile("(?:\\+?55\\s?)?\\(?\\d{2}\\)?\\s?9?\\s?\\d{4}[-\\s]?\\d{4}");
    private static final Pattern LINK = Pattern.compile("https?://\\S+");
    private LinearLayout chips;

    private HelenaMotor motor;
    private LinearLayout lista;
    private ScrollView rolagem;
    private TextView tFase, bEscuta, cRelogio, cHelena, cAviso;
    private OrbeView orbe;
    private BluetoothEstado bt;
    private BluetoothEstado.Foto ultimaFoto;
    private EditText entrada;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        Ui.tema(this);
        montarTela();
        bt = new BluetoothEstado(this);
        motor = new HelenaMotor(this, this);
        renderizar();
        atalhosDoIcone();
        pedirPermissoesNaPrimeiraVez();
        tratarIntent(getIntent());
    }

    // ---------------------------------------------------------------- tela

    private TextView iconeTopo(String txt, String desc, View.OnClickListener ao) {
        TextView t = Ui.texto(this, txt, 20, Ui.TEXTO, false);
        t.setGravity(Gravity.CENTER);
        t.setContentDescription(desc);
        t.setBackground(Ui.fundo(Ui.CARTAO, Ui.dp(this, 14), Ui.BORDA));
        t.setOnClickListener(ao);
        Ui.toque(t);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(Ui.dp(this, 44), Ui.dp(this, 44));
        lp.leftMargin = Ui.dp(this, 8);
        t.setLayoutParams(lp);
        return t;
    }

    private TextView chipEstado() {
        TextView t = Ui.texto(this, "", 13, Ui.TEXTO, false);
        t.setPadding(Ui.dp(this, 12), Ui.dp(this, 8), Ui.dp(this, 12), Ui.dp(this, 8));
        t.setMinHeight(Ui.dp(this, 36));
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setBackground(Ui.fundo(Ui.CARTAO, Ui.dp(this, 18), Ui.BORDA));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.rightMargin = Ui.dp(this, 8);
        t.setLayoutParams(lp);
        Ui.toque(t);
        return t;
    }

    private void montarTela() {
        int p = Ui.dp(this, 14);
        LinearLayout raiz = Ui.coluna(this);
        raiz.setBackgroundColor(Ui.FUNDO);
        raiz.setFitsSystemWindows(true);

        // ---- topo: marca + atalhos (histórico, central, ajustes)
        LinearLayout topo = Ui.linha(this);
        topo.setPadding(p, Ui.dp(this, 10), p, Ui.dp(this, 6));
        TextView marca = Ui.texto(this, "H", 20, Ui.escuro ? 0xFF16110A : 0xFFFFFFFF, true);
        marca.setGravity(Gravity.CENTER);
        marca.setBackground(Ui.fundo(Ui.OURO, Ui.dp(this, 20), 0));
        marca.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        topo.addView(marca, new LinearLayout.LayoutParams(Ui.dp(this, 40), Ui.dp(this, 40)));
        LinearLayout titulos = Ui.coluna(this);
        titulos.setPadding(Ui.dp(this, 10), 0, 0, 0);
        titulos.addView(Ui.texto(this, "Helena", 22, Ui.TEXTO, true));
        titulos.addView(Ui.texto(this, "HR Mármores e Granitos", 12, Ui.CINZA, false));
        topo.addView(titulos, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        topo.addView(iconeTopo("🕘", "Histórico de conversas", v -> startActivity(new Intent(this, HistoricoActivity.class))));
        topo.addView(iconeTopo("🔔", "Central de avisos", v -> startActivity(new Intent(this, CentralActivity.class))));
        topo.addView(iconeTopo("⚙", "Ajustes", v -> startActivity(new Intent(this, AjustesActivity.class))));
        raiz.addView(topo);

        // ---- painel de conexão (tudo lido do Android / da Helena, nada fixo)
        HorizontalScrollView hsEstado = new HorizontalScrollView(this);
        hsEstado.setHorizontalScrollBarEnabled(false);
        LinearLayout estado = Ui.linha(this);
        estado.setPadding(p, Ui.dp(this, 2), p, Ui.dp(this, 8));
        cRelogio = chipEstado();
        cRelogio.setOnClickListener(v -> startActivity(new Intent(this, DiagnosticoActivity.class)));
        cHelena = chipEstado();
        cHelena.setOnClickListener(v -> { if (Config.ligada(this)) testarHelena(); else startActivity(new Intent(this, AjustesActivity.class)); });
        bEscuta = chipEstado();
        bEscuta.setOnClickListener(v -> alternarEscuta());
        cAviso = chipEstado();
        cAviso.setVisibility(View.GONE);
        cAviso.setOnClickListener(v -> startActivity(new Intent(this, DiagnosticoActivity.class)));
        estado.addView(cRelogio);
        estado.addView(cHelena);
        estado.addView(bEscuta);
        estado.addView(cAviso);
        hsEstado.addView(estado);
        raiz.addView(hsEstado);

        // ---- conversa
        rolagem = new ScrollView(this);
        rolagem.setFillViewport(true);
        lista = Ui.coluna(this);
        lista.setPadding(p, 0, p, Ui.dp(this, 10));
        rolagem.addView(lista);
        raiz.addView(rolagem, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));

        // ---- atalhos
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = Ui.linha(this);
        chips.setPadding(p, Ui.dp(this, 4), p, Ui.dp(this, 6));
        montarAtalhos();
        hs.addView(chips);
        raiz.addView(hs);

        // ---- digitar
        LinearLayout barra = Ui.linha(this);
        barra.setPadding(p, 0, p, Ui.dp(this, 4));
        entrada = new EditText(this);
        entrada.setHint("Escreva para a Helena…");
        entrada.setHintTextColor(Ui.CINZA);
        entrada.setTextColor(Ui.TEXTO);
        entrada.setTextSize(16);
        entrada.setMaxLines(4);
        entrada.setImeOptions(EditorInfo.IME_ACTION_SEND);
        entrada.setRawInputType(EditorInfo.TYPE_CLASS_TEXT | EditorInfo.TYPE_TEXT_FLAG_CAP_SENTENCES);
        entrada.setPadding(Ui.dp(this, 16), Ui.dp(this, 10), Ui.dp(this, 16), Ui.dp(this, 10));
        entrada.setBackground(Ui.fundo(Ui.CARTAO, Ui.dp(this, 24), Ui.BORDA));
        entrada.setOnEditorActionListener((v, acao, ev) -> {
            if (acao == EditorInfo.IME_ACTION_SEND || (ev != null && ev.getKeyCode() == KeyEvent.KEYCODE_ENTER)) { enviarTexto(); return true; }
            return false;
        });
        barra.addView(entrada, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        TextView bEnviar = Ui.texto(this, "➤", 20, Ui.OURO, false);
        bEnviar.setGravity(Gravity.CENTER);
        bEnviar.setContentDescription("Enviar");
        bEnviar.setBackground(Ui.fundo(Ui.CARTAO, Ui.dp(this, 24), Ui.BORDA));
        bEnviar.setOnClickListener(v -> enviarTexto());
        Ui.toque(bEnviar);
        LinearLayout.LayoutParams lpE = new LinearLayout.LayoutParams(Ui.dp(this, 48), Ui.dp(this, 48));
        lpE.leftMargin = Ui.dp(this, 8);
        barra.addView(bEnviar, lpE);
        raiz.addView(barra);

        // ---- orbe (botão grande de falar, perto do dedo) + estado
        tFase = Ui.texto(this, "", 14, Ui.CINZA, true);
        tFase.setGravity(Gravity.CENTER);
        raiz.addView(tFase, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        orbe = new OrbeView(this);
        orbe.semMovimento(Ui.semMovimento(this));
        orbe.setOnClickListener(v -> { if (motor.ocupado()) motor.parar(); else motor.ouvir(false); });
        LinearLayout.LayoutParams lpO = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, Ui.dp(this, 120));
        lpO.bottomMargin = Ui.dp(this, 6);
        raiz.addView(orbe, lpO);

        setContentView(raiz);
        fase(HelenaMotor.PARADA, "");
    }

    private void renderizar() {
        lista.removeAllViews();
        List<Conversa.Msg> msgs = Conversa.ler(this);
        if (msgs.isEmpty() || !Config.ligada(this)) lista.addView(boasVindas());
        for (Conversa.Msg m : msgs) lista.addView(viewMensagem(m));
        rolarParaFim();
    }

    /** Balão + botões de ação (ligar, WhatsApp, abrir link, copiar, compartilhar). */
    private View viewMensagem(Conversa.Msg m) {
        if (!Conversa.ELA.equals(m.quem)) return Ui.balao(this, m);
        LinearLayout bloco = Ui.coluna(this);
        bloco.addView(Ui.balao(this, m));
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout acoes = Ui.linha(this);
        acoes.setPadding(0, Ui.dp(this, 6), 0, 0);
        Matcher f = FONE.matcher(m.texto);
        int n = 0;
        while (f.find() && n++ < 2) {
            String num = f.group().replaceAll("\\D", "");
            String ver = f.group().trim();
            acoes.addView(Ui.chip(this, "📞 " + ver, v -> ComandosLocais.abrir(this, new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + num)))));
            String wa = num.startsWith("55") ? num : "55" + num;
            acoes.addView(Ui.chip(this, "💬 WhatsApp", v -> ComandosLocais.abrir(this, new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + wa)))));
        }
        Matcher l = LINK.matcher(m.texto);
        n = 0;
        while (l.find() && n++ < 2) {
            String url = l.group().replaceAll("[)\\].,]+$", "");
            boolean pdf = url.toLowerCase().contains("pdf");
            acoes.addView(Ui.chip(this, pdf ? "📄 Abrir PDF" : "🔗 Abrir link", v -> ComandosLocais.abrir(this, new Intent(Intent.ACTION_VIEW, Uri.parse(url)))));
        }
        acoes.addView(Ui.chip(this, "🔊 Ouvir", v -> motor.repetirUltima()));
        acoes.addView(Ui.chip(this, "📋 Copiar", v -> copiar(m.texto)));
        acoes.addView(Ui.chip(this, "↗ Compartilhar", v -> compartilhar(m.texto)));
        hs.addView(acoes);
        bloco.addView(hs);
        return bloco;
    }

    private void copiar(String t) {
        ClipboardManager cm = getSystemService(ClipboardManager.class);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Helena", t));
        Toast.makeText(this, "Copiado", Toast.LENGTH_SHORT).show();
    }

    private void compartilhar(String t) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
        startActivity(Intent.createChooser(i, "Enviar para…"));
    }

    // ---------------------------------------------------------------- atalhos editáveis

    private void montarAtalhos() {
        chips.removeAllViews();
        for (String s : Config.atalhos(this)) {
            TextView c = Ui.chip(this, s, v -> perguntar(s));
            c.setOnLongClickListener(v -> { removerAtalho(s); return true; });
            chips.addView(c);
        }
        TextView mais = Ui.chip(this, "＋ atalho", v -> novoAtalho());
        mais.setTextColor(Ui.OURO);
        mais.setContentDescription("Criar atalho");
        chips.addView(mais);
    }

    private void novoAtalho() {
        EditText e = new EditText(this);
        e.setHint("Ex.: Quanto tá o m² do preto São Gabriel?");
        e.setText(entrada.getText());
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Novo atalho")
                .setMessage("Um toque no atalho manda esta pergunta para a Helena. Para apagar, segure o atalho.")
                .setView(e)
                .setPositiveButton("Salvar", (d, w) -> {
                    String t = e.getText().toString().trim();
                    if (t.isEmpty()) return;
                    List<String> l = Config.atalhos(this);
                    l.add(0, t);
                    Config.atalhos(this, l);
                    montarAtalhos();
                })
                .setNegativeButton("Cancelar", null)
                .show();
    }

    private void removerAtalho(String s) {
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Apagar atalho?")
                .setMessage(s)
                .setPositiveButton("Apagar", (d, w) -> {
                    List<String> l = Config.atalhos(this);
                    l.remove(s);
                    Config.atalhos(this, l);
                    montarAtalhos();
                })
                .setNegativeButton("Cancelar", null)
                .show();
    }

    /** Atalhos ao segurar o ícone da Helena na tela inicial. */
    private void atalhosDoIcone() {
        try {
            ShortcutManager sm = getSystemService(ShortcutManager.class);
            if (sm == null) return;
            List<ShortcutInfo> l = new ArrayList<>();
            l.add(new ShortcutInfo.Builder(this, "falar").setShortLabel("Falar com a Helena")
                    .setIcon(Icon.createWithResource(this, R.drawable.ic_helena))
                    .setIntent(new Intent(this, ConversaActivity.class).setAction(Intent.ACTION_VIEW).putExtra(EXTRA_OUVIR, true)).build());
            l.add(new ShortcutInfo.Builder(this, "resumo").setShortLabel("Resumo do dia")
                    .setIcon(Icon.createWithResource(this, R.drawable.ic_helena))
                    .setIntent(new Intent(this, ConversaActivity.class).setAction(Intent.ACTION_VIEW).putExtra(EXTRA_PERGUNTA, "Resumo do dia")).build());
            l.add(new ShortcutInfo.Builder(this, "deve").setShortLabel("Quem me deve?")
                    .setIcon(Icon.createWithResource(this, R.drawable.ic_helena))
                    .setIntent(new Intent(this, ConversaActivity.class).setAction(Intent.ACTION_VIEW).putExtra(EXTRA_PERGUNTA, "Quem me deve?")).build());
            sm.setDynamicShortcuts(l);
        } catch (RuntimeException ignored) {}
    }

    private View boasVindas() {
        LinearLayout c = Ui.cartao(this, Config.ligada(this) ? "Oi! Eu sou a Helena." : "Vamos deixar a Helena pronta");
        if (Config.ligada(this)) {
            c.addView(Ui.texto(this, "Aperte o botão de voz do relógio ou o 🎤 aqui e pergunte, por exemplo:\n\n"
                    + "• \"Quanto tá uma soleira de 1,20 por 13 no preto São Gabriel sem acabamento?\"\n"
                    + "• \"Quem me deve?\"\n• \"Como está a agenda de amanhã?\"\n• \"Gastei 110 reais em tubo de ferro\"\n\n"
                    + "Depois que eu responder, pode continuar falando sem apertar de novo.", 14, Ui.CINZA, false));
        } else {
            c.addView(Ui.texto(this, "Falta só ligar o app à Helena e conferir as permissões. Leva 1 minuto.", 14, Ui.CINZA, false));
            c.addView(Ui.botao(this, "Configurar agora", true, v -> startActivity(new Intent(this, AjustesActivity.class))));
        }
        return c;
    }

    private void adicionar(String quem, String texto) {
        Conversa.Msg m = Conversa.add(this, quem, texto);
        if (lista.getChildCount() > 0 && Conversa.ler(this).size() == 1) lista.removeAllViews();
        lista.addView(viewMensagem(m));
        rolarParaFim();
    }

    private void rolarParaFim() { rolagem.post(() -> rolagem.fullScroll(View.FOCUS_DOWN)); }

    // ---------------------------------------------------------------- ações

    private void perguntar(String s) { motor.perguntarTexto(s); }

    private void enviarTexto() {
        String t = entrada.getText().toString().trim();
        if (t.isEmpty()) return;
        entrada.setText("");
        InputMethodManager imm = getSystemService(InputMethodManager.class);
        if (imm != null) imm.hideSoftInputFromWindow(entrada.getWindowToken(), 0);
        perguntar(t);
    }

    private void tratarIntent(Intent i) {
        if (i == null) return;
        String a = i.getAction();
        if (Intent.ACTION_SEND.equals(a) && i.getStringExtra(Intent.EXTRA_TEXT) != null) { // compartilhado de outro app
            entrada.setText(i.getStringExtra(Intent.EXTRA_TEXT));
            entrada.setSelection(entrada.getText().length());
            setIntent(new Intent(this, ConversaActivity.class));
            return;
        }
        String pergunta = i.getStringExtra(EXTRA_PERGUNTA);
        if (pergunta != null) {
            i.removeExtra(EXTRA_PERGUNTA);
            setIntent(new Intent(this, ConversaActivity.class));
            lista.postDelayed(() -> perguntar(pergunta), 300);
            return;
        }
        boolean assistente = i.getBooleanExtra(EXTRA_OUVIR, false)
                || Intent.ACTION_ASSIST.equals(a) || Intent.ACTION_VOICE_COMMAND.equals(a)
                || RecognizerIntent.ACTION_VOICE_SEARCH_HANDS_FREE.equals(a) || Intent.ACTION_SEARCH_LONG_PRESS.equals(a);
        if (!assistente) return;
        String origem = i.hasExtra(EXTRA_ORIGEM) ? i.getStringExtra(EXTRA_ORIGEM) : a;
        Registro.add(this, "Acionada pelo " + (origem == null ? "assistente" : origem));
        i.removeExtra(EXTRA_OUVIR);
        setIntent(new Intent(this, ConversaActivity.class));
        if (motor.ocupado()) motor.parar();
        lista.postDelayed(() -> motor.ouvir(false), 300);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        tratarIntent(i);
    }

    @Override
    protected void onResume() {
        super.onResume();
        renderizar();
        bt.acompanhar(this::mostrarBluetooth);
        testarHelena();
        pintarEscuta();
        lista.removeCallbacks(relogioTela);
        lista.post(relogioTela);
        if (!motor.ocupado()) fase(HelenaMotor.PARADA, ""); // atualiza o texto embaixo (ex.: depois de ligar à Helena)
        if (!motor.ocupado()) HelenaMotor.devolverSom(this); // nunca deixa o som do celular preso no relógio
        if (Config.palavraChave(this) && !EscutaService.rodando) EscutaService.ligar(this);
        Atualizador.agendar(this);
        Atualizador.verificarEmSegundoPlano(this);
    }

    /** Liga/desliga "diga Helena". Se estiver ligada mas parada/com erro, mostra o motivo e tenta de novo. */
    private void alternarEscuta() {
        if (Config.palavraChave(this) && !EscutaService.rodando) {
            String e = EscutaService.erro(this);
            new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Escuta \"Helena\" parada")
                    .setMessage(e.isEmpty() ? "O Android parou a escuta (ou ela ainda não começou)." : "Motivo: " + e)
                    .setPositiveButton("Tentar de novo", (d, w) -> { EscutaService.ligar(this); pintarEscuta(); })
                    .setNegativeButton("Desligar", (d, w) -> { Config.palavraChave(this, false); EscutaService.desligar(this); pintarEscuta(); })
                    .show();
            return;
        }
        boolean ligar = !Config.palavraChave(this);
        if (ligar && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
            return;
        }
        Config.palavraChave(this, ligar);
        if (ligar) {
            EscutaService.ligar(this);
            Toast.makeText(this, EscutaService.modeloPronto(this)
                    ? "Pronto! Diga \"Helena\" e o que precisa."
                    : "Baixando a escuta offline (31 MB, só uma vez). Acompanhe na notificação.", Toast.LENGTH_LONG).show();
        } else {
            EscutaService.desligar(this);
        }
        pintarEscuta();
    }

    /** Estado REAL da escuta (lido do serviço a cada segundo). */
    private void pintarEscuta() {
        boolean on = Config.palavraChave(this);
        String erro = EscutaService.erro(this);
        String t; int cor = Ui.TEXTO;
        if (!on) { t = "👂 \"Helena\": desligado"; cor = Ui.CINZA; }
        else if (EscutaService.baixando >= 0) t = "👂 Baixando escuta " + EscutaService.baixando + "%";
        else if (EscutaService.rodando && EscutaService.pausado) t = "👂 Escuta em pausa (microfone em uso)";
        else if (EscutaService.rodando && EscutaService.silencioTotal) { t = "👂 Microfone mudo — toque"; cor = Ui.VERMELHO; }
        else if (EscutaService.rodando && "ouvindo".equals(EscutaService.estado)) {
            int barras = Math.round(EscutaService.nivel * 5);
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < 5; i++) b.append(i < barras ? '▮' : '▯');
            boolean recente = System.currentTimeMillis() - EscutaService.ouviuQuando < 4000;
            t = "👂 Diga \"Helena\"  " + b + (recente ? "  · ouvi \"" + EscutaService.ouviu + "\"" : "");
            cor = Ui.VERDE;
        }
        else if (EscutaService.rodando) t = "👂 Preparando escuta…";
        else if (!erro.isEmpty()) { t = "👂 Escuta com erro — toque"; cor = Ui.VERMELHO; }
        else t = "👂 Escuta parada — toque";
        bEscuta.setText(t);
        bEscuta.setTextColor(cor);
    }

    private final Runnable relogioTela = new Runnable() {
        @Override public void run() { pintarEscuta(); lista.postDelayed(this, 1000); }
    };

    /** Painel do relógio: nome, bateria (se o relógio informar) e aviso se a música estiver indo para ele. */
    private void mostrarBluetooth(BluetoothEstado.Foto f) {
        ultimaFoto = f;
        String r = f.relogio();
        if (!f.bluetoothLigado) cRelogio.setText("⌚ Bluetooth desligado");
        else if (!f.permissao) cRelogio.setText("⌚ Falta permissão");
        else if (r == null) cRelogio.setText("⌚ Relógio desconectado");
        else cRelogio.setText("⌚ " + r + (f.bateria >= 0 ? "  ·  🔋 " + f.bateria + "%" : ""));
        cRelogio.setTextColor(r != null ? Ui.TEXTO : Ui.AMBAR);
        if (f.midiaNoRelogio()) {
            cAviso.setText("⚠️ Música indo para o relógio");
            cAviso.setTextColor(Ui.AMBAR);
            cAviso.setVisibility(View.VISIBLE);
        } else cAviso.setVisibility(View.GONE);
    }

    /** Confere de verdade se a Helena responde (e quanto demora). */
    private void testarHelena() {
        if (!Config.ligada(this)) { cHelena.setText("● Helena: falta ligar"); cHelena.setTextColor(Ui.AMBAR); return; }
        cHelena.setText("● Helena: conferindo…");
        cHelena.setTextColor(Ui.CINZA);
        new Thread(() -> {
            String txt; int cor;
            long t = System.currentTimeMillis();
            try {
                java.net.HttpURLConnection con = (java.net.HttpURLConnection) new java.net.URL(Config.pagina(this)).openConnection();
                con.setConnectTimeout(8000);
                con.setReadTimeout(10000);
                int st = con.getResponseCode();
                con.disconnect();
                long ms = System.currentTimeMillis() - t;
                if (st == 200) { txt = "● Helena online · " + ms + " ms"; cor = Ui.VERDE; }
                else if (st == 403) { txt = "● Link vencido — toque"; cor = Ui.VERMELHO; }
                else { txt = "● Helena com erro " + st; cor = Ui.VERMELHO; }
            } catch (Exception e) { txt = "● Sem internet"; cor = Ui.VERMELHO; }
            final String ft = txt; final int fc = cor;
            runOnUiThread(() -> { cHelena.setText(ft); cHelena.setTextColor(fc); });
        }).start();
    }

    private void pedirPermissoesNaPrimeiraVez() {
        List<String> p = new ArrayList<>();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) p.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 31 && checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED)
            p.add(Manifest.permission.BLUETOOTH_CONNECT);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            p.add(Manifest.permission.POST_NOTIFICATIONS);
        if (!p.isEmpty()) requestPermissions(p.toArray(new String[0]), 1);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        bt.acompanhar(this::mostrarBluetooth);
    }

    @Override
    protected void onPause() {
        super.onPause();
        lista.removeCallbacks(relogioTela);
        bt.parar();
    }

    @Override
    protected void onDestroy() {
        motor.liberar();
        HelenaMotor.devolverSom(this);
        super.onDestroy();
    }

    // ---------------------------------------------------------------- motor → tela

    @Override
    public void fase(int f, String texto) {
        runOnUiThread(() -> {
            orbe.fase(f);
            boolean ocupada = f != HelenaMotor.PARADA;
            tFase.setText(ocupada ? texto + "  ·  toque para parar"
                    : (Config.ligada(this) ? "Toque e fale, ou aperte o botão de voz do relógio" : "Falta ligar à Helena (⚙ Ajustes)"));
            tFase.setTextColor(ocupada ? Ui.OURO : Ui.CINZA);
        });
    }

    @Override public void nivel(float n) { orbe.nivel(n); }

    @Override public void log(String s) { Registro.add(this, s); }
    @Override public void pergunta(String t) { runOnUiThread(() -> adicionar(Conversa.EU, t)); }
    @Override public void resposta(String t) { runOnUiThread(() -> adicionar(Conversa.ELA, t.replace("*", ""))); }
    @Override public void aviso(String t) { runOnUiThread(() -> adicionar(Conversa.AVISO, t)); }
}
