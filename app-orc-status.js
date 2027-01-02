// app-orc-status.js — v436: SITUAÇÃO DO ORÇAMENTO na tela do orçamento (Rascunho · Aguardando · Aceito)
// Aceito na hora → pergunta como o cliente paga e, se for Pix, mostra o QR code NA TELA (100%, 50% ou outro valor).
// O pagamento cai pelo Mercado Pago: o Worker lança nas Finanças e o app-bot-qr.js registra o sinal no orçamento.
// Carregar DEPOIS de app-core.js e app-bot-qr.js (usa pendQ, DB, _aplicarStatusOrc, _agendarAposAceite, _getBotCfg, _botHeaders).
(function () {
  function r2(n) { return Math.round(((+n || 0) + 1e-9) * 100) / 100; }
  function brl(v) { return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hoje() { try { return td(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function aviso(t) { try { toast(t); } catch (e) { alert(t); } }
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function hdr() { try { return _botHeaders(); } catch (e) { return { 'Content-Type': 'application/json' }; } }
  function statusDe(q) { return q.status === 'aprovado' ? 'aceito' : (q.status || 'pendente'); }
  function totalDe(q) { try { if (q.formaPag === 'misto' && typeof _mistoCalc === 'function') return r2(_mistoCalc(q).total); } catch (e) {} try { return r2(_orcTotalDe(q)); } catch (e) {} return r2(q.vista); }
  function atual() { try { return (typeof pendQ !== 'undefined' && pendQ) ? pendQ : null; } catch (e) { return null; } }
  function noHist(q) { return (DB.q || []).filter(function (x) { return String(x.id) === String(q.id); })[0] || null; }
  function telTela() { var el = document.getElementById('oTel'); return el ? String(el.value || '').replace(/\D/g, '') : ''; }

  // Garante que o orçamento da tela está no Histórico e devolve o objeto de lá
  function garantir() {
    var q = atual(); if (!q) { aviso('Calcule o orçamento primeiro.'); return null; }
    if (!q.id) q.id = Date.now();
    var h = noHist(q);
    if (!h) { if (!q.date) q.date = new Date().toISOString(); if (!q.status) q.status = 'pendente'; DB.q = DB.q || []; DB.q.unshift(q); h = q; }
    else if (h !== q) { try { Object.keys(q).forEach(function (k) { if (k !== 'status' && k.charAt(0) !== '_') h[k] = q[k]; }); } catch (e) {} }
    var t = telTela(); if (t && !h.tel) h.tel = t;
    return h;
  }
  function salvar() { try { DB.sv(); } catch (e) {} try { renderOrc(); } catch (e) {} desenhar(); }

  async function marcar(tipo) {
    var q = garantir(); if (!q) return;
    var st = statusDe(q);
    if (tipo === 'rascunho' || tipo === 'aguardando') {
      if (st === 'aceito' || st === 'concluido') { if (!(await hrPergunta('Este orçamento já está como ' + st + '. Voltar para ' + (tipo === 'rascunho' ? 'Rascunho' : 'Aguardando') + '?'))) return; try { _aplicarStatusOrc(q, 'pendente'); } catch (e) { q.status = 'pendente'; } }
      q._rascunho = tipo === 'rascunho'; if (!q.status) q.status = 'pendente';
      salvar(); aviso(tipo === 'rascunho' ? 'Salvo como rascunho.' : 'Salvo: aguardando o cliente.'); return;
    }
    abrirAceite(q);
  }

  function aceitar(q, valor, forma) {
    if (statusDe(q) !== 'aceito') {
      q._rascunho = false; q._aceitoConfirmado = true; q._aceitoValor = q._aceitoValor || 0; q._aceitoForma = forma || 'Pix'; q._aceitoData = hoje();
      try { _aplicarStatusOrc(q, 'aceito'); } catch (e) { q.status = 'aceito'; }
      var ja = (DB.j || []).some(function (j) { return j.qId === q.id; });
      if (!ja) { try { if (!_agendarAposAceite(q)) { pendQ = q; salvarAgenda(); } } catch (e) { console.warn('[orc-status] agenda', e); } }
    }
    salvar();
  }

  /* ---------- modais ---------- */
  function modal(html) {
    var m = document.getElementById('osModal');
    if (!m) { m = document.createElement('div'); m.id = 'osModal'; m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m) fecharModal(); }); }
    m.innerHTML = '<div style="background:var(--s1,#15120c);border:1px solid var(--bd,#3a3226);border-radius:20px 20px 0 0;width:100%;max-width:520px;max-height:92vh;overflow:auto;padding:20px 18px calc(20px + env(safe-area-inset-bottom));color:var(--t1,#f3ead6)">' + html + '</div>';
    m.style.display = 'flex'; return m;
  }
  function fecharModal() { var m = document.getElementById('osModal'); if (m) { m.style.display = 'none'; m.innerHTML = ''; } clearInterval(window._osPoll); }
  var BT = 'display:block;box-sizing:border-box;width:100%;border:0;border-radius:14px;padding:15px;font-size:1rem;font-weight:700;margin-top:10px;cursor:pointer;';

  function opcao(attrs, ic, tit, sub, val, destaque) {
    return '<button ' + attrs + ' style="display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;text-align:left;margin-top:10px;padding:14px 16px;border-radius:16px;cursor:pointer;' +
      (destaque ? 'background:linear-gradient(135deg,#e6c66a,#b8923a);color:#1a1306;border:0;box-shadow:0 6px 18px rgba(201,168,76,.25)' : 'background:rgba(255,255,255,.03);color:var(--t1,#f3ead6);border:1px solid var(--bd,#3a3226)') + '">' +
      '<span style="font-size:1.6rem;width:38px;text-align:center;flex:0 0 38px">' + ic + '</span><span style="flex:1;min-width:0"><b style="display:block;font-size:1rem">' + tit + '</b>' + (sub ? '<span style="font-size:.8rem;opacity:.75">' + sub + '</span>' : '') + '</span>' +
      (val ? '<span style="font-weight:800;font-size:1.05rem;white-space:nowrap">' + val + '</span>' : '') + '</button>';
  }
  function abrirAceite(q) {
    var tot = totalDe(q), rec = r2(q._valorRecebido || 0), falta = r2(tot - rec);
    if (!(tot > 0)) { aviso('O orçamento está sem valor.'); return; }
    var m = modal('<div style="width:44px;height:5px;border-radius:3px;background:#4a4030;margin:0 auto 14px"></div>' +
      '<div style="display:flex;align-items:center;gap:12px"><div style="width:48px;height:48px;border-radius:50%;background:rgba(76,211,138,.15);display:grid;place-items:center;font-size:1.5rem">🤝</div>' +
      '<div><div style="font-size:1.2rem;font-weight:800">' + (rec ? 'Receber pagamento' : 'Cliente aceitou!') + '</div><div style="color:var(--t3,#a99d85);font-size:.88rem">' + (q.cli || 'Cliente') + ' · total ' + brl(tot) + (rec ? ' · falta ' + brl(falta) : '') + '</div></div></div>' +
      '<div style="font-size:.8rem;color:var(--t3,#a99d85);margin:18px 0 0">PAGAR AGORA COM PIX</div>' +
      opcao('data-v="' + falta + '" data-p="100"', '💠', rec ? 'Pix do restante' : 'Pix do valor inteiro', 'QR code na tela', brl(falta), true) +
      (rec ? '' : opcao('data-v="' + r2(tot / 2) + '" data-p="50"', '🌗', 'Pix de 50% (entrada)', 'o resto na entrega', brl(tot / 2))) +
      opcao('data-outro="1"', '✏️', 'Outro valor', 'você digita quanto', '') +
      '<div style="font-size:.8rem;color:var(--t3,#a99d85);margin:18px 0 0">SEM PIX AGORA</div>' +
      opcao('data-f="Na entrega"', '🚚', 'Paga na entrega', 'só marca aceito e agenda', '') +
      '<button data-fechar="1" style="display:block;width:100%;margin-top:14px;padding:12px;border:0;background:transparent;color:#8d826c;font-size:.95rem">Cancelar</button>');
    m.querySelectorAll('button').forEach(function (b) { b.onclick = async function () {
      if (b.dataset.fechar) return fecharModal();
      if (b.dataset.f) { aceitar(q, 0, b.dataset.f); fecharModal(); aviso('Aceito e enviado para a agenda.'); return; }
      var v = +b.dataset.v, p = +b.dataset.p;
      if (b.dataset.outro) { var s = (await hrTexto('Valor do Pix (R$):', String(r2(tot / 2)).replace('.', ','))); if (!s) return; v = r2(String(s).replace(/\./g, '').replace(',', '.')); if (!(v > 0) || v > falta + 0.01) { aviso('Valor inválido.'); return; } p = Math.round(v / tot * 100); }
      gerarQR(q, v, p, tot);
    }; });
  }

  function gerarQR(q, valor, pct, tot) {
    if (!base()) { aviso('Ligue o bot (Configurações) para gerar Pix.'); return; }
    modal('<div style="text-align:center;padding:30px 0">Gerando o QR code de ' + brl(valor) + '…</div>');
    fetch(base() + '/bot/qr/agora', { method: 'POST', headers: hdr(), body: JSON.stringify({ qId: String(q.id), cliente: q.cli || 'Cliente', tipo: q.tipo || '', total: tot, valor: valor, pct: pct, tel: q.tel || telTela() }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) { modal('<div style="font-weight:700">Não gerou o Pix</div><div style="margin-top:8px;color:#d9a">' + ((j && j.erro) || 'Erro') + '</div><button data-x="1" style="' + BT + 'background:#333;color:#fff">Fechar</button>').querySelector('[data-x]').onclick = fecharModal; return; }
        aceitar(q, valor, 'Pix');
        var tel = String(q.tel || telTela() || '').replace(/\D/g, ''); if (tel && tel.length <= 11) tel = '55' + tel;
        var m = modal('<div style="text-align:center"><div style="font-size:1.05rem;font-weight:800">' + j.rotulo + ' · ' + (q.cli || '') + '</div><div style="font-size:1.8rem;font-weight:800;color:#ecd27c;margin:6px 0">' + brl(j.valor) + '</div>' +
          (j.png ? '<img src="data:image/png;base64,' + j.png + '" style="width:min(78vw,300px);background:#fff;border-radius:12px;padding:10px;margin:6px auto;display:block">' : '') +
          '<div id="osSt" style="margin:8px 0;color:#e8c46a;font-weight:700">⏳ Aguardando o pagamento…</div></div>' +
          (j.png ? '<button id="osFull" style="' + BT + 'background:#fff;color:#111">⛶ Mostrar em tela cheia para o cliente</button>' : '') +
          '<button id="osCp" style="' + BT + 'background:#C9A84C;color:#1a1306">Copiar código Pix (copia e cola)</button>' +
          (tel ? '<a id="osZap" target="_blank" href="https://wa.me/' + tel + '?text=' + encodeURIComponent('Segue o Pix de ' + brl(j.valor) + ' (' + j.rotulo + ') da HR Mármores e Granitos. Copie o código abaixo e cole no app do seu banco, em Pix Copia e Cola:') + '" style="' + BT + 'background:#25D366;color:#062611;text-align:center;text-decoration:none">Mandar para o cliente no WhatsApp</a>' : '') +
          '<button id="osOk" style="' + BT + 'background:transparent;color:#aaa;border:1px solid #3a3226">Fechar (o app avisa quando cair)</button>');
        var fb = m.querySelector('#osFull'); if (fb) fb.onclick = function () { telaCheia(j, q); };
        m.querySelector('#osCp').onclick = async function () { try { navigator.clipboard.writeText(j.codigo); aviso('Código copiado.'); } catch (e) { (await hrTexto('Copie o código:', j.codigo)); } };
        var z = m.querySelector('#osZap'); if (z) z.addEventListener('click', function () { try { navigator.clipboard.writeText(j.codigo); } catch (e) {} setTimeout(function () { aviso('Código copiado: cole na conversa depois da mensagem.'); }, 300); });
        m.querySelector('#osOk').onclick = fecharModal;
        clearInterval(window._osPoll);
        window._osPoll = setInterval(function () {
          fetch(base() + '/bot/qr/status?ref=' + encodeURIComponent(j.ref), { headers: hdr() }).then(function (r) { return r.json(); }).then(function (s) {
            if (s && s.pago) { clearInterval(window._osPoll); pagoTelaCheia(); var e = document.getElementById('osSt'); if (e) { e.textContent = '✅ Pagamento recebido!'; e.style.color = '#4cd38a'; } aviso('Pix de ' + brl(j.valor) + ' recebido: ' + (q.cli || '')); }
          }).catch(function () {});
        }, 4000);
      }).catch(function () { modal('<div>Sem internet para gerar o Pix.</div><button data-x="1" style="' + BT + 'background:#333;color:#fff">Fechar</button>').querySelector('[data-x]').onclick = fecharModal; });
  }

  // v437: QR em TELA CHEIA para o cliente pagar no balcão (fundo branco, QR grande, valor). Toque em ✕ para sair.
  function telaCheia(j, q) {
    var f = document.getElementById('osFullTela');
    if (!f) { f = document.createElement('div'); f.id = 'osFullTela'; document.body.appendChild(f); }
    f.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;font-family:inherit';
    f.innerHTML = '<button id="osFx" aria-label="Fechar" style="position:absolute;top:calc(14px + env(safe-area-inset-top));right:14px;width:48px;height:48px;border-radius:50%;border:0;background:#eee;font-size:26px;color:#333">✕</button>' +
      '<div style="font-size:15px;letter-spacing:2px;color:#8a7440;font-weight:700">HR MÁRMORES E GRANITOS</div>' +
      '<div style="font-size:18px;margin-top:6px;color:#444">' + (q.cli || '') + ' · ' + j.rotulo + '</div>' +
      '<div style="font-size:44px;font-weight:800;margin:4px 0 10px">' + brl(j.valor) + '</div>' +
      '<img src="data:image/png;base64,' + j.png + '" style="width:min(86vw,62vh);height:auto;image-rendering:pixelated">' +
      '<div id="osFullSt" style="margin-top:14px;font-size:17px;color:#9a7b20;font-weight:700">Abra o app do seu banco → Pix → Ler QR code</div>';
    f.querySelector('#osFx').onclick = function () { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} f.remove(); };
    try { (document.documentElement.requestFullscreen || function () {}).call(document.documentElement); } catch (e) {}
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { f._wl = w; }).catch(function () {}); } catch (e) {}
  }
  function pagoTelaCheia() {
    var f = document.getElementById('osFullTela'); if (!f) return;
    var st = f.querySelector('#osFullSt'); if (st) { st.innerHTML = '<div style="font-size:64px">✅</div>Pagamento recebido. Obrigado!'; st.style.color = '#0a8f4a'; st.style.fontSize = '22px'; }
    var im = f.querySelector('img'); if (im) im.style.opacity = '.15';
  }

  /* ---------- barra na tela do orçamento ---------- */
  var ETAPAS = [
    { id: 'rascunho', ic: '📝', tx: 'Rascunho', sub: 'Salvo para terminar depois', cor: '#9aa3ad' },
    { id: 'aguardando', ic: '⏳', tx: 'Aguardando', sub: 'Enviado, esperando o cliente', cor: '#e8b64a' },
    { id: 'aceito', ic: '✅', tx: 'Aceito', sub: 'Fechado e na agenda', cor: '#4cd38a' }
  ];
  function desenhar() {
    var res = document.getElementById('resArea'), q = atual();
    var sec = document.getElementById('osSec');
    if (!res || !q || res.style.display === 'none') { if (sec) sec.remove(); return; }
    if (!sec) { sec = document.createElement('div'); sec.id = 'osSec'; sec.className = 'sec mt'; res.insertBefore(sec, res.firstChild); }
    var h = noHist(q) || q, st = statusDe(h), cur = st === 'aceito' || st === 'concluido' ? 'aceito' : (h._rascunho ? 'rascunho' : (noHist(q) ? 'aguardando' : ''));
    var tot = totalDe(h), rec = r2(h._valorRecebido || 0), pc = tot > 0 ? Math.min(100, Math.round(rec / tot * 100)) : 0, et = ETAPAS.filter(function (e) { return e.id === cur; })[0];
    var html = '<div style="background:linear-gradient(160deg,rgba(201,168,76,.10),rgba(255,255,255,.02));border:1px solid rgba(201,168,76,.28);border-radius:18px;padding:14px">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px"><b style="font-size:.95rem">Situação do orçamento</b><span style="font-size:.78rem;color:' + (et ? et.cor : '#8d826c') + '">' + (et ? et.sub : 'Ainda não salvo') + '</span></div>' +
      '<div style="display:flex;background:rgba(0,0,0,.35);border-radius:14px;padding:4px;gap:4px">' + ETAPAS.map(function (e) { var on = e.id === cur;
        return '<button data-os="' + e.id + '" style="flex:1;min-width:0;border:0;border-radius:11px;padding:11px 4px;cursor:pointer;font-weight:700;font-size:.86rem;display:flex;flex-direction:column;align-items:center;gap:3px;transition:background .2s;' +
          (on ? 'background:' + e.cor + ';color:#14100a;box-shadow:0 4px 14px ' + e.cor + '55' : 'background:transparent;color:var(--t2,#cfc4ac)') + '"><span style="font-size:1.25rem">' + e.ic + '</span>' + e.tx + '</button>'; }).join('') + '</div>';
    if (cur === 'aceito') html += '<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:6px"><span style="color:var(--t3,#a99d85)">Recebido</span><span><b style="color:#ecd27c">' + brl(rec) + '</b> <span style="color:var(--t3,#a99d85)">de ' + brl(tot) + '</span></span></div>' +
      '<div style="height:8px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden"><div style="height:100%;width:' + pc + '%;background:linear-gradient(90deg,#4cd38a,#b8e986);border-radius:5px"></div></div>' +
      (rec < tot - 0.01 ? '<button data-os="qr" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:12px;padding:13px;border:0;border-radius:13px;background:linear-gradient(135deg,#e6c66a,#b8923a);color:#1a1306;font-weight:800;font-size:.95rem;cursor:pointer">💠 Receber com Pix · falta ' + brl(tot - rec) + '</button>'
        : '<div style="margin-top:10px;text-align:center;color:#4cd38a;font-weight:700">✅ Totalmente pago</div>') + '</div>';
    else if (cur !== 'rascunho') html += '<div style="margin-top:10px;font-size:.8rem;color:var(--t3,#a99d85);text-align:center">Cliente aceitou na hora? Toque em <b style="color:#4cd38a">✅ Aceito</b> e gere o Pix.</div>';
    html += '</div>';
    if (sec._h !== html) { sec._h = html; sec.innerHTML = html;
      sec.querySelectorAll('[data-os]').forEach(function (x) { x.onclick = function () { var k = x.dataset.os; if (k === 'qr') { var q2 = garantir(); if (q2) abrirAceite(q2); } else if (k === 'aceito' && cur === 'aceito') { var q3 = garantir(); if (q3) abrirAceite(q3); } else marcar(k); }; }); }
  }
  setInterval(function () { try { if (!(window.HRMexendo && window.HRMexendo() && document.getElementById('osSec'))) desenhar(); } catch (e) {} }, 1500);
})();
