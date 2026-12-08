// app-funcoes-equipe.js — v1 (v521 do bot): 👷 Funções da equipe
// O que cada um faz (principal), onde só ajuda às vezes e o que a Helena APRENDEU com os serviços aprovados (60 dias).
// A Helena usa isso para entender as mensagens da equipe e dar o ponto certo. Dados no bot: /bot/equipe/funcoes
(function () {
  'use strict';
  if (window.__hrFuncEq) return; window.__hrFuncEq = true;
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function hdr(j) { var h = {}; try { h = _botHeaders() || {}; } catch (e) {} if (j) h['Content-Type'] = 'application/json'; return h; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso(t) { if (typeof toast === 'function') toast(t); else alert(t); }
  function api(corpo) {
    if (!base()) return Promise.reject(new Error('Bot não configurado no app.'));
    return fetch(base() + '/bot/equipe/funcoes', corpo ? { method: 'POST', headers: hdr(true), body: JSON.stringify(corpo) } : { headers: hdr() }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.erro || j.error || 'Erro ' + r.status); return j; });
    });
  }
  var ORDEM = ['corte', 'acabamento', '45', 'rebaixo', 'cuba', 'fabricacao', 'instalacao', 'entrega'];
  var NOME = { corte: '✂️ Corte', acabamento: '🪨 Acabamento', '45': '📐 45°', rebaixo: '⬇️ Rebaixo', cuba: '🚰 Cuba', fabricacao: '🔧 Fabricação', instalacao: '🏠 Instalação', entrega: '🚚 Entrega' };
  var st = { d: null, ed: {} };

  var CSS = '#hrFEq{position:fixed;inset:0;z-index:9990;background:#0a0908;color:#efe9dc;display:flex;flex-direction:column;font-family:Outfit,inherit}'
    + '#hrFEq *{box-sizing:border-box}'
    + '.feq-top{display:flex;align-items:center;gap:10px;padding:12px;padding-top:max(12px,env(safe-area-inset-top));background:linear-gradient(180deg,rgba(26,22,14,.96),rgba(14,12,9,.92));border-bottom:1px solid rgba(201,168,76,.18)}'
    + '.feq-top b{font-family:"Cormorant Garamond",serif;font-size:1.35rem;color:#f0d78c}.feq-sub{font-size:.72rem;color:#9a917e}'
    + '.feq-ic{background:rgba(201,168,76,.08);border:1px solid rgba(201,168,76,.22);color:#e8c96a;min-width:38px;height:38px;border-radius:12px;font-size:1rem;cursor:pointer;flex:none;padding:0 8px}'
    + '.feq-body{flex:1;overflow-y:auto;padding:12px 12px 40px;display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));align-content:start}'
    + '.feq-card{border-radius:16px;padding:13px;background:linear-gradient(135deg,rgba(255,255,255,.045),rgba(255,255,255,.012));border:1px solid rgba(255,255,255,.08)}'
    + '.feq-nm{font-weight:800;color:#f0d78c;font-size:1.05rem;display:flex;justify-content:space-between;align-items:center}'
    + '.feq-lb{font-size:.68rem;color:#9a917e;text-transform:uppercase;letter-spacing:.06em;margin:10px 0 5px}'
    + '.feq-chips{display:flex;flex-wrap:wrap;gap:6px}'
    + '.feq-chips button{padding:7px 10px;border-radius:20px;border:1px solid rgba(255,255,255,.12);background:transparent;color:#9a917e;font-size:.76rem;font-weight:700;cursor:pointer}'
    + '.feq-chips button.on{background:rgba(201,168,76,.18);border-color:rgba(201,168,76,.6);color:#f0d78c}'
    + '.feq-chips button.aj{background:rgba(96,165,250,.14);border-color:rgba(96,165,250,.5);color:#bcd7ff}'
    + '.feq-bar{display:flex;align-items:center;gap:8px;font-size:.74rem;margin:4px 0}.feq-bar span{width:92px;color:#c9bfa6}'
    + '.feq-bar i{flex:1;height:8px;border-radius:6px;background:rgba(255,255,255,.06);overflow:hidden;display:block}.feq-bar i b{display:block;height:100%;background:linear-gradient(90deg,#c9a84c,#f0d78c)}'
    + '.feq-bar em{width:34px;text-align:right;font-style:normal;color:#9a917e}'
    + '.feq-apr{font-size:.74rem;color:#9ff0c6;margin-top:6px}.feq-vz{font-size:.74rem;color:#9a917e}'
    + '.feq-sv{width:100%;margin-top:12px;padding:11px;border-radius:12px;border:none;font-weight:800;background:linear-gradient(135deg,#c9a84c,#f0d78c);color:#1a1408;cursor:pointer}'
    + '.feq-sv:disabled{opacity:.35}.feq-dica{grid-column:1/-1;font-size:.76rem;color:#c9bfa6;line-height:1.5;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}';

  function el(id) { return document.getElementById(id); }
  function fechar() { var r = el('hrFEq'); if (r) r.remove(); }
  function edDe(p) { if (!st.ed[p.id]) st.ed[p.id] = { funcoes: (p.funcoes || []).slice(), ajuda: (p.ajuda || []).slice(), mud: false }; return st.ed[p.id]; }

  function render() {
    var r = el('hrFEq'); if (!r) return;
    var h = '<div class="feq-top"><button class="feq-ic" data-a="x">←</button><div style="flex:1"><b>Funções da equipe</b><div class="feq-sub">A Helena usa isso para entender cada mensagem e dar o ponto certo</div></div><button class="feq-ic" data-a="r">↻</button></div><div class="feq-body">';
    if (!st.d) h += '<div class="feq-vz">Carregando…</div>';
    else {
      h += '<div class="feq-dica">Toque uma vez: <b style="color:#f0d78c">função principal</b> (recebe esse serviço). Toque de novo: <b style="color:#bcd7ff">só ajuda às vezes</b> (conta ponto, mas o serviço não vai para ele). Toque de novo: tira.<br>Embaixo, o que cada um <b>realmente fez</b> nos serviços que você aprovou nos últimos 60 dias. A Helena aprende com isso.</div>';
      (st.d.equipe || []).forEach(function (p) {
        var e = edDe(p), tot = p.tot || 0;
        h += '<div class="feq-card"><div class="feq-nm">' + esc(p.nome) + '<small class="feq-vz">' + tot + ' etapa(s) aprovada(s)</small></div><div class="feq-lb">O que faz</div><div class="feq-chips">';
        ORDEM.forEach(function (k) { var on = e.funcoes.indexOf(k) >= 0, aj = e.ajuda.indexOf(k) >= 0; h += '<button data-a="t" data-id="' + esc(p.id) + '" data-k="' + k + '" class="' + (on ? 'on' : aj ? 'aj' : '') + '">' + NOME[k] + (aj ? ' · ajuda' : '') + '</button>'; });
        h += '</div><div class="feq-lb">O que fez de verdade (60 dias)</div>';
        var ks = Object.keys(p.feito || {}).sort(function (a, b) { return p.feito[b] - p.feito[a]; });
        if (!ks.length) h += '<div class="feq-vz">Ainda sem etapas aprovadas.</div>';
        ks.forEach(function (k) { var pc = tot ? Math.round(p.feito[k] / tot * 100) : 0; h += '<div class="feq-bar"><span>' + esc(k.split(' (')[0]) + '</span><i><b style="width:' + pc + '%"></b></i><em>' + pc + '%</em></div>'; });
        if ((p.aprendido || []).length) h += '<div class="feq-apr">🧠 A Helena aprendeu que ele também faz: ' + esc(p.aprendido.join(', ')) + '</div>';
        h += '<button class="feq-sv" data-a="s" data-id="' + esc(p.id) + '"' + (e.mud ? '' : ' disabled') + '>Salvar ' + esc(p.nome) + '</button></div>';
      });
    }
    r.innerHTML = h + '</div>';
  }
  function carregar() { return api().then(function (j) { st.d = j; st.ed = {}; render(); }).catch(function (e) { st.d = { equipe: [] }; render(); aviso(e.message); }); }
  function abrir() {
    if (!el('feqCss')) { var s = document.createElement('style'); s.id = 'feqCss'; s.textContent = CSS; document.head.appendChild(s); }
    fechar(); var r = document.createElement('div'); r.id = 'hrFEq'; document.body.appendChild(r);
    st.d = null; render();
    r.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-a]'); if (!t) return;
      var a = t.getAttribute('data-a'), id = t.getAttribute('data-id');
      if (a === 'x') return fechar();
      if (a === 'r') { st.d = null; render(); return carregar(); }
      var p = ((st.d && st.d.equipe) || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (!p) return;
      var e = edDe(p);
      if (a === 't') { // principal → ajuda → nada
        var k = t.getAttribute('data-k'), i = e.funcoes.indexOf(k), j = e.ajuda.indexOf(k);
        if (i >= 0) { e.funcoes.splice(i, 1); e.ajuda.push(k); } else if (j >= 0) e.ajuda.splice(j, 1); else e.funcoes.push(k);
        e.mud = true; return render();
      }
      if (a === 's') { t.disabled = true; return api({ id: p.id, funcoes: e.funcoes, ajuda: e.ajuda }).then(function () { aviso('✅ Funções de ' + p.nome + ' salvas. A Helena já usa.'); return carregar(); }).catch(function (er) { t.disabled = false; aviso(er.message); }); }
    });
    carregar();
  }
  window.abrirFuncoesEquipe = abrir;
})();
