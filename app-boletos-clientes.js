// app-boletos-clientes.js — v1 (v496): 🧾 Boletos de clientes (carnês do Asaas)
// Menu Dinheiro → "Boletos de clientes": quem paga em dia, quem atrasou, quanto vale hoje (multa 2% + juros 1% a.m.),
// a página do cliente com Pix (QR Code e copia e cola) e código de barras, a cobrança diária da Helena (pausar/retomar),
// conferir no Asaas e gerar carnês que ficaram pendentes. Os dados ficam no bot (nada se perde ao trocar de celular).
(function () {
  'use strict';
  if (window.__hrBolCli) return; window.__hrBolCli = true;
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function hdr(j) { var h = {}; try { h = _botHeaders() || {}; } catch (e) {} if (j) h['Content-Type'] = 'application/json'; return h; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function br(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '—'; }
  function rs(n) { return 'R$ ' + (Math.round((+n || 0) * 100) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function aviso(t) { if (typeof toast === 'function') toast(t); else alert(t); }
  function api(cam, corpo) {
    var b = base(); if (!b) return Promise.reject(new Error('O bot não está configurado neste aparelho.'));
    var op = corpo ? { method: 'POST', headers: hdr(1), body: JSON.stringify(corpo) } : { headers: hdr() };
    return fetch(b + cam, op).then(function (r) { return r.json(); }).then(function (j) { if (j && j.error) throw new Error(j.error); return j; });
  }
  var st = { carnes: [], pend: [], filtro: 'todos', q: '', ativo: true };
  var SIT = { paga: ['Pago', '95,210,142'], atrasada: ['Atrasado', '255,120,100'], aberta: ['Em dia', '200,196,186'] };

  var CSS = '#hrBc{position:fixed;inset:0;z-index:9990;background:#2b2b2d;background:linear-gradient(180deg,#3a3a3c 0,#2d2d2f 240px,#262628 100%);color:#f2efe8;display:flex;flex-direction:column;font-family:Outfit,inherit;animation:bcEntra .3s cubic-bezier(.2,.9,.25,1)}#hrBc *{box-sizing:border-box}'
    + '.bc-top{display:flex;align-items:center;gap:10px;padding:12px;padding-top:max(12px,env(safe-area-inset-top));background:rgba(20,20,22,.55);border-bottom:1px solid rgba(201,168,76,.3)}'
    + '.bc-top b{font-family:"Cormorant Garamond",serif;font-size:1.35rem;color:#e6cc7e}.bc-sub{font-size:.72rem;color:#bdb8ad}'
    + '.bc-ic{background:rgba(201,168,76,.1);border:1px solid rgba(201,168,76,.3);color:#e6cc7e;width:38px;height:38px;border-radius:12px;font-size:1rem;cursor:pointer;flex:none}'
    + '.bc-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px 12px 4px}.bc-kpi{border-radius:14px;padding:10px 8px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.07);text-align:center}'
    + '.bc-kpi b{display:block;font-size:1.02rem;color:#f2efe8}.bc-kpi b.r{color:#ff9b8a}.bc-kpi b.g{color:#e6cc7e}.bc-kpi span{font-size:.58rem;letter-spacing:.08em;text-transform:uppercase;color:#bdb8ad}'
    + '.bc-busca{margin:8px 12px 4px;display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.18);border:1px solid rgba(201,168,76,.22);border-radius:14px;padding:0 12px}'
    + '.bc-busca input{flex:1;background:none!important;border:none!important;box-shadow:none!important;color:#f2efe8;padding:11px 4px;font-size:.92rem;outline:none;font-family:inherit;margin:0}'
    + '.bc-chips{display:flex;gap:7px;padding:6px 12px 10px;overflow-x:auto;scrollbar-width:none}.bc-chip{flex:none;border:1px solid rgba(201,168,76,.28);background:rgba(255,255,255,.04);color:#d6d2c9;border-radius:20px;padding:6px 12px;font-size:.76rem;font-weight:600;font-family:inherit;cursor:pointer}'
    + '.bc-chip.on{background:linear-gradient(135deg,#e6cc7e,#c9a84c);color:#1c170b;border-color:transparent}'
    + '.bc-lista{flex:1;overflow-y:auto;padding:0 12px 40px}'
    + '.bc-card{border-radius:16px;padding:12px 13px;margin-bottom:9px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.07);cursor:pointer}.bc-card.at{border-color:rgba(255,120,100,.45)}'
    + '.bc-l1{display:flex;align-items:center;gap:8px}.bc-nm{flex:1;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.bc-st{font-size:.66rem;font-weight:700;border-radius:10px;padding:2px 8px;white-space:nowrap}.bc-sv{font-size:.76rem;color:#bdb8ad;margin-top:4px}'
    + '.bc-dots{display:flex;gap:4px;margin-top:9px}.bc-dots i{flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,.1)}.bc-dots i.p{background:linear-gradient(90deg,#c9a84c,#e6cc7e)}.bc-dots i.a{background:#ff7864}'
    + '.bc-dt{display:flex;justify-content:space-between;font-size:.68rem;color:#a9a59c;margin-top:5px}'
    + '.bc-sec{font-size:.68rem;color:#d9b75e;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin:12px 2px 8px}'
    + '.bc-pend{border-radius:14px;padding:11px 12px;margin-bottom:8px;background:rgba(201,168,76,.08);border:1px dashed rgba(201,168,76,.45);display:flex;align-items:center;gap:10px}'
    + '.bc-sheet{position:fixed;inset:0;z-index:9992;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;animation:bcEntra .2s ease}'
    + '.bc-sh{width:100%;max-height:92vh;overflow-y:auto;background:#2a2a2c;color:#f2efe8;font-family:Outfit,inherit;border-top:1.5px solid #c9a84c;border-radius:20px 20px 0 0;padding:18px 16px calc(22px + env(safe-area-inset-bottom))}'
    + '.bc-sh h3{margin:0 0 2px;font-family:"Cormorant Garamond",serif;font-size:1.4rem;color:#e6cc7e}'
    + '.bc-par{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:.84rem}.bc-par .n{width:28px;height:28px;border-radius:50%;border:1.5px solid #c9a84c;display:flex;align-items:center;justify-content:center;color:#e6cc7e;font-weight:700;flex:none;font-size:.8rem}'
    + '.bc-par small{display:block;color:#a9a59c;font-size:.7rem}'
    + '.bc-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.bc-bt{padding:12px;border-radius:12px;border:1px solid rgba(201,168,76,.38);background:rgba(201,168,76,.08);color:#e6cc7e;font-weight:700;font-family:inherit;font-size:.82rem;cursor:pointer}'
    + '.bc-bt.pri{background:linear-gradient(135deg,#e6cc7e,#c9a84c);color:#1c170b;border:none}.bc-bt.zap{background:#1fae5b;color:#05140b;border:none}.bc-bt.full{grid-column:1/-1}'
    + '.bc-cob{font-size:.74rem;color:#bdb8ad;background:rgba(0,0,0,.2);border-radius:10px;padding:9px 10px;margin-top:12px;line-height:1.5}'
    + '.bc-vazio{text-align:center;color:#bdb8ad;padding:46px 20px;line-height:1.6}'
    + '@keyframes bcEntra{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}'
    + '.bc-card-fin{display:flex;align-items:center;gap:13px;width:calc(100% - 24px);margin:6px 12px;padding:14px;border-radius:18px;border:1px solid rgba(201,168,76,.4);background:linear-gradient(135deg,#3a3a3c,#262628);color:#f2efe8;font-family:inherit;text-align:left;cursor:pointer}'
    + '.bc-card-fin .ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;background:linear-gradient(135deg,#e6cc7e,#a8862f);flex:none}';
  function css() { if (!document.getElementById('hrBcCss')) { var s = document.createElement('style'); s.id = 'hrBcCss'; s.textContent = CSS; document.head.appendChild(s); } }

  function situacao(c) {
    var ab = c.parcelas.filter(function (x) { return x.st !== 'paga'; });
    if (!ab.length) return 'quitado';
    return ab.some(function (x) { return x.st === 'atrasada'; }) ? 'atrasado' : 'emdia';
  }
  function emAberto(c) { return c.parcelas.filter(function (x) { return x.st !== 'paga'; }).reduce(function (t, x) { return t + (x.atual ? x.atual.total : x.valor); }, 0); }

  function abrir() {
    css(); fechar();
    var d = document.createElement('div'); d.id = 'hrBc'; document.body.appendChild(d);
    d.innerHTML = '<div class="bc-top"><button class="bc-ic" data-a="sair">←</button><div style="flex:1;"><b>🧾 Boletos de clientes</b><div class="bc-sub" id="bcSub">Carregando…</div></div><button class="bc-ic" data-a="rec" title="Atualizar">⟳</button></div>'
      + '<div class="bc-kpis" id="bcKpis"></div>'
      + '<div class="bc-busca"><span>🔎</span><input id="bcQ" placeholder="Buscar cliente"></div>'
      + '<div class="bc-chips" id="bcChips"></div><div class="bc-lista" id="bcLista"><div class="bc-vazio">Carregando…</div></div>';
    d.addEventListener('click', function (ev) { var a = ev.target.closest('[data-a]'); if (!a) return; var ac = a.getAttribute('data-a');
      if (ac === 'sair') fechar(); else if (ac === 'rec') carregar(); else if (ac === 'f') { st.filtro = a.getAttribute('data-f'); render(); }
      else if (ac === 'ver') detalhe(a.getAttribute('data-ref')); else if (ac === 'gerar') gerar(a.getAttribute('data-pid'), a); });
    d.querySelector('#bcQ').addEventListener('input', function () { st.q = this.value.toLowerCase(); render(); });
    carregar();
  }
  function fechar() { var x = document.getElementById('hrBc'); if (x) x.remove(); var s = document.querySelector('.bc-sheet'); if (s) s.remove(); }
  function carregar() {
    api('/bot/bolcli').then(function (j) { st.carnes = j.carnes || []; st.pend = j.pendentes || []; st.ativo = j.ativo !== false; render(); })
      .catch(function (e) { var l = document.getElementById('bcLista'); if (l) l.innerHTML = '<div class="bc-vazio">⚠️ ' + esc(e.message) + '</div>'; });
  }
  function render() {
    var root = document.getElementById('hrBc'); if (!root) return;
    var c = st.carnes, aberto = 0, atras = 0, recebido = 0, nAt = 0;
    c.forEach(function (x) { x.parcelas.forEach(function (p) { if (p.st === 'paga') recebido += p.pago || p.valor; else { aberto += p.atual ? p.atual.total : p.valor; if (p.st === 'atrasada') atras += p.atual ? p.atual.total : p.valor; } }); if (situacao(x) === 'atrasado') nAt++; });
    document.getElementById('bcSub').textContent = st.ativo ? c.length + ' carnê' + (c.length === 1 ? '' : 's') + (nAt ? ' · ' + nAt + ' com atraso' : ' · nenhum atraso') : 'Asaas desligado: falta a chave ASAAS_API_KEY no bot';
    document.getElementById('bcKpis').innerHTML = '<div class="bc-kpi"><b class="g">' + rs(aberto) + '</b><span>A receber</span></div><div class="bc-kpi"><b class="r">' + rs(atras) + '</b><span>Atrasado hoje</span></div><div class="bc-kpi"><b>' + rs(recebido) + '</b><span>Recebido</span></div>';
    var conta = { todos: c.length, atrasado: 0, emdia: 0, quitado: 0 }; c.forEach(function (x) { conta[situacao(x)]++; });
    document.getElementById('bcChips').innerHTML = [['todos', 'Todos'], ['atrasado', '🔴 Atrasados'], ['emdia', '🟢 Em dia'], ['quitado', '✅ Quitados']].map(function (f) { return '<button class="bc-chip' + (st.filtro === f[0] ? ' on' : '') + '" data-a="f" data-f="' + f[0] + '">' + f[1] + ' ' + conta[f[0]] + '</button>'; }).join('');
    var vis = c.filter(function (x) { return (st.filtro === 'todos' || situacao(x) === st.filtro) && (!st.q || String(x.nome).toLowerCase().indexOf(st.q) >= 0); });
    vis.sort(function (a, b) { var o = { atrasado: 0, emdia: 1, quitado: 2 }; return o[situacao(a)] - o[situacao(b)]; });
    var h = '';
    if (st.pend.length && st.filtro === 'todos') {
      h += '<div class="bc-sec">Esperando gerar os boletos</div>' + st.pend.map(function (p) { return '<div class="bc-pend"><div style="flex:1;"><b>' + esc(p.nome) + '</b><div class="bc-sv">' + p.n + ' boleto' + (p.n > 1 ? 's' : '') + ' · ' + rs(p.resto) + ' · ' + (p.entradaPaga ? 'entrada paga' : 'aguardando a entrada') + '</div></div><button class="bc-bt pri" data-a="gerar" data-pid="' + esc(p.pid) + '">Gerar agora</button></div>'; }).join('');
      h += '<div class="bc-sec">Carnês</div>';
    }
    h += vis.length ? vis.map(function (x) {
      var s = situacao(x), pagas = x.parcelas.filter(function (p) { return p.st === 'paga'; }).length, prox = x.parcelas.filter(function (p) { return p.st !== 'paga'; })[0];
      var stx = s === 'atrasado' ? ['Atrasado', '255,120,100'] : s === 'quitado' ? ['Quitado', '95,210,142'] : ['Em dia', '230,204,126'];
      var at = prox && prox.st === 'atrasada' ? prox.atual.dias : 0;
      return '<div class="bc-card' + (s === 'atrasado' ? ' at' : '') + '" data-a="ver" data-ref="' + esc(x.ref) + '"><div class="bc-l1"><span class="bc-nm">' + esc(x.nome) + '</span>' + (x.pausa ? '<span class="bc-st" style="background:rgba(255,255,255,.1);color:#ddd">⏸ pausado</span>' : '') + '<span class="bc-st" style="background:rgba(' + stx[1] + ',.16);color:rgb(' + stx[1] + ')">' + stx[0] + '</span></div>'
        + (x.teste ? '<div class="bc-sv" style="color:#e6cc7e">TESTE · não entra nas Finanças</div>' : '') + '<div class="bc-sv">' + esc([x.projeto, x.orcNum].filter(Boolean).join(' · ') || 'Carnê') + '</div>'
        + '<div class="bc-dots">' + x.parcelas.map(function (p) { return '<i class="' + (p.st === 'paga' ? 'p' : p.st === 'atrasada' ? 'a' : '') + '"></i>'; }).join('') + '</div>'
        + '<div class="bc-dt"><span>' + pagas + ' de ' + x.parcelas.length + ' pagos</span><span>' + (prox ? (at ? '<b style="color:#ff9b8a">' + at + ' dia' + (at > 1 ? 's' : '') + ' de atraso · ' + rs(prox.atual.total) + '</b>' : 'Próximo ' + br(prox.venc) + ' · ' + rs(prox.valor)) : 'Tudo pago') + '</span></div></div>';
    }).join('') : '<div class="bc-vazio">' + (c.length ? 'Nada neste filtro.' : 'Nenhum carnê ainda.<br>Quando um cliente fechar em <b>50% + Boleto</b>, a Helena pega os dados, gera os boletos no Asaas e eles aparecem aqui.') + '</div>';
    document.getElementById('bcLista').innerHTML = h;
  }
  async function gerar(pid, bt) {
    if (!(await hrPergunta('Gerar os boletos no Asaas e mandar ao cliente agora?'))) return;
    bt.disabled = true; bt.textContent = 'Gerando…';
    api('/bot/bolcli', { acao: 'gerar', pid: pid }).then(function (j) { aviso(j.texto || 'Pronto'); carregar(); }).catch(function (e) { aviso('⚠️ ' + e.message); bt.disabled = false; bt.textContent = 'Gerar agora'; });
  }
  function detalhe(ref) {
    var x = st.carnes.filter(function (c) { return c.ref === ref; })[0]; if (!x) return;
    var old = document.querySelector('.bc-sheet'); if (old) old.remove();
    var sh = document.createElement('div'); sh.className = 'bc-sheet';
    var tipos = { amanha: 'véspera', hoje: 'dia do vencimento', atraso: 'atraso', manual: 'enviado pelo senhor' };
    var log = (x.cob && x.cob.log || []).slice(-5).reverse().map(function (l) { return br(l.d) + ' · ' + (tipos[l.t] || l.t); }).join('<br>');
    sh.innerHTML = '<div class="bc-sh"><h3>' + esc(x.nome) + '</h3><div class="bc-sv">' + esc([x.projeto, x.orcNum, x.cidade].filter(Boolean).join(' · ')) + '</div>'
      + '<div class="bc-sv" style="margin-top:6px;">Total ' + rs(x.total) + ' · entrada ' + rs(x.entrada) + ' · no boleto ' + rs(x.resto) + (x.negativado ? ' · <b style="color:#ff9b8a">negativado</b>' : '') + '</div>'
      + '<div style="margin-top:10px;">' + x.parcelas.map(function (p) { var s = SIT[p.st] || SIT.aberta, a = p.atual || {};
        return '<div class="bc-par"><span class="n">' + p.n + '</span><div style="flex:1;"><b>' + rs(p.st === 'paga' ? (p.pago || p.valor) : a.total || p.valor) + '</b><small>' + (p.st === 'paga' ? 'Pago' + (p.pagaEm ? ' em ' + br(new Date(p.pagaEm - 3 * 3600000).toISOString()) : '') : 'Vence ' + br(p.venc) + (a.dias ? ' · boleto ' + rs(p.valor) + ' + multa ' + rs(a.multa) + ' + juros ' + rs(a.juros) : '')) + '</small></div><span class="bc-st" style="background:rgba(' + s[1] + ',.16);color:rgb(' + s[1] + ')">' + (p.st === 'atrasada' && a.dias ? a.dias + 'd atraso' : s[0]) + '</span></div>'; }).join('') + '</div>'
      + '<div class="bc-cob"><b style="color:#e6cc7e;">Cobrança da Helena:</b> ' + (x.pausa ? '⏸ pausada' : 'ligada') + ' · 1 dia antes, no dia e todo dia depois de vencer, com o Pix e o valor do dia.' + (x.cob && x.cob.n ? '<br>' + x.cob.n + ' aviso' + (x.cob.n > 1 ? 's' : '') + ' enviado' + (x.cob.n > 1 ? 's' : '') + (log ? ':<br>' + log : '') : '') + '</div>'
      + '<div class="bc-bts">'
      + (x.link ? '<button class="bc-bt pri" data-b="abrir">Abrir página do Pix</button><button class="bc-bt" data-b="copiar">Copiar link</button>' : '')
      + (situacao(x) !== 'quitado' ? '<button class="bc-bt zap" data-b="enviar">Mandar ao cliente</button><button class="bc-bt" data-b="pausa">' + (x.pausa ? '▶ Retomar cobrança' : '⏸ Pausar cobrança') + '</button>' : '')
      + '<button class="bc-bt" data-b="conferir">Conferir no Asaas</button>' + (x.num ? '<button class="bc-bt" data-b="zap">Abrir conversa</button>' : '')
      + '<button class="bc-bt full" data-b="fechar">Fechar</button></div></div>';
    sh.addEventListener('click', async function (ev) {
      if (ev.target === sh) { sh.remove(); return; }
      var b = ev.target.closest('[data-b]'); if (!b) return; var ac = b.getAttribute('data-b');
      if (ac === 'fechar') sh.remove();
      else if (ac === 'abrir') window.open(x.link, '_blank');
      else if (ac === 'copiar') { (navigator.clipboard ? navigator.clipboard.writeText(x.link) : Promise.reject()).then(function () { aviso('Link copiado'); }, async function () { (await hrTexto('Copie o link:', x.link)); }); }
      else if (ac === 'zap') window.open('https://wa.me/' + String(x.num).replace(/\D/g, ''), '_blank');
      else if (ac === 'enviar') { if (!(await hrPergunta('Mandar agora a ' + x.nome + ' o aviso com o link do Pix?'))) return; b.disabled = true; api('/bot/bolcli', { acao: 'enviar', ref: x.ref }).then(function (j) { aviso(j.texto || 'Enviado'); b.disabled = false; }).catch(function (e) { aviso('⚠️ ' + e.message); b.disabled = false; }); }
      else if (ac === 'pausa' || ac === 'conferir') { b.disabled = true; b.textContent = '…';
        api('/bot/bolcli', { acao: ac === 'conferir' ? 'conferir' : (x.pausa ? 'retomar' : 'pausar'), ref: x.ref }).then(function (j) { if (j.carne) { st.carnes = st.carnes.map(function (c) { return c.ref === x.ref ? j.carne : c; }); render(); detalhe(x.ref); } aviso(ac === 'conferir' ? 'Conferido no Asaas' : (j.carne && j.carne.pausa ? 'Cobrança pausada' : 'Cobrança retomada')); })
          .catch(function (e) { aviso('⚠️ ' + e.message); b.disabled = false; }); }
    });
    document.body.appendChild(sh);
  }
  window.abrirBoletosClientes = abrir;
})();
