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
  function totalDe(q) { try { if (q.formaPag === 'misto' && typeof _mistoCalc === 'function') return r2(_mistoCalc(q).total); } catch (e) {} return r2(q.vista); }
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

  function marcar(tipo) {
    var q = garantir(); if (!q) return;
    var st = statusDe(q);
    if (tipo === 'rascunho' || tipo === 'aguardando') {
      if (st === 'aceito' || st === 'concluido') { if (!confirm('Este orçamento já está como ' + st + '. Voltar para ' + (tipo === 'rascunho' ? 'Rascunho' : 'Aguardando') + '?')) return; try { _aplicarStatusOrc(q, 'pendente'); } catch (e) { q.status = 'pendente'; } }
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

  function abrirAceite(q) {
    var tot = totalDe(q), rec = r2(q._valorRecebido || 0), falta = r2(tot - rec);
    if (!(tot > 0)) { aviso('O orçamento está sem valor.'); return; }
    var m = modal('<div style="font-size:1.15rem;font-weight:800;margin-bottom:4px">✅ Cliente aceitou</div><div style="color:var(--t3,#a99d85);font-size:.9rem;margin-bottom:6px">' + (q.cli || 'Cliente') + ' · total ' + brl(tot) + (rec ? ' · já recebido ' + brl(rec) : '') + '</div>' +
      '<div style="font-weight:700;margin-top:12px">Gerar QR code Pix agora?</div>' +
      '<button data-v="' + falta + '" data-p="100" style="' + BT + 'background:#C9A84C;color:#1a1306">QR Pix do valor inteiro · ' + brl(falta) + '</button>' +
      (rec ? '' : '<button data-v="' + r2(tot / 2) + '" data-p="50" style="' + BT + 'background:#2a2418;color:#ecd27c;border:1px solid #C9A84C">QR Pix de 50% (entrada) · ' + brl(tot / 2) + '</button>') +
      '<button data-outro="1" style="' + BT + 'background:transparent;color:#ecd27c;border:1px solid #5a4c30">Outro valor</button>' +
      '<div style="font-weight:700;margin-top:16px">Ou sem QR agora:</div>' +
      '<button data-f="Na entrega" style="' + BT + 'background:transparent;color:var(--t1,#eee);border:1px solid #3a3226">Só marcar aceito (paga na entrega / depois)</button>' +
      '<button data-fechar="1" style="' + BT + 'background:transparent;color:#888">Cancelar</button>');
    m.querySelectorAll('button').forEach(function (b) { b.onclick = function () {
      if (b.dataset.fechar) return fecharModal();
      if (b.dataset.f) { aceitar(q, 0, b.dataset.f); fecharModal(); aviso('Aceito e enviado para a agenda.'); return; }
      var v = +b.dataset.v, p = +b.dataset.p;
      if (b.dataset.outro) { var s = prompt('Valor do Pix (R$):', String(r2(tot / 2)).replace('.', ',')); if (!s) return; v = r2(String(s).replace(/\./g, '').replace(',', '.')); if (!(v > 0) || v > falta + 0.01) { aviso('Valor inválido.'); return; } p = Math.round(v / tot * 100); }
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
        m.querySelector('#osCp').onclick = function () { try { navigator.clipboard.writeText(j.codigo); aviso('Código copiado.'); } catch (e) { prompt('Copie o código:', j.codigo); } };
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
  function desenhar() {
    var res = document.getElementById('resArea'), q = atual();
    var sec = document.getElementById('osSec');
    if (!res || !q || res.style.display === 'none') { if (sec) sec.remove(); return; }
    if (!sec) { sec = document.createElement('div'); sec.id = 'osSec'; sec.className = 'sec mt'; res.insertBefore(sec, res.firstChild); }
    var h = noHist(q) || q, st = statusDe(h), cur = st === 'aceito' || st === 'concluido' ? 'aceito' : (h._rascunho ? 'rascunho' : (noHist(q) ? 'aguardando' : ''));
    var rec = r2(h._valorRecebido || 0);
    function b(id, ic, tx) { var on = cur === id; return '<button data-os="' + id + '" style="flex:1;min-width:0;border-radius:12px;padding:12px 6px;font-size:.82rem;font-weight:700;cursor:pointer;border:1px solid ' + (on ? '#C9A84C' : 'var(--bd,#3a3226)') + ';background:' + (on ? '#C9A84C' : 'transparent') + ';color:' + (on ? '#1a1306' : 'var(--t1,#eee)') + '">' + ic + '<br>' + tx + '</button>'; }
    var html = '<div class="sl">Situação do orçamento</div><div style="display:flex;gap:8px">' + b('rascunho', '📝', 'Rascunho') + b('aguardando', '⏳', 'Aguardando') + b('aceito', '✅', 'Aceito') + '</div>' +
      (cur === 'aceito' ? '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:.85rem;color:var(--t3,#aaa)"><span>Recebido: <b style="color:#ecd27c">' + brl(rec) + '</b> de ' + brl(totalDe(h)) + '</span>' + (rec < totalDe(h) - 0.01 ? '<button data-os="qr" style="border:1px solid #C9A84C;background:transparent;color:#ecd27c;border-radius:10px;padding:8px 12px;font-weight:700">Gerar QR Pix</button>' : '<span style="color:#4cd38a">✅ Quitado</span>') + '</div>' : '');
    if (sec._h !== html) { sec._h = html; sec.innerHTML = html;
      sec.querySelectorAll('[data-os]').forEach(function (x) { x.onclick = function () { var k = x.dataset.os; if (k === 'qr') { var q2 = garantir(); if (q2) abrirAceite(q2); } else marcar(k); }; }); }
  }
  setInterval(function () { try { if (!(window.HRMexendo && window.HRMexendo() && document.getElementById('osSec'))) desenhar(); } catch (e) {} }, 1500);
})();
