// v672: Mercado Pago × finanças do app: não repete o que está no app, Pix direto entra na hora, taxa vira gasto (dados fictícios)
import fs from 'fs'; import {KV,env} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,600));} else console.log('ok  ',m); };
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W81=')+'\n;globalThis.__R={processarPagamentoMP,conciliarMP,ingerirRelatorioMP,entradasMPRotina:typeof entradasMPRotina==="function"?entradasMPRotina:null,rota:null,dataBahia,somaDias,lancamentosUnificados};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R, W=globalThis.__W81;
const E=Object.assign(Object.create(null),env,{MP_ACCESS_TOKEN:'x',MP_TRAVA_MS:'1',BOT_KEY:'kk',APP_KEY:'kk',HR_BOT_KEY:'kk'}), hoje=R.dataBahia(), ontem=R.somaDias(hoje,-1);
const pags={}, saiu=[]; let falhas=0;
const pg=(id,v,o={})=>pags[id]={id:+id,status:'approved',transaction_amount:v,date_approved:new Date(Date.now()-60000).toISOString(),payment_type_id:'bank_transfer',payer:{id:'p'+id,first_name:o.nome||'',last_name:''},collector_id:'eu',fee_details:o.taxa?[{amount:o.taxa,fee_payer:'collector'}]:[],transaction_details:{net_received_amount:v-(o.taxa||0)},...o.x};
globalThis.fetch=async(u,o={})=>{ u=String(u); let m;
  if(/payments\/search/.test(u)) return new Response(JSON.stringify({results:Object.values(pags),paging:{total:Object.keys(pags).length}}));
  if((m=u.match(/v1\/payments\/(\d+)/))){ if(falhas>0){falhas--;return new Response('{}',{status:503});} return new Response(JSON.stringify(pags[m[1]]||{}),{status:pags[m[1]]?200:404}); }
  if(/graph\.facebook/.test(u)){ try{const b=JSON.parse(o.body);saiu.push(JSON.stringify(b.text||b.interactive||b));}catch(_){ } return new Response('{"messages":[{"id":"m"}]}'); }
  return new Response('{}'); };
const fins=()=>[...KV.entries()].filter(([k])=>/^fin:\d/.test(k)).map(([,v])=>JSON.parse(v)), tem=(v,t='in')=>fins().filter(f=>f.type===t&&Math.abs(f.value-v)<0.01);
const app=its=>KV.set('app:fin',JSON.stringify({ts:Date.now(),itens:its,conf:{ok:true}}));
const a=(id,v,d,desc,type='in')=>({id,waId:'',type,value:v,date:d,desc,cat:type==='out'?'mao_obra':''});
app([a('1',3400,ontem,'Entrada (aceito) — Ana Teste · Pix'),a('2',80,hoje,'Entrega — Beto · Dinheiro')]);
// Pix direto na chave, pelo aviso
pg('101',500,{nome:'Carla Modelo',taxa:4.95}); await R.processarPagamentoMP(E,'101'); ok(tem(500).length===1&&/Carla Modelo/.test(tem(500)[0].desc)&&tem(500)[0].mpId==='101','Pix direto na chave entra na hora, com o nome',fins());
ok(tem(4.95,'out').length===1&&/Taxa do Mercado Pago/.test(tem(4.95,'out')[0].desc),'a taxa vira gasto',fins());
await R.processarPagamentoMP(E,'101'); ok(tem(500).length===1&&tem(4.95,'out').length===1,'aviso repetido não lança de novo');
// já lançado no app, no dia anterior
pg('102',3400,{nome:'Ana Teste'}); await R.processarPagamentoMP(E,'102'); ok(tem(3400).length===0&&/^app:/.test(KV.get('mp:fin:102')||''),'já estava no app: não lança',KV.get('mp:fin:102'));
pg('103',80,{nome:'Davi Exemplo'}); await R.processarPagamentoMP(E,'103'); ok(tem(80).length===1,'recebido em dinheiro não vale como o Pix de mesmo valor');
// dois no app com o mesmo valor em dias vizinhos: não chuta
app([a('5',60,ontem,'Venda A'),a('6',60,R.somaDias(hoje,1),'Venda B')]); pg('104',60,{nome:'Elisa Exemplo'}); await R.processarPagamentoMP(E,'104'); ok(tem(60).length===1,'na dúvida entre dois, não liga a nenhum');
// dinheiro dele, devolvido e pendente
pg('105',70,{nome:'Giliarde Exemplo'}); pg('106',71,{nome:'X',x:{payer:{id:'eu'}}}); pg('107',72,{nome:'Y',x:{status:'pending'}}); for(const i of ['105','106','107']) await R.processarPagamentoMP(E,i); ok(!tem(70).length&&!tem(71).length&&!tem(72).length,'transferência dele e pagamento pendente não viram venda',fins().slice(-3));
// a consulta falha uma vez
pg('108',90,{nome:'Fábio Prova'}); falhas=1; await R.processarPagamentoMP(E,'108'); ok(tem(90).length===1,'Mercado Pago fora do ar por um instante: tenta de novo');
// o aviso não veio: a rotina acha
pg('109',44,{nome:'Gina Rascunho'}); pg('110',45,{nome:'H',x:{external_reference:'lk-abc'}}); if(R.entradasMPRotina){ const n=await R.entradasMPRotina(E); ok(n===1&&tem(44).length===1&&!tem(45).length,'sem aviso: a rotina encontra (e deixa as cobranças da Helena com quem cuida delas)',n); ok((await R.entradasMPRotina(E))===0,'não consulta de novo em seguida'); } else ok(false,'rotina de entradas');
// o extrato lido depois não repete nada
const n0=fins().length, csv='DATE;SOURCE_ID;DESCRIPTION;NET_CREDIT_AMOUNT;NET_DEBIT_AMOUNT;RECORD_TYPE\n'+[['101',495.05],['102',3400],['109',44]].map(([i,v])=>`${hoje}T10:00:00.000-03:00;${i};payment;${v};0;release`).join('\n')+`\n${hoje}T11:00:00.000-03:00;900;Joao Modelo Souza;0;600;payout`;
app([a('9',600,ontem,'Decêndio — João Modelo','out')]); const r=await R.ingerirRelatorioMP(E,csv,ontem,hoje); ok(fins().length===n0&&!tem(600,'out').length,'extrato depois: nada em dobro, nem o salário lançado no RH',r);
saiu.length=0; await R.conciliarMP(E,{}); ok(!saiu.some(t=>/Entrada sem lançamento/.test(t)&&/(500|3\.400|44)/.test(t)),'a conciliação das 18 h não pergunta o que já entrou',saiu);
E.MP_TAXA='0'; pg('111',33,{nome:'Iara Exemplo',taxa:1}); await R.processarPagamentoMP(E,'111'); ok(tem(33).length===1&&!tem(1,'out').length,'dá para desligar a taxa');
console.log('ERROS:',e); process.exit(e?1:0);
