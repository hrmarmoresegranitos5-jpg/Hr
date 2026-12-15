package com.hrmarmores.helena;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.service.voice.VoiceInteractionSession;

/** Chamada pelo Android quando o assistente é acionado (botão de voz do relógio, gesto, botão). Abre a Helena já ouvindo. */
public class HelenaSession extends VoiceInteractionSession {

    HelenaSession(Context c) { super(c); }

    @Override
    public void onShow(Bundle args, int showFlags) {
        super.onShow(args, showFlags);
        Intent i = new Intent(getContext(), ConversaActivity.class)
                .putExtra(ConversaActivity.EXTRA_OUVIR, true)
                .putExtra(ConversaActivity.EXTRA_ORIGEM, "assistente do celular/relógio");
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startAssistantActivity(i);
            } else {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            }
        } catch (RuntimeException e) {
            Registro.add(getContext(), "Erro ao abrir a Helena: " + e.getMessage());
        }
        hide();
    }
}
