package com.hrmarmores.helena;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.view.View;

/**
 * Orbe da Helena — o botão grande de falar, que mostra o estado:
 * parada (respira devagar), ouvindo (anéis que crescem com a SUA voz), pensando (arco girando),
 * falando (ondas no ritmo da voz DELA). O nível vem do microfone/da voz de verdade.
 */
public class OrbeView extends View {

    private int fase = HelenaMotor.PARADA;
    private float alvo, nivel, giro;
    private long t0 = System.currentTimeMillis();
    private boolean parado;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF arco = new RectF();

    public OrbeView(Context c) { super(c); setClickable(true); setFocusable(true); }

    void semMovimento(boolean v) { parado = v; invalidate(); }

    void fase(int f) {
        fase = f;
        String d = f == HelenaMotor.OUVINDO ? "Ouvindo. Toque para parar" : f == HelenaMotor.PENSANDO ? "Pensando. Toque para parar"
                : f == HelenaMotor.FALANDO ? "Falando. Toque para parar" : f == HelenaMotor.CONECTANDO ? "Conectando" : "Falar com a Helena";
        setContentDescription(d);
        invalidate();
    }

    void nivel(float n) { alvo = Math.max(0, Math.min(1, n)); if (parado) invalidate(); }

    @Override
    protected void onDraw(Canvas c) {
        float w = getWidth(), h = getHeight(), cx = w / 2, cy = h / 2;
        float r = Math.min(w, h) * 0.30f;
        float t = (System.currentTimeMillis() - t0) / 1000f;
        nivel += (alvo - nivel) * 0.25f; // suaviza, sem tremer

        int ouro = Ui.OURO;
        int base = fase == HelenaMotor.OUVINDO ? 0xFFE0533D : ouro; // ouvindo = gravando (vermelho de "gravando")

        // anéis externos
        p.setStyle(Paint.Style.STROKE);
        if (fase == HelenaMotor.OUVINDO || fase == HelenaMotor.FALANDO) {
            for (int i = 0; i < 3; i++) {
                float k = parado ? 0 : ((t * 0.9f + i / 3f) % 1f);
                float rr = r * (1.05f + 0.55f * k + nivel * 0.35f);
                p.setStrokeWidth(r * 0.05f);
                p.setColor(base);
                p.setAlpha((int) (140 * (1 - k) * (0.35f + nivel)));
                c.drawCircle(cx, cy, rr, p);
            }
        } else if (fase == HelenaMotor.PENSANDO || fase == HelenaMotor.CONECTANDO) {
            giro = parado ? 0 : (giro + 6) % 360;
            float rr = r * 1.22f;
            arco.set(cx - rr, cy - rr, cx + rr, cy + rr);
            p.setStrokeWidth(r * 0.07f);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(ouro);
            p.setAlpha(220);
            c.drawArc(arco, giro, 90, false, p);
            p.setAlpha(90);
            c.drawArc(arco, giro + 180, 60, false, p);
        } else {
            float k = parado ? 0.5f : (float) (0.5 + 0.5 * Math.sin(t * 1.6));
            p.setStrokeWidth(r * 0.04f);
            p.setColor(ouro);
            p.setAlpha((int) (50 + 60 * k));
            c.drawCircle(cx, cy, r * (1.12f + 0.05f * k), p);
        }

        // esfera
        float esc = 1f + (fase == HelenaMotor.OUVINDO || fase == HelenaMotor.FALANDO ? nivel * 0.12f : 0);
        float re = r * esc;
        p.setStyle(Paint.Style.FILL);
        p.setAlpha(255);
        p.setShader(new RadialGradient(cx - re * 0.3f, cy - re * 0.35f, re * 1.4f,
                clarear(base, 0.35f), escurecer(base, 0.35f), Shader.TileMode.CLAMP));
        c.drawCircle(cx, cy, re, p);
        p.setShader(null);

        // ícone: microfone (parada/ouvindo), quadrado (parar) ou barras (falando)
        p.setColor(Ui.escuro ? 0xFF16110A : 0xFFFFFFFF);
        if (fase == HelenaMotor.FALANDO) {
            float bw = re * 0.12f;
            for (int i = -2; i <= 2; i++) {
                float amp = parado ? 0.5f : (float) (0.35 + 0.65 * Math.abs(Math.sin(t * 7 + i * 1.3)) * (0.3 + nivel));
                float bh = re * 0.9f * Math.min(1, amp);
                c.drawRoundRect(cx + i * bw * 1.6f - bw / 2, cy - bh / 2, cx + i * bw * 1.6f + bw / 2, cy + bh / 2, bw / 2, bw / 2, p);
            }
        } else if (fase == HelenaMotor.PENSANDO || fase == HelenaMotor.CONECTANDO) {
            float q = re * 0.28f;
            c.drawRoundRect(cx - q, cy - q, cx + q, cy + q, q * 0.3f, q * 0.3f, p);
        } else {
            float mw = re * 0.26f, mh = re * 0.46f;
            c.drawRoundRect(cx - mw / 2, cy - mh * 0.75f, cx + mw / 2, cy + mh * 0.25f, mw / 2, mw / 2, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(re * 0.06f);
            arco.set(cx - mw * 0.9f, cy - mh * 0.45f, cx + mw * 0.9f, cy + mh * 0.45f);
            c.drawArc(arco, 20, 140, false, p);
            c.drawLine(cx, cy + mh * 0.45f, cx, cy + mh * 0.68f, p);
            p.setStyle(Paint.Style.FILL);
        }

        if (!parado && isShown()) postInvalidateOnAnimation();
    }

    private static int clarear(int c, float f) {
        int r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
        return 0xFF000000 | (int) (r + (255 - r) * f) << 16 | (int) (g + (255 - g) * f) << 8 | (int) (b + (255 - b) * f);
    }

    private static int escurecer(int c, float f) {
        int r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
        return 0xFF000000 | (int) (r * (1 - f)) << 16 | (int) (g * (1 - f)) << 8 | (int) (b * (1 - f));
    }
}
