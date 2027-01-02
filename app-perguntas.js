/* app-perguntas.js: janela de perguntas do app no Padrão HR (02/01/2027), no lugar da janelinha cinza do navegador.
   await hrPergunta('Excluir este lançamento?')  → true ou false
   await hrTexto('Valor (R$):', '10')            → o que a pessoa escreveu, ou null se desistiu
   hrAviso('Arquivo inválido.')                  → recado com um botão; window.alert usa este
   A primeira frase vira o título e o nome do botão sai dela ("Excluir…" → Excluir). Ação sem volta pede para segurar. */
(function () {
  'use strict';
  var fila = Promise.resolve(), aberta = null;
  var limpa = function (t) { t = String(t == null ? '' : t); return (window.HRPinta && HRPinta.plural ? HRPinta.plural(t) : t).replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, '').replace(/ — /g, ': ').replace(/[ \t]+/g, ' ').replace(/(^|\n) +/g, '$1').trim(); };
  function partes(t) {
    t = limpa(t); var i = t.indexOf('\n'), a = i > 0 ? t.slice(0, i) : t, b = i > 0 ? t.slice(i).trim() : '';
    if (a.length > 64) { var m = a.match(/^(.{12,}?[?!.])\s+(.+)$/); if (m) { a = m[1]; b = m[2] + (b ? '\n' + b : ''); } }
    if (a.length > 110 && !b) { b = a; a = ''; }
    return { t: a.replace(/:$/, ''), x: b };
  }
  var VERBO = /^(Excluir|Apagar|Remover|Desfazer|Desconectar|Desativar|Desligar|Restaurar|Enviar|Mandar|Marcar|Confirmar|Aprovar|Recusar|Limpar|Sair|Trocar|Levar|Registrar|Juntar|Gerar|Corrigir|Assumir|Usar|Voltar|Esconder|Lançar|Salvar|Adicionar)\b/i;
  function jeito(txt) {
    var v = txt.match(VERBO), nome = v ? v[1].charAt(0).toUpperCase() + v[1].slice(1).toLowerCase() : 'Sim', semVolta = /apagar tudo|todos os \d+ registros|apagar.{0,12}todos/i.test(txt);
    if (/toque em ok/i.test(txt)) nome = 'OK';
    return { nome: nome, perigo: semVolta || /^(Excluir|Apagar|Remover|Desconectar|Desativar|Recusar)$/.test(nome) || /confirmar falta|marcar falta/i.test(txt), segura: semVolta };
  }
  function janela(o) {
    return new Promise(function (ok) {
      var volta = document.activeElement, p = partes(o.texto), f = document.createElement('div'), fim = false, j = o.tipo === 'sim' ? jeito(limpa(o.texto)) : { nome: o.tipo === 'aviso' ? 'Entendi' : 'Pronto' };
      f.className = 'hrq'; f.innerHTML = '<form class="hrq-c" role="alertdialog" aria-modal="true" aria-labelledby="hrq-t" novalidate><h2 id="hrq-t"></h2><p></p><div class="hrq-b"></div></form>';
      var c = f.firstChild, h = c.querySelector('h2'), x = c.querySelector('p'), bs = c.querySelector('.hrq-b'), inp = null;
      h.textContent = p.t; h.hidden = !p.t; x.textContent = p.x; x.hidden = !p.x;
      if (o.tipo === 'texto') {
        inp = document.createElement('input'); var q = limpa(o.texto), v = o.valor == null ? '' : String(o.valor); inp.type = /AAAA-MM-DD/.test(q) ? 'date' : 'text'; if (inp.type === 'date') h.textContent = 'Data';
        inp.inputMode = /whatsapp|ddd/i.test(q) ? 'tel' : /R\$|%|\(cm\)|quantos dias|digite o número/i.test(q) ? 'decimal' : 'text'; inp.value = v; inp.autocomplete = 'off'; inp.setAttribute('aria-labelledby', 'hrq-t'); c.insertBefore(inp, bs);
      }
      function sai(r) {
        if (fim) return; fim = true; aberta = null; removeEventListener('keydown', tecla, true); f.classList.add('sai'); setTimeout(function () { f.remove(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 170);
        if (volta && volta.isConnected && volta.focus) try { volta.focus({ preventScroll: true }); } catch (e) {}
        ok(r);
      }
      var sim = function () { sai(o.tipo === 'texto' ? inp.value : true); }, nao = function () { sai(o.tipo === 'texto' ? null : false); };
      if (o.tipo !== 'aviso') { var n = document.createElement('button'); n.type = 'button'; n.className = 'hrq-n'; n.textContent = 'Cancelar'; n.onclick = nao; bs.append(n); }
      var s = document.createElement('button'); s.type = j.segura ? 'button' : 'submit'; s.className = 'hrq-s' + (j.perigo ? ' perigo' : '') + (j.segura ? ' segura' : ''); s.textContent = j.segura ? 'Segure para ' + j.nome.toLowerCase() : j.nome; bs.append(s);
      if (j.segura) { var t0 = 0, larga = function () { clearTimeout(t0); s.classList.remove('indo'); }; s.onpointerdown = function () { s.classList.add('indo'); t0 = setTimeout(sim, 1100); }; s.onpointerup = s.onpointerleave = s.onpointercancel = larga; s.oncontextmenu = function (e) { e.preventDefault(); }; s.onkeydown = function (e) { if (e.key === 'Enter' && !e.repeat) { s.classList.add('indo'); t0 = setTimeout(sim, 1100); } }; s.onkeyup = larga; }
      c.onsubmit = function (e) { e.preventDefault(); if (!j.segura) sim(); };
      // o toque aqui dentro não pode chegar nas telas de trás
      ['click', 'pointerdown', 'mousedown', 'touchstart'].forEach(function (k) { f.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
      var nasceu = Date.now(); f.addEventListener('click', function (e) { if (e.target === f && Date.now() - nasceu > 350) nao(); });
      function tecla(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return nao(); }
        if (e.key === 'Tab') { var l = [].slice.call(c.querySelectorAll('input,button')), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
        if (!f.contains(document.activeElement)) e.stopPropagation();
      }
      addEventListener('keydown', tecla, true); document.body.append(f); aberta = f; requestAnimationFrame(function () { f.classList.add('on'); });
      if (inp) { inp.focus({ preventScroll: true }); if (inp.type !== 'date') inp.select(); } else (j.perigo ? bs.firstChild : s).focus({ preventScroll: true });
    });
  }
  function poe(o) { var r = fila.then(function () { return janela(o); }); fila = r.catch(function () {}); return r; } // uma por vez
  window.hrPergunta = function (t) { return poe({ tipo: 'sim', texto: t }); };
  window.hrTexto = function (t, v) { return poe({ tipo: 'texto', texto: t, valor: v }); };
  window.hrAviso = function (t) { return poe({ tipo: 'aviso', texto: t }); };
  window.alert = function (t) { window.hrAviso(t); };
  window.hrPerguntaAberta = function () { return !!aberta; };
})();
