// v673: saldo acertado no app vale mais que a estimativa; relatório do Mercado Pago que não chega (dados fictícios)
import fs from 'fs'; import {KV,env} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,500));} else console.log('ok  ',m); };
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W82=')+'\n;globalThis.__R={ctSaldo,painelMP,mpxAcharArquivo,extratoMPTick,dataBahia,isoSomaDias};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R;
const E=Object.assign(Object.create(null),env,{MP_ACCESS_TOKEN:'x',MP_TRAVA_MS:'1'}), hoje=R.dataBahia(), ag=Date.now(), H=3600000;
let lista=[], pedidos=[];
globalThis.fetch=async(u,o={})=>{ u=String(u);
  if(/payments\/search/.test(u)) return new Response(JSON.stringify({results:[{id:1,status:'approved',date_approved:new Date(ag-H).toISOString(),transaction_details:{net_received_amount:1331}}],paging:{total:1}}));
  if(/release_report\/list/.test(u)) return new Response(JSON.stringify(lista));
  if(/release_report$/.test(u)&&o.method==='POST'){ pedidos.push(JSON.parse(o.body)); return new Response('{"id":1}',{status:202}); }
  return new Response('{}'); };
KV.set('mpx:saldo',JSON.stringify({valor:0.19,data:R.isoSomaDias(hoje,-1),em:ag-20*H,ts:ag-24*H}));
const foto=(em,atual,ger=ag)=>KV.set('cfg:snapshot',JSON.stringify({dados:{geradoEm:new Date(ger).toISOString(),caixaAcertado:em?{em,atual}:null}}));
const pn=await R.painelMP(E,60); ok(pn.saldo&&pn.saldo.valor===0.19&&!pn.saldo.agora,'o painel mostra o saldo do relatório, não a conta estimada',pn.saldo);
foto(ag-2*H,7059.44); let s=await R.ctSaldo(E); ok(s.total===7059.44&&s.partes.length===1,'o saldo acertado no app vale mais que a estimativa',s.partes);
KV.set('cfg:ct',JSON.stringify({contas:{'Mercado Pago':{v:9.22,em:ag-H},Banco:{v:50,em:ag-H}}})); s=await R.ctSaldo(E); ok(Math.abs(s.total-59.22)<.01,'o que ele disser à Helena depois do acerto vale mais, mesmo com a estimativa mais nova',s.partes);
KV.delete('cfg:ct'); foto(ag-2*H,7059.44,ag-6*24*H); s=await R.ctSaldo(E); ok(s.total!==7059.44,'app sem abrir há 6 dias: não usa saldo velho',s.partes);
foto(null); s=await R.ctSaldo(E); ok(s.partes.every(p=>p.nome==='Mercado Pago'),'sem acerto: segue como antes',s.partes);
// relatório
const de=R.isoSomaDias(hoje,-30), est={de,ate:hoje,criadoEm:ag,tentativas:0}, arq=(n,b,f,o={})=>({file_name:n,begin_date:b+'T03:00:00Z',end_date:new Date(f).toISOString(),date_created:new Date(f).toISOString(),...o});
lista=[arq('cobre.csv',R.isoSomaDias(de,-2),ag-8*H)]; ok((await R.mpxAcharArquivo(E,est,true))[0]==='cobre.csv','aceita relatório que cobre o período');
lista=[arq('velho.csv',R.isoSomaDias(de,-20),ag-72*H)]; ok(!(await R.mpxAcharArquivo(E,est,true)).length,'não aceita relatório velho');
lista=[arq('p.csv',de,ag,{status:'pending'})]; ok(!(await R.mpxAcharArquivo(E,est,true)).length,'não aceita o que ainda está em preparo');
KV.set('mpx:cfg2','1'); const põe=t=>{KV.delete('mpx:lock');KV.delete('mpx:csv');KV.set('mpx:estado',JSON.stringify({...est,criadoEm:ag-100*60000,tentativas:t}));};
põe(0); await R.extratoMPTick(E,{}); const n=JSON.parse(KV.get('mpx:estado')||'{}'); ok(pedidos.length===1&&n.de===R.isoSomaDias(de,-1)&&n.tentativas===1,'pede de novo com o período diferente',[pedidos,n]);
lista=[arq('p.csv',de,ag,{status:'pending'})]; await R.mpxAcharArquivo(E,est,true); põe(2); await R.extratoMPTick(E,{}); const er=JSON.parse(KV.get('mpx:erro')||'{}').msg||''; ok(/pedi 3 vezes/.test(er)&&/Na conta: 1 relat.*pending/.test(er),'o erro conta o que o Mercado Pago respondeu',er);
console.log('ERROS:',e); process.exit(e?1:0);
