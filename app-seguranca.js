// app-seguranca.js — v540
// 1) Cada aparelho troca a chave mestra do servidor por uma chave só dele (dv1.…). A chave mestra sai do aparelho.
// 2) Aparelho novo conecta com um código de convite de 6 letras que vai só para o WhatsApp do Sr. Hangel.
// 3) Tela "Segurança" (só no aparelho do proprietário): ver aparelhos, renomear, desconectar, religar.
(function () {
  'use strict';
  function cfg() { try { return typeof _getBotCfg === 'function' ? _getBotCfg() : JSON.parse(localStorage.getItem('hr_bot_cfg') || '{}'); } catch (e) { return {}; } }
  function base() { return String(cfg().url || '').replace(/\/+$/, ''); }
  function hdr(chave) { var h = { 'Content-Type': 'application/json' }; var k = chave || cfg().key; if (k) h['x-bot-key'] = k; return h; }
  function post(caminho, corpo, chave) {
    return fetch(base() + caminho, { method: 'POST', headers: hdr(chave), body: JSON.stringify(corpo || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._st = r.status; return j; }); });
  }
  function get(caminho) { return fetch(base() + caminho, { headers: hdr() }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._st = r.status; return j; }); }); }
  function salvarChave(k) { if (typeof _saveBotCfg === 'function') _saveBotCfg({ key: k }); else { var c = cfg(); c.key = k; localStorage.setItem('hr_bot_cfg', JSON.stringify(c)); } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nomeAparelho() { try { return localStorage.getItem('hr_adm') === '1' ? 'Sr. Hangel' : ''; } catch (e) { return ''; } }

  // troca a chave mestra pela chave do aparelho (uma vez; se falhar, tenta na próxima abertura)
  var migrando = false;
  function migrar() {
    var c = cfg(); if (migrando || !c.url || !c.key || /^dv1\./.test(c.key)) return Promise.resolve();
    migrando = true;
    return post('/bot/seg/aparelho', { nome: nomeAparelho() }).then(function (j) {
      if (j && j.token && /^dv1\./.test(j.token)) salvarChave(j.token);
    }).catch(function () {}).then(function () { migrando = false; });
  }
  window.HRSeg = { migrar: migrar };

  // código de convite de 6 letras no campo da chave
  window.hrSegUsarConvite = function (url, codigo) {
    return fetch(String(url).replace(/\/+$/, '') + '/bot/seg/convite/usar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: codigo, nome: nomeAparelho() }) })
      .then(function (r) { return r.json(); });
  };
  window.hrSegPedirConvite = function () {
    post('/bot/seg/convite', {}).then(function (j) { if (typeof toast === 'function') toast(j.ok ? 'Código enviado para o WhatsApp do Sr. Hangel (vale 30 min).' : (j.error || 'Não deu para pedir o código.')); });
  };

  // ── tela Segurança ──
  function quando(t) { if (!t) return '—'; var d = Math.round((Date.now() - t) / 60000); if (d < 2) return 'agora'; if (d < 60) return 'há ' + d + ' min'; if (d < 1440) return 'há ' + Math.round(d / 60) + ' h'; return 'há ' + Math.round(d / 1440) + ' dia' + (d >= 2880 ? 's' : ''); }
  function modal(html) {
    var o = document.getElementById('hrSegMd');
    if (!o) { o = document.createElement('div'); o.id = 'hrSegMd'; o.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;'; o.onclick = function (e) { if (e.target === o) o.remove(); }; document.body.appendChild(o); }
    o.innerHTML = '<div style="background:var(--s2,#1c1c22);border-top:1px solid rgba(201,168,76,.35);border-radius:20px 20px 0 0;width:100%;max-width:520px;max-height:88vh;overflow:auto;padding:18px 16px 30px;color:#eee;font-size:13px;">' + html + '</div>';
    return o;
  }
  function desenhar(j) {
    var h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><b style="font-size:16px;color:var(--gold2,#e2c878);">Segurança</b><button onclick="document.getElementById(\'hrSegMd\').remove()" style="background:none;border:none;color:#aaa;font-size:20px;">×</button></div>';
    h += '<div style="color:#aaa;margin-bottom:12px;line-height:1.45;">Cada aparelho tem a própria chave. Se um celular sumir ou alguém sair da equipe, toque em <b>Desconectar</b>: ele para de acessar na hora.</div>';
    h += '<button onclick="hrSegPedirConvite()" style="width:100%;padding:11px;border-radius:12px;border:1px solid rgba(201,168,76,.5);background:rgba(201,168,76,.12);color:var(--gold2,#e2c878);font-weight:700;margin-bottom:6px;">Conectar aparelho novo (código no WhatsApp)</button>';
    h += '<button onclick="adTrocarSenha&&(document.getElementById(\'hrSegMd\').remove(),adTrocarSenha())" style="width:100%;padding:10px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#ddd;margin-bottom:14px;">Trocar a senha do proprietário</button>';
    if (j.error) { h += '<div style="color:#f87171;">' + esc(j.error) + '</div>'; return modal(h); }
    var l = j.lista || [], at = l.filter(function (x) { return !x.off; }), off = l.filter(function (x) { return x.off; });
    if (!l.length) h += '<div style="color:#aaa;">Os aparelhos aparecem aqui assim que abrirem o app com esta versão.</div>';
    function linha(x) {
      var eu = x.id === j.eu;
      return '<div style="border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 12px;margin-bottom:8px;' + (x.off ? 'opacity:.55;' : '') + '">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;"><div><b>' + esc(x.nome) + '</b>' + (x.dono ? ' <span style="color:var(--gold2,#e2c878);font-size:11px;">(do senhor)</span>' : '') + (eu ? ' <span style="color:#4ade80;font-size:11px;">· este aparelho</span>' : '') + '</div>'
        + (eu ? '' : x.off ? '<button onclick="hrSegAcao(\'' + x.id + '\',\'religar\')" style="padding:6px 10px;border-radius:9px;border:1px solid rgba(74,222,128,.5);background:none;color:#4ade80;font-size:12px;">Religar</button>'
          : '<button onclick="hrSegAcao(\'' + x.id + '\',\'off\')" style="padding:6px 10px;border-radius:9px;border:1px solid rgba(248,113,113,.6);background:none;color:#f87171;font-size:12px;">Desconectar</button>') + '</div>'
        + '<div style="color:#999;font-size:11px;margin-top:3px;">Último uso ' + quando(x.ult) + ' · entrou ' + (x.via === 'convite' ? 'por convite' : 'com a chave') + (x.cidade ? ' · perto de ' + esc(x.cidade) : '') + ' · <a href="#" onclick="hrSegAcao(\'' + x.id + '\',\'nome\');return false;" style="color:#bbb;">renomear</a></div></div>';
    }
    if (at.length) h += '<div style="color:#bbb;font-weight:700;margin:4px 0 6px;">Conectados (' + at.length + ')</div>' + at.map(linha).join('');
    if (off.length) h += '<div style="color:#bbb;font-weight:700;margin:12px 0 6px;">Desconectados</div>' + off.map(linha).join('');
    return modal(h);
  }
  window.hrSegAbrir = function () {
    if (!base()) { if (typeof toast === 'function') toast('Conecte o bot primeiro.'); return; }
    modal('<div style="color:#aaa;">Carregando…</div>');
    migrar().then(function () { return get('/bot/seg/aparelhos'); }).then(desenhar).catch(function () { desenhar({ error: 'Sem internet.' }); });
  };
  window.hrSegAcao = async function (id, acao) {
    var corpo = { id: id };
    if (acao === 'off' && !(await hrPergunta('Desconectar este aparelho? Ele para de acessar o app agora.'))) return;
    if (acao === 'religar') corpo.religar = 1;
    if (acao === 'nome') { var n = (await hrTexto('Nome deste aparelho (ex.: Celular do Gibson):')); if (!n) return; corpo.nome = n; }
    post('/bot/seg/desligar', corpo).then(function (j) { if (j.error && typeof toast === 'function') toast(j.error); window.hrSegAbrir(); });
  };

  function iniciar() { setTimeout(migrar, 4000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
