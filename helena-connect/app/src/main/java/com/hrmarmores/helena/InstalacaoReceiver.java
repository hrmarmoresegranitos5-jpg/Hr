package com.hrmarmores.helena;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Recebe o resultado da instalação da atualização. */
public class InstalacaoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        long v = i.getLongExtra("versao", 0);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirmar = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirmar != null) {
                confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { c.startActivity(confirmar); } catch (RuntimeException ignored) {}
            }
            Registro.add(c, "Atualização " + v + ": toque em Atualizar para confirmar");
        } else if (st == PackageInstaller.STATUS_SUCCESS) {
            Registro.add(c, "✅ Atualizado para a versão " + v);
        } else {
            Registro.add(c, "Atualização " + v + " não instalou: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        }
    }
}
