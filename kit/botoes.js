/* Botões HR — kit/botoes (Padrão HR 63, Biblioteca 313). O botão responde sozinho, sem o sistema mudar tela por tela.
   Automático ao carregar este arquivo:
     · copiar: qualquer navigator.clipboard.writeText que dá certo vira "Copiado" no botão tocado;
     · desligado que explica: botão disabled com data-porque (ou title) mostra o motivo ao toque; data-foco="#campo" balança o que falta;
     · texto "Salvando…", "Enviando…" em botão desligado ganha o giro ao lado.
   O sistema chama:
     HRBotao.espera(botao, promessa)  → giro se passar de 260 ms, trava o 2º toque e vira ✓ quando a gravação avisa que deu certo;
     HRBotao.recado(tipo, texto)      → dentro do toast: 'ok' confirma, 'erro' faz o botão tremer;
     HRBotao.estoura(botao)           → coração/favorito que estoura; HRBotao.menu(botao, [[icone, texto, fn]]) → o "+" que vira menu.
   Classe .hrb-vidro = vidro líquido (só em cima de foto). Sem dependências. */
(function () {
  if (window.HRBotao) return;
  var SEL = 'button,[role=button],a.b,a.bt,a.btn', ult = null, calmo = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches; };
  var serve = function (b) { return b && b.isConnected && b.offsetWidth > 0; };
  // o botão está mesmo à vista? (não está debaixo de uma janela que abriu)
  var avista = function (b) { if (!serve(b)) return false; var r = b.getBoundingClientRect(), x = Math.max(1, Math.min(innerWidth - 2, r.left + r.width / 2)), y = r.top + r.height / 2; if (y < 0 || y > innerHeight) return false; var e = document.elementFromPoint(x, y); return !!e && (b === e || b.contains(e) || e.contains(b) && b.classList.contains('hrb')); };
  function marca(b, cls, txt) {
    limpa(b); var c = getComputedStyle(b); b.style.setProperty('--hrb-c', c.color); if (c.position === 'static') b.classList.add('hrb-rel');
    if (txt && b.offsetWidth > 118) b.dataset.hrb = txt; b.classList.add('hrb', cls);
  }
  function limpa(b) { if (!b) return; clearTimeout(b._hrb); b.classList.remove('hrb', 'hrb-vai', 'hrb-ok', 'hrb-rel', 'hrb-treme'); b.style.removeProperty('--hrb-c'); delete b.dataset.hrb; b.removeAttribute('aria-busy'); }
  function vai(b) { if (b.classList.contains('hrb-vai')) return; marca(b, 'hrb-vai'); b.setAttribute('aria-busy', 'true'); }
  function feito(b, txt) { if (!serve(b)) return; marca(b, 'hrb-ok', txt); b._hrb = setTimeout(function () { limpa(b); }, txt ? 1500 : 950); }
  function treme(b) { if (!serve(b)) return; limpa(b); try { navigator.vibrate && navigator.vibrate(18); } catch (e) { } if (calmo()) return; if (b.animate) b.animate([0, -7, 6, -5, 3, -2, 0].map(function (x) { return { translate: x + 'px' }; }), { duration: 420, easing: 'cubic-bezier(.3,.6,.4,1)' }); }
  function espera(b, p) {
    if (!b || !p || typeof p.then !== 'function' || b.matches('.seg,.cp-segure')) return p; if (b._hrbP) return p; b._hrbP = 1; var ini = Date.now(), girou = false, tic = setInterval(function () {
      if (Date.now() - ini > 2e4) return fim(); if (Date.now() - ini < 240 || b.classList.contains('hrb-vai')) return;
      if (/…\s*$/.test(b.textContent) || b.classList.contains('cp-ocupado') || !avista(b)) return; vai(b); girou = true; }, 80);
    function fim() { clearInterval(tic); b._hrbP = 0; if (b.classList.contains('hrb-vai')) limpa(b); }
    p.then(function () { fim(); if (girou && ult && ult.b === b && ult.ok && serve(b)) feito(b); }, fim); return p;
  }
  function recado(tipo, texto) {
    var t = /erro|bad|err/.test(tipo || '') || !tipo && /^(n[aã]o |sem |erro|confira|escolha|coloque|falta|preencha|informe|digite|escreva)/i.test(texto || '') ? 'erro' : 'ok';
    if (!ult || Date.now() - ult.t > 9000) return; if (t === 'erro') { ult.ok = 0; return treme(ult.b); } ult.ok = 1;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest(SEL); if (b) ult = { b: b, t: Date.now(), ok: 0 }; }, true);
  document.addEventListener('submit', function (e) { var b = e.submitter; if (b) ult = { b: b, t: Date.now(), ok: 0 }; }, true);

  // copiou de verdade: o próprio botão avisa
  try { var cb = navigator.clipboard, orig = cb && cb.writeText && cb.writeText.bind(cb); if (orig) cb.writeText = function (t) { var u = ult && Date.now() - ult.t < 4000 ? ult.b : null; return orig(t).then(function (r) { if (u) setTimeout(function () { if (avista(u)) feito(u, 'Copiado'); }, 30); return r; }); }; } catch (e) { }

  // "Salvando…": giro ao lado do texto enquanto o botão está desligado
  var olha = function (b) { if (b.matches && b.matches(SEL)) b.classList.toggle('hrb-lado', b.disabled && /…\s*$/.test(b.textContent) && !b.classList.contains('hrb-vai')); };
  new MutationObserver(function (l) { l.forEach(function (m) { var b = m.target; if (!ult || b !== ult.b && !b.classList.contains('hrb-lado')) return; olha(b); if (b.disabled) [60, 280, 700].forEach(function (t) { setTimeout(olha, t, b); }); }); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['disabled'] });

  // desligado que explica
  var bal = null, some = function () { if (bal) { bal.remove(); bal = null; } };
  function explica(b) {
    var t = b.dataset.porque || b.title; if (!t) return; some(); bal = document.createElement('div'); bal.className = 'hrb-bal'; bal.setAttribute('role', 'status'); bal.textContent = t; document.body.append(bal);
    var r = b.getBoundingClientRect(), w = bal.offsetWidth, h = bal.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), cima = r.top - h - 12 > 8 && !(b.dataset.foco && r.bottom + h + 16 < innerHeight); bal.style.left = x + 'px'; bal.style.top = (cima ? r.top - h - 11 : r.bottom + 11) + 'px'; bal.classList.toggle('baixo', !cima); bal.style.setProperty('--x', r.left + r.width / 2 - x + 'px');
    var f = b.dataset.foco && document.querySelector(b.dataset.foco); if (f) { f.scrollIntoView({ block: 'nearest', behavior: calmo() ? 'auto' : 'smooth' }); f.classList.remove('hrb-falta'); void f.offsetWidth; f.classList.add('hrb-falta'); setTimeout(function () { f.classList.remove('hrb-falta'); }, 1600); }
    bal._b = b; bal._y = r.top; var eu = bal; setTimeout(function () { if (bal === eu) some(); }, 2600);
  }
  var toque = null, desl = function (x, y) { // pela posição: há sistema que tira o toque do botão desligado
    var top = document.elementFromPoint(x, y); return [].filter.call(document.querySelectorAll('button:disabled,[aria-disabled=true]'), function (b) { var r = b.getBoundingClientRect(); return (b.dataset.porque || b.title) && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && top && (top === b || b.contains(top) || top.contains(b)); }).pop() || null; };
  addEventListener('pointerdown', function (e) { some(); toque = { x: e.clientX, y: e.clientY }; }, true);
  addEventListener('pointerup', function (e) { if (!toque || Math.abs(e.clientX - toque.x) + Math.abs(e.clientY - toque.y) > 12) return; var b = desl(e.clientX, e.clientY); if (b && !b._hrbP && !b.classList.contains('hrb-lado')) explica(b); }, true);
  addEventListener('scroll', function () { if (bal && (!bal._b.isConnected || Math.abs(bal._b.getBoundingClientRect().top - bal._y) > 24)) some(); }, true); // só some se o botão saiu do lugar (carrossel rolando sozinho não conta)

  // favorito que estoura
  function estoura(b) { if (!b || calmo()) return; b.classList.remove('hrb-pop'); void b.offsetWidth; b.classList.add('hrb-pop'); var f = document.createElement('span'); f.className = 'hrb-faisca'; f.setAttribute('aria-hidden', 'true'); for (var i = 0; i < 8; i++) { var p = document.createElement('i'); p.style.setProperty('--a', i * 45 + 'deg'); f.append(p); } var r = b.getBoundingClientRect(); f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height / 2 + 'px'; document.body.append(f); setTimeout(function () { f.remove(); b.classList.remove('hrb-pop'); }, 700); }

  // o "+" que vira menu
  function menu(b, itens) {
    var a = document.querySelector('.hrb-menu'); if (a) { a._fecha(); return; } var r = b.getBoundingClientRect(), m = document.createElement('div'), dir = r.left + r.width / 2 > innerWidth / 2, cima = r.top > innerHeight / 2; m.className = 'hrb-menu' + (dir ? ' dir' : '') + (cima ? ' cima' : ''); m.innerHTML = '<div role="menu"></div>'; var c = m.firstChild;
    itens.forEach(function (it, i) { var o = document.createElement('button'); o.type = 'button'; o.setAttribute('role', 'menuitem'); o.style.setProperty('--i', cima ? itens.length - i : i); o.innerHTML = '<span></span><i>' + it[0] + '</i>'; o.firstChild.textContent = it[1]; o.onclick = function () { m._fecha(); it[2](); }; c.append(o); });
    c.style[dir ? 'right' : 'left'] = (dir ? innerWidth - r.right : r.left) + 'px'; c.style[cima ? 'bottom' : 'top'] = (cima ? innerHeight - r.top : r.bottom) + 12 + 'px';
    var tec = function (e) { if (e.key === 'Escape') m._fecha(); }; m._fecha = function () { m.remove(); b.classList.remove('hrb-x'); b.setAttribute('aria-expanded', 'false'); removeEventListener('keydown', tec); b.isConnected && b.focus({ preventScroll: true }); }; m.onclick = function (e) { if (e.target === m) m._fecha(); }; addEventListener('keydown', tec); b.classList.add('hrb-x'); b.setAttribute('aria-expanded', 'true'); document.body.append(m); c.firstChild.focus({ preventScroll: true });
  }
  window.HRBotao = { espera: espera, recado: recado, feito: feito, treme: treme, explica: explica, estoura: estoura, menu: menu };
})();
