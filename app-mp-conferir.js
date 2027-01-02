// app-mp-conferir.js: CONFERIR O MERCADO PAGO EM GRUPO (janeiro/2027)
// Três listas: o que já está no app (ou é um boleto em aberto), gastos juntos por quem recebeu, e entradas.
// Marca vários, escolhe a categoria uma vez e resolve todos. Nada é lançado nem ligado sem o toque do dono.
// Carregar DEPOIS de app-mercadopago.js, app-boletos.js e app-financas.js.
(function () {
  'use strict';
  var ID = 'mpConf', S = { aba: '', sel: {}, cat: '', vai: false, fez: 0, visto: {} };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dias(a, b) { return Math.round((Date.parse(a + 'T12:00:00') - Date.parse(b + 'T12:00:00')) / 864e5); }
  function soma(l) { return l.reduce(function (s, m) { return s + (+m.valor || 0); }, 0); }
  function dm(d) { return String(d).slice(8, 10) + '/' + String(d).slice(5, 7); }
  function nome(m) { var t = String(m.descr || '').replace(/^pix enviado( para)?\s*/i, '').replace(/^\d{2}:\d{2}$/, '').trim(); return /^(payment|pagamento|payout)?$/i.test(t) ? '' : t; }
  function titulo(m) { var h = (String(m.descr || '').match(/\b\d{2}:\d{2}\b/) || [''])[0]; return nome(m) || (m.sentido === 'in' ? 'Recebido, sem nome' : 'Pix enviado, sem nome' + (h ? ' (' + h + ')' : '')); }

  // mesmo valor e quase o mesmo dia; só vem marcado quando um só combina com um só
  function casar(P) {
    var L = [], T = (DB.t || []).filter(function (t) { return t && (t.type === 'in' || t.type === 'out') && t.date && !t.mpxH && !t.mpId && !t._extId && t.fpag !== 'dinheiro' && !/mercado ?pago|dinheiro|esp[eé]cie/i.test(t.desc || ''); });
    var B = (DB.b || []).filter(function (b) { return b && b.tipo === 'pagar' && b.status !== 'pago' && b.status !== 'cancelado' && b.venc && +b.valor > 0; });
    P.forEach(function (m) {
      T.forEach(function (t) { var d = Math.abs(dias(t.date, m.data)); if (t.type === m.sentido && String(t.mpxNao || '').indexOf(m.data) < 0 && Math.abs(t.value - m.valor) < 0.011 && d <= 2) L.push({ m: m, t: t, d: d, k: 't' + t.id }); });
      if (m.sentido === 'out') B.forEach(function (b) { var d = Math.abs(dias(b.venc, m.data)); if (Math.abs(b.valor - m.valor) < 0.011 && d <= 20) L.push({ m: m, b: b, d: d + 3, k: 'b' + b.id }); });
    });
    var nm = {}, nk = {}; L.forEach(function (x) { nm[x.m.h] = (nm[x.m.h] || 0) + 1; nk[x.k] = (nk[x.k] || 0) + 1; });
    var um = {}, uk = {}, out = [];
    L.sort(function (a, b) { return a.d - b.d; }).forEach(function (x) { if (um[x.m.h] || uk[x.k]) return; um[x.m.h] = uk[x.k] = 1; x.certo = !!x.t && nm[x.m.h] === 1 && nk[x.k] === 1 && x.d <= 1; out.push(x); });
    return out.sort(function (a, b) { return a.m.data < b.m.data ? 1 : -1; });
  }
  function dados() {
    var P = hrMPDados.pendentes(), C = casar(P).filter(function (x) { return !S.visto['n' + x.m.h]; }), ja = {}; C.forEach(function (x) { ja[x.m.h] = x; });
    var R = P.filter(function (m) { return !ja[m.h]; }), G = {}, gs = [];
    R.filter(function (m) { return m.sentido === 'out'; }).forEach(function (m) { var n = nome(m), k = n ? norm(n) : ''; if (!G[k]) { G[k] = { k: k, nome: n, l: [] }; gs.push(G[k]); } G[k].l.push(m); });
    gs.sort(function (a, b) { return (a.k ? 0 : 1) - (b.k ? 0 : 1) || b.l.length - a.l.length || soma(b.l) - soma(a.l); }); // sem nome por último
    return { P: P, ja: C, grupos: gs, out: R.filter(function (m) { return m.sentido === 'out'; }), ent: R.filter(function (m) { return m.sentido === 'in'; }) };
  }

  var CSS = '#mpConf{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}'
    + '#mpConf .mc-f{display:flex;flex-direction:column;background:var(--hr-fundo,#0a0d0d);color:var(--tx);width:100%;max-width:600px;height:92vh;height:92dvh;border-radius:22px 22px 0 0;border-top:1px solid var(--hr-linha);overflow:hidden}'
    + '@media(min-width:800px){#mpConf{align-items:center}#mpConf .mc-f{border-radius:22px;border:1px solid var(--hr-linha);height:86vh}}'
    + '#mpConf .mc-h{display:flex;gap:12px;align-items:flex-start;padding:18px 16px 12px}#mpConf h2{margin:0;flex:1;font-size:1.15rem;font-weight:800}#mpConf h2 p{margin:3px 0 0;font-size:.82rem;font-weight:400;color:var(--t3)}'
    + '#mpConf button{font-family:inherit;color:var(--tx);cursor:pointer}#mpConf .mc-x{width:44px;height:44px;flex:none;border-radius:50%;border:1px solid var(--hr-linha);background:none;font-size:1.1rem}'
    + '#mpConf .mc-a{display:flex;gap:4px;margin:0 16px 10px;padding:4px;border-radius:16px;background:var(--hr-campo);border:1px solid var(--hr-linha)}#mpConf .mc-a button{flex:1;min-width:0;min-height:44px;border:0;border-radius:12px;background:none;font-weight:600;font-size:.82rem}#mpConf .mc-a button[aria-pressed=true]{background:var(--a);color:var(--a-t)}'
    + '#mpConf .mc-l{flex:1;overflow:auto;padding:0 16px 16px;overscroll-behavior:contain}#mpConf .mc-d{margin:2px 0 12px;font-size:.82rem;line-height:1.45;color:var(--t3)}'
    + '#mpConf .mc-g{border:1px solid var(--hr-linha);border-radius:16px;background:var(--hr-campo);margin-bottom:10px;overflow:hidden}'
    + '#mpConf .mc-i{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:10px 14px;border:0;background:none;text-align:left}#mpConf .mc-i+.mc-i{border-top:1px solid var(--hr-linha)}#mpConf .mc-i>span{flex:1;min-width:0;overflow-wrap:anywhere;font-size:.88rem;font-weight:600}#mpConf small{display:block;margin-top:2px;font-size:.76rem;font-weight:400;color:var(--t3)}#mpConf .mc-i>b{white-space:nowrap;font-size:.88rem}#mpConf .mc-i.s{min-height:48px}#mpConf .mc-i.s>span,#mpConf .mc-i.s>b{font-size:.82rem;font-weight:400}'
    + '#mpConf i{flex:none;width:24px;height:24px;border-radius:8px;border:2px solid var(--t3);display:grid;place-items:center}#mpConf [aria-checked=true]>i,#mpConf [aria-checked=mixed]>i{background:var(--a);border-color:var(--a)}#mpConf [aria-checked=true]>i:after{content:"";width:11px;height:5px;border:solid var(--a-t);border-width:0 0 2.5px 2.5px;transform:rotate(-45deg) translate(1px,-1px)}#mpConf [aria-checked=mixed]>i:after{content:"";width:10px;height:2.5px;background:var(--a-t)}'
    + '#mpConf .mc-b{border-top:1px solid var(--hr-linha);padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:var(--hr-fundo,#0a0d0d)}#mpConf .mc-cs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}#mpConf .mc-cs button{min-height:44px;padding:8px 12px;border-radius:99px;border:1px solid var(--hr-linha);background:none;font-weight:600;font-size:.8rem}#mpConf .mc-cs button[aria-pressed=true]{background:var(--a);color:var(--a-t);border-color:transparent}'
    + '#mpConf .mc-bs{display:flex;gap:8px}#mpConf .mc-bt{flex:1;min-height:52px;border-radius:14px;border:1px solid var(--hr-linha);background:none;font-weight:600;font-size:.88rem}#mpConf .mc-bt.p{flex:2;background:var(--a);color:var(--a-t);border-color:transparent;font-weight:700}#mpConf .mc-bt[disabled]{opacity:.6}'
    + '#mpConf button:focus-visible{outline:2px solid var(--a);outline-offset:-2px}#mpConf .mc-v{text-align:center;padding:48px 20px;color:var(--t3);font-size:.9rem;line-height:1.5}#mpConf .mc-v b{display:block;color:var(--tx);font-size:1.05rem;margin-bottom:4px}';

  function item(m, tit, sub, cls) { return '<button type="button" role="checkbox" aria-checked="' + !!S.sel[m.h] + '" class="mc-i ' + (cls || '') + '" data-mc="m:' + esc(m.h) + '"><i></i><span>' + tit + (sub ? '<small>' + sub + '</small>' : '') + '</span><b>R$ ' + fm(m.valor) + '</b></button>'; }
  function vazio(t, s) { return '<div class="mc-v"><b>' + t + '</b>' + s + '</div>'; }
  function visiveis(d) { return S.aba === 'ja' ? d.ja.map(function (x) { return x.m; }) : S.aba === 'ent' ? d.ent : d.out; }
  function html() {
    var d = dados(), n = d.P.length;
    if (!S.aba) S.aba = d.ja.length ? 'ja' : d.out.length || !d.ent.length ? 'out' : 'ent';
    d.ja.forEach(function (x) { if (!S.visto[x.m.h]) { S.visto[x.m.h] = 1; if (x.certo) S.sel[x.m.h] = 1; } });
    var V = visiveis(d), M = V.filter(function (m) { return S.sel[m.h]; }), corpo = '', pe = '', dis = S.vai ? ' disabled' : '';
    if (S.aba === 'ja') {
      corpo = d.ja.length ? '<p class="mc-d">Mesmo valor e quase o mesmo dia de algo que você já tem. Confirmar só liga os dois; não lança de novo. Os marcados são os que só combinam com um.</p><div class="mc-g">' + d.ja.map(function (x) {
        return item(x.m, esc(titulo(x.m)) + ', ' + dm(x.m.data), x.b ? 'Boleto em aberto: ' + esc(x.b.cli || x.b.desc || 'sem nome') + ', vence ' + dm(x.b.venc) + '. Vai ficar pago' : 'No app: ' + esc(x.t.desc || 'sem descrição') + ', ' + dm(x.t.date)); }).join('') + '</div>' : vazio('Nada repetido', 'Nenhum dos que faltam tem par no app.');
      if (M.length) pe = '<div class="mc-bs"><button type="button" class="mc-bt" data-mc="naoe"' + dis + '>Não são</button><button type="button" class="mc-bt p" data-mc="vai:ja"' + dis + '>' + (S.vai ? 'Confirmando…' : 'Confirmar ' + M.length) + '</button></div>';
    } else if (S.aba === 'out') {
      corpo = d.grupos.length ? '<p class="mc-d">Juntei por quem recebeu. Marque, escolha com o que foi e lance todos juntos.</p>' + d.grupos.map(function (g) {
        if (g.l.length === 1) return '<div class="mc-g">' + item(g.l[0], esc(titulo(g.l[0])), dm(g.l[0].data)) + '</div>';
        var q = g.l.filter(function (m) { return S.sel[m.h]; }).length;
        return '<div class="mc-g"><button type="button" role="checkbox" aria-checked="' + (q === g.l.length ? 'true' : q ? 'mixed' : 'false') + '" class="mc-i" data-mc="g:' + esc(g.k) + '"><i></i><span>' + esc(g.nome || 'Sem nome') + '<small>' + g.l.length + ' pagamentos</small></span><b>R$ ' + fm(soma(g.l)) + '</b></button>'
          + g.l.map(function (m) { return item(m, (g.k ? '' : esc((String(m.descr || '').match(/\b\d{2}:\d{2}\b/) || [''])[0]) + ' ') + 'dia ' + dm(m.data), '', 's'); }).join('') + '</div>'; }).join('') : vazio('Nenhum gasto para conferir', 'Os próximos aparecem aqui.');
      if (M.length) { var C = hrMPDados.categorias(), nm = function (k) { return k === 'prolabore' ? 'Meu, pessoal' : k === 'nao' ? 'Não é gasto' : C[k]; };
        pe = '<div class="mc-cs">' + Object.keys(C).concat('nao').map(function (k) { return '<button type="button" aria-pressed="' + (S.cat === k) + '" data-mc="c:' + esc(k) + '"' + dis + '>' + esc(nm(k)) + '</button>'; }).join('') + '</div><div class="mc-bs"><button type="button" class="mc-bt p" data-mc="vai:out"' + dis + '>' + (S.vai ? 'Lançando…' : !S.cat ? 'Escolha com o que foi' : S.cat === 'nao' ? 'Tirar ' + M.length + ' da lista' : 'Lançar ' + M.length + ', R$ ' + fm(soma(M))) + '</button></div>'; }
    } else {
      corpo = d.ent.length ? '<p class="mc-d">Dinheiro que entrou e não achei no app. Se for venda, lance. Se for seu, tire da lista.</p><div class="mc-g">' + d.ent.map(function (m) { return item(m, esc(titulo(m)), dm(m.data)); }).join('') + '</div>' : vazio('Nenhuma entrada para conferir', 'As próximas aparecem aqui.');
      if (M.length) pe = '<div class="mc-bs"><button type="button" class="mc-bt" data-mc="vai:nao"' + dis + '>Não é venda</button><button type="button" class="mc-bt p" data-mc="vai:ent"' + dis + '>' + (S.vai ? 'Lançando…' : 'Lançar ' + M.length + ', R$ ' + fm(soma(M))) + '</button></div>';
    }
    if (!n) corpo = vazio('Tudo conferido', S.fez ? S.fez + (S.fez === 1 ? ' resolvido agora.' : ' resolvidos agora.') : 'Nada do Mercado Pago esperando você.');
    return '<div class="mc-h"><h2 id="mcTit">Conferir o Mercado Pago<p aria-live="polite">' + (n ? (n === 1 ? 'Falta 1' : 'Faltam ' + n) + (S.fez ? ', ' + S.fez + (S.fez === 1 ? ' resolvido' : ' resolvidos') : '') : 'Nada pendente') + '</p></h2><button type="button" class="mc-x" data-mc="x" aria-label="Fechar">✕</button></div>'
      + (n ? '<div class="mc-a" role="group" aria-label="O que conferir">' + [['ja', 'Já no app', d.ja.length], ['out', 'Gastos', d.out.length], ['ent', 'Entradas', d.ent.length]].map(function (a) { return '<button type="button" aria-pressed="' + (S.aba === a[0]) + '" data-mc="a:' + a[0] + '"' + dis + '>' + a[1] + ' ' + a[2] + '</button>'; }).join('') + '</div>' : '')
      + '<div class="mc-l">' + corpo + '</div>' + (pe && n ? '<div class="mc-b">' + pe + '</div>' : '');
  }
  function abrir(novo) {
    if (!document.getElementById('mpConfCss')) { var s = document.createElement('style'); s.id = 'mpConfCss'; s.textContent = CSS; document.head.appendChild(s); }
    var o = document.getElementById(ID), st = 0;
    if (!o) { if (novo !== false) S = { aba: '', sel: {}, cat: '', vai: false, fez: 0, visto: {} }; o = document.createElement('div'); o.id = ID; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'mcTit'); o.innerHTML = '<div class="mc-f"></div>'; o.addEventListener('click', toque); document.body.appendChild(o); }
    else { var l = o.querySelector('.mc-l'); st = l ? l.scrollTop : 0; }
    o.firstChild.innerHTML = html(); var n = o.querySelector('.mc-l'); if (n) n.scrollTop = novo === 'topo' ? 0 : st;
  }
  function fechar() { var o = document.getElementById(ID); if (o) o.remove(); hrMPDados.render(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById(ID) && !S.vai) fechar(); });

  // de 10 em 10, em fila: o que o bot confirmou sai da lista; o que falhou continua
  function resolver(itens, aoFeito) {
    S.vai = true; abrir(); var ok = 0, falha = '', fila = itens.slice();
    function passo() {
      var lote = fila.splice(0, 10); if (!lote.length || falha === 'rede') return fim();
      return hrMPDados.decidir(lote).then(function (r) {
        var R = (r && r.res) || null; if (!R) throw new Error((r && r.error) || 'sem resposta');
        lote.forEach(function (x) { var y = R[x.h]; if (y && (y.ok || y.ja)) { hrMPDados.marcar(x.h, y.status); delete S.sel[x.h]; if (y.ok) { ok++; if (aoFeito) aoFeito(x); } } else falha = falha || (y && y.erro) || 'o bot não confirmou'; });
        S.fez += lote.filter(function (x) { return R[x.h] && R[x.h].ok; }).length; if (document.getElementById(ID)) abrir(); return passo();
      }).catch(function (e) { console.warn('[mp-conferir]', e); falha = 'rede'; return fim(); });
    }
    function fim() {
      S.vai = false; S.cat = ''; if (ok) { DB.sv(); try { renderFin(); } catch (e) {} setTimeout(function () { try { botSyncFinancas(false); } catch (e) {} }, 800); }
      toast(falha === 'rede' ? 'A Helena não respondeu. ' + ok + ' resolvidos; os outros continuam na lista' : falha ? ok + ' resolvidos. Faltou: ' + falha : ok + (ok === 1 ? ' resolvido' : ' resolvidos')); hrMPDados.render(); if (document.getElementById(ID)) abrir('topo');
    }
    return passo();
  }
  function toque(ev) {
    if (ev.target.id === ID) return S.vai ? 0 : fechar();
    var el = ev.target.closest('[data-mc]'); if (!el || S.vai) return; var v = el.getAttribute('data-mc'), i = v.indexOf(':'), a = i < 0 ? v : v.slice(0, i), x = i < 0 ? '' : v.slice(i + 1), d = dados();
    if (a === 'x') return fechar();
    if (a === 'a') { S.aba = x; S.cat = ''; return abrir('topo'); }
    if (a === 'm') { if (S.sel[x]) delete S.sel[x]; else S.sel[x] = 1; return abrir(); }
    if (a === 'c') { S.cat = S.cat === x ? '' : x; return abrir(); }
    if (a === 'g') { var g = d.grupos.find(function (y) { return y.k === x; }); if (!g) return; var todos = g.l.every(function (m) { return S.sel[m.h]; }); g.l.forEach(function (m) { if (todos) delete S.sel[m.h]; else S.sel[m.h] = 1; }); return abrir(); }
    var M = visiveis(d).filter(function (m) { return S.sel[m.h]; }); if (!M.length) return;
    if (a === 'naoe') { // fica anotado no lançamento, para não sugerir nem juntar os dois depois
      d.ja.forEach(function (y) { if (!S.sel[y.m.h]) return; delete S.sel[y.m.h]; if (y.t) y.t.mpxNao = ((y.t.mpxNao || '') + ' ' + y.m.data).trim(); else S.visto['n' + y.m.h] = 1; }); DB.sv(); return abrir('topo');
    }
    if (a !== 'vai') return;
    if (x === 'ja') {
      var par = {}; d.ja.forEach(function (y) { par[y.m.h] = y; });
      return resolver(M.map(function (m) { var y = par[m.h]; return { h: m.h, acao: 'ja', ref: String(y.t ? y.t.id : 'b' + y.b.id), cat: y.t && y.t.type === 'out' ? (y.t.isProLabore ? 'prolabore' : finCatDe(y.t)) || '' : '' }; }), function (it) {
        var y = par[it.h]; if (y.t) { var t = (DB.t || []).find(function (z) { return z.id === y.t.id; }); if (t) t.mpxH = it.h; }
        else { bMarcarPago(y.b.id, { dtPag: y.m.data, silent: true }); var n = (DB.t || []).find(function (z) { return z._bolId === y.b.id; }); if (n) n.mpxH = it.h; } });
    }
    if (x === 'out' && !S.cat) { toast('Escolha com o que foi o gasto'); return; }
    var ign = x === 'nao' || (x === 'out' && S.cat === 'nao'), c = S.cat;
    return resolver(M.map(function (m) { return ign ? { h: m.h, acao: 'ignorar' } : { h: m.h, acao: 'lancar', cat: x === 'out' ? c : '' }; }));
  }
  window.hrMPConferir = { abrir: abrir, _casar: casar };
})();
