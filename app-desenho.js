// app-desenho.js — v5: módulos prontos (como no Promob), arrastar cuba/rebaixo/cooktop no desenho e tocar nos números para mudar medidas.
// v3: escreve o projeto como fala (ou dita) e o desenho sai sozinho; botões só em 'Ajustar detalhes'.
// v2: 📐 Projeto 2D sob medida (no padrão dos desenhos da HR)
// Folha retrato com o cabeçalho verde da HR (Cliente, Descrição, Material), peças em perspectiva com traço cinza,
// medidas grandes em verde junto das bordas e as observações embaixo (centro da cuba, rebaixo, saias, frontões).
// Várias peças na mesma folha: pia reta, cozinha em L, lavatório, prateleira, nicho e placas (divisória etc.).
// Sai a lista de peças sozinha e manda para a produção pelo bot (cada peça vira um item com as suas etapas).
(function () {
  var ICS = {"reciclar": "M20 12a8 8 0 0 1-14.6 4.5 M4 12A8 8 0 0 1 18.6 7.5 M19 3v5h-5 M5 21v-5h5","porta": "M6 21V3h10v18 M4 21h16 M13 12h.01","escada": "M4 20h4v-4h4v-4h4V8h4","piscina": "M3 18c2 0 2-1.5 4.5-1.5S9 18 12 18s3-1.5 4.5-1.5S19 18 21 18 M8 15V5a2 2 0 0 1 4 0 M14 15V5a2 2 0 0 1 4 0 M8 10h6", "ruler": "M3 17L17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2", "pia": "M4 13h16v1.5A5.5 5.5 0 0 1 14.5 20h-5A5.5 5.5 0 0 1 4 14.5z M12 13V7a3 3 0 0 1 3-3h1.5 M16.5 4v2.5", "borda": "M4 5h16v5H9v9H4z", "ajustes": "M4 6h9 M17 6h3 M15 4v4 M4 12h3 M11 12h9 M9 10v4 M4 18h11 M19 18h1 M17 16v4", "luz": "M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.8 10.6c.6.5.8 1.2.8 1.9V16h6v-.5c0-.7.2-1.4.8-1.9A6 6 0 0 0 12 3z", "play": "M8 5l11 7-11 7z", "chevD": "M6 9l6 6 6-6", "chevR": "M9 6l6 6-6 6", "x": "M6 6l12 12 M18 6L6 18", "arrowL": "M19 12H5 M11 6l-6 6 6 6", "arrowR": "M5 12h14 M13 6l6 6-6 6", "check": "M5 12.5l4.5 4.5L19 7", "plus": "M12 5v14 M5 12h14", "copy": "M9 9h11v11H9z M5 15H4V4h11v1", "trash": "M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3", "cubo": "M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5", "enviar": "M21 3L10 14 M21 3l-7 18-4-7-7-4z", "camera": "M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "lapis": "M4 20l4-1 11-11-3-3L5 16z M14 6l3 3", "desfaz": "M9 7L4 12l5 5 M4 12h10a5 5 0 0 1 0 10h-2", "imagem": "M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9.5h.01", "impressora": "M7 9V3h10v6 M7 17H5V9h14v8h-2 M7 14h10v7H7z", "pessoa": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0", "fabrica": "M3 21V10l6 4v-4l6 4V5h6v16z M7 17h2 M12 17h2 M17 17h2", "celular": "M8 3h8v18H8z M11 18h2", "lupa": "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4 M8 11h6 M11 8v6", "projeto": "M6 3h9l4 4v14H6z M14 3v5h5 M9 13h6 M9 17h4", "prancheta": "M9 3h6v3H9z M7 4.5H5V21h14V4.5h-2 M9 12h6 M9 16h4", "planta": "M4 4h16v16H4z M4 11h9v9", "alerta": "M12 4l9 16H3z M12 10v4 M12 17h.01", "tesoura": "M6 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M6 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M8.2 9.5L20 18 M8.2 16.5L20 7", "ferramenta": "M14.5 4a4.5 4.5 0 0 0 5.5 5.5L10 19.5a2.1 2.1 0 0 1-3-3z", "chapa": "M3 4h18v16H3z M3 12h10 M13 4v16", "micro": "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3", "quadro": "M5 5h14v14H5z", "salvar": "M5 4h11l3 3v13H5z M8 4v5h7 M8 20v-6h8v6", "chat": "M4 5h16v11H9l-5 4z", "varinha": "M4 20L16 8 M14 6l4 4 M18 3v3 M21 6h-3 M10 3v2 M3 10h2", "modulos": "M12 3l9 5-9 5-9-5z M3 13l9 5 9-5", "parede": "M3 6h18v12H3z M3 12h18 M9 6v6 M15 12v6", "lista": "M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01", "olho": "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "girar": "M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5", "trocar": "M7 7h13 M16 3l4 4-4 4 M17 17H4 M8 13l-4 4 4 4", "seta": "M6 3l12 7-6 1.5L9 18z", "relogio": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2", "cantoE": "M4 4h16v16H4z M9 4v16", "cantoD": "M4 4h16v16H4z M15 4v16", "pernaE": "M5 4h15v5H10v11H5z", "pernaD": "M4 4h15v16h-5V9H4z", "cozinha": "M5 10h14v10H5z M8 10V4 M12 10V6 M16 10V4", "banheiro": "M4 20V8a4 4 0 0 1 8 0 M12 8h4 M11 12h.01 M15 12h.01 M13 15h.01"};
  function ic(n, cl) { var d = ICS[n]; if (!d) return ''; return '<svg class="ic' + (cl ? ' ' + cl : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d.split(' M').map(function (p, i) { return '<path d="' + (i ? 'M' : '') + p + '"/>'; }).join('') + '</svg>'; } // v604: ícones de traço (sem emoji)
  var IC_TIPO = { bancada: 'M3 9h18v6H3z', L: 'M4 5h16v14h-6V11H4z', lavatorio: 'M4 9h16v6H4z M9.5 12h5', prateleira: 'M3 12h18', nicho: 'M5 5h14v14H5z M8.5 8.5h7v7h-7z', placa: 'M8 3h8v18H8z' };
  function icTipo(t) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="' + (IC_TIPO[t] || IC_TIPO.bancada) + '"/></svg>'; }
  'use strict';
  if (window.__hrDes) return; window.__hrDes = true;
  var KEY = 'hr_desenhos', st = { tela: 'lista', d: null, aberta: 0, sel: 0, lay: {} };
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function hdr(j) { var h = {}; try { h = _botHeaders() || {}; } catch (e) {} if (j) h['Content-Type'] = 'application/json'; return h; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, d) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : (d || 0); }
  function vazio(v) { return v == null || String(v).trim() === ''; }
  function f1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function aviso(t) { if (typeof toast === 'function') toast(t); else alert(t); }
  function api(rota, corpo) {
    if (!base()) return Promise.reject(new Error('Configure o bot (Secretária → Configurar).'));
    return fetch(base() + rota, corpo ? { method: 'POST', headers: hdr(true), body: JSON.stringify(corpo) } : { headers: hdr() }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.erro || j.error || 'Erro ' + r.status); return j; });
    });
  }

  // ── dados ──
  var TIPOS = {
    bancada: { n: 'Pia / bancada reta', ic: '▬' }, L: { n: 'Cozinha em L', ic: '⌐' }, lavatorio: { n: 'Lavatório', ic: '🚰' },
    prateleira: { n: 'Prateleira', ic: '═' }, nicho: { n: 'Nicho', ic: '⧈' }, placa: { n: 'Placa / divisória', ic: '▯' }
  };
  var SAIAS = [['reta', 'Reta'], ['slim', 'Slim'], ['45', 'Em 45°'], ['boleada', 'Boleada'], ['nenhuma', 'Sem saia']];
  var CUBAS = [['nenhuma', 'Sem cuba'], ['retangular', 'Retangular'], ['redonda', 'Redonda'], ['oval', 'Oval'], ['esculpida', 'Esculpida'], ['rampada', 'Esculpida rampada']];
  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novaPeca(t) {
    var p = { id: uid(), tipo: t, nome: '', qtd: 1, A: 200, p: 60, B: 160, pB: 60, perna: 'dir', emenda: 'principal', saia: 'reta', saiaAlt: 4, fr: 10, frF: true, frE: false, frD: false, vista: 0,
      cuba: { tipo: 'nenhuma', inst: 'embutida', ref: 'esq', x: '', w: 56, h: 34, fy: '' }, reb: { on: false, tipo: 'americano', c: 120, l: 48, x: '' }, cook: { on: false, x: '', w: 56, h: 49 }, pe: 'nenhum', peAlt: 90, H: 40, prof: 10, obs: '' };
    p.amb = { bancada: 'cozinha', L: 'cozinha', lavatorio: 'banheiro' }[t] || 'outro';
    if (t === 'bancada') { p.cuba.tipo = 'retangular'; }
    if (t === 'L') { p.A = 250; p.B = 100; p.Bv = 2; p.cuba.tipo = 'retangular'; p.frD = true; }
    if (t === 'lavatorio') { p.A = 80; p.p = 45; p.saiaAlt = 10; p.cuba = { tipo: 'redonda', inst: 'embutida', ref: 'esq', x: '', w: 40, h: 40, fy: '' }; }
    if (t === 'prateleira') { p.A = 80; p.p = 35; p.frF = false; }
    if (t === 'nicho') { p.A = 60; p.H = 30; p.prof = 10; p.mold = 8; p.fundo = 1; p.saia = 'nenhuma'; p.frF = false; }
    if (t === 'placa') { p.A = 40; p.H = 80; p.nome = 'Divisória'; p.saia = 'nenhuma'; p.frF = false; }
    return p;
  }
  function novo() { return { v: 2, id: 'd' + Date.now(), cliente: '', desc: '', material: '', obs: '', pid: '', texto: '', pecas: [] }; }
  function migrar(d) { // desenhos da v1 (forma/A/B/recortes)
    if (!d || d.v === 2) return d;
    var p = novaPeca(d.forma === 'reta' ? 'bancada' : 'L'); p.A = num(d.A, 200); p.p = num(d.p, 60); p.B = num(d.B, 95); p.Bv = 0; p.fr = num(d.frAlt, 10); p.saia = d.saiaTipo || 'reta'; p.saiaAlt = num(d.saiaAlt, 4);
    var cb = (d.recortes || []).filter(function (r) { return r.tipo === 'cuba'; })[0], rb = (d.recortes || []).filter(function (r) { return r.tipo === 'rebaixo'; })[0], ck = (d.recortes || []).filter(function (r) { return r.tipo === 'cooktop'; })[0];
    p.cuba.tipo = cb ? 'retangular' : 'nenhuma'; if (cb) { p.cuba.inst = cb.inst || 'embutida'; p.cuba.w = num(cb.w, 50); p.cuba.h = num(cb.h, 40); p.cuba.x = num(cb.x) + num(cb.w) / 2; }
    if (rb) { p.reb = { on: true, c: num(rb.w, 121), l: num(rb.h, 48), x: num(rb.x) }; }
    if (ck) { p.cook = { on: true, x: num(ck.x) + num(ck.w) / 2, w: num(ck.w, 56), h: num(ck.h, 49) }; }
    return { v: 2, id: d.id, cliente: d.cliente || '', desc: d.desc || '', material: d.material || '', obs: d.obs || '', pid: d.pid || '', em: d.em, pecas: [p] };
  }
  function migrarB(d) { (d && d.pecas || []).forEach(function (pc) { if (pc && pc.tipo === 'L' && !pc.Bv) { pc.B = Math.max(5, num(pc.B, 160) - num(pc.p, 60)); pc.Bv = 2; } }); return d; }
  function lista() { try { return (JSON.parse(localStorage.getItem(KEY) || '[]') || []).map(migrar).map(migrarB); } catch (e) { return []; } }
  function guardar(d) { var l = lista().filter(function (x) { return x.id !== d.id; }); d.em = Date.now(); l.unshift(JSON.parse(JSON.stringify(d))); try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 80))); } catch (e) {} }
  function apagar(id) { try { localStorage.setItem(KEY, JSON.stringify(lista().filter(function (x) { return x.id !== id; }))); } catch (e) {} }

  function ambDe(pc) { var a = pc.amb || ({ bancada: 'cozinha', L: 'cozinha', lavatorio: 'banheiro' }[pc.tipo] || 'outro'); if (pc.tipo === 'lavatorio') a = 'banheiro'; if (pc.tipo === 'L') a = 'cozinha'; return a; }
  function oblq(pc) { return ['bancada', 'L', 'lavatorio', 'prateleira'].indexOf(pc.tipo) >= 0; }
  function temSaia(pc) { return pc.saia !== 'nenhuma' && pc.saia !== 'slim' && num(pc.saiaAlt) > 0; } // slim = só a espessura da pedra, sem sainha
  function nomePeca(pc) {
    if (!vazio(pc.nome)) return String(pc.nome).trim();
    return { bancada: 'Pia', L: 'Cozinha em L', lavatorio: 'Lavatório', prateleira: 'Prateleira', nicho: 'Nicho', placa: 'Placa' }[pc.tipo] || 'Peça';
  }

  // ── geometria (x: comprimento, da esquerda; y: profundidade, 0 = frente; z: altura) ──
  function geo(pc) {
    var A = Math.max(5, num(pc.A, 100)), p = Math.max(5, num(pc.p, 60)), T = temSaia(pc) ? num(pc.saiaAlt) : 2, bx = [], Ymax = p, yAt = { e: 0, d: 0 };
    if (pc.tipo === 'L') {
      var B = Math.max(5, num(pc.B, 100)) + p, pB = Math.min(A - 5, Math.max(5, num(pc.pB, p))), dir = pc.perna !== 'esq', prn = pc.emenda === 'perna';
      Ymax = B;
      if (dir) {
        bx.push({ k: 'main', x0: 0, x1: prn ? A - pB : A, y0: B - p, y1: B });
        bx.push({ k: 'perna', x0: A - pB, x1: A, y0: 0, y1: prn ? B : B - p });
        yAt = { e: B - p, d: 0 };
      } else {
        bx.push({ k: 'main', x0: prn ? pB : 0, x1: A, y0: B - p, y1: B });
        bx.push({ k: 'perna', x0: 0, x1: pB, y0: 0, y1: prn ? B : B - p });
        yAt = { e: 0, d: B - p };
      }
    } else bx.push({ k: 'main', x0: 0, x1: A, y0: 0, y1: p });
    bx.forEach(function (b) { b.z0 = 0; b.z1 = T; b.g = 'slab'; });
    var fr = num(pc.fr), fe = 2;
    if (fr > 0 && pc.tipo !== 'prateleira') {
      if (pc.tipo === 'L' && pc.emenda !== 'inteira') { // v596: frontão do tamanho de cada bancada, dividido onde a bancada divide
        var dL = pc.perna !== 'esq', pB2 = Math.min(A - 5, Math.max(5, num(pc.pB, p))), lat = dL ? pc.frD : pc.frE, kl = dL ? 'frD' : 'frE', xl0 = dL ? A - fe : 0, xl1 = dL ? A : fe, oL = !dL && pc.frE ? fe : 0, oR = dL && pc.frD ? fe : 0;
        if (pc.emenda === 'perna') { // perna até a parede: fundo = pia (ex.: 286) + pedacinho em cima da perna (ex.: 60) que encosta no da perna (ex.: 145)
          if (pc.frF) { bx.push({ k: 'frF', g: 'fr', x0: dL ? 0 : pB2, x1: dL ? A - pB2 : A, y0: Ymax - fe, y1: Ymax, z0: T, z1: T + fr }); bx.push({ k: 'frP', g: 'fr', x0: dL ? A - pB2 : oL, x1: dL ? A - oR : pB2, y0: Ymax - fe, y1: Ymax, z0: T, z1: T + fr, folga: dL ? oR : oL, nm: 'Frontão em cima da perna do L' }); }
          if (lat) bx.push({ k: kl, g: 'fr', x0: xl0, x1: xl1, y0: 0, y1: Ymax, z0: T, z1: T + fr, nm: 'Frontão da parede da perna' });
        } else { // fundo até a parede: fundo inteiro; na lateral, um da perna e um da ponta do fundo
          if (pc.frF) bx.push({ k: 'frF', g: 'fr', x0: 0, x1: A, y0: Ymax - fe, y1: Ymax, z0: T, z1: T + fr });
          if (lat) { bx.push({ k: kl, g: 'fr', x0: xl0, x1: xl1, y0: 0, y1: Ymax - p, z0: T, z1: T + fr }); bx.push({ k: kl, g: 'fr', x0: xl0, x1: xl1, y0: Ymax - p, y1: pc.frF ? Ymax - fe : Ymax, z0: T, z1: T + fr, folga: pc.frF ? fe : 0, nm: 'Frontão da ponta do fundo' }); }
        }
        var FRMAX = 220; // v600: frontão até 2,20 sai INTEIRO (sem emenda no encontro das bancadas); maior que isso, parte no encontro
        ['frF', kl].forEach(function (kk) { var L0 = bx.filter(function (b) { return b.g === 'fr' && (b.k === kk || (kk === 'frF' && b.k === 'frP')); }); if (L0.length !== 2) return; var a = L0[0], b2 = L0[1], hor = kk === 'frF', tam = hor ? Math.max(a.x1, b2.x1) - Math.min(a.x0, b2.x0) : Math.max(a.y1, b2.y1) - Math.min(a.y0, b2.y0); if (tam > FRMAX) return;
          if (hor) { a.x0 = Math.min(a.x0, b2.x0); a.x1 = Math.max(a.x1, b2.x1); } else { a.y0 = Math.min(a.y0, b2.y0); a.y1 = Math.max(a.y1, b2.y1); } a.k = kk; a.inteiro = true; a.folga = (a.folga || 0) + (b2.folga || 0); a.nm = ''; bx.splice(bx.indexOf(b2), 1); });
        var lo = dL ? pc.frE : pc.frD; if (lo) bx.push({ k: dL ? 'frE' : 'frD', g: 'fr', x0: dL ? 0 : A - fe, x1: dL ? fe : A, y0: Ymax - p, y1: pc.frF ? Ymax - fe : Ymax, z0: T, z1: T + fr, folga: pc.frF ? fe : 0, nm: 'Frontão da lateral ' + (dL ? 'esquerda' : 'direita') });
      } else {
      if (pc.frF) bx.push({ k: 'frF', g: 'fr', x0: 0, x1: A, y0: Ymax - fe, y1: Ymax, z0: T, z1: T + fr });
      if (pc.frE) bx.push({ k: 'frE', g: 'fr', x0: 0, x1: fe, y0: yAt.e, y1: pc.frF ? Ymax - fe : Ymax, z0: T, z1: T + fr, folga: pc.frF ? fe : 0, nm: 'Frontão da lateral esquerda' });
      if (pc.frD) bx.push({ k: 'frD', g: 'fr', x0: A - fe, x1: A, y0: yAt.d, y1: pc.frF ? Ymax - fe : Ymax, z0: T, z1: T + fr, folga: pc.frF ? fe : 0, nm: 'Frontão da lateral direita' });
      }
    }
    if (pc.pe === 'dir' || pc.pe === 'esq') { var pa = Math.max(10, num(pc.peAlt, 90)), y0p = pc.pe === 'dir' ? yAt.d : yAt.e; bx.push({ k: 'pe', g: 'pe', x0: pc.pe === 'dir' ? A - 3 : 0, x1: pc.pe === 'dir' ? A : 3, y0: y0p, y1: y0p + p, z0: T - pa, z1: 0 }); }
    var main = bx[0], rebZ = T;
    if (rebNormal(pc)) {
      var rr = recortes(pc, { A: A, p: p, main: main }).filter(function (r) { return r.t === 'reb'; })[0];
      if (rr) {
        var pts = [], cp = function (k, x0, x1, z0, z1, y0) { if (x1 - x0 > 0.5) pts.push({ k: k, g: 'slab', x0: x0, x1: x1, y0: y0 == null ? main.y0 : y0, y1: y0 == null ? main.y1 : y0 === main.y0 ? main.y0 + 3 : main.y1, z0: z0, z1: z1 }); };
        rebZ = T - REB_DESCE;
        cp('tE', main.x0, rr.x0, 0, T); cp('rebN', rr.x0, rr.x1, 0, Math.max(1, T - REB_DESCE)); cp('rebF', rr.x0, rr.x1, 0, T, main.y0); rebZ = Math.max(1, T - REB_DESCE); cp('tD', rr.x1, main.x1, 0, T);
        // a sainha da área molhada fica na altura toda (borda na frente); o tampo da área molhada desce 2 cm atrás dela; no corte dos lados só aparece o degrau
        pts.forEach(function (b) { if (b.k === 'rebF') b.semLado = true; if (b.k === 'tE' || b.k === 'tD') { b.zs = rebZ; b.ys = main.y0 + 3; } }); // o degrau começa atrás da borda da frente
        bx.splice.apply(bx, [0, 1].concat(pts));
        bx.forEach(function (b) { if ((b.k === 'frE' && rr.x0 <= main.x0 + 0.5) || (b.k === 'frD' && rr.x1 >= main.x1 - 0.5)) b.z0 = T - REB_DESCE; });
        var fF = bx.filter(function (b) { return b.k === 'frF'; })[0];
        if (fF) { // frontão dividido na área molhada, com 2 cm a mais lá
          var fp = [], cf = function (k, x0, x1, z0) { if (x1 - x0 > 0.5) fp.push({ k: k, g: 'fr', x0: x0, x1: x1, y0: fF.y0, y1: fF.y1, z0: z0, z1: fF.z1 }); };
          cf('frF', fF.x0, rr.x0, fF.z0); cf('frM', rr.x0, rr.x1, fF.z0 - REB_DESCE); cf('frF', rr.x1, fF.x1, fF.z0);
          bx.splice.apply(bx, [bx.indexOf(fF), 1].concat(fp));
        }
      }
    }
    var ex = num(pc.emX);
    if (ex > 0) { var nb = []; bx.forEach(function (b) { if (b.g === 'slab' && b.k !== 'perna' && b.k !== 'rebF' && ex > b.x0 + 1 && ex < b.x1 - 1) { var a = JSON.parse(JSON.stringify(b)), c2 = JSON.parse(JSON.stringify(b)); a.x1 = ex; c2.x0 = ex; a.em = 1; c2.em = 2; nb.push(a, c2); } else nb.push(b); }); bx = nb; }
    return { A: A, p: p, T: T, Ymax: Ymax, boxes: bx, main: main, yAt: yAt, rebZ: rebZ };
  }
  // posições dos recortes no tampo principal
  function pernaBox(pc, A, p) { // v578: caixa da perna do L (para o cooktop ir na perna)
    var B = Math.max(5, num(pc.B, 100)) + p, pB = Math.min(A - 5, Math.max(5, num(pc.pB, p))), dir = pc.perna !== 'esq', prn = pc.emenda === 'perna';
    return dir ? { x0: A - pB, x1: A, y0: 0, y1: prn ? B : B - p } : { x0: 0, x1: pB, y0: 0, y1: prn ? B : B - p };
  }
  function recortes(pc, g) {
    var m = g.main, L = [], A = g.A, p = g.p, am0 = ambDe(pc), c = am0 === 'balcao' ? {} : pc.cuba || {}, rb = am0 === 'cozinha' ? pc.reb || {} : {}, ck = am0 === 'cozinha' ? pc.cook || {} : {};
    var xRef = function (v, ref) { return ref === 'dir' ? A - v : v; }; // v595: sempre do canto da PAREDE (com ou sem bancada do lado)
    var meioX = (m.x0 + m.x1) / 2, rebR = null;
    if (rb.on && oblq(pc) && pc.tipo !== 'prateleira') {
      var nrm = rebNormal(pc), rc = Math.min(m.x1 - m.x0 - (nrm ? 10 : 6), Math.max(10, num(rb.c, 120))), rl = Math.min(p - 4, Math.max(10, num(rb.l, 48))), rx0, mg = nrm ? 0 : 3;
      if (!vazio(rb.x)) rx0 = rb.ref === 'dir' ? A - num(rb.x) - rc : num(rb.x); // v590: início medido do canto direito ou esquerdo
      else rx0 = c.tipo !== 'nenhuma' && !vazio(c.x) ? xRef(num(c.x), c.ref) - rc / 2 : meioX - rc / 2;
      rx0 = Math.max(m.x0 + mg, Math.min(rx0, m.x1 - mg - rc));
      if (nrm) { if (rx0 - m.x0 < 3) rx0 = m.x0; if (m.x1 - rx0 - rc < 3) rx0 = m.x1 - rc; }
      rebR = nrm ? { t: 'reb', n: true, x0: rx0, x1: rx0 + rc, y0: m.y0, y1: m.y1 } : { t: 'reb', x0: rx0, x1: rx0 + rc, y0: m.y1 - 2 - rl, y1: m.y1 - 2 };
      L.push(rebR);
    }
    if (c.tipo && c.tipo !== 'nenhuma' && pc.tipo !== 'prateleira') {
      var w = Math.max(5, num(c.w, 40)), h = Math.max(5, num(c.h, w)), cx;
      if (c.tipo === 'redonda') h = w;
      cx = !vazio(c.x) ? xRef(num(c.x), c.ref) : rebR ? (rebR.x0 + rebR.x1) / 2 : meioX;
      var cy = !vazio(c.fy) ? m.y0 + num(c.fy) : rebR ? (rebR.y0 + rebR.y1) / 2 : (m.y0 + m.y1) / 2;
      L.push({ t: 'cuba', f: c.tipo, inst: c.inst, x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2, cx: cx, cy: cy, apoio: c.inst === 'sobrepor' && pc.tipo === 'lavatorio' && !/esculp|rampada/.test(c.tipo), yT: Math.min(cy + h / 2 + 6, m.y1 - 5) });
    }
    var cbF = L.filter(function (r) { return r.t === 'cuba'; })[0], nT = torneiras(pc);
    if (cbF && nT > 0) { var yt = Math.min(cbF.y1 + 6, m.y1 - 4); for (var ti = 0; ti < nT; ti++) { var xt = cbF.cx + (ti - (nT - 1) / 2) * 12; L.push({ t: 'furo', x0: xt - 1.8, x1: xt + 1.8, y0: yt - 1.8, y1: yt + 1.8, cx: xt, cy: yt }); } }
    if (ck.on && pc.tipo !== 'prateleira') {
      var kw = Math.max(10, num(ck.w, 56)), kh = Math.max(10, num(ck.h, 49));
      if (ck.lado === 'perna' && pc.tipo === 'L') { // v578: cooktop na perna do L (girado: o comprimento vai ao longo da perna)
        var pb = pernaBox(pc, A, p), pcx = (pb.x0 + pb.x1) / 2, ky = !vazio(ck.y) ? pb.y0 + num(ck.y) : pb.y0 + 20 + kw / 2;
        ky = Math.max(pb.y0 + 3 + kw / 2, Math.min(ky, pb.y1 - 3 - kw / 2));
        L.push({ t: 'cook', perna: true, x0: pcx - kh / 2, x1: pcx + kh / 2, y0: ky - kw / 2, y1: ky + kw / 2, cx: pcx, cy: ky, pb: pb });
      } else {
        var kx = !vazio(ck.x) ? num(ck.x) : m.x0 + 20 + kw / 2;
        L.push({ t: 'cook', x0: kx - kw / 2, x1: kx + kw / 2, y0: (m.y0 + m.y1) / 2 - kh / 2, y1: (m.y0 + m.y1) / 2 + kh / 2, cx: kx });
      }
    }
    return L;
  }
  // rebaixo normal: quase igual ao americano, mas cortado até a sainha: tampo, pedra do rebaixo 2 cm mais baixa, tampo (2 pedras se encostar numa lateral);
  // o frontão é dividido na área molhada e lá tem 2 cm a mais
  function rebNormal(pc) { return !!(pc.reb && pc.reb.on && pc.reb.tipo === 'normal' && oblq(pc) && pc.tipo !== 'prateleira' && ambDe(pc) === 'cozinha'); }
  var REB_DESCE = 2;
  function torneiras(pc) { if (pc.torn != null && pc.torn !== '') return Math.max(0, Math.min(3, Math.round(num(pc.torn)))); var c = pc.cuba || {}; return c.tipo && c.tipo !== 'nenhuma' && oblq(pc) && pc.tipo !== 'prateleira' && ambDe(pc) !== 'balcao' ? 1 : 0; }
  function ladoSaia(pc, l) { var v = pc['b' + l]; if (v != null) return !!v; if (l === 'F') return true; return !(l === 'E' ? pc.frE : pc.frD); } // sainha em cada lado (auto: onde não tem frontão)
  function chapa() { try { var c = JSON.parse(localStorage.getItem('hr_chapa') || 'null'); if (c && c.c > 50 && c.l > 30) return c; } catch (e) {} return { c: 290, l: 180 }; }
  function resumo(d) {
    var r = { m2: 0, saia: 0, fr: 0, pecas: 0 };
    (d.pecas || []).forEach(function (pc) { corte(pc).forEach(function (x) { r.m2 += x.c * x.l * x.qtd / 10000; r.pecas += x.qtd; if (x.tipo === 'saia') r.saia += x.c * x.qtd / 100; if (x.tipo === 'frontao') r.fr += x.c * x.qtd / 100; }); });
    return r;
  }
  function mesmaPedraD(a, b) { var tk = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).filter(function (w) { return w.length > 2 && !/^(granito|marmore|quartzo|pedra|dos|das)$/.test(w); }); }, x = tk(a), y = tk(b); return x.length && y.length && x.filter(function (w) { return y.indexOf(w) >= 0; }).length >= Math.min(2, x.length, y.length); }
  // plano de corte: usa primeiro as sobras do estoque (reaproveitamento); com paginação, cada peça sai junto com a sua sainha e o seu frontão, no mesmo sentido do veio
  // paginação de verdade: as partes da peça vão para a chapa na mesma posição em que ficam montadas (como na planta),
  // o frontão encostado atrás do tampo e a sainha encostada na frente, para o veio passar de uma para a outra
  function blocoPeca(pc) {
    if (!oblq(pc)) return null;
    var K = 0.5, g = geo(pc), lajes = g.boxes.filter(function (b) { return b.g === 'slab' && b.k !== 'rebF'; }), frs = g.boxes.filter(function (b) { return b.g === 'fr'; });
    var cortesX = []; lajes.forEach(function (b) { if (b.x0 > 0.01) cortesX.push(b.x0); }); cortesX = cortesX.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var mx = function (x) { return x + K * cortesX.filter(function (c) { return c < x - 0.01; }).length; };
    var frH = 0; frs.forEach(function (b) { if (b.k === 'frF' || b.k === 'frM' || b.k === 'frP') frH = Math.max(frH, b.z1 - b.z0); });
    var y0 = frH ? frH + K : 0, its = [], nm = nomePeca(pc), sa = temSaia(pc) ? num(pc.saiaAlt) : 0;
    var nomeL = function (b) { return (b.k === 'rebN' ? 'Pedra do rebaixo' : b.k === 'tE' ? 'Tampo à esquerda do rebaixo' : b.k === 'tD' ? 'Tampo à direita do rebaixo' : pc.tipo === 'L' ? (b.k === 'main' ? 'Bancada (parte maior)' : 'Bancada (perna do L)') : nm) + (b.em ? ' – parte ' + b.em : ''); };
    if (pc.tipo === 'L' && pc.emenda === 'inteira') { var bx0 = lajes.filter(function (b) { return b.k === 'main' || b.k === 'perna'; }); if (bx0.length) { lajes = lajes.filter(function (b) { return bx0.indexOf(b) < 0; }); its.push({ nome: (pc.nome || 'Bancada') + ' em L – inteiriça', tipo: 'bancada', w: num(pc.A), h: g.Ymax, rx: 0, ry: y0 }); } } // v483
    lajes.forEach(function (b) { its.push({ nome: nomeL(b), tipo: 'bancada', w: b.x1 - b.x0, h: b.y1 - b.y0, rx: mx(b.x0), ry: y0 + (g.Ymax - b.y1) }); });
    frs.forEach(function (b) { if (b.k === 'frF' || b.k === 'frM' || b.k === 'frP') its.push({ nome: b.k === 'frM' ? 'Frontão da área molhada' : (b.nm || 'Frontão'), tipo: 'frontao', w: b.x1 - b.x0 + (b.folga || 0), h: b.z1 - b.z0, rx: mx(b.x0), ry: frH - (b.z1 - b.z0) }); });
    if (sa && pc.tipo !== 'L' && ladoSaia(pc, 'F')) { // sainha da frente embaixo de cada parte do tampo
      var yS = y0 + g.p + K; lajes.forEach(function (b) { if (b.y0 <= 0.01) its.push({ nome: 'Saia ' + ({ reta: 'reta', '45': 'em 45°', boleada: 'boleada' }[pc.saia] || '') + (b.k === 'rebN' ? ' (área molhada)' : ''), tipo: 'saia', w: b.x1 - b.x0, h: sa, rx: mx(b.x0), ry: yS }); });
    }
    if (sa && pc.tipo !== 'L') { var wl = g.A + K * cortesX.length; if (ladoSaia(pc, 'E')) its.push({ nome: 'Saia (lado esquerdo)', tipo: 'saia', w: sa, h: g.p, rx: -(sa + K), ry: y0 }); if (ladoSaia(pc, 'D')) its.push({ nome: 'Saia (lado direito)', tipo: 'saia', w: sa, h: g.p, rx: wl + K, ry: y0 }); }
    var minx = Math.min.apply(0, its.map(function (q) { return q.rx; })), miny = Math.min.apply(0, its.map(function (q) { return q.ry; }));
    its.forEach(function (q) { q.rx -= minx; q.ry -= miny; q.w = Math.round(q.w * 10) / 10; q.h = Math.round(q.h * 10) / 10; });
    return { its: its, W: Math.max.apply(0, its.map(function (q) { return q.rx + q.w; })), H: Math.max.apply(0, its.map(function (q) { return q.ry + q.h; })) };
  }
  function planoCorte(d, sobras, op) {
    op = op || {}; var ch = chapa(), K = 0.5, bins = [], grandes = [], pag = op.pag !== false;
    (op.usarSobras === false ? [] : (sobras || [])).filter(function (x) { return mesmaPedraD(x.material, d.material); }).sort(function (a, b) { return a.comp * a.larg - b.comp * b.larg; })
      .forEach(function (x) { for (var i = 0; i < (x.qtd || 1); i++) bins.push({ tipo: 'sobra', id: x.id, W: x.comp, H: x.larg, livre: [{ x: 0, y: 0, w: x.comp, h: x.larg }], p: [], origem: x.origem }); });
    var novaChapa = function () { var b = { tipo: 'chapa', W: ch.c, H: ch.l, livre: [{ x: 0, y: 0, w: ch.c, h: ch.l }], p: [] }; bins.push(b); return b; };
    var dividir = function (b, f, w, h) { // guilhotina: o que sobra vira dois retângulos livres
      b.livre.splice(b.livre.indexOf(f), 1);
      var rw = f.w - w - K, rh = f.h - h - K, A1, A2;
      if (rw < rh) { A1 = { x: f.x + w + K, y: f.y, w: rw, h: h }; A2 = { x: f.x, y: f.y + h + K, w: f.w, h: rh }; } else { A1 = { x: f.x + w + K, y: f.y, w: rw, h: f.h }; A2 = { x: f.x, y: f.y + h + K, w: w, h: rh }; }
      [A1, A2].forEach(function (r) { if (r.w > 1 && r.h > 1) b.livre.push(r); });
    };
    var cabeEm = function (b, w, h) { // o retângulo livre que melhor encaixa (menos perda)
      var best = null; b.livre.forEach(function (f) { if (w <= f.w + 0.01 && h <= f.h + 0.01) { var sc = f.w * f.h - w * h; if (!best || sc < best.sc || (sc === best.sc && f.y < best.f.y)) best = { f: f, sc: sc }; } });
      if (!best) return null; var r = { x: best.f.x, y: best.f.y }; dividir(b, best.f, w, h); return r;
    };
    var colocar = function (w, h, rot, f) { // f(bin, x, y, girou)
      var oris = [[w, h, false]]; if (rot && w !== h) oris.push([h, w, true]);
      for (var i = 0; i < bins.length; i++) for (var j = 0; j < oris.length; j++) { var q = cabeEm(bins[i], oris[j][0], oris[j][1]); if (q) { f(bins[i], q.x, q.y, oris[j][2]); return true; } }
      for (var j2 = 0; j2 < oris.length; j2++) if (oris[j2][0] <= ch.c && oris[j2][1] <= ch.l) { var b = novaChapa(), q2 = cabeEm(b, oris[j2][0], oris[j2][1]); f(b, q2.x, q2.y, oris[j2][2]); return true; }
      return false;
    };
    var ordem = pag ? { frontao: 0, bancada: 1, saia: 2, tampo: 3, outro: 4 } : { bancada: 0, tampo: 1, frontao: 2, saia: 3, outro: 4 };
    (d.pecas || []).forEach(function (pc, gi) {
      var its = []; corte(pc).forEach(function (x) { for (var i = 0; i < x.qtd; i++) its.push({ nome: x.nome, c: x.c, l: x.l, tipo: x.tipo, g: gi, de: nomePeca(pc) }); });
      its.sort(function (a, b) { return (ordem[a.tipo] - ordem[b.tipo]) || b.c - a.c; }); its.forEach(function (it, ii) { it.k = gi + '|' + ii; });
      if (pag) { // bloco da peça como montada: tampo(s), frontão atrás, sainha na frente
        var bl = blocoPeca(pc), q1 = Math.max(1, Math.round(num(pc.qtd, 1)));
        if (bl && bl.its.length && bl.W <= ch.c && bl.H <= ch.l) {
          var resto = its.slice(), usados0 = [];
          bl.its.forEach(function (q) { var j = -1; resto.forEach(function (it, ii) { if (j < 0 && it.tipo === q.tipo && Math.abs(it.c - Math.max(q.w, q.h)) < 0.6 && Math.abs(it.l - Math.min(q.w, q.h)) < 0.6) j = ii; }); if (j >= 0) { q.it = resto[j]; resto.splice(j, 1); } else q.it = { nome: q.nome, c: Math.max(q.w, q.h), l: Math.min(q.w, q.h), tipo: q.tipo, g: gi, de: nomePeca(pc), k: gi + '|b' + usados0.length }; usados0.push(q); });
          var okB = true;
          for (var cop = 0; cop < q1 && okB; cop++) okB = colocar(bl.W, bl.H, false, function (b, x, y) { bl.its.forEach(function (q, qi) { var it = cop ? Object.assign({}, q.it, { k: q.it.k + '#' + cop }) : q.it; b.p.push({ x: x + q.rx, y: y + q.ry, w: q.w, h: q.h, it: it }); }); });
          if (okB) { var sobra0 = resto.slice(); for (var cc = 1; cc < q1; cc++) { /* cópias: as peças repetidas já foram no bloco */ } its = sobra0.filter(function (it) { return !bl.its.some(function (q) { return q.it === it; }); }); if (q1 > 1) { var cont = {}; its = its.filter(function (it) { var kk = it.tipo + it.c + 'x' + it.l; cont[kk] = (cont[kk] || 0) + 1; return cont[kk] > (q1 - 1) * bl.its.filter(function (q) { return q.it.tipo + q.it.c + 'x' + q.it.l === kk; }).length; }); } }
        }
      }
      its.forEach(function (it) { if (!colocar(it.c, it.l, !pag, function (b, x, y, gir) { b.p.push({ x: x, y: y, w: gir ? it.l : it.c, h: gir ? it.c : it.l, it: it }); })) grandes.push(it); });
    });
    var usados = bins.filter(function (b) { return b.p.length; }), novas = [], man = d.pagMan || {};
    usados.forEach(function (b, bi) { b.p.forEach(function (q) { var m = man[q.it.k]; if (m && m.b === bi && m.w === q.w) { q.x = m.x; q.y = m.y; q.man = true; } });
      b.p.forEach(function (q) { q.colide = q.x < -0.1 || q.y < -0.1 || q.x + q.w > b.W + 0.1 || q.y + q.h > b.H + 0.1 || b.p.some(function (o) { return o !== q && q.x < o.x + o.w - 0.1 && o.x < q.x + q.w - 0.1 && q.y < o.y + o.h - 0.1 && o.y < q.y + q.h - 0.1; }); });
      if (b.p.some(function (q) { return q.man; })) { b.livre = []; } }); // com ajuste manual, as sobras saem pelo desenho da chapa
    usados.forEach(function (b) {
      b.uso = b.p.reduce(function (t, q) { return t + q.w * q.h; }, 0) / (b.W * b.H);
      if (b.tipo !== 'chapa') return;
      b.livre.forEach(function (f) { var c = Math.max(f.w, f.h), l = Math.min(f.w, f.h); if (c >= 25 && l >= 8) novas.push({ comp: Math.floor(c), larg: Math.floor(l), b: b }); });
    });
    novas.sort(function (a, b) { return b.comp * b.larg - a.comp * a.larg; });
    return { ch: ch, bins: usados, grandes: grandes, novas: novas, chapas: usados.filter(function (b) { return b.tipo === 'chapa'; }).length, sobrasUsadas: usados.filter(function (b) { return b.tipo === 'sobra'; }) };
  }
  var PALP = ['#e9dfc7', '#cfe0d4', '#dcd6ec', '#f1d0c4', '#d6e4ee', '#efe2b0', '#e6cfe0', '#cfe7e6'];
  var nCh = 0;
  function chapaSvg(b, bi, k, foto, inter, pag, larg, numerar) {
    var W = b.W * k, H = b.H * k, id = 'chp' + (++nCh), h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (W + 2) + ' ' + (H + 18) + '"' + (larg ? ' style="width:' + larg + ';height:auto;display:block;touch-action:' + (inter ? 'none' : 'auto') + '"' : ' width="' + (W + 2) + '" height="' + (H + 18) + '"') + ' font-family="' + FONTE + '">';
    var R = function (q) { return { x: 1 + q.x * k, y: 1 + q.y * k, w: q.w * k, h: q.h * k }; };
    h += numerar ? '<rect x="1" y="1" width="' + W + '" height="' + H + '" fill="#f3f1ec" stroke="#8b877e" stroke-width="1.5" stroke-dasharray="6 4" rx="3"/>' : '<rect x="1" y="1" width="' + W + '" height="' + H + '" fill="' + (foto ? '#222' : b.tipo === 'sobra' ? '#2f3a33' : '#3a352c') + '" rx="3"/>';
    if (foto) { // foto apagada fora das peças, clara dentro delas
      if (!numerar) h += '<image href="' + foto + '" x="1" y="1" width="' + W + '" height="' + H + '" preserveAspectRatio="none" opacity=".35"/>'; // na folha, a pedra só aparece dentro das peças
      h += '<clipPath id="' + id + '">' + b.p.map(function (q) { var r = R(q); return '<rect x="' + r.x.toFixed(1) + '" y="' + r.y.toFixed(1) + '" width="' + r.w.toFixed(1) + '" height="' + r.h.toFixed(1) + '"/>'; }).join('') + '</clipPath><image href="' + foto + '" x="1" y="1" width="' + W + '" height="' + H + '" preserveAspectRatio="none" clip-path="url(#' + id + ')"/>';
    }
    var fsz = Math.max(9, Math.min(15, k * 4.2));
    b.p.forEach(function (q, qi) {
      var r = R(q), cor = PALP[q.it.g % PALP.length];
      h += '<g' + (inter ? ' data-q="' + bi + '|' + qi + '" style="cursor:move"' : '') + '><rect x="' + r.x.toFixed(1) + '" y="' + r.y.toFixed(1) + '" width="' + r.w.toFixed(1) + '" height="' + r.h.toFixed(1) + '" fill="' + (foto ? '#fff' : numerar ? mixc(cor, '#ffffff', 0.45) : cor) + '" fill-opacity="' + (foto ? '0' : '1') + '" stroke="' + (q.colide ? '#ef4444' : '#15130f') + '" stroke-width="' + (q.colide ? 2.4 : numerar ? 1.2 : 1.6) + '"/>';
      if (foto && !q.colide) h += '<rect x="' + (r.x + 1.2).toFixed(1) + '" y="' + (r.y + 1.2).toFixed(1) + '" width="' + Math.max(0, r.w - 2.4).toFixed(1) + '" height="' + Math.max(0, r.h - 2.4).toFixed(1) + '" fill="none" stroke="#fff" stroke-width="1"/>';
      if (numerar) { // folha: nome curto e medida escritos na própria peça
        var curto = { bancada: q.it.nome.replace(/ \(.*\)$/, '').replace(/^Tampo à (esquerda|direita) do rebaixo$/, 'Tampo').replace(/^Pedra do rebaixo$/, 'Área molhada').replace(/^Bancada /, ''), frontao: 'Frontão', saia: 'Saia', tampo: 'Tampo do rebaixo', outro: q.it.nome }[q.it.tipo] || q.it.nome, md = f1(q.w) + ' × ' + f1(q.h), dep = r.h > r.w * 1.6 && r.h > 40, L1 = dep ? r.h : r.w, L2 = dep ? r.w : r.h, cx = r.x + r.w / 2, cy = r.y + r.h / 2, cor0 = '#1f1d19', sh = '';
        var dois = L2 >= 30, fz1 = Math.max(7, Math.min(dois ? 15 : 12, L2 * (dois ? 0.26 : 0.62), L1 / (Math.max(curto.length + md.length + 3, 8) * 0.56)));
        var tx = dois ? '<text x="0" y="' + (-fz1 * 0.25).toFixed(1) + '" font-size="' + fz1.toFixed(1) + '" text-anchor="middle" fill="' + cor0 + '" font-weight="700"' + sh + '>' + esc(curto) + '</text><text x="0" y="' + (fz1 * 1.05).toFixed(1) + '" font-size="' + (fz1 * 0.92).toFixed(1) + '" text-anchor="middle" fill="' + cor0 + '"' + sh + '>' + esc(md) + '</text>'
          : '<text x="0" y="' + (fz1 * 0.36).toFixed(1) + '" font-size="' + fz1.toFixed(1) + '" text-anchor="middle" fill="' + cor0 + '" font-weight="600"' + sh + '>' + esc(curto + '  ' + md) + '</text>';
        var pw = Math.min(L1 - 4, (dois ? Math.max(curto.length, md.length) : (curto + '  ' + md).length) * fz1 * 0.58 + 12), ph = Math.min(L2 - 3, dois ? fz1 * 2.5 : fz1 * 1.45), pil = foto ? '<rect x="' + (-pw / 2).toFixed(1) + '" y="' + (dois ? -fz1 * 1.2 : -ph / 2).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="' + ph.toFixed(1) + '" rx="' + Math.min(6, ph / 2).toFixed(1) + '" fill="#fff" fill-opacity=".85"/>' : '';
        if (L1 > 22 && L2 > 7) h += '<g transform="translate(' + cx.toFixed(1) + ',' + cy.toFixed(1) + ')' + (dep ? ' rotate(-90)' : '') + '">' + pil + tx + '</g>'; }
      else if (r.w > 34 && r.h > 12) { var tx = (pag ? 'P' + (q.it.g + 1) + ' ' : '') + f1(q.w) + '×' + f1(q.h), fz = Math.min(fsz, r.h * 0.62), tw = tx.length * fz * 0.58 + 8, cx2 = r.x + r.w / 2, cy2 = r.y + r.h / 2; h += '<rect x="' + (cx2 - tw / 2).toFixed(1) + '" y="' + (cy2 - fz * 0.75).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="' + (fz * 1.4).toFixed(1) + '" rx="' + (fz * 0.5).toFixed(1) + '" fill="#15130f" fill-opacity=".82"/><text x="' + cx2.toFixed(1) + '" y="' + (cy2 + fz * 0.35).toFixed(1) + '" font-size="' + fz.toFixed(1) + '" text-anchor="middle" fill="#fff" font-weight="700">' + esc(tx) + '</text>'; }
      h += '</g>';
    });
    if (pag) h += '<text x="' + (W + 1) + '" y="' + (H + 14) + '" font-size="11" text-anchor="end" fill="#b08f2e" font-weight="700">sentido do veio →</text>';
    return h + '</svg>';
  }
  // v472: logo original da HR (Configurações › Empresa) no lugar do "HR" desenhado
  var _lgN = 0;
  function logoHR(cx, cy, r) {
    var src = (window.CFG && CFG.emp && CFG.emp.logoUrl) || (typeof DEF_EMP !== 'undefined' && DEF_EMP.logoUrl) || LOGO_HRM;
    var id = 'lgHR' + (++_lgN), proprio = src === LOGO_HRM, L = r * (proprio ? 2.04 : 2.68);
    return '<defs><clipPath id="' + id + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath></defs><image href="' + src + '" x="' + (cx - L / 2).toFixed(1) + '" y="' + (cy - L * (proprio ? 0.5 : 0.493)).toFixed(1) + '" width="' + L.toFixed(1) + '" height="' + L.toFixed(1) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + id + ')"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#c9a84c" stroke-width="1.5" opacity=".7"/>';
  }
  function paginacaoSvg(d, pl) { // folha de paginação para aprovar e mandar para a produção
    TOM = tomDe(d.material); var M = 34, W = FW - 2 * M, PH = Math.round(M + 128 + pl.bins.reduce(function (t, b) { return t + 34 + b.H * (W - 4) / b.W + 44; }, 0) + 100); PH = Math.max(700, Math.min(2400, PH)); pl.alturaFolha = PH; var FH = PH, h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + FW + ' ' + FH + '" width="' + FW + '" height="' + FH + '" font-family="' + FONTE + '"><rect width="' + FW + '" height="' + FH + '" fill="#fff"/>';
    var T = function (x, y, t, fs, anc, cor, ext) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + fs + '" text-anchor="' + (anc || 'start') + '" fill="' + (cor || '#1f1d19') + '"' + (ext || '') + '>' + esc(t) + '</text>'; };
    h += '<rect x="' + M + '" y="' + M + '" width="' + W + '" height="104" rx="14" fill="#1d1a14"/>' + (logoHR(M + 58, M + 52, 42) || '<rect x="' + (M + 22) + '" y="' + (M + 20) + '" width="64" height="64" rx="10" fill="none" stroke="#c9a84c" stroke-width="2.5"/>' + T(M + 54, M + 63, 'HR', 30, 'middle', '#c9a84c', ' font-weight="800"'));
    h += T(M + 108, M + 50, 'PAGINAÇÃO DAS CHAPAS', 27, 'start', '#f4efe2', ' font-weight="700" letter-spacing="2"') + T(M + 108, M + 82, (d.cliente || 'Projeto') + (d.material ? ' · ' + d.material : ''), 18, 'start', '#c9a84c');
    var y = M + 128, n = pl.bins.length, leg = (d.pecas || []).map(function (pc, i) { return 'P' + (i + 1) + ' = ' + nomePeca(pc); }).join('     ');
    var dispo = FH - y - 84, nC = 0;
    pl.bins.forEach(function (b, bi) {
      var cota = dispo / n, k = Math.min((W - 4) / b.W, Math.max(60, cota - 64) / b.H), cw = b.W * k, ch = b.H * k;
      h += T(M, y + 22, b.tipo === 'sobra' ? 'Sobra do estoque · ' + f1(b.W) + ' × ' + f1(b.H) : 'Chapa ' + (++nC) + ' · ' + f1(b.W) + ' × ' + f1(b.H), 19, 'start', '#1f1d19', ' font-weight="700"') + T(M + W, y + 22, Math.round(b.uso * 100) + '% usada', 15, 'end', '#8b877e');
      var inner = chapaSvg(b, bi, k, (d.fotosChapa || {})[bi], false, true, null, true).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      h += '<g transform="translate(' + (M + (W - cw) / 2 - 1) + ',' + (y + 34) + ')">' + inner + '</g>';
      var ty = y + 34 + ch + 14;
      y = ty + 26;
    });
    var lx = M; h += '<line x1="' + M + '" y1="' + (FH - 70) + '" x2="' + (M + W) + '" y2="' + (FH - 70) + '" stroke="#e3e0d8"/>';
    (d.pecas || []).forEach(function (pc, i) { var t0 = 'P' + (i + 1) + ' · ' + nomePeca(pc); h += '<rect x="' + lx + '" y="' + (FH - 60) + '" width="18" height="18" rx="4" fill="' + mixc(PALP[i % PALP.length], '#ffffff', 0.45) + '" stroke="#15130f" stroke-width="1"/>' + T(lx + 26, FH - 46, t0, 15, 'start', '#1f1d19', ' font-weight="600"'); lx += 44 + t0.length * 8.6; });
    h += '' + T(M, FH - 24, 'Frontão encostado atrás do tampo, sainha encostada na frente, tudo no sentido do veio. Medidas em cm.', 13, 'start', '#8b877e');
    return h + '</svg>';
  }
  function svgPng(svg, w, hh) { return new Promise(function (ok, erro) { var img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })); img.onload = function () { var c = document.createElement('canvas'); c.width = w * 2; c.height = hh * 2; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(function (b) { b ? ok(b) : erro(new Error('Falha')); }, 'image/png'); }; img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('Falha ao desenhar')); }; img.src = url; }); }
  function compartilhar(blob, nome) { var f = new File([blob], nome, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: nome }).catch(function () {}); var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
  function telaPlano() {
    var d = st.d, o = document.createElement('div'); o.id = 'hrDesPl'; document.body.appendChild(o);
    st.plOp = st.plOp || { pag: true, usarSobras: true };
    o.innerHTML = '<div class="des-dica" style="padding:40px;text-align:center">Carregando as sobras do estoque…</div>';
    var desenhar = function (sobras, semRede) {
      var pl = planoCorte(d, sobras, st.plOp), ch = pl.ch, rs = resumo(d), P = ['#e9dfc7', '#cfe0d4', '#dcd6ec', '#f1d0c4', '#d6e4ee', '#efe2b0', '#e6cfe0', '#cfe7e6'];
      var h = '<div class="ia-top"><button class="des-ic" data-pl="sair">' + ic('x') + '</button><div style="flex:1"><b>' + ic('chapa') + ' Plano de corte</b><div class="des-sub">' + (pl.sobrasUsadas.length ? '' + ic('reciclar') + ' ' + pl.sobrasUsadas.length + (pl.sobrasUsadas.length > 1 ? ' sobras' : ' sobra') + ' + ' : '') + pl.chapas + (pl.chapas === 1 ? ' chapa nova' : ' chapas novas') + ' · ' + f1(Math.round(rs.m2 * 100) / 100) + ' m²</div></div></div><div style="flex:1;overflow:auto;padding:12px">';
      h += '<div class="des-sec"><div class="des-ch" style="margin-top:0">' + '<button type="button" data-pl="pag" class="' + (st.plOp.pag ? 'on' : '') + '">' + (st.plOp.pag ? '' + ic('check') + ' ' : '') + 'Paginação (veio contínuo)</button><button type="button" data-pl="sob" class="' + (st.plOp.usarSobras ? 'on' : '') + '">' + (st.plOp.usarSobras ? '' + ic('check') + ' ' : '') + '' + ic('reciclar') + ' Usar sobras</button></div>'
        + '<div class="des-g2"><div><span class="des-l">Chapa: comprimento</span><input class="des-i" id="plC" inputmode="decimal" value="' + ch.c + '"></div><div><span class="des-l">Chapa: largura</span><input class="des-i" id="plL" inputmode="decimal" value="' + ch.l + '"></div></div><button class="des-bt des-bt2" data-pl="recalc">Recalcular</button>'
        + (!d.material ? '<div class="des-av">' + ic('alerta') + ' Escreva o material do projeto para eu achar as sobras da mesma pedra.</div>' : semRede ? '<div class="des-av">' + ic('alerta') + ' Não consegui ver o estoque de sobras agora.</div>' : '') + '</div>';
      if (pl.grandes.length) h += '<div class="des-av">' + ic('alerta') + ' Não cabe numa chapa: ' + pl.grandes.map(function (g) { return esc(g.nome) + ' ' + f1(g.c) + '×' + f1(g.l); }).join(', ') + '. Coloque uma emenda na peça.</div>';
      var nC = 0;
      pl.bins.forEach(function (b, bi) {
        var k = 330 / Math.max(b.W, ch.c * 0.6), foto = (d.fotosChapa || {})[bi];
        var tit = b.tipo === 'sobra' ? '' + ic('reciclar') + ' Sobra ' + f1(b.W) + '×' + f1(b.H) + (b.origem ? ' <span style="text-transform:none;letter-spacing:0;color:#9a917e">· ' + esc(b.origem) + '</span>' : '') : 'Chapa ' + (++nC) + ' (' + f1(b.W) + '×' + f1(b.H) + ')';
        h += '<div class="des-sec"><h4>' + tit + ' <span style="margin-left:auto;color:#9a917e;text-transform:none;letter-spacing:0">' + Math.round(b.uso * 100) + '% usada</span></h4>' + chapaSvg(b, bi, k, foto, true, st.plOp.pag, Math.min(100, b.W / ch.c * 100 + 8) + '%')
          + '<div class="des-ch"><button type="button" data-plf="' + bi + '">' + ic('camera') + ' ' + (foto ? 'Trocar foto da chapa' : 'Foto da chapa') + '</button>' + (b.p.some(function (q) { return q.man; }) ? '<button type="button" data-plr="' + bi + '">' + ic('desfaz') + ' Voltar ao automático</button>' : '') + '</div>'
          + (b.p.some(function (q) { return q.colide; }) ? '<div class="des-av">' + ic('alerta') + ' Peça encavalada ou fora da chapa (em vermelho).</div>' : '')
          + b.p.map(function (q) { return '<div class="des-pc"><span>' + (st.plOp.pag ? '<b style="color:#c9a84c">P' + (q.it.g + 1) + '</b> ' : '') + esc(q.it.nome) + ((d.pecas || []).length > 1 ? ' <span class="des-sub">(' + esc(q.it.de) + ')</span>' : '') + '</span><b>' + f1(q.w) + ' × ' + f1(q.h) + '</b></div>'; }).join('') + '</div>';
      });
      h += '<button class="des-bt" data-pl="img">' + ic('enviar') + ' Imagem da paginação</button>';
      if (pl.sobrasUsadas.length) h += '<button class="des-bt des-bt2" data-pl="usar">' + ic('reciclar') + ' Marcar ' + (pl.sobrasUsadas.length > 1 ? 'essas sobras como usadas' : 'essa sobra como usada') + '</button>';
      if (pl.novas.length) h += '<div class="des-sec" style="margin-top:10px"><h4>' + ic('reciclar') + ' Sobras que vão ficar</h4>' + pl.novas.map(function (x) { return '<div class="des-pc"><span>' + esc(d.material || 'Pedra') + '</span><b>' + x.comp + ' × ' + x.larg + '</b></div>'; }).join('') + '<button class="des-bt" data-pl="guardar">Guardar no estoque de sobras</button></div>';
      h += '<div class="des-dica" style="text-align:center;margin-top:8px">' + (st.plOp.pag ? 'Paginação: cada peça (P1, P2…) sai junto com a sua sainha e o seu frontão, tudo no mesmo sentido do veio, para o desenho da pedra continuar. ' : '') + 'Confira o veio e as falhas da chapa antes de cortar.</div></div>';
      var sc = o.lastElementChild ? o.lastElementChild.scrollTop : 0; o.innerHTML = h; o.__pl = pl; if (o.lastElementChild) o.lastElementChild.scrollTop = sc;
    };
    // arrastar a peça na chapa: escolher onde o veio fica (paginação manual)
    var arP = null;
    o.addEventListener('pointerdown', function (e) { var g = e.target.closest('[data-q]'); if (!g || !o.__pl) return; var pr = g.getAttribute('data-q').split('|'), b = o.__pl.bins[+pr[0]], q = b.p[+pr[1]], sv = g.ownerSVGElement, r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal; e.preventDefault(); arP = { bi: +pr[0], q: q, b: b, x0: e.clientX, y0: e.clientY, grupo: b.p.filter(function (q2) { return q2.it.g === q.it.g; }).map(function (q2) { return { q: q2, x: q2.x, y: q2.y }; }), k: r.width / vb.width * (330 / Math.max(b.W, chapa().c * 0.6)), id: e.pointerId }; try { o.setPointerCapture(e.pointerId); } catch (er) {} });
    o.addEventListener('pointermove', function (e) { if (!arP || e.pointerId !== arP.id) return; e.preventDefault(); var dx = Math.round((e.clientX - arP.x0) / arP.k * 2) / 2, dy = Math.round((e.clientY - arP.y0) / arP.k * 2) / 2; d.pagMan = d.pagMan || {}; arP.grupo.forEach(function (m) { d.pagMan[m.q.it.k] = { b: arP.bi, x: m.x + dx, y: m.y + dy, w: m.q.w }; }); /* a peça anda junto com a sua sainha e o seu frontão */ if (!arP.raf) arP.raf = requestAnimationFrame(function () { if (arP) { arP.raf = 0; desenhar(st.sobras || []); } }); });
    o.addEventListener('pointerup', function () { if (arP) { arP = null; guardar(d); } });
    o.addEventListener('change', function (e) { var inp = e.target; if (!inp.matches || !inp.matches('#plFoto')) return; var f = inp.files && inp.files[0], bi = +inp.getAttribute('data-bi'); if (!f) return; var im = new Image(), u = URL.createObjectURL(f); im.onload = function () { var c = document.createElement('canvas'), kk = Math.min(1, 1000 / Math.max(im.width, im.height)); c.width = Math.round(im.width * kk); c.height = Math.round(im.height * kk); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); d.fotosChapa = d.fotosChapa || {}; d.fotosChapa[bi] = c.toDataURL('image/jpeg', 0.6); URL.revokeObjectURL(u); guardar(d); desenhar(st.sobras || []); aviso('Foto da chapa colocada. Arraste as peças para escolher onde fica o veio.'); }; im.src = u; });
    var carregar = function () { if (!d.material || !base()) { desenhar([], !!d.material); return; } api('/bot/sobras').then(function (r) { st.sobras = r.sobras || []; desenhar(st.sobras); }).catch(function () { desenhar([], true); }); };
    o.addEventListener('click', function (e) {
      var ff = e.target.closest('[data-plf]'); if (ff) { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'plFoto'; inp.style.display = 'none'; inp.setAttribute('data-bi', ff.getAttribute('data-plf')); o.appendChild(inp); inp.click(); return; }
      var rr = e.target.closest('[data-plr]'); if (rr) { var bi2 = +rr.getAttribute('data-plr'), m2 = d.pagMan || {}; Object.keys(m2).forEach(function (k2) { if (m2[k2].b === bi2) delete m2[k2]; }); guardar(d); desenhar(st.sobras || []); return; }
      var b = e.target.closest('[data-pl]'); if (!b) return; var a = b.getAttribute('data-pl'), pl = o.__pl;
      if (a === 'sair') { o.remove(); return; }
      if (a === 'img' && pl) { var svP = paginacaoSvg(d, pl); svgPng(svP, FW, pl.alturaFolha || FH).then(function (bl) { compartilhar(bl, 'Paginação ' + (d.cliente || 'HR') + '.png'); }).catch(function (er) { aviso('' + er.message); }); return; }
      if (a === 'pag' || a === 'sob') { if (a === 'pag') st.plOp.pag = !st.plOp.pag; else st.plOp.usarSobras = !st.plOp.usarSobras; desenhar(st.sobras || []); return; }
      if (a === 'recalc') { var c = num(o.querySelector('#plC').value), l = num(o.querySelector('#plL').value); if (c > 50 && l > 30) { try { localStorage.setItem('hr_chapa', JSON.stringify({ c: c, l: l })); } catch (er) {} } desenhar(st.sobras || []); desenharCv(); atualizarPainel(); return; }
      if (a === 'guardar' && pl) { if (!d.material) { aviso('Escreva o material do projeto primeiro.'); return; } api('/bot/sobras', { acao: 'guardar', itens: pl.novas.map(function (x) { return { material: d.material, comp: x.comp, larg: x.larg, origem: 'sobra do projeto ' + (d.cliente || '') }; }) }).then(function (r) { aviso('' + r.n + ' sobra(s) guardada(s) no estoque'); b.remove(); }).catch(function (er) { aviso('' + er.message); }); return; }
      if (a === 'usar' && pl) { api('/bot/sobras', { acao: 'usar', ids: pl.sobrasUsadas.map(function (x) { return x.id; }), pid: d.pid || '' }).then(function () { aviso('Sobra marcada como usada'); b.remove(); }).catch(function (er) { aviso('' + er.message); }); }
    });
    carregar();
  }
  function avisos(pc) {
    var gr = [], ch = chapa(); corte(pc).forEach(function (x) { if ((x.c > ch.c || x.l > ch.l) && (x.c > ch.l || x.l > ch.c) || x.c > Math.max(ch.c, ch.l)) gr.push(x.nome + ' ' + f1(x.c) + '×' + f1(x.l)); });
    var avG = gr.length ? [gr.join(', ') + ' passa do tamanho da chapa (' + ch.c + '×' + ch.l + '): coloque uma emenda (campo Emenda).'] : [];
    if (!oblq(pc)) return avG;
    var g = geo(pc), R = recortes(pc, g), m = g.main, out = [], nm = { reb: 'O rebaixo', cuba: 'A cuba', cook: 'O cooktop' };
    R.forEach(function (r) {
      if (r.n || r.t === 'furo' || r.perna) return;
      if (r.x0 < 3 || r.x1 > g.A - 3 || r.y0 < m.y0 + 2 || r.y1 > m.y1 - 1) out.push(nm[r.t] + ' passa da borda da pedra — confira a medida.');
      else if (pc.emenda !== 'inteira' && (r.x0 < m.x0 + 3 || r.x1 > m.x1 - 3)) out.push(nm[r.t] + ' passa pela emenda do L — em "Quem fica com o canto", troque para ' + (pc.emenda === 'perna' ? 'Fundo' : 'Perna') + ' ou mude a posição.');
    });
    var cb = R.filter(function (r) { return r.t === 'cuba'; })[0], rb = R.filter(function (r) { return r.t === 'reb'; })[0], ck = R.filter(function (r) { return r.t === 'cook'; })[0];
    if (cb && rb && (cb.x0 < rb.x0 || cb.x1 > rb.x1 || cb.y0 < rb.y0 || cb.y1 > rb.y1)) out.push('A cuba não cabe dentro do rebaixo.');
    var bate = function (a, b) { return a && b && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; };
    if (bate(ck, cb)) out.push('O cooktop está em cima da cuba.'); else if (bate(ck, rb)) out.push('O cooktop está em cima do rebaixo.');
    if (ck && cb && !bate(ck, cb) && Math.min(Math.abs(ck.x0 - cb.x1), Math.abs(cb.x0 - ck.x1)) < 15) out.push('Cooktop e cuba muito perto (menos de 15 cm).');
    return avG.concat(out);
  }

  // ── projeção oblíqua (como os seus desenhos) ──
  var KC = 0.38, KS = 0.6;
  function sentido(pc) { if (+pc.vista) return +pc.vista; return pc.tipo === 'L' ? (pc.perna === 'esq' ? 1 : -1) : 1; }
  function pj(x, y, z, c) { var tz = z; return [x + c * y, -(tz + KS * y)]; }
  function zv(z, T) { return z <= 0 ? z : z <= T ? z * T2(T) / T : T2(T) + (z - T); } // espessura um pouco exagerada p/ ler
  function T2(T) { return T <= 2 ? 2.6 : Math.max(T, 5); } // v469: sem sainha a pedra fica fina (2 cm) — antes engrossava e parecia sainha 45°
  var PLANTA = false; // vista de cima (planta), como nos projetos de fora
  function proj(pc, g) {
    var c = KC * sentido(pc), T = g.T;
    if (PLANTA) return function (x, y) { return [x, -y]; };
    return function (x, y, z) { return pj(x, y, zv(z, T), c); };
  }
  function bboxOb(pc) {
    var g = geo(pc), P = proj(pc, g), xs = [], ys = [];
    g.boxes.forEach(function (b) { [b.x0, b.x1].forEach(function (x) { [b.y0, b.y1].forEach(function (y) { [b.z0, b.z1].forEach(function (z) { var q = P(x, y, z); xs.push(q[0]); ys.push(q[1]); }); }); }); });
    return { x0: Math.min.apply(0, xs), x1: Math.max.apply(0, xs), y0: Math.min.apply(0, ys), y1: Math.max.apply(0, ys) };
  }
  function bboxPeca(pc) {
    if (ehSoleira(pc) && !MINI) return { w: Math.max(5, num(pc.A)), h: Math.max(2, num(pc.p)), mL: 16, mR: 300, mT: 48, mB: 58 }; // v559: vista de cima + perfil ao lado
    if (oblq(pc) && PLANTA && !MINI) { var bP = bboxOb(pc); return { w: bP.x1 - bP.x0, h: bP.y1 - bP.y0, mL: 110, mR: 120, mT: 200, mB: 120 }; } // v601
    if (oblq(pc)) { var b = bboxOb(pc); return { w: b.x1 - b.x0, h: b.y1 - b.y0, mL: 110, mR: 110, mT: pc.reb && pc.reb.on && pc.tipo !== 'prateleira' ? 135 : 78, mB: (pc.tipo === 'L' ? 78 : 30) + 40 }; }
    var A = Math.max(5, num(pc.A)), H = Math.max(5, num(pc.H));
    return pc.tipo === 'nicho' ? { w: A + 2 * nOut(pc), h: H + 2 * nOut(pc), mL: 80, mR: 30, mT: 70, mB: 90 } : { w: A, h: H, mL: 30, mR: 80, mT: 20, mB: 100 };
  }

  // ── desenho de uma peça em perspectiva ──
  var COR = { tr: '#4a4a52', vd: '#3f5e48', am: '#d9b23a', az: '#5bc0d6' };
  function mixc(h, t, k) { var a = parseInt(h.slice(1), 16), b = parseInt(t.slice(1), 16), r = function (sh) { var x = (a >> sh) & 255, y = (b >> sh) & 255; return Math.round(x + (y - x) * k); }; return '#' + ((1 << 24) + (r(16) << 16) + (r(8) << 8) + r(0)).toString(16).slice(1); }
  function tomDe(m) { // cor da pedra pelo nome do material
    var t = String(m || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), b = '#e4e1da';
    if (/preto|gabriel|absoluto|via lactea|nero|black/.test(t)) b = '#3a3a3d'; else if (/verde|ubatuba/.test(t)) b = '#56685d'; else if (/cinza|andorinha|corumba|ocre/.test(t)) b = '#a5a6a8';
    else if (/marrom|cafe|bahia|imperial|tabaco|castanho/.test(t)) b = '#7b6352'; else if (/amarelo|ornamental|cecilia|giallo|dourado|gold/.test(t)) b = '#d2bf95'; else if (/branco|marfim|carrara|dallas|itaunas|siena|polar|prime|white|nano/.test(t)) b = '#efeee9';
    var esc = (parseInt(b.slice(1, 3), 16) + parseInt(b.slice(3, 5), 16) + parseInt(b.slice(5, 7), 16)) / 765 < 0.5;
    return { top: mixc(b, '#ffffff', esc ? 0.12 : 0.35), front: mixc(b, '#000000', 0.12), side: mixc(b, '#000000', 0.24), line: esc ? '#111113' : '#3a3a3e', furo: esc ? '#cfd2d6' : '#d6d9dd', fundo: '#b9bdc3', reb: mixc(b, '#000000', esc ? 0.06 : 0.07), escura: esc };
  }
  var TOM = tomDe('');
  function poly(pts, extra) { return '<polygon points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" ' + (extra || 'fill="#fff"') + '/>'; }
  function txt(x, y, t, fs, anc, cor, extra) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + fs + '" text-anchor="' + (anc || 'middle') + '" fill="' + (cor || COR.vd) + '"' + (extra || '') + '>' + esc(t) + '</text>'; }
  function dimTxt(x, y, t, fs, anc, key) { // número da medida; na tela vira um "botão" para tocar e mudar
    if (MINI) return ''; var h = txt(x, y, t, fs, anc, null, ' stroke="#ffffff" stroke-width="6" stroke-linejoin="round" paint-order="stroke"'); if (!INTER || !key) return h;
    var w = String(t).length * fs * 0.58 + 22, a = anc || 'middle', x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w + 11 : x - 11;
    return '<g data-dim="' + key + '" style="cursor:pointer"><rect x="' + x0.toFixed(1) + '" y="' + (y - fs * 0.86).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (fs * 1.12).toFixed(1) + '" rx="10" fill="#e8c96a" fill-opacity=".16" stroke="none"/>' + h + '</g>';
  }
  function cota(a, b, n, d, t, fs, key, semIniExt, semFimExt) { // a,b: pontos na tela; n: direção para fora; d: afastamento
    if (MINI) return '';
    var o1 = [a[0] + n[0] * d, a[1] + n[1] * d], o2 = [b[0] + n[0] * d, b[1] + n[1] * d], ln = 'stroke="' + '#7a7a80' + '" stroke-width="1.3" fill="none"', h = '';
    var ext = function (p, o) { return '<line x1="' + (p[0] + n[0] * 2).toFixed(1) + '" y1="' + (p[1] + n[1] * 2).toFixed(1) + '" x2="' + (o[0] + n[0] * 8).toFixed(1) + '" y2="' + (o[1] + n[1] * 8).toFixed(1) + '" ' + ln + '/>'; };
    if (!semIniExt) h += ext(a, o1); if (!semFimExt) h += ext(b, o2);
    var vx = o2[0] - o1[0], vy = o2[1] - o1[1], L0 = Math.hypot(vx, vy) || 1, u = [vx / L0, vy / L0];
    h += '<line x1="' + (o1[0] - u[0] * 8).toFixed(1) + '" y1="' + (o1[1] - u[1] * 8).toFixed(1) + '" x2="' + (o2[0] + u[0] * 8).toFixed(1) + '" y2="' + (o2[1] + u[1] * 8).toFixed(1) + '" ' + ln + '/>';
    var tick = function (o) { var k = 7, tx = (u[0] + n[0]) * k, ty = (u[1] + n[1]) * k; return '<line x1="' + (o[0] - tx).toFixed(1) + '" y1="' + (o[1] - ty).toFixed(1) + '" x2="' + (o[0] + tx).toFixed(1) + '" y2="' + (o[1] + ty).toFixed(1) + '" stroke="' + '#55555b' + '" stroke-width="2.4"/>'; };
    h += tick(o1) + tick(o2);
    var ang = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    var mx = (o1[0] + o2[0]) / 2 + n[0] * (fs * 0.35), my = (o1[1] + o2[1]) / 2 + n[1] * (fs * 0.35), up = Math.abs(ang) < 1 ? -1 : 0;
    if (Math.abs(ang) < 1 && n[1] > 0) { my = (o1[1] + o2[1]) / 2 + fs * 0.95; } else if (Math.abs(ang) < 1) my = (o1[1] + o2[1]) / 2 - 8;
    else if (Math.abs(Math.abs(ang) - 90) < 1) { mx = (o1[0] + o2[0]) / 2 + n[0] * 12; my = (o1[1] + o2[1]) / 2 + fs * 0.35; return h + dimTxt(mx, my, t, fs, n[0] > 0 ? 'start' : 'end', key); }
    else { mx = (o1[0] + o2[0]) / 2 + n[0] * (fs * 0.55); my = (o1[1] + o2[1]) / 2 + n[1] * (fs * 0.55) + fs * 0.35; }
    return h + (Math.abs(ang) < 1 ? dimTxt(mx, my, t, fs, 'middle', key) : '<g transform="rotate(' + ang.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + (my - fs * 0.35).toFixed(1) + ')">' + dimTxt(mx, my, t, fs, 'middle', key) + '</g>');
  }
  function setaCentro(pc, g, R, S, idx) { // v594: setinha do canto até o centro da cuba (ou da área molhada), em cima da pedra
    if (MINI || !oblq(pc)) return ''; var m = g.main, cb = R.filter(function (r) { return r.t === 'cuba'; })[0], rb = R.filter(function (r) { return r.t === 'reb'; })[0], alvo = cb || rb; if (!alvo) return '';
    var cx = cb ? cb.cx : (rb.x0 + rb.x1) / 2, c = pc.cuba || {}, ref = cb ? (!vazio(c.x) ? (c.ref === 'dir' ? 'dir' : 'esq') : (g.A - cx < cx ? 'dir' : 'esq')) : (pc.reb.ref === 'dir' ? 'dir' : 'esq');
    var xe = ref === 'dir' ? g.A : 0, dist = Math.abs(cx - xe); if (dist < 3) return '';
    var y = Math.max(m.y0 + 4, (m.y0 + alvo.y0) / 2), z = g.T + 0.2, a = S(xe, y, z), b = S(cx, y, z), vx = b[0] - a[0], vy = b[1] - a[1], L0 = Math.hypot(vx, vy) || 1, u = [vx / L0, vy / L0], n = [-u[1], u[0]], k = 13;
    var cor = '#ffd54a', h = '<g pointer-events="none"><line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="#1a1408" stroke-width="6" stroke-linecap="round"/><line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="' + cor + '" stroke-width="3"/>';
    [[a, 1], [b, -1]].forEach(function (q) { var p0 = q[0], sg = q[1]; h += poly([p0, [p0[0] + sg * u[0] * k + n[0] * k * 0.5, p0[1] + sg * u[1] * k + n[1] * k * 0.5], [p0[0] + sg * u[0] * k - n[0] * k * 0.5, p0[1] + sg * u[1] * k - n[1] * k * 0.5]], 'fill="' + cor + '" stroke="#1a1408" stroke-width="1.5"'); });
    var cc = S(cx, cb ? cb.cy : (rb.y0 + rb.y1) / 2, z); h += '<line x1="' + b[0].toFixed(1) + '" y1="' + b[1].toFixed(1) + '" x2="' + cc[0].toFixed(1) + '" y2="' + cc[1].toFixed(1) + '" stroke="' + cor + '" stroke-width="2" stroke-dasharray="6 5"/><circle cx="' + cc[0].toFixed(1) + '" cy="' + cc[1].toFixed(1) + '" r="5" fill="' + cor + '" stroke="#1a1408" stroke-width="1.5"/></g>';
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 12, t = f1(dist), fsz = 30, ang = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    var tx = '<text x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '" font-size="' + fsz + '" font-weight="800" text-anchor="middle" fill="#ffffff" stroke="#1a1408" stroke-width="5" paint-order="stroke" transform="rotate(' + ang.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ')">' + t + '</text>';
    if (INTER && idx >= 0) tx = '<g data-dim="' + idx + '|cubx" style="cursor:pointer">' + tx + '</g>';
    return h + tx;
  }
  function antes(a, b, c) { // a fica atrás de b?
    var yov = a.y0 < b.y1 && b.y0 < a.y1;
    if (!yov) return a.y0 >= b.y1;
    var xov = a.x0 < b.x1 && b.x0 < a.x1;
    if (!xov) return c > 0 ? a.x1 <= b.x0 : a.x0 >= b.x1;
    return a.z1 <= b.z0;
  }
  function ordenar(L, c) { var r = L.slice(); for (var i = 0; i < r.length; i++) for (var j = i + 1; j < r.length; j++) if (antes(r[j], r[i], c) && !antes(r[i], r[j], c)) { var t = r[i]; r[i] = r[j]; r[j] = t; } return r; }
  // v599: 3D com acabamento de render — faces com degradê, granito pontilhado, quina polida com brilho, sombra no chão, cuba inox
  function defs3D() {
    var p = CLP, t = TOM, esc0 = t.escura, sd = 7, dots = '';
    for (var i = 0; i < 230; i++) { sd = (sd * 9301 + 49297) % 233280; var x = sd / 233280 * 96; sd = (sd * 9301 + 49297) % 233280; var y = sd / 233280 * 96; sd = (sd * 9301 + 49297) % 233280; var r = 0.4 + sd / 233280 * 1.3, cl = i % 3 === 0 ? (esc0 ? '#d8d8d8' : '#5a5650') : (esc0 ? '#7d7d80' : '#9b958b'); dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '" fill="' + cl + '" fill-opacity="' + (esc0 ? 0.32 : 0.28) + '"/>'; }
    return '<defs><linearGradient id="' + p + 'gT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + mixc(t.top, '#ffffff', esc0 ? 0.16 : 0.25) + '"/><stop offset=".55" stop-color="' + t.top + '"/><stop offset="1" stop-color="' + mixc(t.top, '#000000', 0.1) + '"/></linearGradient>'
      + '<linearGradient id="' + p + 'gF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mixc(t.front, '#ffffff', 0.1) + '"/><stop offset="1" stop-color="' + mixc(t.front, '#000000', 0.18) + '"/></linearGradient>'
      + '<linearGradient id="' + p + 'gS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + mixc(t.side, '#000000', 0.05) + '"/><stop offset="1" stop-color="' + mixc(t.side, '#000000', 0.25) + '"/></linearGradient>'
      + '<linearGradient id="' + p + 'gI" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#c9ced5"/><stop offset="1" stop-color="#9aa2ac"/></linearGradient>'
      + '<linearGradient id="' + p + 'gV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3c42"/><stop offset=".45" stop-color="#16171a"/><stop offset="1" stop-color="#0c0d0f"/></linearGradient>'
      + '<pattern id="' + p + 'pG" width="96" height="96" patternUnits="userSpaceOnUse">' + dots + '</pattern>'
      + '<filter id="' + p + 'fS" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>';
  }
  function setaDupla(x, y, r, cor) { var f = function (v) { return v.toFixed(1); }; return '<path d="M' + f(x - r) + ' ' + f(y) + 'H' + f(x + r) + 'M' + f(x - r + 5) + ' ' + f(y - 5) + 'L' + f(x - r) + ' ' + f(y) + 'L' + f(x - r + 5) + ' ' + f(y + 5) + 'M' + f(x + r - 5) + ' ' + f(y - 5) + 'L' + f(x + r) + ' ' + f(y) + 'L' + f(x + r - 5) + ' ' + f(y + 5) + '" fill="none" stroke="' + cor + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'; } // v604: seta desenhada (sem caractere)
  function caixa(b, P, c, s, ox, oy, sw) {
    var S = function (x, y, z) { var q = P(x, y, z); return [ox + q[0] * s, oy + q[1] * s]; }, h = '', st0 = ' stroke="' + TOM.line + '" stroke-width="' + sw + '" stroke-linejoin="round"', stS = 'fill="url(#' + CLP + 'gS)"' + st0, stF = 'fill="url(#' + CLP + 'gF)"' + st0, stT = 'fill="url(#' + CLP + 'gT)"' + st0, st = stF;
    var xs = c > 0 ? b.x1 : b.x0, zs = b.zs != null && ((c > 0 && b.k === 'tE') || (c < 0 && b.k === 'tD')) ? b.zs : b.z0; // no degrau do rebaixo só aparece a parte de cima
    var ys = zs !== b.z0 && b.ys != null ? b.ys : b.y0;
    if (!b.semLado) h += poly([S(xs, ys, zs), S(xs, b.y1, zs), S(xs, b.y1, b.z1), S(xs, ys, b.z1)], stS);
    h += poly([S(b.x0, b.y0, b.z0), S(b.x1, b.y0, b.z0), S(b.x1, b.y0, b.z1), S(b.x0, b.y0, b.z1)], stF);
    var tp = [S(b.x0, b.y0, b.z1), S(b.x1, b.y0, b.z1), S(b.x1, b.y1, b.z1), S(b.x0, b.y1, b.z1)];
    h += poly(tp, stT) + poly(tp, 'fill="url(#' + CLP + 'pG)" stroke="none"');
    if (b.g === 'slab' || b.g === 'fr') h += '<line x1="' + tp[0][0].toFixed(1) + '" y1="' + tp[0][1].toFixed(1) + '" x2="' + tp[1][0].toFixed(1) + '" y2="' + tp[1][1].toFixed(1) + '" stroke="#ffffff" stroke-opacity="' + (TOM.escura ? 0.38 : 0.7) + '" stroke-width="' + (sw * 1.1).toFixed(2) + '" stroke-linecap="round"/>'; // quina polida
    return h;
  }
  var nClip = 0, CLP = 'hrc', INTER = false, MINI = false, nMini = 0;
  function recorteSvg(r, P, s, ox, oy, z, sw) {
    var S = function (x, y, zz) { var q = P(x, y, zz == null ? z : zz); return [ox + q[0] * s, oy + q[1] * s]; }, h = '', ln = 'fill="none" stroke="' + TOM.line + '" stroke-width="' + sw + '" stroke-linejoin="round"';
    var ret = [S(r.x0, r.y0), S(r.x1, r.y0), S(r.x1, r.y1), S(r.x0, r.y1)];
    var circ = function (cx, cy, rx, ry, zz) { var pts = []; for (var i = 0; i < 48; i++) { var a = i / 48 * Math.PI * 2; pts.push(S(cx + rx * Math.cos(a), cy + ry * Math.sin(a), zz)); } return pts; };
    var bacia = function (dz, so) { // furo com fundo: parede de trás e lateral aparecem por dentro
      var id = CLP + (++nClip), x0 = r.x0, x1 = r.x1, y0 = r.y0, y1 = r.y1;
      if (so) { y0 = r.y1 - Math.max(5, (r.y1 - r.y0) * 0.22); x0 = r.x0 + (r.x1 - r.x0) * 0.08; x1 = r.x1 - (r.x1 - r.x0) * 0.08; }
      var fundo = [S(x0, y0, z - dz), S(x1, y0, z - dz), S(x1, y1, z - dz), S(x0, y1, z - dz)], g2 = '<clipPath id="' + id + '">' + poly(ret, '') + '</clipPath>' + poly(ret, 'fill="' + (r.f === 'esculpida' || r.f === 'rampada' ? TOM.reb : 'url(#' + CLP + 'gI)') + '" stroke="none"') + '<g clip-path="url(#' + id + ')">';
      g2 += poly(fundo, 'fill="' + (r.f === 'esculpida' || r.f === 'rampada' ? TOM.side : '#b4bac2') + '" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.6) + '" stroke-linejoin="round"'); if (!(r.f === 'esculpida' || r.f === 'rampada')) { var dcx = (x0 + x1) / 2, dcy = (y0 + y1) / 2; g2 += poly(circ(dcx, dcy, 2.6, 2.6, z - dz), 'fill="#6d747e" stroke="#4a5058" stroke-width="' + (sw * 0.5) + '"'); }
      if (so) { g2 += '<line x1="' + ret[0][0] + '" y1="' + ret[0][1] + '" x2="' + fundo[0][0] + '" y2="' + fundo[0][1] + '" ' + ln + '/>' + '<line x1="' + ret[1][0] + '" y1="' + ret[1][1] + '" x2="' + fundo[1][0] + '" y2="' + fundo[1][1] + '" ' + ln + '/>'; }
      else [0, 1, 2, 3].forEach(function (i) { g2 += '<line x1="' + ret[i][0] + '" y1="' + ret[i][1] + '" x2="' + fundo[i][0] + '" y2="' + fundo[i][1] + '" ' + ln + '/>'; });
      return g2 + '</g>' + poly(ret, ln);
    };
    if (r.t === 'reb') {
      // americano: recorte com os cantos arredondados e a borda polida (a frente da pedra continua inteira)
      var arr2 = function (zz, rd) { var L2 = [], cs = [[r.x1 - rd, r.y0 + rd, -90], [r.x1 - rd, r.y1 - rd, 0], [r.x0 + rd, r.y1 - rd, 90], [r.x0 + rd, r.y0 + rd, 180]]; cs.forEach(function (c0) { for (var k = 0; k <= 4; k++) { var an = (c0[2] + k * 22.5) * Math.PI / 180; L2.push(S(c0[0] + rd * Math.cos(an), c0[1] + rd * Math.sin(an), zz)); } }); return L2; };
      var rr2 = Math.min(6, (r.x1 - r.x0) / 4, (r.y1 - r.y0) / 4), retR = arr2(z, rr2), id = CLP + (++nClip), deg = arr2(z - 2.2, Math.max(1, rr2 - 1.5));
      h += '<clipPath id="' + id + '">' + poly(retR, '') + '</clipPath>' + poly(retR, 'fill="' + TOM.reb + '" stroke="none"') + '<g clip-path="url(#' + id + ')">' + poly(deg, ln) + '</g>';
      h += poly(retR, 'fill="none" stroke="' + TOM.line + '" stroke-width="' + (sw * 1.45) + '" stroke-linejoin="round"');
    } else if (r.t === 'cook') {
      h += poly(ret, 'fill="url(#' + CLP + 'gV)" stroke="#050506" stroke-width="' + sw + '" stroke-linejoin="round"') + poly([S(r.x0 + (r.x1 - r.x0) * 0.05, r.y1 - 2), S(r.x0 + (r.x1 - r.x0) * 0.35, r.y1 - 2), S(r.x0 + (r.x1 - r.x0) * 0.15, r.y0 + 2), S(r.x0 + 2, r.y0 + 2)], 'fill="#ffffff" fill-opacity=".07" stroke="none"');
      var bw = (r.x1 - r.x0), bh = (r.y1 - r.y0);
      [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].forEach(function (k) { h += poly(circ(r.x0 + bw * k[0], r.y0 + bh * k[1], bw * 0.12, bw * 0.12), 'fill="none" stroke="#8d9097" stroke-width="' + (sw * 0.8) + '"'); });
    } else if (r.t === 'furo') { h += poly(circ(r.cx, r.cy, 1.8, 1.8), 'fill="' + TOM.fundo + '" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.7) + '"');
    } else if (r.t === 'cuba' && r.apoio) { // lavatório com cuba de sobrepor: só o furo do ralo e o da torneira; a cuba fica em cima (tracejada)
      var tr = 'fill="#ffffff" fill-opacity=".55" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.6) + '" stroke-dasharray="7 6"';
      if (r.f === 'redonda' || r.f === 'oval') h += poly(circ(r.cx, r.cy, (r.x1 - r.x0) / 2, (r.y1 - r.y0) / 2), tr);
      else h += poly([S(r.x0, r.y0), S(r.x1, r.y0), S(r.x1, r.y1), S(r.x0, r.y1)], tr);
      h += poly(circ(r.cx, r.cy, 2.5, 2.5), ln);
    } else if (r.t === 'cuba') {
      if (r.f === 'redonda' || r.f === 'oval') {
        var rx = (r.x1 - r.x0) / 2, ry = (r.y1 - r.y0) / 2;
        h += poly(circ(r.cx, r.cy, rx, ry), ln);
        if (r.inst === 'sobrepor') h += poly(circ(r.cx, r.cy, rx * 0.84, ry * 0.84), ln);
      } else if (r.f === 'esculpida' || r.f === 'rampada') h += bacia(12, r.f === 'rampada');
      else { h += bacia(5); if (r.inst === 'sobrepor') { var g = 2.2; h += poly([S(r.x0 - g, r.y0 - g), S(r.x1 + g, r.y0 - g), S(r.x1 + g, r.y1 + g), S(r.x0 - g, r.y1 + g)], ln); } }
    }
    return h;
  }
  // ═══ v597: PLANTA TÉCNICA (como as marmorarias grandes): pedra branca com contorno preto, parede hachurada,
  // frontão hachurado, cuba com EIXO (traço-ponto), todas as cotas FORA da pedra em linhas organizadas, perfil da borda ao lado ═══
  var TEC_K = '#1f1d19', TEC_EIXO = '#b0342a';
  function tecCorpo(pc, g, R, S, s, it, idx) {
    var h = '', A = g.A, Y = g.Ymax, m = g.main, L = pc.tipo === 'L', dir = pc.perna !== 'esq', WT = 11, ff = function (v) { return v.toFixed(1); };
    var rect = function (x0, y0, x1, y1, ext) { var a = S(x0, y1, 0), b = S(x1, y0, 0); return '<rect x="' + ff(a[0]) + '" y="' + ff(a[1]) + '" width="' + ff(Math.max(0.5, b[0] - a[0])) + '" height="' + ff(Math.max(0.5, b[1] - a[1])) + '" ' + ext + '/>'; };
    var lin = function (p, q, ext) { return '<line x1="' + ff(p[0]) + '" y1="' + ff(p[1]) + '" x2="' + ff(q[0]) + '" y2="' + ff(q[1]) + '" ' + ext + '/>'; };
    h += '<defs><pattern id="tecHP" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#ebe8e1"/><line x1="0" y1="0" x2="0" y2="8" stroke="#8c867a" stroke-width="1.4"/></pattern><pattern id="tecHF" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="6" height="6" fill="#ddd6c6"/><line x1="0" y1="0" x2="0" y2="6" stroke="#9a8f78" stroke-width="1"/></pattern></defs>';
    // paredes (por fora da pedra)
    var paredes = [{ a: [0, Y], b: [A, Y], n: [0, -1] }];
    if (L) paredes.push(dir ? { a: [A, 0], b: [A, Y], n: [1, 0] } : { a: [0, 0], b: [0, Y], n: [-1, 0] });
    else { if (pc.frE) paredes.push({ a: [0, 0], b: [0, Y], n: [-1, 0] }); if (pc.frD) paredes.push({ a: [A, 0], b: [A, Y], n: [1, 0] }); }
    var temPar = function (lado) { return paredes.some(function (w) { return lado === 'E' ? w.n[0] < 0 : lado === 'D' ? w.n[0] > 0 : w.n[1] < 0; }); };
    paredes.forEach(function (w) { var p = S(w.a[0], w.a[1], 0), q = S(w.b[0], w.b[1], 0), vert = w.n[0] !== 0, e0 = vert ? (temPar('T') ? WT : 0) : 0, eA = !vert && temPar('E') ? WT : 0, eB = !vert && temPar('D') ? WT : 0;
      var x0 = Math.min(p[0], q[0]) - eA, x1 = Math.max(p[0], q[0]) + eB, y0 = Math.min(p[1], q[1]) - e0, y1 = Math.max(p[1], q[1]);
      if (vert) { x0 = w.n[0] > 0 ? p[0] : p[0] - WT; x1 = x0 + WT; } else { y0 = p[1] - WT; y1 = p[1]; }
      h += '<rect x="' + ff(x0) + '" y="' + ff(y0) + '" width="' + ff(x1 - x0) + '" height="' + ff(y1 - y0) + '" fill="url(#tecHP)" stroke="#8c867a" stroke-width="1"/>'; });
    // pedras
    g.boxes.filter(function (b) { return b.g === 'slab' && b.k !== 'rebF'; }).forEach(function (b) { h += rect(b.x0, b.y0, b.x1, b.y1, 'fill="' + (b.k === 'rebN' ? '#eef1f4' : '#ffffff') + '" stroke="' + TEC_K + '" stroke-width="2.2"'); });
    // frontões (hachurados, divididos como vão ser cortados)
    g.boxes.filter(function (b) { return b.g === 'fr'; }).forEach(function (b) { var ex = Math.max(0, 5 / s - (b.x1 - b.x0)) , ey = Math.max(0, 5 / s - (b.y1 - b.y0)), x0 = b.x0, x1 = b.x1, y0 = b.y0, y1 = b.y1; if (ex) { if (x0 <= 0.01) x1 += ex; else x0 -= ex; } if (ey) y0 -= ey; h += rect(x0, y0, x1, y1, 'fill="#d9d2c2" stroke="' + TEC_K + '" stroke-width="1.2"'); });
    // recortes
    var cb = R.filter(function (r) { return r.t === 'cuba'; })[0], rb = R.filter(function (r) { return r.t === 'reb'; })[0], ck = R.filter(function (r) { return r.t === 'cook'; })[0];
    R.forEach(function (r) {
      if (r.t === 'reb' && !r.n) h += rect(r.x0, r.y0, r.x1, r.y1, 'fill="none" stroke="#4d4d55" stroke-width="1.6" stroke-dasharray="9 6"');
      else if (r.t === 'cook') { h += rect(r.x0, r.y0, r.x1, r.y1, 'fill="#fafafa" stroke="' + TEC_K + '" stroke-width="1.5" rx="3"'); var rw = Math.min(r.x1 - r.x0, r.y1 - r.y0) * 0.17; [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]].forEach(function (k) { var c0 = S(r.x0 + (r.x1 - r.x0) * k[0], r.y0 + (r.y1 - r.y0) * k[1], 0); h += '<circle cx="' + ff(c0[0]) + '" cy="' + ff(c0[1]) + '" r="' + ff(rw * s) + '" fill="none" stroke="#6b6b73" stroke-width="1.2"/>'; }); }
      else if (r.t === 'furo') { var c1 = S(r.cx, r.cy, 0); h += '<circle cx="' + ff(c1[0]) + '" cy="' + ff(c1[1]) + '" r="' + ff(Math.max(3, 1.8 * s)) + '" fill="#fff" stroke="' + TEC_K + '" stroke-width="1.4"/>'; }
      else if (r.t === 'cuba') {
        var c2 = S(r.cx, r.cy, 0), rw2 = (r.x1 - r.x0) * s / 2, rh2 = (r.y1 - r.y0) * s / 2, rd = Math.min(4 * s, rw2, rh2);
        if (r.f === 'redonda' || r.f === 'oval') h += '<ellipse cx="' + ff(c2[0]) + '" cy="' + ff(c2[1]) + '" rx="' + ff(rw2) + '" ry="' + ff(rh2) + '" fill="#f1f3f5" stroke="' + TEC_K + '" stroke-width="1.8"/><ellipse cx="' + ff(c2[0]) + '" cy="' + ff(c2[1]) + '" rx="' + ff(Math.max(2, rw2 - 2.5 * s)) + '" ry="' + ff(Math.max(2, rh2 - 2.5 * s)) + '" fill="none" stroke="#9aa0a8" stroke-width="1"/>';
        else { h += rect(r.x0, r.y0, r.x1, r.y1, 'fill="#f1f3f5" stroke="' + TEC_K + '" stroke-width="1.8" rx="' + ff(rd) + '"'); if (!/esculp|rampada/.test(r.f)) h += rect(r.x0 + 2.5, r.y0 + 2.5, r.x1 - 2.5, r.y1 - 2.5, 'fill="none" stroke="#9aa0a8" stroke-width="1" rx="' + ff(Math.max(1, rd - 2.5 * s)) + '"'); else { var q0 = S(r.x0, r.y1, 0), q1 = S(r.x1, r.y1, 0), q2 = S(r.x1, r.y0, 0), q3 = S(r.x0, r.y0, 0), dr = S(r.cx, r.f === 'rampada' ? r.y1 - 4 : r.cy, 0); [q0, q1, q2, q3].forEach(function (q) { h += lin(q, dr, 'stroke="#9aa0a8" stroke-width="1"'); }); } }
        h += '<circle cx="' + ff(c2[0]) + '" cy="' + ff(c2[1]) + '" r="' + ff(Math.max(3, 2.2 * s)) + '" fill="#fff" stroke="#6b6b73" stroke-width="1.2"/>';
      }
    });
    // eixo da cuba (ou da área molhada): traço-ponto, sobe até a cota de cima
    var alvo = cb || (rb && !rb.n ? rb : null), ex0 = alvo ? (cb ? cb.cx : (rb.x0 + rb.x1) / 2) : 0, ey0 = alvo ? (cb ? cb.cy : (rb.y0 + rb.y1) / 2) : 0, eixoDP = 'stroke="' + TEC_EIXO + '" stroke-width="1.2" stroke-dasharray="16 4 3 4"';
    // ── v601: cotas organizadas: em cima (de dentro para fora) 1) eixos  2) pedras  3) total; só as linhas que existem, mesmo espaçamento ──
    var fs = 26, fsT = 28, k = function (kk) { return it ? idx + '|' + kk : null }, ESP = 50, D0 = WT + 36;
    var topo = function (x0, x1, lin0, t, kk, f) { var off = lin0 > 0 ? D0 + (lin0 - 1) * ESP + 16 : 0, a2 = S(x0, Y, 0), b2 = S(x1, Y, 0); return cota([a2[0], a2[1] - off], [b2[0], b2[1] - off], [0, -1], D0 + lin0 * ESP - off, t, f || fs, k(kk)); }; // linhas de chamada de fora começam depois da linha de dentro (não cruzam os números)
    var linhas = [], baixo = [];
    var segE = null; if (alvo) { var ref = cb ? (!vazio((pc.cuba || {}).x) ? ((pc.cuba || {}).ref === 'dir' ? 'dir' : 'esq') : (A - ex0 < ex0 ? 'dir' : 'esq')) : (pc.reb.ref === 'dir' ? 'dir' : 'esq'), xw = ref === 'dir' ? A : 0; segE = { a: Math.min(xw, ex0), b: Math.max(xw, ex0), t: f1(Math.abs(ex0 - xw)), kk: 'cubx', eixo: ex0 }; }
    var segC = null; if (ck && !ck.perna) segC = { a: 0, b: ck.cx, t: f1(ck.cx), kk: 'cookx', eixo: ck.cx };
    var fila1 = []; if (segE) fila1.push(segE);
    if (segC) { var sobre = segE && segC.b > segE.a + 0.5 && segC.a < segE.b - 0.5, pbC = L ? g.boxes.filter(function (b) { return b.k === 'perna'; })[0] : null, bateP = !!(pbC && segC.b > pbC.x0 && segC.a < pbC.x1);
      if (!sobre) fila1.push(segC); else if (!bateP) baixo.push(segC); }
    if (fila1.length) linhas.push(fila1);
    var cozLinha = segC && fila1.indexOf(segC) < 0 && baixo.indexOf(segC) < 0; if (cozLinha) linhas.push([segC]); // cooktop numa linha própria quando não cabe junto da cuba nem embaixo
    var xs = []; g.boxes.forEach(function (b) { if (b.g === 'slab' && b.k !== 'rebF' && b.y1 >= Y - 0.5) xs.push(b.x0, b.x1); }); xs = xs.map(function (v) { return Math.round(v * 10) / 10; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var largIg = !L || vazio(pc.pB) || Math.abs(num(pc.pB) - g.p) < 0.5; // v602: largura igual nas bancadas → aparece uma vez só
    if (xs.length > 2) { var fila2 = []; for (var i = 0; i < xs.length - 1; i++) if (!(largIg && L && Math.abs(xs[i + 1] - xs[i] - g.p) < 0.5 && (dir ? i === xs.length - 2 : i === 0))) fila2.push({ a: xs[i], b: xs[i + 1], t: f1(xs[i + 1] - xs[i]), kk: L && pc.emenda === 'perna' ? (Math.abs(xs[i + 1] - xs[i] - (m.x1 - m.x0)) < 0.2 ? 'Lf' : 'pB') : null }); linhas.push(fila2); }
    linhas.push([{ a: 0, b: A, t: f1(A), kk: 'A', tot: true }]);
    linhas.forEach(function (fl, li) { fl.forEach(function (sg) { h += topo(sg.a, sg.b, li, sg.t, sg.kk, sg.tot ? fsT : fs); }); });
    // eixos: traço-ponto até a 1ª linha de cota, com a palavra EIXO deitada ao lado
    var desEixo = function (rc, xe, ye, paraCima) { var hw = (rc.x1 - rc.x0) / 2 + 5, hy = (rc.y1 - rc.y0) / 2 + 5, h2 = lin(S(xe - hw, ye, 0), S(xe + hw, ye, 0), eixoDP); if (paraCima) { var tp = S(xe, Y, 0), yy = tp[1] - D0 - 6; h2 += lin(S(xe, ye - hy, 0), [tp[0], yy], eixoDP) + '<text transform="translate(' + ff(tp[0] - 5) + ',' + ff(tp[1] - WT - 4) + ') rotate(-90)" font-size="11.5" font-weight="800" letter-spacing="1.5" fill="' + TEC_EIXO + '">EIXO</text>'; } else { var bt = S(xe, 0, 0), y0b = S(0, m.y0, 0)[1]; h2 += lin(S(xe, ye + hy, 0), [bt[0], y0b + 34 + (rb ? 50 : 0) + 6], eixoDP); } return h2; };
    if (alvo) h += desEixo(alvo, ex0, ey0, true);
    if (segC) h += desEixo(ck, ck.cx, (ck.y0 + ck.y1) / 2, fila1.indexOf(segC) >= 0 || cozLinha);
    // lateral: largura na ponta livre; no L, a perna do lado da parede
    var xL = L ? (dir ? 0 : A) : (temPar('E') && !temPar('D') ? A : 0), nL = xL === 0 ? -1 : 1, dL0 = (xL === 0 ? temPar('E') : temPar('D')) ? WT + 36 : 36;
    h += cota(S(xL, m.y0, 0), S(xL, m.y1, 0), [nL, 0], dL0, f1(m.y1 - m.y0), fs, k('p'));
    if (L) { var xP = dir ? A : 0, nP = dir ? 1 : -1, pb = g.boxes.filter(function (b) { return b.k === 'perna'; })[0];
      if (pc.emenda === 'principal') { h += cota(S(xP, 0, 0), S(xP, Y - g.p, 0), [nP, 0], WT + 36, f1(Y - g.p), fs, k('B')); if (!largIg) h += cota(S(xP, Y - g.p, 0), S(xP, Y, 0), [nP, 0], WT + 36, f1(g.p), fs, k('p')); }
      else h += cota(S(xP, 0, 0), S(xP, Y, 0), [nP, 0], WT + 36, f1(Y), fsT, k('Lp'));
      if (pb && !largIg) h += cota(S(pb.x0, 0, 0), S(pb.x1, 0, 0), [0, 1], 36, f1(pb.x1 - pb.x0), fs, k('pB')); }
    // na frente: comprimento da área molhada; cooktop quando não coube em cima
    var yb = 0; if (rb) { h += cota(S(rb.x0, m.y0, 0), S(rb.x1, m.y0, 0), [0, 1], 34, f1(rb.x1 - rb.x0), fs, k('rebc')); yb = 1; }
    baixo.forEach(function (sg) { h += cota(S(sg.a, m.y0, 0), S(sg.b, m.y0, 0), [0, 1], 34 + yb * 50, sg.t, fs, k(sg.kk)); });
    return h;
  }
  function perfilBorda(pc, k) { // desenho pequeno do corte da borda: espessura, sainha e frontão
    var T0 = 2, fr = pc.tipo !== 'prateleira' && (pc.frF || pc.frE || pc.frD) ? Math.max(0, num(pc.fr)) : 0, sa = temSaia(pc) ? Math.max(T0, num(pc.saiaAlt)) : T0; k = Math.min(k || 5.2, 92 / Math.max(1, fr + sa)); var D = 30, x0 = 6, top = 30 + fr * k, h = '';
    var P = function (pts, ext) { return '<polygon points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" ' + ext + '/>'; }, st = 'fill="url(#tecHF)" stroke="' + TEC_K + '" stroke-width="1.4" stroke-linejoin="round"', tx = function (x, y, t, an, cor) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="14" fill="' + (cor || '#4a463e') + '" text-anchor="' + (an || 'start') + '" font-weight="600">' + esc(t) + '</text>'; };
    h += '<text x="0" y="12" font-size="12.5" letter-spacing="2" font-weight="800" fill="#8b877e">PERFIL DA BORDA</text>';
    var xe = x0 + D * k, yb = top + T0 * k;
    if (fr) { h += P([[x0, 30], [x0 + T0 * k, 30], [x0 + T0 * k, top], [x0, top]], st); h += tx(x0 + T0 * k + 8, 30 + fr * k / 2 + 5, 'frontão ' + f1(fr)); }
    if (pc.saia === 'boleada' && temSaia(pc)) h += '<path d="M' + x0 + ' ' + top + 'H' + (xe - sa * k / 2) + 'A' + (sa * k / 2) + ' ' + (sa * k / 2) + ' 0 0 1 ' + (xe - sa * k / 2) + ' ' + (top + sa * k) + 'V' + (top + sa * k - T0 * k) + 'H' + (xe - sa * k / 2) + '" ' + st + '/><path d="M' + x0 + ' ' + top + 'V' + yb + 'H' + (xe - sa * k / 2) + '" fill="none" stroke="' + TEC_K + '" stroke-width="1.4"/>';
    else if (temSaia(pc)) { h += P([[x0, top], [xe, top], [xe, yb], [x0, yb]], st); var si = xe - T0 * k; h += P([[si, yb], [xe, yb], [xe, top + sa * k], [si, top + sa * k]], st); if (pc.saia === '45') h += '<line x1="' + si + '" y1="' + yb + '" x2="' + xe + '" y2="' + top + '" stroke="' + TEC_K + '" stroke-width="1.4"/><line x1="' + si + '" y1="' + (top + sa * k) + '" x2="' + xe + '" y2="' + (top + sa * k - T0 * k) + '" stroke="' + TEC_K + '" stroke-width="1.4"/>'; }
    else h += P([[x0, top], [xe, top], [xe, yb], [x0, yb]], st);
    var nomeS = { reta: 'saia reta', '45': 'saia 45°', boleada: 'boleada', slim: 'slim (2 cm)', nenhuma: 'sem saia' }[pc.saia] || '';
    h += tx(xe + 8, top + Math.max(T0, sa) * k / 2 + 5, nomeS + (temSaia(pc) ? ' · ' + f1(sa) : ''), 'start', TEC_K);
    h += tx(x0 + D * k / 2, top + Math.max(T0, sa) * k + 20, 'pedra 2 cm', 'middle');
    return { svg: h, h: top + Math.max(T0, sa) * k + 26 };
  }
  function pecaSvg(pc, s, cx0, cy0, idx) { // cx0/cy0: canto sup. esq. da área útil da peça (sem margens)
    var g = geo(pc), P = proj(pc, g), c = KC * sentido(pc), bb = bboxOb(pc), ox = cx0 - bb.x0 * s, oy = cy0 - bb.y0 * s, sw = PLANTA ? 2 : MINI ? 1.6 : Math.max(1.3, Math.min(2.4, s * 0.5)), h = '';
    var S = function (x, y, z) { var q = P(x, y, z); return [ox + q[0] * s, oy + q[1] * s]; };
    var R = recortes(pc, g), it = INTER && idx >= 0, W0 = (bb.x1 - bb.x0) * s, H0 = (bb.y1 - bb.y0) * s;
    if (it) { st.lay[idx] = { s: s }; h += '<g data-pcsel="' + idx + '"><rect x="' + (cx0 - 30) + '" y="' + (cy0 - 30) + '" width="' + (W0 + 60) + '" height="' + (H0 + 60) + '" rx="18" fill="#fff" fill-opacity="0"' + (st.sel === idx && st.d.pecas.length > 1 ? ' stroke="#c9a84c" stroke-width="3" stroke-dasharray="12 8"' : '') + '/>'; }
    var grp = function (gg) { return g.boxes.filter(function (b) { return b.g === gg; }); };
    if (!PLANTA) { h += defs3D(); var dS = Math.min(14, (g.T + 6)); g.boxes.filter(function (b) { return b.g === 'slab' || b.g === 'pe'; }).forEach(function (b) { var z0 = b.g === 'pe' ? b.z0 : -dS; h += poly([S(b.x0 + 2, b.y0 - 3, z0), S(b.x1 + 2, b.y0 - 3, z0), S(b.x1 + 2, b.y1, z0), S(b.x0 + 2, b.y1, z0)], 'fill="#000" fill-opacity="' + (MINI ? 0.16 : 0.2) + '" filter="url(#' + CLP + 'fS)"'); }); } // sombra no chão
    ordenar(grp('pe'), c).forEach(function (b) { h += caixa(b, P, c, s, ox, oy, sw); });
    var zR = function (r) { var rn = R.filter(function (o) { return o.n; })[0]; return rn && r.t !== 'cook' && r.x0 >= rn.x0 - 1 && r.x1 <= rn.x1 + 1 ? g.rebZ : g.T; };
    if (PLANTA && !MINI) h += tecCorpo(pc, g, R, S, s, it, idx); else {
    var lajes = ordenar(grp('slab'), c); lajes.sort(function (a, b) { var o = { rebN: 0, rebF: 2 }; return (o[a.k] != null ? o[a.k] : 1) - (o[b.k] != null ? o[b.k] : 1); }); // a pedra do rebaixo (mais baixa) primeiro
    lajes.forEach(function (b) { h += caixa(b, P, c, s, ox, oy, sw); if (b.k === 'main') R.forEach(function (r) { h += recorteSvg(r, P, s, ox, oy, g.T, sw * 0.85); }); });
    if (g.rebZ !== g.T) R.forEach(function (r) { if (!r.n) h += recorteSvg(r, P, s, ox, oy, zR(r), sw * 0.85); });
    ordenar(grp('fr'), c).forEach(function (b) { h += caixa(b, P, c, s, ox, oy, sw); });
    if (pc.tipo === 'L' && pc.emenda === 'inteira') { var gi = geo(pc), mb = gi.boxes.filter(function (b) { return b.k === 'main'; })[0], pbx = gi.boxes.filter(function (b) { return b.k === 'perna'; })[0]; // v483: peça inteiriça → sem linha de emenda no canto
      if (mb && pbx) { var yS = mb.y0 > pbx.y0 ? mb.y0 : pbx.y0, xa = Math.max(mb.x0, pbx.x0) + 0.4, xb = Math.min(mb.x1, pbx.x1) - 0.4, s1 = S(xa, yS, gi.T), s2 = S(xb, yS, gi.T); h += '<line x1="' + s1[0] + '" y1="' + s1[1] + '" x2="' + s2[0] + '" y2="' + s2[1] + '" stroke="' + TOM.top + '" stroke-width="' + (sw * 2.4) + '"/>'; } }
    if (pc.polido && pc.polido.length && pc.tipo !== 'L' && !MINI) { // v469: bordas só polidas (acabamento), em dourado, para não confundir com sainha
      var Ed = { fr: [[0, 0], [g.A, 0]], fd: [[0, g.Ymax], [g.A, g.Ymax]], esq: [[0, 0], [0, g.Ymax]], dir: [[g.A, 0], [g.A, g.Ymax]] };
      pc.polido.forEach(function (k) { var e = Ed[k]; if (!e) return; var a1 = S(e[0][0], e[0][1], g.T), a2 = S(e[1][0], e[1][1], g.T);
        h += '<line x1="' + a1[0] + '" y1="' + a1[1] + '" x2="' + a2[0] + '" y2="' + a2[1] + '" stroke="#C9A84C" stroke-width="' + (sw * 2.2) + '" stroke-linecap="round" opacity=".95"/>'; });
      var lg = S(0, 0, 0); h += '<g transform="translate(' + (lg[0]) + ',' + (lg[1] + 100) + ')"><line x1="0" y1="-6" x2="34" y2="-6" stroke="#C9A84C" stroke-width="' + (sw * 2.2) + '" stroke-linecap="round"/><text x="44" y="0" font-size="22" fill="#6b5a2e" font-family="Inter,Arial,sans-serif">dourado = borda polida (só acabamento)</text></g>';
    }
    // medidas no estilo de projeto de arquiteto: linha de cota com linhas de chamada e tracinhos, número verde em cima
    var fs = 36, fs2 = 30, frH = num(pc.fr) > 0 && pc.frF && pc.tipo !== 'prateleira' ? num(pc.fr) : 0, zTop = g.T + frH;
    var rbs = R.filter(function (r) { return r.t === 'reb'; })[0], cortes = [];
    if (rbs) { if (rbs.x0 - g.main.x0 > 0.5) cortes.push(rbs.x0); if (g.main.x1 - rbs.x1 > 0.5) cortes.push(rbs.x1); }
    var temPar = cortes.length > 0, d1 = 34, d2 = temPar ? 92 : 34;
    if (temPar) {
      var xs = [g.main.x0].concat(cortes, [g.main.x1]);
      for (var ci = 0; ci < xs.length - 1; ci++) {
        var a0 = xs[ci], a1x = xs[ci + 1], kk = a0 === rbs.x0 ? 'rebc' : a1x === rbs.x0 ? 'rx0' : 'rx1';
        h += cota(S(a0, g.Ymax, zTop), S(a1x, g.Ymax, zTop), [0, -1], d1, f1(a1x - a0), fs2, it && idx + '|' + kk);
      }
    }
    var pedraF = pc.tipo === 'L' && pc.emenda === 'perna'; // v594: perna até a parede → a medida de cima é só a pedra da pia (ex.: 286), sem a perna
    h += cota(S(g.main.x0, g.Ymax, zTop), S(g.main.x1, g.Ymax, zTop), [0, -1], d2, f1(g.main.x1 - g.main.x0), fs, it && idx + (pedraF ? '|Lf' : '|A'));
    var fora = function (a, b, sx) { var vx = b[0] - a[0], vy = b[1] - a[1], L0 = Math.hypot(vx, vy) || 1, n0 = [vy / L0, -vx / L0]; if (n0[0] * sx < 0) n0 = [-n0[0], -n0[1]]; return n0; };
    if (rbs && !rbs.n) { // v589: largura da área molhada (rebaixo americano), na lateral do rebaixo que tem mais pedra livre
      var cbR = R.filter(function (r) { return r.t === 'cuba'; })[0], ladoD = (g.main.x1 - rbs.x1) >= (rbs.x0 - g.main.x0), xr = ladoD ? rbs.x1 : rbs.x0, ra = S(xr, rbs.y0, g.T), rb2 = S(xr, rbs.y1, g.T);
      if (cbR && Math.abs((ladoD ? cbR.x1 : cbR.x0) - xr) < 4) { xr = ladoD ? rbs.x0 : rbs.x1; ladoD = !ladoD; ra = S(xr, rbs.y0, g.T); rb2 = S(xr, rbs.y1, g.T); }
      h += cota(ra, rb2, fora(ra, rb2, ladoD ? 1 : -1), 14, f1(rbs.y1 - rbs.y0), fs2, it && idx + '|rebl');
    }
    if (pc.tipo === 'L') {
      var dir = pc.perna !== 'esq', xo = dir ? g.A : 0, zo = g.T + (num(pc.fr) > 0 && (dir ? pc.frD : pc.frE) ? num(pc.fr) : 0), a1 = S(xo, 0, zo), a2 = S(xo, g.Ymax - g.p, zo);
      if (pc.emenda === 'perna') { a2 = S(xo, g.Ymax, zo); h += cota(a1, a2, [dir ? 1 : -1, 0], 22, f1(num(pc.B) + g.p), fs, it && idx + '|Lp'); } else h += cota(a1, a2, [dir ? 1 : -1, 0], 22, f1(num(pc.B)), fs, it && idx + '|B'); // v593: perna até a parede → mostra a pedra da perna inteira
      var xe = dir ? 0 : g.A, ze = g.T + (num(pc.fr) > 0 && (dir ? pc.frE : pc.frD) ? num(pc.fr) : 0), b1 = S(xe, g.Ymax - g.p, ze), b2 = S(xe, g.Ymax, ze);
      h += cota(b1, b2, [dir ? -1 : 1, 0], 22, f1(g.p), fs2, it && idx + '|p');
      var pB = Math.min(g.A - 5, num(pc.pB, g.p)), f0 = S(dir ? g.A - pB : 0, 0, 0), f2 = S(dir ? g.A : pB, 0, 0);
      h += cota(f0, f2, [0, 1], 30, f1(pB), fs2, it && idx + '|pB');
    } else {
      var esq = sentido(pc) > 0, xl = esq ? 0 : g.A, frL = num(pc.fr) > 0 && (esq ? pc.frE : pc.frD) && pc.tipo !== 'prateleira' ? num(pc.fr) : 0, e1 = S(xl, 0, g.T + frL), e2 = S(xl, g.p, g.T + frL);
      h += cota(e1, e2, [esq ? -1 : 1, 0], 22, f1(g.p), fs2, it && idx + '|p');
    }
    if ((pc.pe === 'dir' || pc.pe === 'esq') && !MINI && !PLANTA) { var dirP = pc.pe === 'dir', xpz = dirP ? g.A : 0, ypz = dirP ? g.yAt.d : g.yAt.e, pa = Math.max(10, num(pc.peAlt, 90)); h += cota(S(xpz, ypz, g.T - pa), S(xpz, ypz, g.T), [dirP ? 1 : -1, 0], (dirP === sentido(pc) > 0 ? KC * g.p * s : 0) + 28, f1(pa), fs2, it && idx + '|peAlt'); }
    if (frH && !MINI && !PLANTA) { var xf = sentido(pc) > 0 ? g.A : 0, h1 = S(xf, g.Ymax, g.T), h2 = S(xf, g.Ymax, zTop); h += cota(h1, h2, [sentido(pc) > 0 ? 1 : -1, 0], 26, f1(frH), 24, it && idx + '|fr'); }
    }
    if (it && pc.tipo === 'L' && !MINI) { var pB1 = g.boxes.filter(function (b) { return b.k === 'perna'; })[0], T1 = g.T; if (pB1) h += '<g data-rc="' + idx + '|perna" style="cursor:pointer">' + poly([S(pB1.x0, pB1.y0, T1), S(pB1.x1, pB1.y0, T1), S(pB1.x1, pB1.y1, T1), S(pB1.x0, pB1.y1, T1)], 'fill="#e8c96a" fill-opacity=".001" stroke="none"') + '</g>'; } // v579: tocar na perna vira o L
    if (it) { // áreas de arrastar: cuba, rebaixo e cooktop
      R.forEach(function (r) {
        if (r.t === 'furo') return;
        var e = r.n ? 0 : 3, zz = r.n ? g.rebZ : zR(r), q = [S(r.x0 - e, r.y0 - e, zz), S(r.x1 + e, r.y0 - e, zz), S(r.x1 + e, r.y1 + e, zz), S(r.x0 - e, r.y1 + e, zz)], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
        var dirAttr = ''; if (r.perna) { var d0 = S(r.cx, r.y0, zz), d1 = S(r.cx, r.y1, zz), dl = Math.max(1, r.y1 - r.y0); dirAttr = ' data-dir="' + ((d1[0] - d0[0]) / dl).toFixed(4) + ',' + ((d1[1] - d0[1]) / dl).toFixed(4) + '"'; } // v578
        h += '<g data-rc="' + idx + '|' + r.t + '"' + dirAttr + ' style="cursor:grab">' + poly(q, 'fill="#e8c96a" fill-opacity="' + (r.n ? '.01' : r.t === 'reb' ? '.06' : '.12') + '" stroke="none"');
        if (r.t !== 'reb' || !R.some(function (o) { return o.t === 'cuba'; })) h += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="26" fill="#c2a36b" fill-opacity=".95"/>' + setaDupla(cx, cy, 12, '#1a1408') + '';
        else { var cb0 = R.filter(function (o) { return o.t === 'cuba'; })[0], gx = cb0.x0 - r.x0 > r.x1 - cb0.x1 ? (r.x0 + cb0.x0) / 2 : (cb0.x1 + r.x1) / 2, hp = S(gx, (r.y0 + r.y1) / 2, zz); h += '<circle cx="' + hp[0].toFixed(1) + '" cy="' + hp[1].toFixed(1) + '" r="22" fill="#c2a36b" fill-opacity=".95"/>' + setaDupla(hp[0], hp[1], 10, '#1a1408') + ''; }
        h += '</g>';
      });
      if (oblq(pc) && pc.tipo !== 'prateleira' && !MINI) { // v579: mexer no desenho com o dedo
      var mB = g.main, pB0 = g.boxes.filter(function (b) { return b.k === 'perna'; })[0], T0 = g.T, ga = function (k, pts, dir, op) { return '<g data-rc="' + idx + '|' + k + '"' + (dir ? ' data-dir="' + dir + '"' : '') + ' style="cursor:pointer">' + poly(pts, 'fill="#e8c96a" fill-opacity="' + (op || '.001') + '" stroke="none"') + '</g>'; };
      var faixa = function (x0, y0, x1, y1, e) { return [S(x0, y0 - e, T0), S(x1, y1 - e, T0), S(x1, y1 + e, T0), S(x0, y0 + e, T0)]; }, faixaV = function (x, y0, y1, e) { return [S(x - e, y0, T0), S(x + e, y0, T0), S(x + e, y1, T0), S(x - e, y1, T0)]; };
      var yF = pc.tipo === 'L' ? mB.y0 : 0, yT = g.Ymax, eL = pc.tipo === 'L' && pc.perna !== 'esq' ? null : 0, eR = pc.tipo === 'L' && pc.perna === 'esq' ? null : g.A;
      h += ga('eF', faixa(mB.x0 + 8, yF, mB.x1 - 8, yF, 5)) + ga('eT', faixa(8, yT, g.A - 8, yT, 5));
      if (eL != null) h += ga('eE', faixaV(0, yF + 6, yT - 6, 5)); if (eR != null) h += ga('eD', faixaV(g.A, yF + 6, yT - 6, 5));
      var alca = function (k, p0, dir) { return '<g data-rc="' + idx + '|' + k + '"' + (dir ? ' data-dir="' + dir + '"' : '') + ' style="cursor:ew-resize"><circle cx="' + p0[0].toFixed(1) + '" cy="' + p0[1].toFixed(1) + '" r="22" fill="#1d1b18" stroke="#c2a36b" stroke-width="4"/>' + setaDupla(p0[0], p0[1], 10, '#ece4d2') + '</g>'; };
      var xFree = pc.tipo === 'L' ? (pc.perna === 'esq' ? g.A : 0) : g.A, d0 = S(0, 0, T0), d1 = S(1, 0, T0);
      h += alca('hA', S(xFree, (yF + yT) / 2, T0), ((d1[0] - d0[0])).toFixed(4) + ',' + ((d1[1] - d0[1])).toFixed(4));
      if (pB0) { var e0 = S((pB0.x0 + pB0.x1) / 2, 0, T0), e1 = S((pB0.x0 + pB0.x1) / 2, 1, T0); h += alca('hB', S((pB0.x0 + pB0.x1) / 2, pB0.y0, T0), (e1[0] - e0[0]).toFixed(4) + ',' + (e1[1] - e0[1]).toFixed(4)); }
    }
      h += '</g>';
    }
    return h;
  }
  // ── v559: SOLEIRA / PEITORIL / FILETE — ficha própria: vista de cima na cor da pedra, linhas finas,
  // cotas com setas, a lateral com acabamento em dourado e o perfil (corte) ao lado ──
  function solNorm(pc) { // a soleira escrita vinha como "placa" (vista de frente): vira peça deitada, comprimento × largura
    if (pc && pc.tipo === 'placa' && (pc.amb === 'soleira' || /soleira|peitoril|filete/.test(semAc(pc.nome)))) { var a = num(pc.A), b = num(pc.H); pc.tipo = 'prateleira'; pc.amb = 'soleira'; pc.A = Math.max(a, b) || 90; pc.p = Math.min(a, b) || 15; pc.saia = ehPeitoril(pc) ? pc.saia : 'nenhuma'; pc.frF = pc.frE = pc.frD = false; }
    return pc;
  }
  function ehSoleira(pc) { return !!pc && pc.tipo === 'prateleira' && (pc.amb === 'soleira' || /soleira|peitoril|filete/.test(semAc(pc.nome))); }
  function ehPeitoril(pc) { return /peitor/.test(semAc(pc.nome)); }
  function ladosAcab(pc) { // padrão: soleira 1 lateral comprida (frente); peitoril SEMPRE as duas compridas (frente e fundo)
    if (Array.isArray(pc.acabLados)) return pc.acabLados;
    var L = pc.polido && pc.polido.length ? pc.polido.slice() : ['fr'];
    if (ehPeitoril(pc)) ['fr', 'fd'].forEach(function (k) { if (L.indexOf(k) < 0) L.push(k); });
    return ['fr', 'fd', 'esq', 'dir'].filter(function (k) { return L.indexOf(k) >= 0; });
  }
  function retDe(pc) { // v560: peitoril em DEGRAU — 2 placas coladas (perfil em Z): parte alta + parte baixa, uma encaixada embaixo da outra.
    // retenção p/ janela de vidro: parte alta pra dentro · portal de madeira: parte alta pra fora, com furinhos pra água sair
    if (!ehSoleira(pc) || !pc.ret || pc.ret === 'nao') return null;
    var fora = pc.ret === 'frente', A = Math.max(5, num(pc.A)), P = Math.max(8, num(pc.p)), w = Math.max(3, Math.min(P - 3, num(pc.retL, Math.round(P / 3)) || Math.round(P / 3)));
    var ov = Math.max(1, Math.min(Math.min(w, P - w) - 1, num(pc.retS, 2) || 2)), nf = fora && pc.furos !== false ? Math.max(2, Math.round(A / 30)) : 0;
    return { alto: fora ? 'fora' : 'dentro', w: w, ov: ov, baixa: P - w, placaBaixo: P - w + ov, nf: nf };
  }
  var ACABS = [['reto', 'Reto polido'], ['boleado', 'Boleado'], ['chanfrado', 'Chanfrado']];
  function acabNome(pc) { return { boleado: 'boleado polido', chanfrado: 'chanfrado polido' }[pc.acabTipo] || 'reto polido'; }
  function ladosTxt(L, pei) {
    if (!L.length) return 'sem lateral com acabamento';
    var nm = { fr: pei ? 'dentro' : 'frente', fd: pei ? 'fora' : 'fundo', esq: 'cabeça esquerda', dir: 'cabeça direita' }, comp = L.filter(function (k) { return k === 'fr' || k === 'fd'; }).length, curt = L.length - comp, p = [];
    if (comp) p.push(comp + (comp > 1 ? ' laterais compridas' : ' lateral comprida')); if (curt) p.push(curt + (curt > 1 ? ' cabeças' : ' cabeça'));
    return p.join(' e ') + ' (' + L.map(function (k) { return nm[k]; }).join(', ') + ')';
  }
  function texturaPedra(id) { // granito: pintinhas claras e escuras sobre a cor da pedra
    var sd = 11, rnd = function () { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }, h = '<pattern id="' + id + '" width="52" height="52" patternUnits="userSpaceOnUse"><rect width="52" height="52" fill="' + TOM.top + '"/>';
    for (var i = 0; i < 95; i++) { var r = rnd(), cor = r < 0.42 ? TOM.side : r < 0.72 ? TOM.front : '#ffffff', op = r < 0.42 ? 0.5 : r < 0.72 ? 0.55 : 0.6; h += '<circle cx="' + (rnd() * 52).toFixed(1) + '" cy="' + (rnd() * 52).toFixed(1) + '" r="' + (0.45 + rnd() * 1.45).toFixed(2) + '" fill="' + cor + '" fill-opacity="' + op + '"/>'; }
    return h + '</pattern>';
  }
  function cotaSeta(a, b, n, d, t, fs, key) { // linha fina com setas nas pontas e o número em cima
    if (MINI) return '';
    var ln = 'stroke="#76767d" stroke-width="1.1"', o1 = [a[0] + n[0] * d, a[1] + n[1] * d], o2 = [b[0] + n[0] * d, b[1] + n[1] * d], h = '';
    [[a, o1], [b, o2]].forEach(function (q) { h += '<line x1="' + (q[0][0] + n[0] * 4).toFixed(1) + '" y1="' + (q[0][1] + n[1] * 4).toFixed(1) + '" x2="' + (q[1][0] + n[0] * 6).toFixed(1) + '" y2="' + (q[1][1] + n[1] * 6).toFixed(1) + '" ' + ln + '/>'; });
    var vx = o2[0] - o1[0], vy = o2[1] - o1[1], L0 = Math.hypot(vx, vy) || 1, u = [vx / L0, vy / L0], k = Math.min(9, L0 / 3), w = Math.min(3.2, k / 2.6);
    h += '<line x1="' + o1[0].toFixed(1) + '" y1="' + o1[1].toFixed(1) + '" x2="' + o2[0].toFixed(1) + '" y2="' + o2[1].toFixed(1) + '" ' + ln + '/>';
    var seta = function (p, sg) { return poly([p, [p[0] + sg * u[0] * k - u[1] * w, p[1] + sg * u[1] * k + u[0] * w], [p[0] + sg * u[0] * k + u[1] * w, p[1] + sg * u[1] * k - u[0] * w]], 'fill="#55555b"'); };
    h += seta(o1, 1) + seta(o2, -1);
    var mx = (o1[0] + o2[0]) / 2, my = (o1[1] + o2[1]) / 2;
    if (Math.abs(u[0]) > 0.5) return h + dimTxt(mx, n[1] > 0 ? my + fs + 4 : my - 7, t, fs, 'middle', key);
    return h + dimTxt(mx + n[0] * 9, my + fs * 0.36, t, fs, n[0] > 0 ? 'start' : 'end', key);
  }
  function soleiraSvg(pc, s, x0, y0, idx, rot) {
    var A = Math.max(5, num(pc.A)), P = Math.max(2, num(pc.p)), W0 = A * s, H0 = P * s, it = INTER && idx >= 0, L = ladosAcab(pc), OURO = '#C9A84C', OURO2 = '#7a5f1c', h = '';
    var tem = function (k) { return L.indexOf(k) >= 0; }, R = function (x, y, w, hh, ex) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '" ' + ex + '/>'; };
    var ln = function (a, b, ex) { return '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" ' + ex + '/>'; };
    var idT = CLP + 't' + (++nClip), idB = CLP + 'b' + (++nClip), idH = CLP + 'h' + (++nClip), idC = CLP + 'c' + (++nClip);
    h += '<defs>' + texturaPedra(idT) + '<linearGradient id="' + idB + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>'
      + '<pattern id="' + idH + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="' + TOM.line + '" stroke-width=".9" stroke-opacity=".38"/></pattern></defs>';
    if (it) { st.lay[idx] = { s: s }; h += '<g data-pcsel="' + idx + '">' + R(x0 - 24, y0 - 50, W0 + 300, H0 + 110, 'rx="18" fill="#fff" fill-opacity="0"' + (st.sel === idx && st.d.pecas.length > 1 ? ' stroke="#c9a84c" stroke-width="3" stroke-dasharray="12 8"' : '')); }
    // a pedra vista de cima: sombra leve, cor + textura, brilho e contorno fino
    h += R(x0 + 2, y0 + 4, W0, H0, 'rx="1.5" fill="#000" fill-opacity=".09"');
    h += R(x0, y0, W0, H0, 'fill="url(#' + idT + ')"') + R(x0, y0, W0, H0, 'fill="url(#' + idB + ')" stroke="' + TOM.line + '" stroke-width="1.5"');
    var rt = retDe(pc);
    if (rt) { // vista de cima: fora em cima, dentro embaixo
      var rw = Math.max(6, rt.w * s), ry = rt.alto === 'dentro' ? y0 + H0 - rw : y0, yb2 = rt.alto === 'dentro' ? y0 : ry + rw, ys2 = rt.alto === 'dentro' ? ry : ry + rw;
      h += R(x0, ry, W0, rw, 'fill="#fff" fill-opacity=".2"') + R(x0, yb2, W0, H0 - rw, 'fill="#000" fill-opacity=".08"');
      h += ln([x0, ys2], [x0 + W0, ys2], 'stroke="' + OURO + '" stroke-width="3.4"') + ln([x0, ys2 + (rt.alto === 'dentro' ? 2.4 : -2.4)], [x0 + W0, ys2 + (rt.alto === 'dentro' ? 2.4 : -2.4)], 'stroke="#000" stroke-opacity=".18" stroke-width="1.4"'); // face do degrau (polida)
      for (var fi = 0; fi < rt.nf; fi++) { var fx = x0 + W0 * (fi + 0.5) / rt.nf, fw = Math.max(5, 1.2 * s); h += R(fx - fw / 2, ry, fw, rw, 'fill="#3d6f8f" fill-opacity=".28" stroke="#3d6f8f" stroke-width="1" stroke-dasharray="3 2"'); }
      var tx2 = function (y, hh, t) { return W0 > 160 && hh >= 12 ? R(x0 + 5, y + hh / 2 - 7, t.length * 7.6 + 12, 15, 'rx="4" fill="#fff" fill-opacity=".72"') + '<text x="' + (x0 + 10).toFixed(1) + '" y="' + (y + hh / 2 + 4).toFixed(1) + '" font-size="' + Math.min(12, hh - 2).toFixed(1) + '" font-weight="800" fill="' + TOM.line + '" fill-opacity=".78" letter-spacing="1">' + t + '</text>' : ''; };
      h += tx2(ry, rw, 'PARTE ALTA · ' + (rt.alto === 'dentro' ? 'DENTRO' : 'FORA' + (rt.nf ? ' · ' + rt.nf + ' FURINHOS' : ''))) + tx2(yb2, H0 - rw, 'PARTE BAIXA · ' + (rt.alto === 'dentro' ? 'FORA' : 'DENTRO'));
    }
    // laterais com acabamento: faixa dourada com um fio de brilho
    var E = { fr: [[x0, y0 + H0], [x0 + W0, y0 + H0], [0, -1]], fd: [[x0, y0], [x0 + W0, y0], [0, 1]], esq: [[x0, y0], [x0, y0 + H0], [1, 0]], dir: [[x0 + W0, y0], [x0 + W0, y0 + H0], [-1, 0]] };
    L.forEach(function (k) { var e = E[k]; if (!e) return; h += ln(e[0], e[1], 'stroke="' + OURO + '" stroke-width="5.5" stroke-linecap="square"') + ln([e[0][0] + e[2][0] * 3.6, e[0][1] + e[2][1] * 3.6], [e[1][0] + e[2][0] * 3.6, e[1][1] + e[2][1] * 3.6], 'stroke="#fff6d6" stroke-width="1" stroke-opacity=".9"'); });
    // marca do corte A (onde é tirado o perfil)
    if (W0 > 140 && !MINI) { var xs = x0 + W0 * 0.86, ya = y0 - 12, yb = y0 + H0 + 14, tri = function (y, sg) { return poly([[xs, y], [xs - 9, y - 4.5 * sg], [xs - 9, y + 4.5 * sg]], 'fill="#55555b"') + '<text x="' + (xs + 5).toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" font-size="12.5" font-weight="800" fill="#55555b">A</text>'; };
      h += ln([xs, ya], [xs, yb], 'stroke="#55555b" stroke-width="1" stroke-dasharray="9 4 2 4"') + tri(ya, 1) + tri(yb, -1); }
    // cotas
    var fs = Math.max(20, Math.min(28, s * 4.4));
    h += cotaSeta([x0, y0], [x0 + W0, y0], [0, -1], tem('fd') ? 30 : 26, f1(A), fs, it && idx + '|A');
    var dP = tem('dir') ? 26 : 22; h += cotaSeta([x0 + W0, y0], [x0 + W0, y0 + H0], [1, 0], dP, f1(P), fs * 0.86, it && idx + '|p');
    // legenda do acabamento logo abaixo
    if (!MINI) { var an = acabNome(pc), nmL = { fr: ehPeitoril(pc) ? 'dentro' : 'frente', fd: ehPeitoril(pc) ? 'fora' : 'fundo', esq: 'cabeça esq.', dir: 'cabeça dir.' }, lg = L.length ? an.charAt(0).toUpperCase() + an.slice(1) + ': ' + L.map(function (k) { return nmL[k]; }).join(' + ') : 'Sem lateral com acabamento', ly = y0 + H0 + 46, lx = x0;
      if (rot) { var pw = rot.t.length * 9.4 + (rot.varias ? 48 : 26); h += R(x0, ly - 21, pw, 28, 'rx="14" fill="#1f1d19"');
        if (rot.varias) h += '<circle cx="' + (x0 + 15).toFixed(1) + '" cy="' + (ly - 7).toFixed(1) + '" r="9.5" fill="' + OURO + '"/><text x="' + (x0 + 15).toFixed(1) + '" y="' + (ly - 2.5).toFixed(1) + '" font-size="12.5" font-weight="800" text-anchor="middle" fill="#1f1d19">' + rot.n + '</text>';
        h += '<text x="' + (x0 + (rot.varias ? 31 : 13)).toFixed(1) + '" y="' + (ly - 1.5).toFixed(1) + '" font-size="15.5" font-weight="700" fill="#f4efe2" letter-spacing=".4">' + esc(rot.t) + '</text>'; lx = x0 + pw + 14; }
      var cabe = lx + 34 + lg.length * 8 < x0 + W0 + 92; if (!cabe) lg = '';
      if (L.length && cabe) h += R(lx, ly - 10, 22, 5.5, 'rx="2" fill="' + OURO + '"');
      h += '<text x="' + (lx + (L.length ? 30 : 0)).toFixed(1) + '" y="' + (ly - 2).toFixed(1) + '" font-size="15" font-weight="700" fill="' + (L.length ? OURO2 : '#8b877e') + '" letter-spacing=".3">' + esc(lg) + '</text>'; }
    // perfil (corte A): a seção da pedra com a ponta acabada em dourado
    if (!MINI) {
      var cw = 190, cx0 = Math.max(x0 + W0 + dP + 74, x0 + (rot ? rot.t.length * 9.4 + (rot.varias ? 48 : 26) : 0) + 18), k2 = Math.min(150 / P, 11), sw2 = P * k2, tz = Math.max(22, 2 * k2), dh = ehPeitoril(pc) && temSaia(pc) ? Math.min(54, num(pc.saiaAlt) * k2) : 0;
      var rowH = H0 + 100, tR = rt ? tz : 0, tP = rt ? 12 : 0, need = 34 + tP + tR + tz + dh + 36;
      if (need > rowH) { var sob = need - rowH, red = Math.min(sob, (tz - 14) * (rt ? 2 : 1)); tz -= red / (rt ? 2 : 1); tR = rt ? tz : 0; need = 34 + tP + tR + tz + dh + 36; } // folha cheia: perfil mais baixinho
      var ch2 = need, cy0 = y0 - 46 + Math.max(0, (rowH - ch2) / 2), sx = cx0 + (cw - sw2) / 2, sy = cy0 + 34 + tP + tR;
      var fimD = tem('fr') || (!tem('fd') && L.length > 0), fimE = tem('fd'), tp = pc.acabTipo || 'reto', rb = tz / 2, cf = tz * 0.38;
      var ponta = function (lado) { // contorno do topo e da cabeça de um lado (x da cabeça), do topo até embaixo
        var x = lado > 0 ? sx + sw2 : sx, ac = lado > 0 ? fimD : fimE, yB = sy + tz + (lado > 0 ? dh : 0);
        if (!ac || tp === 'reto') return { p: [[x, sy], [x, yB]], d: 'L' + x.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + x.toFixed(1) + ' ' + yB.toFixed(1) };
        if (tp === 'chanfrado') { var xi = x - lado * cf; return { d: 'L' + xi.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + x.toFixed(1) + ' ' + (sy + cf).toFixed(1) + ' L' + x.toFixed(1) + ' ' + yB.toFixed(1), g: 'M' + xi.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + x.toFixed(1) + ' ' + (sy + cf).toFixed(1) + ' L' + x.toFixed(1) + ' ' + yB.toFixed(1) }; }
        var xr = x - lado * rb; return { d: 'L' + xr.toFixed(1) + ' ' + sy.toFixed(1) + ' A' + rb.toFixed(1) + ' ' + rb.toFixed(1) + ' 0 0 ' + (lado > 0 ? 1 : 0) + ' ' + xr.toFixed(1) + ' ' + (sy + tz).toFixed(1) + (dh && lado > 0 ? ' L' + x.toFixed(1) + ' ' + (sy + tz).toFixed(1) + ' L' + x.toFixed(1) + ' ' + yB.toFixed(1) : ''), g: 'M' + xr.toFixed(1) + ' ' + sy.toFixed(1) + ' A' + rb.toFixed(1) + ' ' + rb.toFixed(1) + ' 0 0 ' + (lado > 0 ? 1 : 0) + ' ' + xr.toFixed(1) + ' ' + (sy + tz).toFixed(1) };
      };
      var pd = ponta(1), pe = ponta(-1), xE = sx, xD = sx + sw2;
      var path = 'M' + (fimE && tp !== 'reto' ? (tp === 'chanfrado' ? xE + cf : xE + rb) : xE).toFixed(1) + ' ' + sy.toFixed(1) + ' ' + pd.d
        + (dh ? ' L' + (xD - tz).toFixed(1) + ' ' + (sy + tz + dh).toFixed(1) + ' L' + (xD - tz).toFixed(1) + ' ' + (sy + tz).toFixed(1) : '') + ' L' + (fimE && tp === 'boleado' ? xE + rb : xE).toFixed(1) + ' ' + (sy + tz).toFixed(1)
        + (fimE && tp === 'boleado' ? ' A' + rb.toFixed(1) + ' ' + rb.toFixed(1) + ' 0 0 1 ' + (xE + rb).toFixed(1) + ' ' + sy.toFixed(1) : fimE && tp === 'chanfrado' ? ' L' + xE.toFixed(1) + ' ' + (sy + cf).toFixed(1) : '') + ' Z';
      h += R(cx0, cy0, cw, ch2, 'rx="10" fill="#fbfaf6" stroke="#e3e0d8" stroke-width="1.2"');
      h += '<text x="' + (cx0 + 12).toFixed(1) + '" y="' + (cy0 + 17).toFixed(1) + '" font-size="11.5" font-weight="800" fill="#8b877e" letter-spacing="1.6">PERFIL A</text>' + ((fimD || fimE) ? '<text x="' + (cx0 + cw - 12).toFixed(1) + '" y="' + (cy0 + 17).toFixed(1) + '" font-size="12.5" font-weight="800" fill="' + OURO2 + '" text-anchor="end">' + esc(acabNome(pc)) + '</text>' : '');
      if (!rt) h += '<path d="' + path + '" fill="url(#' + idT + ')"/><path d="' + path + '" fill="url(#' + idH + ')" stroke="' + TOM.line + '" stroke-width="1.3" stroke-linejoin="round"/>';
      var gold = function (pp, lado) { var x = lado > 0 ? xD : xE, yB = sy + tz + (lado > 0 ? dh : 0); return '<path d="' + (pp.g || ('M' + x.toFixed(1) + ' ' + sy.toFixed(1) + ' L' + x.toFixed(1) + ' ' + yB.toFixed(1))) + (pp.g && lado > 0 && dh ? ' L' + x.toFixed(1) + ' ' + yB.toFixed(1) : '') + '" fill="none" stroke="' + OURO + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'; };
      if (rt) { // perfil em Z: esquerda = dentro, direita = fora; placa de cima em [sy - tz, sy], placa de baixo em [sy, sy + tz]
        var wU = rt.w * k2, ovk = rt.ov * k2, din = rt.alto === 'dentro', ux0 = din ? xE : xD - wU, lx0 = din ? xE + wU - ovk : xE, lx1 = din ? xD : xD - wU + ovk, xs3 = din ? xE + wU : xD - wU;
        var pl = function (x, y, w, hh) { var r0 = R(x, y, w, hh, ''); return r0.replace('/>', ' fill="url(#' + idT + ')"/>') + r0.replace('/>', ' fill="url(#' + idH + ')" stroke="' + TOM.line + '" stroke-width="1.3"/>'); };
        h += pl(lx0, sy, lx1 - lx0, tz) + pl(ux0, sy - tz, wU, tz);
        if (rt.nf) { var hh3 = Math.max(4, tz * 0.34); h += R(Math.min(xs3, xD), sy - hh3, Math.abs(xD - xs3), hh3, 'fill="#eaf3f8" stroke="#3d6f8f" stroke-width="1" stroke-dasharray="2.5 2"') + '<text x="' + (xD + 3).toFixed(1) + '" y="' + (sy - 1).toFixed(1) + '" font-size="11" font-weight="800" fill="#3d6f8f">▸</text>'; }
        var gl = function (x, y1, y2, w) { return ln([x, y1], [x, y2], 'stroke="' + OURO + '" stroke-width="' + (w || 4.2) + '" stroke-linecap="round"'); };
        h += gl(din ? xE : xD, sy - tz, sy) + gl(xs3, sy - tz, sy, 3.4) + gl(din ? xD : xE, sy, sy + tz); // pontas e face do degrau polidas
        h += cotaSeta([ux0, sy - tz], [ux0 + wU, sy - tz], [0, -1], 6, f1(rt.w), 12, null);
        h += cotaSeta(din ? [xs3, sy] : [xE, sy], din ? [xD, sy] : [xs3, sy], [0, -1], tz + 6, f1(rt.baixa), 12, null);
        h += cotaSeta([xE, sy + tz], [xD, sy + tz], [0, 1], 10, f1(P), 15, null);
        h += cotaSeta(din ? [xE, sy - tz] : [xE, sy], din ? [xE, sy] : [xE, sy + tz], [-1, 0], 8, '2', 13, null) + cotaSeta(din ? [xD, sy] : [xD, sy - tz], din ? [xD, sy + tz] : [xD, sy], [1, 0], 7, '2', 13, null);
        h += '<text x="' + xE.toFixed(1) + '" y="' + (sy + tz + 29).toFixed(1) + '" font-size="10.5" fill="#8b877e">◂ dentro</text><text x="' + xD.toFixed(1) + '" y="' + (sy + tz + 29).toFixed(1) + '" font-size="10.5" fill="#8b877e" text-anchor="end">fora ▸</text>';
      } else {
      if (fimD) h += gold(pd, 1); if (fimE) h += gold(pe, -1);
      h += cotaSeta([sx, sy + tz + dh], [xD, sy + tz + dh], [0, 1], 10, f1(P), 15, null);
      h += cotaSeta([xE, sy], [xE, sy + tz], [-1, 0], 9, '2', 14, null);
      }
      if (dh) h += cotaSeta([xD, sy + tz], [xD, sy + tz + dh], [1, 0], 8, f1(num(pc.saiaAlt)), 13, null);
    }
    if (it) h += '</g>';
    return h;
  }
  function nOut(pc) { var m = num(pc.mold, 0); return m > 0 ? m : 2; } // v33: medidas de DENTRO A DENTRO (como no orçamento): a moldura fica em volta do vão; sem moldura, aparece a caixa de 2 cm
  function frenteSvg(pc, s, x0, y0, idx) { // nicho e placas: vista de frente
    var it = INTER && idx >= 0, A = Math.max(5, num(pc.A)), H = Math.max(5, num(pc.H)), sw = MINI ? 4 : Math.max(2.6, Math.min(4.6, s * 0.95)), h = '', stF = 'fill="' + TOM.top + '" stroke="' + TOM.line + '" stroke-width="' + sw + '"';
    if (pc.tipo === 'nicho' && typeof window.buildNichoProjetoSVG === 'function') { // v36: o desenho 3D do orçamento (pedra, paredes, fundo e cotas)
      var o3 = nOut(pc), mo3 = num(pc.mold, 0), ne3 = { nW: A, nH: H, nP: Math.max(4, num(pc.prof, 10)), nE: 2, nM: mo3, semMoldura: !mo3, comFundo: !!num(pc.fundo, 0) }, mat3 = null;
      try { var mn = semAc((st.d && st.d.material) || ''); if (mn) mat3 = ((window.CFG || {}).stones || []).filter(function (x) { return [x.nm, x.nome, x.n, x.name].some(function (v) { return v && semAc(v) === mn; }); })[0] || null; } catch (e) {}
      var sv3 = ''; try { sv3 = window.buildNichoProjetoSVG(ne3, { light: true, maxW: 300, maxH: 220, mat: mat3 }) || ''; } catch (e) { sv3 = ''; }
      var vb3 = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(sv3);
      if (vb3) {
        var OW3 = (A + 2 * o3) * s, OH3 = (H + 2 * o3) * s, bw = OW3 + 100, bh = OH3 + 150;
        h += '<svg x="' + (x0 - 70) + '" y="' + (y0 - 60) + '" width="' + bw + '" height="' + bh + '" viewBox="0 0 ' + vb3[1] + ' ' + vb3[2] + '" preserveAspectRatio="xMidYMid meet" font-family="Arial,sans-serif">' + sv3.slice(sv3.indexOf('>') + 1);
        if (it) { st.lay[idx] = { s: s }; h = '<g data-pcsel="' + idx + '"><rect x="' + (x0 - 24) + '" y="' + (y0 - 24) + '" width="' + (OW3 + 48) + '" height="' + (OH3 + 48) + '" rx="18" fill="#fff" fill-opacity="0"/>' + h + '</g>'; }
        return h;
      }
    }
    if (pc.tipo === 'nicho') { // v33: vão de dentro a dentro A × H, moldura em volta com encontro em 45° (externo A+2m × H+2m), fundo
      var o = nOut(pc), mo = num(pc.mold, 0), pr = Math.max(4, num(pc.prof, 10)), ls = 'stroke="' + TOM.line + '" stroke-width="' + sw + '"';
      var OW = (A + 2 * o) * s, OH = (H + 2 * o) * s, iw = o * s, IX = x0 + iw, IY = y0 + iw, IW = A * s, IH = H * s;
      h += '<rect x="' + x0 + '" y="' + y0 + '" width="' + OW + '" height="' + OH + '" ' + stF + '/>';
      h += '<rect x="' + IX + '" y="' + IY + '" width="' + IW + '" height="' + IH + '" fill="' + (num(pc.fundo, 0) ? '#e4e1da' : '#fff') + '" ' + ls + '/>';
      [[x0, y0, IX, IY], [x0 + OW, y0, IX + IW, IY], [x0, y0 + OH, IX, IY + IH], [x0 + OW, y0 + OH, IX + IW, IY + IH]].forEach(function (q) { h += '<line x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '" ' + ls + '/>'; });
      var d = Math.min(pr * 0.5, A * 0.15) * s; // profundidade: o fundo visto em perspectiva leve
      h += '<rect x="' + (IX + d) + '" y="' + (IY + d) + '" width="' + Math.max(1, IW - 2 * d) + '" height="' + Math.max(1, IH - 2 * d) + '" fill="none" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.6) + '"/>';
      [[IX, IY, IX + d, IY + d], [IX + IW, IY, IX + IW - d, IY + d], [IX, IY + IH, IX + d, IY + IH - d], [IX + IW, IY + IH, IX + IW - d, IY + IH - d]].forEach(function (q) { h += '<line x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.6) + '"/>'; });
      h += cota([IX, y0], [IX + IW, y0], [0, -1], 26, f1(A) + ' cm', 26, it && idx + '|A') + cota([x0, IY], [x0, IY + IH], [-1, 0], 26, f1(H) + ' cm', 26, it && idx + '|H'); // v34: cotas por fora, como no orçamento
      if (mo) h += dimTxt(IX + IW + iw / 2, IY + IH / 2 + 8, f1(mo), 22, 'middle', it && idx + '|mold');
      h += dimTxt(IX + IW / 2, IY + IH / 2 + 9, 'Prof. ' + f1(pr) + ' cm', 24, 'middle', it && idx + '|prof');
      h += dimTxt(x0 + OW / 2, y0 + OH + 32, (mo ? 'Moldura ' + f1(mo) + ' cm em 45° · ' : '') + 'Externo: ' + f1(A + 2 * o) + ' × ' + f1(H + 2 * o) + ' cm', 20, 'middle', false);
      // quantidade vai na etiqueta embaixo
    } else {
      var ep = Math.max(8, Math.min(22, 2 * s * 2.2)), dx = ep, dy = -ep * 0.7, W3 = A * s, H3 = H * s; // v36: placa em 3D (espessura de 2 cm em perspectiva)
      h += '<polygon points="' + [[x0, y0], [x0 + dx, y0 + dy], [x0 + W3 + dx, y0 + dy], [x0 + W3, y0]].map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="' + mixc(TOM.top, '#ffffff', 0.25) + '" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.8) + '" stroke-linejoin="round"/>';
      h += '<polygon points="' + [[x0 + W3, y0], [x0 + W3 + dx, y0 + dy], [x0 + W3 + dx, y0 + H3 + dy], [x0 + W3, y0 + H3]].map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="' + mixc(TOM.top, '#000000', 0.22) + '" stroke="' + TOM.line + '" stroke-width="' + (sw * 0.8) + '" stroke-linejoin="round"/>';
      h += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (A * s) + '" height="' + (H * s) + '" ' + stF + '/>';
      // nome e quantidade vão na etiqueta embaixo
      h += dimTxt(x0 + A * s + 14 + dx, y0 + H * s / 2 + 10, f1(H), 28, 'start', it && idx + '|H') + dimTxt(x0 + A * s / 2, y0 + H * s + 38, f1(A), 28, 'middle', it && idx + '|A');
    }
    if (it) { var fw = pc.tipo === 'nicho' ? (A + 2 * nOut(pc)) * s : A * s, fh = pc.tipo === 'nicho' ? (H + 2 * nOut(pc)) * s : H * s; st.lay[idx] = { s: s }; h = '<g data-pcsel="' + idx + '"><rect x="' + (x0 - 24) + '" y="' + (y0 - 24) + '" width="' + (fw + 48) + '" height="' + (fh + 48) + '" rx="16" fill="#fff" fill-opacity="0"' + (st.sel === idx && st.d.pecas.length > 1 ? ' stroke="#c9a84c" stroke-width="3" stroke-dasharray="12 8"' : '') + '/>' + h + '</g>'; }
    return h;
  }

  // ── módulos prontos (como no Promob): escolhe e ajusta no desenho ──
  // na pia de cozinha da HR: tem cuba, tem rebaixo; tem rebaixo, tem cuba
  function casarCubaRebaixo(p) {
    if (!p || ambDe(p) !== 'cozinha' || !oblq(p) || p.tipo === 'prateleira') return p;
    var tc = p.cuba && p.cuba.tipo && p.cuba.tipo !== 'nenhuma';
    if (tc && !p.reb.on) { p.reb.on = true; p.reb.tipo = p.reb.tipo || 'americano'; }
    else if (!tc && p.reb.on) { p.cuba.tipo = 'retangular'; p.cuba.inst = p.cuba.inst === 'sobrepor' ? 'embutida' : (p.cuba.inst || 'embutida'); p.cuba.w = 56; p.cuba.h = 34; }
    return p;
  }
  function mod(t, f) { return function () { var p = novaPeca(t); f && f(p); return casarCubaRebaixo(p); }; }
  // módulos por ambiente, os mesmos ambientes do orçamento do app
  var GRUPOS = [['cozinha', '' + ic('cozinha') + ' Cozinha'], ['banheiro', '' + ic('banheiro') + ' Banheiro / Lavabo'], ['soleira', '' + ic('porta') + ' Soleira / Peitoril'], ['escada', '' + ic('escada') + ' Escada'], ['piscina', '' + ic('piscina') + ' Piscina / Box'], ['outro', '' + ic('parede') + ' Outros']];
  var MODS = [
    { g: 'cozinha', n: 'Pia com rebaixo americano', f: mod('bancada', function (p) { p.A = 200; p.reb.on = true; }) },
    { g: 'cozinha', n: 'Pia com rebaixo normal', f: mod('bancada', function (p) { p.A = 200; p.reb.on = true; p.reb.tipo = 'normal'; }) },
    { g: 'cozinha', n: 'Pia com cooktop', f: mod('bancada', function (p) { p.A = 240; p.cuba.x = 170; p.cook.on = true; p.cook.x = 55; }) },
    { g: 'cozinha', n: 'Cozinha em L (perna direita)', f: mod('L', function (p) { p.perna = 'dir'; p.cuba.x = 110; }) },
    { g: 'cozinha', n: 'Cozinha em L (perna esquerda)', f: mod('L', function (p) { p.perna = 'esq'; p.frD = false; p.frE = true; p.cuba.ref = 'dir'; p.cuba.x = 110; }) },
    { g: 'cozinha', n: 'Balcão (sem cuba)', f: mod('bancada', function (p) { p.amb = 'balcao'; p.nome = 'Balcão'; p.A = 150; p.p = 50; p.cuba.tipo = 'nenhuma'; p.frF = false; }) },
    { g: 'cozinha', n: 'Balcão com pé', f: mod('bancada', function (p) { p.amb = 'balcao'; p.nome = 'Balcão'; p.A = 150; p.p = 50; p.cuba.tipo = 'nenhuma'; p.frF = false; p.pe = 'dir'; }) },
    { g: 'cozinha', n: 'Ilha', f: mod('bancada', function (p) { p.amb = 'balcao'; p.nome = 'Ilha'; p.A = 180; p.p = 90; p.cuba.tipo = 'nenhuma'; p.frF = false; p.pe = 'dir'; }) },
    { g: 'banheiro', n: 'Lavatório cuba de embutir', f: mod('lavatorio', function (p) { p.cuba = { tipo: 'retangular', inst: 'embutida', ref: 'esq', x: '', w: 45, h: 30, fy: '' }; }) },
    { g: 'banheiro', n: 'Lavatório cuba de sobrepor', f: mod('lavatorio', function (p) { p.cuba = { tipo: 'retangular', inst: 'sobrepor', ref: 'esq', x: '', w: 45, h: 30, fy: '' }; }) },
    { g: 'banheiro', n: 'Lavatório esculpido', f: mod('lavatorio', function (p) { p.A = 90; p.cuba = { tipo: 'esculpida', inst: 'embutida', ref: 'esq', x: '', w: 50, h: 35, fy: '' }; }) },
    { g: 'banheiro', n: 'Lavatório 2 cubas', f: mod('lavatorio', function (p) { p.A = 140; p.nome = 'Lavatório duplo'; p.cuba = { tipo: 'retangular', inst: 'embutida', ref: 'esq', x: 35, w: 45, h: 30, fy: '' }; p.obs = 'Segunda cuba a 105 do canto esquerdo'; }) },
    { g: 'banheiro', n: 'Nicho', f: mod('nicho') },
    { g: 'banheiro', n: 'Prateleira', f: mod('prateleira', function (p) { p.amb = 'banheiro'; p.A = 60; p.p = 12; }) },
    { g: 'soleira', n: 'Soleira', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Soleira'; p.A = 90; p.p = 15; p.saia = 'nenhuma'; p.frF = false; }) },
    { g: 'soleira', n: 'Peitoril', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Peitoril'; p.A = 120; p.p = 18; p.saiaAlt = 3; p.frF = false; }) },
    { g: 'soleira', n: 'Peitoril com pingadeira', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Peitoril com pingadeira'; p.A = 120; p.p = 20; p.saiaAlt = 3; p.frF = false; p.obs = 'Pingadeira embaixo da frente'; }) },
    { g: 'soleira', n: 'Peitoril com retenção', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Peitoril com retenção'; p.A = 120; p.p = 18; p.saia = 'nenhuma'; p.frF = false; p.ret = 'fundo'; }) },
    { g: 'soleira', n: 'Peitoril p/ portal de madeira', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Peitoril p/ portal de madeira'; p.A = 120; p.p = 18; p.saia = 'nenhuma'; p.frF = false; p.ret = 'frente'; }) },
    { g: 'soleira', n: 'Filete', f: mod('prateleira', function (p) { p.amb = 'soleira'; p.nome = 'Filete'; p.A = 120; p.p = 5; p.saia = 'nenhuma'; p.frF = false; }) },
    { g: 'escada', n: 'Degrau (piso)', f: mod('prateleira', function (p) { p.amb = 'escada'; p.nome = 'Degrau'; p.A = 100; p.p = 30; p.saiaAlt = 4; p.qtd = 10; p.frF = false; }) },
    { g: 'escada', n: 'Espelho do degrau', f: mod('placa', function (p) { p.amb = 'escada'; p.nome = 'Espelho'; p.A = 100; p.H = 17; p.qtd = 10; }) },
    { g: 'escada', n: 'Patamar', f: mod('prateleira', function (p) { p.amb = 'escada'; p.nome = 'Patamar'; p.A = 100; p.p = 100; p.saiaAlt = 4; p.frF = false; }) },
    { g: 'piscina', n: 'Borda de piscina', f: mod('prateleira', function (p) { p.amb = 'piscina'; p.nome = 'Borda de piscina'; p.A = 100; p.p = 30; p.saia = 'boleada'; p.saiaAlt = 4; p.qtd = 10; p.frF = false; }) },
    { g: 'piscina', n: 'Rodapé de box', f: mod('prateleira', function (p) { p.amb = 'piscina'; p.nome = 'Rodapé de box'; p.A = 80; p.p = 10; p.saia = 'nenhuma'; p.frF = false; }) },
    { g: 'outro', n: 'Placa / divisória', f: mod('placa') },
    { g: 'outro', n: 'Placa de fachada', f: mod('placa', function (p) { p.nome = 'Placa de fachada'; p.A = 60; p.H = 60; p.qtd = 10; }) },
    { g: 'outro', n: 'Prateleira', f: mod('prateleira', function (p) { p.frF = false; }) },
    { g: 'outro', n: 'Nicho', f: mod('nicho') }
  ];
  function miniSvg(pc, mat) {
    var cl = CLP; MINI = true; PLANTA = false; CLP = 'hrm' + (++nMini) + '_'; var h = ''; TOM = tomDe(mat || '');
    try {
      if (oblq(pc)) { var bb = bboxOb(pc), w = bb.x1 - bb.x0, hh = bb.y1 - bb.y0, pd = Math.max(w, hh) * 0.07; h = '<svg viewBox="' + (-pd).toFixed(1) + ' ' + (-pd).toFixed(1) + ' ' + (w + 2 * pd).toFixed(1) + ' ' + (hh + 2 * pd).toFixed(1) + '">' + pecaSvg(pc, 1, 0, 0, -1) + '</svg>'; }
      else { var A = num(pc.A), H = num(pc.H), fw = pc.tipo === 'nicho' ? A + 2 * nOut(pc) : A, fh = pc.tipo === 'nicho' ? H + 2 * nOut(pc) : H; h = '<svg viewBox="-6 -6 ' + (fw + 12) + ' ' + (fh + 12) + '">' + frenteSvg(pc, 1, 0, 0, -1) + '</svg>'; }
    } finally { MINI = false; CLP = cl; }
    return h;
  }
  var miniCache = null;
  function modsHtml(grade) {
    if (!miniCache) miniCache = MODS.map(function (m) { return miniSvg(m.f()); });
    var gs = st.grp || 'cozinha', tabs = '<div class="des-tabs" style="margin-bottom:8px">' + GRUPOS.map(function (g) { return '<button type="button" data-grp="' + g[0] + '" class="' + (g[0] === gs ? 'on' : '') + '">' + g[1] + '</button>'; }).join('') + '</div>';
    return tabs + '<div class="des-mods' + (grade ? ' g' : '') + '">' + MODS.map(function (m, i) { if (m.g !== gs) return ''; return '<button type="button" class="des-mod" data-mod="' + i + '">' + miniCache[i] + '<span>' + esc(m.n) + '<small style="display:block;font-weight:500;color:#8a8a8e;margin-top:2px">' + esc(rotuloPeca(m.f())) + '</small>' + '</span></button>'; }).join('') + '</div>';
  }

  // ── textos automáticos ──
  var NSAIA = { reta: 'sainhas retas', slim: 'sainhas slim', '45': 'sainhas em 45°', boleada: 'sainhas boleadas' };
  function descAuto(d) {
    var ps = d.pecas || [];
    if (ps.length === 1) {
      var pc = ps[0], c = pc.cuba || {}, x = [];
      if (oblq(pc) && (temSaia(pc) || pc.saia === 'slim')) x.push(pc.saia === 'slim' ? 'acabamento slim' : NSAIA[pc.saia]);
      if (pc.reb && pc.reb.on) x.push(rebNormal(pc) ? 'rebaixo normal' : 'rebaixo americano');
      if (c.tipo && c.tipo !== 'nenhuma' && pc.tipo !== 'prateleira') x.push(c.tipo === 'esculpida' ? 'cuba esculpida' : c.tipo === 'rampada' ? 'cuba esculpida rampada' : 'cuba ' + (c.tipo === 'retangular' ? '' : c.tipo + ' ') + (c.inst === 'sobrepor' ? 'de sobrepor' : c.inst === 'flush' ? 'flush' : 'embutida'));
      if (pc.cook && pc.cook.on) x.push('cooktop');
      if (num(pc.fr) > 0 && (pc.frF || pc.frE || pc.frD) && pc.tipo !== 'prateleira') x.push('frontões de ' + f1(num(pc.fr)) + 'cm');
      if (pc.pe !== 'nenhum') x.push('pé estrutural');
      var b = (num(pc.qtd) > 1 ? num(pc.qtd) + ' ' : '') + nomePeca(pc);
      return b + (x.length ? ' com ' + (x.length > 1 ? x.slice(0, -1).join(', ') + ' e ' + x[x.length - 1] : x[0]) : '');
    }
    var cnt = {}, ord = [];
    ps.forEach(function (pc) { var n = nomePeca(pc).toLowerCase().replace(/ em l$/, ' em L'), q = Math.max(1, num(pc.qtd, 1)); if (!cnt[n]) { cnt[n] = 0; ord.push(n); } cnt[n] += q; });
    var t = ord.map(function (n) { var q = cnt[n], fem = /(a|ão|ória|ória s|eira)s?$/.test(n) && !/lavat/.test(n); return q > 1 ? (q === 2 ? (fem ? 'duas ' : 'dois ') : q === 3 ? 'três ' : q + ' ') + (/s$/.test(n) ? n : /m$/.test(n) ? n.replace(/m$/, 'ns') : /ão$/.test(n) ? n.replace(/ão$/, 'ões') : /[aeiouó]$/.test(n) ? n + 's' : /il$/.test(n) ? n.replace(/il$/, 'is') : /l$/.test(n) ? n.replace(/l$/, 'is') : n + 'es') : n; });
    var s = t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0] || '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function notas(d) {
    var L = [], ps = d.pecas || [], varias = ps.length > 1;
    ps.forEach(function (pc) {
      if (!oblq(pc)) return;
      var g = geo(pc), R = recortes(pc, g), pre = varias ? nomePeca(pc) + ': ' : '', n = [];
      var cb = R.filter(function (r) { return r.t === 'cuba'; })[0], rb = R.filter(function (r) { return r.t === 'reb'; })[0], ck = R.filter(function (r) { return r.t === 'cook'; })[0], c = pc.cuba || {};
      if (rb && rb.n) { var np = 1 + (rb.x0 - g.main.x0 > 0.5 ? 1 : 0) + (g.main.x1 - rb.x1 > 0.5 ? 1 : 0); n.push('Rebaixo normal de ' + f1(rb.x1 - rb.x0) + ', início a ' + (pc.reb.ref === 'dir' ? f1(g.A - rb.x1) + ' do canto direito' : f1(rb.x0) + ' do canto esquerdo') + ', cortado até a sainha (' + np + ' pedras)'); if (num(pc.fr) > 0 && pc.frF) n.push('Frontão dividido na área molhada, lá com ' + f1(num(pc.fr) + REB_DESCE) + 'cm'); }
      else if (rb) { var rcx = (rb.x0 + rb.x1) / 2, rD = cb && !vazio(c.x) ? c.ref === 'dir' : pc.reb.ref === 'dir'; n.push('Área molhada (rebaixo americano) ' + f1(rb.x1 - rb.x0) + 'x' + f1(rb.y1 - rb.y0) + ', centro a ' + f1(rD ? g.A - rcx : rcx) + ' do canto da parede (' + (rD ? 'direito' : 'esquerdo') + ')'); } // v594: área molhada pelo centro
      if (cb) {
        var dsq = c.ref === 'dir' ? g.A - cb.cx : cb.cx, lado = c.ref === 'dir' ? 'direito' : 'esquerdo';
        if (rb && vazio(c.x)) n.push('Cuba no centro do rebaixo');
        else if (!vazio(c.x) || pc.tipo === 'L' || g.A > 100) n.push('Centro da cuba: ' + f1(dsq) + ' do canto da parede (' + lado + ')');
        if (cb.apoio) n.push('Cuba de sobrepor: só furo do ralo e furo da torneira (sem recorte)');
        else if (cb.f !== 'redonda' && cb.f !== 'oval') n.push('Cuba ' + f1(cb.x1 - cb.x0) + 'x' + f1(cb.y1 - cb.y0) + (cb.f === 'rampada' ? ' esculpida rampada' : cb.f === 'esculpida' ? ' esculpida' : c.inst === 'flush' ? ' flush' : c.inst === 'sobrepor' ? ' de sobrepor' : ''));
        else n.push('Cuba ' + (cb.f === 'redonda' ? 'redonda Ø ' + f1(cb.x1 - cb.x0) : 'oval ' + f1(cb.x1 - cb.x0) + 'x' + f1(cb.y1 - cb.y0)) + (c.inst === 'sobrepor' ? ' de sobrepor' : ''));
      }
      var nTo = R.filter(function (r) { return r.t === 'furo'; }).length; if (nTo && !(cb && cb.apoio)) n.push(nTo + (nTo > 1 ? ' furos' : ' furo') + ' de torneira atrás da cuba'); else if (nTo > 1) n.push(nTo + ' furos de torneira');
      if (num(pc.emX) > 0) n.push('Emenda a ' + f1(num(pc.emX)) + ' do canto esquerdo');
      if (ck) n.push(ck.perna ? 'Cooktop ' + f1(ck.y1 - ck.y0) + 'x' + f1(ck.x1 - ck.x0) + ' na perna do L, centro a ' + f1(ck.cy - ck.pb.y0) + ' da ponta da perna' : 'Cooktop ' + f1(ck.x1 - ck.x0) + 'x' + f1(ck.y1 - ck.y0) + ', centro a ' + f1(ck.cx) + ' do canto esquerdo');
      if (ehSoleira(pc)) { var la = ladosAcab(pc); n.push(la.length ? 'Acabamento ' + acabNome(pc) + ': ' + ladosTxt(la, ehPeitoril(pc)) : 'Sem lateral com acabamento'); var rt2 = retDe(pc); if (rt2) n.push((rt2.alto === 'dentro' ? 'Retenção p/ janela de vidro' : 'Para portal de madeira') + ': 2 placas coladas em degrau — parte alta de ' + f1(rt2.w) + ' cm pra ' + rt2.alto + ', parte baixa de ' + f1(rt2.baixa) + ' cm pra ' + (rt2.alto === 'dentro' ? 'fora' : 'dentro') + ' (placa de baixo ' + f1(rt2.placaBaixo) + ' cm, encaixe de ' + f1(rt2.ov) + ' cm); face do degrau polida' + (rt2.nf ? '; ' + rt2.nf + ' furinhos pra água escorrer pra fora' : '')); }
      if (pc.saia === 'slim') n.push('Acabamento slim (2 cm, só a espessura da pedra)');
      if (temSaia(pc)) n.push('Sainha ' + ({ reta: 'reta', slim: 'slim', '45': 'em 45°', boleada: 'boleada' }[pc.saia]) + ' de ' + f1(num(pc.saiaAlt)) + 'cm');
      if (num(pc.fr) > 0 && (pc.frF || pc.frE || pc.frD) && pc.tipo !== 'prateleira') n.push('Frontão de ' + f1(num(pc.fr)) + 'cm');
      if (pc.pe !== 'nenhum') n.push('Pé estrutural de ' + f1(num(pc.peAlt)) + 'cm no lado ' + (pc.pe === 'dir' ? 'direito' : 'esquerdo'));
      if (!vazio(pc.obs)) n.push(String(pc.obs).trim());
      if (n.length) L.push(pre + n.join(' · '));
    });
    if (!vazio(d.obs)) String(d.obs).split(/\n+/).forEach(function (x) { if (x.trim()) L.push(x.trim()); });
    return L;
  }
  function quebra(t, max) { var out = [], l = ''; String(t).split(/\s+/).forEach(function (w) { if ((l + ' ' + w).trim().length > max && l) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) out.push(l); return out; }

  // ── folha (1131 × 1600, igual às suas) ──
  var FW = 1131, FH = 1600, FONTE = "Roboto, 'Segoe UI', Arial, sans-serif";
  function layout(ps, x0, y0, W, H) {
    var bbs = ps.map(bboxPeca), best = null;
    [1, 2, 3].forEach(function (cols) {
      if (cols > ps.length) return; if (cols > 1 && ps.length <= 4 && ps.some(ehSoleira)) return; // v559: soleira ocupa a linha toda (perfil ao lado)
      var rows = []; for (var i = 0; i < ps.length; i += cols) rows.push(bbs.slice(i, i + cols).map(function (b, k) { return i + k; }));
      var sH = H - rows.reduce(function (t, r) { return t + Math.max.apply(0, r.map(function (i) { return bbs[i].mT + bbs[i].mB; })) + 16; }, 0), hcm = rows.reduce(function (t, r) { return t + Math.max.apply(0, r.map(function (i) { return bbs[i].h; })); }, 0);
      var s = sH / Math.max(1, hcm);
      rows.forEach(function (r) { var fx = W - r.reduce(function (t, i) { return t + bbs[i].mL + bbs[i].mR + 14; }, 0), wcm = r.reduce(function (t, i) { return t + bbs[i].w; }, 0); s = Math.min(s, fx / Math.max(1, wcm)); });
      s = Math.min(s, 7.2);
      if (!best || s > best.s * 1.08) best = { s: s, rows: rows };
    });
    var s = best.s, out = [], totH = best.rows.reduce(function (t, r) { return t + Math.max.apply(0, r.map(function (i) { return bbs[i].h * s + bbs[i].mT + bbs[i].mB; })) + 16; }, 0), y = y0 + Math.max(0, (H - totH) / 2);
    best.rows.forEach(function (r) {
      var rh = Math.max.apply(0, r.map(function (i) { return bbs[i].h * s + bbs[i].mT + bbs[i].mB; })), rw = r.reduce(function (t, i) { return t + bbs[i].w * s + bbs[i].mL + bbs[i].mR; }, 0), gap = r.length > 1 ? Math.max(14, (W - rw) / (r.length + 1)) : 0, x = r.length > 1 ? x0 + gap : x0 + (W - rw) / 2;
      r.forEach(function (i) { var b = bbs[i], ph = b.h * s + b.mT + b.mB; out[i] = { s: s, x: x + b.mL, y: y + (rh - ph) / 2 + b.mT }; x += b.w * s + b.mL + b.mR + gap; });
      y += rh + 16;
    });
    return out;
  }
  function notasPorPeca(d) { // [{n, nome, itens[]}] para o quadro de observações
    var out = [];
    (d.pecas || []).forEach(function (pc, i) { var o = { n: i + 1, nome: nomePeca(pc), itens: [] }, x = notas({ pecas: [pc] })[0]; if (x) o.itens = x.split(' · '); if (!oblq(pc) && !vazio(pc.obs)) o.itens.push(String(pc.obs).trim()); out.push(o); });
    return out;
  }
  function rotuloPeca(pc) { return oblq(pc) ? (pc.tipo === 'L' ? f1(num(pc.A)) + ' + ' + f1(num(pc.B)) + ' × ' + f1(num(pc.p)) : f1(num(pc.A)) + ' × ' + f1(num(pc.p))) : f1(num(pc.A)) + ' × ' + f1(num(pc.H)); }
  // v598: projeto profissional em folhas A4 — até 2 peças por folha; cada folha com a planta técnica em cima e o 3D pequeno embaixo
  var GAPF = 40;
  function paginas(d) { var ps = d.pecas || [], pg = [], cur = [], peso = 0; ps.forEach(function (pc, i) { if (!pc) return; var w = pc.tipo === 'L' ? 2 : oblq(pc) && !ehSoleira(pc) ? 1 : 0.5; if (cur.length && peso + w > 2) { pg.push(cur); cur = []; peso = 0; } cur.push(i); peso += w; }); if (cur.length || !pg.length) pg.push(cur); return pg; }
  function alturaFolhas(d) { var n = paginas(d).length; return FH * n + GAPF * (n - 1); }
  function folhaSvg(d, so) { // so = número da folha (0, 1…) para desenhar só ela; sem ele, todas empilhadas
    var pgs = paginas(d), tot = (d.pecas || []).length;
    var uma = function (k) { var gi = pgs[k], dp = Object.assign({}, d, { pecas: gi.map(function (i) { return d.pecas[i]; }) }); return folhaPag(dp, gi, k + 1, pgs.length, tot); };
    if (so != null) return uma(Math.max(0, Math.min(pgs.length - 1, so)));
    if (pgs.length === 1) return uma(0);
    var HT = alturaFolhas(d), h = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + FW + ' ' + HT + '" width="' + FW + '" height="' + HT + '"><rect width="' + FW + '" height="' + HT + '" fill="#d9d6cf"/>';
    pgs.forEach(function (g0, k) { h += uma(k).replace('<svg ', '<svg x="0" y="' + (k * (FH + GAPF)) + '" '); });
    return h + '</svg>';
  }
  function folhaPag(d, gi, pgN, pgT, tot) {
    var CLI = !!(d && d.paraCliente); // v42: versão LIMPA para o cliente (sem lista de corte nem m² de pedra)
    nClip = 0; TOM = tomDe(d.material); PLANTA = (d.vista || 'planta') === 'planta'; // v597: planta técnica é o padrão
    var M = 30, W = FW - 2 * M, ESC = '#1f1d19', CIN = '#8b877e', LIN = '#e3e0d8', OURO = '#b8975a', h = '';
    h += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + FW + ' ' + FH + '" width="' + FW + '" height="' + FH + '" font-family="' + FONTE + '">';
    h += '<defs><filter id="sombra" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#000" flood-opacity=".16"/></filter><linearGradient id="faixa" x1="0" x2="1"><stop offset="0" stop-color="#1b1813"/><stop offset="1" stop-color="#2a251c"/></linearGradient></defs>';
    h += '<rect width="' + FW + '" height="' + FH + '" fill="#ffffff"/>';
    var T = function (x, y, t, fs, anc, cor, ext) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + fs + '" text-anchor="' + (anc || 'start') + '" fill="' + (cor || ESC) + '"' + (ext || '') + '>' + esc(t) + '</text>'; };
    var lbl = function (x, y, t, anc, cor) { return T(x, y, String(t).toUpperCase(), 12.5, anc, cor || CIN, ' letter-spacing="2" font-weight="700"'); };
    var hl = function (y, x0, x1, cor, sw) { return '<line x1="' + (x0 == null ? M : x0) + '" y1="' + y + '" x2="' + (x1 == null ? M + W : x1) + '" y2="' + y + '" stroke="' + (cor || LIN) + '" stroke-width="' + (sw || 1.2) + '"/>'; };
    // faixa escura com a marca (preto e dourado, como o app)
    var HH = 128, y0 = M;
    h += '<rect x="' + M + '" y="' + y0 + '" width="' + W + '" height="' + HH + '" rx="14" fill="url(#faixa)"/>';
    var lg = logoHR(M + 72, y0 + 64, 52);
    h += lg || ('<rect x="' + (M + 26) + '" y="' + (y0 + 26) + '" width="76" height="76" rx="10" fill="none" stroke="' + OURO + '" stroke-width="2.5"/>' + T(M + 64, y0 + 78, 'HR', 38, 'middle', OURO, ' font-weight="800" letter-spacing="1"'));
    h += T(M + 142, y0 + 62, 'MÁRMORES E GRANITOS', 30, 'start', '#f4efe2', ' font-weight="700" letter-spacing="3"');
    var OS = !CLI && d.os ? d.os : null; // v471: ficha técnica / ordem de produção (A4, padrão de marmoraria)
    h += T(M + 142, y0 + 94, (OS ? 'FICHA TÉCNICA · ORDEM DE PRODUÇÃO' : 'Projeto 2D sob medida') + (pgT > 1 ? '  ·  Folha ' + pgN + ' de ' + pgT : ''), 19, 'start', OURO, ' letter-spacing="1"' + (OS ? ' font-weight="700"' : ''));
    var dt = new Date(d.em || Date.now()), dtx = ('0' + dt.getDate()).slice(-2) + '/' + ('0' + (dt.getMonth() + 1)).slice(-2) + '/' + dt.getFullYear(), nro = String(d.id || '').replace(/\D/g, '').slice(-5) || '—';
    var xr = M + W - 26; h += lbl(xr, y0 + 44, 'Projeto nº', 'end', '#a39a86') + T(xr, y0 + 68, nro, 20, 'end', '#f4efe2', ' font-weight="700"') + lbl(xr, y0 + 94, 'Data', 'end', '#a39a86') + T(xr, y0 + 116, dtx, 18, 'end', '#f4efe2', ' font-weight="600"');
    y0 += HH + 22;
    // cliente, material e descrição em cartões claros
    var desc = vazio(d.desc) ? descAuto(d) : d.desc, dl = quebra(desc, 92).slice(0, 2), cw = (W - 14) / 2, cartao = function (x, y, w, hh) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" rx="10" fill="#f7f5f0" stroke="' + LIN + '"/>'; };
    h += cartao(M, y0, cw, 70) + lbl(M + 18, y0 + 26, 'Cliente') + T(M + 18, y0 + 54, d.cliente || '—', 23, 'start', ESC, ' font-weight="700"');
    h += cartao(M + cw + 14, y0, cw, 70) + lbl(M + cw + 32, y0 + 26, 'Material') + T(M + cw + 32, y0 + 54, d.material || '—', 23, 'start', ESC, ' font-weight="700"');
    y0 += 82; var dh = 40 + dl.length * 27;
    h += cartao(M, y0, W, dh) + lbl(M + 18, y0 + 26, 'Descrição'); dl.forEach(function (l, i) { h += T(M + 18, y0 + 52 + i * 27, l, 20, 'start', ESC); });
    y0 += dh + 10;
    if (OS) { // telefone · obra · orçamento · entrega
      var c4 = [['Telefone', OS.tel], ['Endereço da obra', OS.end], ['Entrega', OS.entrega && !/a combinar/i.test(OS.entrega) ? OS.entrega : '']].filter(function (c) { return c[1] && String(c[1]).trim() && String(c[1]).trim() !== '—'; }); // v587: só o que o funcionário usa (sem campos vazios nem nº do orçamento)
      if (c4.length) { var w4 = (W - (c4.length - 1) * 10) / c4.length, lim = Math.floor(w4 / 9.5);
        c4.forEach(function (c, i) { var x = M + i * (w4 + 10); h += cartao(x, y0, w4, 62) + lbl(x + 14, y0 + 23, c[0]) + T(x + 14, y0 + 48, String(c[1]).slice(0, lim), 17, 'start', ESC, ' font-weight="700"'); });
        y0 += 72; }
    }
    // rodapé
    var yf = FH - M - 30; h += hl(yf, null, null, LIN, 1.2);
    h += T(M, yf + 22, CLI ? 'Projeto ilustrativo · medidas em centímetros · conferidas na medição final' : 'Medidas em centímetros · conferir no local antes do corte', 14, 'start', CIN);
    h += T(M + W, yf + 22, 'HR Mármores e Granitos', 14, 'end', OURO, ' font-weight="700" letter-spacing="1"');
    // observações
    var NP = notasPorPeca(d).map(function (o) { return OS ? { n: o.n, nome: o.nome, itens: o.itens.filter(function (t) { return !/^acabamento\b/i.test(t); }) } : o; }).filter(function (o) { return o.itens.length; }), gerais = vazio(d.obs) ? [] : String(d.obs).split(/\n+/).filter(function (x) { return x.trim(); });
    if (OS) gerais = gerais.filter(function (g) { g = g.trim(); return !/^Servi[cç]os do or[cç]amento:/i.test(g) && !/^(Instala[cç][aã]o|Fixa[cç][aã]o):/i.test(g) && !/^(peitoril|soleira|peitoris|soleiras)[^:]*: sem (sainha|front)/i.test(g); }); // v587: o acabamento já aparece no desenho; peitoril sem sainha é o normal
    var varias = (tot || (d.pecas || []).length) > 1, blocos = [];
    NP.forEach(function (o) { blocos.push({ n: varias ? String(gi ? gi[o.n - 1] + 1 : o.n) : '•', tit: varias ? o.nome : '', ls: quebra(o.itens.join(' · '), 88) }); });
    gerais.forEach(function (g) { blocos.push({ n: '•', tit: '', ls: quebra(g.trim(), 88) }); });
    var nl = 0, lhn = 24, bl2 = []; blocos.forEach(function (b) { if (nl >= 10) return; var ls = b.ls.slice(0, 10 - nl); nl += ls.length; bl2.push({ n: b.n, tit: b.tit, ls: ls }); });
    var sigH = OS ? 112 : 0, ySig = yf - 14 - sigH, base = OS ? ySig : yf;
    if (OS) { // assinaturas da produção
      var sg = ['Cortado por', 'Acabamento por', 'Data / Hora'], ws = (W - 2 * 10) / 3;
      h += lbl(M + 4, ySig + 2, 'Controle de produção'); ySig += 8;
      sg.forEach(function (t, i) { var x = M + i * (ws + 10); h += cartao(x, ySig + 8, ws, sigH - 8) + lbl(x + 14, ySig + 32, t) + hl(ySig + sigH - 24, x + 14, x + ws - 14, '#b9b3a5', 1.2); });
    }
    var notH = bl2.length ? 46 + nl * lhn + 14 : 0, yn = base - 14 - notH;
    if (notH) {
      var rs0 = resumo(d); h += cartao(M, yn, W, notH) + lbl(M + 18, yn + 28, 'Observações') + (CLI || OS ? '' : T(M + W - 18, yn + 28, f1(Math.round(rs0.m2 * 100) / 100) + ' m² de pedra' + (rs0.saia ? ' · ' + f1(Math.round(rs0.saia * 10) / 10) + ' m de sainha' : '') + (rs0.fr ? ' · ' + f1(Math.round(rs0.fr * 10) / 10) + ' m de frontão' : ''), 14, 'end', CIN, ' font-weight="600"'));
      var yy = yn + 56; bl2.forEach(function (b) { h += '<circle cx="' + (M + 30) + '" cy="' + (yy - 6) + '" r="11" fill="' + (b.n === '•' ? OURO : ESC) + '"/>' + T(M + 30, yy - 1.5, b.n === '•' ? '' : b.n, 13, 'middle', '#fff', ' font-weight="700"');
        b.ls.forEach(function (l, k) { h += T(M + 52, yy, (k === 0 && b.tit ? b.tit + ' — ' : '') + l, 18.5, 'start', ESC); yy += lhn; }); });
    }
    // v32: LISTA DE CORTE (ficha técnica): todas as peças da folha, iguais somadas
    var agr = {}, ordem = []; (d.pecas || []).forEach(function (pc) { if (!pc) return; try { corte(pc).forEach(function (c) { var k = c.nome + '|' + c.c + '|' + c.l; if (!agr[k]) { agr[k] = { nome: c.nome, c: c.c, l: c.l, q: 0 }; ordem.push(k); } agr[k].q += c.qtd; }); } catch (e) {} });
    var yTopo = notH ? yn : base;
    if (OS) { // instalação e fixação em destaque (a fábrica precisa saber)
      var temFix = OS.fix && String(OS.fix).trim() && String(OS.fix).trim() !== '—', wf = temFix ? (W - 10) / 2 : W, yI = yTopo - 14 - 70;
      h += cartao(M, yI, wf, 70) + lbl(M + 14, yI + 24, 'Instalação') + T(M + 14, yI + 52, String(OS.inst || '—').slice(0, temFix ? 44 : 90), 18, 'start', ESC, ' font-weight="700"');
      if (temFix) h += cartao(M + wf + 10, yI, wf, 70) + lbl(M + wf + 24, yI + 24, 'Fixação') + T(M + wf + 24, yI + 52, String(OS.fix).slice(0, 44), 18, 'start', ESC, ' font-weight="700"');
      yTopo = yI;
    }
    var LC = CLI ? [] : ordem.map(function (k) { return agr[k]; }), lcRows = OS ? Math.min(LC.length, 14) : Math.ceil(Math.min(LC.length, 24) / 2), lcH = LC.length ? (OS ? 50 + 26 + lcRows * 26 + 8 : 50 + lcRows * 25 + 10) : 0, yl = yTopo - 14 - lcH;
    if (OS && lcH) { // tabela de peças: nº, peça, comprimento, largura, qtd, m², espessura
      var pt = LC.reduce(function (t, x) { return t + x.q; }, 0), m2t = 0;
      h += cartao(M, yl, W, lcH) + lbl(M + 18, yl + 28, 'Peças para corte') + T(M + W - 18, yl + 28, pt + ' peça' + (pt > 1 ? 's' : '') + ' · espessura 2 cm', 14, 'end', CIN, ' font-weight="600"');
      var cx = [M + 18, M + 70, M + 600, M + 760, M + 900], cab = ['Nº', 'Peça', 'Comp. (cm)', 'Larg. (cm)', 'Qtd']; // v587: sem m² (o funcionário não usa)
      var yh = yl + 58; h += '<rect x="' + (M + 8) + '" y="' + (yh - 19) + '" width="' + (W - 16) + '" height="26" rx="5" fill="#efeadf"/>';
      cab.forEach(function (t, i) { h += T(cx[i], yh, t, 13.5, i >= 2 ? 'start' : 'start', '#6b6457', ' font-weight="800" letter-spacing="1"'); });
      LC.slice(0, lcRows).forEach(function (x, i) { var yy = yh + 26 * (i + 1), m2 = x.c * x.l * x.q / 1e4; m2t += m2;
        if (i % 2) h += '<rect x="' + (M + 8) + '" y="' + (yy - 18) + '" width="' + (W - 16) + '" height="26" fill="#faf8f3"/>';
        h += T(cx[0], yy, String(i + 1), 16, 'start', OURO, ' font-weight="800"') + T(cx[1], yy, String(x.nome).replace(/^Nicho – /, '').slice(0, 44), 16, 'start', ESC, ' font-weight="600"') + T(cx[2], yy, f1(x.c), 16, 'start', ESC) + T(cx[3], yy, f1(x.l), 16, 'start', ESC) + T(cx[4], yy, String(x.q), 16, 'start', ESC, ' font-weight="700"'); });
      LC = [];
    }
    if (lcH && !OS) { var pecasTot = LC.reduce(function (t, x) { return t + x.q; }, 0);
      h += cartao(M, yl, W, lcH) + lbl(M + 18, yl + 28, 'Lista de corte') + T(M + W - 18, yl + 28, pecasTot + ' peça' + (pecasTot > 1 ? 's' : ''), 14, 'end', CIN, ' font-weight="600"');
      LC.slice(0, 24).forEach(function (x, i) { var col = i < lcRows ? 0 : 1, row = col ? i - lcRows : i, xx = M + 18 + col * (W / 2), yy = yl + 56 + row * 25;
        h += T(xx, yy, x.q + '×', 16, 'start', OURO, ' font-weight="800"') + T(xx + 36, yy, String(x.nome).replace(/^Nicho – /, '').slice(0, 34), 16, 'start', ESC) + T(xx + W / 2 - 40, yy, f1(x.c) + ' × ' + f1(x.l), 16, 'end', ESC, ' font-weight="700"'); }); }
    // desenho
    var ps = (d.pecas || []).filter(function (pc) { return pc; }); ps.forEach(solNorm);
    if (ps.length) {
      var ay = y0 + 14, aH = (lcH ? yl - 10 : OS ? yTopo - 10 : notH ? yn - 10 : yf - 14) - ay, ps3 = PLANTA ? ps.filter(function (pc) { return oblq(pc) && !ehSoleira(pc); }) : [], h3 = ps3.length ? Math.min(250, Math.max(170, aH * 0.24)) : 0; aH -= h3 ? h3 + 12 : 0; var Lay = layout(ps, M + 10, ay, W - 20, aH);
      ps.forEach(function (pc, i) {
        var o = Lay[i], b = bboxPeca(pc); h += ehSoleira(pc) ? '<g>' + soleiraSvg(pc, o.s, o.x, o.y, gi ? gi[i] : i, { n: (gi ? gi[i] : i) + 1, varias: varias, t: nomePeca(pc) + (num(pc.qtd) > 1 ? '  ×' + num(pc.qtd) : '') }) + '</g>' : (PLANTA ? '<g>' : '<g filter="url(#sombra)">') + (oblq(pc) ? pecaSvg(pc, o.s, o.x, o.y, gi ? gi[i] : i) : frenteSvg(pc, o.s, o.x, o.y, gi ? gi[i] : i)) + '</g>';
        if (!MINI && !ehSoleira(pc)) { var cx = o.x + b.w * o.s / 2, ty = o.y + b.h * o.s + b.mB - 12, tt = nomePeca(pc) + (num(pc.qtd) > 1 ? '  ×' + num(pc.qtd) : ''), tw = tt.length * 10.5 + (varias ? 56 : 30);
          h += '<rect x="' + (cx - tw / 2).toFixed(1) + '" y="' + (ty - 21).toFixed(1) + '" width="' + tw.toFixed(1) + '" height="30" rx="15" fill="' + ESC + '"/>';
          if (varias) h += '<circle cx="' + (cx - tw / 2 + 15).toFixed(1) + '" cy="' + (ty - 6).toFixed(1) + '" r="10" fill="' + OURO + '"/>' + T(cx - tw / 2 + 15, ty - 1.5, String((gi ? gi[i] : i) + 1), 13, 'middle', ESC, ' font-weight="800"');
          h += T(cx + (varias ? 12 : 0), ty, tt, 16.5, 'middle', '#f4efe2', ' font-weight="700" letter-spacing=".5"'); }
      });
      if (h3) { var y3 = ay + aH + 12, P0 = PLANTA, T0 = TOM; h += cartao(M, y3, W, h3); // v601: perfil da borda à esquerda, 3D à direita (fora do desenho técnico)
        var perfs = [], chv = {}; ps3.forEach(function (pc) { var kk = [pc.saia, temSaia(pc) ? num(pc.saiaAlt) : 0, pc.frF || pc.frE || pc.frD ? num(pc.fr) : 0].join('|'); if (!chv[kk]) { chv[kk] = 1; perfs.push(pc); } }); perfs = perfs.slice(0, 2);
        var wp = 250; perfs.forEach(function (pc, k) { var kp = Math.min(5.2, (h3 - 70) / Math.max(1, (pc.frF || pc.frE || pc.frD ? num(pc.fr) : 0) + (temSaia(pc) ? num(pc.saiaAlt) : 2))); h += '<g transform="translate(' + (M + 18 + k * wp) + ',' + (y3 + 16) + ')">' + perfilBorda(pc, kp).svg + '</g>'; });
        var xI = M + 18 + perfs.length * wp + 10; h += '<line x1="' + (xI - 10) + '" y1="' + (y3 + 14) + '" x2="' + (xI - 10) + '" y2="' + (y3 + h3 - 14) + '" stroke="' + LIN + '" stroke-width="1.2"/>' + lbl(xI + 8, y3 + 28, 'Vista em 3D · ilustrativa');
        var wc = (M + W - 18 - xI) / ps3.length; ps3.forEach(function (pc, k) { var mv = ''; try { mv = miniSvg(pc, d.material); } catch (e) {} PLANTA = P0; TOM = T0; if (mv) h += mv.replace('<svg ', '<svg x="' + (xI + k * wc).toFixed(1) + '" y="' + (y3 + 36).toFixed(1) + '" width="' + (wc - 10).toFixed(1) + '" height="' + (h3 - 48).toFixed(1) + '" preserveAspectRatio="xMidYMid meet" '); });
        PLANTA = P0; TOM = T0; }
    } else h += T(FW / 2, (y0 + yf) / 2, 'Escolha um módulo para começar', 24, 'middle', CIN);
    if (PLANTA) h += T(M + W, y0 + 34, 'VISTA DE CIMA (PLANTA)', 12.5, 'end', CIN, ' letter-spacing="2" font-weight="700"');
    PLANTA = false;
    return h + '</svg>';
  }

  // ── lista de peças (corte) e serviços, para a produção ──
  function corte(pc) {
    var q = Math.max(1, Math.round(num(pc.qtd, 1))), L = [], add = function (nome, tipo, c, l, n) { if (c > 0 && l > 0) L.push({ nome: nome, tipo: tipo, qtd: (n || 1) * q, c: Math.round(Math.max(c, l) * 10) / 10, l: Math.round(Math.min(c, l) * 10) / 10 }); };
    if (pc.tipo === 'nicho') { var A = num(pc.A), H = num(pc.H), pr = num(pc.prof, 10), mo = num(pc.mold, 0); add('Nicho – base (caixa)', 'outro', A + 4, pr); add('Nicho – topo (caixa)', 'outro', A + 4, pr); add('Nicho – laterais (caixa)', 'outro', H, pr, 2);
      if (num(pc.fundo, 0)) add('Nicho – fundo (fecha o nicho)', 'outro', A + 4, H + 4);
      if (mo > 0) { add('Moldura – topo/base (corte 45°)', 'saia', A + 2 * mo, mo, 2); add('Moldura – laterais (corte 45°)', 'saia', H + 2 * mo, mo, 2); }
      return L; }
    if (pc.tipo === 'placa') { add(nomePeca(pc), 'outro', num(pc.A), num(pc.H)); return L; }
    var rtC = retDe(pc); if (rtC) { add(nomePeca(pc) + ' · placa alta', 'outro', num(pc.A), rtC.w); add(nomePeca(pc) + ' · placa baixa', 'outro', num(pc.A), rtC.placaBaixo); return L; } // v560: 2 placas coladas em degrau
    var g = geo(pc), nm = nomePeca(pc), inteira = pc.tipo === 'L' && pc.emenda === 'inteira';
    if (inteira) add((pc.nome || 'Bancada') + ' em L – peça inteiriça (sem emenda)', 'bancada', num(pc.A), g.Ymax); // v483
    g.boxes.forEach(function (b) {
      if (b.k === 'rebF') return;
      if (inteira && b.g === 'slab' && (b.k === 'main' || b.k === 'perna')) return;
      if (b.g === 'slab') add((b.em ? '' : '') + (b.k === 'rebN' ? 'Pedra do rebaixo' : b.k === 'tE' ? 'Tampo à esquerda do rebaixo' : b.k === 'tD' ? 'Tampo à direita do rebaixo' : pc.tipo === 'L' ? (b.k === 'main' ? 'Bancada (parte maior)' : 'Bancada (perna do L)') : nm) + (b.em ? ' – parte ' + b.em : ''), 'bancada', b.x1 - b.x0, b.y1 - b.y0);
      if (b.g === 'fr') add(b.k === 'frM' ? 'Frontão da área molhada' : b.inteiro ? 'Frontão inteiro (sem emenda)' : (b.nm || 'Frontão'), 'frontao', Math.max(b.x1 - b.x0, b.y1 - b.y0) + (b.folga || 0), b.z1 - b.z0); // v612: peça que encosta em outro frontão sai com a medida cheia (ex.: 60, não 58), sobra para ajustar na obra
      if (b.g === 'pe') add('Pé estrutural', 'outro', b.z1 - b.z0, b.y1 - b.y0);
    });
    if (temSaia(pc)) {
      var sa = num(pc.saiaAlt), nmS = 'Saia ' + ({ reta: 'reta', slim: 'slim', '45': 'em 45°', boleada: 'boleada' }[pc.saia]), A2 = g.A, p = g.p;
      if (pc.tipo === 'L') {
        var pB = Math.min(A2 - 5, num(pc.pB, p)), B = num(pc.B) + p, dir = pc.perna !== 'esq';
        add(nmS, 'saia', A2 - pB, sa); add(nmS, 'saia', pB, sa); add(nmS, 'saia', B - p, sa);
        if (ladoSaia(pc, dir ? 'E' : 'D')) add(nmS, 'saia', p, sa);
        if (ladoSaia(pc, dir ? 'D' : 'E')) add(nmS, 'saia', B, sa);
      } else { var rn0 = rebNormal(pc) && recortes(pc, g).filter(function (r) { return r.n; })[0]; if (!ladoSaia(pc, 'F')) {} else if (rn0) { if (rn0.x0 > 0.5) add(nmS, 'saia', rn0.x0, sa); add(nmS + ' (área molhada)', 'saia', rn0.x1 - rn0.x0, sa); if (A2 - rn0.x1 > 0.5) add(nmS, 'saia', A2 - rn0.x1, sa); } else add(nmS, 'saia', A2, sa); if (ladoSaia(pc, 'E')) add(nmS, 'saia', p, sa); if (ladoSaia(pc, 'D')) add(nmS, 'saia', p, sa); }
    }
    if (pc.reb && pc.reb.on && !rebNormal(pc)) add('Tampo do rebaixo americano', 'tampo', num(pc.reb.c, 120) + 6, num(pc.reb.l, 48) + 6); // o tampo é 6 cm maior que o recorte
    var ex = num(pc.emX), chc = chapa().c;
    if (ex > 0) L = L.reduce(function (o, x) { if ((x.tipo === 'frontao' || x.tipo === 'saia') && x.c > chc && x.c > ex + 1) { o.push(Object.assign({}, x, { nome: x.nome + ' – parte 1', c: Math.round(ex * 10) / 10 }), Object.assign({}, x, { nome: x.nome + ' – parte 2', c: Math.round((x.c - ex) * 10) / 10 })); } else o.push(x); return o; }, []); // frontão e sainha também emendam
    return L;
  }
  function itemProducao(pc) {
    var sv = [], c = pc.cuba || {}, temC = oblq(pc) && c.tipo && c.tipo !== 'nenhuma' && pc.tipo !== 'prateleira';
    if (temC) sv.push(pc.tipo === 'lavatorio' ? 'cuba_lav' : 'cuba_coz');
    if (pc.cook && pc.cook.on) sv.push('cook');
    if (pc.reb && pc.reb.on && pc.tipo !== 'prateleira') sv.push(rebNormal(pc) ? 'reb_n' : 'reb_a');
    if (oblq(pc) && (temSaia(pc) || pc.saia === 'slim')) sv.push({ reta: 's_reta', slim: 's_slim', boleada: 's_boleada', '45': 's_45' }[pc.saia] || 's_reta');
    return { ambiente: nomePeca(pc), acabamento: oblq(pc) && temSaia(pc) && pc.saia === '45' ? '45' : '', sv: sv, cuba: temC ? 'desenho' : '', cubaInst: temC ? (/esculp|rampada/.test(c.tipo) ? 'esculpida' : { embutida: 'embutir', sobrepor: 'sobrepor', flush: 'flush' }[c.inst] || '') : '',
      pecas: corte(pc).map(function (p) { return { qtd: p.qtd, comp_cm: p.c, larg_cm: p.l, rot: p.nome, tipoP: p.tipo }; }) };
  }

  function pngDe(d, so) {
    return new Promise(function (ok, erro) {
      var svg = folhaSvg(d, so), img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      img.onload = function () { var c = document.createElement('canvas'); var HT = so != null ? FH : alturaFolhas(d); c.width = FW * 2; c.height = HT * 2; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(function (b) { b ? ok(b) : erro(new Error('Falha ao gerar a imagem')); }, 'image/png'); };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('Falha ao desenhar')); };
      img.src = url;
    });
  }
  function b64(blob) { return new Promise(function (ok, erro) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = erro; r.readAsDataURL(blob); }); }

  // ── v3: escrever o projeto como fala (sem IA, sem custo) ──
  var NUM = '(\\d+(?:[.,]\\d+)?)';
  function nn(t) { return num(t); }
  function semAc(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var PALNUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
  function tipoDe(t) {
    var achados = [[/cozinha em l\b|\bem l\b|\bl\b/, 'L'], [/lavat|banheiro/, 'lavatorio'], [/pratel/, 'prateleira'], [/\bpia\b|bancada|balcao|ilha/, 'bancada'], [/nicho/, 'nicho'], [/divis|placa|soleira|peitor|tampo|degrau/, 'placa']];
    if (/\bem l\b/.test(t)) return 'L'; // v483: "Balcão em L" é L (antes virava bancada reta)
    var best = null; achados.forEach(function (a) { var m = a[0].exec(t); if (m && (!best || m.index < best.i)) best = { i: m.index, t: a[1] }; });
    return best ? best.t : null;
  }
  function interpretar(texto) {
    var segs = String(texto || '').split(/\n+|;|\s\+\s/).map(function (x) { return x.trim(); }).filter(Boolean), out = [];
    segs.forEach(function (seg) {
      seg = seg.normalize('NFC'); var t = semAc(seg), tp = tipoDe(t);
      if (!tp) { if (out.length) { out[out.length - 1]._resto = (out[out.length - 1]._resto || []).concat([seg]); } return; }
      var pc = novaPeca(tp), mq;
      if (tp === 'L') { pc.frD = false; }
      if (/balcao/.test(t)) pc.nome = 'Balcão'; else if (/ilha/.test(t)) pc.nome = 'Ilha'; else if (/soleira/.test(t)) pc.nome = 'Soleira'; else if (/peitor/.test(t)) pc.nome = 'Peitoril'; else if (/divis/.test(t)) pc.nome = 'Divisória'; else if (/degrau/.test(t)) pc.nome = 'Degrau'; else if (tp === 'placa' && /tampo/.test(t)) pc.nome = 'Tampo';
      if (/balcao|ilha/.test(t) && !/cuba|rebaixo|bojo|area molhada/.test(t)) { pc.cuba.tipo = 'nenhuma'; pc.amb = 'balcao'; }
      if (/soleira|peitor|filete/.test(t)) { pc.amb = 'soleira'; if (/peitor/.test(t) && /portal|madeira/.test(t)) { pc.ret = 'frente'; pc.nome = 'Peitoril p/ portal de madeira'; } else if (/peitor/.test(t) && /retenc/.test(t)) { pc.ret = 'fundo'; pc.nome = 'Peitoril com retenção'; } }
      if (/peitor/.test(t) && !pc.ret && /janela de vidro|vidro|blindex/.test(t)) { pc.ret = 'fundo'; pc.nome = 'Peitoril com retenção'; } else if (/degrau|espelho|patamar/.test(t)) pc.amb = 'escada';
      if ((mq = /^(\d+)\s*x?\s+(?=[a-z])/.exec(t)) || (mq = /^(um|uma|dois|duas|tres|quatro|cinco|seis)\s/.exec(t)) || (mq = /\b(\d+)\s*x\b(?!\s*\d)/.exec(t)) || (mq = /\b(\d+)\s*(?:unidades|pecas|vezes)\b/.exec(t))) pc.qtd = PALNUM[mq[1]] || +mq[1];
      var temFr = false, frLados = null, ctx = '', dimsOk = false, obs = [];
      var SEP = /,(?!\d)|;|\.\s|\s+com\s+|\s+e\s+(?=[a-z])|\s(?<!\bsem\s)(?=(?:sainhas?|saias?|frontao|frontoes|espelho|cuba|bojo|rebaixo|area molhada|cooktop|fogao|pe estrutural|largura|profundidade|altura|perna (?:esq|dir|pra|para|na|a)|canto (?:na|no|da|do|fica) (?:perna|fundo)|sem (?:sainha|saia|frontao|frontoes|cuba)|valvula|vista)\b)/g, cl = [], orig = [], ini = 0, mm;
      while ((mm = SEP.exec(t))) { if (mm.index > ini) { cl.push(t.slice(ini, mm.index).trim()); orig.push(seg.slice(ini, mm.index).trim()); } ini = mm.index + mm[0].length; if (!mm[0].length) SEP.lastIndex++; }
      cl.push(t.slice(ini).trim()); orig.push(seg.slice(ini).trim());
      cl.forEach(function (c, ci) { if (!c) return;
        var usou = false, m;
        if (/sem (sainha|saia)/.test(c)) { pc.saia = 'nenhuma'; return; }
        if (/sem frontao|sem frontoes/.test(c)) { pc.frF = pc.frE = pc.frD = false; temFr = 'nao'; return; }
        if (/sem cuba/.test(c)) { pc.cuba.tipo = 'nenhuma'; return; }
        if (/sem rebaixo/.test(c)) { if (pc.reb) pc.reb.on = false; return; } // v468
        if (/rebaixo|area molhada/.test(c)) { ctx = 'reb'; pc.reb.on = true; usou = true; if (/american/.test(c)) pc.reb.tipo = 'americano'; else if (/normal|comum|simples|separad/.test(c)) pc.reb.tipo = 'normal'; }
        else if (/cooktop|fogao/.test(c)) { ctx = 'cook'; pc.cook.on = true; usou = true; }
        else if (/cuba|bojo/.test(c)) { ctx = 'cuba'; usou = true; if (pc.cuba.tipo === 'nenhuma') pc.cuba.tipo = 'retangular'; }
        else if (/\bpe\b|pe estrutural|pe de apoio/.test(c)) { ctx = 'pe'; pc.pe = /esquerd/.test(c) ? 'esq' : 'dir'; usou = true; }
        else if (/sainha|saia/.test(c)) { ctx = 'saia'; usou = true; if (pc.saia === 'nenhuma') pc.saia = 'reta'; }
        else if (/frontao|frontoes|espelho/.test(c)) { ctx = 'fr'; usou = true; temFr = true; }
        if (/esculp/.test(c) && (ctx === 'cuba' || tp === 'lavatorio')) { pc.cuba.tipo = /rampad/.test(c) ? 'rampada' : 'esculpida'; pc.cuba.w = 50; pc.cuba.h = 35; ctx = 'cuba'; usou = true; }
        if (ctx === 'cuba' || /cuba/.test(c)) {
          if (/redond/.test(c)) { pc.cuba.tipo = 'redonda'; pc.cuba.w = pc.cuba.h = pc.tipo === 'lavatorio' ? 40 : 45; }
          if (/oval/.test(c)) { pc.cuba.tipo = 'oval'; pc.cuba.w = 48; pc.cuba.h = 36; }
          if (/retang|quadrad/.test(c)) { pc.cuba.tipo = 'retangular'; if (pc.tipo === 'lavatorio') { pc.cuba.w = 45; pc.cuba.h = 30; } }
          if (/sobrepor/.test(c)) pc.cuba.inst = 'sobrepor'; if (/embut/.test(c)) pc.cuba.inst = 'embutida'; if (/flush/.test(c)) pc.cuba.inst = 'flush';
        }
        if (/saia|sainha/.test(c) || ctx === 'saia') { if (/45/.test(c)) { pc.saia = '45'; if (num(pc.saiaAlt) === 4 || num(pc.saiaAlt) === 10) pc.saiaAlt = 6; } else if (/slim/.test(c)) pc.saia = 'slim'; else if (/bolead/.test(c)) pc.saia = 'boleada'; else if (/reta/.test(c)) pc.saia = 'reta'; }
        if (/perna|lado da perna|l (pra|para)/.test(c) || (tp === 'L' && /^(pra |para )?(a )?(esquerda|direita)$/.test(c))) { if (/esquerd/.test(c)) pc.perna = 'esq'; if (/direit/.test(c)) pc.perna = 'dir'; usou = true; }
        if (/inteiri[cç]|sem emenda|peca unica|uma peca so/.test(c)) { pc.emenda = 'inteira'; usou = true; } // v483
        if (/canto (na|da|fica na) perna/.test(c)) { pc.emenda = 'perna'; usou = true; } if (/canto (no|do|fica no) fundo/.test(c)) { pc.emenda = 'principal'; usou = true; }
        if (/vista|fundo p/.test(c)) { if (/esquerd/.test(c)) pc.vista = -1; if (/direit/.test(c)) pc.vista = 1; usou = true; }
        if (ctx === 'fr' && /lados|laterais|3 lados|tres lados/.test(c)) { frLados = 'ambos'; }
        else if (ctx === 'fr' && /lado esquerdo|esquerda/.test(c)) frLados = frLados === 'dir' ? 'ambos' : 'esq';
        else if (ctx === 'fr' && /lado direito|direita/.test(c)) frLados = frLados === 'esq' ? 'ambos' : 'dir';
        // medidas: N x M (x K) ou N por M
        var dm = new RegExp(NUM + '\\s*(?:x|por|\\*)\\s*' + NUM + '(?:\\s*(?:x|por)\\s*' + NUM + ')?').exec(c), un = new RegExp(NUM).exec(c), v1 = un ? nn(un[1]) : null;
        var lado = /direit/.test(c) ? 'dir' : 'esq';
        if (/inicio/.test(c) && v1 != null && !dm) { pc.reb.on = true; pc.reb.x = v1; pc.reb.ref = lado; return; }
        if (ctx === 'reb' && (usou || /^(de |a |com )?\d/.test(c) || /canto/.test(c))) {
          if (dm) { pc.reb.c = nn(dm[1]); pc.reb.l = nn(dm[2]); } else if (v1 != null && /canto|inicio|afastad|distan/.test(c)) { pc.reb.x = v1; pc.reb.ref = lado; } else if (v1 != null) pc.reb.c = v1;
          return;
        }
        if (ctx === 'cuba' && (usou || /^(de |a |no |com )?\d/.test(c) || /canto|centro|lado/.test(c))) {
          if (dm) { pc.cuba.w = nn(dm[1]); pc.cuba.h = nn(dm[2]); }
          var pos = new RegExp(NUM + '\\s*(?:cm)?\\s*(?:do|da|de|ate o|pro|para o)?\\s*(?:canto|lado|ponta|parede)').exec(c) || new RegExp('(?:canto|lado)\\s*(?:esquerdo|direito)[^0-9]*' + NUM).exec(c) || new RegExp('(?:centro|meio)[^0-9]*' + NUM).exec(c) || (/afastad|distan/.test(c) ? un : null);
          if (pos) { var pv = nn(pos[1]); if (/afastad/.test(c) && !/centro/.test(c)) pv += num(pc.cuba.w) / 2; pc.cuba.x = pv; pc.cuba.ref = lado; }
          else if (!dm && v1 != null && /^(de )?\d/.test(c)) { pc.cuba.w = v1; if (pc.cuba.tipo === 'redonda') pc.cuba.h = v1; }
          if (/no centro|no meio/.test(c) && !pos) pc.cuba.x = '';
          return;
        }
        if (ctx === 'cook' && (usou || /^\d/.test(c) || /canto/.test(c))) {
          if (dm) { pc.cook.w = nn(dm[1]); pc.cook.h = nn(dm[2]); }
          var pk = new RegExp(NUM + '\\s*(?:cm)?\\s*(?:do|da)?\\s*canto').exec(c); if (pk) pc.cook.x = lado === 'dir' ? Math.max(0, num(pc.A) - nn(pk[1])) : nn(pk[1]);
          return;
        }
        if (ctx === 'pe' && v1 != null) { pc.peAlt = v1; return; }
        if (ctx === 'saia' && v1 != null && !/45/.test(String(v1)) ) { pc.saiaAlt = v1; return; }
        if (ctx === 'saia' && v1 != null) { var m45 = c.replace(/em 45|45 ?(°|graus)?/g, ''); var u2 = new RegExp(NUM).exec(m45); if (u2) pc.saiaAlt = nn(u2[1]); return; }
        if (ctx === 'fr' && v1 != null) { pc.fr = v1; return; }
        if (ctx === 'fr' && /padrao/.test(c)) { pc.fr = 10; return; }
        if (usou && ctx) return;
        // medidas da peça
        if ((m = new RegExp('largura(?: da perna)?\\s*(?:de)?\\s*' + NUM).exec(c)) || (m = new RegExp(NUM + '\\s*(?:cm)?\\s*de largura').exec(c))) { if (/perna/.test(c)) pc.pB = nn(m[1]); else { pc.p = nn(m[1]); pc.pB = nn(m[1]); } return; }
        if (tp === 'nicho' && /moldura/.test(c)) { var mm0 = new RegExp('moldura\\s*(?:de)?\\s*' + NUM).exec(c); pc.mold = mm0 ? nn(mm0[1]) : 8; return; }
        if (tp === 'nicho' && /\bfundo\b/.test(c) && !new RegExp(NUM).test(c)) { pc.fundo = /sem fundo/.test(c) ? 0 : 1; return; }
        if ((m = new RegExp('profundidade\\s*(?:de)?\\s*' + NUM).exec(c))) { if (tp === 'nicho') pc.prof = nn(m[1]); else { pc.p = nn(m[1]); pc.pB = nn(m[1]); } return; }
        if ((m = new RegExp('altura\\s*(?:de)?\\s*' + NUM).exec(c))) { pc.H = nn(m[1]); return; }
        if ((m = new RegExp('(?:comprimento|fundo|parede)\\s*(?:de)?\\s*' + NUM).exec(c))) { pc.A = nn(m[1]); return; }
        if ((m = new RegExp('perna\\s*(?:de)?\\s*' + NUM).exec(c))) { pc.B = nn(m[1]); return; }
        if (dm && !dimsOk) {
          dimsOk = true;
          if (tp === 'L') { pc.A = nn(dm[1]); pc.B = nn(dm[2]); if (dm[3]) { pc.p = pc.pB = nn(dm[3]); } }
          else if (tp === 'nicho') { pc.A = nn(dm[1]); pc.H = nn(dm[2]); if (dm[3]) pc.prof = nn(dm[3]); }
          else if (tp === 'placa') { pc.A = nn(dm[1]); pc.H = nn(dm[2]); }
          else { pc.A = nn(dm[1]); pc.p = nn(dm[2]); }
          return;
        }
        if (ci > 0 && !usou && !/\d/.test(c) && c.length > 2) obs.push(orig[ci] || c);
      });
      if (temFr === true || frLados) { pc.frF = true; }
      if (tp === 'L' && temFr !== 'nao') { if (pc.perna === 'esq') pc.frE = true; else pc.frD = true; }
      if (frLados === 'ambos') { pc.frE = pc.frD = true; } else if (frLados === 'esq') pc.frE = true; else if (frLados === 'dir') pc.frD = true;
      if (pc.reb.on && pc.cuba.tipo === 'nenhuma') pc.cuba.tipo = 'retangular';
      casarCubaRebaixo(pc);
      if (obs.length) pc.obs = obs.join(', ');
      out.push(pc);
    });
    out.forEach(function (pc) { if (pc._resto) { pc.obs = (pc.obs ? pc.obs + ', ' : '') + pc._resto.join(', '); delete pc._resto; } solNorm(pc); });
    return out;
  }
  function entendi(pc) {
    var x = [(num(pc.qtd) > 1 ? num(pc.qtd) + '× ' : '') + nomePeca(pc)];
    if (pc.tipo === 'L') x.push(f1(num(pc.A)) + ' + perna ' + f1(num(pc.B)) + ' (' + (pc.perna === 'esq' ? 'esquerda' : 'direita') + '), largura ' + f1(num(pc.p)));
    else if (oblq(pc)) x.push(f1(num(pc.A)) + ' × ' + f1(num(pc.p)));
    else x.push(f1(num(pc.A)) + ' × ' + f1(num(pc.H)) + (pc.tipo === 'nicho' ? ', prof. ' + f1(num(pc.prof)) + (num(pc.mold, 0) ? ', moldura ' + f1(num(pc.mold)) + ' em 45°' : '') + (num(pc.fundo, 0) ? ', com fundo' : '') : ''));
    if (oblq(pc)) {
      if (pc.saia === 'slim') x.push('acabamento slim (só a espessura)');
      if (temSaia(pc)) x.push('sainha ' + ({ reta: 'reta', slim: 'slim', '45': 'em 45°', boleada: 'boleada' }[pc.saia]) + ' de ' + f1(num(pc.saiaAlt)));
      var fl = []; if (pc.frF) fl.push('fundo'); if (pc.frE) fl.push('esquerdo'); if (pc.frD) fl.push('direito');
      if (fl.length && pc.tipo !== 'prateleira') x.push('frontão ' + f1(num(pc.fr)) + ' (' + fl.join(', ') + ')');
      var c = pc.cuba; if (c.tipo !== 'nenhuma' && pc.tipo !== 'prateleira') x.push('cuba ' + ({ retangular: '', redonda: 'redonda ', oval: 'oval ', esculpida: 'esculpida ', rampada: 'rampada ' }[c.tipo]) + (c.tipo === 'redonda' ? 'Ø' + f1(num(c.w)) : f1(num(c.w)) + '×' + f1(num(c.h))) + (c.inst === 'sobrepor' && !/esc|ramp/.test(c.tipo) ? ' de sobrepor' : c.inst === 'flush' ? ' flush' : '') + (vazio(c.x) ? (pc.reb.on ? ' no centro do rebaixo' : ' no meio') : ' a ' + f1(num(c.x)) + ' do canto ' + (c.ref === 'dir' ? 'direito' : 'esquerdo')));
      if (pc.reb.on) x.push((rebNormal(pc) ? 'rebaixo normal ' + f1(num(pc.reb.c)) : 'rebaixo americano ' + f1(num(pc.reb.c)) + '×' + f1(num(pc.reb.l))) + (vazio(pc.reb.x) ? '' : ' (início a ' + f1(num(pc.reb.x)) + (pc.reb.ref === 'dir' ? ' do canto direito' : '') + ')'));
      if (pc.cook.on) x.push('cooktop' + (vazio(pc.cook.x) ? '' : ' a ' + f1(num(pc.cook.x))));
      if (pc.pe !== 'nenhum') x.push('pé ' + f1(num(pc.peAlt)) + ' no lado ' + (pc.pe === 'dir' ? 'direito' : 'esquerdo'));
    }
    if (pc.obs) x.push('obs.: ' + pc.obs);
    return x.join(' · ');
  }
  // v4: puxar o projeto de um orçamento salvo no app (hr_q): cada ambiente vira uma linha do texto
  function orcamentos() { try { var l = (typeof DB !== 'undefined' && Array.isArray(DB.q) && DB.q.length) ? DB.q : (JSON.parse(localStorage.getItem('hr_q') || '[]') || []); return (Array.isArray(l) ? l : []).filter(function (q) { return q && (q.ambSnap || []).length; }).slice(-40).reverse(); } catch (e) { return []; } }
  function bordasObs(q) { // v468: "Balcão: acabamento na frente, no fundo e na lateral direita"
    var NM = { fr: 'frente', fd: 'fundo', esq: 'lateral esquerda', dir: 'lateral direita' }, TP = { acabamento: 'acabamento (borda polida)', sainha: 'sainha', frontao: 'frontão', recorte45: 'recorte 45°' }, L = [];
    (q.ambSnap || []).forEach(function (a) { // v484: deixa claro para a fábrica quando é SÓ acabamento (sem sainha e sem frontão)
      var svK = Object.keys(a.svState || {}), temS = svK.some(function (k) { return /^s_/.test(k); }), temF = svK.some(function (k) { return /^frontao/.test(k); });
      (a.pecas || []).forEach(function (p) { ['fr', 'fd', 'esq', 'dir'].forEach(function (k) { var b = (p.bordas || {})[k]; if (b && b.tipo === 'sainha') temS = true; if (b && b.tipo === 'frontao') temF = true; }); });
      var temAc = (a.pecas || []).some(function (p) { return ['fr', 'fd', 'esq', 'dir'].some(function (k) { var b = (p.bordas || {})[k]; return b && b.tipo === 'acabamento'; }); });
      var nmA = String(a.tipo || 'Peça').replace(/^[^A-Za-zÀ-ú]+/, '');
      if (temAc && !temS && !temF) L.push('ATENÇÃO, ' + nmA + ': SÓ ACABAMENTO (borda polida). SEM sainha e SEM frontão.');
      else if (!temS || !temF) L.push(nmA + ': ' + [temS ? '' : 'sem sainha', temF ? '' : 'sem frontão'].filter(Boolean).join(' e ') + '.');
    });
    (q.ambSnap || []).forEach(function (a) { (a.pecas || []).forEach(function (p, ip) { if (!(+p.w > 0 && +p.h > 0) || !p.bordas) return; var g = {};
      ['fr', 'fd', 'esq', 'dir'].forEach(function (k) { var b = p.bordas[k]; if (b && b.tipo && TP[b.tipo]) (g[b.tipo] = g[b.tipo] || []).push(NM[k] + (k === 'esq' || k === 'dir' ? ' (' + Math.min(+p.w, +p.h) + ' cm)' : ' (' + Math.max(+p.w, +p.h) + ' cm)')); });
      var partes = Object.keys(g).map(function (t) { var l = g[t]; return TP[t] + ' na ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]); });
      var semNada = ['fr', 'fd', 'esq', 'dir'].filter(function (k) { return !(p.bordas[k] && p.bordas[k].tipo); }).map(function (k) { return NM[k]; });
      var nx = (a.pecas || [])[ip + 1], rot = p.L ? (((a.pecas[ip - 1] || {}).desc || 'Balcão') + ' – lado 2 do L') : nx && nx.L ? (p.desc || 'Balcão') + ' – lado 1 do L' : (p.desc || String(a.tipo || 'Peça').replace(/^[^A-Za-zÀ-ú]+/, ''));
      if (partes.length) L.push(rot + ': ' + partes.join('; ') + (semNada.length ? '. Sem acabamento: ' + semNada.join(', ') : '') + '.');
    }); });
    // v470: o que a fábrica precisa saber além das bordas — instalação, fixação (tubo de ferro / perfil chumbado), serviços e observações do orçamento
    var sv = {}; (q.ambSnap || []).forEach(function (a) { Object.keys(a.svState || {}).forEach(function (k) { sv[k] = a.svState[k] || {}; }); });
    var acN = (q.acN || []).map(String), acT = semAc(acN.join(' | '));
    var qt = function (k) { var o = sv[k] || {}; return +(o.qty || o.q || 0) || 0; };
    var temInst = sv.inst || sv.inst_c || /instala/.test(acT), semInst = (q.ambSnap || []).length && (q.ambSnap || []).every(function (a) { return /soleira|peitoril/.test(semAc(a.tipo || '')); });
    L.push('Instalação: ' + (temInst ? (sv.inst_c ? 'pela HR (instalação complexa)' : 'pela HR') : semInst ? 'NÃO fazemos (cliente instala)' : 'não está no orçamento — confirmar com o Sr. Hangel') + '.');
    var fx = [];
    if (sv.tubo || /tubo/.test(acT)) fx.push('tubo de ferro' + (qt('tubo') > 0 ? ' (' + qt('tubo') + ' un)' : ''));
    if (sv.cant || /cantoneira|perfil/.test(acT)) fx.push('perfil chumbado na parede' + (qt('cant') > 0 ? ' (' + qt('cant') + ' un)' : ''));
    if (/mao francesa|suporte/.test(acT)) fx.push('mão francesa / suporte');
    if (!semInst) L.push('Fixação: ' + (fx.length ? fx.join(' + ') : 'sem tubo nem perfil no orçamento — confirmar') + '.');
    var outros = acN.filter(function (x) { return !/^acabamento\b/i.test(x); });
    if (outros.length) L.push('Serviços do orçamento: ' + outros.join(' · ') + '.');
    if (q.obs && String(q.obs).trim()) L.push('Obs. do orçamento: ' + String(q.obs).trim().slice(0, 300));
    return L.join('\n');
  }
  function textoDoOrcamento(q) {
    var L = [];
    (q.ambSnap || []).forEach(function (a) {
      var t = semAc(a.tipo || ''), sv = Object.keys(a.svState || {}), pcs = (a.pecas || []).filter(function (p) { return +p.w > 0 && +p.h > 0; }); if (!pcs.length) return;
      // v32: nichos do orçamento (base, topo, laterais, moldura 45°, fundo) → "Nicho 104 x 54, profundidade 10, moldura 8, com fundo"
      var rotDe = function (p) { var r = ''; ['n', 'nome', 'label', 'desc', 'tipo', 't', 'obs'].forEach(function (k) { if (!r && typeof p[k] === 'string' && p[k].trim()) r = p[k]; }); return semAc(r); };
      var nich = pcs.filter(function (p) { return /nicho|moldura/.test(rotDe(p)) || /nicho/.test(t); });
      if (nich.length) {
        var grupos = [], g = null;
        nich.forEach(function (p) { var r = rotDe(p); if (!g || (/base/.test(r) && g.base)) { g = {}; grupos.push(g); } if (/moldura/.test(r)) g.mold = Math.min(+p.w, +p.h); else if (/fundo/.test(r)) g.fundo = p; else if (/base/.test(r)) g.base = p; else if (/topo/.test(r)) g.topo = p; else if (/lateral|laterais|\blado/.test(r)) g.lat = p; }); // v41: "laterais (caixa)" não casava com /lateral/ → nicho sem fundo sumia (Tontoi)
        grupos.forEach(function (x) {
          var b = x.base || x.topo, A = b ? Math.max(+b.w, +b.h) - 4 : x.fundo ? Math.max(+x.fundo.w, +x.fundo.h) - 4 : 0, H = x.lat ? Math.max(+x.lat.w, +x.lat.h) : x.fundo ? Math.min(+x.fundo.w, +x.fundo.h) - 4 : 0, P = b ? Math.min(+b.w, +b.h) : x.lat ? Math.min(+x.lat.w, +x.lat.h) : 10;
          if (A > 0 && H > 0) L.push(((b && +b.q > 1) ? (+b.q) + ' nichos ' : 'Nicho ') + f1(A) + ' x ' + f1(H) + ', profundidade ' + f1(P) + (x.mold ? ', moldura ' + f1(x.mold) : '') + (x.fundo ? ', com fundo' : ''));
        });
        pcs = pcs.filter(function (p) { return nich.indexOf(p) < 0; }); if (!pcs.length) return;
      }
      var lavC = /lavat|banheir|lavabo/.test(t) || sv.indexOf('cuba_lav') >= 0 || (a.selCuba && a.selCuba.tipo === 'lav');
      if (lavC) { sv = sv.filter(function (k) { return !/^reb_|^cook/.test(k); }); if (!/lavat|banheir|lavabo/.test(t)) t = 'lavatorio ' + t; }
      var ex = []; if (sv.indexOf('s_45') >= 0) ex.push('sainha 45'); else if (sv.indexOf('s_reta') >= 0) ex.push('sainha reta'); else if (sv.indexOf('s_slim') >= 0) ex.push('sainha slim'); else if (sv.indexOf('s_boleada') >= 0) ex.push('sainha boleada');
      if (sv.indexOf('frontao') >= 0 || sv.indexOf('frontao_chf') >= 0) ex.push('frontão 10'); if (sv.indexOf('reb_a') >= 0) ex.push('rebaixo americano'); else if (sv.indexOf('reb_n') >= 0) ex.push('rebaixo normal');
      if (sv.indexOf('cook') >= 0) ex.push('cooktop');
      var ci = ''; [a, a.selCuba || {}].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { var v = o[k]; if (typeof v === 'string' && /^(sobrepor|embutir|embutida|flush)$/i.test(v)) ci = v.toLowerCase(); }); });
      if (a.selCuba) { var cat = null; try { cat = ((a.selCuba.tipo === 'lav' ? (window.CFG || {}).lav : (window.CFG || {}).coz) || []).filter(function (x) { return x.id === a.selCuba.id; })[0]; } catch (e) {}
        var ct = semAc([ci, a.selCuba.nm, cat && cat.tipo, cat && cat.nm].join(' ')), forma = /esculp/.test(ct) ? 'esculpida' : /redond/.test(ct) ? 'redonda' : /oval/.test(ct) ? 'oval' : 'retangular', dm = cat && /(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/.exec(String(cat.dim || ''));
        ex.push('cuba ' + (forma === 'esculpida' ? 'esculpida' : forma + (/sobrep|apoio/.test(ct) ? ' de sobrepor' : /flush/.test(ct) ? ' flush' : ' embutida')) + (dm ? ' ' + dm[1] + 'x' + dm[2] : '')); }
      // v468: bordas do orçamento (acabamento por lado): sainha/frontão escolhidos borda a borda contam como extras
      pcs.forEach(function (p) { var B = p.bordas || {}; ['fr', 'fd', 'esq', 'dir'].forEach(function (k) { var b = B[k]; if (!b || !b.tipo) return;
        if (b.tipo === 'sainha' && !ex.some(function (x) { return /sainha/.test(x); })) ex.push(/45/.test(b.sub || '') ? 'sainha 45' : /slim/.test(b.sub || '') ? 'sainha slim' : /bolead/.test(b.sub || '') ? 'sainha boleada' : 'sainha reta');
        if (b.tipo === 'frontao' && !ex.some(function (x) { return /frontao/.test(semAc(x)); })) ex.push('frontão 10'); }); });
      var exT0 = semAc(ex.join(' '));
      if (!/sainha/.test(exT0)) ex.push('sem saia'); if (!/frontao/.test(exT0)) ex.push('sem frontão'); if (!/cuba/.test(exT0)) ex.push('sem cuba'); if (!/rebaixo/.test(exT0)) ex.push('sem rebaixo');
      if (/soleira|peitoril|filete|rodape|degrau/.test(t)) { var nm = /soleira/.test(t) ? 'soleira' : /peitoril/.test(t) ? 'peitoril' : 'placa'; pcs.forEach(function (p) { L.push((+p.q > 1 ? (+p.q) + ' ' + nm + (nm === 'peitoril' ? 'is' : 's') : nm) + ' ' + f1(+p.w) + ' x ' + f1(+p.h)); }); return; }
      var grandes = pcs.filter(function (p) { return Math.min(+p.w, +p.h) >= 30; }).sort(function (x, y) { return y.w * y.h - x.w * x.h; }), m = grandes[0] || pcs[0], lav = lavC;
      if (!lav && grandes.length >= 2 && /cozinha|pia|bancada|gourmet/.test(t)) { var a2 = grandes[1]; L.push('Cozinha em L ' + f1(Math.max(+m.w, +m.h)) + ' x ' + f1(Math.max(+a2.w, +a2.h)) + ', largura ' + f1(Math.min(+m.w, +m.h)) + (ex.length ? ', ' + ex.join(', ') : '')); return; }
      var nmA = lav ? 'Lavatório' : /balc/.test(t + ' ' + semAc(String(m.desc || ''))) ? 'Balcão' : /cozinha|pia|bancada|gourmet/.test(t) ? 'Pia' : /pratel/.test(t) ? 'Prateleira' : 'Bancada';
      // v483: peça em L feita no orçamento (botão "Faz L com a peça N") → L de verdade na ficha, emendado ou inteiriço
      var iL = -1; (a.pecas || []).forEach(function (p, i) { if (iL < 0 && p.L && i > 0 && +p.h > 0) iL = i; });
      if (iL > 0) { var pL = a.pecas[iL], p1 = a.pecas[iL - 1], A1 = Math.max(+p1.w, +p1.h), W1 = Math.min(+p1.w, +p1.h), T2 = +pL.Ltot || ((+pL.w || 0) + W1);
        L.push(nmA + ' em L ' + f1(A1) + ' x ' + f1(Math.max(5, T2 - W1)) + ', largura ' + f1(W1) + (pL.Lint ? ', inteiriço' : '') + (ex.length ? ', ' + ex.join(', ') : '')); return; }

      L.push(((+m.q || 1) > 1 ? (+m.q) + ' ' : '') + nmA + ' ' + f1(Math.max(+m.w, +m.h)) + ' x ' + f1(Math.min(+m.w, +m.h)) + (ex.length ? ', ' + ex.join(', ') : ''));
    });
    return L.join('\n');
  }
  function pecasDoPedido(ped) {
    var out = [];
    (ped.itens || []).forEach(function (it) {
      var t = semAc(it.ambiente || ''), sv = it.sv || [], pcs = (it.pecas || []).filter(function (p) { return p.comp > 0 && p.larg > 0; }); if (!pcs.length) return;
      var lav = /lavat|banheir|lavabo/.test(t) || sv.indexOf('cuba_lav') >= 0;
      var tampos = pcs.filter(function (p) { return (p.tipo === 'bancada' || p.tipo === 'tampo' || !p.tipo) && Math.min(p.comp, p.larg) >= 25; }).sort(function (a, b) { return b.comp * b.larg - a.comp * a.larg; });
      var fr = pcs.filter(function (p) { return p.tipo === 'frontao'; })[0], temSaiaP = pcs.some(function (p) { return p.tipo === 'saia'; });
      if (/soleira|peitoril|filete|rodape|degrau/.test(t) || !tampos.length) { pcs.forEach(function (p) { var q = novaPeca('prateleira'); q.nome = /soleira/.test(t) ? 'Soleira' : /peitoril/.test(t) ? 'Peitoril' : (p.rot || 'Peça'); q.A = Math.max(p.comp, p.larg); q.p = Math.min(p.comp, p.larg); q.qtd = p.qtd; q.saia = 'nenhuma'; if (/soleira|peitoril|filete/.test(t)) q.amb = 'soleira'; var tr0 = t + ' ' + semAc(p.rot || ''); if (/peitoril/.test(tr0) && /portal|madeira/.test(tr0)) { q.ret = 'frente'; q.nome = 'Peitoril p/ portal de madeira'; } else if (/peitoril/.test(tr0) && /retenc/.test(tr0)) { q.ret = 'fundo'; q.nome = 'Peitoril com retenção'; } try { if (p.bordas) q.polido = ['fr', 'fd', 'esq', 'dir'].filter(function (k) { var b = p.bordas[k]; return b && (b === 'acabamento' || b.tipo === 'acabamento'); }); if (p.acab) q.acabTipo = /bole/.test(semAc(p.acab)) ? 'boleado' : /chanf/.test(semAc(p.acab)) ? 'chanfrado' : 'reto'; } catch (e) {} out.push(q); }); return; }
      var m = tampos[0], L = !lav && tampos.length >= 2 && /cozinha|pia|bancada|gourmet/.test(t), pc = novaPeca(lav ? 'lavatorio' : L ? 'L' : 'bancada');
      pc.A = Math.max(m.comp, m.larg); pc.p = Math.min(m.comp, m.larg); pc.qtd = m.qtd || 1;
      if (L) { var b = tampos[1]; pc.B = Math.max(b.comp, b.larg); pc.pB = Math.min(b.comp, b.larg); pc.Bv = 2; }
      if (/balc|ilha/.test(t) && !it.cuba) { pc.nome = /ilha/.test(t) ? 'Ilha' : 'Balcão'; pc.amb = 'balcao'; }
      pc.saia = it.saia || (temSaiaP ? 'reta' : 'nenhuma'); pc.saiaAlt = pc.saia === '45' ? 6 : lav ? 10 : 4;
      if (fr) { pc.frF = true; pc.fr = Math.min(fr.comp, fr.larg); } else { pc.frF = pc.frE = pc.frD = false; }
      var c = pc.cuba, ci = String(it.cubaInst || '');
      if (it.cuba) { c.tipo = /^esc/.test(ci) ? 'esculpida' : 'retangular'; c.inst = ci === 'sobrepor' ? 'sobrepor' : ci === 'flush' ? 'flush' : 'embutida'; if (c.tipo === 'esculpida') { c.w = 50; c.h = 35; } else if (lav) { c.w = 45; c.h = 30; } else { c.w = 56; c.h = 34; } c.x = ''; }
      else c.tipo = 'nenhuma';
      if (!lav && it.rebaixo) { pc.reb.on = true; pc.reb.tipo = it.rebaixo; }
      pc.cook.on = !lav && !!it.cook;
      out.push(casarCubaRebaixo(pc));
    });
    return out;
  }
  var EXEMPLOS = [
    'Cozinha em L 250 x 100, largura 60, perna esquerda, sainha 45, frontão 10, rebaixo americano 120x48, cuba a 155 do canto esquerdo',
    'Pia 206 x 60, sainha 45, frontão 10 nos lados, cuba a 92 do canto direito, cooktop a 38 do canto esquerdo',
    'Lavatório 80 x 45, sainha reta 10, frontão 10, cuba redonda embutida\nPrateleira 80 x 35, sainha 4',
    '2 lavatórios 120 x 45, sainha reta 12, frontão padrão, cuba oval\n3 divisórias 40 x 80',
    'Lavatório 80 x 50, sainha 20, cuba esculpida rampada, válvula oculta\nNicho 67 x 54, profundidade 10'
  ];

  // ── tela ──
  var CSS = '#hrDes,#hrDesIA,#hrDesPl,#ambTela,.des-num,#desCliSh,#desEnv,.des-tour,#hrDesZoom{--hb:#0f0f11;--hs1:#17171a;--hs2:#1f1f23;--hbar:rgba(15,15,17,.94);--hbd:#2a2a2e;--hbd2:#3b3830;--hsoft:rgba(194,163,107,.10);--ht:#ece6d8;--ht2:#d0c9ba;--ht3:#9c9588;--hac:#c2a36b;--hsel-bg:#ece4d2;--hsel-tx:#17150f;--hpri-bg:#c2a36b;--hpri-tx:#141210;--cc:22px;--ci:14px;--cp:8px;color-scheme:dark}@media (prefers-color-scheme:light){#hrDes,#hrDesIA,#hrDesPl,#ambTela,.des-num,#desCliSh,#desEnv,.des-tour,#hrDesZoom{--hb:#f3f0e9;--hs1:#ffffff;--hs2:#f7f4ee;--hbar:rgba(255,255,255,.94);--hbd:#e4ded2;--hbd2:#d3c9b6;--hsoft:rgba(143,111,53,.08);--ht:#1d1b18;--ht2:#3e3a33;--ht3:#6b645a;--hac:#8f6f35;--hsel-bg:#1f1e1c;--hsel-tx:#ffffff;--hpri-bg:#1f1e1c;--hpri-tx:#ffffff;color-scheme:light}}#hrDes{position:fixed;inset:0;z-index:9990;background:var(--hb);color:var(--ht);display:flex;flex-direction:column;font-family:Outfit,inherit}#hrDes *{box-sizing:border-box}'
    + '.des-top{display:flex;align-items:center;gap:10px;padding:12px;padding-top:max(12px,env(safe-area-inset-top));background:var(--hs1);border-bottom:1px solid var(--hbd2)}'
    + '.des-top b{font-family:"Cormorant Garamond",serif;font-size:1.35rem;color:var(--ht)}.des-sub{font-size:.72rem;color:var(--ht3)}'
    + '.des-ic{background:var(--hsoft);border:1px solid var(--hbd2);color:var(--hac);min-width:38px;height:38px;border-radius:12px;font-size:1rem;cursor:pointer;flex:none;padding:0 10px}'
    + '.des-main{flex:1;overflow:auto;display:flex;flex-wrap:wrap;gap:12px;padding:12px 12px 110px;align-items:flex-start}'
    + '.des-cv{flex:1 1 360px;max-width:560px;background:#f6f6f4;border-radius:12px;overflow:hidden;position:relative;cursor:zoom-in;box-shadow:0 6px 24px rgba(0,0,0,.4)}.des-cv svg{width:100%;height:auto;display:block}'
    + '.des-cv .lupa{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.6);color:#fff;border:none;border-radius:10px;padding:7px 11px;font-size:.76rem;cursor:pointer}.des-cv{cursor:default!important}.des-cv svg{touch-action:pan-y pinch-zoom}'
    + '.des-tip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:var(--hs2);color:var(--ht);padding:8px 13px;border-radius:11px;font-size:.82rem;font-weight:700;display:none;pointer-events:none;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35)}'
    + '.des-mods{display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}.des-mods.g{display:grid;grid-template-columns:repeat(3,1fr);overflow:visible}.des-mod{flex:0 0 100px;display:flex;flex-direction:column;align-items:center;gap:4px;border-radius:12px;background:#f6f6f4;border:2px solid transparent;padding:6px 4px 7px;color:#33302a;font-size:.66rem;font-weight:700;line-height:1.15;cursor:pointer;font-family:inherit}.des-mod:active{border-color:var(--hac)}.des-mod svg{width:100%;height:54px}'
    + '.des-tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:9px}.des-tabs button{flex:0 0 auto;padding:7px 11px;border-radius:20px;border:1px solid var(--hbd2);background:transparent;color:var(--ht2);font-size:.76rem;font-weight:700;cursor:pointer}.des-tabs button.on{background:var(--hac);color:var(--hsel-tx)}'
    + '.des-selpc{border-color:var(--hbd2);background:var(--hsoft)}.des-g4{display:grid;grid-template-columns:1fr 1fr 1fr .7fr;gap:7px;margin-top:9px}'
    + '.des-num{position:fixed;inset:0;z-index:9996;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.des-num .cx{width:100%;max-width:480px;background:var(--hs2);border-radius:18px 18px 0 0;padding:16px 16px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--hbd2)}.des-num .t{color:var(--ht);font-weight:800;margin-bottom:10px}.des-num input{width:100%;padding:14px;border-radius:12px;background:var(--hs2);color:#fff;border:1px solid var(--hac);font-size:1.6rem;font-weight:800;text-align:center;font-family:inherit}.des-num .b{display:flex;gap:8px;margin-top:12px}.des-num .b button{flex:1;padding:13px;border-radius:12px;border:1px solid var(--hbd2);background:transparent;color:var(--ht2);font-weight:800;font-size:.95rem}.des-num .b .ok{background:var(--hsel-bg);color:var(--hsel-tx);border:none}'
    + '@media(min-width:900px){.des-cv{position:sticky;top:0}}'
    + '.des-pn{flex:1 1 320px;max-width:560px;min-width:0}.des-cv{min-width:0}.des-sec{border-radius:14px;padding:12px;margin-bottom:10px;background:var(--hs1);border:1px solid var(--hbd)}'
    + '.des-sec h4{margin:0 0 8px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--hac);display:flex;align-items:center;gap:8px}'
    + '.des-g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin-top:7px}.des-g2{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:7px}.des-l{font-size:.64rem;color:var(--ht3);display:block;margin-bottom:2px}'
    + '.des-i,.des-s,.des-ta{width:100%;padding:9px;border-radius:10px;background:var(--hs2);color:var(--ht);border:1px solid var(--hbd2);font-size:.9rem;font-family:inherit}.des-ta{min-height:58px;resize:vertical}'
    + '.des-ch{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.des-ch button{flex:1 1 auto;padding:8px 10px;border-radius:10px;border:1px solid var(--hbd2);background:var(--hs2);color:var(--ht2);font-weight:700;font-size:.8rem;cursor:pointer}.des-ch button.on{background:var(--hsel-bg);color:var(--hsel-tx)}'
    + '.des-pc-h{display:flex;align-items:center;gap:8px;cursor:pointer}.des-pc-h b{flex:1;font-size:.95rem;color:var(--ht)}.des-x{background:none;border:1px solid rgba(239,68,68,.35);color:#f87171;border-radius:9px;padding:4px 9px;cursor:pointer;font-size:.75rem}'
    + '.des-bt{width:100%;padding:13px;border-radius:13px;border:none;background:var(--hsel-bg);color:var(--hsel-tx);font-weight:800;font-size:.92rem;margin-top:8px;cursor:pointer}.des-bt2{background:var(--hsoft);border:1px solid var(--hbd2);color:var(--ht)}'
    + '.des-add{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.des-add button{padding:10px 4px;border-radius:11px;border:1px dashed var(--hbd2);background:transparent;color:var(--hac);font-size:.76rem;font-weight:700;cursor:pointer}'
    + '.des-pc{display:flex;justify-content:space-between;font-size:.8rem;padding:4px 0;border-bottom:1px solid var(--hbd)}.des-pc b{color:var(--ht)}'
    + '.des-av{font-size:.78rem;color:#fbbf24;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px;padding:7px 9px;margin-top:7px}'
    + '.des-li{display:flex;align-items:center;gap:10px;border-radius:13px;padding:12px;margin-bottom:8px;background:var(--hs1);border:1px solid var(--hbd);cursor:pointer}'
    + '.des-dica{font-size:.74rem;color:var(--ht3);margin-top:6px;line-height:1.4}.des-txt{min-height:120px;font-size:1rem;line-height:1.45}'
    + '.des-ent{font-size:.82rem;color:#d7f0dc;background:rgba(74,222,128,.07);border:1px solid rgba(74,222,128,.25);border-radius:10px;padding:7px 9px;margin-top:7px;line-height:1.4}.des-ex{margin-top:9px;font-size:.78rem;color:var(--hac)}.des-ex summary{cursor:pointer}.des-exi{margin-top:6px;padding:8px;border-radius:9px;background:var(--hs2);color:var(--ht2);cursor:pointer;line-height:1.35}'
    + '.des-bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:10px 12px;padding-bottom:max(10px,env(safe-area-inset-bottom));background:var(--hbar);border-top:1px solid var(--hbd2);z-index:2}.des-bar .des-bt{margin:0;padding:12px 6px;font-size:.84rem}'
    + '#hrDesIA{position:fixed;inset:0;z-index:9994;background:var(--hb);color:var(--ht);display:flex;flex-direction:column}.ia-top{display:flex;align-items:center;gap:10px;padding:12px;padding-top:max(12px,env(safe-area-inset-top));border-bottom:1px solid var(--hbd2)}.ia-cv{flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:8px}.ia-cv canvas{max-width:100%;max-height:100%;touch-action:none;border-radius:10px;background:#fff}.ia-vazio{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:24px;background:var(--hb)}.ia-ferr{display:flex;gap:6px;padding:8px 12px}.ia-ferr button{flex:1;padding:11px 4px;border-radius:11px;border:1px solid var(--hbd2);background:var(--hs2);color:var(--ht2);font-weight:800;font-size:.85rem}.ia-ferr button.on{background:var(--hac);color:var(--hsel-tx)}.ia-bx{padding:0 12px max(12px,env(safe-area-inset-bottom))}'
    + '.des-res{background:var(--hs2);border:1px solid var(--hbd2);border-radius:11px;padding:8px;text-align:center}.des-res b{display:block;font-size:1.1rem;color:var(--ht)}.des-res span{font-size:.62rem;color:var(--ht3)}#hrDesPl{position:fixed;inset:0;z-index:9994;background:var(--hb);color:var(--ht);display:flex;flex-direction:column}'
    + '#hrDesZoom{position:fixed;inset:0;z-index:9995;background:#2a2a2a;overflow:hidden;touch-action:none}#hrDesZoom .in{transform-origin:0 0;position:absolute;left:0;top:0}#hrDesZoom .fx{position:absolute;right:12px;top:max(12px,env(safe-area-inset-top));z-index:2;background:rgba(0,0,0,.6);color:#fff;border:none;border-radius:12px;padding:10px 14px;font-size:1rem}'
    + '.des-card-sec{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border-radius:16px;padding:14px;margin:10px 0;background:linear-gradient(135deg,rgba(96,165,250,.14),var(--hsoft));border:1px solid rgba(96,165,250,.35);color:var(--ht);cursor:pointer}.des-card-sec .ic{font-size:1.5rem}.des-card-sec .t{font-weight:800}.des-card-sec .s{font-size:.72rem;color:var(--ht3)}'
    + '.des-l{font-size:.8rem!important;color:var(--ht3)!important;margin-bottom:4px!important}.des-i,.des-s,.des-ta{font-size:16px!important;padding:11px!important;min-height:46px;border-radius:12px!important}.des-i:focus,.des-ta:focus{outline:none;border-color:var(--hac)!important;box-shadow:0 0 0 3px var(--hbd2)}'
    + '.des-ch button,.des-tabs button,.des-x{min-height:44px;font-size:.88rem!important;transition:transform 120ms ease,background 120ms ease}.des-ch button:active,.des-bt:active,.des-mod:active,.des-x:active{transform:scale(.97)}'
    + '.des-bt{min-height:48px;transition:transform 120ms ease}.des-sec{padding:14px!important;border-radius:16px!important}.des-sec h4{font-size:.8rem!important}.des-dica{font-size:.84rem!important}.des-pc{font-size:.9rem!important;padding:7px 0!important}'
    + '.des-av{font-size:.88rem!important;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.des-fix{margin-left:auto;min-height:40px;padding:8px 12px;border-radius:10px;border:none;background:#fbbf24;color:var(--hsel-tx);font-weight:800;font-size:.85rem;cursor:pointer}'
    + '.des-dupla .des-bt{font-size:.88rem;padding:12px 6px}.des-dupla .des-bt.on{border-color:var(--hac)}.des-bt-add{border-style:dashed!important}.des-cli{padding:10px 12px!important}'
    + '.des-abas{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px;margin:10px 0 12px;padding:4px;border-radius:16px;background:var(--hs1);border:1px solid var(--hbd2)}.des-abas button{all:unset;box-sizing:border-box;min-height:58px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:800;font-size:.82rem;color:var(--ht2);cursor:pointer;transition:background .18s,color .18s,transform .12s}.des-abas button span{font-size:1.25rem;line-height:1}.des-abas button.on{background:var(--hsel-bg);color:var(--hsel-tx)}.des-abas button:active{transform:scale(.96)}.des-abac{animation:desGp .18s ease}'
    + '.des-fmt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}.des-fmt button{all:unset;box-sizing:border-box;padding:10px 6px;border-radius:14px;border:1.5px solid var(--hbd2);background:var(--hs2);display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;min-height:110px;text-align:center}.des-fmt button b{color:var(--ht);font-size:.82rem}.des-fmt button small{color:var(--ht3);font-size:.74rem;font-weight:600}.des-fmt button.on{border-color:var(--hac);background:var(--hsoft);box-shadow:0 0 0 2px var(--hbd2) inset}.des-fmt button.on small{color:var(--hac)}.des-rap button{min-width:64px;font-size:1rem!important}.des-big{min-height:52px!important;font-size:1rem!important}'
    + '.des-gps{margin-top:10px;display:flex;flex-direction:column;gap:8px}.des-gp{border:1px solid var(--hbd2);border-radius:14px;background:var(--hs1);overflow:hidden}.des-gp.ab{border-color:var(--hbd2)}.des-gph{all:unset;box-sizing:border-box;width:100%;min-height:52px;padding:10px 12px;display:flex;align-items:center;gap:10px;cursor:pointer}.des-gph:focus-visible{outline:2px solid var(--hac)}.des-gpi{font-size:1.15rem;width:26px;text-align:center}.des-gpt{font-weight:800;color:var(--ht);font-size:.92rem;white-space:nowrap}.des-gpr{flex:1;min-width:0;text-align:right;color:var(--hac);font-size:.8rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.des-gp.off .des-gpr{color:var(--ht3);font-weight:600}.des-gpc{color:var(--hac)}.des-gpb{padding:2px 12px 12px;animation:desGp .18s ease}@keyframes desGp{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}'
    + '.des-g:has(.des-nf),.des-g2:has(.des-nf){grid-template-columns:repeat(auto-fit,minmax(150px,1fr))!important}.des-nr{display:flex;align-items:stretch;gap:4px}.des-nr .des-i{text-align:center;min-width:48px;flex:1;font-weight:700}.des-nb{flex:none;width:44px;min-height:44px;border-radius:10px;border:1px solid var(--hbd2);background:var(--hs2);color:var(--hac);font-size:1.2rem;font-weight:800;cursor:pointer}.des-nb:active{transform:scale(.94)}'
    + '.des-mais summary{min-height:48px}.des-mod{min-height:44px}@media(prefers-reduced-motion:reduce){#hrDes *{transition:none!important}}'
    + '#hrDes{background:var(--hb)!important;color:var(--ht)!important}.des-top{border-bottom-color:var(--hbd)!important}.des-top b{color:var(--ht)!important}'
    + '.des-sec{border-radius:var(--cc)!important;background:var(--hs1)!important;border:1.5px solid var(--hbd)!important}.des-selpc{background:var(--hs1)!important;border-color:var(--hbd)!important}'
    + '.des-bt{background:var(--hpri-bg)!important;color:var(--hpri-tx)!important;border-radius:var(--ci)!important;min-height:52px!important;font-weight:800}.des-bt2{background:var(--hs2)!important;color:var(--ht)!important;border:1.5px solid var(--hbd2)!important;min-height:46px!important}.des-bar{background:var(--hbar)!important;border-top-color:var(--hbd)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}'
    + '.des-ch button{border-radius:999px!important;border:1.5px solid var(--hbd2)!important;background:var(--hs2)!important;color:var(--ht2)!important;min-height:46px!important}.des-ch button.on{background:var(--hsel-bg)!important;color:var(--hsel-tx)!important;border-color:var(--hsel-bg)!important}'
    + '.des-i,.des-ta,.des-s{border-radius:var(--ci)!important;background:var(--hs2)!important;color:var(--ht)!important;border:1.5px solid var(--hbd2)!important}.des-i:focus,.des-ta:focus{border-color:var(--hac)!important;box-shadow:0 0 0 3px var(--hsoft)!important}.des-nb{border-radius:var(--ci)!important;background:var(--hs2)!important;border:1.5px solid var(--hbd2)!important;color:var(--ht)!important;width:46px!important;min-height:46px!important}'
    + '.des-x{border-radius:var(--ci)!important;min-height:44px!important}.des-x.dup{border:1.5px solid var(--hbd2)!important;color:var(--ht)!important;background:var(--hs2)!important}.des-tabs button{border-radius:999px!important;border:1.5px solid var(--hbd2)!important;color:var(--ht2)!important}.des-tabs button.on{background:var(--hsel-bg)!important;color:var(--hsel-tx)!important;border-color:var(--hsel-bg)!important}'
    + '.des-l{color:var(--ht3)!important;font-weight:600}.des-dica{color:var(--ht3)!important}.des-pc-h b{color:var(--ht)!important}'
    + '.des-abas{position:relative;border-radius:var(--cc)!important;background:var(--hs2)!important;border:1.5px solid var(--hbd)!important;padding:5px!important;gap:6px!important}.des-abas button{position:relative;z-index:1;border-radius:var(--ci)!important;color:var(--ht2)!important;transition:color .22s}.des-abas button.on{background:transparent!important;color:var(--hsel-tx)!important}.des-abas button span{transition:transform .32s cubic-bezier(.3,1.5,.5,1)}.des-abas button.on span{transform:translateY(-2px) scale(1.12)}'
    + '.des-abas-m{position:absolute;z-index:0;top:5px;bottom:5px;left:calc(5px + var(--i) * ((100% - 10px - (var(--n) - 1) * 6px) / var(--n) + 6px));width:calc((100% - 10px - (var(--n) - 1) * 6px) / var(--n));border-radius:var(--ci);background:var(--hsel-bg);box-shadow:0 4px 14px rgba(0,0,0,.25);transition:left .34s cubic-bezier(.3,1.35,.5,1)}'
    + '.des-fmt button{border-radius:var(--ci)!important;background:var(--hs2)!important;border:1.5px solid var(--hbd2)!important}.des-fmt button b{color:var(--ht)!important}.des-fmt button small{color:var(--ht3)!important}.des-fmt button.on{background:var(--hsel-bg)!important;border-color:var(--hsel-bg)!important;box-shadow:none!important}.des-fmt button.on b,.des-fmt button.on small{color:var(--hsel-tx)!important}.des-fmt .lj{fill:var(--hac)}.des-fmt button.on .lj{fill:var(--hsel-tx);opacity:.85}.des-fmt .pd{stroke:var(--ht3)}.des-fmt button.on .pd{stroke:var(--hsel-tx)}'
    + '.des-aj{margin:10px 0 2px}.des-aj1{all:unset;box-sizing:border-box;width:100%;min-height:46px;padding:10px 14px;border-radius:var(--ci);background:var(--hsoft);border:1.5px solid var(--hbd2);display:flex;align-items:center;gap:8px;cursor:pointer;color:var(--ht);font-weight:700;font-size:.9rem}.des-aj1 small{color:var(--ht3);font-weight:600}.des-aj ul{margin:8px 0 0;padding:0 0 0 18px;color:var(--ht2);font-size:.86rem;line-height:1.5}.des-aj .bts{display:flex;gap:8px;margin-top:10px}.des-aj .bts button{flex:1;min-height:46px;border-radius:var(--ci);font-weight:800;font-size:.86rem;cursor:pointer;border:1.5px solid var(--hbd2);background:var(--hs2);color:var(--ht)}.des-aj .bts .pri{background:var(--hpri-bg);color:var(--hpri-tx);border-color:var(--hpri-bg)}.des-aq{min-width:44px!important}'
    + '.des-tour{position:fixed;left:50%;transform:translateX(-50%);width:min(440px,calc(100% - 20px));max-height:42vh;overflow:auto;z-index:9997;background:var(--hs1);color:var(--ht);border:1.5px solid var(--hbd2);border-radius:var(--cc);box-shadow:0 18px 50px rgba(0,0,0,.45);padding:14px 16px;animation:desTourIn .32s cubic-bezier(.3,1.3,.5,1)}.des-tour.cima{top:calc(70px + env(safe-area-inset-top))}.des-tour.baixo{bottom:calc(84px + env(safe-area-inset-bottom))}@keyframes desTourIn{from{opacity:0;transform:translate(-50%,10px) scale(.97)}to{opacity:1;transform:translate(-50%,0)}}'
    + '.des-tour .tp{display:flex;align-items:center;gap:8px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--ht3);font-weight:800}.des-tour .tp button{all:unset;cursor:pointer;width:36px;height:36px;border-radius:var(--ci);display:grid;place-items:center;color:var(--ht2);font-size:1.05rem}.des-tour .pg{height:4px;border-radius:99px;background:var(--hs2);margin:8px 0 10px;overflow:hidden}.des-tour .pg i{display:block;height:100%;background:var(--hac);border-radius:99px;transition:width .3s}.des-tour h5{margin:0 0 4px;font-size:1.02rem;color:var(--ht)}.des-tour p{margin:0;font-size:.92rem;line-height:1.45;color:var(--ht2)}.des-tour .nav{display:flex;gap:8px;margin-top:12px}.des-tour .nav button{flex:1;min-height:46px;border-radius:var(--ci);font-weight:800;cursor:pointer;border:1.5px solid var(--hbd2);background:var(--hs2);color:var(--ht)}.des-tour .nav .pri{background:var(--hpri-bg);color:var(--hpri-tx);border-color:var(--hpri-bg)}'
    + '.des-tour.min{max-height:none;width:auto;padding:8px 10px 8px 16px;border-radius:999px;display:flex;align-items:center;gap:10px;font-weight:800;font-size:.86rem}.des-tour.min button{min-height:40px;border-radius:999px;padding:0 14px;border:none;background:var(--hpri-bg);color:var(--hpri-tx);font-weight:800;cursor:pointer}'
    + '.des-alvo{outline:3px solid var(--hac)!important;outline-offset:3px;border-radius:var(--ci);animation:desAlvo 1.4s ease-in-out infinite}@keyframes desAlvo{0%,100%{outline-color:var(--hac)}50%{outline-color:transparent}}'
    + '[data-rmpc]{position:relative;overflow:hidden}[data-rmpc]::after{content:"";position:absolute;left:0;bottom:0;height:100%;width:0;background:rgba(220,60,60,.28);pointer-events:none}[data-rmpc].segura::after{width:100%;transition:width .9s linear}'
    + '.des-blk{margin-top:12px;padding:12px;border-radius:var(--ci);background:var(--hs2);border:1.5px solid var(--hbd)}.des-blk-t{display:flex;align-items:center;gap:8px;font-weight:800;color:var(--ht);margin-bottom:8px}.des-blk-t .ic{color:var(--hac)}.des-ok{display:flex;gap:8px;align-items:flex-start;margin-top:8px;padding:9px 12px;border-radius:var(--ci);background:rgba(76,175,120,.12);color:var(--ht);font-size:.86rem;line-height:1.35}.des-ok .ic{color:#4caf78;margin-top:1px}.des-out{margin-top:8px}.des-out summary{cursor:pointer;color:var(--ht3);font-size:.84rem;font-weight:700;min-height:40px;display:flex;align-items:center;list-style:none}.des-out summary::before{content:"+ ";margin-right:4px}.des-out[open] summary::before{content:"− "}'
    + '#desSalvo:empty{display:none}.ic{width:1.15em;height:1.15em;vertical-align:-.2em;flex:none}.des-abas .ic{width:24px;height:24px}.des-abas button span{display:grid;place-items:center}button .ic+*,button>.ic{margin-right:2px}.des-ch button,.des-bt,.des-x,.des-aj .bts button,.des-tour .nav button{display:inline-flex;align-items:center;justify-content:center;gap:7px}.des-fmt .ic{width:20px;height:20px}.des-pc-h>span .ic{width:22px;height:22px;color:var(--hac)}.des-aj1>span:first-child{color:var(--hac);display:grid}.des-av .ic{color:#d99a2b}'
    + '@media(prefers-reduced-motion:reduce){.des-abas-m,.des-tour,.des-alvo,.des-abas button span{transition:none!important;animation:none!important}}';
  var LOGO_HRM = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUEBAQEAwUEBAQGBQUGCA0ICAcHCBALDAkNExAUExIQEhIUFx0ZFBYcFhISGiMaHB4fISEhFBkkJyQgJh0gISD/2wBDAQUGBggHCA8ICA8gFRIVICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICD/wAARCAC0ALQDASIAAhEBAxEB/8QAHAAAAQUBAQEAAAAAAAAAAAAAAAMEBQYHAQII/8QAUhAAAgEDAQQGBQYJBwkJAQAAAQIDAAQRBQYSITEHEyJBUWEUMnGBkRYjQqGy0QgVVWJygpOxwUNSU2OSouEXMzVzdIOzwtIkJSY2N2SUo7Tw/8QAGQEAAgMBAAAAAAAAAAAAAAAAAgMAAQQF/8QAMhEAAgIBAgIHBwQDAQAAAAAAAAECEQMhMQQSEyJBUXGR8AUUMmGBodEjQlKxQ2LB4f/aAAwDAQACEQMRAD8A+PaKKuuhaTpF3o8M09ok05B3952HeccjUlJR1ZaVlLorTU0HZvAMmkYB7xI5/jS6bObLP6unr+0f76DpESjK65Ws/JXZs8tOX9o/31z5KbO/k5f2j/fU6REoyeprQ9ldo9pJAmh6Ld3wzgyRx/Nj2ucKPjWiWuzeg2tylxHpcLOhyBLmRc+asSD7xV4i2x2jihWGLURHEgwqJDGqr7AFwKRmy5a/RSv5v8IOCh++/oVLRvwedpLsI+s6vZaap4mOEG4kHwwv1mrWnQXsDpCKde2lui3I9bcw2qknyIJ5576b6lrWs6zEIb7VrwxfzIZmgB9vVkZqsnY7Z2Zy8undY54lnldifeWrndDxmTXJm5flFf8AdzR0mGPwwvxLedmfwfLDJn1HTpsndw+pyS4I8kPCuDS/wdCQPSdK4/8Au7j76qq7EbMnlpa/tH++lBsNsz+Sx+1f/qq/cJPfNPzJ7wv4LyLP/k46EtVBh03XoY5c7ubfV1Y5PLg+c0z1D8HTTp4TNoO1EyqRlRcwrKh/XQj91Q3yE2XPPSVP+8f76f6ds9p+kSiXSvSrFwc5t7uVPqDYNT3XiYa487+qsnS438UPIo+u9C23mihpYtOTVoF49ZYPvnHmhw3wBrPZ4J7ad7e5hkgmQ4aORSrL7QeIr6nXabaCONV/GbkKMbzqpPvJFV7aPUNP2ggEO0k9hebvqtKsYkX2MO0PjWrDPious/K/mm/x+BU1ifwWfOtFa4NntimkIi0x5xgY6pZmya9fJXZ52xDspdN5vIYx9b1t6WImmZDRWzWuxuzFzaRXH4nCdYu9umZzjyzmlxsLsx+Sl/av/wBVEppkoxKuVuHyF2Xx/opf2j/fWT7T2Vtp21OoWVpH1UEMgVEyTgboPf7atOyiHooooiBWhbL7ybPM6nBC5/vGs9rRdmR/4YY/mH7ZpWTYhKR3QziSIe1Dun7qUHVTSBYyd88gwwfiKZginunKH1CEe39xpFFKTPDi5jy0YLKBk9+PeK9xXTHBbIB7+Yptc3EMN7IDMEdTyB4/VSX4xuRfdSUR0why448VB5jj31QVk7FJvjIIPsp5GM03Fku8CrhGPeeH10vFBexbzNHvR72FJGQR7RUsg7jiJp5HbnwpG3njUAygx57zxHxqetUidQVIYeRzRIgxS3PhThbc+FTCW0fDOBSvoqDkR8aZRLIUW58KDBx5VatOj0uKQ/jK1mmU8uqkCke48/jXnVU0mVlbS7Se3H0hI4YHzHeKvlKsomuW4bSJI2GQ8kSEeIMiinaafawEiG1hjAP0IwP3V62i62GxiEdpJMDPGWZSAFw6njnxxXhrnVZF34tOtlRuIZ7veyP1VpWnMF2CjRkLk5x9VNJbqzgBMl1AhHHtSKP41GC0vLu4uppo7AsJSCXjeXGAOAyQMe6uzW19Y2ktz/2aRVjYtGlssXDB45GTmq5n3F1qc0+/sYdLtY2n3pFiXeVEZyDjPcDUvEUliSVDlHUMp5ZB4imlvMq6DGUfeVLbHA+Cf4UtATHp1uoOCIkH90UUW9mUxzucOVYLtuMbdasP60fYWt6DYUA+FYLtuc7dasf60fYWnRAK7RRRTCwrR9mQfko+P6I/bNZxWk7MrvbIsO8xN9s0rJsUz2EPeTUtokY/GsPDx/cajY4JC2ASPfU9o9tJFqNu78QWIHDyNIFp6kJc2kj6xc9XGzEkE7oJ7qSf0QagqtLKkoSPI6veX1R4HIq0z6ZKim6jjkTrl4tHIy7w5cRyNViWG2GpAtepHLuR5jdWz6o7wDQoNPUtbPIswREUgKDktjx8qdQSSK4IwhwTlCQabzoouFYXMaNujsvkePfil8pa2q398paFsiGKFwXum5EKRnCj6T93IZY4qpvlVsNaukSkJSWBri+FutrGcNPP2AD4ArxZvzQCfKu+n2zgtoumvOU7IlvHKA+xEwSP0mHsqrzXdxqFws92RvIN2OJRupCv81F7h9Z5kk1YtBHzUoYY7Qx8KUm5PUdSQ1fV9s1LlrsWiBsAW1uka49uCfrpNNqNoohvTavd45HfCSD61NXeBEKDIB4U3vNE068iZZIApbmydk/VRciIQdntleqQLuGzvk7yq9RJ8V7PxWrPp2qaZrDCOylZLkjPoswAkP6OODj9Hj5CqLq2yTbzSWdzusBybh9Y+6oGHT7qNkS73lkU8w+eI5EEValKOxTSe5tcl7ptvp8SXOkWt05nj3XkZhx3uB4HuqAv4LUzSS2kkVq7EsY85Q+0fx5+2oW3u21GWzstWlHpbXEfVXchx6Rx/wA2/dvnub6XJuOCZ/0HT7a+brZLeLeXDB3VSGHccngacp8+4txaIPTmhMlzDLwlNw7BBxDcuR7+VJa6WTSbxhE4HUv4D6JqU6zQRbTmbULJT18pAaZQcb5x31Xtc1Wx/FN1bR6rbXW/GVVRJl8nzHP30PMlGrLStkRczy28U6W8WAYMSKW4E7uMjwNKNqt2LderiiJVeA49wxx40XaBlvZI8yq0A7QxjiT50vcwMl0rLBjeOGBYcfCkRbDdDeDUdTmV+saNGBxhU8vM1km1bO+12pNI285kGTjH0RWxW0fGcuhHzhzjjisf2vGNsdT4Y+dH2RWrDdgSIKiiitQAVqmzNpPbbNpDcRmN3txIFPPdY7yn3gg++qLsroj7SbX6VoaA4vLhY3I+inNz7lBrdNrooodttYhhQJFGkaIo5KojUAfACsWXMulWHtpv+kHydRz+hXLa3UsMjvqfCKhscDB67/lNRdvgEVI7+9JaDPKX/lNUtzOibE8o2fsoo9Nkufm/WWRB3nxOazSSya614RwvH6RKFAgJO+CB7Md3POB31pFjKzaZbQxqXbAVVXiSc8AKzbW7mKK/ubDT54iZBuXdwH4zY/k18Ix3/wA8jJ4ACglKmNgrZd9F0j5U67PpugTaff6lFEJMXc5it8Dgd3AJmIzxxur+kKd3XQr0g31z6ff6jpDSsMb8l6Vwo4AABMKo7gMAVW9hMW/Sls6wBI9JVWA+kCrAj4V9a2CwLeQmKNmhchlVuIznGMUpyaZpUVR8ea3pWr7Ka5Jo15qEMlzCqmQW0/WohIzunIGGxjIx3irZsVbXeuzrZR3UEV1LJuxmRurD4AOMgc+JNUvWyz7Uau7sWZr2ckk5JPWtU7srKY9U0tlkCMNQjPmeK5xRtugFua9HsTtFC/VmbT3YcgJyff6tOI9kNflU5WzXHDJnIz8VrQmZ3nF2YxBDEpChuyW/wrJttNpdqtE2vubLSdUeG0WKKQIoVgC0YY8xnmaUpyHcqH8uwe0cqtgWXlu3BOf7tVnU+jfaR3jlt30+WVW4Ri6Cs3iO0APrqNt+kXbWIKlzrcguGyd0xKQR8KvGxnSBc6vqY0vVbeL02U/NXEa7m+e8MDwyfGo5SqyJKzPtf2b1W3soLLVdGuYn65S0bKO2ozkqc7rd3I1zT5VhcJrezb3sXAC+eKJ50A4AP2vnAB3+sPzuVfRhtPxgkkVxFG9nOvahmGQx8fI+Y41km0ekjQ9fm0/JeFlE0LnmUPDB8wQQfZTI1PXtAknEgrNYvRS9ns7b3cTyyGOeN4QrDfJxx4ggYGCAR4U21eDUrzS57WPQYrZZFxv9enZGRngF8qazW66dLLc2kJeGZs3Nv1jKswznPA9lueGHL2ZFSz6Vo9zax3VtD1sEy5Rmd8njggje4EHII8RTIp/C/X2FS70VrUraU3d4YbE2iYiDqrrg7znmAOPuqSvLfrLwRhcjOSfjXEtNEhvriRktlCbhQs+eIBJxk+OKXOo6cH7V7b7zN/SDFXFJXqU2QYjYK2O0WdifPtGsn6QNJudN2pNzNhodSiW7hcDgVPZI9oKkfCtjgET2KsxBMhwMd4LE/DjXjpX2bW96HNK1eGIdfo75JH9DIxVvcG3D8aXLP0M4J7Sdfb8jIw50/krPnKiiiumINp/B50YXe2Gpay6by2FsIoyRyklOPsq3xqW1nVI9Y2r1y+hGIjM8SeYjPV59+6alegtF0jos17XivaNxLJkcSVhhBHnzJrPtkpGl2dWV2Jd0d2J7yXJNcHF+pxmXI/21Ff8Afua8vVwxj36lgjY8PbincL5ubceD/wADUYr+Zp3atm7h/Trorc56JKW9ew2fknjbdnlPosBHNSRl3HmE4e1x4VnMttuX2Q8SDdUAFwD8KuWtyYfT7MHhBbLIw/PlO+f7vVj3VU7q3c35l7AUoOJdR49xNJWts0LTQuWw4A6VtmmPIXaZ+DV9ZbxivrZk4IZVyoHnxPlXyhsUGHSbs8yY3hdJj4GvqeGNkwC++8yhf0T3j66VPc0Q2PlDWdmdo22i1ORNntUZGvJiGFnKQQZGIIO7Ujs5oOtx6npssuiagiR30bMzWsgCjeXiTjhWtT9N2zFjqM1lcR6q3o8jRMOqBwykqQDvcRkc6VsumfZm7eKzsoNSWa6mCAvEACzEDj2uA4ircn3FKK7y63AmnmCwx7iByUVhxJHjnkKxzpaUNrZjkA65YYg5H0uwMe2tuKSuRdlmBTOUHAY7z51mm3mxWva/tFJqFhFbvbtFHgyThCN1ADkH2UpIen3mLWemmTDBe1nAOcVcdmrBrbXdPMRL3DXEeDz+kOFTWldHG0rRswjsmCnAIulIq47LbK2uk3Talqd4k13DkRxRg7kbY9YsRxPhyAq7LdVoXO6NxYhhARIGY5XjkZPMDvrOekqeNNW0jdVlK2r74YEHjIcZz7DV61HaTQdn96bVNQV5ymBCpDyuRyAA5e/ArFtd12baTVZ9QuAI2mwI4wciJV4Ko8cD48abijrYib7BGRsjFetHkEd3Jp2CUnzNCPCVRxH6yj4qtMFuV6lS53TyNISXLQFLyBh1lu6yoR4qcj91PltaEol1tuvv7xgioDuD1QT6v+NR1wwEkkVtCksvIsyjAqZuYmbVL2K2m6qJpA4Yc9wopAHuIpGeGGC2O6MBQfaaNdaNrYXsyG0q36uKCVwHJQHiOXDuq17LSRbT7ObW7J3PbENxJagHujmiDJ8G3vgKrah4tNhePgyIh+qmvRdqZXpq2vsFJ3Lq3ScDH0oyn8HNc72hjvhW1vGmjVw0qyq+3Q+dJYpIJpIJlKyxsUcHuYHB+sUVaekSwTTek7aOzRQqLeyOoB5B+2PtUV2Mc+eCmu1WZpLlbRtOzJ9A/BQvpyS3W2V443eBG/IyD4VnWyXDZlP9U/2jWiaWCfwRZ8DP/d8//wCg1nWyhxs0nH+Sf7Rrj8D8WZ/7s08TtDwJXewOAJPlTm3kXr4yN4MD3rjuqNa6t4/XnjX2sKXs7yCe6SKKTfbjyBxyroLcwDjaG7tE2rv4HnKtEyR7uOQWNQP3VXrm3d74TKoMRRcMWAzz8a5tyol2rurpY23ZhHJvHkd6JWH76RFtM4t5hGDH1CDeJA5DzpUV1UP7S/bDHHSds5kAj0uP9xr6oLqmrQv1ZO9heyPMV8rbC4fpN2djIODdJnHsNfUKiS3vlUOzvvoFLcRulh8O+k5NzRDY+P8AWwDtJqpxzvJ/+I1PtnIVbXdIbrEQrqEXrNjI3lzjxplrQxtJqv8Atk//ABGpvpyg7abMHdyRqEWP2iU9KxLdH2ZFDNIs4eUxbxIwO/iePl7qwfpJ6Rtc2Y26vNEtNTu4YYoYCIIY49xS0ascMwzxJzW7QXbwyzwXpVCrndK8QQTXyr054/yx6mRyNvan/wClaDh8cZumHnnKCtGq9E3SW+1SXWh6lK6ajbkzxMSN6ePvAwMZB+o1edpNnE2k2NutJgv3sb5wHhuI3ZN2UcgxHEqeTeXHuFfGmh6vfaFtBaavpspiurWYSIR345g+RGQfI19tbL7XaRtZstbbQWZCh0xNEfWhkA7SEeI/dV5sahLTYmLI5x1PlnS4L7TnvbHU4ZIL23uWjmjk9ZXXmD4/xqyQQzTxqRAfIt2cVrW3+y893px2j0e3im1SBN66j3MvcRAcxjmyD4qPECscTaOXA37ZGB71c0cZJqypJ2SMWnERbs7qeOcAZrzJp9oAcJknxNNPx/E3rW8i+wg0lNrdsIZHDMu6pY7wxwFGmgS7wabBPp1jckMJJLSEsQxBJEYX+FVraLU9E0WIi4upZJyOzDHJlj93tqI2k2xvLK3t9H08dVJBawRySHj2uqUkAe/v+FQWj7L3N/cematvu8h3uqcks3m5/hTccI8itCMk3zNIt+jXYv7NOsi3FdAyrnOARyzVY2HlSz/CZuoFDYmSeIYP9SG4/CtKs7GDT7LeO6gVeJxgAAVlWxV2mofhMi8iU7kjzkewQEfwpHGRXu2Rf6v+h2BvpI+JX+nWEwdL1+5YHr4IJMAYx82Bj6qKV6fv/Vmb/Y7f7NFHwLfu2PwX9F51+pLxNM6OMar+DdrGmxE9akd9Ad3tHJXfHDz3uVZpssFfZZEYZDQuCP1jV+/B11COfSdoNBmIKrLHcBT3q6lH+yvxqoadp8mjx3ulSgh7OSeA5GPVkYD6sVzuF6nE58b70/Mdm1xQl9BBLa3jPZhUe6n9n2bqLC47XhTBpHycDNLafKz3yBjXRS1MFnraiFZ7OwuQODRG0c+Dx+r/AHHT4VCeizt6PKIsoIVXeJAGRnxqekb0q21rTz2mRFvYh4NGO3j2xs/9kVASWtxK0EqxloxEBkngDk+NKSptDrtWXrZbam02P14azJoiapdRx7tvvzmMQk5BbgDk44Dw41cj093ct4sj7LxHirY9LPAA8h2f/wCxVCu9nHe20C5t7kOmpIFmLDAtWC75ye8dX28+ANIps/bW3SI+jTXiegW0uZbqdcL1QAJZgCOByBjPeONIc8bXrsHpTWwptNrVptDtJc6zaaSulelnrJYEl6xTIfWYcBjJ448c+NIaHtDZbLbSWOuXeiLq8lsHa3iebq1jkyuHPA72BnA8Tnup1Howe62hOorLBLpXbeCyhU7xMu4VUE8AM5HkKWm2LS+2huNFj1FhLDZ+kW5aMAySMEKQuueyxLAczg+2jhmxp1J6AShOtC4t+EVcmUSHZCLP+2HH2az/AG/25tdu57K8OzqabqFupie4jnL9fH9FWXA4qScHng48McsNh5bzQrG+a5YXd7eJax2igcFfe3WZu7JRu7kM1KW2zelyT3NhpFzMby3SSQSSwAJciPi4Rt4spwCRvDiB3U5ZcEHcXt4inHLJVIoEGm3MjkvH1SH6UnD6udX7YjWtW2KuZLvS5pGSfhNbyp81IB345g+dSsOzlklsJ45bgy/i5NQ62WIdWQ2Pm94HIbjw4caUl063h0aC+3L5vSLQ3AdYA0SNkruM2cjiOeO8UM+JhkVfQKOGUHZc4em2VRlNBRG3QoxdHdU+I7ORVN1++07aK/N/pmjW+lTSEtPHFdb6SMfpBcDdOc5xwPgKgtW0KHTrGOd/TC0sUcsNysINrPvAEqrg5yATzHEqeA4Unpeire6M2oyS6lIUuxbNFZ26zFQU3985I4DlSFOCXMmPak3TFns7qMdqBseIpFdPbUrqDTWUgXMqRuSOSZBY+5Qx91Q8upXdjAZkmJVTwwSu94U+0bbGSHT7/VbuFswhLWLOHy8uc+HKNH/tCntOrQq0TtlpAm1a41W5AkurmVpVXmIgxyAPEgYGfLhV10+zWFd9hlqoFn0g6bkM8cKnzDR/eKslttpps0QfqnAI4MrK6n35rWmloISV2I7da0bSwXTYD87P6+DxC/41T+hu3ebppvpxvBbezmduHDtbigHw5/VTfUbi51TUpr6Ug77ZAPcO6rr0IaT1eubV63OoVesitFbHIY334/2a53tGfJw2RvtVeY/hetmRk3THMt70v660bDETxwnjnJWNQfrB4UVWdpNUOsbWavq29vC8u5ZgfIscfViiuhw8Xjwwh3JL7A5HzTbLh0L66NF6T7KKVwsGpo1i+TwBbih/tgD31fduFRNv9bVFCb2GOPExqSawGCeW2uYrm3cxzROJEYfRYHIPxFbJqmvxbTatNr0I3ReQRyMv81+rUOPcwNZJ4K4pZl2xp+a9fQNzvFyfMighHEnNOrVAt1GwGCTTXJIyDTiAusiO4CqDnJrQkYx/piwLtFA83ZSR+pkP5rruN9TGqpc2V2lysLRszQL1TKT6rKSD9YqwEq7E9pgfPArutxveGPV4jvLORHcgcknx63scDeHnvDuoJqpX3jYO1Q+TVbh9FvbG3h3Yb2yt7UlmDGNo13GdcDmyllPkaeXt/cXVzqmp2NlNaz34ijaVgsyIqABl4qRliqnyxjzqHs3jit40mf5tSN9hzC54ke7NXa7g1WTa++t7W8uraxW3mktupUtbvbqmVQDO6Qy9/j51jyRhB6L1oaYuUlv61Ih9bv2n1HUIba6tb++s4IHu45AoWaNlbrhgD1twZXzPjSU98015d31np7WF3dGOZmilBSOZJVkZ1GMgFlBx3Z51adIlZdN0ERTXUt0umXLw2APzV4OscFDk8SAd7GMkLwIqN2fntdL6u41CeKCG+l9Dfrkcl4MYkK4U4O8yDJwOyfOkRlBKTUdvv6oa4ybSb9emIPrd2bi9u4bQW0s13BdwMhHV25iDBUxjiMN5fXQupLHcT3NlpEttdzxyIGM2/HEHGHKLugngSBk8M99OreZtAg1Sw1WB5rL06O2u0AJZF6t8SJ+cCA3mOHhT23tJtP12zs/SfSAmjXJSWJyVkQiVlYeRBU+VRyhG0o/+qvXmUlJ1bIkatdPax2cunTz6eLOG36nrfUkizuzJ2cA8SCMcR30g+orNp1vbNpt2z2dmbculziNhlmDMgXOMnlnuHGnthqGp/JbV2XUrxWgazWJllZeqG8wwuPVGAOXPFN9SudWbQtHuNCnvAXhdpDZ72815vtvb+7zb1cA8MchirSSdJVr3vuslurshoNSENhfWWmaddRDUIgksHpJlgXBBLpGFzvcOBJ4AnnXiz1O3ttJfTbi1vGzeC7EttciEghNzd4qe7NWDUr63ttX1qBbC+ewllt1uLnRn3ZLe5EeXUBeDIWLdnIGV4cqpO2k0mna5e6e16by4ZwXnK7rMCoPaHc3HBHiDRYuXI+WqvXcqVxV2QWr30d5eP6OgitkY9WgJIAz4nn4Z++vF+fRdlNLtc4e7nmvmH5oxFGf7kuPbTfT7T0+7SAzC3hAMk85HCGJcFnPsHId5IHfTPUtRGq6vNcQQmKDsQ20GcmOJV3Y09uAM+ZJrqwVtLuMk31fEV0+0a9uljBIQcXPgPvqzMyl0hhXCJ2QAOQprawDT7AR/yr8XI/dTuxjOTKR7KY3bMxKQrhACM+2tCnvoNjugPUdUgO7c36yFD3maY9WPgoz+rWfIzZBPAedR/SjtMJ9l9mNk7d8rbQm8ucH6bMwjX3Lk/rCufxmF5njh2c1vwSZs4aXJzS+RlHIYHdRRRXUACrxs3eRrpkUDBs7rDgM54mqPV52esQ+lW1xvlThuXtIoJbAyJxZAq8AEHieJr2okY5CHj9J6UgtkQ5A3m/nHnT9EHDJPvoAKPENqmA0jGQ+B5D3VKQOqBkkjWWGRdySJuAdfDyOeIPMEA0nZW8c10kck3VKxwSF3j7hkfvrssfV3DLDIXRTgMVxkeOO6o4pqmWtHoMb7TnswZ7dmnsicCUjtRk8lkHcfPke7wDaN5UhFus0wgBz1PWtuZ/Rzj6qnYppIpN9HKtjdPDIIPMEHgQfA0SWOn3PGMmxlP81S8R/V9ZfdkeQrNKDW+qHpp/IjFZ33MzS9g5T5xuwfzePZ91OAGZd2SaSQDlvyM2PZk8KcDRNRAzDCt2o+lbuH/u+sPhTaSOe3bdnikhP9YhX94qriwqaFcyMO1PM+cZ35GbOOWcmuIjx7vVySx7o3V3HK4HgMHl5cq8LKgxh1PsNd60E9pgB7alIljhYsWsj9dIoyB1auQG8yM8eVRkoePrGguJrdpBh+qkZN8eeCM++nnWqwIVw2e4HJrjadfzpvR2cpX+c67i/FsChdLcvV7FZHpVlKZLO6lgOMZikZDjwyCOFeYIZr6X0ZLcSnG8xYjdQd7MT6o8SanH0y3jO/eXQcj+StTvE+1yN0e7epC6maS29GgjW2tgc9THnDHxYnix8zy7sVaTewDaW5DalBY/i9tL06YpGzh55kGPSGX1Rg8QiniBwye0e4CL0nSVtrt55ZRIqY3BjHHxqcktVdRnBPspNLfcVgpPGtMOqqQiTb1Yl2p7gAEjjUxGgWMAge6kLS2C8TjPhT8Rdyn40aFoEwRjNZftNw2ovx+ePsitUWM44iss2pGNqtQH9YPsijQyJDUUUUQwK0nZlM7OWhxnIb7RrNq07ZcgbM2fDub7RoJbFMm04DupVT76TXiePKl1AzypYNHtcE5PKl1BJyDjypAEDgKVRscTyqFipG52j3V6i4tnNAIYYPGuIu63LGKslDpXyeQp2l1dRLiK7mVfAOcfDNMVbmcUqr5NC0nuWtB6LqdgC7hz+fGjfvFKNM5OVWJf8AcR/9NMlfjxpTfPjU6OHcXzS7xyLm6xhbh0/Qwv7sUzut+RSXZpD4ucn4mld/AyaSdsg1ajFbIptvdkRPADzyDUfNAynDAYqfZM8GFN54lKc6FosrjREcjXuKLJzjNP5bYnkKSSNkPEVEA0Cqo7qV3T7a9ooY+Br11R5jj7KYgaOIN3mKybarjtZqP+sH2RWugbq4PGsi2q/82aj/AKwfZFEtwokLRRRRhhWobLKrbL2XHBw32jWX1JW2uataWyW1tfSRRJ6qgDA458KFqyGsY3B62a9o/Hjisq+U2vYx+M5fgv3UfKfXvynL8F+6g5WVRrQ5/wAaUHHFZF8qNoPypL8F+6u/KraEctVl+C/dU5WSjY1O7wFdBIIJrK9I271rTb0T3K2+qxcmgvEyp9hUgg+ea13Z/pN6LdSCR63oD6LcHmzb80Of0lOR71rLnyyw6qDkvlX5sdCCl+5LxPAcd2K6G48Oftq2y7D7M7UQ+l7J7Y3NuG4gWc8dzGP1WG8PjVUv+iLpGt5D+LNtbS6XPATxmFvssKyw9p8NLSUuV9zQyXC5FqlYZJxk4pQNjnxqu3HR500wAGOeG544+au4eHn2gKQGwvTcW/zLDPebq3++tK4zh3/kj5oV0GT+LLfGQyEGuMMDOahrTo06Y3k+d16xtFyAWe4V+HjhUNWvTOiXabAm17pAnZRxZbK2UAePbcfXilT9pcLBazT8NQ1w2V9hDsT3mkypYcRVov8AUuirY+2NvqutDUbkc0ac3UxPsjwq/VWXbS9LekzB7fZPZOC0U8PS74l39ojDbo95PsqYeMed9THKu90l/ZJ4ORdaSLEUwedJtHxzwNZAdrtpCf8AS839lfurnys2j/K03wX7q6PKZ6NeKDu511WPInBrIPlZtGeerTfBfurnyr2h/KsvwX7qvlZVM2Psd9Y7tXj5Xajjl1g+yKPlXtF+VZfgv3VFXNzPeXUlzcymWaQ5ZzzJq0qLSEaKKKIsKKKKhAoooqECiiioQKKKKhD3FLLBMs0EjxSqch42KsPeONWnT+kTbvTY1Sz2s1JUXgFkm6wD3PmiilzxwnpOKfiEpOOzJiHp26RoC2/qdrcZ4fO2cfD2YApb/L90h/0+n/8Aw1oorlZOFwKXwLyRpjlnXxMYTdMfSPeoY22kkgGDxghjjJz5hc1WtU2k2h1hm/G2uX98DzWe4Zl+GcfVRRXRx8PihrCCXgkZ5Tk92RPIYHAeVFFFaAAoooqECiiioQKKKKhAoooqEP/Z'; // v605: logo da HR Mármores (app e folha)
  function icoP2D(z) { return '<img src="' + LOGO_HRM + '" width="' + z + '" height="' + z + '" alt="" style="border-radius:50%;flex:none;vertical-align:-0.25em;box-shadow:0 0 0 1.5px rgba(194,163,107,.55)">'; }
  function css() { if (document.getElementById('hrDesCss2')) return; var o = document.getElementById('hrDesCss'); if (o) o.remove(); var s = document.createElement('style'); s.id = 'hrDesCss2'; s.textContent = CSS; document.head.appendChild(s); }
  function campo(k, rot, v, n, ph) { return '<div><span class="des-l">' + rot + '</span><input class="des-i" data-f="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (n ? ' inputmode="decimal"' : '') + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></div>'; }
  function chips(k, v, ops) { return '<div class="des-ch">' + ops.map(function (o) { return '<button type="button" data-ch="' + k + '" data-v="' + esc(o[0]) + '" class="' + (String(v) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function lig(k, v, rot) { return '<button type="button" data-tg="' + k + '" class="' + (v ? 'on' : '') + '">' + (v ? '' + ic('check') + ' ' : '') + rot + '</button>'; }
  function painelPeca(pc, i) {
    var ab = st.aberta === i, t = TIPOS[pc.tipo] || {}, h = '<div class="des-sec" data-pc="' + i + '"><div class="des-pc-h" data-abrepc="' + i + '"><span style="font-size:1.1rem">' + icTipo(pc.tipo) + '</span><b>' + (i + 1) + '. ' + esc(nomePeca(pc)) + (num(pc.qtd) > 1 ? ' ×' + num(pc.qtd) : '') + '</b><span class="des-sub">' + (oblq(pc) ? f1(num(pc.A)) + (pc.tipo === 'L' ? ' + ' + f1(num(pc.B)) : '') + ' × ' + f1(num(pc.p)) : f1(num(pc.A)) + ' × ' + f1(num(pc.H))) + '</span><span style="color:var(--hac)">' + (ab ? '' + ic('chevD') + '' : '' + ic('chevR') + '') + '</span></div>';
    if (!ab) return h + '</div>';
    h += '<div class="des-g2">' + campo('nome', 'Nome na folha', pc.nome, false, nomePeca(pc)) + campo('qtd', 'Quantidade', pc.qtd, true) + '</div>';
    if (oblq(pc)) {
      if (pc.tipo === 'L') {
        h += '<span class="des-l" style="margin-top:8px">Perna do L</span>' + chips('perna', pc.perna, [['esq', '' + ic('pernaE') + ' Esquerda'], ['dir', '' + ic('pernaD') + ' Direita']]);
        h += '<div class="des-g">' + campo('A', 'Comprimento (fundo)', pc.A, true) + campo('B', 'Perna (sem a largura da pia)', pc.B, true) + campo('p', 'Largura', pc.p, true) + '</div>';
        h += '<div class="des-g2">' + campo('pB', 'Largura da perna', pc.pB, true) + '<div></div></div>';
        h += cantoLHtml(pc);
      } else h += '<div class="des-g2">' + campo('A', 'Comprimento', pc.A, true) + campo('p', 'Largura', pc.p, true) + '</div>';
      h += '<span class="des-l" style="margin-top:9px">Sainha</span>' + chips('saia', pc.saia, SAIAS) + (pc.saia !== 'nenhuma' && pc.saia !== 'slim' ? '<div class="des-g2">' + campo('saiaAlt', 'Altura da sainha (cm)', pc.saiaAlt, true) + '<div></div></div>' : '');
      if (pc.tipo !== 'prateleira') {
        h += '<span class="des-l" style="margin-top:9px">Frontões</span><div class="des-ch">' + lig('frF', pc.frF, 'Fundo') + lig('frE', pc.frE, 'Lado esquerdo') + lig('frD', pc.frD, 'Lado direito') + '</div>';
        if (pc.frF || pc.frE || pc.frD) h += '<div class="des-g2">' + campo('fr', 'Altura do frontão (cm)', pc.fr, true) + '<div></div></div>';
        var c = pc.cuba || {};
        h += '<span class="des-l" style="margin-top:9px">Cuba</span>' + chips('cuba.tipo', c.tipo, CUBAS);
        if (c.tipo !== 'nenhuma') {
          if (!/esculp|rampada/.test(c.tipo)) h += chips('cuba.inst', c.inst, [['embutida', 'Embutida'], ['sobrepor', 'De sobrepor'], ['flush', 'Flush']]);
          h += '<div class="des-g">' + campo('cuba.w', c.tipo === 'redonda' ? 'Diâmetro' : 'Comprimento', c.w, true) + (c.tipo === 'redonda' ? '<div></div>' : campo('cuba.h', 'Largura', c.h, true)) + campo('cuba.x', 'Centro a (cm)', c.x, true, pc.reb && pc.reb.on ? 'no rebaixo' : 'no meio') + '</div>';
          h += '<div class="des-g2"><div><span class="des-l">Medido do canto</span>' + chips('cuba.ref', c.ref, [['esq', 'Esquerdo'], ['dir', 'Direito']]) + '</div>' + campo('cuba.fy', 'Centro a da frente (cm)', c.fy, true, 'no meio') + '</div>';
        }
        var rb = pc.reb || {};
        h += '<div class="des-ch" style="margin-top:9px">' + lig('reb.on', rb.on, 'Rebaixo') + lig('cook.on', pc.cook && pc.cook.on, 'Cooktop') + '</div>' + rebHtml(pc);
        h += cookHtml(pc);
        h += '<span class="des-l" style="margin-top:9px">Pé estrutural</span>' + chips('pe', pc.pe, [['nenhum', 'Sem pé'], ['esq', 'No lado esquerdo'], ['dir', 'No lado direito']]);
        if (pc.pe !== 'nenhum') h += '<div class="des-g2">' + campo('peAlt', 'Altura do pé (cm)', pc.peAlt, true) + '<div></div></div>';
      }
      h += '<span class="des-l" style="margin-top:9px">Vista</span>' + chips('vista', +pc.vista || 0, [[0, 'Automática'], [1, 'Fundo p/ direita'], [-1, 'Fundo p/ esquerda']]);
    } else if (pc.tipo === 'nicho') h += '<div class="des-g">' + campo('A', 'Largura (dentro)', pc.A, true) + campo('H', 'Altura (dentro)', pc.H, true) + campo('prof', 'Profundidade', pc.prof, true) + '</div><div class="des-g2">' + campo('mold', 'Moldura 45° (cm, 0 = sem)', pc.mold || 0, true) + '<div></div></div><span class="des-l" style="margin-top:9px">Fundo</span>' + chips('fundo', num(pc.fundo, 0), [[0, 'Sem fundo'], [1, 'Com fundo (fecha o nicho)']]);
    else h += '<div class="des-g2">' + campo('A', 'Largura', pc.A, true) + campo('H', 'Altura', pc.H, true) + '</div>';
    h += '<div style="margin-top:8px"><span class="des-l">Observação desta peça (vai embaixo da folha)</span><input class="des-i" data-f="obs" value="' + esc(pc.obs || '') + '" placeholder="ex.: válvula oculta, nicho para papel"></div>';
    h += avisos(pc).map(function (a) { return '<div class="des-av">' + ic('alerta') + ' ' + esc(a) + '</div>'; }).join('');
    h += '<div style="display:flex;gap:6px;margin-top:9px"><button class="des-x" data-dup="' + i + '" style="border-color:var(--hbd2);color:var(--hac)">Duplicar</button><button class="des-x" data-rmpc="' + i + '">Remover peça</button></div>';
    return h + '</div>';
  }
  function entendiHtml() {
    var d = st.d, ps = d.pecas || [];
    if (!ps.length) return '<div class="des-dica">Escreva acima e o desenho aparece sozinho.</div>';
    return ps.map(function (pc, i) { return '<div class="des-ent">' + ic('check') + ' ' + esc(entendi(pc)) + '</div>' + avisos(pc).map(function (a) { return '<div class="des-av">' + ic('alerta') + ' ' + esc(a) + '</div>'; }).join(''); }).join('');
  }
  function cantoLHtml(pc) { // v578: qual parte do L vai até a parede, com desenhinho
    var h = '';
        var icL = function (m) { var dr = pc.perna !== 'esq', P = 'fill="#c9a84c" fill-opacity=".85" stroke="#1a1408" stroke-width="1.5"', W = 'stroke="#888" stroke-width="3"', s0 = '<svg width="54" height="44" viewBox="0 0 54 44" style="display:block;margin:0 auto 4px">' + '<line x1="2" y1="2" x2="52" y2="2" ' + W + '/>' + (dr ? '<line x1="52" y1="2" x2="52" y2="42" ' + W + '/>' : '<line x1="2" y1="2" x2="2" y2="42" ' + W + '/>');
          var fx0 = dr ? 4 : (m === 'principal' ? 4 : 18), fx1 = dr ? (m === 'principal' ? 50 : 36) : 50, px0 = dr ? 36 : 4, px1 = dr ? 50 : 18, py0 = m === 'principal' ? 18 : 4;
          if (m === 'inteira') return s0 + '<path d="' + (dr ? 'M4 4H50V42H36V18H4Z' : 'M4 4H50V18H18V42H4Z') + '" ' + P + '/></svg>';
          return s0 + '<rect x="' + fx0 + '" y="4" width="' + (fx1 - fx0) + '" height="14" ' + P + '/><rect x="' + px0 + '" y="' + py0 + '" width="' + (px1 - px0) + '" height="' + (42 - py0) + '" ' + P + '/></svg>'; };
    h += '<span class="des-l" style="margin-top:10px">Qual parte vai até a parede no canto?</span><div class="des-ch des-ch-ic">' + [['principal', 'O fundo vai até a parede'], ['perna', 'A perna vai até a parede'], ['inteira', 'Peça inteira (sem emenda)']].map(function (o) { return '<button type="button" data-ch="emenda" data-v="' + o[0] + '" class="' + (pc.emenda === o[0] ? 'on' : '') + '" style="flex:1;min-width:0;padding:8px 4px;font-size:.7rem;line-height:1.2">' + icL(o[0]) + o[1] + '</button>'; }).join('') + '</div>'
          + '<div class="des-dica">' + (pc.emenda === 'perna' ? 'O fundo termina encostado na perna: fundo ' + f1(num(pc.A) - num(pc.pB, num(pc.p))) + ' cm + perna ' + f1(num(pc.B) + num(pc.p)) + ' cm.' : pc.emenda === 'inteira' ? 'Sai numa peça só, recortada em L.' : 'A perna termina encostada no fundo: fundo ' + f1(num(pc.A)) + ' cm + perna ' + f1(num(pc.B)) + ' cm.') + '</div>';
    return h;
  }
  function cookHtml(pc) { // v606: cooktop com tamanhos prontos e posição pelo centro
    var ck = pc.cook || {}; if (!ck.on) return '';
    var naP = pc.tipo === 'L' && ck.lado === 'perna', h = '<div class="des-blk"><div class="des-blk-t">' + ic('quadro') + ' Cooktop</div>';
    if (pc.tipo === 'L') h += '<span class="des-l">Fica no</span>' + chips('cook.lado', naP ? 'perna' : 'fundo', [['fundo', 'Fundo'], ['perna', 'Perna do L']]);
    var tam = [[56, 49, '4 bocas'], [75, 49, '5 bocas'], [30, 49, '2 bocas']];
    h += '<span class="des-l" style="margin-top:10px">Tamanho</span><div class="des-ch">' + tam.map(function (t) { var on = Math.abs(num(ck.w) - t[0]) < 0.5 && Math.abs(num(ck.h) - t[1]) < 0.5; return '<button type="button" data-cooktam="' + t[0] + '|' + t[1] + '" class="' + (on ? 'on' : '') + '">' + t[2] + ' · ' + t[0] + '×' + t[1] + '</button>'; }).join('') + '</div>';
    h += '<div style="margin-top:6px">' + (naP ? campoN('cook.y', 'Centro (cm da ponta da perna)', ck.y, 'na ponta') : campoN('cook.x', 'Centro (cm do canto esquerdo)', ck.x, 'à esquerda')) + '</div>';
    h += '<details class="des-out"><summary>Outro tamanho</summary><div class="des-g2">' + campoN('cook.w', 'Comprimento', ck.w) + campoN('cook.h', 'Largura', ck.h) + '</div></details>';
    return h + '</div>';
  }
  // v593: painel da peça em grupos (Medidas · Acabamento · Frontão · Cuba · Rebaixo · Cooktop · Pé · Emenda), cada um com o resumo do que está escolhido
  function campoN(k, rot, v, ph) { return '<div class="des-nf"><span class="des-l">' + rot + '</span><div class="des-nr"><button type="button" class="des-nb" data-step="' + k + '|-1" aria-label="Diminuir">−</button><input class="des-i" data-f="' + k + '" value="' + esc(v == null ? '' : v) + '" inputmode="decimal"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '><button type="button" class="des-nb" data-step="' + k + '|1" aria-label="Aumentar">+</button></div></div>'; }
  function lPeca(pc) { var A = num(pc.A), B = num(pc.B), p = num(pc.p), pB = num(pc.pB, p); return pc.emenda === 'perna' ? { f: A - pB, p: B + p } : pc.emenda === 'inteira' ? { f: A, p: B + p } : { f: A, p: B }; } // medida de cada pedra como o cortador mede
  function grupo(id, ic, tit, res, corpo, on) { var ab = !!(st.gp && st.gp[id]); return '<div class="des-gp' + (ab ? ' ab' : '') + (on === false ? ' off' : '') + '"><button type="button" class="des-gph" data-gp="' + id + '"><span class="des-gpi">' + ic + '</span><span class="des-gpt">' + tit + '</span><span class="des-gpr">' + esc(res) + '</span><span class="des-gpc">' + (ab ? '' + ic('chevD') + '' : '' + ic('chevR') + '') + '</span></button>' + (ab ? '<div class="des-gpb">' + corpo + '</div>' : '') + '</div>'; }
  // v602: painel em ABAS (Medidas · Pia · Borda · Mais), formato do L em desenhos para tocar, uma largura só para tudo e valores prontos para tocar
  function rapidos(k, v, ops, suf) { return '<div class="des-ch des-rap">' + ops.map(function (o) { var on = Math.abs(num(v) - o) < 0.01; return '<button type="button" data-ch="' + k + '" data-v="' + o + '" class="' + (on ? 'on' : '') + '">' + String(o).replace('.', ',') + (suf || '') + '</button>'; }).join('') + '</div>'; }
  function icoFmt(dir, em) { var P = 'class="lj" stroke="rgba(0,0,0,.35)" stroke-width="1.2"', W = 'class="pd" stroke-width="3" stroke-linecap="round"', s0 = '<svg width="64" height="50" viewBox="0 0 64 50" aria-hidden="true"><line x1="3" y1="3" x2="61" y2="3" ' + W + '/>' + (dir ? '<line x1="61" y1="3" x2="61" y2="47" ' + W + '/>' : '<line x1="3" y1="3" x2="3" y2="47" ' + W + '/>');
    if (em === 'inteira') return s0 + '<path d="' + (dir ? 'M5 5H59V46H43V21H5Z' : 'M5 5H59V21H21V46H5Z') + '" ' + P + '/></svg>';
    var pr = em === 'perna'; return s0 + (dir ? '<rect x="5" y="5" width="' + (pr ? 37 : 54) + '" height="16" ' + P + '/><rect x="' + (pr ? 43 : 43) + '" y="' + (pr ? 5 : 22) + '" width="16" height="' + (pr ? 41 : 24) + '" ' + P + '/>' : '<rect x="' + (pr ? 22 : 5) + '" y="5" width="' + (pr ? 37 : 54) + '" height="16" ' + P + '/><rect x="5" y="' + (pr ? 5 : 22) + '" width="16" height="' + (pr ? 41 : 24) + '" ' + P + '/>') + '</svg>'; }
  function ajOk() { try { return localStorage.getItem('hr_des_ajuda') === 'ok'; } catch (e) { return false; } }
  function ajudaHtml() { if (ajOk() || st.tour) return ''; var ab = !!st.ajAb;
    return '<div class="des-aj"><button type="button" class="des-aj1" data-aj="abre"><span>' + ic('luz') + '</span><span style="flex:1">Configurar a peça · <small>como funciona</small></span><span>' + (ab ? '' + ic('chevD') + '' : '' + ic('chevR') + '') + '</span></button>' + (ab ? '<ul><li>Escolha a aba: Medidas, Pia, Borda ou Mais.</li><li>Toque nos valores prontos; digite só o que for diferente.</li><li>No desenho, toque num número para mudar a medida.</li><li>Tudo salva sozinho. Para mandar, use Enviar.</li></ul><div class="bts"><button type="button" class="pri" data-aj="tour">' + ic('play') + ' Me mostrar</button><button type="button" data-aj="ok">Entendi, não mostrar mais</button></div>' : '') + '</div>'; }
  var TOUR = [
    { s: '.des-abas', t: 'As 4 abas', d: 'Cada aba cuida de uma parte da peça: medidas, pia, borda e o resto.' },
    { s: '.des-fmt', a: 'med', t: 'Formato do L', d: 'Toque no desenho que fica igual ao da obra: lado da perna e qual pedra vai até a parede.' },
    { s: '[data-f="_Lf"]', a: 'med', t: 'Tamanho de cada pedra', d: 'Digite como na trena: a pedra da pia e a pedra da perna, sem somar a largura da outra.' },
    { s: '[data-f="A"]', a: 'med', t: 'Comprimento', d: 'O comprimento da pedra, como na trena. Use − e + para ajustar.' },
    { s: '.des-rap', a: 'med', t: 'Largura', d: 'Toque no valor pronto. Vale para todas as bancadas; perna diferente só se marcar.' },
    { s: '[data-f="cuba.x"]', a: 'pia', t: 'Posição da cuba', d: 'Escolha o canto da parede e digite a distância até o centro da cuba.' },
    { s: '.des-abac', a: 'borda', t: 'Sainha e frontão', d: 'Escolha a sainha e as paredes com frontão; as alturas já vêm prontas para tocar.' },
    { s: '#desCv', t: 'No desenho', d: 'Toque num número para mudar a medida. Arraste a cuba e o rebaixo com o dedo.' },
    { s: '[data-acao="enviar"]', t: 'Enviar', d: 'Gera o PDF A4, a imagem ou manda para a equipe no WhatsApp. Salva sozinho.' }
  ];
  function tourPassos() { return TOUR.filter(function (p) { if (p.a) { var pc = (st.d.pecas || [])[st.sel]; if (!pc) return false; if (p.a === 'pia' && (ehSoleira(pc) || pc.tipo === 'prateleira' || ambDe(pc) === 'balcao')) return false; if (p.s === '.des-fmt' || p.s === '[data-f="_Lf"]') return pc.tipo === 'L'; if (p.s === '[data-f="A"]') return pc.tipo !== 'L'; if (p.s === '[data-f="cuba.x"]') return pc.cuba && pc.cuba.tipo !== 'nenhuma'; } return true; }); }
  function tourFecha() { st.tour = null; var o = document.querySelector('.des-tour'); if (o) o.remove(); document.querySelectorAll('.des-alvo').forEach(function (x) { x.classList.remove('des-alvo'); }); atualizarPainel(); }
  function tourMostra() {
    var T = st.tour; if (!T) return; var P = tourPassos(), n = Math.max(0, Math.min(P.length - 1, T.n)), p = P[n]; T.n = n;
    if (p.a && st.aba !== p.a) { st.aba = p.a; atualizarPainel(); }
    document.querySelectorAll('.des-alvo').forEach(function (x) { x.classList.remove('des-alvo'); });
    var alvo = document.querySelector(p.s); if (alvo && alvo.closest('.des-nr')) alvo = alvo.closest('.des-nf') || alvo;
    if (alvo) { alvo.classList.add('des-alvo'); try { alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } catch (e) {} }
    var o = document.querySelector('.des-tour'); if (!o) { o = document.createElement('div'); o.className = 'des-tour'; o.setAttribute('role', 'dialog'); document.body.appendChild(o); }
    var r = alvo ? alvo.getBoundingClientRect() : null, embaixo = r && (r.top + r.bottom) / 2 > innerHeight * 0.5; o.className = 'des-tour ' + (embaixo ? 'cima' : 'baixo') + (T.min ? ' min' : '');
    if (T.min) { o.innerHTML = '<span>Apresentação · ' + (n + 1) + '/' + P.length + '</span><button type="button" data-tr="abre">Abrir</button><button type="button" data-tr="prox">' + (n === P.length - 1 ? 'Concluir' : 'Próximo') + '</button>'; return; }
    o.innerHTML = '<div class="tp"><span style="flex:1">Apresentação · ' + (n + 1) + '/' + P.length + '</span><button type="button" data-tr="min" aria-label="Minimizar">' + ic('chevD') + '</button><button type="button" data-tr="x" aria-label="Fechar">' + ic('x') + '</button></div><div class="pg"><i style="width:' + Math.round((n + 1) / P.length * 100) + '%"></i></div><h5>' + esc(p.t) + '</h5><p>' + esc(p.d) + '</p><div class="nav"><button type="button" data-tr="volta"' + (n ? '' : ' disabled style="opacity:.45"') + '>' + ic('arrowL') + ' Voltar</button><button type="button" class="pri" data-tr="prox">' + (n === P.length - 1 ? 'Concluir ' + ic('check') + '' : 'Próximo ' + ic('arrowR') + '') + '</button></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tr]'); if (!b || !st.tour) return; var a = b.getAttribute('data-tr'), P = tourPassos();
    if (a === 'x') return tourFecha(); if (a === 'min') { st.tour.min = true; return tourMostra(); } if (a === 'abre') { st.tour.min = false; return tourMostra(); }
    if (a === 'volta') { st.tour.n--; return tourMostra(); } if (a === 'prox') { if (st.tour.n >= P.length - 1) { try { localStorage.setItem('hr_des_ajuda', 'ok'); } catch (er) {} return tourFecha(); } st.tour.n++; return tourMostra(); } });
  document.addEventListener('keydown', function (e) { if (!st.tour || st.tour.min) return; if (e.key === 'ArrowRight') { st.tour.n++; tourMostra(); } else if (e.key === 'ArrowLeft') { st.tour.n--; tourMostra(); } else if (e.key === 'Escape') tourFecha(); });
  function barraPeca(pc, i) {
    var ps = st.d.pecas, t = TIPOS[pc.tipo] || {}, h = '<div class="des-sec des-selpc" data-pc="' + i + '">', L = pc.tipo === 'L', sol = ehSoleira(pc), ob = oblq(pc);
    if (ps.length > 1) h += '<div class="des-tabs">' + ps.map(function (q, j) { return '<button type="button" data-selpc="' + j + '" class="' + (j === i ? 'on' : '') + '">' + (j + 1) + '. ' + esc(nomePeca(q)) + '</button>'; }).join('') + '</div>';
    h += '<div class="des-pc-h" style="cursor:default"><span style="font-size:1.1rem">' + icTipo(pc.tipo) + '</span><b>' + esc(nomePeca(pc)) + '</b><button class="des-x dup" data-dup="' + i + '">' + ic('copy') + ' Duplicar</button><button class="des-x" data-rmpc="' + i + '" aria-label="Segure para apagar a peça" title="Segure para apagar">' + ic('trash') + '</button>' + (ajOk() ? '<button class="des-x dup des-aq" data-aj="volta" aria-label="Ajuda">?</button>' : '') + '</div>';
    if (!ob) { h += '<div class="des-g">' + campoN('A', 'Largura', pc.A) + campoN('H', 'Altura', pc.H) + (pc.tipo === 'nicho' ? campoN('prof', 'Profund.', pc.prof) : campoN('qtd', 'Qtd.', pc.qtd)) + '</div><div class="des-dica">' + ic('seta') + ' Toque num <b>número</b> do desenho para mudar a medida.</div>'; return h + '</div>'; }
    var am = ambDe(pc), temPia = !sol && pc.tipo !== 'prateleira' && am !== 'balcao', abas = [['med', '' + ic('ruler') + '', 'Medidas'], temPia ? ['pia', '' + ic('pia') + '', 'Pia'] : null, ['borda', '' + ic('borda') + '', 'Borda'], ['mais', '' + ic('ajustes') + '', 'Mais']].filter(Boolean), aba = st.aba || 'med'; if (!abas.some(function (a) { return a[0] === aba; })) aba = 'med';
    h += ajudaHtml();
    var iAba = Math.max(0, abas.map(function (a) { return a[0]; }).indexOf(aba));
    h += '<div class="des-abas" style="--n:' + abas.length + ';--i:' + iAba + '"><i class="des-abas-m" aria-hidden="true"></i>' + abas.map(function (a) { return '<button type="button" data-aba="' + a[0] + '" class="' + (a[0] === aba ? 'on' : '') + '"><span>' + a[1] + '</span>' + a[2] + '</button>'; }).join('') + '</div><div class="des-abac">';
    var c = pc.cuba || {}, tem = c.tipo && c.tipo !== 'nenhuma', larg = num(pc.p, 60), dif = L && !vazio(pc.pB) && Math.abs(num(pc.pB) - larg) > 0.01;
    if (aba === 'med') {
      if (L) {
        h += '<span class="des-l">Formato do L (toque no desenho igual ao da obra)</span><div class="des-fmt">' + [['dir', 'principal', 'Perna à direita', 'fundo inteiro'], ['dir', 'perna', 'Perna à direita', 'perna na parede'], ['esq', 'principal', 'Perna à esquerda', 'fundo inteiro'], ['esq', 'perna', 'Perna à esquerda', 'perna na parede']].map(function (o) { var on = (pc.perna === 'esq' ? 'esq' : 'dir') === o[0] && (pc.emenda || 'principal') === o[1]; return '<button type="button" data-fmt="' + o[0] + '|' + o[1] + '" class="' + (on ? 'on' : '') + '">' + icoFmt(o[0] === 'dir', o[1]) + '<b>' + o[2] + '</b><small>' + o[3] + '</small></button>'; }).join('') + '</div>';
        h += '<div class="des-ch"><button type="button" data-fmt="' + (pc.perna === 'esq' ? 'esq' : 'dir') + '|inteira" class="' + (pc.emenda === 'inteira' ? 'on' : '') + '">' + (pc.emenda === 'inteira' ? '' + ic('check') + ' ' : '') + 'Peça inteira, sem emenda no canto</button></div>';
        var lp = lPeca(pc); h += '<div class="des-g2">' + campoN('_Lf', pc.emenda === 'inteira' ? 'Fundo (por fora)' : 'Pedra do fundo', f1(lp.f).replace(',', '.')) + campoN('_Lp', pc.emenda === 'inteira' ? 'Perna (por fora)' : 'Pedra da perna', f1(lp.p).replace(',', '.')) + '</div>';
      } else h += campoN('A', 'Comprimento', pc.A);
      h += '<span class="des-l" style="margin-top:10px">Largura' + (L ? ' (das duas bancadas)' : '') + '</span>' + rapidos('p', larg, sol ? [10, 12, 15, 20] : pc.tipo === 'lavatorio' ? [40, 45, 50, 55] : [50, 55, 60, 65]) + '<div style="margin-top:6px">' + campoN('p', 'Outra largura', pc.p) + '</div>';
      if (L) { h += '<div class="des-ch"><button type="button" data-pbdif="1" class="' + (dif ? 'on' : '') + '">' + (dif ? '' + ic('check') + ' Perna com largura diferente' : 'A perna tem largura diferente?') + '</button></div>'; if (dif) h += campoN('pB', 'Largura da perna', pc.pB); }
      h += '<div class="des-dica">Por fora: ' + f1(num(pc.A)) + (L ? ' × ' + f1(num(pc.B) + larg) : ' × ' + f1(larg)) + ' cm · toque num número do desenho para mudar também.</div>';
    }
    if (aba === 'pia') {
      h += '<div class="des-ch"><button type="button" data-cubaon="1" class="des-big ' + (tem ? 'on' : '') + '">' + (tem ? '' + ic('check') + ' Tem cuba' : '' + ic('plus') + ' Pôr cuba') + '</button></div>';
      if (tem) {
        h += '<span class="des-l" style="margin-top:9px">Tipo</span>' + chips('cuba.tipo', c.tipo, am === 'banheiro' ? CUBAS.slice(1) : [['retangular', 'Inox retangular'], ['redonda', 'Inox redonda'], ['esculpida', 'Esculpida']]);
        if (!/esculp|rampada/.test(c.tipo)) h += chips('cuba.inst', c.inst, am === 'banheiro' ? [['embutida', 'De embutir'], ['sobrepor', 'De sobrepor']] : [['embutida', 'De embutir'], ['sobrepor', 'De sobrepor'], ['flush', 'Flush']]);
        h += '<span class="des-l" style="margin-top:10px">Centro da cuba a partir do canto da parede</span>' + chips('cuba.ref', c.ref === 'dir' ? 'dir' : 'esq', [['esq', '' + ic('cantoE') + ' Canto esquerdo'], ['dir', '' + ic('cantoD') + ' Canto direito']]) + '<div style="margin-top:6px">' + campoN('cuba.x', 'Distância até o centro (cm)', c.x, pc.reb && pc.reb.on ? 'no rebaixo' : 'no meio') + '</div>';
        h += '<span class="des-l" style="margin-top:10px">Tamanho da cuba</span><div class="des-g2">' + campoN('cuba.w', c.tipo === 'redonda' ? 'Diâmetro' : 'Comprimento', c.w) + (c.tipo === 'redonda' ? '<div></div>' : campoN('cuba.h', 'Largura', c.h)) + '</div>';
        h += '<span class="des-l" style="margin-top:9px">Furos de torneira</span>' + chips('torn', torneiras(pc), [[0, 'Nenhum'], [1, '1'], [2, '2'], [3, '3']]);
      }
      if (am === 'cozinha') { var rb = pc.reb || {}, ck = pc.cook || {};
        h += '<div class="des-ch" style="margin-top:12px">' + lig('reb.on', rb.on, rb.on ? 'Rebaixo (área molhada)' : '' + ic('plus') + ' Rebaixo') + lig('cook.on', ck.on, ck.on ? 'Cooktop' : '' + ic('plus') + ' Cooktop') + '</div>' + rebHtml(pc) + cookHtml(pc); }
    }
    if (aba === 'borda') {
      if (sol) { var la2 = ladosAcab(pc);
        h += '<span class="des-l">Acabamento da lateral</span>' + chips('acabTipo', pc.acabTipo || 'reto', ACABS) + '<span class="des-l" style="margin-top:8px">Quais laterais</span><div class="des-ch">' + [['fr', ehPeitoril(pc) ? 'Dentro' : 'Frente'], ['fd', ehPeitoril(pc) ? 'Fora' : 'Fundo'], ['esq', 'Cabeça esq.'], ['dir', 'Cabeça dir.']].map(function (o) { var on = la2.indexOf(o[0]) >= 0; return '<button type="button" data-acl="' + o[0] + '" class="' + (on ? 'on' : '') + '">' + (on ? '' + ic('check') + ' ' : '') + o[1] + '</button>'; }).join('') + '</div>';
        if (ehPeitoril(pc)) h += '<span class="des-l" style="margin-top:10px">Tipo de peitoril</span>' + chips('ret', pc.ret || 'nao', [['nao', 'Reto'], ['fundo', 'Com retenção'], ['frente', 'P/ portal de madeira']]) + '<span class="des-l" style="margin-top:10px">Pingadeira na frente</span>' + chips('saia', pc.saia, SAIAS);
      } else {
        var comS = pc.saia !== 'nenhuma' && pc.saia !== 'slim';
        h += '<span class="des-l">Sainha</span>' + chips('saia', pc.saia, SAIAS);
        if (comS) h += '<span class="des-l" style="margin-top:8px">Altura da sainha</span>' + rapidos('saiaAlt', pc.saiaAlt, [4, 6, 8, 10], ' cm') + '<span class="des-l" style="margin-top:8px">Em quais bordas</span><div class="des-ch">' + ['F', 'E', 'D'].map(function (l) { var on = ladoSaia(pc, l); return '<button type="button" data-lado="' + l + '" class="' + (on ? 'on' : '') + '">' + (on ? '' + ic('check') + ' ' : '') + { F: 'Frente', E: 'Esquerda', D: 'Direita' }[l] + '</button>'; }).join('') + '</div>';
        if (pc.tipo !== 'prateleira') { var frs = pc.frF || pc.frE || pc.frD;
          h += '<span class="des-l" style="margin-top:12px">Frontão (nas paredes)</span><div class="des-ch">' + lig('frF', pc.frF, 'Fundo') + lig('frE', pc.frE, 'Esquerda') + lig('frD', pc.frD, 'Direita') + '</div>';
          if (frs) h += '<span class="des-l" style="margin-top:8px">Altura do frontão</span>' + rapidos('fr', pc.fr, [7, 10, 15, 20], ' cm'); }
      }
    }
    if (aba === 'mais') {
      h += '<div class="des-g2">' + campoN('qtd', 'Quantidade', pc.qtd) + campoN('emX', 'Emenda (cm do canto esq.)', pc.emX, '0') + '</div>';
      if (!sol && pc.tipo !== 'prateleira') { h += '<span class="des-l" style="margin-top:10px">Pé estrutural</span>' + chips('pe', pc.pe, [['nenhum', 'Sem pé'], ['esq', 'Esquerdo'], ['dir', 'Direito']]); if (pc.pe !== 'nenhum') h += rapidos('peAlt', pc.peAlt, [85, 90, 100, 110], ' cm');
        if (!L) h += '<span class="des-l" style="margin-top:10px">Ambiente</span>' + chips('amb', am, [['cozinha', '' + ic('cozinha') + ' Cozinha'], ['balcao', 'Balcão / ilha'], ['banheiro', '' + ic('banheiro') + ' Banheiro']]); }
      h += '<span class="des-l" style="margin-top:10px">Folha</span><div class="des-ch">' + [['planta', '' + ic('planta') + ' Planta técnica'], ['3d', '' + ic('cubo') + ' 3D grande']].map(function (v) { var on = (st.d.vista || 'planta') === v[0]; return '<button type="button" data-vistaf="' + v[0] + '" class="' + (on ? 'on' : '') + '">' + v[1] + '</button>'; }).join('') + '</div>';
      h += '<span class="des-l" style="margin-top:10px">Observação desta peça</span><input class="des-i" data-f="obs" value="' + esc(pc.obs || '') + '" placeholder="ex.: válvula oculta">';
    }
    h += '</div>' + avisosHtml(pc);
    return h + '</div>';
  }
  function avisosHtml(pc) { return avisos(pc).map(function (a) { var chp = /tamanho da chapa/.test(a) && oblq(pc) && !(num(pc.emX) > 0); return '<div class="des-av">' + ic('alerta') + ' ' + esc(chp ? a.replace(/: coloque uma emenda.*$/, '.') : a) + (chp ? '<button type="button" class="des-fix" data-acao="emeio">' + ic('tesoura') + ' Pôr emenda no meio</button>' : '') + '</div>'; }).join(''); }
  // ═══ v583: AMBIENTE ESTILO PROMOB — 1) tamanho e piso  2) paredes (com régua, altura de cada parede; mureta de balcão)  3) módulos  ·  planta e 3D de girar ═══
  var AMB = { modo: '3d', sel: -1, selP: -1, yaw: -0.55, pit: 0.62, zoom: 1, ferr: null, tool: 'sel' };
  var ALT_BANC = 90, PISOS = { porcelanato: ['Porcelanato claro', [205, 200, 190], [190, 184, 172]], cimento: ['Cimento queimado', [128, 126, 122], [118, 116, 112]], madeira: ['Madeira', [150, 110, 72], [138, 100, 64]], escuro: ['Porcelanato escuro', [70, 68, 72], [62, 60, 64]] };
  function ambAlt(pc) { return num(pc.altT, ambDe(pc) === 'balcao' ? 110 : ambDe(pc) === 'banheiro' ? 85 : ALT_BANC); }
  function ambParedesPerim(a) { // as 4 paredes do cômodo (a face de dentro fica no limite da sala)
    var e = 15, hh = a.hPar || 260, W = a.W, D = a.D;
    return [{ id: 'pT', perim: 'T', x0: -e, y0: -e / 2, x1: W + e, y1: -e / 2, h: hh, e: e }, { id: 'pE', perim: 'E', x0: -e / 2, y0: 0, x1: -e / 2, y1: D, h: hh, e: e },
      { id: 'pD', perim: 'D', x0: W + e / 2, y0: 0, x1: W + e / 2, y1: D, h: hh, e: e }, { id: 'pB', perim: 'B', x0: -e, y0: D + e / 2, x1: W + e, y1: D + e / 2, h: hh, e: e }];
  }
  function ambDados(d) {
    var a = d.amb || (d.amb = { W: 0, D: 0, pos: {} }); a.pos = a.pos || {}; a.cotas = a.cotas || [];
    var ps = (d.pecas || []).filter(function (pc) { return oblq(pc) && pc.tipo !== 'prateleira'; });
    if (!(a.W > 0)) { var soma = 0, fundo = 0; ps.forEach(function (pc) { var g = geo(pc); soma += g.A; fundo = Math.max(fundo, g.Ymax); }); a.W = Math.max(300, Math.ceil((soma + 60) / 10) * 10); a.D = Math.max(280, Math.ceil((fundo + 180) / 10) * 10); }
    if (!a.piso) a.piso = 'porcelanato';
    if (!Array.isArray(a.paredes)) a.paredes = ambParedesPerim(a);
    a.paredes.forEach(function (w) { if (w.perim) { var n = ambParedesPerim(a).filter(function (q) { return q.perim === w.perim; })[0]; w.x0 = n.x0; w.y0 = n.y0; w.x1 = n.x1; w.y1 = n.y1; } }); // acompanha o tamanho da sala
    var x = 0, novos = []; ps.forEach(function (pc) { if (!pc.id) pc.id = uid(); if (!a.pos[pc.id]) { var g = geo(pc); a.pos[pc.id] = { x: Math.min(x, Math.max(0, a.W - g.A)), y: 0, r: 0 }; x += g.A + 10; novos.push(pc); } });
    // v607: a sala sempre cabe as peças (pedra nunca fica atravessando a parede); L no canto continua encostado nas duas paredes
    var mudou = false; ps.forEach(function (pc) { var ps0 = a.pos[pc.id], t = ambTam(pc, ps0.r || 0); if (ps0.x < 0) { ps0.x = 0; mudou = true; } if (ps0.y < 0) { ps0.y = 0; mudou = true; } var xr = ps0.x + t.w, yr = ps0.y + t.h;
      if (xr > a.W + 0.5) { a.W = Math.ceil(xr); mudou = true; } if (yr > a.D + 0.5) { a.D = Math.ceil(yr + 120); mudou = true; }
      if (!a.manual && pc.tipo === 'L' && (ps0.r || 0) % 4 === 0 && pc.perna !== 'esq' && ps0.x <= 1 && Math.abs(a.W - t.w) < 80 && Math.abs(a.W - t.w) > 0.5) { a.W = Math.ceil(t.w); mudou = true; } });
    if (mudou) a.paredes.forEach(function (w) { if (w.perim) { var n = ambParedesPerim(a).filter(function (q) { return q.perim === w.perim; })[0]; w.x0 = n.x0; w.y0 = n.y0; w.x1 = n.x1; w.y1 = n.y1; } });
    return { a: a, ps: ps, novos: novos };
  }
  function ambTam(pc, r) { var g = geo(pc); return r % 2 ? { w: g.Ymax, h: g.A } : { w: g.A, h: g.Ymax }; }
  function ambT(pc, ps0) { // local (x, y) da peça → sala (X, Y); r = 0: o fundo da peça fica em cima (na parede)
    var g = geo(pc), A = g.A, H = g.Ymax, r = ((ps0.r || 0) % 4 + 4) % 4;
    return function (x, y) { var u = x, v = H - y, p = r === 0 ? [u, v] : r === 1 ? [H - v, u] : r === 2 ? [A - u, H - v] : [v, A - u]; return [ps0.x + p[0], ps0.y + p[1]]; };
  }
  function ambTinv(pc, ps0, X, Y) { var g = geo(pc), A = g.A, H = g.Ymax, r = ((ps0.r || 0) % 4 + 4) % 4, a = X - ps0.x, b = Y - ps0.y, u, v;
    if (r === 0) { u = a; v = b; } else if (r === 1) { u = b; v = H - a; } else if (r === 2) { u = A - a; v = H - b; } else { u = A - b; v = a; }
    return [u, H - v];
  }
  function ambDentro(pc, x, y) { return geo(pc).boxes.some(function (b) { return b.g === 'slab' && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }); }
  function parCaixa(w) { var hz = Math.abs(w.y1 - w.y0) < 0.5, e2 = (w.e || 15) / 2; return hz ? { x0: Math.min(w.x0, w.x1), x1: Math.max(w.x0, w.x1), y0: w.y0 - e2, y1: w.y0 + e2, hz: true } : { x0: w.x0 - e2, x1: w.x0 + e2, y0: Math.min(w.y0, w.y1), y1: Math.max(w.y0, w.y1), hz: false }; }
  function parLen(w) { return Math.round(Math.hypot(w.x1 - w.x0, w.y1 - w.y0)); }
  // suportes por baixo: tubo de ferro (padrão) ou perfil U chumbado, nas pontas, dos lados da cuba/cooktop e no máximo a cada 60 cm
  function suportesPeca(pc) {
    var g = geo(pc), R = recortes(pc, g), out = [], MAXV = 60;
    var pos = function (a0, a1, furos) { var c = [a0 + 8, a1 - 8]; furos.forEach(function (f) { if (f[1] > a0 && f[0] < a1) { c.push(f[0] - 5, f[1] + 5); } }); c = c.filter(function (v) { return v >= a0 + 6 && v <= a1 - 6 && !furos.some(function (f) { return v > f[0] - 3 && v < f[1] + 3; }); }).sort(function (x, y) { return x - y; });
      var r = []; c.forEach(function (v) { if (!r.length || v - r[r.length - 1] > 12) r.push(v); }); for (var k = 0; k < r.length - 1; k++) { var gap = r[k + 1] - r[k]; if (gap > MAXV) { var n = Math.ceil(gap / MAXV); for (var j = 1; j < n; j++) r.splice(k + j, 0, r[k] + gap * j / n); k += n - 1; } } return r; };
    var m = g.main, pb = g.boxes.filter(function (b) { return b.k === 'perna'; })[0], dir = pc.perna !== 'esq';
    var mx0 = pc.tipo === 'L' ? (dir ? 0 : (pb ? pb.x1 : 0)) : 0, mx1 = pc.tipo === 'L' ? (dir ? (pb ? pb.x0 : g.A) : g.A) : g.A;
    pos(mx0, mx1, R.filter(function (r) { return r.t !== 'furo' && !r.perna && r.t !== 'reb'; }).map(function (r) { return [r.x0, r.x1]; })).forEach(function (x) { out.push({ ax: 'y', c: x, a0: m.y0 + 5, a1: g.Ymax }); });
    if (pb) { pos(pb.y0, m.y1, R.filter(function (r) { return r.perna; }).map(function (r) { return [r.y0, r.y1]; })).forEach(function (y) { out.push({ ax: 'x', c: y, a0: dir ? pb.x0 + 5 : 0, a1: dir ? g.A : pb.x1 - 5 }); }); }
    return out;
  }
  // frontão onde encosta numa parede (mais alta que o tampo), sainha no lado livre, nada onde encosta em outra pedra
  function ambLados(d, pc) {
    var a = d.amb, ps0 = a.pos[pc.id]; if (!ps0) return null; var g = geo(pc), T = ambT(pc, ps0), tol = 3, out = {}, alt = ambAlt(pc);
    var pars = a.paredes.filter(function (w) { return w.h > alt + 5; }).map(parCaixa), mur = a.paredes.filter(function (w) { return w.h <= alt + 5 && w.h >= alt - 5; }).map(parCaixa); // v584: mureta da mesma altura do tampo = emenda, sem frontão
    var outros = ambDados(d).ps.filter(function (o) { return o !== pc; }).map(function (o) { var p2 = a.pos[o.id], b2 = ambTam(o, p2.r || 0); return { x0: p2.x, x1: p2.x + b2.w, y0: p2.y, y1: p2.y + b2.h }; });
    var tipo = function (pA, pB) { var m = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2], dentro = function (b) { return m[0] >= b.x0 - tol && m[0] <= b.x1 + tol && m[1] >= b.y0 - tol && m[1] <= b.y1 + tol; };
      if (pars.some(dentro)) return 'parede'; return outros.some(dentro) || mur.some(dentro) ? 'peca' : 'livre'; };
    out.T = tipo(T(0, g.Ymax), T(g.A, g.Ymax)); out.E = tipo(T(0, g.yAt.e), T(0, g.Ymax)); out.D = tipo(T(g.A, g.yAt.d), T(g.A, g.Ymax));
    var m = g.main; out.F = pc.tipo === 'L' ? 'livre' : tipo(T(m.x0, m.y0), T(m.x1, m.y0));
    return out;
  }
  function ambAutoBordas(d, pc) {
    if (pc.bordaManual || !oblq(pc) || pc.tipo === 'prateleira') return; var l = ambLados(d, pc); if (!l) return;
    if (!(num(pc.fr) > 0)) pc.fr = 10;
    if (pc.pe === 'dir' && l.D === 'parede' && l.E === 'livre') pc.pe = 'esq'; else if (pc.pe === 'esq' && l.E === 'parede' && l.D === 'livre') pc.pe = 'dir'; // v583: pé no lado livre
    pc.frF = l.T === 'parede';
    ['E', 'D'].forEach(function (k) { var temPe = pc.pe === (k === 'E' ? 'esq' : 'dir'); pc['fr' + k] = l[k] === 'parede'; pc['b' + k] = l[k] === 'livre' && !temPe; });
    pc.bF = l.F !== 'parede'; if (pc.bF && (!pc.saia || pc.saia === 'nenhuma')) pc.saia = 'reta';
  }
  // módulos (como no Promob): cada um já vem com o jeito certo
  var AMB_MODS = [
    ['pia', 'Pia', '<rect x="4" y="16" width="52" height="20" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/><rect x="22" y="20" width="16" height="12" rx="2" fill="#9aa1a7"/>', function () { var p = novaPeca('bancada'); p.nome = 'Pia'; p.A = 180; p.cuba = Object.assign(p.cuba || {}, { tipo: 'retangular', inst: 'embutida', ref: 'esq', x: 90, w: 56, h: 34 }); return p; }],
    ['cook', 'Bancada com cooktop', '<rect x="4" y="16" width="52" height="20" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/><rect x="20" y="19" width="20" height="14" fill="#1b1b1e"/>', function () { var p = novaPeca('bancada'); p.nome = 'Bancada do cooktop'; p.A = 120; p.cuba = Object.assign(p.cuba || {}, { tipo: 'nenhuma' }); p.cook = { on: true, x: 60, w: 56, h: 49 }; p.amb = 'cozinha'; return p; }],
    ['L', 'Cozinha em L', '<path d="M4 12 H56 V48 H40 V28 H4 Z" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/>', function () { var m = MODS.filter(function (x) { return /em L \(perna direita\)/.test(x.n); })[0]; return m ? m.f() : novaPeca('L'); }],
    ['balcao', 'Balcão', '<rect x="4" y="18" width="52" height="14" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/>', function () { var p = novaPeca('bancada'); p.nome = 'Balcão'; p.A = 150; p.p = 40; p.amb = 'balcao'; p.altT = 110; p.cuba = Object.assign(p.cuba || {}, { tipo: 'nenhuma' }); return p; }],
    ['balcaoPQ', 'Balcão com pé quadrado', '<rect x="4" y="12" width="52" height="12" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/><rect x="48" y="24" width="8" height="22" fill="#d8d2c4" stroke="#8a7f6a" stroke-width="2"/>', function () { var p = novaPeca('bancada'); p.nome = 'Balcão'; p.A = 150; p.p = 40; p.amb = 'balcao'; p.altT = 110; p.cuba = Object.assign(p.cuba || {}, { tipo: 'nenhuma' }); p.pe = 'dir'; p.peAlt = 108; p.peTipo = 'quadrado'; return p; }],
    ['balcaoPO', 'Balcão com pé orgânico', '<rect x="4" y="12" width="52" height="12" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/><path d="M46 24 C 56 30, 42 38, 52 46 L 56 46 C 50 38, 60 30, 56 24 Z" fill="#d8d2c4" stroke="#8a7f6a" stroke-width="2"/>', function () { var p = novaPeca('bancada'); p.nome = 'Balcão'; p.A = 150; p.p = 40; p.amb = 'balcao'; p.altT = 110; p.cuba = Object.assign(p.cuba || {}, { tipo: 'nenhuma' }); p.pe = 'dir'; p.peAlt = 108; p.peTipo = 'organico'; return p; }],
    ['lav', 'Lavatório', '<rect x="10" y="18" width="40" height="18" fill="#e9e4da" stroke="#8a7f6a" stroke-width="2"/><ellipse cx="30" cy="27" rx="9" ry="6" fill="#cfd4d8"/>', function () { var m = MODS.filter(function (x) { return /Lavatório cuba de embutir/.test(x.n); })[0]; return m ? m.f() : novaPeca('lavatorio'); }]];
  var AMB_ACESS = [['cuba', 'Cuba inox', '<rect x="8" y="12" width="44" height="30" rx="6" fill="#cfd4d8" stroke="#6b7177" stroke-width="2"/><rect x="14" y="17" width="32" height="20" rx="4" fill="#9aa1a7"/>'],
    ['redonda', 'Cuba redonda', '<circle cx="30" cy="27" r="18" fill="#cfd4d8" stroke="#6b7177" stroke-width="2"/><circle cx="30" cy="27" r="12" fill="#9aa1a7"/>'],
    ['cooktop', 'Cooktop', '<rect x="6" y="10" width="48" height="34" rx="4" fill="#1b1b1e"/><circle cx="19" cy="21" r="6" fill="none" stroke="#777" stroke-width="2"/><circle cx="41" cy="21" r="6" fill="none" stroke="#777" stroke-width="2"/><circle cx="19" cy="34" r="5" fill="none" stroke="#777" stroke-width="2"/><circle cx="41" cy="34" r="5" fill="none" stroke="#777" stroke-width="2"/>'],
    ['torn', 'Torneira', '<rect x="27" y="30" width="6" height="14" fill="#9aa1a7"/><path d="M30 30 V14 Q30 8 38 8 H46 V13" fill="none" stroke="#cfd4d8" stroke-width="5" stroke-linecap="round"/>']];
  // v584: tela do ambiente no jeito do Promob — barra de cima, barra lateral (Módulos · Paredes · Sala e piso · Lista),
  // 3D no meio, propriedades à direita só do que está selecionado, barra de baixo com "Mostrar". Paredes num editor próprio com cotas automáticas.
  function telaAmbiente() {
    var d = st.d, primeira = !d.amb, D0 = ambDados(d); D0.novos.forEach(function (pc) { ambAutoBordas(d, pc); });
    AMB.mostrar = AMB.mostrar || { grade: true, cotas: true, sup: true, bordas: true, nomes: true };
    AMB.editPar = false; AMB.tool = 'sel'; AMB.medida = null; AMB.desenho = null; AMB.sel = -1; AMB.selP = -1; AMB.ferr = null; AMB.mosAberto = false;
    AMB.painel = (primeira || !D0.ps.length) ? 'sala' : null; if (AMB.modo !== 'planta') AMB.modo = '3d';
    var v = document.getElementById('ambTela'); if (v) v.remove();
    v = document.createElement('div'); v.id = 'ambTela';
    v.style.cssText = 'position:fixed;inset:0;z-index:99980;background:var(--hb);display:flex;flex-direction:column;font-family:Outfit,system-ui,sans-serif;color:var(--ht);touch-action:none;user-select:none;-webkit-user-select:none';
    v.innerHTML = '<div class="aTop" id="ambTop"></div>'
      + '<div style="flex:1;display:flex;min-height:0"><div class="aRail" id="ambRail"></div>'
      + '<div id="ambArea" style="flex:1;position:relative;min-width:0;overflow:hidden"><div id="ambCv" style="position:absolute;inset:0"></div><div id="ambTool"></div><div class="aPan" id="ambFly" style="display:none"></div><div class="aPan" id="ambProp" style="display:none"></div><div class="aMos" id="ambMos" style="display:none"></div></div></div>'
      + '<div class="aBot"><div id="ambSt" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div><button class="aBtn" data-am="mos" style="height:30px">' + ic('olho') + ' Mostrar ' + ic('chevD') + '</button></div>'
      + '<style>#ambTela button{font-family:inherit;cursor:pointer}'
      + '#ambTela .aTop{min-height:54px;display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--hs1);border-bottom:1px solid var(--hbd2);flex-wrap:wrap}'
      + '#ambTela .aBtn{height:40px;padding:0 13px;border-radius:10px;border:1px solid var(--hbd2);background:var(--hs1);color:var(--ht);font-weight:700;font-size:.88rem;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}'
      + '#ambTela .aBtn.pri{background:var(--hpri-bg);border-color:var(--hpri-bg);color:var(--hpri-tx)}'
      + '#ambTela .aSeg{display:flex;border:1px solid var(--hbd2);border-radius:10px;overflow:hidden;background:var(--hs1)}#ambTela .aSeg button{height:38px;padding:0 14px;border:none;background:none;font-weight:700;color:var(--ht3);font-size:.86rem;display:flex;align-items:center;gap:5px}#ambTela .aSeg button+button{border-left:1px solid var(--hbd2)}#ambTela .aSeg button.on{background:var(--hsel-bg);color:var(--hsel-tx)}'
      + '#ambTela .aRail{width:74px;background:var(--hs1);border-right:1px solid var(--hbd2);display:flex;flex-direction:column;gap:4px;padding:8px 6px;overflow:auto}'
      + '#ambTela .aRail button{border:none;background:none;border-radius:12px;padding:9px 2px;font-size:.68rem;font-weight:700;color:var(--ht3);display:flex;flex-direction:column;align-items:center;gap:3px;line-height:1.1}#ambTela .aRail .ic{font-size:1.4rem;line-height:1}#ambTela .aRail button.on{background:var(--hsel-bg);color:var(--hsel-tx)}'
      + '#ambTela .aPan{position:absolute;top:10px;bottom:10px;width:292px;background:var(--hs1);border:1px solid var(--hbd2);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);overflow:auto;z-index:3;padding:14px;box-sizing:border-box}#ambFly{left:10px}#ambProp{right:10px}'
      + '#ambTela .aH{font-size:1rem;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}#ambTela .aX{border:none;background:var(--hs2);border-radius:9px;width:34px;height:34px;font-size:1rem;color:var(--ht3);flex:0 0 auto}'
      + '#ambTela .aSub{font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;color:var(--ht3);font-weight:800;margin:16px 0 7px}#ambTela .aDica{font-size:.8rem;color:var(--ht3);line-height:1.45}'
      + '#ambTela .aF{display:flex;flex-direction:column;gap:3px;font-size:.74rem;color:var(--ht3);min-width:0}#ambTela .aF input{height:42px;border:1px solid var(--hbd2);border-radius:10px;padding:0 10px;font-size:1.02rem;color:var(--ht);background:var(--hs2);font-family:inherit;width:100%;box-sizing:border-box}#ambTela .aF input:focus{outline:2px solid var(--hac);background:var(--hs1)}'
      + '#ambTela .aG2{display:grid;grid-template-columns:1fr 1fr;gap:8px}#ambTela .aG3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}'
      + '#ambTela .aCard{border:1px solid var(--hbd2);border-radius:13px;background:var(--hs2);padding:8px 4px 7px;text-align:center;font-size:.74rem;font-weight:700;touch-action:none;line-height:1.2;color:var(--ht)}#ambTela .aCard svg{display:block;margin:0 auto 4px}#ambTela .aCard.on{border-color:var(--hac);background:var(--hsoft)}'
      + '#ambTela .aAct{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:16px}#ambTela .aAct button{border:1px solid var(--hbd2);background:var(--hs1);border-radius:11px;padding:8px 2px;font-size:.68rem;font-weight:700;color:var(--ht);display:flex;flex-direction:column;align-items:center;gap:3px}#ambTela .aAct .ic{font-size:1.2rem}#ambTela .aAct button.del{color:#c62828}'
      + '#ambTela .aOpt{display:flex;border:1px solid var(--hbd2);border-radius:10px;overflow:hidden;background:var(--hs1)}#ambTela .aOpt button{flex:1;height:36px;border:none;background:none;font-size:.78rem;font-weight:700;color:var(--ht3);padding:0 4px}#ambTela .aOpt button+button{border-left:1px solid var(--hbd2)}#ambTela .aOpt button.on{background:var(--hac);color:var(--hs1)}'
      + '#ambTela .aRow{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:8px;margin-top:7px;font-size:.8rem;font-weight:700}'
      + '#ambTela .aLi{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid var(--hs2);background:var(--hs1);border-radius:11px;padding:10px;margin-top:6px;font-size:.86rem;font-weight:700;color:var(--ht)}#ambTela .aLi small{display:block;font-weight:500;color:var(--ht3);font-size:.74rem}#ambTela .aLi.on{border-color:var(--hac);background:var(--hsoft)}'
      + '#ambTela .aBot{min-height:42px;display:flex;align-items:center;gap:10px;padding:4px 12px;background:var(--hs1);border-top:1px solid var(--hbd2);font-size:.82rem;color:var(--ht3)}'
      + '#ambTela .aMos{position:absolute;right:10px;bottom:10px;background:var(--hs1);border:1px solid var(--hbd2);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:6px;z-index:6;min-width:230px}#ambTela .aMos button{display:flex;align-items:center;gap:10px;width:100%;border:none;background:none;padding:11px 10px;font-size:.9rem;color:var(--ht);font-weight:600;border-radius:9px;text-align:left}#ambTela .aMos .ck{width:20px;height:20px;border-radius:6px;border:2px solid var(--ht3);display:inline-flex;align-items:center;justify-content:center;font-size:.8rem;color:var(--hs1)}#ambTela .aMos .ck.on{background:var(--hac);border-color:var(--hac)}'
      + '#ambTool{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:4;display:none}#ambTool .aSeg{box-shadow:0 6px 20px rgba(0,0,0,.2)}#ambTool .aSeg button{height:46px;padding:0 16px;font-size:.9rem}'
      + '@media (max-width:760px){#ambTela .aPan{width:auto;left:8px!important;right:8px!important;top:auto;bottom:8px;max-height:56%}#ambTela .aRail{width:62px}#ambTool{top:8px}#ambTool .aSeg button{padding:0 10px;font-size:.8rem}}</style>';
    document.body.appendChild(v);
    var cv = v.querySelector('#ambCv'), area = v.querySelector('#ambArea'), top = v.querySelector('#ambTop'), rail = v.querySelector('#ambRail'), fly = v.querySelector('#ambFly'), prop = v.querySelector('#ambProp'), stl = v.querySelector('#ambSt'), mos = v.querySelector('#ambMos'), tool = v.querySelector('#ambTool');
    function salvar() { guardar(d); }
    function estreito() { return (area.clientWidth || 800) < 760; }
    function svgW() { return cv.clientWidth || 800; } function svgH() { return cv.clientHeight || 600; }
    var esc0 = 1, ox = 0, oy = 0, VW = null;
    function fit() { var a = d.amb, mL = 70, mR = 70, mT = 70, mB = 60; if (!estreito()) { if (fly.style.display !== 'none') mL += 300; if (prop.style.display !== 'none') mR += 300; } if (AMB.editPar) mT += 50;
      var aw = Math.max(120, svgW() - mL - mR), ah = Math.max(120, svgH() - mT - mB); esc0 = Math.min(aw / a.W, ah / a.D) * AMB.zoom; ox = mL + (aw - a.W * esc0) / 2; oy = mT + (ah - a.D * esc0) / 2; }
    function P(X, Y) { return [ox + X * esc0, oy + Y * esc0]; }
    function pts(l) { return l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    function ln(p, q, cor, w, ex) { return '<line x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" stroke="' + cor + '" stroke-width="' + w + '"' + (ex || '') + '/>'; }
    // cota de arquiteto: linhas de chamada, traço com marcas e o número no meio
    function cota(p, q, off, t, cor) {
      var dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, A = [p[0] + nx * off, p[1] + ny * off], B = [q[0] + nx * off, q[1] + ny * off], c = cor || '#4b5563', k = 5, sg = off < 0 ? -1 : 1;
      var s = '<g style="pointer-events:none">' + ln([p[0] + nx * 3 * sg, p[1] + ny * 3 * sg], [A[0] + nx * 4 * sg, A[1] + ny * 4 * sg], c, 0.8, ' opacity=".55"') + ln([q[0] + nx * 3 * sg, q[1] + ny * 3 * sg], [B[0] + nx * 4 * sg, B[1] + ny * 4 * sg], c, 0.8, ' opacity=".55"') + ln(A, B, c, 1.1);
      [A, B].forEach(function (z) { s += ln([z[0] - (ux - nx) * k * 0.7, z[1] - (uy - ny) * k * 0.7], [z[0] + (ux - nx) * k * 0.7, z[1] + (uy - ny) * k * 0.7], c, 1.6); });
      var ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 91 || ang < -89) ang -= 180; if (ang < -180) ang += 360;
      var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      return s + '<text x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '" dy="-5" transform="rotate(' + ang.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ')" font-size="12.5" font-weight="800" fill="' + c + '" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">' + t + '</text></g>';
    }
    function descPeca(pc) { var g = geo(pc); return nomePeca(pc) + ' · ' + f1(g.A) + (pc.tipo === 'L' ? ' + ' + f1(num(pc.B)) : '') + ' × ' + f1(num(pc.p)) + ' cm · tampo a ' + ambAlt(pc) + ' cm'; }
    // ── PLANTA (de cima) ──
    function desenharPlanta() {
      var D1 = ambDados(d), a = D1.a, M = AMB.mostrar; fit();
      var pis = PISOS[a.piso] || PISOS.porcelanato, tint = pis[1].map(function (k) { return Math.round(k * 0.22 + 255 * 0.78); }), g50 = 50 * esc0, c0 = P(0, 0), c1 = P(a.W, a.D);
      var h = '<svg id="ambSvg" width="' + svgW() + '" height="' + svgH() + '" style="display:block;touch-action:none;background:radial-gradient(120% 90% at 50% 30%,#fbfaf7,#e7e3dc)"><defs><pattern id="ambGr" width="' + g50 + '" height="' + g50 + '" patternUnits="userSpaceOnUse" x="' + ox + '" y="' + oy + '"><rect width="' + g50 + '" height="' + g50 + '" fill="rgb(' + tint.join(',') + ')"/>' + (M.grade ? '<path d="M ' + g50 + ' 0 L 0 0 0 ' + g50 + '" fill="none" stroke="rgba(30,41,59,.10)" stroke-width="1"/>' : '') + '</pattern></defs>';
      h += '<rect x="' + c0[0] + '" y="' + c0[1] + '" width="' + (c1[0] - c0[0]) + '" height="' + (c1[1] - c0[1]) + '" fill="url(#ambGr)"/>';
      a.paredes.forEach(function (w, wi) { var b = parCaixa(w), q0 = P(b.x0, b.y0), q1 = P(b.x1, b.y1), sel = AMB.selP === wi, baixa = w.h < 200;
        h += '<rect data-amwl="' + wi + '" x="' + q0[0] + '" y="' + q0[1] + '" width="' + Math.max(3, q1[0] - q0[0]) + '" height="' + Math.max(3, q1[1] - q0[1]) + '" fill="' + (baixa ? '#9aa5b4' : '#3f4752') + '" stroke="' + (sel ? '#b8975a' : 'none') + '" stroke-width="4" style="cursor:pointer"/>'; });
      if (M.cotas || AMB.editPar) { var e0 = 15 * esc0;
        h += cota(P(0, 0), P(a.W, 0), -(e0 + 22), f1(a.W)) + cota(P(0, 0), P(0, a.D), e0 + 22, f1(a.D));
        a.paredes.forEach(function (w) { if (w.perim) return; var b = parCaixa(w), p0, p1, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
          if (b.hz) { p0 = P(b.x0, b.y0); p1 = P(b.x1, b.y0); var fora = my > a.D / 2; if (fora) { p0 = P(b.x0, b.y1); p1 = P(b.x1, b.y1); } h += cota(p0, p1, fora ? 18 : -18, f1(parLen(w)) + (w.h < 200 ? '  ·  h ' + w.h : '')); }
          else { p0 = P(b.x0, b.y0); p1 = P(b.x0, b.y1); var dir = mx > a.W / 2; if (dir) { p0 = P(b.x1, b.y0); p1 = P(b.x1, b.y1); } h += cota(p0, p1, dir ? -18 : 18, f1(parLen(w)) + (w.h < 200 ? '  ·  h ' + w.h : '')); } }); }
      var pe = ''; // pedras
      D1.ps.forEach(function (pc) {
        var i = d.pecas.indexOf(pc), ps0 = a.pos[pc.id], T = ambT(pc, ps0), g = geo(pc), sel = AMB.sel === i;
        pe += '<g data-ampc="' + i + '" style="cursor:move">';
        g.boxes.forEach(function (b) { if (b.g !== 'slab' && b.g !== 'fr') return; var q = [T(b.x0, b.y0), T(b.x1, b.y0), T(b.x1, b.y1), T(b.x0, b.y1)].map(function (p) { return P(p[0], p[1]); });
          pe += '<polygon points="' + pts(q) + '" fill="' + (b.g === 'fr' ? '#ddd3c1' : '#f6f1e8') + '" stroke="' + (sel ? '#b8975a' : '#7d715c') + '" stroke-width="' + (sel ? 2.6 : 1.3) + '" stroke-linejoin="round"/>'; });
        g.boxes.forEach(function (b) { if (b.g !== 'pe') return; var q = [T(b.x0, b.y0), T(b.x1, b.y0), T(b.x1, b.y1), T(b.x0, b.y1)].map(function (p) { return P(p[0], p[1]); }); pe += '<polygon points="' + pts(q) + '" fill="#e4dccd" stroke="#6b604c" stroke-width="1.6"/>'; });
        recortes(pc, g).forEach(function (r) { if (r.t === 'furo') { var c = P.apply(null, T(r.cx, r.cy)); pe += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + Math.max(2.5, 2 * esc0) + '" fill="#6b7280"/>'; return; }
          var q = [T(r.x0, r.y0), T(r.x1, r.y0), T(r.x1, r.y1), T(r.x0, r.y1)].map(function (p) { return P(p[0], p[1]); });
          if (r.t === 'cuba' && (r.f === 'redonda' || r.f === 'oval')) { var cc = P.apply(null, T(r.cx, r.cy)); pe += '<ellipse cx="' + cc[0] + '" cy="' + cc[1] + '" rx="' + ((r.x1 - r.x0) / 2 * esc0) + '" ry="' + ((r.y1 - r.y0) / 2 * esc0) + '" fill="#c3c9cf" stroke="#6b7177"/>'; }
          else pe += '<polygon points="' + pts(q) + '" fill="' + (r.t === 'cook' ? '#1f2024' : r.t === 'reb' ? 'rgba(120,110,90,.12)' : '#c3c9cf') + '" stroke="' + (r.t === 'reb' ? '#8a7f6a' : '#5b6168') + '" stroke-dasharray="' + (r.t === 'reb' ? '5 4' : '') + '"/>'; });
        if (M.sup) suportesPeca(pc).forEach(function (sp) { var p0 = sp.ax === 'y' ? T(sp.c, sp.a0) : T(sp.a0, sp.c), p1 = sp.ax === 'y' ? T(sp.c, sp.a1) : T(sp.a1, sp.c); pe += ln(P.apply(null, p0), P.apply(null, p1), '#7b8794', a.sup === 'perfil' ? 3.5 : 2.5, ' stroke-dasharray="5 4" opacity=".75" style="pointer-events:none"'); });
        var ld = function (k, pA, pB) { var fr = k === 'T' ? pc.frF : k === 'F' ? false : pc['fr' + k], sa = k === 'T' ? false : ladoSaia(pc, k) && pc.saia !== 'nenhuma', q1 = P.apply(null, pA), q2 = P.apply(null, pB), dx = q2[0] - q1[0], dy = q2[1] - q1[1], L0 = Math.hypot(dx, dy) || 1, nx = -dy / L0 * 9, ny = dx / L0 * 9;
          if (M.bordas && fr) pe += ln(q1, q2, '#c07a12', 6, ' stroke-linecap="round" style="pointer-events:none"');
          if (M.bordas && sa) pe += ln(q1, q2, '#e8590c', 4, ' stroke-dasharray="8 5" style="pointer-events:none"');
          pe += '<polygon data-amed="' + i + '|' + k + '" points="' + pts([[q1[0] - nx, q1[1] - ny], [q2[0] - nx, q2[1] - ny], [q2[0] + nx, q2[1] + ny], [q1[0] + nx, q1[1] + ny]]) + '" fill="#fff" fill-opacity=".001"/>'; };
        var m0 = g.main; ld('T', T(0, g.Ymax), T(g.A, g.Ymax)); ld('E', T(0, g.yAt.e), T(0, g.Ymax)); ld('D', T(g.A, g.yAt.d), T(g.A, g.Ymax));
        if (pc.tipo !== 'L') ld('F', T(m0.x0, m0.y0), T(m0.x1, m0.y0)); else { var pbL = g.boxes.filter(function (b) { return b.k === 'perna'; })[0]; if (pbL) { var dirL = pc.perna !== 'esq'; ld('F', T(dirL ? m0.x0 : m0.x1, m0.y0), T(dirL ? pbL.x0 : pbL.x1, m0.y0)); ld('F', T(pbL.x0, 0), T(pbL.x1, 0)); } }
        var bb = ambTam(pc, ps0.r || 0), cc3 = P(ps0.x + bb.w / 2, ps0.y + bb.h / 2);
        if (M.nomes) pe += '<text x="' + cc3[0] + '" y="' + (cc3[1] + 4) + '" font-size="12" font-weight="700" fill="#4a4234" text-anchor="middle" paint-order="stroke" stroke="#f6f1e8" stroke-width="3" style="pointer-events:none">' + esc(nomePeca(pc)) + '</text>';
        pe += '</g>';
        if (sel && !AMB.editPar) { var x0 = ps0.x, x1 = ps0.x + bb.w, yy = ps0.y + bb.h; if (x0 > 2) pe += cota(P(0, yy), P(x0, yy), 16, f1(x0), '#b8975a'); if (a.W - x1 > 2) pe += cota(P(x1, yy), P(a.W, yy), 16, f1(a.W - x1), '#b8975a'); if (ps0.y > 2) pe += cota(P(x1, 0), P(x1, ps0.y), -16, f1(ps0.y), '#b8975a'); }
      });
      h += AMB.editPar ? '<g opacity=".32" style="pointer-events:none">' + pe + '</g>' : pe;
      if (AMB.desenho) { var dw = AMB.desenho, q0 = P(dw.x0, dw.y0), q1 = P(dw.x1, dw.y1), L = Math.hypot(dw.x1 - dw.x0, dw.y1 - dw.y0);
        h += dw.t === 'medir' ? ln(q0, q1, '#b8975a', 2) : ln(q0, q1, '#b8975a', Math.max(5, 15 * esc0), ' stroke-opacity=".55"'); if (L > 1) h += cota(q0, q1, dw.t === 'medir' ? -10 : -(Math.max(5, 15 * esc0) / 2 + 16), f1(L) + ' cm', '#b8975a'); }
      if (AMB.medida) { var md = AMB.medida, m1 = P(md.x0, md.y0), m2 = P(md.x1, md.y1); h += ln(m1, m2, '#b8975a', 2, ' stroke-dasharray="6 4"') + '<circle cx="' + m1[0] + '" cy="' + m1[1] + '" r="4" fill="#b8975a"/><circle cx="' + m2[0] + '" cy="' + m2[1] + '" r="4" fill="#b8975a"/>' + cota(m1, m2, -10, f1(Math.hypot(md.x1 - md.x0, md.y1 - md.y0)) + ' cm', '#b8975a'); }
      h += '</svg>'; cv.innerHTML = h;
    }
    // ── 3D de girar ──
    function desenhar3d() {
      var D1 = ambDados(d), a = D1.a, M = AMB.mostrar, W = svgW(), H = svgH(), cy = Math.cos(AMB.yaw), sy = Math.sin(AMB.yaw), cp = Math.cos(AMB.pit), sp = Math.sin(AMB.pit), cxR = a.W / 2, cyR = a.D / 2;
      var pr = function (X, Y, Z) { var x = X - cxR, y = Y - cyR, xr = cy * x - sy * y, yr = sy * x + cy * y; return [xr, yr * sp - Z * cp, yr * cp + Z * sp]; };
      var faces = [], face = function (q3, n, cor, b, topo) { var nx = cy * n[0] - sy * n[1], ny = sy * n[0] + cy * n[1], vis = ny * cp + n[2] * sp; if (vis <= 0.001) return; var q = q3.map(function (p) { return pr(p[0], p[1], p[2]); }); faces.push({ q: q, z: q.reduce(function (t, p) { return t + p[2]; }, 0) / q.length + (b.prio || 0), cor: cor, l: 0.74 + 0.26 * vis, b: b, top: topo }); };
      var caixa3 = function (b, cor) { var X0 = b.x0, X1 = b.x1, Y0 = b.y0, Y1 = b.y1, Z0 = b.z0, Z1 = b.z1;
        face([[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 0, 1], cor, b, true); face([[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0]], [0, 0, -1], cor, b);
        face([[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], [0, -1, 0], cor, b); face([[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 1, 0], cor, b);
        face([[X0, Y0, Z0], [X0, Y1, Z0], [X0, Y1, Z1], [X0, Y0, Z1]], [-1, 0, 0], cor, b); face([[X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X1, Y0, Z1]], [1, 0, 0], cor, b); };
      var pis = PISOS[a.piso] || PISOS.porcelanato;
      caixa3({ x0: 0, x1: a.W, y0: 0, y1: a.D, z0: -2, z1: 0, prio: -2e5, piso: 1 }, pis[1]);
      a.paredes.forEach(function (w, wi) { var b = parCaixa(w), mx = (b.x0 + b.x1) / 2 - cxR, my = (b.y0 + b.y1) / 2 - cyR, pos = sy * mx + cy * my; // parede alta do lado de quem olha some (como no Promob)
        if (w.perim && pos > 0 && w.h > 150) return; caixa3({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: 0, z1: w.h, prio: w.perim ? -1e5 : 0, wl: wi }, w.h < 200 ? [222, 218, 210] : [241, 238, 232]); });
      var hx = function (c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }, TM = tomDe(d.material), corPedra = hx(TM.top), corFr = hx(TM.front), MDF = [232, 228, 220], MDFp = [222, 217, 207], PUX = [160, 164, 170], CROMO = [196, 200, 206];
      if (M.arm == null || M.armV !== 2) { M.arm = false; M.armV = 2; } if (M.med == null || M.medV !== 2) { M.med = false; M.medV = 2; }
      var rotulos = [];
      D1.ps.forEach(function (pc) {
        var ps0 = a.pos[pc.id], T = ambT(pc, ps0), g = geo(pc), i = d.pecas.indexOf(pc), alt = ambAlt(pc), zb = alt - g.T, sup = a.sup === 'perfil' ? { w: 5, h: 4, cor: [120, 124, 130] } : { w: 3, h: 3, cor: [70, 72, 78] };
        var naMureta = a.paredes.some(function (w) { if (w.h >= alt - 1) return false; var b = parCaixa(w), pA = T(0, g.Ymax / 2), pB = T(g.A, g.Ymax / 2); return Math.max(pA[0], pB[0]) > b.x0 && Math.min(pA[0], pB[0]) < b.x1 && Math.max(pA[1], pB[1]) > b.y0 && Math.min(pA[1], pB[1]) < b.y1; });
        if (!naMureta && M.sup) suportesPeca(pc).forEach(function (s) { var q0, q1; if (s.ax === 'y') { q0 = T(s.c - sup.w / 2, s.a0); q1 = T(s.c + sup.w / 2, s.a1); } else { q0 = T(s.a0, s.c - sup.w / 2); q1 = T(s.a1, s.c + sup.w / 2); }
          caixa3({ x0: Math.min(q0[0], q1[0]), x1: Math.max(q0[0], q1[0]), y0: Math.min(q0[1], q1[1]), y1: Math.max(q0[1], q1[1]), z0: zb - sup.h, z1: zb - 0.2, i: i, prio: -400 }, sup.cor); });
        var semArm = naMureta || pc.pe !== 'nenhum' || ambDe(pc) === 'balcao' || !M.arm;
        if (!semArm) g.boxes.forEach(function (b) { if (b.g !== 'slab' || b.k === 'rebF' || b.k === 'tE' || b.k === 'tD' || b.k === 'rebN') return; // v607: armário embaixo (caixa recuada, portas e puxadores, rodapé)
          var perna = b.k === 'perna', dirL = pc.perna !== 'esq', fr = perna ? (dirL ? 'x0' : 'x1') : 'y0', X0 = b.x0, X1 = b.x1, Y0 = b.y0, Y1 = b.y1;
          if (pc.tipo === 'L' && b.k === 'main' && pc.emenda !== 'perna') { if (dirL) X1 = Math.min(X1, g.A - num(pc.pB, g.p)); else X0 = Math.max(X0, num(pc.pB, g.p)); } // o canto fica com o armário da perna
          if (perna && pc.emenda !== 'perna') Y1 = Math.min(Y1, g.Ymax - g.p);
          var rec = 5, zt = zb - 0.6, z0 = 10, caixaL = function (x0, x1, y0, y1, za, zz, cor, ex) { var q0 = T(x0, y0), q1 = T(x1, y1); caixa3(Object.assign({ x0: Math.min(q0[0], q1[0]), x1: Math.max(q0[0], q1[0]), y0: Math.min(q0[1], q1[1]), y1: Math.max(q0[1], q1[1]), z0: za, z1: zz, i: i, prio: -300 }, ex || {}), cor); };
          if (fr === 'y0') { caixaL(X0 + 1, X1 - 1, Y0 + rec + 1.8, Y1 - 1, z0, zt, MDFp); caixaL(X0 + 2, X1 - 2, Y0 + rec + 6, Y1 - 2, 0, z0, [70, 72, 76]);
            var n = Math.max(1, Math.round((X1 - X0 - 2) / 50)), wd = (X1 - X0 - 2) / n; for (var k = 0; k < n; k++) { var a0 = X0 + 1 + k * wd + 0.25, a1 = a0 + wd - 0.5; caixaL(a0, a1, Y0 + rec, Y0 + rec + 1.8, z0 + 0.5, zt - 0.4, MDF); var mx = k % 2 ? a0 + 4 : a1 - 4; caixaL(mx - 0.6, mx + 0.6, Y0 + rec - 1.6, Y0 + rec, zt - 22, zt - 6, PUX); } }
          else { var xi = fr === 'x0' ? X0 : X1, sg = fr === 'x0' ? 1 : -1, xa = xi + sg * rec, xb = xa + sg * 1.8;
            caixaL(Math.min(xb, X1 - 1), Math.max(xb, X0 + 1), Y0 + 1, Y1 - 1, z0, zt, MDFp); caixaL(Math.min(xa + sg * 6, X1 - 2), Math.max(xa + sg * 6, X0 + 2), Y0 + 2, Y1 - 2, 0, z0, [70, 72, 76]);
            var n2 = Math.max(1, Math.round((Y1 - Y0 - 2) / 50)), wd2 = (Y1 - Y0 - 2) / n2; for (var k2 = 0; k2 < n2; k2++) { var b0 = Y0 + 1 + k2 * wd2 + 0.25, b1 = b0 + wd2 - 0.5; caixaL(Math.min(xa, xb), Math.max(xa, xb), b0, b1, z0 + 0.5, zt - 0.4, MDF); var my = k2 % 2 ? b0 + 4 : b1 - 4; caixaL(Math.min(xa, xa - sg * 1.6), Math.max(xa, xa - sg * 1.6), my - 0.6, my + 0.6, zt - 22, zt - 6, PUX); } }
        });
        recortes(pc, g).forEach(function (r) { if (r.t !== 'furo') return; var c0 = T(r.cx, r.cy), zt2 = zb + g.T, cb = recortes(pc, g).filter(function (q) { return q.t === 'cuba'; })[0]; // torneira
          caixa3({ x0: c0[0] - 1.6, x1: c0[0] + 1.6, y0: c0[1] - 1.6, y1: c0[1] + 1.6, z0: zt2, z1: zt2 + 28, i: i, prio: 50 }, CROMO);
          if (cb) { var c1 = T(r.cx, r.cy + (cb.cy - r.cy) * 0.75), xa2 = Math.min(c0[0], c1[0]) - 1.2, xb2 = Math.max(c0[0], c1[0]) + 1.2, ya2 = Math.min(c0[1], c1[1]) - 1.2, yb2 = Math.max(c0[1], c1[1]) + 1.2; caixa3({ x0: xa2, x1: xb2, y0: ya2, y1: yb2, z0: zt2 + 25, z1: zt2 + 28, i: i, prio: 51 }, CROMO); } });
        if (M.med) { var mm = g.main, cT = T((mm.x0 + mm.x1) / 2, mm.y0); rotulos.push({ p: [cT[0], cT[1], zb + g.T + 2], t: f1(mm.x1 - mm.x0) + ' × ' + f1(mm.y1 - mm.y0) }); var pb2 = g.boxes.filter(function (q) { return q.k === 'perna'; })[0]; if (pb2) { var cP = T(pc.perna !== 'esq' ? pb2.x0 : pb2.x1, (pb2.y0 + pb2.y1) / 2); rotulos.push({ p: [cP[0], cP[1], zb + g.T + 2], t: f1(pb2.y1 - pb2.y0) + ' × ' + f1(pb2.x1 - pb2.x0) }); } }
        g.boxes.forEach(function (b) { if (b.g !== 'slab' && b.g !== 'fr' && b.g !== 'pe') return; var p0 = T(b.x0, b.y0), p1 = T(b.x1, b.y1), bx = { x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), y0: Math.min(p0[1], p1[1]), y1: Math.max(p0[1], p1[1]) };
          if (b.g === 'pe') { var zt = zb + b.z1, zf = Math.max(0, zb + b.z0); if (pc.peTipo === 'organico') { // pé orgânico: curva em S, de cima até o chão
              var N = 14, prof = [], hp = zt - zf; for (var k = 0; k <= N; k++) { var t = k / N, z = zt - hp * t, w0 = 0.12 + 0.30 * Math.sin(Math.PI * t) * 0.9, w1 = 0.88 - 0.30 * Math.sin(Math.PI * t * 1.1 + 0.3) * 0.7; prof.push([z, w0, Math.max(w0 + 0.12, w1)]); }
              var longo = (bx.y1 - bx.y0) > (bx.x1 - bx.x0), L0 = longo ? bx.y0 : bx.x0, Lw = longo ? bx.y1 - bx.y0 : bx.x1 - bx.x0, e0 = longo ? bx.x0 : bx.y0, e1 = longo ? bx.x1 : bx.y1;
              var P3 = function (u, e, z) { return longo ? [e, L0 + u * Lw, z] : [L0 + u * Lw, e, z]; };
              for (var k2 = 0; k2 < N; k2++) { var A0 = prof[k2], A1 = prof[k2 + 1];
                face([P3(A0[1], e0, A0[0]), P3(A0[2], e0, A0[0]), P3(A1[2], e0, A1[0]), P3(A1[1], e0, A1[0])], longo ? [-1, 0, 0] : [0, -1, 0], [226, 220, 208], { i: i, org: 1 });
                face([P3(A0[1], e1, A0[0]), P3(A0[2], e1, A0[0]), P3(A1[2], e1, A1[0]), P3(A1[1], e1, A1[0])], longo ? [1, 0, 0] : [0, 1, 0], [226, 220, 208], { i: i, org: 1 });
                face([P3(A0[1], e0, A0[0]), P3(A0[1], e1, A0[0]), P3(A1[1], e1, A1[0]), P3(A1[1], e0, A1[0])], longo ? [0, -1, 0.2] : [-1, 0, 0.2], [210, 203, 190], { i: i, org: 1 });
                face([P3(A0[2], e0, A0[0]), P3(A0[2], e1, A0[0]), P3(A1[2], e1, A1[0]), P3(A1[2], e0, A1[0])], longo ? [0, 1, 0.2] : [1, 0, 0.2], [210, 203, 190], { i: i, org: 1 }); }
              return; }
            caixa3({ x0: bx.x0, x1: bx.x1, y0: bx.y0, y1: bx.y1, z0: zf, z1: zt, i: i }, [226, 220, 208]); return; }
          caixa3({ x0: bx.x0, x1: bx.x1, y0: bx.y0, y1: bx.y1, z0: zb + b.z0, z1: zb + b.z1, i: i, rec: b.g === 'slab' ? { pc: pc, T: T, z: zb + b.z1 } : null, pedra: 1 }, b.g === 'fr' ? corFr : corPedra); });
      });
      var sombras = []; D1.ps.forEach(function (pc) { var g2 = geo(pc), T2 = ambT(pc, a.pos[pc.id]); g2.boxes.forEach(function (b) { if (b.g !== 'slab' || b.k === 'rebF') return; var e = 6, q0 = T2(b.x0 - e, b.y0 - e - 4), q1 = T2(b.x1 + e, b.y1 + e); sombras.push([[Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1])], [Math.max(q0[0], q1[0]), Math.min(q0[1], q1[1])], [Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1])], [Math.min(q0[0], q1[0]), Math.max(q0[1], q1[1])]]); }); }); // v609: sombra de contato
      faces.forEach(function (f) { if (f.b.pedra) f.l = 0.58 + 0.42 * (f.l - 0.74) / 0.26; else if (f.b.wl != null && !f.top) f.l = 0.86 + 0.14 * (f.l - 0.74) / 0.26; }); // luz: pedra com mais contraste, parede suave
      faces.sort(function (x, y) { return x.z - y.z; });
      // enquadra pela sala (não pelas peças), assim a vista não pula quando arrasta
      var bx0 = a.W, bx1 = 0, by0 = a.D, by1 = 0; sombras.forEach(function (q) { q.forEach(function (p0) { bx0 = Math.min(bx0, p0[0]); bx1 = Math.max(bx1, p0[0]); by0 = Math.min(by0, p0[1]); by1 = Math.max(by1, p0[1]); }); });
      if (!sombras.length) { bx0 = 0; bx1 = a.W; by0 = 0; by1 = a.D; } bx0 = Math.max(0, bx0 - 70); bx1 = Math.min(a.W, bx1 + 70); by0 = Math.max(0, by0 - 70); by1 = Math.min(a.D, by1 + 110); // v609: enquadra a bancada (não a sala inteira)
      var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, hp0 = a.hPar || 260; [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].forEach(function (c) { [0, Math.min(hp0, ALT_BANC + 90)].forEach(function (z) { var p = pr(c[0], c[1], z); mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }); });
      var mL = 30 + (!estreito() && fly.style.display !== 'none' ? 300 : 0), mR = 30 + (!estreito() && prop.style.display !== 'none' ? 300 : 0), aw = Math.max(120, W - mL - mR);
      var s = Math.min(aw * 0.92 / Math.max(60, mxx - mnx), H * 0.86 / Math.max(60, mxy - mny)) * AMB.zoom, X0 = mL + aw / 2 - (mnx + mxx) / 2 * s, Y0 = H / 2 - (mny + mxy) / 2 * s;
      VW = { X0: X0, Y0: Y0, s: s, cy: cy, sy: sy, cp: cp, sp: sp, cxR: cxR, cyR: cyR };
      var h = '<svg id="ambSvg" width="' + W + '" height="' + H + '" style="display:block;touch-action:none;background:radial-gradient(120% 90% at 50% 30%,#fbfaf7,#e7e3dc)">';
      var Q = function (p) { return (X0 + p[0] * s).toFixed(1) + ',' + (Y0 + p[1] * s).toFixed(1); };
      var sd = 11, dots = ''; for (var di = 0; di < 160; di++) { sd = (sd * 9301 + 49297) % 233280; var dx = sd / 233280 * 70; sd = (sd * 9301 + 49297) % 233280; var dy = sd / 233280 * 70; sd = (sd * 9301 + 49297) % 233280; dots += '<circle cx="' + dx.toFixed(1) + '" cy="' + dy.toFixed(1) + '" r="' + (0.35 + sd / 233280 * 0.9).toFixed(2) + '" fill="' + (di % 3 ? (TM.escura ? '#8a8a8e' : '#8e877b') : (TM.escura ? '#e2e2e2' : '#5c564c')) + '" fill-opacity="' + (TM.escura ? .4 : .3) + '"/>'; }
      h += '<defs><pattern id="ambGran" width="70" height="70" patternUnits="userSpaceOnUse">' + dots + '</pattern><filter id="ambBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="' + Math.max(2, s * 4).toFixed(1) + '"/></filter><linearGradient id="ambBrilho" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
      var sombraFeita = false, desSombra = function () { if (sombraFeita) return; sombraFeita = true; if (!M.arm) return; sombras.forEach(function (q) { h += '<polygon points="' + q.map(function (p0) { return Q(pr(p0[0], p0[1], 0.3)); }).join(' ') + '" fill="#000" fill-opacity=".28" filter="url(#ambBlur)" style="pointer-events:none"/>'; }); };
      faces.forEach(function (f) { var c = f.cor.map(function (k) { return Math.min(255, Math.round(k * f.l)); }), selF = f.b.i != null && f.b.i === AMB.sel, selW = f.b.wl != null && f.b.wl === AMB.selP;
        if (!f.b.piso) desSombra();
        var tr = f.b.pedra ? 'rgba(0,0,0,' + (TM.escura ? .55 : .3) + ')' : f.b.org ? 'rgb(' + c.join(',') + ')' : f.b.piso || f.b.wl != null ? 'rgba(0,0,0,.06)' : 'rgba(40,32,20,.22)';
        h += '<polygon points="' + f.q.map(Q).join(' ') + '" fill="rgb(' + c.join(',') + ')" stroke="' + (selF || selW ? '#c2a36b' : tr) + '" stroke-width="' + (selF || selW ? 2.2 : f.b.pedra ? 0.9 : 0.7) + '" stroke-linejoin="round"' + (f.b.i != null ? ' data-ampc="' + f.b.i + '"' : '') + (f.b.wl != null ? ' data-amwl="' + f.b.wl + '"' : '') + '/>';
        if (f.b.pedra && f.top) h += '<polygon points="' + f.q.map(Q).join(' ') + '" fill="url(#ambGran)" style="pointer-events:none"/><polygon points="' + f.q.map(Q).join(' ') + '" fill="url(#ambBrilho)" style="pointer-events:none"/>';
        if (f.b.piso && f.top && M.grade) { for (var gx = 50; gx < a.W; gx += 50) h += '<line x1="' + Q(pr(gx, 0, 0.1)).replace(',', '" y1="') + '" x2="' + Q(pr(gx, a.D, 0.1)).replace(',', '" y2="') + '" stroke="rgba(15,23,42,.08)" stroke-width="1"/>'; for (var gy = 50; gy < a.D; gy += 50) h += '<line x1="' + Q(pr(0, gy, 0.1)).replace(',', '" y1="') + '" x2="' + Q(pr(a.W, gy, 0.1)).replace(',', '" y2="') + '" stroke="rgba(15,23,42,.08)" stroke-width="1"/>'; }
        if (f.top && f.b.rec) recortes(f.b.rec.pc, geo(f.b.rec.pc)).forEach(function (r) { var z = f.b.rec.z + 0.3, T = f.b.rec.T, bx = f.b;
          var q = [T(r.x0, r.y0), T(r.x1, r.y0), T(r.x1, r.y1), T(r.x0, r.y1)]; if (!q.every(function (p) { return p[0] >= bx.x0 - 0.5 && p[0] <= bx.x1 + 0.5 && p[1] >= bx.y0 - 0.5 && p[1] <= bx.y1 + 0.5; })) return;
          h += '<polygon points="' + q.map(function (p) { return Q(pr(p[0], p[1], z)); }).join(' ') + '" fill="' + (r.t === 'cook' ? '#141517' : r.t === 'reb' ? 'rgba(0,0,0,.16)' : r.t === 'furo' ? '#555' : '#c9cfd5') + '" stroke="' + (r.t === 'reb' ? 'rgba(0,0,0,.35)' : '#4b5157') + '" stroke-width=".9" style="pointer-events:none"/>';
          if (r.t === 'cuba') { var e2 = Math.min(3, (r.x1 - r.x0) / 6, (r.y1 - r.y0) / 6), qi = [T(r.x0 + e2, r.y0 + e2), T(r.x1 - e2, r.y0 + e2), T(r.x1 - e2, r.y1 - e2), T(r.x0 + e2, r.y1 - e2)], cc = T(r.cx, r.cy); h += '<polygon points="' + qi.map(function (p) { return Q(pr(p[0], p[1], z - 0.2)); }).join(' ') + '" fill="#8f979f" stroke="#6c737a" stroke-width=".8" style="pointer-events:none"/>'; var dr = [], rr = 2.2; for (var a2 = 0; a2 < 16; a2++) { var an = a2 / 16 * Math.PI * 2; dr.push(Q(pr(cc[0] + rr * Math.cos(an), cc[1] + rr * Math.sin(an), z - 0.2))); } h += '<polygon points="' + dr.join(' ') + '" fill="#4b5157" style="pointer-events:none"/>'; }
          if (r.t === 'cook') [[0.28, 0.3], [0.72, 0.3], [0.28, 0.7], [0.72, 0.7]].forEach(function (k3) { var c3 = T(r.x0 + (r.x1 - r.x0) * k3[0], r.y0 + (r.y1 - r.y0) * k3[1]), rr3 = Math.min(r.x1 - r.x0, r.y1 - r.y0) * 0.16, pts3 = []; for (var a3 = 0; a3 < 20; a3++) { var an3 = a3 / 20 * Math.PI * 2; pts3.push(Q(pr(c3[0] + rr3 * Math.cos(an3), c3[1] + rr3 * Math.sin(an3), z + 0.1))); } h += '<polygon points="' + pts3.join(' ') + '" fill="none" stroke="#6e737b" stroke-width="1" style="pointer-events:none"/>'; }); }); });
      if (rotulos.length) rotulos.forEach(function (r0) { var q0 = pr(r0.p[0], r0.p[1], r0.p[2]), x0 = X0 + q0[0] * s, y0 = Y0 + q0[1] * s; h += '<text x="' + x0.toFixed(1) + '" y="' + (y0 - 6).toFixed(1) + '" font-size="13" font-weight="800" text-anchor="middle" fill="#1d1b18" stroke="#ffffff" stroke-width="4" paint-order="stroke" style="pointer-events:none;font-family:Outfit,sans-serif">' + r0.t + '</text>'; });
      { var mat = (d.material || 'Pedra a definir'); h += '<g style="pointer-events:none"><rect x="14" y="14" rx="12" width="' + Math.max(170, mat.length * 8 + 60) + '" height="50" fill="rgba(255,255,255,.88)" stroke="rgba(0,0,0,.08)"/><circle cx="36" cy="39" r="11" fill="' + TM.top + '" stroke="rgba(0,0,0,.25)"/><text x="56" y="34" font-size="10.5" letter-spacing="1.2" font-weight="800" fill="#7a7266" style="font-family:Outfit,sans-serif">MATERIAL</text><text x="56" y="52" font-size="14" font-weight="800" fill="#1d1b18" style="font-family:Outfit,sans-serif">' + esc(mat) + '</text></g>'; }
      h += '</svg>'; cv.innerHTML = h;
    }
    // tela → chão da sala (na altura Z), para arrastar e soltar no 3D
    function no3d(cx, cyS, Z) { if (!VW) return [d.amb.W / 2, d.amb.D / 2]; var u = (cx - VW.X0) / VW.s, w = (cyS - VW.Y0) / VW.s, vv = (w + Z * VW.cp) / VW.sp; return [VW.cy * u + VW.sy * vv + VW.cxR, -VW.sy * u + VW.cy * vv + VW.cyR]; }
    function ponto(ev, Z) { var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; if (AMB.modo === '3d' && !AMB.editPar) return no3d(x, y, Z == null ? ALT_BANC : Z); return [(x - ox) / esc0, (y - oy) / esc0]; }
    // ── barras ──
    function barraTopo() {
      if (AMB.editPar) { top.innerHTML = '<button class="aBtn" data-am="parFim">' + ic('arrowL') + '</button><div style="font-weight:800;font-size:1.02rem">' + ic('parede') + ' Editor de paredes</div><div style="flex:1"></div><button class="aBtn pri" data-am="parFim">' + ic('check') + ' Concluir</button>'; return; }
      top.innerHTML = '<button class="aBtn" data-am="sair">' + ic('arrowL') + ' Voltar</button><div style="font-weight:800;font-size:1.02rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1">' + esc(d.nome || d.cliente || 'Ambiente') + '</div>'
        + '<div class="aSeg"><button data-am="3d" class="' + (AMB.modo === '3d' ? 'on' : '') + '">' + ic('cubo') + ' 3D</button><button data-am="planta" class="' + (AMB.modo === 'planta' ? 'on' : '') + '">' + ic('planta') + ' Planta</button></div>'
        + '<button class="aBtn" data-am="enq" title="Enquadrar">⤢</button>';
    }
    function barraLado() {
      rail.style.display = AMB.editPar ? 'none' : 'flex';
      rail.innerHTML = [['mod', '' + ic('modulos') + '', 'Módulos'], ['par', '' + ic('parede') + '', 'Paredes'], ['sala', '' + ic('planta') + '', 'Sala e piso'], ['lista', '' + ic('lista') + '', 'Lista']].map(function (r) { return '<button data-rail="' + r[0] + '" class="' + (AMB.painel === r[0] ? 'on' : '') + '"><span class="ic">' + r[1] + '</span>' + r[2] + '</button>'; }).join('');
    }
    function ferramentas() {
      if (!AMB.editPar) { tool.style.display = 'none'; return; } tool.style.display = 'block';
      tool.innerHTML = '<div class="aSeg">' + [['sel', '' + ic('seta') + ' Selecionar'], ['parede', '' + ic('parede') + ' Nova parede'], ['medir', '' + ic('ruler') + ' Medir']].map(function (t) { return '<button data-tool="' + t[0] + '" class="' + (AMB.tool === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    }
    function cardMod(k, nome, svg) { return '<div class="aCard' + (AMB.ferr === k ? ' on' : '') + '" data-bib="' + k + '"><svg width="64" height="50" viewBox="0 0 60 50">' + svg + '</svg>' + nome + '</div>'; }
    function painelFly() {
      if (AMB.editPar || !AMB.painel || AMB.painel === 'par') { fly.style.display = 'none'; return; } fly.style.display = 'block'; var a = d.amb, h = '';
      var cab = function (t) { return '<div class="aH">' + t + '<button class="aX" data-am="flyX">' + ic('x') + '</button></div>'; };
      if (AMB.painel === 'mod') { var md = function (k) { var m = AMB_MODS.filter(function (x) { return x[0] === k; })[0]; return cardMod('m:' + k, m[1], m[2]); };
        h = cab('' + ic('modulos') + ' Módulos') + '<div class="aDica">Arraste para o ambiente, ou toque no módulo e depois no lugar.</div>'
          + '<div class="aSub">Bancadas</div><div class="aG2">' + ['pia', 'cook', 'L', 'lav'].map(md).join('') + '</div>'
          + '<div class="aSub">Balcões</div><div class="aG2">' + ['balcao', 'balcaoPQ', 'balcaoPO'].map(md).join('') + '</div>'
          + '<div class="aSub">Acessórios · solte em cima da pedra</div><div class="aG2">' + AMB_ACESS.map(function (b) { return cardMod(b[0], b[1], b[2]); }).join('') + '</div>'; }
      else if (AMB.painel === 'sala') { h = cab('' + ic('planta') + ' Sala e piso') + '<div class="aSub" style="margin-top:6px">Tamanho da sala</div><div class="aG2">' + campoN('sala.W', 'Largura (cm)', a.W) + campoN('sala.D', 'Profundidade (cm)', a.D) + '</div><div style="margin-top:8px">' + campoN('sala.hPar', 'Altura das paredes (cm)', a.hPar || 260) + '</div>'
          + '<div class="aSub">Piso</div><div class="aG2">' + Object.keys(PISOS).map(function (k) { var c = PISOS[k][1]; return '<div class="aCard' + (a.piso === k ? ' on' : '') + '" data-am="piso:' + k + '"><div style="height:34px;border-radius:8px;margin:0 6px 6px;background:rgb(' + c.join(',') + ');background-image:linear-gradient(90deg,rgba(0,0,0,.08) 1px,transparent 1px),linear-gradient(rgba(0,0,0,.08) 1px,transparent 1px);background-size:14px 14px"></div>' + PISOS[k][0] + '</div>'; }).join('') + '</div>'
          + '<div class="aSub">Por baixo da pedra</div><div class="aOpt"><button data-am="sup:tubo" class="' + (a.sup !== 'perfil' ? 'on' : '') + '">Tubo de ferro</button><button data-am="sup:perfil" class="' + (a.sup === 'perfil' ? 'on' : '') + '">Perfil U</button></div><div class="aDica" style="margin-top:6px">Nas pontas, dos lados da cuba e do cooktop, no máximo a cada 60 cm.</div>'
          + '<button class="aBtn pri" data-rail="par" style="width:100%;justify-content:center;margin-top:16px">' + ic('parede') + ' Construir paredes ' + ic('arrowR') + '</button>'; }
      else if (AMB.painel === 'lista') { var ps = ambDados(d).ps, ws = a.paredes.filter(function (w) { return !w.perim; });
        h = cab('' + ic('lista') + ' Lista do projeto') + '<div class="aSub" style="margin-top:6px">Pedras (' + ps.length + ')</div>' + (ps.length ? ps.map(function (pc) { var i = d.pecas.indexOf(pc), g = geo(pc); return '<button class="aLi' + (AMB.sel === i ? ' on' : '') + '" data-li="' + i + '"><span style="font-size:1.2rem">' + ic('quadro') + '</span><span>' + esc(nomePeca(pc)) + '<small>' + f1(g.A) + (pc.tipo === 'L' ? ' + ' + f1(num(pc.B)) : '') + ' × ' + f1(num(pc.p)) + ' cm · tampo ' + ambAlt(pc) + ' cm</small></span></button>'; }).join('') : '<div class="aDica">Nenhuma ainda. Abra <b>' + ic('modulos') + ' Módulos</b>.</div>')
          + '<div class="aSub">Paredes e muretas (' + ws.length + ')</div>' + (ws.length ? ws.map(function (w) { var wi = a.paredes.indexOf(w); return '<button class="aLi' + (AMB.selP === wi ? ' on' : '') + '" data-lw="' + wi + '"><span style="font-size:1.2rem">' + ic('parede') + '</span><span>' + (w.h < 200 ? 'Mureta' : 'Parede') + '<small>' + f1(parLen(w)) + ' cm · altura ' + w.h + ' cm</small></span></button>'; }).join('') : '<div class="aDica">Só as 4 paredes da sala.</div>'); }
      fly.innerHTML = h;
    }
    function campoN(k, rot, val) { return '<label class="aF">' + rot + '<input type="number" inputmode="decimal" data-amin="' + k + '" value="' + (val == null ? '' : val) + '"></label>'; }
    function estadoBorda(pc, l) { if (l === 'T') return pc.frF ? 'fr' : 'no'; if (l === 'F') return ladoSaia(pc, 'F') && pc.saia !== 'nenhuma' ? 'sa' : 'no'; return pc['fr' + l] ? 'fr' : ladoSaia(pc, l) && pc.saia !== 'nenhuma' ? 'sa' : 'no'; }
    function painelProp() {
      var a = d.amb, pc = d.pecas[AMB.sel], w = a.paredes[AMB.selP], h = '';
      if (AMB.editPar && !w) { h = '<div class="aH">Sala</div><div class="aDica">Use <b>' + ic('parede') + ' Nova parede</b>: arraste do começo ao fim. A parede fica reta, gruda nas outras e mostra a medida enquanto arrasta. Depois toque nela para digitar a medida certa e a altura (mureta de balcão é mais baixa).</div>'
          + '<div class="aSub">Tamanho da sala</div><div class="aG2">' + campoN('sala.W', 'Largura', a.W) + campoN('sala.D', 'Profundidade', a.D) + '</div><div style="margin-top:8px">' + campoN('sala.hPar', 'Altura das paredes', a.hPar || 260) + '</div>'; }
      else if (w) { var baixa = w.h < 200;
        h = '<div class="aH">' + (w.perim ? 'Parede da sala' : baixa ? 'Mureta' : 'Parede') + '<button class="aX" data-am="propX">' + ic('x') + '</button></div>'
          + '<div class="aSub" style="margin-top:6px">Medidas</div><div class="aG2">' + (w.perim ? '' : campoN('par.L', 'Comprimento', parLen(w))) + campoN('par.h', 'Altura', w.h) + campoN('par.e', 'Espessura', w.e || 15) + '</div>'
          + '<div class="aSub">Altura rápida</div><div class="aOpt"><button data-am="ph:90" class="' + (w.h === 90 ? 'on' : '') + '">Mureta 90</button><button data-am="ph:110" class="' + (w.h === 110 ? 'on' : '') + '">Mureta 110</button><button data-am="ph:full" class="' + (w.h === (a.hPar || 260) ? 'on' : '') + '">Inteira</button></div>'
          + (w.perim ? '<div class="aDica" style="margin-top:10px">O comprimento das paredes da sala muda em ' + ic('planta') + ' Sala e piso.</div>' : '<div class="aAct" style="grid-template-columns:1fr 1fr">' + (AMB.editPar ? '' : '<button data-am="parEd"><span class="ic">' + ic('parede') + '</span>Editor de paredes</button>') + '<button class="del" data-am="parApagar"><span class="ic">' + ic('trash') + '</span>Apagar</button></div>'); }
      else if (pc && a.pos[pc.id] && !AMB.editPar) { var g = geo(pc);
        var linha = function (l, rot, ops) { var cur = estadoBorda(pc, l); return '<div class="aRow"><span>' + rot + '</span><div class="aOpt">' + ops.map(function (o) { return '<button data-bd="' + l + '|' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; };
        var FR = ['fr', 'Frontão'], SA = ['sa', 'Sainha'], NO = ['no', 'Nada'];
        h = '<div class="aH">' + esc(nomePeca(pc)) + '<button class="aX" data-am="propX">' + ic('x') + '</button></div>'
          + '<div class="aSub" style="margin-top:6px">Medidas (cm)</div><div class="aG2">' + campoN('pc.A', pc.tipo === 'L' ? 'Fundo' : 'Comprimento', g.A) + campoN('pc.p', 'Largura', num(pc.p)) + (pc.tipo === 'L' ? campoN('pc.B', 'Perna', num(pc.B)) : '') + campoN('pc.alt', 'Altura do tampo', ambAlt(pc)) + (pc.pe && pc.pe !== 'nenhum' ? campoN('pc.peAlt', 'Altura do pé', num(pc.peAlt, 90)) : '') + '</div>'
          + '<div class="aSub">Acabamento das bordas</div>' + linha('T', 'Fundo', [FR, NO]) + linha('E', 'Esquerda', [FR, SA, NO]) + linha('D', 'Direita', [FR, SA, NO]) + linha('F', 'Frente', [SA, NO])
          + '<button class="aLi" data-am="auto" style="justify-content:space-between"><span>Automático pela parede<small>frontão onde encosta, sainha no lado livre</small></span><span class="ck" style="width:22px;height:22px;border-radius:6px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;color:var(--hs1);' + (pc.bordaManual ? 'border:2px solid var(--ht3)' : 'background:var(--hac)') + '">' + (pc.bordaManual ? '' : '' + ic('check') + '') + '</span></button>'
          + '<div class="aSub">Pé (balcão)</div>' + (pc.pe && pc.pe !== 'nenhum' ? '<div class="aOpt"><button data-am="pe:quadrado" class="' + (pc.peTipo !== 'organico' ? 'on' : '') + '">Quadrado</button><button data-am="pe:organico" class="' + (pc.peTipo === 'organico' ? 'on' : '') + '">Orgânico</button></div><div class="aOpt" style="margin-top:6px"><button data-am="pe:lado">' + ic('trocar') + ' Trocar de lado</button><button data-am="pe:tirar">Sem pé</button></div>' : '<div class="aOpt"><button data-am="pe:por">' + ic('plus') + ' Pôr pé</button></div>')
          + '<div class="aAct"><button data-am="girar"><span class="ic">' + ic('girar') + '</span>Girar</button><button data-am="dup"><span class="ic">' + ic('copy') + '</span>Duplicar</button><button data-am="editar"><span class="ic">' + ic('lapis') + '</span>Detalhes</button><button class="del" data-am="apagar"><span class="ic">' + ic('trash') + '</span>Excluir</button></div>'; }
      if (!h) { prop.style.display = 'none'; prop.innerHTML = ''; return; }
      prop.style.display = 'block'; prop.innerHTML = h;
    }
    function status() {
      var pc = d.pecas[AMB.sel], w = d.amb.paredes[AMB.selP];
      stl.textContent = AMB.editPar ? (AMB.tool === 'parede' ? 'Arraste do começo ao fim da parede · ela fica reta e gruda nas outras' : AMB.tool === 'medir' ? 'Arraste para medir qualquer distância' : 'Toque numa parede para mudar medida e altura')
        : AMB.ferr ? 'Toque ' + (/^m:/.test(AMB.ferr) ? 'no ambiente' : 'na pedra') + ' onde quer colocar'
        : pc && !w ? descPeca(pc) : w ? (w.h < 200 ? 'Mureta' : 'Parede') + ' · ' + f1(w.perim ? (w.perim === 'T' || w.perim === 'B' ? d.amb.W : d.amb.D) : parLen(w)) + ' cm · altura ' + w.h + ' cm'
        : AMB.modo === '3d' ? 'Sala ' + f1(d.amb.W) + ' × ' + f1(d.amb.D) + ' cm · arraste para girar · dois dedos para aproximar · toque numa pedra para editar' : 'Sala ' + f1(d.amb.W) + ' × ' + f1(d.amb.D) + ' cm · arraste as pedras · toque num lado para frontão/sainha';
    }
    function painelMostrar() {
      if (!AMB.mosAberto) { mos.style.display = 'none'; return; } mos.style.display = 'block';
      mos.innerHTML = '<div style="padding:8px 10px 4px;font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;color:var(--ht3);font-weight:800">Mostrar</div>' + [['arm', 'Armários embaixo'], ['med', 'Medidas das pedras'], ['grade', 'Grade no piso'], ['cotas', 'Medidas das paredes'], ['sup', 'Tubos / perfis por baixo'], ['bordas', 'Frontão e sainha (planta)'], ['nomes', 'Nomes das pedras']].map(function (o) { var on = AMB.mostrar[o[0]]; return '<button data-mos="' + o[0] + '"><span class="ck' + (on ? ' on' : '') + '">' + (on ? '' + ic('check') + '' : '') + '</span>' + o[1] + '</button>'; }).join('');
    }
    function render() { if (AMB.modo === '3d' && !AMB.editPar) desenhar3d(); else desenharPlanta(); }
    function desenhar() { barraTopo(); barraLado(); ferramentas(); painelFly(); painelProp(); painelMostrar(); status(); render(); }
    function reAuto() { ambDados(d).ps.forEach(function (o) { ambAutoBordas(d, o); }); }
    v.addEventListener('change', function (e) { var inp = e.target.closest('[data-amin]'); if (!inp) return; var k = inp.getAttribute('data-amin'), val = +String(inp.value).replace(',', '.'); if (!(val > 0)) return; var a = d.amb;
      if (k === 'sala.W' || k === 'sala.D') { a[k.slice(5)] = Math.round(val); a.manual = true; }
      else if (k === 'sala.hPar') { a.hPar = Math.round(val); a.paredes.forEach(function (w) { if (w.perim) w.h = a.hPar; }); }
      else if (/^par\./.test(k)) { var w = a.paredes[AMB.selP]; if (!w) return; if (k === 'par.h') w.h = Math.round(val); else if (k === 'par.e') w.e = Math.round(val); else { var hz = Math.abs(w.y1 - w.y0) < 0.5, sg = hz ? Math.sign(w.x1 - w.x0) || 1 : Math.sign(w.y1 - w.y0) || 1; if (hz) w.x1 = w.x0 + sg * val; else w.y1 = w.y0 + sg * val; } }
      else if (/^pc\./.test(k)) { var pc = d.pecas[AMB.sel]; if (!pc) return; var f = k.slice(3); if (f === 'alt') pc.altT = Math.round(val); else pc[f] = val; }
      reAuto(); salvar(); desenhar(); });
    // encaixe: paredes (faces), limites da sala e bordas das outras pedras
    function encaixar(pc, ps0, X, Y) {
      var a = d.amb, bb = ambTam(pc, ps0.r || 0), lim = AMB.modo === '3d' ? 12 : 16 / Math.max(0.4, esc0 / 2), bestX = null, bestY = null, alt = ambAlt(pc);
      var cx = [[X, 0], [X + bb.w, a.W]], cyy = [[Y, 0], [Y + bb.h, a.D]];
      a.paredes.forEach(function (w) { if (w.perim) return; var b = parCaixa(w); if (w.h < alt - 1) { cx.push([X, b.x0], [X + bb.w, b.x1]); cyy.push([Y, b.y0], [Y + bb.h, b.y1]); } // em cima da mureta: alinha com ela
        cx.push([X + bb.w, b.x0], [X, b.x1]); cyy.push([Y + bb.h, b.y0], [Y, b.y1]); });
      ambDados(d).ps.forEach(function (o) { if (o === pc) return; var p2 = a.pos[o.id], b2 = ambTam(o, p2.r || 0); cx.push([X, p2.x + b2.w], [X + bb.w, p2.x], [X, p2.x], [X + bb.w, p2.x + b2.w]); cyy.push([Y, p2.y + b2.h], [Y + bb.h, p2.y], [Y, p2.y], [Y + bb.h, p2.y + b2.h]); });
      cx.forEach(function (c) { var dl = c[1] - c[0]; if (Math.abs(dl) < lim && (bestX == null || Math.abs(dl) < Math.abs(bestX))) bestX = dl; });
      cyy.forEach(function (c) { var dl = c[1] - c[0]; if (Math.abs(dl) < lim && (bestY == null || Math.abs(dl) < Math.abs(bestY))) bestY = dl; });
      X += bestX || 0; Y += bestY || 0; X = Math.max(0, Math.min(a.W - bb.w, X)); Y = Math.max(0, Math.min(a.D - bb.h, Y));
      ps0.x = Math.round(X); ps0.y = Math.round(Y);
    }
    function pontoParede(p) { // 5 em 5 cm, gruda nas pontas e faces das paredes
      var a = d.amb, best = null; a.paredes.forEach(function (w) { [[w.x0, w.y0], [w.x1, w.y1]].forEach(function (q) { var dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < 20 && (!best || dd < best.d)) best = { d: dd, p: q }; }); var b = parCaixa(w); [b.x0, b.x1].forEach(function (x) { if (Math.abs(x - p[0]) < 10 && p[1] >= b.y0 - 10 && p[1] <= b.y1 + 10) p = [x, p[1]]; }); [b.y0, b.y1].forEach(function (y) { if (Math.abs(y - p[1]) < 10 && p[0] >= b.x0 - 10 && p[0] <= b.x1 + 10) p = [p[0], y]; }); });
      if (best) return best.p.slice(); return [Math.round(p[0] / 5) * 5, Math.round(p[1] / 5) * 5];
    }
    function aplicarBib(k, ev) {
      var D1 = ambDados(d);
      if (/^m:/.test(k)) { var md = AMB_MODS.filter(function (x) { return x[0] === k.slice(2); })[0]; if (!md) return; var pc = md[3](); if (!pc.id) pc.id = uid(); d.pecas.push(pc); var p = ponto(ev, ambAlt(pc)), bb = ambTam(pc, 0); d.amb.pos[pc.id] = { x: 0, y: 0, r: 0 }; encaixar(pc, d.amb.pos[pc.id], p[0] - bb.w / 2, p[1] - bb.h / 2); AMB.sel = d.pecas.length - 1; AMB.selP = -1; if (estreito()) AMB.painel = null; reAuto(); salvar(); desenhar(); aviso(md[1] + ' no ambiente'); return; }
      var alvo = null;
      if (AMB.modo === '3d') { var el = document.elementFromPoint(ev.clientX, ev.clientY), gp = el && el.closest && el.closest('[data-ampc]'); if (gp) { var pc3 = d.pecas[+gp.getAttribute('data-ampc')], p3 = ponto(ev, ambAlt(pc3)), L3 = ambTinv(pc3, d.amb.pos[pc3.id], p3[0], p3[1]); if (!ambDentro(pc3, L3[0], L3[1])) { var m3 = geo(pc3).main; L3 = [(m3.x0 + m3.x1) / 2, (m3.y0 + m3.y1) / 2]; } alvo = { pc: pc3, x: L3[0], y: L3[1] }; } }
      else { var p2 = ponto(ev); D1.ps.slice().reverse().forEach(function (pc) { if (alvo) return; var L = ambTinv(pc, d.amb.pos[pc.id], p2[0], p2[1]); if (ambDentro(pc, L[0], L[1])) alvo = { pc: pc, x: L[0], y: L[1] }; }); }
      if (!alvo) { aviso('Solte em cima de uma pedra'); return; }
      var pc = alvo.pc, g = geo(pc);
      if (k === 'cuba' || k === 'redonda') { pc.cuba = Object.assign({ inst: 'embutida', w: 56, h: 34, fy: '' }, pc.cuba || {}, { tipo: k === 'redonda' ? 'redonda' : 'retangular', ref: 'esq', x: Math.round(alvo.x) }); if (k === 'redonda') { pc.cuba.w = 40; pc.cuba.h = 40; } if (ambDe(pc) === 'balcao') pc.amb = 'cozinha'; }
      else if (k === 'cooktop') { pc.cook = Object.assign({ w: 56, h: 49 }, pc.cook || {}, { on: true }); if (ambDe(pc) !== 'cozinha') pc.amb = 'cozinha'; var pb = pc.tipo === 'L' ? pernaBox(pc, g.A, g.p) : null;
        if (pb && alvo.x >= pb.x0 && alvo.x <= pb.x1 && alvo.y < pb.y1) { pc.cook.lado = 'perna'; pc.cook.y = Math.round(alvo.y - pb.y0); } else { pc.cook.lado = 'fundo'; pc.cook.x = Math.round(alvo.x); } }
      else if (k === 'torn') { pc.torn = Math.min(3, torneiras(pc) + 1); }
      AMB.sel = d.pecas.indexOf(pc); AMB.selP = -1; salvar(); desenhar(); aviso('' + (k === 'torn' ? 'Furo de torneira' : k === 'cooktop' ? 'Cooktop' : 'Cuba') + ' em ' + nomePeca(pc));
    }
    // arrastar do catálogo
    var bibArr = null, fant = null;
    fly.addEventListener('pointerdown', function (e) { var it = e.target.closest('[data-bib]'); if (!it) return; e.preventDefault(); bibArr = { k: it.getAttribute('data-bib'), x: e.clientX, y: e.clientY, mov: false, el: it }; try { fly.setPointerCapture(e.pointerId); } catch (er) {} });
    fly.addEventListener('pointermove', function (e) { if (!bibArr) return; if (!bibArr.mov && Math.hypot(e.clientX - bibArr.x, e.clientY - bibArr.y) < 8) return; bibArr.mov = true;
      if (!fant) { fant = bibArr.el.cloneNode(true); fant.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;opacity:.92;width:110px;transform:translate(-50%,-50%) scale(1.05);border:2px solid #b8975a;border-radius:13px;background:#fff;color:#1f2933;font:700 .74rem Outfit,sans-serif;text-align:center;padding:6px;box-shadow:0 10px 24px rgba(15,23,42,.25)'; document.body.appendChild(fant); }
      fant.style.left = e.clientX + 'px'; fant.style.top = e.clientY + 'px'; });
    fly.addEventListener('pointerup', function (e) { if (!bibArr) return; var b = bibArr; bibArr = null; if (fant) { fant.remove(); fant = null; }
      if (b.mov) { var r = fly.getBoundingClientRect(), r2 = cv.getBoundingClientRect(); var dentroFly = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (!dentroFly && e.clientX >= r2.left && e.clientX <= r2.right && e.clientY >= r2.top && e.clientY <= r2.bottom) aplicarBib(b.k, e); return; }
      AMB.ferr = AMB.ferr === b.k ? null : b.k; if (AMB.ferr && estreito()) AMB.painel = null; desenhar(); });
    // toque e arrasto no desenho (um dedo) · dois dedos = zoom
    var arrA = null, dedos = {}, pinca = null;
    cv.addEventListener('pointerdown', function (e) {
      try { cv.setPointerCapture(e.pointerId); } catch (er) {} dedos[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(dedos); if (ids.length === 2) { arrA = null; AMB.desenho = null; var A = dedos[ids[0]], B = dedos[ids[1]]; pinca = { d0: Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, z0: AMB.zoom }; return; }
      if (AMB.mosAberto) { AMB.mosAberto = false; painelMostrar(); }
      if (AMB.ferr) { var k = AMB.ferr; AMB.ferr = null; aplicarBib(k, e); return; }
      if (AMB.editPar) {
        if (AMB.tool === 'parede' || AMB.tool === 'medir') { var p0 = AMB.tool === 'parede' ? pontoParede(ponto(e)) : ponto(e); AMB.medida = null; AMB.desenho = { t: AMB.tool, x0: p0[0], y0: p0[1], x1: p0[0], y1: p0[1] }; arrA = { t: 'desenho', mov: false, x: e.clientX, y: e.clientY }; return; }
        var wl0 = e.target.closest('[data-amwl]'); AMB.selP = wl0 ? +wl0.getAttribute('data-amwl') : -1; AMB.medida = null; desenhar(); return; }
      var pcG = e.target.closest('[data-ampc]'), wl = e.target.closest('[data-amwl]'), ed = AMB.modo === 'planta' ? e.target.closest('[data-amed]') : null;
      if (ed) { var pr0 = ed.getAttribute('data-amed').split('|'); arrA = { t: 'borda', i: +pr0[0], k: pr0[1], x: e.clientX, y: e.clientY, mov: false }; return; }
      if (pcG) { var i = +pcG.getAttribute('data-ampc'), pc = d.pecas[i], ps0 = d.amb.pos[pc.id]; if (AMB.sel !== i || AMB.selP !== -1) { AMB.sel = i; AMB.selP = -1; if (estreito()) AMB.painel = null; painelFly(); painelProp(); status(); }
        arrA = { t: 'pc', i: i, x: e.clientX, y: e.clientY, X: ps0.x, Y: ps0.y, mov: false, p0: AMB.modo === '3d' ? ponto(e, ambAlt(pc)) : null }; render(); return; }
      arrA = { t: AMB.modo === '3d' ? 'orb' : 'nada', x: e.clientX, y: e.clientY, yaw: AMB.yaw, pit: AMB.pit, mov: false, wl: wl ? +wl.getAttribute('data-amwl') : -1 };
    });
    cv.addEventListener('pointermove', function (e) {
      if (dedos[e.pointerId]) dedos[e.pointerId] = [e.clientX, e.clientY];
      if (pinca) { var ids = Object.keys(dedos); if (ids.length < 2) return; var A = dedos[ids[0]], B = dedos[ids[1]]; AMB.zoom = Math.max(0.4, Math.min(4, pinca.z0 * Math.hypot(A[0] - B[0], A[1] - B[1]) / pinca.d0)); if (!pinca.raf) pinca.raf = requestAnimationFrame(function () { if (pinca) pinca.raf = 0; render(); }); return; }
      if (!arrA) return; var dx = e.clientX - arrA.x, dy = e.clientY - arrA.y; if (!arrA.mov && Math.hypot(dx, dy) < 6) return; arrA.mov = true;
      if (arrA.t === 'orb') { AMB.yaw = arrA.yaw - dx * 0.008; AMB.pit = Math.max(0.12, Math.min(1.35, arrA.pit + dy * 0.006)); }
      else if (arrA.t === 'desenho') { var dw = AMB.desenho, p = ponto(e); if (dw.t === 'parede') { p = pontoParede(p); if (Math.abs(p[0] - dw.x0) >= Math.abs(p[1] - dw.y0)) p[1] = dw.y0; else p[0] = dw.x0; } dw.x1 = p[0]; dw.y1 = p[1]; }
      else if (arrA.t === 'pc') { var pc = d.pecas[arrA.i], nx, ny; if (arrA.p0) { var p1 = ponto(e, ambAlt(pc)); nx = arrA.X + p1[0] - arrA.p0[0]; ny = arrA.Y + p1[1] - arrA.p0[1]; } else { nx = arrA.X + dx / esc0; ny = arrA.Y + dy / esc0; } encaixar(pc, d.amb.pos[pc.id], nx, ny); }
      else return;
      if (!arrA.raf) arrA.raf = requestAnimationFrame(function () { if (arrA) arrA.raf = 0; render(); });
    });
    var fim = function (e) { delete dedos[e.pointerId]; if (pinca) { if (Object.keys(dedos).length < 2) pinca = null; return; }
      if (!arrA) return; var t = arrA; arrA = null;
      if (t.t === 'desenho') { var dw = AMB.desenho; AMB.desenho = null; var L = Math.hypot(dw.x1 - dw.x0, dw.y1 - dw.y0);
        if (L >= 10) { if (dw.t === 'medir') AMB.medida = { x0: dw.x0, y0: dw.y0, x1: dw.x1, y1: dw.y1 }; else { var ult = d.amb.paredes.filter(function (w) { return !w.perim; }).slice(-1)[0]; d.amb.paredes.push({ id: uid(), x0: dw.x0, y0: dw.y0, x1: dw.x1, y1: dw.y1, h: ult ? ult.h : (d.amb.hPar || 260), e: 15 }); AMB.selP = d.amb.paredes.length - 1; AMB.tool = 'sel'; reAuto(); salvar(); } }
        desenhar(); return; }
      if (t.t === 'borda') { if (!t.mov) { var pcB = d.pecas[t.i]; AMB.sel = t.i; AMB.selP = -1; tocarPeca({ i: t.i, t: t.k === 'T' ? 'eT' : t.k === 'F' ? 'eF' : 'e' + t.k }); pcB.bordaManual = true; salvar(); } desenhar(); return; }
      if (t.t === 'pc') { if (t.mov) { reAuto(); salvar(); } desenhar(); return; }
      if (!t.mov) { if (t.wl >= 0) { AMB.selP = t.wl; AMB.sel = -1; } else { AMB.sel = -1; AMB.selP = -1; } desenhar(); return; }
      status(); };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); AMB.zoom = Math.max(0.4, Math.min(4, AMB.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); render(); }, { passive: false });
    v.addEventListener('click', async function (e) {
      var rl = e.target.closest('[data-rail]'); if (rl) { var r = rl.getAttribute('data-rail'); if (r === 'par') { AMB.editPar = true; AMB.tool = 'sel'; AMB.sel = -1; AMB.selP = -1; AMB.painel = null; AMB.medida = null; } else { AMB.painel = AMB.painel === r ? null : r; if (estreito()) { AMB.sel = -1; AMB.selP = -1; } } desenhar(); return; }
      var tl = e.target.closest('[data-tool]'); if (tl) { AMB.tool = tl.getAttribute('data-tool'); AMB.selP = -1; AMB.medida = null; desenhar(); return; }
      var mo = e.target.closest('[data-mos]'); if (mo) { var mk = mo.getAttribute('data-mos'); AMB.mostrar[mk] = !AMB.mostrar[mk]; painelMostrar(); render(); return; }
      var li = e.target.closest('[data-li]'); if (li) { AMB.sel = +li.getAttribute('data-li'); AMB.selP = -1; if (estreito()) AMB.painel = null; desenhar(); return; }
      var lw = e.target.closest('[data-lw]'); if (lw) { AMB.selP = +lw.getAttribute('data-lw'); AMB.sel = -1; if (estreito()) AMB.painel = null; desenhar(); return; }
      var bd = e.target.closest('[data-bd]'); if (bd) { var pcb = d.pecas[AMB.sel]; if (!pcb) return; var pa = bd.getAttribute('data-bd').split('|'), l = pa[0], val = pa[1]; pcb.bordaManual = true;
        if (l === 'T') { pcb.frF = val === 'fr'; } else if (l === 'F') { pcb.bF = val === 'sa'; } else { pcb['fr' + l] = val === 'fr'; pcb['b' + l] = val === 'sa'; }
        if (val === 'fr' && !(num(pcb.fr) > 0)) pcb.fr = 10; if (val === 'sa' && (!pcb.saia || pcb.saia === 'nenhuma')) pcb.saia = 'reta'; salvar(); desenhar(); return; }
      var b = e.target.closest('[data-am]'); if (!b) return; var k = b.getAttribute('data-am'), pc = d.pecas[AMB.sel], a = d.amb;
      if (k === 'sair') { salvar(); v.remove(); desenharCv(); atualizarPainel(); return; }
      if (k === 'parFim') { AMB.editPar = false; AMB.tool = 'sel'; AMB.selP = -1; AMB.medida = null; AMB.desenho = null; reAuto(); salvar(); desenhar(); return; }
      if (k === 'parEd') { AMB.editPar = true; AMB.tool = 'sel'; AMB.sel = -1; AMB.painel = null; desenhar(); return; }
      if (k === 'planta' || k === '3d') { AMB.modo = k; desenhar(); return; }
      if (k === 'enq') { AMB.zoom = 1; if (AMB.modo === '3d') { AMB.yaw = -0.55; AMB.pit = 0.62; } render(); return; }
      if (k === 'mos') { AMB.mosAberto = !AMB.mosAberto; painelMostrar(); return; }
      if (k === 'flyX') { AMB.painel = null; desenhar(); return; }
      if (k === 'propX') { AMB.sel = -1; AMB.selP = -1; desenhar(); return; }
      if (/^piso:/.test(k)) { a.piso = k.slice(5); salvar(); desenhar(); return; }
      if (k === 'sup:tubo' || k === 'sup:perfil') { a.sup = k.slice(4); salvar(); desenhar(); return; }
      if (/^ph:/.test(k)) { var wq = a.paredes[AMB.selP]; if (!wq) return; var hv = k.slice(3); wq.h = hv === 'full' ? (a.hPar || 260) : +hv; reAuto(); salvar(); desenhar(); return; }
      if (k === 'parApagar') { var w = a.paredes[AMB.selP]; if (w && !w.perim) { a.paredes.splice(AMB.selP, 1); AMB.selP = -1; } reAuto(); salvar(); desenhar(); return; }
      if (!pc) return; var ps0 = a.pos[pc.id];
      if (k === 'auto') { pc.bordaManual = !pc.bordaManual; if (!pc.bordaManual) ambAutoBordas(d, pc); salvar(); desenhar(); return; }
      if (k === 'pe:quadrado' || k === 'pe:organico') pc.peTipo = k.slice(3);
      else if (k === 'pe:lado') pc.pe = pc.pe === 'dir' ? 'esq' : 'dir';
      else if (k === 'pe:tirar') pc.pe = 'nenhum';
      else if (k === 'pe:por') { pc.pe = 'dir'; pc.peAlt = Math.max(10, ambAlt(pc) - 2); pc.peTipo = pc.peTipo || 'quadrado'; }
      else if (k === 'girar') { var bb0 = ambTam(pc, ps0.r || 0), cx0 = ps0.x + bb0.w / 2, cy0 = ps0.y + bb0.h / 2; ps0.r = ((ps0.r || 0) + 1) % 4; var bb1 = ambTam(pc, ps0.r); encaixar(pc, ps0, cx0 - bb1.w / 2, cy0 - bb1.h / 2); }
      else if (k === 'editar') { salvar(); v.remove(); st.sel = AMB.sel; desenharCv(); atualizarPainel(); return; }
      else if (k === 'dup') { var c = JSON.parse(JSON.stringify(pc)); c.id = uid(); d.pecas.push(c); var bb3 = ambTam(c, ps0.r || 0); a.pos[c.id] = { x: ps0.x, y: ps0.y, r: ps0.r || 0 }; encaixar(c, a.pos[c.id], ps0.x + bb3.w, ps0.y); AMB.sel = d.pecas.length - 1; }
      else if (k === 'apagar') { if (!(await hrPergunta('Excluir ' + nomePeca(pc) + ' do projeto?'))) return; delete a.pos[pc.id]; d.pecas.splice(AMB.sel, 1); AMB.sel = -1; }
      reAuto(); salvar(); desenhar();
    });
    var rz = function () { if (document.getElementById('ambTela')) render(); else window.removeEventListener('resize', rz); }; window.addEventListener('resize', rz);
    setTimeout(desenhar, 30);
  }
  function ferramentasHtml() {
    var d = st.d, rs = resumo(d);
    return '<div class="des-sec"><h4>' + ic('ferramenta') + ' Ferramentas</h4><span class="des-l">Vista da folha</span><div class="des-ch">' + [['planta', '' + ic('planta') + ' Planta técnica'], ['3d', '' + ic('cubo') + ' 3D']].map(function (v) { var on = (d.vista || 'planta') === v[0]; return '<button type="button" data-vistaf="' + v[0] + '" class="' + (on ? 'on' : '') + '">' + v[1] + '</button>'; }).join('') + '</div>'
      + '<div class="des-g" style="margin-top:9px"><div class="des-res"><b>' + f1(Math.round(rs.m2 * 100) / 100) + '</b><span>m² de pedra</span></div><div class="des-res"><b>' + f1(Math.round(rs.saia * 10) / 10) + '</b><span>m de sainha</span></div><div class="des-res"><b>' + f1(Math.round(rs.fr * 10) / 10) + '</b><span>m de frontão</span></div></div>'
      + '<button class="des-bt des-bt2" data-acao="planoc" style="margin-top:9px">' + ic('chapa') + ' Plano de corte nas chapas</button></div>';
  }
  function rebHtml(pc) { // v606: área molhada fácil — tipo, posição (centralizada na cuba ou medida do canto), tamanhos prontos
    var rb = pc.reb || {}; if (!rb.on) return '';
    var nrm = rb.tipo === 'normal', temC = pc.cuba && pc.cuba.tipo && pc.cuba.tipo !== 'nenhuma', centro = vazio(rb.x), h = '<div class="des-blk">';
    h += '<div class="des-blk-t">' + ic('pia') + ' Área molhada (rebaixo)</div>';
    h += '<span class="des-l">Tipo</span>' + chips('reb.tipo', nrm ? 'normal' : 'americano', [['americano', 'Americano'], ['normal', 'Normal (até a sainha)']]);
    h += '<span class="des-l" style="margin-top:10px">Posição</span><div class="des-ch"><button type="button" data-rebpos="centro" class="' + (centro ? 'on' : '') + '">' + (centro ? ic('check') + ' ' : '') + (temC ? 'Centralizada na cuba' : 'No meio da bancada') + '</button><button type="button" data-rebpos="canto" class="' + (!centro ? 'on' : '') + '">' + (!centro ? ic('check') + ' ' : '') + 'Medir do canto</button></div>';
    if (centro) h += '<div class="des-ok">' + ic('check') + ' ' + (temC ? 'A área molhada acompanha a cuba sozinha: mudou a cuba, ela vai junto.' : 'Fica no meio da bancada.') + '</div>';
    else {
      var g = geo(pc), r = recortes(pc, g).filter(function (q) { return q.t === 'reb'; })[0], ref = rb.ref === 'dir' ? 'dir' : 'esq', ctr = r ? Math.round((ref === 'dir' ? g.A - (r.x0 + r.x1) / 2 : (r.x0 + r.x1) / 2) * 10) / 10 : '';
      h += chips('reb.ref', ref, [['esq', ic('cantoE') + ' Canto esquerdo'], ['dir', ic('cantoD') + ' Canto direito']]) + '<div style="margin-top:6px">' + campoN('_rebC', 'Centro da área molhada (cm do canto da parede)', ctr) + '</div>';
    }
    h += '<span class="des-l" style="margin-top:10px">Comprimento</span>' + rapidos('reb.c', rb.c, [100, 120, 130, 150], ' cm');
    if (!nrm) h += '<span class="des-l" style="margin-top:8px">Largura</span>' + rapidos('reb.l', rb.l, [40, 45, 48, 50], ' cm');
    h += '<details class="des-out"><summary>Outra medida</summary><div class="des-g2">' + campoN('reb.c', 'Comprimento', rb.c) + (nrm ? '<div></div>' : campoN('reb.l', 'Largura', rb.l)) + '</div></details>';
    return h + '<div class="des-dica">' + (nrm ? 'Normal: a pedra do rebaixo fica 2 cm mais baixa, cortada até a sainha (sai em 3 pedras, ou 2 se encostar na lateral).' : 'Americano: a pedra continua inteira e o rebaixo fica embutido nela.') + '</div></div>';
  }
  function painel() {
    var d = st.d, ps = d.pecas || [], h = '<div id="desCvSlot"></div>';
    if (st.sel >= ps.length) st.sel = ps.length - 1; if (st.sel < 0 && ps.length) st.sel = 0;
    if (!ps.length) h += '<div class="des-sec"><h4>' + ic('modulos') + ' Escolha um módulo</h4><button class="des-bt des-bt2" data-acao="ia" style="margin:0 0 10px">' + ic('camera') + ' Ou desenhe por foto ou rabisco</button>' + modsHtml(true) + '<div class="des-dica">Depois é só tocar no desenho: arrastar a cuba, o rebaixo e o cooktop, e tocar nos números para mudar as medidas.</div></div>';
    else {
      h = '<div id="desCvSlot"></div><div class="des-sec des-cli"><div class="des-g2" style="margin-top:0">' + campo('cliente', 'Cliente', d.cliente) + campo('material', 'Material', d.material, false, 'ex.: preto São Gabriel') + '</div></div>'; // v590: cliente e material primeiro
      h += barraPeca(ps[st.sel], st.sel); // v588: ferramentas (vista, m², plano de corte) ficam em "Todas as opções"
      h += st.add ? '<div class="des-sec"><h4>' + ic('plus') + ' Adicionar peça <button class="des-x" data-acao="add" style="margin-left:auto;border-color:var(--hbd2);color:var(--hac)">Fechar</button></h4>' + modsHtml(false) + '<button class="des-bt des-bt2" data-acao="ia" style="margin-top:10px">' + ic('camera') + ' Por foto ou rabisco</button></div>'
        : '<button class="des-bt des-bt2 des-bt-add" data-acao="add" style="margin:0 0 10px">' + ic('plus') + ' Adicionar outra peça</button>';
    }
    if (!ps.length) h += '<div class="des-sec"><div class="des-g2" style="margin-top:0">' + campo('cliente', 'Cliente', d.cliente) + campo('material', 'Material', d.material, false, 'ex.: preto São Gabriel') + '</div></div>';
    h += '<div class="des-g2 des-dupla" style="margin:0 0 10px"><button class="des-bt des-bt2' + (st.esc ? ' on' : '') + '" data-acao="esc" style="margin:0">' + (st.esc ? '' + ic('chevD') + ' Esconder texto' : '' + ic('lapis') + ' Escrever ou ditar') + '</button>'
      + '<button class="des-bt des-bt2' + (st.det ? ' on' : '') + '" data-acao="det" style="margin:0">' + (st.det ? '' + ic('chevD') + ' Esconder opções' : '' + ic('ajustes') + ' Todas as opções') + '</button></div>';
    if (st.esc) h += '<div class="des-sec"><h4>' + ic('lapis') + ' Escreva o projeto</h4><textarea class="des-ta des-txt" data-f="texto" placeholder="Escreva como você fala. Ex.:\nCozinha em L 250 x 100, perna esquerda, sainha 45, frontão 10, rebaixo americano 120x48, cuba a 155 do canto esquerdo">' + esc(d.texto || '') + '</textarea>'
      + '<div class="des-dica">' + ic('micro') + ' Pode ditar pelo microfone do teclado. Uma peça por linha. (Escrever troca as peças do desenho.)</div><div id="desEnt">' + entendiHtml() + '</div>'
      + '<details class="des-ex"><summary>Ver exemplos</summary>' + EXEMPLOS.map(function (x, i) { return '<div class="des-exi" data-ex="' + i + '">' + esc(x).replace(/\n/g, '<br>') + '</div>'; }).join('') + '</details></div>';
    if (!st.det) return h;
    if (ps.length) h += ferramentasHtml();
    h += '<div class="des-sec"><span class="des-l">Descrição na folha (vazio = escrevo sozinho)</span><textarea class="des-ta" data-f="desc" placeholder="' + esc(descAuto(d)) + '">' + esc(d.desc || '') + '</textarea></div>';
    h += ps.map(painelPeca).join('');
    h += '<div class="des-sec"><h4>Observações gerais</h4><textarea class="des-ta" data-f="obs" placeholder="Uma por linha. Ex.: Área molhada 130x48">' + esc(d.obs || '') + '</textarea></div>';
    var pcs = []; ps.forEach(function (pc) { corte(pc).forEach(function (x) { x.de = nomePeca(pc); pcs.push(x); }); });
    h += '<div class="des-sec"><h4>Lista de peças para o corte</h4>' + (pcs.length ? pcs.map(function (p) { return '<div class="des-pc"><span>' + (p.qtd > 1 ? p.qtd + '× ' : '') + esc(p.nome) + (ps.length > 1 && p.nome.indexOf(p.de) < 0 ? ' <span class="des-sub">(' + esc(p.de) + ')</span>' : '') + '</span><b>' + f1(p.c) + ' × ' + f1(p.l) + '</b></div>'; }).join('') : '<div class="des-dica">Sem peças.</div>') + '</div>';
    h += '<button class="des-bt des-bt2" data-acao="apagar" style="background:transparent;border:1px solid rgba(239,68,68,.35);color:#f87171">Apagar este desenho</button>';
    return h;
  }
  // ── no próprio desenho: arrastar recortes e tocar nas medidas ──
  var NDIM = { A: 'Comprimento', p: 'Largura', B: 'Perna do L (sem a largura da pia)', pB: 'Largura da perna', H: 'Altura', prof: 'Profundidade', fr: 'Altura do frontão', peAlt: 'Altura do pé' };
  function pedirNum(rot, v, cb) {
    var o = document.createElement('div'); o.className = 'des-num';
    o.innerHTML = '<div class="cx"><div class="t">' + esc(rot) + ' (cm)</div><input type="text" inputmode="decimal" value="' + esc(v) + '"><div class="b"><button type="button" data-n="0">Cancelar</button><button type="button" data-n="1" class="ok">OK</button></div></div>';
    document.body.appendChild(o);
    var t0 = Date.now(); // v556: o toque que abriu a caixinha não pode fechá-la (no tablet o "click" do mesmo toque caía no fundo e fechava na hora)
    var inp = o.querySelector('input'), fim = function (ok) { var x = num(inp.value, NaN); o.remove(); if (ok && isFinite(x) && x > 0) cb(Math.round(x * 10) / 10); };
    setTimeout(function () { inp.focus(); inp.select(); }, 30);
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) fim(b.getAttribute('data-n') === '1'); else if (e.target === o && Date.now() - t0 > 450) fim(false); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') fim(true); if (e.key === 'Escape') fim(false); });
  }
  function tocarDim(key) {
    var pr = key.split('|'), i = +pr[0], k = pr[1], pc = st.d.pecas[i]; if (!pc) return;
    var rot = (pc.tipo === 'L' && k === 'A' ? 'Comprimento do fundo' : pc.tipo === 'nicho' && k === 'A' ? 'Largura' : NDIM[k] || k) + ' — ' + nomePeca(pc);
    st.sel = i;
    if (k === 'rebl') { // v589: largura da área molhada (rebaixo americano)
      var gl = geo(pc), rl0 = recortes(pc, gl).filter(function (r) { return r.t === 'reb'; })[0]; if (!rl0) return;
      pedirNum('Largura do rebaixo (área molhada)', Math.round((rl0.y1 - rl0.y0) * 10) / 10, function (v) { pc.reb.l = v; desenharCv(); atualizarPainel(); });
      return;
    }
    if (k === 'Lf') { pedirNum('Pedra da pia (fundo) — ' + nomePeca(pc), Math.round((num(pc.A) - num(pc.pB, num(pc.p))) * 10) / 10, function (v) { pc.A = v + num(pc.pB, num(pc.p)); desenharCv(); atualizarPainel(); }); return; } // v594
    if (k === 'cubx') { var gx = geo(pc), Rx = recortes(pc, gx), cbx = Rx.filter(function (r) { return r.t === 'cuba'; })[0], rbx = Rx.filter(function (r) { return r.t === 'reb'; })[0], mx0 = gx.main;
      if (cbx) { var cc0 = pc.cuba, rf = !vazio(cc0.x) ? (cc0.ref === 'dir' ? 'dir' : 'esq') : (gx.A - cbx.cx < cbx.cx ? 'dir' : 'esq'); pedirNum('Centro da cuba a partir do canto da parede (' + (rf === 'dir' ? 'direito' : 'esquerdo') + ')', Math.round((rf === 'dir' ? gx.A - cbx.cx : cbx.cx) * 10) / 10, function (v) { cc0.ref = rf; cc0.x = v; if (pc.reb && pc.reb.on) pc.reb.x = ''; desenharCv(); atualizarPainel(); }); }
      else if (rbx) { var rr0 = pc.reb, rc0 = rbx.x1 - rbx.x0, rf2 = rr0.ref === 'dir' ? 'dir' : 'esq'; pedirNum('Centro da área molhada a partir do canto ' + (rf2 === 'dir' ? 'direito' : 'esquerdo'), Math.round((rf2 === 'dir' ? gx.A - (rbx.x0 + rbx.x1) / 2 : (rbx.x0 + rbx.x1) / 2) * 10) / 10, function (v) { rr0.ref = rf2; rr0.x = Math.max(0, v - rc0 / 2); desenharCv(); atualizarPainel(); }); }
      return; }
    if (k === 'cookx') { pedirNum('Centro do cooktop a partir do canto esquerdo', num(pc.cook.x, 0) || Math.round(recortes(pc, geo(pc)).filter(function (r) { return r.t === 'cook'; })[0].cx), function (v) { pc.cook.x = v; desenharCv(); atualizarPainel(); }); return; } // v597
    if (k === 'Lp') { pedirNum('Pedra da perna — ' + nomePeca(pc), num(pc.B) + num(pc.p), function (v) { pc.B = Math.max(5, v - num(pc.p)); desenharCv(); atualizarPainel(); }); return; } // v593
    if (/^(rx0|rx1|rebc)$/.test(k)) { // medidas da área molhada
      var g = geo(pc), rb = recortes(pc, g).filter(function (r) { return r.t === 'reb'; })[0]; if (!rb) return;
      var at = k === 'rx0' ? rb.x0 - g.main.x0 : k === 'rebc' ? rb.x1 - rb.x0 : g.main.x1 - rb.x1;
      pedirNum(k === 'rx0' ? 'Da esquerda até o rebaixo' : k === 'rebc' ? 'Comprimento do rebaixo (área molhada)' : 'Do rebaixo até a direita', Math.round(at * 10) / 10, function (v) {
        if (k === 'rx0') { pc.reb.ref = 'esq'; pc.reb.x = v + g.main.x0; } else if (k === 'rebc') { pc.reb.c = v; if (pc.reb.ref === 'dir') pc.reb.x = g.A - rb.x1; else pc.reb.x = rb.x0; } else { pc.reb.ref = 'dir'; pc.reb.x = v + (g.A - g.main.x1); }
        var c = pc.cuba || {}, cb = recortes(pc, g).filter(function (r) { return r.t === 'cuba'; })[0]; if (cb && cb.cx > rb.x0 && cb.cx < rb.x1) c.x = ''; // a cuba acompanha o rebaixo desenharCv(); atualizarPainel();
      });
      return;
    }
    pedirNum(rot, num(pc[k]), function (v) { if (k === 'p' && pc.tipo === 'L' && (vazio(pc.pB) || Math.abs(num(pc.pB) - num(pc.p, 60)) < 0.01)) pc.pB = ''; pc[k] = v; desenharCv(); atualizarPainel(); });
  }
  var arr = null, arrRaf = 0;
  function dicaArr(t) { var d = document.getElementById('desTip'); if (!d) return; d.textContent = t || ''; d.style.display = t ? 'block' : 'none'; }
  function moverRecorte(a, dx) {
    var pc = st.d.pecas[a.i], g = geo(pc), m = g.main, c = pc.cuba || {}, cl = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }, v = a.ini + dx, t;
    if (a.t === 'hA') { var sg = pc.tipo === 'L' && pc.perna !== 'esq' ? -1 : 1; v = Math.round(Math.max(30, Math.min(600, a.ini + sg * dx))); pc.A = v; return (pc.tipo === 'L' ? 'Fundo: ' : 'Comprimento: ') + f1(v) + ' cm'; } // v579: esticar
    if (a.t === 'hB') { v = Math.round(Math.max(20, Math.min(500, a.ini - dx))); pc.B = v; return 'Perna: ' + f1(v) + ' cm'; }
    if (a.t === 'cuba') { var w2 = num(c.w, 40) / 2; v = Math.round(cl(v, m.x0 + 3 + w2, m.x1 - 3 - w2)); if (c.ref === 'dir') { c.x = Math.round(g.A - v); t = 'Cuba: centro a ' + f1(c.x) + ' cm do canto direito'; } else { c.ref = 'esq'; c.x = v; t = 'Cuba: centro a ' + f1(v) + ' cm do canto esquerdo'; } }
    else if (a.t === 'reb') { var rc = Math.max(10, num(pc.reb.c, 120)), mg = rebNormal(pc) ? 0 : 3; v = Math.round(cl(v, m.x0 + mg, m.x1 - mg - rc)); if (mg === 0) { if (v - m.x0 < 3) v = m.x0; if (m.x1 - v - rc < 3) v = m.x1 - rc; } if (pc.reb.ref === 'dir') { pc.reb.x = Math.round(g.A - v - rc); t = 'Rebaixo: começa a ' + f1(pc.reb.x) + ' cm do canto direito'; } else { pc.reb.x = v; t = 'Rebaixo: começa a ' + f1(v) + ' cm do canto esquerdo'; } if (a.cIni != null) { var ncx = Math.round(a.cIni + (v - a.ini)); c.x = c.ref === 'dir' ? Math.round(g.A - ncx) : ncx; } }
    else if (pc.cook.lado === 'perna' && pc.tipo === 'L') { var pb = pernaBox(pc, g.A, g.p), k3 = Math.max(10, num(pc.cook.w, 56)) / 2; v = Math.round(cl(v, pb.y0 + 3 + k3, pb.y1 - 3 - k3)); pc.cook.y = v - pb.y0; t = 'Cooktop: centro a ' + f1(v - pb.y0) + ' cm da ponta da perna'; }
    else { var k2 = Math.max(10, num(pc.cook.w, 56)) / 2; v = Math.round(cl(v, m.x0 + 3 + k2, m.x1 - 3 - k2)); pc.cook.x = v; t = 'Cooktop: centro a ' + f1(v) + ' cm do canto esquerdo'; }
    return t;
  }
  function tocarPeca(a) { // v579: tocar na perna vira o L; tocar na borda liga/desliga frontão e sainha
    var pc = st.d.pecas[a.i]; if (!pc) return; var t = a.t, msg = ''; if (/^e/.test(t)) pc.bordaManual = true;
    if (t === 'perna') { pc.perna = pc.perna === 'esq' ? 'dir' : 'esq'; var fe = pc.frE; pc.frE = pc.frD; pc.frD = fe; var be = pc.bE; pc.bE = pc.bD; pc.bD = be; if (pc.cuba && pc.cuba.ref) pc.cuba.ref = pc.cuba.ref === 'dir' ? 'esq' : 'dir'; msg = 'Perna virada para a ' + (pc.perna === 'esq' ? 'esquerda' : 'direita'); }
    else if (t === 'eF') { pc.bF = !ladoSaia(pc, 'F'); if (pc.bF && (pc.saia === 'nenhuma' || !pc.saia)) pc.saia = 'reta'; msg = pc.bF ? 'Sainha na frente: sim' : 'Sainha na frente: não'; }
    else if (t === 'eT') { pc.frF = !pc.frF; if (pc.frF && !(num(pc.fr) > 0)) pc.fr = 10; msg = pc.frF ? 'Frontão no fundo: sim' : 'Frontão no fundo: não'; }
    else { var l = t === 'eE' ? 'E' : 'D', fk = 'fr' + l, temFr = !!pc[fk], temSa = ladoSaia(pc, l);
      if (!temFr && !temSa) { pc[fk] = true; pc['b' + l] = false; if (!(num(pc.fr) > 0)) pc.fr = 10; msg = 'Lado ' + (l === 'E' ? 'esquerdo' : 'direito') + ': frontão'; }
      else if (temFr) { pc[fk] = false; pc['b' + l] = true; msg = 'Lado ' + (l === 'E' ? 'esquerdo' : 'direito') + ': sainha'; }
      else { pc[fk] = false; pc['b' + l] = false; msg = 'Lado ' + (l === 'E' ? 'esquerdo' : 'direito') + ': sem nada (encosta na parede)'; } }
    st.sel = a.i; desenharCv(); atualizarPainel(); dicaArr(msg); clearTimeout(st.tmTip); st.tmTip = setTimeout(function () { dicaArr(''); }, 1800);
  }
  function ligarDesenho(cv) {
    if (cv.__lig) return; cv.__lig = 1;
    cv.addEventListener('touchstart', function (e) { if (e.target.closest && e.target.closest('[data-rc]')) e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerdown', function (e) {
      var hit = e.target.closest('[data-rc]'); if (!hit) return;
      var pr = hit.getAttribute('data-rc').split('|'), i = +pr[0], t = pr[1], pc = st.d.pecas[i], sv = cv.querySelector('svg'), L = st.lay[i]; if (!pc || !sv || !L) return;
      if (/^(hA|hB|perna|eF|eT|eE|eD)$/.test(t)) { e.preventDefault(); var dA0 = hit.getAttribute('data-dir'); arr = { i: i, t: t, id: e.pointerId, x0: e.clientX, y0: e.clientY, dir: dA0 ? dA0.split(',').map(Number) : null, k: sv.getBoundingClientRect().width / FW, s: L.s, ini: t === 'hA' ? num(pc.A) : t === 'hB' ? num(pc.B) : 0, mov: false, toque: !/^h/.test(t) }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} return; } // v579
      var R = recortes(pc, geo(pc)), r = R.filter(function (x) { return x.t === t; })[0], cb = R.filter(function (x) { return x.t === 'cuba'; })[0]; if (!r) return;
      e.preventDefault();
      var dA = hit.getAttribute('data-dir'), dv = dA ? dA.split(',').map(Number) : null;
      arr = { i: i, t: t, id: e.pointerId, x0: e.clientX, y0: e.clientY, dir: dv, k: sv.getBoundingClientRect().width / FW, s: L.s, ini: t === 'reb' ? r.x0 : r.perna ? r.cy : r.cx, mov: false, cIni: t === 'reb' && cb && !vazio((pc.cuba || {}).x) && cb.x0 >= r.x0 - 1 && cb.x1 <= r.x1 + 1 ? cb.cx : null };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!arr || e.pointerId !== arr.id) return; var dpx = e.clientX - arr.x0, dpy = e.clientY - arr.y0;
      if (!arr.mov && Math.abs(dpx) < 5 && Math.abs(dpy) < 5) return; if (arr.toque) { if (Math.abs(dpx) > 12 || Math.abs(dpy) > 12) arr.cancel = true; return; } arr.mov = true; e.preventDefault();
      var tx = arr.dir ? moverRecorte(arr, (dpx * arr.dir[0] + dpy * arr.dir[1]) / ((arr.dir[0] * arr.dir[0] + arr.dir[1] * arr.dir[1]) || 1) / arr.k) : moverRecorte(arr, dpx / (arr.k * arr.s)); // v578: na perna, arrasta ao longo dela
      if (!arrRaf) arrRaf = requestAnimationFrame(function () { arrRaf = 0; desenharCv(); dicaArr(arr ? tx : ''); });
    });
    var solta = function (e) {
      if (!arr || e.pointerId !== arr.id) return; var a = arr; arr = null;
      if (a.toque) { if (!a.cancel) tocarPeca(a); return; } // v579
      if (!a.mov) { st.sel = a.i; desenharCv(); atualizarPainel(); dicaArr(a.t === 'cuba' ? 'Arraste para os lados para mudar a cuba de lugar' : a.t === 'reb' ? 'Arraste para os lados para mudar o rebaixo de lugar' : 'Arraste para os lados para mudar o cooktop de lugar'); }
      else { if (st.sel !== a.i) st.sel = a.i; desenharCv(); atualizarPainel(); var tp = document.getElementById('desTip'); dicaArr(tp && tp.textContent); }
      clearTimeout(st.tmTip); st.tmTip = setTimeout(function () { dicaArr(''); }, 1800);
    };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
  }
  function menuEnviar() { // v588: um botão só abre as opções de envio
    var v = document.getElementById('desEnv'); if (v) { v.remove(); return; }
    var o = document.createElement('div'); o.id = 'desEnv'; o.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.55);display:flex;align-items:flex-end';
    var it = [['func', '' + ic('pessoa') + '', 'Mandar ao funcionário', 'ficha técnica para cortar e fazer'], ['prod', '' + ic('fabrica') + '', 'Mandar para a produção', 'cada peça vira uma tarefa'], ['cli', '' + ic('celular') + '', 'Mandar ao cliente', 'desenho limpo, sem lista de corte'], ['png', '' + ic('imagem') + '', 'Salvar imagem', 'para mandar por onde quiser'], ['a4', '' + ic('impressora') + '', 'Imprimir (A4)', '']];
    o.innerHTML = '<div style="width:100%;background:var(--hb);border-top:1px solid var(--hbd2);border-radius:22px 22px 0 0;padding:10px 14px max(18px,env(safe-area-inset-bottom));font-family:Outfit,sans-serif"><div style="width:44px;height:5px;border-radius:3px;background:#4a3f28;margin:2px auto 12px"></div>'
      + it.map(function (x) { return '<button data-env="' + x[0] + '" style="display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:var(--hs1);border:1px solid var(--hbd2);border-radius:14px;padding:14px;margin-bottom:8px;color:var(--ht);font-family:inherit;cursor:pointer"><span style="font-size:1.5rem">' + x[1] + '</span><span><b style="display:block;font-size:1rem">' + x[2] + '</b>' + (x[3] ? '<small style="color:var(--ht3)">' + x[3] + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
    o.onclick = function (e) { var b = e.target.closest('[data-env]'); o.remove(); if (!b) return; var t = document.querySelector('#hrDes [data-acao="' + b.getAttribute('data-env') + '"]'); if (!t) { t = document.createElement('button'); t.setAttribute('data-acao', b.getAttribute('data-env')); t.style.display = 'none'; document.getElementById('hrDes').appendChild(t); } t.click(); };
    document.body.appendChild(o);
  }
  function autoSalvar() { if (st.tela !== 'editor' || !st.d) return; clearTimeout(st.tmSv); st.tmSv = setTimeout(function () { try { guardar(st.d); var e = document.getElementById('desSalvo'); if (e) { e.textContent = 'salvo'; clearTimeout(st.tmSv2); st.tmSv2 = setTimeout(function () { e.textContent = ''; }, 1800); } } catch (er) {} }, 900); } // v588: salva sozinho
  function telaEditor() {
    var m = document.getElementById('desMain'); if (!m) return;
    m.innerHTML = '<div class="des-cv" id="desCv"></div><div class="des-pn" id="desPn">' + painel() + '</div>'; // v588: 3D vai na barra de baixo // v580
    var bar = document.getElementById('desBar'); if (bar) bar.style.display = 'flex';
    encaixarCv(); desenharCv();
  }
  function encaixarCv() { var cv = document.getElementById('desCv'), sl = document.getElementById('desCvSlot'), m = document.getElementById('desMain'); if (!cv) return; if (innerWidth < 900 && sl) { if (cv.parentNode !== sl) { sl.appendChild(cv); cv.style.marginBottom = '10px'; } } else if (m && cv.parentNode !== m) m.insertBefore(cv, m.firstChild); }
  function desenharCv() {
    var cv = document.getElementById('desCv'); if (!cv) return; var tp = document.getElementById('desTip'), tt = tp && tp.style.display === 'block' ? tp.textContent : '';
    INTER = true; st.lay = {}; var sv; try { sv = folhaSvg(st.d); } finally { INTER = false; }
    cv.innerHTML = sv + '<button type="button" class="lupa" data-acao="zoom" aria-label="Ampliar"><svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" style="display:block"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/></svg></button><div class="des-tip" id="desTip"' + (tt ? ' style="display:block"' : '') + '>' + esc(tt) + '</div>';
    ligarDesenho(cv);
  }
  function atualizarPainel() {
    var pn = document.getElementById('desPn'); if (!pn) return; var y = document.getElementById('desMain').scrollTop, ae = document.activeElement, foco = ae && ae.getAttribute('data-f'), pci = ae && ae.closest('[data-pc]');
    var cv = document.getElementById('desCv'); if (cv && pn.contains(cv)) document.getElementById('desMain').appendChild(cv);
    pn.innerHTML = painel(); encaixarCv(); document.getElementById('desMain').scrollTop = y;
    if (foco) { var sel = pci ? pn.querySelector('[data-pc="' + pci.getAttribute('data-pc') + '"] [data-f="' + foco + '"]') : pn.querySelector(':scope > .des-sec [data-f="' + foco + '"]'); if (sel) { sel.focus(); try { var v = sel.value; sel.setSelectionRange(v.length, v.length); } catch (e) {} } }
  }
  function telaLista() {
    var m = document.getElementById('desMain'); if (!m) return; var l = lista(), bar = document.getElementById('desBar'); if (bar) bar.style.display = 'none';
    m.innerHTML = '<div style="flex:1 1 100%;max-width:720px;margin:0 auto"><button class="des-bt" data-acao="novo">' + ic('plus') + ' Novo projeto</button><button class="des-bt" data-acao="ia" style="background:linear-gradient(135deg,#7dd3a8,#4d6b54);color:#fff">' + ic('camera') + ' Desenhar por foto ou rabisco</button><button class="des-bt des-bt2" data-acao="ped">' + ic('fabrica') + ' Puxar de um pedido</button><button class="des-bt des-bt2" data-acao="orc">' + ic('prancheta') + ' Puxar de um orçamento</button><div style="height:10px"></div>' + (l.length ? l.map(function (d) { return '<div class="des-li" data-abre="' + esc(d.id) + '"><span style="font-size:1.4rem">' + ic('planta') + '</span><div style="flex:1"><b>' + esc(d.cliente || 'Sem cliente') + '</b><div class="des-sub">' + esc(vazio(d.desc) ? descAuto(d) : d.desc) + (d.material ? ' · ' + esc(d.material) : '') + ' · ' + new Date(d.em).toLocaleDateString('pt-BR') + '</div></div><span style="color:var(--hac)">›</span></div>'; }).join('') : '<div class="des-dica" style="text-align:center;padding:30px">Nenhum projeto ainda. Toque em <b>Novo projeto</b>.</div>') + '</div>';
  }
  function render() { var sub = document.getElementById('desSub'); if (st.tela === 'lista') { if (sub) sub.textContent = 'Projeto 2D sob medida, no padrão da HR'; telaLista(); } else { if (sub) sub.textContent = st.d.cliente || 'Novo projeto'; telaEditor(); } }
  function pcDe(el) { var p = el.closest('[data-pc]'); return p ? st.d.pecas[+p.getAttribute('data-pc')] : null; }
  function setK(o, k, v) { var ps = k.split('.'); if (ps.length === 2) { o[ps[0]] = o[ps[0]] || {}; o[ps[0]][ps[1]] = v; } else o[k] = v; }
  function getK(o, k) { var ps = k.split('.'); return ps.length === 2 ? (o[ps[0]] || {})[ps[1]] : o[k]; }
  function lerCampo(el) { var k = el.getAttribute('data-f'), pc = pcDe(el);
    if (pc && k === '_rebC') { var vc = num(el.value, NaN); if (!isFinite(vc)) return; pc.reb.x = Math.max(0, Math.round((vc - Math.max(10, num(pc.reb.c, 120)) / 2) * 10) / 10); return; } // v606: centro → início
    if (pc && (k === '_Lf' || k === '_Lp')) { var v = num(el.value, NaN); if (!isFinite(v) || v <= 0) return; var p0 = num(pc.p), pB0 = num(pc.pB, p0); // v593: o Sr. Hangel digita o tamanho de cada pedra
      if (k === '_Lf') pc.A = pc.emenda === 'perna' ? v + pB0 : v; else pc.B = Math.max(5, pc.emenda === 'principal' || !pc.emenda ? v : v - p0); return; }
    if (pc && k === 'p' && pc.tipo === 'L' && (vazio(pc.pB) || Math.abs(num(pc.pB) - num(pc.p, 60)) < 0.01)) pc.pB = ''; // v602: perna acompanha a largura
    setK(pc || st.d, k, el.value); if (!pc && k === 'cliente') { var sub = document.getElementById('desSub'); if (sub) sub.textContent = el.value || 'Novo projeto'; } }
  function zoom() {
    var z = document.createElement('div'); z.id = 'hrDesZoom'; z.innerHTML = '<button class="fx">' + ic('x') + ' Fechar</button><div class="in">' + folhaSvg(st.d) + '</div>'; document.body.appendChild(z);
    var inn = z.querySelector('.in'), sv = inn.querySelector('svg'), W = innerWidth, H = innerHeight, FHz = alturaFolhas(st.d), k0 = Math.min(W / FW, H / FHz), t = { k: k0, x: (W - FW * k0) / 2, y: (H - FH * k0) / 2 }, pts = {}, ini = null, ult = 0;
    sv.setAttribute('width', FW); sv.setAttribute('height', FHz);
    var ap = function () { inn.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px) scale(' + t.k + ')'; }; ap();
    var est = function () { var l = Object.keys(pts).map(function (k) { return pts[k]; }); if (!l.length) return null; var cx = l.reduce(function (s, p) { return s + p.x; }, 0) / l.length, cy = l.reduce(function (s, p) { return s + p.y; }, 0) / l.length, dd = l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0; return { cx: cx, cy: cy, d: dd, n: l.length, t: { k: t.k, x: t.x, y: t.y } }; };
    z.addEventListener('pointerdown', function (e) { if (e.target.closest('.fx')) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; ini = est(); try { z.setPointerCapture(e.pointerId); } catch (er) {} var ag = Date.now(); if (ag - ult < 300 && ini.n === 1) { var nk = t.k > k0 * 1.5 ? k0 : k0 * 3; t.x = e.clientX - (e.clientX - t.x) * nk / t.k; t.y = e.clientY - (e.clientY - t.y) * nk / t.k; t.k = nk; if (nk === k0) { t.x = (W - FW * k0) / 2; t.y = (H - FH * k0) / 2; } ap(); } ult = ag; });
    z.addEventListener('pointermove', function (e) { if (!pts[e.pointerId] || !ini) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var a = est(); if (!a || a.n !== ini.n) { ini = a; return; } var k = ini.n > 1 && ini.d > 0 ? Math.max(k0 * 0.8, Math.min(k0 * 8, ini.t.k * a.d / ini.d)) : ini.t.k; t.k = k; t.x = a.cx - (ini.cx - ini.t.x) * k / ini.t.k; t.y = a.cy - (ini.cy - ini.t.y) * k / ini.t.k; ap(); });
    var fim = function (e) { delete pts[e.pointerId]; ini = est(); }; z.addEventListener('pointerup', fim); z.addEventListener('pointercancel', fim);
    z.addEventListener('wheel', function (e) { e.preventDefault(); var nk = Math.max(k0 * 0.8, Math.min(k0 * 8, t.k * (e.deltaY < 0 ? 1.15 : 0.87))); t.x = e.clientX - (e.clientX - t.x) * nk / t.k; t.y = e.clientY - (e.clientY - t.y) * nk / t.k; t.k = nk; ap(); }, { passive: false });
    z.querySelector('.fx').onclick = function () { z.remove(); };
  }
  function enviarProducao() {
    var d = st.d; aviso('Carregando os pedidos…');
    api('/bot/producao').then(async function (pr) {
      var ops = pr.pedidos.map(function (p, i) { return (i + 1) + '. ' + p.nome; }).join('\n');
      var esc1 = (await hrTexto('Para qual pedido é este projeto? Digite o número (vazio = só mandar a imagem):\n' + ops, '')), ped = esc1 ? pr.pedidos[(+esc1) - 1] : null;
      if (esc1 && !ped) { aviso('Número inválido'); return; }
      var usar = ped ? (await hrPergunta('Usar as peças deste desenho no pedido de ' + ped.nome + '? (cada peça vira um item, com as etapas e os pontos por estas medidas)')) : false;
      var para = (await hrPergunta('Mandar a imagem no WhatsApp de quem faz o corte, o polimento e a fabricação?')) ? ['fabResp', 'poliResp', 'fab2Resp'] : [];
      if (!ped && !para.length) { aviso('Nada a fazer.'); return; }
      if (!ped) { var ids = (await hrTexto('Sem pedido: para quem mandar? Escreva os nomes separados por vírgula (ex.: Fabrício, Hugo)', '')); if (!ids) return; para = (pr.equipe || []).filter(function (f) { return ids.toLowerCase().split(',').some(function (n) { return n.trim() && f.nome.toLowerCase().indexOf(n.trim()) === 0; }); }).map(function (f) { return f.id; }); }
      return pngDe(d).then(b64).then(function (png) {
        var itens = (d.pecas || []).map(itemProducao).filter(function (it) { return it.pecas.length; });
        return api('/bot/desenho', { pid: ped ? ped.id : '', nome: d.cliente || (ped && ped.nome) || 'Projeto', png: png, usarPecas: usar, itens: itens, para: para, legenda: (vazio(d.desc) ? descAuto(d) : d.desc) + (d.material ? ' · ' + d.material : '') + ' · medidas em cm.' });
      }).then(function (r) { d.pid = ped ? ped.id : d.pid; guardar(d); aviso('' + (r.trocou ? 'Peças do pedido atualizadas. ' : '') + (r.enviados.length ? 'Enviado a ' + r.enviados.join(', ') + '. ' : '') + (r.fora.length ? 'Fora das 24 h: ' + r.fora.join(', ') + ' (avisados para pedir).' : '') + (r.erro ? ' ' + r.erro : '')); });
    }).catch(function (e) { aviso('' + e.message); });
  }
  // ── por foto ou rabisco: tira a foto (ou não), rabisca por cima com as medidas e a IA monta as peças ──
  function deIA(o) {
    o = o || {}; var T0 = ['bancada', 'L', 'lavatorio', 'prateleira', 'nicho', 'placa'], t = T0.indexOf(o.tipo) >= 0 ? o.tipo : 'bancada', p = novaPeca(t), n = function (v) { var x = parseFloat(v); return isFinite(x) && x > 0 ? Math.round(x * 10) / 10 : null; };
    ['A', 'p', 'B', 'pB', 'H', 'prof', 'saiaAlt', 'fr', 'peAlt', 'qtd'].forEach(function (k) { var v = n(o[k]); if (v != null) p[k] = v; });
    if (t === 'L') p.Bv = 2;
    if (o.nome) p.nome = String(o.nome).slice(0, 40); if (o.obs) p.obs = String(o.obs).slice(0, 160);
    if (['cozinha', 'balcao', 'banheiro', 'soleira', 'escada', 'piscina', 'outro'].indexOf(o.amb) >= 0) p.amb = o.amb;
    if (['reta', 'slim', '45', 'boleada', 'nenhuma'].indexOf(String(o.saia)) >= 0) p.saia = String(o.saia);
    if (o.perna === 'esq' || o.perna === 'dir') p.perna = o.perna;
    if (['nenhum', 'esq', 'dir'].indexOf(o.pe) >= 0) p.pe = o.pe;
    ['frF', 'frE', 'frD'].forEach(function (k) { if (typeof o[k] === 'boolean') p[k] = o[k]; });
    var c = o.cuba || {}; if (c && typeof c === 'object') { if (['nenhuma', 'retangular', 'redonda', 'oval', 'esculpida', 'rampada'].indexOf(c.tipo) >= 0) p.cuba.tipo = c.tipo; if (['embutida', 'sobrepor', 'flush'].indexOf(c.inst) >= 0) p.cuba.inst = c.inst; if (n(c.w)) p.cuba.w = n(c.w); if (n(c.h)) p.cuba.h = n(c.h); if (n(c.x)) { p.cuba.x = n(c.x); p.cuba.ref = 'esq'; } }
    var r = o.reb || {}; if (r.on) { p.reb.on = true; p.reb.tipo = r.tipo === 'normal' ? 'normal' : 'americano'; if (n(r.c)) p.reb.c = n(r.c); if (n(r.l)) p.reb.l = n(r.l); if (n(r.x)) { p.reb.x = n(r.x); p.reb.ref = r.ref === 'dir' ? 'dir' : 'esq'; } }
    var k = o.cook || {}; if (k.on) { p.cook.on = true; if (n(k.w)) p.cook.w = n(k.w); if (n(k.h)) p.cook.h = n(k.h); if (n(k.x)) p.cook.x = n(k.x); }
    if (ambDe(p) !== 'cozinha') { p.reb.on = false; p.cook.on = false; }
    return casarCubaRebaixo(p);
  }
  function telaIA() {
    var o = document.createElement('div'); o.id = 'hrDesIA';
    o.innerHTML = '<div class="ia-top"><button class="des-ic" data-ia="sair">' + ic('x') + '</button><div style="flex:1"><b>' + ic('camera') + ' Desenhar por foto ou rabisco</b><div class="des-sub" id="iaPasso">1. Tire a foto (ou comece em branco)</div></div></div>'
      + '<div class="ia-cv"><canvas id="iaCv"></canvas><div class="ia-vazio" id="iaVazio"><button class="des-bt" data-ia="foto">' + ic('camera') + ' Tirar ou escolher foto</button><button class="des-bt des-bt2" data-ia="branco">' + ic('quadro') + ' Rabiscar em branco</button><div class="des-dica" style="text-align:center;margin-top:10px">Foto de referência (um lavatório diferente, por exemplo) ou foto do ambiente na casa do cliente. Depois é só rabiscar por cima e escrever as medidas.</div></div></div>'
      + '<div class="ia-ferr"><button data-ia="caneta" class="on">' + ic('lapis') + ' Rabiscar</button><button data-ia="medida">123 Medida</button><button data-ia="desfaz">' + ic('desfaz') + '</button><button data-ia="limpa">' + ic('trash') + '</button><button data-ia="foto">' + ic('camera') + '</button></div>'
      + '<div class="ia-bx"><input class="des-i" id="iaDica" placeholder="Dica (opcional): ex. lavatório com cuba esculpida, sainha 45"><button class="des-bt" data-ia="gerar" style="margin-top:8px">' + ic('borda') + ' Gerar desenho</button></div>'
      + '<input type="file" id="iaArq" accept="image/*" style="display:none">';
    document.body.appendChild(o);
    var cv = o.querySelector('#iaCv'), cx = cv.getContext('2d'), bg = null, tr = [], tx = [], hist = [], modo = 'caneta', at = null, temImg = false;
    var tam = function () { var W = 1200, H = 900; if (bg) { var k = Math.min(1400 / bg.width, 1400 / bg.height, 1); W = Math.round(bg.width * k); H = Math.round(bg.height * k); } cv.width = W; cv.height = H; };
    var des = function () {
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); if (bg) cx.drawImage(bg, 0, 0, cv.width, cv.height);
      var lw = Math.max(5, cv.width / 180); cx.lineCap = cx.lineJoin = 'round';
      tr.forEach(function (t) { if (t.length < 2) return; cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = lw + 4; cx.beginPath(); t.forEach(function (q, i) { i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); }); cx.stroke(); cx.strokeStyle = '#e0242b'; cx.lineWidth = lw; cx.stroke(); });
      var fz = Math.max(34, cv.width / 26); cx.font = '800 ' + fz + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      tx.forEach(function (t) { cx.lineWidth = fz / 5; cx.strokeStyle = '#fff'; cx.strokeText(t.t, t.x, t.y); cx.fillStyle = '#e0242b'; cx.fillText(t.t, t.x, t.y); });
    };
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    var comecar = function () { o.querySelector('#iaVazio').style.display = 'none'; temImg = true; tam(); des(); o.querySelector('#iaPasso').textContent = '2. Rabisque as peças e toque em 123 para escrever as medidas'; };
    cv.addEventListener('pointerdown', function (e) { if (!temImg) return; e.preventDefault(); if (modo === 'medida') { mq = pos(e); return; } /* v556: a caixinha da medida abre ao soltar o dedo (pointerup), não ao encostar */ at = [pos(e)]; tr.push(at); hist.push('s'); try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
    cv.addEventListener('pointermove', function (e) { if (!at) return; e.preventDefault(); at.push(pos(e)); des(); });
    var mq = null;
    var fim = function () { at = null; }; cv.addEventListener('pointerup', function (e) { fim(); if (modo === 'medida' && mq) { var q = mq; mq = null; e.preventDefault(); setTimeout(function () { pedirNum('Medida neste ponto', '', function (v) { tx.push({ x: q[0], y: q[1], t: f1(v) }); hist.push('t'); des(); }); }, 60); } }); cv.addEventListener('pointercancel', function () { fim(); mq = null; });
    o.querySelector('#iaArq').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { bg = im; tr = []; tx = []; hist = []; comecar(); }; im.src = u; });
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ia]'); if (!b) return; var a = b.getAttribute('data-ia');
      if (a === 'sair') { o.remove(); return; }
      if (a === 'foto') { o.querySelector('#iaArq').click(); return; }
      if (a === 'branco') { bg = null; comecar(); return; }
      if (a === 'caneta' || a === 'medida') { modo = a; o.querySelectorAll('.ia-ferr [data-ia="caneta"],.ia-ferr [data-ia="medida"]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-ia') === a); }); if (a === 'medida') aviso('Toque no desenho onde vai a medida'); return; }
      if (a === 'desfaz') { var u = hist.pop(); if (u === 't') tx.pop(); else if (u === 's') tr.pop(); des(); return; }
      if (a === 'limpa') { tr = []; tx = []; hist = []; des(); return; }
      if (a === 'gerar') {
        if (!temImg) { aviso('Tire a foto ou comece em branco'); return; }
        b.disabled = true; b.textContent = 'Montando o desenho… (até 30 s)';
        api('/bot/desenho/ia', { img: cv.toDataURL('image/jpeg', 0.82), modo: tr.length || tx.length ? 'rabisco' : 'foto', dica: o.querySelector('#iaDica').value }).then(function (r) {
          var ps = (r.pecas || []).map(deIA); if (!ps.length) throw new Error('Não achei peças na imagem.');
          if (st.tela === 'editor' && st.d) { ps.forEach(function (p) { st.d.pecas.push(p); }); st.sel = st.d.pecas.length - 1; }
          else { st.d = novo(); st.d.pecas = ps; st.d.desc = ''; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; }
          o.remove(); render(); aviso('Desenho montado. Confira e ajuste: toque nos números e arraste a cuba.' + (r.avisos && r.avisos.length ? ' Atenção: ' + r.avisos.join(' · ') : ''));
        }).catch(function (er) { b.disabled = false; b.textContent = 'Gerar desenho'; aviso('' + er.message); });
      }
    });
  }
  function abrir() {
    css(); var v = document.getElementById('hrDes'); if (v) v.remove(); st.tela = 'lista';
    var el = document.createElement('div'); el.id = 'hrDes';
    el.innerHTML = '<div class="des-top"><button class="des-ic" data-acao="voltar">' + ic('arrowL') + '</button><div style="flex:1;"><b style="display:flex;align-items:center;gap:9px">' + icoP2D(30) + 'Projeto 2D</b><div class="des-sub" id="desSub"></div></div></div><div class="des-main" id="desMain"></div>'
      + '<div class="des-bar" id="desBar" style="display:none"><button class="des-bt des-bt2" data-acao="ambiente" style="flex:0 0 30%;width:auto;min-width:0">' + ic('cubo') + ' 3D</button><button class="des-bt" data-acao="enviar" style="flex:1 1 0;width:auto;min-width:0">' + ic('enviar') + ' Enviar ou imprimir</button><span id="desSalvo" style="position:absolute;left:14px;top:-26px;font-size:.72rem;color:var(--ht3);font-weight:700;background:var(--hs1);padding:2px 9px;border-radius:999px"></span></div>'; // v588: só 2 botões (salva sozinho; Fabrício, Produção, Cliente, Imagem e A4 ficam em Enviar)
    document.body.appendChild(el);
    ['input', 'change', 'pointerup'].forEach(function (ev) { el.addEventListener(ev, function () { autoSalvar(); }); }); // v588
    var segT = null; el.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-rmpc]'); if (!b) return; b.classList.add('segura'); clearTimeout(segT); segT = setTimeout(function () { b.classList.remove('segura'); b.__apagou = true; var ix = +b.getAttribute('data-rmpc'); st.d.pecas.splice(ix, 1); st.sel = Math.max(0, Math.min(st.sel, st.d.pecas.length - 1)); st.aberta = -1; try { navigator.vibrate && navigator.vibrate(30); } catch (er) {} desenharCv(); atualizarPainel(); aviso('Peça apagada'); }, 900); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function (e) { var b = e.target.closest && e.target.closest('[data-rmpc]'); if (b && !b.__apagou) { clearTimeout(segT); b.classList.remove('segura'); } }, true); }); // v603: apagar = segurar
    el.addEventListener('input', function (e) { var t = e.target.closest('[data-f]'); if (!t || st.tela !== 'editor') return; lerCampo(t); if (t.getAttribute('data-f') === 'texto' && !pcDe(t)) { var np = interpretar(t.value); if (np.length || !t.value.trim()) st.d.pecas = np; var en = document.getElementById('desEnt'); if (en) en.innerHTML = entendiHtml(); desenharCv(); return; } desenharCv(); clearTimeout(st.tm); st.tm = setTimeout(function () { var pc = pcDe(t), sel = t.closest('.des-selpc'); if (pc && sel) { sel.querySelectorAll('.des-av').forEach(function (x) { x.remove(); }); avisos(pc).forEach(function (x) { var dv = document.createElement('div'); dv.className = 'des-av'; dv.textContent = '' + x; sel.appendChild(dv); }); var tb = sel.querySelector('.des-tabs .on'); if (tb) tb.textContent = (st.d.pecas.indexOf(pc) + 1) + '. ' + nomePeca(pc); return; } if (pc) { var hd = document.querySelector('[data-pc="' + st.d.pecas.indexOf(pc) + '"] .des-pc-h[data-abrepc]'); if (hd) { var tmp = document.createElement('div'); tmp.innerHTML = painelPeca(pc, st.d.pecas.indexOf(pc)); var nh = tmp.querySelector('.des-pc-h'); hd.innerHTML = nh.innerHTML; var sec = hd.parentNode; sec.querySelectorAll('.des-av').forEach(function (a) { a.remove(); }); var rb2 = sec.querySelector('[data-dup]'); if (!rb2) return; var ref = rb2.parentNode; tmp.querySelectorAll('.des-av').forEach(function (a) { sec.insertBefore(a, ref); }); } } }, 500); });
    el.addEventListener('click', async function (e) {
      var d = st.d, a = e.target.closest('[data-acao]'), ch = e.target.closest('[data-ch]'), tg = e.target.closest('[data-tg]'), ad = e.target.closest('[data-addpc]'), rm = e.target.closest('[data-rmpc]'), dp = e.target.closest('[data-dup]'), ap = e.target.closest('[data-abrepc]'), ab = e.target.closest('[data-abre]');
      var acl = e.target.closest('[data-acl]'); if (acl) { var pa = pcDe(acl), ka = acl.getAttribute('data-acl'), La = ladosAcab(pa).slice(), ia = La.indexOf(ka); if (ia >= 0) La.splice(ia, 1); else La.push(ka); pa.acabLados = La; desenharCv(); atualizarPainel(); return; }
      var ld = e.target.closest('[data-lado]'); if (ld) { var pl0 = pcDe(ld), lk = ld.getAttribute('data-lado'); pl0['b' + lk] = !ladoSaia(pl0, lk); desenharCv(); atualizarPainel(); return; }
      var rpb = e.target.closest('[data-rebpos]'); if (rpb) { var pr = pcDe(rpb), modo = rpb.getAttribute('data-rebpos'); if (modo === 'centro') pr.reb.x = ''; else if (vazio(pr.reb.x)) { var gr = geo(pr), rr = recortes(pr, gr).filter(function (q) { return q.t === 'reb'; })[0]; if (rr) { pr.reb.ref = pr.reb.ref === 'dir' ? 'dir' : 'esq'; pr.reb.x = Math.round(pr.reb.ref === 'dir' ? gr.A - rr.x1 : rr.x0); } } desenharCv(); atualizarPainel(); return; } // v606
      var ctb = e.target.closest('[data-cooktam]'); if (ctb) { var pk = pcDe(ctb), tv = ctb.getAttribute('data-cooktam').split('|'); pk.cook.w = +tv[0]; pk.cook.h = +tv[1]; desenharCv(); atualizarPainel(); return; }
      var ajb = e.target.closest('[data-aj]'); if (ajb) { var aa = ajb.getAttribute('data-aj'); if (aa === 'abre') { st.ajAb = !st.ajAb; atualizarPainel(); } else if (aa === 'ok') { try { localStorage.setItem('hr_des_ajuda', 'ok'); } catch (er) {} st.ajAb = false; atualizarPainel(); } else if (aa === 'volta') { try { localStorage.removeItem('hr_des_ajuda'); } catch (er) {} st.ajAb = true; atualizarPainel(); } else if (aa === 'tour') { st.ajAb = false; st.tour = { n: 0 }; atualizarPainel(); tourMostra(); } return; }
      var abb = e.target.closest('[data-aba]'); if (abb) { var nova = abb.getAttribute('data-aba'), bar = abb.parentNode, idxA = Array.prototype.indexOf.call(bar.querySelectorAll('[data-aba]'), abb); if (nova === (st.aba || 'med')) return; bar.style.setProperty('--i', idxA); bar.querySelectorAll('[data-aba]').forEach(function (x) { x.classList.toggle('on', x === abb); }); st.aba = nova; setTimeout(atualizarPainel, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200); return; } // v603: marcador desliza
      var fmb = e.target.closest('[data-fmt]'); if (fmb) { var pf = pcDe(fmb), fv = fmb.getAttribute('data-fmt').split('|'), lado0 = pf.perna === 'esq' ? 'esq' : 'dir'; if (fv[0] !== lado0) { pf.perna = fv[0]; var fe2 = pf.frE; pf.frE = pf.frD; pf.frD = fe2; var be2 = pf.bE; pf.bE = pf.bD; pf.bD = be2; if (pf.cuba && pf.cuba.ref) pf.cuba.ref = pf.cuba.ref === 'dir' ? 'esq' : 'dir'; } pf.emenda = fv[1] === 'inteira' && pf.emenda === 'inteira' ? 'principal' : fv[1]; desenharCv(); atualizarPainel(); return; }
      var pbd = e.target.closest('[data-pbdif]'); if (pbd) { var pq = pcDe(pbd), df = !vazio(pq.pB) && Math.abs(num(pq.pB) - num(pq.p, 60)) > 0.01; pq.pB = df ? '' : String(Math.max(30, num(pq.p, 60) - 5)); desenharCv(); atualizarPainel(); return; }
      var gpb = e.target.closest('[data-gp]'); if (gpb) { st.gp = st.gp || {}; var gk = gpb.getAttribute('data-gp'); st.gp[gk] = !st.gp[gk]; atualizarPainel(); return; } // v593
      var stp = e.target.closest('[data-step]'); if (stp) { var sk = stp.getAttribute('data-step').split('|'), inpS = stp.parentNode.querySelector('input'); if (inpS) { var passo = /^(A|B|_Lf|_Lp|emX|cuba\.x|reb\.x|cook\.x|cook\.y)$/.test(sk[0]) ? 5 : 1, base0 = num(inpS.value, NaN); if (!isFinite(base0)) { inpS.focus(); return; } var nv = Math.max(sk[0] === 'qtd' ? 1 : 0, Math.round((base0 + passo * +sk[1]) * 10) / 10); inpS.value = String(nv); lerCampo(inpS); desenharCv(); atualizarPainel(); autoSalvar(); } return; }
      var vf = e.target.closest('[data-vistaf]'); if (vf) { st.d.vista = vf.getAttribute('data-vistaf'); desenharCv(); atualizarPainel(); return; }
      var gp = e.target.closest('[data-grp]'); if (gp) { st.grp = gp.getAttribute('data-grp'); atualizarPainel(); return; }
      var md = e.target.closest('[data-mod]'); if (md) { d.pecas.push(MODS[+md.getAttribute('data-mod')].f()); st.sel = d.pecas.length - 1; st.add = false; desenharCv(); atualizarPainel(); var cvv = document.getElementById('desCv'); if (cvv && innerWidth < 900) cvv.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      var sp = e.target.closest('[data-selpc]'); if (sp) { st.sel = +sp.getAttribute('data-selpc'); desenharCv(); atualizarPainel(); return; }
      var dm = e.target.closest('[data-dim]'); if (dm) { tocarDim(dm.getAttribute('data-dim')); return; }
      var co = e.target.closest('[data-cubaon]'); if (co) { var pcc = pcDe(co), cc = pcc.cuba = pcc.cuba || {}; if (cc.tipo && cc.tipo !== 'nenhuma') cc.tipo = 'nenhuma'; else { cc.inst = cc.inst || 'embutida'; cc.ref = cc.ref || 'esq'; if (pcc.tipo === 'lavatorio') { cc.tipo = 'redonda'; cc.w = 40; cc.h = 40; } else { cc.tipo = 'retangular'; cc.w = 56; cc.h = 34; } } if (ambDe(pcc) === 'cozinha') { if (cc.tipo === 'nenhuma') pcc.reb.on = false; else casarCubaRebaixo(pcc); } desenharCv(); atualizarPainel(); return; }
      var pcs1 = e.target.closest('[data-pcsel]'); if (pcs1 && !e.target.closest('[data-acao]')) { var ni = +pcs1.getAttribute('data-pcsel'); if (ni !== st.sel) { st.sel = ni; desenharCv(); atualizarPainel(); } return; }
      if (ch) { var pc = pcDe(ch), k = ch.getAttribute('data-ch'), vv = ch.getAttribute('data-v'); if (k === 'vista') vv = +vv; if (k === 'p' && pc.tipo === 'L' && (vazio(pc.pB) || Math.abs(num(pc.pB) - num(pc.p, 60)) < 0.01)) pc.pB = ''; setK(pc, k, vv);
        if (k === 'amb') { if (vv === 'balcao') { pc.cuba.tipo = 'nenhuma'; pc.reb.on = false; pc.cook.on = false; if (!pc.nome) pc.nome = 'Balcão'; } else if (vv === 'banheiro') { pc.reb.on = false; pc.cook.on = false; if (pc.cuba.tipo === 'nenhuma') { pc.cuba.tipo = 'retangular'; } pc.cuba.w = 45; pc.cuba.h = 30; if (pc.cuba.inst === 'flush') pc.cuba.inst = 'embutida'; if (pc.nome === 'Balcão') pc.nome = ''; } else { if (pc.nome === 'Balcão') pc.nome = ''; if (vv === 'cozinha') { if (pc.cuba.tipo === 'nenhuma') pc.cuba.tipo = 'retangular'; pc.cuba.w = 56; pc.cuba.h = 34; casarCubaRebaixo(pc); } } }
        if (k === 'pe') { if (vv === 'dir') pc.frD = false; if (vv === 'esq') pc.frE = false; } /* do lado do pé não tem frontão */ if (k === 'saia') { var sa0 = num(pc.saiaAlt); if (vv === '45' && (sa0 === 4 || !sa0)) pc.saiaAlt = 6; else if ((vv === 'reta' || vv === 'boleada') && (sa0 === 6 || !sa0)) pc.saiaAlt = pc.tipo === 'lavatorio' ? 10 : 4; } if (k === 'cuba.tipo') { var cb = pc.cuba; if (vv === 'redonda') { cb.w = pc.tipo === 'lavatorio' ? 40 : 45; cb.h = cb.w; } else if (vv === 'oval') { cb.w = 48; cb.h = 36; } else if (/esculp|rampada/.test(vv)) { cb.w = 50; cb.h = 35; } else if (vv === 'retangular') { cb.w = pc.tipo === 'lavatorio' ? 45 : 56; cb.h = pc.tipo === 'lavatorio' ? 30 : 34; } } desenharCv(); atualizarPainel(); return; }
      if (tg) { var pc2 = pcDe(tg), k2 = tg.getAttribute('data-tg'); if (k2 === 'furos') pc2.furos = pc2.furos === false; else setK(pc2, k2, !getK(pc2, k2)); if (k2 === 'reb.on' && ambDe(pc2) === 'cozinha') { if (!pc2.reb.on) pc2.cuba.tipo = 'nenhuma'; else casarCubaRebaixo(pc2); } desenharCv(); atualizarPainel(); return; }
      if (ad) { d.pecas.push(novaPeca(ad.getAttribute('data-addpc'))); st.aberta = d.pecas.length - 1; st.sel = st.aberta; desenharCv(); atualizarPainel(); var u = document.querySelector('[data-pc="' + st.aberta + '"]'); if (u) u.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (rm) { if (!rm.__apagou) aviso('Segure o por 1 segundo para apagar a peça'); rm.__apagou = false; return; } // v603: apagar = segurar
      if (dp) { var cp = JSON.parse(JSON.stringify(d.pecas[+dp.getAttribute('data-dup')])); cp.id = uid(); d.pecas.splice(+dp.getAttribute('data-dup') + 1, 0, cp); st.aberta = +dp.getAttribute('data-dup') + 1; desenharCv(); atualizarPainel(); return; }
      if (ap) { var i = +ap.getAttribute('data-abrepc'); st.aberta = st.aberta === i ? -1 : i; atualizarPainel(); return; }
      if (ab) { var x = lista().filter(function (y) { return y.id === ab.getAttribute('data-abre'); })[0]; if (x) { st.d = x; st.aberta = 0; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; render(); } return; }
      var px = e.target.closest('[data-pedx]'); if (px && st.peds) { var pd = st.peds[+px.getAttribute('data-pedx')]; st.d = novo(); st.d.cliente = pd.nome || ''; st.d.material = pd.pedra || ''; st.d.pid = pd.id; st.d.pecas = pecasDoPedido(pd); st.aberta = -1; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; render(); aviso(st.d.pecas.length ? 'Puxei do pedido. Confira a posição da cuba.' : 'Esse pedido não tem as medidas das peças.'); return; }
      var oc = e.target.closest('[data-orc]'); if (oc && st.orcs) { var q = st.orcs[+oc.getAttribute('data-orc')]; st.d = novo(); st.d.cliente = q.cli || ''; st.d.material = q.mat || ''; st.d.texto = textoDoOrcamento(q); st.d.pecas = interpretar(st.d.texto); st.aberta = -1; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; render(); aviso('Puxei do orçamento. Confira as medidas e a posição da cuba.'); return; }
      var ex = e.target.closest('[data-ex]'); if (ex) { d.texto = EXEMPLOS[+ex.getAttribute('data-ex')]; d.pecas = interpretar(d.texto); st.aberta = -1; desenharCv(); atualizarPainel(); return; }
      if (!a) return; var k3 = a.getAttribute('data-acao');
      if (k3 === 'det') { st.det = !st.det; atualizarPainel(); return; }
      if (k3 === 'add') { st.add = !st.add; atualizarPainel(); return; }
      if (k3 === 'emeio') { var pe = d.pecas[st.sel]; if (pe) { pe.emX = Math.round(num(pe.A) / 2); desenharCv(); atualizarPainel(); aviso('Emenda no meio (' + f1(pe.emX) + ' cm). Arraste ou mude em Mais opções.'); } return; }
      if (k3 === 'esc') { st.esc = !st.esc; atualizarPainel(); return; }
      if (k3 === 'zoom') { zoom(); return; }
      if (k3 === 'voltar') { if (st.tela === 'editor') { guardar(st.d); st.tela = 'lista'; render(); } else if (!window.__desApp) el.remove(); return; } // v554: no app próprio (desenho/) a lista é a tela inicial e não fecha
      if (k3 === 'orc') { var os = orcamentos(); document.getElementById('desMain').innerHTML = '<div style="flex:1 1 100%;max-width:720px;margin:0 auto"><button class="des-bt des-bt2" data-acao="voltarLista">' + ic('arrowL') + ' Voltar</button><div class="des-dica" style="margin:10px 0">Escolha o orçamento: o desenho sai com as medidas, a cuba, a sainha e o rebaixo dele.</div>' + (os.length ? os.map(function (q, i) { return '<div class="des-li" data-orc="' + i + '"><span style="font-size:1.4rem">' + ic('prancheta') + '</span><div style="flex:1"><b>' + esc(q.cli || 'Sem cliente') + '</b><div class="des-sub">' + esc((q.ambSnap || []).map(function (a) { return a.tipo; }).join(' + ')) + (q.mat ? ' · ' + esc(q.mat) : '') + (q.date || q.data ? ' · ' + esc(String(q.date || q.data).slice(0, 10)) : '') + '</div></div><span style="color:var(--hac)">›</span></div>'; }).join('') : '<div class="des-dica">Nenhum orçamento salvo no app ainda.</div>') + '</div>'; st.orcs = os; return; }
      if (k3 === 'voltarLista') { render(); return; }
      if (k3 === 'ia') { telaIA(); return; }
      if (k3 === 'planoc') { telaPlano(); return; }
      if (k3 === 'ambiente') { guardar(d); telaAmbiente(); return; } // v580
      if (k3 === 'ped') { var mn = document.getElementById('desMain'); mn.innerHTML = '<div class="des-dica" style="padding:30px;text-align:center">Carregando os pedidos…</div>';
        api('/bot/producao').then(function (pr) { st.peds = pr.pedidos || []; mn.innerHTML = '<div style="flex:1 1 100%;max-width:720px;margin:0 auto"><button class="des-bt des-bt2" data-acao="voltarLista">' + ic('arrowL') + ' Voltar</button><div class="des-dica" style="margin:10px 0">Escolha o pedido: o desenho sai com o ambiente, as medidas, a sainha, o frontão e a cuba (de sobrepor ou de embutir) dele.</div>' + (st.peds.length ? st.peds.map(function (p, i) { return '<div class="des-li" data-pedx="' + i + '"><span style="font-size:1.4rem">' + ic('fabrica') + '</span><div style="flex:1"><b>' + esc(p.nome) + '</b><div class="des-sub">' + esc((p.itens || []).map(function (x) { return x.ambiente; }).join(' + ')) + (p.pedra ? ' · ' + esc(p.pedra) : '') + '</div></div><span style="color:var(--hac)">›</span></div>'; }).join('') : '<div class="des-dica">Nenhum pedido em produção.</div>') + '</div>'; }).catch(function (er) { aviso('' + er.message); render(); }); return; }
      if (k3 === 'novo') { st.d = novo(); st.aberta = 0; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; render(); return; }
      if (k3 === 'apagar') { if ((await hrPergunta('Apagar este desenho?'))) { apagar(d.id); st.tela = 'lista'; render(); } return; }
      if (k3 === 'salvar') { guardar(d); aviso('Projeto salvo'); return; }
      if (k3 === 'enviar') { guardar(d); menuEnviar(); return; } // v588
      if (k3 === 'png') { guardar(d); var nPg = paginas(d).length, idsP = []; for (var q9 = 0; q9 < nPg; q9++) idsP.push(q9); Promise.all(idsP.map(function (pi) { return pngDe(d, nPg > 1 ? pi : null); })).then(function (bs) { entregar(bs.map(function (b, pi) { return new File([b], nomeArq(d, 'png', nPg > 1 ? pi + 1 : 0), { type: 'image/png' }); }), nPg > 1 ? nPg + ' imagens prontas' : 'Imagem pronta'); }).catch(function (er) { aviso('' + er.message); }); return; } // v598: uma imagem por folha
      if (k3 === 'prod') { guardar(d); enviarProducao(); return; }
      if (k3 === 'cli') { guardar(d); enviarAoCliente(d); return; } // v42: ficha técnica LIMPA para o cliente
      if (k3 === 'func') { guardar(d); enviarAoFuncionario(d); return; }
      if (k3 === 'a4') { guardar(d); pdfA4(d); return; } // v471: PDF A4 para imprimir // v467: ficha técnica COMPLETA (com lista de corte) direto ao funcionário
    });
    render();
  }
  function cartaoSec() {
    var sb = document.getElementById('secBody'); if (!sb || sb.querySelector('[data-des-btn]')) return;
    css();
    var b = document.createElement('button'); b.type = 'button'; b.className = 'des-card-sec'; b.setAttribute('data-des-btn', '1');
    b.innerHTML = '<span class="ic">' + icoP2D(40) + '</span><div style="flex:1;"><div class="t">Projeto 2D sob medida</div><div class="s">Desenho no padrão da HR: pia, cozinha em L, lavatório, prateleira, nicho, com medidas e observações</div></div><span style="color:#60a5fa;font-size:1.3rem;">›</span>';
    b.onclick = abrir;
    var ref = sb.querySelector('[data-prd-btn]') || sb.querySelector('[data-dsm-btn]');
    if (ref && ref.nextSibling) sb.insertBefore(b, ref.nextSibling); else sb.appendChild(b);
  }
  function iniciar() { var sb = document.getElementById('secBody'); if (!sb) return setTimeout(iniciar, 1500); cartaoSec(); new MutationObserver(cartaoSec).observe(sb, { childList: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  // v35: FICHA TÉCNICA direto do card do Histórico — abre o Projeto 2D já com as peças do orçamento (nichos, cozinha, lavatório…)
  window.hrFichaTecnica = function (qId) {
    var l = []; try { if (typeof DB !== 'undefined' && Array.isArray(DB.q)) l = DB.q.slice(); } catch (e) {} // v36: o Histórico guarda em DB.q
    try { l = l.concat(JSON.parse(localStorage.getItem('hr_q') || '[]') || []); } catch (e) {}
    var q = l.filter(function (x) { return x && String(x.id) === String(qId) && (x.ambSnap || []).length; })[0];
    if (!q || !(q.ambSnap || []).length) { aviso('Esse orçamento não tem as peças salvas. Abra e salve o orçamento de novo.'); return; }
    abrir(); st.d = novo(); st.d.cliente = q.cli || ''; st.d.material = q.mat || ''; st.d.texto = textoDoOrcamento(q); st.d.pecas = interpretar(st.d.texto);
    st.d.obs = bordasObs(q); // v468: acabamento por lado do orçamento vai para as observações da ficha
    try { // v471: dados da ordem de produção (A4)
      var oL = String(st.d.obs || '').split('\n'), pega = function (rx) { var l = oL.filter(function (x) { return rx.test(x); })[0]; return l ? l.replace(rx, '').replace(/\.$/, '').trim() : ''; };
      var dEnt = q.prazoData || q.entrega || '';
      st.d.os = { num: q.orcNum || ('ORC ' + String(q.id || '').slice(-6)), tel: String(q.tel || '').replace(/^55/, ''), end: [q.end, q.cidade].filter(Boolean).join(' · '), entrega: dEnt ? String(dEnt).split('-').reverse().join('/') : '', inst: pega(/^Instalação:\s*/), fix: pega(/^Fixação:\s*/) || '—' };
      st.d.obs = oL.filter(function (x) { return !/^(Instalação|Fixação):/.test(x); }).join('\n');
    } catch (e) {}
    try { var pb = []; (q.ambSnap || []).forEach(function (a) { (a.pecas || []).forEach(function (p) { if (+p.w > 0 && +p.h > 0) pb.push(p); }); }); // v469: bordas polidas no desenho
      st.d.pecas.forEach(function (dp, i) { var op = pb[i]; if (!op || !op.bordas) return; dp.polido = ['fr', 'fd', 'esq', 'dir'].filter(function (k) { return op.bordas[k] && op.bordas[k].tipo === 'acabamento'; }); }); } catch (e) {}
    if (!st.d.pecas.length) { aviso('Não consegui montar as peças desse orçamento.'); return; }
    st.aberta = -1; st.sel = 0; st.det = false; st.esc = false; st.tela = 'editor'; render();
    aviso('Ficha técnica pronta. Toque em Fabrício para mandar a ele, ou Imagem.');
  };
  // v38: a ficha técnica (este mesmo desenho) de TODO orçamento com peças vai sozinha para a Helena,
  // que manda no WhatsApp quando o Sr. Hangel pedir ("ficha técnica do nicho do Raimundo"). Só reenvia o que mudou.
  (function () {
    var rodando = false;
    function cfgBot() { try { var c = _getBotCfg(); return c && c.url ? { url: String(c.url).replace(/\/+$/, ''), h: _botHeaders() } : null; } catch (e) { return null; } }
    function hashTxt(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h >>> 0) + ':' + t.length; }
    function jpgDe(d) {
      return new Promise(function (ok, erro) {
        var svg = folhaSvg(d), img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
        img.onload = function () { var c = document.createElement('canvas'); c.width = Math.round(FW * 1.4); c.height = Math.round(alturaFolhas(d) * 1.4); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.88).split(',')[1] || ''); };
        img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('desenho')); };
        img.src = url;
      });
    }
    function lista() { var l = []; try { if (typeof DB !== 'undefined' && Array.isArray(DB.q)) l = DB.q.slice(); } catch (e) {} return l.filter(function (q) { return q && q.id != null && (q.ambSnap || []).length; }).sort(function (a, b) { return String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')); }); }
    function logBot(c, qid, msg) { try { fetch(c.url + '/bot/ficha/log', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, c.h), body: JSON.stringify({ qid: qid || '', msg: msg }) }); } catch (e) {} }
    function ciclo() {
      var c = cfgBot(); if (!c || rodando || document.hidden) return; rodando = true;
      fetch(c.url + '/bot/ficha/hashes?n=' + lista().length, { headers: c.h }).then(function (r) { return r.json(); }).then(function (j) {
        var feitos = (j && j.hashes) || {}, fila = [];
        lista().forEach(function (q) { try { var t = textoDoOrcamento(q); if (!t) return; var hs = hashTxt([q.cli, q.mat, q.tipo, t].join('|')); if (feitos[String(q.id)] !== hs) fila.push({ q: q, t: t, hs: hs }); } catch (e) {} });
        var n = 0;
        function prox() {
          var it = fila.shift(); if (!it || n >= 8) { rodando = false; return; }
          var d = novo(); d.cliente = it.q.cli || ''; d.material = it.q.mat || ''; d.desc = it.q.tipo || ''; d.texto = it.t; d.pecas = interpretar(it.t);
          if (!d.pecas.length) { logBot(c, it.q.id, 'sem peças: ' + it.t.slice(0, 120)); return prox(); }
          n++;
          jpgDe(d).then(function (b64) {
            return fetch(c.url + '/bot/ficha/img', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, c.h), body: JSON.stringify({ qid: String(it.q.id), orcNum: it.q.orcNum || '', cliente: it.q.cli || '', projeto: it.q.tipo || '', hash: it.hs, img: b64, mime: 'image/jpeg' }) });
          }).then(function (r) { if (r && !r.ok) logBot(c, it.q.id, 'envio HTTP ' + r.status); }).catch(function (e) { console.warn('[fichabot]', e); logBot(c, it.q.id, 'erro: ' + (e && e.message || e)); }).then(function () { setTimeout(prox, 400); });
        }
        prox();
      }).catch(function (e) { rodando = false; logBot(c, '', 'hashes: ' + (e && e.message || e)); });
    }
    setTimeout(ciclo, 15000); setInterval(ciclo, 2 * 60 * 1000);
    window.hrFichasParaBot = ciclo;
  })();
  // v42: FICHA PARA O CLIENTE — o mesmo desenho, sem lista de corte nem dados internos; vai pelo WhatsApp da empresa (Helena) ou pelo compartilhar do celular
  function telDoCliente(nome) {
    var n = semAc(nome || ''), t = '';
    try { (DB.q || []).slice().reverse().some(function (q) { if (q && q.tel && semAc(q.cli || '') === n) { t = q.tel; return true; } return false; }); } catch (e) {}
    if (!t) try { (CLDB.get() || []).some(function (c) { if (c && c.tel && semAc(c.nome || '') === n) { t = c.tel; return true; } return false; }); } catch (e) {}
    return String(t || '').replace(/\D/g, '');
  }
  // v608: nome certo no arquivo e entrega por toque (o Android perde o nome quando o app baixa sozinho depois de gerar — vinha "downloadfile.pdf")
  function nomeArq(d, ext, folha) { var base = ['Projeto 2D', d.cliente || '', (d.pecas || []).length === 1 ? nomePeca(d.pecas[0]) : ''].filter(Boolean).join(' - ').replace(/[^\w\u00C0-\u017F .-]+/g, ' ').replace(/\s+/g, ' ').trim(); return base + (folha ? ' - folha ' + folha : '') + '.' + ext; }
  function entregar(files, tit) {
    var v = document.getElementById('desEntrega'); if (v) v.remove(); var o = document.createElement('div'); o.id = 'desEntrega'; o.className = 'des-num'; var pdf = /pdf$/.test(files[0].type);
    var podeShare = !!(navigator.canShare && navigator.canShare({ files: files }));
    o.innerHTML = '<div class="cx" style="background:var(--hs1);color:var(--ht);border-top:1.5px solid var(--hbd2)"><div style="display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.05rem;margin-bottom:4px">' + ic('check') + ' ' + esc(tit) + '</div><div style="color:var(--ht3);font-size:.84rem;margin-bottom:12px;word-break:break-word">' + files.map(function (f) { return esc(f.name); }).join('<br>') + '</div>'
      + (podeShare ? '<button type="button" class="des-bt" data-en="share" style="margin:0 0 8px">' + ic('enviar') + ' Compartilhar (WhatsApp, Drive, imprimir…)</button>' : '')
      + '<button type="button" class="des-bt des-bt2" data-en="salvar" style="margin:0 0 8px">' + ic('salvar') + ' Salvar no aparelho</button>'
      + (pdf ? '<button type="button" class="des-bt des-bt2" data-en="abrir" style="margin:0 0 8px">' + ic('impressora') + ' Abrir para imprimir</button>' : '')
      + '<button type="button" class="des-bt des-bt2" data-en="x" style="margin:0">Fechar</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-en]'); if (e.target === o) return o.remove(); if (!b) return; var k = b.getAttribute('data-en');
      if (k === 'x') return o.remove();
      if (k === 'share') { navigator.share({ files: files, title: files[0].name }).then(function () { o.remove(); }).catch(function () {}); return; }
      if (k === 'abrir') { var u = URL.createObjectURL(files[0]); window.open(u, '_blank'); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); return; }
      files.forEach(function (f) { var u2 = URL.createObjectURL(f), l = document.createElement('a'); l.href = u2; l.download = f.name; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u2); }, 60000); }); aviso('Salvo em Downloads: ' + files[0].name); });
  }
  // v471: ficha técnica em PDF A4 (folha inteira, pronta para imprimir)
  function pdfA4(d) {
    aviso('Gerando o PDF A4…');
    var faz = function () {
      var nP = paginas(d).length, lst = []; for (var pi = 0; pi < nP; pi++) lst.push(pi);
      Promise.all(lst.map(function (pi) { return pngDe(d, pi).then(function (bl) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(bl); }); }); })).then(function (dus) {
        var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }); dus.forEach(function (du, pi) { if (pi) pdf.addPage(); pdf.addImage(du, 'PNG', 0, 0, 210, 297, undefined, 'FAST'); });
        var nome = nomeArq(d, 'pdf'), blob = pdf.output('blob');
        entregar([new File([blob], nome, { type: 'application/pdf' })], 'PDF A4 pronto');
      }).catch(function (e) { aviso('Não gerei o PDF: ' + e.message); });
    };
    if (window.jspdf && window.jspdf.jsPDF) return faz();
    var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; sc.onload = faz; sc.onerror = function () { aviso('Sem internet para gerar o PDF.'); }; document.head.appendChild(sc);
  }
  // v467: manda a ficha técnica completa (desenho + lista de corte) ao funcionário pelo WhatsApp da HR (Helena)
  async function enviarAoFuncionario(d) {
    var cfg = null; try { cfg = _getBotCfg(); } catch (er) {} if (!cfg || !cfg.url) { aviso('A Helena não está configurada neste aparelho. Use Imagem.'); return; }
    var nome = (await hrTexto('Mandar a ficha técnica para qual funcionário?', 'Fabrício')); if (!nome) return;
    var obs = (await hrTexto('Recado junto (opcional):', '')); if (obs === null) return;
    aviso('Enviando a ficha para ' + nome + '…');
    pngDe(d).then(function (bl) { return b64(bl); }).then(function (img) {
      return fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/ficha/func', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, _botHeaders()), body: JSON.stringify({ func: nome, cliente: d.cliente || '', projeto: d.desc || '', material: d.material || '', obs: obs || '', img: img }) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) { aviso('Não enviei: ' + ((j && (j.erro || j.error)) || 'erro')); return; }
      aviso(j.via === 'direto' ? 'Ficha técnica enviada a ' + j.nome + ' no WhatsApp.' : '' + j.nome + ' estava sem conversa recente: mandei um aviso; quando ele responder, a ficha vai sozinha.');
    }).catch(function (er) { aviso('Não enviei: ' + er.message); });
  }
  function enviarAoCliente(d) {
    var dc = Object.assign({}, d, { paraCliente: true });
    var v = document.getElementById('desCliSh'); if (v) v.remove();
    var o = document.createElement('div'); o.id = 'desCliSh';
    o.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center';
    o.innerHTML = '<div style="width:100%;max-width:520px;background:var(--hs2);border-top:1px solid var(--hbd2);border-radius:20px 20px 0 0;padding:16px 14px calc(18px + env(safe-area-inset-bottom));color:var(--ht);font-family:Outfit,inherit">'
      + '<div style="font-weight:800;color:var(--ht);font-size:1.05rem;margin-bottom:4px">' + ic('celular') + ' Ficha para o cliente</div><div style="font-size:.78rem;color:var(--ht3);margin-bottom:12px">O desenho com as medidas, sem a lista de corte. ' + (d.cliente ? 'Cliente: <b>' + String(d.cliente).replace(/</g, '&lt;') + '</b>' : '') + '</div>'
      + '<button data-c="helena" class="des-bt" style="width:100%;margin-bottom:8px">' + ic('chat') + ' Enviar pelo WhatsApp da HR (Helena)</button>'
      + '<button data-c="share" class="des-bt des-bt2" style="width:100%;margin-bottom:8px">' + ic('enviar') + ' Compartilhar / baixar imagem</button>'
      + '<button data-c="x" class="des-bt des-bt2" style="width:100%">Cancelar</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-c]'); if (e.target === o || (b && b.getAttribute('data-c') === 'x')) { o.remove(); return; } if (!b) return;
      var c = b.getAttribute('data-c'); o.remove();
      if (c === 'share') { pngDe(dc).then(function (bl) { var nome = 'Projeto ' + (d.cliente || 'HR') + '.png', f = new File([bl], nome, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: nome }).catch(function () {}); var u2 = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u2; l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u2); }, 4000); }).catch(function (er) { aviso(er.message); }); return; }
      var cfg = null; try { cfg = _getBotCfg(); } catch (er) {} if (!cfg || !cfg.url) { aviso('A Helena não está configurada neste aparelho. Use Compartilhar.'); return; }
      var tel = (await hrTexto('WhatsApp de ' + (d.cliente || 'cliente') + ' (com DDD). Deixe em branco para a Helena procurar pelo nome:', telDoCliente(d.cliente))); if (tel === null) return;
      aviso('Enviando o desenho…');
      pngDe(dc).then(function (bl) { return b64(bl); }).then(function (img) {
        return fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/ficha/cliente', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ cliente: d.cliente || '', projeto: d.desc || '', tel: String(tel || '').replace(/\D/g, ''), img: img }) });
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) { aviso('Não enviei: ' + ((j && (j.erro || j.error)) || 'erro')); return; }
        aviso(j.via === 'direto' ? 'Desenho enviado ao cliente no WhatsApp.' : 'O cliente estava sem conversa recente: mandei um aviso. Quando ele responder, o desenho vai sozinho.');
      }).catch(function (er) { aviso('Não enviei: ' + er.message); });
    });
  }
  window.abrirDesenho = abrir; window.__hrDesTeste = { paginas: paginas, paginacaoSvg: paginacaoSvg, planoCorte: planoCorte, pecasDoPedido: pecasDoPedido, MODS: MODS, miniSvg: miniSvg, folhaSvg: folhaSvg, novo: novo, novaPeca: novaPeca, corte: corte, itemProducao: itemProducao, notas: notas, descAuto: descAuto, interpretar: interpretar, textoDoOrcamento: textoDoOrcamento, entendi: entendi, avisos: avisos, migrar: migrar, st: st, guardar: guardar };
})();
