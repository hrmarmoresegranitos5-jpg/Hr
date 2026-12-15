package com.hrmarmores.helena;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.speech.RecognitionService;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/** Tela de configuração e diagnóstico da Helena Connect. */
public class MainActivity extends Activity {

    private TextView tChecagem, tRegistro;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout col = Ui.coluna(this);
        col.addView(Ui.texto(this, "Helena Connect", 28, Ui.TEXTO, true));
        col.addView(Ui.texto(this, "Versão de teste: acionar a Helena pelo botão de voz do relógio.", 14, Ui.CINZA, false));

        tChecagem = Ui.texto(this, "", 16, Ui.TEXTO, false);
        col.addView(tChecagem);

        col.addView(Ui.botao(this, "1. Permitir microfone e Bluetooth", true, v -> pedirPermissoes()));
        col.addView(Ui.botao(this, "2. Escolher Helena como assistente", true, v -> abrirAssistentePadrao()));
        col.addView(Ui.texto(this, "Em Apps padrão → App de assistente digital → Helena Connect. "
                + "Se aparecer \"Assistente do dispositivo\", escolha Helena Connect ali.", 13, Ui.CINZA, false));
        col.addView(Ui.botao(this, "3. Testar agora pelo celular", false,
                v -> startActivity(new Intent(this, AssistActivity.class).setAction(Intent.ACTION_MAIN))));
        col.addView(Ui.texto(this, "4. Depois aperte o botão de voz do relógio e fale. Volte aqui para ver o registro.", 13, Ui.CINZA, false));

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
        boolean temReconhecedor = false;
        for (ResolveInfo r : getPackageManager().queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0))
            if (r.serviceInfo != null && !getPackageName().equals(r.serviceInfo.packageName)) temReconhecedor = true;
        s.append(temReconhecedor ? "✅ Reconhecedor de voz encontrado" : "❌ Sem reconhecedor de voz (instale o app Google)");
        tChecagem.setText(s.toString());
        String r = Registro.ler(this);
        tRegistro.setText(r.isEmpty() ? "Nada ainda." : r);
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
