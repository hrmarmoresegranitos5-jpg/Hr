// app-bot-integracao.js — ponte completa entre o app e o Worker do atendente (v1)
// Carregar DEPOIS de app-core.js, app-secretaria.js, app-botpedidos.js e app-bot-qr.js.
//
// O que faz (tudo com o app aberto e visível, usando a mesma URL/chave do painel "hr_bot_cfg"):
//   1. CAPACIDADES  POST /bot/capacidades   declara as ações que o agente do WhatsApp pode pedir ao app
//   2. COMANDOS     GET  /bot/comandos      busca ações aprovadas por você, executa e devolve o resultado
//                   POST /bot/comandos/resultado
//   3. ORÇAMENTOS   POST /bot/orcamentos/sync  mantém o Worker com a lista de orçamentos pendentes/com saldo,
//                   para o QR do sinal e as respostas do bot funcionarem MESMO com o app fechado
//   4. ERROS        POST /bot/erros         relata erros de JavaScript do app (você é avisado no WhatsApp)
(function () {
  'use strict';
  if (window.__botIntegracaoOk) return;
  window.__botIntegracaoOk = true;

  var CMD_MS = 10000;          // busca de comandos
  var SYNC_MS = 45000;         // confere se a lista de orçamentos mudou
  var CAP_MS = 6 * 3600000;    // redeclara as capacidades
  var busyCmd = false, busySync = false;
  var feitos = {};             // comandos já tratados nesta sessão
  var ultimoSync = '';
  var ultimaCap = 0, ultimoForce = Date.now();

  // ───────── utilidades ─────────
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function pronto() { try { return !!(base() && _getBotCfg().key); } catch (e) { return false; } }
  function r2(n) { return Math.round(((+n || 0) + 1e-9) * 100) / 100; }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function hoje() { try { return td(); } catch (e) { return new Date().toISOString().slice(0, 10); } }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = _botHeaders();
    return fetch(base() + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j._http = r.status; return j; });
    });
  }

  function statusDe(q) { return q.status === 'aprovado' ? 'aceito' : (q.status || 'pendente'); }
  function totalDe(q) {
    try { if (q.formaPag === 'misto' && typeof _mistoCalc === 'function') return r2(_mistoCalc(q).total); } catch (e) {}
    try { return r2(_orcTotalDe(q)); } catch (e) {} // o mesmo total de Pagamento e entrega
    return r2(q.vista);
  }
  function orcs() { try { return DB.q || []; } catch (e) { return []; } }
  function porId(id) { return orcs().filter(function (x) { return String(x.id) === String(id); })[0] || null; }

  // orçamentos que ainda movimentam dinheiro: pendentes, ou aceitos com saldo a receber
  function ativos() {
    return orcs().filter(function (q) {
      var st = statusDe(q);
      if (st === 'concluido' || st === 'perdido') return false;
      var total = totalDe(q);
      if (!(total > 0)) return false;
      return st === 'pendente' || r2(total - (q._valorRecebido || 0)) > 0.01;
    });
  }

  // acha UM orçamento por id ou por nome; devolve { q } ou { erro, candidatos? }
  function localizar(p) {
    if (p.qId) { var q = porId(p.qId); return q ? { q: q } : { erro: 'esse orçamento não existe mais no aplicativo.' }; }
    var busca = norm(p.cliente).split(' ').filter(Boolean);
    if (!busca.length) return { erro: 'informe o nome do cliente ou o id do orçamento.' };
    var lista = ativos().filter(function (q) {
      var tk = norm(q.cli).split(' ');
      return busca.every(function (b) { return tk.some(function (t) { return casaTok(b, t); }); });
    }).sort(function (a, b) { return (+b.id || 0) - (+a.id || 0); });
    if (!lista.length) return { erro: 'não achei orçamento em aberto de "' + p.cliente + '".' };
    if (lista.length > 1 && +p.valor > 0) { // v9: o valor do comprovante escolhe o orçamento certo
      var v = +p.valor, perto = lista.filter(function (x) { return Math.abs(totalDe(x) - v) <= Math.max(2, v * 0.02); });
      if (perto.length === 1) return { q: perto[0] };
    }
    if (lista.length > 1 && +p.valor > 0) { // v10: o valor pode ser de outro jeito de pagar (à vista × total) → olha todos os totais do orçamento
      var v2 = +p.valor, tots = function (x) { return [x.vista, x.total, x.valorTotal, x.prazo, x.cartao].map(function (n) { return +n || 0; }).filter(function (n) { return n > 0; }); };
      var perto2 = lista.filter(function (x) { return tots(x).some(function (t) { return Math.abs(t - v2) <= Math.max(2, v2 * 0.02); }); });
      if (perto2.length === 1) return { q: perto2[0] };
    }
    if (lista.length > 1 && p._recente) return { q: lista[0] }; // v10: aceitar sem id → o orçamento MAIS RECENTE do cliente (regra do Sr. Hangel: "o último feito")
    if (lista.length > 1) {
      return { erro: 'há mais de um orçamento de "' + p.cliente + '": ' + lista.slice(0, 3).map(function (x) { return x.cli + ' R$ ' + fm(totalDe(x)) + ' (id ' + x.id + ')'; }).join('; ') + '. Peça de novo com o id.' };
    }
    return { q: lista[0] };
  }

  // ───────── 1. capacidades ─────────
  var ACOES = [
    { acao: 'aceitar_orcamento', nome: 'Aceitar orçamento', descricao: 'Marca o orçamento do cliente como Aceito e manda para a Agenda (sem lançar valor nas Finanças).', parametros: { cliente: 'nome do cliente', qId: 'id do orçamento (opcional, use se houver mais de um)', valor: 'valor pago ou do orçamento (opcional; escolhe o orçamento certo quando o cliente tem vários)' }, confirmar: true },
    { acao: 'marcar_perdido', nome: 'Marcar orçamento como perdido', descricao: 'Marca como Perdido o orçamento pendente do cliente (cliente desistiu).', parametros: { cliente: 'nome do cliente', qId: 'id do orçamento (opcional)' }, confirmar: true },
    { acao: 'criar_nota', nome: 'Criar nota', descricao: 'Cria uma anotação em Notas do aplicativo (lembrete, medida, recado).', parametros: { texto: 'o que anotar', cliente: 'nome do cliente (opcional)', tipo: 'geral, medidas ou visita (opcional)' }, confirmar: false },
    { acao: 'agenda_etapa', nome: 'Mudar etapa na agenda', descricao: 'Muda a etapa de um serviço da Agenda: producao, pronto, entregue ou instalado (o pagamento continua sendo lançado pelo Sr. Hangel).', parametros: { cliente: 'nome do cliente', etapa: 'producao, pronto, entregue ou instalado' }, confirmar: true },
    { acao: 'agenda_data', nome: 'Mudar data de entrega na agenda', descricao: 'Muda a data prevista de entrega de um serviço da Agenda.', parametros: { cliente: 'nome do cliente', entrega: 'AAAA-MM-DD' }, confirmar: true },
    { acao: 'marcar_boleto_pago', nome: 'Marcar boleto como pago', descricao: 'Marca um boleto (a pagar ou a receber) como pago e lança em Finanças, como o botão do app.', parametros: { id: 'id do boleto (dos dados)', descricao: 'parte da descrição ou fornecedor, se não tiver o id', valorPago: 'valor pago, se diferente (juros/multa)', data: 'AAAA-MM-DD (opcional)' }, confirmar: true },
    { acao: 'estoque_entrada', nome: 'Entrada no estoque', descricao: 'Soma m² de uma chapa no estoque (compra que chegou).', parametros: { material: 'nome da pedra', acabamento: 'polido, escovado... (opcional)', m2: 'metros quadrados', custoM2: 'custo por m² (opcional)' }, confirmar: true },
    { acao: 'estoque_baixa', nome: 'Baixa no estoque', descricao: 'Tira m² de uma chapa do estoque (uso, quebra, venda avulsa).', parametros: { material: 'nome da pedra', m2: 'metros quadrados' }, confirmar: true },
    { acao: 'cp_pagamento', nome: 'Pagamento da Compra Programada', descricao: 'Registra um pagamento de parcela na Compra Programada HR de um cliente (como o botão do app; lança em Finanças).', parametros: { cliente: 'nome do cliente ou número do contrato (CP-...)', valor: 'valor pago em reais', forma: 'pix, dinheiro, cartão... (opcional)', data: 'AAAA-MM-DD (opcional)' }, confirmar: true },
    { acao: 'cadastrar_cuba', nome: 'Cadastrar cuba/produto no catálogo', descricao: 'Cadastra uma cuba de cozinha, lavatório ou acessório no catálogo (fotos, preço de custo, margem e preço de venda), lido de prints mandados no WhatsApp.', parametros: { nm: 'nome', cat: 'coz|lav|ac', custo: 'preço de custo', margem: '%', pr: 'preço de venda', fotos: 'links das fotos' }, confirmar: true },
    { acao: 'cronograma', nome: 'Cronograma', descricao: 'Uso interno da Helena: use a ferramenta cronograma, nunca esta ação.', parametros: { op: '', id: '', dia: '', de: '', itens: '' }, confirmar: true },
    { acao: 'atualizar_bot', nome: 'Atualizar dados do bot', descricao: 'Reenvia agora ao Worker a lista de orçamentos em aberto e o A Receber.', confirmar: false }
  ];

  function declarar(forcar) {
    if (!pronto()) return Promise.resolve();
    if (!forcar && Date.now() - ultimaCap < CAP_MS) return Promise.resolve();
    ultimaCap = Date.now();
    return api('/bot/capacidades', { method: 'POST', body: JSON.stringify({ secoes: [], acoes: ACOES }) }).catch(function () { ultimaCap = 0; });
  }

  // ───────── 2. comandos ─────────
  function exAceitar(p) {
    var l = localizar(Object.assign({}, p, { _recente: true })); if (!l.q) return { ok: false, mensagem: l.erro };
    var q = l.q, st = statusDe(q);
    if (st === 'aceito') return { ok: true, mensagem: 'Orçamento de ' + q.cli + ' já estava aceito.' };
    if (st !== 'pendente') return { ok: false, mensagem: 'o orçamento de ' + q.cli + ' está como "' + st + '" e não pode ser aceito.' };
    q._aceitoConfirmado = true; q._aceitoValor = q._aceitoValor || 0; q._aceitoForma = q._aceitoForma || 'A combinar'; q._aceitoData = hoje();
    _aplicarStatusOrc(q, 'aceito');
    var msg;
    if ((DB.j || []).some(function (j) { return j.qId === q.id; })) msg = 'Já estava na agenda.';
    else {
      var ok = false;
      try { ok = _agendarAposAceite(q); } catch (e) { console.warn('[bot-int] agenda:', e); }
      if (ok) msg = 'Enviado para a agenda.';
      else { try { pendQ = q; salvarAgenda(); } catch (e) { console.warn('[bot-int] salvarAgenda:', e); } msg = 'Falta confirmar a entrega na tela da agenda do aplicativo.'; }
    }
    return { ok: true, mensagem: 'Orçamento de ' + q.cli + ' aceito. ' + msg };
  }

  function exPerdido(p) {
    var l = localizar(p); if (!l.q) return { ok: false, mensagem: l.erro };
    var q = l.q, st = statusDe(q);
    if (st === 'perdido') return { ok: true, mensagem: 'Orçamento de ' + q.cli + ' já estava como perdido.' };
    if (st !== 'pendente') return { ok: false, mensagem: 'só dá para marcar como perdido um orçamento pendente; o de ' + q.cli + ' está "' + st + '".' };
    _aplicarStatusOrc(q, 'perdido');
    return { ok: true, mensagem: 'Orçamento de ' + q.cli + ' marcado como perdido.' };
  }

  function exNota(p) {
    var texto = String(p.texto || '').trim(); if (!texto) return { ok: false, mensagem: 'falta o texto da nota.' };
    if (!Array.isArray(DB.n)) DB.n = [];
    var tipo = ['geral', 'medidas', 'visita'].indexOf(p.tipo) >= 0 ? p.tipo : 'geral';
    DB.n.unshift({ id: Date.now(), cliente: String(p.cliente || '').trim(), texto: texto.slice(0, 2000), tipo: tipo, origem: 'bot' });
    DB.sv(); try { if (typeof renderNotas === 'function') renderNotas(); } catch (e) {}
    return { ok: true, mensagem: 'Nota criada' + (p.cliente ? ' para ' + p.cliente : '') + '.' };
  }
  // v9: "Osmailton" acha "Osmailtom" (uma letra trocada, nomes escritos diferente)
  function casaTok(b, t) {
    if (t === b || t.indexOf(b) === 0) return true;
    if (b.length < 4 || Math.abs(b.length - t.length) > 1) return false;
    var i = 0, j = 0, dif = 0;
    while (i < b.length && j < t.length) { if (b[i] === t[j]) { i++; j++; continue; } if (++dif > 1) return false; if (b.length > t.length) i++; else if (t.length > b.length) j++; else { i++; j++; } }
    return dif + (b.length - i) + (t.length - j) <= 1;
  }
  function acharJob(nome) {
    var busca = norm(nome).split(' ').filter(Boolean); if (!busca.length) return { erro: 'informe o nome do cliente.' };
    var l = (DB.j || []).filter(function (j) { var tk = norm(j.cli).split(' '); return busca.every(function (b) { return tk.some(function (t) { return casaTok(b, t); }); }); });
    var abertos = l.filter(function (j) { try { _migrateJobStage(j); } catch (e) {} return !j.done; });
    var lista = (abertos.length ? abertos : l).sort(function (a, b) { return (+b.id || 0) - (+a.id || 0); });
    if (!lista.length) return { erro: 'não achei serviço de "' + nome + '" na agenda.' };
    if (abertos.length > 1) return { erro: 'há ' + abertos.length + ' serviços em aberto de "' + nome + '" na agenda: ' + abertos.slice(0, 3).map(function (j) { return (j.desc || j.cat || 'serviço') + ' (entrega ' + (j.end || '?') + ')'; }).join('; ') + '.' };
    return { j: lista[0] };
  }
  function exEtapa(p) {
    var r = acharJob(p.cliente);
    if (!r.j && /^(producao|produção)$/i.test(String(p.etapa || ''))) { // v9: ainda não está na agenda: aceita o orçamento (vai para a agenda)
      var ac = exAceitar(p); if (ac.ok) return ac;
    }
    if (!r.j) return { ok: false, mensagem: r.erro };
    var j = r.j, et = String(p.etapa || '').toLowerCase();
    if (JOB_STAGES.indexOf(et) < 0) return { ok: false, mensagem: 'etapa inválida (use producao, pronto, entregue ou instalado).' };
    if (et === 'instalado' && !j.instala) et = 'entregue';
    j.stage = et; _syncJobDone(j); DB.sv();
    try { renderAg(); updUrgDot(); } catch (e) {}
    return { ok: true, mensagem: (j.cli || 'Serviço') + ': etapa agora é ' + (typeof JOB_STAGE_LABEL !== 'undefined' && JOB_STAGE_LABEL[et] || et) + '.' };
  }
  function exData(p) {
    var r = acharJob(p.cliente); if (!r.j) return { ok: false, mensagem: r.erro };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.entrega || ''))) return { ok: false, mensagem: 'data inválida (use AAAA-MM-DD).' };
    var j = r.j, antes = j.end; if (window.hrAgPro && antes) hrAgPro.aplicarDia(j, p.entrega); else { j.end = p.entrega; if (j.start && j.start > j.end) j.start = j.end; } DB.sv();
    try { renderAg(); updUrgDot(); } catch (e) {}
    return { ok: true, mensagem: (j.cli || 'Serviço') + ': entrega mudou de ' + (antes || '—') + ' para ' + p.entrega + '.' };
  }

  function exBoleto(p) {
    var lista = (DB.b || []).filter(function (b) { return b && b.status !== 'pago' && b.status !== 'cancelado'; });
    var b = p.id != null && p.id !== '' ? lista.find(function (x) { return String(x.id) === String(p.id); }) : null;
    if (!b && p.descricao) {
      var bus = norm(p.descricao).split(' ').filter(Boolean);
      var ach = lista.filter(function (x) { var t = norm((x.desc || '') + ' ' + (x.cli || '')); return bus.every(function (w) { return t.indexOf(w) >= 0; }); });
      if (ach.length > 1) return { ok: false, mensagem: 'há ' + ach.length + ' boletos em aberto com "' + p.descricao + '": ' + ach.slice(0, 3).map(function (x) { return (x.desc || x.cli) + ' R$ ' + fm(x.valor) + ' venc. ' + x.venc + ' (id ' + x.id + ')'; }).join('; ') + '.' };
      b = ach[0];
    }
    if (!b) return { ok: false, mensagem: 'não achei esse boleto em aberto.' };
    if (typeof bMarcarPago !== 'function') return { ok: false, mensagem: 'o módulo de boletos não está carregado.' };
    bMarcarPago(b.id, { silent: true, valorPago: +p.valorPago || 0, dtPag: /^\d{4}-\d{2}-\d{2}$/.test(String(p.data || '')) ? p.data : undefined });
    try { if (typeof _bRerender === 'function') _bRerender(); if (typeof bUpdDot === 'function') bUpdDot(); } catch (e) {}
    return { ok: true, mensagem: 'Boleto ' + (b.desc || b.cli || '') + ' (R$ ' + fm(+p.valorPago || b.valor) + ') marcado como pago e lançado em Finanças.' };
  }
  function exBoletoNovo(p) { // v362: cobrança que chegou no Gmail → conta a pagar
    var valor = +p.valor || 0; if (!(valor > 0)) return { ok: false, mensagem: 'boleto sem valor.' };
    var venc = /^\d{4}-\d{2}-\d{2}$/.test(String(p.venc || '')) ? p.venc : '';
    var linha = String(p.linhaDig || '').replace(/\D/g, '');
    if (!DB.b) DB.b = [];
    var ja = DB.b.find(function (x) { if (!x || x.status === 'cancelado') return false; var l = String(x.linhaDig || '').replace(/\D/g, ''); if (linha && l && l === linha) return true; return Math.abs((+x.valor || 0) - valor) < 0.01 && String(x.venc || '') === venc && norm(x.cli || '') === norm(p.cli || ''); });
    if (ja && linha && !String(ja.linhaDig || '').replace(/\D/g, '')) { ja.linhaDig = linha; DB.sv(); try { if (typeof _bRerender === 'function') _bRerender(); } catch (e) {} return { ok: true, mensagem: 'Código de barras salvo no boleto de ' + (ja.cli || ja.desc || '') + ' (R$ ' + fm(ja.valor) + ').' }; } // v417d: PDF do boleto encaminhado à Helena
    if (ja) return { ok: true, mensagem: 'Esse boleto de ' + (ja.cli || ja.desc || '') + ' (R$ ' + fm(valor) + ') já estava cadastrado.' };
    var cli = String(p.cli || 'Fornecedor').slice(0, 60);
    var hoje = typeof td === 'function' ? td() : new Date().toISOString().slice(0, 10);
    var obj = { id: Date.now() + Math.random(), tipo: 'pagar', cat: (typeof bGuessCategoria === 'function' ? bGuessCategoria(cli) : '') || 'outros', cli: cli, titular: '', desc: String(p.desc || cli).slice(0, 80), valor: valor, venc: venc, parc: '', fpag: 'pix', status: 'pendente', obs: 'Veio do Gmail (bot)', dtCriado: hoje };
    if (linha) obj.linhaDig = linha;
    DB.b.unshift(obj); DB.sv();
    try { if (typeof _bRerender === 'function') _bRerender(); if (typeof bUpdDot === 'function') bUpdDot(); } catch (e) {}
    return { ok: true, mensagem: 'Boleto cadastrado: ' + cli + ' R$ ' + fm(valor) + (venc ? ' · vence ' + venc.split('-').reverse().join('/') : '') + '.' };
  }
  function exEstoque(p, sinal) {
    if (typeof estAdicionar !== 'function') return { ok: false, mensagem: 'o módulo de estoque não está carregado.' };
    var m2 = Math.abs(parseFloat(String(p.m2 || '').replace(',', '.'))); if (!(m2 > 0) || !p.material) return { ok: false, mensagem: 'informe a pedra e os m².' };
    if (sinal > 0) {
      var it = estAdicionar({ material: String(p.material), acabamento: String(p.acabamento || ''), m2: m2, custoUnit: parseFloat(String(p.custoM2 || '').replace(',', '.')) || 0, origem: 'bot (WhatsApp)' });
      return { ok: true, mensagem: 'Entrada de ' + m2 + ' m² de ' + it.material + '. Disponível agora: ' + (+it.m2Disponivel).toFixed(2) + ' m².' };
    }
    var item = estBuscar(String(p.material)); if (!item) return { ok: false, mensagem: 'não achei "' + p.material + '" no estoque.' };
    estConsumir(item.material, m2);
    return { ok: true, mensagem: 'Baixa de ' + m2 + ' m² de ' + item.material + '. Disponível agora: ' + (+item.m2Disponivel).toFixed(2) + ' m².' };
  }

  // revisão dos boletos pelo WhatsApp: baixa sem lançar em Finanças (pagamentos antigos), como a conferência do app
  function exBoletosRevisao(p) {
    var hoje = (typeof td === 'function') ? td() : new Date().toISOString().slice(0, 10), nP = 0, nC = 0;
    var mapa = {}; (DB.b || []).forEach(function (b) { if (b && b.id != null) mapa[String(b.id)] = b; });
    var obs = function (b, t) { b.obs = (b.obs ? b.obs + ' · ' : '') + t; };
    (p.pagos || []).forEach(function (id) { var b = mapa[String(id)]; if (!b || b.status === 'pago' || b.status === 'cancelado') return; b.status = 'pago'; b.dtPag = (b.venc && b.venc <= hoje) ? b.venc : hoje; b.baixaRevisao = hoje; obs(b, 'Baixa na revisão pelo WhatsApp (' + hoje + ')'); nP++; });
    (p.cancelar || []).forEach(function (id) { var b = mapa[String(id)]; if (!b || b.status === 'cancelado') return; b.status = 'cancelado'; obs(b, 'Apagado na revisão pelo WhatsApp (duplicado)'); nC++; });
    DB.sv(); try { if (typeof _bRerender === 'function') _bRerender(); if (typeof bUpdDot === 'function') bUpdDot(); } catch (e) {}
    return { ok: true, mensagem: nP + ' boleto(s) com baixa' + (nC ? ' e ' + nC + ' apagado(s)' : '') + '. Nada foi lançado em Finanças.' };
  }

  function exCompraProg(p) { // v91
    var cp = (typeof HRdb !== 'undefined' && HRdb.compraProgramada) || null;
    if (!cp) return { ok: false, mensagem: 'A Compra Programada não está carregada neste aparelho.' };
    var q = String(p.cliente || '').toLowerCase().trim(), v = parseFloat(String(p.valor || '').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    if (!q || !(v > 0)) return { ok: false, mensagem: 'Faltou o cliente ou o valor.' };
    var l = cp.listarComResumo().filter(function (r) { var c = r.compra; return c.situacao !== 'cancelado' && (String(c.numero || '').toLowerCase() === q || String(c.clienteNome || '').toLowerCase().indexOf(q) >= 0); });
    if (!l.length) return { ok: false, mensagem: 'Não achei Compra Programada de "' + p.cliente + '".' };
    if (l.length > 1) return { ok: false, mensagem: 'Achei ' + l.length + ' contratos: ' + l.map(function (r) { return r.compra.numero + ' (' + r.compra.clienteNome + ')'; }).join(', ') + '. Diga o número.' };
    try {
      cp.registrarPagamento(l[0].compra.id, v, { forma: p.forma || '', data: /^\d{4}-\d{2}-\d{2}$/.test(p.data || '') ? p.data : undefined, obs: 'Registrado pelo bot' });
      var r = cp.resumo(cp.db.compras.buscar(l[0].compra.id));
      try { if (typeof enviarSnapshot === 'function') enviarSnapshot(true); } catch (e) {}
      return { ok: true, mensagem: 'Pagamento de R$ ' + v.toFixed(2).replace('.', ',') + ' registrado em ' + l[0].compra.numero + ' (' + l[0].compra.clienteNome + '). Pago: ' + Math.round(r.percentual) + '%.' };
    } catch (e) { return { ok: false, mensagem: e.message }; }
  }

  // v7: cadastro de cuba vindo do WhatsApp (o bot leu os prints): baixa as fotos (900 px, JPEG) e salva no catálogo
  function fotoDataUrl(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('foto ' + r.status); return r.blob(); }).then(function (b) {
      return new Promise(function (ok, er) {
        var u = URL.createObjectURL(b), img = new Image();
        img.onload = function () { var sc = Math.min(1, 900 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.8)); };
        img.onerror = function () { URL.revokeObjectURL(u); er(new Error('foto inválida')); };
        img.src = u;
      });
    });
  }
  function exCadastrarCuba(p) {
    if (typeof CFG === 'undefined' || !CFG) return Promise.resolve({ ok: false, mensagem: 'Configuração do app não carregou.' });
    var cat = ['coz', 'lav', 'ac'].indexOf(p.cat) >= 0 ? p.cat : 'coz';
    var lista = cat === 'coz' ? CFG.coz : cat === 'lav' ? CFG.lav : (CFG.ac || (CFG.ac = []));
    var nm = String(p.nm || '').trim(); if (!nm) return Promise.resolve({ ok: false, mensagem: 'Faltou o nome.' });
    var ja = lista.find(function (c) { return c && String(c.nm || '').toLowerCase() === nm.toLowerCase(); });
    var fotos = (p.fotos || []).slice(0, 6);
    return fotos.reduce(function (seq, u) { return seq.then(function (arr) { return fotoDataUrl(u).then(function (d) { arr.push(d); return arr; }).catch(function () { return arr; }); }); }, Promise.resolve([])).then(function (imgs) {
      var prod = { id: (ja && ja.id) || ('bot_' + Date.now()), nm: nm, titulo: p.titulo || nm, desc: p.desc || '', dim: p.dim || '', pr: Math.round(+p.pr || 0), photo: imgs[0] || (ja && ja.photo) || '', fotos: imgs.length ? imgs : ((ja && ja.fotos) || []), _manual_custo: +p.custo || 0, _manual_margem: +p.margem || 0, _origem: 'whatsapp' };
      if (cat === 'ac') prod.marca = p.brand || ''; else { prod.brand = p.brand || ''; prod.custo = +p.custo || 0; prod.pr_orig = 0; prod.inst = +p.inst || (cat === 'coz' ? 110 : 220); prod.instCli = +p.instCli || (cat === 'coz' ? 160 : 280); }
      if (p.features && p.features.length) prod.features = p.features;
      if (p.mlLink || p.mlId) { prod._ml_url = p.mlLink || (ja && ja._ml_url) || ''; if (/^MLB\d+$/i.test(p.mlId || '')) prod._ml_id = String(p.mlId).toUpperCase(); if (+p.custo > 0) prod._ml_preco_custo = +p.custo; if (p.margem != null) prod._ml_margem = +p.margem; } // v563: fica ligado ao anúncio (preço, estoque e fotos sozinhos)
      if (cat === 'lav' && p.tipo) prod.tipo = p.tipo;
      if (ja) Object.assign(ja, prod); else lista.push(prod);
      try { if (typeof svCFG === 'function') svCFG(); } catch (e) {}
      try { if (typeof buildCubaList === 'function') buildCubaList(); if (typeof buildAcList === 'function') buildAcList(); } catch (e) {}
      return { ok: true, mensagem: (ja ? 'Atualizado' : 'Cadastrado') + ' em ' + (cat === 'coz' ? 'Cubas de cozinha' : cat === 'lav' ? 'Lavatórios' : 'Acessórios') + ': ' + nm + ' · venda R$ ' + prod.pr + ' · ' + imgs.length + ' foto(s).' };
    });
  }

  function exAtualizar() {
    return sincronizar(true).then(function () {
      try { if (typeof sincBot === 'function') sincBot(true); } catch (e) {}
      return { ok: true, mensagem: 'Lista de orçamentos reenviada ao Worker.' };
    });
  }

  function executar(c) {
    var p = c.parametros || {};
    try {
      if (c.acao === 'aceitar_orcamento') return Promise.resolve(exAceitar(p));
      if (c.acao === 'marcar_perdido') return Promise.resolve(exPerdido(p));
      if (c.acao === 'criar_nota') return Promise.resolve(exNota(p));
      if (c.acao === 'agenda_etapa') return Promise.resolve(exEtapa(p));
      if (c.acao === 'cronograma') return Promise.resolve(window.hrAgPro ? hrAgPro.pedido(p) : { ok: false, mensagem: 'ação desconhecida neste aplicativo: cronograma' });
      if (c.acao === 'agenda_data') return Promise.resolve(exData(p));
      if (c.acao === 'boletos_revisao') return Promise.resolve(exBoletosRevisao(p));
      if (c.acao === 'cp_pagamento') return Promise.resolve(exCompraProg(p));
      if (c.acao === 'cadastrar_cuba') return exCadastrarCuba(p);
      if (c.acao === 'boleto_novo') return Promise.resolve(exBoletoNovo(p));
      if (c.acao === 'marcar_boleto_pago') return Promise.resolve(exBoleto(p));
      if (c.acao === 'estoque_entrada') return Promise.resolve(exEstoque(p, 1));
      if (c.acao === 'estoque_baixa') return Promise.resolve(exEstoque(p, -1));
      if (c.acao === 'atualizar_bot') return exAtualizar();
      return Promise.resolve({ ok: false, mensagem: 'ação desconhecida neste aplicativo: ' + c.acao });
    } catch (e) {
      console.error('[bot-int]', e);
      return Promise.resolve({ ok: false, mensagem: 'erro no aplicativo: ' + String((e && e.message) || e).slice(0, 120) });
    }
  }

  function cicloComandos() {
    if (busyCmd || document.hidden || !pronto()) return;
    busyCmd = true;
    api('/bot/comandos').then(function (j) {
      var lista = (j && j._http === 200 && Array.isArray(j.comandos)) ? j.comandos : [];
      return lista.reduce(function (seq, c) {
        return seq.then(function () {
          if (feitos[c.id]) return;
          feitos[c.id] = true;
          return executar(c).then(function (r) {
            return api('/bot/comandos/resultado', { method: 'POST', body: JSON.stringify({ id: c.id, ok: !!r.ok, mensagem: String(r.mensagem || '').slice(0, 280) }) }).catch(function () {});
          });
        });
      }, Promise.resolve());
    }).catch(function () {}).then(function () { busyCmd = false; });
  }

  // ───────── 3. sync de orçamentos ─────────
  function sincronizar(forcar) {
    if (busySync || !pronto()) return Promise.resolve();
    var itens;
    try {
      itens = ativos().map(function (q) { return { qId: String(q.id), cliente: String(q.cli || ''), tipo: String(q.tipo || 'Serviço'), total: totalDe(q) }; });
    } catch (e) { return Promise.resolve(); }
    var s = JSON.stringify(itens);
    if (!forcar && s === ultimoSync) return Promise.resolve();
    busySync = true;
    return api('/bot/orcamentos/sync', { method: 'POST', body: JSON.stringify({ itens: itens }) })
      .then(function (r) { if (r && r._http === 200) ultimoSync = s; })
      .catch(function () {})
      .then(function () { busySync = false; });
  }

  // ───────── 4. relato de erros ─────────
  var erros = {}, nErros = 0;
  function relatar(msg, src, line, stack) {
    try {
      if (!pronto() || nErros >= 8) return;
      msg = String(msg || '').slice(0, 300);
      var k = msg + '|' + src + '|' + line;
      if (!msg || erros[k]) return;
      erros[k] = true; nErros++;
      var tela = '';
      try { var ativa = document.querySelector('.page.on, .pg.on, .tab-content.on, section.on'); tela = ativa ? (ativa.id || '') : ''; } catch (e) {}
      api('/bot/erros', { method: 'POST', body: JSON.stringify({ msg: msg, src: String(src || ''), line: line || 0, stack: String(stack || '').slice(0, 600), tela: tela }) }).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener('error', function (ev) {
    if (!ev || !ev.message) return;
    relatar(ev.message, ev.filename, ev.lineno, ev.error && ev.error.stack);
  });
  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    // falha de rede ao procurar atualização do app (sem internet ou GitHub publicando): não é erro do app
    if (/ServiceWorker|Failed to fetch|NetworkError|Load failed|network error/i.test(String((r && r.message) || r || ''))) return;
    relatar('Promise rejeitada: ' + String((r && r.message) || r || ''), '', 0, r && r.stack);
  });

  // ───────── partida ─────────
  function tick() { declarar(false); cicloComandos(); }
  setInterval(tick, CMD_MS);
  setInterval(function () { if (!document.hidden) sincronizar(Date.now() - ultimoForce > 5 * 3600000 && (ultimoForce = Date.now(), true)); }, SYNC_MS);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { tick(); sincronizar(false); } });
  setTimeout(function () { declarar(true); sincronizar(true); cicloComandos(); }, 4000);

  window.botIntegracaoAgora = function () { declarar(true); sincronizar(true); cicloComandos(); };
})();
