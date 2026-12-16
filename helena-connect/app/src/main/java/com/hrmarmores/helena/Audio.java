package com.hrmarmores.helena;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Funções de áudio puras (sem Android), testadas em HelenaTestes:
 * volume (RMS), ganho, WAV e o detector de fala (começo/fim da frase).
 */
final class Audio {

    static final int TAXA = 16000;
    static final int QUADRO = TAXA / 50; // 20 ms

    static double rms(short[] b, int n) {
        if (n <= 0) return 0;
        double s = 0;
        for (int i = 0; i < n; i++) s += (double) b[i] * b[i];
        return Math.sqrt(s / n);
    }

    /** Nível 0..1 para animação (escala logarítmica, como o ouvido). */
    static float nivel(double rms) {
        if (rms <= 30) return 0f;
        double db = 20 * Math.log10(rms / 32768.0); // -60 dB (baixo) .. 0 dB (máximo)
        return (float) Math.max(0, Math.min(1, (db + 55) / 45));
    }

    /** Sobe o volume até ~90% sem estourar, no máximo 'ganhoMax' vezes. Devolve o ganho usado. */
    static float normalizar(short[] s, float ganhoMax) {
        int pico = 1;
        for (short v : s) pico = Math.max(pico, Math.abs((int) v));
        float g = Math.min(ganhoMax, 29500f / pico);
        if (g <= 1.05f) return 1f;
        for (int i = 0; i < s.length; i++) s[i] = (short) Math.max(-32768, Math.min(32767, Math.round(s[i] * g)));
        return g;
    }

    static byte[] wav(short[] s) {
        int dados = s.length * 2;
        ByteBuffer b = ByteBuffer.allocate(44 + dados).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes()).putInt(36 + dados).put("WAVE".getBytes());
        b.put("fmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
                .putInt(TAXA).putInt(TAXA * 2).putShort((short) 2).putShort((short) 16);
        b.put("data".getBytes()).putInt(dados);
        for (short v : s) b.putShort(v);
        return b.array();
    }

    /**
     * Detector de fala por quadros de 20 ms.
     * Mede o ruído no começo, considera fala quando passa de ruído × sensibilidade por 60 ms seguidos,
     * e termina depois de 'silencioMs' de silêncio ou 'maxMs' no total. Guarda 0,5 s antes da fala.
     */
    static final class Detector {
        static final int ESPERANDO = 0, FALANDO = 1, FIM_FALA = 2, FIM_NADA = 3;

        private final double sensibilidade, minimo;
        private final int esperaQuadros, silencioQuadros, maxQuadros;
        private double ruido;
        private int n, seguidos, silencio;
        private boolean falando;
        private short[] grav;
        private int usados, inicioFala = -1;

        Detector(double sensibilidade, double minimo, int esperaMs, int silencioMs, int maxMs) {
            this.sensibilidade = sensibilidade;
            this.minimo = minimo;
            this.esperaQuadros = esperaMs / 20;
            this.silencioQuadros = Math.max(10, silencioMs / 20);
            this.maxQuadros = maxMs / 20;
            this.grav = new short[TAXA * 4];
        }

        /** Já sabe o ruído do ambiente (ex.: da escuta contínua): pula a medição. */
        Detector comRuido(double r) { this.ruido = r; this.n = 15; return this; }

        boolean falando() { return falando; }

        /** Entrega um quadro; devolve ESPERANDO, FALANDO, FIM_FALA (terminou de falar) ou FIM_NADA (ninguém falou). */
        int quadro(short[] b, int len) {
            guardar(b, len);
            double r = rms(b, len);
            n++;
            if (n <= 15) { ruido += r / 15; return ESPERANDO; }
            double limiar = Math.max(ruido * sensibilidade, minimo);
            if (!falando) {
                if (r > limiar) {
                    if (++seguidos >= 3) { falando = true; inicioFala = Math.max(0, usados - len * 3 - TAXA / 2); }
                } else {
                    seguidos = 0;
                    if (r < ruido * 1.5) ruido = ruido * 0.97 + r * 0.03; // acompanha o ambiente
                }
                if (!falando && n - 15 > esperaQuadros) return FIM_NADA;
                return falando ? FALANDO : ESPERANDO;
            }
            silencio = r > limiar * 0.8 ? 0 : silencio + 1;
            if (silencio >= silencioQuadros || n > maxQuadros) return FIM_FALA;
            return FALANDO;
        }

        /** Áudio da fala (com 0,5 s antes), sem o silêncio do fim. */
        short[] fala() {
            if (!falando) return new short[0];
            int fim = Math.max(inicioFala, usados - Math.max(0, silencio - 10) * QUADRO);
            short[] s = new short[fim - inicioFala];
            System.arraycopy(grav, inicioFala, s, 0, s.length);
            return s;
        }

        private void guardar(short[] b, int len) {
            if (!falando && usados > TAXA * 2) { // antes da fala, mantém só o último 1 s
                System.arraycopy(grav, usados - TAXA, grav, 0, TAXA);
                usados = TAXA;
            }
            if (usados + len > grav.length) {
                short[] g = new short[grav.length * 2];
                System.arraycopy(grav, 0, g, 0, usados);
                grav = g;
            }
            System.arraycopy(b, 0, grav, usados, len);
            usados += len;
        }
    }

    private Audio() {}
}
