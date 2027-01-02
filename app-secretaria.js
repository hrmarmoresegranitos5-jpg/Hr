// ══════════════════════════════════════════════════════════════
// SECRETÁRIA — Módulo completo (REDESIGN 2.0)
// • Briefing diário com prioridades inteligentes
// • Agendamento de visitas de medição
// • Notificações push via browser Notification API
// • Follow-up automático de orçamentos sem retorno
// • Sugestões da IA clicáveis com navegação direta
// ══════════════════════════════════════════════════════════════

// ── Inicialização lazy de DB.v (sem sobrescrever DB.sv) ──
function _getV() {
  if (!DB.v) {
    try { DB.v = JSON.parse(localStorage.getItem('hr_v')||'[]'); } catch(e){ DB.v=[]; }
  }
  return DB.v;
}
function _saveV() {
  _getV();
  try { DB._carimbar(); } catch(e){}
  setTimeout(function(){ try { if (SYNC.on) SYNC.push().catch(function(){}); } catch(e){} }, 300); // a visita vai para os outros aparelhos
  try { localStorage.setItem('hr_v', JSON.stringify(_getV())); } catch(e){}
}

// ─────────────────────────────────────────────
// NOTIFICAÇÕES
// ─────────────────────────────────────────────
var _notifLastCheck = null;

// ══════════════════════════════════════════════════════════════
// NOTIFICAÇÕES RICAS — HR Mármores
// ══════════════════════════════════════════════════════════════

function secInitNotif() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(function(perm) {
      if (perm === 'granted') secNotifDiaria();
    });
  }
  // Verifica visitas próximas a cada minuto
  setInterval(secNotifVisitasProximas, 60000);
  setTimeout(secNotifVisitasProximas, 3000);
  // Dispara resumo diário se ainda não disparou hoje
  setTimeout(secNotifDiaria, 5000);
}

// ── Resumo diário — dispara 1x por dia ─────────────────────
function secNotifDiaria() {
  if (Notification.permission !== 'granted') return;
  var hoje = td();
  var chave = 'hr_notif_dia_' + hoje;
  if (localStorage.getItem(chave)) return;

  // Marca imediatamente para não disparar duplicado
  localStorage.setItem(chave, Date.now().toString());

  var agora = new Date();
  var hh = agora.getHours();

  // Só entre 7h e 9h — depois disso não faz mais sentido como "bom dia"
  // Se o app for aberto fora desse horário, ainda dispara (usuário abriu manualmente)
  var saudacao = hh < 12 ? 'Bom dia' : hh < 18 ? 'Boa tarde' : 'Boa noite';

  var jobs      = DB.j || [];
  var trans     = DB.t || [];
  var visitas   = (typeof _getV === 'function') ? _getV() : [];

  // 1. Jobs atrasados
  var atrasados = jobs.filter(function(j) { return !j.done && j.end && dDiff(j.end) < 0; });
  if (atrasados.length) {
    var nomes = atrasados.slice(0, 3).map(function(j) {
      return j.cli + ' (' + Math.abs(dDiff(j.end)) + 'd)';
    });
    if (atrasados.length > 3) nomes.push('e mais ' + (atrasados.length - 3) + '...');
    _sendNotifRica({
      titulo:  '⚠️ ' + atrasados.length + ' job' + (atrasados.length > 1 ? 's atrasados' : ' atrasado'),
      corpo:   nomes.join(' • '),
      detalhe: 'Toque para ver a agenda',
      tag:     'hr_atrasados_' + hoje,
      urgente: true,
      vibrar:  [200, 100, 200, 100, 400]
    });
  }

  // 2. Entregas de hoje
  var entregasHoje = jobs.filter(function(j) { return !j.done && j.end === hoje; });
  if (entregasHoje.length) {
    _sendNotifRica({
      titulo:  '📦 ' + entregasHoje.length + ' entrega' + (entregasHoje.length > 1 ? 's' : '') + ' para hoje',
      corpo:   entregasHoje.slice(0, 3).map(function(j) { return j.cli; }).join(' • '),
      detalhe: 'Confirme os jobs concluídos',
      tag:     'hr_entregas_' + hoje,
      urgente: false,
      vibrar:  [100, 50, 100]
    });
  }

  // 3. Cobranças vencidas
  var pendVenc = trans.filter(function(t) { return t.type === 'pend' && t.date && t.date < hoje; });
  if (pendVenc.length) {
    var totVenc = pendVenc.reduce(function(s, t) { return s + (t.value || 0); }, 0);
    var detalhes = pendVenc.slice(0, 3).map(function(t) {
      return (t.desc || '?').slice(0, 25) + ' · R$ ' + fm(t.value || 0);
    });
    _sendNotifRica({
      titulo:  '💰 R$ ' + fm(totVenc) + ' vencido' + (pendVenc.length > 1 ? 's' : ''),
      corpo:   detalhes.join(' • '),
      detalhe: pendVenc.length + ' cobrança' + (pendVenc.length > 1 ? 's' : '') + ' em atraso',
      tag:     'hr_pend_' + hoje,
      urgente: true,
      vibrar:  [300, 100, 300]
    });
  }

  // 4. Visitas de hoje
  var visitasHoje = visitas.filter(function(v) { return v.status === 'agendada' && v.date === hoje; });
  if (visitasHoje.length) {
    var listaV = visitasHoje
      .sort(function(a, b) { return (a.hora || '').localeCompare(b.hora || ''); })
      .slice(0, 3)
      .map(function(v) { return (v.hora ? v.hora + ' — ' : '') + v.cli; });
    _sendNotifRica({
      titulo:  '📐 ' + visitasHoje.length + ' visita' + (visitasHoje.length > 1 ? 's' : '') + ' agendada' + (visitasHoje.length > 1 ? 's' : '') + ' hoje',
      corpo:   listaV.join(' • '),
      detalhe: saudacao + '! Prepare suas ferramentas.',
      tag:     'hr_visitas_' + hoje,
      urgente: false,
      vibrar:  [100, 50, 100]
    });
  }

  // 5. Follow-ups — orçamentos sem resposta há 7+ dias
  var seteDias = addD(hoje, -7);
  var followUps = (DB.q || []).filter(function(q) {
    if (!q.date || q.date > seteDias || (q.status && q.status !== 'pendente')) return false;
    var temContrato = (DB.t || []).some(function(t) {
      return t.type === 'in' && t.desc && q.cli && t.desc.toLowerCase().indexOf(q.cli.toLowerCase()) !== -1;
    });
    return !temContrato && q.cli;
  });
  if (followUps.length) {
    _sendNotifRica({
      titulo:  '📞 ' + followUps.length + ' cliente' + (followUps.length > 1 ? 's' : '') + ' sem retorno',
      corpo:   followUps.slice(0, 3).map(function(q) {
        var dias = Math.abs(dDiff(q.date));
        return q.cli + ' · há ' + dias + 'd';
      }).join(' • '),
      detalhe: 'Orçamentos aguardando resposta',
      tag:     'hr_followup_' + hoje,
      urgente: false,
      vibrar:  [100]
    });
  }
}

// ── Visitas próximas — checagem por minuto ──────────────────
function secNotifVisitasProximas() {
  if (Notification.permission !== 'granted') return;
  var hoje = td();
  var agora = new Date();
  var agoraMin = agora.getHours() * 60 + agora.getMinutes();

  (_getV()).forEach(function(v) {
    if (v.status !== 'agendada' || v.date !== hoje || !v.hora) return;
    var p = v.hora.split(':');
    var visitaMin = (+p[0]) * 60 + (+p[1]);
    var diff = visitaMin - agoraMin;

    if (diff >= 28 && diff <= 32) {
      _sendNotifRica({
        titulo:  '📐 Visita em 30 minutos!',
        corpo:   v.cli + (v.end ? ' — ' + v.end : ''),
        detalhe: 'às ' + v.hora + ' — prepare o equipamento',
        tag:     'hr_vis30_' + v.id,
        urgente: true,
        vibrar:  [200, 100, 200, 100, 200]
      });
    }
    if (diff >= -2 && diff <= 2) {
      _sendNotifRica({
        titulo:  '🚨 Hora da visita agora!',
        corpo:   v.cli + (v.end ? ' — ' + v.end : ''),
        detalhe: v.hora + ' · toque para abrir o app',
        tag:     'hr_visnow_' + v.id,
        urgente: true,
        vibrar:  [400, 200, 400, 200, 400]
      });
    }
  });
}

// ── Notificação rica ────────────────────────────────────────
var _notifEnviadas = {};

function _sendNotifRica(opts) {
  var tag = opts.tag || ('hr_' + Date.now());
  if (_notifEnviadas[tag]) return;
  _notifEnviadas[tag] = true;

  var options = {
    body:              opts.corpo + (opts.detalhe ? ' ' + opts.detalhe : ''),
    icon:              'icon-192.png',
    badge:             'icon-192.png',
    tag:               tag,
    renotify:          false,
    requireInteraction: opts.urgente || false,
    silent:            false,
    timestamp:         Date.now()
  };

  // Vibração (Android/PWA)
  if (opts.vibrar && 'vibrate' in navigator) {
    try { navigator.vibrate(opts.vibrar); } catch(e) {}
  }

  // Ações rápidas (onde suportado)
  try {
    options.actions = [
      { action: 'abrir', title: '📱 Abrir app' },
      { action: 'dispensar', title: '✕ Dispensar' }
    ];
  } catch(e) {}

  try {
    // Notificação via Service Worker quando disponível: em Android com o
    // app controlado por SW, `new Notification()` direto pode lançar
    // "Illegal constructor" — e as `actions` (abrir/dispensar) só funcionam
    // mesmo via showNotification(), o construtor direto as ignora.
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function(reg) {
        reg.showNotification(opts.titulo, options);
      }).catch(function(e) { console.warn('Notificação bloqueada:', e); });
      if (!opts.urgente) {
        // Sem instância local pra fechar sozinha; o SW cuida do tag/replace.
      }
    } else {
      var n = new Notification(opts.titulo, options);
      n.onclick = function() { window.focus(); n.close(); };
      // Notificações urgentes ficam até o usuário fechar, demais somem em 12s
      if (!opts.urgente) {
        setTimeout(function() { try { n.close(); } catch(e) {} }, 12000);
      }
    }
  } catch(e) {
    // Fallback silencioso
    console.warn('Notificação bloqueada:', e);
  }
}

// Mantém compatibilidade com código legado que chama _sendNotif
var _notifSent = {};
function _sendNotif(title, body, key) {
  _sendNotifRica({ titulo: title, corpo: body, tag: key, urgente: false, vibrar: [100] });
}

// ── Config do Bot ──
function _getBotCfg() {
  try { return JSON.parse(localStorage.getItem('hr_bot_cfg') || '{}'); } catch(e) { return {}; }
}
function _saveBotCfg(obj) {
  localStorage.setItem('hr_bot_cfg', JSON.stringify(Object.assign(_getBotCfg(), obj)));
}

function _botHeaders() {
  var h = { 'Content-Type': 'application/json' };
  var k = _getBotCfg().key;
  if (k) h['x-bot-key'] = k;
  return h;
}

var _botPollTimer = null;
var _botPolling   = false;

function botStartPoll() {
  if (_botPolling) return;
  _botPolling = true;
  _botPollTimer = setInterval(botCheckStatus, 15000);
  botCheckStatus();
}
function botStopPoll() {
  _botPolling = false;
  clearInterval(_botPollTimer);
}

function botCheckStatus() {
  var cfg = _getBotCfg();
  if (!cfg.url) return;
  fetch(cfg.url + '/bot/status', { headers: _botHeaders() })
    .then(function(r){ return r.json(); })
    .then(function(d){ _saveBotCfg({ status: d.status, code: d.code || null }); _botUpdateUI(d); })
    .catch(function(){ _botUpdateUI({ status: 'offline' }); });
}

function _botUpdateUI(d) {
  var st = d.status;
  var ind = document.getElementById('botStatusInd');
  var lbl = document.getElementById('botStatusLbl');
  var dot = document.getElementById('botStatusDot');
  var codeArea = document.getElementById('botCodeArea');
  var connectedArea = document.getElementById('botConnectedArea');
  var setupArea = document.getElementById('botSetupArea');
  if (!ind) return;

  var map = {
    connected:    { col: '#4ade80', txt: 'Conectado' },
    connecting:   { col: '#fb923c', txt: 'Conectando...' },
    disconnected: { col: '#f87171', txt: 'Desconectado' },
    offline:      { col: '#6b7280', txt: 'Servidor offline' }
  };
  var s = map[st] || map.disconnected;
  if (dot) { dot.style.background = s.col; dot.style.boxShadow = '0 0 6px ' + s.col; }
  if (lbl) { lbl.textContent = s.txt; lbl.style.color = s.col; }
  if (codeArea) codeArea.style.display = (st === 'connecting' && d.code) ? 'block' : 'none';
  if (connectedArea) connectedArea.style.display = st === 'connected' ? 'block' : 'none';
  if (setupArea) setupArea.style.display = st !== 'connected' ? 'block' : 'none';
  if (d.code && codeArea) {
    var codeEl = document.getElementById('botPairCode');
    if (codeEl) codeEl.textContent = d.code;
  }
}

function botConnect() {
  var url   = (document.getElementById('botServerUrl').value || '').trim().replace(/\/$/, '');
  var keyEl = document.getElementById('botKey');
  var key   = keyEl ? (keyEl.value || '').trim() : (_getBotCfg().key || '');
  if (!url) { toast('Informe a URL do Worker'); return; }
  if (!key) { toast('Informe a chave do bot ou o código de convite'); return; }
  if (/^[A-Za-z0-9]{6}$/.test(key) && typeof hrSegUsarConvite === 'function') { // v540: código de convite que foi para o WhatsApp do dono
    hrSegUsarConvite(url, key).then(function (j) {
      if (!j || !j.token) { toast('❌ ' + ((j && j.error) || 'Código inválido.')); return; }
      _saveBotCfg({ url: url, key: j.token }); if (keyEl) keyEl.value = j.token; botConnect();
    }).catch(function () { toast('❌ Worker não acessível. Confira a URL.'); });
    return;
  }
  _saveBotCfg({ url: url, key: key });
  var btnEl = document.getElementById('botConnectBtn');
  if (btnEl) { btnEl.textContent = '⏳ Verificando...'; btnEl.disabled = true; }
  fetch(url + '/bot/status', { headers: _botHeaders() })
  .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
  .then(function(x){
    if (btnEl) { btnEl.textContent = '🔌 Conectar ao bot'; btnEl.disabled = false; }
    if (!x.ok) { toast('❌ ' + (x.d.error || 'Falha ao conectar')); return; }
    _saveBotCfg({ status: x.d.status, phone: x.d.phone || '' });
    _botUpdateUI(x.d);
    botLoadLeads();
    toast(x.d.status === 'connected' ? '✅ Bot ativo' : '⚠️ Worker sem alguma variável configurada');
    if (window.HRSeg) HRSeg.migrar(); // v540: troca a chave mestra pela chave deste aparelho
  })
  .catch(function(){
    if (btnEl) { btnEl.textContent = '🔌 Conectar ao bot'; btnEl.disabled = false; }
    toast('❌ Worker não acessível. Confira a URL.');
  });
}

function botLoadLeads() {
  var cfg = _getBotCfg();
  var box = document.getElementById('botLeadsBox');
  if (!cfg.url || !box) return;
  fetch(cfg.url + '/bot/leads', { headers: _botHeaders() })
  .then(function(r){ return r.json(); })
  .then(function(d){
    var ls = d.leads || [];
    if (!ls.length) { box.innerHTML = '<div style="color:rgba(255,255,255,.4);font-size:11px;padding:8px 0;">Nenhum lead recebido ainda.</div>'; return; }
    box.innerHTML = ls.map(function(l){
      return '<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.08);font-size:12px;">'
        + '<b>' + escH(l.nome) + '</b> — ' + escH(l.projeto) + '<br>'
        + '<span style="color:rgba(255,255,255,.45);font-size:11px;">' + escH(l.hora) + ' · '
        + '<a href="https://wa.me/' + escH(l.numero) + '" target="_blank" style="color:#4ade80;">wa.me/' + escH(l.numero) + '</a></span></div>';
    }).join('');
  }).catch(function(){});
}

async function botDisconnect() {
  if (!(await hrPergunta('Remover a conexão do painel com o bot? (o bot continua funcionando no Worker)'))) return;
  _saveBotCfg({ status: 'disconnected', code: null, key: '' });
  _botUpdateUI({ status: 'disconnected' });
  toast('Painel desconectado do bot.');
}

// ── Lançamentos que chegam pelo WhatsApp → Finanças ──
// O bot guarda "gastei 150 com cimento" no Worker; aqui o app busca,
// grava em DB.t (mesmo formato do saveFin) e confirma pro Worker.
var _botFinBusy = false;

// Categorias de despesa válidas no app (as mesmas do select do lançamento)
var _CATS_FIN_PADRAO = ['material', 'mao_obra', 'insumos', 'fixo', 'combustivel', 'ferramentas', 'veiculo', 'outros'];
// v544: categorias novas que vêm do bot (Doações e as que a Helena criar): entram no select do lançamento e nos rótulos
function _finCatsExtrasAplicar(cats) {
  try {
    if (cats && typeof cats === 'object') localStorage.setItem('hr_cats_extra', JSON.stringify(cats));
    else cats = JSON.parse(localStorage.getItem('hr_cats_extra') || '{"doacoes":"Doações"}');
    Object.keys(cats).forEach(function(k){
      var nome = String(cats[k] || k), rot = (k === 'doacoes' ? '❤️ ' : '🏷️ ') + nome;
      ['fCat', 'teCat'].forEach(function(id){
        var sel = document.getElementById(id); if (!sel) return;
        var op = sel.querySelector('option[value="' + k + '"]');
        if (!op) { op = document.createElement('option'); op.value = k; var outros = sel.querySelector('option[value="outros"]'); sel.insertBefore(op, outros || null); }
        op.textContent = rot;
      });
      if (typeof PL_CAT_LABEL !== 'undefined' && PL_CAT_LABEL && !PL_CAT_LABEL[k]) PL_CAT_LABEL[k] = rot;
    });
  } catch (e) {}
}
setTimeout(function(){ _finCatsExtrasAplicar(); }, 1500);
function _botCatsValidas() {
  var v = [];
  try { document.querySelectorAll('#fCat option').forEach(function(o){ if (o.value) v.push(o.value); }); } catch (e) {}
  return v.length ? v : _CATS_FIN_PADRAO;
}

// Correções pedidas pelo WhatsApp depois que o lançamento já estava no app: o bot manda { id, waId, campo:'cat', novo }
// e o app aplica pelo waId, salva e devolve o resultado (ok ou o motivo de não ter aplicado). Aplicar duas vezes é inofensivo.
function _botAplicarCorrecoes(cors, base) {
  if (!cors || !cors.length) return Promise.resolve(0);
  var validas = _botCatsValidas(), alterou = 0;
  var respostas = cors.map(function(c){
    var ok = false, motivo = '';
    var t = DB.t.find(function(x){ return x.waId === c.waId; });
    if (c.campo === 'desc') { if (!t) motivo = 'não achei esse lançamento no aplicativo (talvez tenha sido apagado)'; else { if (t.desc !== c.novo) { t.desc = String(c.novo || '').slice(0, 120); alterou++; } ok = true; } } // v: descrição (A identificar → o que foi)
    else if (c.campo === 'valor') { var v = Math.round(parseFloat(c.novo) * 100) / 100; if (!t) motivo = 'não achei esse lançamento no aplicativo (talvez tenha sido apagado)'; else if (!(v > 0)) motivo = 'valor inválido'; else { if (+t.value !== v) { t.value = v; alterou++; } ok = true; } } // v324
    else if (c.campo === 'data') { if (!t) motivo = 'não achei esse lançamento no aplicativo (talvez tenha sido apagado)'; else if (!/^\d{4}-\d{2}-\d{2}$/.test(String(c.novo))) motivo = 'data inválida'; else { if (t.date !== c.novo) { t.date = c.novo; alterou++; } ok = true; } } // v324
    else if (c.campo === 'apagar') { var ix = DB.t.findIndex(function(x){ return x.waId === c.waId; }); if (ix >= 0) { DB.marcarExcluido('t', DB.t[ix].id); DB.t.splice(ix, 1); alterou++; } ok = true; } // v324: já apagado também é ok
    else if (c.campo !== 'cat') motivo = 'tipo de correção desconhecido';
    else if (!t) motivo = 'não achei esse lançamento no aplicativo (talvez tenha sido apagado)';
    else if (t.type !== 'out') motivo = 'só gastos têm categoria';
    else if (c.novo === 'prolabore') { if (!t.isProLabore || t.cat) { t.isProLabore = true; delete t.cat; alterou++; } ok = true; }
    else if (validas.indexOf(c.novo) < 0) motivo = 'a categoria "' + c.novo + '" não existe no aplicativo';
    else { if (t.cat !== c.novo || t.isProLabore) { t.cat = c.novo; delete t.isProLabore; alterou++; } ok = true; }
    return { id: c.id, ok: ok, motivo: motivo };
  });
  if (alterou) {
    try { DB.sv(); } catch (e) { return Promise.reject(e); } // só avisa o bot depois de salvar
    try { if (typeof renderFin === 'function') renderFin(); } catch (e) {}
  }
  return Promise.all(respostas.map(function(r){
    return fetch(base + '/bot/correcoes/resultado', { method: 'POST', headers: _botHeaders(), body: JSON.stringify(r) }).catch(function(){});
  })).then(function(){ return alterou; });
}

