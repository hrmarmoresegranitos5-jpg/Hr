package com.hrmarmores.helena;

import android.content.Intent;
import android.os.RemoteException;
import android.speech.RecognitionService;
import android.speech.SpeechRecognizer;

/**
 * Exigido pelo Android para um app ser assistente. Nesta versão de teste não reconhece nada:
 * a Helena usa o reconhecedor do Google diretamente (ver AssistActivity).
 */
public class HelenaRecognitionService extends RecognitionService {
    @Override protected void onStartListening(Intent intent, Callback cb) {
        try { cb.error(SpeechRecognizer.ERROR_CLIENT); } catch (RemoteException ignored) {}
    }
    @Override protected void onCancel(Callback cb) {}
    @Override protected void onStopListening(Callback cb) {}
}
