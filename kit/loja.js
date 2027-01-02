/* Loja no dia a dia (docs/PADRAO-LOJA-HR.md). Igual em todos os sistemas.
   1) Teclado do celular aberto: põe a classe `teclado` no <html>; cada sistema esconde o menu e solta as barras fixas (regra 10).
   2) HRLoja.lendo(pronto, segundos): se os dados ainda não chegaram da nuvem, avisa que está lendo, em vez de mostrar tudo vazio (regra 2). `pronto()` devolve true quando chegou.
   3) HRLoja.semConexao(tentar): tela para quando não deu para ler o acesso. Tenta sozinha quando a internet volta. Nunca manda criar conta nem entrar de novo (regra 3). */
(function () {
  var vv = window.visualViewport, raiz = document.documentElement;
  if (vv) {
    var cheia = innerHeight, larg = innerWidth;
    var campo = function () { var a = document.activeElement; return !!a && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=button]),textarea,[contenteditable]'); };
    var ve = function () { if (innerWidth !== larg) { larg = innerWidth; cheia = innerHeight; } cheia = Math.max(cheia, innerHeight); var on = innerWidth < 900 && campo() && cheia - vv.height * vv.scale > 150, ja = raiz.classList.contains('teclado');
      if (on) raiz.style.setProperty('--teclado', Math.max(0, Math.round(innerHeight - vv.height * vv.scale - vv.offsetTop)) + 'px'); raiz.classList.toggle('teclado', on);
      if (on && !ja) setTimeout(function () { var a = document.activeElement; if (campo()) a.scrollIntoView({ block: 'center' }); }, 80); };
    vv.addEventListener('resize', ve); vv.addEventListener('scroll', ve); addEventListener('focusin', function () { setTimeout(ve, 60); }); addEventListener('focusout', function () { setTimeout(ve, 60); });
  }
  var css = '#hrlj,.hrlj-f{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9300;width:max-content;max-width:min(92vw,430px);display:flex;gap:12px;align-items:center;padding:14px 18px;border-radius:14px;background:#1d1e22;color:#f3f3f4;border:1px solid rgba(255,255,255,.16);box-shadow:0 14px 40px rgba(0,0,0,.35);font:500 15px/1.4 inherit;font-family:inherit}#hrlj b,.hrlj-f b{display:block;font-weight:700}.hrlj-f button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:11px;background:#f1f1f2;color:#131417;font:700 14.5px/1.2 inherit;font-family:inherit;cursor:pointer}.hrlj-f .x{padding:0;width:36px;background:none;color:inherit;font-size:22px}.hrlj-f button:focus-visible{outline:3px solid #7c9cff;outline-offset:2px}#hrlj i{flex:none;width:20px;height:20px;border-radius:50%;border:2.5px solid rgba(255,255,255,.25);border-top-color:#fff;animation:hrlj 1s linear infinite}@keyframes hrlj{to{transform:rotate(1turn)}}' +
    '#hrsc{position:fixed;inset:0;z-index:9200;display:grid;place-items:center;padding:24px;background:#121316;color:#f1f1f2;font-family:inherit;text-align:center}#hrsc div{max-width:400px}#hrsc h1{margin:0 0 10px;font-size:25px;line-height:1.2;font-weight:700;color:inherit}#hrsc p{margin:0 0 20px;font-size:16px;line-height:1.5;color:#b9bac0}#hrsc button{width:100%;min-height:54px;border:0;border-radius:14px;background:#f1f1f2;color:#131417;font:700 16px/1.2 inherit;font-family:inherit;cursor:pointer}#hrsc button:focus-visible{outline:3px solid #7c9cff;outline-offset:3px}@media (prefers-reduced-motion:reduce){#hrlj i{animation:none}}';
  var estilo = function () { if (document.getElementById('hrlj-css')) return; var s = document.createElement('style'); s.id = 'hrlj-css'; s.textContent = css; document.head.append(s); };
  function lendo(pronto, seg) {
    raiz.classList.add('lendo');
    var t = setInterval(function () { if (!pronto()) return; clearInterval(t); clearTimeout(d); raiz.classList.remove('lendo'); var e = document.getElementById('hrlj'); if (e) e.remove(); }, 400);
    var d = setTimeout(function () { if (pronto() || document.getElementById('hrlj')) return; estilo(); var e = document.createElement('div'); e.id = 'hrlj'; e.setAttribute('role', 'status'); e.innerHTML = '<i></i><span><b>Lendo os dados da loja…</b>A internet está lenta. Nada foi perdido: espere aparecer antes de mexer.</span>'; document.body.append(e); }, (seg || 6) * 1000);
  }
  function semConexao(tentar) {
    if (document.getElementById('hrsc')) return; estilo(); var e = document.createElement('div'); e.id = 'hrsc'; e.setAttribute('role', 'alertdialog'); e.innerHTML = '<div><h1>Sem conexão agora</h1><p>Não consegui ler os dados da loja. Sua conta e seus dados estão guardados. Confira a internet: quando ela voltar, o sistema abre sozinho.</p><button type="button">Tentar de novo</button></div>';
    var vai = function () { removeEventListener('online', vai); clearInterval(t); e.remove(); (tentar || function () { location.reload(); })(); }, t = setInterval(function () { if (navigator.onLine && document.visibilityState === 'visible') vai(); }, 20000);
    e.querySelector('button').onclick = vai; addEventListener('online', vai); document.body.append(e); e.querySelector('button').focus({ preventScroll: true });
  }
  // 4) Gravação que não teve resposta da nuvem a tempo: está guardada no aparelho e sobe sozinha. Se a nuvem recusar depois, avisa.
  function faixa(id, titulo, texto, ms) { estilo(); var v = document.getElementById(id); if (v) v.remove(); var e = document.createElement('div'); e.id = id; e.className = 'hrlj-f'; e.setAttribute('role', 'status'); e.innerHTML = '<span><b></b></span>'; e.querySelector('b').textContent = titulo; e.firstChild.append(texto); document.body.append(e); setTimeout(function () { e.remove(); }, ms); }
  var ult = 0;
  addEventListener('hr-depois', function () { if (Date.now() - ult < 45000) return; ult = Date.now(); faixa('hrlj-d', 'Guardado neste aparelho', 'A internet está lenta. Vai para a nuvem sozinho quando ela voltar.', 5000); });
  addEventListener('hr-recusou', function () { faixa('hrlj-r', 'Uma alteração não foi salva', 'A nuvem recusou a última gravação feita sem internet. Confira o que você lançou.', 12000); });
  /* 6) Selo da HR com a versão: HRLoja.selo() devolve o botão. Discreto, na cor do texto. Diz se está em dia; com versão nova vira "Atualizar"; tocar procura na hora. */
  var LOGO = '<svg viewBox="0 0 236 150" aria-hidden="true"><mask id="hrsl" maskUnits="userSpaceOnUse" x="0" y="0" width="236" height="150"><path fill="#fff" d="M0 0h236v150H0z"/><path stroke="#000" stroke-width="24" stroke-linecap="round" d="M46 108L162 47"/><circle cx="46" cy="108" r="19"/><circle cx="162" cy="47" r="21"/></mask><g mask="url(#hrsl)"><rect width="42" height="150" rx="4"/><path d="M88 0H174A47 47 0 0 1 174 94H126V146Q126 150 122 150H88Q84 150 84 146V4Q84 0 88 0Z"/><path d="M146 94H188L236 150H192Z"/></g><path stroke="currentColor" stroke-width="11" stroke-linecap="round" d="M46 108L162 47"/><circle cx="46" cy="108" r="11"/><circle cx="162" cy="47" r="13"/></svg>';
  var est = { ver: '', nova: 0, conferiu: 0, texto: '' }, relogio = 0;
  var frase = function () { return est.texto || (est.nova ? 'Atualizar' : !navigator.onLine ? 'sem internet' : est.conferiu ? 'atualizado' : 'conferindo'); };
  var miolo = function () { return LOGO + '<span>' + (est.ver ? 'versão ' + est.ver + ' · ' : '') + '<b>' + frase() + '</b></span>'; };
  function selo() { return '<button type="button" class="hr-selo' + (est.nova ? ' nova' : '') + '" data-hrselo title="Sistema HR Smart. Toque para procurar versão nova">' + miolo() + '</button>'; }
  function pintaSelo(texto, ms) { est.texto = texto || ''; clearTimeout(relogio); if (ms) relogio = setTimeout(function () { pintaSelo(); }, ms); document.querySelectorAll('[data-hrselo]').forEach(function (b) { b.classList.toggle('nova', !!est.nova && !est.texto); b.innerHTML = miolo(); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hrselo]'); if (!b || est.vai) return; if (!window.HRLoja.procura) return;
    if (!navigator.onLine) return pintaSelo('sem internet agora', 3000); est.vai = 1; pintaSelo('procurando');
    window.HRLoja.procura().then(function (n) { if (n) return pintaSelo('atualizando'); est.vai = 0; est.conferiu = 1; pintaSelo('é a mais nova', 3500); }).catch(function () { est.vai = 0; pintaSelo('não consegui conferir', 3500); });
  });
  addEventListener('online', function () { pintaSelo(); }); addEventListener('offline', function () { pintaSelo(); });
  /* 5) Atualiza sozinho quando ninguém está mexendo (regra 11). o = { ver, cache:'mercadinho-', ocupado(), guardado(), antes() }
     guardado(): há trabalho aberto que volta igual depois de recarregar (venda no carrinho). Espera 30 min parado, para uma venda esquecida não segurar a versão velha para sempre.
     Parado 3 min (ou com o app em segundo plano) e nada aberto: entra na versão nova. Senão mostra um aviso com "Atualizar agora". */
  function atualiza(o) {
    if (!o.ver || location.protocol === 'file:') return; var mexeu = Date.now(), tocou = 0, voltou = Date.now(), nova = 0, visto = 0, adiou = 0, chave = 'hr_at_' + o.cache;
    ['pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { mexeu = Date.now(); tocou = 1; }, { passive: true, capture: true }); });
    var re = o.re || /js\/app\.js\?v=(\d+)/;   // o.re: sistema com outro arquivo principal
    est.ver = o.ver; var abriu = Date.now(); pintaSelo();
    var livre = function () { var a = document.activeElement; if (o.guardado && o.guardado() && Date.now() - mexeu < 18e5 && (tocou || Date.now() - abriu > 3e4)) return false; return !(o.ocupado && o.ocupado()) && !(a && a.matches('input,textarea,select') && a.value); };
    function vai() {
      try { sessionStorage.setItem(chave, nova); if (o.antes) o.antes(); } catch (e) { }
      var fim = function () { location.reload(); }, sw = navigator.serviceWorker;
      // 1º busca a página de verdade na internet: o navegador guarda a antiga por um tempo e a tela voltava igual
      var fresca = function (u) { return fetch(u, { cache: 'reload' }).catch(function () { }); }, limite = function (p, ms) { return Promise.race([p, new Promise(function (k) { setTimeout(k, ms); })]); };
      var pronto = function (w) { return new Promise(function (k) { if (!w || w.state === 'activated') return k(1); w.addEventListener('statechange', function () { if (w.state === 'activated' || w.state === 'redundant') k(1); }); }); };
      limite(Promise.all([fresca(location.href.split('#')[0]), fresca('index.html'), fresca('./')]), 8000).then(function () { return sw && sw.getRegistration(); }).then(function (r) { return r && r.update().then(function (n) { n = n || r; var w = n.installing || n.waiting; return w ? limite(pronto(w), 15000).then(function () { return 1; }) : 0; }); }).catch(function () { }).then(function (novo) { return !novo && window.caches ? caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf(o.cache) === 0; }).map(function (x) { return caches.delete(x); })); }) : 0; }).catch(function () { }).then(fim);
    }
    function aviso() {
      if (document.getElementById('hrlj-n') || Date.now() < adiou) return; estilo(); var e = document.createElement('div'); e.id = 'hrlj-n'; e.className = 'hrlj-f'; e.setAttribute('role', 'status');
      e.innerHTML = '<span><b>Versão nova pronta</b>Entra sozinha quando você parar de mexer.</span><button type="button">Atualizar agora</button><button type="button" class="x" aria-label="Depois">×</button>';
      var b = e.querySelectorAll('button'); b[0].onclick = function () { b[0].disabled = true; b[0].textContent = 'Atualizando…'; vai(); }; b[1].onclick = function () { adiou = Date.now() + 6e5; e.remove(); }; document.body.append(e);
    }
    function tenta() {
      if (!nova || !navigator.onLine) return; var ja = 0; try { ja = +sessionStorage.getItem(chave) || 0; } catch (e) { }
      if (ja !== nova && livre() && (Date.now() - mexeu > 18e4 || (!tocou && Date.now() - voltou < 3e4) || document.visibilityState !== 'visible')) return vai();   // uma tentativa por versão: nunca fica recarregando em círculo
      if (document.visibilityState === 'visible') aviso();
    }
    function confere() {
      if (!navigator.onLine || Date.now() - visto < 6e4) return tenta(); visto = Date.now();
      fetch((o.url || 'index.html') + '?nc=' + visto, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var m = t.match(re); if (m) { est.conferiu = 1; if (+m[1] > +o.ver) { est.nova = nova = +m[1]; est.texto = ''; } pintaSelo(est.texto); } tenta(); }).catch(function () { });
    }
    setTimeout(confere, o.logo || 6000); setInterval(confere, 9e4); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { voltou = Date.now(); tocou = 0; visto = 0; } confere(); }); // voltou para o app e ainda não tocou em nada: entra na hora
    try { var k = 'hr_ver_' + o.cache, v = +localStorage.getItem(k) || 0; if (v && +o.ver > v) setTimeout(function () { faixa('hrlj-v', 'Sistema atualizado', 'Você já está na versão ' + o.ver + '.', 4000); }, 2500); localStorage.setItem(k, o.ver); } catch (e) { }
    window.HRLoja.procura = function () { visto = 0; nova = 0; adiou = 0; try { sessionStorage.removeItem(chave); } catch (e) { } return fetch((o.url || 'index.html') + '?nc=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) { var m = t.match(re); if (m && +m[1] > +o.ver) { nova = +m[1]; vai(); return true; } return false; }); }; window.HRLoja.versao = o.ver;
    window.HRLoja._conf = function () { visto = 0; confere(); }; window.HRLoja._par = function () { mexeu = 0; };
  }
  window.HRLoja = { lendo: lendo, semConexao: semConexao, atualiza: atualiza, selo: selo,
    // sistema com atualizador próprio (barbearia): só informa a situação ao selo. e = { ver, nova, conferiu, procura }
    situacao: function (e) { if (e.procura) window.HRLoja.procura = e.procura; ['ver', 'nova', 'conferiu'].forEach(function (k) { if (e[k] != null) est[k] = e[k]; }); if (e.nova) est.texto = ''; pintaSelo(est.texto); } };
})();
