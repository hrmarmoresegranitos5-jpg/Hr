// ═══════════════════════════════════════════════════════════════════
// PONTO PELO CELULAR (HR Ponto) — tela do dono, dentro do RH
// O funcionário bate o ponto no próprio celular em <bot>/ponto (app instalável).
// Aqui o dono: cadastra a oficina (Wi-Fi + localização), gera o código de ativação de cada um,
// libera obra externa, vê as batidas de hoje (com foto), confirma/recusa as que ficaram aguardando,
// faz ajuste com motivo. Os dias completos entram SOZINHOS em hr_registros (mesmo cálculo da importação).
// Usa o mesmo bot (Configurações → WhatsApp Bot: URL + chave). Carregar DEPOIS de app-secretaria.js.
// ═══════════════════════════════════════════════════════════════════
(function () {
  if (window.HRPonto) return;
  var GOLD = '#C9A84C', T2 = 'rgba(255,255,255,.72)', T3 = 'rgba(255,255,255,.45)', BD = 'rgba(255,255,255,.1)';
  var TIPOS = { entrada: 'Entrada', saida_almoco: 'Saída almoço', volta_almoco: 'Volta almoço', saida: 'Saída', extra: 'Extra' };
  var estado = { cfg: null, link: '', dias: {}, ativos: {}, funcs: [] };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function hoje() { return typeof td === 'function' ? td() : new Date().toISOString().slice(0, 10); }
  function toastP(m) { if (typeof toast === 'function') toast(m); else alert(m); }
  function bot() { try { var c = _getBotCfg(); return c && c.url && c.key ? c : null; } catch (e) { return null; } }
  function api(rota, corpo) {
    var c = bot(); if (!c) return Promise.reject(new Error('Configure o bot primeiro (Secretária → WhatsApp Bot: endereço e chave).'));
    return fetch(String(c.url).replace(/\/+$/, '') + rota, { method: corpo ? 'POST' : 'GET', headers: _botHeaders(), body: corpo ? JSON.stringify(corpo) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error(j.error || ('Erro ' + r.status)); return j; }); });
  }
  function funcsRH() {
    var raw = {}; try { raw = JSON.parse(localStorage.getItem('hr_funcionarios') || '{}'); } catch (e) {}
    var lista = Array.isArray(raw) ? raw : Object.keys(raw).map(function (k) { var f = raw[k]; if (f && f.id == null) f.id = k; return f; });
    return lista.filter(function (f) { return f && f.nome && f.ativo !== false && !f.socio; })
      .map(function (f) { return { id: String(f.id), nome: String(f.nome).trim(), tel: String(f.telefone || f.tel || '').replace(/\D/g, '') }; });
  }

  // ── abrir ──
  function abrir() {
    var old = document.getElementById('hrPontoMd'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'hrPontoMd';
    m.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.85);display:flex;align-items:flex-end;justify-content:center;';
    m.innerHTML = '<div id="hrPontoBox" style="width:100%;max-width:560px;max-height:94vh;overflow:auto;background:#0d0d14;border-top:2px solid ' + GOLD + ';border-radius:18px 18px 0 0;padding:16px 16px 28px;color:#fff;font-family:Outfit,sans-serif;"><div style="text-align:center;color:' + T3 + ';padding:30px 0;">Carregando o ponto…</div></div>';
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
    estado.funcs = funcsRH();
    api('/bot/ponto/config', { funcs: estado.funcs, feriados: feriadosRH() })
      .then(function () { return api('/bot/ponto/config'); })
      .then(function (j) { estado.cfg = j.cfg; estado.link = /^https?:/.test(j.link || '') ? j.link : String(bot().url).replace(/\/+$/, '') + '/ponto'; return api('/bot/ponto/registros?de=' + hoje() + '&ate=' + hoje()); })
      .then(function (j) { estado.dias = j.dias || {}; estado.ativos = j.ativos || {}; estado.push = j.push || {}; estado.rostos = j.rostos || {}; estado.facial = j.facial !== false; desenha(); })
      .catch(function (e) { var bx = document.getElementById('hrPontoBox'); if (!bx) return; bx.innerHTML = '<div style="padding:20px;color:#f87171;">' + esc(e.message) + '</div>' + btnFechar(); });
  }
  function btnFechar() { return '<button onclick="document.getElementById(\'hrPontoMd\').remove()" style="width:100%;margin-top:14px;padding:12px;border-radius:10px;border:1px solid ' + BD + ';background:none;color:' + T2 + ';">Fechar</button>'; }
  var sec = function (t) { return '<div style="font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:' + GOLD + ';margin:18px 0 8px;">' + t + '</div>'; };
  var btn = function (txt, on, cor) { return '<button onclick="' + on + '" style="padding:8px 11px;border-radius:9px;border:1px solid ' + (cor || BD) + ';background:rgba(255,255,255,.04);color:' + (cor || '#fff') + ';font-size:.74rem;font-weight:700;cursor:pointer;font-family:Outfit,sans-serif;white-space:nowrap;">' + txt + '</button>'; };

  function desenha() {
    var c = estado.cfg || {}, h = '';
    h += '<div style="display:flex;align-items:center;gap:10px;"><div style="font-size:1.4rem;">📱</div><div><div style="font-weight:800;color:' + GOLD + ';">Ponto pelo celular</div><div style="font-size:.72rem;color:' + T3 + ';">Link do app dos funcionários: ' + esc(estado.link) + '</div></div></div>';
    // oficina
    var okRede = (c.ips || []).length > 0, okLoc = c.lat != null;
    h += sec('1. A oficina');
    h += '<div style="padding:12px;border:1px solid ' + BD + ';border-radius:12px;font-size:.8rem;line-height:1.6;">'
      + (okRede ? '✅ Wi-Fi da oficina cadastrado (' + c.ips.length + ')' : '⚠️ Wi-Fi da oficina <b>não cadastrado</b>') + '<br>'
      + (okLoc ? '✅ Localização cadastrada · raio ' + (c.raio || 150) + ' m' : '⚠️ Localização <b>não cadastrada</b>') + '<br>'
      + '<span style="color:' + T3 + ';">Faça isto <b>dentro da oficina, conectado no Wi-Fi dela</b>:</span>'
      + '<button onclick="HRPonto.cadastrarOficina()" style="width:100%;margin-top:8px;padding:12px;border-radius:10px;border:none;background:' + GOLD + ';color:#000;font-weight:800;cursor:pointer;font-family:Outfit,sans-serif;">📍 Estou na oficina: cadastrar Wi-Fi e localização</button>'
      + '<div style="display:flex;gap:8px;margin-top:10px;align-items:center;"><span style="flex:1;color:' + T2 + ';">Avisar saída esquecida às</span><input id="hpAviso" type="time" value="' + esc(c.aviso || '18:00') + '" style="padding:7px;border-radius:8px;border:1px solid ' + BD + ';background:#14141c;color:#fff;">'
      + btn('Salvar', 'HRPonto.salvarAviso()') + '</div>'
      + '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;padding-top:10px;border-top:1px solid ' + BD + ';"><input id="hpFacial" type="checkbox" onchange="HRPonto.salvarFacial()"' + (c.facial !== false ? ' checked' : '') + ' style="margin-top:3px;"><span><b>Exigir rosto em toda batida</b><br><span style="color:' + T3 + ';">Cada um cadastra o rosto uma vez (aproximar, afastar, virar para os lados). Em toda batida o rosto é conferido; se não bater, fica aguardando o senhor.</span></span></label></div>';
    // v2 (v507): tablet da oficina — qualquer funcionário bate no tablet, tocando no nome (rosto conferido)
    h += sec('Tablet da oficina');
    h += '<div style="padding:12px;border:1px solid ' + BD + ';border-radius:12px;font-size:.8rem;line-height:1.5;">'
      + '<div style="color:' + T2 + ';">Use um tablet como relógio de ponto: o funcionário toca no próprio nome e bate com o rosto conferido, como no celular. Serve para quem está sem celular.</div>'
      + '<div style="display:flex;gap:8px;margin-top:10px;">' + btn('📲 Ativar tablet', 'HRPonto.tabletAtivar()', GOLD) + btn('Desativar', 'HRPonto.tabletDesativar()') + '</div>'
      + '<div id="hpTab"></div></div>';
    // lembretes
    var L = c.lemb || {}, inp = function (id, v, tipo) { return '<input id="' + id + '" type="' + (tipo || 'time') + '" value="' + esc(v) + '" style="width:100%;box-sizing:border-box;padding:7px;border-radius:8px;border:1px solid ' + BD + ';background:#14141c;color:#fff;font-family:Outfit,sans-serif;">'; };
    h += sec('Lembrete de ponto esquecido');
    h += '<div style="padding:12px;border:1px solid ' + BD + ';border-radius:12px;font-size:.8rem;line-height:1.5;">'
      + '<label style="display:flex;gap:8px;align-items:center;font-weight:700;"><input id="hlOn" type="checkbox"' + (L.ligado !== false ? ' checked' : '') + '> Avisar no celular do funcionário</label>'
      + '<div style="color:' + T3 + ';margin:4px 0 10px;">Se não bater até o horário, chega uma notificação do HR Ponto (ou WhatsApp, se ele não ligou as notificações). Domingo e feriado do RH não avisa.</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
      + '<div>Entrada até' + inp('hlEnt', L.entrada || '07:15') + '</div><div>Saída a partir de' + inp('hlSai', L.saida || '17:45') + '</div>'
      + '<div>Saída no sábado' + inp('hlSab', L.sabado || '12:15') + '</div><div>Almoço (minutos)' + inp('hlAlm', L.almoco || 80, 'number') + '</div></div>'
      + '<button onclick="HRPonto.salvarLemb()" style="width:100%;margin-top:10px;padding:11px;border-radius:10px;border:none;background:' + GOLD + ';color:#000;font-weight:800;cursor:pointer;font-family:Outfit,sans-serif;">Salvar lembretes</button></div>';
    // funcionários
    h += sec('2. Funcionários');
    estado.funcs.forEach(function (f) {
      var at = estado.ativos[f.id];
      h += '<div style="padding:10px 12px;border:1px solid ' + BD + ';border-radius:12px;margin-bottom:8px;">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:.88rem;">' + esc(f.nome) + '</b><span style="font-size:.7rem;color:' + (at ? '#4ade80' : '#f59e0b') + ';text-align:right;">' + (at ? '📱 celular ativo' + ((estado.push || {})[f.id] ? '<br>🔔 lembretes ligados' : '<br><span style="color:#f59e0b;">🔕 lembretes desligados</span>') + (estado.facial ? ((estado.rostos || {})[f.id] ? '<br>🙂 rosto cadastrado' : '<br><span style="color:#f59e0b;">rosto não cadastrado</span>') : '') : 'celular não ativado') + '</span></div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' + btn(at ? '🔄 Trocar celular' : '🔑 Gerar código', "HRPonto.codigo('" + f.id + "')", GOLD)
        + (at && !(estado.push || {})[f.id] ? btn('📲 Pedir para ligar lembretes', "HRPonto.pedirLemb('" + f.id + "')", GOLD) : '')
        + btn('✅ Conferir ponto', "HRPonto.conferir()") + btn('✏️ Editar batidas', "HRPonto.corrigir('" + f.id + "')") + btn('🚚 Obra externa hoje', "HRPonto.externo('" + f.id + "')") + ((estado.rostos || {})[f.id] ? btn('♻️ Refazer rosto', "HRPonto.refazerRosto('" + f.id + "')") : '') + (at ? btn('🔔 Testar lembrete', "HRPonto.testar('" + f.id + "')") + btn('Desativar', "HRPonto.desativar('" + f.id + "')", '#f87171') : '') + '</div>'
        + '<div id="hpCod_' + f.id + '"></div></div>';
    });
    if (!estado.funcs.length) h += '<div style="color:' + T3 + ';font-size:.8rem;">Nenhum funcionário ativo no RH.</div>';
    // batidas de hoje
    h += sec('3. Batidas de hoje');
    var dia = estado.dias[hoje()] || {}, alguma = false;
    estado.funcs.forEach(function (f) {
      var l = dia[f.id] || []; if (!l.length) return; alguma = true;
      h += '<div style="padding:10px 12px;border:1px solid ' + BD + ';border-radius:12px;margin-bottom:8px;"><b style="font-size:.86rem;">' + esc(f.nome) + '</b>';
      l.forEach(function (b) {
        var cor = b.status === 'ok' ? '#4ade80' : b.status === 'pendente' ? '#f59e0b' : '#f87171';
        h += '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid ' + BD + ';font-size:.8rem;">'
          + '<span style="flex:1;">' + esc(TIPOS[b.tipo] || b.tipo) + ' <b>' + esc(b.hora) + '</b>' + (b.ajuste ? ' <i style="color:' + T3 + ';">(ajuste: ' + esc(b.motivo) + ')</i>' : '') + (b.externo ? ' 🚚' : '')
          + '<br><span style="font-size:.68rem;color:' + cor + ';">' + (b.status === 'ok' ? 'registrada' : b.status === 'pendente' ? 'aguardando · ' + esc(b.motivo) : 'recusada') + (b.dist != null ? ' · ' + b.dist + ' m' : '') + (b.rostoRot ? ' · ' + (b.rostoRot === 'confere' ? '<span style="color:#4ade80;">🙂 rosto confere</span>' : b.rostoRot === 'parecido' ? '<span style="color:#f59e0b;">rosto parecido</span>' : '<b style="color:#f87171;">🚨 rosto diferente</b>') : '') + '</span></span>'
          + ((b.ajuste || !(b.status !== 'ok' || b.motivo || (b.rostoRot && b.rostoRot !== 'confere') || b.vivo === false)) ? '' : btn('📷', "HRPonto.foto('" + b.id + "','" + f.id + "')"))
          + (b.status !== 'recusada' ? btn('✏️', "HRPonto.corrigir('" + f.id + "','" + hoje() + "')") : '')
          + (b.status === 'pendente' ? btn('✅', "HRPonto.decidir('" + f.id + "','" + b.id + "','ok')", '#4ade80') + btn('❌', "HRPonto.decidir('" + f.id + "','" + b.id + "','recusar')", '#f87171') : '')
          + '</div>';
      });
      h += '</div>';
    });
    if (!alguma) h += '<div style="color:' + T3 + ';font-size:.8rem;">Ninguém bateu ponto pelo celular hoje.</div>';
    h += sec('📝 Pedidos dos funcionários');
    h += '<div style="font-size:.74rem;color:' + T3 + ';line-height:1.5;">No app do ponto, o funcionário pode pedir <b>"Esqueci de bater"</b> ou <b>"Justificar falta"</b> (com foto do atestado). O senhor aprova aqui ou pelos botões no WhatsApp. Falta abonada entra no RH sem desconto.</div><div id="hpPeds" style="font-size:.8rem;">Carregando…</div>';
    setTimeout(listarPedidos, 0);
    h += '<button onclick="HRPonto.conferir()" style="width:100%;margin-top:6px;padding:11px;border-radius:10px;border:1px dashed ' + GOLD + ';background:none;color:' + GOLD + ';font-weight:700;cursor:pointer;font-family:Outfit,sans-serif;">✅ Conferir ponto da equipe</button>';
    // levar ao RH
    // relatórios de horas
    h += sec('4. Relatório de horas para o funcionário');
    h += '<div style="padding:12px;border:1px solid ' + BD + ';border-radius:12px;font-size:.8rem;line-height:1.5;">'
      + '<label style="display:flex;gap:8px;align-items:flex-start;"><input id="hpRelAuto" type="checkbox" onchange="HRPonto.salvarRelAuto()"' + (c.relAuto !== false ? ' checked' : '') + ' style="margin-top:3px;"><span><b>Mandar sozinho quando o período fechar</b><br><span style="color:' + T3 + ';">Quando o decêndio/quinzena fecha, o app gera o PDF do relatório de ponto de cada um (o mesmo de sempre) e o bot manda no WhatsApp a partir das 8h, com <b>✅ Está certo</b> e <b>❓ Tenho dúvida</b>. A dúvida a secretária responde.</span></span></label>'
      + '<div id="hpRelLista" style="margin-top:10px;color:' + T3 + ';">Carregando…</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' + btn('📤 Enviar o período que fechou', "HRPonto.enviarRel('anterior')") + btn('Enviar o período atual', "HRPonto.enviarRel('atual')") + '</div></div>';
    setTimeout(listarRel, 0);
    var ini = hoje().slice(0, 8) + '01', st = estado.ultimoSync || lerJ('hr_ponto_sync');
    h += sec('5. RH (automático)');
    h += '<div style="padding:12px;border:1px solid ' + BD + ';border-radius:12px;font-size:.8rem;line-height:1.6;">✅ Os dias completos (entrada e saída confirmadas) <b>entram sozinhos no RH</b>, com o mesmo cálculo de horas e extras de sempre.'
      + (st && st.em ? '<br><span style="color:' + T3 + ';">Última conferência: ' + new Date(st.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</span>' : '')
      + ((st && st.incompletos || []).length ? '<div style="margin-top:6px;color:#fbbf24;">' + st.incompletos.map(function (t) { return '⚠️ ' + esc(t); }).join('<br>') + '</div><span style="color:' + T3 + ';">Corrija com ✍️ Ajuste (acima) que o dia entra.</span>' : '')
      + '<button onclick="HRPonto.sincronizarAuto(true).then(function(){HRPonto.abrir();})" style="width:100%;margin-top:8px;padding:12px;border-radius:10px;border:none;background:#2f7a4a;color:#fff;font-weight:800;cursor:pointer;font-family:Outfit,sans-serif;">🔄 Lançar no RH agora</button></div>';
    h += '<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:.74rem;color:' + T3 + ';">Conferir um período inteiro na tela de importação</summary>'
      + '<div style="display:flex;gap:8px;align-items:center;font-size:.8rem;margin-top:8px;"><span>De</span><input id="hpDe" type="date" value="' + ini + '" style="flex:1;padding:8px;border-radius:8px;border:1px solid ' + BD + ';background:#14141c;color:#fff;"><span>até</span><input id="hpAte" type="date" value="' + hoje() + '" style="flex:1;padding:8px;border-radius:8px;border:1px solid ' + BD + ';background:#14141c;color:#fff;"></div>'
      + '<button onclick="HRPonto.importar()" style="width:100%;margin-top:8px;padding:11px;border-radius:10px;border:1px solid ' + BD + ';background:none;color:' + T2 + ';font-weight:700;cursor:pointer;font-family:Outfit,sans-serif;">📥 Abrir na tela de importação</button></details>';
    h += btnFechar();
    var bx = document.getElementById('hrPontoBox'); if (bx) bx.innerHTML = h; // painel pode ter sido fechado antes de carregar
  }
  function recarregar() { return api('/bot/ponto/registros?de=' + hoje() + '&ate=' + hoje()).then(function (j) { estado.dias = j.dias || {}; estado.ativos = j.ativos || {}; estado.push = j.push || {}; estado.rostos = j.rostos || {}; estado.facial = j.facial !== false; desenha(); }); }
  function listarRel() {
    var el = document.getElementById('hpRelLista'); if (!el) return;
    api('/bot/ponto/relatorios').then(function (j) {
      var el2 = document.getElementById('hpRelLista'); if (!el2) return;
      var icon = { enviado: '⏳ enviado, aguardando', aprovado: '✅ aprovado', duvida: '❓ com dúvida' }, hm = function (m) { m = Math.round(m || 0); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
      var h = '';
      estado.funcs.forEach(function (f) {
        var r = (j.rel || {})[f.id];
        h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid ' + BD + ';"><span style="color:#fff;">' + esc(String(f.nome).split(' ')[0]) + (r ? '<br><span style="color:' + T3 + ';font-size:.7rem;">' + esc(r.label) + (r.valor != null ? ' · R$ ' + Number(r.valor).toFixed(2).replace('.', ',') : '') + (r.via ? ' · ' + (r.via === 'WhatsApp' ? 'WhatsApp' : 'só no app') : '') + '</span>' : '') + '</span>'
          + '<span style="text-align:right;">' + (r ? '<span style="color:' + (r.status === 'aprovado' ? '#4ade80' : r.status === 'duvida' ? '#f59e0b' : T2) + ';">' + icon[r.status] + '</span>' + (r.duvidas && r.duvidas.length ? '<br><span style="font-size:.7rem;color:' + T3 + ';">"' + esc(r.duvidas[r.duvidas.length - 1].t.slice(0, 60)) + '"</span>' : '') + '<br>' + btn('Reenviar', "HRPonto.enviarRel('anterior','" + f.id + "')") : '<span style="color:' + T3 + ';">nenhum ainda</span>') + '</span></div>';
      });
      el2.innerHTML = h || 'Nenhum funcionário.';
    }).catch(function (e) { var el2 = document.getElementById('hpRelLista'); if (el2) el2.textContent = e.message; });
  }
  async function enviarRel(qual, fid) {
    var f = fid && estado.funcs.find(function (x) { return x.id === fid; });
    if (!(await hrPergunta('Enviar o relatório de horas do período ' + (qual === 'atual' ? 'ATUAL (ainda em andamento)' : 'que fechou') + ' para ' + (f ? f.nome : 'todos os funcionários') + '?'))) return;
    toastP('Enviando…');
    enviarResumo(true).then(function () { return enviarPdfs({ forcar: true, qual: qual, funcId: fid || '' }); })
      .then(function (res) {
        var nomes = {}; estado.funcs.forEach(function (f) { nomes[f.id] = String(f.nome).split(' ')[0]; });
        var t = Object.keys(res).map(function (k) { return (nomes[k] || k) + ': ' + (res[k] === 'WhatsApp' ? '✅ WhatsApp' : res[k] === 'app' ? '📱 só no app' : res[k]); }).join(' · ');
        toastP('📋 ' + (t || 'nada para enviar')); listarRel();
      }).catch(function (e) { toastP(e.message); });
  }
  function salvarRelAuto() { var on = document.getElementById('hpRelAuto').checked; api('/bot/ponto/config', { relAuto: on }).then(function () { toastP(on ? 'Relatórios automáticos ligados' : 'Relatórios automáticos desligados'); }).catch(function (e) { toastP(e.message); }); }
  function feriadosRH() { try { var c = (typeof CFG !== 'undefined' && CFG) || {}; var h = hoje(); return [].concat(c.feriados || [], c.diasEspeciais || []).filter(function (d) { return typeof d === 'string' && d >= h; }).slice(0, 60); } catch (e) { return []; } }
  function salvarLemb() {
    var g = function (i) { return document.getElementById(i).value; };
    var b = { ligado: document.getElementById('hlOn').checked, entrada: g('hlEnt'), saida: g('hlSai'), sabado: g('hlSab'), almoco: +g('hlAlm') || 80 };
    api('/bot/ponto/config', { lemb: b }).then(function (j) { estado.cfg = j.cfg; toastP(b.ligado ? '✓ Lembretes salvos' : 'Lembretes desligados'); }).catch(function (e) { toastP(e.message); });
  }
  function pedirLemb(id) { var f = estado.funcs.find(function (x) { return String(x.id) === String(id); }) || {}; api('/bot/ponto/pedir-lembrete', { funcId: id }).then(function (j) { toastP(j.ok ? '📲 Mandei para ' + (f.nome || 'ele') + ' no WhatsApp como ligar os lembretes' : '⚠️ Não consegui mandar pelo WhatsApp: peça para ele abrir o app do ponto e tocar em LIGAR LEMBRETES'); }).catch(function (e) { toastP(e.message); }); }
  function testar(id) { api('/bot/ponto/testar', { funcId: id }).then(function (j) { toastP(j.via === 'notificação' ? '🔔 Teste enviado como notificação' : j.via === 'whatsapp' ? '💬 Teste enviado pelo WhatsApp (o celular dele está sem notificação)' : 'Não consegui avisar: ligue os lembretes no app dele ou cadastre o telefone no RH'); recarregar(); }).catch(function (e) { toastP(e.message); }); }

  // ── ações ──
  function cadastrarOficina() {
    if (!navigator.geolocation) { toastP('Este aparelho não dá a localização'); return; }
    toastP('📍 Pegando a localização…');
    navigator.geolocation.getCurrentPosition(function (p) {
      api('/bot/ponto/config', { lat: p.coords.latitude, lng: p.coords.longitude, usarEstaRede: true })
        .then(function (j) { estado.cfg = j.cfg; desenha(); toastP('✅ Oficina cadastrada (Wi-Fi e localização). Precisão: ' + Math.round(p.coords.accuracy) + ' m'); })
        .catch(function (e) { toastP(e.message); });
    }, function () { toastP('Libere a localização para o app e tente de novo'); }, { enableHighAccuracy: true, timeout: 15000 });
  }
  function salvarAviso() { var v = document.getElementById('hpAviso').value; api('/bot/ponto/config', { aviso: v }).then(function (j) { estado.cfg = j.cfg; toastP('✓ Aviso às ' + v); }).catch(function (e) { toastP(e.message); }); }
  function codigo(id) {
    var f = estado.funcs.find(function (x) { return x.id === id; });
    api('/bot/ponto/codigo', { funcId: id }).then(function (j) {
      var msg = 'Olá ' + f.nome.split(' ')[0] + '! Para bater o ponto pelo celular:\n1) Abra este link no seu celular: ' + (/^https?:/.test(j.link || '') ? j.link : estado.link) + '\n2) Instale o app (Android: menu ⋮ → Instalar app · iPhone: Compartilhar → Adicionar à Tela de Início)\n3) Abra o app instalado e digite o código: *' + j.codigo + '*\n4) Toque em *LIGAR LEMBRETES* e permita as notificações (o app avisa se você esquecer de bater)\n(O código vale 24 horas.) Sempre bata conectado no Wi-Fi da oficina.';
      var wa = 'https://wa.me/' + (f.tel ? (f.tel.length <= 11 ? '55' + f.tel : f.tel) : '') + '?text=' + encodeURIComponent(msg);
      var cx = document.getElementById('hpCod_' + id); if (!cx) { toastP('Código de ' + f.nome + ': ' + j.codigo + ' (vale 24 h)'); return; }
      cx.innerHTML = '<div style="margin-top:8px;padding:10px;border-radius:10px;background:rgba(201,168,76,.1);text-align:center;"><div style="font-size:.7rem;color:' + T3 + ';">Código de ' + esc(f.nome) + ' (vale 24 h)</div><div style="font-size:2rem;font-weight:900;letter-spacing:.3em;color:' + GOLD + ';">' + j.codigo + '</div>'
        + '<a href="' + wa + '" target="_blank" rel="noopener" style="display:block;margin-top:6px;padding:10px;border-radius:9px;background:#25d366;color:#05250f;font-weight:800;text-decoration:none;">Enviar no WhatsApp</a>'
        + (estado.ativos[id] ? '<div style="font-size:.68rem;color:#f59e0b;margin-top:6px;">Ao ativar o celular novo, o antigo para de funcionar.</div>' : '') + '</div>';
    }).catch(function (e) { toastP(e.message); });
  }
  function tabletAtivar() {
    api('/bot/ponto/codigo', { kiosk: true }).then(function (j) {
      var link = /^https?:/.test(j.link || '') ? j.link : estado.link, cx = document.getElementById('hpTab');
      if (!cx) { toastP('Código do tablet: ' + j.codigo); return; }
      cx.innerHTML = '<div style="margin-top:10px;padding:10px;border-radius:10px;background:rgba(201,168,76,.1);text-align:center;"><div style="font-size:.72rem;color:' + T3 + ';">No tablet, abra o link e digite o código (vale 24 h)</div>'
        + '<div style="font-size:1.8rem;font-weight:900;letter-spacing:.2em;color:' + GOLD + ';margin:4px 0;">' + esc(j.codigo) + '</div>'
        + '<a href="' + esc(link) + '" target="_blank" rel="noopener" style="display:block;padding:10px;border-radius:9px;background:' + GOLD + ';color:#000;font-weight:800;text-decoration:none;">Abrir o ponto neste aparelho</a></div>';
    }).catch(function (e) { toastP(e.message); });
  }
  async function tabletDesativar() { if (!(await hrPergunta('Desativar o tablet da oficina? Para usar de novo, precisa de um código novo.'))) return; api('/bot/ponto/desativar', { kiosk: true }).then(function (j) { toastP(j.removidos ? '✓ Tablet desativado' : 'Nenhum tablet estava ativado'); }).catch(function (e) { toastP(e.message); }); }
  function externo(id) { api('/bot/ponto/externo', { funcId: id, data: hoje() }).then(function () { toastP('🚚 Liberado hoje para bater na obra (vale a localização da obra)'); }).catch(function (e) { toastP(e.message); }); }
  async function desativar(id) { if (!(await hrPergunta('Desativar o celular deste funcionário? Ele vai precisar de um código novo.'))) return; api('/bot/ponto/desativar', { funcId: id }).then(recarregar).catch(function (e) { toastP(e.message); }); }
  // Só para ver: a foto é desenhada num canvas (sem <img>), sem menu de "salvar imagem", sem arrastar e sem selecionar.
  function mostrarFotos(lista) {
    var v = document.createElement('div');
    v.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.94);display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;padding:16px;font-family:Outfit,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;';
    v.innerHTML = lista.map(function (x, i) { return '<div style="text-align:center;flex:1 1 150px;max-width:44vh;"><div style="color:' + GOLD + ';font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px;">' + x.t + '</div><canvas data-i="' + i + '" style="width:100%;aspect-ratio:1;border-radius:14px;background:#111;pointer-events:none;"></canvas></div>'; }).join('')
      + '<div style="width:100%;text-align:center;color:' + T3 + ';font-size:.75rem;">Toque para fechar</div>';
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.addEventListener('dragstart', function (e) { e.preventDefault(); });
    v.onclick = function () { v.remove(); }; document.body.appendChild(v);
    lista.forEach(function (x, i) {
      var im = new Image(); im.onload = function () {
        var c = v.querySelector('canvas[data-i="' + i + '"]'); if (!c) return;
        c.width = im.naturalWidth; c.height = im.naturalHeight; var g = c.getContext('2d');
        if (!x.normal) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(im, 0, 0); x.f = null; im.src = '';
      }; im.src = x.f;
    });
  }
  function foto(id, fid) {
    var q = 'id=' + encodeURIComponent(id) + '&funcId=' + encodeURIComponent(fid || '') + '&data=' + hoje();
    Promise.all([api('/bot/ponto/foto?' + q), fid && (estado.rostos || {})[fid] ? api('/bot/ponto/rosto?' + q).catch(function () { return null; }) : Promise.resolve(null)])
      .then(function (r) { var l = [{ t: 'Batida', f: r[0].foto }]; if (r[1] && r[1].foto) l.push({ t: 'Cadastro', f: r[1].foto }); mostrarFotos(l); })
      .catch(function (e) { toastP(e.message); });
  }
  async function refazerRosto(fid) { var f = estado.funcs.find(function (x) { return x.id === fid; }) || {}; if (!(await hrPergunta('Apagar o rosto cadastrado de ' + (f.nome || 'este funcionário') + '? Na próxima vez que abrir o app, ele faz o cadastro de novo.'))) return; api('/bot/ponto/rosto-refazer', { funcId: fid }).then(function () { toastP('Ok: ele vai cadastrar o rosto de novo ao abrir o app'); recarregar(); }).catch(function (e) { toastP(e.message); }); }
  function salvarFacial() { var on = document.getElementById('hpFacial').checked; api('/bot/ponto/config', { facial: on }).then(function (j) { estado.cfg = j.cfg; estado.facial = on; toastP(on ? '🙂 Rosto exigido em toda batida' : 'Rosto desligado: vale só Wi-Fi, localização e foto'); }).catch(function (e) { toastP(e.message); }); }
  async function decidir(funcId, id, acao) {
    var motivo = acao === 'recusar' ? ((await hrTexto('Motivo da recusa (aparece no registro):')) || '') : '';
    if (acao === 'recusar' && !motivo.trim()) return;
    api('/bot/ponto/ajuste', { funcId: funcId, data: hoje(), id: id, acao: acao, motivo: motivo }).then(recarregar).catch(function (e) { toastP(e.message); });
  }
  // v109: corrigir horários de um dia (funcionário esqueceu de bater ou bateu errado): muda a hora/tipo, apaga ou acrescenta.
  // Cada mudança fica registrada com o motivo e a hora original (o relatório mostra "corrigida de 07:42").
  var TP_OPT = [['entrada', 'Entrada'], ['saida_almoco', 'Saída almoço'], ['volta_almoco', 'Volta almoço'], ['saida', 'Saída']];
  var TP_NOME = {}; TP_OPT.forEach(function (o) { TP_NOME[o[0]] = o[1]; });
  function corrigir(funcId, data) {
    var equipe = !funcId; // v24: sem funcionário = erros da equipe toda
    var inp = 'padding:9px;border-radius:9px;border:1px solid ' + BD + ';background:#14141c;color:#fff;box-sizing:border-box;font-family:Outfit,sans-serif;';
    var fs = (estado.funcs && estado.funcs.length ? estado.funcs : ((estado.cfg && estado.cfg.funcs && estado.cfg.funcs.length) ? estado.cfg.funcs : funcsRH()));
    var opts = fs.map(function (f) { return '<option value="' + f.id + '"' + (String(f.id) === String(funcId) ? ' selected' : '') + '>' + esc(f.nome) + '</option>'; }).join('');
    var d = document.createElement('div'); d.id = 'hpCorr'; d.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.8);display:flex;align-items:flex-end;justify-content:center;';
    d.innerHTML = '<div style="width:100%;max-width:480px;max-height:92vh;overflow:auto;background:#0d0d14;border-radius:16px 16px 0 0;padding:16px;color:#fff;font-family:Outfit,sans-serif;">'
      + '<b style="color:' + GOLD + ';">✏️ Corrigir horários do ponto' + (equipe ? ' · equipe' : '') + '</b><div style="font-size:.72rem;color:' + T3 + ';margin:4px 0 10px;line-height:1.5;">Para quando o funcionário esqueceu de bater ou bateu errado. O horário original e o motivo ficam guardados no registro.</div>'
      + '<div style="display:flex;gap:8px;margin-bottom:10px;"><select id="crF" style="' + inp + 'flex:1.3;">' + opts + '</select><input id="crD" type="date" value="' + (data || hoje()) + '" max="' + hoje() + '" style="' + inp + 'flex:1;"></div>'
      + '<div id="crP" style="margin-bottom:10px;"></div>'
      + '<div id="crAv" style="font-size:.72rem;color:#f59e0b;margin-bottom:6px;line-height:1.45;"></div>'
      + '<div id="crL" style="font-size:.8rem;color:' + T3 + ';">Carregando…</div>'
      + '<button id="crAdd" style="width:100%;margin:8px 0;padding:10px;border-radius:10px;border:1px dashed ' + GOLD + ';background:none;color:' + GOLD + ';font-weight:700;">+ Acrescentar batida</button>'
      + '<input id="crM" placeholder="Motivo (ex.: esqueceu de bater a saída)" style="' + inp + 'width:100%;margin-bottom:10px;">'
      + '<div style="display:flex;gap:8px;"><button id="crC" style="flex:1;padding:12px;border-radius:10px;border:1px solid ' + BD + ';background:none;color:#fff;">Cancelar</button><button id="crOk" style="flex:2;padding:12px;border-radius:10px;border:none;background:' + GOLD + ';color:#000;font-weight:800;">Salvar correções</button></div></div>';
    document.body.appendChild(d);
    var linhas = [];
    function sel(v) { return '<select data-k="tipo" style="' + inp + 'flex:1.3;">' + TP_OPT.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    var recusadas = [];
    function desenhar() {
      var L = d.querySelector('#crL');
      var dSel = d.querySelector('#crD') ? d.querySelector('#crD').value : '', dTxt = dSel ? dSel.slice(8) + '/' + dSel.slice(5, 7) : 'nesse dia';
      var notaRec = recusadas.length ? '<div style="font-size:.7rem;color:#f87171;margin:2px 0 8px;">' + recusadas.length + ' batida(s) recusada(s) em ' + dTxt + ': ' + recusadas.map(function (b) { return esc((TP_NOME[b.tipo] || b.tipo) + ' ' + b.hora); }).join(', ') + '</div>' : '';
      var vis = linhas.filter(function (x) { return !x.remover; });
      setTimeout(avisoAoVivo, 0);
      if (!vis.length) { L.innerHTML = notaRec + '<div style="padding:8px 0;">Nenhuma batida no celular em ' + dTxt + (recusadas.length ? '' : ': ele não bateu em nenhum horário') + '. Se ele trabalhou, use "Acrescentar batida" ou "Trabalhou".</div>'; return; }
      L.innerHTML = notaRec + linhas.map(function (x, i) {
        if (x.remover) return '';
        return '<div data-i="' + i + '" style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">' + sel(x.tipo) + '<input data-k="hora" type="time" value="' + esc(x.hora) + '" style="' + inp + 'flex:1;">'
          + '<button data-rm="' + i + '" title="Apagar" style="padding:9px 11px;border-radius:9px;border:1px solid rgba(248,113,113,.5);background:none;color:#f87171;">🗑</button></div>'
          + (x.sugestao ? '<div style="font-size:.66rem;color:' + GOLD + ';margin:-3px 0 6px;">sugerido pelo horário de costume — confira</div>' : '') + (x.status === 'pendente' ? '<div style="font-size:.66rem;color:#f59e0b;margin:-3px 0 6px;">aguardando: ao salvar fica confirmada</div>' : '') + (x.horaOriginal ? '<div style="font-size:.66rem;color:' + T3 + ';margin:-3px 0 6px;">já corrigida antes (original ' + esc(x.horaOriginal) + ')</div>' : '');
      }).join('');
    }
    // v23: erros do funcionário nos últimos 12 dias, com a correção já sugerida (horário de costume dele)
    var mn = function (h) { var m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? (+m[1]) * 60 + (+m[2]) : NaN; };
    var hh = function (x) { x = Math.max(0, Math.min(1439, Math.round(x))); return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
    var costume = { e: 420, ai: 720, af: 800, s: 1020 }, problemas = [];
    function analisar(l, dt) { // l = batidas válidas do dia → { txt, sug: [{tipo,hora}], troca: {id: tipo}, mot }
      var v = l.filter(function (b) { return b.status !== 'recusada'; }).sort(function (a, b) { return mn(a.hora) - mn(b.hora); });
      var por = function (t) { return v.filter(function (b) { return b.tipo === t; })[0]; };
      var e = por('entrada'), ai = por('saida_almoco'), af = por('volta_almoco'), sa = por('saida'), dow = new Date(dt + 'T12:00:00').getDay(), passado = dt < hoje();
      var sabOuMeio = dow === 6 || (sa && e && mn(sa.hora) - mn(e.hora) <= 330 && !ai && !af);
      if (!v.length) return null;
      if (v.some(function (b) { return b.status === 'pendente'; })) return { txt: 'batida aguardando sua confirmação', sug: [], troca: {}, mot: 'Conferido pelo responsável' };
      if (e && !ai && !af && mn(e.hora) >= 735 && mn(e.hora) <= 885 && dow !== 6) { var t = {}; t[e.id] = 'volta_almoco'; return { txt: 'esqueceu a manhã: ' + e.hora + ' é a volta do almoço', sug: [{ tipo: 'entrada', hora: hh(costume.e) }, { tipo: 'saida_almoco', hora: hh(Math.min(costume.ai, mn(e.hora) - 30)) }], troca: t, mot: 'Esqueceu de bater a entrada e a saída do almoço' }; }
      if (af && !e && !ai) return { txt: 'sem entrada e sem saída do almoço', sug: [{ tipo: 'entrada', hora: hh(costume.e) }, { tipo: 'saida_almoco', hora: hh(Math.min(costume.ai, mn(af.hora) - 30)) }], troca: {}, mot: 'Esqueceu de bater a entrada e a saída do almoço' };
      if (e && !sa && passado) { var ss = [{ tipo: 'saida', hora: hh(costume.s) }]; if (ai && !af) { var t2 = {}; t2[ai.id] = 'saida'; return { txt: 'só entrada e saída do almoço (foi embora no almoço?)', sug: [], troca: t2, mot: 'Saiu no horário do almoço' }; } return { txt: 'entrada sem saída', sug: ss, troca: {}, mot: 'Esqueceu de bater a saída' }; }
      if (ai && af && mn(af.hora) - mn(ai.hora) < 30 && mn(af.hora) > mn(ai.hora)) { var t3 = {}; return { txt: 'almoço de só ' + (mn(af.hora) - mn(ai.hora)) + ' min: confira a volta do almoço', sug: [], troca: t3, mot: 'Bateu a volta do almoço por engano' }; } // v568
      if (ai && !af && sa) return { txt: 'sem volta do almoço', sug: [{ tipo: 'volta_almoco', hora: hh(mn(ai.hora) + (costume.af - costume.ai)) }], troca: {}, mot: 'Esqueceu de bater a volta do almoço' };
      if (af && !ai && e) return { txt: 'sem saída para o almoço', sug: [{ tipo: 'saida_almoco', hora: hh(mn(af.hora) - (costume.af - costume.ai)) }], troca: {}, mot: 'Esqueceu de bater a saída do almoço' };
      if (e && sa && !ai && !af && !sabOuMeio) return { txt: 'sem batida do almoço', sug: [{ tipo: 'saida_almoco', hora: hh(costume.ai) }, { tipo: 'volta_almoco', hora: hh(costume.af) }], troca: {}, mot: 'Esqueceu de bater o almoço' };
      for (var i = 1; i < v.length; i++) { var ord = ['entrada', 'saida_almoco', 'volta_almoco', 'saida']; if (ord.indexOf(v[i].tipo) < ord.indexOf(v[i - 1].tipo)) return { txt: 'batidas fora de ordem (' + v.map(function (b) { return b.hora; }).join(', ') + ')', sug: [], troca: {}, mot: 'Batidas em ordem' }; }
      return null;
    }
    var costumes = {};
    // v27: os erros vêm do RELATÓRIO DO APP (hr_registros do RH: ponto do celular, relógio importado, manual) — é o que vai no PDF
    function regsLocais() { var r = {}; try { r = (window.HR_FUNC && HR_FUNC.getRegistros) ? HR_FUNC.getRegistros() : lerJ('hr_registros'); } catch (e) { r = lerJ('hr_registros'); } return r || {}; }
    function espDia(dt, fid) { try { var ff = window.HR_FUNC && HR_FUNC.getFuncionarios()[fid]; if (ff && HR_RELATORIO_PONTO.emFerias(ff, dt)) return 0; } catch (e) {} try { return (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._jornadaEsperada) ? (HR_IMPORT._jornadaEsperada(dt, fid) || 0) : (new Date(dt + 'T12:00:00').getDay() === 0 ? 0 : new Date(dt + 'T12:00:00').getDay() === 6 ? 240 : 480); } catch (e) { return 0; } }
    function analisarLocal(r, dt, esp, cst) {
      if (folgaFer(dt, r)) return null;
      var e = mn(r && r.entrada), ai = mn(r && r.saidaAlmoco), af = mn(r && r.voltaAlmoco), sa = mn(r && r.saida), dow = new Date(dt + 'T12:00:00').getDay();
      if (!r || (!(e >= 0) && !(sa >= 0))) { if (r && (r.tipo === 'falta' || r.tipo === 'abonado' || r.tipo === 'feriado' || r.tipo === 'folga_banco' || r.tipo === 'acordo')) return null; return esp > 0 ? { txt: 'dia sem ponto (conta falta de ' + Math.floor(esp / 60) + 'h' + String(esp % 60).padStart(2, '0') + ')', vazio: true, prop: [cst.e, esp >= 420 ? cst.ai : NaN, esp >= 420 ? cst.af : NaN, esp >= 420 ? cst.s : cst.e + esp] } : null; }
      if (e >= 735 && e <= 885 && !(ai >= 0) && esp >= 420 && dow !== 6) return { txt: 'esqueceu a manhã (' + r.entrada + ' é a volta do almoço)', prop: [cst.e, Math.min(cst.ai, e - 30), e, sa] };
      if (e >= 0 && !(sa >= 0)) return { txt: 'entrada sem saída', prop: [e, ai, af, cst.s] };
      if (!(e >= 0) && sa >= 0) return { txt: 'saída sem entrada', prop: [cst.e, ai, af, sa] };
      if (sa <= e) return { txt: 'saída (' + r.saida + ') antes da entrada (' + r.entrada + ')', prop: [e, ai, af, sa] };
      if (ai >= 0 && !(af >= 0)) return { txt: 'sem volta do almoço', prop: [e, ai, ai + (cst.af - cst.ai), sa] };
      if (ai >= 0 && af > ai && af - ai < 30 && esp >= 420 && dow !== 6) return { txt: 'almoço de só ' + (af - ai) + ' min (bateu a volta logo depois da saída?)', curto: true, prop: [e, ai, ai + (cst.af - cst.ai), sa] }; // v568
      if (af >= 0 && !(ai >= 0)) return { txt: 'sem saída para o almoço', prop: [e, af - (cst.af - cst.ai), af, sa] };
      if (!(ai >= 0) && !r.semAlmocoConfirmado && esp >= 420 && sa - e > 330 && dow !== 6) return { txt: 'sem batida do almoço', prop: [e, cst.ai, cst.af, sa] };
      return null;
    }
    function carregarProblemas() {
      var fSel = d.querySelector('#crF').value, P = d.querySelector('#crP');
      var regs = regsLocais(), alvo = equipe ? fs.map(function (x) { return String(x.id); }) : [String(fSel)], nomes = {}; fs.forEach(function (x) { nomes[x.id] = x.nome; });
      var porF = {}; Object.keys(regs).forEach(function (k) { var g = regs[k]; if (!g || alvo.indexOf(String(g.funcionarioId)) < 0) return; (porF[g.funcionarioId] = porF[g.funcionarioId] || {})[g.data] = g; });
      problemas = []; var ate = new Date().getHours() >= 17 ? hoje() : diaMenos(1);
      alvo.forEach(function (f) {
        var at0 = periodoAtual(f), de = periodoAnterior(at0).di; // v30: sempre o período atual E o anterior (o relatório do anterior costuma ser gerado depois que ele já fechou)
        var col = { e: [], ai: [], af: [], s: [] }, cst = { e: 420, ai: 720, af: 800, s: 1020 }, mine = porF[f] || {};
        Object.keys(mine).forEach(function (dt) { var g = mine[dt], e = mn(g.entrada), ai = mn(g.saidaAlmoco), af = mn(g.voltaAlmoco), sa = mn(g.saida); if (e < 600) col.e.push(e); if (ai >= 600 && ai <= 810 && af > ai) { col.ai.push(ai); col.af.push(af); } if (sa >= 900) col.s.push(sa); });
        ['e', 'ai', 'af', 's'].forEach(function (k) { var a2 = col[k].sort(function (x, y) { return x - y; }); if (a2.length >= 2) cst[k] = a2[Math.floor(a2.length / 2)]; });
        costumes[f] = cst;
        var dt = de, g2 = 0;
        while (dt <= ate && g2++ < 35) { var r = analisarLocal(mine[dt], dt, espDia(dt, f), cst); if (r) { r.data = dt; r.fid = f; r.nome = String(nomes[f] || '').split(' ')[0]; r.reg = mine[dt] || null; problemas.push(r); } var x = new Date(dt + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); dt = x.toISOString().slice(0, 10); }
      });
      costume = costumes[fSel] || costume;
      // v29: dia "sem ponto" no relatório mas com batida no celular esperando aprovação → não é falta, é só aprovar
      var agu = []; try { agu = (JSON.parse(localStorage.getItem('hr_ponto_sync') || '{}').aguardando) || []; } catch (e) {}
      problemas.forEach(function (r) { if (r.vazio && agu.indexOf(String(r.fid) + '|' + r.data) >= 0) { r.aguarda = true; r.vazio = false; r.txt = 'batida do celular aguardando sua aprovação'; } });
      problemas.sort(function (a, c) { return a.data < c.data ? -1 : a.data > c.data ? 1 : 0; });
      if (!problemas.length) { P.innerHTML = '<div style="font-size:.8rem;color:#4ade80;padding:8px 0;">✓ Nenhum erro no relatório do período' + (equipe ? ' na equipe' : '') + '.</div>'; return; }
      // v35: SIMPLES — uma linha por pendência dizendo o que vai acontecer, e UM botão. Tocar na linha abre as opções manuais.
      var DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], dm = function (x) { return x.slice(8) + '/' + x.slice(5, 7); }, sem = function (x) { return DS[new Date(x + 'T12:00:00').getDay()]; };
      problemas.forEach(function (r, i) { r.i = i; });
      var temN = {}; problemas.forEach(function (r) { temN[r.fid] = 1; });
      var semErro = equipe ? alvo.filter(function (f) { return !temN[f]; }).map(function (f) { return String(nomes[f] || '').split(' ')[0]; }).filter(Boolean) : [];
      var desenharLista = function () {
        var h = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0 8px;"><div style="font-size:.84rem;color:#fff;font-weight:700;">' + problemas.length + ' pendência' + (problemas.length > 1 ? 's' : '') + ' no ponto</div>'
          + '<button data-resolver="1" style="padding:9px 16px;border-radius:10px;border:none;background:' + GOLD + ';color:#000;font-family:Outfit,sans-serif;font-size:.8rem;font-weight:800;">Resolver</button></div>';
        problemas.forEach(function (r) {
          var p = r.plano || { cor: T3, txt: 'conferindo o celular…' };
          h += '<div data-pv="' + r.i + '" style="display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid ' + BD + ';cursor:pointer;">'
            + '<div style="min-width:42px;text-align:center;"><div style="font-size:.84rem;font-weight:800;color:#fff;">' + dm(r.data) + '</div><div style="font-size:.6rem;color:' + T3 + ';">' + sem(r.data) + '</div></div>'
            + '<div style="flex:1;min-width:0;"><div style="font-size:.78rem;color:#fff;">' + (equipe || problemas.some(function (x) { return x.fid !== r.fid; }) ? '<b>' + esc(String(nomes[r.fid] || r.nome || '').split(' ')[0]) + '</b> · ' : '') + esc(r.txt.replace(/\s*\(.*\)$/, '')) + '</div>'
            + '<div style="font-size:.7rem;color:' + p.cor + ';margin-top:2px;">→ ' + esc(p.txt) + '</div></div>'
            + '<span style="color:' + T3 + ';font-size:.9rem;">›</span></div><div data-pvbox="' + r.i + '"></div>';
        });
        h += '<div style="font-size:.66rem;color:' + T3 + ';margin-top:8px;line-height:1.4;">"Resolver" faz o que está escrito em cada linha. Toque numa linha para decidir aquele dia do seu jeito.</div>';
        if (semErro.length) h += '<div style="font-size:.72rem;color:#4ade80;margin-top:6px;">✓ Sem pendência: ' + esc(semErro.join(', ')) + '</div>';
        P.innerHTML = h;
      };
      desenharLista();
      // o que o celular sabe de cada dia → o plano de cada linha
      var de0 = problemas.reduce(function (m, r) { return r.data < m ? r.data : m; }, problemas[0].data), ate0 = problemas.reduce(function (m, r) { return r.data > m ? r.data : m; }, problemas[0].data);
      Promise.all(Object.keys(temN).map(function (f) { return api('/bot/ponto/registros?leve=1&de=' + de0 + '&ate=' + ate0 + '&funcId=' + encodeURIComponent(f)).then(function (j) { return { f: f, dias: j.dias || {} }; }).catch(function () { return { f: f, dias: {} }; }); }))
        .then(function (lst) {
          var cel = {}; lst.forEach(function (x) { Object.keys(x.dias).forEach(function (dt) { cel[x.f + '|' + dt] = (x.dias[dt] || {})[x.f] || []; }); });
          problemas.forEach(function (r) {
            var l = (cel[r.fid + '|' + r.data] || []).filter(function (b) { return b.status !== 'recusada'; }), porT = {}; l.forEach(function (b) { porT[b.tipo] = b.hora; });
            r.cel = l; r.porT = porT;
            var pend = l.filter(function (b) { return b.status === 'pendente'; }).length, completo = porT.entrada && porT.saida;
            var hrs = [porT.entrada, porT.saida_almoco, porT.volta_almoco, porT.saida].filter(Boolean).join(' · ');
            if (/almoço/.test(r.txt) && !r.vazio && r.prop && r.prop[0] >= 0 && r.prop[3] >= 0) r.plano = { acao: 'manual', cor: '#f59e0b', txt: 'toque aqui: almoçou na empresa ou esqueceu de bater?' }; // v569
            else if (pend) r.plano = { acao: 'aprovar', cor: '#4ade80', txt: 'confirmar o que ele bateu no celular (' + hrs + ')' + (completo ? '' : ' · o que faltar a Helena pergunta depois') }; // v568: aguardando sempre pode ser confirmada
            else if (completo && (r.vazio || !r.reg || r.reg.entrada !== porT.entrada || r.reg.saida !== porT.saida || (r.reg.saidaAlmoco || '') !== (porT.saida_almoco || ''))) r.plano = { acao: 'lancar', cor: '#4ade80', txt: 'lançar do celular: ' + hrs };
            else r.plano = { acao: 'perguntar', cor: '#f59e0b', txt: (l.length ? 'celular incompleto (' + hrs + ') · ' : 'nada no celular · ') + 'a Helena pergunta a ele no WhatsApp' };
          });
          desenharLista();
        });
    }
    // grava o dia no RH (o que vai no relatório) com o mesmo cálculo da importação
    function gravarLocal(fid, dt, t, obs) { // t = [entrada, saidaAlm, voltaAlm, saida] em minutos (NaN = sem)
      var regs = regsLocais(), ex = null; Object.keys(regs).some(function (k) { var g = regs[k]; if (g && String(g.funcionarioId) === String(fid) && g.data === dt) { ex = g; return true; } });
      var e = t[0], ai = t[1], af = t[2], sa = t[3], alm = (ai >= 0 && af > ai) ? af - ai : 0;
      if (!(e >= 0) || !(sa > e)) return 'Horário inválido';
      var c = (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._calcDia) ? HR_IMPORT._calcDia(e, sa, dt, alm, fid) : { trab: sa - e - alm, extra: 0 };
      var cls = (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._classificarHE) ? HR_IMPORT._classificarHE({ data: dt, extra: c.extra, funcId: fid, entrada: hh(e), saida: hh(sa) }) : { extra50: 1, extra200: 0 };
      var reg = ex || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: fid, data: dt, destinoExtra: 'pagar', producao: '', instalacao: '', ieo: '', loteId: 'corr_' + dt, criadoEm: new Date().toISOString() };
      reg.entrada = hh(e); reg.saida = hh(sa); reg.saidaAlmoco = alm ? hh(ai) : ''; reg.voltaAlmoco = alm ? hh(af) : ''; reg.semAlmocoConfirmado = !alm;
      reg.horas = +(c.trab / 60).toFixed(4); reg.extra = +((c.extra || 0) / 60).toFixed(4); reg.tipo = (reg.tipo === 'falta' || reg.tipo === 'abonado' || !reg.tipo) ? 'normal' : reg.tipo; reg.tipoExtra = (cls.extra200 > 0 && cls.extra50 === 0) ? 'especial' : 'normal';
      reg.origem = 'manual'; reg.observacao = (obs || 'Corrigido no ponto') + (ex && ex.origem === 'ponto-celular' ? ' · era do ponto do celular' : ''); reg.atualizadoEm = new Date().toISOString();
      regs[reg.id] = reg; try { localStorage.setItem('hr_registros', JSON.stringify(regs)); if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (er) { return er.message; }
      return '';
    }
    // v29: aprova de uma vez as batidas do celular que ficaram aguardando nesse dia e lança o dia no relatório
    function aprovarDia(r, bt) {
      if (bt) { bt.disabled = true; bt.textContent = 'Aprovando…'; }
      api('/bot/ponto/registros?leve=1&de=' + r.data + '&ate=' + r.data + '&funcId=' + encodeURIComponent(r.fid)).then(function (j) {
        var l = (((j.dias || {})[r.data] || {})[r.fid] || []).filter(function (b) { return b.status === 'pendente'; });
        if (!l.length) return 0;
        return l.reduce(function (p, b) { return p.then(function () { return api('/bot/ponto/ajuste', { funcId: r.fid, data: r.data, id: b.id, acao: 'ok', motivo: 'Conferido pelo responsável' }); }); }, Promise.resolve()).then(function () { return l.length; });
      }).then(function (n) {
        return Promise.resolve(typeof sincronizarAuto === 'function' ? sincronizarAuto(false) : null).then(function () { return n; });
      }).then(function (n) {
        toastP(n ? '✓ ' + r.data.slice(8) + '/' + r.data.slice(5, 7) + ': ' + n + ' batida(s) aprovada(s) e o dia entrou no relatório' : 'Nada aguardando nesse dia');
        carregarProblemas(); carregar(); recarregar();
      }).catch(function (e) { if (bt) { bt.disabled = false; bt.textContent = 'Aprovar'; } toastP(e.message); });
    }
    // v569: almoço resolvido em 1 toque — grava o dia no relatório e confirma o que ficou aguardando no celular
    function almocoResolver(r, saiu) {
      var t = saiu ? [r.prop[0], r.prop[1], r.prop[2], r.prop[3]] : [r.prop[0], NaN, NaN, r.prop[3]];
      var er = gravarLocal(r.fid, r.data, t, saiu ? 'Esqueceu de bater o almoço (horário de costume)' : 'Almoçou na empresa e continuou o serviço');
      if (er) { toastP(er); return; }
      api('/bot/ponto/registros?leve=1&de=' + r.data + '&ate=' + r.data + '&funcId=' + encodeURIComponent(r.fid)).then(function (j) {
        var l = (((j.dias || {})[r.data] || {})[r.fid] || []).filter(function (b) { return b.status === 'pendente'; });
        return l.reduce(function (p, b) { return p.then(function () { return api('/bot/ponto/ajuste', { funcId: r.fid, data: r.data, id: b.id, acao: 'ok', motivo: 'Conferido pelo responsável' }); }); }, Promise.resolve());
      }).catch(function () {}).then(function () { toastP('✓ ' + r.data.slice(8) + '/' + r.data.slice(5, 7) + ' resolvido'); carregarProblemas(); carregar(); recarregar(); });
    }
    async function corrigirLocal(r) {
      // v32: se o celular tem batidas nesse dia, a sugestão são ELAS (não o horário de costume)
      try {
        var crD = d.querySelector('#crD'), crF = d.querySelector('#crF');
        if (!r.curto && crD && crD.value === r.data && (!crF || String(crF.value) === String(r.fid))) {
          var ord = { entrada: 0, saida_almoco: 1, volta_almoco: 2, saida: 3 }, pc = [NaN, NaN, NaN, NaN], tem = 0;
          linhas.forEach(function (x) { if (!x.remover && x.hora && ord[x.tipo] != null) { pc[ord[x.tipo]] = mn(x.hora); tem++; } });
          if (tem >= 2 && pc[0] >= 0 && pc[3] >= 0) { r.prop = pc; r.txt = r.txt + ' · horários do celular'; }
        }
      } catch (e) {}
      var c = costumes[r.fid] || costume, p = r.prop.map(function (x) { return x >= 0 ? hh(x) : ''; });
      var cheio = p[1] && p[2];
      var t = (await hrTexto((r.nome ? r.nome + ' · ' : '') + r.data.slice(8) + '/' + r.data.slice(5, 7) + ': ' + r.txt + '\n\nConfira os horários (entrada, saída almoço, volta almoço, saída)' + (cheio ? '' : '\nSem almoço: só entrada e saída') + ':', p.filter(Boolean).join(' ')));
      if (t == null) return;
      var hs = String(t).match(/\d{1,2}[:h]?\d{0,2}/g) || [], mm = hs.map(function (x) { var q = /^(\d{1,2})[:h]?(\d{2})?$/.exec(x); return q ? (+q[1]) * 60 + (+(q[2] || 0)) : NaN; });
      var arr = mm.length >= 4 ? [mm[0], mm[1], mm[2], mm[3]] : mm.length === 2 ? [mm[0], NaN, NaN, mm[1]] : null;
      if (!arr) { toastP('Use 2 horários (entrada e saída) ou 4 (com o almoço)'); return; }
      var er = gravarLocal(r.fid, r.data, arr, 'Corrigido no ponto: ' + r.txt);
      if (er) { toastP(er); return; }
      toastP('✓ ' + r.data.slice(8) + '/' + r.data.slice(5, 7) + ' corrigido no relatório'); carregarProblemas(); recarregar();
    }
    // v34: um toque resolve a lista inteira:
    //  1) batida do celular aguardando → aprova   2) dia sem ponto ou com batida faltando que o CELULAR tem completo → lança do celular
    //  3) o que sobrar (ninguém sabe o horário) → a Helena pergunta ao funcionário no WhatsApp; a resposta dele chega para o senhor confirmar
    async function resolverTudo(bt) {
      if (!problemas.length) return;
      if (problemas.some(function (r) { return !r.plano; })) { toastP('Ainda conferindo o celular, toque de novo em 2 segundos'); return; }
      if (problemas.every(function (r) { return r.plano.acao === 'manual'; })) { toastP('Toque em cada linha do almoço e escolha o que aconteceu'); return; }
      var nA = problemas.filter(function (r) { return r.plano.acao === 'aprovar'; }).length, nL = problemas.filter(function (r) { return r.plano.acao === 'lancar'; }).length, nP = problemas.filter(function (r) { return r.plano.acao === 'perguntar'; }).length;
      if (!(await hrPergunta((nA ? '• Aprovar ' + nA + ' dia(s) batido(s) no celular\n' : '') + (nL ? '• Lançar ' + nL + ' dia(s) do celular\n' : '') + (nP ? '• Perguntar no WhatsApp sobre ' + nP + ' dia(s)\n' : '') + '\nConfirma?'))) return;
      if (bt) { bt.disabled = true; bt.textContent = 'Resolvendo…'; }
      var ok = 0, lan = 0, perg = 0, pergNomes = {};
      problemas.reduce(function (p, r) {
        return p.then(function () {
          var pt = r.porT || {};
          if (r.plano.acao === 'aprovar') return (r.cel || []).filter(function (b) { return b.status === 'pendente'; }).reduce(function (q, b) { return q.then(function () { return api('/bot/ponto/ajuste', { funcId: r.fid, data: r.data, id: b.id, acao: 'ok', motivo: 'Conferido pelo responsável' }); }); }, Promise.resolve()).then(function () { ok++; });
          if (r.plano.acao === 'manual') return; // v568: almoço curto: o dono corrige tocando na linha
          if (r.plano.acao === 'lancar') { if (!gravarLocal(r.fid, r.data, [mn(pt.entrada), pt.saida_almoco ? mn(pt.saida_almoco) : NaN, pt.volta_almoco ? mn(pt.volta_almoco) : NaN, mn(pt.saida)], 'Lançado do ponto do celular')) lan++; return; }
          return api('/bot/ponto/perguntar', { funcId: r.fid, data: r.data, falta: r.vazio ? ['entrada', 'saida_almoco', 'volta_almoco', 'saida'] : ((r.sug || []).map(function (x) { return x.tipo; })), troca: r.troca || {}, txt: r.txt })
            .then(function (j) { if (j && j.ok) { perg++; pergNomes[String(r.nome || 'funcionário')] = 1; } }).catch(function () {});
        });
      }, Promise.resolve())
        .then(function () { return Promise.resolve(typeof sincronizarAuto === 'function' ? sincronizarAuto(false) : null); })
        .then(function () {
          var partes = []; if (ok) partes.push(ok + ' aprovado(s)'); if (lan) partes.push(lan + ' lançado(s)'); if (perg) partes.push('perguntei a ' + Object.keys(pergNomes).join(', '));
          toastP(partes.length ? '✓ ' + partes.join(' · ') : 'Nada mudou');
          carregarProblemas(); carregar(); recarregar();
        })
        .catch(function (e) { if (bt) { bt.disabled = false; bt.textContent = 'Resolver'; } toastP(e.message); });
    }
    async function corrigirTodos() {
      var ok = problemas.filter(function (r) { return !r.vazio; }), vz = problemas.length - ok.length;
      if (!ok.length) { toastP('Os dias sem ponto precisam de você: toque em cada um (trabalhou ou faltou)'); return; }
      if (!(await hrPergunta('Corrigir ' + ok.length + ' dia(s) pelo horário de costume?\n\n' + ok.map(function (r) { return r.data.slice(8) + '/' + r.data.slice(5, 7) + (equipe ? ' ' + r.nome : '') + ': ' + r.prop.filter(function (x) { return x >= 0; }).map(hh).join(' · '); }).join('\n') + (vz ? '\n\n(' + vz + ' dia(s) sem ponto ficam para você decidir)' : '')))) return;
      var n = 0; ok.forEach(function (r) { if (!gravarLocal(r.fid, r.data, r.prop, 'Corrigido pelo horário de costume: ' + r.txt)) n++; });
      toastP('✓ ' + n + ' dia(s) corrigido(s) no relatório'); carregarProblemas(); recarregar();
    }
    async function marcarFalta(r) {
      if (!(await hrPergunta('Confirmar FALTA de ' + r.nome + ' em ' + r.data.slice(8) + '/' + r.data.slice(5, 7) + '? (desconta o dia)'))) return;
      var regs = regsLocais(), ex = null; Object.keys(regs).some(function (k) { var g = regs[k]; if (g && String(g.funcionarioId) === String(r.fid) && g.data === r.data) { ex = g; return true; } });
      var reg = ex || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: r.fid, data: r.data, destinoExtra: 'pagar', loteId: 'corr_' + r.data, criadoEm: new Date().toISOString() };
      reg.tipo = 'falta'; reg.entrada = ''; reg.saida = ''; reg.saidaAlmoco = ''; reg.voltaAlmoco = ''; reg.horas = 0; reg.extra = 0; reg.origem = 'manual'; reg.observacao = 'Falta confirmada (corrigir ponto)'; reg.atualizadoEm = new Date().toISOString();
      regs[reg.id] = reg; try { localStorage.setItem('hr_registros', JSON.stringify(regs)); if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (e) {}
      toastP('✓ Falta lançada'); carregarProblemas(); recarregar();
    }
    function perguntar(r) {
      var f = r.fid || d.querySelector('#crF').value;
      var fl = r.sug ? r.sug.map(function (x) { return x.tipo; }) : (r.vazio ? ['entrada', 'saida_almoco', 'volta_almoco', 'saida'] : /manhã/.test(r.txt) ? ['entrada', 'saida_almoco'] : /sem saída para/.test(r.txt) ? ['saida_almoco'] : /volta/.test(r.txt) ? ['volta_almoco'] : /almoço/.test(r.txt) ? ['saida_almoco', 'volta_almoco'] : /sem saída|entrada sem/.test(r.txt) ? ['saida'] : ['entrada']);
      api('/bot/ponto/perguntar', { funcId: f, data: r.data, falta: fl, troca: r.troca || {}, txt: r.txt }).then(function (j) { toastP(j.ok ? '📱 Perguntei a ' + (r.nome || 'ele') + ' no WhatsApp' : (j.error || 'Não consegui')); }).catch(function (e) { toastP(e.message); });
    }
    function aplicarSugestao(r) {
      if (r.fid) { d.querySelector('#crF').value = r.fid; costume = costumes[r.fid] || costume; }
      d.querySelector('#crD').value = r.data;
      carregar(function () {
        linhas.forEach(function (x) { if (x.id && r.troca[x.id]) x.tipo = r.troca[x.id]; });
        r.sug.forEach(function (sg) { linhas.push({ tipo: sg.tipo, hora: sg.hora, sugestao: true }); });
        linhas.sort(function (a, b) { return (mn(a.hora) || 9999) - (mn(b.hora) || 9999); });
        desenhar();
        if (!d.querySelector('#crM').value) d.querySelector('#crM').value = r.mot;
        d.querySelector('#crL').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    function avisoAoVivo() {
      var dt = d.querySelector('#crD').value, v = linhas.filter(function (x) { return !x.remover && x.hora; }).map(function (x) { return { id: x.id || 'n', tipo: x.tipo, hora: x.hora, status: 'ok' }; });
      var r = v.length ? analisar(v, dt) : null, AV = d.querySelector('#crAv');
      AV.textContent = r && r.txt.indexOf('aguardando') < 0 ? '⚠️ Ainda: ' + r.txt + (r.sug.length || Object.keys(r.troca).length ? ' — toque em "Sugerir" para completar.' : '') : (v.length ? '' : '');
      if (r && (r.sug.length || Object.keys(r.troca).length)) { var b = document.createElement('button'); b.textContent = 'Sugerir'; b.style.cssText = 'margin-left:8px;padding:4px 10px;border-radius:8px;border:1px solid ' + GOLD + ';background:none;color:' + GOLD + ';font-weight:700;'; b.onclick = function () { lerCampos(); r.data = dt; Object.keys(r.troca).forEach(function (id) { linhas.forEach(function (x) { if (x.id === id) x.tipo = r.troca[id]; }); }); r.sug.forEach(function (sg) { linhas.push({ tipo: sg.tipo, hora: sg.hora, sugestao: true }); }); linhas.sort(function (a, c) { return (mn(a.hora) || 9999) - (mn(c.hora) || 9999); }); desenhar(); if (!d.querySelector('#crM').value) d.querySelector('#crM').value = r.mot; }; AV.appendChild(b); }
    }
    function lerCampos() { d.querySelectorAll('#crL [data-i]').forEach(function (row) { var x = linhas[+row.getAttribute('data-i')]; x.tipo = row.querySelector('[data-k=tipo]').value; x.hora = row.querySelector('[data-k=hora]').value; }); }
    function carregar(cb) {
      var f = d.querySelector('#crF').value, dt = d.querySelector('#crD').value; d.querySelector('#crL').textContent = 'Carregando…';
      api('/bot/ponto/registros?leve=1&de=' + dt + '&ate=' + dt + '&funcId=' + encodeURIComponent(f)).then(function (j) {
        var l = ((j.dias || {})[dt] || {})[f] || [];
        recusadas = l.filter(function (b) { return b.status === 'recusada'; });
        linhas = l.filter(function (b) { return b.status !== 'recusada'; }).map(function (b) { return { id: b.id, tipo: b.tipo, hora: b.hora, tipo0: b.tipo, hora0: b.hora, status: b.status, horaOriginal: b.horaOriginal }; });
        desenhar(); if (typeof cb === 'function') cb();
      }).catch(function (e) { d.querySelector('#crL').textContent = e.message; });
    }
    d.querySelector('#crF').onchange = function () { costume = costumes[d.querySelector('#crF').value] || costume; carregar(); if (!equipe) carregarProblemas(); }; d.querySelector('#crD').onchange = function () { carregar(); };
    d.querySelector('#crP').onclick = function (ev) {
      var pv = ev.target.closest('[data-pv]'); if (pv) { var r = problemas[+pv.getAttribute('data-pv')]; try { if (d._abrirEd) d._abrirEd(true); if (r.fid && d.querySelector('#crF') && String(d.querySelector('#crF').value) !== String(r.fid)) d.querySelector('#crF').value = r.fid; } catch (e1) {} try { var cD = d.querySelector('#crD'); if (cD && cD.value !== r.data) { cD.value = r.data; carregar(); } } catch (e0) {} var box = d.querySelector('[data-pvbox="' + r.i + '"]'); if (box && box.innerHTML) { box.innerHTML = ''; return; } var alm = /almoço/.test(r.txt) && !r.vazio && r.prop && r.prop[0] >= 0 && r.prop[3] >= 0, bs = 'display:block;width:100%;text-align:left;padding:11px 12px;margin-top:6px;border-radius:10px;font-size:.8rem;font-weight:700;background:none;';
          if (box && alm) { box.innerHTML = '<div style="margin-top:8px;padding:10px;border-radius:10px;background:#1a1a24;"><div style="font-size:.76rem;color:#fff;">O que aconteceu no almoço de <b>' + esc(String(r.nome || 'dele')) + '</b> em ' + r.data.slice(8) + '/' + r.data.slice(5, 7) + '?</div>'
            + '<button data-pl="' + r.i + '" style="' + bs + 'border:1px solid #4ade80;color:#4ade80;">🍽 Almoçou aqui e continuou o serviço<br><span style="font-weight:400;font-size:.7rem;color:' + T3 + ';">conta direto ' + hh(r.prop[0]) + ' até ' + hh(r.prop[3]) + ', sem pausa</span></button>'
            + '<button data-pe="' + r.i + '" style="' + bs + 'border:1px solid ' + GOLD + ';color:' + GOLD + ';">⏰ Saiu para almoçar e esqueceu de bater<br><span style="font-weight:400;font-size:.7rem;color:' + T3 + ';">almoço ' + hh(r.prop[1]) + ' até ' + hh(r.prop[2]) + ' (horário de costume dele)</span></button>'
            + '<button data-pq="' + r.i + '" style="' + bs + 'border:1px solid ' + BD + ';color:#fff;">📱 Não sei: a Helena pergunta a ele</button></div>'; return; } // v569: almoço em 1 toque
          if (box) box.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;padding:8px;border-radius:10px;background:#1a1a24;"><span style="font-size:.74rem;color:#fff;margin-right:4px;"><b>' + r.data.slice(8) + '/' + r.data.slice(5, 7) + '</b>:</span><button data-pb="' + r.i + '" style="padding:6px 10px;border-radius:8px;border:1px solid #4ade80;background:none;color:#4ade80;font-weight:700;font-size:.72rem;">✓ Trabalhou</button><button data-pf="' + r.i + '" style="padding:6px 10px;border-radius:8px;border:1px solid #f87171;background:none;color:#f87171;font-weight:700;font-size:.72rem;">✗ Faltou</button><button data-pq="' + r.i + '" style="padding:6px 10px;border-radius:8px;border:1px solid ' + BD + ';background:none;color:#fff;font-size:.72rem;">📱 Perguntar</button></div>'; return; }
      var pa = ev.target.closest('[data-pa]'); if (pa) return aprovarDia(problemas[+pa.getAttribute('data-pa')], pa);
      var pl = ev.target.closest('[data-pl]'); if (pl) return almocoResolver(problemas[+pl.getAttribute('data-pl')], false); var pe = ev.target.closest('[data-pe]'); if (pe) return almocoResolver(problemas[+pe.getAttribute('data-pe')], true); var b = ev.target.closest('[data-pb]'); if (b) return corrigirLocal(problemas[+b.getAttribute('data-pb')]); var pf = ev.target.closest('[data-pf]'); if (pf) return marcarFalta(problemas[+pf.getAttribute('data-pf')]); var q = ev.target.closest('[data-pq]'); if (q) return perguntar(problemas[+q.getAttribute('data-pq')]); if (ev.target.closest('[data-todos]')) corrigirTodos(); if (ev.target.closest('[data-resolver]')) resolverTudo(ev.target.closest('[data-resolver]')); };
    d.querySelector('#crL').addEventListener('change', function () { lerCampos(); avisoAoVivo(); });
    d.querySelector('#crL').onclick = function (ev) { var b = ev.target.closest('[data-rm]'); if (!b) return; lerCampos(); var x = linhas[+b.getAttribute('data-rm')]; if (x.id) x.remover = true; else linhas.splice(+b.getAttribute('data-rm'), 1); desenhar(); };
    d.querySelector('#crAdd').onclick = function () { lerCampos(); var tem = linhas.filter(function (x) { return !x.remover; }).map(function (x) { return x.tipo; }); var prox = TP_OPT.map(function (o) { return o[0]; }).filter(function (t) { return tem.indexOf(t) < 0; })[0] || 'saida'; linhas.push({ tipo: prox, hora: '' }); desenhar(); };
    d.querySelector('#crC').onclick = function () { d.remove(); };
    d.querySelector('#crOk').onclick = function () {
      lerCampos();
      var f = d.querySelector('#crF').value, dt = d.querySelector('#crD').value, mot = d.querySelector('#crM').value.trim();
      var ops = [];
      linhas.forEach(function (x) {
        if (x.remover) ops.push({ funcId: f, data: dt, id: x.id, acao: 'remover', motivo: mot });
        else if (!x.id) { if (x.hora) ops.push({ funcId: f, data: dt, tipo: x.tipo, hora: x.hora, motivo: mot }); }
        else if (x.hora !== x.hora0 || x.tipo !== x.tipo0) ops.push({ funcId: f, data: dt, id: x.id, acao: 'editar', tipo: x.tipo, hora: x.hora, motivo: mot });
        else if (x.status === 'pendente') ops.push({ funcId: f, data: dt, id: x.id, acao: 'ok', motivo: mot });
      });
      if (linhas.some(function (x) { return !x.remover && !x.hora; })) { toastP('Preencha a hora de todas as batidas'); return; }
      if (!ops.length) { toastP('Nada mudou'); return; }
      if (!mot && ops.every(function (o) { return o.acao === 'ok'; })) { mot = 'Conferido pelo responsável'; ops.forEach(function (o) { o.motivo = mot; }); } // v29: só aprovar não pede motivo
      if (!mot) { toastP('Escreva o motivo da correção'); d.querySelector('#crM').focus(); return; }
      var bt = d.querySelector('#crOk'); bt.disabled = true; bt.textContent = 'Salvando…';
      ops.reduce(function (p, o) { return p.then(function () { return api('/bot/ponto/ajuste', o); }); }, Promise.resolve())
        .then(function () { toastP('✓ ' + ops.length + ' correção(ões) salva(s)'); bt.disabled = false; bt.textContent = 'Salvar correções'; d.querySelector('#crM').value = ''; carregar(); carregarProblemas(); recarregar(); try { sincronizarAuto && sincronizarAuto(true); } catch (e) {} })
        .catch(function (e) { bt.disabled = false; bt.textContent = 'Salvar correções'; toastP(e.message); });
    };
    // v28: na tela da equipe só a lista de erros (o editor de batidas do celular fica na tela de cada funcionário)
    if (equipe) { ['#crL', '#crAdd', '#crM', '#crOk', '#crAv'].forEach(function (q) { var el = d.querySelector(q); if (el) el.style.display = 'none'; }); var rowFD = d.querySelector('#crF').parentNode; rowFD.style.display = 'none'; d.querySelector('#crC').textContent = 'Fechar'; }
    else { var tit = document.createElement('div'); tit.style.cssText = 'font-size:.66rem;color:' + T3 + ';text-transform:uppercase;letter-spacing:.06em;margin:6px 0 6px;border-top:1px solid ' + BD + ';padding-top:10px;'; tit.textContent = '✎ Editar batidas de um dia  ›'; tit.style.cursor = 'pointer'; tit.style.color = GOLD; d.querySelector('#crAv').parentNode.insertBefore(tit, d.querySelector('#crAv'));
      // v35: o editor manual fica fechado (a lista + "Resolver" dá conta); abre ao tocar aqui ou numa linha
      var EDIT = ['#crAv', '#crL', '#crAdd', '#crM', '#crOk'], abrirEd = function (v) { EDIT.forEach(function (q) { var el = d.querySelector(q); if (el) el.style.display = v ? '' : 'none'; }); tit.textContent = (v ? '✎ Batidas do celular no dia escolhido  ⌄' : '✎ Editar batidas de um dia  ›'); d._edAberto = v; };
      abrirEd(!!data); if (data) setTimeout(function () { try { tit.scrollIntoView({ block: 'start' }); } catch (e) {} }, 900); /* v568: veio de um dia (✏️ na batida) → já mostra as batidas */ d.querySelector('#crC').textContent = 'Fechar'; tit.onclick = function () { abrirEd(!d._edAberto); }; d._abrirEd = abrirEd; }
    carregar(); carregarProblemas();
    // v33: puxa do celular os dias que ainda não entraram (até 25 dias) e refaz a lista sozinho
    try { Promise.resolve(sincronizarAuto(false)).then(function (st) { if (st !== null) { carregarProblemas(); try { recarregar(); } catch (e) {} } }); } catch (e) {}
  }
  function ajuste() {
    var opts = estado.funcs.map(function (f) { return '<option value="' + f.id + '">' + esc(f.nome) + '</option>'; }).join('');
    var inp = 'width:100%;padding:10px;border-radius:9px;border:1px solid ' + BD + ';background:#14141c;color:#fff;box-sizing:border-box;margin-bottom:8px;';
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.8);display:flex;align-items:flex-end;justify-content:center;';
    d.innerHTML = '<div style="width:100%;max-width:480px;background:#0d0d14;border-radius:16px 16px 0 0;padding:16px;color:#fff;font-family:Outfit,sans-serif;"><b style="color:' + GOLD + ';">✍️ Ajuste de ponto</b><div style="font-size:.72rem;color:' + T3 + ';margin:4px 0 12px;">Fica registrado como ajuste seu, com motivo. A batida original nunca é apagada.</div>'
      + '<select id="ajF" style="' + inp + '">' + opts + '</select><input id="ajD" type="date" value="' + hoje() + '" style="' + inp + '">'
      + '<select id="ajT" style="' + inp + '"><option value="entrada">Entrada</option><option value="saida_almoco">Saída almoço</option><option value="volta_almoco">Volta almoço</option><option value="saida" selected>Saída</option></select>'
      + '<input id="ajH" type="time" style="' + inp + '"><input id="ajM" placeholder="Motivo (ex.: esqueceu de bater a saída)" style="' + inp + '">'
      + '<div style="display:flex;gap:8px;"><button id="ajC" style="flex:1;padding:12px;border-radius:10px;border:1px solid ' + BD + ';background:none;color:#fff;">Cancelar</button><button id="ajOk" style="flex:2;padding:12px;border-radius:10px;border:none;background:' + GOLD + ';color:#000;font-weight:800;">Salvar ajuste</button></div></div>';
    document.body.appendChild(d);
    d.querySelector('#ajC').onclick = function () { d.remove(); };
    d.querySelector('#ajOk').onclick = function () {
      var b = { funcId: d.querySelector('#ajF').value, data: d.querySelector('#ajD').value, tipo: d.querySelector('#ajT').value, hora: d.querySelector('#ajH').value, motivo: d.querySelector('#ajM').value.trim() };
      if (!b.hora || !b.motivo) { toastP('Informe a hora e o motivo'); return; }
      api('/bot/ponto/ajuste', b).then(function () { d.remove(); toastP('✓ Ajuste salvo'); recarregar(); }).catch(function (e) { toastP(e.message); });
    };
  }
  // batidas → relatório no formato da importação (nome;data;entrada;saída;almoço início;almoço fim) → tela de conferência do RH
  function importar() {
    var de = document.getElementById('hpDe').value, ate = document.getElementById('hpAte').value;
    if (!de || !ate || de > ate) { toastP('Confira as datas'); return; }
    api('/bot/ponto/registros?de=' + de + '&ate=' + ate).then(async function (j) {
      var nomes = {}; (j.funcs || []).forEach(function (f) { nomes[f.id] = f.nome; });
      var linhas = [], pend = 0;
      Object.keys(j.dias || {}).sort().forEach(function (d) {
        var porF = j.dias[d];
        Object.keys(porF).forEach(function (fid) {
          var ok = porF[fid].filter(function (b) { if (b.status === 'pendente') pend++; return b.status === 'ok'; });
          if (!ok.length) return;
          var por = function (t) { var x = ok.filter(function (b) { return b.tipo === t; }); return x.length ? x : null; };
          var ent = (por('entrada') || [ok[0]])[0].hora;
          var sai = por('saida') ? por('saida').slice(-1)[0].hora : (ok.length >= 2 && ok[ok.length - 1].tipo !== 'saida_almoco' && ok[ok.length - 1].tipo !== 'entrada' ? ok[ok.length - 1].hora : '');
          var aI = por('saida_almoco') ? por('saida_almoco')[0].hora : '', aF = por('volta_almoco') ? por('volta_almoco')[0].hora : '';
          if (aI && !sai && !aF) { sai = aI; aI = ''; } // só entrada e "saída almoço": trata como saída (meio período)
          linhas.push([nomes[fid] || fid, d, ent, sai, aI, aF].join(';'));
        });
      });
      if (!linhas.length) { toastP('Nenhuma batida confirmada nesse período' + (pend ? ' (' + pend + ' aguardando sua confirmação)' : '')); return; }
      if (pend && !(await hrPergunta(pend + ' batida(s) ainda estão aguardando sua confirmação e NÃO vão entrar. Continuar mesmo assim?'))) return;
      if (typeof HR_IMPORT === 'undefined') { toastP('Módulo de importação do RH não carregou'); return; }
      var md = document.getElementById('hrPontoMd'); if (md) md.remove();
      HR_IMPORT.abrirImportacao();
      setTimeout(function () {
        var ta = document.getElementById('imp_texto');
        if (!ta) { toastP('Não achei a tela de importação'); return; }
        ta.value = 'nome;data;entrada;saida;almoco_inicio;almoco_fim\n' + linhas.join('\n');
        HR_IMPORT._processar();
      }, 350);
    }).catch(function (e) { toastP(e.message); });
  }

  // ── Lançamento automático no RH ─────────────────────────────────
  // Dia completo (entrada + saída confirmadas, nada aguardando) vira registro em hr_registros,
  // com o mesmo cálculo da importação (HR_IMPORT._calcDia / _classificarHE).
  // Nunca mexe em registro que veio de outro lugar (relógio, manual); só atualiza os dele.
  function min(h) { var m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? (+m[1]) * 60 + (+m[2]) : NaN; }
  function diaMenos(n) { var x = new Date(hoje() + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); }
  function resumo(lista) {
    var ok = lista.filter(function (b) { return b.status === 'ok'; });
    var pend = lista.filter(function (b) { return b.status === 'pendente'; }).length;
    var por = function (t) { return ok.filter(function (b) { return b.tipo === t; }); };
    var e = por('entrada'), s = por('saida'), aI = por('saida_almoco'), aF = por('volta_almoco');
    return { ent: e.length ? e[0].hora : '', sai: s.length ? s[s.length - 1].hora : '', aI: aI.length ? aI[0].hora : '', aF: aF.length ? aF[aF.length - 1].hora : '', pend: pend, semAlm: lista.some(function (b) { return b.semAlmoco; }), n: ok.length };
  }
  function lerJ(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  // v38: manda para o bot o período de pagamento (decêndio/quinzena), as horas esperadas de cada dia e os
  // dias já lançados no RH (valores oficiais) de cada funcionário — o app dele mostra o resumo com isso.
  // feriado nacional sem ponto é folga: não é pendência, não vira falta e a Helena não pergunta à equipe (02/01/2027)
  function folgaFer(dt, r) { try { return !(r && (r.entrada || r.saida || r.tipo === 'falta')) && !!HR_RELATORIO_PONTO.feriadoSemPonto(dt); } catch (e) { return false; } }
  function periodoAtual(fid) {
    var per = null;
    try { per = window.HR_FUNC && HR_FUNC._periodoDecendioAtual ? HR_FUNC._periodoDecendioAtual(fid) : null; } catch (e) {}
    if (!per || !per.di || !per.df) { var h = hoje(), d = +h.slice(8), u = new Date(+h.slice(0, 4), +h.slice(5, 7), 0).getDate(), n = d <= 10 ? 1 : d <= 20 ? 2 : 3; per = { label: n + 'º decêndio', di: h.slice(0, 8) + (n === 1 ? '01' : n === 2 ? '11' : '21'), df: h.slice(0, 8) + (n === 1 ? '10' : n === 2 ? '20' : String(u)) }; }
    return per;
  }
  // período anterior (o que acabou de fechar): mesmo tipo do atual (decêndio ou quinzena)
  function periodoAnterior(per) {
    var x = new Date(per.di + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1);
    var dd = x.getUTCDate(), mm = x.toISOString().slice(0, 8), ult = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
    if (/quinzena/i.test(per.label || '')) return dd <= 15 ? { label: '1ª quinzena', di: mm + '01', df: mm + '15' } : { label: '2ª quinzena', di: mm + '16', df: mm + ult };
    return dd <= 10 ? { label: '1º decêndio', di: mm + '01', df: mm + '10' } : dd <= 20 ? { label: '2º decêndio', di: mm + '11', df: mm + '20' } : { label: '3º decêndio', di: mm + '21', df: mm + ult };
  }
  // v41: o relatório que vai no WhatsApp é o PDF do RH (o mesmo de sempre), gerado aqui e mandado para o bot
  function blob64(b) { return new Promise(function (ok, er) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = er; r.readAsDataURL(b); }); }
  var gerandoPdf = false;
  function enviarPdfs(opts) {
    opts = opts || {};
    if (!bot() || gerandoPdf || typeof HR_RELATORIO_PONTO === 'undefined' || !HR_RELATORIO_PONTO.gerarParaBot) return Promise.resolve({});
    gerandoPdf = true;
    var res = {};
    return api('/bot/ponto/relatorios').then(function (info) {
      if (!opts.forcar && info.relAuto === false) return;
      var lista = funcsRH().filter(function (f) { return !opts.funcId || f.id === opts.funcId; });
      var seq = Promise.resolve();
      lista.forEach(function (f) {
        seq = seq.then(function () {
          var at = periodoAtual(f.id), per = opts.qual === 'atual' ? at : periodoAnterior(at);
          // v19: no ÚLTIMO dia do período, depois do expediente (17h; meio período: 12h), o período atual já fechou — manda no mesmo dia (dia de pagamento)
          if (!opts.qual && hoje() === at.df) { var hh = new Date().getHours(), exU = null; try { var e0 = lerJ('hr_excecoes'); Object.keys(e0).some(function (k) { if (e0[k] && e0[k].data === at.df) { exU = e0[k]; return true; } }); } catch (e) {} var folgaU = exU && exU.tipo === 'feriado' && !exU.meioperiodo, meioU = exU && exU.tipo === 'feriado' && exU.meioperiodo; if (folgaU || hh >= (meioU || new Date().getDay() === 6 ? 12 : 17)) per = at; }
          var chave = 'hr_relpdf_' + f.id + '_' + per.df;
          if (!opts.forcar && !opts.regerar && (localStorage.getItem(chave) || (info.rel && info.rel[f.id] && info.rel[f.id].df === per.df))) return;
          if (!opts.forcar && (Date.now() - new Date(per.df + 'T23:59:00-03:00').getTime() > 6 * 86400000)) return; // período velho: não manda sozinho
          var temReg = Object.keys(lerJ('hr_registros')).some(function (k) { var g = lerJ('hr_registros')[k]; return g && String(g.funcionarioId) === String(f.id) && g.data >= per.di && g.data <= per.df; });
          if (!temReg) { res[f.id] = 'sem registros no período'; return; }
          return Promise.race([HR_RELATORIO_PONTO.gerarParaBot(f.id, per.di, per.df, info.bot || ''), new Promise(function (_, er) { setTimeout(function () { er(new Error('demorou')); }, 40000); })])
            .then(function (r) {
              // trava: dia de trabalho sem registro (falta ou relógio não importado) não sai sozinho — o dono confere e manda
              var vaziosIso = (r.dias || []).filter(function (d) { return d.esp > 0 && !(d.trab > 0) && d.tipo !== 'feriado' && d.tipo !== 'acordo' && d.tipo !== 'abonado' && d.tipo !== 'falta'; }).map(function (d) { return d.data; });
              var vazios = vaziosIso.map(function (d) { return d.slice(8) + '/' + d.slice(5, 7); });
              if (vazios.length && !opts.forcar) {
                var ka = 'hr_relpdf_aviso_' + f.id + '_' + per.df;
                if (!localStorage.getItem(ka)) { try { localStorage.setItem(ka, '1'); } catch (e) {} api('/bot/ponto/aviso-dono', { texto: '📋 Não mandei o relatório de ponto do ' + per.label + ' de *' + f.nome + '*: tem dia de trabalho sem registro (' + vazios.join(', ') + '). Se o senhor lançar esses dias no RH, o relatório sai sozinho na próxima vez que abrir o app (não precisa fazer mais nada). Se foi falta mesmo, toque em *Reenviar* no RH → Ponto e ajustes → Relatório de horas.' , funcId: f.id, dias: vaziosIso }).catch(function () {}); }
                throw new Error('dias sem registro: ' + vazios.join(', '));
              }
              return blob64(r.blob).then(function (b64) { return { r: r, b64: b64 }; });
            })
            .then(function (x) { return api('/bot/ponto/relatorio-pdf', { funcId: f.id, di: per.di, df: per.df, label: per.label, arquivo: x.r.fileName, pdf: x.b64, valor: x.r.valor, status: x.r.status, fin: x.r.fin, dias: x.r.dias, enviarAgora: !!opts.forcar }); })
            .then(function (j) { try { localStorage.setItem(chave, String(Date.now())); } catch (e) {} res[f.id] = j.via || 'guardado (sai às 8h)'; })
            .catch(function (e) { res[f.id] = 'erro: ' + e.message; console.warn('[HRPonto] PDF', f.nome, e); });
        });
      });
      return seq;
    }).catch(function (e) { console.warn('[HRPonto] relatórios', e); })
      .then(function () { gerandoPdf = false; return res; });
  }
  var ultResumo = '', ultResumoEm = 0;
  function enviarResumo(forcar) {
    if (!bot() || typeof HR_IMPORT === 'undefined' || !HR_IMPORT._jornadaEsperada) return Promise.resolve();
    var regs = lerJ('hr_registros'), out = {};
    var porFD = {}; Object.keys(regs).forEach(function (k) { var g = regs[k]; if (g && g.funcionarioId != null && g.data) { var c = String(g.funcionarioId) + '|' + g.data; if (!porFD[c]) porFD[c] = g; } });
    funcsRH().forEach(function (f) {
      var per = periodoAtual(f.id);
      var montar = function (P) {
        var dias = {}, d = P.di, guard = 0;
        while (d <= P.df && guard++ < 31) {
          var esp = 0; try { esp = HR_IMPORT._jornadaEsperada(d, f.id) || 0; } catch (e) {}
          var o = { esp: esp }, g = porFD[f.id + '|' + d];
          if (g && g.entrada && g.saida && parseFloat(g.horas) > 0) o.reg = { e: g.entrada || '', ai: g.saidaAlmoco || '', af: g.voltaAlmoco || '', s: g.saida || '', h: parseFloat(g.horas) || 0, x: parseFloat(g.extra) || 0 };
          else if (folgaFer(d, g)) o.esp = 0;
          dias[d] = o;
          var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); d = x.toISOString().slice(0, 10);
        }
        return { label: P.label || '', di: P.di, df: P.df, dias: dias };
      };
      var ant = periodoAnterior(per);
      out[f.id] = montar(per); out[f.id].anterior = montar(ant);
    });
    var txt = JSON.stringify(out);
    if (!forcar && txt === ultResumo && Date.now() - ultResumoEm < 30 * 60000) return Promise.resolve();
    return api('/bot/ponto/resumo', { funcs: out }).then(function () { ultResumo = txt; ultResumoEm = Date.now(); }).catch(function (e) { console.warn('[HRPonto] resumo', e); });
  }
  // v46: vales pedidos pelo WhatsApp e aprovados pelo dono entram no RH (tipo vale, desconta no decêndio atual)
  function lancarVales() {
    if (!bot() || !window.HR_FUNC || !HR_FUNC.registrarPagamento) return Promise.resolve(0);
    return api('/bot/ponto/vales').then(function (j) {
      var ok = [], funcs = lerJ('hr_funcionarios');
      (j.vales || []).forEach(function (v) {
        var chave = 'hr_vale_lancado_' + v.id;
        if (localStorage.getItem(chave)) { ok.push(v.id); return; }
        if (!funcs[v.funcId]) return;
        var per = null; try { per = HR_FUNC._periodoDecendioAtual ? HR_FUNC._periodoDecendioAtual(v.funcId) : null; } catch (e) {}
        var r = HR_FUNC.registrarPagamento({ id: 'vale_' + v.id, funcionarioId: v.funcId, data: v.data || hoje(), valor: v.valor, tipo: 'vale', forma: 'pix', obs: 'Vale pedido pelo WhatsApp' + (v.motivo ? ': ' + String(v.motivo).slice(0, 80) : ''), descontarDecendio: per && per.num ? per.num : null, descontarMes: (v.data || hoje()).slice(0, 7) });
        if (r && r.ok !== false) { try { localStorage.setItem(chave, String(Date.now())); } catch (e) {} ok.push(v.id); }
      });
      if (!ok.length) return 0;
      return api('/bot/ponto/vales-ok', { ids: ok }).then(function () { toastP('💸 ' + ok.length + ' vale(s) do WhatsApp lançado(s) no RH'); return ok.length; });
    }).catch(function (e) { console.warn('[HRPonto] vales', e); return 0; });
  }
  var sincronizando = false;
  // v16: folga / meio período combinados pelo WhatsApp viram exceção do RH (banco de horas e relatórios)
  var excEm = 0;
  function sincExcecoesBot() {
    if (!bot() || Date.now() - excEm < 5 * 60000) return Promise.resolve();
    excEm = Date.now();
    return api('/bot/ponto/config').then(function (j) {
      var lst = (j && j.cfg && j.cfg.excBot) || [], excs = lerJ('hr_excecoes'), mudou = false, vistos = {};
      lst.forEach(function (x) {
        if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x.data || '')) return;
        var id = 'bot_' + x.data; vistos[id] = 1;
        var novo = null;
        if (x.tipo === 'folga') novo = { id: id, data: x.data, tipo: 'feriado', meioperiodo: false, descricao: 'Folga combinada pelo WhatsApp' };
        else if (x.tipo === 'meio') {
          var mn = function (t) { var p = String(t || '').split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
          var dur = Math.max(0, mn(x.s) - mn(x.e));
          novo = { id: id, data: x.data, tipo: 'feriado', meioperiodo: true, jornadaMin: dur || 0, horEntrada: x.e || '', horSaida: x.s || '', descricao: 'Meio período ' + (x.e || '') + '–' + (x.s || '') + ' (WhatsApp)' };
        }
        else if (x.tipo === 'normal' && HR_RELATORIO_PONTO.feriadoNome && HR_RELATORIO_PONTO.feriadoNome(x.data)) novo = { id: id, data: x.data, tipo: 'declarado', descricao: 'Feriado com trabalho combinado pelo WhatsApp' };
        if (novo && JSON.stringify(excs[id]) !== JSON.stringify(novo)) { excs[id] = novo; mudou = true; }
        if (!novo && excs[id]) { delete excs[id]; mudou = true; }
      });
      Object.keys(excs).forEach(function (k) { if (/^bot_/.test(k) && !vistos[k] && excs[k].data >= hoje()) { delete excs[k]; mudou = true; } });
      if (mudou) { localStorage.setItem('hr_excecoes', JSON.stringify(excs)); try { if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (e) {} }
    }).catch(function () {});
  }
  // v17: ficha da equipe (telefone, cargo, aniversário, admissão, férias) vai ao bot; o que o dono mudar pelo WhatsApp volta para cá
  var eqEm = 0, eqHash = '';
  function sincEquipeBot(forcar) {
    if (!bot() || (!forcar && Date.now() - eqEm < 10 * 60000)) return Promise.resolve();
    eqEm = Date.now();
    var raw = lerJ('hr_funcionarios');
    var lista = Object.keys(raw).map(function (k) { var f = raw[k]; if (f && f.id == null) f.id = k; return f; })
      .filter(function (f) { return f && f.nome && f.ativo !== false; })
      .map(function (f) { return { id: String(f.id), nome: String(f.nome).trim(), tel: String(f.telefone || f.tel || '').replace(/\D/g, ''), cargo: f.cargo || '', nasc: f.nascimento || '', adm: f.admissao || '', fIni: f.feriasInicio || '', fFim: f.feriasFim || '', ferias: f.ativo === 'ferias', socio: !!f.socio, temCpf: !!f.cpf, temPix: !!f.pix, temBanco: !!f.banco, temFoto: !!f.foto }; }); // v29: só diz SE tem (o bot pergunta o que falta)
    var h = JSON.stringify(lista);
    return api('/bot/ponto/equipe', { funcs: h === eqHash && !forcar ? [] : lista }).then(function (j) {
      eqHash = h;
      var eds = (j && j.edits) || []; if (!eds.length) return;
      var CAMPO = { tel: 'telefone', nasc: 'nascimento', adm: 'admissao', fIni: 'feriasInicio', fFim: 'feriasFim', cargo: 'cargo', nome: 'nome', cpf: 'cpf', pix: 'pix', banco: 'banco', foto: 'foto' }, feitos = [];
      eds.forEach(function (e) {
        var f = raw[e.funcId] || Object.keys(raw).map(function (k) { return raw[k]; }).filter(function (x) { return x && String(x.id) === String(e.funcId); })[0];
        if (f) Object.keys(e.muda || {}).forEach(function (k) { if (CAMPO[k]) f[CAMPO[k]] = e.muda[k]; });
        feitos.push(e.id);
      });
      localStorage.setItem('hr_funcionarios', JSON.stringify(raw)); try { if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (e) {}
      eqHash = '';
      return api('/bot/ponto/equipe/ok', { ids: feitos });
    }).catch(function () {});
  }
  window.HRPontoEquipe = sincEquipeBot;
  setTimeout(function () { sincEquipeBot(true); }, 20000);
  function sincronizarAuto(avisar) {
    sincExcecoesBot(); sincEquipeBot(false);
    if (!bot() || sincronizando) return Promise.resolve(null);
    if (typeof HR_IMPORT === 'undefined' || !HR_IMPORT._calcDia) return lancarVales().then(function () { return null; }); // v46: vales não dependem do cálculo
    sincronizando = true;
    return api('/bot/ponto/registros?de=' + diaMenos(25) + '&ate=' + hoje()).then(function (j) { // v33: 25 dias (período atual + o anterior, que costuma ser pago depois) · v22: 12 dias (o decêndio inteiro) — correção de dia antigo do período também entra
      var regs = lerJ('hr_registros'), funcs = lerJ('hr_funcionarios'), r = { novos: 0, atualizados: 0, incompletos: [], pendentes: 0, aguardando: [], divergentes: [], partidas: [] };
      var nomes = {}; (j.funcs || []).forEach(function (f) { nomes[f.id] = f.nome; });
      var CF = (typeof CFG !== 'undefined' && CFG) ? CFG : {};
      Object.keys(j.dias || {}).sort().forEach(function (d) {
        Object.keys(j.dias[d]).forEach(function (fid) {
          var x = resumo(j.dias[d][fid]); r.pendentes += x.pend;
          if (!x.n) return;
          var nome = (nomes[fid] || fid).split(' ')[0];
          if (x.pend) { r.incompletos.push(nome + ' ' + d.slice(8) + '/' + d.slice(5, 7) + ': batida aguardando o senhor'); r.aguardando.push(String(fid) + '|' + d); return; }
          // v18: só entrada + "saída almoço" e o dia acabou (meio período, feriado, foi embora no almoço): a 2ª batida é a SAÍDA.
          // Antes o dia ficava de fora e aparecia como falta de 4h/8h (ex.: sexta 20/11, meio período).
          if (x.ent && !x.sai && x.aI && !x.aF) {
            var excD = null; try { var ex0 = lerJ('hr_excecoes'); Object.keys(ex0).some(function (k) { var e0 = ex0[k]; if (e0 && e0.data === d) { excD = e0; return true; } }); } catch (e) {}
            var hAgora = new Date().getHours(), meio = !!(excD && excD.tipo === 'feriado' && excD.meioperiodo);
            if (d < hoje() || meio || hAgora >= 17) { if (!meio && !excD) r.incompletos.push(nome + ' ' + d.slice(8) + '/' + d.slice(5, 7) + ': só entrada e saída do almoço — lancei ' + x.aI + ' como saída'); x.sai = x.aI; x.aI = ''; }
          }
          if (!x.ent || !x.sai) { if (d < hoje()) r.partidas.push(String(fid) + '|' + d); if (d < hoje()) r.incompletos.push(nome + ' ' + d.slice(8) + '/' + d.slice(5, 7) + ': falta ' + (x.ent ? 'a saída' : 'a entrada')); return; }
          if ((x.aI && !x.aF) || (!x.aI && x.aF)) { if (d < hoje()) r.partidas.push(String(fid) + '|' + d); if (d < hoje()) r.incompletos.push(nome + ' ' + d.slice(8) + '/' + d.slice(5, 7) + ': almoço com uma batida só'); return; }
          if (!funcs[fid]) return; // funcionário não existe mais no RH
          var e = min(x.ent), s = min(x.sai), alm = (x.aI && x.aF) ? Math.max(0, min(x.aF) - min(x.aI)) : 0;
          var sl = ((j.saidas || {})[d] || {})[fid] || [], fora = 0, foraAb = 0; // v131: saída no expediente (desconta, a não ser atestado aceito)
          sl.forEach(function (z) { var mm = +z.min || 0; if (z.atestado === 'aceito') foraAb += mm; else fora += mm; });
          var v = HR_IMPORT._validarJornada ? HR_IMPORT._validarJornada(e, s, alm) : { valido: s > e };
          if (!v.valido || !(s > e)) { r.incompletos.push(nome + ' ' + d.slice(8) + '/' + d.slice(5, 7) + ': horário estranho' + (v.motivo ? ' (' + v.motivo + ')' : '')); return; }
          var existe = null;
          Object.keys(regs).some(function (k) { var g = regs[k]; if (g && String(g.funcionarioId) === String(fid) && g.data === d) { existe = g; return true; } });
          // v33: registro de outro lugar mas VAZIO (sem entrada/saída, não é falta/abono/folga) não vale mais que o celular → o celular preenche
          var vazioOutro = existe && existe.origem !== 'ponto-celular' && !existe.entrada && !existe.saida && !(+existe.horas > 0) && (!existe.tipo || existe.tipo === 'normal');
          if (existe && existe.origem !== 'ponto-celular' && !vazioOutro) { if (!existe.entrada && !existe.saida && !(+existe.horas > 0) && existe.tipo !== 'abonado') r.divergentes.push(String(fid) + '|' + d); return; } // veio de outro lugar com horário: não mexe (v667: no RH está sem horas, mas ele bateu → o relatório avisa em vez de descontar)
          if (vazioOutro) existe.origem = 'ponto-celular';
          if (existe && existe.entrada === x.ent && existe.saida === x.sai && (existe.saidaAlmoco || '') === x.aI && (existe.voltaAlmoco || '') === x.aF && (+existe.foraMin || 0) === fora && (+existe.foraAbonadoMin || 0) === foraAb) return;
          var c = HR_IMPORT._calcDia(e, s, d, alm + fora, fid);
          var cls = HR_IMPORT._classificarHE ? HR_IMPORT._classificarHE({ data: d, extra: c.extra, funcId: fid, entrada: x.ent, saida: x.sai }) : { extra50: 1, extra200: 0 };
          var tipo = (cls.extra200 > 0 && cls.extra50 === 0) ? ((CF.feriados && CF.feriados.indexOf(d) >= 0 && !(CF.diasEspeciais && CF.diasEspeciais.indexOf(d) >= 0)) ? 'feriado' : 'especial') : 'normal';
          var agora = new Date().toISOString();
          var reg = existe || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: fid, data: d, destinoExtra: 'pagar', producao: '', instalacao: '', ieo: '', origem: 'ponto-celular', loteId: 'pontocel_' + d, criadoEm: agora };
          reg.entrada = x.ent; reg.saida = x.sai; reg.saidaAlmoco = x.aI; reg.voltaAlmoco = x.aF;
          reg.semAlmocoConfirmado = !!reg.semAlmocoConfirmado || (!!x.semAlm && !x.aI); // v569: o dono disse no WhatsApp que almoçou na empresa
          reg.horas = parseFloat((c.trab / 60).toFixed(4)); reg.extra = parseFloat((c.extra / 60).toFixed(4)); reg.tipoExtra = tipo;
          reg.foraMin = fora; reg.foraAbonadoMin = foraAb;
          reg.observacao = 'Ponto pelo celular' + (x.aI ? '' : ' · sem batida de almoço') + (fora ? ' · saída no expediente: ' + fora + ' min descontados' : '') + (foraAb ? ' · saída com atestado: ' + foraAb + ' min (não desconta)' : '') + (existe ? ' · atualizado' : '');
          reg.atualizadoEm = agora;
          regs[reg.id] = reg; if (existe) r.atualizados++; else r.novos++;
        });
      });
      // v85: faltas justificadas (atestado) aprovadas no ponto pelo celular → dia abonado no RH (sem jornada, não desconta)
      Object.keys(j.abonos || {}).forEach(function (d) {
        Object.keys(j.abonos[d]).forEach(function (fid) {
          if (!funcs[fid]) return;
          var ab = j.abonos[d][fid] || {}, existe = null;
          Object.keys(regs).some(function (k) { var g = regs[k]; if (g && String(g.funcionarioId) === String(fid) && g.data === d) { existe = g; return true; } });
          if (existe && (existe.origem !== 'ponto-celular' || existe.tipo === 'abonado' || existe.entrada)) return; // já tem dia lançado
          var agora = new Date().toISOString();
          var reg = existe || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: fid, data: d, destinoExtra: 'pagar', producao: '', instalacao: '', ieo: '', origem: 'ponto-celular', loteId: 'pontocel_' + d, criadoEm: agora };
          reg.tipo = 'abonado'; reg.entrada = ''; reg.saida = ''; reg.saidaAlmoco = ''; reg.voltaAlmoco = ''; reg.horas = 0; reg.extra = 0; reg.tipoExtra = 'normal';
          reg.motivoAbono = String(ab.motivo || '').slice(0, 120); reg.observacao = 'Falta abonada (ponto pelo celular)' + (reg.motivoAbono ? ': ' + reg.motivoAbono : '');
          reg.atualizadoEm = agora; regs[reg.id] = reg; r.novos++;
        });
      });
      if (r.novos || r.atualizados) {
        localStorage.setItem('hr_registros', JSON.stringify(regs));
      }
      var st = { em: new Date().toISOString(), novos: r.novos, atualizados: r.atualizados, incompletos: r.incompletos, pendentes: r.pendentes, aguardando: r.aguardando, divergentes: r.divergentes, partidas: r.partidas };
      try { localStorage.setItem('hr_ponto_sync', JSON.stringify(st)); } catch (e) {}
      estado.ultimoSync = st;
      if (avisar && (r.novos || r.atualizados)) toastP('📱 Ponto: ' + (r.novos ? r.novos + ' dia(s) lançado(s) no RH' : '') + (r.novos && r.atualizados ? ' · ' : '') + (r.atualizados ? r.atualizados + ' atualizado(s)' : ''));
      var pg = document.getElementById('hrPontoCard');
      if ((r.novos || r.atualizados) && pg && window.HR_FUNC && HR_FUNC.renderPaginaFuncionarios) HR_FUNC.renderPaginaFuncionarios();
      else cartao();
      return r;
    }).catch(function (e) { console.warn('[HRPonto] sync', e); return null; })
      .then(function (r) { sincronizando = false; return lancarVales().then(function () { return enviarResumo(); }).then(function () { return enviarPdfs(); }).then(function () { return r; }); });
  }

  // ── Cartão no topo do RH: quem está trabalhando agora + avisos ───
  function cardRH() {
    if (!bot()) return '<div id="hrPontoCard" onclick="HRPonto.abrir()" style="margin:12px 16px 0;padding:13px 14px;border:1.5px dashed rgba(201,168,76,.4);border-radius:13px;cursor:pointer;font-size:.8rem;color:' + T2 + ';">📱 <b style="color:' + GOLD + ';">Ponto pelo celular</b><br><span style="color:' + T3 + ';">Configure o WhatsApp Bot (Configurações) para ligar o ponto pelo celular.</span></div>';
    return '<div id="hrPontoCard" style="margin:12px 16px 0;padding:13px 14px;background:rgba(201,168,76,.06);border:1.5px solid rgba(201,168,76,.3);border-radius:13px;">'
      + '<div style="display:flex;align-items:center;gap:8px;"><span style="font-size:1.1rem;">📱</span><b style="flex:1;color:' + GOLD + ';font-size:.86rem;">Ponto de hoje</b>'
      + '<button onclick="HRPonto.abrir()" style="padding:7px 11px;border-radius:9px;border:1px solid ' + BD + ';background:none;color:' + T2 + ';font-size:.7rem;font-weight:600;cursor:pointer;font-family:Outfit,sans-serif;">⚙️ Ajustes</button></div>'
      + '<button onclick="HRPonto.conferir()" style="display:block;width:100%;margin-top:10px;padding:13px;border-radius:12px;border:none;background:' + GOLD + ';color:#000;font-weight:800;font-size:.9rem;cursor:pointer;font-family:Outfit,sans-serif;">✅ Conferir ponto da equipe</button>'
      + '<div id="hrPontoCardCorpo" style="font-size:.78rem;color:' + T3 + ';margin-top:8px;">Carregando…</div></div>';
  }
  // ═══ v571: CONFERIR PONTO — uma tela só, uma pergunta por dia, botões grandes. Substitui o "Corrigir horários" no dia a dia. ═══
  function conferir() {
    var old = document.getElementById('hpConf'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'hpConf';
    d.style.cssText = 'position:fixed;inset:0;z-index:9996;background:#0b0b11;overflow:auto;font-family:Outfit,sans-serif;color:#fff;';
    d.innerHTML = '<div style="max-width:520px;margin:0 auto;padding:16px 14px 40px;">'
      + '<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;"><button id="cfX" style="width:40px;height:40px;border-radius:12px;border:1px solid ' + BD + ';background:none;color:#fff;font-size:1.1rem;">←</button><b style="font-size:1.15rem;flex:1;">Conferir ponto</b></div>'
      + '<div style="font-size:.8rem;color:' + T3 + ';margin:0 0 14px 50px;">Responda cada pergunta com um toque. O pagamento já sai certo.</div>'
      + '<div id="cfL" style="font-size:.85rem;color:' + T3 + ';">Conferindo…</div></div>';
    document.body.appendChild(d);
    d.querySelector('#cfX').onclick = function () { d.remove(); try { recarregar(); } catch (e) {} };
    var mn = function (h) { var m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? (+m[1]) * 60 + (+m[2]) : NaN; };
    var hh = function (x) { x = Math.max(0, Math.min(1439, Math.round(x))); return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
    var DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    var dtTxt = function (x) { return DS[new Date(x + 'T12:00:00').getDay()] + ', ' + x.slice(8) + '/' + x.slice(5, 7); };
    var fs = funcsRH(), regs = {}, itens = [];
    function regsLer() { try { regs = (window.HR_FUNC && HR_FUNC.getRegistros) ? HR_FUNC.getRegistros() : lerJ('hr_registros'); } catch (e) { regs = lerJ('hr_registros'); } regs = regs || {}; }
    function regDe(fid, dt) { var r = null; Object.keys(regs).some(function (k) { var g = regs[k]; if (g && String(g.funcionarioId) === String(fid) && g.data === dt) { r = g; return true; } }); return r; }
    function esp(dt, fid) { try { return (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._jornadaEsperada) ? (HR_IMPORT._jornadaEsperada(dt, fid) || 0) : (new Date(dt + 'T12:00:00').getDay() === 0 ? 0 : new Date(dt + 'T12:00:00').getDay() === 6 ? 240 : 480); } catch (e) { return 0; } }
    function costume(fid) { // horário de costume pelo próprio relatório dele
      var c = { e: [], ai: [], af: [], s: [] }; Object.keys(regs).forEach(function (k) { var g = regs[k]; if (!g || String(g.funcionarioId) !== String(fid)) return; var e = mn(g.entrada), ai = mn(g.saidaAlmoco), af = mn(g.voltaAlmoco), s = mn(g.saida); if (e < 600) c.e.push(e); if (ai >= 600 && ai <= 810 && af - ai >= 30) { c.ai.push(ai); c.af.push(af); } if (s >= 900) c.s.push(s); });
      var med = function (a, p) { if (a.length < 2) return p; a.sort(function (x, y) { return x - y; }); return a[Math.floor(a.length / 2)]; };
      return { e: med(c.e, 420), ai: med(c.ai, 720), af: med(c.af, 800), s: med(c.s, 1020) };
    }
    function gravar(fid, dt, t, obs) { // t = [entrada, saídaAlm, voltaAlm, saída] em minutos
      var ex = regDe(fid, dt), e = t[0], ai = t[1], af = t[2], sa = t[3], alm = (ai >= 0 && af > ai) ? af - ai : 0;
      if (!(e >= 0) || !(sa > e)) return 'Horário inválido';
      var c = (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._calcDia) ? HR_IMPORT._calcDia(e, sa, dt, alm, fid) : { trab: sa - e - alm, extra: 0 };
      var cls = (typeof HR_IMPORT !== 'undefined' && HR_IMPORT._classificarHE) ? HR_IMPORT._classificarHE({ data: dt, extra: c.extra, funcId: fid, entrada: hh(e), saida: hh(sa) }) : { extra50: 1, extra200: 0 };
      var reg = ex || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: fid, data: dt, destinoExtra: 'pagar', producao: '', instalacao: '', ieo: '', loteId: 'conf_' + dt, criadoEm: new Date().toISOString() };
      reg.entrada = hh(e); reg.saida = hh(sa); reg.saidaAlmoco = alm ? hh(ai) : ''; reg.voltaAlmoco = alm ? hh(af) : ''; reg.semAlmocoConfirmado = !alm;
      reg.horas = +(c.trab / 60).toFixed(4); reg.extra = +((c.extra || 0) / 60).toFixed(4); reg.tipo = (reg.tipo === 'falta' || reg.tipo === 'abonado' || !reg.tipo) ? 'normal' : reg.tipo; reg.tipoExtra = (cls.extra200 > 0 && cls.extra50 === 0) ? 'especial' : 'normal';
      reg.origem = 'manual'; reg.observacao = obs; reg.atualizadoEm = new Date().toISOString();
      var all = lerJ('hr_registros'); all[reg.id] = reg; try { localStorage.setItem('hr_registros', JSON.stringify(all)); if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (er) { return er.message; }
      return '';
    }
    function falta(fid, dt) {
      var ex = regDe(fid, dt), reg = ex || { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funcionarioId: fid, data: dt, destinoExtra: 'pagar', loteId: 'conf_' + dt, criadoEm: new Date().toISOString() };
      reg.tipo = 'falta'; reg.entrada = ''; reg.saida = ''; reg.saidaAlmoco = ''; reg.voltaAlmoco = ''; reg.horas = 0; reg.extra = 0; reg.origem = 'manual'; reg.observacao = 'Falta (conferir ponto)'; reg.atualizadoEm = new Date().toISOString();
      var all = lerJ('hr_registros'); all[reg.id] = reg; try { localStorage.setItem('hr_registros', JSON.stringify(all)); if (typeof DB !== 'undefined' && DB.sv) DB.sv(); } catch (e) {}
    }
    // o que está errado num dia → pergunta simples + botões
    function analisar(f, dt, cel) {
      var r = regDe(f.id, dt), c = costume(f.id), es = esp(dt, f.id), dow = new Date(dt + 'T12:00:00').getDay(), nome = String(f.nome).split(' ')[0];
      var pend = (cel || []).filter(function (b) { return b.status === 'pendente'; });
      if (pend.length) return { tipo: 'pend', pend: pend, q: nome + ' bateu ponto e ficou esperando o senhor confirmar', det: pend.map(function (b) { return (TIPOS[b.tipo] || b.tipo) + ' ' + b.hora + (b.motivo ? ' (' + b.motivo + ')' : ''); }).join(' · ') };
      if (r && (r.tipo === 'falta' || r.tipo === 'abonado' || r.tipo === 'feriado' || r.tipo === 'folga_banco' || r.tipo === 'acordo')) return null;
      var e = mn(r && r.entrada), ai = mn(r && r.saidaAlmoco), af = mn(r && r.voltaAlmoco), sa = mn(r && r.saida);
      var bateu = [r && r.entrada, r && r.saidaAlmoco, r && r.voltaAlmoco, r && r.saida].filter(Boolean).join(' · ');
      if (!(e >= 0) && !(sa >= 0)) return es > 0 && !folgaFer(dt, r) ? { tipo: 'vazio', q: nome + ' não tem ponto nesse dia', det: 'Ele trabalhou?', e: c.e, s: es >= 420 ? c.s : c.e + es, ai: es >= 420 ? c.ai : NaN, af: es >= 420 ? c.af : NaN } : null;
      if (e >= 0 && !(sa >= 0)) return { tipo: 'saida', q: nome + ' não bateu a saída', det: 'Bateu: ' + bateu, e: e, ai: ai, af: af, s: c.s };
      if (!(e >= 0) && sa >= 0) return { tipo: 'entrada', q: nome + ' não bateu a entrada', det: 'Bateu: ' + bateu, e: c.e, ai: ai, af: af, s: sa };
      if (ai >= 0 && !(af >= 0)) return { tipo: 'almoco', q: nome + ' não bateu a volta do almoço', det: 'Bateu: ' + bateu, e: e, ai: ai, af: ai + (c.af - c.ai), s: sa };
      if (af >= 0 && !(ai >= 0)) return { tipo: 'almoco', q: nome + ' não bateu a saída para o almoço', det: 'Bateu: ' + bateu, e: e, ai: af - (c.af - c.ai), af: af, s: sa };
      if (ai >= 0 && af > ai && af - ai < 30 && es >= 420 && dow !== 6) return { tipo: 'almoco', q: nome + ' ficou só ' + (af - ai) + ' min no almoço', det: 'Bateu: ' + bateu + '. Pode ter batido a volta sem querer.', e: e, ai: ai, af: ai + (c.af - c.ai), s: sa };
      if (!(ai >= 0) && !r.semAlmocoConfirmado && es >= 420 && sa - e > 330 && dow !== 6) return { tipo: 'almoco', q: nome + ' não bateu o almoço', det: 'Bateu: ' + bateu, e: e, ai: c.ai, af: c.af, s: sa };
      return null;
    }
    var B = function (txt, sub, acao, cor) { return '<button data-a="' + acao + '" style="display:block;width:100%;text-align:left;padding:13px 14px;margin-top:8px;border-radius:12px;border:1.5px solid ' + cor + ';background:rgba(255,255,255,.03);color:' + cor + ';font-family:Outfit,sans-serif;font-size:.92rem;font-weight:800;">' + txt + (sub ? '<div style="font-size:.74rem;font-weight:500;color:' + T3 + ';margin-top:2px;">' + sub + '</div>' : '') + '</button>'; };
    function botoes(p) {
      var G = '#4ade80', O = GOLD, C = 'rgba(255,255,255,.55)';
      if (p.tipo === 'pend') return B('✅ Confirmar', 'ele estava trabalhando', 'pok', G) + B('❌ Recusar', 'não vale essa batida', 'pno', '#f87171');
      if (p.tipo === 'almoco') return B('🍽 Almoçou aqui e continuou o serviço', 'conta direto ' + hh(p.e) + ' até ' + hh(p.s) + ', sem pausa', 'aqui', G) + B('⏰ Saiu para almoçar e esqueceu de bater', 'almoço ' + hh(p.ai) + ' até ' + hh(p.af) + ' (costume dele)', 'cost', O) + B('✏️ Outro horário', '', 'outro', C);
      if (p.tipo === 'vazio') return B('✓ Trabalhou normal', hh(p.e) + ' até ' + hh(p.s) + (p.ai >= 0 ? ' com almoço' : ''), 'cost', G) + B('✗ Faltou', 'desconta o dia', 'falta', '#f87171') + B('📱 Não sei: a Helena pergunta a ele', '', 'perg', C);
      if (p.tipo === 'saida') return B('⏰ Saiu no horário de sempre', 'saída ' + hh(p.s), 'cost', G) + B('✏️ Outro horário', '', 'outro', O) + B('📱 Não sei: a Helena pergunta a ele', '', 'perg', C);
      return B('⏰ Chegou no horário de sempre', 'entrada ' + hh(p.e), 'cost', G) + B('✏️ Outro horário', '', 'outro', O) + B('📱 Não sei: a Helena pergunta a ele', '', 'perg', C);
    }
    function desenhar() {
      var L = d.querySelector('#cfL'), vivos = itens.filter(function (x) { return !x.feito; });
      if (!vivos.length) { L.innerHTML = '<div style="text-align:center;padding:50px 10px;"><div style="font-size:3rem;">✅</div><div style="font-size:1.05rem;font-weight:800;color:#4ade80;margin-top:8px;">Tudo certo no ponto</div><div style="font-size:.8rem;color:' + T3 + ';margin-top:6px;">Quando faltar alguma batida, a Helena também avisa no WhatsApp às 18h30.</div></div>'; return; }
      L.innerHTML = '<div style="font-size:.8rem;color:#fbbf24;margin-bottom:10px;">' + vivos.length + ' para conferir</div>' + itens.map(function (x, i) {
        if (x.feito) return '';
        return '<div data-i="' + i + '" style="padding:14px;border:1px solid ' + BD + ';border-radius:16px;margin-bottom:12px;background:#12121a;">'
          + '<div style="font-size:.72rem;color:' + GOLD + ';font-weight:700;text-transform:uppercase;letter-spacing:.06em;">' + dtTxt(x.dt) + '</div>'
          + '<div style="font-size:1.02rem;font-weight:800;margin-top:4px;color:#fff;">' + esc(x.p.q) + '</div>'
          + '<div style="font-size:.78rem;color:' + T2 + ';margin-top:3px;">' + esc(x.p.det || '') + '</div>'
          + botoes(x.p) + '<div class="cfOut"></div></div>';
      }).join('');
    }
    function feito(i, msg) { itens[i].feito = 1; toastP('✓ ' + msg); regsLer(); desenhar(); try { cacheHoje = null; cartao(); } catch (e) {} }
    function confirmarPend(x, ok) { return x.p.pend.reduce(function (q, b) { return q.then(function () { return api('/bot/ponto/ajuste', { funcId: x.f.id, data: x.dt, id: b.id, acao: ok ? 'ok' : 'recusar', motivo: ok ? 'Conferido pelo responsável' : 'Recusada pelo responsável' }); }); }, Promise.resolve()); }
    d.querySelector('#cfL').onclick = async function (ev) {
      var bt = ev.target.closest('[data-a]'), card = ev.target.closest('[data-i]'); if (!bt || !card) return;
      var i = +card.getAttribute('data-i'), x = itens[i], p = x.p, a = bt.getAttribute('data-a'), er = '';
      if (a === 'pok' || a === 'pno') { bt.disabled = true; confirmarPend(x, a === 'pok').then(function () { return sincronizarAuto(false); }).then(function () { carregar(); }).catch(function (e) { bt.disabled = false; toastP(e.message); }); return; }
      if (a === 'aqui') er = gravar(x.f.id, x.dt, [p.e, NaN, NaN, p.s], 'Almoçou na empresa e continuou o serviço');
      else if (a === 'cost') er = gravar(x.f.id, x.dt, [p.e, p.ai, p.af, p.s], p.tipo === 'vazio' ? 'Trabalhou normal (conferido pelo responsável)' : 'Esqueceu de bater: horário de costume');
      else if (a === 'falta') { if (!(await hrPergunta('Marcar falta de ' + String(x.f.nome).split(' ')[0] + ' em ' + x.dt.slice(8) + '/' + x.dt.slice(5, 7) + '? Desconta o dia.'))) return; falta(x.f.id, x.dt); return feito(i, 'Falta marcada'); }
      else if (a === 'perg') { var fl = p.tipo === 'vazio' ? ['entrada', 'saida_almoco', 'volta_almoco', 'saida'] : p.tipo === 'saida' ? ['saida'] : ['entrada']; bt.disabled = true; api('/bot/ponto/perguntar', { funcId: x.f.id, data: x.dt, falta: fl, troca: {}, txt: p.q }).then(function (j) { if (j.ok) feito(i, 'A Helena perguntou a ' + String(x.f.nome).split(' ')[0]); else { bt.disabled = false; toastP(j.error || 'Não consegui'); } }).catch(function (e) { bt.disabled = false; toastP(e.message); }); return; }
      else if (a === 'outro') {
        var out = card.querySelector('.cfOut'), inp = 'flex:1;min-width:0;padding:11px;border-radius:10px;border:1px solid ' + BD + ';background:#1a1a24;color:#fff;font-size:.95rem;';
        var campo = function (k, rot, v) { return '<label style="flex:1;font-size:.7rem;color:' + T3 + ';">' + rot + '<input data-k="' + k + '" type="time" value="' + (v >= 0 ? hh(v) : '') + '" style="' + inp + 'width:100%;margin-top:3px;"></label>'; };
        out.innerHTML = '<div style="margin-top:10px;padding:12px;border-radius:12px;background:#1a1a24;"><div style="display:flex;gap:8px;">' + campo('e', 'Entrada', p.e) + campo('s', 'Saída', p.s) + '</div><div style="display:flex;gap:8px;margin-top:8px;">' + campo('ai', 'Saiu almoço', p.ai) + campo('af', 'Voltou', p.af) + '</div><div style="font-size:.7rem;color:' + T3 + ';margin-top:6px;">Sem almoço: apague os dois horários do almoço.</div><button data-a="salvar" style="width:100%;margin-top:10px;padding:13px;border-radius:12px;border:none;background:' + GOLD + ';color:#000;font-weight:800;font-size:.95rem;font-family:Outfit,sans-serif;">Salvar</button></div>';
        return;
      }
      else if (a === 'salvar') { var g = function (k) { return mn(card.querySelector('[data-k=' + k + ']').value); }; er = gravar(x.f.id, x.dt, [g('e'), g('ai'), g('af'), g('s')], 'Horário informado pelo responsável'); }
      if (er) { toastP(er); return; }
      if (p.pend) confirmarPend(x, true).catch(function () {});
      feito(i, String(x.f.nome).split(' ')[0] + ' · ' + x.dt.slice(8) + '/' + x.dt.slice(5, 7) + ' certo');
    };
    function carregar() {
      regsLer(); itens = [];
      var ate = new Date().getHours() >= 18 ? hoje() : diaMenos(1), de = diaMenos(14), dias = [], x = de;
      while (x <= ate) { dias.push(x); var y = new Date(x + 'T12:00:00Z'); y.setUTCDate(y.getUTCDate() + 1); x = y.toISOString().slice(0, 10); }
      var cel = {};
      var pega = bot() ? Promise.all(fs.map(function (f) { return api('/bot/ponto/registros?leve=1&de=' + de + '&ate=' + hoje() + '&funcId=' + encodeURIComponent(f.id)).then(function (j) { Object.keys(j.dias || {}).forEach(function (dt) { cel[f.id + '|' + dt] = (j.dias[dt] || {})[f.id] || []; }); }).catch(function () {}); })) : Promise.resolve();
      pega.then(function () {
        fs.forEach(function (f) { dias.concat(dias.indexOf(hoje()) < 0 ? [hoje()] : []).forEach(function (dt) {
          var l = cel[f.id + '|' + dt] || [];
          if (dt === hoje() && dias.indexOf(dt) < 0) { if (l.some(function (b) { return b.status === 'pendente'; })) itens.push({ f: f, dt: dt, p: analisar(f, dt, l) }); return; }
          var p = analisar(f, dt, l); if (p) itens.push({ f: f, dt: dt, p: p });
        }); });
        itens.sort(function (a, b) { return a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0; });
        desenhar();
      });
    }
    carregar();
  }
  var cacheHoje = null;
  function cartao() {
    var el = document.getElementById('hrPontoCardCorpo'); if (!el || !bot()) return;
    var desenhar = function (j) {
      var dia = (j.dias || {})[hoje()] || {}, h = '', st = estado.ultimoSync || lerJ('hr_ponto_sync');
      (j.funcs || []).forEach(function (f) {
        var l = dia[f.id] || [], ult = l.filter(function (b) { return b.status !== 'recusada'; }).slice(-1)[0], pend = l.some(function (b) { return b.status === 'pendente'; });
        var txt = !ult ? '<span style="color:' + T3 + ';">não bateu</span>' : ult.tipo === 'saida' ? '<span style="color:' + T3 + ';">saiu ' + esc(ult.hora) + '</span>' : ult.tipo === 'saida_almoco' ? '<span style="color:#f59e0b;">almoço desde ' + esc(ult.hora) + '</span>' : '<span style="color:#4ade80;">trabalhando desde ' + esc((l.filter(function (b) { return b.tipo === 'entrada' && b.status === 'ok'; })[0] || ult).hora) + '</span>';
        h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid ' + BD + ';"><span style="color:#fff;">' + esc(String(f.nome).split(' ')[0]) + '</span><span>' + txt + (pend ? ' <b style="color:#f59e0b;">· aguardando</b>' : '') + '</span></div>';
      });
      if (!(j.funcs || []).length) h += '<div>Nenhum funcionário no ponto ainda. Toque em ⚙️ para começar.</div>';
      var avisos = [];
      if (st && st.pendentes) avisos.push('⏳ ' + st.pendentes + ' batida(s) aguardando o senhor confirmar');
      (st && st.incompletos || []).slice(0, 4).forEach(function (t) { avisos.push('⚠️ ' + esc(t)); });
      if (avisos.length) h += '<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:rgba(245,158,11,.08);color:#fbbf24;font-size:.72rem;line-height:1.5;">' + avisos.join('<br>') + '<br><span style="color:' + T3 + ';">Toque em ✅ Conferir ponto da equipe.</span></div>';
      if (st && st.em) h += '<div style="margin-top:6px;font-size:.66rem;color:' + T3 + ';">✓ Lançamento automático no RH · última conferência ' + new Date(st.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '</div>';
      el.innerHTML = h;
    };
    desenhar = desenharAgora; // v85: painel ao vivo
    if (cacheHoje && Date.now() - cacheHoje.t < 45000) { desenhar(cacheHoje.j); return; }
    api('/bot/ponto/agora').then(function (j) { cacheHoje = { t: Date.now(), j: j }; desenhar(j); })
      .catch(function (e) { el.innerHTML = '<span style="color:#f87171;">Não consegui falar com o bot: ' + esc(e.message) + '</span>'; });
  }
  // ── v85: PAINEL AO VIVO — quem está trabalhando, almoço, atrasos, saída esquecida, pedidos ──
  var COR = { trabalhando: '#4ade80', almoco: '#f59e0b', esqueceu_saida: '#f87171', atrasado: '#f87171', nao_chegou: T3, saiu: T2, abonado: '#93c5fd', folga: T3 };
  var ICO = { trabalhando: '🟢', almoco: '🍽️', esqueceu_saida: '🔴', atrasado: '🔴', nao_chegou: '⚪', saiu: '🏠', abonado: '📄', folga: '😴' };
  function hm(n) { n = Math.round(n || 0); return Math.floor(n / 60) + 'h' + String(n % 60).padStart(2, '0'); }
  function pedidosHtml(peds, compacto) {
    if (!peds.length) return '';
    return peds.map(function (x) {
      var dt = x.data ? x.data.slice(8) + '/' + x.data.slice(5, 7) : '';
      var oque = x.tipo === 'falta' ? 'Justificar falta de <b>' + dt + '</b>' : 'Esqueceu: <b>' + esc(x.rotulo) + '</b> de ' + dt + ' às <b>' + esc(x.hora) + '</b>';
      var st = x.status === 'aguardando' ? '' : '<span style="color:' + (x.status === 'aprovado' ? '#4ade80' : '#f87171') + ';font-size:.7rem;font-weight:800;"> · ' + x.status + '</span>';
      return '<div style="padding:9px 10px;border:1px solid ' + (x.status === 'aguardando' ? 'rgba(245,158,11,.45)' : BD) + ';border-radius:11px;margin-top:6px;font-size:.76rem;line-height:1.45;">'
        + '<b style="color:#fff;">' + esc(String(x.nome || '').split(' ')[0]) + '</b> · ' + oque + st
        + '<div style="color:' + T3 + ';">Motivo: ' + esc(x.motivo) + '</div>'
        + (x.status === 'aguardando' || x.temFoto ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">'
          + (x.temFoto ? btn('📎 Ver foto', "HRPonto.pedFoto('" + x.id + "')") : '')
          + (x.status === 'aguardando' ? btn(x.tipo === 'falta' ? '✅ Abonar' : '✅ Aprovar', "HRPonto.pedDecidir('" + x.id + "','ok')", '#4ade80') + btn('❌ Recusar', "HRPonto.pedDecidir('" + x.id + "','no')", '#f87171') : '')
          + '</div>' : '')
        + '</div>';
    }).join('');
  }
  function desenharAgora(j) {
    var el = document.getElementById('hrPontoCardCorpo'); if (!el) return;
    var l = j.lista || [], cont = {}; l.forEach(function (x) { cont[x.st] = (cont[x.st] || 0) + 1; });
    var chip = function (k, t) { return cont[k] ? '<span style="padding:4px 9px;border-radius:99px;background:rgba(255,255,255,.05);border:1px solid ' + BD + ';color:' + COR[k] + ';font-weight:700;white-space:nowrap;">' + ICO[k] + ' ' + cont[k] + ' ' + t + '</span>' : ''; };
    var h = '<div style="display:flex;gap:6px;flex-wrap:wrap;font-size:.7rem;margin-bottom:8px;">' + chip('trabalhando', 'trabalhando') + chip('almoco', 'no almoço') + chip('atrasado', 'sem entrada') + chip('esqueceu_saida', 'sem saída') + chip('nao_chegou', 'a chegar') + chip('saiu', 'saíram') + chip('abonado', 'abonado') + chip('folga', 'de folga') + '</div>';
    l.forEach(function (x) {
      h += '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid ' + BD + ';">'
        + '<span style="font-size:1rem;">' + ICO[x.st] + '</span>'
        + '<div style="flex:1;min-width:0;"><div style="color:#fff;font-weight:700;font-size:.82rem;">' + esc(String(x.nome).split(' ')[0]) + (x.atrasoMin > 10 ? ' <span style="color:#f59e0b;font-size:.68rem;font-weight:600;">· chegou ' + x.atrasoMin + ' min atrasado</span>' : '') + '</div>'
        + '<div style="font-size:.7rem;color:' + COR[x.st] + ';">' + esc(x.txt) + (x.pend ? ' <b style="color:#f59e0b;">· ' + x.pend + ' aguardando</b>' : '') + '</div></div>'
        + '<div style="text-align:right;font-size:.82rem;font-weight:800;color:' + (x.trab ? '#fff' : T3) + ';font-variant-numeric:tabular-nums;">' + (x.trab ? hm(x.trab) : '—') + '<div style="font-size:.58rem;font-weight:600;color:' + T3 + ';">hoje</div></div></div>';
    });
    if (!l.length) h += '<div>Nenhum funcionário no ponto ainda. Toque em ⚙️ para começar.</div>';
    var peds = j.pedidos || [];
    if (peds.length) h += '<div style="margin-top:10px;font-size:.66rem;letter-spacing:.1em;text-transform:uppercase;color:#f59e0b;font-weight:800;">📝 Pedidos esperando o senhor (' + peds.length + ')</div>' + pedidosHtml(peds, true);
    var st = estado.ultimoSync || lerJ('hr_ponto_sync'), avisos = [];
    (st && st.incompletos || []).slice(0, 4).forEach(function (t) { avisos.push('⚠️ ' + esc(t)); });
    if (avisos.length) h += '<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:rgba(245,158,11,.08);color:#fbbf24;font-size:.72rem;line-height:1.5;">' + avisos.join('<br>') + '<br><span style="color:' + T3 + ';">Toque em ✅ Conferir ponto da equipe.</span></div>';
    h += '<div style="margin-top:6px;font-size:.64rem;color:' + T3 + ';">Atualiza sozinho a cada minuto' + (st && st.em ? ' · RH conferido ' + new Date(st.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '') + '</div>';
    el.innerHTML = h;
  }
  setInterval(function () { if (!document.hidden && document.getElementById('hrPontoCardCorpo')) { cacheHoje = null; cartao(); } }, 60000);
  async function pedDecidir(id, acao) {
    var resp = acao === 'no' ? (await hrTexto('Motivo da recusa (o funcionário recebe):')) : '';
    if (acao === 'no' && resp === null) return;
    api('/bot/ponto/pedido-decidir', { id: id, acao: acao, resposta: resp || '' }).then(function (j) {
      toastP(acao === 'ok' ? '✅ Aprovado — ' + String(j.pedido.nome || '').split(' ')[0] + ' foi avisado' : 'Recusado — ele foi avisado');
      cacheHoje = null; cartao(); if (document.getElementById('hrPontoMd')) { listarPedidos(); recarregar(); }
      if (acao === 'ok') setTimeout(function () { sincronizarAuto(true); }, 800);
    }).catch(function (e) { toastP(e.message); });
  }
  function pedFoto(id) { api('/bot/ponto/pedido-foto?id=' + encodeURIComponent(id)).then(function (j) { mostrarFotos([{ t: 'Foto do pedido', f: j.foto, normal: true }]); }).catch(function (e) { toastP(e.message); }); }
  function listarPedidos() {
    var el = document.getElementById('hpPeds'); if (!el) return;
    api('/bot/ponto/pedidos').then(function (j) {
      var l = j.pedidos || [], ag = l.filter(function (x) { return x.status === 'aguardando'; }), out = l.filter(function (x) { return x.status !== 'aguardando'; }).slice(0, 6);
      el.innerHTML = (ag.length ? pedidosHtml(ag) : '<div style="color:' + T3 + ';">Nenhum pedido esperando.</div>') + (out.length ? '<div style="margin-top:10px;color:' + T3 + ';font-size:.7rem;">Últimos respondidos</div>' + pedidosHtml(out) : '');
    }).catch(function (e) { el.textContent = e.message; });
  }
  var ultimaAuto = 0;
  function aoAbrirRH() {
    cartao();
    if (Date.now() - ultimaAuto > 60000) { ultimaAuto = Date.now(); sincronizarAuto(true); }
  }
  setTimeout(function () { sincronizarAuto(false); }, 15000);
  // v: prévia da folha — o quanto cada um tem a receber no período ATUAL (mesmo cálculo do relatório de ponto) vai ao bot,
  // para ele responder "quanto o Gibson recebe amanhã?". Roda com o app aberto, no máximo a cada 30 min.
  // v665: cópia do relatório no Google Drive do dono (só se ele conectou). Só sobe quando algo mudou; o período
  // anterior continua sendo guardado por 6 dias, porque é quando ele costuma ser corrigido e pago.
  function subirDrive(f, per, r) {
    var k = 'hr_drv_' + f.id + '_' + per.df, h = JSON.stringify([f.nome, r.valor, r.status, r.fin, r.dias]);
    if (localStorage.getItem(k) === h) return Promise.resolve();
    return blob64(r.blob).then(function (b64) { return api('/bot/ponto/relatorio-drive', { funcId: f.id, nome: f.nome, di: per.di, df: per.df, pdf: b64 }); })
      .then(function (j) { if (j && j.arquivo) { try { localStorage.setItem(k, h); } catch (e) {} } });
  }
  function guardarNoDrive(f, per, r) {
    return subirDrive(f, per, r).then(function () {
      var ant = periodoAnterior(per); if (!ant || Date.now() - new Date(ant.df + 'T23:59:00-03:00').getTime() > 6 * 86400000) return;
      return HR_RELATORIO_PONTO.gerarParaBot(f.id, ant.di, ant.df, '').then(function (r2) { return subirDrive(f, ant, r2); });
    });
  }
  var previaEm = 0, previaRodando = false;
  function enviarPrevias(forcar) {
    if (!bot() || previaRodando || typeof HR_RELATORIO_PONTO === 'undefined' || !HR_RELATORIO_PONTO.gerarParaBot) return;
    if (!forcar && Date.now() - previaEm < 30 * 60000) return;
    previaRodando = true; previaEm = Date.now();
    var seq = Promise.resolve();
    funcsRH().forEach(function (f) {
      seq = seq.then(function () {
        var per = periodoAtual(f.id); if (!per || !per.di) return;
        return Promise.race([HR_RELATORIO_PONTO.gerarParaBot(f.id, per.di, per.df, ''), new Promise(function (_, er) { setTimeout(function () { er(new Error('demorou')); }, 30000); })])
          .then(function (r) { return api('/bot/ponto/previa', { funcId: f.id, nome: f.nome, di: per.di, df: per.df, label: per.label || '', valor: r.valor, status: r.status, fin: r.fin }).then(function (j) { if (j && j.drive) return guardarNoDrive(f, per, r); }); })
          .catch(function (e) { console.warn('[HRPonto] prévia', f.nome, e && e.message); });
      });
    });
    seq.then(function () { previaRodando = false; });
  }
  setTimeout(function () { if (!document.hidden) enviarPrevias(false); }, 45000);
  setInterval(function () { if (!document.hidden) enviarPrevias(false); }, 10 * 60000);
  window.HRPontoPrevias = enviarPrevias;
  setInterval(function () { if (!document.hidden) sincronizarAuto(false); }, 10 * 60000);
  // v25: o Sr. Hangel corrigiu o ponto pelo WhatsApp (cartão do relatório) → refaz o PDF e o bot manda de novo para ele aprovar
  var regerando = false;
  function checarRegerar() {
    if (!bot() || regerando || gerandoPdf) return;
    api('/bot/ponto/relatorios').then(function (j) {
      var l = (j && j.regerar) || []; if (!l.length) return;
      regerando = true;
      return (sincronizarAuto(false) || Promise.resolve()).then(function () {
        return l.reduce(function (p, x) { return p.then(function () { var at = periodoAtual(x.fid); return enviarPdfs({ funcId: x.fid, qual: x.df >= at.di ? 'atual' : 'anterior', regerar: true }); }); }, Promise.resolve());
      });
    }).catch(function () {}).then(function () { regerando = false; });
  }
  setTimeout(checarRegerar, 25000);
  setInterval(function () { if (!document.hidden) checarRegerar(); }, 2 * 60000);

  window.HRPonto = { conferir: conferir, enviarPdfsBot: function (o) { return enviarResumo(true).then(function () { return enviarPdfs(o); }); }, pedirLemb: pedirLemb, corrigir: corrigir, pedDecidir: pedDecidir, pedFoto: pedFoto, sincronizarAuto: sincronizarAuto, cardRH: cardRH, aoAbrirRH: aoAbrirRH, abrir: abrir, salvarLemb: salvarLemb, testar: testar, refazerRosto: refazerRosto, salvarFacial: salvarFacial, enviarRel: enviarRel, salvarRelAuto: salvarRelAuto, cadastrarOficina: cadastrarOficina, salvarAviso: salvarAviso, codigo: codigo, externo: externo, desativar: desativar, tabletAtivar: tabletAtivar, tabletDesativar: tabletDesativar, foto: foto, decidir: decidir, ajuste: ajuste, importar: importar };
})();
