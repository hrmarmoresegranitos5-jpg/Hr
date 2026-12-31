// v669: Helena mais rápida (leituras ao mesmo tempo, sem espera em pedido claro)
import fs from 'fs'; import {KV,env,ai,msg} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,500));} else console.log('ok  ',m); };
const dono='5574991484460';
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W76=')+'\n;globalThis.__R={rapClaro:typeof rapClaro==="function"?rapClaro:()=>null,comKV,tratarMensagem};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R;
for(const t of ['Mostra as batidas do Gibson nos dias 16, 17 e 19/12. Não muda nada, só mostra.','Lança o ponto do Fabrício no dia 29/12: entrada 13:47, saída 17:45.','Registra pagamento da quinzena do Gibson: R$ 400,00, no Pix, dia 24/12.']) ok(R.rapClaro(t)===true,'claro, não espera: '+t.slice(0,40));
for(const t of ['Lança o ponto do Fabrício','Pagamento de Gibson','Quero um orçamento.','Registra pagamento do Gibson.','Mostra o ponto do Gibson dia 16/12','oi']) ok(R.rapClaro(t)===false,'incompleto, espera o resto: '+t);
// leitura adiantada: nunca devolve valor velho
const base={get:async k=>KV.has(k)?KV.get(k):null,put:async(k,v)=>{KV.set(k,v)},delete:async k=>{KV.delete(k)},list:async({prefix=''}={})=>({keys:[...KV.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true})};
const w=R.comKV({HR_KV:base}).HR_KV;
if(w.adiantar){ KV.set('za','1'); w.adiantar(['za','zb'],['zp:']); await w.put('za','2'); await w.put('zp:1','x'); ok(await w.get('za')==='2','gravou depois de adiantar: lê o novo'); ok((await w.list({prefix:'zp:'})).keys.length===1,'lista também'); KV.set('zb','9'); ok(await w.get('zb')===null&&await w.get('zb')==='9','vale uma vez só');
 w.adiantar(['za'],[]); await w.delete('za'); ok(await w.get('za')===null,'apagou depois de adiantar: não ressuscita'); }
let nIA=0; globalThis.fetch=async u=>{ if(/api\.(anthropic|openai)\.com/.test(String(u))){nIA++; return new Response(JSON.stringify({content:[{type:'text',text:'Certo.'}],stop_reason:'end_turn',usage:{}}));} return new Response(JSON.stringify({messages:[{id:'w'}]})); };
// cada leitura do servidor custa 25 ms, no máximo 6 ao mesmo tempo (limite do Cloudflare)
let livres=6, fila=[]; const lento=f=>async(...a)=>{ if(livres)livres--; else await new Promise(z=>fila.push(z)); await new Promise(z=>setTimeout(z,25)); const x=fila.shift(); x?x():livres++; return f(...a); };
const kv=env.HR_KV, E=Object.assign({},env,{HR_KV:{...kv,get:lento(kv.get.bind(kv)),list:lento(kv.list.bind(kv))}});
const t0=Date.now(); await R.tratarMensagem(R.comKV(E),{from:dono,id:'z1',timestamp:'1',type:'text',text:{body:'quanto a gente tem para receber esse mês e quem está atrasado?'}}); const ms=Date.now()-t0;
ok(nIA>0,'pergunta aberta continua indo para a IA'); if(!process.env.HRBOT) ok(ms<900,'preparo bem mais rápido',ms);
console.log('TEMPO:',ms,'ms');
console.log('ERROS:',e); process.exit(e?1:0);
