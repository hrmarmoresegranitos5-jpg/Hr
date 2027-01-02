/* Apresentação guiada com voz — Padrão HR 49 e 56 (docs/PADRAO-VISUAL-HR.md).
   HRVoz: narra cada passo. Usa a voz gravada (voz/<código>.mp3, gerada pelo GitHub a partir de midia/roteiro-apresentacao.json)
          e, se a fala ainda não foi gravada, uma voz natural do aparelho; não havendo, fica em silêncio (Hangel, 22/12: nada de voz robótica).
   HRTour: cartão de apresentação + card de 1 linha "como funciona", para sistemas que ainda não têm os seus.
   Uso: <link apresentacao.css> + <script src="../kit/apresentacao/apresentacao.js"> */
(function () {
  'use strict';
  const base = new URL('./', document.currentScript.src).href, K = 'hr_voz';
  const ler = () => { try { return localStorage.getItem(K); } catch { return null; } };
  let gravadas = new Set(), audio = null, som = null, ultimo = '', vez = 0;
  const pronta = fetch(base + 'voz/lista.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(l => { gravadas = new Set(l); }).catch(() => { });

  // tira o que não se lê (QR, emoji, HTML) e escreve por extenso o que a voz erraria
  function limpar(html) {
    const d = new DOMParser().parseFromString(String(html).replace(/<br\s*\/?>/gi, '. '), 'text/html').body;
    d.querySelectorAll('svg,.tour-qr,[data-mudo]').forEach(e => e.remove());
    return d.textContent.replace(/(\d)\*/g, '$1 asterisco').replace(/\*/g, ' asterisco ').replace(/\bPDV\b/g, 'P D V').replace(/\bPIN\b/g, 'pin').replace(/\bOS\b/g, 'ordem de serviço').replace(/\bF(\d+)\b/g, 'F $1').replace(/\bR\$\s?/g, '')
      .replace(/[\p{Extended_Pictographic}\u{FE0F}→▶•]/gu, ' ').replace(/\s+/g, ' ').replace(/([?!.,:])(\s*[.])+/g, '$1').replace(/\s+([?!.,:])/g, '$1').trim();
  }
  const codigo = t => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(t)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const pinta = () => document.querySelectorAll('[data-hrv]').forEach(b => { const on = HRVoz.ligada(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.title = on ? 'Desligar a voz' : 'Ligar a voz'; b.querySelector('span').textContent = on ? 'Voz ligada' : 'Voz desligada'; });
  const falando = v => document.documentElement.classList.toggle('hrv-falando', v);

  const HRVoz = window.HRVoz = {
    padrao: true,   // na demonstração já vem ligada; no sistema de verdade o app põe false
    limpar, codigo, falas: {},
    ligada: () => { const v = ler(); return v == null ? HRVoz.padrao : v === '1'; },
    ligar(on) { try { localStorage.setItem(K, on ? '1' : '0'); } catch { } if (on) tocar(ultimo); else HRVoz.parar(); pinta(); },
    botao: () => { const on = HRVoz.ligada(); return `<button type="button" class="hrv ${on ? 'on' : ''}" data-hrv aria-pressed="${on}" title="${on ? 'Desligar a voz' : 'Ligar a voz'}"><i aria-hidden="true"><b></b><b></b><b></b><b></b></i><span>${on ? 'Voz ligada' : 'Voz desligada'}</span></button>`; },
    dizer(html) { const t = limpar(html); ultimo = t; HRVoz.falas[codigo(t)] = t; HRVoz.parar(); if (HRVoz.ligada()) tocar(t); },
    // iPhone: o som só toca sozinho no elemento que a pessoa já tocou uma vez; por isso é sempre o mesmo
    destrava() { som = som || new Audio(); if (som.dataset.ok) return; som.dataset.ok = 1; som.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='; som.play().catch(() => { }); },
    pausar(on) { if (!audio) return; if (on) { audio.pause(); falando(false); } else if (!audio.ended) audio.play().catch(() => { }); },
    estado: () => audio ? { t: audio.currentTime, d: audio.duration || 0, fim: audio.ended } : null,
    parar() { vez++; if (audio) { audio.pause(); audio = null; } try { speechSynthesis.cancel(); } catch { } falando(false); },
  };
  async function tocar(t) {
    if (!t) return; HRVoz.parar(); const eu = vez;
    await Promise.race([pronta, new Promise(r => setTimeout(r, 800))]); if (eu !== vez) return;
    const c = codigo(t);
    if (gravadas.has(c)) {
      const a = audio = som || new Audio(); a.src = `${base}voz/${c}.mp3`;
      a.onplaying = () => eu === vez && falando(true); a.onended = () => eu === vez && falando(false); a.onerror = () => { if (eu === vez) { audio = null; aparelho(t, eu); } };
      a.play().catch(e => { if (eu === vez && e.name !== 'NotAllowedError' && e.name !== 'AbortError' && !a.error) aparelho(t, eu); });
    } else aparelho(t, eu);
  }
  function aparelho(t, eu) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = 1.05; u.pitch = 1.08;
    const vs = speechSynthesis.getVoices().filter(v => /^pt[-_]BR/i.test(v.lang)), v = vs.find(v => /natural|online|neural|premium|enhanced|aprimorad/i.test(v.name)); if (!v) return; u.voice = v; // só voz natural: sem ela fica o texto na tela, nunca a voz robótica do aparelho
    u.onstart = () => eu === vez && falando(true); u.onend = u.onerror = () => eu === vez && falando(false);
    speechSynthesis.speak(u);
  }
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-hrv]'); if (b) { e.stopPropagation(); HRVoz.ligar(!HRVoz.ligada()); } }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) HRVoz.parar(); });
  addEventListener('pagehide', () => HRVoz.parar());

  // ---------- cartão da apresentação ----------
  const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l10.500-6.500z" fill="currentColor"/></svg>';
  const LAMP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.600 10.800c.7.6 1.100 1.300 1.100 2.200h5c0-.9.4-1.600 1.100-2.200A6 6 0 0 0 12 3z"/></svg>';
  let P = null, n = 0, min = false, ao = {}, t0 = 0;
  const cards = {};
  const visivel = q => q && [...document.querySelectorAll(q)].find(e => e.getClientRects().length);
  const guarda = id => 'hrt_aj_' + location.pathname.split('/').slice(-2)[0] + '_' + id;
  const semMov = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const limpa = () => document.querySelectorAll('.hrt-alvo').forEach(e => e.classList.remove('hrt-alvo'));
  function lugar() {
    const el = document.getElementById('hrt'); if (!el || min) return; el.classList.remove('em-cima');
    const a = document.querySelector('.hrt-alvo'); if (!a) return; const r = a.getBoundingClientRect();
    if (r.top + r.height / 2 > innerHeight * .5 && r.height < innerHeight * .7) el.classList.add('em-cima');
  }
  function aponta(rola) { limpa(); const a = visivel(P?.[n]?.alvo); if (a) { a.classList.add('hrt-alvo'); if (rola) a.scrollIntoView({ block: 'nearest', behavior: semMov() ? 'auto' : 'smooth' }); } lugar(); }
  function mostra(i, calado) {
    n = Math.max(0, Math.min(P.length - 1, i)); const p = P[n], fim = n === P.length - 1;
    try { p.antes?.(); } catch (e) { console.warn('apresentação', e); }
    let el = document.getElementById('hrt'); if (!el) { el = document.createElement('div'); el.id = 'hrt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Apresentação'); document.body.append(el); }
    el.className = min ? 'compacto' : '';
    el.innerHTML = `<div class="hrt-cab"><span>Apresentação · ${n + 1}/${P.length}</span>${HRVoz.botao()}<button class="hrt-ic" data-h="min" aria-label="${min ? 'Abrir' : 'Minimizar'}">${min ? '▴' : '▾'}</button><button class="hrt-ic" data-h="x" aria-label="Fechar">✕</button></div>
      <div class="hrt-bar"><i style="width:${(n + 1) / P.length * 100}%"></i></div><h3>${p.t}</h3><div class="hrt-x">${p.x}</div>
      <div class="hrt-bts">${n ? '<button data-h="ant">Voltar</button>' : ao.convite ? '<button data-h="x">Explorar</button>' : '<span></span>'}<button class="pri" data-h="prox">${fim ? 'Terminar' : n || !ao.convite ? 'Próximo' : 'Começar'}</button></div>`;
    el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = b.dataset.h; if (h === 'x' || (h === 'prox' && fim)) return HRTour.fechar(); if (h === 'min') { min = !min; return mostra(n, true); } mostra(n + (h === 'ant' ? -1 : 1)); });
    if (!calado) HRVoz.dizer(p.voz || `${p.t}. ${p.x}`);
    setTimeout(() => { if (P) { aponta(true); setTimeout(lugar, 450); } }, 140);
    clearInterval(t0); t0 = setInterval(() => { if (P && P[n]?.alvo && !document.querySelector('.hrt-alvo')) aponta(false); }, 700);   // a tela se redesenhou: aponta de novo
  }
  const HRTour = window.HRTour = {
    aberto: () => !!P,
    iniciar(passos, op = {}) { P = passos.filter(p => !p.se || p.se()); if (!P.length) { P = null; return; } ao = op; min = false; ao.abriu?.(); mostra(0); },
    fechar() { if (!P) return; P = null; clearInterval(t0); limpa(); HRVoz.parar(); document.getElementById('hrt')?.remove(); const f = ao.fechou; ao = {}; f?.(); },
    // uma vez por visita, a demonstração abre convidando
    convite(passos, op) { try { if (sessionStorage.getItem('hrt_convite')) return; sessionStorage.setItem('hrt_convite', '1'); } catch { } if (!P) HRTour.iniciar(passos, { ...op, convite: true }); },
    botao: () => '<button type="button" class="hrt-bt" data-hrt-ap>' + PLAY + '<span>Apresentação</span></button>',
    geral: null,   // o app informa: () => passos
    // card de 1 linha: {t, l:[frases], passos:[...]}
    card(id, c, redesenha) {
      cards[id] = { ...c, redesenha }; let some = false; try { some = localStorage.getItem(guarda(id)) === '1'; } catch { }
      if (some || P) return '';
      const ab = HRTour._ab === id;
      return `<div class="hrt-card ${ab ? 'aberto' : ''}"><button type="button" class="hrt-cc" data-hrt-tog="${id}" aria-expanded="${ab}"><span class="hrt-lp">${LAMP}</span><b>${c.t}</b><em>${ab ? 'fechar' : 'como funciona'}</em></button>${ab ? `<ul>${c.l.map(x => `<li>${x}</li>`).join('')}</ul><div class="hrt-pe"><button type="button" data-hrt-ok="${id}">Entendi, não mostrar mais</button><button type="button" class="pri" data-hrt-ver="${id}">Me mostrar</button></div>` : ''}</div>`;
    },
    voltar(id) { try { localStorage.removeItem(guarda(id)); } catch { } HRTour._ab = id; },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-hrt-tog],[data-hrt-ok],[data-hrt-ver],[data-hrt-ap]'); if (!b) return; const d = b.dataset;
    if ('hrtAp' in d) return HRTour.geral && HRTour.iniciar(HRTour.geral(), { ...HRTour.op, convite: true });
    const id = d.hrtTog || d.hrtOk || d.hrtVer, c = cards[id]; if (!c) return;
    if (d.hrtTog) HRTour._ab = HRTour._ab === id ? null : id;
    if (d.hrtOk) { try { localStorage.setItem(guarda(id), '1'); } catch { } HRTour._ab = null; }
    if (d.hrtVer) { HRTour._ab = null; HRTour.iniciar(c.passos.filter(p => p.antes || visivel(p.alvo)), HRTour.op); }
    c.redesenha();
  });
  addEventListener('keydown', e => { if (!P || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; if (e.key === 'ArrowRight') { e.preventDefault(); n === P.length - 1 ? HRTour.fechar() : mostra(n + 1); } if (e.key === 'ArrowLeft' && n) { e.preventDefault(); mostra(n - 1); } });
  addEventListener('resize', lugar);
})();
