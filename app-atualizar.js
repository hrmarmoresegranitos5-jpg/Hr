// ═══════════════════════════════════════════════════════════════════
// HR — Atualização automática (app-atualizar.js v3)
// v3: SEM botão. Versão nova → atualiza sozinho: na hora se o app estiver parado/em segundo plano;
// se estiver mexendo, espera 8 s sem tocar na tela (e sem nada digitado num campo) e atualiza.
// v2: atualiza SOZINHO quando o app está parado ou em segundo plano; o botão só aparece se o
// senhor estiver mexendo no app naquela hora — e mesmo assim atualiza sozinho ao parar de mexer.
// O app instalado no celular volta do segundo plano sem recarregar, então ficava
// na versão velha. Aqui ele confere sozinho: ao abrir, ao voltar para o app e a
// cada 10 minutos, busca o index.html do GitHub (sem cache) e confere se algum
// arquivo dele (?v=N) não é o que está rodando. Mudou → aparece o botão Atualizar.
// Não precisa mexer em nada ao publicar: basta subir os arquivos como sempre.
// ═══════════════════════════════════════════════════════════════════
// v4: NUNCA recarrega enquanto o senhor está usando (antes recarregava depois de 8 s sem tocar = "o app reinicia sozinho").
// Versão nova → só atualiza sozinho: logo ao abrir (antes de mexer) ou quando o app vai para o segundo plano.
// Enquanto isso aparece um aviso discreto "Nova versão · Atualizar" no topo, para tocar quando quiser.
// v5 (28/11/2026): NÃO recarrega mais quando o app vai para o segundo plano — sair por segundos e voltar fazia o app
//   "reiniciar" (perdia a tela e o que estava sendo feito). Versão nova agora só entra: logo ao abrir (antes de mexer),
//   ao tocar no aviso "Nova versão · Atualizar", ou ao voltar depois de 30 min ou mais fora do app.
// v6 (28/11/2026): atualiza SOZINHO quando o senhor não está usando, SEM parecer que reiniciou:
//   • a tela em que o senhor estava (e a rolagem) fica guardada; depois de recarregar, o app volta exatamente nela;
//   • versão nova entra quando o app fica 2 min ou mais em segundo plano (ou ao voltar depois disso);
//   • se o Android fechar o app para liberar memória, ao abrir ele também volta para a mesma tela (até 30 min).
// v7 (03/12/2026): SEM botão e SEM aviso. Versão nova entra sozinha: ao abrir o app (antes de mexer)
//   e assim que o senhor SAI do app ou fecha (vai para o segundo plano) — nunca enquanto está mexendo.
//   Também expõe window.HRMexendo() para as telas não se redesenharem enquanto o senhor usa.
// v9 (23/12/2026): o v7 recarregava no instante em que o app ia para o segundo plano (ver o WhatsApp, escolher uma foto): parecia que
//   "reinicia sozinho". Agora a versão nova só entra: (1) ainda por baixo da abertura; (2) depois de FORA_MIN minutos fora do app,
//   e nunca com janela aberta, campo preenchido ou orçamento em andamento na tela.
(function () {
  'use strict';
  window.HR_VERSAO = '416'; // igual ao número do CACHE_NAME no sw.js (aparece em Mais › Atualizar o aplicativo)
  var FORA_MIN = 15;
  try { var st = document.createElement('style'); st.textContent = '#hrAtualizarBt,#hrAtuAviso{display:none!important}'; (document.head || document.documentElement).appendChild(st); } catch (e) {}
  var abriuEm = Date.now(), saiuEm = 0;
  var K = 'hr_tela_salva';
  function telaAtual() {
    var pg = document.querySelector('.pg.on'); if (!pg) return null;
    var id = String(pg.id || '').replace(/^pg/, ''), n = id === '2b' ? 7 : +id;
    if (!(n >= 0)) return null;
    return { n: n, top: pg.scrollTop || 0, cfg: (typeof cfgTab !== 'undefined' ? cfgTab : null), em: Date.now() };
  }
  function salvarTela() { try { var t = telaAtual(); if (t) localStorage.setItem(K, JSON.stringify(t)); } catch (e) {} }
  function restaurarTela() {
    var t = null; try { t = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
    if (!t || Date.now() - t.em > 30 * 60000 || typeof go !== 'function') return;
    if ((t.n === 5 || t.n === 6) && !(typeof _adOn !== 'undefined' && _adOn)) return; // área do proprietário: pede o PIN como sempre
    var tentativas = 0;
    (function tentar() {
      tentativas++;
      if (!document.querySelector('.pg') && tentativas < 20) return setTimeout(tentar, 300);
      try {
        if (t.n === 6 && t.cfg != null) { go(6); cfgTab = t.cfg; document.querySelectorAll('.cfgtab').forEach(function (x) { x.classList.toggle('on', String(x.dataset.cftab) === String(t.cfg)); }); if (typeof buildCfg === 'function') buildCfg(); }
        else go(t.n);
        setTimeout(function () { var pg = document.querySelector('.pg.on'); if (pg && t.top && t.n !== 12) pg.scrollTop = t.top; }, 350);
      } catch (e) {}
    })();
  }
  // volta para a tela guardada depois de uma atualização (ou de o Android ter fechado o app)
  // v8: volta ainda por baixo da abertura (antes, 1,2 s depois, a tela pulava na frente do usuário)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(restaurarTela, 30); }); else setTimeout(restaurarTela, 30);
  setInterval(function () { if (!document.hidden) salvarTela(); }, 4000);
  var digitouAoSair = false;
  var mostrado = false, conferindo = false, ultima = 0, mexeu = 0, indo = false; // ao abrir, ainda não mexeu: atualiza direto
  ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove'].forEach(function (ev) { document.addEventListener(ev, function () { mexeu = Date.now(); }, { passive: true, capture: true }); });
  function digitando() { var a = document.activeElement; return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) && String(a.value || a.textContent || '').length); }
  function visivel(e) { return !!(e && e.getClientRects().length); }
  function emAndamento() { // tem algo que se perderia?
    if (digitando() || digitouAoSair) return true;
    if (Array.prototype.some.call(document.querySelectorAll('.ov.on,.modal.on,.modal.open,.ov.open,[role=dialog],.fnm-ov'), visivel)) return true;
    var pg = document.querySelector('.pg.on'); if (!pg) return false;
    for (var x = document.elementFromPoint(innerWidth / 2, innerHeight / 2); x && x !== document.body; x = x.parentElement) if (!x.contains(pg) && !pg.contains(x) && getComputedStyle(x).position === 'fixed') return true; // qualquer janela por cima da tela
    if (pg.id === 'pg0') { var c = document.getElementById('oCliente'); if (c && c.value) return true; try { if (ambientes.some(function (a) { return (a.pecas || []).some(function (p) { return +p.w || +p.h; }); })) return true; } catch (e) {} }
    return false;
  }
  function naAbertura() { return !document.documentElement.classList.contains('hr-entrou'); }
  function longe() { return saiuEm && Date.now() - saiuEm >= FORA_MIN * 60000; }
  function podeSozinho() { return longe() && !emAndamento(); } // v9; v10: na abertura não recarrega (a animação tocava de novo)
  window.HRMexendo = function () { return !document.hidden && (digitando() || (mexeu && Date.now() - mexeu < 20000)); }; // v7: true = o senhor está usando agora (não redesenhar a tela)
  function recentes() { try { return JSON.parse(sessionStorage.getItem('hr_atu_auto') || '[]').filter(function (t) { return Date.now() - t < 10 * 60000; }); } catch (e) { return []; } }
  function novaVersao() { // até 2 atualizações sozinhas em 10 min (se o GitHub ainda não terminou de publicar, não fica recarregando)
    var r = recentes();
    if (podeSozinho() && r.length < 2) { r.push(Date.now()); try { sessionStorage.setItem('hr_atu_auto', JSON.stringify(r)); } catch (e) {} atualizar(); }
    else if (r.length < 2) mostrar(); // v3: só marca pendente (sem botão); atualiza assim que parar de mexer
  }

  function lista(html) {
    var out = [], re = /<script[^>]+src="([^"]+)"/g, m;
    while ((m = re.exec(html))) if (!/^(https?:)?\/\//.test(m[1])) out.push(m[1].replace(/^\.\//, ''));
    return out;
  }
  function atual() {
    var out = {};
    document.querySelectorAll('script[src]').forEach(function (s) { out[(s.getAttribute('src') || '').replace(/^\.\//, '')] = 1; });
    return out;
  }

  function conferir() {
    if (indo || conferindo || !navigator.onLine) return;
    if (mostrado) { if (podeSozinho()) atualizar(); return; }
    if (recentes().length >= 2) return; // botão na tela e o senhor parou de mexer → atualiza
    if (Date.now() - ultima < 60000) return;
    conferindo = true; ultima = Date.now();
    fetch('./index.html?nv=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (html) {
        if (!html || html.indexOf('<script') < 0) return;
        // algum arquivo do index novo (ex.: app-core.js?v=75) não está rodando aqui → tem versão nova
        var novo = lista(html), agora = atual();
        if (novo.length && novo.some(function (u) { return !agora[u]; })) novaVersao();
      })
      .catch(function () {})
      .then(function () { conferindo = false; });
    try { navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(function (r) { r && r.update().catch(function () {}); }); } catch (e) {}
  }

  function mostrar() { // v7: só marca pendente — entra quando o senhor sair do app
    mostrado = true; return;
    if (document.getElementById('hrAtuAviso')) return;
    try { var b = document.createElement('button'); b.id = 'hrAtuAviso'; b.type = 'button'; b.textContent = '⬆️ Nova versão · Atualizar';
      b.style.cssText = 'position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99999;padding:7px 14px;border-radius:20px;border:1px solid rgba(201,168,76,.5);background:rgba(20,17,12,.94);color:#f0d78c;font-size:.75rem;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.4)';
      b.addEventListener('click', function () { atualizar(); }); document.body.appendChild(b); } catch (e) {}
  }

  function atualizar() {
    if (indo) return; indo = true; salvarTela();
    var bt = document.getElementById('hrAtualizarBt');
    if (bt) { bt.disabled = true; bt.textContent = 'Atualizando…'; }
    var limpar = Promise.resolve();
    try {
      if (window.caches) limpar = caches.keys().then(function (k) {
        // tira só a cópia guardada do index.html; os arquivos ?v=N novos vêm da internet
        return Promise.all(k.map(function (n) { return caches.open(n).then(function (c) { return Promise.all([c.delete('./index.html'), c.delete('./')]); }); }));
      });
    } catch (e) {}
    var sw = Promise.resolve();
    try { if (navigator.serviceWorker) sw = navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update().catch(function () {}); }); } catch (e) {}
    Promise.all([limpar, sw]).catch(function () {}).then(function () {
      var u = location.pathname + '?atualizado=' + Date.now() + location.hash;
      location.replace(u);
    });
  }

  // limpa o ?atualizado=… da barra depois de abrir a versão nova
  if (/[?&]atualizado=/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  }

  setTimeout(conferir, 300); // v9: confere ainda por baixo da abertura (antes, 8 s depois, recarregava na frente do usuário)
  setInterval(conferir, 2 * 60000);
  setInterval(function () { if (mostrado && podeSozinho()) atualizar(); else if (document.hidden && longe()) conferir(); }, 30000); // v6: em segundo plano também confere e atualiza // v4: podeSozinho só vale em segundo plano / ao abrir
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { saiuEm = Date.now(); digitouAoSair = digitando(); salvarTela(); return; } // v9: sair do app não recarrega mais
    if (longe()) { ultima = 0; if (mostrado && podeSozinho()) { atualizar(); return; } conferir(); setTimeout(function () { saiuEm = 0; }, 5000); return; } // voltou depois de muito tempo
    saiuEm = 0; conferir();
  });
  window.addEventListener('online', conferir);
  window.HRAtualizar = { conferir: conferir, mostrar: mostrar, atualizar: atualizar };
})();
