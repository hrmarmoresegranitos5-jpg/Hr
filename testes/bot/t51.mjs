// v645: multa e juros dos boletos — mesmo Asaas de mentira do t50; original: Asaas (boletos dos clientes) com um Asaas de mentira. HRBOT=/caminho/antigo.js roda o mesmo teste em outra versão. Nomes e CPF fictícios.
import {T,KV,env,sent,msg} from './sim.mjs';
const G=c=>T.agoraBahia.constructor('f',c); G('globalThis.__D0=Date;globalThis.Date=class extends __D0{constructor(...a){ if(a.length) super(...a); else super(globalThis.__f);} static now(){return globalThis.__f}};')();
const agora=(d,h='15:00')=>G('globalThis.__f='+Date.parse(d+'T'+h+':00Z'))(), solta=()=>G('globalThis.__travas={};globalThis.__asTr=null')(); const keep=setInterval(()=>{},1e3);
let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':String(x).slice(0,600)); }, dono='5574991484460', cli='5574999000011'; globalThis.__aiFn=()=>JSON.stringify({resposta:'[IA]'});
const D=()=>sent.filter(s=>String(s.to).slice(-8)==='91484460').map(s=>s.txt).join('\n'), C=()=>sent.filter(s=>String(s.to).slice(-8)==='99000011').map(s=>s.type+':'+(s.txt||'')).join('\n');
const fins=()=>[...KV].filter(([k])=>/^fin:/.test(k)).map(([,v])=>JSON.parse(v));
let A; const novo=()=>{A={pays:[],hooks:[],transf:[],posts:0,falha:null,zap:0};}; const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s});
globalThis.__fetchFn=async(url,o={})=>{ if(/graph\.facebook\.com.*\/messages/.test(url)&&A.zap&&String(JSON.parse(o.body).to).slice(-8)==='99000011') return J({error:{message:'fora da janela'}},400);
  if(!/api\.asaas\.com/.test(url)) return null; const u=new URL(url),p=u.pathname.replace('/v3',''),m=o.method||'GET',b=o.body&&typeof o.body==='string'?JSON.parse(o.body):{};
  if(A.falha){ const r=A.falha(m,p,u); if(r) return r; }
  if(p==='/customers') return m==='GET'?J({data:[]}):J({id:'cus_1'});
  if(p==='/payments'&&m==='POST'){ A.posts++; const n=b.installmentCount||1, inst=n>1?'ins_'+A.posts:null; for(let i=0;i<n;i++) A.pays.push({id:'pay_'+A.posts+'_'+(i+1),installment:inst,customer:'cus_1',value:(b.totalValue||b.value)/n,dueDate:`2027-0${1+i}-27`,status:'PENDING',externalReference:b.externalReference,bankSlipUrl:'https://x/b.pdf'}); return J(A.pays[A.pays.length-n]); }
  if(p==='/payments'){ const st=u.searchParams.get('status'),ex=u.searchParams.get('externalReference'); return J({data:A.pays.filter(x=>(!st||x.status===st)&&(!ex||x.externalReference===ex)),hasMore:false}); }
  let k; if(k=p.match(/^\/installments\/(\w+)\/payments$/)) return J({data:A.pays.filter(x=>x.installment===k[1])}); if(/paymentBook$/.test(p)) return new Response(new Uint8Array([37,80,68,70]),{status:200});
  if((k=p.match(/^\/payments\/(\w+)$/))&&m==='PUT'){ const x=A.pays.find(x=>x.id===k[1]); if(A.exige&&!(b.billingType&&b.value&&b.dueDate)) return J({errors:[{description:'campos obrigatórios'}]},400); Object.assign(x,b); x.status=x.dueDate<'2027-02-10'&&x.dueDate<A.hoje?'OVERDUE':'PENDING'; return J(x); }
  if(k=p.match(/^\/payments\/(\w+)$/)) return J(A.pays.find(x=>x.id===k[1])||{}); if(/pixQrCode|identificationField/.test(p)) return J({});
  if(p==='/webhooks'&&m==='GET') return J({data:A.hooks}); if(p==='/webhooks'){ A.hooks.push({id:'w'+A.hooks.length,...b}); return J({}); }
  if(k=p.match(/^\/webhooks\/(\w+)$/)){ const w=A.hooks.find(x=>x.id===k[1]); if(m==='DELETE') A.hooks=A.hooks.filter(x=>x!==w); else Object.assign(w,b); return J(w||{}); }
  if(p==='/transfers') return J({data:A.transf}); return J({}); };
env.ASAAS_API_KEY='x'; env.WORKER_URL='https://bot.exemplo';
const ID='1798000000123', REF='B00000123'; const zera=(jan=1)=>{KV.clear();novo();solta();sent.length=0;agora('2026-12-28');KV.set('ini:91484460','1'); if(jan) KV.set('ult:'+cli,String(Date.parse('2026-12-28T14:00:00Z')));};
const pedido=async()=>{ await T.salvarPedido(env,{id:ID,nome:'Maria Exemplo',numero:cli,valor:2000,pago:1000,boleto:{nome:'Maria Exemplo',cpf:'00000000191',end:'Rua A, 1, Centro',cidade:'Pilão Arcado',cep:'47240000',total:2000,entrada:1000,resto:1000,n:2}}); KV.set('bolpend:'+ID,'1'); return T.lerPedido(env,ID); };
const ev=async(event,pg,id=event+pg.id+Math.random())=>{ try{ await T.bolEvento(env,{id,event,payment:pg}); }catch(x){ return x; } };