function botSyncFinancas(manual) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) { if (manual) toast('Conecte o bot primeiro (URL e chave).'); return; }
  if (typeof DB === 'undefined' || !DB || !DB.t) return;
  if (_botFinBusy) return;
  _botFinBusy = true;
  var base = String(cfg.url).replace(/\/+$/, '');
  fetch(base + '/bot/financas', { headers: _botHeaders() })
    .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
    .then(function(x){
      if (!x.ok) { _botFinBusy = false; if (manual) toast('❌ ' + (x.d.error || 'Falha ao buscar lançamentos')); return; }
      var lista = x.d.lancamentos || [];
      var cors = x.d.correcoes || [];
      if (x.d.categorias) _finCatsExtrasAplicar(x.d.categorias); // v544
      var novos = 0, ligados = 0, waIds = [];
      lista.forEach(function(l){
        waIds.push(l.waId);
        if (DB.t.some(function(t){ return t.waId === l.waId; })) return; // já importado antes
        var _jaLan = typeof finCasarChegada === 'function' ? finCasarChegada(l) : null;
        if (_jaLan) { _jaLan.waId = l.waId; if (l.mpId) _jaLan.mpId = String(l.mpId); ligados++; return; } // o mesmo dinheiro, lançado à mão antes
        var tr = { id: l.id, type: l.type, desc: l.desc, value: l.value, date: l.date, waId: l.waId, origem: 'whatsapp' };
        if (l.mpId) tr.mpId = String(l.mpId); // sem isto o app não sabia que era do Mercado Pago, e "Quem pagou?" não ensinava a Helena
        if (l.type === 'out' && (l.retirada || l.cat === 'prolabore')) {
          tr.isProLabore = true; // retirada do dono: entra em "Já retirado" (Pró-labore), não em despesas da empresa
        } else if (l.type === 'out' && l.cat) tr.cat = l.cat;
        // fechamento do dia: forma de pagamento que o dono informou ao bot (dinheiro entra em "Dinheiro na mão")
        if (l.forma === 'dinheiro' || l.forma === 'pix' || l.forma === 'cartao') tr.fpag = l.forma;
        if (l.forma === 'dinheiro') tr.origem = 'dinheiro_mao';
        DB.t.unshift(tr);
        novos++;
      });
      if (novos || ligados) {
        DB.sv();
        try { if (typeof renderFin === 'function') renderFin(); } catch (e) {}
      }
      var tarefas = [];
      // só confirma ao bot depois de salvar no app (DB.sv acima)
      if (waIds.length) tarefas.push(fetch(base + '/bot/financas/confirmar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ waIds: waIds }) }));
      tarefas.push(_botAplicarCorrecoes(cors, base));
      return Promise.all(tarefas).then(function(res){
        _botFinBusy = false;
        var corrigidas = Number(res[res.length - 1]) || 0;
        if (novos) toast('📲 ' + novos + ' lançamento(s) do WhatsApp em Finanças');
        else if (corrigidas) toast('✏️ ' + corrigidas + ' categoria(s) corrigida(s) pelo WhatsApp');
        else if (manual) toast('Nenhum lançamento novo no bot.');
      });
    })
    .catch(function(){ _botFinBusy = false; if (manual) toast('❌ Worker não acessível.'); });
}

// ── Pagamentos a funcionários que chegam pelo WhatsApp → RH (e Finanças) ──
// O bot guarda "adiantamento de 200 pro João" no Worker; aqui o app busca, registra pelo MESMO motor do formulário do RH
// (HR_FUNC.registrarPagamento: também lança em Finanças e cuida de adiantamento/saldo) e devolve o resultado ao bot.
var _botPagBusy = false;
function botSyncPagamentos(manual) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) { if (manual) toast('Conecte o bot primeiro (URL e chave).'); return; }
  if (typeof HR_FUNC === 'undefined' || !HR_FUNC.registrarPagamento) return;
  if (_botPagBusy) return;
  _botPagBusy = true;
  var base = String(cfg.url).replace(/\/+$/, '');
  fetch(base + '/bot/pagamentos', { headers: _botHeaders() })
    .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
    .then(function (x) {
      if (!x.ok) { _botPagBusy = false; if (manual) toast('❌ ' + ((x.d && x.d.error) || 'Falha ao buscar pagamentos')); return; }
      var lista = x.d.pagamentos || [];
      if (!lista.length) { _botPagBusy = false; if (manual) toast('Nenhum pagamento novo no bot.'); return; }
      var resultados = [];
      lista.forEach(function (p) {
        var res = { waId: p.waId, ok: false, erro: '' };
        try {
          var pags = HR_FUNC.getPagamentos() || {};
          var jaTem = Object.keys(pags).filter(function (k) { return pags[k].waId === p.waId; })[0];
          if (jaTem) { res.ok = true; res.pagId = jaTem; res.repetido = true; resultados.push(res); return; } // já importado antes
          var funcs = HR_FUNC.getFuncionarios() || {};
          var fid = funcs[p.funcId] ? p.funcId : null;
          if (!fid) { // o id pode ter mudado: procura pelo nome
            var alvo = String(p.nome || '').toLowerCase();
            Object.keys(funcs).forEach(function (k) { if (!fid && String(funcs[k].nome || '').toLowerCase() === alvo) fid = k; });
          }
          if (!fid) { res.erro = 'funcionário "' + (p.nome || '') + '" não encontrado no RH'; resultados.push(res); return; }
          var r = HR_FUNC.registrarPagamento({
            funcionarioId: fid, data: p.data, valor: p.valor, tipo: p.tipo || 'adiantamento',
            forma: p.forma || 'pix', obs: p.obs || '', notificar: false
          });
          if (!r || !r.ok) { res.erro = (r && r.erro) || 'não foi possível registrar'; resultados.push(res); return; }
          var pg = HR_FUNC.getPagamentos();
          if (pg[r.id]) { pg[r.id].waId = p.waId; pg[r.id].origem = 'whatsapp'; HR_FUNC.savePagamentos(pg); }
          res.ok = true; res.pagId = r.id; resultados.push(res);
        } catch (e) { res.erro = String((e && e.message) || e).slice(0, 120); resultados.push(res); }
      });
      return fetch(base + '/bot/pagamentos/resultado', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ resultados: resultados }) })
        .then(function () {
          _botPagBusy = false;
          var ok = resultados.filter(function (r) { return r.ok && !r.repetido; }).length;
          if (ok) toast('👷 ' + ok + ' pagamento(s) do WhatsApp registrado(s) no RH');
          try { if (typeof renderFin === 'function') renderFin(); } catch (e) {}
        });
    })
    .catch(function () { _botPagBusy = false; if (manual) toast('❌ Worker não acessível.'); });
}
window.botSyncPagamentos = botSyncPagamentos;
setTimeout(function () { botSyncPagamentos(false); }, 8000);
setInterval(function () { botSyncPagamentos(false); }, 60000);

// ── Avisos de falta que chegam pelo WhatsApp → importação do ponto ──
// "O Hugo pediu pra faltar hoje, desconta dos extras": o bot guarda o aviso no Worker; aqui o app busca e salva em
// hr_avisos_falta (por funcionário e data). A importação do ponto lê esse registro e mostra o aviso no dia.
// O desconto é sempre das horas extras (regra do sistema); não altera nenhum cálculo de pagamento.
var _botFaltaBusy = false;
function botSyncFaltas(manual) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) { if (manual) toast('Conecte o bot primeiro (URL e chave).'); return; }
  if (typeof HR_FUNC === 'undefined' || !HR_FUNC.getFuncionarios) return;
  if (_botFaltaBusy) return;
  _botFaltaBusy = true;
  var base = String(cfg.url).replace(/\/+$/, '');
  fetch(base + '/bot/faltas', { headers: _botHeaders() })
    .then(function (r) { if (r.status === 404) clearInterval(_botFaltaRelogio); return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
    .then(function (x) {
      if (!x.ok) { _botFaltaBusy = false; if (manual) toast('❌ ' + ((x.d && x.d.error) || 'Falha ao buscar avisos de falta')); return; }
      var lista = x.d.faltas || [];
      if (!lista.length) { _botFaltaBusy = false; if (manual) toast('Nenhum aviso de falta novo no bot.'); return; }
      var avisos = {};
      try { avisos = JSON.parse(localStorage.getItem('hr_avisos_falta') || '{}') || {}; } catch (e) { avisos = {}; }
      var limite = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
      Object.keys(avisos).forEach(function (k) { if (avisos[k] && avisos[k].data && avisos[k].data < limite) delete avisos[k]; });
      var resultados = [], novos = 0;
      lista.forEach(function (p) {
        var res = { waId: p.waId, ok: false, erro: '' };
        try {
          if (avisos[p.waId]) { res.ok = true; res.repetido = true; resultados.push(res); return; } // já importado antes
          var funcs = HR_FUNC.getFuncionarios() || {};
          var fid = funcs[p.funcId] ? p.funcId : null;
          if (!fid) { // o id pode ter mudado: procura pelo nome
            var alvo = String(p.nome || '').toLowerCase();
            Object.keys(funcs).forEach(function (k) { if (!fid && String(funcs[k].nome || '').toLowerCase() === alvo) fid = k; });
          }
          if (!fid) { res.erro = 'funcionário "' + (p.nome || '') + '" não encontrado no RH'; resultados.push(res); return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.data || ''))) { res.erro = 'data inválida'; resultados.push(res); return; }
          avisos[p.waId] = { waId: p.waId, funcId: fid, nome: p.nome || '', data: p.data, parte: p.parte || '', motivo: p.motivo || '', desconto: 'extras', criadoEm: Date.now(), origem: 'whatsapp' };
          novos++;
          res.ok = true; resultados.push(res);
        } catch (e) { res.erro = String((e && e.message) || e).slice(0, 120); resultados.push(res); }
      });
      try { localStorage.setItem('hr_avisos_falta', JSON.stringify(avisos)); }
      catch (e) { resultados.forEach(function (r) { if (r.ok && !r.repetido) { r.ok = false; r.erro = 'não foi possível salvar no aplicativo'; } }); novos = 0; }
      return fetch(base + '/bot/faltas/resultado', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ resultados: resultados }) })
        .then(function () {
          _botFaltaBusy = false;
          if (novos) toast('📩 ' + novos + ' aviso(s) de falta do WhatsApp para a importação do ponto');
        });
    })
    .catch(function () { _botFaltaBusy = false; if (manual) toast('❌ Worker não acessível.'); });
}
window.botSyncFaltas = botSyncFaltas;
setTimeout(function () { botSyncFaltas(false); }, 9000);
// A Helena ainda não tem essa parte: se ela responder "não existe", para de perguntar a cada minuto.
var _botFaltaRelogio = setInterval(function () { botSyncFaltas(false); }, 60000);

// ── Anotações que chegam pelo WhatsApp → área Anotações ──
// O bot guarda "anotar Maria: soleira 0,90 x 0,15" no Worker; aqui o app busca,
// grava em DB.n (mesmo formato do formulário do app) e confirma pro Worker.
var _botNotasBusy = false;

function botSyncNotas(manual) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) { if (manual) toast('Conecte o bot primeiro (URL e chave).'); return; }
  if (typeof DB === 'undefined' || !DB) return;
  if (!Array.isArray(DB.n)) DB.n = [];
  if (_botNotasBusy) return;
  _botNotasBusy = true;
  fetch(cfg.url + '/bot/notas', { headers: _botHeaders() })
    .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
    .then(function(x){
      if (!x.ok) { _botNotasBusy = false; if (manual) toast('⚠ ' + (x.d.error || 'Falha ao buscar anotações')); return; }
      var lista = x.d.notas || [];
      var novos = 0, waIds = [];
      lista.forEach(function(n){
        waIds.push(n.waId);
        if (DB.n.some(function(e){ return e.waId === n.waId; })) return; // já importada antes
        DB.n.unshift({ id: n.id, cliente: n.cliente || '', texto: n.texto, tipo: n.tipo || 'geral', origem: 'whatsapp', waId: n.waId });
        novos++;
      });
      if (novos) {
        DB.sv();
        try { if (typeof renderNotas === 'function') renderNotas(); } catch (e) {}
      }
      if (!waIds.length) { _botNotasBusy = false; if (manual) toast('Nenhuma anotação nova no bot.'); return; }
      return fetch(cfg.url + '/bot/notas/confirmar', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ waIds: waIds }) })
        .then(function(){ _botNotasBusy = false; if (novos) toast('📝 ' + novos + ' anotação(ões) do WhatsApp em Anotações'); else if (manual) toast('Nenhuma anotação nova no bot.'); });
    })
    .catch(function(){ _botNotasBusy = false; if (manual) toast('⚠ Worker não acessível.'); });
}

// Busca sozinho: ao abrir o app e depois a cada 1 minuto
setTimeout(function(){ botSyncFinancas(false); }, 4000);
setInterval(function(){ botSyncFinancas(false); }, 60000);
setTimeout(function(){ botSyncNotas(false); }, 6000);
setInterval(function(){ botSyncNotas(false); }, 60000);

// ── Falas do bot (editor) ──
var _botFalasData = null;

function botToggleFalas() {
  var box = document.getElementById('botFalasBox');
  if (!box) return;
  if (box.style.display === 'block') { box.style.display = 'none'; return; }
  box.style.display = 'block';
  botLoadFalas();
}

function botLoadFalas() {
  var cfg = _getBotCfg();
  var box = document.getElementById('botFalasBox');
  if (!cfg.url || !box) return;
  box.innerHTML = '<div style="color:rgba(255,255,255,.5);font-size:12px;padding:8px 0;">Carregando falas...</div>';
  fetch(cfg.url + '/bot/falas', { headers: _botHeaders() })
    .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
    .then(function(x){
      if (!x.ok) { box.innerHTML = '<div style="color:#f87171;font-size:12px;">❌ ' + escH(x.d.error || 'Falha ao carregar') + (x.d.error ? '' : '. Atualize o código do Worker.') + '</div>'; return; }
      _botFalasData = x.d;
      _botRenderFalas(box, x.d);
    })
    .catch(function(){ box.innerHTML = '<div style="color:#f87171;font-size:12px;">❌ Worker não acessível.</div>'; });
}

function _botRenderFalas(box, d) {
  var h = '<div style="font-size:11px;color:rgba(255,255,255,.55);line-height:1.5;margin-bottom:10px;">'
    + 'Edite o que o bot fala em cada etapa. Onde aparecer <b>{nome}</b>, <b>{empresa}</b>, <b>{projeto}</b> ou <b>{lista}</b>, o bot troca pelo valor real. '
    + 'Use *negrito* e _itálico_ como no WhatsApp.</div>';
  (d.rotulos || []).forEach(function(r){
    var val = (d.falas && d.falas[r.k]) || '';
    var mudou = d.padrao && d.padrao[r.k] !== val;
    h += '<div style="margin-bottom:12px;">'
      + '<div style="font-size:12px;font-weight:700;margin-bottom:2px;">' + escH(r.t) + (mudou ? ' <span style="color:#fb923c;font-weight:600;">· editada</span>' : '') + '</div>'
      + (r.d ? '<div style="font-size:10px;color:rgba(255,255,255,.4);margin-bottom:4px;">' + escH(r.d) + '</div>' : '')
      + '<textarea id="botFala_' + escH(r.k) + '" class="sec2-bot-input" rows="4" maxlength="1500" style="width:100%;box-sizing:border-box;resize:vertical;font-family:inherit;line-height:1.45;">' + escH(val) + '</textarea>'
      + '</div>';
  });
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
    + '<button class="sec2-bot-connect-btn" id="botFalasSalvar" onclick="botSaveFalas()">💾 Salvar falas</button>'
    + '<button class="sec2-bot-disconnect" onclick="botResetFalas()">↺ Restaurar padrão</button>'
    + '</div>';
  box.innerHTML = h;
}

function botSaveFalas() {
  var cfg = _getBotCfg();
  var d = _botFalasData;
  if (!cfg.url || !d) return;
  var falas = {};
  (d.rotulos || []).forEach(function(r){
    var el = document.getElementById('botFala_' + r.k);
    if (el) falas[r.k] = el.value;
  });
  var btn = document.getElementById('botFalasSalvar');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
  fetch(cfg.url + '/bot/falas', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ falas: falas }) })
    .then(function(r){ return r.json().then(function(x){ return { ok: r.ok, d: x }; }); })
    .then(function(x){
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar falas'; }
      if (!x.ok) { toast('❌ ' + (x.d.error || 'Falha ao salvar')); return; }
      _botFalasData.falas = x.d.falas;
      toast('✅ Falas salvas. O bot já usa os novos textos.');
      var box = document.getElementById('botFalasBox');
      if (box) _botRenderFalas(box, _botFalasData);
    })
    .catch(function(){
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar falas'; }
      toast('❌ Worker não acessível.');
    });
}

async function botResetFalas() {
  if (!(await hrPergunta('Voltar todas as falas para o texto padrão?'))) return;
  var cfg = _getBotCfg();
  fetch(cfg.url + '/bot/falas', { method: 'POST', headers: _botHeaders(), body: JSON.stringify({ restaurar: true }) })
    .then(function(r){ return r.json(); })
    .then(function(x){
      if (_botFalasData && x.falas) _botFalasData.falas = x.falas;
      var box = document.getElementById('botFalasBox');
      if (box && _botFalasData) _botRenderFalas(box, _botFalasData);
      toast('↺ Falas restauradas.');
    })
    .catch(function(){ toast('❌ Worker não acessível.'); });
}

// ─── Orçamento pelo WhatsApp: padrões de prazo e pagamento ───────────────
function botToggleOrcCfg() {
  var box = document.getElementById('botOrcCfgBox');
  if (!box) return;
  if (box.style.display === 'block') { box.style.display = 'none'; return; }
  box.style.display = 'block';
  botLoadOrcCfg();
}

function botLoadOrcCfg() {
  var cfg = _getBotCfg();
  var box = document.getElementById('botOrcCfgBox');
  if (!cfg.url || !box) return;
  box.innerHTML = '<div style="color:rgba(255,255,255,.5);font-size:12px;padding:8px 0;">Carregando...</div>';
  fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/orc-config', { headers: _botHeaders() })
    .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
    .then(function (x) {
      if (!x.ok || !x.d.config) { box.innerHTML = '<div style="color:#f87171;font-size:12px;">❌ ' + escH(x.d.error || 'Falha ao carregar') + (x.d.error ? '' : '. Atualize o código do Worker.') + '</div>'; return; }
      _botRenderOrcCfg(box, x.d.config);
    })
    .catch(function () { box.innerHTML = '<div style="color:#f87171;font-size:12px;">❌ Worker não acessível.</div>'; });
}

function _botRenderOrcCfg(box, c) {
  var sel = 'width:100%;box-sizing:border-box;';
  var h = '<div style="font-size:11px;color:rgba(255,255,255,.55);line-height:1.5;margin-bottom:10px;">'
    + 'Valem para pedidos de soleira e peitoril feitos pelo WhatsApp quando o Sr. Hangel não diz o prazo ou a forma de pagamento. O que ele disser na conversa vale mais que estes padrões.</div>'
    + '<div style="font-size:12px;font-weight:700;margin-bottom:4px;">Forma de pagamento padrão</div>'
    + '<select id="botOrcPag" class="sec2-bot-input" style="' + sel + 'margin-bottom:12px;">'
    + '<option value="vista"' + (c.pagamento === 'vista' ? ' selected' : '') + '>À vista</option>'
    + '<option value="parcelado"' + (c.pagamento === 'parcelado' ? ' selected' : '') + '>Parcelado</option></select>'
    + '<div style="font-size:12px;font-weight:700;margin-bottom:4px;">Prazo padrão</div>'
    + '<select id="botOrcPrazoModo" class="sec2-bot-input" style="' + sel + 'margin-bottom:8px;" onchange="document.getElementById(\'botOrcDiasWrap\').style.display=this.value===\'fixo\'?\'block\':\'none\'">'
    + '<option value="fixo"' + (c.prazo_modo === 'fixo' ? ' selected' : '') + '>Número fixo de dias</option>'
    + '<option value="regra"' + (c.prazo_modo === 'regra' ? ' selected' : '') + '>Pela quantidade de peças (regra cadastrada no app)</option></select>'
    + '<div id="botOrcDiasWrap" style="display:' + (c.prazo_modo === 'fixo' ? 'block' : 'none') + ';margin-bottom:12px;">'
    + '<input id="botOrcDias" class="sec2-bot-input" type="number" min="1" max="365" inputmode="numeric" value="' + escH(String(c.prazo_dias)) + '" style="' + sel + '" placeholder="Dias"></div>'
    + '<div style="font-size:12px;font-weight:700;margin-bottom:2px;">Pedir confirmação antes de registrar</div>'
    + '<div style="font-size:10px;color:rgba(255,255,255,.4);margin-bottom:4px;">Quando o pedido tiver mais peças que este número, o bot mostra o resumo e espera o "Confirmar". Deixe 0 para nunca pedir.</div>'
    + '<input id="botOrcConfirma" class="sec2-bot-input" type="number" min="0" max="500" inputmode="numeric" value="' + escH(String(c.confirmar_acima || 0)) + '" style="' + sel + 'margin-bottom:12px;" placeholder="0">'
    + '<button class="sec2-bot-connect-btn" id="botOrcSalvar" onclick="botSaveOrcCfg()">💾 Salvar padrões</button>';
  box.innerHTML = h;
}

function botSaveOrcCfg() {
  var cfg = _getBotCfg();
  var btn = document.getElementById('botOrcSalvar');
  var corpo = {
    pagamento: document.getElementById('botOrcPag').value,
    prazo_modo: document.getElementById('botOrcPrazoModo').value,
    prazo_dias: parseInt(document.getElementById('botOrcDias').value, 10) || 0,
    confirmar_acima: Math.max(0, parseInt(document.getElementById('botOrcConfirma').value, 10) || 0)
  };
  if (corpo.prazo_modo === 'fixo' && !(corpo.prazo_dias >= 1 && corpo.prazo_dias <= 365)) { toast('⚠ Informe o prazo de 1 a 365 dias'); return; }
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
  fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/orc-config', { method: 'POST', headers: _botHeaders(), body: JSON.stringify(corpo) })
    .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
    .then(function (x) {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar padrões'; }
      if (!x.ok) { toast('❌ ' + (x.d.error || 'Falha ao salvar')); return; }
      toast('✅ Padrões salvos. O bot já usa os novos valores.');
    })
    .catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar padrões'; }
      toast('❌ Worker não acessível.');
    });
}

var _botPanelOpen = false;
function botTogglePanel() {
  _botPanelOpen = !_botPanelOpen;
  var w = document.getElementById('botPanelWrap');
  var a = document.getElementById('botTopSeta');
  if (w) w.style.display = _botPanelOpen ? 'block' : 'none';
  if (a) a.textContent = _botPanelOpen ? '▴' : '▾';
}

