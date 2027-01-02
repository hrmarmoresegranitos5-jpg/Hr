// app-pdf-bot.js — v10: à vista aumentado pelo dono leva o parcelado junto, e a Helena recebe o preço final (não o calculado). v9: PDF mais rápido (copia só a folha) e PDF da Helena separado do PDF do dono. v8: multa e juros do app no link. v7: prazo, empresa e instalação para o fechamento pelo link. v6: todas as pedras no link. v5: três opções de pedra no link. v4: manda também os dados da página do orçamento (link /o/nome). v3: manda também as peças (ficha de corte). v1: botão "🤖 Enviar pelo bot" na tela do PDF do orçamento.
// O bot manda o PDF ao cliente pelo WhatsApp da HR (dentro ou fora das 24 h, com o modelo aprovado da Meta),
// registra o orçamento para o acompanhamento automático (parados, retomada, cliente quente) e a assistente
// passa a saber o valor e o que foi orçado quando o cliente responder. Usa window._ultimoPdf (app-core.js).
(function () {
  if (window.__hrPdfBot) return; window.__hrPdfBot = true;
  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function aviso(t) { try { if (typeof toast === 'function') return toast(t); } catch (e) {} alert(t); }
  function b64(blob) { return new Promise(function (ok, erro) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = erro; r.readAsDataURL(blob); }); }
  function pedidoDe(q) { return [String(q.tipo || '').replace(/\+/g, ' + '), q.mat].filter(Boolean).join(' em ').slice(0, 80); }
  function telDe(q) { var t = String((q && q.tel) || '').replace(/\D/g, ''); if (!t && q && q.cli) { try { var c = (JSON.parse(localStorage.getItem('hr_clientes') || '[]')).find(function (x) { return typeof _cliNorm === 'function' ? _cliNorm(x.nome) === _cliNorm(q.cli) : x.nome === q.cli; }); if (c && c.tel) t = String(c.tel).replace(/\D/g, ''); } catch (e) {} } return t; }

  // v3: pedra e peças do orçamento (para a ficha de corte que o bot manda ao Fabrício quando o dono fecha)
  var ACB_DE = { sol_sem: 'sem', sol1: '1_lado', sol2: '2_lados', sol_45: '45', peit_sem: 'sem', peit_acb1: '1_lado', peit_acb2: '2_lados' };
  function resumoDe(q) {
    try {
      var itens = (q.ambSnap || []).map(function (a) {
        var acb = ''; Object.keys(a.svState || {}).forEach(function (k) { if (ACB_DE[k]) acb = ACB_DE[k]; });
        var ci = ''; [a, a.selCuba || {}].forEach(function (o) { Object.keys(o || {}).forEach(function (k) { var v = o[k]; if (typeof v === 'string' && /^(sobrepor|embutir|embutida|flush)$/i.test(v)) ci = v.toLowerCase(); }); }); // v5: tipo de instalação da cuba
        return { ambiente: String(a.tipo || ''), acabamento: acb, sv: Object.keys(a.svState || {}), cuba: a.selCuba ? String(a.selCuba.id || '') : '', cubaInst: ci, pecas: (a.pecas || []).map(function (p) { var rot = ''; ['n', 'nome', 'label', 'desc', 'tipo', 't', 'obs'].forEach(function (k) { if (!rot && typeof p[k] === 'string' && p[k].trim() && p[k].length < 40) rot = p[k].trim(); }); return { qtd: +p.q || 1, comp_cm: +p.w || 0, larg_cm: +p.h || 0, rot: rot }; }).filter(function (p) { return p.comp_cm > 0 && p.larg_cm > 0; }) };
      }).filter(function (it) { return it.pecas.length; });
      return itens.length ? { pedra: q.mat || '', itens: itens } : null;
    } catch (e) { return null; }
  }


  // v6: todas as pedras do catálogo no link (mesma obra, só troca a pedra), da mais em conta à mais nobre
  function opcoesDe(q) {
    try {
      if (!(q.m2 > 0) || q.tum || (CFG.emp && CFG.emp.link3op === false)) return [];
      var pedras = {}; (q.ambSnap || []).forEach(function (a) { if (a.selMat) pedras[a.selMat] = 1; }); if (Object.keys(pedras).length > 1) return [];
      var st = CFG.stones || [], mat = st.find(function (x) { return x.nm === q.mat; }); if (!mat || !(mat.pr > 0)) return [];
      var urg = 1 + (+q.urgPct || 0) / 100, base = +q._vistaCalc || +q.vista || 0, fv = base ? (+q.vista || base) / base : 1, fp = base ? (+q.parc || base * 1.15) / base : 1.15;
      var custo = function (x) { return (+q.m2) * (1 + ((x.perda != null ? +x.perda : 10) / 100)) * x.pr; };
      var L = st.filter(function (x) { return x && x.pr > 0 && x.nm && !/cliente|instala/i.test(x.nm) && x.oculto !== true && x.ativo !== false; }).map(function (x) {
        if (x.id === mat.id) return { nm: String(x.nm).slice(0, 60), fin: String(x.fin || '').slice(0, 30), tag: String(x.cat || '').slice(0, 24), atual: true, vista: +q.vista || 0, parc: +q.parc || 0 };
        var d = (custo(x) - custo(mat)) * urg; return { nm: String(x.nm).slice(0, 60), fin: String(x.fin || '').slice(0, 30), tag: String(x.cat || '').slice(0, 24), vista: Math.round((+q.vista + d * fv) * 100) / 100, parc: Math.round((+q.parc + d * fp) * 100) / 100 };
      }).filter(function (o) { return o.parc > 0; }).sort(function (a, b) { return a.parc - b.parc; });
      if (L.length < 2) return [];
      return L;
    } catch (e) { return []; }
  }
  // v4: dados da página do orçamento que o cliente abre pelo link (sem custos, sem preço por item)
  function linkDe(q) {
    try {
      var snaps = q.ambSnap || [], amb = snaps.map(function (s) {
        var t = String(s.tipo || ''), defs = (typeof SV_DEFS !== 'undefined' && SV_DEFS[s.tipo]) || [], sv = [];
        Object.keys(s.svState || {}).forEach(function (k) { var l = ''; defs.forEach(function (g) { (g.its || []).forEach(function (it) { if (it.k === k) l = it.l; }); }); if (l) sv.push(String(l).replace(/\s*\(.*?\)\s*$/, '').slice(0, 50)); });
        // v459: peças do próprio ambiente (antes juntava as de todos os ambientes do mesmo tipo: soleira sem + com saíam repetidas); lado 2 do L vai junto do lado 1
        var pc = [];
        if (s.pecas && s.pecas.length) (s.pecas || []).forEach(function (p, i) {
          if (!(+p.w > 0 && +p.h > 0)) return;
          if (p.L && i > 0 && pc.length) { pc[pc.length - 1].lb = +p.Ltot || ((+p.w || 0) + (+s.pecas[i - 1].h || 0)); return; }
          pc.push({ d: String(p.desc || t || 'Peça').slice(0, 40), w: +p.w || 0, h: +p.h || 0, q: +p.q || 1 });
        });
        else pc = (q.pds || []).filter(function (p) { return String(p.desc || '').indexOf(t + ': ') === 0 || snaps.length === 1; }).map(function (p) { return { d: String(p.desc || 'Peça').replace(t + ': ', '').slice(0, 40), w: +p.w || 0, h: +p.h || 0, q: +p.q || 1 }; }).filter(function (p) { return p.w > 0 && p.h > 0; });
        pc = pc.slice(0, 30);
        var cb = s.selCuba ? String(s.selCuba.nm || s.selCuba.nome || '').slice(0, 50) : '';
        return { t: t.replace(/^[^A-Za-zÀ-ú]+/, '').slice(0, 30), sv: sv.slice(0, 15), pc: pc, cuba: cb };
      });
      var inc = []; try { if (typeof _pdfInclusos === 'function') inc = _pdfInclusos(q); } catch (e) {}
      var fin = ''; try { var st = (CFG.stones || []).find(function (x) { return x.nm === q.mat; }); fin = st ? String(st.fin || '') : ''; } catch (e) {}
      var ate = ''; try { ate = typeof _orcValidoAte === 'function' ? (_orcValidoAte(q) || '') : ''; } catch (e) {}
      return { vista: +q.vista || 0, parc: +q.parc || 0, mostrarVista: q.mostrarVista !== false, parcN: +q.parcN || 0, m2: +q.m2 || 0, pedra: String(q.mat || '').slice(0, 60), fin: fin.slice(0, 30), data: q.date || '', ate: String(ate).slice(0, 10), amb: amb.slice(0, 8), inc: inc.slice(0, 16).map(function (x) { return String(x).slice(0, 90); }), cidade: String(q.cidade || '').slice(0, 40), ops: opcoesDe(q), bol: q.formaPag === 'boleto' ? { n: (typeof _boletoCalc === 'function' ? _boletoCalc(q).n : (+q.bolN || 1)), vista: q.bolBase === 'vista' ? 1 : 0, ent: (typeof _boletoCalc === 'function' && _boletoCalc(q).livre) ? +q.bolEnt : 0, tx: (typeof _boletoCalc === 'function') ? _boletoCalc(q).taxa : 0 } : null, prazo: +q.prazoDias || 0, cobr: (function () { try { var c = _encargosTxt(); return { multa: c.multa, juros: c.juros, carencia: c.carencia }; } catch (e) { return null; } })(), inst: (q.acN || []).some(function (x) { return /instala/i.test(x); }), emp: { nome: String((CFG.emp && CFG.emp.nome) || 'HR Mármores e Granitos').slice(0, 60), cnpj: String((CFG.emp && CFG.emp.cnpj) || '').slice(0, 20), cidade: String((CFG.emp && CFG.emp.cidade) || '').slice(0, 40) } };
    } catch (e) { return null; }
  }
  function codDe(q) { try { var c = (JSON.parse(localStorage.getItem('hr_clientes') || '[]')).find(function (x) { return typeof _cliNorm === 'function' && _cliNorm(x.nome) === _cliNorm(q.cli); }); return (c && c.cod) || ''; } catch (e) { return ''; } }
  // v2: todo PDF de orçamento gerado no app fica guardado no bot (ele manda depois, sem o app aberto)
  var guardados = [];
  setInterval(function () { guardar(window._ultimoPdf); guardar(window._ultimoPdfBot); }, 3000); // v9: o PDF feito pela Helena vem separado do PDF do dono
  function guardar(u) {
    if (!u || !u.blob || guardados.indexOf(u.em) > -1 || !base()) return;
    guardados.push(u.em); if (guardados.length > 50) guardados.shift();
    var q = u.q || {}; if (!(u.num || q.orcNum || q.id) || u.blob.size > 6 * 1024 * 1024) return;
    b64(u.blob).then(function (pdf) {
      return fetch(base() + '/bot/orcpdf/guardar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ qId: q.id || '', orcNum: u.num || q.orcNum || '', cliente: q.cli || '', cliCod: codDe(q), tel: telDe(q), valor: (q.vista || q.parc || 0), pedido: pedidoDe(q), arquivo: u.nome, resumo: resumoDe(q), link: linkDe(q), pdf: pdf }) });
    }).then(function (r) { return r && r.json ? r.json() : null; }).then(function (j) { if (j && j.link) u.link = j.link; // v451: link da página do orçamento para a legenda do Compartilhar
    }).catch(function () {});
  }

  function botao(share) {
    if (document.getElementById('pdfBtnBot') || !base()) return;
    var t0 = Date.now() - 1500, b = document.createElement('button'); b.id = 'pdfBtnBot'; b.disabled = true;
    b.style.cssText = 'background:#0f2a1a;border:1px solid rgba(93,191,122,.45);color:#7fdc9c;padding:7px 12px;border-radius:8px;font-size:.72rem;font-weight:800;cursor:pointer;font-family:Outfit,sans-serif;white-space:nowrap;opacity:.5;';
    b.innerHTML = '🤖 Enviar pelo bot';
    share.parentNode.insertBefore(b, share.nextSibling);
    var espera = setInterval(function () { if (!document.body.contains(b)) { clearInterval(espera); return; } var u = window._ultimoPdf; if (u && u.em >= t0) { b.disabled = false; b.style.opacity = '1'; clearInterval(espera); } }, 400);
    b.onclick = async function () {
      var u = window._ultimoPdf; if (!u || u.em < t0) return aviso('O PDF ainda não ficou pronto.');
      var q = u.q || {}, tel = telDe(q);
      tel = (await hrTexto('WhatsApp de ' + (q.cli || 'o cliente') + ' (com DDD):', tel ? tel.replace(/^55/, '') : ''));
      if (tel == null) return; tel = tel.replace(/\D/g, ''); if (tel.length < 10) return aviso('Número incompleto: use DDD + número.');
      var valor = (q.vista || q.parc || 0), pedido = pedidoDe(q);
      if (!(await hrPergunta('Mandar o orçamento ' + (u.num || '') + ' para ' + (q.cli || 'o cliente') + ' pelo WhatsApp da HR?\n\nO bot acompanha sozinho: se o cliente sumir, aparece em "orçamentos parados" para retomar.'))) return;
      b.disabled = true; b.innerHTML = '⏳ Enviando…';
      b64(u.blob).then(function (pdf) {
        return fetch(base() + '/bot/orcamento/enviar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ tel: tel, nome: q.cli || '', pdf: pdf, arquivo: u.nome, valor: valor, pedido: pedido, qId: q.id || '', orcNum: u.num || q.orcNum || '', cliCod: codDe(q), link: linkDe(q) }) }).then(function (r) { return r.json(); });
      }).then(function (j) {
        if (j && j.ok) { b.innerHTML = '✓ Enviado'; if (j.link) { try { navigator.clipboard.writeText(j.link); } catch (e) {} } aviso('🤖 ' + String(j.texto || 'Orçamento enviado pelo bot.').slice(0, 220)); if (q && !q.tel) { try { q.tel = tel; if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (e) {} } }
        else { b.disabled = false; b.innerHTML = '🤖 Enviar pelo bot'; aviso('⚠️ ' + ((j && (j.erro || j.error)) || 'Não deu para enviar.')); }
      }).catch(function (e) { b.disabled = false; b.innerHTML = '🤖 Enviar pelo bot'; aviso('⚠️ ' + e.message); });
    };
  }
  // v514/v515: "Helena manda o orçamento" direto da tela do orçamento — gera o PDF, manda ao cliente pelo WhatsApp da HR com o
  //   link da página do orçamento e registra para o acompanhamento. Blindado: um envio por vez, bibliotecas do PDF carregadas
  //   com aviso de falha, prazo para gerar, tamanho conferido, nova tentativa automática sem mandar em dobro (reqId no worker).
  function carregar(src) { return new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { erro(new Error('Sem internet para preparar o PDF. Confira a conexão e tente de novo.')); }; document.head.appendChild(s); }); }
  function libsPdf() {
    if (typeof html2canvas !== 'undefined' && window.jspdf) return Promise.resolve();
    return (typeof html2canvas !== 'undefined' ? Promise.resolve() : carregar('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'))
      .then(function () { return window.jspdf ? null : carregar('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); });
  }
  // v9: o html2canvas copiava o app INTEIRO (todas as telas) antes de desenhar só a folha. Agora copia só a folha: bem mais rápido no celular.
  function acelerar() {
    var h = window.html2canvas; if (typeof h !== 'function' || h.__hr) return;
    var novo = function (el, op) {
      if (el && el.id === 'pdfReceipt') op = Object.assign({ ignoreElements: function (e) { return e.parentNode === document.body && !e.contains(el) && !/^(STYLE|LINK)$/.test(e.tagName); } }, op || {});
      return h.call(this, el, op);
    };
    novo.__hr = true; window.html2canvas = novo;
  }
  window._libsPdf = function () { return libsPdf().then(acelerar); };
  window.addEventListener('load', function () { setTimeout(function () { window._libsPdf().catch(function () {}); }, 9000); }); // já deixa pronto: o primeiro PDF não espera baixar
  function pdfPelaTela(q) { // gera o PDF pelo mesmo gerador do botão PDF e devolve o arquivo
    return new Promise(function (ok, erro) {
      var fim = false, falha = function (m) { if (fim) return; fim = true; clearTimeout(tmo); window.removeEventListener('unhandledrejection', rej); window._botPdfHook = null; erro(new Error(m)); };
      var rej = function (ev) { falha('Não consegui montar o PDF (' + String((ev && ev.reason && ev.reason.message) || 'erro') .slice(0, 60) + '). Tente de novo.'); };
      var tmo = setTimeout(function () { falha('O PDF demorou demais para ficar pronto. Tente de novo.'); }, 60000);
      window.addEventListener('unhandledrejection', rej);
      window._botPdfHook = function (blob, nomeArq, qq) { if (fim) return; fim = true; clearTimeout(tmo); window.removeEventListener('unhandledrejection', rej); ok({ blob: blob, nome: nomeArq, q: qq || q }); };
      try { if (typeof pendQ !== 'undefined' && pendQ !== q) pendQ = q; gerarPDF(); } catch (e) { falha('Não consegui montar o PDF: ' + e.message); }
    });
  }
  function postar(corpo, tentativa) {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    return fetch(base() + '/bot/orcamento/enviar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify(corpo), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r.json().catch(function () { return { ok: false, erro: 'A Helena deu um erro (HTTP ' + r.status + '). Tente de novo em instantes.' }; }); }, function (e) { clearTimeout(t); throw e; })
      .catch(function (e) { if ((tentativa || 0) < 2) return new Promise(function (ok) { setTimeout(ok, 2500); }).then(function () { return postar(corpo, (tentativa || 0) + 1); }); throw new Error(e && e.name === 'AbortError' ? 'A internet está lenta: a Helena não respondeu a tempo. Veja no WhatsApp da Helena se chegou o aviso antes de mandar de novo.' : 'Sem conexão com a Helena. Confira a internet e tente de novo.'); });
  }
  // v10: o parcelado nunca fica menor que o à vista. Com desconto, continua no valor calculado; se o dono AUMENTOU o à vista, sobe junto (15%).
  function acertaParc(q) {
    if (!q || !(+q.vista > 0) || !(+q.parc > 0) || q.parcDesconto > 0) return false;
    if (!(+q.vista > (+q._vistaCalc || 0) + 0.004 && q._vistaCalc) && !(+q.parc < +q.vista - 0.004)) return false;
    var np = Math.round(q.vista * 1.15 * 100) / 100; if (+q.parc >= np - 0.004) return false;
    q.parc = np; q.p8 = Math.round(np / 8 * 100) / 100; return true;
  }
  var ajusteOrig = window.aplicarVistaAdj;
  if (typeof ajusteOrig === 'function') window.aplicarVistaAdj = function () {
    var r = ajusteOrig.apply(this, arguments), f = window._formaPagEscolhida || 'vista';
    if (f !== 'parcelado' && f !== 'boleto' && typeof pendQ !== 'undefined' && acertaParc(pendQ)) { _applyVistaToUI(); aviso('✓ À vista R$ ' + fm(pendQ.vista) + ' · parcelado R$ ' + fm(pendQ.parc)); }
    return r;
  };
  var pdfOrig = window.gerarPDF; // orçamento já salvo com o parcelado menor: conserta ao gerar o PDF
  if (typeof pdfOrig === 'function') window.gerarPDF = function () {
    try { if (typeof pendQ !== 'undefined' && pendQ && +pendQ.parc < +pendQ.vista - 0.004 && acertaParc(pendQ)) { _applyVistaToUI(); DB.sv(); } } catch (e) {}
    return pdfOrig.apply(this, arguments);
  };
  window._helenaMandarOrc = function (q, tel, msg, done) {
    var acabar = function (ok, j) { window.__helEnviando = null; try { done && done(ok, j); } catch (e) {} };
    if (window.__helEnviando) { aviso('Já estou mandando um orçamento, espere terminar.'); return; }
    if (!base()) { aviso('Helena não configurada neste aparelho'); return done && done(false); }
    if (typeof gerarPDF !== 'function') { aviso('Gerador de PDF indisponível: atualize o app.'); return done && done(false); }
    if (!q || !String(q.cli || '').trim()) { aviso('O orçamento está sem o nome do cliente.'); return done && done(false); }
    if (!(+q.vista > 0 || +q.parc > 0)) { aviso('O orçamento está sem valor. Calcule antes de mandar.'); return done && done(false); }
    window.__helEnviando = { id: q.id, em: Date.now() };
    var reqId = 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    window._libsPdf().then(function () { return pdfPelaTela(q); }).then(function (r) {
      if (!r.blob || !(r.blob.size > 500)) throw new Error('O PDF saiu vazio. Tente de novo.');
      if (r.blob.size > 7.5 * 1024 * 1024) throw new Error('O PDF ficou grande demais para o WhatsApp (' + (r.blob.size / 1048576).toFixed(1) + ' MB). Tire algumas fotos do orçamento e tente de novo.');
      var qq = r.q, valor = (qq.vista || qq.parc || 0);
      return b64(r.blob).then(function (pdf) { return postar({ reqId: reqId, tel: tel, nome: qq.cli || '', pdf: pdf, arquivo: r.nome, valor: valor, pedido: pedidoDe(qq), qId: qq.id || '', orcNum: qq.orcNum || '', cliCod: codDe(qq), link: linkDe(qq), mensagem: msg || '' }); })
        .then(async function (j) { if (j && j.equipe && typeof _helenaConfirmaEquipe === 'function' && await _helenaConfirmaEquipe(j.equipe, qq.cli)) { try { _helenaTirarDoRH(tel); } catch (e) {} return b64(r.blob).then(function (pdf) { return postar({ reqId: reqId + 'e', naoEquipe: true, tel: tel, nome: qq.cli || '', pdf: pdf, arquivo: r.nome, valor: valor, pedido: pedidoDe(qq), qId: qq.id || '', orcNum: qq.orcNum || '', cliCod: codDe(qq), link: linkDe(qq), mensagem: msg || '' }); }); } return j; })
        .then(function (j) {
          if (j && j.ok) { qq._helenaOrcEm = Date.now(); qq._helenaOrcTel = tel; try { DB.sv(); } catch (e) {} aviso('🤖 Helena mandou o orçamento a ' + (qq.cli || 'o cliente') + (j.link ? ' com o link da página' : '') + '. Ela acompanha daqui.'); acabar(true, j); }
          else throw new Error((j && (j.erro || j.error)) || 'A Helena não conseguiu mandar.');
        });
    }).catch(function (e) { aviso('⚠️ ' + String(e && e.message || e).slice(0, 220)); acabar(false); });
  };
  new MutationObserver(function () { var s = document.getElementById('pdfBtnShare') || document.getElementById('pdfBtnDown'); if (s && !document.getElementById('pdfBtnBot')) botao(s); }).observe(document.body, { childList: true, subtree: true });
})();
