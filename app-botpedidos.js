// app-botpedidos.js — Etapa 1: pedido do WhatsApp → orçamento no app → PDF → volta pro WhatsApp
// v15: o app aberto manda a Helena terminar as mensagens que o servidor cortou aos 30 s.
// v14: mais de uma pedra no mesmo orçamento; peça acrescentada troca o orçamento no mesmo número; o telefone do dono não vai mais para o cliente.
// v13: refaz o PDF de um orçamento que já existe (mesmo número) quando a Helena pede; o horário combinado sai no PDF.
// v12: o PDF mostra o valor à vista quando o dono pediu "à vista" e em todo pedido de cliente (é o valor que ele confirmou no WhatsApp).
// v11: com o app aberto em dois aparelhos, só um monta o pedido (o primeiro que está livre reserva).
// v10: o PDF da Helena é montado escondido: não abre a tela de PDF, devolve a tela do dono na hora, espera ele parar de mexer e nunca se mistura com um PDF que ele esteja fazendo.
// v7: peitoril pelo tipo anotado no atendimento (reto / pingadeira / pedra colada / portal) e desconto combinado no WhatsApp aplicado no PDF.
// Carregar DEPOIS de app-core.js e app-secretaria.js (usa _getBotCfg, _botHeaders, ambientes, calcular, gerarPDF).
(function () {
  var POLL_MS = 5000;       // consulta a fila a cada 5 s enquanto o app está aberto e visível
  var PDF_TIMEOUT_MS = 60000;
  var busy = false;
  var cotados = {};         // pedidos já cotados (valor enviado ao Worker) nesta sessão
  var tent = {};            // tentativas por falha de rede (3 e desiste)
  var feitos = {};          // ids já tratados nesta sessão (evita repetir se o Worker demorar a atualizar)

  // Acabamento do Worker → chave do SV_DEFS de cada tipo
  var ACB = {
    Soleira:  { sem: ['sol_sem', 0], '1_lado': ['sol1', 1], '2_lados': ['sol2', 2], '45': ['sol_45', 1] },
    Peitoril: { sem: ['peit_sem', 0], '1_lado': ['peit_acb1', 1], '2_lados': ['peit_acb2', 2] }
  };

  var APARELHO = (function () { try { var k = 'hr_aparelho_id', v = localStorage.getItem(k); if (!v) { v = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem(k, v); } return v; } catch (e) { return 'a' + Math.random().toString(36).slice(2, 12); } })();
  function base() { return String(_getBotCfg().url || '').replace(/\/+$/, ''); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = _botHeaders();
    return fetch(base() + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j._http = r.status; return j; });
    });
  }

  var RE_REDE = /failed to fetch|networkerror|network request failed|load failed|timeout|timed out|abort|demorou demais/i;
  function revisar(ped, motivo) {
    // Falha de rede não é erro de dados: o pedido continua na fila e o app tenta de novo (até 3 vezes)
    if (RE_REDE.test(String(motivo || ''))) { tent[ped.id] = (tent[ped.id] || 0) + 1; if (tent[ped.id] >= 3) feitos[ped.id] = true; }
    else feitos[ped.id] = true;
    return api('/bot/pedidos/status', { method: 'POST', body: JSON.stringify({ id: ped.id, status: 'revisar', motivo: motivo, aparelho: APARELHO }) }).catch(function () {});
  }

  // Cliente do WhatsApp sempre vai para o banco de clientes, sem perguntar (por telefone ou nome parecido)
  function salvarCliente(ped) {
    try {
      var nome = String(ped.nome || '').trim(), tel = ped.origem === 'dono' ? '' : String(ped.numero || '').replace(/^55/, ''); // pedido do dono vem com o número DELE
      if (!nome || typeof CLDB === 'undefined') return;
      var telN = tel.replace(/\D/g, ''), ja = null;
      if (telN) ja = CLDB.get().filter(function (c) { return String(c.tel || '').replace(/\D/g, '') === telN; })[0] || null;
      if (!ja && typeof _cliBuscar === 'function') { var r = _cliBuscar(nome, 80); if (r.length) ja = r[0].c; }
      if (ja) { if (tel && !ja.tel) CLDB.upd(ja.id, { tel: tel }); return; }
      CLDB.add({ nome: nome, tel: tel, cidade: '', end: '', obs: 'Cliente via WhatsApp (bot)' });
    } catch (e) { console.warn('[bot] salvar cliente:', e); }
  }

  // Pedra do pedido → pedra do catálogo (nome exato; senão uma única que contenha o texto)
  function acharPedra(nome) {
    var n = norm(nome), todas = (CFG && CFG.stones) || [];
    var ex = todas.filter(function (s) { return norm(s.nm) === n; });
    if (ex.length === 1) return ex[0];
    var parc = todas.filter(function (s) { return norm(s.nm).indexOf(n) > -1 || n.indexOf(norm(s.nm)) > -1; });
    return parc.length === 1 ? parc[0] : null;
  }

  // O formulário de Orçamento é global: guarda o que o dono estava digitando e devolve depois
  function guardarTela() {
    var campos = {};
    ['oCliente', 'oTel', 'oCidade', 'oEnd', 'oObs'].forEach(function (id) {
      var el = document.getElementById(id); campos[id] = el ? el.value : '';
    });
    // sobra de um pedido do bot (rascunho salvo quando o app foi fechado no meio): não é trabalho do dono
    // v10: o quadro do resultado do dono sai de cena inteiro (o pedido do bot é calculado numa cópia) e volta como estava
    var res = document.getElementById('resArea'), copia = null;
    if (res && res.parentNode) { copia = res.cloneNode(true); res.parentNode.replaceChild(copia, res); }
    var sobra = /Pedido via WhatsApp \(bot\)/.test(campos.oObs || '');
    return { amb: ambientes, campos: campos, pend: pendQ, edit: pendEditId, parcN: window._orcParcN || 0, sobra: sobra, forma: window._formaPagEscolhida, res: res, copia: copia, y: window.pageYOffset };
  }
  function novoSilencioso() { // o mesmo "Novo" do app, sem a pergunta de confirmação
    var oc = window.confirm; window.confirm = function () { return true; };
    try { novoOrcamento(); } catch (e) {} finally { window.confirm = oc; }
  }
  function restaurarTela(s) {
    if (s.copia && s.copia.parentNode) s.copia.parentNode.replaceChild(s.res, s.copia);
    window._formaPagEscolhida = s.forma;
    if (s.sobra) { novoSilencioso(); return; }
    ambientes = s.amb; pendQ = s.pend; pendEditId = s.edit; window._orcParcN = s.parcN || 0;
    Object.keys(s.campos).forEach(function (id) { var el = document.getElementById(id); if (el) el.value = s.campos[id]; });
    try { renderAmbientes(); } catch (e) {}
    var res = document.getElementById('resArea');
    if (res && !s.pend) res.style.display = 'none';
    try { if (Math.abs(window.pageYOffset - s.y) > 2) window.scrollTo(0, s.y); } catch (e) {}
  }

  // Um ambiente do app para cada item do pedido (pedido simples = 1 item)
  // v7: tipo do peitoril pelo detalhe anotado no WhatsApp (antes era sempre "reto", e o peitoril com pingadeira saía mais barato)
  // O Worker (v27) usa a mesma regra quando calcula com o app fechado.
  function tipoPeitoril(detalhe) {
    var t = norm(detalhe);
    if (/colad/.test(t)) return 'peit_col';
    if (/portal|madeira/.test(t)) return 'peit_portal';
    if (/pingadeira/.test(t)) return 'peit_ping';
    return 'peit_reto';
  }
  function ambienteDoItem(item, stone, t) {
    var tipo = item.ambiente;                      // 'Soleira' | 'Peitoril'
    var acb = (ACB[tipo] || {})[item.acabamento];
    if (!acb) throw new Error('Acabamento "' + item.acabamento + '" não existe para ' + tipo + '.');
    var sv = {};
    sv[acb[0]] = { lados: acb[1] };
    if (tipo === 'Peitoril') sv[tipoPeitoril(item.detalhe)] = { ml: 0, altCm: 6, q: 1, qty: 1 };
    return {
      id: t, tipo: tipo, selCuba: null, acState: {}, svState: sv, selMat: stone.id,
      pecas: item.pecas.map(function (p, i) { return { id: t + i + 1, desc: p.desc || '', w: p.comp_cm, h: p.larg_cm, q: p.qtd || 1 }; })
    };
  }

  // Pedido de CLIENTE (atendimento por IA): vem com interesse, cor e peças soltas. Completa o que falta e
  // anota o que foi presumido; esses avisos aparecem para o dono na hora de aprovar o orçamento.
  function normalizar(p) {
    if (p.refaz || p.origem === 'dono' || (p.ambiente && p.acabamento)) return p;
    var amb = /peitoril/i.test(p.interesse || '') ? 'Peitoril' : /soleira/i.test(p.interesse || '') ? 'Soleira' : '';
    var pecas = (p.pecas || []).map(function (x) {
      return { desc: x.tipo || amb, comp_cm: +x.comp_cm || 0, larg_cm: +x.larg_cm || 0, qtd: Math.max(1, +x.qtd || 1) };
    }).filter(function (x) { return x.comp_cm > 0 && x.larg_cm > 0; });
    var avisos = ['Calculado com preço à vista.'];
    if (!p.acabamento) avisos.unshift('Acabamento não informado pelo cliente: calculei sem acabamento.');
    if (p.instalacao === 'com') avisos.push('Cliente quer instalação: não incluída no cálculo.');
    return Object.assign({}, p, {
      ambiente: amb, pedra: String(p.cor || '').trim(), pecas: pecas, acabamento: p.acabamento || 'sem',
      pagamento: 'vista', prazo_modo: p.prazo_modo || 'manual', prazo_dias: p.prazo_dias || 1, _avisos: avisos
    });
  }

  function itensDe(ped) {
    var l = (ped.itens && ped.itens.length) ? ped.itens : [{ ambiente: ped.ambiente, pecas: ped.pecas, acabamento: ped.acabamento }];
    return l.map(function (it) { return it.detalhe || !ped.detalhe ? it : Object.assign({}, it, { detalhe: ped.detalhe }); });
  }
  function tipoPeitorilDoPedido(ped) {
    var it = itensDe(ped).filter(function (x) { return x.ambiente === 'Peitoril'; })[0];
    return it ? tipoPeitoril(it.detalhe) : '';
  }
  // v7: desconto combinado no WhatsApp (ped.desconto_pct) aplicado no orçamento, igual ao "Desconto à vista" da tela.
  // Antes o PDF saía sem o desconto e o Worker recusava (valor diferente do combinado com o cliente).
  function aplicarDesconto(ped, q) {
    var pct = +ped.desconto_pct || 0;
    if (!(pct > 0 && pct <= 60)) return;
    var base = q._vistaCalc || q.vista;
    var nv = Math.round(base * (1 - pct / 100) * 100) / 100;
    q.vista = nv; q.ent = Math.round(nv / 2 * 100) / 100;
    q.parc = Math.round(base * 1.15 * 100) / 100; q.p8 = Math.round(q.parc / 8 * 100) / 100;
    var dif = Math.round((base - nv) * 100) / 100;
    q.desconto = dif > 0 ? dif : 0; q.descontoPct = dif > 0 ? Math.round(dif / base * 10000) / 100 : 0;
    q.descontoMotivo = 'Combinado pelo WhatsApp'; q.descontoUser = (CFG.emp && CFG.emp.nome) ? CFG.emp.nome : '';
    try { DB.sv(); } catch (e) {}
  }

  // v10: o Consultor de Desconto abre um instante depois do cálculo: o do pedido do bot não pode cair na tela do dono (nem gastar IA)
  var doBot = null;
  window.addEventListener('load', function () {
    var orig = window._cliMostrarConsultor; if (typeof orig !== 'function') return;
    window._cliMostrarConsultor = function (q) { if (doBot && doBot.q === q && Date.now() - doBot.em < 15000) return; return orig.apply(this, arguments); };
  });
  function montarQ(ped, stone) {
    var t = Date.now();
    salvarCliente(ped);
    novoSilencioso(); // começa de um orçamento limpo (zera também urgência e ajustes do anterior)
    // v445: ordem fixa no PDF — Peitoris, Soleiras sem acabamento, Soleiras com acabamento (mesmo tipo fica junto)
    var ordem = function (it) { return it.ambiente === 'Peitoril' ? 0 : (it.acabamento === 'sem' || !it.acabamento) ? 1 : 2; };
    var novos = itensDe(ped).slice().sort(function (a, b) { return ordem(a) - ordem(b); }).map(function (it, i) {
      var st = it.pedra ? acharPedra(it.pedra) : stone; if (!st) throw new Error('Pedra "' + it.pedra + '" não encontrada (ou ambígua) no catálogo do app.');
      return ambienteDoItem(it, st, t + i * 100);
    });
    if (novos.some(function (a) { return a.selMat !== novos[0].selMat; })) novos.forEach(function (a) { var m = CFG.stones.find(function (x) { return x.id === a.selMat; }); a.pecas.forEach(function (p) { p.desc = m ? m.nm : p.desc; }); }); // pedras diferentes: cada peça diz a sua
    ambientes = novos;
    pendQ = null; pendEditId = null;
    document.getElementById('oCliente').value = ped.nome;
    document.getElementById('oTel').value = ped.origem === 'dono' ? '' : String(ped.numero || '').replace(/^55/, '');
    ['oCidade', 'oEnd'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
    var obs = document.getElementById('oObs'); if (obs) obs.value = 'Pedido via WhatsApp (bot).';
    renderAmbientes();
    calcular();                                    // cria o orçamento e preenche pendQ
    var q = pendQ;
    if (!q) throw new Error('O app não conseguiu calcular (confira as medidas e a pedra).');
    q.formaPag = ped.pagamento === 'parcelado' ? 'parcelado' : 'vista';
    window._formaPagEscolhida = q.formaPag;
    if (ped.pagamento !== 'parcelado' && (ped.mostrar_vista || ped.origem !== 'dono')) q.mostrarVista = true;
    if (ped.prazo_modo === 'manual') { q.prazoModo = 'manual'; q.prazoDias = ped.prazo_dias; }
    if (ped.substitui) { // peça acrescentada: o orçamento que já existe recebe o conteúdo novo, com o mesmo número
      var sb = ped.substitui, velho = (DB.q || []).find(function (x) { return x !== q && x.status === 'pendente' && (sb.id ? String(x.id) === String(sb.id) : String(x.origemBot) === String(sb.ped)); });
      if (velho) { var guarda = { id: velho.id, orcNum: velho.orcNum, date: velho.date, tel: velho.tel || q.tel, cidade: velho.cidade || q.cidade, end: velho.end || q.end }; Object.keys(velho).forEach(function (k) { delete velho[k]; }); Object.assign(velho, q, guarda); var ix = DB.q.indexOf(q); if (ix < 0) ix = DB.q.findIndex(function (x) { return x !== velho && String(x.id) === String(q.id); }); if (ix > -1) DB.q.splice(ix, 1); q = pendQ = velho; }
    }
    q.origemBot = ped.id; doBot = { q: q, em: Date.now() };
    try { DB.sv(); } catch (e) {}
    return q;
  }

  // Orçamento que já está no Histórico: reabre o mesmo (nada é recalculado nem duplicado)
  function reabrirQ(ped) {
    var a = ped.refaz, l = DB.q || [], q = (a.id && l.find(function (x) { return String(x.id) === String(a.id); })) || (a.ped && l.find(function (x) { return String(x.origemBot) === String(a.ped); })) || (a.orcNum && !a.id && l.find(function (x) { return x.orcNum === a.orcNum; }));
    if (!q) throw new Error('Não achei esse orçamento neste aparelho. Abra o app no aparelho em que ele foi feito.');
    if (!(q.prazoDias >= 0) || !q.prazoEntrega) throw new Error('Esse orçamento está sem prazo de entrega. Abra no Histórico e gere o PDF por lá.');
    if (q.prazoEntrega < td()) throw new Error('A entrega desse orçamento (' + fd(q.prazoEntrega) + ') já passou. Peça de novo com o prazo novo.');
    if (ped.mostrar_vista) q.mostrarVista = true;
    ambientes = []; pendEditId = null; pendQ = q;
    window._pdfPrazoData = { dias: q.prazoDias, base: q.prazoInicio || td(), dataEst: q.prazoEntrega, lastEnd: null, emProd: 0, hoje: td(), isUrgent: !!q.prazoUrgente, hora: q.prazoHora || '' };
    try { DB.sv(); } catch (e) {}
    return q;
  }

  function blobParaBase64(blob) {
    return new Promise(function (ok, erro) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = function () { erro(new Error('Falha ao ler o PDF.')); };
      r.readAsDataURL(blob);
    });
  }

  // gerarPDF() abre a tela de PDF; o gancho window._botPdfHook (patch em app-core.js) recebe o arquivo pronto
  // Prazo já combinado pelo WhatsApp: entrega o prazo pronto ao app-pdf-prazo.js (ele não abre o modal)
  function definirPrazo(ped, q) {
    var hoje = td(), dias = +ped.prazo_dias || 0;
    var dataEst = /^\d{4}-\d{2}-\d{2}$/.test(String(ped.entrega_prevista || '')) ? ped.entrega_prevista : (dias > 0 ? addD(hoje, dias) : '');
    if (!dataEst) return false;
    if (!(dias > 0)) dias = Math.max(1, Math.round((new Date(dataEst + 'T00:00:00') - new Date(hoje + 'T00:00:00')) / 86400000));
    var last = lastEnd();
    window._pdfPrazoData = { dias: dias, base: hoje, dataEst: dataEst, lastEnd: null,
      emProd: (DB.j || []).filter(function (j) { return !j.done; }).length, hoje: hoje, isUrgent: (window._urgPct || 0) > 0, hora: ped.hora_entrega || '' };
    if (ped.hora_entrega) q.prazoHora = ped.hora_entrega;
    q.prazoDias = dias; q.prazoInicio = hoje; q.prazoEntrega = dataEst; q.prazoModo = 'manual'; q.prazoUrgente = false;
    try { DB.sv(); } catch (e) {}
    return true;
  }

  // v10: o dono está mexendo no app? Espera uma pausa (o desenho do PDF ocupa o celular por alguns segundos)
  var ultToque = 0;
  ['pointerdown', 'touchstart', 'touchmove', 'keydown', 'input', 'wheel'].forEach(function (n) { document.addEventListener(n, function () { ultToque = Date.now(); }, { capture: true, passive: true }); });
  function ocupado() { return !!(document.getElementById('pdfOv') || window.__helEnviando || window._botPdfHook); } // PDF do próprio dono aberto ou saindo
  function digitando() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function esperarPausa() {
    var t0 = Date.now();
    return new Promise(function (ok) {
      (function ver() {
        var dt = Date.now() - t0;
        if (ocupado()) { if (dt > 90000) return ok(false); return setTimeout(ver, 700); } // fica para a próxima consulta da fila
        if ((Date.now() - ultToque > 3500 && !digitando()) || dt > 25000) return ok(true);
        setTimeout(ver, 500);
      })();
    });
  }
  function faixa(txt) { // aviso pequeno, que não atrapalha o toque
    var d = document.getElementById('botPdfFaixa');
    if (!txt) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('div'); d.id = 'botPdfFaixa'; d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(66px + env(safe-area-inset-top,0px));z-index:9000;pointer-events:none;background:rgba(20,24,23,.92);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:8px 14px;font-size:.74rem;font-weight:600;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;'; document.body.appendChild(d); }
    d.textContent = txt;
  }

  // Gera o PDF sem abrir a tela: gerarPDF() monta tudo na mesma hora e só o desenho fica para depois, então a tela de PDF
  // sai antes de aparecer e o formulário volta para o dono logo em seguida (devolver()).
  function gerarPdfDoBot(alvo, devolver) {
    return new Promise(function (ok, erro) {
      var fim = function () { clearTimeout(t); if (window._botPdfHook === gancho) window._botPdfHook = null; };
      var t = setTimeout(function () { fim(); erro(new Error('O PDF demorou demais para ficar pronto.')); }, PDF_TIMEOUT_MS);
      function gancho(blob, nome, q) {
        if (q !== alvo) { window._botPdfHook = gancho; return; } // é o PDF do dono que ficou pronto primeiro: não é este pedido
        fim();
        // se o dono abriu um PDF dele nesse meio tempo, os botões da tela dele não podem passar para este arquivo
        var bts = [].slice.call(document.querySelectorAll('#pdfBtnDown,#pdfBtnShare')), ids = bts.map(function (b) { return b.id; }), antes = window._ultimoPdf;
        bts.forEach(function (b) { b.removeAttribute('id'); });
        Promise.resolve().then(function () { // logo que o gerador termina, antes de qualquer outra coisa rodar
          bts.forEach(function (b, i) { b.id = ids[i]; });
          if (window._ultimoPdf && window._ultimoPdf.q === alvo) { window._ultimoPdfBot = window._ultimoPdf; window._ultimoPdf = antes; }
        });
        ok({ blob: blob, nome: nome, q: q });
      }
      window._botPdfHook = gancho;
      try { gerarPDF(); } catch (e) { fim(); devolver(); erro(e); return; }
      delete window._pdfPrazoData;
      var ov = document.getElementById('pdfOv'); if (ov) ov.remove();
      devolver();
    });
  }

  function avisarAceito(ped) {
    return api('/bot/pedidos/status', { method: 'POST', body: JSON.stringify({ id: ped.id, status: 'aceito', aparelho: APARELHO }) })
      .then(function (r) { return !r.ocupado && r._http < 500; }, function () { return false; }); // false = outro aparelho cuida, ou sem internet: fica para a próxima consulta
  }

  // Fase 'cotar': calcula só o VALOR (sem PDF, sem modal) e manda ao Worker, que pergunta o prazo ao dono no WhatsApp
  function cotar(ped) { return avisarAceito(ped).then(function (meu) { return meu ? cotarAgora(ped) : null; }); }
  function cotarAgora(ped) {
    var estado = guardarTela();
    var stone = acharPedra(ped.pedra);
    if (!stone) { restaurarTela(estado); return revisar(ped, 'Pedra "' + ped.pedra + '" não encontrada (ou ambígua) no catálogo do app.'); }
    var q, valor, agenda;
    try {
      q = montarQ(ped, stone);
      valor = ped.pagamento === 'parcelado' ? q.parc : q.vista;
      agenda = lastEnd();
    } catch (e) { restaurarTela(estado); return revisar(ped, e.message); }
    restaurarTela(estado);
    if (!(valor > 0)) return revisar(ped, 'O app calculou valor zero (confira as medidas e a pedra).');
    var corpo = { id: ped.id, valor: valor, avisos: ped._avisos || [], pagamento: ped.pagamento === 'parcelado' ? 'parcelado' : 'vista' };
    var tpe = tipoPeitorilDoPedido(ped); if (tpe) corpo.tipo_peitoril = tpe; // v7: o Worker sabe que o preço da pingadeira entrou
    // Custo, lucro e margem calculados pelo app: o Worker mostra ao dono e avisa quando a margem fica baixa
    var custo = +q._custoPainel || 0;
    if (custo > 0 && valor > 0) {
      corpo.custo = Math.round(custo * 100) / 100;
      corpo.lucro = Math.round((valor - custo) * 100) / 100;
      corpo.margem_pct = Math.round((valor - custo) / valor * 1000) / 10;
    }
    // Soleira e peitoril não entram na agenda de produção: não envia agenda_ate (o Worker não mostra "agenda ocupada")
    return api('/bot/pedidos/cotacao', { method: 'POST', body: JSON.stringify(corpo) }).then(function (res) {
      if (res && (res.ok || res._http === 404)) cotados[ped.id] = true;
      else console.warn('[bot] cotação falhou:', res);
    }).catch(function () {});
  }

  function processar(ped) {
    var libs = window._libsPdf ? window._libsPdf() : Promise.resolve();
    // reserva só na hora de montar: se o dono está usando este aparelho, o outro (parado) pega o pedido na frente
    return libs.then(esperarPausa).then(function (livre) { return livre ? avisarAceito(ped) : false; }, function () { return false; }).then(function (meu) { return meu ? montarEEnviar(ped) : null; });
  }
  function montarEEnviar(ped) {
    var estado = guardarTela(), devolvida = false;
    var devolver = function () { if (devolvida) return; devolvida = true; restaurarTela(estado); };
    var stone = ped.refaz ? null : acharPedra(ped.pedra), q;
    if (!ped.refaz && !stone) { devolver(); return revisar(ped, 'Pedra "' + ped.pedra + '" não encontrada (ou ambígua) no catálogo do app.'); }
    try {
      q = ped.refaz ? reabrirQ(ped) : montarQ(ped, stone);
      if (ped.origem !== 'dono') aplicarDesconto(ped, q); // v7
      if (!ped.refaz && (ped.fase === 'gerar' || ped.origem === 'dono')) definirPrazo(ped, q);
      if (!window._pdfPrazoData) throw new Error('Pedido sem prazo de entrega.'); // sem prazo o app abriria a pergunta na tela do dono
    } catch (e) { delete window._pdfPrazoData; devolver(); return revisar(ped, e.message); }
    faixa('Helena está montando o PDF de ' + String(ped.nome || 'um cliente').split(' ')[0]);
    return gerarPdfDoBot(q, devolver)
      .then(function (r) {
        return blobParaBase64(r.blob).then(function (b64) {
          var valor = ped.pagamento === 'parcelado' ? q.parc : q.vista;
          return api('/bot/pedidos/enviar', { method: 'POST', body: JSON.stringify({ id: ped.id, aparelho: APARELHO, pdf: b64, arquivo: r.nome, valor: valor, avisos: ped._avisos || [], resumo: ped.refaz ? undefined : { pedra: stone.nm, itens: itensDe(ped).map(function (it) { return { ambiente: it.ambiente, acabamento: it.acabamento, pecas: it.pecas }; }) } }) });
        });
      })
      .then(function (res) {
        if (res && (res.ok || res._http === 410)) { feitos[ped.id] = true; if (res.ok) _orcMarcarPdf(q); } // 410 = janela de 24 h (Worker já avisou o dono)
        else if (res && res._http && res._http !== 409) console.warn('[bot] envio falhou:', res);
      })
      .catch(function (e) { return revisar(ped, e.message || 'Falha ao gerar o PDF.'); })
      .then(function () { devolver(); faixa(''); });
  }

  // A conexão fica aberta até a Helena responder: assim o servidor não corta a resposta no meio
  var filaRodando = 0;
  function terminarFila() {
    if (filaRodando && Date.now() - filaRodando < 150000) return;
    filaRodando = Date.now();
    api('/bot/fila/rodar', { method: 'POST', body: '{}' }).catch(function () {}).then(function () { filaRodando = 0; });
  }
  function ciclo() {
    if (busy || document.hidden || !base()) return;
    busy = true;
    api('/bot/pedidos?f=1').then(function (r) {
      if (r.fila > 0) terminarFila();
      var todos = (r.pedidos || []).map(normalizar).filter(function (p) { return !feitos[p.id] && !(p.fase === 'cotar' && cotados[p.id]); });
      // Pedido sem cor/pedra ou sem peças válidas nunca era processado e expirava calado: agora o dono é avisado pelo Worker
      todos.filter(function (p) { return !p.refaz && (!p.pedra || !itensDe(p).every(function (it) { return it.pecas && it.pecas.length && ACB[it.ambiente]; })); })
        .forEach(function (p) {
          revisar(p, !p.pedra ? 'O cliente ainda não informou a cor da pedra.' : 'Faltam medidas válidas ou o tipo (soleira/peitoril) do pedido.');
        });
      var fila = todos.filter(function (p) {
        return p.refaz || p.pedra && itensDe(p).every(function (it) { return it.pecas && it.pecas.length && ACB[it.ambiente]; });
      });
      var seq = Promise.resolve();
      fila.forEach(function (p) { seq = seq.then(function () { return p.fase === 'cotar' ? cotar(p) : processar(p); }); });
      return seq;
    }).catch(function () {}).then(function () { busy = false; });
  }

  window.botPedidosIniciar = function () { if (!window._botPedTimer) { window._botPedTimer = setInterval(ciclo, POLL_MS); ciclo(); } };
  window.botPedidosParar = function () { clearInterval(window._botPedTimer); window._botPedTimer = null; };
  window.botPedidosAgora = ciclo;
  window.addEventListener('load', function () { setTimeout(window.botPedidosIniciar, 3000); });
})();
