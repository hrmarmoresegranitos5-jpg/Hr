// ═══════════════════════════════════════════════════════════════════
// app-entrada.js v1 — abertura animada do app + sons e toques suaves
//   • Abertura: logo com anel dourado girando, veios de mármore animados, nome letra a letra,
//     barra de carregamento ligada ao carregamento real; some quando o app termina de carregar.
//     Completa só na 1ª abertura da sessão; depois (ou num recarregamento do app) é rápida.
//   • Sons sintetizados (sem arquivos): toque nos botões, troca de tela, sucesso, chegada.
//     Botão 🔊 no topo da tela inicial liga/desliga (fica salvo). Vibração curtinha no Android.
//   • Telas e cartões entram com animação.
// ═══════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.__hrEntrada) return; window.__hrEntrada = true;

  // ── SONS ──────────────────────────────────────────────────────────
  var ctx = null, ultimoTap = 0, ultimaTela = 0;
  function ligado() { try { return localStorage.getItem('hr_sons') !== '0'; } catch (e) { return true; } }
  function ac() {
    if (!ctx) { try { var C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); } catch (e) {} }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function tom(freq, ini, dur, vol, tipo, ate) {
    var c = ac(); if (!c || c.state !== 'running') return;
    var t = c.currentTime + (ini || 0), o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function sopro(dur, vol) { // "whoosh" de ruído filtrado
    var c = ac(); if (!c || c.state !== 'running') return;
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  var SOM = {
    tap: function () { if (!ligado() || Date.now() - ultimoTap < 60) return; ultimoTap = Date.now(); tom(1650, 0, 0.045, 0.035, 'sine', 1200); vib(6); },
    tela: function () { if (!ligado() || Date.now() - ultimaTela < 300) return; ultimaTela = Date.now(); sopro(0.22, 0.05); },
    sucesso: function () { if (!ligado()) return; tom(784, 0, 0.16, 0.05); tom(1175, 0.09, 0.26, 0.045); vib(12); },
    erro: function () { if (!ligado()) return; tom(330, 0, 0.18, 0.05, 'triangle'); tom(247, 0.12, 0.26, 0.05, 'triangle'); vib([20, 40, 20]); },
    chegada: function () { // sino suave: acorde dourado (mi – si – mi agudo) com harmônicos
      if (!ligado()) return;
      [[659.3, 0], [987.8, 0.11], [1318.5, 0.22]].forEach(function (n) { tom(n[0], n[1], 1.4, 0.045); tom(n[0] * 2.01, n[1], 0.7, 0.012); });
    },
    ligado: ligado,
    alternar: function () { var v = !ligado(); try { localStorage.setItem('hr_sons', v ? '1' : '0'); } catch (e) {} if (v) { ac(); SOM.sucesso(); } return v; },
  };
  function vib(p) { try { if (ligado() && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  window.HRSom = SOM;

  // toque em botão → clique suave (o 1º toque também destrava o áudio do navegador)
  document.addEventListener('pointerdown', function (e) {
    ac();
    var el = e.target && e.target.closest && e.target.closest('button, .btn, [onclick], .sp2-q-btn, .sp-cat-btn, .tab, a, label, select, input[type=checkbox], input[type=radio]');
    if (el) SOM.tap();
  }, { passive: true, capture: true });

  // ── ABERTURA ──────────────────────────────────────────────────────
  var ov = document.getElementById('hrIntro'); if (!ov) return;
  // v6: abertura completa só na 1ª vez do dia (antes era a cada vez que o app abria, 3 s travando com o app carregando)
  var rapida = false; try { var _dia = new Date().toDateString(); rapida = sessionStorage.getItem('hr_intro') === '1' || localStorage.getItem('hr_intro_dia') === _dia; sessionStorage.setItem('hr_intro', '1'); localStorage.setItem('hr_intro_dia', _dia); } catch (e) {} // v4: marca já no começo — se o app recarregar sozinho (versão nova) no meio da abertura, ela não começa de novo
  // v8: abertura nova (Padrão HR 55 suave). O desenho e o movimento ficam no topo do index.html; aqui só decide a hora de sair.
  var t0 = Date.now(), MIN = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches ? 700 : document.documentElement.classList.contains('ab-volta') ? 250 : rapida ? 1000 : 2150, saiu = false; // v9: conta a partir do momento em que a logo começou a ser cortada (hrAbT0, no index.html)
  function pronto() { var a = document.getElementById('sApp'), i = document.getElementById('hrInicio'), p = document.querySelector('.pg.on'); return document.readyState === 'complete' && a && a.classList.contains('on') && p && (p.id !== 'pg12' || (i && i.children.length)); }
  function sair() {
    if (saiu) return; saiu = true;
    document.documentElement.classList.add('hr-entrou'); // o app aparece por baixo, já pintado
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () {
      ov.classList.add('saindo'); if (!rapida) SOM.chegada();
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (window.hrAbFim) window.hrAbFim(); window.dispatchEvent(new Event('hr:entrou')); } catch (e) {} }, 580);
    }, 60); }); });
  }
  // só sai quando a tela inicial está desenhada e o celular parou de engasgar (3 quadros seguidos em dia)
  var bons = 0, ant = 0;
  (function ve(t) { if (saiu) return; bons = ant && t - ant < 40 && pronto() ? bons + 1 : 0; ant = t; if (performance.now() > 9000 || (bons >= 3 && Date.now() - (window.hrAbT0 || t0 + 500) >= MIN)) sair(); else requestAnimationFrame(ve); })(0);
  setTimeout(sair, 9000); // nunca prende o usuário na abertura
  ov.addEventListener('click', function () { ac(); MIN = 0; });

  // ── DEPOIS DE ENTRAR: botão de som, troca de tela com som, sucesso nos avisos ──
  function depois() {
    var hdr = document.querySelector('.sp2-hdr');
    if (hdr && !document.getElementById('hrSomBt')) {
      var b = document.createElement('button'); b.id = 'hrSomBt'; b.type = 'button'; b.setAttribute('aria-label', 'Sons do app');
      var pinta = function () { b.textContent = SOM.ligado() ? '🔊' : '🔇'; };
      pinta(); b.onclick = function (e) { e.stopPropagation(); SOM.alternar(); pinta(); };
      hdr.appendChild(b);
    }
    if (typeof window.openApp === 'function' && !window.openApp.__som) { var o = window.openApp; window.openApp = function () { SOM.tela(); return o.apply(this, arguments); }; window.openApp.__som = true; }
    if (typeof window.voltarSplash === 'function' && !window.voltarSplash.__som) { var vs = window.voltarSplash; window.voltarSplash = function () { SOM.tela(); return vs.apply(this, arguments); }; window.voltarSplash.__som = true; }
    if (typeof window.go === 'function' && !window.go.__som) { var gg = window.go; window.go = function () { SOM.tela(); return gg.apply(this, arguments); }; window.go.__som = true; }
    if (typeof window.toast === 'function' && !window.toast.__som) {
      var tt = window.toast;
      window.toast = function (m) { var s = String(m || ''); if (/✓|✅|sucesso|salv|enviad|registrad|pronto/i.test(s)) SOM.sucesso(); else if (/⚠|❌|erro|falh|não (deu|foi|consegui)/i.test(s)) SOM.erro(); return tt.apply(this, arguments); };
      window.toast.__som = true;
    }
  }
  window.addEventListener('hr:entrou', function () { setTimeout(depois, 50); });
  window.addEventListener('load', function () { setTimeout(depois, 1500); });
})();
