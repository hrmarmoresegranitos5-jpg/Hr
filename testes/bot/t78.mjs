// v670: rotinas esperam a conversa, cliente atendido mais rápido, validade blindada (dados fictícios)
import fs from 'fs'; import {DatabaseSync} from 'node:sqlite'; import {KV,env} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,500));} else console.log('ok  ',m); };
const dono='5574991484460';
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W78=')+'\n;globalThis.__R={comKV,tratarMensagem,filaDb,enviarComBotoes,enviarTextoPuro,gpixRota,adiadosSoltar};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R;
const D=new DatabaseSync(':memory:'), db={prepare(q){let a=[];const o={bind(...v){a=v.map(z=>z===undefined?null:z);return o},async run(){const r=D.prepare(q).run(...a);return{meta:{changes:Number(r.changes)}}},async first(){return D.prepare(q).get(...a)||null},async all(){return{results:D.prepare(q).all(...a)}}};return o},async batch(l){return Promise.all(l.map(x=>x.run()))},async exec(q){D.exec(q)}};
const saiu=[]; let nIA=0; globalThis.fetch=async(u,o)=>{ u=String(u); if(/api\.(anthropic|openai)\.com/.test(u)){nIA++;return new Response(JSON.stringify({content:[{type:'text',text:'Certo.'}],stop_reason:'end_turn',usage:{}}));} if(o&&o.body&&/messages$/.test(u)&&JSON.parse(o.body).type)saiu.push(o.body); return new Response(JSON.stringify({messages:[{id:'w'+saiu.length}]})); };
const base=Object.assign({},env,{HR_DB:db}); await R.filaDb(base);
const conversa=ms=>{D.exec('DELETE FROM msg_fila');D.prepare('INSERT INTO msg_fila (id,de,em,m) VALUES (?,?,?,?)').run('q'+ms,dono,Date.now()-ms,'{}');};
const rot=()=>Object.assign(Object.create(base),{_rotina:{ini:Date.now(),passo:20,max:5000}});
conversa(1000); let p=R.enviarComBotoes(rot(),dono,'Lembrete da rotina',[{id:'x',titulo:'Ok'}]); await new Promise(z=>setTimeout(z,150)); ok(!saiu.length,'rotina: não entra no meio da conversa',saiu);
conversa(400000); await p; ok(saiu.length===1&&/interactive/.test(saiu[0]),'conversa acabou: chega inteira, com os botões',saiu);
saiu.length=0; conversa(1000); await R.enviarTextoPuro(Object.assign(Object.create(base),{_ctx:{de:dono}}),dono,'resposta'); ok(saiu.length===1,'resposta à mensagem dele nunca espera');
saiu.length=0; await R.enviarTextoPuro(rot(),'5574999990001','cobrança'); ok(saiu.length===1,'mensagem para cliente não espera');
saiu.length=0; const c=rot(); c._rotina.max=100; await R.enviarTextoPuro(c,dono,'aviso'); ok(saiu.length===1,'espera tem limite: o aviso nunca se perde');
// Pix do Gmail no meio da conversa
KV.set('cfg:gpixkey','kk'); KV.set('gpix:ligado','1'); const hj=new Date(Date.now()-3*3600e3).toISOString(); KV.set('mpx:p:k1',JSON.stringify({h:'k1',valor:44.4,data:hj.slice(0,10),hora:hj.slice(11,16),sentido:'out',desc:'payment',semNome:true}));
saiu.length=0; conversa(1000); await (await R.gpixRota(new Request('https://x.test/gpix',{method:'POST',body:JSON.stringify({chave:'kk',itens:[{id:'gg1',ts:Date.now(),assunto:'Seu Pix foi enviado',tipo:'pix',txt:'R$ 44,40\nLoja Exemplo Nova\nCPF/CNPJ ***'}]})}),Object.create(base),new URL('https://x.test/gpix'),null)).json(); ok(!saiu.length&&KV.get('gpix:gg1'),'e-mail do Pix no meio da conversa: guarda e espera',saiu);
conversa(400000); await R.adiadosSoltar(Object.create(base)); ok(/Loja Exemplo Nova/.test(saiu.join())||JSON.parse(KV.get('mpx:p:k1')||'{}').desc==='Loja Exemplo Nova','depois da conversa: usa o nome',saiu);
// validade que derrubava a gravação (erro de 04/12)
const op=[]; const w=R.comKV({HR_KV:{put:async(k,v,o)=>{op.push(o.expirationTtl)},get:async()=>null}}).HR_KV; for(const t of [3e12,10,3600,NaN]) await w.put('a','1',{expirationTtl:t}); ok(op.every(t=>t>=60&&t<=157680000)&&op[2]===3600,'validade sempre dentro do limite',op);
// cliente: preparo com leitura de 25 ms, 6 ao mesmo tempo
let livres=6,fila=[],nl=0; const lento=f=>async(...a)=>{ nl++; if(livres)livres--; else await new Promise(z=>fila.push(z)); await new Promise(z=>setTimeout(z,25)); const x=fila.shift(); x?x():livres++; return f(...a); };
const kv=env.HR_KV, E=Object.assign({},env,{HR_KV:{...kv,get:lento(kv.get.bind(kv)),list:lento(kv.list.bind(kv))}}); const t0=Date.now();
await R.tratarMensagem(R.comKV(E),{from:'5574999990001',id:'z1',timestamp:'1',type:'text',text:{body:'oi, queria saber o valor de uma bancada de granito'}}); console.log('TEMPO cliente:',Date.now()-t0,'ms, leituras',nl,'IA',nIA); ok(nIA>0,'cliente continua sendo atendido pela IA');
console.log('ERROS:',e); process.exit(e?1:0);
