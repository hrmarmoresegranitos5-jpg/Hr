// ═══════════════════════════════════════════════════════════════════════════
// app-fin-conferencia.js — CONFERÊNCIA DO EXTRATO (v2: + cadastro de clientes vindo do bot)
//   O bot manda (GET /bot/fin/tarefa) as linhas lidas dos prints do extrato do Mercado Pago; o app compara com as
//   finanças (DB.t) e devolve o resultado (POST /bot/fin/tarefa/resultado). Depois o bot manda as correções que o
//   Sr. Hangel aprovou no WhatsApp: renomear, adicionar e apagar lançamentos.
//   Só mexe em lançamentos do MERCADO PAGO (dinheiro, outras contas e lançamentos à mão nunca são apontados como sobrando).
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var POLL_MS = 8000, busy = false, feitos = {};
  var RE_BANCO = /\b(institui|pagamentos?|banco|bank|caixa econ|nu ?pag|nubank|picpay|mercado ?pago|stone|pagseguro|pagbank|inter\b|c6|sicoob|sicredi|bradesco|ita[uú]|santander|cooperativa|cr[eé]dito|financeira|neon|original|safra|btg|cora\b|asaas|unicred|banrisul|digio|recargapay|s\.?\s?a\.?$)/i;
  var RE_INTERNO = /reserv|rendiment|cofrinho|caixinha|dinheiro (guardado|retirado)|transfer[eê]ncia (entre|para) (minha|sua)s? conta|resgate|aplica[cç][aã]o/i;
  var RE_GENERICO_IN = /^recebido de (cliente|payment|pagamento|mercado pago)\b/i;
  var RE_GENERICO_OUT = /^(pix enviado|pagamento com pix|payment|pagamento|transfer[eê]ncia enviada)\b/i;

  function base() { try { return String(_getBotCfg().url || '').replace(/\/+$/, ''); } catch (e) { return ''; } }
  function api(path, opts) { opts = opts || {}; opts.headers = _botHeaders(); return fetch(base() + path, opts).then(function (r) { return r.json(); }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, function (x) { return x.toLowerCase(); }); }
  function dias(a, b) { return Math.round((Date.parse(a + 'T12:00:00') - Date.parse(b + 'T12:00:00')) / 86400000); }
  function ehMP(t) { return !!(t.mpId || t.origem === 'mpx' || t.origem === 'mp' || /mercado ?pago/i.test(t.desc || '')); }
  function primeiroNome(n) { return norm(n).split(' ').filter(function (w) { return w.length > 2; })[0] || ''; }

  function conferir(linhas) {
    var trans = (DB.t || []).filter(function (t) { return t && (t.type === 'in' || t.type === 'out') && t.date; });
    var usados = {}, res = { batem: 0, renomear: [], faltamIn: [], faltamOut: [], sobrando: [], ignoradas: 0 };
    var validas = linhas.filter(function (l) {
      if (RE_INTERNO.test((l.nome || '') + ' ' + (l.tipo || ''))) { res.ignoradas++; return false; }
      return l.data && l.valor > 0;
    });
    var datas = validas.map(function (l) { return l.data; }).sort();
    if (!datas.length) return res;
    res.periodo = [datas[0], datas[datas.length - 1]];
    // linhas com valor parecido primeiro as de data exata, depois ±1 dia; dentro disso prefere lançamento do MP e com o nome
    validas.forEach(function (l) {
      var cands = trans.filter(function (t) { return !usados[t.id] && t.type === l.sentido && Math.abs((Number(t.value) || 0) - l.valor) < 0.011 && Math.abs(dias(t.date, l.data)) <= 1; });
      var pn = primeiroNome(l.nome);
      cands.sort(function (a, b) {
        var sa = (a.date === l.data ? 4 : 0) + (ehMP(a) ? 2 : 0) + (pn && norm(a.desc).indexOf(pn) >= 0 ? 1 : 0);
        var sb = (b.date === l.data ? 4 : 0) + (ehMP(b) ? 2 : 0) + (pn && norm(b.desc).indexOf(pn) >= 0 ? 1 : 0);
        return sb - sa;
      });
      var t = cands[0];
      var nomeBom = (l.nome && !RE_BANCO.test(l.nome)) ? titulo(l.nome) : '';
      if (!t) { (l.sentido === 'in' ? res.faltamIn : res.faltamOut).push({ data: l.data, hora: l.hora, valor: l.valor, nome: l.nome || '', nomeBom: nomeBom, tipo: l.tipo || '' }); return; }
      usados[t.id] = 1; res.batem++;
      if (!nomeBom) return;
      var d = String(t.desc || ''), nd = norm(d);
      if (pn && nd.indexOf(pn) >= 0) return; // já tem o nome
      var leitura = (typeof window.finNomeLer === 'function') ? window.finNomeLer(t) : null;
      var para = '';
      if (l.sentido === 'in' && (RE_GENERICO_IN.test(d) || (leitura && leitura.semNome))) para = 'Recebido de ' + nomeBom + ' (Pix Mercado Pago)';
      else if (l.sentido === 'out' && ehMP(t)) {
        var semSufixo = d.replace(/\s*\((pix )?mercado pago\)\s*$/i, '');
        para = (RE_GENERICO_OUT.test(semSufixo) ? 'Pix para ' + nomeBom : semSufixo + ' — ' + nomeBom) + ' (Mercado Pago)';
      }
      if (para && para !== d) res.renomear.push({ id: t.id, de: d, para: para.slice(0, 100), valor: l.valor, data: t.date, cli: l.sentido === 'in' ? nomeBom : undefined });
    });
    trans.forEach(function (t) {
      if (usados[t.id] || !ehMP(t) || t.date < res.periodo[0] || t.date > res.periodo[1]) return;
      res.sobrando.push({ id: t.id, type: t.type, value: Number(t.value) || 0, date: t.date, desc: String(t.desc || '').slice(0, 80) });
    });
    res.faltamOut = res.faltamOut.slice(0, 60); res.faltamIn = res.faltamIn.slice(0, 60);
    return res;
  }

  function aplicar(ops) {
    var feitosN = 0, erros = 0;
    (ops || []).forEach(function (o) {
      if (o.op === 'renomear') { var t = (DB.t || []).find(function (x) { return x.id == o.id; }); if (!t) { erros++; return; } t.desc = o.desc; if (o.cli) t.cli = o.cli; feitosN++; }
      else if (o.op === 'del') { var i = (DB.t || []).findIndex(function (x) { return x.id == o.id; }); if (i < 0) { erros++; return; } DB.t.splice(i, 1); feitosN++; }
      else if (o.op === 'add') {
        var ja = (DB.t || []).some(function (x) { return x.type === o.type && Math.abs((Number(x.value) || 0) - o.value) < 0.011 && x.date === o.date && norm(x.desc) === norm(o.desc); });
        if (ja) return;
        var nt = { id: Date.now() + Math.floor(Math.random() * 1000), type: o.type, value: Number(o.value) || 0, date: o.date, desc: o.desc, origem: 'mpx', conferido: true };
        if (o.cat) nt.cat = o.cat; if (o.cli) nt.cli = o.cli;
        DB.t.unshift(nt); feitosN++;
      }
    });
    if (feitosN) {
      try { DB.sv(); } catch (e) {}
      try { if (typeof renderFin === 'function' && document.querySelector('.fin-list')) renderFin(); } catch (e) {}
      if (typeof toast === 'function') toast('🧾 Finanças conferidas: ' + feitosN + ' ajuste(s)');
    }
    return { feitos: feitosN, erros: erros };
  }

  // v2: cliente mandado pelo bot (contato do Sr. Hangel, cliente de pedido) → banco de clientes do app
  function cliente(t) {
    if (typeof CLDB === 'undefined' || !t.nome) return { feitos: 0 };
    var l = CLDB.get(), tel = String(t.tel || '').replace(/\D/g, ''), u8 = tel.slice(-8), nm = norm(t.nome);
    var c = l.find(function (x) { var xt = String(x.tel || x.telefone || '').replace(/\D/g, ''); return (u8 && xt && xt.slice(-8) === u8) || (nm && norm(x.nome || x.nm) === nm); });
    if (c) {
      var mud = {};
      if (tel && !String(c.tel || '').replace(/\D/g, '')) mud.tel = tel;
      if (t.cidade && !c.cidade) mud.cidade = t.cidade;
      if (Object.keys(mud).length) { CLDB.upd(c.id, mud); return { feitos: 1 }; }
      return { feitos: 0 };
    }
    CLDB.add({ nome: titulo(t.nome), tel: tel, cidade: t.cidade || '', obs: t.obs || '', origem: 'bot' });
    if (typeof toast === 'function') toast('👤 Cliente cadastrado pelo bot: ' + titulo(t.nome));
    return { feitos: 1 };
  }

  // v3: o cliente pediu o orçamento em imagem → baixa o PDF do bot, desenha cada página (pdf.js) e devolve em JPG
  var PDFJS = ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/'];
  function carregarPdfjs(i) {
    i = i || 0;
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (i >= PDFJS.length) return Promise.reject(new Error('não carregou o leitor de PDF (sem internet?)'));
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = PDFJS[i] + 'pdf.min.js';
      s.onload = function () { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS[i] + 'pdf.worker.min.js'; ok(window.pdfjsLib); } catch (e) { erro(e); } };
      s.onerror = function () { s.remove(); carregarPdfjs(i + 1).then(ok, erro); };
      document.head.appendChild(s);
    });
  }
  function pdfEmImagens(t) {
    return Promise.all([carregarPdfjs(), fetch(base() + '/bot/crm/midia?r=' + encodeURIComponent(t.ref), { headers: _botHeaders() }).then(function (r) { if (!r.ok) throw new Error('PDF indisponível (' + r.status + ')'); return r.arrayBuffer(); })])
      .then(function (x) { return x[0].getDocument({ data: new Uint8Array(x[1]) }).promise; })
      .then(function (doc) {
        var imgs = [], n = Math.min(doc.numPages, 10), p = Promise.resolve();
        for (var i = 1; i <= n; i++) (function (i) {
          p = p.then(function () { return doc.getPage(i); }).then(function (pg) {
            var v0 = pg.getViewport({ scale: 1 }), esc = Math.min(3, 1400 / v0.width), vp = pg.getViewport({ scale: esc });
            var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
            return pg.render({ canvasContext: cx, viewport: vp }).promise.then(function () { imgs.push(c.toDataURL('image/jpeg', 0.88).split(',')[1]); });
          });
        })(i);
        return p.then(function () { return imgs; });
      });
  }

  function ciclo() {
    if (busy || document.hidden || !base() || typeof DB === 'undefined' || !DB.t) return;
    busy = true;
    api('/bot/fin/tarefa').then(function (j) {
      var t = j && j.tarefa; if (!t || feitos[t.id]) return;
      feitos[t.id] = 1;
      var corpo = { id: t.id };
      if (t.tipo === 'pdfimg') {
        return pdfEmImagens(t).then(function (imgs) { corpo.imagens = imgs; }, function (e) { corpo.imagens = []; corpo.erro = String(e && e.message || e); })
          .then(function () { if (typeof toast === 'function') toast('🖼️ Orçamento convertido em imagem para o cliente'); return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) }); });
      }
      if (t.tipo === 'orc_aceito') { // v4: o cliente fechou pelo WhatsApp → orçamento "Aceito" no Histórico (o pagamento continua sendo lançado pelo senhor)
        var q = (DB.q || []).find(function (x) { return String(x.id) === String(t.orcId); });
        if (q && q.status !== 'aceito' && q.status !== 'entregue' && q.status !== 'concluido') {
          q.status = 'aceito'; q._statusDate = new Date().toISOString().slice(0, 10); q._fechadoPeloBot = new Date().toISOString();
          try { DB.sv(); } catch (e) {} try { if (typeof renderOrc === 'function') renderOrc(); } catch (e) {}
          if (typeof toast === 'function') toast('✅ ' + (q.cli || 'Cliente') + ' fechou pelo WhatsApp: orçamento Aceito');
        }
        corpo.feitos = q ? 1 : 0;
        return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) });
      }
      if (t.tipo === 'orc_sinal') { // v6: o cliente pagou (sinal ou total) pelo Pix do bot → orçamento Aceito e obra agendada no cronograma
        var qs = (DB.q || []).find(function (x) { return String(x.id) === String(t.orcId); }), ag = false;
        if (qs) {
          if (qs.status === 'pendente' || !qs.status) { qs.status = 'aceito'; qs._statusDate = new Date().toISOString().slice(0, 10); qs._fechadoPeloBot = qs._fechadoPeloBot || new Date().toISOString(); }
          qs._aceitoConfirmado = true; qs._valorRecebido = Math.max(+qs._valorRecebido || 0, +t.valor || 0);
          try { DB.sv(); } catch (e) {}
          try { if (typeof _agendarAposAceite === 'function') ag = !!_agendarAposAceite(qs, false); } catch (e) {}
          try { if (typeof renderOrc === 'function') renderOrc(); } catch (e) {}
          if (typeof toast === 'function') setTimeout(function () { toast('💰 ' + (qs.cli || 'Cliente') + (t.sinal ? ' pagou o sinal' : ' pagou') + ' (R$ ' + (+t.valor || 0).toFixed(2).replace('.', ',') + ')' + (ag ? ': obra no cronograma' : '')); }, 3200);
        }
        corpo.feitos = qs ? 1 : 0;
        return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) });
      }
      if (t.tipo === 'orc_data') { // v8: o cliente escolheu o dia da instalação no link e o dono confirmou → entrega da obra nessa data
        var qd = (DB.q || []).find(function (x) { return String(x.id) === String(t.orcId); }), jd = null;
        if (qd && /^\d{4}-\d{2}-\d{2}$/.test(String(t.dia || ''))) {
          qd.prazoEntrega = t.dia; qd._fixarDatas = true; qd._diaPeloCliente = t.dia;
          jd = (DB.j || []).find(function (j) { return j && j.qId === qd.id; });
          if (jd) { if (typeof window.hrMudarDiaObra === 'function') window.hrMudarDiaObra(jd, t.dia); else { jd.end = t.dia; if (jd.start && jd.start > t.dia) jd.start = t.dia; } } // v9: não empurra os outros da fila
          try { DB.sv(); } catch (e) {} try { if (typeof renderOrc === 'function') renderOrc(); } catch (e) {}
          if (typeof toast === 'function') toast('📅 ' + (qd.cli || 'Cliente') + ': instalação em ' + t.dia.split('-').reverse().join('/'));
        }
        corpo.feitos = qd ? 1 : 0;
        return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) });
      }
      if (t.tipo === 'orc_entregue') { // v7: o bot registrou a instalação/entrega → o orçamento vira "Entregue" (abre o "a receber" se faltar pagamento)
        var nrm = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
        var qe = t.orcId ? (DB.q || []).find(function (x) { return String(x.id) === String(t.orcId); }) : null;
        if (!qe && t.cliente) { var tk = nrm(t.cliente).split(/\s+/).filter(function (w) { return w.length > 2 && ['dos', 'das', 'de', 'da', 'do'].indexOf(w) < 0; }), it = nrm(t.item).split(/\s+/)[0] || '';
          var cs = (DB.q || []).filter(function (x) { var c = nrm(x.cli); return x.status === 'aceito' && tk.length && tk.every(function (w) { return c.indexOf(w) >= 0; }); });
          if (cs.length > 1 && it) { var c2 = cs.filter(function (x) { return nrm(x.tipo).indexOf(it.replace(/s$/, '')) >= 0; }); if (c2.length) cs = c2; }
          if (cs.length === 1) qe = cs[0]; }
        if (qe && qe.status !== 'entregue' && qe.status !== 'concluido' && typeof _orcMarcarEntregue === 'function') { try { _orcMarcarEntregue(qe, false); } catch (e) { console.warn('orc_entregue', e); } }
        corpo.feitos = qe ? 1 : 0;
        return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) });
      }
      if (t.tipo === 'orc_completar') return orcCompletar(t).then(function (r) { corpo.feitos = r.ok ? 1 : 0; if (!r.ok) corpo.erro = r.erro; return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) }); });
      if (t.tipo === 'conferir') corpo.resultado = conferir(t.linhas || []);
      else if (t.tipo === 'aplicar') { var r = aplicar(t.ops); corpo.feitos = r.feitos; corpo.erros = r.erros; }
      else if (t.tipo === 'cliente') { corpo.feitos = cliente(t).feitos; }
      return api('/bot/fin/tarefa/resultado', { method: 'POST', body: JSON.stringify(corpo) });
    }).catch(function () {}).then(function () { busy = false; });
  }
  // v5: o bot coletou os dados completos do cliente → atualiza o orçamento e refaz o PDF (vai sozinho ao bot e ao cliente)
  var ACB_DE = { sol_sem: 'sem', sol1: '1_lado', sol2: '2_lados', sol_45: '45', peit_sem: 'sem', peit_acb1: '1_lado', peit_acb2: '2_lados' };
  function resumoDe(q) {
    try {
      var itens = (q.ambSnap || []).map(function (a) { var acb = ''; Object.keys(a.svState || {}).forEach(function (k) { if (ACB_DE[k]) acb = ACB_DE[k]; });
        return { ambiente: String(a.tipo || ''), acabamento: acb, pecas: (a.pecas || []).map(function (p) { return { qtd: +p.q || 1, comp_cm: +p.w || 0, larg_cm: +p.h || 0 }; }).filter(function (p) { return p.comp_cm > 0 && p.larg_cm > 0; }) }; })
        .filter(function (it) { return it.pecas.length; });
      return itens.length ? { pedra: q.mat || '', itens: itens } : null;
    } catch (e) { return null; }
  }
  function b64De(blob) { return new Promise(function (ok, er) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = er; r.readAsDataURL(blob); }); }
  function orcCompletar(t) {
    var q = (DB.q || []).find(function (x) { return (t.orcId && String(x.id) === String(t.orcId)) || (t.orcNum && x.orcNum === t.orcNum); });
    if (!q) return Promise.resolve({ ok: false, erro: 'orçamento não encontrado no app' });
    if (t.cliente) q.cli = t.cliente; if (t.tel) q.tel = t.tel; if (t.cidade) q.cidade = t.cidade; if (t.end) q.end = t.end; if (t.cpf) q.cpf = t.cpf;
    if (t.formaPag) q.formaPag = t.formaPag;
    try { DB.sv(); } catch (e) {}
    try { if (typeof CLDB !== 'undefined' && CLDB.get) { var cs = CLDB.get() || [], c = cs.find(function (x) { return String(x.tel || '').replace(/\D/g, '').slice(-8) === String(t.tel || '').replace(/\D/g, '').slice(-8); }); if (c) { c.nome = t.cliente || c.nome; if (t.cidade) c.cidade = t.cidade; if (t.end) c.end = t.end; if (t.cpf) c.cpf = t.cpf; if (CLDB.sv) CLDB.sv(cs); } } } catch (e) {}
    if (typeof gerarPDF !== 'function') return Promise.resolve({ ok: false, erro: 'gerador de PDF indisponível' });
    return new Promise(function (ok) {
      var fim = function (r) { window._botPdfHook = null; ok(r); };
      var to = setTimeout(function () { fim(null); }, 30000);
      window._botPdfHook = function (blob, nome) { clearTimeout(to); var ov = document.getElementById('pdfOv'); if (ov) ov.remove(); fim({ blob: blob, nome: nome }); };
      try {
        var hoje = typeof td === 'function' ? td() : new Date().toISOString().slice(0, 10);
        var dataEst = (q.prazoEntrega && q.prazoEntrega >= hoje) ? q.prazoEntrega : (function () { var d = new Date(hoje + 'T12:00:00'); d.setDate(d.getDate() + (+q.prazoDias || +q.prazo || 15)); return d.toISOString().slice(0, 10); })();
        var dias = Math.max(1, Math.round((new Date(dataEst + 'T00:00:00') - new Date(hoje + 'T00:00:00')) / 86400000));
        window._pdfPrazoData = { dias: dias, base: hoje, dataEst: dataEst, lastEnd: null, emProd: (DB.j || []).filter(function (j) { return !j.done; }).length, hoje: hoje, isUrgent: false };
        window._formaPagEscolhida = q.formaPag || 'vista';
        pendQ = q; gerarPDF();
      } catch (e) { clearTimeout(to); fim(null); }
    }).then(function (r) {
      if (!r || !r.blob) return { ok: false, erro: 'o PDF não ficou pronto' };
      var bs = base(); return b64De(r.blob).then(function (pdf) {
        return fetch(bs + '/bot/orcpdf/guardar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ qId: q.id || '', orcNum: (String(r.nome || '').match(/ORC[-_]\d+/i) || [''])[0].replace('_', '-') || q.orcNum || '', cliente: q.cli || '', tel: String(q.tel || '').replace(/\D/g, ''), valor: q._vistaCalc != null ? q._vistaCalc : (q.vista || q.parc || 0), pedido: [String(q.tipo || '').replace(/\+/g, ' + '), q.mat].filter(Boolean).join(' em ').slice(0, 80), arquivo: r.nome, resumo: resumoDe(q), pdf: pdf }) });
      }).then(function () { if (typeof toast === 'function') toast('📄 PDF de ' + (q.cli || 'cliente') + ' refeito com os dados completos'); return { ok: true }; });
    }).catch(function (e) { return { ok: false, erro: String(e && e.message || e) }; });
  }
  window.finConferenciaAgora = ciclo;
  window._finConferir = conferir; window._finCliente = cliente; // usados em teste
  window.addEventListener('load', function () { setTimeout(function () { setInterval(ciclo, POLL_MS); ciclo(); }, 4000); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(ciclo, 800); });
})();
