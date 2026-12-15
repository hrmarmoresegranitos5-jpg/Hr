package com.hrmarmores.helena;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Confere atualização em segundo plano (agendado pelo Atualizador). */
public class AtualizacaoJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            Atualizador.verificar(getApplicationContext(), null);
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }
}
