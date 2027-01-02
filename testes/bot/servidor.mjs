// Servidor da Helena para testar o app: o código real do worker/hr-bot.js, banco vazio de verdade (SQLite), WhatsApp e IA falsos. Nomes inventados.
// node testes/bot/servidor.mjs [porta]   chave: chave-de-teste-123456789   GET /_log = chamadas do app · GET /_zap = o que "sairia" no WhatsApp · POST /_diz {de,t} = alguém escreve para a Helena
import http from 'node:http'; import {W,T,KV,env,sent,msg} from './sim.mjs'; import {d1} from './d1sqlite.mjs';
const porta = +process.argv[2] || 8899, log = [], zap = []; Object.assign(env, { BOT_KEY: 'chave-de-teste-123456789', HR_DB: d1(), SITE_URL: 'http://127.0.0.1:' + porta });
const ctx = { waitUntil(p) { Promise.resolve(p).catch(e => log.push({ p: 'waitUntil', s: 'ERRO', t: String(e.stack || e).slice(0, 300) })); }, passThroughOnException() {} };
const api = (p, b) => W.fetch(new Request('https://x.test' + p, b ? { method: 'POST', headers: { 'x-bot-key': env.BOT_KEY, 'content-type': 'application/json' }, body: JSON.stringify(b) } : { headers: { 'x-bot-key': env.BOT_KEY } }), env, ctx).then(r => r.text());
const hoje = new Date().toISOString().slice(0, 10), now = Date.now();
const empurra = sent.push.bind(sent); sent.push = (...x) => { zap.push(...x); return empurra(...x); };
// dados: equipe no ponto, pedidos em produção, um vale aprovado, conversas de clientes
KV.set('ponto:cfg', JSON.stringify({ funcs: [{ id: 'f1', nome: 'Ana Equipe', tel: '74999990011' }, { id: 'f2', nome: 'Beto Equipe', tel: '74999990012' }] }));
KV.set('ponto:vale:v1', JSON.stringify({ id: 'v1', funcId: 'f1', nome: 'Ana Equipe', valor: 50, motivo: 'feira', data: hoje, status: 'aprovado', app: 'fila' }));
await api('/bot/ponto/equipe', { funcs: [{ id: 'f1', nome: 'Ana Equipe', tel: '74999990011', cargo: 'Polidor' }, { id: 'f2', nome: 'Beto Equipe', tel: '74999990012', cargo: 'Instalador' }] }).catch(e => console.log('equipe', e.message));
for (const [id, nome, tel] of [[301, 'Beto Exemplo', '5574999990021'], [302, 'Carla Modelo', '5574999990022']]) await T.salvarPedido(env, { id, nome, tel, num: tel, criado: now - 864e5, status: 'fechado', fabResp: 'f1', valor: 2400, resumoApp: { itens: [{ ambiente: 'Cozinha', pecas: [{ qtd: 1, comp_cm: 200, larg_cm: 60, rot: 'Bancada' }] }] }, prodLog: [{ e: 'corte', por: ['f1'], ts: now - 6e5 }, ...(id === 301 ? [{ e: 'acabamento', por: ['f1'], ts: now - 3e5, ap: 0, apId: 'apT1', apTxt: 'poli a bancada do Beto' }] : [])] }).catch(e => console.log('pedido', e.message));
for (const [de, t] of [['5574999990021', 'Oi, minha bancada já está pronta?'], ['5574999990022', 'Quero um orçamento de pia 1,20 x 0,60']]) await msg(de, t);
http.createServer(async (q, s) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'content-type': 'application/json' };
  if (q.url === '/_log') { s.writeHead(200, cors); return s.end(JSON.stringify(log)); } if (q.url === '/_zap') { s.writeHead(200, cors); return s.end(JSON.stringify(zap)); } if (q.url === '/_limpa') { log.length = 0; zap.length = 0; s.writeHead(200, cors); return s.end('{}'); }
  const b = []; for await (const c of q) b.push(c);
  if (q.url === '/_diz') { const d = JSON.parse(Buffer.concat(b)); await msg(d.de, d.t); s.writeHead(200, cors); return s.end('{"ok":true}'); }
  try { const r = await W.fetch(new Request('http://127.0.0.1:' + porta + q.url, { method: q.method, headers: q.headers, body: /GET|HEAD/.test(q.method) ? undefined : Buffer.concat(b) }), env, ctx), buf = Buffer.from(await r.arrayBuffer()), h = { ...Object.fromEntries([...r.headers].filter(([k]) => !/^access-control|^content-(length|encoding)|^transfer/i.test(k))), ...cors, 'content-type': r.headers.get('content-type') || 'application/json' };
    if (q.method !== 'OPTIONS') log.push({ m: q.method, p: q.url.slice(0, 120), s: r.status, t: /json|text/.test(h['content-type']) ? buf.toString().slice(0, 260) : buf.length + 'b', b: Buffer.concat(b).toString().slice(0, 160) }); s.writeHead(r.status, h); s.end(buf);
  } catch (e) { log.push({ m: q.method, p: q.url, s: 'QUEBROU', t: String(e.stack || e).slice(0, 400), b: Buffer.concat(b).toString().slice(0, 200) }); s.writeHead(500, cors); s.end(JSON.stringify({ error: e.message })); }
}).listen(porta, '127.0.0.1', () => console.log('Helena de teste na porta', porta));
