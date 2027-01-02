// ═══════════════════════════════════════════════════════════════════════════
// app-fin-acerto.js: CONFERIR FINANÇAS (janeiro/2027)
// Duas coisas que faltavam para o financeiro bater:
//  1. Acertar o saldo: quanto existe de verdade no banco e na carteira agora. Dali em diante o saldo do app
//     só anda com o que entra e sai (CFG.caixaInicio = { data, banco, dinheiro, base }).
//  2. Conferir: acha o que está errado nos lançamentos antigos (repetido, sem categoria, com a data errada,
//     conta a receber que já é de um serviço) e resolve um por um. Nada é apagado sem o toque do dono.
// Carregar DEPOIS de app-financas.js, app-boletos.js e app-funcionarios.js.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var ID = 'finAcerto', VOLTA = 120; // dias para trás
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dias(a, b) { return Math.round((Date.parse(a + 'T12:00:00') - Date.parse(b + 'T12:00:00')) / 86400000); }
  function num(v) { var r = String(v || '').replace(/[^\d,.-]/g, ''); if (r.indexOf(',') > -1) r = r.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(r)) r = r.replace(/\./g, ''); var n = parseFloat(r); return isNaN(n) ? null : Math.round(n * 100) / 100; }
  function oks() { if (!CFG.finOk || typeof CFG.finOk !== 'object') CFG.finOk = {}; return CFG.finOk; }
  function par(a, b) { return [String(a.id), String(b.id)].sort().join('_').replace(/[.#$\/\[\]]/g, '-'); } // chave aceita pelo Firebase

  // ── o que está errado ─────────────────────────────────────────────
  var COMUNS = /^(recebido|entrada|aceito|pagamento|final|concluido|entrega|pix|mercado|pago|dinheiro|cartao|transferencia|para|boleto|material|decendio|adiantamento|vale|enviado|sinal|cliente|conta|compra|servico|recebimento|cozinha|bancada|banheiro|com|dos|das)$/;
  function nomes(t) { var o = {}; norm((t.desc || '') + ' ' + (t.cli || '')).split(' ').forEach(function (w) { if (w.length > 2 && !COMUNS.test(w) && !/^\d+$/.test(w)) o[w] = 1; }); return o; }
  function origem(t) { return t._rhPagId ? 'rh' : t._bolId != null ? 'boleto' : t._extId ? 'extrato' : (t.waId || t.mpId || t.origem === 'mpx' || t.origem === 'whatsapp') ? 'whats' : 'mao'; }
  function repetidos(T) {
    var out = [], ok = oks(), usado = {};
    var G = {}; T.forEach(function (t) { if (+t.value > 0) { var k = t.type + '|' + Math.round(t.value * 100); (G[k] = G[k] || []).push(t); } });
    Object.keys(G).forEach(function (k) {
      var l = G[k]; if (l.length < 2) return;
      for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) {
        var a = l[i], b = l[j]; if (usado[a.id] || usado[b.id] || ok[par(a, b)]) continue;
        if (Math.abs(dias(a.date, b.date)) > 1) continue;
        if (a._rhPagId && b._rhPagId || a._bolId != null && b._bolId != null && a._bolId !== b._bolId || a._extId && b._extId) continue; // são mesmo dois
        var na = nomes(a), nb = nomes(b), ka = Object.keys(na), kb = Object.keys(nb), comum = ka.some(function (w) { return nb[w]; });
        var igual = norm(a.desc) === norm(b.desc), semNome = !ka.length || !kb.length;
        // mesmo texto, mesma pessoa, ou um deles veio do banco/WhatsApp sem nome
        if (!(igual || comum || (semNome && origem(a) !== origem(b)))) continue;
        usado[a.id] = usado[b.id] = 1; out.push([a, b]);
      }
    });
    return out;
  }
  function boletosErrados(T) {
    var out = [], usado = {};
    (DB.b || []).forEach(function (b) {
      if (!b || b.status !== 'pago' || !b.dtPag) return;
      var v = +b.valorPago > 0 ? +b.valorPago : +b.valor, n = norm(b.cli || b.desc); if (!n || !(v > 0)) return;
      var l = T.filter(function (t) { return !usado[t.id] && t._bolId == null && t.type === (b.tipo === 'receber' ? 'in' : 'out') && Math.abs(t.value - v) < 0.011 && norm(t.desc).indexOf(n) === 0 && t.date >= b.dtPag && dias(t.date, b.dtPag) <= 60; });
      if (l.length !== 1) return; // mais de um: vai para "repetidos" primeiro
      usado[l[0].id] = 1;
      if (l[0].date !== b.dtPag || (b.tipo === 'pagar' && !l[0].cat)) out.push({ t: l[0], b: b });
    });
    return out;
  }
  // Pix do Mercado Pago que é de um serviço da agenda, mas ninguém deu baixa
  function semBaixa(T) {
    var ok = oks(), serv = finAReceber().serv, out = [], usado = {}, de = addD(td(), -45);
    T.forEach(function (t) {
      if (t.type !== 'in' || t.jId != null || t.date < de || ok['s' + String(t.id).replace(/[.#$\/\[\]]/g, '-')] || !(t.mpId || /mercado ?pago/i.test(t.desc || ''))) return;
      var n = nomes(t), c = serv.filter(function (x) { return !usado[x.j.id] && t.value <= x.falta + 0.01 && Object.keys(nomes({ desc: x.j.cli })).some(function (w) { return n[w]; }); });
      if (!c.length && !Object.keys(n).length) c = serv.filter(function (x) { return !usado[x.j.id] && Math.abs(x.falta - t.value) < 0.011; });
      if (c.length !== 1) return;
      // o sinal já baixado não pode ser baixado de novo: soma o que explica o "pago" do serviço
      var j = c[0].j, pago = (+j.value || 0) - c[0].falta, nj = nomes({ desc: j.cli });
      var explica = (DB.t || []).reduce(function (s, x) { if (!x || x === t || x.type !== 'in') return s; var nx = nomes(x); return s + (String(x.jId) === String(j.id) || (x.jId == null && Object.keys(nj).some(function (w) { return nx[w]; })) ? +x.value || 0 : 0); }, 0);
      if (explica + t.value <= pago + 0.01) return;
      usado[j.id] = 1; out.push({ t: t, j: j, falta: c[0].falta });
    });
    return out;
  }
  function achar() {
    var hoje = td(), de = addD(hoje, -VOLTA);
    var T = (DB.t || []).filter(function (t) { return t && (t.type === 'in' || t.type === 'out') && t.date && t.date >= de; });
    var bol = boletosErrados(T), noBol = {}; bol.forEach(function (x) { noBol[x.t.id] = 1; });
    var rep = repetidos(T); rep.forEach(function (p) { noBol[p[0].id] = noBol[p[1].id] = 1; }); // primeiro decide o repetido, depois a categoria
    return {
      saldo: !CFG.caixaInicio,
      rep: rep, serv: semBaixa(T),
      bol: bol,
      cat: T.filter(function (t) { return t.type === 'out' && !t.isProLabore && !finCatDe(t) && !noBol[t.id]; }),
      fut: T.filter(function (t) { return t.date > hoje; }),
      pend: (DB.t || []).filter(function (t) { return t && t.type === 'pend' && finPendRepetida(t); })
    };
  }
  function total(a) { return (a.saldo ? 1 : 0) + a.serv.length + a.rep.length + (a.bol.length ? 1 : 0) + a.cat.length + a.fut.length + (a.pend.length ? 1 : 0); }

  // ── tela ──────────────────────────────────────────────────────────
  var CSS = '#finAcerto{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}'
    + '#finAcerto .fa-f{background:var(--hr-fundo,#0a0d0d);color:var(--tx);width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(24px + env(safe-area-inset-bottom));border-top:1px solid var(--hr-linha);overscroll-behavior:contain}'
    + '@media(min-width:800px){#finAcerto{align-items:center}#finAcerto .fa-f{border-radius:22px;border:1px solid var(--hr-linha)}}'
    + '#finAcerto .fa-h{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px}#finAcerto .fa-h h2{margin:0;font-size:1.15rem;font-weight:800;flex:1}#finAcerto .fa-h p{margin:3px 0 0;font-size:.82rem;color:var(--t3);font-weight:400}'
    + '#finAcerto .fa-x{width:44px;height:44px;flex:none;border-radius:50%;border:1px solid var(--hr-linha);background:none;color:var(--tx);font-size:1.1rem;cursor:pointer}'
    + '#finAcerto .fa-c{border:1px solid var(--hr-linha);border-radius:16px;padding:14px;margin-bottom:12px;background:var(--hr-campo)}#finAcerto .fa-c h3{margin:0 0 4px;font-size:.95rem;font-weight:700}#finAcerto .fa-c>p{margin:0 0 10px;font-size:.8rem;line-height:1.45;color:var(--t3)}'
    + '#finAcerto .fa-l{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--hr-linha)}#finAcerto .fa-l>div{flex:1;min-width:0;overflow-wrap:anywhere;font-size:.86rem;font-weight:600}#finAcerto .fa-l small{display:block;color:var(--t3);font-weight:400;font-size:.76rem;margin-top:2px}#finAcerto .fa-l>b{white-space:nowrap;font-size:.86rem}'
    + '#finAcerto .fa-bs{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}#finAcerto .fa-b{flex:1;min-width:120px;min-height:48px;padding:10px 12px;border-radius:12px;border:1px solid var(--hr-linha);background:none;color:var(--tx);font:600 .84rem inherit;font-family:inherit;cursor:pointer}#finAcerto .fa-b.p{background:var(--a);color:var(--a-t);border-color:transparent;font-weight:700}'
    + '#finAcerto .fa-cs{display:flex;flex-wrap:wrap;gap:6px}#finAcerto .fa-cs button{min-height:44px;padding:8px 13px;border-radius:99px;border:1px solid var(--hr-linha);background:none;color:var(--tx);font:600 .8rem inherit;font-family:inherit;cursor:pointer}'
    + '#finAcerto label{display:block;font-size:.8rem;color:var(--t3);margin:8px 0 5px}#finAcerto input{width:100%;box-sizing:border-box;min-height:50px;padding:12px 14px;border-radius:12px;border:1px solid var(--hr-linha);background:var(--hr-campo);color:var(--tx);font-size:1.05rem;font-weight:700;font-family:inherit}'
    + '#finAcerto button:focus-visible,#finAcerto input:focus-visible,.fa-card:focus-visible{outline:2px solid var(--a);outline-offset:2px}#finAcerto .fa-b[disabled]{opacity:.5}'
    + '#finBody .fin-recserv{min-height:44px;padding:8px 14px;border-radius:12px}'
    + '.fa-card{display:flex;width:100%;align-items:center;gap:12px;text-align:left;min-height:60px;margin:10px 0;padding:12px 16px;border-radius:16px;border:1px solid var(--hr-linha);background:var(--hr-campo);color:var(--tx);font-family:inherit;cursor:pointer}.fa-card span{flex:1;min-width:0;font-size:.9rem;font-weight:700}.fa-card small{display:block;font-size:.76rem;font-weight:400;color:var(--t3);margin-top:2px}.fa-card b{min-width:30px;height:30px;padding:0 9px;box-sizing:border-box;border-radius:99px;display:grid;place-items:center;background:#e0a530;color:#1a1200;font-size:.82rem}.fa-card.ok b{background:var(--a);color:var(--a-t)}';
  function css() { if (document.getElementById('finAcertoCss')) return; var s = document.createElement('style'); s.id = 'finAcertoCss'; s.textContent = CSS; document.head.appendChild(s); }
  function linha(t) { return '<div class="fa-l"><div>' + esc(t.desc || 'Sem descrição') + '<small>' + fd(t.date) + ' · ' + ({ rh: 'veio do RH', boleto: 'veio do boleto', extrato: 'veio do extrato', whats: 'veio da Helena', mao: 'lançado no app' })[origem(t)] + '</small></div><b>' + (t.type === 'in' ? '+' : '−') + ' R$ ' + fm(t.value) + '</b></div>'; }
  function bt(txt, ac, p) { return '<button type="button" class="fa-b' + (p ? ' p' : '') + '" data-fa="' + esc(ac) + '">' + txt + '</button>'; }
  function rotulos() { var o = []; document.querySelectorAll('#fCat option').forEach(function (x) { if (x.value) o.push([x.value, x.textContent.replace(/^[^\wÀ-ú]+/, '')]); }); return o; }

  function pagina(modo) {
    var a = achar(), n = total(a), h = '';
    if (modo === 'saldo') {
      var ci = CFG.caixaInicio, mp = window.hrMPSaldo && hrMPSaldo();
      h = cab('Acertar o saldo', 'Abra o app do banco, conte a carteira e escreva quanto tem agora.')
        + '<div class="fa-c"><label for="faBanco">No banco (some Mercado Pago e as outras contas da empresa)</label><input id="faBanco" inputmode="decimal" placeholder="0,00" autocomplete="off">' + (mp ? '<p style="margin:8px 0 0">No Mercado Pago tem R$ ' + fm(mp.valor) + (mp.agora ? ' agora.' : ' (' + fd(mp.data) + ').') + '</p>' : '')
        + '<label for="faDin">Em dinheiro</label><input id="faDin" inputmode="decimal" placeholder="0,00" autocomplete="off">'
        + '<p style="margin:12px 0 0">Hoje o app mostra R$ ' + fm(finSaldoCaixa()) + (ci ? '. Último acerto em ' + fd(ci.data) : '') + '. Os lançamentos antigos continuam guardados; só o ponto de partida do saldo muda.</p></div>'
        + '<div class="fa-bs">' + bt('Voltar', 'lista') + bt('Salvar saldo', 'salvasaldo', 1) + '</div>';
      return h;
    }
    h = cab('Conferir Finanças', n ? n + (n === 1 ? ' ponto para resolver' : ' pontos para resolver') + ', dos últimos ' + Math.round(VOLTA / 30) + ' meses' : 'Tudo certo nos últimos ' + Math.round(VOLTA / 30) + ' meses');
    if (a.saldo) h += '<div class="fa-c"><h3>O saldo nunca foi acertado</h3><p>O app soma tudo que já foi lançado na vida da empresa, por isso não bate com o banco.</p><div class="fa-bs">' + bt('Acertar o saldo', 'saldo', 1) + '</div></div>';
    a.rep.slice(0, 15).forEach(function (p) {
      h += '<div class="fa-c"><h3>É o mesmo dinheiro?</h3><p>' + (p[0].type === 'in' ? 'Essa entrada' : 'Esse gasto') + ' aparece duas vezes, com o mesmo valor e quase no mesmo dia.</p>' + linha(p[0]) + linha(p[1])
        + '<div class="fa-bs">' + bt('São dois, está certo', 'dois:' + p[0].id + ':' + p[1].id) + bt('É o mesmo, tirar um', 'um:' + p[0].id + ':' + p[1].id, 1) + '</div></div>';
    });
    a.serv.slice(0, 10).forEach(function (x) { h += '<div class="fa-c"><h3>É o pagamento de ' + esc(x.j.cli) + '?</h3><p>' + esc(x.j.desc || 'Serviço') + ', falta R$ ' + fm(x.falta) + '. O dinheiro já está em Finanças; falta dar baixa no serviço.</p>' + linha(x.t) + '<div class="fa-bs">' + bt('Não é', 'snao:' + x.t.id) + bt('É, dar baixa', 'ssim:' + x.t.id + ':' + x.j.id, 1) + '</div></div>'; });
    if (a.bol.length) h += '<div class="fa-c"><h3>Boletos no dia errado ou sem categoria</h3><p>Entraram no dia em que foram marcados, e não no dia em que foram pagos.</p>' + a.bol.slice(0, 8).map(function (x) { return '<div class="fa-l"><div>' + esc(x.b.cli || x.b.desc) + '<small>' + (x.t.date === x.b.dtPag ? 'sem categoria' : 'de ' + fd(x.t.date) + ' para ' + fd(x.b.dtPag)) + '</small></div><b>R$ ' + fm(x.t.value) + '</b></div>'; }).join('') + (a.bol.length > 8 ? '<p style="margin:8px 0 0">e mais ' + (a.bol.length - 8) + '</p>' : '') + '<div class="fa-bs">' + bt('Corrigir ' + (a.bol.length === 1 ? 'este boleto' : 'os ' + a.bol.length), 'bol', 1) + '</div></div>';
    if (a.pend.length) h += '<div class="fa-c"><h3>A receber contado duas vezes</h3><p>O serviço já está na agenda com o que falta pagar. Essas linhas antigas repetem o valor e já não entram na soma.</p>' + a.pend.slice(0, 8).map(function (t) { return '<div class="fa-l"><div>' + esc(t.desc) + '</div><b>R$ ' + fm(t.value) + '</b></div>'; }).join('') + '<div class="fa-bs">' + bt('Apagar ' + (a.pend.length === 1 ? 'a linha repetida' : 'as ' + a.pend.length + ' linhas'), 'pend', 1) + '</div></div>';
    a.fut.slice(0, 10).forEach(function (t) { h += '<div class="fa-c"><h3>Data que ainda não chegou</h3>' + linha(t) + '<div class="fa-bs">' + bt('Abrir e acertar', 'edit:' + t.id) + bt('Foi hoje', 'hoje:' + t.id, 1) + '</div></div>'; });
    var R = rotulos();
    a.cat.slice(0, 15).forEach(function (t) { h += '<div class="fa-c"><h3>Com o que foi esse gasto?</h3>' + linha(t) + '<div class="fa-cs">' + R.map(function (r) { return '<button type="button" data-fa="cat:' + t.id + ':' + esc(r[0]) + '">' + esc(r[1]) + '</button>'; }).join('') + '<button type="button" data-fa="cat:' + t.id + ':__dono">Meu, pessoal</button></div></div>'; });
    if (a.cat.length > 15 || a.rep.length > 15) h += '<p style="font-size:.8rem;color:var(--t3);text-align:center">Resolva estes e os próximos aparecem.</p>';
    if (!a.saldo) h += '<div class="fa-bs">' + bt('Acertar o saldo de novo', 'saldo') + '</div>';
    return h;
  }
  function cab(t, s) { return '<div class="fa-h"><h2 id="faTit">' + t + '<p>' + s + '</p></h2><button type="button" class="fa-x" data-fa="x" aria-label="Fechar">✕</button></div>'; }
  function abrir(modo) {
    css(); var o = document.getElementById(ID), st = 0;
    if (!o) { o = document.createElement('div'); o.id = ID; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'faTit'); o.innerHTML = '<div class="fa-f"></div>'; o.addEventListener('click', toque); document.body.appendChild(o); }
    else st = o.firstChild.scrollTop;
    o.firstChild.innerHTML = pagina(modo); o.firstChild.scrollTop = modo ? 0 : st;
  }
  function fechar() { var o = document.getElementById(ID); if (o) o.remove(); }
  function tr(id) { return (DB.t || []).find(function (t) { return String(t.id) === String(id); }); }
  function salvar() { DB.sv(); try { renderFin(); } catch (e) {} abrir(); }

  // dos dois repetidos, fica o que está ligado a serviço, boleto ou RH; o que o outro sabia passa para ele
  function forca(t) { return (t.jId ? 8 : 0) + (t._rhPagId ? 8 : 0) + (t._bolId != null ? 8 : 0) + (t._notaId ? 8 : 0) + (finCatDe(t) ? 2 : 0) + (t.cli ? 1 : 0) + Math.min(1, Object.keys(nomes(t)).length); }
  function juntar(a, b) {
    var fica = forca(b) > forca(a) ? b : a, sai = fica === a ? b : a;
    ['waId', 'mpId', '_extId', 'cli', 'cat', 'jId', '_bolId', '_rhPagId', '_notaId', 'funcionarioId'].forEach(function (k) { if (fica[k] == null && sai[k] != null && !(k === 'cat' && fica.isProLabore)) fica[k] = sai[k]; });
    DB.t.splice(DB.t.indexOf(sai), 1); DB.marcarExcluido('t', sai.id);
  }
  function toque(ev) {
    if (ev.target.id === ID) return fechar();
    var el = ev.target.closest('[data-fa]'); if (!el) return;
    var p = el.getAttribute('data-fa').split(':'), a, b, t;
    if (p[0] === 'x') return fechar();
    if (p[0] === 'saldo') { abrir('saldo'); var i = document.getElementById('faBanco'); if (i) i.focus(); return; }
    if (p[0] === 'lista') return abrir();
    if (p[0] === 'salvasaldo') {
      var bn = num(document.getElementById('faBanco').value), dn = num(document.getElementById('faDin').value);
      if (bn == null && dn == null) { toast('Escreva quanto tem no banco ou em dinheiro'); return; }
      var hoje = td(), mov = 0;
      // o que já foi lançado hoje está dentro do valor informado
      (DB.t || []).forEach(function (x) { if (x.date && x.date >= hoje && (x.type === 'in' || x.type === 'out')) mov += (x.type === 'in' ? 1 : -1) * (+x.value || 0); });
      var tot = (bn || 0) + (dn || 0);
      CFG.caixaInicio = { data: hoje, banco: bn || 0, dinheiro: dn || 0, base: Math.round((tot - mov) * 100) / 100, em: Date.now() };
      svCFG(); toast('Saldo acertado: R$ ' + fm(tot)); return salvar();
    }
    if (p[0] === 'dois') { a = tr(p[1]); b = tr(p[2]); if (a && b) { oks()[par(a, b)] = 1; svCFG(); } return salvar(); }
    if (p[0] === 'um') {
      a = tr(p[1]); b = tr(p[2]); if (!a || !b) return abrir();
      var ca = JSON.parse(JSON.stringify(a)), cb = JSON.parse(JSON.stringify(b)); juntar(a, b); salvar();
      if (typeof _undoAction === 'function') _undoAction('Repetido retirado', function () { [ca, cb].forEach(function (x) { DB.desmarcarExcluido('t', x.id); var i = DB.t.findIndex(function (y) { return String(y.id) === String(x.id); }); if (i < 0) DB.t.unshift(x); else DB.t[i] = x; }); /* só este par */ DB.sv(); try { renderFin(); } catch (e) {} if (document.getElementById(ID)) abrir(); });
      return;
    }
    if (p[0] === 'bol') { boletosErrados((DB.t || []).filter(function (x) { return x.date && x.date >= addD(td(), -VOLTA); })).forEach(function (x) { x.t.date = x.b.dtPag; _bLigarTr(x.t, x.b); }); return salvar(); }
    if (p[0] === 'pend') { achar().pend.forEach(function (x) { DB.t.splice(DB.t.indexOf(x), 1); DB.marcarExcluido('t', x.id); }); return salvar(); }
    t = tr(p[1]); if (!t) return abrir();
    if (p[0] === 'snao') { oks()['s' + String(t.id).replace(/[.#$\/\[\]]/g, '-')] = 1; svCFG(); return salvar(); }
    if (p[0] === 'ssim') {
      var j = (DB.j || []).find(function (x) { return String(x.id) === p[2]; }); if (!j) return abrir();
      t.jId = j.id; if (window.HRRec && HRRec.baixar) HRRec.baixar(j, +t.value || 0); else { j.pago = Math.round(((+j.pago || 0) + (+t.value || 0)) * 100) / 100; _hrSincRecebido(j); }
      toast('Baixa dada em ' + j.cli); return salvar();
    }
    if (p[0] === 'edit') { fechar(); return openEditTr(t.id); }
    if (p[0] === 'hoje') { t.date = td(); return salvar(); }
    if (p[0] === 'cat') { if (p[2] === '__dono') { t.isProLabore = true; delete t.cat; } else t.cat = p[2]; return salvar(); }
  }

  // ── cartão no Resumo de Finanças ──────────────────────────────────
  function cartao() {
    var b = document.getElementById('finBody'), v = document.getElementById('finAcertoCard'); if (v) v.remove();
    if (!b || _finTab !== 'resumo') return;
    css(); var n = 0; try { n = total(achar()); } catch (e) { console.warn('[acerto]', e); return; }
    var c = document.createElement('button'); c.type = 'button'; c.id = 'finAcertoCard'; c.className = 'fa-card' + (n ? '' : ' ok'); c.onclick = function () { abrir(); };
    c.innerHTML = '<span>Conferir Finanças<small>' + (n ? 'Repetidos, sem categoria, datas e saldo' : 'Nada para corrigir') + '</small></span><b>' + (n || '✓') + '</b>';
    b.insertBefore(c, b.firstChild ? b.firstChild.nextSibling : null);
  }
  function instalar() {
    var o = window.renderFinBody; if (typeof o !== 'function' || o._acerto) return;
    var f = function () { var r = o.apply(this, arguments); cartao(); return r; }; f._acerto = true; window.renderFinBody = f;
    var s = document.getElementById('finSaldo'); // tocar no saldo também acerta
    if (s) { s.style.cursor = 'pointer'; s.setAttribute('role', 'button'); s.setAttribute('tabindex', '0'); s.title = 'Acertar o saldo'; s.onclick = function () { abrir('saldo'); }; s.onkeydown = function (e) { if (e.key === 'Enter') abrir('saldo'); }; }
  }
  window.hrFinAcerto = { abrir: abrir, achar: achar };
  if (document.readyState === 'complete') instalar(); else window.addEventListener('load', instalar);
})();