function _renderBotPanel() {
  var cfg = _getBotCfg();
  var st  = cfg.status || 'disconnected';
  var statusMap = {
    connected:    { col: '#4ade80', txt: 'Conectado' },
    connecting:   { col: '#fb923c', txt: 'Conectando...' },
    disconnected: { col: '#f87171', txt: 'Desconectado' },
    offline:      { col: '#6b7280', txt: 'Servidor offline' }
  };
  var sm = statusMap[st] || statusMap.disconnected;

  var h = '<div class="sec2-bot-panel">';

  // Header
  h += '<div class="sec2-bot-header">';
  h += '<div class="sec2-bot-icon-wrap"><span style="font-size:20px;">📱</span></div>';
  h += '<div class="sec2-bot-info"><div class="sec2-bot-title">WhatsApp Bot</div><div class="sec2-bot-sub">Assistente automático para clientes</div></div>';
  h += '<div class="sec2-bot-status-pill" style="background:' + sm.col + '18;border:1px solid ' + sm.col + '40;">';
  h += '<div id="botStatusDot" class="sec2-bot-dot" style="background:' + sm.col + ';box-shadow:0 0 6px ' + sm.col + ';"></div>';
  h += '<span id="botStatusLbl" style="color:' + sm.col + ';font-size:11px;font-weight:700;">' + sm.txt + '</span>';
  h += '</div>';
  h += '</div>';

  // Setup Area
  h += '<div id="botSetupArea" style="' + (st === 'connected' ? 'display:none;' : '') + '">';
  h += '<div class="sec2-bot-fields">';
  h += '<div class="sec2-bot-field"><label class="sec2-bot-label">🌐 URL do Worker (Cloudflare)</label>';
  h += '<input id="botServerUrl" class="sec2-bot-input" type="url" placeholder="https://seu-worker.workers.dev" value="' + escH(cfg.url||'') + '"/></div>';
  h += '</div>';
  h += '<div class="sec2-bot-field"><label class="sec2-bot-label">🔑 Chave do bot (BOT_KEY)</label>';
  h += '<input id="botKey" class="sec2-bot-input" type="password" autocomplete="off" placeholder="código de convite (6 letras) ou a BOT_KEY" value="' + escH(cfg.key||'') + '"/></div>';
  h += '<button id="botConnectBtn" class="sec2-bot-connect-btn" onclick="botConnect()">🔌 Conectar ao bot</button>';
  h += '</div>';

  // Code Area
  h += '<div id="botCodeArea" style="' + (st === 'connecting' && cfg.code ? '' : 'display:none;') + '">';
  h += '<div class="sec2-bot-code-wrap">';
  h += '<div class="sec2-bot-code-lbl">Código de pareamento — insira no WhatsApp</div>';
  h += '<div id="botPairCode" class="sec2-bot-code">' + (cfg.code||'— — — —') + '</div>';
  h += '<div class="sec2-bot-steps">';
  ['Abra o WhatsApp no celular','Menu → Aparelhos conectados','Conectar aparelho','Conectar com número de telefone','Digite o código acima'].forEach(function(s,i){
    h += '<div class="sec2-bot-step"><span class="sec2-bot-step-n">' + (i+1) + '</span><span>' + s + '</span></div>';
  });
  h += '</div>';
  h += '<div class="sec2-bot-code-warn">⏳ Código expira em ~60 segundos</div>';
  h += '</div></div>';

  // Connected Area
  h += '<div id="botConnectedArea" style="' + (st === 'connected' ? '' : 'display:none;') + '">';
  h += '<div class="sec2-bot-connected">';
  h += '<div style="display:flex;align-items:center;gap:10px;"><span style="font-size:22px;">✅</span>';
  h += '<div><div style="color:#4ade80;font-weight:700;font-size:13px;">Bot ativo e respondendo</div>';
  h += '<div style="color:rgba(255,255,255,.4);font-size:11px;">+' + escH(cfg.phone||'—') + '</div></div></div>';
  h += '<button class="sec2-bot-disconnect" onclick="botDisconnect()">Desconectar</button>';
  h += '<button onclick="hrSegAbrir()" style="margin-top:10px;width:100%;padding:10px;border-radius:12px;border:1px solid rgba(201,168,76,.5);background:rgba(201,168,76,.1);color:#e2c878;font-weight:700;">🔒 Segurança · aparelhos conectados</button>';
  h += '</div>';
  var _wkBase = String(cfg.url || '').replace(/\/+$/, '');
  if (_wkBase) {
    var _bs = 'flex:1;color:#fff;border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.06);';
    h += '<div style="margin-top:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px;">';
    h += '<div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:4px;">🌐 Endereço do Worker</div>';
    h += '<div style="font-size:12px;word-break:break-all;margin-bottom:8px;">' + escH(_wkBase) + '</div>';
    h += '<div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:4px;">🔗 URL do webhook (cole na Meta)</div>';
    h += '<div style="font-size:12px;word-break:break-all;margin-bottom:8px;">' + escH(_wkBase) + '/webhook</div>';
    h += '<div style="display:flex;gap:8px;">';
    h += '<button class="sec2-bot-disconnect" style="' + _bs + '" onclick="_botCopiar(\'' + escH(_wkBase) + '/webhook\')">Copiar webhook</button>';
    h += '<button class="sec2-bot-disconnect" style="' + _bs + '" onclick="window.open(\'' + escH(_wkBase) + '\',\'_blank\')">Abrir Worker</button>';
    h += '</div></div>';
  }
  h += '<div style="margin-top:12px;"><div style="font-size:12px;font-weight:700;margin-bottom:4px;">📋 Últimos leads</div><div id="botLeadsBox"></div></div>';
  h += '<div style="margin-top:14px;"><button class="sec2-bot-connect-btn" onclick="botSyncFinancas(true)">🔄 Buscar lançamentos do WhatsApp agora</button><div style="font-size:11px;color:rgba(255,255,255,.45);margin-top:6px;line-height:1.4;">Escreva pro bot: <i>gastei 150 com cimento</i> ou <i>recebi 2.500 do João</i>. O app busca sozinho a cada 1 minuto.</div></div>';
  h += '<div style="margin-top:14px;"><button class="sec2-bot-connect-btn" onclick="botToggleFalas()">💬 Editar falas do bot</button><div id="botFalasBox" style="display:none;margin-top:12px;"></div></div>';
  h += '<div style="margin-top:10px;"><button class="sec2-bot-connect-btn" onclick="botToggleOrcCfg()">⏱️ Prazo e pagamento do orçamento</button><div id="botOrcCfgBox" style="display:none;margin-top:12px;"></div></div>';
  h += '<div style="margin-top:14px;"><button id="botSnapBtn" class="sec2-bot-connect-btn" onclick="botSnapSincronizar()">🧠 Sincronizar agora com o bot</button><div id="botSnapInfo" style="font-size:11px;color:rgba(255,255,255,.55);margin-top:6px;line-height:1.4;">Última sincronização: consultando…</div><div id="botSnapMsg" style="font-size:11px;margin-top:4px;line-height:1.4;"></div><div style="font-size:11px;color:rgba(255,255,255,.4);margin-top:4px;line-height:1.4;">Envia ao bot uma cópia resumida dos seus dados (sem fotos, documentos nem senhas) para ele responder suas perguntas no WhatsApp.</div></div>';
  h += '</div>';
  setTimeout(botLoadLeads, 0);
  setTimeout(botSnapAtualizarInfo, 0);

  h += '<span id="botStatusInd" style="display:none;" data-status="' + escH(st) + '"></span>';
  h += '</div>';
  return h;
}

// ─────────────────────────────────────────────
// RENDER PRINCIPAL
// ─────────────────────────────────────────────
function renderSecretaria() {
  var el = document.getElementById('secBody');
  if (!el) return;
  try {
    _injectSec2Styles();
    _injectSecClean();
    _renderSecretariaInner(el);
    setTimeout(function() {
      _secRenderAI();
      _secColapsaTarefas();
      // Auto-fetch do briefing IA se ainda nao gerado ou cache expirou (30min)
      _secAutoFetchBriefing();
      if (_getBotCfg().url) botCheckStatus();
    }, 0);
  } catch(err) {
    el.innerHTML = '<div style="padding:30px 18px;color:var(--t3);font-size:.78rem;">⚠️ Erro ao carregar secretária.<br><small>' + escH(String(err)) + '</small></div>';
    console.error('renderSecretaria:', err);
  }
}

function _secAutoFetchBriefing() {
  // Nao auto-busca se: ja esta carregando, dados frescos (< 30min), ou sem chave
  if (_secAI.loading) return;
  if (!CFG || !CFG.emp || !CFG.emp.apiKey) return;
  try { var _bc = typeof _getBotCfg === 'function' ? _getBotCfg() : {}; if (Date.now() < (+localStorage.getItem('hr_ia_cota_ate') || 0) && !(_bc && _bc.url && _bc.key)) return; } catch (e) {} // cota do Gemini esgotada e sem bot: espera renovar (com bot, app-ia-proxy.js usa a IA dele)
  if (_secAI.data && _secAI._fetchedAt) {
    var agora = Date.now();
    var tresHoras = 3 * 60 * 60 * 1000;
    if (agora - _secAI._fetchedAt < tresHoras) return;
  }
  secFetchAI();
}

function _renderSecretariaInner(el) {
  var hoje = td();
  var agora = new Date();
  var horaAtual = agora.getHours();
  var saudacao = horaAtual < 12 ? 'Bom dia' : horaAtual < 18 ? 'Boa tarde' : 'Boa noite';
  var nomeEmp = (CFG && CFG.emp && CFG.emp.nome) ? CFG.emp.nome.split(' ')[0] : 'chefe';

  var atrasados   = (DB.j||[]).filter(function(j){return !j.done&&j.end&&dDiff(j.end)<0;});
  var urgentes    = (DB.j||[]).filter(function(j){return !j.done&&j.urgente;});
  var emProd      = (DB.j||[]).filter(function(j){return !j.done;});
  var visitasHoje = (_getV()).filter(function(v){return v.status==='agendada'&&v.date===hoje;});
  var visitasAmanha = (_getV()).filter(function(v){return v.status==='agendada'&&v.date===addD(hoje,1);});
  var pendentes   = (DB.t||[]).filter(function(t){return t.type==='pend';});
  var pendVenc    = pendentes.filter(function(t){return t.date && t.date < hoje;});
  var totPend     = pendentes.reduce(function(s,t){return s+(t.value||0);},0);
  var followUps   = _secFollowUps(hoje);
  var iniciarHoje = _secInicioHoje();
  var entregaAmanha = (DB.j || []).filter(function(j) { return !j.done && j.end && j.end === addD(hoje, 1); });
  var margemBaixa = (DB.j || []).filter(function(j) { var m = _secMargemJob(j); return !j.done && m && m.pct < 20; });
  var _em3b = addD(hoje, 3);
  var boletosV = (DB.b || []).filter(function(x) {
    return x.tipo === 'pagar' && (x.status === 'vencido' || (x.status === 'pendente' && x.venc && x.venc <= _em3b));
  }).sort(function(a, b) { return String(a.venc).localeCompare(String(b.venc)); });
  var totalTarefas = atrasados.length + urgentes.length + pendVenc.length + followUps.length + visitasHoje.length + boletosV.length + iniciarHoje.length + entregaAmanha.length + margemBaixa.length;

  var h = '';

  // ── HERO ──
  h += '<div class="sec2-hero">';
  h += '<div class="sec2-hero-inner">';
  h += '<div class="sec2-saud">' + saudacao + '! 👋</div>';
  h += '<div class="sec2-nome">' + escH(nomeEmp) + '</div>';
  if (totalTarefas > 0) {
    h += '<div class="sec2-alert-badge"><span class="sec2-alert-num">' + totalTarefas + '</span> ' + (totalTarefas > 1 ? 'itens precisam' : 'item precisa') + ' de atenção</div>';
  } else {
    h += '<div class="sec2-ok-badge">✅ Tudo em ordem!</div>';
  }
  h += '</div>';
  h += '</div>';

  // ── CHIPS ──
  h += '<div class="sec2-chips">';
  h += _sec2Chip(emProd.length, '🔨', 'em produção', '#fb923c');
  h += _sec2Chip(visitasHoje.length, '📐', 'visitas hoje', '#60a5fa');
  h += _sec2Chip(totPend > 0 ? 'R$&nbsp;' + _fmShort(totPend) : '0', '💰', 'a receber', '#4ade80');
  h += _sec2Chip(atrasados.length, '⚠️', 'atrasados', '#f87171');
  h += '</div>';

  var hTl = '', hAi = '', hTk = '';
  // ── ATALHOS PARA A SECRETÁRIA (abre o Chat IA já com o comando) ──
  h += '<div class="sec2-atalhos"><div class="sec2-atalhos-t">🤖 Fale com a Secretária</div><div class="sec2-atalhos-r">'
    + '<button onclick="secAtalhoChat(\'Gastei R$ \')">💸 Lançar gasto</button>'
    + '<button onclick="secAtalhoChat(\'Recebi R$ \')">💰 Lançar entrada</button>'
    + '<button onclick="secAtalhoChat(\'Como estou este mês? Faça um resumo.\',true)">📊 Como estou?</button>'
    + '</div></div>';
  h += _secCaixaCard();

  // ── AÇÕES RÁPIDAS (visita + bot) ──
  h += '<div class="sec2-qa-row">'
    + '<button class="sec2-qa" onclick="openVisitaMd(null)">📐 Agendar visita</button>'
    + '<button class="sec2-qa" id="botTopBtn" onclick="botTogglePanel()">💬 WhatsApp Bot <span id="botTopSeta">' + (_botPanelOpen ? '▴' : '▾') + '</span></button>'
    + '</div>';
  h += '<div id="botPanelWrap" style="display:' + (_botPanelOpen ? 'block' : 'none') + ';margin:0 0 12px;">' + _renderBotPanel() + '</div>';

  // ── TIMELINE DO DIA ──
  hTl += _secTimeline(hoje, agora);

  // ── AI CONTAINER ──
  hAi += '<div class="sec2-ai-container" id="secAIContainer">';
  hAi += '<div style="color:rgba(255,255,255,.3);font-size:12px;text-align:center;padding:16px 0;">✨ Carregando análise IA...</div>';
  hAi += '</div>';

  // ── TAREFAS URGENTES ──
  if (atrasados.length || urgentes.length || pendVenc.length || followUps.length) {
    hTk += '<div class="sec2-section-header"><span class="sec2-section-dot red"></span>Ação imediata</div>';
    hTk += '<div class="sec2-task-list">';
    atrasados.forEach(function(j){
      var d = Math.abs(dDiff(j.end));
      hTk += _sec2Task('⚠️', escH(j.cli) + ' — ' + escH(j.desc), d + (d===1?' dia':' dias') + ' atrasado', '#f87171', 'data-editjob="'+j.id+'"', 'Ver serviço');
    });
    pendVenc.forEach(function(t){
      var _jj = (DB.j || []).find(function(j) { return j.cli && String(t.desc || '').toLowerCase().indexOf(String(j.cli).toLowerCase()) !== -1; });
      var _tl = _jj ? _telCliente(_jj.cli) : '';
      var _msg = _jj ? 'Olá, ' + String(_jj.cli).split(' ')[0] + '! Tudo bem? Aqui é da HR Mármores e Granitos. Passando para lembrar do pagamento de R$ ' + fm(t.value || 0) + ' (' + t.desc + '), que venceu em ' + fd(t.date) + '. Pode me confirmar a previsão? Obrigado!' : '';
      hTk += _sec2Task('💰', escH(t.desc), 'R$ '+fm(t.value||0)+' · venceu '+fd(t.date), '#fbbf24',
        _tl ? _waAcao(_tl, _msg) : 'onclick="go(4);finTab(\'areceber\')"', _tl ? '💬 Cobrar no WhatsApp' : 'Ir para Finanças');
    });
    urgentes.filter(function(j){return !atrasados.find(function(a){return a.id===j.id;});}).forEach(function(j){
      hTk += _sec2Task('🚨', escH(j.cli) + ' — ' + escH(j.desc), j.urgMotivo||'Urgente', '#fb923c', 'data-editjob="'+j.id+'"', 'Ver serviço');
    });
    entregaAmanha.forEach(function(j) {
      var tl = _telCliente(j.cli);
      hTk += _sec2Task('📦', 'Entrega amanhã: ' + escH(j.cli), escH(j.desc || 'Avise o cliente'), '#60a5fa',
        tl ? _waAcao(tl, 'Olá, ' + String(j.cli).split(' ')[0] + '! Aqui é da HR Mármores e Granitos. Passando para avisar que sua entrega está prevista para amanhã (' + fd(j.end) + '). Pode confirmar se haverá alguém no local? Obrigado!') : 'data-editjob="' + j.id + '"',
        tl ? '💬 Avisar cliente' : 'Ver serviço');
    });
    margemBaixa.forEach(function(j) {
      var m = _secMargemJob(j);
      hTk += _sec2Task('⚠️', 'Margem baixa: ' + escH(j.cli), 'Lucro estimado ' + m.pct.toFixed(0) + '% · R$ ' + fm(m.lucro) + ' de R$ ' + fm(j.value), '#fb923c', 'data-editjob="' + j.id + '"', 'Ver serviço');
    });
    iniciarHoje.forEach(function(j) {
      var dd = j.end ? dDiff(j.end) : null;
      hTk += _sec2Task('🛠️', 'Iniciar hoje: ' + escH(j.cli) + (j.desc ? ' — ' + escH(j.desc) : ''),
        'Entrega ' + (j.end ? fd(j.end) + (dd !== null ? ' · faltam ' + dd + ' dias' : '') : 'sem data'), '#34d399', 'data-editjob="' + j.id + '"', 'Ver serviço');
    });
    boletosV.forEach(function(b) {
      var venceu = b.venc && b.venc < hoje;
      hTk += _sec2Task('🧾', 'Boleto: ' + escH(b.cli || b.desc || 'a pagar'),
        'R$ ' + fm(b.valor || 0) + ' · ' + (venceu ? 'venceu ' : 'vence ') + fd(b.venc), venceu ? '#f87171' : '#fbbf24',
        'onclick="go(4);finTab(\'boletos\')"', 'Ver boletos');
    });
    var _fuPorCli = {}, _fuOrd = [];
    followUps.forEach(function(q){
      var k = String(q.cli || '').trim().toLowerCase();
      if (!_fuPorCli[k]) { _fuPorCli[k] = []; _fuOrd.push(k); }
      _fuPorCli[k].push(q);
    });
    _fuOrd.forEach(function(k){
      var g = _fuPorCli[k], q = g[0], tot = g.reduce(function(a,x){ return a + (x.vista||0); }, 0);
      hTk += _sec2Task('📞', 'Follow-up: ' + escH(q.cli),
        g.length > 1 ? g.length + ' orçamentos sem retorno — R$ ' + fm(tot) : 'Orçamento '+fd(q.date)+' — R$ '+fm(q.vista)+' — sem retorno',
        '#a78bfa', _fuAcao(g), _fuTemTel(g) ? '💬 Chamar no WhatsApp' : 'Ver histórico');
    });
    hTk += '</div>';
  }

  // ── ORDEM: o que exige ação primeiro, depois briefing IA e agenda do dia ──
  h += hTk + hAi + hTl;

  // ── VISITAS HOJE ──
  if (visitasHoje.length) {
    h += '<div class="sec2-section-header"><span class="sec2-section-dot blue"></span>Visitas de hoje</div>';
    h += '<div class="sec2-task-list">';
    visitasHoje.sort(function(a,b){return (a.hora||'').localeCompare(b.hora||'');}).forEach(function(v){
      h += _sec2VisitaCard(v, hoje);
    });
    h += '</div>';
  }

  // ── VISITAS AMANHÃ ──
  if (visitasAmanha.length) {
    h += '<div class="sec2-section-header"><span class="sec2-section-dot purple"></span>Amanhã</div>';
    h += '<div class="sec2-task-list">';
    visitasAmanha.forEach(function(v){ h += _sec2VisitaCard(v, hoje); });
    h += '</div>';
  }

  // ── PRÓXIMAS VISITAS ──
  var proxVisitas = (_getV())
    .filter(function(v){return v.status==='agendada'&&v.date>addD(hoje,1);})
    .sort(function(a,b){return a.date.localeCompare(b.date)||(a.hora||'').localeCompare(b.hora||'');})
    .slice(0, 5);
  if (proxVisitas.length) {
    h += '<div class="sec2-section-header"><span class="sec2-section-dot green"></span>Próximas visitas</div>';
    h += '<div class="sec2-task-list">';
    proxVisitas.forEach(function(v){ h += _sec2VisitaCard(v, hoje); });
    h += '</div>';
  }

  // ── REALIZADAS RECENTES ──
  var realizadas = (_getV())
    .filter(function(v){return v.status==='realizada';})
    .sort(function(a,b){return b.date.localeCompare(a.date);})
    .slice(0, 3);
  if (realizadas.length) {
    h += '<div class="sec2-section-header"><span class="sec2-section-dot green"></span>Realizadas recentemente</div>';
    h += '<div class="sec2-task-list">';
    realizadas.forEach(function(v){ h += _sec2VisitaCard(v, hoje); });
    h += '</div>';
  }

  if (!totalTarefas && !visitasHoje.length && !proxVisitas.length) {
    h += '<div class="sec2-empty"><div style="font-size:2.5rem;margin-bottom:10px;">🤝</div><div>Nada urgente. Aproveite para novos orçamentos!</div></div>';
  }

  h += '<div style="height:24px;"></div>';
  el.innerHTML = h;
}

// ─────────────────────────────────────────────
// HELPERS DE RENDER 2.0
// ─────────────────────────────────────────────
function _sec2Chip(val, icon, label, color) {
  return '<div class="sec2-chip" style="border-color:' + color + '22;">'
    + '<div class="sec2-chip-icon" style="color:' + color + ';">' + icon + '</div>'
    + '<div class="sec2-chip-val" style="color:' + color + ';">' + val + '</div>'
    + '<div class="sec2-chip-lbl">' + label + '</div>'
    + '</div>';
}

function _sec2Task(icon, title, sub, color, action, btnLbl) {
  return '<div class="sec2-task" style="border-left-color:' + color + ';">'
    + '<div class="sec2-task-icon" style="color:' + color + ';">' + icon + '</div>'
    + '<div class="sec2-task-body">'
    + '<div class="sec2-task-title">' + title + '</div>'
    + '<div class="sec2-task-sub" style="color:' + color + ';">' + sub + '</div>'
    + '</div>'
    + '<button class="sec2-task-btn" style="color:' + color + ';border-color:' + color + '33;" ' + action + '>' + btnLbl + '</button>'
    + '</div>';
}

function _sec2VisitaCard(v, hoje) {
  var statusMap = {agendada:'📐',realizada:'✅',cancelada:'❌'};
  var icon = statusMap[v.status] || '📐';
  var isHoje = v.date === hoje;
  var dateLabel = isHoje ? 'Hoje' : (v.date === addD(hoje,1) ? 'Amanhã' : fd(v.date));
  var hora = v.hora || '';
  var statusLabel = v.status === 'agendada'
    ? (isHoje ? '<span style="color:#60a5fa;font-weight:700;">HOJE</span>' : dateLabel)
    : v.status.toUpperCase();

  return '<div class="sec2-visita" id="sv_' + v.id + '">'
    + '<div class="sec2-vis-head">'
    + '<div class="sec2-vis-icon">' + icon + '</div>'
    + '<div class="sec2-vis-info">'
    + '<div class="sec2-vis-cli">' + escH(v.cli) + '</div>'
    + '<div class="sec2-vis-meta">' + (hora ? '🕐 ' + hora + ' · ' : '') + '📅 ' + statusLabel + (v.end ? ' · 📍 ' + escH(v.end) : '') + '</div>'
    + (v.obs ? '<div class="sec2-vis-obs">' + escH(v.obs) + '</div>' : '')
    + '</div></div>'
    + (v.status === 'agendada'
      ? '<div class="sec2-vis-btns">'
        + '<button class="sec2-vis-btn grn" onclick="togVisitaStatus(' + v.id + ',\'realizada\')">✓ Realizada</button>'
        + '<button class="sec2-vis-btn org" onclick="openVisitaMd(' + v.id + ')">✏️</button>'
        + '<button class="sec2-vis-btn red" onclick="togVisitaStatus(' + v.id + ',\'cancelada\')">✕</button>'
        + (v.tel ? '<button class="sec2-vis-btn wha" onclick="window.open(\'https://wa.me/55\'+\'' + v.tel.replace(/\D/g,'') + '\')">📱</button>' : '')
        + '</div>'
      : '<div class="sec2-vis-btns">'
        + '<button class="sec2-vis-btn" onclick="togVisitaStatus(' + v.id + ',\'agendada\')">↩ Reagendar</button>'
        + '<button class="sec2-vis-btn red" onclick="delVisita(' + v.id + ')">✕</button>'
        + '</div>')
    + '</div>';
}

