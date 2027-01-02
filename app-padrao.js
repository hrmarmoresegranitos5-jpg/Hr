/* app-padrao.js: peças do Padrão HR no app (02/01/2027).
   · "Ir para" (Ctrl+K no notebook, "Procurar tela ou cliente" em Mais no celular) — kit/irpara
   · card de 1 linha em cada tela + Apresentação guiada (princípio 49) — kit/apresentacao. Sem voz: aqui é o sistema de trabalho.
   · aviso de sem internet; o teclado aberto esconde o menu (kit/loja). Número do resumo responde ao Enter.
   Trabalha por cima das telas, sem mexer em nenhum dado. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, balcao = function () { return document.documentElement.classList.contains('balcao'); };
  var dentro = function () { var a = $('#sApp'); return !!a && a.offsetHeight > 0 && !balcao() && !$('.hrq'); };
  var vai = function (n) { return function () { if (!$('#pg' + n + '.on')) (window.openApp || window.go)(n); }; };
  var ic = function (e) { var d = document.createElement('div'); d.textContent = e; return window.HRPinta && HRPinta.icone ? HRPinta.icone(({ 'Novo orçamento': 'nota', 'Lançar entrada': 'mais', 'Lançar despesa': 'menos', 'cliente': 'gente' })[e] || 'lista') : ''; };

  // ── Ir para ──
  function itens() {
    var l = [], vistos = {}, poe = function (x) { if (vistos[x.t]) return; vistos[x.t] = 1; l.push(x); };
    poe({ g: 'Fazer agora', t: 'Novo orçamento', p: 'criar calcular preço bancada pia', ic: ic('Novo orçamento'), f: vai(0) });
    poe({ g: 'Fazer agora', t: 'Lançar entrada', p: 'recebi dinheiro pagamento pix', ic: ic('Lançar entrada'), f: function () { window.openFin && openFin('in'); } });
    poe({ g: 'Fazer agora', t: 'Lançar despesa', p: 'gasto gastei saída pagar', ic: ic('Lançar despesa'), f: function () { window.openFin && openFin('out'); } });
    poe({ g: 'Telas', t: 'Início', p: 'resumo hoje', ic: ic(''), f: vai(12) });
    (window.hrMenuAreas ? hrMenuAreas() : []).forEach(function (a) {
      if (a.pg != null && a.k !== 'inicio') poe({ g: 'Telas', t: a.nm, p: a.k, ic: a.ic, f: vai(a.pg) });
      (a.itens || []).forEach(function (x) { if (/menu antigo|Procurar tela/.test(x[1])) return; try { if (x[4] && x[4].length === 0 && !x[4]()) return; } catch (e) { return; } poe({ g: 'Telas', t: x[1], p: a.nm + ' ' + x[2], ic: x[0], f: x[3] }); });
    });
    var nomes = {}; try { [].concat(DB.q || [], DB.j || []).forEach(function (q) { var n = String(q.cli || '').trim(); if (n.length > 1) nomes[n.toLowerCase()] = n; }); } catch (e) {}
    Object.keys(nomes).sort().forEach(function (k) { poe({ g: 'Clientes', t: nomes[k], p: 'cliente', ic: ic('cliente'), f: function () { if (window.CP && CP.abrir) CP.abrir(nomes[k]); else vai(40)(); } }); });
    return l;
  }
  window.hrIrPara = function () { if (window.HRIrPara && dentro()) HRIrPara.abrir({ itens: itens() }); };
  if (window.HRIrPara) HRIrPara.liga(itens, { pode: dentro });

  // ── cards de ajuda: uma linha por tela ──
  var C = {
    12: { onde: '#hrInicio>.hi-c:nth-of-type(2)', t: 'Seu dia em uma tela', l: ['A curva mostra quanto sobra nos próximos dias, somando o que entra e tirando o que vence.', 'Em "Faça primeiro" fica o que não pode esperar.', 'O olho no alto esconde os valores quando tem gente por perto.'],
      p: [['.hi-c', 'Quanto vai sobrar', 'Escolha 7, 15 ou 30 dias e arraste o dedo na curva para ver cada dia.'], ['.hi-at', 'Atalhos', 'Orçamento, entrada, despesa e catálogos a um toque daqui.'], ['.hi-topo button', 'Esconder valores', 'Toque no olho antes de mostrar a tela para um cliente.']] },
    0: { onde: '.hero', t: 'Orçamento em 4 passos', l: ['Cliente, pedra, medidas e calcular. A faixa de cima mostra onde você está.', 'Um orçamento pode ter vários ambientes, cada um com a sua pedra.', 'Quando o cliente aceitar, o serviço vai para o cronograma e o valor para A receber.'],
      p: [['#oCliente', 'Comece pelo cliente', 'Escreva o nome. Se já é cliente, o WhatsApp e a cidade vêm junto.'], ['#ambientesList input[id^="pd-"]', 'Ambientes e medidas', 'Escolha a pedra e coloque as medidas das peças em centímetros.'], ['#btnAddAmbiente', 'Mais de um ambiente', 'Cozinha e banheiro podem ir no mesmo orçamento.'], ['#btnCalc', 'Calcular', 'Mostra à vista e no cartão, pronto para enviar.']] },
    10: { onde: '.ctr-hero', t: 'Contratos dos serviços', l: ['Em Pendentes estão os orçamentos que ainda não têm contrato.', 'Toque nos números de cima para ver só aquela lista.'],
      p: [['.ctr-stats', 'Resumo', 'Cada número abre a lista dele.'], ['.ctr-tabs', 'Filtros', 'Separe os pendentes, os gerados e os assinados.']] },
    3: { onde: '.hero', t: 'O que fazer na oficina', l: ['Hoje mostra a próxima ação de cada serviço.', 'Fila é a ordem de produção. Linha mostra as semanas e Mês, o calendário.', 'Toque em Atrasadas, Hoje, Em 7 dias ou Em aberto para ver os serviços.'],
      p: [['.agp-ks', 'Situação das entregas', 'Cada número abre os serviços que ele conta.'], ['#agPro .agp-ob .agp-b, #agPro .agp-b', 'Próxima ação', 'O sistema diz o que falta em cada serviço e você confirma ali mesmo.']] },
    4: { onde: '.fin-actions', t: 'Gastos e ganhos', l: ['Entrada é o que você recebeu. Despesa é o que você pagou.', '"Conferir Finanças" acha lançamento repetido, sem categoria ou com data errada.', '"2026 e 2027 separados" mostra o que é serviço do ano passado e o que é deste ano.'],
      p: [['.finhero', 'Saldo de verdade', 'O que você tem agora, somando banco e dinheiro.'], ['.fin-actions', 'Lançar', 'Entrada em verde, despesa em vermelho.'], ['#finMiniCards', 'Números do mês', 'Toque em um número para abrir a lista dele.'], ['#finAcertoCard', 'Conferir Finanças', 'Passe por aqui antes de fechar o mês.'], ['#finAnosCard', 'Um ano de cada vez', 'O que falta receber de 2026 não se mistura com 2027.']] },
    30: { onde: ':scope>div:first-of-type', t: 'Equipe, ponto e pagamento', l: ['Cada pessoa tem o ponto, as horas extras e os vales na ficha dela.', '"Fechar pagamento" calcula todos de uma vez.', 'Vale e adiantamento entram em "Pagamento avulso" e são descontados no fechamento.'],
      p: [['button[onclick*="abrirFormFuncionario"]', 'Cadastrar', 'Nome, função, salário e chave Pix.'], ['#hrPontoCard', 'Ponto pelo celular', 'Cada um bate o ponto no próprio aparelho.'], ['div[style*="1fr 1fr"]>button', 'Fechar pagamento', 'Confira os dias, pague e o gasto já entra em Dinheiro.']] },
    40: { onde: '.hc-wrap>.hc-top', t: 'Tudo de cada cliente', l: ['Toque no nome para ver orçamentos, serviços e quanto falta pagar.', 'Os filtros mostram quem está devendo e quem está sem WhatsApp.'],
      p: [['#hcBusca', 'Procurar', 'Escreva o nome ou o telefone.'], ['.hc-chips', 'Filtros', 'Veja só quem deve ou quem espera orçamento.'], ['#hcLista .hc-row', 'Ficha', 'Toque no nome para abrir a ficha completa.']] },
    11: { onde: '#secTabBar', t: 'O que a Helena separou', l: ['Secretária mostra o que precisa de você hoje. Chat IA é para perguntar ou pedir.', 'Em "Conversas dos clientes" você lê o que cada um escreveu no WhatsApp.'],
      p: [['.cv-card', 'Conversas', 'Veja a conversa inteira de cada cliente.'], ['.sec2-chips', 'Resumo do dia', 'Produção, visitas, valores a receber e atrasos.'], ['.sec-cx', 'Caixa dos próximos 30 dias', 'Avisa antes se o dinheiro vai faltar.'], ['#secTabChat', 'Chat IA', 'Pergunte com as suas palavras, por texto.']] },
    13: { onde: '.hero', t: 'Anotações que viram orçamento', l: ['Guarde medidas e recados da visita, mesmo sem internet.', 'Uma anotação de medida pode ir direto para o orçamento.'], p: [['.hero button', 'Nova anotação', 'Escreva o cliente e as medidas.']] },
    1: { onde: '.cathdr', t: 'Pedras e preço por m²', l: ['Os filtros separam por cor e tipo.', 'O preço daqui é o que o orçamento usa. Ele muda em Mais, Configurações.'], p: [['#fbar', 'Filtros', 'Arraste para o lado para ver todos.'], ['#catGrid .ccard', 'Pedras', 'Toque em uma pedra para ver a foto e os detalhes.']] },
    2: { onde: '.cubahdr', t: 'Cubas com preço instalado', l: ['O valor já inclui a instalação.', 'Dá para ordenar, gerar o PDF ou compartilhar com o cliente.'], p: [['#cubaTabs', 'Cozinha ou banheiro', 'Cada aba tem os seus modelos.'], ['.cv2-top', 'Buscar e ordenar', 'Pela marca, pela medida ou pelo preço.']] }
  };
  var V = window.HRVoz, T = window.HRTour; if (V) V.padrao = false;
  function passos(n) { var pg = '#pg' + n; return C[n].p.map(function (x) { return { t: x[1], x: x[2], alvo: x[0].split(', ').map(function (s) { return pg + ' ' + s; }).join(','), antes: n === 4 ? function () { vai(4)(); if (window.finTab) finTab('resumo'); } : vai(n) }; }); }
  function ativa() { var p = $('.pg.on'), n = p && +p.id.slice(2); return p && C[n] ? { p: p, n: n } : null; }
  function poe(forca) {
    if (!T || balcao()) return; var a = ativa(); if (!a) return; var el = $('.hr-aj', a.p); if (el && !forca) return;
    var onde; try { onde = a.p.querySelector(C[a.n].onde); } catch (e) {} if (!onde) return;
    var h = T.card('pg' + a.n, { t: C[a.n].t, l: C[a.n].l, passos: passos(a.n) }, function () { poe(true); });
    if (el) el.remove(); el = document.createElement('div'); el.className = 'hr-aj' + (h ? '' : ' so');
    el.innerHTML = h;
    onde.insertAdjacentElement('afterend', el);
  }
  if (T) {
    T.op = { fechou: function () { poe(true); }, abriu: function () { document.querySelectorAll('.hr-aj').forEach(function (e) { e.remove(); }); } };
    window.hrApresentacao = function () {
      var t = [[12, 0], [12, 1], [0, 0], [0, 1], [0, 3], [3, 0], [3, 1], [4, 0], [4, 1], [4, 3], [4, 4], [40, 2], [30, 2], [11, 0], [11, 2]].map(function (x) { return passos(x[0])[x[1]]; });
      t.push({ t: 'Procurar qualquer coisa', x: 'Em Mais, toque em "Procurar tela ou cliente". No notebook, use Ctrl+K.', antes: vai(12) }); T.iniciar(t, T.op);
    };
    window.hrDicas = function () { Object.keys(C).forEach(function (n) { T.voltar('pg' + n); }); T._ab = null; poe(true); if (typeof toast === 'function') toast('As dicas voltaram'); };
    var marcado = 0, pgs = $('#pages') || document.body;
    new MutationObserver(function () { if (marcado) return; marcado = 1; Promise.resolve().then(function () { marcado = 0; poe(); }); }).observe(pgs, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    poe();
  }

  // ── pergunta "Registrar R$ …?" ──
  // showCB desenha a pergunta dentro da tela de Orçamento; chamada do Dinheiro, do Cronograma ou do painel ela ficava invisível e o toque parecia não fazer nada.
  var cb0 = window.showCB, perg = '';
  if (typeof cb0 === 'function') window.showCB = function (q, sim, nao) {
    if ($('#pg0.on')) return cb0.apply(this, arguments);
    if (perg === q) return; perg = q; // dois toques não registram duas vezes
    hrPergunta(q).then(function (r) { perg = ''; if (r) { if (sim) sim(); } else if (nao) nao(); });
  };

  // ── seta que não leva a lugar nenhum (↑ no primeiro da lista, ↓ no último) não aparece ──
  function setas() {
    document.querySelectorAll('#cfgBody button[onclick^="if("]').forEach(function (b) {
      if (!/^[↑↓]$/.test(b.textContent.trim())) return; var m = b.getAttribute('onclick').match(/^if\((\d+)([<>])(\d+)(?:-(\d+))?\)/); if (!m) return;
      var d = +m[3] - (+m[4] || 0), vale = m[2] === '>' ? +m[1] > d : +m[1] < d; b.style.visibility = vale ? '' : 'hidden';
    });
  }
  // o quadro de versão mostrava um número antigo (v42): agora a versão de verdade e o caminho para comparar os aparelhos
  function versao() {
    var t = [].filter.call(document.querySelectorAll('#cfgBody .cfgsec > .cfghd'), function (e) { return /^vers.o deste aparelho$/i.test(e.textContent.trim()); })[0]; if (!t || t.dataset.hr) return; t.dataset.hr = 1; var q = t.parentElement;
    while (t.nextSibling) t.nextSibling.remove(); var d = document.createElement('div'); d.className = 'hr-ver'; d.innerHTML = '<b></b><span>A mesma versão tem que aparecer no celular, no tablet e no computador.</span><button type="button">Comparar aparelhos</button>';
    d.firstChild.textContent = 'Versão ' + (window.HR_VERSAO || ''); d.lastChild.onclick = function () { window.hrAparelhos && hrAparelhos(); }; q.appendChild(d);
  }
  var cb = $('#cfgBody'); if (cb) { new MutationObserver(function () { setas(); versao(); }).observe(cb, { childList: true }); setas(); versao(); }

  // ── sem internet ──
  function rede() {
    var e = $('#hrRede'); if (navigator.onLine) { if (e) { e.remove(); if (typeof toast === 'function') toast('Internet voltou'); } return; }
    if (e) return; e = document.createElement('div'); e.id = 'hrRede'; e.setAttribute('role', 'status'); e.innerHTML = '<b>Sem internet</b> O que você lançar fica guardado neste aparelho.'; document.body.append(e);
  }
  addEventListener('online', rede); addEventListener('offline', rede); rede();
  // número do resumo também abre pelo teclado
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('div[role=button]')) { e.preventDefault(); e.target.click(); } });
})();
