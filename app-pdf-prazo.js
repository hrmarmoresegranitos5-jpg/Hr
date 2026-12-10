// ══════════════════════════════════════════════════════════════
// PRAZO NO PDF — Intercepta gerarPDF para perguntar os dias
// antes de gerar, calcula a estimativa com base na agenda e
// injeta os dados no template via window._pdfPrazoData.
// ══════════════════════════════════════════════════════════════

(function () {
  // Aguarda o DOM estar pronto para sobrescrever gerarPDF
  var _originalGerarPDF = null;

  // Modo atual: 'agenda' ou 'manual'
  window._pdfModo = 'agenda';

  window.pdfSetModo = function(modo) {
    window._pdfModo = modo;
    var btnAg  = document.getElementById('pdfModoAgenda');
    var btnMan = document.getElementById('pdfModoManual');
    var hint   = document.getElementById('pdfPrazoHint');
    var info   = document.getElementById('pdfPrazoInfo');
    if (!btnAg) return;
    if (modo === 'agenda') {
      btnAg.style.borderColor  = 'var(--gold)';
      btnAg.style.background   = 'rgba(201,168,76,.15)';
      btnAg.style.color        = 'var(--gold)';
      btnMan.style.borderColor = 'var(--bd2)';
      btnMan.style.background  = 'transparent';
      btnMan.style.color       = 'var(--t3)';
      // Atualiza info de agenda
      var last = lastEnd(), hoje = td(), isUrg = (window._urgPct||0)>0;
      if (isUrg) {
        info.innerHTML = '🚨 <strong style="color:#ff9060;">Serviço urgente</strong> — entra na frente da fila.<br>Estimativa conta a partir de <strong>hoje</strong>.';
      } else if (last && last > hoje) {
        info.innerHTML = '📋 Agenda ocupada até <strong>' + fd(last) + '</strong>.<br>A estimativa começa a partir dessa data.';
      } else {
        info.innerHTML = '📋 Agenda livre — estimativa começa hoje.';
      }
      if (hint) hint.textContent = 'A estimativa começa após o último serviço na fila da agenda.';
    } else {
      btnMan.style.borderColor = 'var(--gold)';
      btnMan.style.background  = 'rgba(201,168,76,.15)';
      btnMan.style.color       = 'var(--gold)';
      btnAg.style.borderColor  = 'var(--bd2)';
      btnAg.style.background   = 'transparent';
      btnAg.style.color        = 'var(--t3)';
      if (info) info.innerHTML = '⚡ <strong>Prazo a partir de hoje</strong> — sem considerar a fila da agenda.';
      if (hint) hint.textContent = 'A entrega será contada a partir da data de hoje.';
    }
  };

  function _instalar() {
    _originalGerarPDF = window.gerarPDF;
    window.gerarPDF = function () {
      if (!pendQ) { toast('Calcule um orçamento primeiro'); return; }

      // Se o prazo já foi confirmado, vai direto (chamada interna)
      if (window._pdfPrazoData) {
        window._pdfReusarPrazo = false;
        _originalGerarPDF();
        return;
      }

      // Reabrindo o PDF pelo Histórico: se o orçamento já tem prazo salvo, reaproveita
      // (se já foi aceito e está na agenda, usa as datas reais do serviço) e não pergunta de novo.
      var _reusar = window._pdfReusarPrazo;
      window._pdfReusarPrazo = false;
      var _jobAg = (DB.j || []).find(function (j) { return String(j.qId) === String(pendQ.id); });
      var _venc = (typeof _orcVencido === 'function') && _orcVencido(pendQ);
      // Orçamento vencido e ainda sem agenda: a entrega precisa ser revista (cai na pergunta normal)
      if (_reusar && pendQ.prazoDias > 0 && pendQ.prazoEntrega && (!_venc || _jobAg)) {
        var _hoje = td();
        var _job = _jobAg;
        var _base = (_job && _job.start) || pendQ.prazoInicio || _hoje;
        var _fim  = (_job && _job.end)   || pendQ.prazoEntrega;
        window._pdfPrazoData = {
          dias: pendQ.prazoDias, base: _base, dataEst: _fim,
          lastEnd: (_base > _hoje ? _base : null),
          emProd: (DB.j || []).filter(function (j) { return !j.done; }).length,
          hoje: _hoje, isUrgent: !!pendQ.prazoUrgente, hora: pendQ.prazoHora || ''
        };
        _originalGerarPDF();
        return;
      }

      // Preenche info da agenda no modal
      var last = lastEnd();
      var hoje = td();
      var isUrg = (window._urgPct || 0) > 0;
      var infoEl = document.getElementById('pdfPrazoInfo');
      if (infoEl) {
        if (isUrg) {
          infoEl.innerHTML = '🚨 <strong style="color:#ff9060;">Serviço urgente</strong> — entra na frente da fila.<br>Estimativa conta a partir de <strong>hoje</strong>.';
        } else if (last && last > hoje) {
          infoEl.innerHTML = '📋 Agenda ocupada até <strong>' + fd(last) + '</strong>.<br>A estimativa começa a partir dessa data.';
        } else {
          infoEl.innerHTML = '📋 Agenda livre — a estimativa começa a partir de hoje.';
        }
      }

      document.getElementById('pdfPrazoDias').value = '';
      _extrasPrazo(); // v2: botão "Entrega hoje" + horário
      window._pdfModo = 'agenda';
      showMd('pdfPrazoMd');
      setTimeout(function(){ if(typeof pdfSetModo==='function') pdfSetModo('agenda'); }, 50);
    };
  }

  // Confirmar prazo no modal
  window.pdfConfirmPrazo = function () {
    var _vd = String(document.getElementById('pdfPrazoDias').value || '').trim();
    var dias = parseInt(_vd, 10);
    if (_vd === '' || isNaN(dias) || dias < 0) { toast('Informe os dias de produção (0 = entrega hoje)'); return; }
    var _hEl = document.getElementById('pdfPrazoHora'), hora = _hEl ? String(_hEl.value || '') : '';
    if (dias === 0) window._pdfModo = 'manual'; // entrega hoje: conta de hoje, sem fila

    var hoje = td();
    var last = lastEnd();
    var isUrgent = (window._urgPct || 0) > 0;
    var isModoManual = (window._pdfModo === 'manual');
    // Manual: conta do hoje, ignorando a fila
    // Urgente: também conta do hoje (fura a fila)
    // Agenda: espera o fim da fila
    var base = (isModoManual || isUrgent) ? hoje : ((last && last > hoje) ? last : hoje);
    var dataEst = dias === 0 ? hoje : addD(base, dias);

    var emProd = (DB.j || []).filter(function (j) { return !j.done; }).length;

    window._pdfPrazoData = {
      dias: dias, base: base, dataEst: dataEst,
      lastEnd: last, emProd: emProd, hoje: hoje, isUrgent: isUrgent, hora: hora
    };

    // Guarda o prazo no próprio orçamento — ao ACEITAR no Histórico o app usa isso
    // (início, dias e entrega) em vez de perguntar a entrega de novo.
    try {
      if (pendQ) {
        var _alvos = [pendQ];
        var _noDB = (DB.q || []).find(function (x) { return String(x.id) === String(pendQ.id); });
        if (_noDB && _noDB !== pendQ) _alvos.push(_noDB);
        _alvos.forEach(function (o) {
          o.prazoDias = dias;
          o.prazoInicio = base;
          o.prazoEntrega = dataEst;
          o.prazoModo = isModoManual ? 'manual' : 'agenda';
          o.prazoUrgente = isUrgent;
          o.prazoHora = hora || o.prazoHora || '';
          o.pdfGerado = true;
          o.pdfData = hoje;
        });
        DB.sv();
      }
    } catch (e) { console.error('salvar prazo no orçamento:', e); }

    closeAll();
    setTimeout(function () { _originalGerarPDF(); }, 150);
  };

  // v2 (03/12/2026): "Entrega hoje" (0 dias) e horário de entrega no modal do PDF
  function _extrasPrazo() {
    var inp = document.getElementById('pdfPrazoDias'); if (!inp) return;
    try { inp.setAttribute('min', '0'); } catch (e) {}
    if (document.getElementById('pdfPrazoExtras')) { var h0 = document.getElementById('pdfPrazoHora'); if (h0) h0.value = ''; return; }
    var box = document.createElement('div'); box.id = 'pdfPrazoExtras'; box.style.cssText = 'margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:8px';
    box.innerHTML = '<button type="button" id="pdfHojeBt" style="padding:12px;border-radius:12px;border:1px solid var(--gold);background:rgba(201,168,76,.12);color:var(--gold);font-weight:800">🚚 Entrega hoje</button>'
      + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.72rem;color:var(--t3);font-weight:700;letter-spacing:.04em">HORÁRIO (opcional)<input type="time" id="pdfPrazoHora" style="padding:10px;border-radius:10px;border:1px solid var(--bd2);background:var(--s2,#1a1a1a);color:var(--t1,#fff);font-size:1rem"></label>';
    inp.parentNode.insertBefore(box, inp.nextSibling);
    document.getElementById('pdfHojeBt').addEventListener('click', function () { inp.value = '0'; if (typeof pdfSetModo === 'function') pdfSetModo('manual'); try { document.getElementById('pdfPrazoHora').focus(); } catch (e) {} });
  }

  // Limpa após uso (chamado dentro do template)
  window._pdfClearPrazo = function () {
    delete window._pdfPrazoData;
  };

  // Instala depois que app-core.js já definiu gerarPDF
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _instalar);
  } else {
    _instalar();
  }
})();
