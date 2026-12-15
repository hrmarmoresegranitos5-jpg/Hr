package com.hrmarmores.helena;

import android.service.voice.VoiceInteractionService;

/** Faz a Helena aparecer como "App de assistente digital" do Android. */
public class HelenaService extends VoiceInteractionService {
    @Override
    public void onReady() {
        super.onReady();
        Registro.add(this, "Helena ativa como assistente padrão");
        Atualizador.agendar(this);
    }
}
