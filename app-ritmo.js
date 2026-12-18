// app-ritmo.js v1 — deixa a rolagem e as animações lisas no celular
// O app tem dezenas de rotinas que acordam a cada 0,15–2 s (botões que se colocam sozinhos, resumos, etc.).
// Enquanto o dedo está na tela ou a página está rolando, essas rotinas curtas esperam: o celular usa a força
// toda para desenhar a tela. Com o app em segundo plano, elas também dormem. Nada se perde: na próxima volta
// do relógio, sem toque, elas rodam normalmente.
(function () {
  'use strict';
  if (window.__hrRitmo) return; window.__hrRitmo = true;
  var ocupadoAte = 0;
  function mexeu() { ocupadoAte = Date.now() + 450; }
  ['touchstart', 'touchmove', 'wheel', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, mexeu, { passive: true, capture: true }); });
  window.addEventListener('scroll', mexeu, { passive: true, capture: true });
  window.addEventListener('touchend', function () { ocupadoAte = Date.now() + 250; }, { passive: true, capture: true });
  window.HRMexendoDedo = function () { return Date.now() < ocupadoAte; };

  var orig = window.setInterval;
  window.setInterval = function (fn, ms) {
    var t = +ms || 0;
    if (typeof fn !== 'function' || t >= 3000) return orig.apply(window, arguments);
    var extra = Array.prototype.slice.call(arguments, 2);
    return orig.call(window, function () {
      if (document.hidden || Date.now() < ocupadoAte) return;
      return fn.apply(this, extra);
    }, t);
  };
})();
