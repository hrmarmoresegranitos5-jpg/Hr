package com.hrmarmores.helena;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Resultado da atualização feita em segundo plano, e religar a escuta depois que o app é atualizado. */
public class AtualizacaoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) {
            Registro.add(c, "✅ App atualizado para a versão " + Atualizador.nomeVersao(c));
            if (Config.palavraChave(c)) EscutaService.ligar(c);
            return;
        }
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        long v = i.getLongExtra("versao", 0);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Atualizador.notificarConfirmacao(c, i.getParcelableExtra(Intent.EXTRA_INTENT), v);
            Registro.add(c, "Atualização " + v + " esperando você confirmar (notificação)");
        } else if (st != PackageInstaller.STATUS_SUCCESS) {
            Registro.add(c, "Atualização " + v + " não instalou: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        }
    }
}
