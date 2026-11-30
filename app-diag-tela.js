// app-diag-tela.js — v1: DIAGNÓSTICO DE TELA PRETA
// Se a página aberta não aparece (algo cobre a tela, ou ela ficou sem tamanho/conteúdo),
// mostra uma caixinha com o motivo e um botão para tirar o que está por cima.
// Também guarda os últimos erros do console para aparecerem na caixa.
(function () {
  'use strict';
  if (window.__hrDiagTela) return; window.__hrDiagTela = true;
  var erros = [];
  var ce = console.error;
  console.error = function () { try { erros.push(Array.prototype.map.call(arguments, function (a) { return a && a.message ? a.message : String(a); }).join(' ').slice(0, 160)); if (erros.length > 6) erros.shift(); } catch (e) {} return ce.apply(console, arguments); };
  window.addEventListener('error', function (ev) { try { erros.push('ERRO: ' + (ev.message || '') + ' @' + String(ev.filename || '').split('/').pop().split('?')[0] + ':' + (ev.lineno || 0)); if (erros.length > 6) erros.shift(); } catch (e) {} });
  window.addEventListener('unhandledrejection', function (ev) { try { var r = ev.reason; erros.push('PROMISE: ' + String((r && r.message) || r).slice(0, 140)); if (erros.length > 6) erros.shift(); } catch (e) {} });

  function desc(el) {
    if (!el || el === document) return '(nada)';
    var s = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
    var cs = getComputedStyle(el); return s + ' [z=' + cs.zIndex + ' pos=' + cs.position + ' bg=' + cs.backgroundColor + ']';
  }
  // uma tela aberta de propósito por cima (Produção, Clientes...) tem conteúdo; a que cobre tudo de preto, não
  function ehTelaLegitima(el, pg) { var r = el; while (r && r.parentElement && r.parentElement !== document.body && !r.parentElement.contains(pg)) r = r.parentElement; if (!r || r === document.body || r.contains(pg)) return false; return ((r.innerText || '').replace(/\s+/g, '').length > 30); }
  function checar(forcar) {
    try {
      if (!forcar && document.body.classList.contains('func-mode')) return; // tela da equipe tem outro layout
      var pg = document.querySelector('.pg.on');
      if (document.getElementById('mnSheet') || document.querySelector('.ov.on')) return; // tem uma folha/modal aberta de propósito
      var x = innerWidth / 2, y = innerHeight * 0.45, topo = document.elementFromPoint(x, y);
      var info = [], problema = false;
      if (!pg) { info.push('Nenhuma página ativa (.pg.on).'); problema = true; }
      else {
        var r = pg.getBoundingClientRect(), cs = getComputedStyle(pg);
        info.push('Página: #' + pg.id + ' · ' + Math.round(r.width) + '×' + Math.round(r.height) + ' em y=' + Math.round(r.top) + ' · display=' + cs.display + ' · opacity=' + cs.opacity + ' · visibility=' + cs.visibility);
        info.push('Texto na página: ' + (pg.innerText || '').replace(/\s+/g, ' ').trim().length + ' letras · filhos: ' + pg.children.length);
        if (r.height < 40 || r.width < 40 || cs.opacity === '0' || cs.visibility === 'hidden') problema = true;
        if (!(pg.innerText || '').trim()) problema = true;
        if (topo && !pg.contains(topo) && !ehTelaLegitima(topo, pg)) { problema = true; info.push('Por cima, no meio da tela: ' + desc(topo)); var p = topo.parentElement; if (p) info.push('…dentro de: ' + desc(p)); }
        var par = pg.parentElement; if (par) { var rp = par.getBoundingClientRect(); info.push('Caixa da página: ' + desc(par) + ' ' + Math.round(rp.width) + '×' + Math.round(rp.height)); }
      }
      if (!problema && !forcar) { var bx = document.getElementById('dgTela'); if (bx) bx.remove(); return; }
      mostrar(info, topo, pg);
    } catch (e) { mostrar(['Diagnóstico falhou: ' + e.message], null, null); }
  }
  function mostrar(info, topo, pg) {
    var v = document.getElementById('dgTela'); if (v) v.remove();
    var d = document.createElement('div'); d.id = 'dgTela';
    d.style.cssText = 'position:fixed;left:10px;right:10px;top:90px;z-index:2147483647;background:#fff8e6;color:#2a2318;border:2px solid #c9a84c;border-radius:14px;padding:12px;font:12.5px/1.4 system-ui,sans-serif;max-height:60vh;overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.6)';
    var linhas = info.concat(erros.length ? ['— Últimos erros —'].concat(erros) : ['(nenhum erro registrado)']);
    d.innerHTML = '<b style="font-size:14px">Diagnóstico da tela (versão ' + (window.APP_BUILD_VERSION || '?') + ')</b><div style="margin:6px 0;white-space:pre-wrap;word-break:break-word">' + linhas.map(function (l) { return String(l).replace(/</g, '&lt;'); }).join('\n') + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (topo && pg && !pg.contains(topo) && topo !== document.body && topo !== document.documentElement ? '<button id="dgTirar" style="flex:1;padding:10px;border-radius:10px;border:0;background:#1c1915;color:#f0d78c;font-weight:700">Tirar o que está por cima</button>' : '') + '<button id="dgX" style="flex:1;padding:10px;border-radius:10px;border:1px solid #c9a84c;background:#fff;font-weight:700">Fechar</button></div>'
      + '<div style="margin-top:6px;color:#7a705e">Tire um print desta caixa e mande para o desenvolvedor.</div>';
    document.body.appendChild(d);
    var t = document.getElementById('dgTirar'); if (t) t.onclick = function () { var el = topo; while (el && el.parentElement && el.parentElement !== document.body && !el.parentElement.contains(pg)) el = el.parentElement; if (el) { el.setAttribute('data-dg-oculto', '1'); el.style.setProperty('display', 'none', 'important'); } d.remove(); setTimeout(function () { checar(false); }, 400); };
    document.getElementById('dgX').onclick = function () { d.remove(); window.__dgFechado = Date.now(); };
  }
  window.diagTela = function () { checar(true); };
  function ciclo() { if (!window.__dgFechado || Date.now() - window.__dgFechado > 60000) checar(false); }
  setTimeout(ciclo, 5000); setInterval(ciclo, 6000);
  document.addEventListener('click', function () { setTimeout(ciclo, 1200); }, true);
})();
