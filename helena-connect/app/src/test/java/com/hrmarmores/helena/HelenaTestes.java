package com.hrmarmores.helena;

import static org.junit.Assert.*;

import org.junit.Test;

import java.util.Random;

/** Testes das partes que não dependem do celular (rodam no GitHub a cada versão). */
public class HelenaTestes {

    // ---------------- áudio

    @Test public void rmsDeSilencioEhZero() {
        assertEquals(0, Audio.rms(new short[320], 320), 0.001);
    }

    @Test public void nivelFicaEntreZeroEUm() {
        assertEquals(0f, Audio.nivel(0), 0.001);
        assertTrue(Audio.nivel(32767) <= 1f);
        assertTrue(Audio.nivel(3000) > Audio.nivel(300));
    }

    @Test public void normalizarSobeOVolumeSemEstourar() {
        short[] s = {100, -200, 300};
        float g = Audio.normalizar(s, 25f);
        assertEquals(25f, g, 0.01);
        assertEquals(7500, s[2]);
        short[] alto = {20000, -30000};
        Audio.normalizar(alto, 25f);
        assertEquals(-30000, alto[1]); // já alto: não mexe
    }

    @Test public void wavTemCabecalhoCerto() {
        byte[] w = Audio.wav(new short[16000]);
        assertEquals(44 + 32000, w.length);
        assertEquals("RIFF", new String(w, 0, 4));
        assertEquals("WAVE", new String(w, 8, 4));
    }

    private static short[] quadroRuido(Random r, int amp) {
        short[] q = new short[Audio.QUADRO];
        for (int i = 0; i < q.length; i++) q[i] = (short) (r.nextGaussian() * amp);
        return q;
    }

    private static short[] quadroVoz(int t0, int amp) {
        short[] q = new short[Audio.QUADRO];
        for (int i = 0; i < q.length; i++) q[i] = (short) (Math.sin(2 * Math.PI * 220 * (t0 + i) / 16000.0) * amp);
        return q;
    }

    @Test public void detectorPegaAFalaEParaNoSilencio() {
        Random r = new Random(1);
        Audio.Detector d = new Audio.Detector(2.2, 60, 7000, 1300, 25000);
        int res = Audio.Detector.ESPERANDO, q = 0;
        for (int i = 0; i < 25; i++) res = d.quadro(quadroRuido(r, 40), Audio.QUADRO);          // 0,5 s de ambiente
        for (int i = 0; i < 50; i++) res = d.quadro(quadroVoz(i * 320, 3000), Audio.QUADRO);   // 1 s de fala
        assertTrue(d.falando());
        while (res != Audio.Detector.FIM_FALA && q++ < 200) res = d.quadro(quadroRuido(r, 40), Audio.QUADRO);
        assertEquals(Audio.Detector.FIM_FALA, res);
        assertTrue("parou depois de ~1,3 s de silêncio", q >= 60 && q <= 70);
        double seg = d.fala().length / 16000.0;
        assertTrue("fala gravada tem ~1 s (+ começo e fim): " + seg, seg > 1.0 && seg < 2.2);
    }

    @Test public void detectorDesisteSeNinguemFala() {
        Random r = new Random(2);
        Audio.Detector d = new Audio.Detector(2.2, 60, 2000, 1300, 25000);
        int res = Audio.Detector.ESPERANDO, q = 0;
        while (res == Audio.Detector.ESPERANDO && q++ < 500) res = d.quadro(quadroRuido(r, 40), Audio.QUADRO);
        assertEquals(Audio.Detector.FIM_NADA, res);
        assertEquals(0, d.fala().length);
    }

    @Test public void detectorIgnoraEstaloCurto() {
        Random r = new Random(3);
        Audio.Detector d = new Audio.Detector(2.2, 60, 7000, 1300, 25000);
        for (int i = 0; i < 20; i++) d.quadro(quadroRuido(r, 40), Audio.QUADRO);
        d.quadro(quadroVoz(0, 8000), Audio.QUADRO); // 20 ms de estalo
        d.quadro(quadroRuido(r, 40), Audio.QUADRO);
        assertFalse(d.falando());
    }