function _secFollowUps(hoje) {
  var cutoff = addD(hoje, -5);
  var cutoff2 = addD(hoje, -30);
  return (DB.q||[]).filter(function(q){
    if (!q.date || q.date > cutoff || q.date < cutoff2 || (q.status && q.status !== 'pendente')) return false;
    var temContrato = (DB.t||[]).some(function(t){
      return t.desc && t.desc.indexOf(q.cli||'???') >= 0 && t.type === 'in' && t.date >= q.date;
    });
    return !temContrato;
  }).slice(0, 3);
}

function _fmShort(v) {
  if (v >= 1000) return (v/1000).toFixed(1).replace('.',',') + 'k';
  return fm(v);
}

// ─────────────────────────────────────────────
// VISITAS — CRUD
// ─────────────────────────────────────────────
var _visitaEditId = null;

function openVisitaMd(id) {
  _visitaEditId = id;
  var md = document.getElementById('visitaMd');
  if (!md) return;
  document.getElementById('vMdTitle').textContent = id ? 'Editar Visita' : '📐 Nova Visita de Medição';
  if (id) {
    var v = (_getV()).find(function(x){return x.id===id;});
    if (!v) return;
    document.getElementById('vCli').value  = v.cli  || '';
    document.getElementById('vTel').value  = v.tel  || '';
    document.getElementById('vEnd').value  = v.end  || '';
    document.getElementById('vData').value = v.date || td();
    document.getElementById('vHora').value = v.hora || '';
    document.getElementById('vObs').value  = v.obs  || '';
  } else {
    document.getElementById('vCli').value  = '';
    document.getElementById('vTel').value  = '';
    document.getElementById('vEnd').value  = '';
    document.getElementById('vData').value = td();
    document.getElementById('vHora').value = '';
    document.getElementById('vObs').value  = '';
    // Usar _pendVisita (botão do resultado do orçamento) ou pendQ
    var src = (typeof window._pendVisita !== 'undefined' && window._pendVisita)
      ? window._pendVisita
      : (typeof pendQ !== 'undefined' && pendQ ? pendQ : null);
    if (src && src.cli) {
      document.getElementById('vCli').value = src.cli;
      if (src.tel) document.getElementById('vTel').value = src.tel;
      if (src.end) document.getElementById('vEnd').value = src.end;
      window._pendVisita = null; // limpar após uso
    }
  }
  showMd('visitaMd');
}

function saveVisita() {
  var cli  = document.getElementById('vCli').value.trim();
  var tel  = document.getElementById('vTel').value.trim();
  var end  = document.getElementById('vEnd').value.trim();
  var date = document.getElementById('vData').value;
  var hora = document.getElementById('vHora').value;
  var obs  = document.getElementById('vObs').value.trim();
  if (!cli) { toast('Informe o nome do cliente'); return; }
  if (!date){ toast('Informe a data'); return; }
  if (_visitaEditId) {
    var v = (_getV()).find(function(x){return x.id===_visitaEditId;});
    if (v) { v.cli=cli; v.tel=tel; v.end=end; v.date=date; v.hora=hora; v.obs=obs; _saveV(); }
  } else {
    _getV();
    _getV().unshift({id:_genId(),cli:cli,tel:tel,end:end,date:date,hora:hora,obs:obs,status:'agendada'});
    _saveV();
  }
  closeAll();
  renderSecretaria();
  secNotifDotUpdate();
  toast('✓ Visita ' + (_visitaEditId ? 'atualizada' : 'agendada') + '!');
}

function togVisitaStatus(id, status) {
  var v = (_getV()).find(function(x){return x.id===id;});
  if (!v) return;
  v.status = status;
  _saveV();
  renderSecretaria();
  secNotifDotUpdate();
  toast('✓ Visita marcada como ' + status + '!');
}

async function delVisita(id) {
  if (!(await hrPergunta('Excluir esta visita?'))) return;
  DB.v = (_getV()).filter(function(x){return x.id!==id;}); DB.marcarExcluido('v', id);
  _saveV();
  renderSecretaria();
  toast('Visita excluída.');
}

function secNotifDotUpdate() {
  var dot = document.getElementById('secNotifDot');
  if (!dot) return;
  var hoje = td();
  var atrasados = (DB.j||[]).filter(function(j){return !j.done&&j.end&&dDiff(j.end)<0;}).length;
  var visitasHoje = (_getV()).filter(function(v){return v.status==='agendada'&&v.date===hoje;}).length;
  var pendVenc = (DB.t||[]).filter(function(t){return t.type==='pend'&&t.date&&t.date<hoje;}).length;
  dot.classList.toggle('on', atrasados>0||visitasHoje>0||pendVenc>0);
}

// ══════════════════════════════════════════════════════════════
// SECRETÁRIA INTELIGENTE — IA + SUGESTÕES CLICÁVEIS
// ══════════════════════════════════════════════════════════════

var _secAI = { data: null, loading: false, lastUpdate: null, error: null };
// O briefing fica guardado no aparelho (antes, cada abertura do app gastava uma chamada da IA — a cota grátis do Gemini é de 20 por dia)
try { var _secCache = JSON.parse(localStorage.getItem('hr_sec_briefing') || 'null'); if (_secCache && _secCache.data) { _secAI.data = _secCache.data; _secAI._fetchedAt = _secCache.em; _secAI.lastUpdate = _secCache.lastUpdate || null; } } catch (e) {}

function _secBuildCtx() {
  var hoje = td();
  var agora = new Date();
  var hh = agora.getHours();
  var equipe = (CFG && CFG.emp && CFG.emp.equipe) ? +CFG.emp.equipe : 3;
  var capacidade = equipe * 3;
  var atrasados   = (DB.j||[]).filter(function(j){return !j.done && j.end && dDiff(j.end) < 0;});
  var urgentes    = (DB.j||[]).filter(function(j){return !j.done && j.urgente;});
  var emProd      = (DB.j||[]).filter(function(j){return !j.done;});
  var entrega3d   = (DB.j||[]).filter(function(j){return !j.done && j.end && dDiff(j.end) >= 0 && dDiff(j.end) <= 3;});
  var pendentes   = (DB.t||[]).filter(function(t){return t.type === 'pend';});
  var pendVenc    = pendentes.filter(function(t){return t.date && t.date < hoje;});
  var pendSem     = pendentes.filter(function(t){return t.date && dDiff(t.date) >= 0 && dDiff(t.date) <= 7;});
  var saidas30    = (DB.t||[]).filter(function(t){return t.type === 'out' && t.date && dDiff(t.date) >= 0 && dDiff(t.date) <= 30;});
  var totPend     = pendentes.reduce(function(s,t){return s + (t.value||0);}, 0);
  var totPendVenc = pendVenc.reduce(function(s,t){return s + (t.value||0);}, 0);
  var totSemana   = pendSem.reduce(function(s,t){return s + (t.value||0);}, 0);
  var totSaidas   = saidas30.reduce(function(s,t){return s + (t.value||0);}, 0);
  var pressura    = Math.min(100, Math.round((emProd.length / capacidade) * 100));
  var podeAceit   = Math.max(0, capacidade - emProd.length);
  var cutoff      = addD(hoje, -5);
  var cutoff2     = addD(hoje, -30);
  var followUps   = (DB.q||[]).filter(function(q){
    if (q.status && q.status !== 'pendente') return false;
    if (!q.date || q.date > cutoff || q.date < cutoff2) return false;
    return !(DB.t||[]).some(function(t){
      return t.desc && t.desc.indexOf(q.cli||'') >= 0 && t.type === 'in' && t.date >= q.date;
    });
  });
  var todosOrcs    = DB.q || [];
  var orcAprovados = todosOrcs.filter(function(q){ return /^(aprovado|aceito|entregue|concluido)$/.test(q.status || ''); }).length;
  var taxaConv     = todosOrcs.length > 0 ? Math.round((orcAprovados / todosOrcs.length) * 100) : 0;
  var orcVencidos  = todosOrcs.filter(function(q){
    if (q.status && q.status !== 'pendente') return false;
    var dias = q.validade || 7;
    var venc = (typeof addD === 'function') ? addD(q.date || hoje, dias) : '';
    return venc && venc < hoje;
  });
  var visitasHoje = (_getV()).filter(function(v){return v.status === 'agendada' && v.date === hoje;});
  var nome = (CFG && CFG.emp && CFG.emp.nome) ? CFG.emp.nome.split(' ')[0] : 'chefe';
  var saudacao = hh < 12 ? 'Bom dia' : hh < 18 ? 'Boa tarde' : 'Boa noite';
  return {
    hoje, hh, nome, saudacao, equipe, capacidade, pressura, podeAceit,
    atrasados, urgentes, emProd, entrega3d, pendentes, pendVenc, pendSem,
    totPend, totPendVenc, totSemana, totSaidas, saldo: totPend - totSaidas,
    followUps, visitasHoje, orcAprovados, taxaConv, orcVencidos
  };
}

function _secBuildBriefing(ctx) {
  var linhasServicos = (ctx.emProd||[]).map(function(j) {
    var diff = dDiff(j.end);
    var status = diff < 0 ? 'ATRASADO ' + Math.abs(diff) + 'd' : 'em ' + diff + 'd';
    return '• ' + j.cli + ' — ' + j.desc + ' | Prazo: ' + j.end + ' (' + status + ') | R$ ' + fm(j.value||0) + (j.urgente ? ' | ⚠️ URGENTE: ' + (j.urgMotivo||'urgente') : '');
  }).join('\n') || 'Nenhum serviço em produção';

  var linhasFollowUp = (ctx.followUps||[]).map(function(q) {
    return '• ' + q.cli + ' — R$ ' + fm(q.vista||0) + ' | orçado em ' + fd(q.date) + (q.tel ? ' | Tel: ' + q.tel : '');
  }).join('\n') || 'Nenhum';

  var linhasVisitas = (ctx.visitasHoje||[]).map(function(v) {
    return '• ' + v.cli + ' às ' + (v.hora||'?') + ' — ' + (v.end||'');
  }).join('\n') || 'Nenhuma';

  return 'HR Mármores — dados de hoje (' + ctx.hoje + ').\n'
    + 'Equipe: ' + ctx.equipe + ' | Capacidade: ' + ctx.capacidade + ' | Pressão: ' + ctx.pressura + '% | Pode aceitar: ' + ctx.podeAceit + ' novos\n\n'
    + 'SERVIÇOS EM PRODUÇÃO (' + ctx.emProd.length + '):\n' + linhasServicos + '\n\n'
    + 'FINANÇAS:\n'
    + '- A receber: R$ ' + fm(ctx.totPend) + ' (vencido: R$ ' + fm(ctx.totPendVenc) + ')\n'
    + '- Semana: R$ ' + fm(ctx.totSemana) + ' | Compromissos 30d: R$ ' + fm(ctx.totSaidas) + '\n'
    + '- Saldo projetado: R$ ' + fm(ctx.saldo) + ' ' + (ctx.saldo >= 0 ? '(positivo)' : '(NEGATIVO)') + '\n\n'
    + 'ORÇAMENTOS VENCIDOS (' + (ctx.orcVencidos||[]).length + '): ' + ((ctx.orcVencidos||[]).map(function(q){return q.cli+' ('+q.date+')';}).join(', ') || 'Nenhum') + '\n'+ '    Taxa de conversão geral: ' + (ctx.taxaConv||0) + '% (' + (ctx.orcAprovados||0) + ' aprovados de ' + (DB.q||[]).length + ' orçamentos)\n\n'    + 'FOLLOW-UPS (' + ctx.followUps.length + '):\n' + linhasFollowUp + '\n\n'
    + 'VISITAS HOJE (' + ctx.visitasHoje.length + '):\n' + linhasVisitas + '\n\n'
    + 'Responda SOMENTE JSON sem markdown:\n'
    + '{"fazerAgora":{"titulo":"string","detalhe":"1-2 frases diretas com nomes/valores reais","acao":"producao|financas|agenda|historico|orcamento|config|contratos"},'
    + '"ondeApertar":{"titulo":"string","detalhe":"1-2 frases diretas com nomes/valores reais","acao":"producao|financas|agenda|historico|orcamento|config|contratos"},'
    + '"oportunidade":{"titulo":"string","detalhe":"1-2 frases diretas com nomes/valores reais","acao":"producao|financas|agenda|historico|orcamento|config|contratos"},'
    + '"alertaRitmo":{"titulo":"string","detalhe":"1-2 frases diretas com nomes/valores reais","acao":"producao|financas|agenda|historico|orcamento|config|contratos"},'
    + '"conselhoFinanceiro":{"titulo":"string","detalhe":"1-2 frases diretas com nomes/valores reais","acao":"producao|financas|agenda|historico|orcamento|config|contratos"},'
    + '"humorGeral":"otimo|bom|atencao|critico"}';
}

// ── Navega para a seção correta baseado na ação da IA ──
function _secNavToAction(acao) {
  var map = {
    producao:   0,
    orcamento:  1,
    historico:  7,
    contratos:  3,
    agenda:     function(){ openVisitaMd(null); },
    financas:   4,
    config:     6
  };
  var target = map[acao];
  if (typeof target === 'function') {
    target();
  } else if (typeof target === 'number') {
    go(target);
  }
}