const carne=async()=>{ await T.bolEnviarCarne(env,await pedido()); solta(); sent.length=0; }, P=i=>A.pays[i], X=async i=>(await T.bolLer(env,REF)).parcelas[i];
const bt=id=>{sent.length=0; return msg(dono,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});};
const atrasa=async d=>{ zera(); await carne(); agora(d); A.hoje=d; solta(); Object.assign(P(0),{status:'OVERDUE',fine:{value:2},interest:{value:1}}); Object.assign(P(1),{fine:{value:2},interest:{value:1}}); KV.set('asaas:whtoken','h'.repeat(40)); };
// venceu 27/01/2027 (quarta). 06/02 = 10 dias: 500 + 10,00 + 1,67 = 511,67
ok(T.bolAtualizado({venc:'2027-01-27',valor:500},'2027-02-06').total===511.67,'conta do atraso');
// fim de semana e feriado: sábado 30/01 → segunda 01/02 sem multa; terça já conta desde o vencimento
const at=(v,h)=>T.bolAtualizado({venc:v,valor:500},h); ok(at('2027-01-30','2027-02-01').total===500&&at('2027-01-30','2027-02-02').dias===3,'sábado: segunda sem multa, terça com 3 dias',JSON.stringify([at('2027-01-30','2027-02-01'),at('2027-01-30','2027-02-02')]));
ok(at('2027-02-08','2027-02-10').total===500&&at('2027-02-08','2027-02-11').dias===3,'carnaval 2027 (8 e 9/02)'); ok(at('2027-03-26','2027-03-29').total===500&&at('2027-05-27','2027-05-28').total===500,'Sexta-feira Santa e Corpus Christi');
// mudar a data de boleto atrasado
await atrasa('2027-02-06'); A.exige=0; await msg(dono,'mude a data dos boletos da Maria pro dia 15'); ok(P(0).dueDate==='2027-02-15'||P(0).dueDate==='2027-01-15','data mudou',P(0).dueDate); ok(P(0).value===511.67&&P(0).fine?.value===2&&P(1).value===500,'data nova mantém multa e juros do atraso',JSON.stringify(A.pays)); ok(/511,67[\s\S]*já com R\$ 11,67/.test(D()),'conta ao dono',D()); ok(P(0).dueDate!==P(1).dueDate||/ficaram no mesmo dia \(15\/02\/2027\), somando R\$ 1\.011,67/.test(D()),'dois boletos no mesmo dia: avisa',D()); console.log('---\n'+D());
await atrasa('2027-02-06'); await msg(dono,'mude a data dos boletos da Maria pro dia 15 sem juros'); ok(P(0).value===500&&P(0).fine?.value===2,'perdoar só quando ele pede',D());
// data mudada direto no painel do Asaas
await atrasa('2027-02-06'); Object.assign(P(0),{dueDate:'2027-02-20',status:'PENDING'}); await ev('PAYMENT_UPDATED',P(0)); solta(); sent.length=0; if(T.bolVigia) await T.bolVigia(env); ok(/saíram R\$ 11,67[\s\S]*\[Cobrar\|Deixar sem\]/.test(D()),'mudou no painel: pergunta',D()); console.log('---\n'+D());
await bt('bolenc|'+REF+'|'+P(0).id); ok(P(0).value===511.67&&P(0).dueDate==='2027-02-20'&&(await X(0)).valor===511.67,'Cobrar repõe',JSON.stringify(P(0))+D()); solta(); KV.delete('uv:bolenc:dia:2027-02-06'); for(const k of [...KV.keys()]) if(/bolvigia/.test(k)) KV.delete(k); sent.length=0; if(T.bolVigia) await T.bolVigia(env); ok(!/Cobrar/.test(D()),'não pergunta de novo',D());
// boleto sem a regra no Asaas
await atrasa('2027-01-10'); P(0).status='PENDING'; P(1).fine={value:0}; P(1).interest={value:0}; if(T.bolVigia) await T.bolVigia(env); ok(/está no Asaas sem multa e sem juros/.test(D()),'boleto sem regra: pergunta',D()); await bt('bolenc|'+REF+'|'+P(1).id); ok(P(1).fine.value===2&&P(1).interest.value===1&&P(1).value===500,'regra colocada');
// pagou atrasado
const paga=async(v,o={})=>{ await atrasa('2027-02-06'); Object.assign(P(0),{status:'RECEIVED',value:v,paymentDate:'2027-02-06',clientPaymentDate:'2027-02-06',...o}); await ev('PAYMENT_RECEIVED',P(0)); return D(); };
ok(/10 dias de atraso[\s\S]*Faltaram R\$ 11,67/.test(await paga(500)),'pagou sem encargos: avisa',D()); console.log('---\n'+D()+'\n---'); ok(!/Atenção/.test(await paga(511.67,{originalValue:500})),'pagou certo: sem alarme',D()); ok(!/Atenção/.test(await paga(500,{clientPaymentDate:'2027-01-27',paymentDate:'2027-01-29'})),'pagou no dia e compensou depois: sem alarme',D());
await paga(500); solta(); await msg(dono,'asaas conferir'); ok(/Maria Exemplo, boleto 1: 10 dia\(s\), faltaram R\$ 11,67/.test(D())&&/OK · Multa de 2%/.test(D()),'conferir mostra',D());
// lembrete no fim de semana
{ const tx=(v,h)=>(T.bolTextoDia({nome:'Maria',parcelas:[{n:1,st:'aberta',venc:v,valor:500}]},h,'L')||{}).texto||''; ok(/último dia para pagar sem multa/.test(tx('2027-01-30','2027-02-01'))&&!/atraso|venceu/.test(tx('2027-01-30','2027-02-01'))&&/Hoje|hoje vence|oje vence/.test(tx('2027-01-27','2027-01-27')),'lembrete certo',tx('2027-01-30','2027-02-01')+tx('2027-01-27','2027-01-27')); }
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
