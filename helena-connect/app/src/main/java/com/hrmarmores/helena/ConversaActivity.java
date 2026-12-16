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
    private TextView tSub, tFase, bMic, bEscuta;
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
        getWindow().setStatusBarColor(Ui.FUNDO);
        getWindow().setNavigationBarColor(Ui.FUNDO);
        montarTela();
        motor = new HelenaMotor(this, this);
        renderizar();
        atalhosDoIcone();
        pedirPermissoesNaPrimeiraVez();
        tratarIntent(getIntent());
    }

    // ---------------------------------------------------------------- tela

    private void montarTela() {
        int p = Ui.dp(this, 14);
        LinearLayout raiz = Ui.coluna(this);
        raiz.setBackgroundColor(Ui.FUNDO);
        raiz.setFitsSystemWindows(true);

        // cabeçalho
        LinearLayout topo = Ui.linha(this);
        topo.setPadding(p + Ui.dp(this, 4), Ui.dp(this, 12), p, Ui.dp(this, 8));
        LinearLayout titulos = Ui.coluna(this);
        titulos.addView(Ui.texto(this, "Helena", 26, Ui.TEXTO, true));
        tSub = Ui.texto(this, "", 13, Ui.CINZA, false);
        titulos.addView(tSub);
        topo.addView(titulos, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        bEscuta = Ui.texto(this, "", 13, Ui.TEXTO, true);
        bEscuta.setGravity(Gravity.CENTER);
        bEscuta.setPadding(Ui.dp(this, 12), 0, Ui.dp(this, 12), 0);
        bEscuta.setOnClickListener(v -> alternarEscuta());
        LinearLayout.LayoutParams lpEs = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, Ui.dp(this, 46));
        lpEs.rightMargin = Ui.dp(this, 8);
        topo.addView(bEscuta, lpEs);
        TextView bAjustes = Ui.texto(this, "⚙", 24, Ui.TEXTO, false);
        bAjustes.setGravity(Gravity.CENTER);
        bAjustes.setBackground(Ui.fundo(Color.parseColor("#1A1816"), Ui.dp(this, 14), Ui.BORDA));
        bAjustes.setOnClickListener(v -> startActivity(new Intent(this, AjustesActivity.class)));
        topo.addView(bAjustes, new LinearLayout.LayoutParams(Ui.dp(this, 46), Ui.dp(this, 46)));
        raiz.addView(topo);

        // conversa
        rolagem = new ScrollView(this);
        rolagem.setFillViewport(true);
        lista = Ui.coluna(this);
        lista.setPadding(p, 0, p, Ui.dp(this, 10));
        rolagem.addView(lista);
        raiz.addView(rolagem, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));

        // estado (ouvindo / pensando / falando)
        tFase = Ui.texto(this, "", 14, Ui.OURO, true);
        tFase.setGravity(Gravity.CENTER);
        tFase.setPadding(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
        raiz.addView(tFase, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        // atalhos
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        chips = Ui.linha(this);
        chips.setPadding(p, Ui.dp(this, 2), p, Ui.dp(this, 8));
        montarAtalhos();
        hs.addView(chips);
        raiz.addView(hs);

        // barra de digitar + microfone
        LinearLayout barra = Ui.linha(this);
        barra.setPadding(p, 0, p, Ui.dp(this, 12));
        entrada = new EditText(this);
        entrada.setHint("Escreva para a Helena…");
        entrada.setHintTextColor(Ui.CINZA);
        entrada.setTextColor(Ui.TEXTO);
        entrada.setTextSize(16);
        entrada.setSingleLine(false);
        entrada.setMaxLines(4);
        entrada.setImeOptions(EditorInfo.IME_ACTION_SEND);
        entrada.setRawInputType(EditorInfo.TYPE_CLASS_TEXT | EditorInfo.TYPE_TEXT_FLAG_CAP_SENTENCES);
        entrada.setPadding(Ui.dp(this, 16), Ui.dp(this, 10), Ui.dp(this, 16), Ui.dp(this, 10));
        entrada.setBackground(Ui.fundo(Color.parseColor("#141210"), Ui.dp(this, 24), Ui.BORDA));
        entrada.setOnEditorActionListener((v, acao, ev) -> {
            if (acao == EditorInfo.IME_ACTION_SEND || (ev != null && ev.getKeyCode() == KeyEvent.KEYCODE_ENTER)) { enviarTexto(); return true; }
            return false;
        });
        barra.addView(entrada, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));

        TextView bEnviar = Ui.texto(this, "➤", 20, Ui.OURO, false);
        bEnviar.setGravity(Gravity.CENTER);
        bEnviar.setBackground(Ui.fundo(Color.parseColor("#1A1816"), Ui.dp(this, 24), Ui.BORDA));
        bEnviar.setOnClickListener(v -> enviarTexto());
        LinearLayout.LayoutParams lpE = new LinearLayout.LayoutParams(Ui.dp(this, 48), Ui.dp(this, 48));
        lpE.leftMargin = Ui.dp(this, 8);
        barra.addView(bEnviar, lpE);

        bMic = Ui.texto(this, "🎤", 26, Ui.OURO_ESCURO, false);
        bMic.setGravity(Gravity.CENTER);
        bMic.setOnClickListener(v -> { if (motor.ocupado()) motor.parar(); else motor.ouvir(false); });
        LinearLayout.LayoutParams lpM = new LinearLayout.LayoutParams(Ui.dp(this, 64), Ui.dp(this, 64));
        lpM.leftMargin = Ui.dp(this, 8);
        barra.addView(bMic, lpM);
        raiz.addView(barra);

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
        atualizarSubtitulo();
        pintarEscuta();
        if (!motor.ocupado()) HelenaMotor.devolverSom(this); // nunca deixa o som do celular preso no relógio
        if (Config.palavraChave(this) && !EscutaService.rodando) EscutaService.ligar(this);
        Atualizador.agendar(this);
        Atualizador.verificarEmSegundoPlano(this);
    }

    /** Liga/desliga "diga Helena". */
    private void alternarEscuta() {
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

    private void pintarEscuta() {
        boolean on = Config.palavraChave(this);
        bEscuta.setText(on ? "👂 Helena: ligada" : "👂 Diga \"Helena\"");
        bEscuta.setTextColor(on ? Ui.OURO_ESCURO : Ui.TEXTO);
        bEscuta.setBackground(Ui.fundo(on ? Ui.OURO : Color.parseColor("#1A1816"), Ui.dp(this, 14), on ? 0 : Ui.BORDA));
    }

    private void atualizarSubtitulo() {
        String helena = Config.ligada(this) ? "Helena ligada" : "⚠️ Helena não ligada";
        motor.relogioConectado(nome -> runOnUiThread(() ->
                tSub.setText((nome == null ? "⌚ relógio desconectado" : "⌚ " + nome) + "  ·  " + helena)));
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
        atualizarSubtitulo();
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
            tFase.setText(texto);
            tFase.setVisibility(texto == null || texto.isEmpty() ? View.GONE : View.VISIBLE);
            boolean ocupada = f != HelenaMotor.PARADA;
            bMic.setText(ocupada ? "■" : "🎤");
            int cor = f == HelenaMotor.OUVINDO ? Color.parseColor("#E0533D") : (ocupada ? Color.parseColor("#7A5A2E") : Ui.OURO);
            bMic.setTextColor(ocupada ? Color.WHITE : Ui.OURO_ESCURO);
            bMic.setBackground(Ui.fundo(cor, Ui.dp(this, 32), 0));
        });
    }

    @Override public void log(String s) { Registro.add(this, s); }
    @Override public void pergunta(String t) { runOnUiThread(() -> adicionar(Conversa.EU, t)); }
    @Override public void resposta(String t) { runOnUiThread(() -> adicionar(Conversa.ELA, t.replace("*", ""))); }
    @Override public void aviso(String t) { runOnUiThread(() -> adicionar(Conversa.AVISO, t)); }
}
