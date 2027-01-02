/* HRIrPara: "Ir para" (Ctrl+K) do Padrão HR, modelo do painel do Belo (Biblioteca 113).
   HRIrPara.abrir({ itens: [{ t, p, ic, tk, g, f }], dica })  t = nome, p = outras palavras, ic = SVG, tk = tecla, g = grupo, f = ação
   HRIrPara.liga(() => itens, { pode: () => true })            Ctrl+K em qualquer tela */
(function () {
  'use strict';
  var sem = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var aberto = null;
  function fechar() { if (!aberto) return; var f = aberto; aberto = null; f.classList.add('sai'); setTimeout(function () { f.remove(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 140); }
  function abrir(op) {
    if (aberto) return; var volta = document.activeElement, f = document.createElement('div'); f.className = 'irp'; aberto = f;
    f.innerHTML = '<div class="irp-c" role="dialog" aria-modal="true" aria-label="Ir para"><div class="irp-b"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="text" enterkeyhint="go" autocomplete="off" spellcheck="false" placeholder="Ir para: tela ou ação" aria-label="Procurar tela ou ação" role="combobox" aria-expanded="true" aria-controls="irp-l"><button type="button" class="irp-x" aria-label="Fechar">Esc</button></div><div class="irp-l" id="irp-l" role="listbox"></div></div>';
    document.body.appendChild(f);
    var inp = f.querySelector('input'), l = f.querySelector('.irp-l'), vis = [], sel = 0;
    function pinta() {
      var q = sem(inp.value).trim().split(/\s+/).filter(Boolean); vis = op.itens.filter(function (x) { var a = sem(x.t + ' ' + (x.p || '')); return q.every(function (w) { return a.indexOf(w) >= 0; }); });
      sel = Math.max(0, Math.min(sel, vis.length - 1)); var g0 = '';
      l.innerHTML = vis.length ? vis.map(function (x, n) { var g = x.g && x.g !== g0 ? '<p>' + esc(x.g) + '</p>' : ''; g0 = x.g; return g + '<button type="button" id="irp-' + n + '" role="option" aria-selected="' + (n === sel) + '" data-n="' + n + '"><span class="irp-i">' + (x.ic || '') + '</span><span>' + esc(x.t) + '</span>' + (x.tk ? '<kbd>' + esc(x.tk) + '</kbd>' : '') + '</button>'; }).join('') : '<div class="irp-n">Nada com esse nome. Tente “venda”, “produto” ou “caixa”.</div>';
      var s = l.querySelector('[aria-selected=true]'); if (s) { s.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', s.id); }
    }
    function vai(n) { var x = vis[n]; if (!x) return; fechar(); setTimeout(x.f, 0); }
    function sai() { fechar(); if (volta && volta.isConnected) volta.focus(); }
    inp.oninput = function () { sel = 0; pinta(); };
    f.addEventListener('keydown', function (e) { // a tela de trás não pode ouvir estas teclas
      e.stopPropagation(); if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, vis.length - 1); pinta(); } else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); pinta(); } else if (e.key === 'Enter') vai(sel); else if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) sai(); else return; e.preventDefault(); });
    f.onclick = function (e) { if (e.target === f || e.target.closest('.irp-x')) return sai(); var b = e.target.closest('[data-n]'); if (b) vai(+b.dataset.n); };
    l.addEventListener('mousemove', function (e) { var b = e.target.closest('[data-n]'); if (!b || +b.dataset.n === sel) return; var x = l.querySelector('[aria-selected=true]'); if (x) x.setAttribute('aria-selected', 'false'); sel = +b.dataset.n; b.setAttribute('aria-selected', 'true'); inp.setAttribute('aria-activedescendant', b.id); });
    pinta(); requestAnimationFrame(function () { f.classList.add('on'); inp.focus(); });
  }
  function liga(itens, op) { op = op || {}; addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k' && !aberto && (!op.pode || op.pode())) { e.preventDefault(); abrir({ itens: itens() }); } }); }
  window.HRIrPara = { abrir: abrir, liga: liga, fechar: fechar, aberto: function () { return !!aberto; } };
})();
