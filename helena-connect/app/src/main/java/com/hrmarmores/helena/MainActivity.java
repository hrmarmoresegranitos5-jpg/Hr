package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/** Tela de configuração e diagnóstico da Helena Connect. */
public class MainActivity extends Activity {

    private TextView tChecagem, tRegistro, tVersao;
    private long ultimaBusca;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout col = Ui.coluna(this);
        col.addView(Ui.texto(this, "Helena Connect", 28, Ui.TEXTO, true));
        col.addView(Ui.texto(this, "A Helena no botão de voz do relógio.", 14, Ui.CINZA, false));

        tVersao = Ui.texto(this, "", 13, Ui.OURO, false);
        col.addView(tVersao);
        tChecagem = Ui.texto(this, "", 16, Ui.TEXTO, false);
        col.addView(tChecagem);

        col.addView(Ui.botao(this, "1. Permitir microfone e Bluetooth", true, v -> pedirPermissoes()));
        col.addView(Ui.botao(this, "2. Escolher Helena como assistente", true, v -> abrirAssistentePadrao()));
        col.addView(Ui.texto(this, "Em Apps padrão → App de assistente digital → Helena Connect. "
                + "Se aparecer \"Assistente do dispositivo\", escolha Helena Connect ali.", 13, Ui.CINZA, false));
        col.addView(Ui.botao(this, "3. Colar o link da Helena", true, v -> colarLink()));
        col.addView(Ui.texto(this, "No WhatsApp da Helena mande \"link da Helena\", toque e segure o link que ela responder, "
                + "copie e toque aqui. É só uma vez.", 13, Ui.CINZA, false));
        col.addView(Ui.botao(this, "4. Testar agora pelo celular", false,
                v -> startActivity(new Intent(this, AssistActivity.class).setAction(Intent.ACTION_MAIN))));
        col.addView(Ui.texto(this, "Depois é só apertar o botão de voz do relógio e perguntar.", 13, Ui.CINZA, false));

        col.addView(Ui.botao(this, "Procurar atualização agora", false, v -> buscarAtualizacao(true)));
        col.addView(Ui.texto(this, "Registro dos acionamentos", 16, Ui.OURO, true));
        col.addView(Ui.botao(this, "Limpar registro", false, v -> { Registro.limpar(this); atualizar(); }));
        tRegistro = Ui.texto(this, "", 13, Ui.CINZA, false);
        tRegistro.setTextIsSelectable(true);
        col.addView(tRegistro);

        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Ui.FUNDO);
        sv.addView(col);
        setContentView(sv);
    }

    @Override
    protected void onResume() {
        super.onResume();
        atualizar();
        Atualizador.agendar(this);
        if (System.currentTimeMillis() - ultimaBusca > 10 * 60 * 1000L) buscarAtualizacao(false);
    }

    /** Confere se há versão nova no GitHub e instala por cima. */
    private void buscarAtualizacao(boolean manual) {
        ultimaBusca = System.currentTimeMillis();
        if (!getPackageManager().canRequestPackageInstalls()) {
            tVersao.setText("Versão " + Atualizador.nomeVersao(this) + " · ⚠️ permita \"Instalar apps desconhecidos\" para atualizar sozinho");
            if (manual || !getSharedPreferences("cfg", MODE_PRIVATE).getBoolean("pediuInstalar", false)) {
                getSharedPreferences("cfg", MODE_PRIVATE).edit().putBoolean("pediuInstalar", true).apply();
                Toast.makeText(this, "Ative \"Permitir desta fonte\" para a Helena se atualizar sozinha", Toast.LENGTH_LONG).show();
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            android.net.Uri.parse("package:" + getPackageName())));
                } catch (RuntimeException ignored) {}
            }
            return;
        }
        tVersao.setText("Versão " + Atualizador.nomeVersao(this) + " · procurando atualização…");
        new Thread(() -> Atualizador.verificar(getApplicationContext(),
                m -> runOnUiThread(() -> tVersao.setText("Versão " + Atualizador.nomeVersao(this) + " · " + m)))).start();
    }

    private void atualizar() {
        StringBuilder s = new StringBuilder();
        if (Build.VERSION.SDK_INT >= 29) {
            RoleManager rm = getSystemService(RoleManager.class);
            boolean padrao = rm != null && rm.isRoleAvailable(RoleManager.ROLE_ASSISTANT) && rm.isRoleHeld(RoleManager.ROLE_ASSISTANT);
            s.append(padrao ? "✅ Helena é o assistente padrão\n" : "❌ Helena ainda não é o assistente padrão\n");
        }
        s.append(ok(Manifest.permission.RECORD_AUDIO) ? "✅ Microfone permitido\n" : "❌ Microfone não permitido\n");
        if (Build.VERSION.SDK_INT >= 31)
            s.append(ok(Manifest.permission.BLUETOOTH_CONNECT) ? "✅ Bluetooth permitido\n" : "❌ Bluetooth não permitido\n");
        s.append(Config.ligada(this) ? "✅ Ligada à Helena" : "❌ Falta colar o link da Helena (passo 3)");
        tChecagem.setText(s.toString());
        String r = Registro.ler(this);
        tRegistro.setText(r.isEmpty() ? "Nada ainda." : r);
    }

    private void colarLink() {
        android.content.ClipboardManager cm = getSystemService(android.content.ClipboardManager.class);
        String t = null;
        if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
            CharSequence c = cm.getPrimaryClip().getItemAt(0).coerceToText(this);
            t = c == null ? null : c.toString();
        }
        if (Config.salvarLink(this, t)) {
            Registro.add(this, "Ligada à Helena (" + Config.base(this).replace("https://", "") + ")");
            Toast.makeText(this, "Pronto! Helena ligada.", Toast.LENGTH_LONG).show();
        } else {
            Toast.makeText(this, "Não achei o link da Helena copiado. Copie o link que começa com https:// e termina com /helena?k=…", Toast.LENGTH_LONG).show();
        }
        atualizar();
    }

    private boolean ok(String p) {
        return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED;
    }

    private void pedirPermissoes() {
        List<String> p = new ArrayList<>();
        p.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 31) p.add(Manifest.permission.BLUETOOTH_CONNECT);
        requestPermissions(p.toArray(new String[0]), 1);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        atualizar();
    }

    private void abrirAssistentePadrao() {
        String[] telas = {
                Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS,
                Settings.ACTION_VOICE_INPUT_SETTINGS,
                Settings.ACTION_SETTINGS
        };
        for (String t : telas) {
            try {
                startActivity(new Intent(t));
                Toast.makeText(this, "Toque em \"App de assistente digital\" e escolha Helena Connect", Toast.LENGTH_LONG).show();
                return;
            } catch (RuntimeException ignored) {}
        }
    }
}
