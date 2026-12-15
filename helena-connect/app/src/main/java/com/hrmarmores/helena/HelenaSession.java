package com.hrmarmores.helena;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.service.voice.VoiceInteractionSession;

/** Chamada pelo sistema quando o assistente é acionado (botão, gesto, relógio). Abre a tela da Helena. */
public class HelenaSession extends VoiceInteractionSession {

    HelenaSession(Context c) { super(c); }

    @Override
    public void onShow(Bundle args, int showFlags) {
        super.onShow(args, showFlags);
        String origem = "assistente do sistema (flags " + showFlags + ")";
        Registro.add(getContext(), "Acionada: " + origem);
        Intent i = new Intent(getContext(), AssistActivity.class).putExtra(AssistActivity.EXTRA_ORIGEM, origem);
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startAssistantActivity(i);
            } else {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            }
        } catch (RuntimeException e) {
            Registro.add(getContext(), "Erro ao abrir a tela: " + e.getMessage());
        }
        hide();
    }
}
