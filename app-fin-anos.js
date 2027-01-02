// ═══════════════════════════════════════════════════════════════════════════
// app-fin-anos.js: UM ANO NÃO MISTURA COM O OUTRO (janeiro/2027)
// O dinheiro que entra em 2027 de serviço vendido em 2026 fica separado do dinheiro dos serviços de 2027.
//  • Ano do serviço = quando foi fechado (aceite, entrada na agenda ou início, o que veio antes). Dá para trocar (j.anoRef).
//  • Ano da entrada = o do serviço ligado a ela; sem serviço, o do cliente; sem cliente, fica "sem serviço" para o dono dizer (t.anoRef).
//  • Gasto de boleto criado no ano anterior é do ano anterior.
// Mostra margem do ano, o que falta receber de cada um e a projeção de 3 meses. Carregar DEPOIS de app-financas.js.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function r2(v) { return Math.round((+v || 0) * 100) / 100; }
  function iso(d) { return /^\d{4}-\d{2}-\d{2}/.test(String(d || '')) ? String(d).slice(0, 10) : ''; }
  function indice() { var q = {}, j = {}; (DB.q || []).forEach(function (x) { if (x && x.id != null) q[x.id] = x; }); (DB.j || []).forEach(function (x) { if (x && x.id != null) j[x.id] = x; }); return { q: q, j: j }; }
  function anoServico(j, ix) {
    if (+j.anoRef) return +j.anoRef;
    var q = j.qId != null ? (ix || indice()).q[j.qId] : null;
    var ds = [q && iso(q._aceitoData), _hrDiaLocal(+j.id), iso(j.start)].filter(Boolean).sort();
    return ds.length ? +ds[0].slice(0, 4) : +td().slice(0, 4);
  }
  // cliente da entrada, quando ela não está ligada a um serviço: só vale se os serviços dele forem todos do mesmo ano
  function anoEntrada(t, ix, porCli) {
    if (+t.anoRef) return +t.anoRef;
    if (t.jId != null && ix.j[t.jId]) return anoServico(ix.j[t.jId], ix);
    var d = ' ' + norm((t.desc || '') + ' ' + (t.cli || '')) + ' ', anos = {};
    porCli.forEach(function (c) { if (d.indexOf(' ' + c.n + ' ') >= 0) anos[c.a] = 1; });
    var k = Object.keys(anos); return k.length === 1 ? +k[0] : 0;
  }
  function clientes(ix) { return (DB.j || []).filter(function (j) { return j && norm(j.cli).length > 3; }).map(function (j) { return { n: norm(j.cli), a: anoServico(j, ix) }; }); }

  function calcular(ano) {
    ano = ano || +td().slice(0, 4);
    var ix = indice(), pc = clientes(ix), A = String(ano), bol = {}, sf = _sfGetConfig(), imp = ((sf.custosRecorrentes || {}).impostoPct || 0) / 100;
    (DB.b || []).forEach(function (b) { if (b && b.id != null) bol[b.id] = b; });
    var o = { ano: ano, velho: { rec: 0, falta: 0, serv: [] }, novo: { vendido: 0, rec: 0, falta: 0, material: 0, n: 0, serv: [] }, sem: [], semTotal: 0, gastos: 0, gastosVelhos: 0 };
    (DB.t || []).forEach(function (t) {
      if (!t || String(t.date || '').slice(0, 4) !== A) return; var v = +t.value || 0;
      if (t.type === 'in') { var a = anoEntrada(t, ix, pc); if (!a) { o.sem.push(t); o.semTotal += v; } else if (a < ano) o.velho.rec += v; else o.novo.rec += v; }
      else if (t.type === 'out' && !t.isProLabore && !_plEhDespesaMaterial(t) && !_plEhDespesaFerramentas(t) && !_plEhImposto(t)) {
        var b = t._bolId != null ? bol[t._bolId] : null, c = b && iso(b.dtCriado);
        if (+t.anoRef ? +t.anoRef < ano : (c && +c.slice(0, 4) < ano)) o.gastosVelhos += v; else o.gastos += v;
      }
    });
    (DB.j || []).forEach(function (j) {
      if (!j || !(+j.value > 0) || anoServico(j, ix) !== ano) return;
      o.novo.n++; o.novo.vendido += +j.value; o.novo.material += (j.m2 || 0) * (j.custoPedraEpoca || j.matCusto || 0);
    });
    var ar = finAReceber(); ar.serv.forEach(function (x) { var g = anoServico(x.j, ix) < ano ? o.velho : o.novo; g.falta += x.falta; g.serv.push(x); });
    o.imposto = o.novo.vendido * imp;
    o.margem = o.novo.vendido - o.novo.material - o.imposto;
    o.pct = o.novo.vendido > 0 ? Math.round(o.margem / o.novo.vendido * 100) : null;
    o.resultado = o.margem - o.gastos;
    o.pend = ar.pend;
    o.meses = projetar(o, ix, ano);
    ['rec', 'falta'].forEach(function (k) { o.velho[k] = r2(o.velho[k]); o.novo[k] = r2(o.novo[k]); });
    ['semTotal', 'gastos', 'gastosVelhos', 'margem', 'resultado', 'imposto'].forEach(function (k) { o[k] = r2(o[k]); });
    o.novo.vendido = r2(o.novo.vendido); o.novo.material = r2(o.novo.material);
    return o;
  }
  // ── projeção: só dinheiro que já está combinado (nada de venda que ainda não existe) ──
  function custoMes() { // média dos 3 últimos meses fechados, sem boletos (eles entram pela data de vencimento)
    var h = td(), y = +h.slice(0, 4), m = +h.slice(5, 7) - 1, soma = 0, n = 0;
    for (var i = 1; i <= 6 && n < 3; i++) {
      var d = new Date(y, m - i, 1), k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
      var v = (DB.t || []).reduce(function (s, t) { return s + (t && ehCusto(t) && String(t.date || '').slice(0, 7) === k ? +t.value || 0 : 0); }, 0);
      if (v > 0) { soma += v; n++; }
    }
    var fix = ((_sfGetConfig().custosRecorrentes || {}).fixosMensais || []).reduce(function (s, f) { return s + (/deprecia/i.test(f.n || '') ? 0 : +f.v || 0); }, 0);
    return Math.max(n ? soma / n : 0, fix);
  }
  function ehCusto(t) { return t.type === 'out' && !t.isProLabore && t._bolId == null && t.origem !== 'boleto' && !/— (Material|Fornecedor|Energia|Água|Aluguel|Imposto|Serviço|Ferramentas|Funcionário|Outros)$/.test(t.desc || ''); }
  function projetar(o, ix, ano) {
    var h = td(), y = +h.slice(0, 4), m = +h.slice(5, 7) - 1, ms = [], cm = custoMes(), NM = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    for (var i = 0; i < 3; i++) { var d = new Date(y, m + i, 1); ms.push({ k: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2), nome: NM[d.getMonth()], velho: 0, novo: 0, outros: 0, boletos: 0, custos: cm }); }
    var em = function (dt) { var k = iso(dt).slice(0, 7); if (!k || k <= ms[0].k) return ms[0]; return ms.find(function (x) { return x.k === k; }) || null; }; // atrasado e sem data contam no mês atual
    o.velho.serv.forEach(function (x) { var q = em(x.venc || x.j.end); if (q) q.velho += x.falta; });
    o.novo.serv.forEach(function (x) { var q = em(x.venc || x.j.end); if (q) q.novo += x.falta; });
    o.pend.forEach(function (t) { var q = em(t.date); if (q) q.outros += +t.value || 0; });
    (DB.b || []).forEach(function (b) { if (!b || b.status === 'pago' || b.status === 'cancelado') return; var q = em(b.venc); if (q) { if (b.tipo === 'pagar') q.boletos += +b.valor || 0; else q.outros += +b.valor || 0; } });
    var gasto = (DB.t || []).reduce(function (s, t) { return s + (t && ehCusto(t) && String(t.date || '').slice(0, 7) === ms[0].k ? +t.value || 0 : 0); }, 0);
    ms[0].custos = Math.max(0, cm - gasto); // no mês atual, só o que ainda falta gastar
    var s = finSaldoCaixa(); ms.forEach(function (x) { x.entra = r2(x.velho + x.novo + x.outros); x.sai = r2(x.boletos + x.custos); s = r2(s + x.entra - x.sai); x.fim = s; x.velho = r2(x.velho); x.novo = r2(x.novo); });
    return ms;
  }

  // ── tela (usa o visual de Conferir Finanças) ─────────────────────
  var ID = 'finAnos';
  function li(a, b, s, cls) { return '<div class="fa-l' + (cls ? ' ' + cls : '') + '"><div>' + a + (s ? '<small>' + s + '</small>' : '') + '</div><b>' + b + '</b></div>'; }
  function R(v) { return (v < 0 ? '−' : '') + 'R$ ' + fm(Math.abs(v)); }
  function servs(l, ano) { return l.slice(0, 40).map(function (x) { return '<div class="fa-l"><div>' + esc(x.j.cli || 'Cliente') + '<small>' + esc(x.j.desc || '') + '</small><button type="button" class="fan-tr" data-fan="troca:' + String(x.j.id).replace(/[^\w.]/g, '') + ':' + ano + '">Mudar para ' + ano + '</button></div><b>' + R(x.falta) + '</b></div>'; }).join(''); }
  function pagina(ver) {
    var o = calcular(), A = o.ano, V = A - 1, h = '<div class="fa-h"><h2 id="fanTit">' + V + ' e ' + A + ' separados<p>Pelo dia em que cada serviço foi fechado</p></h2><button type="button" class="fa-x" data-fan="x" aria-label="Fechar">✕</button></div>';
    if (ver === 'velho' || ver === 'novo') { var g = o[ver]; return h + '<div class="fa-c"><h3>Falta receber: serviços de ' + (ver === 'velho' ? V : A) + '</h3><p>' + (g.serv.length ? 'Se algum está no ano errado, mude aqui.' : 'Nada em aberto.') + '</p>' + servs(g.serv, ver === 'velho' ? A : V) + '</div><div class="fa-bs"><button type="button" class="fa-b" data-fan="volta">Voltar</button></div>'; }
    if (ver === 'sem') return h + '<div class="fa-c"><h3>De que ano é esse dinheiro?</h3><p>Entrou em ' + A + ', mas não achei o serviço.</p>' + o.sem.slice(0, 20).map(function (t) { return li(esc(t.desc || 'Entrada'), R(t.value), fd(t.date)) + '<div class="fa-bs"><button type="button" class="fa-b" data-fan="ano:' + t.id + ':' + V + '">Serviço de ' + V + '</button><button type="button" class="fa-b" data-fan="ano:' + t.id + ':' + A + '">De ' + A + '</button></div>'; }).join('') + (o.sem.length ? '' : '<p>Tudo separado.</p>') + '</div><div class="fa-bs"><button type="button" class="fa-b" data-fan="volta">Voltar</button></div>';
    if (o.sem.length) h += '<div class="fa-c"><h3>' + o.sem.length + (o.sem.length === 1 ? ' entrada sem ano' : ' entradas sem ano') + '</h3><p>' + R(o.semTotal) + ' que não consegui ligar a um serviço. Fica fora das duas contas até você dizer.</p><div class="fa-bs"><button type="button" class="fa-b p" data-fan="sem">Separar agora</button></div></div>';
    h += '<div class="fa-c"><h3>Serviços de ' + V + '</h3><p>Dinheiro do ano passado que cai neste ano.</p>' + li('Já recebi em ' + A, R(o.velho.rec)) + li('Ainda falta receber', R(o.velho.falta), o.velho.serv.length + (o.velho.serv.length === 1 ? ' serviço' : ' serviços')) + (o.gastosVelhos ? li('Contas de ' + V + ' pagas em ' + A, R(-o.gastosVelhos)) : '') + '<div class="fa-bs"><button type="button" class="fa-b" data-fan="velho">Ver quem falta pagar</button></div></div>';
    h += '<div class="fa-c"><h3>Serviços de ' + A + '</h3>' + li('Vendido', R(o.novo.vendido), o.novo.n + (o.novo.n === 1 ? ' serviço' : ' serviços')) + li('Já recebi', R(o.novo.rec)) + li('Ainda falta receber', R(o.novo.falta))
      + li('Pedra dos serviços vendidos', R(-o.novo.material)) + li('Imposto estimado', R(-o.imposto)) + li('Margem dos serviços', R(o.margem) + (o.pct == null ? '' : ' · ' + o.pct + '%'), '', 'fan-t')
      + li('Gastos da empresa no ano', R(-o.gastos), 'equipe, combustível, contas; sem pedra e sem retirada sua') + li('Resultado de ' + A + ' até hoje', R(o.resultado), '', 'fan-t' + (o.resultado < 0 ? ' fan-neg' : '')) + '<div class="fa-bs"><button type="button" class="fa-b" data-fan="novo">Ver quem falta pagar</button></div></div>';
    h += '<div class="fa-c"><h3>Próximos 3 meses</h3><p>Só o que já está combinado. Venda nova entra por cima. O custo do mês é a média dos últimos meses.' + (CFG.caixaInicio ? '' : ' <b>Acerte o saldo primeiro</b>, senão o fim do mês sai errado.') + '</p>'
      + o.meses.map(function (m) { return '<div class="fan-m"><b>' + m.nome.charAt(0).toUpperCase() + m.nome.slice(1) + '</b><div><span>Entra</span><i>' + R(m.entra) + '</i></div>' + (m.velho ? '<div class="fan-s"><span>de serviços de ' + V + '</span><i>' + R(m.velho) + '</i></div>' : '') + (m.novo ? '<div class="fan-s"><span>de serviços de ' + A + '</span><i>' + R(m.novo) + '</i></div>' : '') + '<div><span>Boletos</span><i>' + R(-m.boletos) + '</i></div><div><span>Custo do mês</span><i>' + R(-m.custos) + '</i></div><div class="fan-f' + (m.fim < 0 ? ' fan-neg' : '') + '"><span>No caixa no fim</span><i>' + R(m.fim) + '</i></div></div>'; }).join('') + '</div>';
    return h;
  }
  var CSS = '#finAnos .fan-t b{color:var(--a)}#finAnos .fan-t,#finAnos .fan-f{font-weight:800}#finAnos .fan-neg b,#finAnos .fan-neg i{color:var(--red)!important}#finAnos .fan-tr{display:inline-block;min-height:44px;padding:8px 0;border:0;background:none;color:var(--a);font:600 .78rem inherit;font-family:inherit;cursor:pointer}'
    + '#finAnos .fan-m{border-top:1px solid var(--hr-linha);padding:12px 0 8px}#finAnos .fan-m>b{font-size:.92rem}#finAnos .fan-m div{display:flex;justify-content:space-between;gap:10px;font-size:.84rem;padding:3px 0}#finAnos .fan-m i{font-style:normal;white-space:nowrap}#finAnos .fan-s{color:var(--t3);padding-left:12px!important}';
  function abrir(ver) {
    if (!document.getElementById('finAnosCss')) { var base = document.getElementById('finAcertoCss'), s = document.createElement('style'); s.id = 'finAnosCss'; s.textContent = (base ? base.textContent.replace(/#finAcerto/g, '#finAnos') : '') + CSS; document.head.appendChild(s); }
    var o = document.getElementById(ID); if (!o) { o = document.createElement('div'); o.id = ID; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'fanTit'); o.innerHTML = '<div class="fa-f"></div>'; o.addEventListener('click', toque); document.body.appendChild(o); }
    o.firstChild.innerHTML = pagina(ver); o.firstChild.scrollTop = 0; o.dataset.ver = ver || '';
  }
  function toque(ev) {
    var o = document.getElementById(ID); if (ev.target === o) { o.remove(); return; }
    var el = ev.target.closest('[data-fan]'); if (!el) return; var p = el.getAttribute('data-fan').split(':');
    if (p[0] === 'x') { o.remove(); return; }
    if (p[0] === 'volta') return abrir();
    if (p[0] === 'velho' || p[0] === 'novo' || p[0] === 'sem') return abrir(p[0]);
    if (p[0] === 'troca') { var j = (DB.j || []).find(function (x) { return String(x.id) === p[1]; }); if (j) j.anoRef = +p[2]; }
    if (p[0] === 'ano') { var t = (DB.t || []).find(function (x) { return String(x.id) === p[1]; }); if (t) t.anoRef = +p[2]; }
    DB.sv(); try { renderFin(); } catch (e) {} abrir(o.dataset.ver);
  }
  function cartao() {
    var v = document.getElementById('finAnosCard'); if (v) v.remove();
    var b = document.getElementById('finBody'); if (!b || _finTab !== 'resumo') return;
    var o; try { o = calcular(); } catch (e) { console.warn('[anos]', e); return; }
    var c = document.createElement('button'); c.type = 'button'; c.id = 'finAnosCard'; c.className = 'fa-card'; c.onclick = function () { abrir(); };
    c.innerHTML = '<span>' + (o.ano - 1) + ' e ' + o.ano + ' separados<small>Falta receber: ' + R(o.velho.falta) + ' de ' + (o.ano - 1) + ' e ' + R(o.novo.falta) + ' de ' + o.ano + '</small></span>';
    var r = document.getElementById('finAcertoCard'); if (r) r.insertAdjacentElement('afterend', c); else b.insertBefore(c, b.firstChild ? b.firstChild.nextSibling : null);
  }
  function instalar() { var o = window.renderFinBody; if (typeof o !== 'function' || o._anos) return; var f = function () { var r = o.apply(this, arguments); cartao(); return r; }; f._anos = true; window.renderFinBody = f; }
  window.hrFinAnos = { calcular: calcular, abrir: abrir, anoServico: anoServico };
  if (document.readyState === 'complete') instalar(); else window.addEventListener('load', instalar);
})();
