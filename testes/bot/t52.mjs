// v646: prova real do Pix, taxa não informada e cobrança criada no painel — mesmo Asaas de mentira do t50; original: Asaas (boletos dos clientes) com um Asaas de mentira. HRBOT=/caminho/antigo.js roda o mesmo teste em outra versão. Nomes e CPF fictícios.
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
  if(k=p.match(/^\/payments\/(\w+)$/)) return J(A.pays.find(x=>x.id===k[1])||{}); if(/identificationField/.test(p)) return J({});
  if(p==='/webhooks'&&m==='GET') return J({data:A.hooks}); if(p==='/webhooks'){ A.hooks.push({id:'w'+A.hooks.length,...b}); return J({}); }
  if(k=p.match(/^\/webhooks\/(\w+)$/)){ const w=A.hooks.find(x=>x.id===k[1]); if(m==='DELETE') A.hooks=A.hooks.filter(x=>x!==w); else Object.assign(w,b); return J(w||{}); }
  if(p==='/pix/qrCodes/decode'){ if(A.semPerm) return J({errors:[{description:'sem permissão'}]},403); const x=A.pays.find(x=>x.id===b.payload), d=T.bolAtualizado({venc:x.dueDate,valor:x.value},b.expectedPaymentDate); A.dec=b; return J({value:x.value,interest:A.pixRuim?0:d.juros,fine:A.pixRuim?0:d.multa,totalValue:A.pixRuim?x.value:d.total}); }
  if(k=p.match(/^\/payments\/(\w+)\/pixQrCode$/)) return J({payload:k[1]}); if(/^\/customers\/\w+$/.test(p)) return J({name:'José Fora'});
  if(p==='/transfers') return J({data:A.transf}); return J({}); };
env.ASAAS_API_KEY='x'; env.WORKER_URL='https://bot.exemplo';
const ID='1798000000123', REF='B00000123'; const zera=(jan=1)=>{KV.clear();novo();solta();sent.length=0;agora('2026-12-28');KV.set('ini:91484460','1'); if(jan) KV.set('ult:'+cli,String(Date.parse('2026-12-28T14:00:00Z')));};
const pedido=async()=>{ await T.salvarPedido(env,{id:ID,nome:'Maria Exemplo',numero:cli,valor:2000,pago:1000,boleto:{nome:'Maria Exemplo',cpf:'00000000191',end:'Rua A, 1, Centro',cidade:'Pilão Arcado',cep:'47240000',total:2000,entrada:1000,resto:1000,n:2}}); KV.set('bolpend:'+ID,'1'); return T.lerPedido(env,ID); };
const ev=async(event,pg,id=event+pg.id+Math.random())=>{ try{ await T.bolEvento(env,{id,event,payment:pg}); }catch(x){ return x; } };

const carne=async()=>{ await T.bolEnviarCarne(env,await pedido()); solta(); sent.length=0; }, P=i=>A.pays[i], X=async i=>(await T.bolLer(env,REF)).parcelas[i];
const bt=id=>{sent.length=0; return msg(dono,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});};
const atrasa=async d=>{ zera(); await carne(); agora(d); A.hoje=d; solta(); Object.assign(P(0),{status:'OVERDUE',fine:{value:2},interest:{value:1}}); Object.assign(P(1),{fine:{value:2},interest:{value:1}}); KV.set('asaas:whtoken','h'.repeat(40)); };

const conf=async()=>{ solta(); await msg(dono,'asaas conferir'); return D(); };
await atrasa('2026-12-28'); P(0).status='PENDING'; let r=await conf(); ok(/OK · Multa de 2% e juros de 1% nos 2/.test(r)&&/o 1º de Maria Exemplo é R\$ 500,00; se ele pagar em 01\/02\/2027, o Asaas cobra R\$ 510,83/.test(r),'prova do Pix antes de vencer',r); console.log('---\n'+r+'\n---');
delete P(0).fine; delete P(1).interest; A.semPerm=1; r=await conf(); ok(/não informou a multa e os juros de 2 dos 2/.test(r)&&/Não consegui testar[\s\S]*sem permissão/.test(r)&&!/OK · Multa/.test(r),'taxa não informada: não diz OK',r); A.semPerm=0; r=await conf(); ok(/OK · Multa/.test(r)&&/Testei/.test(r),'não informada mas provada no Pix: OK',r);
A.pixRuim=1; r=await conf(); ok(/Pix atrasado sairia errado[\s\S]*cobraria R\$ 500,00; o certo é R\$ 510,83/.test(r),'Pix errado aparece',r); A.pixRuim=0;
P(0).fine={value:5}; P(1).interest={value:1}; P(1).fine={value:2,type:'PERCENTAGE'}; r=await conf(); ok(/com multa de 5% e juros de 1%/.test(r),'taxa diferente do contrato',r);
// rotina do dia: Pix errado avisa uma vez
await atrasa('2027-02-06'); A.pixRuim=1; await T.bolVigia(env); ok(/cobrando errado no Pix[\s\S]*\[Cobrar\|Deixar sem\]/.test(D()),'rotina avisa',D()); solta(); for(const k of [...KV.keys()]) if(/bolvigia|bolenc:dia/.test(k)) KV.delete(k); sent.length=0; await T.bolVigia(env); ok(!/cobrando errado/.test(D()),'sem repetir',D());
// criado no painel
await atrasa('2026-12-28'); P(0).status='PENDING'; A.pays.push({id:'pay_fora',customer:'cus_9',value:300,dueDate:'2027-01-05',status:'PENDING',billingType:'BOLETO',fine:{value:0},interest:{value:0},invoiceUrl:'https://asaas/i/9'},{id:'pay_velho',customer:'cus_9',value:200,dueDate:'2026-12-10',paymentDate:'2026-12-20',clientPaymentDate:'2026-12-20',status:'RECEIVED',billingType:'BOLETO'});
r=await conf(); ok(/José Fora\* · cobrança criada direto no Asaas, R\$ 300,00[\s\S]*\[Colocar\|Deixar assim\]/.test(r)&&/José Fora \(criado no painel\): 10 dia\(s\), faltaram R\$ 4,67/.test(r)&&/Entraram 1 pagamento/.test(r)&&fins().length===0,'painel: mostra tudo e não lança nada',r); const f=A.pays.find(x=>x.id==='pay_fora'); ok(f.fine.value===0,'não muda sem o toque');
await bt('bolenc|asaas|pay_fora'); ok(f.fine.value===2&&f.interest.value===1&&f.value===300&&/asaas\/i\/9/.test(D()),'Colocar',D()); await bt('bolenc|asaas|pay_velho'); ok(/já foi paga/.test(D()),'pago não muda',D());
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
