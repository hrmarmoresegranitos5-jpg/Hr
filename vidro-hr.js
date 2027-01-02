/* vidro-hr.js: repinta no Padrão HR 59 o que os módulos antigos desenham (cores no próprio elemento e emoji como ícone).
   pinta(prop, valor) é a mesma regra usada por ferramentas/pintar-css.mjs nos arquivos .css.
   Não mexe em: folha branca (relatórios, PDF, orçamento), conversas com clientes, campos de texto e o que tiver data-cru. */
(function (G) {
  'use strict';
  var RE = /#[0-9a-f]{3,8}\b|rgba?\([^)]+\)/gi;
  function ler(c) {
    var r, g, b, a = 1, m;
    if (c[0] === '#') { var h = c.slice(1); if (h.length === 3 || h.length === 4) h = h.replace(/./g, '$&$&'); if (h.length !== 6 && h.length !== 8) return null; r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); if (h.length === 8) a = parseInt(h.slice(6), 16) / 255; }
    else { m = c.match(/[\d.]+%?/g); if (!m || m.length < 3) return null; r = +m[0]; g = +m[1]; b = +m[2]; if (m[3] != null) a = /%/.test(m[3]) ? parseFloat(m[3]) / 100 : +m[3]; }
    if (isNaN(r + g + b + a)) return null;
    var x = Math.max(r, g, b) / 255, n = Math.min(r, g, b) / 255, l = (x + n) / 2, d = x - n, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, t = 0;
    if (d) { var R = r / 255, V = g / 255, B = b / 255; t = x === R ? ((V - B) / d + 6) % 6 : x === V ? (B - R) / d + 2 : (R - V) / d + 4; t *= 60; }
    return { h: t, s: s, l: l, a: a, d: d };
  }
  function fam(c) { if (c.d < .09) return 'cinza'; if (c.h < 20 || c.h > 335) return 'verm'; if (c.h < 68) return 'ouro'; if (c.h < 175) return 'verde'; return 'azul'; }
  function texto(c) {
    var f = fam(c);
    if (c.a < .05) return null;
    if (c.l > .84) return c.a < .5 ? 'var(--hr-fraco)' : c.a < .85 ? 'var(--hr-suave)' : 'var(--hr-tinta)';
    if (c.l < .2) return 'var(--hr-inv)';
    if (f === 'verde') return 'var(--hr-ok)'; if (f === 'verm') return 'var(--hr-ruim)'; if (f === 'azul') return c.d < .16 ? 'var(--hr-suave)' : 'var(--hr-info)';
    if (f === 'ouro' && c.d > .2) return c.a < .6 ? 'var(--hr-suave)' : (c.s > .85 && c.h > 28 && c.h < 46) ? 'var(--hr-aviso)' : 'var(--hr-tinta)';
    return c.l > .62 ? 'var(--hr-suave)' : 'var(--hr-fraco)';
  }
  function fundo(c) {
    var f = fam(c);
    if (c.a < .02) return 'transparent';
    if (c.l > .97 && c.a > .9) return null;                                   // branco cheio: folha de documento
    if (c.l < .03 && f === 'cinza') return c.a > .9 ? 'var(--hr-fundo)' : c.a > .45 ? 'var(--hr-veu)' : 'var(--hr-campo)';
    if (f === 'ouro' && c.a > .55 && c.l > .27) return 'var(--hr-tinta)';
    if (f === 'verde' && c.d > .07) return 'var(--hr-ok-f)'; if (f === 'verm' && c.d > .1) return 'var(--hr-ruim-f)'; if (f === 'azul' && c.d > .2) return 'var(--hr-info-f)';
    if (c.l < .24) return c.a > .6 ? 'var(--hr-sup)' : 'var(--hr-campo)';
    if (c.a < .5) return 'var(--hr-campo)';
    return f === 'cinza' ? 'var(--hr-sup2)' : 'var(--hr-campo)';
  }
  function borda(c) { var f = fam(c); if (c.a < .02) return 'transparent'; return f === 'verde' ? 'var(--hr-ok-l)' : f === 'verm' ? 'var(--hr-ruim-l)' : f === 'azul' && c.d > .16 ? 'var(--hr-info-l)' : 'var(--hr-linha)'; }
  function troca(v, fn) { return v.replace(RE, function (t) { var c = ler(t); if (!c) return t; return fn(c) || t; }); }
  function pinta(p, v) {
    if (!v || !/#|rgb/i.test(v) || p.indexOf('--') === 0) return v;
    if (/^(color|caret-color|-webkit-text-fill-color|fill|stroke|text-decoration-color)$/.test(p)) return troca(v, texto);
    if (p === 'background' || p === 'background-color' || p === 'background-image') {
      if (/url\(/i.test(v)) return v;
      if (/gradient\(/i.test(v)) {
        var cs = (v.match(RE) || []).map(ler).filter(Boolean); if (!cs.length) return v;
        if (cs.every(function (c) { return c.l > .8 && c.a > .9; })) return v;
        var m = cs.map(fundo), k = m.indexOf('var(--hr-tinta)') >= 0 ? 'var(--hr-tinta)' : m.filter(function (x) { return x && x !== 'transparent'; })[0] || 'transparent';
        if (/radial|conic/i.test(v) || cs.some(function (c) { return c.a < .02; })) return p === 'background' ? 'transparent' : 'none';
        return p === 'background' ? k : 'linear-gradient(' + k + ',' + k + ')';
      }
      return troca(v, fundo);
    }
    if (/^(border|outline|column-rule)/.test(p)) return troca(v, borda);
    if (p === 'box-shadow' || p === 'text-shadow') { var q = (v.match(RE) || []).map(ler).filter(Boolean); return q.some(function (c) { return fam(c) !== 'cinza' && c.l > .12; }) ? 'none' : troca(v, function (c) { return c.l < .2 && c.a < 1 && c.a > .04 ? 'rgb(0 0 0 / calc(' + +c.a.toFixed(2) + '*var(--hr-f,1)))' : null; }); }
    return v;
  }
  // regras do bloco inteiro: sem maiúscula espaçada, letra de no mínimo 12px, e fundo de tinta sempre com letra invertida
  function bloco(le, poe) {
    var u = /uppercase/.test(le('text-transform')), e = le('letter-spacing'), f = le('font-size'), b = le('background') + le('background-color') + le('background-image'), m = f.match(/^([\d.]+)(px|rem|em)$/);
    if (u) poe('text-transform', 'none'); if (e && (u || parseFloat(e) > (/px/.test(e) ? .7 : .04))) poe('letter-spacing', '0');
    if (m && m[2] !== 'em' && +m[1] > 0 && +m[1] * (m[2] === 'rem' ? 16 : 1) < 12) poe('font-size', m[2] === 'rem' ? '.75rem' : '12px');
    if (/^(linear-gradient\()?var\(--hr-tinta\)/.test(b.replace(/initial|transparent|none/g, '').trim()) && (!le('color') || /--hr-(tinta|suave|fraco)|--gold/.test(le('color')))) poe('color', 'var(--hr-inv)');
  }
  G.HRPinta = { pinta: pinta, bloco: bloco };
  if (typeof document === 'undefined') return;

  /* ── ícones de linha no lugar de emoji ── */
  var I = {
    nuvem: 'M7 18a4 4 0 01-.5-8A5.500 5.500 0 0117 9.500 3.800 3.800 0 0117 18z', escudo: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', sacola: 'M4 5h2l2 10h9l2-7H7M9 19v.01M16 19v.01', fabrica: 'M3 20V10l5 3v-3l5 3V6l8 4v10z', mic: 'M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4', globo: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', aberto: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 016.800-1', volta: 'M9 6L4 11l5 5M4 11h10a5 5 0 010 10h-2', filma: 'M3 7h12v10H3zM15 11l6-3v8l-6-3z',
    casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', dinheiro: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 9v0M18 15v0', nota: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7', lista: 'M5 4h14v17H5zM9 9h6M9 13h6M9 17h4',
    agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', fone: 'M6 3h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z', fala: 'M4 5h16v11H9l-5 4z', robo: 'M5 8h14v11H5zM12 8V4M9 13v0M15 13v0M9.5 16h5', gente: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.200 2.600 3.5 5.5',
    alerta: 'M12 4l9 16H3zM12 10v4M12 17v0', relogio: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', certo: 'M5 12.5l4.5 4.5L19 7', xis: 'M6 6l12 12M18 6L6 18', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', ferramenta: 'M14 6a4 4 0 005 5l-9 9-4-4 9-9zM15 5l3-2 3 3-2 3', regua: 'M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l2 2M5 13l2 2',
    cadeado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', som: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6', lupa: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', lapis: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', lixo: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', grafico: 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6', caixa: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14', foto: 'M4 7h4l2-3h4l2 3h4v12H4zM12 10a3 3 0 100 6 3 3 0 000-6z', celular: 'M7 3h10v18H7zM11 18h2', cartao: 'M3 6h18v12H3zM3 10h18M6 15h4', pedra: 'M5 9l5-5h7l3 6-4 9H8l-5-5zM10 4l2 7M20 10l-8 1-4 8M12 11l-9 3', agua: 'M5 9V6a3 3 0 016 0M3 12h18l-2 7H5zM8 6h6', engrenagem: 'M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100', local: 'M12 21c5-6 7-9 7-12a7 7 0 10-14 0c0 3 2 6 7 12zM12 6.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z', carro: 'M3 7h11v10H3zM14 10h4l3 3v4h-7M7 17a2 2 0 100 .01M17 17a2 2 0 100 .01', tv: 'M3 5h18v12H3zM9 21h6', olho: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z', raio: 'M13 3L5 14h6l-1 7 8-11h-6z', lampada: 'M9 18h6M10 21h4M8 14a6 6 0 118 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z', pino: 'M9 3h6l-1 7 3 3H7l3-3zM12 13v8', enviar: 'M4 12l16-8-6 16-3-6z', dir: 'M5 12h14M13 6l6 6-6 6', gira: 'M20 12a8 8 0 11-2.5-5.800M20 4v5h-5', estrela: 'M12 4l2.5 5.200 5.5.7-4 3.900 1 5.700-5-2.800-5 2.800 1-5.700-4-3.900 5.5-.7z', pausa: 'M8 5v14M16 5v14', clipe: 'M8 12l6-6a3 3 0 014 4l-8 8a5 5 0 01-7-7l8-8'
  };
  var E = { '👑':'aberto','🔓':'aberto','🎉':'estrela','🗂':'caixa','☁':'nuvem','🔥':'alerta','🟡':'alerta','🏆':'estrela','📹':'filma','🧠':'lampada','🧮':'lista','↩':'volta','🎂':'estrela','🏛':'casa','🛡':'escudo','📁':'caixa','🛒':'sacola','🧭':'local','🏭':'fabrica','✨':'estrela','🎙':'mic','🌐':'globo','⚰':'pedra','🏢':'casa', '🏠':'casa','💰':'dinheiro','💵':'dinheiro','💸':'dinheiro','🤑':'dinheiro','💲':'dinheiro','🧾':'nota','📄':'nota','📃':'nota','📑':'nota','📜':'nota','📋':'lista','📝':'lista','🗒':'lista','📅':'agenda','📆':'agenda','🗓':'agenda','📞':'fone','☎':'fone','💬':'fala','🗨':'fala','🤖':'robo','👥':'gente','👷':'gente','👤':'gente','🧑':'gente','👨':'gente','🤝':'gente','⚠':'alerta','🚨':'alerta','❗':'alerta','🔴':'alerta','⏳':'relogio','⏰':'relogio','⏱':'relogio','🕐':'relogio','🕗':'relogio','✅':'certo','✔':'certo','✓':'certo','☑':'certo','❌':'xis','✖':'xis','✕':'xis','✗':'xis','➕':'mais','➖':'menos','🛠':'ferramenta','🔧':'ferramenta','🔨':'ferramenta','🔩':'ferramenta','⚒':'ferramenta','📐':'regua','📏':'regua','✂':'regua','🔒':'cadeado','🔓':'cadeado','🔐':'cadeado','🔑':'cadeado','🔊':'som','🔔':'som','🔍':'lupa','🔎':'lupa','✏':'lapis','✍':'lapis','🖊':'lapis','🗑':'lixo','📊':'grafico','📈':'grafico','📉':'grafico','📦':'caixa','📥':'baixar','⬇':'baixar','💾':'baixar','📷':'foto','📸':'foto','🖼':'foto','📱':'celular','💳':'cartao','🏦':'cartao','🪨':'pedra','💎':'pedra','🚰':'agua','🚿':'agua','🛁':'agua','💧':'agua','⚙':'engrenagem','📍':'local','🚚':'carro','🚗':'carro','⛽':'carro','📺':'tv','🖥':'tv','👁':'olho','⚡':'raio','💡':'lampada','📌':'pino','📤':'enviar','📨':'enviar','✉':'enviar','🔄':'gira','🔁':'gira','⭐':'estrela','🌟':'estrela','⏸':'pausa','📎':'clipe','🔗':'clipe' };
  var RX = /(?:\p{Extended_Pictographic}|[✓✔✕✖✗➕➖])(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Modifier})*/gu;
  function icone(n) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'hr-i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', I[n]); s.appendChild(p); return s; }
  G.HRPinta.icone = function (n, c) { return '<svg class="hr-i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (I[n] || I.lista) + '"/></svg>'; };
  var CRU = '[data-cru],#nav,textarea,input,select,option,script,style,svg,canvas,[contenteditable],[class*="msg"],[class*="bolha"],[class*="bubble"],[class*="conv"],.catalogo-cliente';
  // "1 boleto(s) pago(s)" vira "1 boleto pago"; "3 item(ns)" vira "3 itens"
  function plural(v) { return v.replace(/(\d+)((?: [^\s\d()]+(?:\((?:s|es|ns|ões)\))?)+)/g, function (m, n, r) { return n + (+n === 1 ? r.replace(/\((s|es|ns|ões)\)/g, '') : r.replace(/m\(ns\)/g, 'ns').replace(/ão\(ões\)/g, 'ões').replace(/\((s|es)\)/g, '$1')); }); }
  G.HRPinta.plural = plural;
  function emoji(t) {
    var v = t.nodeValue, pai = t.parentElement; if (!v || !pai) return;
    // travessão na tela (princípio 57): rótulo curto ou com valor vira ponto; frase vira vírgula. Só o que aparece; o dado guardado não muda.
    if (/(^|\S) — \S/.test(v) && !pai.closest(CRU + ',h1[contenteditable],#pBody,.pdf,[data-doc]')) t.nodeValue = v = v.replace(/^ — (?=\S)/, ', ').replace(/(\S) — (?=\S)/g, v.trim().length < 46 || /R\$|\d{2}\/\d{2}/.test(v) ? '$1 · ' : '$1, ');
    if (/\d [^\n]*\((s|es|ns|ões)\)/.test(v) && !pai.closest(CRU)) t.nodeValue = v = plural(v);
    if (!(RX.lastIndex = 0, RX.test(v))) return; if (pai.closest(CRU)) return;
    RX.lastIndex = 0; var f = document.createDocumentFragment(), u = 0, m;
    while ((m = RX.exec(v))) { var base = String.fromCodePoint(m[0].codePointAt(0)); if (/[©®™↗↘]/.test(base)) continue; if (m.index > u) f.appendChild(document.createTextNode(v.slice(u, m.index))); if (E[base]) f.appendChild(icone(E[base])); u = m.index + m[0].length; if (!E[base] && v[u] === ' ') u++; }
    if (!u) return; if (u < v.length) f.appendChild(document.createTextNode(v.slice(u))); t.parentNode.replaceChild(f, t);
  }
  function estilo(st) { if (/text/.test(st.webkitBackgroundClip || st.backgroundClip || '')) { st.background = 'none'; st.webkitTextFillColor = 'currentColor'; } for (var i = st.length - 1; i >= 0; i--) { var p = st[i]; if (p.indexOf('--') === 0) continue; var v = st.getPropertyValue(p), n = pinta(p, v); if (n !== v) st.setProperty(p, n, st.getPropertyPriority(p)); } bloco(function (p) { return st.getPropertyValue(p) || ''; }, function (p, v) { st.setProperty(p, v, st.getPropertyPriority(p)); }); }
  function branco(e) { var b = e.style && (e.style.backgroundColor || e.style.background); return b && /^(#fff(fff)?|white|rgb\(255, 255, 255\))$/i.test(b.trim()); }
  function elem(e) {
    if (e.nodeType !== 1) return; if (e.tagName === 'STYLE') { if (!e.closest('[data-cru]')) folha(e); return; }
    if (e.closest('[data-cru]') || /\b(csw|tx-)/.test(e.className && e.className.baseVal === undefined ? e.className : '')) return;
    if (branco(e)) { e.setAttribute('data-cru', ''); return; }
    if (e.placeholder && /[^\x00-\u024f]/.test(e.placeholder)) { var ph = e.placeholder.replace(RX, '').replace(/^\s+/, ''); if (ph !== e.placeholder) e.placeholder = ph; }
    if (e.style && e.style.length) estilo(e.style);
  }
  function arvore(r) {
    if (r.nodeType === 3) { emoji(r); return; } if (r.nodeType !== 1) return; elem(r); if (r.hasAttribute('data-cru')) return;
    var l = r.querySelectorAll('[style],style,[placeholder]'), i; for (i = 0; i < l.length; i++) elem(l[i]);
    var w = document.createTreeWalker(r, 4), t, ts = []; while ((t = w.nextNode())) if (t.nodeValue && /[^\x00-\u024f]|\d .*\((?:s|es|ns|ões)\)/.test(t.nodeValue)) ts.push(t); ts.forEach(emoji);
  }
  function folha(s) { try { if (!s.sheet || s._hr === s.sheet.cssRules.length) return; (function anda(rs) { for (var i = 0; i < rs.length; i++) { if (rs[i].style) estilo(rs[i].style); if (rs[i].cssRules && rs[i].cssRules.length) anda(rs[i].cssRules); } })(s.sheet.cssRules); s._hr = s.sheet.cssRules.length; } catch (e) {} }
  var ob = new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'attributes') elem(m.target); else if (m.type === 'characterData') emoji(m.target); else for (var j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j].isConnected) arvore(m.addedNodes[j]); }
  });
  if (localStorage.getItem('hr_vidro_off') === '1') return;
  document.documentElement.classList.add('hr-vidro');
  ob.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'], characterData: true });
  if (document.body) arvore(document.body);
})(typeof window !== 'undefined' ? window : globalThis);
