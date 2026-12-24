/* orc-hr.js: põe a tela de Orçamento em ordem (23/12/2026). Não calcula nada e não troca nenhum id:
   só recolhe o que é opcional (mostrando o que está marcado), junta as medidas numa linha e
   deixa o valor e as ações logo no começo do resultado. Se este arquivo falhar, a tela antiga continua funcionando. */
(function () {
  'use strict';
  var COMUNS = /cozinha|banheiro|lavabo|gourmet|soleira|peitoril/i, aberto = {}, todos = {}, trava = false;
  function $(i) { return document.getElementById(i); }
  function limpo(t) { return String(t || '').replace(/[^\wÀ-ÿ°²&()\/.,:%$+\- ×]/g, '').replace(/\s+/g, ' ').trim(); }
  function dobra(cx, cab, chave, res, comeca) {
    if (!cx || !cab) return;
    if (!cab.classList.contains('oh-cab')) {
      cx.classList.add('oh-dobra'); cab.classList.add('oh-cab'); cab.setAttribute('role', 'button'); cab.tabIndex = 0;
      var s = document.createElement('span'); s.className = 'oh-res'; cab.appendChild(s);
      if (aberto[chave] === undefined) aberto[chave] = !!comeca;
      var troca = function (e) { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); aberto[chave] = !aberto[chave]; pinta(); };
      var pinta = function () { cx.classList.toggle('oh-aberto', aberto[chave]); cab.setAttribute('aria-expanded', aberto[chave] ? 'true' : 'false'); };
      cab.addEventListener('click', troca); cab.addEventListener('keydown', troca); pinta();
    }
    var r = cab.querySelector('.oh-res'), t = res || ''; if (r.textContent !== t) r.textContent = t;
    r.classList.toggle('tem', !!t && !/^(nenhum|normal|automático|não inclu|só para)/i.test(t));
  }
  // o que está marcado em cada grupo de serviço, lido do próprio orçamento
  function marcado(amb, titulo) {
    var sv = amb.svState || {}, l = [], defs = (typeof SV_DEFS !== 'undefined' && (SV_DEFS[amb.tipo] || SV_DEFS.Cozinha)) || [];
    defs.forEach(function (g) {
      if (limpo(g.g).toLowerCase() !== titulo.toLowerCase()) return;
      g.its.forEach(function (it) { var v = sv[it.k]; if (!v) return; var q = +(v.qty || v.q || 0); l.push((q > 1 && it.u !== 'livre' ? q + '× ' : '') + limpo(it.l)); });
    });
    if (/fixa/i.test(titulo) && !l.length) { if (sv.tubo) l.push((+sv.tubo.qty || 1) + '× Tubo metálico'); if (sv.cant) l.push((+sv.cant.qty || 1) + '× Perfil U'); if (sv.cant_balc || sv.balc_ac3) l.push('balcão'); if (!l.length && (sv.inst || sv.inst_c || sv.inst_tubo)) l.push('Instalação'); if (!l.length && amb._fixPend && amb._fixPend.tipoFix === 'nenhum') l.push('Apoiada, sem fixação'); }
    if (/rodap/i.test(titulo) && !l.length && sv.rodape) l.push('Incluído');
    if (/^bordas/i.test(titulo)) return 'Automático';
    if (/cuba/i.test(titulo) && amb.selCuba) l = [limpo(amb.selCuba.nm)];
    if (/acess/i.test(titulo)) { var n = Object.keys(amb.acState || {}).filter(function (k) { return amb.acState[k]; }).length; if (n) l.push(n === 1 ? '1 item' : n + ' itens'); }
    return l.join(', ');
  }
  function ambiente(cx, amb) {
    var tp = cx.querySelector('.amb-tipo');
    if (tp && !tp.querySelector('.oh-mais')) {
      var n = 0; tp.querySelectorAll('.amb-tip').forEach(function (b) { n++; if (COMUNS.test(b.dataset.ambTipo) && !/box|arm/i.test(b.dataset.ambTipo)) b.classList.add('oh-comum'); });
      var m = document.createElement('button'); m.type = 'button'; m.className = 'oh-mais';
      var pt = function () { tp.classList.toggle('oh-curto', !todos[amb.id]); m.textContent = todos[amb.id] ? 'Ver menos' : 'Ver todos (' + n + ')'; };
      m.addEventListener('click', function (e) { e.stopPropagation(); todos[amb.id] = !todos[amb.id]; pt(); }); tp.appendChild(m); pt();
    }
    cx.querySelectorAll('.peca').forEach(function (p) {
      var q = p.querySelector('input[id^="pq-"]'), w = p.querySelector('input[id^="pw-"]'), r = w && w.closest('.r2');
      if (q && r && !r.classList.contains('oh-med')) { var f = q.closest('.f'), pai = f.parentElement; r.appendChild(f); r.classList.add('oh-med'); if (pai !== r && !pai.children.length) pai.style.display = 'none'; var lb = f.querySelector('label'); if (lb) lb.textContent = 'Qtd.'; }
    });
    cx.querySelectorAll('[id^="bda-"]').forEach(function (b) {
      var d = b.firstElementChild, t = d && d.firstElementChild; if (!t || !/acabamento por lado/i.test(t.textContent)) return;
      var l = []; Array.prototype.forEach.call(d.children, function (li) { var on = li.querySelector('.bd-opt.on'), nm = li.querySelector('span'); if (on && nm && limpo(on.textContent) && !/^[-—]?$/.test(on.textContent.trim())) l.push(limpo(nm.textContent) + ': ' + limpo(on.textContent)); });
      d.classList.add('oh-lados'); dobra(d, t, 'lado' + b.id, l.join(', ') || 'Nenhum');
    });
    var bl = cx.querySelectorAll('.svblk');
    if (bl.length && !bl[0].parentElement.classList.contains('oh-lista')) {
      var lista = document.createElement('div'); lista.className = 'oh-lista'; bl[0].parentElement.insertBefore(lista, bl[0]);
      bl.forEach(function (x) { lista.appendChild(x); });
    }
    bl.forEach(function (x) { var c = x.querySelector('.svhd'); if (!c) return; var t = limpo((c.dataset.oh || (c.dataset.oh = c.textContent))); dobra(x, c, amb.id + t, marcado(amb, t) || 'Não incluído'); });
  }
  function secDe(re) { return Array.prototype.filter.call(document.querySelectorAll('#resArea>.sec'), function (s) { var c = s.querySelector(':scope>.sl'); return c && re.test(c.textContent); })[0]; }
  function resultado() {
    var ra = $('resArea'), pg = $('pg0'), ja = !!ra && ra.style.display !== 'none'; pg.classList.toggle('oh-calc', ja); if (!ja) return;
    if (!ra.querySelector('.oh-acoes')) {
      var a = document.createElement('div'); a.className = 'oh-acoes'; a.innerHTML = '<button type="button">Mandar para o cliente</button><button type="button">Gerar PDF</button><button type="button">Copiar texto</button>'; ra.appendChild(a);
      var b = a.children;
      b[0].addEventListener('click', function () { var h = $('helOrcBox') || $('formaPagSec'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      b[1].addEventListener('click', function () { $('btnPDF').click(); }); b[2].addEventListener('click', function () { $('btnCopy').click(); });
    }
    [[/^\W*Resultado/i, 'oh-det', true], [/urg[êe]ncia/i, 'oh-urg'], [/Texto WhatsApp/i, 'oh-txt'], [/Confer[êe]ncia/i, 'oh-conf'], [/Consultor/i, 'oh-cons']].forEach(function (x) {
      var s = ra.querySelector(':scope>.' + x[1]) || secDe(x[0]); if (!s) return; s.classList.add(x[1]); var r = '';
      if (x[1] === 'oh-urg') { var u = s.querySelector('.urg-pct-btn.on'); r = u ? limpo(u.textContent) : ''; }
      if (x[1] === 'oh-conf') { var m = /Margem estimada[\s\S]*?\(([-\d.,]+%)\)/.exec(s.textContent); r = m ? 'Margem ' + m[1] : 'Só para você'; }
      if (x[1] === 'oh-txt') s.querySelectorAll(':scope>.btn').forEach(function (b) { b.classList.add('oh-fica'); });
      dobra(s, s.querySelector(':scope>.sl'), x[1], r, x[2]);
    });
    var br = $('brindeSec'), bl = br && br.querySelector(':scope>label'); if (bl) { bl.style.display = ''; var nb = $('brindeLista'); dobra(br, bl, 'brinde', nb && nb.children.length ? nb.children.length + (nb.children.length > 1 ? ' itens' : ' item') : 'Nenhum'); }
    var p = $('orcModoPrazo'), v = $('orcModoVista'), lb = $('orcValorLabel');
    if (p && v && lb) { var vista = /vista/i.test(lb.textContent); p.classList.toggle('oh-on', !vista); v.classList.toggle('oh-on', vista); }
  }
  function total() {
    var c = $('btnCalc'), s = c && c.parentElement; if (!s) return; s.classList.add('oh-barra');
    var t = s.querySelector('.oh-tot'); if (!t) { t = document.createElement('div'); t.className = 'oh-tot'; s.insertBefore(t, c); }
    var m = 0, simples = true; ambientes.forEach(function (a) { if (/Instala|Capela|T[úu]mulo|Piscina/.test(a.tipo)) simples = false; (a.pecas || []).forEach(function (p) { m += (+p.w || 0) * (+p.h || 0) * (+p.q || 1) / 10000; }); });
    var h = simples && m > 0 ? '<b>' + m.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m²</b>de peças' : ''; if (t.dataset.h !== h) { t.dataset.h = h; t.innerHTML = h; }
  }
  function cliente() {
    var e = $('oEnd'), o = $('oObs'); if (!e || !o) return; var fe = e.closest('.f'), fo = o.closest('.f'), b = $('ohExtra');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'ohExtra'; b.className = 'oh-extra'; b.textContent = '+ Endereço e observações'; fe.parentElement.insertBefore(b, fe); b.addEventListener('click', function () { aberto.cli = true; cliente(); e.focus(); }); }
    var ver = aberto.cli || !!e.value || !!o.value || document.activeElement === e || document.activeElement === o;
    fe.classList.toggle('oh-some', !ver); fo.classList.toggle('oh-some', !ver); b.classList.toggle('oh-some', ver);
  }
  function arruma() {
    if (trava || typeof ambientes === 'undefined') return; trava = true;
    try { var cx = document.querySelectorAll('#ambientesList>.ambiente'); ambientes.forEach(function (a, i) { if (cx[i]) ambiente(cx[i], a); }); total(); cliente(); resultado(); } catch (e) { console.warn('[orc-hr]', e); }
    if (ob) ob.takeRecords(); trava = false;
  }
  // depois de calcular, mostra o valor (antes a tela voltava para o começo)
  var mostrar = 0;
  function rola() {
    var ra = $('resArea'), c = $('orcValorCard'), q = $('cbWrap'), pg = $('pg0'); if (!mostrar || Date.now() > mostrar || !ra || ra.style.display === 'none' || !c) return;
    var a = q && q.classList.contains('on') ? q : c;
    pg.scrollTo({ top: Math.max(0, a.getBoundingClientRect().top - pg.getBoundingClientRect().top + pg.scrollTop - 64), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  function mostra() { mostrar = Date.now() + 4000; setTimeout(rola, 500); setTimeout(rola, 1200); }
  var ob = null;
  function inicia() {
    var pg = $('pg0'), l = $('ambientesList'), ra = $('resArea'); if (!pg || !l || !ra) return;
    var ce = $('secCeara'), bc = $('btnCalc'); if (ce && bc && ce.nextElementSibling !== bc.parentElement) pg.insertBefore(ce, bc.parentElement);
    var cb = $('cbWrap'); if (cb) { pg.insertBefore(cb, ra); new MutationObserver(function () { if (cb.classList.contains('on')) setTimeout(rola, 180); setTimeout(rola, 900); }).observe(cb, { attributes: true, attributeFilter: ['class'] }); } // a pergunta "salvar o cliente?" aparece junto do valor
    if (bc) bc.addEventListener('click', mostra);
    ob = new MutationObserver(arruma); ob.observe(l, { childList: true, subtree: true }); ob.observe(ra, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'], characterData: true });
    pg.addEventListener('input', function () { total(); }); ['touchstart', 'wheel'].forEach(function (n) { pg.addEventListener(n, function () { mostrar = 0; }, { passive: true }); }); pg.addEventListener('click', function () { setTimeout(arruma, 0); });
    setInterval(function () { if (pg.classList.contains('on')) { total(); cliente(); } }, 1500);
    arruma();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicia); else inicia();
})();
