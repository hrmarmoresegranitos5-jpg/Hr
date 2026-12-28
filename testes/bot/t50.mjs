// v644: Asaas (boletos dos clientes) com um Asaas de mentira. HRBOT=/caminho/antigo.js roda o mesmo teste em outra versão. Nomes e CPF fictícios.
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
  if(k=p.match(/^\/payments\/(\w+)$/)) return J(A.pays.find(x=>x.id===k[1])||{}); if(/pixQrCode|identificationField/.test(p)) return J({});
  if(p==='/webhooks'&&m==='GET') return J({data:A.hooks}); if(p==='/webhooks'){ A.hooks.push({id:'w'+A.hooks.length,...b}); return J({}); }
  if(k=p.match(/^\/webhooks\/(\w+)$/)){ const w=A.hooks.find(x=>x.id===k[1]); if(m==='DELETE') A.hooks=A.hooks.filter(x=>x!==w); else Object.assign(w,b); return J(w||{}); }
  if(p==='/transfers') return J({data:A.transf}); return J({}); };
env.ASAAS_API_KEY='x'; env.WORKER_URL='https://bot.exemplo';
const ID='1798000000123', REF='B00000123'; const zera=(jan=1)=>{KV.clear();novo();solta();sent.length=0;agora('2026-12-28');KV.set('ini:91484460','1'); if(jan) KV.set('ult:'+cli,String(Date.parse('2026-12-28T14:00:00Z')));};
const pedido=async()=>{ await T.salvarPedido(env,{id:ID,nome:'Maria Exemplo',numero:cli,valor:2000,pago:1000,boleto:{nome:'Maria Exemplo',cpf:'00000000191',end:'Rua A, 1, Centro',cidade:'Pilão Arcado',cep:'47240000',total:2000,entrada:1000,resto:1000,n:2}}); KV.set('bolpend:'+ID,'1'); return T.lerPedido(env,ID); };
const ev=async(event,pg,id=event+pg.id+Math.random())=>{ try{ await T.bolEvento(env,{id,event,payment:pg}); }catch(x){ return x; } };
// 1. caminho normal
zera(); let r=await T.bolEnviarCarne(env,await pedido()); ok(r===true&&A.posts===1&&/2º boleto/.test(C()),'carnê normal chega',C()+D());
// 2. o Asaas cria e cai no meio
zera(); let ped=await pedido(); A.falha=(m,p)=>/installments/.test(p)?J({errors:[{description:'fora do ar'}]},500):null; r=await T.bolEnviarCarne(env,ped); ok(!r&&/Não consegui gerar/.test(D()),'caiu no meio: avisa o dono',D());
A.falha=null; solta(); sent.length=0; r=await T.bolEnviarCarne(env,await T.lerPedido(env,ID)); ok(r===true&&A.posts===1&&/2º boleto/.test(C())&&!KV.has('bolpend:'+ID),'tentou de novo: aproveita os boletos e o cliente recebe',JSON.stringify({r,posts:A.posts})+C()+D());
// 3. consulta falhou: não cria no escuro
zera(); ped=await pedido(); A.falha=(m,p,u)=>m==='GET'&&p==='/payments'?J({},500):null; await T.bolEnviarCarne(env,ped); ok(A.posts===0,'sem conseguir consultar, não cria em dobro','posts='+A.posts);
// 4. cliente fora das 24 h / WhatsApp recusa
zera(0); await T.bolEnviarCarne(env,await pedido()); ok(/template/.test(C())&&!/text:|document/.test(C()),'fora das 24 h vai por modelo',C()); zera(); A.zap=1; r=await T.bolEnviarCarne(env,await pedido()).catch(x=>'quebrou'); ok(r===false&&/não entregou[\s\S]*\/b\//.test(D()),'WhatsApp recusou: dono fica sabendo com o link',D());
// 5. pagamento
const carne=async()=>{ A.zap=0; await T.bolEnviarCarne(env,await pedido()); solta(); sent.length=0; }, P=i=>A.pays[i], X=async i=>(await T.bolLer(env,REF)).parcelas[i];
zera(); await carne(); Object.assign(P(0),{status:'RECEIVED',value:510,paymentDate:'2026-12-27'}); await ev('PAYMENT_RECEIVED',P(0)); let f=fins(); ok(f.length===1&&f[0].value===510&&f[0].date==='2026-12-27'&&(await X(0)).st==='paga','pago: entra uma vez, com o dia certo',JSON.stringify(f)); ok(/Boleto 1\/2/.test(D())&&!/confirmar|recusar/.test(D()),'aviso limpo ao dono',D());
await ev('PAYMENT_CONFIRMED',P(0)); ok(fins().length===1,'aviso repetido não soma');
// 6. Finanças falhou na hora do aviso
zera(); await carne(); Object.assign(P(0),{status:'RECEIVED',paymentDate:'2026-12-28'}); const put=env.HR_KV.put; env.HR_KV.put=async(k,...a)=>{ if(/^fin:/.test(k)) throw new Error('KV fora'); return put(k,...a); }; await ev('PAYMENT_RECEIVED',P(0),'evt1'); env.HR_KV.put=put; ok((await X(0)).st!=='paga','Finanças falhou: não finge que deu baixa',(await X(0)).st);
solta(); if(T.bolVigia){ KV.set('asaas:whtoken','h'.repeat(40)); await T.bolVigia(env); } else await T.bolRegua(env); ok(fins().length===1&&(await X(0)).st==='paga','a vigia recupera o dinheiro',JSON.stringify(fins()));
// 7. pagou adiantado e o aviso não chegou (fila parada)
zera(); await carne(); KV.set('asaas:whtoken','h'.repeat(40)); A.hooks=[{id:'w1',url:'https://bot.exemplo/asaas/webhook',enabled:true,interrupted:true,events:['PAYMENT_RECEIVED']}]; Object.assign(P(1),{status:'RECEIVED',paymentDate:'2026-12-28'});
await (T.bolVigia||T.bolRegua)(env); ok(fins().length===1&&A.hooks[0].interrupted===false&&A.hooks[0].events.includes('PAYMENT_REFUNDED'),'fila parada: religa e dá baixa',JSON.stringify(A.hooks)+fins().length); ok(/fila estava parada/.test(D()),'conta ao dono',D());
// 8. devolvido, apagado, cancelada não falta
zera(); await carne(); await ev('PAYMENT_DELETED',P(1)); Object.assign(P(0),{status:'RECEIVED'}); await ev('PAYMENT_RECEIVED',P(0)); ok(/Quitado/.test(D()),'cancelado não conta como faltando',D()); await ev('PAYMENT_REFUNDED',P(0)); f=fins(); ok(f.length===2&&f.reduce((t,x)=>t+(x.type==='in'?1:-1)*x.value,0)===0&&(await X(0)).st==='estornada','devolvido sai das Finanças',JSON.stringify(f));
// 9. lembrete que não foi
zera(); await carne(); agora('2027-01-27'); A.zap=1; await T.bolRegua(env); let b=await T.bolLer(env,REF); ok(!(b.cob.n>0)&&/não chegou a 1 cliente/.test(D()),'lembrete não entregue: dono sabe',JSON.stringify(b.cob)+D());
// 10. ligar / status / conferir
if(T.bolVigia){
zera(); A.hooks=[{id:'w1',url:'https://bot.exemplo/asaas/webhook',enabled:true,events:[]}]; KV.set('asaas:whtoken','velho'); A.falha=(m,p)=>m!=='GET'&&/webhooks/.test(p)?J({errors:[{description:'negado'}]},400):null; await msg(dono,'asaas ligar'); ok(/recusou/.test(D())&&KV.get('asaas:whtoken')==='velho'&&A.hooks.length===1,'ligar falhou: nada se perde',D());
A.falha=null; await msg(dono,'asaas ligar'); ok(/ligado/.test(D())&&A.hooks[0].authToken===KV.get('asaas:whtoken')&&A.hooks[0].authToken.length>=32,'ligar',D());
let rq=t=>T.rotaAsaas(new Request('https://x/asaas/webhook',{method:'POST',headers:{'asaas-access-token':t},body:JSON.stringify({id:'z',event:'PAYMENT_RECEIVED',payment:{id:'nada'}})}),env); ok((await rq('errado')).status===401&&KV.has('asaas:recusado'),'token errado recusado'); ok((await rq(KV.get('asaas:whtoken'))).status===200,'token certo');
await msg(dono,'como está o asaas'); ok(/senha errada[\s\S]*Último aviso recebido: 28\/12\/2026/.test(D()),'status diz a verdade',D()); await carne(); Object.assign(P(0),{status:'RECEIVED',paymentDate:'2026-12-20'}); await msg(dono,'asaas conferir'); ok(/senha do aviso não batia[\s\S]*Maria Exemplo, boleto 1: R\$ 500,00/.test(D()),'conferir',D()); console.log('---\n'+D()+'\n---');
solta(); await msg(dono,'asaas conferir'); ok(/funcionando[\s\S]*já está com baixa[\s\S]*Nenhum carnê/.test(D()),'conferir de novo: tudo certo',D());
await msg('5574999000077','asaas conferir'); ok(!/Conferência/.test(sent.map(s=>s.txt).join()),'só o dono confere');
}
// 11. Asaas → Mercado Pago não é venda nova
zera(); A.transf=[{value:510,netValue:510,status:'DONE',effectiveDate:'2026-12-28'}]; const csv='DATE;SOURCE_ID;DESCRIPTION;NET_CREDIT_AMOUNT;NET_DEBIT_AMOUNT\n2026-12-28T12:30:00.000-03:00;701;Pix recebido;510;0\n2026-12-28T13:30:00.000-03:00;702;Pix recebido;300;0'; r=await T.ingerirRelatorioMP(env,csv,'2026-12-27','2026-12-28'); ok(fins().length===1&&fins()[0].value===300,'transferência do Asaas ignorada; a outra segue normal',JSON.stringify(fins()));
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
