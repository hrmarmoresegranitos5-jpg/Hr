/* app-sync-tudo.js (02/01/2027): leva para os outros aparelhos o que ficava preso em um só:
   equipe (RH), clientes, estoque, compra programada, insumos, desenhos, túmulos e histórico do extrato.
   Cada registro vai sozinho para hr/<código>/x/<lista>/<id> = { u: hora do servidor, v: conteúdo, o: aparelho } ou { u, d: 1 } (excluído).
   Assim um aparelho nunca grava a lista inteira por cima da do outro. Regras de conflito:
     · só um lado mudou → vale esse lado;   · os dois mudaram → vale a mudança mais nova;
     · primeiro encontro (sem histórico) → nada é apagado; no mesmo registro vale o celular, e a outra versão fica guardada em xAntigo.
   Lista que sumiu inteira do aparelho (memória limpa) não conta como exclusão: volta da nuvem.
   Orçamentos, agenda, financeiro, boletos, notas, visitas e configurações continuam no SYNC do app-core. */
(function () {
  'use strict';
  var RH = ['hr_funcionarios', 'hr_registros', 'hr_pagamentos', 'hr_ocorrencias', 'hr_excecoes', 'hr_advertencias', 'hr_he_acrescimos', 'hr_creditos', 'hr_banco_horas', 'hr_he_aprovacoes', 'hr_he_pagos', 'hr_he_bonificacoes'];
  var LISTAS = RH.concat(['hr_clientes', 'hr_estoque', 'hrdb_cp_compras', 'hrdb_cp_pagamentos', 'hrdb_cp_reajustes', 'hrdb_cp_historico', 'hrdb_cp_config', 'hrdb_cp_funcionarios', 'hr_insumos', 'hr_notas', 'hr_desenhos', 'hr_tum_hist', 'hr_extrato_hist', 'hr_extrato_regras', 'hr_fila_cfg', 'hr_c', 'hr_lembretes', 'hr_tum_cfg']);
  var UNICO = { hrdb_cp_config: 1, hrdb_cp_funcionarios: 1, hr_fila_cfg: 1, hr_tum_cfg: 1 }; // um registro só
  var NOME = { hr_funcionarios: 'Funcionários', hr_registros: 'Ponto', hr_pagamentos: 'Pagamentos e vales', hr_clientes: 'Clientes', hr_estoque: 'Estoque', hrdb_cp_compras: 'Compra programada', hr_insumos: 'Insumos', hr_desenhos: 'Desenhos', hr_c: 'Contratos' };
  var balcao = document.documentElement.classList.contains('balcao'), usa = LISTAS.filter(function (k) { return !balcao || RH.indexOf(k) < 0; }); // o tablet do balcão não recebe salário nem Pix da equipe
  var desvio = +ler('hr_desvio') || 0; window.HR_DESVIO = desvio;
  var agora = function () { return Date.now() + (window.HR_DESVIO || 0); };
  function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function tipo() { return window.HR_CENTRAL || (matchMedia('(pointer:fine)').matches && innerWidth >= 900) ? 'pc' : Math.min(screen.width, screen.height) >= 600 ? 'tablet' : 'celular'; }
  var PESO = { celular: 3, tablet: 2, pc: 1 };
  function hash(s) { var a = 0xdeadbeef, b = 0x41c6ce57, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  var cod = function (id) { return encodeURIComponent(String(id)).replace(/\./g, '%2E') || '%00'; }, dec = function (c) { try { return decodeURIComponent(c); } catch (e) { return c; } };
  function ordena(v) { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(ordena); var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = ordena(v[k]); }); return o; }
  var marca = function (txt) { try { return hash(JSON.stringify(ordena(JSON.parse(txt)))); } catch (e) { return hash(txt); } }; // a ordem dos campos não conta como mudança

  // texto guardado → { forma, itens: { id: texto do registro } }; null = não existe ou não dá para dividir
  function abrir(k, txt) {
    if (txt == null || txt === '') return null; var v; try { v = JSON.parse(txt); } catch (e) { return null; } if (v == null || typeof v !== 'object') return null;
    if (UNICO[k]) return { forma: 'um', itens: { _: JSON.stringify(v) } };
    var o = {}; if (Array.isArray(v)) { if (k === 'hr_c') { v.forEach(function (c) { if (c && c.qid != null) o[c.qid] = JSON.stringify(c); }); return { forma: 'lista', itens: o, ordem: v.map(function (x) { return x && String(x.qid); }) }; } // contrato: um por orçamento
      for (var i = 0; i < v.length; i++) { if (!v[i] || v[i].id == null) { if (!v[i]) continue; v[i].id = 'h' + marca(JSON.stringify(v[i])); } o[v[i].id] = JSON.stringify(v[i]); } return { forma: 'lista', itens: o, ordem: v.map(function (x) { return x && String(x.id); }) }; }
    Object.keys(v).forEach(function (id) { o[id] = JSON.stringify(v[id]); }); return { forma: 'mapa', itens: o };
  }
  var LISTA = { hr_clientes: 1, hr_estoque: 1, hrdb_cp_compras: 1, hrdb_cp_pagamentos: 1, hrdb_cp_reajustes: 1, hrdb_cp_historico: 1, hr_notas: 1, hr_desenhos: 1, hr_tum_hist: 1, hr_extrato_hist: 1, hr_he_bonificacoes: 1, hr_c: 1, hr_lembretes: 1 };
  function fechar(k, L) {
    if (UNICO[k]) return L.itens._; var id, v;
    if (LISTA[k]) { var ord = (L.ordem || []).filter(function (x) { return L.itens[x] !== undefined; }), tem = {}; ord.forEach(function (x) { tem[x] = 1; }); var novos = Object.keys(L.itens).filter(function (x) { return !tem[x]; }); return '[' + novos.concat(ord).map(function (x) { return L.itens[x]; }).join(',') + ']'; }
    v = []; for (id in L.itens) v.push(JSON.stringify(id) + ':' + L.itens[id]); return '{' + v.join(',') + '}';
  }

  // memória do que já foi combinado com a nuvem (IndexedDB, para não ocupar o espaço do app)
  var B = {}, banco = null, pronto = new Promise(function (ok) {
    try { var r = indexedDB.open('hr-sync-tudo', 1); r.onupgradeneeded = function () { r.result.createObjectStore('b'); }; r.onerror = function () { ok(); };
      r.onsuccess = function () { banco = r.result; var q = banco.transaction('b').objectStore('b'), c = q.openCursor(); c.onsuccess = function () { var x = c.result; if (!x) return ok(); B[x.key] = x.value; x.continue(); }; c.onerror = function () { ok(); }; }; setTimeout(ok, 4000); } catch (e) { ok(); }
  });
  function guardaB(k) { if (!banco) return; try { banco.transaction('b', 'readwrite').objectStore('b').put(B[k], k); } catch (e) { console.warn('[sync]', e); } }

  var R = null, visto = {}, rodando = false, ligadoEm = '', enviados = 0, recebidos = 0, erro = '';
  var eu = function () { return ler('hr_aparelho_id') || 'x'; };

  // duas importações do mesmo ponto em aparelhos diferentes criam registros com números diferentes: fica um só, igual nos dois lados
  function semDobra(k, L) {
    var fora = [], g = {}, id, x;
    if (k === 'hr_registros') {
      for (id in L.itens) { x = JSON.parse(L.itens[id]); if (!x || !x.data || x.funcionarioId == null) continue; (g[x.funcionarioId + '|' + x.data] = g[x.funcionarioId + '|' + x.data] || []).push([id, x]); }
      Object.keys(g).forEach(function (c) {
        var l = g[c]; if (l.length < 2) return; l.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
        var cel = function (r) { return r[1].origem === 'ponto-celular'; }, vale = function (r) { return +r[1].horas > 0 || (r[1].tipo && r[1].tipo !== 'normal') || r[1].entrada; }, fica = l.filter(function (r) { return !cel(r) && vale(r); })[0] || l.filter(vale)[0] || l[0];
        l.forEach(function (r) { if (r === fica) return; if (cel(r) || (r[1].entrada === fica[1].entrada && r[1].saida === fica[1].saida && (r[1].tipo || '') === (fica[1].tipo || '') && r[1].loteId === fica[1].loteId)) fora.push(r[0]); });
      });
    } else if (k === 'hr_pagamentos') { // vale do WhatsApp que celular e computador lançaram ao mesmo tempo
      for (id in L.itens) { x = JSON.parse(L.itens[id]); if (x && /^Vale pedido pelo WhatsApp/.test(x.obs || '')) { var c0 = [x.funcionarioId, x.data, x.valor, x.obs].join('|'); (g[c0] = g[c0] || []).push([id, x]); } }
      Object.keys(g).forEach(function (c) { var l = g[c]; if (l.length < 2) return; l.sort(function (a, b) { return (/^vale_/.test(b[0]) - /^vale_/.test(a[0])) || (a[0] < b[0] ? -1 : 1); }); l.slice(1).forEach(function (r) { if (Math.abs(new Date(r[1].criadoEm) - new Date(l[0][1].criadoEm)) < 6e5) fora.push(r[0]); }); });
      if (fora.length && typeof DB !== 'undefined') { var tira = (DB.t || []).filter(function (t) { return t && fora.indexOf(t._rhPagId) >= 0; }); tira.forEach(function (t) { DB.marcarExcluido('t', t.id); }); if (tira.length) { DB.t = DB.t.filter(function (t) { return tira.indexOf(t) < 0; }); setTimeout(function () { DB.sv(); }, 0); } }
    } else if (k === 'hr_clientes') {
      var nm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); }, t8 = function (t) { t = String(t || '').replace(/\D/g, ''); return t.length >= 8 ? t.slice(-8) : ''; };
      for (id in L.itens) { x = JSON.parse(L.itens[id]); var n = nm(x && x.nome); if (n.length > 2) (g[n] = g[n] || []).push([id, x]); }
      Object.keys(g).forEach(function (c) {
        var l = g[c]; if (l.length < 2) return; l.sort(function (a, b) { return (+a[0] || 0) - (+b[0] || 0) || (a[0] < b[0] ? -1 : 1); });
        var fones = {}; l.forEach(function (r) { var f = t8(r[1].tel); if (f) fones[f] = 1; }); if (Object.keys(fones).length > 1) return; // mesmo nome e telefones diferentes: são duas pessoas
        var f = l[0][1]; l.slice(1).forEach(function (r) { Object.keys(r[1]).forEach(function (p) { if (p !== 'id' && (f[p] == null || f[p] === '') && r[1][p] != null && r[1][p] !== '') f[p] = r[1][p]; }); fora.push(r[0]); }); L.itens[l[0][0]] = JSON.stringify(f);
      });
    }
    fora.forEach(function (i) { delete L.itens[i]; }); return fora.length;
  }

  function liga2() { return !!R && SYNC.on && SYNC.db; }
  function roda() {
    if (rodando) return; rodando = true;
    return pronto.then(function () {
      var manda = {}, n = 0, mudou = {}, antigo = {}, houve = false, liga = !!R && SYNC.on && SYNC.db && Date.now() > espera;
      usa.forEach(function (k) {
        var txt = ler(k), rem = (R && R[k]) || {}, temR = R && Object.keys(rem).length, chaveV = (txt || '') + (R ? '|' + (rem.__v || '') : '');
        if (!temR && txt == null) return;
        if (visto[k] === txt && !mexeu[k]) return; // nada novo dos dois lados
        var L = abrir(k, txt), sumiu = !L; if (txt && !L) return; // texto estragado: não mexe
        L = L || { itens: {} }; var b = B[k] || (B[k] = {}), id, gravou = false, trocou = false, ids = {};
        for (id in L.itens) ids[id] = 1; for (id in b) ids[id] = 1; if (temR) Object.keys(rem).forEach(function (c) { ids[dec(c)] = 1; });
        for (id in ids) {
          var l = L.itens[id], x = b[id], r = temR ? rem[cod(id)] : undefined, h = l === undefined ? '' : marca(l);
          var meu = x ? h !== x.h && !(l === undefined && sumiu) : l !== undefined, deles = r && (!x || r.u !== x.u);
          if (x && x.p && !(r && r.u === x.p)) { meu = true; if (!x.m) x.m = x.p; } // mandou, mas o app fechou antes de a nuvem confirmar
          if (meu && x && !x.m) { x.m = agora(); gravou = true; } else if (meu && !x) { x = b[id] = { h: null, u: 0, m: agora(), n: 1 }; gravou = true; }
          if (!meu && x && x.m) { delete x.m; gravou = true; }
          if (!liga) continue;
          if (l === undefined && sumiu && x && r && !r.d) deles = true; // memória limpa: traz de volta
          if (!meu && !deles) { if (!r && x && l !== undefined) meu = true; else continue; }
          if (deles && meu) {
            var igual = r.d ? l === undefined : l !== undefined && marca(r.v) === h;
            if (igual) { b[id] = { h: h, u: r.u }; gravou = true; continue; }
            if (x.n) { // primeiro encontro
              if (!r.d && (PESO[tipo()] || 0) > (PESO[r.o] || 0)) { deles = false; antigo[k + '/' + cod(id) + '/' + (r.o || 'x')] = r; } else { if (l !== undefined) antigo[k + '/' + cod(id) + '/' + tipo()] = { u: agora(), v: l, o: tipo() }; meu = false; }
            } else if ((x.m || 0) >= r.u) deles = false; else meu = false;
          }
          if (deles && !meu) {
            if (r.d) { if (l !== undefined) { delete L.itens[id]; trocou = true; } b[id] = { h: '', u: r.u }; }
            else { if (l === undefined || marca(r.v) !== h) { L.itens[id] = r.v; trocou = true; } b[id] = { h: marca(r.v), u: r.u }; }
            recebidos++; gravou = true;
          } else if (meu) {
            var u = Math.max(agora(), r ? r.u + 1 : 0); manda[k + '/' + cod(id)] = l === undefined ? { u: u, d: 1, o: tipo() } : { u: u, v: l, o: tipo() };
            b[id] = { h: h, u: u, p: u }; n++; gravou = true;
          }
        }
        if (trocou) { semDobra(k, L); var novo = fechar(k, L); try { localStorage.setItem(k, novo); visto[k] = null; mudou[k] = 1; houve = true; } catch (e) { erro = 'Memória cheia neste aparelho'; B[k] = {}; return; } } else visto[k] = txt;
        if (liga) mexeu[k] = 0; if (gravou) guardaB(k);
      });
      if (n) { enviados += n; var ks = Object.keys(manda), ref = SYNC.db.ref('hr/' + SYNC.code + '/x'), i; for (i = 0; i < ks.length; i += 400) { var p = {}; ks.slice(i, i + 400).forEach(function (c) { p[c] = manda[c]; }); ref.update(p).then(confirma.bind(null, p)).catch(falhou); } }
      if (Object.keys(antigo).length) SYNC.db.ref('hr/' + SYNC.code + '/xAntigo').update(antigo).catch(function () {});
      if (houve) { dispatchEvent(new CustomEvent('hr-sincronizou', { detail: mudou })); redesenha(mudou); setTimeout(roda, 300); } // o que foi juntado (ex.: cliente repetido) vai para os outros
      if (liga2()) semOrfao();
      if (n || houve) carimba();
    }).catch(function (e) { console.warn('[sync]', e); }).then(function () { rodando = false; });
  }
  var mexeu = {};
  // pagamento da equipe excluído (ou repetido e retirado) em qualquer aparelho: o gasto ligado a ele sai do Dinheiro, mesmo que chegue depois
  function semOrfao() {
    var r = R && R.hr_pagamentos; if (!r || typeof DB === 'undefined' || balcao) return;
    var fora = (DB.t || []).filter(function (t) { var x = t && t._rhPagId && r[cod(t._rhPagId)]; return x && x.d; }); if (!fora.length) return;
    fora.forEach(function (t) { DB.marcarExcluido('t', t.id); }); DB.t = DB.t.filter(function (t) { return fora.indexOf(t) < 0; }); DB.sv(); try { renderFin(); } catch (e) {}
  }
  var espera = 0;
  function confirma(p) { erro = ''; var m = {}; Object.keys(p).forEach(function (c) { var i = c.indexOf('/'), k = c.slice(0, i), x = B[k] && B[k][dec(c.slice(i + 1))]; if (x && x.p === p[c].u) { delete x.p; m[k] = 1; } }); Object.keys(m).forEach(guardaB); }
  // a nuvem recusou: continua marcado como não enviado e tenta de novo em 5 minutos
  function falhou(e) { espera = Date.now() + 3e5; setTimeout(function () { usa.forEach(function (k) { mexeu[k] = 1; }); roda(); }, 301e3); erro = (e && e.code) === 'PERMISSION_DENIED' ? 'Este e-mail não tem permissão' : 'Não consegui enviar'; console.warn('[sync]', e); }

  function redesenha(m) {
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var on = function (n) { var p = document.getElementById('pg' + n); return p && p.classList.contains('on'); };
    try { if (on(30) && RH.some(function (k) { return m[k]; }) && window.HR_FUNC && HR_FUNC.renderPaginaFuncionarios) HR_FUNC.renderPaginaFuncionarios(); } catch (e) {}
    try { if (on(40) && m.hr_clientes && window.hcRecarregar) hcRecarregar(); } catch (e) {}
  }

  // liga quando o SYNC do app entra
  function liga() {
    if (!window.SYNC_ && typeof SYNC === 'undefined') return; if (!SYNC.on || !SYNC.db || !SYNC.code) { if (ligadoEm) { ligadoEm = ''; R = null; } return; }
    if (ligadoEm === SYNC.code) return; ligadoEm = SYNC.code; var base = SYNC.db.ref('hr/' + SYNC.code);
    try { SYNC.db.ref('.info/serverTimeOffset').on('value', function (s) { var v = +s.val() || 0; window.HR_DESVIO = v; try { localStorage.setItem('hr_desvio', Math.round(v)); } catch (e) {} }); } catch (e) {}
    SYNC.db.ref('hr/' + SYNC.code + '/x').on('value', function (s) { R = s.val() || {}; usa.forEach(function (k) { mexeu[k] = 1; }); clearTimeout(liga.t); liga.t = setTimeout(roda, 250); }, falhou);
    SYNC.db.ref('hr/' + SYNC.code + '/aparelhos').on('value', function (s) { ap = s.val() || {}; if (document.getElementById('hrApar')) pinta(); }); carimba();
  }

  // ── Aparelhos sincronizados ──
  var ap = {}, NUCLEO = { q: 'Orçamentos', j: 'Agenda', t: 'Dinheiro', b: 'Boletos', n: 'Anotações', v: 'Visitas' };
  function retrato() {
    var o = {}; Object.keys(NUCLEO).forEach(function (k) { var l = (DB[k] || []).filter(function (x) { return x && x.id != null; }).map(function (x) { var c = Object.assign({}, x); delete c._up; Object.keys(c).forEach(function (p) { if (c[p] == null || (typeof c[p] === 'object' && !Object.keys(c[p]).length)) delete c[p]; }); return x.id + ':' + marca(JSON.stringify(c)); }).sort(); o[k] = l.length + '·' + hash(l.join()); });
    usa.forEach(function (k) { var L = abrir(k, ler(k)), l = L ? Object.keys(L.itens).sort().map(function (i) { return i + ':' + marca(L.itens[i]); }) : []; o[k] = l.length + '·' + hash(l.join()); }); return o;
  }
  function carimba() {
    clearTimeout(carimba.t); carimba.t = setTimeout(function () {
      if (!SYNC.on || !SYNC.db) return; var r = retrato(), m = {}; Object.keys(r).forEach(function (k) { m[k] = r[k]; });
      SYNC.db.ref('hr/' + SYNC.code + '/aparelhos/' + cod(eu())).update({ tipo: tipo(), nome: ler('hr_ap_nome') || '', ver: window.HR_VERSAO || '', em: agora(), r: m, balcao: balcao }).catch(function () {});
    }, 2500);
  }
  function quando(t) { var s = Math.max(0, Math.round((agora() - t) / 1000)); return s < 90 ? 'agora' : s < 5400 ? 'há ' + Math.round(s / 60) + ' min' : s < 129600 ? 'há ' + Math.round(s / 3600) + ' h' : 'há ' + Math.round(s / 86400) + ' dias'; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function pinta() {
    var d = document.getElementById('hrApar'); if (!d) return; var c = d.querySelector('.hra-l'), eus = cod(eu()), m = retrato(), h = '', T = { celular: 'Celular', tablet: 'Tablet', pc: 'Computador' };
    if (!SYNC.on) { c.innerHTML = '<div class="hra-i"><b>Este aparelho não está ligado na nuvem</b><small>Entre com a sua conta Google em Mais, Configurações, Sincronização. Faça isso nos três aparelhos, com a mesma conta.</small></div>'; return; }
    var l = Object.keys(ap).filter(function (k) { return ap[k] && ap[k].em && agora() - ap[k].em < 45 * 864e5; }).sort(function (a, b) { return a === eus ? -1 : b === eus ? 1 : ap[b].em - ap[a].em; });
    l.forEach(function (k) {
      var x = ap[k], sou = k === eus, r = x.r || {}, dif = sou ? [] : Object.keys(Object.assign({}, NUCLEO, NOME)).filter(function (i) { return r[i] !== undefined && m[i] !== undefined && r[i] !== m[i]; }), velha = x.ver && +x.ver < +window.HR_VERSAO;
      h += '<div class="hra-i' + (sou || !dif.length && !velha ? ' ok' : ' dif') + '"><b>' + esc(x.nome || T[x.tipo] || 'Aparelho') + (sou ? ' (este aqui)' : '') + '</b><em>' + (sou ? (navigator.onLine ? 'ligado' : 'sem internet') : dif.length ? 'diferente' : velha ? 'atualizar' : 'igual') + '</em><small>' + (x.balcao ? 'Modo balcão, não recebe a equipe. ' : '') + 'Versão ' + esc(x.ver) + ' · ' + (sou ? (erro || 'tudo enviado') : 'visto ' + quando(x.em)) + '</small>'
        + (dif.length ? '<small>Falta igualar: ' + dif.map(function (i) { return (NUCLEO[i] || NOME[i]) + ' (aqui ' + m[i].split('·')[0] + ', lá ' + r[i].split('·')[0] + ')'; }).join(', ') + '. Abra o app nesse aparelho com internet e espere alguns segundos.</small>' : '') + (velha ? '<small>Está com a versão antiga. Abra lá Mais, Atualizar o aplicativo.</small>' : '') + '</div>';
    });
    if (l.length < 2) h += '<div class="hra-i"><small>Só este aparelho apareceu até agora. Abra o app atualizado no tablet e no computador, com a mesma conta Google.</small></div>';
    c.innerHTML = h;
  }
  window.hrAparelhos = function () {
    var v = document.getElementById('hrApar'); if (v) v.remove(); var d = document.createElement('div'); d.id = 'hrApar'; d.className = 'hrq on';
    d.innerHTML = '<div class="hrq-c" role="dialog" aria-modal="true" aria-labelledby="hra-t"><h2 id="hra-t">Aparelhos sincronizados</h2><div class="hra-l"></div><div class="hrq-b"><button type="button" class="hrq-n" data-n>Dar nome a este</button><button type="button" class="hrq-s" data-f>Fechar</button></div></div>';
    d.onclick = function (e) { if (e.target === d || e.target.closest('[data-f]')) d.remove(); else if (e.target.closest('[data-n]')) { d.remove(); hrTexto('Nome deste aparelho (ex.: Tablet da loja):', ler('hr_ap_nome') || '').then(function (t) { if (t != null) { try { localStorage.setItem('hr_ap_nome', t.trim().slice(0, 30)); } catch (x) {} carimba(); } hrAparelhos(); }); } };
    document.body.append(d); pinta(); carimba(); roda();
  };
  window.HRSync = { roda: roda, retrato: retrato, liga: liga, estado: function () { return { on: !!ligadoEm, enviados: enviados, recebidos: recebidos, erro: erro, desvio: window.HR_DESVIO }; }, _tipo: function (t) { tipo = function () { return t; }; } };
  if (typeof DB !== 'undefined' && DB.sv) { var sv0 = DB.sv; DB.sv = function () { var r = sv0.apply(this, arguments); carimba(); return r; }; }
  setInterval(function () { liga(); roda(); }, 4000); setInterval(carimba, 5 * 6e4);
  document.addEventListener('visibilitychange', function () { liga(); roda(); }); addEventListener('online', function () { roda(); }); addEventListener('pagehide', function () { roda(); }); setTimeout(liga, 1500);
})();
