// ═══════════════════════════════════════════════════════════════════════════
// app-fin-ponte.js: FINANÇAS DO APP → HELENA (janeiro/2027)
// A Helena compara o Mercado Pago com o que já está lançado. Para isso ela precisa de uma cópia das finanças do app
// (POST /bot/financas-app, últimos 60 dias). O servidor já esperava essa cópia, mas o app nunca mandava: tudo que era
// lançado à mão ela não via, e o mesmo dinheiro entrava de novo pelo extrato.
// Manda só quando muda (ou a cada 12 h). Um aparelho desatualizado não manda por cima do que está certo.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var DIAS = 60, ult = '', antes = '', em = 0, ini = Date.now(), indo = false;
  function montar() {
    var de = addD(td(), -(DIAS - 1)), ate = td(), L = [], ent = 0, sai = 0, fora = 0;
    (DB.t || []).forEach(function (t) {
      if (!t || (t.type !== 'in' && t.type !== 'out')) return;
      var d = String(t.date || ''), v = Math.round((+t.value || 0) * 100) / 100;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !(v > 0)) { if (!(v < 0)) fora++; return; } // negativo = estorno de extrato
      if (d < de || d > ate) return;
      L.push({ id: String(t.id).slice(0, 40), waId: t.waId || '', tipo: t.type === 'in' ? 'entrada' : 'gasto', valor: v, data: d, descricao: String(t.desc || '').slice(0, 80),
        categoria: t.type === 'out' ? (t.isProLabore ? 'prolabore' : finCatDe(t)) : '', mp: t.mpId ? 1 : undefined });
      if (t.type === 'in') ent += v; else sai += v;
    });
    L.sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : a.id < b.id ? 1 : -1; });
    return { lancamentos: L, conferencia: { qtd: L.length, entradas: Math.round(ent * 100) / 100, saidas: Math.round(sai * 100) / 100, fora: fora } };
  }
  function podeMandar() {
    if (document.hidden || Date.now() - ini < 25000) return false; // dá tempo de receber o que os outros aparelhos mudaram
    if (typeof SYNC === 'undefined' || !localStorage.getItem('hr_sync_code')) return true; // só um aparelho
    return SYNC.on && SYNC.status === 'ativo' && !SYNC._remotoVazio && !SYNC._puxando && navigator.onLine !== false;
  }
  function ver(ja) {
    var c = typeof _getBotCfg === 'function' ? _getBotCfg() : {};
    if (!c.url || !c.key || indo || typeof DB === 'undefined' || !DB.t || (!ja && !podeMandar())) return Promise.resolve(false);
    var p = montar(), h = JSON.stringify(p);
    if (!ja) { if (h === ult && Date.now() - em < 12 * 3600000) return Promise.resolve(false); if (h !== antes) { antes = h; return Promise.resolve(false); } } // espera parar de mexer
    indo = true;
    return fetch(String(c.url).replace(/\/+$/, '') + '/bot/financas-app', { method: 'POST', headers: _botHeaders(), body: h })
      .then(function (r) { return r.json(); })
      .then(function (r) { indo = false; if (r && r.ok) { ult = h; em = Date.now(); return true; } return false; })
      .catch(function () { indo = false; return false; });
  }
  window.hrFinPonte = { montar: montar, enviar: function () { return ver(true); } };
  window.addEventListener('load', function () { setInterval(function () { ver(false); }, 15000); });
})();

// Pix que chega pelo Mercado Pago e já tinha sido lançado à mão (aceite, entrega, boleto, RH): liga os dois em vez de somar de novo.
// Só liga quando um único lançamento serve: mesmo valor, até 1 dia, mesma pessoa (ou ligado a boleto/RH).
function finCasarChegada(l) {
  if (!l || !(l.mpId || l.origem === 'mp' || l.origem === 'mpx' || /mercado ?pago/i.test(l.desc || '')) || /^taxa-/.test(String(l.mpId || ''))) return null;
  var nm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !/^(recebido|sinal|pagamento|entrada|entrega|aceito|final|concluido|cliente|mercado|pago|pix|cartao|credito|debito|transferencia|enviado|para|das|dos|com|cozinha|bancada|banheiro|material|boleto|payment)$/.test(w); }); };
  var v = +l.value || 0, a = nm(l.desc);
  var c = (DB.t || []).filter(function (t) {
    if (!t || t.type !== l.type || t.waId || t.mpId || t._extId || t.mpxH || String(t.mpxNao || '').indexOf(l.date) >= 0 || Math.abs((+t.value || 0) - v) > 0.011) return false;
    if (!(Math.abs(Date.parse(t.date + 'T12:00:00') - Date.parse(l.date + 'T12:00:00')) <= 86400000)) return false;
    if (t.origem === 'dinheiro_mao' || /·\s*Dinheiro\b/i.test(t.desc || '') || t.forma === 'Dinheiro') return false;
    var b = nm(t.desc + ' ' + (t.cli || ''));
    return b.some(function (w) { return a.indexOf(w) >= 0; }) || (!a.length && (t.jId || t._bolId != null || t._rhPagId));
  });
  return c.length === 1 ? c[0] : null;
}
