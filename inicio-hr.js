/* inicio-hr.js: PLANO DE HOJE. A tela inicial diz quanto falta (ou sobra), o que fazer primeiro e quais orçamentos cobrem o buraco.
   Só lê os dados do app (DB, HR_FUNC); não grava lançamento, pagamento nem orçamento. */
(function () {
  'use strict';
  var S = { dias: 15, sel: {}, conta: false, antigo: false, esc: localStorage.getItem('hr_ini_esc') === '1' };
  var DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function hoje() { return iso(new Date()); }
  function soma(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function dif(a, b) { return Math.round((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5); }
  function dm(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
  function n(v) { v = typeof v === 'number' ? v : parseFloat(v); return isFinite(v) ? v : 0; }
  function rs(v) { v = Math.round(v); return (v < 0 ? '−' : '') + 'R$ ' + Math.abs(v).toLocaleString('pt-BR'); }
  function $r(v) { return '<span class="hi-r">' + rs(v) + '</span>'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function ic(k) { return window.HRPinta ? HRPinta.icone(k) : ''; }
  function db(k) { return (typeof DB !== 'undefined' && DB[k]) || []; }
  function cur(t, m) { t = String(t || '').trim(); return t.length > m ? t.slice(0, m - 1).trim() + '…' : t; }
  function pl(q, a, b) { return q + ' ' + (q === 1 ? a : b); }

  // Equipe: o último pagamento vencido ainda em aberto + os próximos. Mesmo cálculo da tela Pagar equipe.
  var memo = { k: '', v: [] };
  function equipe(fim) {
    var h = hoje(), F = {}, out = []; try { F = HR_FUNC.getFuncionarios() || {}; } catch (e) { return out; }
    var k = fim + '|' + h + '|' + ['hr_registros', 'hr_pagamentos', 'hr_funcionarios'].map(function (c) { return (localStorage.getItem(c) || '').length; }).join() + '|' + Math.floor(Date.now() / 60000); if (memo.k === k) return memo.v;
    Object.keys(F).forEach(function (id) {
      var f = F[id]; if (!f || f.ativo === false || f.socio) return; var venc = null;
      for (var off = -2; off <= 2; off++) {
        var b = new Date(); b = new Date(b.getFullYear(), b.getMonth() + off, 1);
        for (var q = 1; q <= 3; q++) {
          try {
            var due = iso(HR_FUNC._vencDate(f, q, b.getFullYear(), b.getMonth())), mes = b.getFullYear() + '-' + p2(b.getMonth() + 1), per = HR_FUNC._periodoDecendio(q, mes, f); if (per.num !== q || due > fim) continue;
            var it = { due: due, f: f, q: q, mes: mes, per: per }; if (due <= h) { if (!venc || due > venc.due) venc = it; } else out.push(it);
          } catch (e) {}
        }
      }
      if (venc) out.push(venc);
    });
    out = out.map(function (x) { try { x.v = n(HR_FUNC._calcValorAPagar(HR_FUNC.calcSaldoFuncionario(x.f.id, x.per.di, x.per.df), x.f, true, x.q, x.mes)); } catch (e) { x.v = 0; } return x; }).filter(function (x) { return x.v > .5; });
    memo = { k: k, v: out }; return out;
  }
  function fixos(comEquipe) { return ((typeof CFG !== 'undefined' && CFG.fixos) || []).filter(function (f) { return n(f.v) > 0 && !(comEquipe && /sal[aá]ri|funcion|folha|equipe/i.test(f.n || f.nome || f.nm || '')); }); }
  function pagarAberto() { return db('b').filter(function (b) { return b && b.tipo === 'pagar' && b.status !== 'pago' && b.status !== 'cancelado'; }); }
  function orcs() { // esperando resposta, dos últimos 60 dias, um por cliente
    var h = hoje(), v = {}; db('q').forEach(function (q) { if (!q || !/^(pendente|enviado|aguardando|)$/.test(String(q.status || '').toLowerCase()) || q.arquivado || n(q.vista) <= 0) return; var d = String(q.date || '').slice(0, 10); if (!d || dif(h, d) > 60) return; var k = String(q.cli || '').trim().toLowerCase(); if (!v[k] || d > v[k].d) v[k] = { id: String(q.id), cli: q.cli || 'Cliente', tipo: q.tipo || '', mat: q.mat || '', v: n(q.vista), d: d, dias: dif(h, d) }; });
    return Object.keys(v).map(function (k) { return v[k]; }).sort(function (a, b) { return b.v - a.v; });
  }
  function calcula() {
    var h = hoje(), fim = soma(h, S.dias), tem = 0, ev = [];
    tem = finSaldoCaixa(); // o mesmo saldo da tela Dinheiro (antes somava a vida inteira da empresa)
    finAReceber().serv.forEach(function (x) { var d = x.venc || String(x.j.end || '').slice(0, 10); if (d && d >= h && d <= fim) ev.push({ d: d, v: x.falta, n: x.j.cli || 'Cliente', s: (x.venc ? 'combinado para ' : 'entrega ') + dm(d) }); });
    finAReceber().pend.forEach(function (t) { if (t.date && t.date >= h && t.date <= fim) ev.push({ d: t.date, v: n(t.value), n: t.desc || 'A receber', s: 'recebe ' + dm(t.date) }); });
    db('b').forEach(function (b) { if (b && b.tipo === 'receber' && b.status !== 'pago' && b.status !== 'cancelado' && b.venc >= h && b.venc <= fim) ev.push({ d: b.venc, v: n(b.valor), n: b.desc || 'Boleto a receber', s: 'recebe ' + dm(b.venc) }); });
    pagarAberto().forEach(function (b) { if (!b.venc || b.venc > fim) return; ev.push({ d: b.venc < h ? h : b.venc, v: -n(b.valor), n: b.desc || 'Boleto', s: (b.venc < h ? 'venceu ' : 'vence ') + dm(b.venc) }); });
    var eq = equipe(fim), pd = {}; eq.forEach(function (x) { var d = x.due < h ? h : x.due; pd[x.due] = pd[x.due] || { d: d, v: 0, q: 0 }; pd[x.due].v -= x.v; pd[x.due].q++; });
    Object.keys(pd).forEach(function (k) { ev.push({ d: pd[k].d, v: pd[k].v, n: 'Equipe', s: pl(pd[k].q, 'pessoa', 'pessoas') + (k <= h ? ', venceu ' : ', dia ') + dm(k) }); });
    if (S.dias >= 15) { var fx = fixos(eq.length > 0), tf = fx.reduce(function (a, f) { return a + n(f.v); }, 0); if (tf) ev.push({ d: soma(h, 15), v: -tf, n: 'Custos fixos do mês', s: 'estimativa das Configurações' }); }
    var add = 0; orcs().forEach(function (o) { if (S.sel[o.id]) add += o.v / 2; });
    ev.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : b.v - a.v; });
    var base = [], com = [], a = tem, i, d; for (i = 0; i <= S.dias; i++) { d = soma(h, i); ev.forEach(function (e) { if (e.d === d) a += e.v; }); base.push(a); com.push(a + add); }
    var ent = 0, sai = 0; ev.forEach(function (e) { if (e.v > 0) ent += e.v; else sai -= e.v; });
    return { h: h, fim: fim, tem: tem, ent: ent, sai: sai, ev: ev, base: base, com: com, add: add, saldo: base[S.dias], pior: Math.min.apply(null, base), eq: eq };
  }
  function curva(c) {
    var W = 340, H = 132, t = c.base.concat(c.com, [0]), mx = Math.max.apply(null, t), mn = Math.min.apply(null, t), g = (mx - mn) || 1, y = function (v) { return 10 + (H - 24) * (mx - v) / g; }, x = function (i) { return 4 + (W - 8) * i / (c.base.length - 1); };
    var L = function (a) { var s = 'M' + x(0) + ' ' + y(a[0]).toFixed(1); for (var i = 1; i < a.length; i++) s += 'H' + x(i).toFixed(1) + 'V' + y(a[i]).toFixed(1); return s; }, z = y(0).toFixed(1), ult = c.add ? c.com : c.base;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Dinheiro dia a dia até ' + dm(c.fim) + '">' +
      '<defs><clipPath id="hiN"><rect x="0" y="' + z + '" width="' + W + '" height="' + H + '"/></clipPath><clipPath id="hiP"><rect x="0" y="-10" width="' + W + '" height="' + (+z + 10) + '"/></clipPath></defs>' +
      '<path d="' + L(ult) + 'V' + z + 'H' + x(0) + 'Z" clip-path="url(#hiN)" style="fill:var(--hr-ruim-f)"/><path d="' + L(ult) + 'V' + z + 'H' + x(0) + 'Z" clip-path="url(#hiP)" style="fill:var(--hr-ok-f)"/>' +
      '<path d="M0 ' + z + 'H' + W + '" style="stroke:var(--hr-fraco);fill:none" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>' +
      (c.add ? '<path d="' + L(c.base) + '" style="stroke:var(--hr-fraco);fill:none" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>' : '') +
      '<path d="' + L(ult) + '" clip-path="url(#hiN)" style="stroke:var(--hr-ruim);fill:none" stroke-width="2.6" vector-effect="non-scaling-stroke"/><path d="' + L(ult) + '" clip-path="url(#hiP)" style="stroke:var(--hr-ok);fill:none" stroke-width="2.6" vector-effect="non-scaling-stroke"/>' +
      '<path id="hiFio" d="" style="stroke:var(--hr-tinta);fill:none" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>';
  }
  function semSaldo() { return !(typeof CFG !== 'undefined' && CFG && CFG.caixaInicio); }
  function frase(c) { // uma frase que decide
    var v = c.saldo + c.add; if (S.esc) return ['Dinheiro até ' + dm(c.fim), v, ''];
    return v < 0 ? ['Até ' + dm(c.fim) + ', faltam', -v, 'ruim'] : ['Até ' + dm(c.fim) + ', sobram', v, 'bom'];
  }
  function fazer(c) {
    var L = [], h = c.h, ve = c.eq.filter(function (x) { return x.due <= h; }), t = ve.reduce(function (a, x) { return a + x.v; }, 0);
    if (ve.length) L.push({ i: 'gente', c: 'ruim', t: 'Pagar a equipe', s: $r(t) + ' de ' + pl(ve.length, 'pessoa', 'pessoas') + ', venceu ' + dm(ve[0].due), b: 'Abrir', a: 'equipe', p: 1 });
    var bv = pagarAberto().filter(function (b) { return b.venc && b.venc < h; }), bp = pagarAberto().filter(function (b) { return b.venc && b.venc >= h && b.venc <= soma(h, 3); }), s = function (l, k) { return l.reduce(function (a, x) { return a + n(x[k]); }, 0); };
    if (bv.length) L.push({ i: 'nota', c: 'ruim', t: pl(bv.length, 'boleto vencido', 'boletos vencidos'), s: $r(s(bv, 'valor')) + (bv.length === 1 ? ', ' + esc(cur(bv[0].desc, 28)) : ''), b: 'Ver', a: 'bol' });
    var ar = finAReceber(), cv = ar.pend.filter(function (x) { return x.date && x.date < h; }).concat(ar.serv.filter(function (x) { return x.atrasado; }).map(function (x) { return { value: x.falta }; }));
    if (cv.length) L.push({ i: 'dinheiro', c: 'bom', t: 'Cobrar quem está atrasado', s: $r(s(cv, 'value')) + ' de ' + pl(cv.length, 'cliente', 'clientes'), b: 'Cobrar', a: 'rec', p: 1 });
    var at = db('j').filter(function (j) { return j && !j.done && j.stage !== 'entregue' && j.end && j.end < h; });
    if (at.length) L.push({ i: 'alerta', c: 'ruim', t: pl(at.length, 'entrega atrasada', 'entregas atrasadas'), s: esc(cur(at[0].cli, 22)) + ', era ' + dm(at[0].end) + (at.length > 1 ? ' e mais ' + (at.length - 1) : ''), b: 'Ver', a: 'atr' });
    var vi = []; try { vi = _getV().filter(function (v) { return v.status === 'agendada' && v.date === h; }); } catch (e) {}
    if (vi.length) L.push({ i: 'regua', t: pl(vi.length, 'visita hoje', 'visitas hoje'), s: esc(cur(vi[0].cli || vi[0].nome || '', 24)) + (vi[0].hora ? ' às ' + esc(vi[0].hora) : ''), b: 'Ver', a: 'vis' });
    var inn = db('j').filter(function (j) { return j && !j.done && j.start === h; });
    if (inn.length) L.push({ i: 'ferramenta', t: 'Começar hoje', s: esc(cur(inn[0].cli, 22)) + (inn[0].desc ? ', ' + esc(cur(inn[0].desc, 24)) : '') + (inn.length > 1 ? ' e mais ' + (inn.length - 1) : ''), b: 'Ver', a: 'ini' });
    if (bp.length) L.push({ i: 'nota', t: pl(bp.length, 'boleto vence', 'boletos vencem') + ' até ' + dm(soma(h, 3)), s: $r(s(bp, 'valor')), b: 'Ver', a: 'bol' });
    return L;
  }
  function semana(h) {
    var o = ''; for (var i = 0; i < 7; i++) { var d = soma(h, i), dt = new Date(d + 'T12:00:00'); if (dt.getDay() === 0) continue; var l = [];
      db('j').forEach(function (j) { if (!j || j.done || j.stage === 'entregue') return; if (j.end === d) l.push('Entregar ' + esc(cur(String(j.cli || '').split(' ')[0], 14))); else if (j.start === d) l.push('Começar ' + esc(cur(String(j.cli || '').split(' ')[0], 14))); });
      try { _getV().forEach(function (v) { if (v.status === 'agendada' && v.date === d) l.push('Visita' + (v.hora ? ' ' + esc(v.hora) : '')); }); } catch (e) {}
      o += '<div' + (i ? '' : ' class="h"') + '><b>' + (i ? DS[dt.getDay()] + ' ' + dm(d) : 'Hoje') + '</b>' + (l.length ? l.slice(0, 3).map(function (x) { return '<p>' + x + '</p>'; }).join('') + (l.length > 3 ? '<p>e mais ' + (l.length - 3) + '</p>' : '') : '<p>Livre</p>') + '</div>'; }
    return o;
  }
  function html() {
    var c = calcula(), F = frase(c), L = fazer(c), O = orcs(), hr = new Date().getHours(), sau = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite', dt = new Date(), marc = O.filter(function (o) { return S.sel[o.id]; }); S.c = c;
    var falta = Math.max(0, -c.saldo), res = '';
    if (marc.length) { var nv = c.saldo + c.add; res = 'Fechando com <b>' + marc.map(function (o) { return esc(String(o.cli).split(' ')[0]); }).join(', ').replace(/, ([^,]*)$/, ' e $1') + '</b>, entram ' + $r(c.add) + ' de entrada. ' + (nv >= 0 ? '<b>Dá para cobrir até ' + dm(c.fim) + '</b>, sem contar a pedra desses serviços.' : 'Ainda faltam <b>' + $r(-nv) + '</b>, sem contar a pedra desses serviços.'); }
    else res = falta ? 'Marque os orçamentos que você acha que fecha. A conta de cima muda na hora.' : 'Marque um orçamento para ver quanto entra se ele fechar.';
    return '<div class="hi-topo"><div><h1>' + sau + ', Hangel</h1><p>' + ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][dt.getDay()] + ', ' + dt.getDate() + ' de ' + dt.toLocaleDateString('pt-BR', { month: 'long' }) + '</p></div><button class="hi-olho" data-a="olho" aria-pressed="' + S.esc + '" aria-label="' + (S.esc ? 'Mostrar valores' : 'Esconder valores') + '">' + ic(S.esc ? 'cadeado' : 'olho') + '</button></div>' +
      '<section class="hi-c"><div class="hi-cab"><h2>Seu dinheiro</h2><div class="hi-seg" role="group" aria-label="Período">' + [7, 15, 30].map(function (q) { return '<button data-d="' + q + '" aria-pressed="' + (S.dias === q) + '">' + q + ' dias</button>'; }).join('') + '</div></div>' +
        (semSaldo() ? '<p class="hi-frase">Ainda não sei quanto você tem de verdade. Diga quanto há no banco e na carteira, e eu calculo se sobra ou falta.</p><button class="hi-bt p" data-a="saldo" style="width:100%;min-height:52px;margin:12px 0 16px">Acertar o saldo</button>' :
        '<p class="hi-frase">' + F[0] + '</p><div class="hi-num ' + F[2] + '">' + $r(F[1]) + '</div><div class="hi-curva" id="hiCurva">' + curva(c) + '</div><div class="hi-dica" id="hiDica"><span>hoje</span><span>arraste para ver cada dia</span><span>' + dm(c.fim) + '</span></div>') +
        '<div class="hi-tres"><div><small>Tenho</small><b>' + (semSaldo() ? 'acerte' : $r(c.tem)) + '</b></div><div><small>Entra</small><b>' + $r(c.ent) + '</b></div><div><small>Sai</small><b>' + $r(c.sai) + '</b></div></div>' +
        '<button class="hi-lk" data-a="conta" aria-expanded="' + S.conta + '">' + (S.conta ? 'Fechar a conta' : 'Ver o que entrou na conta') + '</button>' +
        (S.conta ? '<ul class="hi-conta">' + (c.ev.length ? c.ev.map(function (e) { return '<li' + (e.v > 0 ? ' class="e"' : '') + '><span>' + esc(cur(e.n, 40)) + '<small>' + esc(e.s) + '</small></span><b>' + (e.v > 0 ? '+' : '') + $r(e.v) + '</b></li>'; }).join('') : '<li><span>Nada lançado para este período.</span></li>') + '</ul><p class="hi-dica">O valor de Tenho parte do saldo que você acertou e anda com o que é lançado. Se não bater com o banco, acerte de novo em Dinheiro.</p>' : '') + '</section>' +
      '<section class="hi-c"><div class="hi-cab"><h2>Faça primeiro</h2></div>' + (L.length ? '<ul class="hi-lista">' + L.slice(0, 5).map(function (x) { return '<li><span class="hi-ic ' + (x.c || '') + '">' + ic(x.i) + '</span><div class="hi-tx"><b>' + x.t + '</b><small>' + x.s + '</small></div><button class="hi-bt' + (x.p ? ' p' : '') + '" data-a="' + x.a + '" aria-label="' + x.b + ': ' + x.t + '">' + x.b + '</button></li>'; }).join('') + '</ul>' : '<p class="hi-vazio">Nada vencido nem atrasado. Bom dia para chamar cliente.</p>') + '</section>' +
      '<section class="hi-c hi-larga"><div class="hi-cab"><h2>' + (falta ? 'O que cobre o que falta' : 'Orçamentos esperando') + '</h2></div>' + (O.length ? '<p class="hi-res" style="margin-top:0" aria-live="polite">' + res + '</p><div class="hi-orc">' + O.slice(0, S.todos ? 40 : 4).map(function (o) { return '<button data-o="' + esc(o.id) + '" aria-pressed="' + !!S.sel[o.id] + '"><span class="hi-mk">' + ic('certo') + '</span><span class="hi-tx"><b>' + esc(cur(o.cli, 26)) + '</b><small>' + esc(cur([o.tipo, o.mat].filter(Boolean).join(' em '), 34)) + ', há ' + pl(o.dias, 'dia', 'dias') + '</small></span><span class="v">' + $r(o.v / 2) + '<small>entrada</small></span></button>'; }).join('') + '</div>' + (O.length > 4 ? '<button class="hi-lk" data-a="todos">' + (S.todos ? 'Mostrar menos' : 'Ver os ' + O.length) + '</button>' : '') + '<button class="hi-bt p g" data-a="chamar">' + ic('fala') + 'Chamar pela Helena</button>' : '<p class="hi-vazio">Nenhum orçamento esperando resposta nos últimos 60 dias.</p><button class="hi-bt p g" data-a="orc">Novo orçamento</button>') + '</section>' +
      '<section class="hi-c hi-larga"><div class="hi-cab"><h2>Próximos dias</h2><button class="hi-lk" data-a="agenda">Agenda</button></div><div class="hi-dias">' + semana(c.h) + '</div></section>' +
      '<div class="hi-at">' + [['orc', 'nota', 'Orçamento'], ['ent', 'mais', 'Entrada'], ['desp', 'menos', 'Despesa'], ['anot', 'lapis', 'Anotações'], ['pedras', 'pedra', 'Pedras'], ['cubas', 'agua', 'Cubas'], ['acess', 'ferramenta', 'Acessórios'], ['compra', 'cartao', 'Compra programada']].map(function (a) { return '<button data-a="' + a[0] + '">' + ic(a[1]) + '<span>' + a[2] + '</span></button>'; }).join('') + '</div>' +
      '<button class="hi-lk hi-mais" data-a="antigo" aria-expanded="' + S.antigo + '">' + (S.antigo ? 'Fechar o painel completo' : 'Abrir o painel completo') + '</button>';
  }
  var ult = '';
  function desenhar(forca) {
    var pg = document.getElementById('pg12'); if (!pg || typeof DB === 'undefined') return;
    var el = document.getElementById('hrInicio'); if (!el) { el = document.createElement('div'); el.id = 'hrInicio'; pg.insertBefore(el, pg.firstChild); ult = ''; }
    var h; try { h = html(); } catch (e) { console.warn('[inicio]', e); mostraAntigo(true); el.remove(); return; }
    if (h !== ult || forca) { ult = h; el.innerHTML = h; el.classList.toggle('hi-esc', S.esc); }
    mostraAntigo(S.antigo);
  }
  function mostraAntigo(v) { var pg = document.getElementById('pg12'); if (pg) [].forEach.call(pg.children, function (x) { if (x.id !== 'hrInicio') x.classList.toggle('hi-antigo-fechado', !v); }); }
  function abre(k) { if (typeof openApp === 'function') openApp(k); }
  var A = {
    saldo: function () { abre(4); if (window.hrFinAcerto) hrFinAcerto.abrir('saldo'); },
    olho: function () { S.esc = !S.esc; localStorage.setItem('hr_ini_esc', S.esc ? '1' : '0'); desenhar(true); }, conta: function () { S.conta = !S.conta; desenhar(); }, todos: function () { S.todos = !S.todos; desenhar(); }, antigo: function () { S.antigo = !S.antigo; desenhar(); },
    equipe: function () { try { HR_FECHAMENTO.abrir(); } catch (e) { abre(30); } }, orc: function () { abre(0); }, ent: function () { openFin('in'); }, desp: function () { openFin('out'); }, anot: function () { abre(13); }, pedras: function () { abre(1); }, cubas: function () { abre(2); }, acess: function () { abre(8); }, agenda: function () { abre(3); },
    compra: function () { var b = [].filter.call(document.querySelectorAll('.sp2-quick button'), function (x) { return /Compra Programada/i.test(x.textContent); })[0]; if (b) b.click(); },
    chamar: function () { var num = ''; try { num = String((CFG.emp && (CFG.emp.botNumero || CFG.emp.whatsBot)) || ''); } catch (e) {} num = num.replace(/\D/g, '') || '557481378409'; window.open('https://wa.me/' + num + '?text=' + encodeURIComponent('chamar clientes'), '_blank'); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#hrInicio button'); if (!b) return; var a = b.getAttribute('data-a'), o = b.getAttribute('data-o'), d = b.getAttribute('data-d'), foco = o ? '[data-o="' + o + '"]' : d ? '[data-d="' + d + '"]' : a ? '[data-a="' + a + '"]' : '';
    if (d) { S.dias = +d; desenhar(); } else if (o) { S.sel[o] = !S.sel[o]; desenhar(); if (navigator.vibrate) navigator.vibrate(8); } else if (A[a]) A[a](); else if (a && typeof _rdGo === 'function') _rdGo(a);
    var n2 = foco && document.querySelector('#hrInicio ' + foco); if (n2 && n2 !== document.activeElement && document.activeElement === document.body) n2.focus({ preventScroll: true });
  });
  function leDia(e) { // passa o dedo na curva: mostra o dinheiro de cada dia
    var w = e.target.closest && e.target.closest('#hiCurva'); if (!w || !S.c) return; if (e.type === 'pointermove' && e.pointerType === 'mouse' && !w.matches(':hover')) return;
    var r = w.getBoundingClientRect(), q = Math.max(0, Math.min(S.dias, Math.round((e.clientX - r.left) / r.width * S.dias))), v = (S.c.add ? S.c.com : S.c.base)[q], d = soma(S.c.h, q), x = 4 + 332 * q / S.dias, k = document.getElementById('hiDica'), f = document.getElementById('hiFio');
    if (f) f.setAttribute('d', 'M' + x.toFixed(1) + ' 0V132'); if (k) k.innerHTML = '<span><b>' + (q ? DS[new Date(d + 'T12:00:00').getDay()] + ' ' + dm(d) : 'hoje') + '</b></span><span><b>' + $r(v) + '</b>' + (S.c.ev.filter(function (z) { return z.d === d; }).length ? ' depois de ' + pl(S.c.ev.filter(function (z) { return z.d === d; }).length, 'conta', 'contas') : '') + '</span>';
  }
  document.addEventListener('pointerdown', leDia); document.addEventListener('pointermove', leDia);
  function liga() {
    if (typeof window.renderDashboard === 'function' && !window.renderDashboard._hr) { var o = window.renderDashboard; window.renderDashboard = function () { var r = o.apply(this, arguments); desenhar(); return r; }; window.renderDashboard._hr = 1; }
    window.voltarSplash = function () { abre(12); }; // uma tela inicial só
    var sp = document.getElementById('sSplash'); if (sp && sp.classList.contains('on')) abre(12);
    var pv = document.getElementById('homePosVenda'), pg = document.getElementById('pg12'); if (pv && pg && pv.children.length) pg.appendChild(pv);
    desenhar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { liga(); }); else setTimeout(liga, 60);
  setInterval(function () { var p = document.getElementById('pg12'); if (!document.hidden && p && p.offsetParent !== null) desenhar(); }, 5000);
  window.HRInicio = { desenhar: desenhar, _calcula: calcula };
})();
