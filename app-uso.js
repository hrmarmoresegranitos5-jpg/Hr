// app-uso.js — v1 (09/12/2026): estuda quais botões do app são usados e esconde os que o dono escolher.
// Conta cada toque (e quais botões apareceram na tela), junta celular + PC no bot, e em Config → "📊 Botões usados"
// mostra do menos para o mais usado, com "Esconder". Escondidos somem do app; dá para mostrar de novo a qualquer hora.
(function () {
  var K = 'hr_uso_v1', D, ocultos = {}, sujo = false;
  try { D = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
  if (!D || !D.it) D = { desde: Date.now(), it: {}, dev: Math.random().toString(36).slice(2, 10) };
  try { (JSON.parse(localStorage.getItem('hr_uso_ocultos') || '[]')).forEach(function (k) { ocultos[k] = 1; }); } catch (e) {}
  function salvar() { try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {} }
  var SEL = 'button,[onclick],.ni,.sp-cat-btn,.cfgtab,[role=button]';
  function texto(el) { return String(el.innerText || el.textContent || '').replace(/[\u{1F000}-\u{1FFFF}☀-➿️‍]/gu, '').replace(/\s+/g, ' ').trim(); }
  function tela(el) { var p = el.closest('.pg[id],[id^=hp],[id$=Md],[id$=Modal],.modal[id],.sheet[id]'); return p ? p.id : 'app'; }
  function chave(el) {
    var t = texto(el); if (t.length < 2 || t.length > 45) return null;
    if (/\d{2}[\/:]\d{2}|R\$|\d{3,}|^\d+$/.test(t)) return null; // valores, datas e nomes que mudam: não contam
    if (/^(salvar|cancelar|fechar|ok|confirmar|voltar|enviar|sim|nao|não|x|×|limpar|definir|continuar|proximo|próximo|anterior|tentar de novo|atualizar|entrar|sair)\b/i.test(t)) return null; // botões de sempre: nunca escondidos
    return { k: tela(el) + '|' + t.toLowerCase(), t: t, s: tela(el) };
  }
  function reg(c, toque) {
    var x = D.it[c.k] || (D.it[c.k] = { n: 0, u: 0, v: 0, t: c.t, s: c.s });
    if (toque) { x.n++; x.u = Date.now(); } x.v = Date.now(); sujo = true;
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest(SEL); if (!el || el.closest('#hrUsoTela')) return;
    var c = chave(el); if (c) reg(c, true);
    setTimeout(varrer, 600);
  }, true);
  // botões que apareceram na tela (para saber os que NUNCA são tocados)
  var ultVarre = 0;
  function varrer() {
    if (Date.now() - ultVarre < 1500) return; ultVarre = Date.now();
    var l = document.querySelectorAll(SEL);
    for (var i = 0; i < l.length && i < 400; i++) { var el = l[i]; if (!el.offsetParent || el.closest('#hrUsoTela')) continue; var c = chave(el); if (!c) continue; if (!D.it[c.k]) reg(c, false); else if (Date.now() - D.it[c.k].v > 3600000) { D.it[c.k].v = Date.now(); sujo = true; } }
  }
  // esconder
  function aplicar() {
    if (document.body.classList.contains('hrUsoTodos')) return;
    var l = document.querySelectorAll(SEL);
    for (var i = 0; i < l.length; i++) { var el = l[i]; if (el.closest('#hrUsoTela')) continue; var c = chave(el); var esc = !!(c && ocultos[c.k]); if (esc && el.style.display !== 'none') { el.dataset.hrUso = '1'; el.style.display = 'none'; } else if (!esc && el.dataset.hrUso) { delete el.dataset.hrUso; el.style.display = ''; } }
  }
  var agend = 0; new MutationObserver(function () { if (agend) return; agend = setTimeout(function () { agend = 0; aplicar(); }, 120); }).observe(document.documentElement, { childList: true, subtree: true });
  // sincroniza com o bot (celular + PC juntos)
  function bot() { try { var c = JSON.parse(localStorage.getItem('hr_bot_cfg') || '{}'); return c.url && c.key ? c : null; } catch (e) { return null; } }
  function hdr() { var c = bot(); return { 'Content-Type': 'application/json', 'x-bot-key': c ? c.key : '' }; }
  function base() { var c = bot(); return c ? String(c.url).replace(/\/$/, '') : ''; }
  function sinc(forcar) {
    if (!bot() || (!sujo && !forcar)) return Promise.resolve(null);
    sujo = false; salvar();
    return fetch(base() + '/bot/uso', { method: 'POST', headers: hdr(), body: JSON.stringify({ dev: D.dev, desde: D.desde, itens: D.it }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && Array.isArray(j.ocultos)) { ocultos = {}; j.ocultos.forEach(function (k) { ocultos[k] = 1; }); try { localStorage.setItem('hr_uso_ocultos', JSON.stringify(j.ocultos)); } catch (e) {} aplicar(); }
      return j;
    }).catch(function () { sujo = true; return null; });
  }
  setInterval(function () { salvar(); sinc(false); }, 120000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { salvar(); sinc(false); } });
  setTimeout(function () { varrer(); sinc(true); }, 5000);
  setInterval(function () { if (!document.hidden) { ultVarre = 0; varrer(); } }, 10000); // o que está na tela, mesmo sem toque

  // tela "Botões usados"
  var NOMES_TELA = { app: 'Geral' };
  function nomeTela(id) { if (NOMES_TELA[id]) return NOMES_TELA[id]; var e = document.getElementById(id), h = e && e.querySelector('.htitle'); var t = h ? texto(h) : ''; return (NOMES_TELA[id] = t || id); }
  function dd(ts) { if (!ts) return 'nunca'; var d = Math.floor((Date.now() - ts) / 86400000); return d < 1 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function abrir() {
    var v = document.getElementById('hrUsoTela'); if (v) v.remove();
    v = document.createElement('div'); v.id = 'hrUsoTela';
    v.style.cssText = 'position:fixed;inset:0;z-index:9997;background:#0b0b11;color:#fff;overflow:auto;font-family:Outfit,sans-serif;';
    v.innerHTML = '<div style="max-width:560px;margin:0 auto;padding:16px 14px 40px;"><div style="display:flex;gap:10px;align-items:center;"><button id="huX" style="width:40px;height:40px;border-radius:12px;border:1px solid #333;background:none;color:#fff;font-size:1.1rem;">←</button><b style="font-size:1.15rem;flex:1;">📊 Botões usados</b></div><div id="huL" style="margin-top:14px;color:#999;font-size:.85rem;">Juntando o celular e o computador…</div></div>';
    document.body.appendChild(v); document.body.classList.add('hrUsoTodos');
    v.querySelector('#huX').onclick = function () { v.remove(); document.body.classList.remove('hrUsoTodos'); aplicar(); };
    salvar(); sujo = true;
    sinc(true).then(function (j) { desenhar(j && j.ok ? j : { desde: D.desde, itens: D.it, ocultos: Object.keys(ocultos) }); });
  }
  var filtro = 'pouco';
  function desenhar(j) {
    var L = document.getElementById('huL'); if (!L) return;
    var dias = Math.max(1, Math.floor((Date.now() - (j.desde || Date.now())) / 86400000)), pronto = dias >= 14;
    var arr = Object.keys(j.itens || {}).map(function (k) { var x = j.itens[k]; return { k: k, n: x.n, u: x.u, t: x.t, s: x.s, oc: (j.ocultos || []).indexOf(k) >= 0 }; });
    arr.sort(function (a, b) { return (a.oc - b.oc) || (a.n - b.n) || String(a.t).localeCompare(String(b.t)); });
    var nunca = arr.filter(function (x) { return x.n === 0 && !x.oc; }), poucos = arr.filter(function (x) { return x.n > 0 && x.n <= 2 && !x.oc; }), escondidos = arr.filter(function (x) { return x.oc; });
    var lista = filtro === 'pouco' ? nunca.concat(poucos) : filtro === 'esc' ? escondidos : arr.slice().sort(function (a, b) { return b.n - a.n; });
    var chip = function (id, t) { return '<button data-f="' + id + '" style="padding:8px 12px;border-radius:20px;border:1px solid ' + (filtro === id ? '#C9A84C' : '#333') + ';background:' + (filtro === id ? 'rgba(201,168,76,.15)' : 'none') + ';color:' + (filtro === id ? '#C9A84C' : '#bbb') + ';font-size:.78rem;font-weight:700;">' + t + '</button>'; };
    L.innerHTML = '<div style="padding:12px 14px;border-radius:14px;background:' + (pronto ? 'rgba(74,222,128,.08)' : 'rgba(251,191,36,.08)') + ';border:1px solid ' + (pronto ? 'rgba(74,222,128,.3)' : 'rgba(251,191,36,.3)') + ';color:#ddd;font-size:.82rem;line-height:1.5;">'
      + (pronto ? '✅ ' + dias + ' dias de uso estudados. Os botões que ninguém tocou já podem ser escondidos.' : '⏳ Estudando há ' + dias + ' dia' + (dias > 1 ? 's' : '') + '. Use o app normalmente; com 14 dias a lista fica confiável. Já dá para esconder o que o senhor tem certeza que não usa.')
      + '<br><b style="color:#fff;">' + nunca.length + '</b> nunca tocados · <b style="color:#fff;">' + poucos.length + '</b> tocados 1 ou 2 vezes · <b style="color:#fff;">' + escondidos.length + '</b> escondidos</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0;">' + chip('pouco', 'Pouco usados') + chip('todos', 'Todos') + chip('esc', 'Escondidos') + '</div>'
      + (filtro === 'pouco' && pronto && nunca.length ? '<button id="huTodos" style="width:100%;padding:13px;border-radius:12px;border:none;background:#C9A84C;color:#000;font-weight:800;font-size:.9rem;margin-bottom:12px;">Esconder os ' + nunca.length + ' nunca tocados</button>' : '')
      + (lista.length ? lista.slice(0, 300).map(function (x) {
        return '<div style="display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid #23232e;border-radius:12px;margin-bottom:7px;background:#12121a;' + (x.oc ? 'opacity:.6;' : '') + '">'
          + '<div style="flex:1;min-width:0;"><div style="font-weight:700;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(x.t) + '</div><div style="font-size:.72rem;color:#888;">' + esc(nomeTela(x.s)) + ' · ' + (x.n ? x.n + ' toque' + (x.n > 1 ? 's' : '') + ' · último ' + dd(x.u) : 'nunca tocado') + '</div></div>'
          + '<button data-k="' + esc(x.k) + '" style="padding:8px 12px;border-radius:10px;border:1px solid ' + (x.oc ? '#4ade80' : '#f87171') + ';background:none;color:' + (x.oc ? '#4ade80' : '#f87171') + ';font-size:.76rem;font-weight:800;white-space:nowrap;">' + (x.oc ? 'Mostrar' : 'Esconder') + '</button></div>';
      }).join('') : '<div style="color:#888;font-size:.85rem;padding:20px 0;text-align:center;">Nada aqui.</div>');
    L.onclick = async function (ev) {
      var f = ev.target.closest('[data-f]'); if (f) { filtro = f.getAttribute('data-f'); desenhar(j); return; }
      var lista2 = Object.keys(ocultos);
      if (ev.target.closest('#huTodos')) { if (!(await hrPergunta('Esconder ' + nunca.length + ' botões que ninguém tocou em ' + dias + ' dias? Dá para mostrar de novo aqui.'))) return; nunca.forEach(function (x) { if (lista2.indexOf(x.k) < 0) lista2.push(x.k); }); }
      else { var b = ev.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k'), i = lista2.indexOf(k); if (i >= 0) lista2.splice(i, 1); else lista2.push(k); }
      ocultos = {}; lista2.forEach(function (k) { ocultos[k] = 1; }); try { localStorage.setItem('hr_uso_ocultos', JSON.stringify(lista2)); } catch (e) {}
      j.ocultos = lista2; desenhar(j);
      if (bot()) fetch(base() + '/bot/uso/ocultar', { method: 'POST', headers: hdr(), body: JSON.stringify({ ocultos: lista2 }) }).catch(function () {});
    };
  }
  // entrada em Config
  function botaoConfig() {
    var pg = document.getElementById('pg6'); if (!pg || document.getElementById('hrUsoBt')) return;
    var tabs = document.getElementById('cfgTabs'); if (!tabs) return;
    var b = document.createElement('button'); b.id = 'hrUsoBt'; b.type = 'button';
    b.style.cssText = 'margin:10px 14px 0;padding:12px;border-radius:12px;border:1px solid rgba(201,168,76,.45);background:rgba(201,168,76,.08);color:#C9A84C;font-weight:800;font-size:.85rem;font-family:Outfit,sans-serif;';
    b.textContent = '📊 Botões usados (esconder o que não uso)';
    b.onclick = abrir; tabs.parentNode.insertBefore(b, tabs);
  }
  botaoConfig(); setTimeout(botaoConfig, 3000);
  window.HRUso = { abrir: abrir, dados: function () { return D; } };
})();