    // ---------------- link da Helena

    @Test public void aceitaOLinkInteiro() {
        String[] r = Config.extrair("🎙️ Helena na tela\nhttps://tiny-sunset-e26ahr-whatzapp.hrmarmoresegranitos5.workers.dev/helena?k=abcdefghijkmnpqrstuvwxyz2345\n\nAbra no celular");
        assertNotNull(r);
        assertEquals("https://tiny-sunset-e26ahr-whatzapp.hrmarmoresegranitos5.workers.dev", r[0]);
        assertEquals("abcdefghijkmnpqrstuvwxyz2345", r[1]);
    }

    @Test public void aceitaSoOCodigoOuOCaminho() {
        assertEquals("abcdefghijkmnpqrstuvwxyz2345", Config.extrair("abcdefghijkmnpqrstuvwxyz2345")[1]);
        assertEquals(Config.WORKER_PADRAO, Config.extrair("/helena?k=abcdefghijkmnpqrstuvwxyz2345")[0]);
        assertEquals("abcdefghijkmnpqrstuvwxyz2345", Config.extrair("k=abcdefghijkmnpqrstuvwxyz2345")[1]);
    }

    @Test public void recusaTextoQualquer() {
        assertNull(Config.extrair("bom dia"));
        assertNull(Config.extrair(""));
        assertNull(Config.extrair(null));
    }

    // ---------------- confirmação do nome (escuta)

    @Test public void confirmaONomeNoTextoDoWhisper() {
        assertTrue(EscutaService.temNome("Helena, quanto tá uma soleira?"));
        assertTrue(EscutaService.temNome("Elena quem me deve"));
        assertTrue(EscutaService.temNome("ô Helena"));
        assertFalse(EscutaService.temNome("a mesa tá cheia de pedra"));
        assertFalse(EscutaService.temNome("vamos almoçar"));
        assertFalse(EscutaService.temNome("Madalena chegou"));
    }

    @Test public void tiraONomeDoPedido() {
        assertEquals("quanto tá uma soleira?", EscutaService.semNome("Helena, quanto tá uma soleira?"));
        assertEquals("quem me deve", EscutaService.semNome("Oi Helena quem me deve"));
        assertEquals("", EscutaService.semNome("Helena?"));
    }

    // ---------------- comandos do celular x perguntas para a Helena

    @Test public void comandosDoCelular() {
        assertEquals("ligar", ComandosLocais.tipo("Liga pro Hugo"));
        assertEquals("lanterna", ComandosLocais.tipo("liga a lanterna"));
        assertEquals("alarme", ComandosLocais.tipo("Me acorda às 6 e meia"));
        assertEquals("alarme", ComandosLocais.tipo("alarme para as 14h"));
        assertEquals("timer", ComandosLocais.tipo("timer de 10 minutos"));
        assertEquals("rota", ComandosLocais.tipo("Como chego na rua da praia?"));
        assertEquals("abrir", ComandosLocais.tipo("abre o WhatsApp"));
        assertEquals("horas", ComandosLocais.tipo("Helena, que horas são?"));
        assertEquals("encerrar", ComandosLocais.tipo("obrigado"));
        assertEquals("volume", ComandosLocais.tipo("aumenta o volume"));
    }

    @Test public void perguntasDeNegocioVaoParaAHelena() {
        assertNull(ComandosLocais.tipo("quanto tá uma soleira de 1,20 por 13 no preto São Gabriel sem acabamento?"));
        assertNull(ComandosLocais.tipo("quem me deve?"));
        assertNull(ComandosLocais.tipo("agenda de amanhã"));
        assertNull(ComandosLocais.tipo("gastei 110 reais em tubo de ferro"));
        assertNull(ComandosLocais.tipo("o Hugo pediu pra faltar hoje, desconta dos extras"));
    }
}
