// app-elos.js: UMA ABA CONVERSA COM A OUTRA (janeiro/2027)
// Orçamento, histórico, agenda, visitas e finanças guardam partes do mesmo serviço. A cada DB.sv() este arquivo compara
// o que mudou e leva a mudança para as outras abas. Só age sobre o que mudou agora: dado antigo que não bate aparece em
// Conferir Finanças, para o dono decidir. Tirar serviço da agenda sempre pergunta. Dinheiro nunca é lançado nem apagado aqui.
// Carregar por último (DB.sv já envolvido pelos outros).
(function () {
  'use strict';
  var S = null, apagadas = {}, fila = [], rodando = false;
  var FECHADO = { aceito: 1, entregue: 1, concluido: 1 }, ETAPA = { producao: 0, pronto: 1, entregue: 2, instalado: 3 };
  function r2(n) { return Math.round(((+n || 0) + 1e-9) * 100) / 100; }
  function ig(a, b) { return Math.abs((+a || 0) - (+b || 0)) < 0.011; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function st(q) { return q.status === 'aprovado' ? 'aceito' : (q.status || 'pendente'); }
  function total(q) { try { return r2(_orcTotalDe(q)); } catch (e) { return r2(q.vista); } }
  function desc(q) { return (q.tipo || '') + ' — ' + (q.mat || ''); }
  function visitas() { try { return _getV() || []; } catch (e) { return []; } }
  function orcDe(j) { return j && j.qId != null ? (DB.q || []).find(function (q) { return String(q.id) === String(j.qId); }) : null; }
  function jobDe(q) { return (DB.j || []).find(function (j) { return j && j.qId != null && String(j.qId) === String(q.id); }); }
  function foto() {
    var o = { q: {}, j: {}, t: {} };
    (DB.q || []).forEach(function (q) { if (q && q.id != null) o.q[q.id] = { st: st(q), tot: total(q), vista: r2(q.vista), cli: q.cli || '', tel: q.tel || '', desc: desc(q), rec: r2(q._valorRecebido), end: [q.end, q.cidade].filter(Boolean).join(' — ') }; });
    (DB.j || []).forEach(function (j) { if (j && j.id != null) o.j[j.id] = { q: j.qId, cli: j.cli || '', val: r2(j.value), pago: r2(j.pago), et: ETAPA[j.stage] || 0, done: !!j.done }; });
    (DB.t || []).forEach(function (t) { if (t && t.id != null && t.type === 'in') o.t[t.id] = { v: r2(t.value), j: t.jId }; });
    return o;
  }

  // Editar um orçamento já fechado refaz as contas, mas não desfaz o aceite nem esquece o que o cliente pagou
  function aoEditar(velho, novo) {
    if (!velho || !novo || velho === novo) return;
    ['proj', 'num', 'origemBot', 'agendaDispensada', 'prazoModo', 'prazoDias', 'prazoInicio', 'prazoEntrega', 'prazoUrgente', 'prazoHora'].forEach(function (k) { if (novo[k] == null && velho[k] != null && (FECHADO[st(velho)] || !/^prazo/.test(k))) novo[k] = velho[k]; });
    if (!FECHADO[st(velho)] && !(velho._valorRecebido > 0.005)) return;
    novo.status = velho.status;
    Object.keys(velho).forEach(function (k) { if (k.charAt(0) === '_' && novo[k] === undefined && k !== '_totalCombinado') novo[k] = velho[k]; });
    ['formaPag', 'bolBase', 'bolEnt', 'bolN', 'bolDia', 'mistoPct', 'mistoN', 'mostrarVista', 'validadeRevisadaEm', 'date'].forEach(function (k) { if (velho[k] !== undefined) novo[k] = velho[k]; });
    window._formaPagEscolhida = novo.formaPag || 'vista';
  }

  // troca o nome nos lançamentos do serviço (o comprovante e o histórico procuram por ele)
  function trocaNome(lista, de, para) { if (!de || !para) return; lista.forEach(function (t) { var d = String(t.desc || ''), i = d.indexOf('— ' + de); if (i >= 0) t.desc = d.slice(0, i + 2) + para + d.slice(i + 2 + de.length); if (t.cli === de) t.cli = para; }); }
  function pagsDe(q) { try { return _orcPagamentos(q).filter(function (p) { return p.trId; }).map(function (p) { return String(p.trId); }); } catch (e) { return []; } }

  function levar() {
    var A = S, avisos = [], mudouV = false, porQ = {};
    (DB.j || []).forEach(function (j) { if (j && j.qId != null && !porQ[j.qId]) porQ[j.qId] = j; });

    // serviço novo: nasce com o total do orçamento, com o que já foi pago e ligado à entrada
    (DB.j || []).forEach(function (j) {
      if (!j || A.j[j.id]) return; var q = orcDe(j); if (!q) return;
      var tot = total(q); if (ig(j.value, q.vista) && tot > 0 && !ig(tot, j.value)) j.value = tot;
      if (r2(q._valorRecebido) > r2(j.pago)) j.pago = r2(q._valorRecebido);
      var ids = pagsDe(q); (DB.t || []).forEach(function (t) { if (t.type === 'in' && t.jId == null && ids.indexOf(String(t.id)) >= 0) t.jId = j.id; });
    });

    // orçamento → agenda e visitas
    (DB.q || []).forEach(function (q) {
      var a = q && A.q[q.id], j = a && porQ[q.id], aj = j && A.j[j.id]; if (!aj) return;
      if (q._totalCombinado != null && !ig(q.vista, a.vista) && ig(q._totalCombinado, a.tot)) delete q._totalCombinado; // refez o orçamento: vale a conta nova
      var tot = total(q), nome = q.cli || '', antes = a.desc;
      if (!ig(tot, a.tot) && tot > 0 && ig(j.value, a.tot) && ig(j.value, aj.val)) { j.value = tot; avisos.push('Agenda e a receber: ' + nome + ' agora é R$ ' + fm(tot)); }
      if (nome && nome !== a.cli && j.cli === a.cli) { j.cli = nome; trocaNome((DB.t || []).filter(function (t) { return String(t.jId) === String(j.id) || pagsDe(q).indexOf(String(t.id)) >= 0; }), a.cli, nome); }
      if (desc(q) !== antes && j.desc === antes) { j.desc = desc(q); j.cat = q.tipo || j.cat; j.m2 = q.m2 || j.m2; j.matPr = q.matPr || j.matPr; j.custoPedraEpoca = q.matCusto || j.custoPedraEpoca; if (q.mat) j.mat = q.mat; } else if (!ig(tot, a.tot) && q.m2 && !j.done) j.m2 = q.m2;
      if ((q.tel || '') !== a.tel && (j.tel || '') === a.tel) j.tel = q.tel;
      var e = [q.end, q.cidade].filter(Boolean).join(' — ');
      visitas().forEach(function (v) { if (String(v.jobId) !== String(j.id) || v.status !== 'agendada') return; if (v.cli === a.cli && nome !== a.cli) { v.cli = nome; mudouV = true; } if ((v.tel || '') === a.tel && (q.tel || '') !== a.tel) { v.tel = q.tel; mudouV = true; } if ((v.end || '') === a.end && e !== a.end) { v.end = e; mudouV = true; } });
      var s = st(q), et = ETAPA[j.stage] || 0;
      if (s !== a.st && et === aj.et) {
        if (!FECHADO[s] && FECHADO[a.st] && !j.done) fila.push({ tipo: s === 'perdido' ? 'perdido' : 'pendente', j: j.id, cli: nome });
        if (s === 'aceito' && (a.st === 'entregue' || a.st === 'concluido') && et >= 2) { j.stage = 'pronto'; j.done = false; }
      }
    });

    // agenda → orçamento
    (DB.j || []).forEach(function (j) {
      var a = j && A.j[j.id], q = a && orcDe(j), aq = q && A.q[q.id]; if (!aq) return;
      if (!ig(j.value, a.val) && ig(a.val, aq.tot) && ig(total(q), aq.tot) && j.value > 0 && !/^(misto|boleto)$/.test(q.formaPag || '')) { q._totalCombinado = r2(j.value); avisos.push('Orçamento de ' + (q.cli || 'cliente') + ': total combinado R$ ' + fm(j.value)); }
      if (j.cli && j.cli !== a.cli && q.cli === a.cli) { trocaNome((DB.t || []).filter(function (t) { return String(t.jId) === String(j.id); }), a.cli, j.cli); q.cli = j.cli; }
      var et = ETAPA[j.stage] || 0, s = st(q);
      if (et !== a.et && s === aq.st) {
        if (et >= 2 && s === 'aceito') { q.status = 'entregue'; q._entregueEm = q._entregueEm || td(); q._statusDate = td(); }
        if (et < 2 && a.et >= 2 && (s === 'entregue' || s === 'concluido')) { q.status = 'aceito'; q._statusDate = td(); delete q._entregueEm; if (s === 'concluido') q._concluidoConfirmado = false; }
      }
    });

    // serviço ou orçamento que saiu
    Object.keys(A.j).forEach(function (id) {
      if ((DB.j || []).some(function (j) { return j && String(j.id) === id; })) return;
      visitas().forEach(function (v) { if (v.auto && String(v.jobId) === id && v.status === 'agendada') { v.status = 'cancelada'; v._peloServico = true; mudouV = true; } });
    });
    (DB.j || []).forEach(function (j) { if (j && !A.j[j.id]) visitas().forEach(function (v) { if (v._peloServico && String(v.jobId) === String(j.id)) { v.status = 'agendada'; delete v._peloServico; mudouV = true; } }); }); // desfez
    Object.keys(A.q).forEach(function (id) { var j = porQ[id]; if (j && !j.done && A.j[j.id] && !(DB.q || []).some(function (q) { return q && String(q.id) === id; })) fila.push({ tipo: 'apagado', j: j.id, cli: j.cli }); });

    // dinheiro: corrigir ou excluir uma entrada muda o que o cliente já pagou
    var T = {}; (DB.t || []).forEach(function (t) { if (t && t.type === 'in') T[t.id] = t; });
    Object.keys(A.t).forEach(function (id) {
      var a = A.t[id], t = T[id], d = r2((t ? t.value : 0) - a.v); if (ig(d, 0)) return;
      var j = a.j != null ? (DB.j || []).find(function (x) { return String(x.id) === String(a.j); }) : null, q = j ? orcDe(j) : (DB.q || []).find(function (x) { return (x._pagsFin || []).some(function (p) { return String(p.trId) === id; }); });
      if (!j && q) j = jobDe(q); if (!j && !q) return;
      if (!t && Object.keys(T).some(function (k) { return ig(T[k].value, a.v) && String(T[k].jId) === String(a.j) && !(A.t[k] && String(A.t[k].j) === String(a.j)); })) return; // juntou dois repetidos
      var g = { j: j && j.id, q: q && q.id, dj: 0, dq: 0 }, aj = j && A.j[j.id], aq = q && A.q[q.id];
      if (aj && ig(j.pago, aj.pago)) { g.dj = Math.max(-r2(j.pago), d); j.pago = r2((+j.pago || 0) + g.dj); aj.pago = j.pago; }
      if (aq && ig(q._valorRecebido, aq.rec)) {
        g.dq = Math.max(-r2(q._valorRecebido), d); q._valorRecebido = r2((+q._valorRecebido || 0) + g.dq); aq.rec = q._valorRecebido;
        var i = (q._pagsFin || []).findIndex(function (p) { return String(p.trId) === id; });
        if (i >= 0) { if (t) q._pagsFin[i].valor = r2(t.value); else g.pag = q._pagsFin.splice(i, 1)[0]; }
        else ['_aceitoValor', '_concluidoValor'].some(function (k) { if (!ig(q[k], a.v)) return false; g.k = k; q[k] = t ? r2(t.value) : 0; return true; });
        if (st(q) === 'concluido' && total(q) - q._valorRecebido > 0.01) { q.status = 'entregue'; q._concluidoConfirmado = false; g.conc = 1; }
      }
      if (g.dj || g.dq) { if (!t) apagadas[id] = g; avisos.push((t ? 'Pagamento corrigido' : 'Pagamento retirado') + ' também no serviço de ' + ((j || q).cli || 'cliente')); }
    });
    Object.keys(apagadas).forEach(function (id) { // desfez a exclusão
      if (!T[id] || A.t[id]) return; var g = apagadas[id]; delete apagadas[id]; var j = (DB.j || []).find(function (x) { return x.id === g.j; }), q = (DB.q || []).find(function (x) { return x.id === g.q; });
      if (j) j.pago = r2((+j.pago || 0) - g.dj); if (q) { q._valorRecebido = r2((+q._valorRecebido || 0) - g.dq); if (g.pag) (q._pagsFin = q._pagsFin || []).push(g.pag); if (g.k) q[g.k] = r2(-g.dq); if (g.conc) { q.status = 'concluido'; q._concluidoConfirmado = true; } }
    });

    if (mudouV && typeof _saveV === 'function') _saveV();
    if (avisos.length) setTimeout(function () { toast(avisos[avisos.length - 1]); }, 1300);
    if (fila.length) setTimeout(perguntar, 500);
  }
  function rodar() { if (rodando) return; rodando = true; try { if (S) levar(); S = foto(); } catch (e) { console.error('[elos]', e); try { S = foto(); } catch (x) {} } rodando = false; }

  // ── pergunta antes de tirar da agenda ─────────────────────────────
  function perguntar() {
    if (document.getElementById('elosAsk') || !fila.length) return; var p = fila.shift(), j = (DB.j || []).find(function (x) { return x.id === p.j; }); if (!j || j.done) return perguntar();
    var q = orcDe(j); if (q && FECHADO[st(q)]) return perguntar(); // já voltou atrás
    var pago = r2(j.pago), m = document.createElement('div'); m.id = 'elosAsk'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'elosTit');
    m.style.cssText = 'position:fixed;inset:0;z-index:10002;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center';
    var B = 'flex:1;min-height:52px;border-radius:14px;font:700 .88rem inherit;font-family:inherit;cursor:pointer;padding:10px;';
    m.innerHTML = '<div style="background:var(--hr-fundo,#0a0d0d);color:var(--tx);width:100%;max-width:520px;border-radius:22px 22px 0 0;border-top:1px solid var(--hr-linha);padding:20px 18px calc(22px + env(safe-area-inset-bottom))"><h2 id="elosTit" style="margin:0 0 6px;font-size:1.1rem;font-weight:800">Tirar ' + esc(p.cli || 'o serviço') + ' da agenda?</h2><p style="margin:0 0 16px;font-size:.88rem;line-height:1.5;color:var(--t3)">O orçamento ' + ({ perdido: 'foi marcado como perdido', pendente: 'voltou a esperar o cliente', apagado: 'foi excluído' })[p.tipo] + ', mas o serviço continua na agenda e conta R$ ' + fm(Math.max(0, r2(j.value) - pago)) + ' a receber.' + (pago > 0 ? ' Os R$ ' + fm(pago) + ' que ele já pagou continuam em Finanças; se devolver, lance a devolução como despesa.' : '') + '</p><div style="display:flex;gap:8px"><button type="button" data-el="0" style="' + B + 'border:1px solid var(--hr-linha);background:none;color:var(--tx)">Deixar na agenda</button><button type="button" data-el="1" style="' + B + 'border:0;background:var(--a);color:var(--a-t)">Tirar da agenda</button></div></div>';
    m.addEventListener('click', function (e) { var b = e.target.closest('[data-el]'); if (!b && e.target !== m) return; m.remove(); if (b && b.dataset.el === '1') tirar(j.id); setTimeout(perguntar, 300); }); document.body.appendChild(m);
  }
  function tirar(id) { var i = (DB.j || []).findIndex(function (x) { return String(x.id) === String(id); }); if (i < 0) return; _undoDelete(DB.j, i, 'Serviço tirado da agenda', function () { DB.sv(); try { renderAg(); updUrgDot(); } catch (e) {} try { renderFin(); } catch (e) {} }, 'j'); }

  // ── o que já não batia antes ──────────────────────────────────────
  function nomeIg(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
  function achar() {
    var ok = CFG.finOk || {}, o = { orf: [], val: [], pag: [], ent: [] };
    (DB.j || []).forEach(function (j) {
      var q = orcDe(j); if (!q) return; var s = st(q), et = ETAPA[j.stage] || 0;
      if (!FECHADO[s]) { if (!j.done && !ok['eo' + j.id]) o.orf.push({ j: j, q: q }); return; }
      if (!j.naoCobrar && !ig(j.value, total(q)) && total(q) > 0 && Math.max(+j.value || 0, total(q)) - Math.max(r2(j.pago), r2(q._valorRecebido)) > 0.01 && !ok['ev' + j.id]) o.val.push({ j: j, q: q, tot: total(q) });
      if (et >= 2 && s === 'aceito') o.ent.push({ j: j, q: q });
    });
    (DB.t || []).forEach(function (t) { // entrada do aceite que o serviço não conta como paga
      if (t.type !== 'in' || t.jId != null || ok['ep' + t.id]) return; var m = /^(?:Entrada \(aceito\)|Pagamento|Entrada) — (.+?)(?: — .*)?(?: · .*)?$/.exec(t.desc || ''); if (!m) return;
      var l = (DB.j || []).filter(function (j) { return nomeIg(j.cli, m[1]); }); if (l.length !== 1) return; var j = l[0], q = orcDe(j), pago = Math.max(r2(j.pago), r2(q && q._valorRecebido));
      if ((q && pagsDe(q).indexOf(String(t.id)) >= 0) || (+j.value || 0) - pago < 0.01) return;
      var soma = (DB.t || []).reduce(function (x, y) { return x + (y !== t && y.type === 'in' && (String(y.jId) === String(j.id) || (q && pagsDe(q).indexOf(String(y.id)) >= 0)) ? +y.value || 0 : 0); }, 0);
      if (soma + (+t.value || 0) > pago + 0.01 && t.value <= (+j.value || 0) - pago + 0.01) o.pag.push({ j: j, t: t });
    });
    o.n = o.orf.length + o.val.length + o.pag.length + (o.ent.length ? 1 : 0); return o;
  }
  function cartoes(bt) {
    var a = achar(), h = '', L = function (n, s, v) { return '<div class="fa-l"><div>' + esc(n) + '<small>' + esc(s) + '</small></div><b>' + v + '</b></div>'; };
    a.pag.slice(0, 10).forEach(function (x) { h += '<div class="fa-c"><h3>' + esc(x.j.cli) + ' já pagou essa parte?</h3><p>O dinheiro está em Finanças, mas o serviço não conta como pago.</p>' + L(x.t.desc, fd(x.t.date), '+ R$ ' + fm(x.t.value)) + '<div class="fa-bs">' + bt('Não é desse', 'elo:pn:' + x.t.id) + bt('É, abater', 'elo:ps:' + x.t.id + ':' + x.j.id, 1) + '</div></div>'; });
    a.orf.slice(0, 10).forEach(function (x) { h += '<div class="fa-c"><h3>' + esc(x.j.cli) + ' está fechado?</h3><p>O serviço está na agenda, mas o orçamento está como ' + (st(x.q) === 'perdido' ? 'perdido' : 'esperando o cliente') + '.</p>' + L(x.j.desc, 'entrega ' + (x.j.end ? fd(x.j.end) : 'sem data'), 'R$ ' + fm(x.j.value)) + '<div class="fa-bs">' + bt('Tirar da agenda', 'elo:ot:' + x.j.id) + bt('Está fechado', 'elo:of:' + x.j.id, 1) + '</div></div>'; });
    a.val.slice(0, 10).forEach(function (x) { h += '<div class="fa-c"><h3>Qual é o valor de ' + esc(x.j.cli) + '?</h3><p>O orçamento e a agenda têm valores diferentes para o mesmo serviço. O a receber usa o da agenda.</p><div class="fa-bs">' + bt('Agenda: R$ ' + fm(x.j.value), 'elo:va:' + x.j.id) + bt('Orçamento: R$ ' + fm(x.tot), 'elo:vo:' + x.j.id) + '</div></div>'; });
    if (a.ent.length) h += '<div class="fa-c"><h3>Entregues na agenda, abertos no histórico</h3>' + a.ent.slice(0, 8).map(function (x) { return L(x.j.cli, x.j.desc, 'R$ ' + fm(x.j.value)); }).join('') + '<div class="fa-bs">' + bt('Marcar ' + (a.ent.length === 1 ? 'como entregue' : 'os ' + a.ent.length + ' como entregues'), 'elo:en', 1) + '</div></div>';
    return h;
  }
  function acao(p) { // p = ['elo', ação, id, id2]
    var ok = CFG.finOk = CFG.finOk || {}, j = (DB.j || []).find(function (x) { return String(x.id) === String(p[1] === 'ps' ? p[3] : p[2]); }), q = orcDe(j), t = (DB.t || []).find(function (x) { return String(x.id) === String(p[2]); });
    if (p[1] === 'pn') { ok['ep' + p[2]] = 1; svCFG(); }
    else if (p[1] === 'ps' && t && j) { t.jId = j.id; if (window.HRRec && HRRec.baixar) HRRec.baixar(j, +t.value || 0); else j.pago = r2((+j.pago || 0) + (+t.value || 0)); if (q && !(q._aceitoValor > 0)) { q._aceitoValor = r2(t.value); q._aceitoData = t.date; q._aceitoConfirmado = true; } }
    else if (p[1] === 'ot' && j) return tirar(j.id);
    else if (p[1] === 'of' && q) { q.status = (ETAPA[j.stage] || 0) >= 2 ? 'entregue' : 'aceito'; q._statusDate = td(); q._aceitoConfirmado = true; if (r2(j.pago) > r2(q._valorRecebido)) q._valorRecebido = r2(j.pago); }
    else if (p[1] === 'va' && q) { if (/^(misto|boleto)$/.test(q.formaPag || '')) { ok['ev' + j.id] = 1; svCFG(); } else q._totalCombinado = r2(j.value); }
    else if (p[1] === 'vo' && q) j.value = total(q);
    else if (p[1] === 'en') achar().ent.forEach(function (x) { x.q.status = (+x.j.value || 0) - Math.max(r2(x.j.pago), r2(x.q._valorRecebido)) < 0.01 ? 'concluido' : 'entregue'; if (x.q.status === 'concluido') x.q._concluidoConfirmado = true; x.q._statusDate = td(); });
    S = foto(); // a escolha do dono já é o acerto dos dois lados
  }

  // trocar o nome no cadastro leva junto orçamentos, serviços e lançamentos (sem isto o histórico do cliente sumia)
  function ligarCadastro() {
    var o = window.cliSalvarForm; if (typeof o !== 'function' || o._elo) return;
    window.cliSalvarForm = function (id) {
      var c = id ? CLDB.get().find(function (x) { return x.id === id; }) : null, de = c && c.nome, r = o.apply(this, arguments), n = id && CLDB.get().find(function (x) { return x.id === id; });
      try { if (de && n && n.nome && n.nome !== de && !CLDB.get().some(function (x) { return x.id !== id && nomeIg(x.nome, de); })) { var k = 0;
        (DB.q || []).concat(DB.j || []).forEach(function (x) { if (nomeIg(x.cli, de)) { trocaNome((DB.t || []).filter(function (t) { return t.type !== 'out'; }), x.cli, n.nome); x.cli = n.nome; k++; } });
        visitas().forEach(function (v) { if (nomeIg(v.cli, de)) v.cli = n.nome; }); if (typeof _saveV === 'function') _saveV(); (DB.b || []).forEach(function (b) { if (b.tipo === 'receber' && nomeIg(b.cli, de)) b.cli = n.nome; });
        if (k) { S = foto(); DB.sv(); toast('Nome trocado também em ' + k + (k === 1 ? ' registro' : ' registros')); } } } catch (e) { console.error('[elos cadastro]', e); }
      return r;
    }; window.cliSalvarForm._elo = 1;
  }

  function iniciar() {
    if (typeof DB === 'undefined' || !DB.sv) return setTimeout(iniciar, 500);
    // certo e sem escolha: o que o orçamento já recebeu vale na agenda (o a receber de Finanças já contava assim)
    (DB.j || []).forEach(function (j) { var q = orcDe(j); if (!q) return; if (r2(q._valorRecebido) > r2(j.pago) && FECHADO[st(q)]) j.pago = Math.max(r2(j.pago), Math.min(r2(q._valorRecebido), Math.max(r2(j.value), r2(j.pago)))); });
    S = foto(); var o = DB.sv; DB.sv = function () { rodar(); return o.apply(this, arguments); };
    // o que chega de outro aparelho já foi levado por lá: só atualiza a base
    var m = window._syncMergeById; if (typeof m === 'function') window._syncMergeById = function () { var r = m.apply(this, arguments); setTimeout(function () { try { S = foto(); } catch (e) {} }, 0); return r; };
    ligarCadastro();
  }
  window.hrElos = { aoEditar: aoEditar, achar: achar, cartoes: cartoes, acao: acao, total: total, _foto: foto };
  if (document.readyState === 'complete') setTimeout(iniciar, 1200); else window.addEventListener('load', function () { setTimeout(iniciar, 1200); });
})();
