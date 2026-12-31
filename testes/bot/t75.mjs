// v668: Helena sem embaralhar (frases reais do dono, dados fictícios)
import fs from 'fs'; import {DatabaseSync} from 'node:sqlite'; import {W,KV,env,sent,ai,msg} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,600));} else console.log('ok  ',m); };
const dono='5574991484460', hoje=new Date(Date.now()-3*3600e3).toISOString().slice(0,10), Y=+hoje.slice(0,4), iso=(m,d)=>{let a=`${Y}-${m}-${d}`; return a>new Date(Date.now()+31*864e5).toISOString().slice(0,10)?`${Y-1}-${m}-${d}`:a;};
KV.set('ponto:cfg',JSON.stringify({funcs:[{id:'g',nome:'Gibson'},{id:'f',nome:'Fabrício'}]}));
const lerPag=()=>[...KV.entries()].filter(([k])=>k.startsWith('pag:')).map(([k,v])=>JSON.parse(v));
const snap={funcionarios:[{id:'g',nome:'Gibson',ativo:true},{id:'f',nome:'Fabrício',ativo:true}]};
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W75=')+'\n;globalThis.__R={esperarRajada,donoRapido,rapDatas,pagIgual,mpxJaNoRH,perguntarDesconhecidosMPX,adiadosSoltar,filaDb,gpixRota,waCitar,acessosTexto,filaReprocessar};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R;
// batidas guardadas
const poe=(d,id,...b)=>KV.set(`ponto:d:${d}:${id}`,JSON.stringify(b.map(([tipo,hora,status],i)=>({id:'b'+i,tipo,hora,ts:Date.parse(d+'T'+hora+':00-03:00'),status:status||'ok'}))));
poe(iso('12','16'),'g',['entrada','06:48'],['saida_almoco','08:19']); poe(iso('12','17'),'g',['entrada','06:53'],['saida_almoco','13:07'],['volta_almoco','13:12'],['saida','16:08','pendente']); poe(iso('12','29'),'f',['saida_almoco','13:47'],['saida','17:45']);
const semIA=async t=>{const n=ai.length, r=await msg(dono,t); return {r,ia:ai.length-n};};
let x=await semIA('Mostra as batidas do Gibson nos dias 16, 17 e 19/12. Não muda nada, só mostra.'); ok(x.ia===0&&/06:48/.test(x.r)&&/16:08 \(espera sua aprovação\)/.test(x.r)&&/nenhuma batida/.test(x.r),'3 dias de uma vez, sem IA',x);
x=await semIA('Mostra as batidas do Fabrício no dia 29/12.'); ok(x.ia===0&&/saída não batida|13:47 até volta não batida/.test(x.r),'um dia só',x);
x=await semIA('Lança o ponto do Fabrício no dia 29/12: entrada 13:47, saída 17:45.'); ok(x.ia===0&&/Lancei o ponto de \*?Fabrício/.test(x.r)&&/Entrada: 13:47/.test(x.r),'lança na hora',x);
x=await semIA('Lança o ponto do Gibson no dia 17/12: entrada 7h, almoço 12h às 13h, saída 16h.'); ok(x.ia===0&&/Entrada: 07:00/.test(x.r)&&/12:00 até 13:00/.test(x.r)&&/Saída: 16:00/.test(x.r),'horas com "h"',x);
const antes=KV.get(`ponto:d:${iso('12','16')}:g`); for(const t of ['Lança o ponto do Gibson no dia 16/12: entrada 7h, saída 5h','Lança o ponto do Gibson no dia 16/12: entrada 7h e ele esqueceu de bater','Lança o ponto do Marcos no dia 16/12: entrada 7h, saída 16h']) await msg(dono,t); ok(KV.get(`ponto:d:${iso('12','16')}:g`)===antes,'frase estranha: não lança nada, vai para a IA');
ok(R.rapDatas('dias 30, 31 e 02/01').length===3&&R.rapDatas('dia 31/02').length===0,'datas inválidas recusadas',R.rapDatas('dias 30, 31 e 02/01'));
x=await semIA('Pagamento de Gibson'); ok(!lerPag().length,'sem gasto perguntado: não registra nada',x);
// gasto do Mercado Pago que já está no RH
const E2=Object.assign(Object.create(null),env), gasto=(h,v,extra={})=>{KV.set('mpx:p:'+h,JSON.stringify({h,valor:v,data:hoje,hora:'20:06',sentido:'out',desc:'payment',semNome:true,...extra})); KV.set('mpq:ult',h);};
KV.set('pag:0001-1',JSON.stringify({k:'pag:0001-1',funcId:'g',nome:'Gibson',valor:200,tipo:'decendio',data:hoje,importado:true})); gasto('h1',200);
x=await semIA('Pagamento de Gibson'); ok(x.ia===0&&/já está no RH/.test(x.r)&&!KV.get('mpx:p:h1')&&lerPag().length===1&&![...KV.keys()].some(k=>k.startsWith('fin:'))&&![...KV.keys()].some(k=>k.startsWith('mpx:r:')),'não lança de novo nem ensina regra',x);
gasto('h2',350); x=await semIA('pagamento do Fabrício'); ok(/Ainda não está no RH/.test(x.r)&&/Adiantamento/.test(x.r)&&lerPag().length===1,'não está no RH: pergunta com botões',x);
KV.set('cfg:snapshot',JSON.stringify({dados:snap})); await new Promise(z=>setTimeout(z,3));
x=await semIA('Registra pagamento da quinzena do Gibson: R$ 400,00, no Pix, dia 24/12.'); let q=lerPag().find(z=>z.valor===400); ok(x.ia===0&&q&&q.tipo==='decendio'&&q.data===iso('12','24')&&q.funcId==='g','registra o pagamento sem IA',[x,q]);
x=await semIA('Registra pagamento da quinzena do Gibson: R$ 400,00, no Pix, dia 24/12.'); ok(/já está anotado/.test(x.r)&&lerPag().filter(z=>z.valor===400).length===1,'repetiu sem querer: não lança em dobro',x);
sent.length=0; gasto('h3',200); KV.delete('mpx:pq:h3'); await env.HR_KV.get('x'); 
// módulo direto, com banco de verdade para a fila
const D=new DatabaseSync(':memory:'), db={prepare(q){let a=[];const st=()=>D.prepare(q);const o={bind(...v){a=v.map(z=>z===undefined?null:z);return o},async run(){const r=st().run(...a);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},async first(){return st().get(...a)||null},async all(){return{results:st().all(...a)}}};return o}};
const saiu=[]; const f0=globalThis.fetch; globalThis.fetch=async(u,o={})=>{ if(/graph\.facebook\.com.*\/messages/.test(String(u))){const b=JSON.parse(o.body); if(b.type)saiu.push(b); return new Response(JSON.stringify({messages:[{id:'w'+saiu.length}]}))} return new Response('{}'); };
const ev=()=>Object.assign({},env,{HR_DB:db,ESPERA_CLIENTE:'1'}); const st0=globalThis.setTimeout; globalThis.setTimeout=(f,ms,...a)=>st0(f,Math.min(ms||0,20),...a);
await R.filaDb(ev()); const M=(id,t)=>({id,from:dono,type:'text',timestamp:'1',text:{body:t}});
let e1=ev(), m1=M('a1','Lança o ponto do Fabrício no dia 29/12: entrada 13:47, saída 17:45.'); await R.esperarRajada(e1,m1); let e2=ev(), m2=M('a2','Pagamento de Gibson'); await R.esperarRajada(e2,m2); ok(m2.text.body==='Pagamento de Gibson','a mensagem antiga não gruda na nova',m2.text.body);
const p=[M('b1','quero ver'),M('b2','o orçamento da Maria')]; const rr=await Promise.all([R.esperarRajada(ev(),p[0]),(async()=>{await new Promise(z=>st0(z,5));return R.esperarRajada(ev(),p[1])})()]); ok(rr[0]===true&&p[1].text.body==='quero ver\no orçamento da Maria','mandadas em seguida continuam juntas',[rr,p[1].text.body]);
D.exec('DELETE FROM msg_fila'); D.prepare('INSERT INTO msg_fila (id,de,em,m) VALUES (?,?,?,?)').run('z1',dono,Date.now()-20000,'{}'); saiu.length=0;
await R.perguntarDesconhecidosMPX(ev(),['h3']); ok(!saiu.length&&/h3/.test(KV.get('mpx:adiado')||''),'no meio da conversa: a pergunta do gasto espera',saiu); await R.adiadosSoltar(ev()); ok(!saiu.length,'ainda conversando: continua esperando');
D.exec('UPDATE msg_fila SET em = 1'); await R.adiadosSoltar(ev()); const tx=JSON.stringify(saiu); ok(/pagamento de \*Gibson\* que já está no RH\?/.test(tx)&&/mpq\|h3\|rh/.test(tx)&&!KV.get('mpx:adiado'),'conversa acabou: pergunta com o nome, em 1 toque',tx);
// resposta demorada cita a pergunta
const ec=ev(); ec._filaId='wamid.P'; ec._ctx={de:dono}; ec._t0=Date.now()-1000; ok(!R.waCitar(ec,dono,'x').context,'rápida: sem citar'); ec._t0=Date.now()-15000; ok(!R.waCitar(ec,dono,'Essa está dando mais trabalho').context&&R.waCitar(ec,dono,'pronto').context.message_id==='wamid.P'&&!R.waCitar(ec,dono,'pronto 2').context,'demorada: cita uma vez só');
// Gmail: conversa com 80 avisos, o mais novo por último
KV.set('cfg:gpixkey','kk'); KV.set('gpix:ligado','1'); gasto('h4',77.7,{hora:undefined}); const ag=Date.now(), itens=[...Array(80)].map((_,i)=>({id:'e'+i,ts:ag-(80-i)*3600e3,assunto:'Seu Pix foi enviado',tipo:'pix',txt:`Você enviou R$ ${i===79?'77,70':'5,0'+(i%10)}\nLoja Exemplo Nova\nCPF/CNPJ ***\n`}));
itens[79].ts=ag; const rs=await R.gpixRota(new Request('https://x.test/gpix',{method:'POST',body:JSON.stringify({chave:'kk',itens})}),ev(),new URL('https://x.test/gpix'),null); await rs.json(); const g4=JSON.parse(KV.get('mpx:p:h4')||'null'); ok((g4&&/Loja Exemplo Nova/.test(g4.desc))||KV.get('mpx:l:h4'),'e-mail mais novo é lido e dá nome ao gasto',g4);
const at=await R.acessosTexto(ev()); ok(/Último e-mail de Pix: hoje/.test(at),'"o que você consegue ver" mostra o último e-mail',at);
console.log('ERROS:',e); process.exit(e?1:0);
