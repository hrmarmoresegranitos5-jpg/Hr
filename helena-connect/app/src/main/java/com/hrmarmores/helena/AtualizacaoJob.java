package com.hrmarmores.helena;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Confere de hora em hora se saiu versão nova (e avisa por notificação). */
public class AtualizacaoJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            Atualizador.conferirEAvisar(getApplicationContext());
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }
}
