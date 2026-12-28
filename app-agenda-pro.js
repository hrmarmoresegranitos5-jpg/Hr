/* ============================================================
 * app-agenda-pro.js v1 — HR Mármores e Granitos
 * CRONOGRAMA PROFISSIONAL: a tela nova da Agenda (carrega DEPOIS de app-agenda-auto.js e app-agenda-extra.js).
 *   Hoje           o que fazer agora, em ordem de importância, com um botão para resolver
 *   Fila           a ordem das obras pelo dia em que fecharam, e quem passou na frente de quem
 *   Linha do tempo oficina e instalação de cada obra, dia a dia
 *   Calendário     o mês, com entregas, começos e folgas
 * Mudar o dia passa por uma simulação: mostra quem é afetado antes de salvar.
 * O cálculo da fila é o de app-agenda-auto.js; aqui só fica a tela. A lista antiga continua a um toque.
 * ============================================================ */
(function () {
  'use strict';
  if (window.__hrAgPro) return; window.__hrAgPro = true;
  var A = null, aba = 'hoje', mes = '', diaSel = '', prazoN = 10, antiga = false, tudo = false, longe = true;
  try { aba = localStorage.getItem('hr_ag_aba') || 'hoje'; } catch (e) {}
  if (['hoje', 'fila', 'linha', 'mes'].indexOf(aba) < 0) aba = 'hoje';

  // ── ícones (traço, iguais aos do app) ──
  var P = {
    sol: 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19', fila: 'M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 13.5c0-2 3-2 3 0 0 1.5-3 2-3 3.5h3', linha: 'M4 6h8M8 12h9M12 18h8', cal: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4',
    mais: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', cad: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', ok: 'M5 12.5l4.5 4.5L19 7', al: 'M12 4l9 16H3zM12 10v5M12 17.5v.5'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" class="agp-i" aria-hidden="true"><path d="' + P[k] + '"/></svg>'; }

  // ── dados ──
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function e(t) { return A.esc(t); }
  function dt(iso) { return iso ? SEM[A.dow(iso)] + ', ' + A.fdb(iso) : 'sem data'; }
  function pl(n, u, v) { return n + ' ' + (n === 1 ? u : v); }
  function brl(n) { return 'R$ ' + (+n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function ids(j) { return String(j.id); }
  function rapida(j) { try { return typeof _jobForaFila === 'function' && _jobForaFila(j); } catch (x) { return false; } }
  function saiu(j) { var s = A.etapaDe(j); return s === 'entregue' || s === 'instalado'; }
  function abertas() { return A.jobsAtivos().filter(function (j) { return !saiu(j); }); }
  function fech(j) { // dia em que a venda foi fechada: o número da obra nasce nesse momento (mesma conta que a Helena usa)
    var n = Number(j.id); if (!(j.qId && n > 1577836800000)) return '';
    var d = new Date(n); return isNaN(d) ? '' : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function espera(j) { var h = A.hoje(); return j.matChega && !j.matOk && j.matChega > h ? 'pedra' : j.clienteAte && j.clienteAte > h ? 'cliente' : ''; }
  function previsao() { var m = {}; A.planoFila().forEach(function (x) { m[String(x.job.id)] = x.para; }); return m; }
  function filaOrd() {
    var l = abertas().filter(function (j) { return !rapida(j) && A.etapaDe(j) !== 'pronto'; });
    l.sort(function (a, b) { return (fech(a) || a.start).localeCompare(fech(b) || b.start) || a.start.localeCompare(b.start) || String(a.id).localeCompare(String(b.id)); });
    return l;
  }
  function naFrente(j, l, fim) { // quem fechou antes e entrega depois (quem espera pedra ou o cliente não conta)
    var f = fech(j), ate = fim || j.end; if (!f) return [];
    return l.filter(function (y) { var g = fech(y); return y !== j && g && g < f && y.end > ate && !espera(y); });
  }
  function encaixe(j, l) { // está antes de quem fechou primeiro, mas só porque coube num espaço vazio (ninguém ganharia nada trocando)
    l = l || filaOrd(); return !!(!j.urgente && !j.fixo && l.some(function (y) { return y !== j && dataPedraDe(y); }) && naFrente(j, l).length && !A.planoFila('fechamento').length);
  }
  function dataPedraDe(j) { return j.matChega && !j.matOk && j.matChega > A.hoje(); }
  function noPrazo() {
    var de = A.add(A.hoje(), -90), n = 0, ok = 0;
    (DB.j || []).forEach(function (j) { if (!j || !j.done || !j.doneAt || !(j.promessa || j.end)) return; var d = String(j.doneAt).slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < de) return; n++; if (d <= (j.promessa || j.end)) ok++; });
    return { n: n, ok: ok };
  }

  // ── simulação: roda a fila numa cópia e compara, sem tocar nas obras de verdade ──
  function simular(id, dia) {
    var real = DB.j, r = null;
    try {
      var fimDe = function (l) { DB.j = l; var m = previsao(), o = {}; l.forEach(function (j) { if (j && !j.done && j.end) o[String(j.id)] = (m[String(j.id)] || { e: j.end }).e; }); return o; };
      var a = fimDe(JSON.parse(JSON.stringify(real))), c = JSON.parse(JSON.stringify(real)), j = c.filter(function (x) { return x && String(x.id) === id; })[0];
      var antes = j.end; DB.j = c; aplicarDia(j, dia); var b = fimDe(c), af = [], ad = [];
      c.forEach(function (x) { if (!x || x === j || x.done) return; var k = String(x.id); if (!a[k] || !b[k]) return; if (b[k] > a[k]) af.push({ j: x, de: a[k], para: b[k] }); else if (b[k] < a[k]) ad.push({ j: x, de: a[k], para: b[k] }); });
      r = { antes: antes, piora: af, melhora: ad };
    } finally { DB.j = real; }
    var J = A.achaJobPorId(id); r.passa = rapida(J) ? [] : naFrente(J, filaOrd(), dia).filter(function (y) { return !(y.end > J.end) || dia < J.end; });
    r.mesmoDia = abertas().filter(function (x) { return String(x.id) !== id && x.end === dia; });
    r.folga = !A.util(dia); return r;
  }
  function aplicarDia(j, dia) { var cedo = dia < j.end; window.hrMudarDiaObra(j, dia); j.fixo = cedo; } // mais cedo = decisão do dono: fica travado nesse dia

  // ── peças de tela ──
  function bt(txt, fn, cls) { return '<button type="button" class="agp-b ' + (cls || '') + '" data-agp="' + e(fn) + '">' + txt + '</button>'; }
  function selo(j, prev) {
    var h = A.hoje(), s = A.etapaDe(j), d = A.diff(h, j.end), w = espera(j);
    if (s === 'entregue') return ['Falta instalar', 'az'];
    if (d < 0) return ['Atrasou ' + pl(-d, 'dia', 'dias'), 'vm'];
    if (s === 'pronto') return [d === 0 ? 'Pronto, entrega hoje' : 'Pronto', 'vd'];
    if (d === 0) return ['Entrega hoje', 'am'];
    if (w) return [w === 'pedra' ? 'Espera a pedra' : 'Espera o cliente', 'cz'];
    if (prev && prev.e > j.end) return ['Pode atrasar', 'vm'];
    if (A.jaComecou(j, h)) return ['Em produção', 'am'];
    return ['Começa ' + (A.diff(h, j.start) === 1 ? 'amanhã' : A.fdb(j.start)), 'cz'];
  }
  function chip(s) { return '<span class="agp-s ' + s[1] + '">' + e(s[0]) + '</span>'; }

  // ── HOJE ──
  function tarefas() {
    var h = A.hoje(), l = [], visto = {}, prev = previsao();
    function add(j, p, cor, tit, txt, bts) { if (j) { if (visto[ids(j)]) return; visto[ids(j)] = 1; } l.push({ p: p, cor: cor, tit: tit, txt: txt, bts: bts, id: j ? ids(j) : '' }); }
    var ab = abertas();
    ab.filter(function (j) { return j.end < h; }).sort(function (a, b) { return a.end < b.end ? -1 : 1; }).forEach(function (j) {
      var pr = A.etapaDe(j) === 'pronto', i = ids(j);
      add(j, 1, 'vm', j.cli, 'Atrasou ' + pl(A.diff(j.end, h), 'dia', 'dias') + '. ' + (pr ? 'Já está pronto, falta entregar.' : 'Ainda está na oficina.'), '<button type="button" class="agp-b p" data-jobstage="' + e(i) + '">' + (pr ? 'Entreguei' : 'Ficou pronto') + '</button>' + bt('Mudar o dia', 'dia:' + i));
    });
    ab.filter(function (j) { return j.end === h; }).forEach(function (j) {
      var pr = A.etapaDe(j) === 'pronto', i = ids(j), s = window.hrSaldoJob ? hrSaldoJob(j) : 0;
      add(j, 2, 'am', j.cli, 'Entrega hoje.' + (pr ? '' : ' Ainda está na oficina.') + (s > 0 ? ' Receber ' + brl(s) + '.' : ''), '<button type="button" class="agp-b p" data-jobstage="' + e(i) + '">' + (pr ? 'Entreguei' : 'Ficou pronto') + '</button>' + bt('Mudar o dia', 'dia:' + i));
    });
    ab.filter(function (j) { return A.etapaDe(j) === 'producao' && j.matChega && !j.matOk && !j.oficinaFim && j.matChega <= h; }).forEach(function (j) {
      add(j, 3, 'vm', j.cli, 'A pedra ' + (j.matChega === h ? 'chega hoje' : 'devia ter chegado em ' + A.fdb(j.matChega)) + '.', bt('Chegou', 'et:matok:' + ids(j), 'p') + bt('Nova data', 'ped:' + ids(j)));
    });
    ab.filter(function (j) { return !j.medido && A.etapaDe(j) === 'producao' && j.start <= h && j.start >= A.add(h, -3); }).forEach(function (j) {
      add(j, 4, 'am', j.cli, (j.start === h ? 'Começa hoje.' : 'Devia ter começado em ' + A.fdb(j.start) + '.') + ' Conferir as medidas antes de cortar.', bt('Medidas conferidas', 'med:' + ids(j), 'p') + bt('Cliente não está pronto', 'cliq:' + ids(j)));
    });
    (window.hrRiscos ? hrRiscos() : []).forEach(function (r) {
      add(r.j, 5, 'vm', r.j.cli, 'Você prometeu ' + A.fdb(r.j.promessa) + ', mas a fila aponta ' + A.fdb(r.proj) + '.', bt('Avisar o cliente', 'avi:' + ids(r.j) + ':atraso:' + r.ini + ':' + r.proj, 'p') + bt('Já combinei', 'comb:' + ids(r.j)));
    });
    var sem = window.hrAceitosSemAgenda ? hrAceitosSemAgenda() : [];
    if (sem.length) add(null, 6, 'am', sem.length === 1 ? sem[0].cli : sem.length + ' vendas fora do cronograma', sem.length === 1 ? 'Venda aceita que ainda não entrou no cronograma.' : sem.slice(0, 3).map(function (q) { return A.primeiroNome(q.cli); }).join(', ') + (sem.length > 3 ? ' e mais ' + (sem.length - 3) : '') + '.', sem.length === 1 ? bt('Pôr na fila', 'agq:' + sem[0].id, 'p') + bt('Ignorar', 'agn:' + sem[0].id) : bt('Pôr todas na fila', 'agt', 'p') + bt('Ver uma por uma', 'sem'));
    var fo = filaOrd(), fu = fo.filter(function (j) { return naFrente(j, fo).length && !encaixe(j, fo); });
    if (fu.length) add(null, 7, 'vm', 'Tem cliente na frente de quem fechou antes', fu.slice(0, 3).map(function (j) { return A.primeiroNome(j.cli); }).join(', ') + '.', bt('Ver a fila', 'aba:fila', 'p'));
    var pn = A.planoFila();
    if (pn.length) { var ad = pn.filter(function (m) { return m.tipo === 'adiantar'; }).length, at = pn.length - ad; add(null, 8, 'vd', 'Dá para ajustar as datas', [ad ? pl(ad, 'obra pode', 'obras podem') + ' adiantar' : '', at ? pl(at, 'obra precisa', 'obras precisam') + ' de mais prazo' : ''].filter(Boolean).join(' e ') + '.', bt('Ver sugestão', 'plano', 'p')); }
    var g = window.hrGarantiaPendentes ? hrGarantiaPendentes() : [];
    if (g.length) add(null, 9, 'cz', pl(g.length, 'garantia terminando', 'garantias terminando'), g.slice(0, 3).map(function (j) { return A.primeiroNome(j.cli); }).join(', ') + '.', bt('Ver na lista completa', 'antiga'));
    return l.sort(function (a, b) { return a.p - b.p; });
  }
  function cargaSemanas(n) { // dias úteis ocupados na oficina, por semana, já com a previsão da fila
    var h = A.hoje(), prev = previsao(), ocup = {};
    abertas().forEach(function (j) {
      if (rapida(j) || A.etapaDe(j) !== 'producao') return; var p = prev[ids(j)] || { s: j.start, e: j.end }, f = fabDe(j, p), i = p.s < h ? h : p.s, k = 0;
      while (i <= f && k++ < 200) { ocup[i] = 1; i = A.add(i, 1); }
    });
    var seg = A.add(h, -((A.dow(h) + 6) % 7)), o = [];
    for (var s = 0; s < n; s++) { var a = A.add(seg, s * 7), t = 0, u = 0; for (var d = 0; d < 7; d++) { var x = A.add(a, d); if (x < h || !A.util(x)) continue; t++; if (ocup[x]) u++; } o.push({ ini: a, t: t, u: u }); }
    return o;
  }
  function fabDe(j, p) { // último dia de oficina (o resto é instalação)
    if (j.oficinaFim) return j.oficinaFim; if (!j.instala) return p.e;
    var n = A.instDias ? A.instDias(j) : 1, i = p.e, g = 0; while (n > 0 && g++ < 40) { i = A.add(i, -1); if (A.util(i)) n--; } return i < p.s ? p.s : i;
  }
  function telaHoje() {
    var h = A.hoje(), ab = abertas(), t = tarefas(), lim = tudo ? 99 : 5, at = ab.filter(function (j) { return j.end < h; }).length, hj = ab.filter(function (j) { return j.end === h || j.start === h; }).length,
      sem = ab.filter(function (j) { return j.end >= h && j.end <= A.add(h, 7); }), rec = sem.concat(ab.filter(function (j) { return j.end < h; })).reduce(function (s, j) { return s + (window.hrSaldoJob ? hrSaldoJob(j) : 0); }, 0);
    var H = '<div class="agp-l2"><div><div class="agp-ks">' + [['atr', at, 'Atrasadas', at ? 'vm' : ''], ['hj', hj, 'Hoje', hj ? 'am' : ''], ['sem', sem.length, 'Em 7 dias', ''], ['ab', ab.length, 'Em aberto', '']].map(function (k) { return '<button type="button" class="agp-k ' + k[3] + '" data-agp="ver:' + k[0] + '"><b>' + k[1] + '</b><span>' + k[2] + '</span></button>'; }).join('') + '</div>';
    H += '<h3 class="agp-h">O que fazer agora' + (t.length ? '<i>' + t.length + '</i>' : '') + '</h3>';
    if (!t.length) H += '<div class="agp-c agp-ok">' + ic('ok') + '<div><b>Tudo em dia.</b><br>Nenhuma obra pedindo decisão sua agora.</div></div>';
    else H += '<div class="agp-c agp-lt">' + t.slice(0, lim).map(function (x) { return '<div class="agp-t ' + x.cor + '"><div class="agp-tx"' + (x.id ? ' data-agp="obra:' + e(x.id) + '"' : '') + '><b>' + e(x.tit) + '</b><span>' + e(x.txt) + '</span></div><div class="agp-bs">' + x.bts + '</div></div>'; }).join('') + '</div>' + (t.length > lim ? '<button type="button" class="agp-lk" data-agp="tudo">Ver mais ' + (t.length - lim) + '</button>' : '');
    H += '</div><div>';
    // prazo que dá para prometer
    var pp = window.hrPrazoPossivel ? hrPrazoPossivel(prazoN, true) : null, np = noPrazo();
    if (pp) H += '<h3 class="agp-h">Prazo que dá para prometer</h3><div class="agp-c"><div class="agp-pz"><div><span>Serviço de</span><div class="agp-st"><button type="button" data-agp="pz:-1" aria-label="Menos um dia">−</button><b>' + pl(prazoN, 'dia', 'dias') + '</b><button type="button" data-agp="pz:1" aria-label="Mais um dia">+</button></div></div><div class="agp-pr"><span>Fechando hoje, entrega</span><b>' + dt(pp.fim) + '</b><small>a oficina fica livre ' + (pp.ini <= h ? 'hoje' : dt(pp.ini)) + '</small></div></div></div>';
    var cs = cargaSemanas(6);
    H += '<h3 class="agp-h">Oficina nas próximas semanas</h3><div class="agp-c">' + cs.map(function (s, i) { if (!s.t && !i) return ''; var livre = s.t - s.u; return '<div class="agp-w"><span>' + (i === 0 ? 'Esta semana' : i === 1 ? 'Semana que vem' : 'De ' + A.fdb(s.ini)) + '</span><div class="agp-br"><i style="width:' + (s.t ? Math.round(s.u / s.t * 100) : 100) + '%"></i></div><em>' + (!s.t ? 'folga' : !livre ? 'cheia' : livre === s.t ? 'livre' : pl(livre, 'dia livre', 'dias livres')) + '</em></div>'; }).join('') + '</div>';
    if (rec > 0 || np.n >= 3) H += '<div class="agp-c agp-2">' + (rec > 0 ? '<div><span>A receber nas entregas até 7 dias</span><b>' + brl(rec) + '</b></div>' : '') + (np.n >= 3 ? '<div><span>Entregues no prazo (90 dias)</span><b>' + np.ok + ' de ' + np.n + '</b></div>' : '') + '</div>';
    return H + '</div></div>';
  }

  // ── FILA ──
  function linhaObra(j, prev, pos, extra) {
    var p = prev[ids(j)];
    return '<button type="button" class="agp-o" data-agp="obra:' + e(ids(j)) + '">' + (pos ? '<i class="agp-n">' + pos + '</i>' : '') + '<span class="agp-ob"><b>' + e(j.cli) + (j.fixo ? ic('cad') : '') + '</b><small>' + e(j.desc || '') + '</small><small>' + (fech(j) ? 'Fechou ' + A.fdb(fech(j)) + ' · ' : '') + 'entrega ' + A.fdb(j.end) + (p && p.e !== j.end ? ' · fila aponta ' + A.fdb(p.e) : '') + '</small>' + (extra || '') + '</span>' + chip(j.urgente && A.diff(A.hoje(), j.end) >= 0 ? ['Urgente', 'vm'] : selo(j, p)) + '</button>';
  }
  function telaFila() {
    var l = filaOrd(), prev = previsao(), H = '', ruim = 0, rap = abertas().filter(function (j) { return rapida(j) && A.etapaDe(j) !== 'pronto'; }), pr = A.jobsAtivos().filter(function (j) { return A.etapaDe(j) === 'pronto' || A.etapaDe(j) === 'entregue'; });
    var corpo = l.map(function (j, i) { var f = naFrente(j, l), en = f.length && encaixe(j, l); if (f.length && !en) ruim++; return linhaObra(j, prev, i + 1, en ? '<small class="agp-mk">Encaixe: aproveita a espera de uma pedra e não atrasa ninguém</small>' : f.length ? '<small class="agp-fu">Na frente de ' + e(f.slice(0, 3).map(function (y) { return A.primeiroNome(y.cli); }).join(', ')) + (f.length > 3 ? ' e mais ' + (f.length - 3) : '') + (j.urgente ? ' (você marcou urgente)' : j.fixo ? ' (dia travado por você)' : '') + '</small>' : ''); }).join('');
    if (ruim) { var mud = A.planoFila('fechamento'); H += '<div class="agp-c agp-av">' + ic('al') + '<div><b>' + pl(ruim, 'obra está', 'obras estão') + ' na frente de quem fechou antes.</b><br>' + (mud.length ? 'Posso arrumar pela ordem de fechamento. Você confere antes de aplicar.' : 'As datas estão travadas, já começaram ou são urgentes. Toque na obra para mudar.') + (mud.length ? '<div class="agp-bs">' + bt('Arrumar a fila', 'ordem', 'p') + '</div>' : '') + '</div></div>'; }
    else if (l.length) H += '<div class="agp-c agp-ok">' + ic('ok') + '<div><b>Fila em ordem.</b><br>Ninguém está na frente de quem fechou antes.</div></div>';
    H += '<h3 class="agp-h">Ordem das obras<i>' + l.length + '</i></h3>' + (l.length ? '<div class="agp-c agp-lt">' + corpo + '</div>' : '<div class="agp-c agp-vz">Nenhuma obra na fila. Toque em Novo para cadastrar.</div>');
    if (pr.length) H += '<h3 class="agp-h">Prontas para entregar ou instalar<i>' + pr.length + '</i></h3><div class="agp-c agp-lt">' + pr.map(function (j) { return linhaObra(j, prev); }).join('') + '</div>';
    if (rap.length) H += '<h3 class="agp-h">Peças rápidas, fora da fila<i>' + rap.length + '</i></h3><div class="agp-c agp-lt">' + rap.map(function (j) { return linhaObra(j, prev); }).join('') + '</div>';
    return H + '<button type="button" class="agp-lk" data-agp="cfg">Ajustar sábados, folgas e dias de instalação</button>';
  }

  // ── LINHA DO TEMPO ──
  function telaLinha() {
    var h = A.hoje(), prev = previsao(), l = A.jobsAtivos().slice().sort(function (a, b) { return a.start.localeCompare(b.start) || a.end.localeCompare(b.end); });
    if (!l.length) return '<div class="agp-c agp-vz">Nenhuma obra no cronograma ainda.</div>';
    var ini = A.add(h, -5), fim = A.add(h, 28); l.forEach(function (j) { if (j.end > fim) fim = j.end; if (j.start < ini) ini = j.start; }); if (A.diff(ini, h) > 14) ini = A.add(h, -14); if (A.diff(ini, fim) > 120) fim = A.add(ini, 120);
    var N = A.diff(ini, fim) + 2, W = innerWidth > 900 ? (longe ? Math.max(20, Math.floor(((document.getElementById('agPro') || {}).clientWidth - 116) / N) || 22) : 40) : longe ? 11 : 28, cab = '', fundo = '';
    for (var i = 0; i < N; i++) { var d = A.add(ini, i); if (W < 20) { if (A.dow(d) === 1 || d === h) cab += (A.dow(d) !== 1 && (A.dow(d) < 4 && A.dow(d) > 0 || A.dow(d) === 6 || A.dow(d) === 0)) ? '' : '<div class="' + (d === h ? 'hj' : '') + '" style="left:' + (i * W - 12) + 'px;width:36px"><small>' + MES[+d.slice(5, 7) - 1].slice(0, 3) + '</small>' + (+d.slice(8)) + '</div>'; } else cab += '<div class="' + (d === h ? 'hj' : A.util(d) ? '' : 'fo') + '" style="left:' + i * W + 'px;width:' + W + 'px"><small>' + (d.slice(8) === '01' || !i ? MES[+d.slice(5, 7) - 1].slice(0, 3) : SEM[A.dow(d)].charAt(0)) + '</small>' + (+d.slice(8)) + '</div>'; if (!A.util(d)) fundo += '<i style="left:' + i * W + 'px;width:' + W + 'px"></i>'; }
    function bar(a, b, c) { if (b < ini) return ''; if (a < ini) a = ini; var x = A.diff(ini, a) * W + 2, w = (A.diff(a, b) + 1) * W - 4; return '<div class="agp-g ' + c + '" style="left:' + x + 'px;width:' + Math.max(W - 4, w) + 'px"></div>'; }
    var rows = l.map(function (j) {
      var s = A.etapaDe(j), p = { s: j.start, e: j.end }, f = fabDe(j, p), at = !saiu(j) && j.end < h, pv = prev[ids(j)], B = '';
      B += bar(p.s, f > p.e ? p.e : f, at ? 'vm' : s !== 'producao' ? 'vd' : 'am'); if (f < p.e) B += bar(A.add(f, 1), p.e, 'in' + (at ? ' vm' : ''));
      if (at) B += bar(A.add(j.end, 1), h, 'atr'); if (pv && pv.e > j.end) B += bar(A.add(j.end < h ? h : j.end, 1), pv.e, 'pv');
      return '<div class="agp-r" data-agp="obra:' + e(ids(j)) + '"><div class="agp-rn"><b>' + e(A.primeiroNome(j.cli)) + (String(j.cli).split(' ')[1] ? ' ' + e(String(j.cli).split(' ')[1].charAt(0)) + '.' : '') + '</b><small>' + e(j.desc || '') + '</small></div><div class="agp-rb" style="width:' + N * W + 'px">' + B + '</div></div>';
    }).join('');
    return '<div class="agp-zm"><button type="button" aria-pressed="' + longe + '" data-agp="zoom:1">Mês inteiro</button><button type="button" aria-pressed="' + !longe + '" data-agp="zoom:0">Dia a dia</button></div><div class="agp-c agp-tl"><div class="agp-sc" data-hj="' + (A.diff(ini, h) * W) + '"><div class="agp-in" style="width:' + (N * W + 112) + 'px"><div class="agp-cab"><div class="agp-rn"></div><div class="agp-rb" style="width:' + N * W + 'px">' + cab + '</div></div><div class="agp-fd" style="width:' + N * W + 'px">' + fundo + '<u style="left:' + (A.diff(ini, h) * W + W / 2) + 'px"></u></div>' + rows + '</div></div></div>' +
      '<div class="agp-lg"><span><i class="am"></i>Oficina</span><span><i class="in"></i>Instalação</span><span><i class="vd"></i>Pronto</span><span><i class="vm"></i>Atrasada</span><span><i class="pv"></i>Pode ir até</span></div>';
  }

  // ── CALENDÁRIO ──
  function telaMes() {
    var h = A.hoje(); if (!mes) mes = h.slice(0, 7); if (!diaSel) diaSel = h;
    var y = +mes.slice(0, 4), m = +mes.slice(5), pri = mes + '-01', ult = new Date(Date.UTC(y, m, 0)).getUTCDate(), vz = A.dow(pri), at = A.jobsAtivos(), H = '';
    function doDia(d) { return { c: at.filter(function (j) { return j.start === d && A.etapaDe(j) === 'producao'; }), f: at.filter(function (j) { return j.end === d && !saiu(j); }), m: at.filter(function (j) { return j.matChega === d && !j.matOk; }) }; }
    H += '<div class="agp-c"><div class="agp-mh"><button type="button" data-agp="mes:-1" aria-label="Mês anterior">' + ic('esq') + '</button><b>' + MES[m - 1] + ' de ' + y + '</b><button type="button" data-agp="mes:1" aria-label="Próximo mês">' + ic('dir') + '</button></div><div class="agp-ms">' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (s) { return '<span>' + s + '</span>'; }).join('');
    for (var i = 0; i < vz; i++) H += '<div></div>';
    for (var d = 1; d <= ult; d++) { var iso = mes + '-' + ('0' + d).slice(-2), x = doDia(iso); H += '<button type="button" class="' + (iso === h ? 'hj ' : '') + (iso === diaSel ? 'on ' : '') + (A.util(iso) ? '' : 'fo') + '" data-agp="d:' + iso + '" aria-label="' + dt(iso) + '">' + d + '<em>' + (x.f.length ? '<i class="' + (iso < h ? 'vm' : 'am') + '">' + x.f.length + '</i>' : '') + (x.c.length ? '<i class="cz"></i>' : '') + '</em></button>'; }
    H += '</div><div class="agp-lg"><span><i class="am"></i>Entregas no dia</span><span><i class="pt"></i>Começa obra</span></div></div>';
    var s = doDia(diaSel), prev = previsao(), n = s.c.length + s.f.length + s.m.length;
    H += '<h3 class="agp-h">' + dt(diaSel) + (A.util(diaSel) ? '' : '<i>folga</i>') + '</h3>' + (n ? '<div class="agp-c agp-lt">' + s.f.map(function (j) { return linhaObra(j, prev, 0, '<small class="agp-mk">Entrega neste dia</small>'); }).join('') + s.c.map(function (j) { return linhaObra(j, prev, 0, '<small class="agp-mk">Começa neste dia</small>'); }).join('') + s.m.map(function (j) { return linhaObra(j, prev, 0, '<small class="agp-mk">Pedra chega neste dia</small>'); }).join('') + '</div>' : '<div class="agp-c agp-vz">Nada marcado neste dia.</div>');
    return H;
  }

  // ── folha de baixo (obra, mudar o dia, listas) ──
  function fecha() { var m = document.getElementById('agpF'); if (m) m.remove(); }
  function folha(html) {
    fecha(); var m = document.createElement('div'); m.id = 'agpF'; m.className = 'agp'; m.innerHTML = '<div class="agp-fo" role="dialog" aria-modal="true"><button type="button" class="agp-x" data-agp="fecha" aria-label="Fechar">' + ic('x') + '</button>' + html + '</div>';
    m.addEventListener('click', function (ev) { if (ev.target === m) fecha(); }); document.body.appendChild(m); return m;
  }
  function abreObra(id) {
    var j = A.achaJobPorId(id); if (!j) return; var s = A.etapaDe(j), i = e(id), prev = previsao()[id], et = j.instala ? [['producao', 'Oficina'], ['pronto', 'Pronto'], ['entregue', 'Entregue'], ['instalado', 'Instalado']] : [['producao', 'Oficina'], ['pronto', 'Pronto'], ['entregue', 'Entregue']], pos = Math.max(0, et.map(function (x) { return x[0]; }).indexOf(s));
    var av = j.done ? '' : s === 'producao' ? 'Ficou pronto' : s === 'pronto' ? 'Entreguei' : s === 'entregue' && j.instala ? 'Instalei' : '', sal = window.hrSaldoJob ? hrSaldoJob(j) : 0, f = fech(j);
    var L = [['Começa', dt(j.start)], ['Entrega', dt(j.end) + (prev && prev.e !== j.end ? ' (a fila aponta ' + A.fdb(prev.e) + ')' : '')]]; if (j.promessa && j.promessa !== j.end) L.push(['Prometido ao cliente', dt(j.promessa)]); if (f) L.push(['Fechou a venda', dt(f)]); if (j.matChega && !j.matOk) L.push(['Pedra chega', dt(j.matChega)]); if (j.clienteAte && j.clienteAte > A.hoje()) L.push(['Cliente libera', dt(j.clienteAte)]); L.push(['Valor', brl(j.value) + (sal > 0 ? ' · falta ' + brl(sal) : '')]);
    folha('<h2>' + e(j.cli) + '</h2><p>' + e(j.desc || '') + '</p>' + chip(selo(j, prev)) + '<div class="agp-et">' + et.map(function (x, k) { return '<span class="' + (k < pos ? 'ok' : k === pos ? 'on' : '') + '">' + x[1] + '</span>'; }).join('') + '</div><dl>' + L.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + e(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (av ? '<button type="button" class="agp-b p g" data-jobstage="' + i + '">' + av + '</button>' : '') + '<div class="agp-gr">' + (saiu(j) ? '' : bt('Mudar o dia', 'dia:' + id)) + bt('Avisar o cliente', 'avi:' + id + ':confirmar:' + j.start + ':' + j.end) +
      (s === 'producao' ? bt(j.matChega && !j.matOk ? 'A pedra chegou' : 'Esperando a pedra', (j.matChega && !j.matOk ? 'et:matok:' : 'ped:') + id) + bt(j.clienteAte && j.clienteAte > A.hoje() ? 'Cliente liberou' : 'Cliente não está pronto', (j.clienteAte && j.clienteAte > A.hoje() ? 'et:clientelivre:' : 'cliq:') + id) + bt(j.urgente ? 'Tirar urgência' : 'Marcar urgente', 'urg:' + id) : '') + (j.fixo ? bt('Destravar o dia', 'solta:' + id) : '') + (window.hrVerFotos ? bt('Fotos', 'fotos:' + id) : '') +
      '<button type="button" class="agp-b" data-editjob="' + i + '">Editar</button>' + (s !== 'producao' ? '<button type="button" class="agp-b" data-jobback="' + i + '">Voltar etapa</button>' : '') + '</div><button type="button" class="agp-lk vm" data-deljob="' + i + '">Remover do cronograma</button>');
  }
  function abreDia(id, dia) {
    var j = A.achaJobPorId(id); if (!j) return; dia = dia || ''; var r = dia && dia !== j.end ? simular(id, dia) : null, X = '';
    var sug = [], d = j.end < A.hoje() ? A.hoje() : j.end, g = 0; while (sug.length < 4 && g++ < 60) { d = A.add(d, 1); if (A.util(d) && abertas().filter(function (x) { return x !== j && x.end === d; }).length === 0) sug.push(d); }
    if (r) {
      if (dia < A.hoje()) X += '<li class="vm">Esse dia já passou.</li>'; if (r.folga) X += '<li class="vm">' + dt(dia) + ' é folga.</li>';
      if (r.passa.length) X += '<li class="vm">Passa na frente de <b>' + e(r.passa.map(function (y) { return y.cli; }).join(', ')) + '</b>, que ' + (r.passa.length === 1 ? 'fechou' : 'fecharam') + ' antes.</li>';
      r.piora.forEach(function (x) { X += '<li class="vm"><b>' + e(x.j.cli) + '</b> atrasa: de ' + A.fdb(x.de) + ' para ' + A.fdb(x.para) + '.</li>'; });
      r.melhora.forEach(function (x) { X += '<li class="vd"><b>' + e(x.j.cli) + '</b> pode adiantar: de ' + A.fdb(x.de) + ' para ' + A.fdb(x.para) + '.</li>'; });
      if (r.mesmoDia.length) X += '<li>No mesmo dia: ' + e(r.mesmoDia.map(function (x) { return x.cli; }).join(', ')) + '.</li>';
      if (!r.piora.length && !r.passa.length && !r.folga && dia >= A.hoje()) X = '<li class="vd">Ninguém é prejudicado com essa mudança.</li>' + X;
    }
    folha('<h2>Mudar o dia</h2><p>' + e(j.cli) + ' · hoje está para ' + dt(j.end) + '</p><div class="agp-sg">' + sug.map(function (s) { return '<button type="button" class="' + (s === dia ? 'on' : '') + '" data-agp="dia:' + e(id) + ':' + s + '">' + dt(s) + '</button>'; }).join('') + '</div><label class="agp-dt">Outro dia<input type="date" id="agpDia" value="' + e(dia || j.end) + '"></label>' +
      (r ? '<h3 class="agp-h">O que acontece</h3><ul class="agp-im">' + X + '</ul>' + (dia >= A.hoje() ? '<button type="button" class="agp-b p g" data-agp="okdia:' + e(id) + ':' + dia + '">' + (r.piora.length || r.passa.length ? 'Mudar mesmo assim' : 'Mudar para ' + dt(dia)) + '</button>' : '') : '<p class="agp-di">Escolha um dia. Antes de salvar, eu mostro quem seria afetado.</p>'));
    var inp = document.getElementById('agpDia'); if (inp) inp.onchange = function () { if (/^\d{4}-\d\d-\d\d$/.test(inp.value)) abreDia(id, inp.value); };
  }
  function lista(tit, l) { var p = previsao(); folha('<h2>' + tit + '</h2>' + (l.length ? '<div class="agp-lt">' + l.map(function (j) { return linhaObra(j, p); }).join('') + '</div>' : '<p>Nenhuma obra aqui.</p>')); }

  // ── "Editar" antigo: salva igual, mas avisa quando a mudança de data prejudica outra obra ──
  function finais() { var m = previsao(), o = {}; A.jobsAtivos().forEach(function (j) { o[ids(j)] = { s: j.start, e: j.end, p: (m[ids(j)] || { e: j.end }).e }; }); return o; }
  function vigiaEditar() {
    if (typeof window.saveJob !== 'function' || window.saveJob.__agp) return; var orig = window.saveJob;
    window.saveJob = function () {
      var antes = null; try { antes = finais(); } catch (x) {} var r = orig.apply(this, arguments);
      try { if (antes) setTimeout(function () { conferirEdicao(antes); }, 60); } catch (x) {} return r;
    }; window.saveJob.__agp = true;
  }
  function conferirEdicao(antes) {
    var dep = finais(), mud = Object.keys(dep).filter(function (k) { return antes[k] && antes[k].e !== dep[k].e; }); if (mud.length !== 1) return; var id = mud[0], j = A.achaJobPorId(id), a = antes[id];
    var pio = Object.keys(dep).filter(function (k) { return k !== id && antes[k] && dep[k].p > antes[k].p; }), l = filaOrd(), pas = rapida(j) || j.end >= a.e ? [] : naFrente(j, l).filter(function (y) { return !(y.end > a.e); }); if (!pio.length && !pas.length) return;
    try { localStorage.setItem('hr_plano_undo', JSON.stringify({ em: A.hoje(), itens: [{ id: j.id, s: a.s, e: a.e }] })); } catch (x) {}
    folha('<h2>Essa mudança afeta outras obras</h2><p>' + e(j.cli) + ': de ' + dt(a.e) + ' para <b>' + dt(j.end) + '</b>. Já está salva.</p><ul class="agp-im">' + pas.map(function (y) { return '<li class="vm">Passa na frente de <b>' + e(y.cli) + '</b>, que fechou antes.</li>'; }).join('') + pio.map(function (k) { return '<li class="vm"><b>' + e(A.achaJobPorId(k).cli) + '</b> atrasa: de ' + A.fdb(antes[k].p) + ' para ' + A.fdb(dep[k].p) + '.</li>'; }).join('') + '</ul>' +
      (j.end > a.e && a.s === j.start ? '<button type="button" class="agp-b p g" data-agp="semempurrar:' + e(id) + ':' + a.s + ':' + a.e + '">Mudar sem empurrar ninguém</button>' : '') + bt('Voltar para ' + dt(a.e), 'desfaz', 'g') + bt('Deixar assim', 'fecha', 'g'));
  }

  // ── ações ──
  var F = {
    aba: function (a) { aba = a; tudo = false; try { localStorage.setItem('hr_ag_aba', a); } catch (x) {} desenha(true); }, zoom: function (z) { longe = z === '1'; desenha(true); }, tudo: function () { tudo = true; desenha(); }, fecha: fecha, obra: abreObra, dia: function (id, d) { abreDia(id, d); },
    novo: function () { var b = document.getElementById('btnNewJob'); if (b) b.click(); }, antiga: function () { antiga = !antiga; desenha(true); }, pz: function (n) { prazoN = Math.max(1, Math.min(60, prazoN + +n)); desenha(); },
    mes: function (n) { var d = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5) - 1 + +n, 1)); mes = d.toISOString().slice(0, 7); diaSel = A.hoje().slice(0, 7) === mes ? A.hoje() : mes + '-01'; desenha(); }, d: function (x) { diaSel = x; desenha(); },
    okdia: function (id, d) {
      var j = A.achaJobPorId(id); if (!j) return; var de = j.end; try { localStorage.setItem('hr_plano_undo', JSON.stringify({ em: A.hoje(), itens: [{ id: j.id, s: j.start, e: j.end }] })); } catch (x) {}
      aplicarDia(j, d); A.salvar(); folha('<h2>Dia mudado</h2><p>' + e(j.cli) + ': de ' + dt(de) + ' para <b>' + dt(d) + '</b>.</p><button type="button" class="agp-b p g" data-agp="avi:' + e(id) + ':' + (d > de ? 'atraso' : 'adiantar') + ':' + j.start + ':' + d + '">Avisar o cliente no WhatsApp</button>' + (A.planoFila().length ? bt('Ajustar as outras obras', 'plano', 'g') : ''));
    },
    semempurrar: function (id, s, f) { var j = A.achaJobPorId(id); if (!j) return; var d = j.end; j.start = s; j.end = f; aplicarDia(j, d); A.salvar(); folha('<h2>Pronto</h2><p>' + e(j.cli) + ' ficou para <b>' + dt(d) + '</b> e as outras obras voltaram para o lugar.</p>'); }, desfaz: function () { hrDesfazerPlano(); fecha(); },
    med: function (id) { hrMedicaoFeita(id); }, et: function (x, id) { fecha(); hrBotao(id, x); desenha(); }, ped: function (id) { fecha(); hrPerguntaMaterial(id); }, cliq: function (id) { fecha(); hrPerguntaCliente(id); },
    avi: function (id, t, s, f) { hrAvisarCliente(id, t, s, f); }, comb: function (id) { hrRenegociou(id); }, agq: function (id) { hrAgendarQ(id); desenha(); }, agn: function (id) { hrDispensarAgenda(id); desenha(); }, agt: function () { hrAgendarTodos(); desenha(); },
    sem: function () { folha('<h2>Fora do cronograma</h2>' + hrAceitosSemAgenda().map(function (q) { return '<div class="agp-t"><div class="agp-tx"><b>' + e(q.cli) + '</b><span>' + e(q.tipo || '') + '</span></div><div class="agp-bs">' + bt('Pôr na fila', 'agq:' + q.id, 'p') + bt('Ignorar', 'agn:' + q.id) + '</div></div>'; }).join('')); },
    plano: function () { fecha(); hrAbrirPlano(); }, ordem: function () { hrAbrirPlano('fechamento'); }, cfg: function () { hrConfigFila(); }, fotos: function (id) { fecha(); hrVerFotos(id); },
    urg: function (id) { var j = A.achaJobPorId(id); if (!j) return; j.urgente = !j.urgente; A.logJob(j, 'urgente', !j.urgente, j.urgente); A.salvar(); abreObra(id); }, solta: function (id) { var j = A.achaJobPorId(id); if (!j) return; j.fixo = false; A.salvar(); abreObra(id); },
    ver: function (k) { var h = A.hoje(), ab = abertas().sort(function (a, b) { return a.end < b.end ? -1 : 1; }); lista({ atr: 'Atrasadas', hj: 'Hoje', sem: 'Entregas em 7 dias', ab: 'Em aberto' }[k], ab.filter(function (j) { return k === 'atr' ? j.end < h : k === 'hj' ? j.end === h || j.start === h : k === 'sem' ? j.end >= h && j.end <= A.add(h, 7) : true; })); }
  };
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-agp]'); if (t && t.closest('.agp')) { if (ev.target.closest('[data-jobstage],[data-jobback],[data-editjob],[data-deljob]')) return; var p = t.getAttribute('data-agp').split(':'); if (F[p[0]]) { try { F[p[0]].apply(null, p.slice(1)); } catch (x) { console.error('agenda pro:', x); if (typeof toast === 'function') toast('Não consegui fazer isso agora'); } } return; }
    if (ev.target.closest && ev.target.closest('#agpF [data-jobstage],#agpF [data-jobback],#agpF [data-editjob],#agpF [data-deljob]')) setTimeout(fecha, 0); // o app já trata esses botões
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fecha(); });

  // ── desenho ──
  function css() {
    if (document.getElementById('agpCss')) return; var s = document.createElement('style'); s.id = 'agpCss';
    s.textContent = '.agp{--vm:#ff8d85;--vd:#5fd39a;--az:#8ec5ff;font-family:Archivo,system-ui,sans-serif;color:var(--hr-tinta,#f1f2f2)}#pg3 .agp,#agpF .agp-fo{font-size:15px;line-height:1.4}.agp *{box-sizing:border-box}.agp button{font-family:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}.agp-i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}'
      + '.agp-ab{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border-radius:18px;background:var(--hr-sup2);border:1px solid var(--hr-linha);margin-bottom:16px}.agp-ab button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px 8px;border:0;border-radius:14px;background:none;font-size:12.5px;font-weight:600;color:var(--hr-suave)}.agp-ab button[aria-selected=true]{background:var(--a);color:var(--a-t)}'
      + '.agp-c{background:var(--hr-sup);border:1px solid var(--hr-linha);border-radius:18px;padding:14px;margin-bottom:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}.agp-h{font-size:15px;font-weight:700;margin:0 2px 9px;display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;color:var(--hr-tinta)}.agp-h i{font-style:normal;font-size:12.5px;font-weight:700;background:var(--hr-sup2);border-radius:99px;padding:2px 9px;color:var(--hr-suave)}'
      + '.agp-ks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:20px}.agp-k{background:var(--hr-sup);border:1px solid var(--hr-linha);border-radius:16px;padding:11px 4px 10px;text-align:center}.agp-k b{display:block;font-size:25px;line-height:1.1;font-weight:700;font-variant-numeric:tabular-nums}.agp-k span{font-size:12px;color:var(--hr-suave)}.agp-k.vm b{color:var(--vm)}.agp-k.am b{color:var(--a)}'
      + '.agp-lt{padding:4px 14px}.agp-t{padding:13px 0 13px 13px;border-top:1px solid var(--hr-linha);position:relative}.agp-t:first-child,.agp-o:first-child{border-top:0}.agp-t::before{content:"";position:absolute;left:0;top:16px;bottom:16px;width:3px;border-radius:3px;background:var(--hr-linha)}.agp-t.vm::before{background:var(--vm)}.agp-t.am::before{background:var(--a)}.agp-t.vd::before{background:var(--vd)}.agp-tx{cursor:pointer}.agp-tx b{display:block;font-size:15.5px}.agp-tx span{color:var(--hr-suave);font-size:14px}'
      + '.agp-bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.agp-b{min-height:44px;padding:9px 15px;border-radius:13px;border:1px solid var(--hr-linha);background:var(--hr-sup2);font-size:14px;font-weight:600;transition:transform .12s}.agp-b:active{transform:scale(.97)}.agp-b.p{background:var(--a);color:var(--a-t);border-color:var(--a)}.agp-b.g{width:100%;min-height:52px;font-size:15.5px;margin-top:12px}.agp-lk{display:block;width:100%;min-height:44px;background:none;border:0;font-size:14px;font-weight:600;color:var(--hr-suave);text-decoration:underline;text-underline-offset:3px;margin:-8px 0 14px}.agp-lk.vm{color:var(--vm);margin:10px 0 0}'
      + '.agp-ok,.agp-av{display:flex;gap:12px;align-items:flex-start;font-size:14px;color:var(--hr-suave)}.agp-ok b,.agp-av b{color:var(--hr-tinta);font-size:15px}.agp-ok .agp-i{color:var(--vd);width:26px;height:26px}.agp-av .agp-i{color:var(--vm);width:26px;height:26px}.agp-vz{text-align:center;color:var(--hr-suave);padding:26px 14px}'
      + '.agp-pz{display:flex;justify-content:space-between;gap:14px;align-items:flex-start}.agp-pz span,.agp-2 span{display:block;font-size:13px;color:var(--hr-suave);margin-bottom:5px}.agp-st{display:flex;align-items:center;gap:4px}.agp-st b{min-width:62px;text-align:center;font-size:15px}.agp-st button{width:44px;height:44px;border-radius:13px;border:1px solid var(--hr-linha);background:var(--hr-sup2);font-size:20px}.agp-pr{text-align:right}.agp-pr b{display:block;font-size:21px;line-height:1.2;color:var(--a)}.agp-pr small{color:var(--hr-suave);font-size:12.5px}'
      + '.agp-w{display:grid;grid-template-columns:112px 1fr 88px;gap:10px;align-items:center;padding:6px 0;font-size:13.5px}.agp-w em{font-style:normal;text-align:right;color:var(--hr-suave);font-size:13px}.agp-br{height:9px;border-radius:9px;background:var(--hr-sup2);overflow:hidden}.agp-br i{display:block;height:100%;border-radius:9px;background:var(--a)}.agp-2{display:flex;gap:18px;justify-content:space-between}.agp-2 b{font-size:17px}'
      + '.agp-o{display:flex;align-items:flex-start;gap:11px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--hr-linha);padding:13px 0;min-height:56px}.agp-n{font-style:normal;flex:none;width:30px;height:30px;border-radius:50%;background:var(--hr-sup2);display:grid;place-items:center;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums}.agp-ob{flex:1;min-width:0}.agp-ob b{font-size:15.5px;display:flex;align-items:center;gap:5px}.agp-ob b .agp-i{width:15px;height:15px;color:var(--hr-suave)}.agp-ob small{display:block;font-size:13px;color:var(--hr-suave)}.agp-ob small.agp-fu{color:var(--vm);font-weight:600;margin-top:3px}.agp-ob small.agp-mk{color:var(--a);font-weight:600;margin-top:2px}'
      + '.agp-s{display:inline-block;flex:none;max-width:118px;font-size:12px;font-weight:700;padding:4px 9px;border-radius:10px;background:var(--hr-sup2);color:var(--hr-suave);text-align:center;line-height:1.25}.agp-s.vm{color:var(--vm);background:rgba(255,110,100,.14)}.agp-s.vd{color:var(--vd);background:rgba(80,210,150,.14)}.agp-s.am{color:var(--a);background:rgba(var(--a-rgb),.15)}.agp-s.az{color:var(--az);background:rgba(120,180,255,.14)}'
      + '.agp-tl{padding:0;overflow:hidden;margin-bottom:10px}.agp-sc{overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}.agp-in{position:relative}.agp-r,.agp-cab{display:flex;position:relative;border-top:1px solid var(--hr-linha);cursor:pointer}.agp-cab{border:0;cursor:default}.agp-rn{position:sticky;left:0;z-index:3;width:112px;flex:none;padding:9px 8px 9px 12px;background:var(--s1,#1b1f1e);border-right:1px solid var(--hr-linha)}.agp-rn b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.agp-rn small{display:block;font-size:12px;color:var(--hr-suave);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.agp-rb{position:relative;flex:none;height:54px}.agp-cab .agp-rb{height:46px}.agp-cab .agp-rb div{position:absolute;top:5px;text-align:center;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}.agp-cab small{display:block;font-size:11px;font-weight:500;color:var(--hr-suave)}.agp-cab .fo{opacity:.55}.agp-cab .hj{color:var(--a)}.agp-cab .hj small{color:var(--a)}'
      + '.agp-zm{display:flex;gap:8px;margin-bottom:12px}.agp-zm button{min-height:44px;padding:8px 16px;border-radius:13px;border:1px solid var(--hr-linha);background:none;font-size:14px;font-weight:600;color:var(--hr-suave)}.agp-zm button[aria-pressed=true]{background:var(--hr-sup2);color:var(--hr-tinta);border-color:var(--a)}.agp-fd{position:absolute;left:112px;top:46px;bottom:0;pointer-events:none}.agp-fd i{position:absolute;top:0;bottom:0;background:var(--hr-sup2);opacity:.6}.agp-fd u{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--a);opacity:.8}.agp-g{position:absolute;top:15px;height:24px;border-radius:7px;background:var(--a);z-index:1}.agp-g.vm{background:var(--vm)}.agp-g.vd{background:var(--vd)}.agp-g.in,.agp-lg i.in{background:repeating-linear-gradient(135deg,var(--az) 0 5px,transparent 5px 8px);border:1.5px solid var(--az)}.agp-g.atr{background:none;border:1.5px dashed var(--vm)}.agp-g.pv,.agp-lg i.pv{background:none;border:1.5px dashed var(--hr-suave)}'
      + '.agp-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--hr-suave);margin:0 4px 18px}.agp-lg span{display:flex;align-items:center;gap:6px}.agp-lg i{width:16px;height:10px;border-radius:4px;background:var(--a)}.agp-lg i.vd{background:var(--vd)}.agp-lg i.vm{background:var(--vm)}.agp-lg i.pt{width:7px;height:7px;border-radius:50%;background:var(--hr-suave)}'
      + '.agp-mh{display:flex;align-items:center;justify-content:space-between;margin:-4px 0 8px}.agp-mh b{font-size:16px}.agp-mh b::first-letter{text-transform:uppercase}.agp-mh button{width:44px;height:44px;border:0;background:none;display:grid;place-items:center}.agp-ms{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}.agp-ms span{font-size:12px;color:var(--hr-suave);padding-bottom:4px}.agp-ms button{min-height:50px;border-radius:12px;border:1px solid transparent;background:none;font-size:15px;font-weight:600;padding:6px 0 4px;font-variant-numeric:tabular-nums}.agp-ms button.fo{color:var(--hr-suave);opacity:.6}.agp-ms button.hj{color:var(--a)}.agp-ms button.on{background:var(--hr-sup2);border-color:var(--a);opacity:1}.agp-ms em{display:flex;justify-content:center;align-items:center;gap:3px;height:17px;font-style:normal}.agp-ms em i{font-style:normal;font-size:11px;font-weight:700;min-width:17px;height:17px;border-radius:9px;background:var(--a);color:var(--a-t);display:grid;place-items:center}.agp-ms em i.vm{background:var(--vm);color:#200}.agp-ms em i.cz{min-width:7px;width:7px;height:7px;background:var(--hr-suave)}.agp-c .agp-lg{margin:10px 2px 0}'
      + '#agpF{position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;animation:agpA .18s}#agpF .agp-fo{position:relative;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;background:var(--s1,#1b1f1e);border:1px solid var(--hr-linha);border-radius:24px 24px 0 0;padding:22px 18px calc(22px + env(safe-area-inset-bottom));animation:agpS .26s cubic-bezier(.2,.9,.25,1)}@keyframes agpA{from{opacity:0}}@keyframes agpS{from{transform:translateY(40px)}}.agp-x{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;background:none;display:grid;place-items:center}.agp-fo h2{font-size:21px;font-weight:700;margin:0 44px 2px 0;color:var(--hr-tinta)}.agp-fo p{margin:0 0 12px;color:var(--hr-suave);font-size:14.5px}.agp-fo p b{color:var(--hr-tinta)}'
      + '.agp-et{display:flex;gap:5px;margin:14px 0}.agp-et span{flex:1;text-align:center;font-size:12.5px;font-weight:600;color:var(--hr-suave);border-top:4px solid var(--hr-sup2);padding-top:7px}.agp-et .ok{border-color:var(--vd)}.agp-et .on{border-color:var(--a);color:var(--hr-tinta)}.agp-fo dl{margin:0}.agp-fo dl div{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-top:1px solid var(--hr-linha);font-size:14.5px}.agp-fo dt{color:var(--hr-suave)}.agp-fo dd{margin:0;text-align:right;font-weight:600}.agp-gr{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}'
      + '.agp-sg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.agp-sg button{min-height:48px;border-radius:13px;border:1px solid var(--hr-linha);background:var(--hr-sup2);font-weight:600;font-size:15px}.agp-sg button.on{background:var(--a);color:var(--a-t);border-color:var(--a)}.agp-dt{display:block;font-size:13px;color:var(--hr-suave);margin:14px 0}.agp-dt input{display:block;width:100%;min-height:48px;margin-top:5px;padding:10px 12px;border-radius:13px;border:1px solid var(--hr-linha);background:var(--hr-sup2);color:var(--hr-tinta);font:600 16px Archivo,system-ui,sans-serif;color-scheme:light dark}.agp-im{list-style:none;margin:0;padding:0}.agp-im li{padding:9px 0 9px 14px;border-left:3px solid var(--hr-linha);margin-bottom:6px;font-size:14.5px}.agp-im li.vm{border-color:var(--vm)}.agp-im li.vd{border-color:var(--vd)}'
      + '#pg3.agp-on .hero{display:flex;align-items:center;justify-content:space-between;gap:12px}#pg3.agp-on .hero .agp-nv{display:flex;align-items:center;gap:7px}#pg3.agp-on #btnNewJob,#pg3.agp-on #agList{display:none!important}#pg3:not(.agp-on) #agPro .agp-tela,#pg3:not(.agp-on) #agPro .agp-ab{display:none}'
      + '#hrAutoPlanoMd label{display:flex!important;gap:12px!important}#hrAutoPlanoMd input[type=checkbox]{appearance:auto!important;-webkit-appearance:checkbox!important;width:22px!important;height:22px!important;min-width:22px;min-height:0!important;margin:3px 0 0!important;accent-color:var(--a,#55d69c);background:none!important}#hrAutoPlanoMd #hrAutoPlanoOk{background:var(--a)!important;color:var(--a-t)!important}@media(prefers-color-scheme:light){.agp{--vm:#b3261e;--vd:#0a6b48;--az:#1f5fa8}#agpF .agp-fo,.agp-rn{background:#fff}.agp-ms em i.vm{color:#fff}}@media(min-width:900px){#agPro .agp-l2{display:grid;grid-template-columns:1.35fr 1fr;gap:22px;align-items:start}#agPro .agp-ab button{flex-direction:row;justify-content:center;gap:8px;font-size:14px;min-height:46px}#agpF{align-items:center}#agpF .agp-fo{border-radius:24px}}@media(prefers-reduced-motion:reduce){#agpF,#agpF .agp-fo{animation:none}}';
    document.head.appendChild(s);
  }
  function desenha(topo) {
    var pg = document.getElementById('pg3'), l = document.getElementById('agList'); if (!pg || !l || !A) return; css();
    var box = document.getElementById('agPro'); if (!box) { box = document.createElement('div'); box.id = 'agPro'; box.className = 'agp'; l.parentNode.insertBefore(box, l); var hr = pg.querySelector('.hero'); if (hr) { var t = document.createElement('div'); while (hr.firstChild) t.appendChild(hr.firstChild); hr.appendChild(t); hr.insertAdjacentHTML('beforeend', '<div class="agp"><button type="button" class="agp-b p agp-nv" data-agp="novo">' + ic('mais') + 'Novo</button></div>'); var ht = t.querySelector('.htitle'); if (ht) ht.textContent = 'Cronograma'; } }
    pg.classList.toggle('agp-on', !antiga);
    var sc = box.querySelector('.agp-sc'), sx = sc ? sc.scrollLeft : -1, H = '';
    if (!antiga) { try { H = aba === 'fila' ? telaFila() : aba === 'linha' ? telaLinha() : aba === 'mes' ? telaMes() : telaHoje(); } catch (x) { console.error('agenda pro:', x); antiga = true; pg.classList.remove('agp-on'); } } // qualquer falha volta para a lista antiga
    box.innerHTML = '<div class="agp-ab" role="tablist">' + [['hoje', 'Hoje', 'sol'], ['fila', 'Fila', 'fila'], ['linha', 'Linha', 'linha'], ['mes', 'Mês', 'cal']].map(function (a) { return '<button type="button" role="tab" aria-selected="' + (a[0] === aba) + '" data-agp="aba:' + a[0] + '">' + ic(a[2]) + a[1] + '</button>'; }).join('') + '</div><div class="agp-tela ' + aba.charAt(0) + '">' + H + '</div><button type="button" class="agp-lk" style="margin-top:4px" data-agp="antiga">' + (antiga ? 'Voltar para o cronograma novo' : 'Ver a lista completa (com concluídas)') + '</button>';
    sc = box.querySelector('.agp-sc'); if (sc) sc.scrollLeft = !topo && sx >= 0 ? sx : Math.max(0, +sc.getAttribute('data-hj') - (longe ? 34 : 60));
    if (topo) pg.scrollTop = 0;
  }
  // ── Helena: cópia enxuta do cronograma (ela calcula com a mesma fila) e execução do que o dono confirmou no WhatsApp ──
  function retrato() {
    if (!A) return undefined; var c = A.cfgFila(), h = A.hoje();
    return { v: 1, cfg: { sab: c.sabado, inst: c.instDias, fac: c.facultativos, ext: c.extras }, l: A.jobsAtivos().map(function (j) {
      var o = { i: ids(j), c: String(j.cli || '').slice(0, 60), d: String(j.desc || '').slice(0, 60), s: j.start, e: j.end, st: A.etapaDe(j) }, sal = window.hrSaldoJob ? hrSaldoJob(j) : 0;
      if (j.qId) o.q = String(j.qId); if (j.instala) { o.in = 1; o.n = A.instDias(j); } if (j.oficinaFim) o.of = j.oficinaFim; if (j.matChega && !j.matOk) o.mc = j.matChega; if (j.clienteAte && j.clienteAte > h) o.ca = j.clienteAte;
      if (j.urgente) o.u = 1; if (j.fixo) o.f = 1; if (j.promessa) o.p = j.promessa; if (j.medido) o.md = 1; if (rapida(j)) o.r = 1; if (sal > 0) o.sal = sal; return o;
    }), sem: (window.hrAceitosSemAgenda ? hrAceitosSemAgenda() : []).slice(0, 10).map(function (q) { return String(q.cli || '').slice(0, 60); }) };
  }
  function pedido(p) { // { op, id, dia, de, itens }: confere se a obra ainda está como a Helena viu antes de mexer
    if (!A) return { ok: false, mensagem: 'o cronograma ainda está abrindo.' };
    var D = /^\d{4}-\d\d-\d\d$/, undo = [];
    function guarda(j) { undo.push({ id: j.id, s: j.start, e: j.end }); }
    function grava() { try { localStorage.setItem('hr_plano_undo', JSON.stringify({ em: A.hoje(), itens: undo })); } catch (x) {} }
    if (p.op === 'fila') {
      var its = (p.itens || []).map(function (x) { return { x: x, j: A.achaJobPorId(x.i) }; });
      if (!its.length || its.some(function (y) { return !y.j || y.j.start !== y.x.ds || y.j.end !== y.x.de || !D.test(y.x.s) || !D.test(y.x.e); })) return { ok: false, mensagem: 'o cronograma mudou depois do seu pedido. Peça de novo para eu refazer a conta.' };
      its.forEach(function (y) { guarda(y.j); A.logJob(y.j, 'prazo', y.x.de, y.x.e); y.j.start = y.x.s; y.j.end = y.x.e; y.j._reagendado = A.hoje(); }); grava(); A.salvar();
      return { ok: true, mensagem: pl(its.length, 'obra ajustada', 'obras ajustadas') + '.' };
    }
    var j = A.achaJobPorId(p.id); if (!j || j.done) return { ok: false, mensagem: 'não achei essa obra em aberto no cronograma.' };
    if (p.op === 'dia') {
      if (!D.test(p.dia || '')) return { ok: false, mensagem: 'data inválida.' }; if (p.de && j.end !== p.de) return { ok: false, mensagem: 'a data dessa obra mudou depois do seu pedido (agora é ' + A.fdb(j.end) + '). Peça de novo.' };
      guarda(j); grava(); aplicarDia(j, p.dia); A.salvar(); return { ok: true, mensagem: j.cli + ': entrega em ' + dt(p.dia) + '.' };
    }
    if (p.op === 'pedra') { if (D.test(p.dia || '') && p.dia > A.hoje()) { A.logJob(j, 'material', j.matChega || '', p.dia); j.matOk = false; j.matChega = p.dia; } else { A.logJob(j, 'material', j.matChega || '', 'chegou'); j.matOk = true; if (!j.matChega || j.matChega > A.hoje()) j.matChega = A.hoje(); } A.salvar(); return { ok: true, mensagem: j.cli + (j.matOk ? ': pedra chegou.' : ': pedra chega em ' + A.fdb(p.dia) + '.') }; }
    if (p.op === 'cliente') { j.clienteAte = D.test(p.dia || '') && p.dia > A.hoje() ? p.dia : ''; A.logJob(j, 'cliente', '', j.clienteAte || 'liberou a obra'); A.salvar(); return { ok: true, mensagem: j.cli + (j.clienteAte ? ': o cliente libera em ' + A.fdb(j.clienteAte) + '.' : ': obra liberada pelo cliente.') }; }
    if (p.op === 'medidas') { hrMedicaoFeita(ids(j)); return { ok: true, mensagem: j.cli + ': medidas conferidas.' }; }
    if (p.op === 'urgente') { j.urgente = p.dia !== 'nao'; A.logJob(j, 'urgente', !j.urgente, j.urgente); A.salvar(); return { ok: true, mensagem: j.cli + (j.urgente ? ': marcada como urgente.' : ': urgência retirada.') }; }
    return { ok: false, mensagem: 'pedido desconhecido.' };
  }
  window.hrAgPro = { retrato: retrato, pedido: pedido, aplicarDia: function (j, d) { aplicarDia(j, d); }, desenha: desenha, simular: simular, filaOrd: filaOrd, naFrente: naFrente, encaixe: encaixe, tarefas: tarefas, fech: fech };

  function iniciar(n) {
    if (!window.__hrAg || typeof window.renderAg !== 'function' || !window.renderAg.__hrAuto) { if (n < 40) setTimeout(function () { iniciar(n + 1); }, 150); return; }
    A = window.__hrAg; vigiaEditar(); setTimeout(vigiaEditar, 2500); var orig = window.renderAg;
    window.renderAg = function () { var r = orig.apply(this, arguments); desenha(); return r; }; window.renderAg.__hrAuto = true;
    desenha();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { iniciar(0); }); else iniciar(0);
})();