function secFetchAI() {
  var key = CFG && CFG.emp && CFG.emp.apiKey;
  if (!key) { _secAI.error = 'no_key'; _secRenderAI(); return; }

  // ── Autodetectar tipo de chave e rotear para a API correta ──
  var isAnthropic = key.indexOf('sk-ant-') === 0;
  var isGemini = !isAnthropic && (key.indexOf('AIza') === 0 || key.indexOf('AQ.') === 0);
  var apiUrl, apiHeaders, apiBody;

  if (isAnthropic) {
    // Claude Haiku via Anthropic
    apiUrl = 'https://api.anthropic.com/v1/messages';
    apiHeaders = {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    };
    apiBody = JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1500,
      system: 'Você é a Secretária Inteligente da HR Mármores. Responda SOMENTE em JSON válido, sem markdown, sem texto fora do JSON.',
      messages: [{ role: 'user', content: '' }] // preenchido abaixo
    });
  } else if (isGemini) {
    // Gemini Flash Lite
    apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=' + key;
    apiHeaders = { 'Content-Type': 'application/json' };
    apiBody = null; // preenchido abaixo
  } else {
    // Groq llama (chave gsk_... ou qualquer outra)
    apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
    apiHeaders = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key
    };
    apiBody = null; // preenchido abaixo
  }

  _secAI.loading = true;
  _secAI.error = null;
  _secRenderAI();
  var ctx = _secBuildCtx();
  var briefing = _secBuildBriefing(ctx);
  var controller = window.AbortController ? new AbortController() : null;
  var timeoutId = controller ? setTimeout(function() { controller.abort(); }, 20000) : null;

  var body;
  if (isAnthropic) {
    var parsed = JSON.parse(apiBody);
    parsed.messages = [{ role: 'user', content: briefing }];
    body = JSON.stringify(parsed);
  } else if (isGemini) {
    body = JSON.stringify({
      system_instruction: { parts: [{ text: 'Você é a Secretária Inteligente da HR Mármores. Responda SOMENTE em JSON válido, sem markdown, sem texto fora do JSON.' }] },
      contents: [{ role: 'user', parts: [{ text: briefing }] }],
      generationConfig: { maxOutputTokens: 1500 }
    });
  } else {
    body = JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1500,
      messages: [
        { role: 'system', content: 'Você é a Secretária Inteligente da HR Mármores. Responda SOMENTE em JSON válido, sem markdown, sem texto fora do JSON.' },
        { role: 'user', content: briefing }
      ]
    });
  }

  fetch(apiUrl, {
    method: 'POST',
    signal: controller ? controller.signal : undefined,
    headers: apiHeaders,
    body: body
  })
  .then(function(r) {
    if (timeoutId) clearTimeout(timeoutId);
    if (!r.ok) {
      return r.json().then(function(errBody) {
        var msg = (errBody.error && errBody.error.message) || ('HTTP ' + r.status);
        if (r.status === 401) throw new Error('auth:' + msg);
        if (r.status === 429) throw new Error('rate:' + msg);
        throw new Error(msg);
      });
    }
    return r.json();
  })
  .then(function(d) {
    if (d.error) throw new Error(d.error.message || JSON.stringify(d.error));
    // Suporte a formato Anthropic, Gemini e OpenAI/Groq
    var text = '';
    if (isAnthropic) {
      text = (d.content && d.content[0] && d.content[0].text) || '';
    } else if (isGemini) {
      text = (d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0] && d.candidates[0].content.parts[0].text) || '';
    } else {
      text = (d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content)||'';
    }
    var clean = text.replace(/```(?:json)?/gi,'').trim();
    var match = clean.match(/\{[\s\S]*\}/);
    if (!match) { console.warn('secFetchAI: resposta sem JSON (início):', String(text).slice(0, 200)); throw new Error('parse: resposta não contém JSON'); }
    _secAI.data = JSON.parse(match[0]);
    _secAI.loading = false;
    _secAI.lastUpdate = new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'});
    _secAI._fetchedAt = Date.now(); // para cache de 3 h no auto-fetch
    try { localStorage.setItem('hr_sec_briefing', JSON.stringify({ data: _secAI.data, em: _secAI._fetchedAt, lastUpdate: _secAI.lastUpdate })); } catch (e) {}
    _secAI.error = null;
    _secRenderAI();
    toast('✨ Briefing da IA atualizado!');
  })
  .catch(function(e) {
    if (timeoutId) clearTimeout(timeoutId);
    _secAI.loading = false;
    var msg = e.message || '';
    if (e.name === 'AbortError' || msg.indexOf('abort') >= 0) _secAI.error = 'timeout';
    else if (msg.indexOf('auth:') === 0) _secAI.error = 'auth';
    else if (msg.indexOf('rate:') === 0) _secAI.error = 'rate';
    else if (msg.indexOf('parse:') === 0) _secAI.error = 'parse';
    else _secAI.error = 'generic';
    if (_secAI.error === 'rate') { // cota esgotada: não tenta de novo até renovar (o Google diz em quanto tempo)
      var mm = msg.match(/retry in (?:(\d+)h)?(?:(\d+)m)?/i), ms = mm ? ((+mm[1] || 0) * 3600 + (+mm[2] || 0) * 60 + 60) * 1000 : 3 * 3600 * 1000;
      try { localStorage.setItem('hr_ia_cota_ate', String(Date.now() + ms)); } catch (e2) {}
      _secRenderAI(); console.warn('secFetchAI: cota da IA esgotada até ' + new Date(Date.now() + ms).toLocaleTimeString('pt-BR'));
      return;
    }
    _secRenderAI();
    console.error('secFetchAI:', e);
  });
}

function _secHumorColor(humor) {
  return {otimo:'#4ade80', bom:'#60a5fa', atencao:'#fb923c', critico:'#f87171'}[humor] || '#60a5fa';
}

function _secGaugeSVG(val) {
  var color = val < 60 ? '#4ade80' : val < 80 ? '#fb923c' : '#f87171';
  var r = 32, circ = 2 * Math.PI * r;
  var dash = (val / 100) * circ;
  return '<svg width="80" height="80" viewBox="0 0 80 80">'
    + '<circle cx="40" cy="40" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="7"/>'
    + '<circle cx="40" cy="40" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="7"'
    + ' stroke-dasharray="' + dash.toFixed(1) + ' ' + circ.toFixed(1) + '"'
    + ' stroke-linecap="round" transform="rotate(-90 40 40)"/>'
    + '<text x="40" y="45" text-anchor="middle" fill="' + color + '" style="font:bold 15px \'Courier New\',monospace;">' + val + '%</text>'
    + '</svg>';
}

// ── Cards da IA — CLICÁVEIS ──
function _secAICards(data) {
  if (!data) return '';
  var cards = [
    {icon:'🎯', key:'fazerAgora',        color:'#60a5fa', label:'Fazer agora'},
    {icon:'🔧', key:'ondeApertar',       color:'#fb923c', label:'Onde apertar'},
    {icon:'💡', key:'oportunidade',      color:'#a78bfa', label:'Oportunidade'},
    {icon:'📊', key:'alertaRitmo',       color:'#34d399', label:'Ritmo'},
    {icon:'💰', key:'conselhoFinanceiro',color:'#fbbf24', label:'Financeiro'},
  ];
  var actionLabels = {
    producao:'Ver Produção', financas:'Ir às Finanças', agenda:'Agendar Visita',
    historico:'Ver Histórico', orcamento:'Fazer Orçamento', config:'Configurações', contratos:'Ver Contratos'
  };
  var h = '<div class="sec2-ai-cards">';
  cards.forEach(function(c) {
    var d = data[c.key];
    if (!d) return;
    var acao = d.acao || null;
    var btnLabel = acao ? (actionLabels[acao] || 'Ver mais') : null;
    var onclickAttr = acao ? ' onclick="_secNavToAction(\'' + acao + '\')" role="button"' : '';
    var clickable = acao ? ' sec2-ai-card-clickable' : '';

    h += '<div class="sec2-ai-card' + clickable + '"' + onclickAttr + ' style="border-left-color:' + c.color + ';background:' + c.color + '0d;">';
    h += '<div class="sec2-ai-card-top">';
    h += '<div class="sec2-ai-card-label"><span style="font-size:15px;">' + c.icon + '</span><span style="color:' + c.color + ';">' + escH(d.titulo || c.label) + '</span></div>';
    if (btnLabel) {
      h += '<div class="sec2-ai-card-action" style="color:' + c.color + ';border-color:' + c.color + '33;">' + btnLabel + ' →</div>';
    }
    h += '</div>';
    h += '<div class="sec2-ai-card-detail">' + escH(d.detalhe || '') + '</div>';
    h += '</div>';
  });
  h += '</div>';
  return h;
}

var _secActiveTab = 'briefing';

function secTab(tab) {
  _secActiveTab = tab;
  var container = document.getElementById('secAIContainer');
  if (container) _secRenderTabs(container);
}

function _secRenderTabs(container) {
  var ctx = _secBuildCtx();
  var tabs = [
    {id:'briefing',  label:'✨ Briefing IA'},
    {id:'contexto',  label:'📊 Contexto'},
    {id:'followups', label:'📞 Follow-ups (' + ctx.followUps.length + ')'}
  ];

  var h = '';

  // Tab bar
  h += '<div class="sec2-tab-bar">';
  tabs.forEach(function(t) {
    var on = _secActiveTab === t.id;
    h += '<button onclick="secTab(\'' + t.id + '\')" class="sec2-tab-btn' + (on?' active':'') + '">' + t.label + '</button>';
  });
  h += '</div>';

  // ── TAB: BRIEFING ──
  if (_secActiveTab === 'briefing') {
    var btnTxt = _secAI.loading ? '⟳ Analisando...' : (_secAI.lastUpdate ? '↺ Atualizar · ' + _secAI.lastUpdate : '✨ Gerar briefing do dia');
    h += '<button onclick="secFetchAI()" ' + (_secAI.loading?'disabled':'') + ' class="sec2-briefing-btn">' + btnTxt + '</button>';

    if (_secAI.error) {
      var errMsgs = {
        'no_key': '🔑 Chave Groq não configurada. <a href="#" onclick="go(6);return false;" style="color:#60a5fa;">Configure nas Configurações</a>.',
        'auth': '🔑 Chave inválida ou expirada. <a href="#" onclick="go(6);return false;" style="color:#60a5fa;">Verifique nas Configurações</a>.',
        'rate': '⏳ Limite de requisições atingido. Aguarde e tente novamente.',
        'timeout': '⌛ A IA demorou demais. Tente novamente.',
        'parse': '⚠️ Formato inesperado. Tente novamente.',
        'generic': '⚠️ Erro de conexão. Verifique sua internet e a chave API.'
      };
      h += '<div class="sec2-error-box">' + (errMsgs[_secAI.error] || '⚠️ ' + escH(_secAI.error)) + '</div>';
    }

    if (_secAI.loading && !_secAI.data) {
      h += '<div class="sec2-skeletons">';
      [1,.7,.85,.6].forEach(function(w){
        h += '<div class="sec2-skeleton" style="width:' + Math.round(w*100) + '%;"></div>';
      });
      h += '</div>';
    } else if (_secAI.data) {
      var hum = _secAI.data.humorGeral;
      var humColor = _secHumorColor(hum);
      var humLabel = {otimo:'Ótimo dia!',bom:'Dia tranquilo',atencao:'Atenção necessária',critico:'Situação crítica'}[hum] || '';
      h += '<div class="sec2-humor-badge" style="background:' + humColor + '15;border-color:' + humColor + '30;">';
      h += '<div class="sec2-humor-dot" style="background:' + humColor + ';box-shadow:0 0 8px ' + humColor + ';"></div>';
      h += '<span style="color:' + humColor + ';font-size:12px;font-weight:700;">' + humLabel + '</span>';
      h += '</div>';
      h += _secAICards(_secAI.data);
    } else {
      h += '<div class="sec2-empty-briefing">Toque em "Gerar briefing" para receber o conselho do dia ✨</div>';
    }
  }

  // ── TAB: CONTEXTO ──
  if (_secActiveTab === 'contexto') {
    var pressura = ctx.pressura;
    h += '<div class="sec2-ctx-top">';
    h += '<div class="sec2-gauge-wrap">' + _secGaugeSVG(pressura) + '<div class="sec2-gauge-lbl">Pressão</div></div>';
    h += '<div class="sec2-ctx-grid">';
    [
      {icon:'🔨', val:ctx.emProd.length,     label:'Em produção', col:'#fb923c'},
      {icon:'✅', val:'+' + ctx.podeAceit,   label:'Pode aceitar', col:'#4ade80'},
      {icon:'⚠️', val:ctx.atrasados.length,  label:'Atrasados',   col:'#f87171'},
      {icon:'📐', val:ctx.visitasHoje.length, label:'Visitas hoje', col:'#60a5fa'},
    ].forEach(function(item){
      h += '<div class="sec2-ctx-card" style="border-color:' + item.col + '22;">';
      h += '<div style="font-size:18px;">' + item.icon + '</div>';
      h += '<div style="color:' + item.col + ';font-size:16px;font-weight:800;line-height:1;">' + item.val + '</div>';
      h += '<div class="sec2-ctx-card-lbl">' + item.label + '</div>';
      h += '</div>';
    });
    h += '</div></div>';

    // Radar Financeiro
    var maxF = Math.max(ctx.totPend, ctx.totSaidas, 1);
    h += '<div class="sec2-radar">';
    h += '<div class="sec2-radar-title">💵 Radar Financeiro</div>';
    [{label:'A receber', val:ctx.totPend, color:'#4ade80'},{label:'Compromissos', val:ctx.totSaidas, color:'#f87171'}].forEach(function(item){
      h += '<div class="sec2-radar-row">';
      h += '<div class="sec2-radar-meta"><span class="sec2-radar-lbl">' + item.label + '</span><span style="color:' + item.color + ';font-weight:700;font-family:\'Courier New\',monospace;font-size:12px;">R$ ' + fm(item.val) + '</span></div>';
      h += '<div class="sec2-radar-bar-bg"><div class="sec2-radar-bar-fill" style="background:' + item.color + ';width:' + Math.round((item.val/maxF)*100) + '%;"></div></div>';
      h += '</div>';
    });
    var saldoColor = ctx.saldo >= 0 ? '#4ade80' : '#f87171';
    h += '<div class="sec2-radar-saldo"><span style="color:rgba(255,255,255,.5);font-size:11px;">Saldo projetado</span><span style="color:' + saldoColor + ';font-size:14px;font-weight:800;font-family:\'Courier New\',monospace;">' + (ctx.saldo>=0?'+':'') + 'R$ ' + fm(ctx.saldo) + '</span></div>';
    h += '</div>';

    if (ctx.entrega3d.length) {
      h += '<div class="sec2-entregas">';
      h += '<div class="sec2-entregas-title">⚡ Entregas críticas (3 dias)</div>';
      ctx.entrega3d.forEach(function(j) {
        var diff = dDiff(j.end);
        var dlbl = diff === 0 ? 'HOJE' : diff === 1 ? 'AMANHÃ' : 'em ' + diff + 'd';
        var dc = diff === 0 ? '#f87171' : diff === 1 ? '#fb923c' : '#fbbf24';
        h += '<div class="sec2-entrega-row">';
        h += '<div><div class="sec2-entrega-cli">' + escH(j.cli) + '</div><div class="sec2-entrega-desc">' + escH(j.desc) + '</div></div>';
        h += '<div class="sec2-entrega-badge" style="background:' + dc + '18;color:' + dc + ';">' + dlbl + '</div>';
        h += '</div>';
      });
      h += '</div>';
    }
  }

  // ── TAB: FOLLOW-UPS ──
  if (_secActiveTab === 'followups') {
    if (!ctx.followUps.length) {
      h += '<div class="sec2-empty-briefing">✅ Nenhum orçamento pendente de retorno!</div>';
    } else {
      h += '<div class="sec2-fu-count">' + ctx.followUps.length + ' orçamento(s) sem retorno há mais de 5 dias</div>';
      ctx.followUps.forEach(function(q) {
        var dias = Math.abs(dDiff(q.date));
        var waNum = q.tel ? q.tel.replace(/\D/g,'') : '';
        h += '<div class="sec2-fu-card">';
        h += '<div>';
        h += '<div class="sec2-fu-cli">' + escH(q.cli) + '</div>';
        h += '<div class="sec2-fu-meta">R$ ' + fm(q.vista||0) + ' · há ' + dias + ' dias sem retorno</div>';
        h += '</div>';
        h += '<div class="sec2-fu-actions">';
        h += '<button class="sec2-fu-btn hist" onclick="go(7)">Ver histórico</button>';
        if (waNum) h += '<a href="https://wa.me/55' + waNum + '" target="_blank" class="sec2-fu-btn wa">📱 WhatsApp</a>';
        h += '</div>';
        h += '</div>';
      });
      h += '<div class="sec2-fu-tip">💡 Melhor horário para follow-up: 9h–11h ou 15h–17h.</div>';
    }
  }

  container.innerHTML = h;
}

function _secRenderAI() {
  var container = document.getElementById('secAIContainer');
  if (!container) return;
  _secRenderTabs(container);
}

// ─────────────────────────────────────────────
// ESTILOS — Injetados uma única vez
// ─────────────────────────────────────────────
function _injectSec2Styles() {
  if (document.getElementById('sec2Style')) return;
  var s = document.createElement('style');
  s.id = 'sec2Style';
  s.textContent = `
    @keyframes sec2Pulse { 0%,100%{opacity:.25} 50%{opacity:.6} }
    @keyframes sec2FadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }

    /* ── BOT PANEL ── */
    .sec2-bot-panel {
      background: linear-gradient(135deg, rgba(30,30,40,.95) 0%, rgba(20,20,30,.98) 100%);
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 18px;
      padding: 16px;
      margin-bottom: 14px;
      box-shadow: 0 4px 20px rgba(0,0,0,.3);
    }
    .sec2-bot-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }
    .sec2-bot-icon-wrap {
      width: 42px; height: 42px;
      background: rgba(255,255,255,.06);
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .sec2-bot-info { flex: 1; min-width: 0; }
    .sec2-bot-title { font-size: 14px; font-weight: 700; color: rgba(255,255,255,.92); }
    .sec2-bot-sub { font-size: 11px; color: rgba(255,255,255,.4); margin-top: 1px; }
    .sec2-bot-status-pill {
      display: flex; align-items: center; gap: 6px;
      border-radius: 20px; padding: 5px 10px; flex-shrink: 0;
    }
    .sec2-bot-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
    .sec2-bot-fields { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
    .sec2-bot-field { display: flex; flex-direction: column; gap: 4px; }
    .sec2-bot-label { font-size: 10px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase; color: rgba(255,255,255,.4); }
    .sec2-bot-input {
      background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1);
      border-radius: 10px; padding: 9px 12px; color: rgba(255,255,255,.85);
      font-size: 13px; font-family: inherit; outline: none; transition: border .2s;
    }
    .sec2-bot-input:focus { border-color: rgba(96,165,250,.5); background: rgba(96,165,250,.05); }
    .sec2-bot-hint { font-size: 10px; color: rgba(255,255,255,.3); }
    .sec2-bot-connect-btn {
      width: 100%; background: linear-gradient(135deg, #2563eb, #1d4ed8);
      border: none; border-radius: 12px; padding: 11px;
      color: #fff; font-size: 13px; font-weight: 700; font-family: inherit;
      cursor: pointer; transition: opacity .2s;
    }
    .sec2-bot-connect-btn:active { opacity: .8; }
    .sec2-bot-code-wrap { background: rgba(255,255,255,.04); border-radius: 12px; padding: 14px; }
    .sec2-bot-code-lbl { font-size: 11px; color: rgba(255,255,255,.4); margin-bottom: 8px; text-align: center; }
    .sec2-bot-code {
      font-family: 'Courier New', monospace; font-size: 28px; font-weight: 900;
      letter-spacing: 8px; color: #60a5fa; text-align: center;
      padding: 12px; background: rgba(96,165,250,.08); border-radius: 10px;
      border: 1px solid rgba(96,165,250,.2); margin-bottom: 12px;
    }
    .sec2-bot-steps { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
    .sec2-bot-step { display: flex; align-items: center; gap: 8px; font-size: 12px; color: rgba(255,255,255,.6); }
    .sec2-bot-step-n {
      width: 20px; height: 20px; border-radius: 50%; background: rgba(96,165,250,.15);
      color: #60a5fa; font-size: 10px; font-weight: 700; display: flex;
      align-items: center; justify-content: center; flex-shrink: 0;
    }
    .sec2-bot-code-warn { font-size: 10px; color: rgba(251,191,36,.6); text-align: center; }
    .sec2-bot-connected {
      display: flex; align-items: center; justify-content: space-between;
      background: rgba(74,222,128,.06); border: 1px solid rgba(74,222,128,.15);
      border-radius: 12px; padding: 12px 14px;
    }
    .sec2-bot-disconnect {
      background: rgba(248,113,113,.1); border: 1px solid rgba(248,113,113,.2);
      border-radius: 8px; padding: 6px 12px; color: #f87171;
      font-size: 11px; font-weight: 700; cursor: pointer;
    }

    /* ── HERO ── */
    .sec2-hero {
      background: linear-gradient(135deg, rgba(201,168,76,.12) 0%, rgba(201,168,76,.04) 100%);
      border: 1px solid rgba(201,168,76,.15);
      border-radius: 18px; padding: 18px 16px; margin-bottom: 14px;
      animation: sec2FadeIn .4s ease;
    }
    .sec2-saud { font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: rgba(201,168,76,.7); margin-bottom: 2px; }
    .sec2-nome { font-size: 28px; font-weight: 900; color: #c9a84c; letter-spacing: -1px; line-height: 1; margin-bottom: 8px; }
    .sec2-alert-badge {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(248,113,113,.1); border: 1px solid rgba(248,113,113,.2);
      border-radius: 20px; padding: 4px 10px; font-size: 12px; color: #f87171; font-weight: 600;
    }
    .sec2-alert-num { font-weight: 900; font-size: 14px; }
    .sec2-ok-badge {
      display: inline-flex; background: rgba(74,222,128,.1); border: 1px solid rgba(74,222,128,.2);
      border-radius: 20px; padding: 4px 10px; font-size: 12px; color: #4ade80; font-weight: 600;
    }

    /* ── CHIPS ── */
    .sec2-chips { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
    .sec2-chip {
      background: rgba(255,255,255,.03); border: 1px solid;
      border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px;
      animation: sec2FadeIn .4s ease;
    }
    .sec2-chip-icon { font-size: 18px; margin-bottom: 2px; }
    .sec2-chip-val { font-size: 20px; font-weight: 900; line-height: 1; }
    .sec2-chip-lbl { font-size: 10px; color: rgba(255,255,255,.4); text-transform: uppercase; letter-spacing: .5px; }

    /* ── AI CONTAINER ── */
    .sec2-ai-container {
      background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.07);
      border-radius: 18px; padding: 14px 14px 16px; margin-bottom: 14px;
      animation: sec2FadeIn .4s ease;
    }
    .sec2-tab-bar {
      display: flex; gap: 4px; margin-bottom: 14px;
      background: rgba(255,255,255,.04); border-radius: 10px; padding: 3px;
    }
    .sec2-tab-btn {
      flex: 1; background: none; border: none; border-radius: 8px;
      padding: 7px 4px; font-size: 10px; font-weight: 600; color: rgba(255,255,255,.35);
      cursor: pointer; font-family: inherit; transition: all .2s;
    }
    .sec2-tab-btn.active { background: rgba(255,255,255,.1); color: #fff; }
    .sec2-briefing-btn {
      width: 100%; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1);
      border-radius: 12px; padding: 10px; color: rgba(255,255,255,.7);
      font-size: 12px; font-family: inherit; cursor: pointer; margin-bottom: 12px;
      transition: background .2s;
    }
    .sec2-briefing-btn:hover { background: rgba(255,255,255,.08); }
    .sec2-briefing-btn:disabled { opacity: .5; cursor: not-allowed; }
    .sec2-error-box {
      background: rgba(248,113,113,.08); border: 1px solid rgba(248,113,113,.2);
      border-radius: 10px; padding: 12px 14px; color: #f87171;
      font-size: 12px; margin-bottom: 10px; line-height: 1.6;
    }
    .sec2-skeletons { display: flex; flex-direction: column; gap: 8px; }
    .sec2-skeleton { height: 50px; border-radius: 10px; background: rgba(255,255,255,.04); animation: sec2Pulse 1.5s ease-in-out infinite; }
    .sec2-humor-badge {
      display: inline-flex; align-items: center; gap: 7px;
      border: 1px solid; border-radius: 20px; padding: 5px 11px;
      margin-bottom: 12px;
    }
    .sec2-humor-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
    .sec2-empty-briefing { text-align: center; padding: 28px 20px; color: rgba(255,255,255,.3); font-size: 13px; }

    /* ── AI CARDS (clicáveis) ── */
    .sec2-ai-cards { display: flex; flex-direction: column; gap: 8px; }
    .sec2-ai-card {
      border-left: 3px solid; border-radius: 0 12px 12px 0;
      padding: 11px 13px; transition: background .2s;
    }
    .sec2-ai-card-clickable { cursor: pointer; }
    .sec2-ai-card-clickable:active { filter: brightness(1.1); }
    .sec2-ai-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
    .sec2-ai-card-label { display: flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 700; letter-spacing: .8px; text-transform: uppercase; }
    .sec2-ai-card-action {
      font-size: 10px; font-weight: 700; letter-spacing: .5px;
      border: 1px solid; border-radius: 6px; padding: 3px 8px;
      white-space: nowrap; flex-shrink: 0;
    }
    .sec2-ai-card-detail { color: rgba(255,255,255,.72); font-size: 12px; line-height: 1.55; }

    /* ── NOVA VISITA ── */
    .sec2-nova-visita {
      width: 100%; background: linear-gradient(135deg, rgba(96,165,250,.15), rgba(96,165,250,.08));
      border: 1px solid rgba(96,165,250,.25); border-radius: 14px; padding: 13px;
      color: #60a5fa; font-size: 14px; font-weight: 700; font-family: inherit;
      cursor: pointer; margin-bottom: 14px; transition: background .2s;
    }
    .sec2-nova-visita:active { background: rgba(96,165,250,.2); }

    /* ── SECTIONS ── */
    .sec2-section-header {
      display: flex; align-items: center; gap: 8px; font-size: 11px;
      font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
      color: rgba(255,255,255,.5); margin: 16px 0 8px;
    }
    .sec2-section-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
    .sec2-section-dot.red { background: #f87171; box-shadow: 0 0 6px #f87171; }
    .sec2-section-dot.blue { background: #60a5fa; box-shadow: 0 0 6px #60a5fa; }
    .sec2-section-dot.purple { background: #a78bfa; box-shadow: 0 0 6px #a78bfa; }
    .sec2-section-dot.green { background: #4ade80; box-shadow: 0 0 6px #4ade80; }

    /* ── TASK LIST ── */
    .sec2-task-list { display: flex; flex-direction: column; gap: 8px; }
    .sec2-task {
      display: flex; align-items: center; gap: 10px;
      background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.06);
      border-left: 3px solid; border-radius: 0 12px 12px 0; padding: 11px 12px;
    }
    .sec2-task-icon { font-size: 18px; flex-shrink: 0; }
    .sec2-task-body { flex: 1; min-width: 0; }
    .sec2-task-title { font-size: 13px; font-weight: 600; color: rgba(255,255,255,.85); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sec2-task-sub { font-size: 11px; margin-top: 2px; }
    .sec2-task-btn {
      background: none; border: 1px solid; border-radius: 8px;
      padding: 5px 10px; font-size: 11px; font-weight: 700; font-family: inherit;
      cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: background .15s;
    }
    .sec2-task-btn:active { filter: brightness(1.2); }

    /* ── VISITA CARD ── */
    .sec2-visita {
      background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.07);
      border-radius: 14px; padding: 12px 14px; animation: sec2FadeIn .3s ease;
    }
    .sec2-vis-head { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 8px; }
    .sec2-vis-icon { font-size: 22px; flex-shrink: 0; }
    .sec2-vis-info { flex: 1; }
    .sec2-vis-cli { font-size: 14px; font-weight: 700; color: rgba(255,255,255,.9); }
    .sec2-vis-meta { font-size: 11px; color: rgba(255,255,255,.45); margin-top: 3px; }
    .sec2-vis-obs { font-size: 11px; color: rgba(255,255,255,.4); margin-top: 4px; font-style: italic; }
    .sec2-vis-btns { display: flex; gap: 6px; flex-wrap: wrap; }
    .sec2-vis-btn {
      border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.04);
      border-radius: 8px; padding: 5px 10px; font-size: 11px; font-weight: 600;
      color: rgba(255,255,255,.7); cursor: pointer; font-family: inherit;
    }
    .sec2-vis-btn.grn { background: rgba(74,222,128,.1); border-color: rgba(74,222,128,.2); color: #4ade80; }
    .sec2-vis-btn.org { background: rgba(251,146,60,.1); border-color: rgba(251,146,60,.2); color: #fb923c; }
    .sec2-vis-btn.red { background: rgba(248,113,113,.1); border-color: rgba(248,113,113,.2); color: #f87171; }
    .sec2-vis-btn.wha { background: rgba(37,211,102,.1); border-color: rgba(37,211,102,.2); color: #25D366; }

    /* ── EMPTY ── */
    .sec2-empty { text-align: center; padding: 32px 20px; color: rgba(255,255,255,.4); font-size: 13px; }

    /* ── CONTEXTO ── */
    .sec2-ctx-top { display: flex; gap: 12px; margin-bottom: 14px; }
    .sec2-gauge-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .sec2-gauge-lbl { font-size: 9px; letter-spacing: 1.5px; text-transform: uppercase; color: rgba(255,255,255,.3); }
    .sec2-ctx-grid { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
    .sec2-ctx-card {
      background: rgba(255,255,255,.04); border: 1px solid;
      border-radius: 10px; padding: 9px 10px; display: flex; flex-direction: column; gap: 2px;
    }
    .sec2-ctx-card-lbl { font-size: 9px; text-transform: uppercase; letter-spacing: .5px; color: rgba(255,255,255,.35); }
    .sec2-radar { background: rgba(255,255,255,.04); border-radius: 12px; padding: 13px 14px; margin-bottom: 12px; }
    .sec2-radar-title { font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: rgba(255,255,255,.4); margin-bottom: 12px; }
    .sec2-radar-row { margin-bottom: 8px; }
    .sec2-radar-meta { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .sec2-radar-lbl { color: rgba(255,255,255,.45); font-size: 11px; }
    .sec2-radar-bar-bg { height: 4px; background: rgba(255,255,255,.06); border-radius: 2px; overflow: hidden; }
    .sec2-radar-bar-fill { height: 100%; border-radius: 2px; transition: width .5s ease; }
    .sec2-radar-saldo { display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.06); margin-top: 4px; }
    .sec2-entregas { background: rgba(248,113,113,.04); border: 1px solid rgba(248,113,113,.12); border-radius: 12px; padding: 12px 14px; }
    .sec2-entregas-title { font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: rgba(255,255,255,.4); margin-bottom: 8px; }
    .sec2-entrega-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,.04); }
    .sec2-entrega-cli { font-size: 13px; font-weight: 600; color: rgba(255,255,255,.85); }
    .sec2-entrega-desc { font-size: 11px; color: rgba(255,255,255,.35); }
    .sec2-entrega-badge { border-radius: 6px; padding: 3px 8px; font-size: 11px; font-weight: 700; font-family: 'Courier New', monospace; }

    /* ── FOLLOW-UPS ── */
    .sec2-fu-count { font-size: 11px; color: rgba(255,255,255,.4); margin-bottom: 10px; }
    .sec2-fu-card {
      background: rgba(96,165,250,.05); border: 1px solid rgba(96,165,250,.15);
      border-radius: 12px; padding: 11px 13px; margin-bottom: 8px;
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
    }
    .sec2-fu-cli { color: rgba(255,255,255,.85); font-size: 13px; font-weight: 700; }
    .sec2-fu-meta { color: rgba(255,255,255,.4); font-size: 11px; margin-top: 2px; }
    .sec2-fu-actions { display: flex; gap: 6px; flex-shrink: 0; }
    .sec2-fu-btn {
      border-radius: 8px; padding: 6px 10px; font-size: 11px; font-weight: 700;
      cursor: pointer; text-decoration: none; font-family: inherit;
    }
    .sec2-fu-btn.hist { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); color: rgba(255,255,255,.6); }
    .sec2-fu-btn.wa { background: rgba(37,211,102,.12); border: 1px solid rgba(37,211,102,.25); color: #25D366; }
    .sec2-fu-tip { background: rgba(96,165,250,.06); border: 1px solid rgba(96,165,250,.12); border-radius: 10px; padding: 11px 13px; font-size: 12px; color: rgba(255,255,255,.5); line-height: 1.5; }
  `;
  document.head.appendChild(s);
  _injectTimelineStyles();
}

// Auto-inject on load
(function() {
  _injectSec2Styles();
})();

// ══════════════════════════════════════════════════════════════
// TABS — Secretária / Chat
// ══════════════════════════════════════════════════════════════
var _secCurrentTab = 'briefing';

function secSwitchTab(tab) {
  _secCurrentTab = tab;
  var briefingPanel = document.getElementById('secBody');
  var chatPanel     = document.getElementById('chatBody');
  var btnBriefing   = document.getElementById('secTabBriefing');
  var btnChat       = document.getElementById('secTabChat');
  var baseBtn = 'flex:1;padding:12px 6px;background:none;border:none;font-size:.78rem;font-weight:700;font-family:inherit;cursor:pointer;';
  var activeStyle   = baseBtn + 'border-bottom:2px solid var(--gold2);color:var(--gold2);';
  var inactiveStyle = baseBtn + 'border-bottom:2px solid transparent;color:var(--t3);';

  if (tab === 'chat') {
    if (briefingPanel) briefingPanel.style.display = 'none';
    if (chatPanel) {
      chatPanel.style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden;position:relative;';
    }
    if (btnBriefing) btnBriefing.style.cssText = inactiveStyle;
    if (btnChat)     btnChat.style.cssText     = activeStyle;
    if (typeof renderChat === 'function') {
      // Dois frames: 1º deixa o layout resolver; 2º renderiza e scrolla
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          renderChat();
          var msgs = document.getElementById('chatMessages');
          if (msgs) msgs.scrollTop = msgs.scrollHeight;
        });
      });
    }
  } else {
    if (briefingPanel) {
      briefingPanel.style.display = 'block';
      briefingPanel.style.overflowY = 'auto';
      briefingPanel.style.flex = '1';
    }
    if (chatPanel) chatPanel.style.display = 'none';
    if (btnBriefing) btnBriefing.style.cssText = activeStyle;
    if (btnChat)     btnChat.style.cssText     = inactiveStyle;
    renderSecretaria();
  }
}
// ══════════════════════════════════════════════════════════════
// MELHORIA #1 — TIMELINE DO DIA na Secretária
// Adiciona widget de linha do tempo horizontal com visitas e
// entregas do dia, com horários, status e indicador de "agora"
//
// COMO INTEGRAR:
//   Em _renderSecretariaInner(), após o bloco dos chips (sec2-chips)
//   e antes do AI container, adicione:
//
//     h += _secTimeline(hoje, agora);
//
//   Depois adicione este arquivo ao index.html junto com app-secretaria.js
// ══════════════════════════════════════════════════════════════

function _secTimeline(hoje, agora) {
  // ── Coletar eventos do dia ──
  var eventos = [];

  // Visitas agendadas para hoje
  (_getV() || []).filter(function(v) {
    return v.status === 'agendada' && v.date === hoje && v.hora;
  }).forEach(function(v) {
    var p = v.hora.split(':');
    var min = (+p[0]) * 60 + (+p[1]);
    eventos.push({
      min: min,
      hora: v.hora,
      tipo: 'visita',
      label: v.cli,
      sub: v.end || 'Visita de medição',
      cor: '#60a5fa',
      icon: '📐',
      id: v.id
    });
  });

  // Entregas de hoje
  (DB.j || []).filter(function(j) {
    return !j.done && j.end === hoje;
  }).forEach(function(j) {
    // Entregas sem hora fixa: marcar às 17h por convenção
    eventos.push({
      min: 17 * 60,
      hora: '17:00',
      tipo: 'entrega',
      label: j.cli,
      sub: j.desc || 'Entrega',
      cor: '#fb923c',
      icon: '🔨',
      id: j.id
    });
  });

  // Pagamentos pendentes vencendo hoje
  (DB.t || []).filter(function(t) {
    return t.type === 'pend' && t.date === hoje;
  }).forEach(function(t) {
    eventos.push({
      min: 12 * 60,
      hora: '12:00',
      tipo: 'pagamento',
      label: t.desc || 'Pagamento',
      sub: 'R$ ' + fm(t.value || 0),
      cor: '#4ade80',
      icon: '💰',
      id: t.id
    });
  });

  if (!eventos.length) return '';

  // Ordenar por horário
  eventos.sort(function(a, b) { return a.min - b.min; });

  // Horário atual em minutos
  var agoraMin = agora.getHours() * 60 + agora.getMinutes();

  // ── Calcular range da timeline ──
  var minMin = Math.max(0,   Math.min(agoraMin - 60, eventos[0].min - 30));
  var maxMin = Math.max(24 * 60, eventos[eventos.length - 1].min + 60);
  // Simplificar: janela fixa das 7h às 20h
  minMin = 7 * 60;
  maxMin = 20 * 60;
  var span = maxMin - minMin;

  function pct(m) {
    return Math.max(0, Math.min(100, ((m - minMin) / span) * 100));
  }

  var agoraPct = pct(agoraMin);

  var h = '';
  h += '<div class="sec2-tl-wrap" id="secTimeline">';
  h += '<div class="sec2-tl-header">';
  h += '<span class="sec2-tl-title">⏱ Hoje</span>';

  // Labels de hora
  var horas = [8, 10, 12, 14, 16, 18];
  h += '<div class="sec2-tl-horas">';
  horas.forEach(function(hr) {
    h += '<span class="sec2-tl-hora" style="left:' + pct(hr * 60) + '%;">' + hr + 'h</span>';
  });
  h += '</div>';
  h += '</div>';

  // Track
  h += '<div class="sec2-tl-track">';

  // Faixa de "passado" (antes de agora)
  h += '<div class="sec2-tl-past" style="width:' + agoraPct + '%;"></div>';

  // Marcadores de hora
  horas.forEach(function(hr) {
    h += '<div class="sec2-tl-tick" style="left:' + pct(hr * 60) + '%;"></div>';
  });

  // Indicador de "agora"
  if (agoraPct > 0 && agoraPct < 100) {
    h += '<div class="sec2-tl-now" style="left:' + agoraPct + '%;">';
    h += '<div class="sec2-tl-now-line"></div>';
    h += '<div class="sec2-tl-now-dot"></div>';
    h += '</div>';
  }

  // Eventos
  eventos.forEach(function(ev, i) {
    var p = pct(ev.min);
    var passado = ev.min < agoraMin;
    var atrasado = passado && ev.tipo !== 'pagamento';
    h += '<div class="sec2-tl-ev" style="left:' + p + '%;" onclick="' +
      (ev.tipo === 'visita' ? 'openVisitaMd(' + ev.id + ')' :
       ev.tipo === 'entrega' ? 'go(3)' : 'go(4)') + '">';
    h += '<div class="sec2-tl-ev-dot" style="background:' + (atrasado ? 'var(--red)' : ev.cor) + ';' +
         'box-shadow:0 0 8px ' + (atrasado ? 'var(--red)' : ev.cor) + '60;"></div>';
    h += '<div class="sec2-tl-ev-label" style="color:' + (atrasado ? 'var(--red)' : ev.cor) + ';">' +
         ev.icon + ' ' + escH(ev.label) + '</div>';
    h += '<div class="sec2-tl-ev-hora">' + ev.hora + '</div>';
    h += '</div>';
  });

  h += '</div>';

  // Cards resumo abaixo da track
  h += '<div class="sec2-tl-cards">';
  eventos.forEach(function(ev) {
    var passado = ev.min < agoraMin;
    h += '<div class="sec2-tl-card" style="border-left-color:' + (passado ? 'var(--bd)' : ev.cor) + ';opacity:' + (passado ? '.5' : '1') + ';">';
    h += '<div class="sec2-tl-card-hora" style="color:' + (passado ? 'var(--t4)' : ev.cor) + ';">' + ev.hora + '</div>';
    h += '<div class="sec2-tl-card-body">';
    h += '<div class="sec2-tl-card-label">' + ev.icon + ' ' + escH(ev.label) + '</div>';
    h += '<div class="sec2-tl-card-sub">' + escH(ev.sub) + '</div>';
    h += '</div>';
    if (passado) h += '<div class="sec2-tl-card-done">✓</div>';
    h += '</div>';
  });
  h += '</div>';

  h += '</div>'; // sec2-tl-wrap

  return h;
}

// ── Injetar estilos da timeline ──
// Chamar uma vez, dentro de _injectSec2Styles() ou separado
function _injectTimelineStyles() {
  if (document.getElementById('secTLStyle')) return;
  var s = document.createElement('style');
  s.id = 'secTLStyle';
  s.textContent = `
    @keyframes tlNowPulse {
      0%, 100% { opacity: 1; transform: translateX(-50%) scale(1); }
      50%       { opacity: .7; transform: translateX(-50%) scale(1.3); }
    }
    @keyframes tlFadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: none; }
    }

    .sec2-tl-wrap {
      margin: 0 0 14px;
      background: linear-gradient(135deg, rgba(96,165,250,.07) 0%, rgba(96,165,250,.02) 100%);
      border: 1px solid rgba(96,165,250,.18);
      border-radius: 18px;
      padding: 14px 14px 12px;
      animation: tlFadeIn .4s ease;
      overflow: hidden;
    }

    .sec2-tl-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      position: relative;
    }

    .sec2-tl-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #60a5fa;
    }

    .sec2-tl-horas {
      position: relative;
      flex: 1;
      margin-left: 16px;
      height: 16px;
    }

    .sec2-tl-hora {
      position: absolute;
      transform: translateX(-50%);
      font-size: 9px;
      color: rgba(255,255,255,.25);
      font-weight: 600;
      white-space: nowrap;
      bottom: 0;
    }

    /* Track */
    .sec2-tl-track {
      position: relative;
      height: 4px;
      background: rgba(255,255,255,.06);
      border-radius: 4px;
      margin: 0 0 16px;
      overflow: visible;
    }

    .sec2-tl-past {
      position: absolute;
      left: 0; top: 0; bottom: 0;
      background: rgba(255,255,255,.08);
      border-radius: 4px;
      pointer-events: none;
    }

    .sec2-tl-tick {
      position: absolute;
      top: -3px;
      width: 1px;
      height: 10px;
      background: rgba(255,255,255,.1);
      transform: translateX(-50%);
    }

    /* Agora */
    .sec2-tl-now {
      position: absolute;
      top: 50%;
      transform: translateX(-50%) translateY(-50%);
      z-index: 10;
    }
    .sec2-tl-now-line {
      position: absolute;
      left: 50%;
      top: -24px;
      width: 1.5px;
      height: 48px;
      background: linear-gradient(to bottom, transparent, rgba(248,113,113,.8), transparent);
      transform: translateX(-50%);
    }
    .sec2-tl-now-dot {
      width: 10px; height: 10px;
      background: #f87171;
      border-radius: 50%;
      border: 2px solid rgba(248,113,113,.3);
      transform: translateX(-50%);
      animation: tlNowPulse 2s ease-in-out infinite;
    }

    /* Evento */
    .sec2-tl-ev {
      position: absolute;
      top: 50%;
      transform: translateX(-50%) translateY(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      cursor: pointer;
      z-index: 5;
    }
    .sec2-tl-ev-dot {
      width: 12px; height: 12px;
      border-radius: 50%;
      border: 2px solid rgba(0,0,0,.3);
      flex-shrink: 0;
      transition: transform .2s;
    }
    .sec2-tl-ev:active .sec2-tl-ev-dot { transform: scale(1.3); }
    .sec2-tl-ev-label {
      position: absolute;
      top: 16px;
      font-size: 9px;
      font-weight: 700;
      white-space: nowrap;
      max-width: 80px;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: center;
    }
    .sec2-tl-ev-hora {
      position: absolute;
      bottom: 16px;
      font-size: 8px;
      color: rgba(255,255,255,.3);
      white-space: nowrap;
    }

    /* Cards abaixo da track */
    .sec2-tl-cards {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 24px;
    }
    .sec2-tl-card {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(255,255,255,.03);
      border: 1px solid rgba(255,255,255,.06);
      border-left: 3px solid;
      border-radius: 0 10px 10px 0;
      padding: 9px 12px;
      transition: background .15s;
      cursor: pointer;
    }
    .sec2-tl-card:active { background: rgba(255,255,255,.06); }
    .sec2-tl-card-hora {
      font-size: 13px;
      font-weight: 900;
      min-width: 40px;
      font-variant-numeric: tabular-nums;
    }
    .sec2-tl-card-body { flex: 1; min-width: 0; }
    .sec2-tl-card-label {
      font-size: 13px;
      font-weight: 700;
      color: var(--t1);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sec2-tl-card-sub {
      font-size: 11px;
      color: var(--t4);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sec2-tl-card-done {
      font-size: 14px;
      color: var(--t4);
      flex-shrink: 0;
    }
  `;
  document.head.appendChild(s);
}

// Chamar _injectTimelineStyles() dentro de _injectSec2Styles() ou no init


// ── Visual limpo da Secretária: tudo mais compacto, uma coluna de leitura ──
function _injectSecClean() {
  if (document.getElementById('secCleanCss')) return;
  var st = document.createElement('style'); st.id = 'secCleanCss';
  st.textContent = [
  '#secBody{padding:10px 12px 20px;}',
  '#secBody .sec2-hero{padding:12px 14px;margin:0 0 10px;border-radius:14px;}',
  '#secBody .sec2-hero-inner{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
  '#secBody .sec2-saud{font-size:.62rem;letter-spacing:1.5px;}',
  '#secBody .sec2-nome{font-size:1.25rem;line-height:1.1;}',
  '#secBody .sec2-alert-badge,#secBody .sec2-ok-badge{font-size:.62rem;padding:5px 10px;margin:0;}',
  '#secBody .sec2-chips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 10px;}',
  '#secBody .sec2-chip{padding:8px 4px;text-align:center;border-radius:12px;min-width:0;}',
  '#secBody .sec2-chip-icon{font-size:.85rem;}',
  '#secBody .sec2-chip-val{font-size:.95rem;line-height:1.2;}',
  '#secBody .sec2-chip-lbl{font-size:.48rem;letter-spacing:.3px;text-transform:uppercase;}',
  '#secBody .sec2-qa-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px;}',
  '#secBody .sec2-qa{font-family:inherit;font-size:.68rem;font-weight:700;color:var(--gold2);background:rgba(201,168,76,.08);border:1px solid rgba(201,168,76,.28);border-radius:12px;padding:10px 6px;cursor:pointer;}',
  '#secBody .sec2-qa:active{background:rgba(201,168,76,.2);}',
  '#secBody .sec2-section-header{font-size:.6rem;letter-spacing:1.5px;margin:14px 0 6px;}',
  '#secBody .sec2-task-list{gap:6px;}',
  '#secBody .sec2-task{padding:9px 10px;}',
  '#secBody .sec2-task-title{font-size:.74rem;}',
  '#secBody .sec2-task-sub{font-size:.6rem;}',
  '#secBody .sec2-task-btn{font-size:.58rem;padding:5px 8px;}',
  '#secBody .sec2-ai-container{margin:14px 0;}',
  '#secBody .sec2-atalhos{margin:0 0 10px;padding:10px;border:1px solid rgba(201,168,76,.22);border-radius:14px;background:rgba(201,168,76,.05);}',
  '#secBody .sec2-atalhos-t{font-size:.62rem;letter-spacing:1px;color:var(--gold2);font-weight:700;margin-bottom:7px;text-transform:uppercase;}',
  '#secBody .sec2-atalhos-r{display:flex;gap:6px;flex-wrap:wrap;}',
  '#secBody .sec2-atalhos-r button{flex:1 1 auto;font-family:inherit;font-size:.66rem;font-weight:600;color:var(--tx);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:8px 10px;cursor:pointer;white-space:nowrap;}',
  '#secBody .sec2-atalhos-r button:active{background:rgba(201,168,76,.25);}',
  '#secBody .sec2-tab-btn{font-size:.66rem;padding:8px 4px;}'
  ].join('\n');
  document.head.appendChild(st);
}


// Abre o Chat IA com o texto pronto (envia na hora só se enviar=true)
function secAtalhoChat(texto, enviar) {
  secSwitchTab('chat');
  setTimeout(function() {
    var inp = document.getElementById('chatInput');
    if (!inp) return;
    inp.value = texto;
    if (typeof chatInputResize === 'function') chatInputResize(inp);
    if (enviar && typeof chatSend === 'function') { chatSend(); return; }
    inp.focus();
    try { inp.setSelectionRange(texto.length, texto.length); } catch (e) {}
  }, 450);
}

// Lista de "Ação imediata": mostra 4 e esconde o resto atrás de "Ver mais"
function _secColapsaTarefas() {
  var lista = document.querySelector('#secBody .sec2-task-list');
  if (!lista || lista.dataset.col) return;
  var itens = lista.querySelectorAll('.sec2-task');
  if (itens.length <= 4) return;
  lista.dataset.col = '1';
  for (var i = 4; i < itens.length; i++) itens[i].style.display = 'none';
  var b = document.createElement('button');
  b.className = 'sec2-qa'; b.style.cssText = 'width:100%;margin-top:6px;';
  b.textContent = 'Ver mais ' + (itens.length - 4) + ' ▾';
  b.onclick = function() {
    var aberto = b.dataset.o === '1';
    for (var j = 4; j < itens.length; j++) itens[j].style.display = aberto ? 'none' : '';
    b.dataset.o = aberto ? '' : '1';
    b.textContent = aberto ? 'Ver mais ' + (itens.length - 4) + ' ▾' : 'Ver menos ▴';
  };
  lista.appendChild(b);
}


// Follow-up: abre o WhatsApp do cliente com a mensagem pronta
function _fuTemTel(g) { return g.some(function(x) { return String(x.tel || '').replace(/\D/g, '').length >= 10; }); }
function _fuAcao(g) {
  var q = g.filter(function(x) { return String(x.tel || '').replace(/\D/g, '').length >= 10; })[0];
  if (!q) return 'onclick="go(7)"';
  var n = String(q.tel).replace(/\D/g, ''); if (n.length <= 11) n = '55' + n;
  var nome = String(q.cli || '').trim().split(' ')[0];
  var msg = 'Olá, ' + nome + '! Tudo bem? Aqui é da HR Mármores e Granitos. Passando para saber se você conseguiu avaliar o orçamento que enviamos. Qualquer dúvida estou à disposição!';
  return 'onclick="window.open(\'https://wa.me/' + n + '?text=' + encodeURIComponent(msg) + '\',\'_blank\')"';
}


// ── Radar do dia (tela inicial): o que precisa de atenção, num relance ──
// Destino de cada card do Radar (abre o app a partir da home)
window._rdGo = function(k) {
  var dest = { atr: 3, ini: 3, vis: 3, cx: 4, bol: 4, rec: 4, fu: 11 };
  if (typeof openApp === 'function') openApp(dest[k]);
  if (k === 'bol') setTimeout(function() { if (typeof finTab === 'function') finTab('boletos'); }, 300);
};
function homeRadar() {
  var el = document.getElementById('homeRadar'); if (!el) return;
  try {
    var hoje = td(), em3 = addD(hoje, 3);
    var atras = (DB.j || []).filter(function(j) { return !j.done && j.end && dDiff(j.end) < 0; }).length;
    var bol = (DB.b || []).filter(function(x) { return x.tipo === 'pagar' && (x.status === 'vencido' || (x.status === 'pendente' && x.venc && x.venc <= em3)); }).length;
    var rec = (DB.t || []).filter(function(t) { return t.type === 'pend' && t.date && t.date < hoje; }).length;
    var vis = (typeof _getV === 'function' ? _getV() : []).filter(function(v) { return v.status === 'agendada' && v.date === hoje; }).length;
    var ini = _secInicioHoje().length;
    var fu = (typeof _secFollowUps === 'function' ? _secFollowUps(hoje) : []).length;
    var itens = [];
    function card(cls, ic, n, lbl, k) {
      return '<button type="button" class="rd-card ' + cls + '" onclick="_rdGo(\'' + k + '\')">'
        + '<span class="rd-ic">' + ic + '</span><span class="rd-tx"><b>' + n + '</b><small>' + lbl + '</small></span></button>';
    }
    if (atras) itens.push(card('r', '🔴', atras, 'serviço' + (atras > 1 ? 's' : '') + ' atrasado' + (atras > 1 ? 's' : ''), 'atr'));
    var cx = _secPrevCaixa();
    // v-limpeza: só avisa caixa negativo se for nos próximos 10 dias, e em palavras claras
    if (cx.negDia && dDiff(cx.negDia) <= 10) itens.push(card('r', '⚠️', 'dia ' + String(fd(cx.negDia)).slice(0, 5), 'caixa pode ficar negativo', 'cx'));
    if (ini) itens.push(card('g', '🛠️', ini, 'para iniciar hoje', 'ini'));
    if (bol) itens.push(card('y', '🧾', bol, 'boleto' + (bol > 1 ? 's' : '') + ' a pagar', 'bol'));
    if (rec) itens.push(card('y', '⏳', rec, 'cobrança' + (rec > 1 ? 's' : '') + ' vencida' + (rec > 1 ? 's' : ''), 'rec'));
    if (vis) itens.push(card('b', '📐', vis, 'visita' + (vis > 1 ? 's' : '') + ' hoje', 'vis'));
    if (fu) itens.push(card('p', '📞', fu, 'follow-up' + (fu > 1 ? 's' : ''), 'fu'));
    _secAvisoInicio();
    // v-limpeza: sem nada para fazer, o radar some; e só redesenha quando muda (antes redesenhava a cada 5 s e a animação pulava)
    var html = itens.length ? '<div class="radar-t"><span class="radar-dot"></span>RADAR DO DIA<em>toque para abrir</em></div><div class="rd-grid">' + itens.join('') + '</div>' : '';
    if (el._h !== html) { el._h = html; el.innerHTML = html; }
    el.style.display = html ? '' : 'none';
  } catch (e) { el.innerHTML = ''; }
}
(function() {
  function ini() { homeRadar(); setInterval(homeRadar, 5000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else setTimeout(ini, 800);
})();


// Serviços cuja data de início é hoje (e ainda não concluídos)
function _secInicioHoje() {
  var hoje = td();
  return (DB.j || []).filter(function(j) { return !j.done && j.start && j.start === hoje; });
}
// Avisa uma vez por serviço no dia de começar (toast + notificação do celular, se permitida)
function _secAvisoInicio() {
  var lista = _secInicioHoje(); if (!lista.length) return;
  var ja = {}; try { ja = JSON.parse(localStorage.getItem('hr_inicio_avisados') || '{}'); } catch (e) {}
  var novos = lista.filter(function(j) { return !ja[j.id + '|' + j.start]; });
  if (!novos.length) return;
  novos.forEach(function(j) { ja[j.id + '|' + j.start] = 1; });
  try { localStorage.setItem('hr_inicio_avisados', JSON.stringify(ja)); } catch (e) {}
  var j0 = novos[0];
  var txt = (novos.length > 1 ? novos.length + ' serviços para iniciar hoje' : 'Hoje é dia de iniciar: ' + j0.cli) + (novos.length === 1 && j0.end ? ' — entrega ' + fd(j0.end) : '');
  if (typeof toast === 'function') toast('🛠️ ' + txt);
  try {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') new Notification('HR Mármores — iniciar serviço', { body: txt });
      else if (Notification.permission === 'default') Notification.requestPermission();
    }
  } catch (e) {}
}


// ── Auxiliares: telefone, WhatsApp, margem e previsão de caixa ──
function _telCliente(nome) {
  var n = String(nome || '').trim().toLowerCase(); if (!n) return '';
  var q = (DB.q || []).find(function(x) { return x.cli && String(x.cli).trim().toLowerCase() === n && String(x.tel || '').replace(/\D/g, '').length >= 10; });
  return q ? String(q.tel).replace(/\D/g, '') : '';
}
function _waAcao(tel, msg) {
  var n = tel; if (n.length <= 11) n = '55' + n;
  return 'onclick="window.open(\'https://wa.me/' + n + '?text=' + encodeURIComponent(msg) + '\',\'_blank\')"';
}
// Margem estimada: valor do serviço − custo da pedra − despesas vinculadas ao serviço (t.jId)
function _secMargemJob(j) {
  if (!j || !j.value) return null;
  var custo = (j.custoPedraEpoca || 0) + (DB.t || []).filter(function(t) { return t.type === 'out' && t.jId === j.id; }).reduce(function(a, t) { return a + (t.value || 0); }, 0);
  if (!custo) return null;
  return { custo: custo, lucro: j.value - custo, pct: (j.value - custo) / j.value * 100 };
}
// Previsão de caixa dos próximos 30 dias (saldo + a receber − boletos a pagar − custos fixos)
function _secPrevCaixa() {
  var hoje = td(), fim = addD(hoje, 30), T = DB.t || [];
  var saldo = T.reduce(function(a, t) { return a + (t.type === 'in' ? (t.value || 0) : t.type === 'out' ? -(t.value || 0) : 0); }, 0);
  var ev = {};
  function add(d, v) { if (!d) return; if (d < hoje) d = hoje; if (d > fim) return; ev[d] = (ev[d] || 0) + v; }
  T.forEach(function(t) { if (t.type === 'pend' && t.date && t.date >= hoje) add(t.date, t.value || 0); });
  (DB.b || []).forEach(function(b) {
    if (b.status === 'pago') return;
    if (b.tipo === 'receber' && b.venc && b.venc >= hoje) add(b.venc, b.valor || 0);
    if (b.tipo === 'pagar') add(b.venc, -(b.valor || 0));
  });
  var fixos = ((typeof CFG !== 'undefined' && CFG.fixos) || []).reduce(function(a, f) { return a + (f.v || 0); }, 0);
  add(addD(hoje, 15), -fixos);
  var cur = saldo, min = saldo, minDia = hoje, negDia = null;
  for (var i = 0; i <= 30; i++) {
    var d = addD(hoje, i); cur += (ev[d] || 0);
    if (cur < min) { min = cur; minDia = d; }
    if (cur < 0 && !negDia) negDia = d;
  }
  return { saldo: saldo, final: cur, min: min, minDia: minDia, negDia: negDia };
}
function _secCaixaCard() {
  var c = _secPrevCaixa();
  var cor = c.negDia ? '#f87171' : '#3ddc84';
  return '<div class="sec-cx" style="border-color:' + cor + '55"><div class="sec-cx-t">📈 Caixa nos próximos 30 dias</div>'
    + '<div class="sec-cx-v" style="color:' + cor + '">R$ ' + fm(c.final) + '</div>'
    + '<div class="sec-cx-s">' + (c.negDia ? '⚠️ Fica negativo em ' + fd(c.negDia) + ' (pior ponto R$ ' + fm(c.min) + ')' : '✅ Sem risco de faltar dinheiro · pior ponto R$ ' + fm(c.min))
    + '</div><div class="sec-cx-n">Estimativa: saldo + a receber − boletos a pagar − custos fixos (sem contar a equipe)</div></div>';
}


// Copia texto pra área de transferência (usado no painel do bot)
function _botCopiar(txt) {
  function ok() { if (typeof toast === 'function') toast('✓ Copiado!'); }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(ok, function(){ _botCopiarFallback(txt, ok); });
      return;
    }
  } catch (e) {}
  _botCopiarFallback(txt, ok);
}
function _botCopiarFallback(txt, ok) {
  var ta = document.createElement('textarea');
  ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); ok(); } catch (e) {}
  document.body.removeChild(ta);
}
window._botCopiar = _botCopiar;

// ═══════════════════════════════════════════════════════════════════════
// SNAPSHOT PARA O BOT (cópia compacta dos dados que a IA do WhatsApp lê)
// Só campos da lista permitida. NUNCA entram: fotos/base64, logos, PDFs,
// logs, chave/URL do bot, CPF/RG/documentos, custos internos.
// ═══════════════════════════════════════════════════════════════════════
var _SNAP_ALVO_CHARS = 100000;   // alvo; o Worker corta a IA em 120.000
var _SNAP_META_KEY   = 'hr_bot_snap_meta'; // {hash, ok} — fora do hr_bot_cfg

function _snapMeta() {
  try { return JSON.parse(localStorage.getItem(_SNAP_META_KEY) || '{}'); } catch (e) { return {}; }
}
function _snapSalvaMeta(obj) {
  try { localStorage.setItem(_SNAP_META_KEY, JSON.stringify(Object.assign(_snapMeta(), obj))); } catch (e) {}
}
function _snapP2(n) { return (n < 10 ? '0' : '') + n; }

// Qualquer formato de data → AAAA-MM-DD ('' se não der pra entender)
function _snapData(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number' && isFinite(v)) {
    var dn = new Date(v);
    return isNaN(dn) ? '' : dn.getFullYear() + '-' + _snapP2(dn.getMonth() + 1) + '-' + _snapP2(dn.getDate());
  }
  var s = String(v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + '-' + _snapP2(+m[2]) + '-' + _snapP2(+m[1]);
  return '';
}
function _snapNum(v) {
  var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.'));
  return isFinite(n) ? Math.round(n * 100) / 100 : 0;
}
function _snapTxt(v, max) {
  if (v == null) return '';
  var s = String(v).replace(/\s+/g, ' ').trim();
  // descarta qualquer coisa que pareça imagem/base64
  if (/^data:|base64,/i.test(s) || s.length > 4000 && /^[A-Za-z0-9+\/=]+$/.test(s.slice(0, 200))) return '';
  return s.length > (max || 120) ? s.slice(0, max || 120) : s;
}
function _snapMes(dataISO) { return dataISO ? dataISO.slice(0, 7) : ''; }

// Monta o objeto compacto. `meses` = janela de detalhe (padrão 12).
function _snapConstruir(meses) {
  var hoje = new Date();
  var lim = new Date(hoje.getFullYear(), hoje.getMonth() - meses, hoje.getDate());
  var limISO = lim.getFullYear() + '-' + _snapP2(lim.getMonth() + 1) + '-' + _snapP2(lim.getDate());
  var hojeISO = hoje.getFullYear() + '-' + _snapP2(hoje.getMonth() + 1) + '-' + _snapP2(hoje.getDate());
  var dentro = function (d) { return !!d && d >= limISO; };

  var listaQ = (typeof DB !== 'undefined' && DB.q) || [];
  var listaJ = (typeof DB !== 'undefined' && DB.j) || [];
  var listaT = (typeof DB !== 'undefined' && DB.t) || [];
  var listaB = (typeof DB !== 'undefined' && DB.b) || [];
  var listaC = (typeof DB !== 'undefined' && DB.c) || [];

  var qPorId = {};
  listaQ.forEach(function (q) { if (q && q.id != null) qPorId[String(q.id)] = q; });

  // ── Agenda: tudo que ainda não foi entregue + o que começou na janela
  var agenda = [];
  listaJ.forEach(function (j) {
    if (!j) return;
    var ini = _snapData(j.start);
    var aberto = j.stage !== 'entregue' && !j.done;
    if (!aberto && !dentro(ini)) return;
    agenda.push({
      cliente: _snapTxt(j.cli, 60), servico: _snapTxt(j.desc, 90),
      inicio: ini, entrega: _snapData(j.end),
      valor: _snapNum(j.value), pago: _snapNum(j.pago),
      etapa: _snapTxt(j.stage, 20), concluido: !!j.done,
      instala: j.instala ? true : false, // o bot só faz a pesquisa de pós-instalação para serviços que têm instalação
      urgente: j.urgente ? true : undefined,
      rapida: (typeof _jobForaFila === 'function' && _jobForaFila(j)) ? true : undefined, // soleira e peitoril saem fora da fila: não contam como 'passou na frente'
      encaixe: (function () { try { return j.qId && !j.done && window.hrAgPro && hrAgPro.encaixe(j) ? true : undefined; } catch (e) { return undefined; } })(),
      espera: (j.matChega && !j.matOk && j.matChega > td()) ? 'pedra' : (j.clienteAte && j.clienteAte > td()) ? 'cliente' : undefined, // por que ainda não começou (a Helena usa na ordem da fila)
      // dia em que o serviço foi fechado (o id nasce no fechamento da venda); o bot usa no fechamento das 17h
      fechadoEm: ((j.qId || j.qid) && Number(j.id) > 1577836800000) ? (_snapData(Number(j.id)) || undefined) : undefined
    });
  });
  agenda.sort(function (a, b) { return (a.inicio || '9') < (b.inicio || '9') ? -1 : 1; });

  // ── Finanças: lançamentos na janela + totais de TODOS os meses
  var lanc = [], totMes = {};
  listaT.forEach(function (t) {
    if (!t) return;
    var d = _snapData(t.date), v = _snapNum(t.value), ent = t.type === 'in';
    var mes = _snapMes(d);
    if (mes) {
      if (!totMes[mes]) totMes[mes] = { entradas: 0, saidas: 0 };
      totMes[mes][ent ? 'entradas' : 'saidas'] = _snapNum(totMes[mes][ent ? 'entradas' : 'saidas'] + v);
    }
    if (dentro(d)) {
      var l = { tipo: ent ? 'entrada' : 'saida', valor: v, descricao: _snapTxt(t.desc, 80), data: d };
      if (t.isProLabore) l.categoria = 'pro-labore';
      lanc.push(l);
    }
  });
  lanc.sort(function (a, b) { return a.data < b.data ? 1 : -1; });

  // ── Boletos: tudo que não está pago/cancelado + os da janela
  var boletos = [];
  listaB.forEach(function (b) {
    if (!b) return;
    var venc = _snapData(b.venc);
    var aberto = b.status !== 'pago' && b.status !== 'cancelado';
    if (!aberto && !dentro(venc)) return;
    var o = { id: b.id != null ? String(b.id).slice(0, 30) : undefined, descricao: _snapTxt(b.desc, 70), valor: _snapNum(b.valor), vencimento: venc, status: _snapTxt(b.status, 15), tipo: b.tipo === 'receber' ? 'receber' : 'pagar' };
    if (b.cli) o.fornecedor = _snapTxt(b.cli, 50);
    if (b.cat) o.categoria = _snapTxt(b.cat, 25);
    if (b.parc) o.parcela = _snapTxt(b.parc, 10);
    if (aberto && o.tipo === 'pagar') { var _ld = String(b.linhaDig || '').replace(/\D/g, ''); if (_ld.length >= 44) o.linha = _ld.slice(0, 48); if (b.pix && String(b.pix).length > 20) o.pix = String(b.pix).trim().slice(0, 500); } // v417: Helena manda o código para pagar
    boletos.push(o);
  });
  boletos.sort(function (a, b) { return (a.vencimento || '9') < (b.vencimento || '9') ? -1 : 1; });

  // ── Orçamentos: detalhe na janela; antigos só totais por mês
  var orc = [], orcAntigos = {};
  listaQ.forEach(function (q) {
    if (!q) return;
    var d = _snapData(q.date || q.createdAt);
    if (dentro(d)) {
      var o = {
        cliente: _snapTxt(q.cli, 60), projeto: _snapTxt(q.tipo, 70), material: _snapTxt(q.mat, 50),
        m2: _snapNum(q.m2), valor: _snapNum(q.vista), entrada: _snapNum(q.ent),
        status: _snapTxt(q.status, 15), data: d,
        id: q.id != null ? String(q.id).slice(0, 30) : undefined, tel: _snapTxt(q.tel || '', 20) || undefined // o bot retoma orçamento parado (3, 7 e 15 dias)
      };
      var dias = +(q.validade || (typeof CFG !== 'undefined' && CFG && CFG.emp && CFG.emp.diasValidade) || 7);
      if (d && dias > 0) {
        var dv = new Date(d + 'T12:00:00'); dv.setDate(dv.getDate() + dias);
        o.validoAte = dv.getFullYear() + '-' + _snapP2(dv.getMonth() + 1) + '-' + _snapP2(dv.getDate());
      }
      orc.push(o);
    } else {
      var mes = _snapMes(d) || 'sem-data';
      if (!orcAntigos[mes]) orcAntigos[mes] = { qtd: 0, valor: 0 };
      orcAntigos[mes].qtd++; orcAntigos[mes].valor = _snapNum(orcAntigos[mes].valor + _snapNum(q.vista));
    }
  });
  orc.sort(function (a, b) { return a.data < b.data ? 1 : -1; });

  // ── Contratos: cliente e valor vêm do orçamento ligado (qid)
  var contratos = [];
  listaC.forEach(function (c) {
    if (!c) return;
    var q = qPorId[String(c.qid)] || {};
    contratos.push({
      cliente: _snapTxt(q.cli, 60), valor: _snapNum(q.vista),
      situacao: _snapTxt(c.status, 20), geradoEm: _snapData(c.dtGerado)
    });
  });

  // ── Clientes
  var clientes = [];
  try {
    ((typeof CLDB !== 'undefined' && CLDB.get && CLDB.get()) || []).forEach(function (c) {
      if (c && c.nome) clientes.push({ nome: _snapTxt(c.nome, 60), tel: _snapTxt(c.tel, 20), cidade: _snapTxt(c.cidade, 40) });
    });
  } catch (e) {}

  // ── Catálogo (sem foto, sem custo)
  var catalogo = [];
  if (typeof CFG !== 'undefined' && CFG) {
    (CFG.stones || []).forEach(function (s) {
      if (s && s.nm) catalogo.push({ nome: _snapTxt(s.nm, 50), tipo: _snapTxt(s.cat || 'Pedra', 30), preco: _snapNum(s.pr), unidade: 'm²' });
    });
    (CFG.coz || []).forEach(function (s) {
      if (s && s.nm) catalogo.push({ nome: _snapTxt(s.nm + (s.brand ? ' ' + s.brand : ''), 60), tipo: 'Cuba de cozinha', preco: _snapNum(s.pr), unidade: 'un' });
    });
    (CFG.lav || []).forEach(function (s) {
      if (s && s.nm) catalogo.push({ nome: _snapTxt(s.nm + (s.brand ? ' ' + s.brand : ''), 60), tipo: 'Cuba de banheiro' + (s.tipo ? ' (' + s.tipo + ')' : ''), preco: _snapNum(s.pr), unidade: 'un' });
    });
  }

  // ── Pró-labore: o mesmo cálculo da tela Finanças → Pró-labore (o bot responde "quanto posso retirar?")
  var proLabore = null;
  try {
    if (typeof _plCalc === 'function') {
      var pc = _plCalc();
      proLabore = {
        mes: pc.mes,
        sugeridoMes: _snapNum(pc.sugerido),
        jaRetiradoMes: _snapNum(pc.retiradoMes),
        restanteSugerido: _snapNum(Math.max(0, pc.sugerido - pc.retiradoMes)),
        jaRetiradoAno: _snapNum(pc.retiradoAno),
        totalMerecido: _snapNum(pc.totalMerecido),
        dividaMesesAnteriores: _snapNum(pc.devidoAnterior),
        tetoSegurancaCaixa: _snapNum(pc.tetoSeguranca),
        pctSeguranca: _snapNum(pc.pctSeguranca),
        faixaSeguranca: _snapTxt(pc.faixaSeguranca, 40),
        lucroLivreAposReserva: _snapNum(pc.lucroLivre),
        lucroLiquidoMes: _snapNum(pc.lucroLiquidoMes),
        recebidoMes: _snapNum(pc.recMes),
        saldoCaixa: _snapNum(pc.saldoCaixa),
        minimoNaoCabe: !!pc.minimoNaoCabe
      };
    }
  } catch (e) { console.warn('[snapshot] pró-labore:', e); }

  // ── Resumo financeiro do mês: os MESMOS números da tela Finanças → Pró-labore ("Lucro real do mês")
  var resumoFinanceiro = null;
  try {
    if (typeof _plLucroNoPeriodo === 'function' && typeof td === 'function') {
      var hojeF = td(), mesF = hojeF.slice(0, 7);
      var _ult = function (m) { return new Date(parseInt(m.slice(0, 4), 10), parseInt(m.slice(5, 7), 10), 0).getDate(); };
      var _pad = function (n) { return String(n).padStart(2, '0'); };
      var _bloco = function (m) {
        var di = m + '-01', df = m + '-' + _pad(_ult(m));
        var l = _plLucroNoPeriodo(di, df);
        var cats = [];
        try {
          var pc = _plDespesasPorCategoriaNoPeriodo(di, df), lb = (typeof PL_CAT_LABEL !== 'undefined' ? PL_CAT_LABEL : {});
          Object.keys(pc).forEach(function (k) { if (pc[k] > 0) cats.push({ categoria: _snapTxt(lb[k] || k || 'Outros', 30), valor: _snapNum(pc[k]) }); });
          cats.sort(function (a, b) { return b.valor - a.valor; });
        } catch (e) {}
        var ret = 0; try { ret = _plRetiradoNoPeriodo(di, df); } catch (e) {}
        return {
          mes: m, recebido: _snapNum(l.recebido), custoMaterial: _snapNum(l.custoMaterial), lucroBruto: _snapNum(l.lucroBruto),
          despesasReais: _snapNum(l.despesasReais), despesasPorCategoria: cats.slice(0, 6), custosRecorrentes: _snapNum(l.recorrentes),
          impostos: _snapNum(l.imposto), lucroLiquido: _snapNum(l.lucroLiquido), retirado: _snapNum(ret)
        };
      };
      var dPrev = new Date(parseInt(mesF.slice(0, 4), 10), parseInt(mesF.slice(5, 7), 10) - 2, 1);
      var mesPrev = dPrev.getFullYear() + '-' + _pad(dPrev.getMonth() + 1);
      var saldoF = 0;
      try { saldoF = finSaldoCaixa(); } catch (e) {} // o mesmo saldo da tela Finanças
      resumoFinanceiro = { mesAtual: _bloco(mesF), mesAnterior: _bloco(mesPrev), saldoCaixa: _snapNum(saldoF) };
      try { var an = hrFinAnos.calcular(); // ano passado e este ano, separados
        resumoFinanceiro.porAno = { ano: an.ano, servicosDoAnoPassado: { recebidoNesteAno: _snapNum(an.velho.rec), faltaReceber: _snapNum(an.velho.falta) }, servicosDesteAno: { vendido: _snapNum(an.novo.vendido), recebido: _snapNum(an.novo.rec), faltaReceber: _snapNum(an.novo.falta), margem: _snapNum(an.margem), margemPct: an.pct }, entradasSemServico: _snapNum(an.semTotal), gastosDoAno: _snapNum(an.gastos), resultadoDoAno: _snapNum(an.resultado), projecao: an.meses.map(function (m) { return { mes: m.k, entra: _snapNum(m.entra), sai: _snapNum(m.sai), caixaNoFim: _snapNum(m.fim) }; }) };
      } catch (e) {}
    }
  } catch (e) { console.warn('[snapshot] resumo financeiro:', e); }

  // ── Funcionários (só o que o bot precisa para achar "o João" e pagar): id, nome, função, ativo, sócio
  var funcionariosSnap = [];
  try {
    if (typeof HR_FUNC !== 'undefined' && HR_FUNC.getFuncionarios) {
      var fs = HR_FUNC.getFuncionarios() || {};
      Object.keys(fs).forEach(function (k) {
        var f = fs[k]; if (!f || !f.nome) return;
        funcionariosSnap.push({ id: String(f.id || k), nome: _snapTxt(f.nome, 60), funcao: _snapTxt(f.funcao || f.cargo || '', 40), ativo: f.ativo === false ? false : true, socio: !!f.socio });
      });
    }
  } catch (e) { console.warn('[snapshot] funcionários:', e); }

  // Ordem importa: o Worker corta no fim. O mais importante vem primeiro.
  return {
    geradoEm: hoje.toISOString(),
    hoje: hojeISO,
    proLabore: proLabore,
    resumoFinanceiro: resumoFinanceiro,
    // saldo que o dono conferiu no banco e na carteira, andando com o que foi lançado depois: vale mais que a estimativa do Mercado Pago
    caixaAcertado: (CFG && CFG.caixaInicio) ? { em: +CFG.caixaInicio.em || 0, atual: _snapNum(finSaldoCaixa()) } : null,
    custosFixos: (function () { // contas de todo mês (Config + Saúde financeira), sem repetir nome: a Helena reserva esse dinheiro antes de dizer "pode gastar"
      try {
        var vis = {}, l = [], sf = (CFG.saudeFinanceira && CFG.saudeFinanceira.custosRecorrentes) || {};
        (CFG.fixos || []).concat(sf.fixosMensais || []).forEach(function (f) {
          var n = String((f && f.n) || '').trim(), k = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/)[0];
          if (!k || !(f.v > 0) || vis[k] || /funcion|salari|folha|deprecia|estimad|pro.?labore/i.test(n)) return; vis[k] = 1; l.push({ nome: _snapTxt(n, 40), valor: _snapNum(f.v) });
        });
        return l.slice(0, 30);
      } catch (e) { return undefined; }
    })(),
    funcionarios: funcionariosSnap,
    // Só dia e hora das visitas técnicas ainda agendadas (sem nome nem endereço): o bot usa para oferecer horários livres
    visitasOcupadas: (function () {
      try {
        return _getV().filter(function (v) { return v && v.status === 'agendada' && v.date && v.date >= hojeISO; })
          .map(function (v) { return { data: String(v.date).slice(0, 10), hora: _snapTxt(v.hora || '', 8) }; }).slice(0, 80);
      } catch (e) { return []; }
    })(),
    legenda: {
      datas: 'AAAA-MM-DD; valores em reais (número)',
      orcamentos: 'status: aberto/pendente = aguardando resposta do cliente; aprovado = fechado; perdido = não fechou; vencido = passou da validade. "valor" = preço à vista; "validoAte" = último dia de validade',
      agenda: '"fechadoEm" = dia em que a venda foi fechada. etapa: producao = em produção; pronto = pronto p/ entrega; entregue = entregue. "inicio" = início do serviço, "entrega" = data prevista. "pago" = já recebido do "valor"',
      financas: 'tipo entrada = dinheiro que entrou; saida = gasto. totaisPorMes cobre todos os meses; lancamentos só os últimos ' + meses + ' meses',
      boletos: 'status: pendente = a pagar; vencido = atrasado; pago; cancelado',
      resumoFinanceiro: 'mesmos números de Finanças → Lucro real do mês (regime de caixa): recebido − custo de material = lucro bruto; − despesas reais − custos recorrentes − impostos = lucro líquido. mesAnterior serve para comparar.',
      proLabore: 'sugeridoMes = quanto o app sugere retirar neste mês; restanteSugerido = sugerido menos o que já foi retirado; tetoSegurancaCaixa = limite seguro para o caixa; dividaMesesAnteriores = o que a empresa ainda deve ao sócio',
      estoque: 'chapas em estoque por material: m2Disponivel (pode ficar negativo = faltando); baixo = abaixo do limite de aviso',
      boletosIds: 'boletos[].id serve para a ação marcar_boleto_pago',
      notas: 'anotações do Sr. Hangel em Notas (mais recentes primeiro): medidas, visitas e lembretes',
      compraProgramada: 'Compra Programada HR (cliente paga parcelas antes e recebe o projeto quando atinge a meta %): valor = valor atual do projeto; pago; saldo; pct = % pago; meta = % para liberar a produção; faltaMeta = R$ que falta para a meta; atrasoDias > 0 = parcela vencida; proxima = próxima parcela',
      janelaMeses: meses
    },
    agenda: agenda,
    crono: (function () { try { return window.hrAgPro ? hrAgPro.retrato() : undefined; } catch (e) { return undefined; } })(), // cronograma para a Helena calcular a fila (não vai para a IA)
    financas: { lancamentos: lanc, totaisPorMes: totMes },
    boletos: boletos,
    orcamentos: orc,
    orcamentosAntigosPorMes: orcAntigos,
    contratos: contratos,
    estoque: (function () { // chapas em estoque (m² disponível) — o bot avisa o que está acabando e dá baixa/entrada
      try { var lim = (typeof _estLimiteAviso === 'function') ? _estLimiteAviso() : 5; return (typeof EST !== 'undefined' && Array.isArray(EST.itens) ? EST.itens : []).map(function (it) { return { material: _snapTxt(it.material, 50), acabamento: _snapTxt(it.acabamento || '', 25), m2Disponivel: _snapNum(it.m2Disponivel), m2Total: _snapNum(it.m2Total), custoUltimoM2: _snapNum(it.custoUltimo), ultimaCompra: _snapData(it.ultimaCompra), baixo: (+it.m2Disponivel || 0) <= lim }; }); } catch (e) { return []; }
    })(),
    compraProgramada: (function () { // v91: Compra Programada HR — o bot acompanha parcelas, metas e atrasos
      try {
        var cp = (typeof HRdb !== 'undefined' && HRdb.compraProgramada) || null; if (!cp) return [];
        var rs = (cp.reais || function (c) { return (c || 0) / 100; });
        return cp.listarComResumo().filter(function (r) { return r && r.compra && r.compra.situacao !== 'cancelado'; }).slice(0, 80).map(function (r) {
          var c = r.compra;
          return { id: String(c.id).slice(0, 30), numero: _snapTxt(c.numero, 20), cliente: _snapTxt(c.clienteNome, 60), tel: _snapTxt(c.clienteTel || '', 20) || undefined, projeto: _snapTxt(c.projetoTitulo, 70),
            valor: _snapNum(rs(c.valorAtual)), pago: _snapNum(rs(r.totalPago)), saldo: _snapNum(rs(r.saldo)), pct: Math.round(r.percentual || 0), meta: c.percentualLiberacao || 70,
            faltaMeta: _snapNum(rs(r.faltaParaMeta)), status: _snapTxt(r.statusFinanceiro, 20), producao: _snapTxt(c.producao || '', 20) || undefined, atrasoDias: r.diasAtraso || 0,
            proxima: r.proximaParcela ? { n: r.proximaParcela.indice, data: r.proximaParcela.data, valor: _snapNum(rs(r.proximaParcela.valor)) } : undefined };
        });
      } catch (e) { return []; }
    })(),
    notas: (function () { // anotações de Notas (as 40 mais recentes) — o bot lê e também cria (ação criar_nota)
      try { return (Array.isArray(DB.n) ? DB.n : []).slice().sort(function (a, b) { return (+b.id || 0) - (+a.id || 0); }).slice(0, 40).map(function (n) { return { data: _snapData(+n.id ? new Date(+n.id).toISOString() : ''), cliente: _snapTxt(n.cliente || '', 60), tipo: _snapTxt(n.tipo || '', 12), texto: _snapTxt(n.texto || '', 300) }; }); } catch (e) { return []; }
    })(),
    clientes: clientes,
    catalogo: catalogo,
    precosBot: _snapPrecosBot() // v27: tabela para o bot calcular soleira/peitoril quando o app estiver fechado
  };
}

// v27 — Tabela de preço de soleira e peitoril para o bot (sem foto e sem nada do cliente).
// É a mesma base que o calcular() usa: preço e perda de cada pedra, custo (para a margem) e os preços dos serviços pelo getPr().
// Sem data/hora dentro: se nada mudou, o snapshot não é reenviado.
function _snapPrecosBot() {
  try {
    if (typeof CFG === 'undefined' || !CFG || !Array.isArray(CFG.stones)) return null;
    var svk = ['sol_sem', 'sol1', 'sol2', 'sol_45', 'peit_reto', 'peit_ping', 'peit_col', 'peit_portal', 'peit_sem', 'peit_acb1', 'peit_acb2'];
    var sv = {};
    svk.forEach(function (k) { var v = typeof getPr === 'function' ? getPr(k) : (CFG.sv ? CFG.sv[k] : 0); sv[k] = isFinite(+v) ? +v : 0; });
    var pedras = CFG.stones.filter(function (s) { return s && s.nm; }).map(function (s) {
      var def = (typeof DEF_STONES !== 'undefined') ? DEF_STONES.find(function (x) { return x.id === s.id; }) : null;
      var custo = s.custo || (def ? def.custo : 0) || 0;
      return { nome: String(s.nm), pr: +s.pr || 0, perda: s.perda != null ? +s.perda : 10, custo: custo > 0 ? +custo : (+s.pr || 0) };
    });
    if (!pedras.length) return null;
    return {
      v: 1, pedras: pedras, sv: sv,
      fatorMO: (CFG.sv && CFG.sv.fatorCustoMO != null) ? +CFG.sv.fatorCustoMO : 0.55,
      validadeDias: (CFG.emp && CFG.emp.diasValidade) ? +CFG.emp.diasValidade : 7
    };
  } catch (e) { console.warn('[snapshot] preços do bot:', e); return null; }
}

// Devolve o snapshot; reduz a janela de meses até caber no alvo de tamanho.
function montarSnapshot() {
  var passos = [12, 9, 6, 3, 1], dados = null, len = 0;
  for (var i = 0; i < passos.length; i++) {
    dados = _snapConstruir(passos[i]);
    len = JSON.stringify(dados).length;
    if (len <= _SNAP_ALVO_CHARS) break;
  }
  // Último recurso: ainda grande → tira clientes sem telefone, depois limita
  if (len > _SNAP_ALVO_CHARS) {
    dados.clientes = dados.clientes.filter(function (c) { return c.tel; }).slice(0, 200);
    len = JSON.stringify(dados).length;
  }
  console.log('[snapshot] ' + len + ' caracteres (janela de ' + dados.legenda.janelaMeses + ' meses)' +
    (len > _SNAP_ALVO_CHARS ? ' ⚠ acima do alvo de ' + _SNAP_ALVO_CHARS : ''));
  return dados;
}

// Hash simples (djb2) — ignora geradoEm, que muda a cada montagem
function _snapHash(dados) {
  var c = Object.assign({}, dados); delete c.geradoEm;
  var s = JSON.stringify(c), h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h) + ':' + s.length;
}

var _snapEnviando = false;
// enviarSnapshot(true) ignora o "nada mudou" (usado pelo botão manual).
// Resolve sempre (nunca rejeita) com {ok, enviado, bytes?, motivo?}.
function enviarSnapshot(forcar) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) return Promise.resolve({ ok: false, enviado: false, motivo: 'bot não configurado' });
  if (_snapEnviando) return Promise.resolve({ ok: false, enviado: false, motivo: 'envio em andamento' });
  var dados, hash;
  try {
    dados = montarSnapshot();
    hash = _snapHash(dados);
  } catch (e) {
    console.warn('[snapshot] falha ao montar:', e);
    return Promise.resolve({ ok: false, enviado: false, motivo: 'erro ao montar' });
  }
  if (!forcar && _snapMeta().hash === hash) {
    return Promise.resolve({ ok: true, enviado: false, motivo: 'sem mudanças' });
  }
  _snapEnviando = true;
  return fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/snapshot', {
    method: 'POST', headers: _botHeaders(), body: JSON.stringify({ dados: dados })
  })
    .then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error('HTTP ' + r.status + (d && d.error ? ' — ' + d.error : ''));
        _snapSalvaMeta({ hash: hash, ok: Date.now() });
        console.log('[snapshot] enviado: ' + d.bytes + ' bytes');
        return { ok: true, enviado: true, bytes: d.bytes, meses: dados.legenda.janelaMeses };
      });
    })
    .catch(function (e) {
      console.warn('[snapshot] não enviado:', e && e.message ? e.message : e);
      return { ok: false, enviado: false, motivo: e && e.message ? e.message : 'erro' };
    })
    .then(function (res) { _snapEnviando = false; return res; });
}
window.montarSnapshot = montarSnapshot;
window.enviarSnapshot = enviarSnapshot;

// ─── Fotos das pedras para o bot (cartão da pedra no WhatsApp) ───────────
// O snapshot NÃO leva foto (ficaria enorme). Cada pedra vai separada para
// POST /bot/pedra-foto: foto reduzida (máx. 1280 px, JPEG 0,8, < 300 KB) + tipo,
// acabamento, descrição e preço — os mesmos dados da tela de detalhe da pedra.
// Só reenvia o que mudou: o hash de cada pedra fica em localStorage (hr_pedra_foto_hash).
var _PF_LS = 'hr_pedra_foto_hash';
var _PF_MAX_PX = 1280;
var _PF_MAX_BYTES = 300 * 1024;
var _pfEnviando = false;
var _pfTimer = null;

function _pfLer() { try { return JSON.parse(localStorage.getItem(_PF_LS) || '{}') || {}; } catch (e) { return {}; } }
function _pfGravar(o) { try { localStorage.setItem(_PF_LS, JSON.stringify(o)); } catch (e) {} }
function _pfHash(txt) {
  var s = String(txt == null ? '' : txt), h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h) + ':' + s.length;
}
// A mesma foto que a tela de detalhe mostra primeiro (openStone)
function _pfFotoDaPedra(s) {
  var f = (s.fotos && s.fotos.length) ? s.fotos[0] : (s.photo || '');
  return (typeof f === 'string') ? f : '';
}
// Reduz a foto no canvas. Resolve { foto: 'data:image/jpeg;base64,...' } ou null (sem foto / não deu para ler)
function _pfReduzir(src) {
  return new Promise(function (resolve) {
    if (!src) return resolve(null);
    var img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = function () {
      try {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) return resolve(null);
        var esc = Math.min(1, _PF_MAX_PX / Math.max(w, h)), q = 0.8;
        for (var t = 0; t < 12; t++) {
          var cw = Math.max(1, Math.round(w * esc)), ch = Math.max(1, Math.round(h * esc));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var cx = cv.getContext('2d');
          cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); // PNG com fundo transparente vira branco no JPEG
          cx.drawImage(img, 0, 0, cw, ch);
          var url = cv.toDataURL('image/jpeg', q);
          if (url.length * 0.75 <= _PF_MAX_BYTES) return resolve({ foto: url });
          esc *= 0.85;
          if (t === 5) q = 0.7;
        }
        resolve(null);
      } catch (e) { console.warn('[pedra-foto] canvas:', e && e.message ? e.message : e); resolve(null); }
    };
    img.onerror = function () { resolve(null); };
    img.src = src;
  });
}
function _pfPostar(base, corpo) {
  return fetch(base + '/bot/pedra-foto', { method: 'POST', headers: _botHeaders(), body: JSON.stringify(corpo) })
    .then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.ok) throw new Error('HTTP ' + r.status + (d && d.error ? ' — ' + d.error : ''));
        return d;
      });
    });
}
function _pfEspera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

// enviarFotosPedras(true) ignora os hashes e reenvia todas (use se apagou algo no bot).
// Resolve sempre (nunca rejeita) com { ok, enviadas, motivo? }.
function enviarFotosPedras(forcar) {
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) return Promise.resolve({ ok: false, enviadas: 0, motivo: 'bot não configurado' });
  // As fotos do catálogo ficam no IndexedDB e chegam depois do CFG. Sem esperar, uma pedra com foto
  // pareceria "sem foto" e o bot apagaria a dela. O app-core.js liga esta bandeira quando terminam de carregar.
  if (!window._hrFotosCfgProntas) return Promise.resolve({ ok: false, enviadas: 0, motivo: 'fotos do catálogo ainda carregando' });
  if (_pfEnviando) return Promise.resolve({ ok: false, enviadas: 0, motivo: 'envio em andamento' });
  if (typeof CFG === 'undefined' || !CFG || !CFG.stones || !CFG.stones.length) return Promise.resolve({ ok: true, enviadas: 0 });
  _pfEnviando = true;
  var base = String(cfg.url).replace(/\/+$/, '');
  var estado = _pfLer();
  var anterior = forcar ? {} : estado;
  var pedras = CFG.stones.filter(function (p) { return p && p.id && p.nm; });
  var idx = 0, enviadas = 0, erro = '';

  function proxima() {
    if (idx >= pedras.length) return Promise.resolve();
    var p = pedras[idx++];
    var sid = String(p.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (!sid) return proxima();
    var src = _pfFotoDaPedra(p);
    var desc = _snapTxt(p.desc || (typeof _gerarDescPedra === 'function' ? _gerarDescPedra(p) : ''), 600);
    var corpo = { sid: sid, nome: _snapTxt(p.nm, 50), cat: _snapTxt(p.cat || 'Pedra', 30), acab: _snapTxt(p.fin, 30), desc: desc, preco: _snapNum(p.pr) };
    var hf = src ? _pfHash(src) : '';
    var hm = _pfHash([corpo.nome, corpo.cat, corpo.acab, corpo.desc, corpo.preco].join('|'));
    var ant = anterior[sid] || {};
    var mudouFoto = (ant.hf || '') !== hf, mudouMeta = ant.hm !== hm;
    if (!mudouFoto && !mudouMeta) return proxima();

    var passo = Promise.resolve(null);
    if (mudouFoto && hf) passo = _pfReduzir(src);
    else if (mudouFoto && !hf) corpo.removerFoto = true;
    return passo.then(function (red) {
      var fotoFalhou = false;
      if (mudouFoto && hf) { if (red && red.foto) corpo.foto = red.foto; else fotoFalhou = true; }
      return _pfPostar(base, corpo).then(function () {
        estado[sid] = { hf: fotoFalhou ? (ant.hf || '') : hf, hm: hm }; // foto que não deu para ler é tentada de novo depois
        _pfGravar(estado);
        enviadas++;
        return _pfEspera(1100); // o KV aceita ~1 escrita/s na mesma chave (pf:lista)
      });
    }).then(proxima);
  }

  return proxima().then(function () {
    // pedras que saíram do catálogo deixam de existir no bot (só quando a lista está completa)
    var ids = pedras.map(function (p) { return String(p.id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40); }).filter(Boolean).sort();
    var hIds = _pfHash(ids.join(','));
    if (ids.length >= 3 && (forcar || estado.__ids !== hIds)) {
      return _pfPostar(base, { ids: ids }).then(function () { estado.__ids = hIds; _pfGravar(estado); });
    }
  }).then(function () {
    if (enviadas) console.log('[pedra-foto] ' + enviadas + ' pedra(s) enviada(s) ao bot');
    return { ok: true, enviadas: enviadas };
  }).catch(function (e) {
    erro = e && e.message ? e.message : 'erro';
    console.warn('[pedra-foto] não enviado:', erro);
    return { ok: false, enviadas: enviadas, motivo: erro };
  }).then(function (res) { _pfEnviando = false; return res; });
}
function _pfAgendar() {
  clearTimeout(_pfTimer);
  _pfTimer = setTimeout(function () { enviarFotosPedras(false); }, 20000);
}
window.enviarFotosPedras = enviarFotosPedras;

// ─── Snapshot: linha "Última sincronização" e botão manual ───────────────
function _snapFmtBahia(ts) {
  try {
    var p = {};
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Bahia', day: '2-digit', month: '2-digit',
      year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = x.value; });
    if (p.hour === '24') p.hour = '00';
    return p.day + '/' + p.month + '/' + p.year + ' ' + p.hour + ':' + p.minute;
  } catch (e) { return ''; }
}

function botSnapAtualizarInfo() {
  var el = document.getElementById('botSnapInfo');
  if (!el) return;
  var cfg = _getBotCfg();
  if (!cfg.url || !cfg.key) { el.textContent = 'Última sincronização: configure a URL e a chave do bot.'; return; }
  fetch(String(cfg.url).replace(/\/+$/, '') + '/bot/snapshot', { headers: _botHeaders() })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var el2 = document.getElementById('botSnapInfo');
      if (!el2) return;
      if (d && d.existe && d.ts) {
        var q = d.bytes ? ' · ' + Number(d.bytes).toLocaleString('pt-BR') + ' bytes' : '';
        el2.textContent = 'Última sincronização: ' + _snapFmtBahia(d.ts) + q;
      } else {
        el2.textContent = 'Nunca sincronizado';
      }
    })
    .catch(function (e) {
      console.warn('[snapshot] não consegui consultar o bot:', e);
      var el2 = document.getElementById('botSnapInfo');
      if (el2) el2.textContent = 'Última sincronização: não foi possível consultar o bot agora.';
    });
}

function botSnapSincronizar() {
  var btn = document.getElementById('botSnapBtn');
  var msg = document.getElementById('botSnapMsg');
  function _m(t, cor) { var m = document.getElementById('botSnapMsg'); if (m) { m.textContent = t; m.style.color = cor || ''; } }
  if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
  _m('Sincronizando…', 'rgba(255,255,255,.6)');
  try { enviarFotosPedras(false); } catch (e) {}
  enviarSnapshot(true).then(function (r) {
    if (r && r.ok) {
      _m('✓ Sincronizado — ' + Number(r.bytes || 0).toLocaleString('pt-BR') + ' bytes, últimos ' + (r.meses || 12) + ' meses em detalhe.', '#4ade80');
      if (typeof toast === 'function') toast('✓ Dados enviados ao bot');
    } else {
      var mot = (r && r.motivo) || 'erro desconhecido';
      if (/404/.test(mot)) mot = 'o Worker publicado ainda não tem a rota /bot/snapshot (versão antiga no ar).';
      else if (/401|403/.test(mot)) mot = 'chave do bot recusada pelo Worker.';
      else if (/413/.test(mot)) mot = 'dados grandes demais para o Worker.';
      _m('✗ Não foi possível sincronizar: ' + mot, '#f87171');
    }
    var b2 = document.getElementById('botSnapBtn');
    if (b2) { b2.disabled = false; b2.style.opacity = ''; }
    botSnapAtualizarInfo();
  });
}
window.botSnapSincronizar = botSnapSincronizar;
window.botSnapAtualizarInfo = botSnapAtualizarInfo;

// ─── Snapshot: gatilhos automáticos ──────────────────────────────────────
// 1) ~8 s depois de abrir o app; 2) depois de qualquer DB.sv() (salvar),
// com debounce de 15 s (o KV aceita ~1 escrita/s na mesma chave).
var _snapTimer = null;
function _snapAgendar() {
  clearTimeout(_snapTimer);
  _snapTimer = setTimeout(function () { enviarSnapshot(false); }, 15000);
}
(function () {
  var tentativas = 0;
  function ini() {
    try {
      if (typeof DB === 'undefined' || typeof DB.sv !== 'function') {
        if (++tentativas < 40) setTimeout(ini, 500);
        return;
      }
      if (DB.sv.__hrSnap) return;
      var orig = DB.sv;
      DB.sv = function () {
        try { _snapAgendar(); } catch (e) {}
        return orig.apply(this, arguments);
      };
      DB.sv.__hrSnap = true;
      setTimeout(function () { enviarSnapshot(false); }, 8000);
      setTimeout(function () { enviarFotosPedras(false); }, 25000);
    } catch (e) { console.warn('[snapshot] gatilhos:', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else setTimeout(ini, 1500);
})();

// ─── Snapshot: catálogo e preços (svCFG) também disparam a sincronização ────
// DB.sv() cobre orçamentos, agenda etc., mas editar pedra/preço salva só via svCFG().
(function () {
  var tentativas = 0;
  function ini() {
    try {
      if (typeof svCFG !== 'function') { if (++tentativas < 40) setTimeout(ini, 500); return; }
      if (svCFG.__hrSnap) return;
      var orig = svCFG;
      var nova = function () {
        try { _snapAgendar(); } catch (e) {}
        try { _pfAgendar(); } catch (e) {}
        return orig.apply(this, arguments);
      };
      nova.__hrSnap = true;
      window.svCFG = nova;
    } catch (e) { console.warn('[snapshot] gatilho svCFG:', e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini); else setTimeout(ini, 1500);
})();
