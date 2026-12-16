package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;

/** Ajustes: tudo que a Helena precisa para funcionar, com o botão para resolver cada item. */
public class AjustesActivity extends Activity implements HelenaMotor.Ouvinte {

    static final String ACAO_ATUALIZAR = "com.hrmarmores.helena.ATUALIZAR";
    static final String ACAO_RESULTADO = "com.hrmarmores.helena.RESULTADO_INSTALACAO";
    private File ultimoApk;

    private LinearLayout conteudo;
    private HelenaMotor motor;
    private TextView tAtualizacao, tTesteRelogio, tConexao;
    private String nomeRelogio;
    private boolean baixando;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.tema(this);
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Ui.FUNDO);
        sv.setFitsSystemWindows(true);
        conteudo = Ui.coluna(this);
        int p = Ui.dp(this, 16);
        conteudo.setPadding(p, Ui.dp(this, 14), p, Ui.dp(this, 30));
        sv.addView(conteudo);
        setContentView(sv);
        motor = new HelenaMotor(this, this);
        if (ACAO_ATUALIZAR.equals(getIntent().getAction())) conteudo.post(this::atualizarAgora);
        else if (ACAO_RESULTADO.equals(getIntent().getAction())) resultadoInstalacao(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (ACAO_ATUALIZAR.equals(i.getAction())) atualizarAgora();
        else if (ACAO_RESULTADO.equals(i.getAction())) resultadoInstalacao(i);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // voltou do WhatsApp com o link copiado: liga sozinho
        if (!Config.ligada(this) && Config.salvarLink(this, lerAreaTransferencia())) ligou();
        motor.relogioConectado(n -> runOnUiThread(() -> { nomeRelogio = n; construir(); }));
        construir();
    }

    @Override
    protected void onDestroy() {
        motor.liberar();
        super.onDestroy();
    }

    private boolean tem(String perm) { return checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED; }

    private static boolean xiaomi() {
        String m = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER.toLowerCase();
        return m.contains("xiaomi") || m.contains("poco") || m.contains("redmi");
    }

    // ================================================================ tela

    private void construir() {
        conteudo.removeAllViews();
        LinearLayout topo = Ui.linha(this);
        TextView voltar = Ui.texto(this, "←", 26, Ui.TEXTO, false);
        voltar.setPadding(0, 0, Ui.dp(this, 14), 0);
        voltar.setOnClickListener(v -> finish());
        topo.addView(voltar);
        topo.addView(Ui.texto(this, "Ajustes da Helena", 24, Ui.TEXTO, true));
        conteudo.addView(topo);

        int pendencias = 0;

        // ---- 1. Ligação com a Helena
        LinearLayout c1 = Ui.cartao(this, "1. Ligação com a Helena");
        boolean ligada = Config.ligada(this);
        if (!ligada) pendencias++;
        c1.addView(Ui.checagem(this, ligada, ligada ? "App ligado à Helena" : "App ainda não ligado à Helena",
                ligada ? Config.base(this).replace("https://", "")
                        : "No WhatsApp da Helena mande \"link da Helena\". Segure o link que ela responder, toque em Copiar e depois no botão abaixo.",
                ligada ? "Colar outro link" : "Colar o link da Helena", v -> colarLink()));
        if (!ligada) c1.addView(Ui.botao(this, "Pedir o link no WhatsApp", false, v -> pedirLinkNoWhatsApp()));
        if (ligada) {
            c1.addView(Ui.botao(this, "Testar conexão", false, v -> testarConexao()));
            tConexao = Ui.texto(this, "", 13, Ui.CINZA, false);
            c1.addView(tConexao);
        }
        conteudo.addView(c1);

        // ---- 2. Assistente do Android
        LinearLayout c2 = Ui.cartao(this, "2. Assistente do celular");
        boolean padrao = assistentePadrao();
        if (!padrao) pendencias++;
        c2.addView(Ui.checagem(this, padrao, padrao ? "Helena é o assistente do celular" : "O assistente ainda é outro (Google/Gemini)",
                "É isso que faz o botão de voz do relógio chamar a Helena. Em Apps padrão → App de assistente digital → Helena Connect.",
                padrao ? null : "Escolher Helena como assistente", v -> abrirAssistentePadrao()));
        conteudo.addView(c2);

        // ---- 3. Permissões
        LinearLayout c3 = Ui.cartao(this, "3. Permissões");
        boolean mic = tem(Manifest.permission.RECORD_AUDIO);
        boolean bt = Build.VERSION.SDK_INT < 31 || tem(Manifest.permission.BLUETOOTH_CONNECT);
        boolean noti = Build.VERSION.SDK_INT < 33 || tem(Manifest.permission.POST_NOTIFICATIONS);
        if (!mic) pendencias++;
        if (!bt) pendencias++;
        c3.addView(Ui.checagem(this, mic, "Microfone", "Para ouvir você pelo relógio ou pelo celular.", mic ? null : "Permitir", v -> pedirPermissoes()));
        c3.addView(Ui.checagem(this, bt, "Bluetooth (relógio)", "Para usar o microfone e o alto-falante do relógio.", bt ? null : "Permitir", v -> pedirPermissoes()));
        c3.addView(Ui.checagem(this, noti, "Notificações", "Para avisar quando houver atualização.", noti ? null : "Permitir", v -> pedirPermissoes()));
        conteudo.addView(c3);

        // ---- 4. Funcionar com a tela apagada
        LinearLayout c4 = Ui.cartao(this, "4. Funcionar com a tela apagada");
        PowerManager pm = getSystemService(PowerManager.class);
        boolean bateria = pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        if (!bateria) pendencias++;
        c4.addView(Ui.checagem(this, bateria, "Bateria sem restrições",
                "Sem isso o celular pode fechar a Helena quando a tela apaga.", bateria ? null : "Liberar bateria", v -> liberarBateria()));
        if (xiaomi()) {
            boolean auto = Config.confirmado(this, "autostart"), perm = Config.confirmado(this, "xiaomiPerm");
            c4.addView(Ui.checagem(this, auto, "Xiaomi/POCO: início automático",
                    auto ? "Você confirmou que ligou a Helena na lista (o Xiaomi não deixa o app conferir)."
                         : "Ligue a Helena na lista de início automático. O Xiaomi não deixa o app conferir: depois toque em \"Já ativei\".",
                    "Abrir início automático", v -> abrirXiaomiAutostart()));
            if (!auto) c4.addView(Ui.botao(this, "Já ativei o início automático", false, v -> { Config.confirmar(this, "autostart"); construir(); }));
            c4.addView(Ui.checagem(this, perm, "Xiaomi/POCO: abrir em segundo plano e na tela de bloqueio",
                    perm ? "Você confirmou \"Mostrar na tela de bloqueio\" e \"Abrir novas janelas em segundo plano\"."
                         : "Em Outras permissões, ative \"Mostrar na tela de bloqueio\" e \"Abrir novas janelas enquanto executa em segundo plano\".",
                    "Abrir outras permissões", v -> abrirXiaomiPermissoes()));
            if (!perm) c4.addView(Ui.botao(this, "Já ativei essas permissões", false, v -> { Config.confirmar(this, "xiaomiPerm"); construir(); }));
        }
        conteudo.addView(c4);

        // ---- 5. Relógio
        LinearLayout c5 = Ui.cartao(this, "5. Relógio");
        boolean relogioOk = nomeRelogio != null;
        c5.addView(Ui.checagem(this, relogioOk, relogioOk ? "Conectado: " + nomeRelogio : "Nenhum relógio conectado como fone",
                relogioOk ? "Microfone e alto-falante do relógio disponíveis."
                        : "Ligue o Bluetooth e, no app do relógio (OFITPRO), ative as chamadas pelo relógio.",
                relogioOk ? null : "Abrir Bluetooth", v -> startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS))));
        c5.addView(Ui.botao(this, "Teste do microfone (grava 3 s e repete)", false, v -> motor.testeMicrofone()));
        c5.addView(Ui.botao(this, "O som do celular está saindo no relógio", false, v -> somNoRelogio()));
        tTesteRelogio = Ui.texto(this, "", 13, Ui.CINZA, false);
        c5.addView(tTesteRelogio);
        c5.addView(Ui.interruptor(this, "Responder no relógio", "A voz da Helena sai no relógio. Desligado: sai no celular.",
                Config.respostaNoRelogio(this), (s, v) -> Config.respostaNoRelogio(this, v)));
        c5.addView(Ui.interruptor(this, "Continuar a conversa", "Depois de responder, ouve de novo por 5 s — para \"mais uma\", \"pode confirmar\"…",
                Config.continuarOuvindo(this), (s, v) -> Config.continuarOuvindo(this, v)));
        c5.addView(Ui.interruptor(this, "Bip ao ouvir", "Bip quando começa e quando termina de ouvir.",
                Config.bips(this), (s, v) -> Config.bips(this, v)));
        c5.addView(Ui.interruptor(this, "Falar respostas de texto", "Quando você digita, a Helena também responde em voz.",
                Config.vozLigada(this), (s, v) -> Config.vozLigada(this, v)));
        conteudo.addView(c5);

        // ---- Chamar dizendo "Helena"
        LinearLayout ce = Ui.cartao(this, "Chamar dizendo \"Helena\"");
        ce.addView(Ui.texto(this, "Como o \"Ok Google\": diga \"Helena\" e o que precisa, sem tocar em nada — até com a tela apagada. "
                + "A escuta é feita no próprio celular, sem internet; só depois de ouvir \"Helena\" o pedido vai para a Helena. "
                + "Usa o microfone do celular (o relógio continua pelo botão de voz).", 13, Ui.CINZA, false));
        ce.addView(Ui.interruptor(this, "Escuta \"Helena\"", EscutaService.modeloPronto(this) ? "Escuta offline instalada."
                        : "Na 1ª vez baixa 31 MB (use Wi-Fi).", Config.palavraChave(this), (sw, v) -> {
                    Config.palavraChave(this, v);
                    if (v) EscutaService.ligar(this); else EscutaService.desligar(this);
                }));
        if (Config.palavraChave(this)) {
            ce.addView(Ui.checagem(this, EscutaService.rodando, EscutaService.rodando ? "Escutando agora" : "A escuta não está rodando",
                    EscutaService.rodando ? "Gasta um pouco mais de bateria. Para desligar rápido, use o botão da notificação."
                            : "Libere a bateria (item 4) e toque para ligar de novo. Depois de reiniciar o celular, abra a Helena uma vez.",
                    EscutaService.rodando ? null : "Ligar a escuta agora", v -> { EscutaService.ligar(this); conteudo.postDelayed(this::construir, 1500); }));
        }
        conteudo.addView(ce);

        // ---- Ações no celular
        LinearLayout ca = Ui.cartao(this, "6. Ações no celular");
        ca.addView(Ui.interruptor(this, "Comandos do celular", "Ligar, mapa, alarme, timer, lanterna, abrir apps, volume, horas — resolvidos na hora, sem ir à Helena.",
                Config.comandosLocais(this), (sw, v) -> Config.comandosLocais(this, v)));
        boolean contatos = tem(Manifest.permission.READ_CONTACTS);
        ca.addView(Ui.checagem(this, contatos, "Contatos", "Para \"liga pro Hugo\" achar o número na sua agenda.",
                contatos ? null : "Permitir contatos", v -> requestPermissions(new String[]{Manifest.permission.READ_CONTACTS}, 3)));
        boolean telefone = tem(Manifest.permission.CALL_PHONE);
        ca.addView(Ui.interruptor(this, "Ligar direto", "Liga sem abrir o discador para confirmar.",
                Config.ligarDireto(this), (sw, v) -> {
                    Config.ligarDireto(this, v);
                    if (v && !tem(Manifest.permission.CALL_PHONE)) requestPermissions(new String[]{Manifest.permission.CALL_PHONE}, 4);
                }));
        if (Config.ligarDireto(this) && !telefone)
            ca.addView(Ui.checagem(this, false, "Permissão de ligar", "Sem ela, o celular abre o discador.", "Permitir ligações",
                    v -> requestPermissions(new String[]{Manifest.permission.CALL_PHONE}, 4)));
        conteudo.addView(ca);

        // ---- O que a Helena faz
        LinearLayout cj = Ui.cartao(this, "O que dá para pedir");
        cj.addView(Ui.texto(this, "Para a Helena (sistema da HR):", 14, Ui.TEXTO, true));
        cj.addView(Ui.texto(this, "• Orçamentos: \"quanto tá uma soleira de 1,20 por 13 no preto São Gabriel?\"\n"
                + "• Finanças: \"quanto entrou hoje?\", \"quem me deve?\", \"gastei 110 em tubo de ferro\"\n"
                + "• Agenda e produção: \"agenda de amanhã\", \"pedidos em produção\"\n"
                + "• Equipe: \"o Hugo pediu pra faltar hoje, desconta dos extras\"\n"
                + "• Tudo o que você já pede para ela no WhatsApp.", 13, Ui.CINZA, false));
        cj.addView(Ui.texto(this, "No próprio celular:", 14, Ui.TEXTO, true));
        cj.addView(Ui.texto(this, ComandosLocais.AJUDA, 13, Ui.CINZA, false));
        cj.addView(Ui.texto(this, "Atalhos: segure o ícone da Helena na tela inicial, ou adicione o bloco \"Helena\" nos atalhos rápidos (puxando a barra de cima → editar). "
                + "Para compartilhar um texto com a Helena, use Compartilhar → Helena em qualquer app.", 13, Ui.CINZA, false));
        conteudo.addView(cj);

        // ---- Avançado (áudio)
        LinearLayout cv = Ui.cartao(this, "Configurações avançadas");
        cv.addView(Ui.controle(this, "Sensibilidade do microfone", "Mais alto = pega voz mais baixa (e mais barulho).",
                1, 10, Config.sensibilidade(this), v -> String.valueOf(v), v -> Config.sensibilidade(this, v)));
        cv.addView(Ui.controle(this, "Silêncio para encerrar a frase", "Quanto tempo calado ela espera para entender que você terminou.",
                6, 25, Config.silencioMs(this) / 100, v -> String.format(java.util.Locale.US, "%.1f s", v / 10f).replace('.', ','), v -> Config.silencioMs(this, v * 100)));
        cv.addView(Ui.controle(this, "Tempo para continuar a conversa", "Depois da resposta, quanto tempo ela espera você falar de novo.",
                3, 12, Config.continuarMs(this) / 1000, v -> v + " s", v -> Config.continuarMs(this, v * 1000)));
        cv.addView(Ui.controle(this, "Ganho do microfone do relógio", "O som do relógio chega baixo; ela aumenta até este limite.",
                5, 30, Config.ganhoMax(this), v -> v + "×", v -> Config.ganhoMax(this, v)));
        cv.addView(Ui.interruptor(this, "Pausar músicas e vídeos durante a conversa", "Voltam sozinhos quando a Helena termina.",
                Config.pausarMusica(this), (sw, v) -> Config.pausarMusica(this, v)));
        cv.addView(Ui.botao(this, "Diagnóstico de áudio e Bluetooth", false, v -> startActivity(new Intent(this, DiagnosticoActivity.class))));
        conteudo.addView(cv);

        // ---- 7. Atualizações
        LinearLayout c6 = Ui.cartao(this, "7. Atualizações");
        c6.addView(Ui.texto(this, "Versão instalada: " + Atualizador.nomeVersao(this), 15, Ui.TEXTO, true));
        boolean podeInstalar = getPackageManager().canRequestPackageInstalls();
        if (!podeInstalar) pendencias++;
        c6.addView(Ui.checagem(this, podeInstalar, "Permissão para instalar atualizações",
                "Ative \"Permitir desta fonte\" para o Helena Connect.", podeInstalar ? null : "Permitir", v -> pedirInstalar()));
        c6.addView(Ui.botao(this, "Procurar e instalar atualização", true, v -> atualizarAgora()));
        tAtualizacao = Ui.texto(this, "", 13, Ui.CINZA, false);
        c6.addView(tAtualizacao);
        c6.addView(Ui.interruptor(this, "Atualizar sozinho", "Confere de hora em hora, baixa e instala. Só a 1ª vez pede confirmação.",
                Config.autoAtualizar(this), (s, v) -> { Config.autoAtualizar(this, v); Atualizador.agendar(this); }));
        conteudo.addView(c6);

        // ---- 7. Conversa e registro
        LinearLayout c7 = Ui.cartao(this, "8. Conversa e diagnóstico");
        c7.addView(Ui.botao(this, "Apagar a conversa deste celular", false, v -> { Conversa.limpar(this); toast("Conversa apagada"); }));
        c7.addView(Ui.botao(this, "Copiar registro (para mandar ao suporte)", false, v -> copiar(Registro.ler(this))));
        c7.addView(Ui.botao(this, "Limpar registro", false, v -> { Registro.limpar(this); construir(); }));
        String reg = Registro.ler(this);
        TextView tReg = Ui.texto(this, reg.isEmpty() ? "Registro vazio." : reg, 12, Ui.CINZA, false);
        tReg.setTextIsSelectable(true);
        tReg.setPadding(0, Ui.dp(this, 10), 0, 0);
        c7.addView(tReg);
        conteudo.addView(c7);

        // resumo no topo
        TextView resumo = Ui.texto(this, pendencias == 0 ? "✅ Tudo pronto. Aperte o botão de voz do relógio e fale."
                : "⚠️ " + pendencias + (pendencias == 1 ? " item precisa" : " itens precisam") + " de atenção.", 15,
                pendencias == 0 ? Ui.VERDE : Ui.AMBAR, true);
        resumo.setGravity(Gravity.START);
        resumo.setPadding(0, Ui.dp(this, 10), 0, 0);
        conteudo.addView(resumo, 1);
    }

    // ================================================================ ações

    private String lerAreaTransferencia() {
        try {
            ClipboardManager cm = getSystemService(ClipboardManager.class);
            if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                CharSequence c = cm.getPrimaryClip().getItemAt(0).coerceToText(this);
                return c == null ? null : c.toString();
            }
        } catch (RuntimeException ignored) {}
        return null;
    }

    private void ligou() {
        Registro.add(this, "Ligada à Helena (" + Config.base(this).replace("https://", "") + ")");
        toast("Pronto! Helena ligada.");
        construir();
        testarConexao();
    }

    /** Tenta o que estiver copiado; se não der, abre um campo para colar o link ou digitar o código. */
    private void colarLink() {
        if (Config.salvarLink(this, lerAreaTransferencia())) { ligou(); return; }
        LinearLayout caixa = Ui.coluna(this);
        caixa.setPadding(Ui.dp(this, 20), Ui.dp(this, 8), Ui.dp(this, 20), 0);
        android.widget.EditText campo = new android.widget.EditText(this);
        campo.setHint("Cole aqui o link (ou só o código)");
        campo.setSingleLine(false);
        caixa.addView(campo);
        caixa.addView(Ui.texto(this, "Não tem o link? Toque em \"Pedir no WhatsApp\": abre a conversa com a Helena já com \"link da Helena\" escrito. "
                + "É só enviar, segurar o link que ela responder, Copiar, e voltar aqui.", 13, Ui.CINZA, false));
        new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Ligar à Helena")
                .setView(caixa)
                .setPositiveButton("Ligar", (d, w) -> {
                    if (Config.salvarLink(this, campo.getText().toString())) ligou();
                    else toast("Não reconheci. O link termina com /helena?k= seguido de um código.");
                })
                .setNeutralButton("Pedir no WhatsApp", (d, w) -> pedirLinkNoWhatsApp())
                .setNegativeButton("Cancelar", null)
                .show();
    }

    /** Som do celular indo para o relógio: solta o modo chamada e explica como tirar o "áudio de mídia" do relógio. */
    private void somNoRelogio() {
        HelenaMotor.devolverSom(this);
        new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Som do celular no relógio")
                .setMessage("Já devolvi o som ao celular.\n\nSe músicas e vídeos continuarem saindo no relógio, é porque ele está ligado como "
                        + "\"Áudio de mídia\". Desligue isso no Bluetooth:\n\n1. Toque em Abrir Bluetooth\n2. Toque na engrenagem ⚙ ao lado do Ultra9\n"
                        + "3. Desligue \"Áudio de mídia\" (ou \"Áudio HD\")\n4. Deixe \"Chamadas\" ligado — é por ele que a Helena usa o relógio.")
                .setPositiveButton("Abrir Bluetooth", (d, w) -> abrir(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS)))
                .setNegativeButton("Ok", null)
                .show();
    }

    private void pedirLinkNoWhatsApp() {
        abrir(new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + Config.WHATSAPP_HELENA + "?text=" + Uri.encode("link da Helena"))));
    }

    private void testarConexao() {
        if (tConexao == null) return;
        tConexao.setText("Testando…");
        new Thread(() -> {
            String r;
            try {
                HttpURLConnection con = (HttpURLConnection) new URL(Config.pagina(this)).openConnection();
                con.setConnectTimeout(10000);
                con.setReadTimeout(15000);
                int st = con.getResponseCode();
                con.disconnect();
                r = st == 200 ? "✅ A Helena respondeu. Tudo certo." : st == 403
                        ? "⚠️ Link vencido. Peça \"link da Helena\" de novo no WhatsApp e cole aqui."
                        : "⚠️ A Helena respondeu com erro " + st + ".";
            } catch (Exception e) {
                r = "⚠️ Sem conexão: " + e.getMessage();
            }
            final String fr = r;
            runOnUiThread(() -> { if (tConexao != null) tConexao.setText(fr); });
        }).start();
    }

    private boolean assistentePadrao() {
        if (Build.VERSION.SDK_INT < 29) return false;
        RoleManager rm = getSystemService(RoleManager.class);
        return rm != null && rm.isRoleAvailable(RoleManager.ROLE_ASSISTANT) && rm.isRoleHeld(RoleManager.ROLE_ASSISTANT);
    }

    private void abrirAssistentePadrao() {
        if (!abrir(new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS)) && !abrir(new Intent(Settings.ACTION_VOICE_INPUT_SETTINGS)))
            abrir(new Intent(Settings.ACTION_SETTINGS));
        toast("Toque em \"App de assistente digital\" e escolha Helena Connect");
    }

    private void pedirPermissoes() {
        List<String> p = new ArrayList<>();
        p.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 31) p.add(Manifest.permission.BLUETOOTH_CONNECT);
        if (Build.VERSION.SDK_INT >= 33) p.add(Manifest.permission.POST_NOTIFICATIONS);
        requestPermissions(p.toArray(new String[0]), 2);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        boolean negouDeVez = false;
        for (int i = 0; i < perms.length; i++)
            if (res[i] != PackageManager.PERMISSION_GRANTED && !shouldShowRequestPermissionRationale(perms[i])) negouDeVez = true;
        if (negouDeVez) {
            toast("Ative as permissões na tela do app");
            abrirDetalhesApp();
        }
        construir();
    }

    private void liberarBateria() {
        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()));
        if (!abrir(i)) abrir(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
    }

    private void abrirXiaomiAutostart() {
        Intent i = new Intent().setComponent(new ComponentName("com.miui.securitycenter",
                "com.miui.permcenter.autostart.AutoStartManagementActivity"));
        if (!abrir(i)) abrirDetalhesApp();
        else toast("Ative o Helena Connect na lista");
    }

    private void abrirXiaomiPermissoes() {
        Intent i = new Intent("miui.intent.action.APP_PERM_EDITOR")
                .setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity")
                .putExtra("extra_pkgname", getPackageName());
        if (!abrir(i)) abrirDetalhesApp();
    }

    private void abrirDetalhesApp() {
        abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
    }

    private void pedirInstalar() {
        abrir(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
        toast("Ative \"Permitir desta fonte\" e volte");
    }

    private boolean abrir(Intent i) {
        try { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); return true; }
        catch (RuntimeException e) { return false; }
    }

    private void copiar(String s) {
        ClipboardManager cm = getSystemService(ClipboardManager.class);
        if (cm != null) { cm.setPrimaryClip(ClipData.newPlainText("Registro Helena", s)); toast("Copiado"); }
    }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

    // ================================================================ atualização

    private void msgAtualizacao(String s) { runOnUiThread(() -> { if (tAtualizacao != null) tAtualizacao.setText(s); }); }

    private void atualizarAgora() {
        if (baixando) return;
        if (!getPackageManager().canRequestPackageInstalls()) { pedirInstalar(); return; }
        baixando = true;
        msgAtualizacao("Procurando versão nova…");
        new Thread(() -> {
            try {
                Atualizador.Info info = Atualizador.buscar();
                long atual = Atualizador.versaoAtual(this);
                if (info.versao <= atual) { msgAtualizacao("✅ Você já está na versão mais nova (" + atual + ")."); return; }
                msgAtualizacao("Baixando a versão " + info.versao + "…");
                File apk = Atualizador.baixar(this, info, pct -> msgAtualizacao("Baixando a versão " + info.versao + "… " + pct + "%"));
                ultimoApk = apk;
                msgAtualizacao("Instalando a versão " + info.versao + "… se o Android perguntar, toque em Atualizar (só desta vez)."
                        + (info.notas.isEmpty() ? "" : "\n\nNovidades:\n" + info.notas));
                try {
                    Atualizador.instalar(this, apk, info.versao, true);
                } catch (Exception e) {
                    runOnUiThread(() -> {
                        if (!Atualizador.abrirInstalador(this, apk))
                            msgAtualizacao("⚠️ Não consegui abrir o instalador. Baixe pelo link: " + info.url);
                    });
                }
            } catch (Exception e) {
                msgAtualizacao("⚠️ Não consegui atualizar: " + e.getMessage());
            } finally {
                baixando = false;
            }
        }).start();
    }

    /** Resultado do instalador: pede a confirmação na hora, ou usa o instalador comum se a sessão falhar. */
    private void resultadoInstalacao(Intent i) {
        int st = i.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999);
        long v = i.getLongExtra("versao", 0);
        if (st == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirmar = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirmar != null) { try { startActivity(confirmar); } catch (RuntimeException ignored) {} }
            msgAtualizacao("Toque em Atualizar para terminar. Da próxima vez será sozinho.");
        } else if (st == android.content.pm.PackageInstaller.STATUS_SUCCESS) {
            Registro.add(this, "✅ Atualizado para a versão " + v);
        } else if (st != -999) {
            String m = i.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
            Registro.add(this, "Instalação " + v + " recusada (" + m + "), abrindo o instalador comum");
            File f = ultimoApk != null ? ultimoApk : new File(new File(getCacheDir(), "atualizacao"), ApkProvider.ARQUIVO);
            if (f.exists()) Atualizador.abrirInstalador(this, f);
        }
    }

    // ================================================================ motor (teste do microfone)

    @Override public void fase(int f, String texto) { runOnUiThread(() -> { if (tTesteRelogio != null && texto != null && !texto.isEmpty()) tTesteRelogio.setText(texto); }); }
    @Override public void log(String s) { Registro.add(this, s); }
    @Override public void pergunta(String t) {}
    @Override public void resposta(String t) {}
    @Override public void aviso(String t) { runOnUiThread(() -> { if (tTesteRelogio != null) tTesteRelogio.setText(t); }); }
}
