/* padrao-hr.js — camada do Padrão HR no app (princípio 53 + menu legível). Desligar: localStorage.hr_padrao_off = '1' */
(function () {
  'use strict';
  try { if (localStorage.getItem('hr_padrao_off') === '1') { var l = document.querySelector('link[href^="padrao-hr.css"]'); if (l) l.remove(); return; } } catch (e) {}
  var S = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="hr-ic" aria-hidden="true"';
  var IC = {
    inicio: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    vendas: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
    producao: '<path d="M3 20V10l5 3V10l5 3V6l8 4v10z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
    dinheiro: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9v.01M17.5 15v.01"/>',
    equipe: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.4-.2 4 1.2 4.5 4.4"/>',
    helena: '<path d="M4 12a8 8 0 1 1 3.2 6.4L4 19.5l1.1-3.1A7.9 7.9 0 0 1 4 12z"/><path d="M9 11h.01M12 11h.01M15 11h.01"/>',
    mais: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>'
  };
  var nav, marca;
  function icones() {
    nav = document.getElementById('nav'); if (!nav || !nav.querySelector('.mn-ni')) return false;
    nav.querySelectorAll('.mn-ni').forEach(function (n) { var k = n.getAttribute('data-mn'), i = n.querySelector('.ni-i'); if (IC[k] && i && !i.querySelector('svg')) i.innerHTML = '<svg ' + S + '>' + IC[k] + '</svg>'; });
    if (!marca) { marca = document.createElement('span'); marca.className = 'hr-marca'; nav.insertBefore(marca, nav.firstChild); }
    move(); new MutationObserver(move).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', move);
    return true;
  }
  function move() {
    if (!marca || !nav) return; var on = [].filter.call(nav.querySelectorAll('.mn-ni.on'), function (x) { return x.offsetWidth; })[0]; // Equipe e Helena ficam dentro de Mais no celular
    if (on !== move.ult) { move.ult = on; mostra(true); } // trocou de página: a barra volta
    if (!on) { marca.style.opacity = '0'; return; }
    marca.style.opacity = '1'; marca.style.width = on.offsetWidth + 'px'; marca.style.transform = 'translateX(' + on.offsetLeft + 'px)';
  }
  // encolhe ao rolar (as páginas rolam dentro de .pg)
  var cel = matchMedia('(max-width: 899px)'), reduz = matchMedia('(prefers-reduced-motion: reduce)'), ult = new WeakMap(), acum = 0, baixa = false;
  function mostra(v) { if (baixa === !v || !nav) return; baixa = !v; nav.classList.toggle('hr-encolhe', baixa); document.body.classList.toggle('hr-barra-baixa', baixa); }
  document.addEventListener('scroll', function (e) {
    var el = e.target === document ? document.scrollingElement : e.target; if (!cel.matches || !el || !el.classList || !(el.classList.contains('pg') || el === document.scrollingElement)) return;
    var y = el.scrollTop, d = y - (ult.get(el) || 0); ult.set(el, y);
    if (y < 80 || y + el.clientHeight >= el.scrollHeight - 30) { acum = 0; return mostra(true); }
    acum = (d > 0) === (acum > 0) ? acum + d : d;
    if (acum > 24) mostra(false); else if (acum < -14) mostra(true);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var it = e.target.closest && e.target.closest('#nav .mn-ni'); if (!it || reduz.matches) return;
    it.classList.remove('hr-pula'); void it.offsetWidth; it.classList.add('hr-pula'); setTimeout(function () { it.classList.remove('hr-pula'); }, 400);
  }, true);
  (function tenta(n) { if (!icones() && n < 40) setTimeout(function () { tenta(n + 1); }, 300); })(0);
})();
