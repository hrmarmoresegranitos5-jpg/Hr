// v655: pergunta o saldo e confere os gastos (nomes e valores inventados)
import {T,KV,env,sent,msg} from './sim.mjs';
const G=c=>T.agoraBahia.constructor('f',c); G('globalThis.__D0=Date;globalThis.Date=class extends __D0{constructor(...a){ if(a.length) super(...a); else super(globalThis.__f);} static now(){return globalThis.__f}};')();
const dia=d=>{const f=Date.parse(d+'T15:00:00Z'); G('globalThis.__f='+f)();}; const keep=setInterval(()=>{},1e3);
let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':x); }, dono='5574991484460', outro='5574999000077'; globalThis.__aiFn=()=>JSON.stringify({resposta:'[IA]'});
const D=()=>sent.filter(s=>String(s.to).slice(-8)==='91484460').map(s=>s.txt).join('\n'), diz=async t=>{G('globalThis.__travas={}')(); await msg(dono,t); return D();};
const bt=(f,id)=>msg(f,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});
const snap=(r=5000)=>KV.set('cfg:snapshot',JSON.stringify({em:Date.parse('2026-12-28T15:00:00Z'),dados:{geradoEm:new Date(Date.parse('2026-12-28T14:00:00Z')).toISOString(),orcamentos:[],agenda:[],proLabore:{sugeridoMes:3000,jaRetiradoMes:0,restanteSugerido:r}}}));
const fins=()=>[...KV].filter(([k])=>/^fin:/.test(k)).map(([,v])=>JSON.parse(v)), rest=async()=>(await T.plEstado(env)).resta;
const csv=l=>'DATE;SOURCE_ID;DESCRIPTION;NET_CREDIT_AMOUNT;NET_DEBIT_AMOUNT\n'+l.map(([d,id,n,v])=>`${d}T12:30:00.000-03:00;${id};${n};0;${v}`).join('\n');
const limpa=d=>{KV.clear();dia(d);snap();KV.set('ini:91484460','1');};
// cenário: hoje segunda 28/12/2026
const HJ='2026-12-28', dd=n=>new Date(Date.parse(HJ+'T12:00:00Z')+n*864e5).toISOString().slice(0,10); let fid=1;
const lan=(d,v,cat,desc,type='out')=>{const id=Date.parse(d+'T12:00:00Z')+(fid++);KV.set('fin:'+id+'-'+fid,JSON.stringify({id,k:'fin:'+id+'-'+fid,waId:'w'+fid,type,value:v,date:d,desc,cat,importado:false}));};
const cen=(o={})=>{ limpa(HJ); fid=1; const D={geradoEm:new Date(Date.parse(HJ+'T14:00:00Z')).toISOString(),orcamentos:[],clientes:[],boletos:o.bol||[],agenda:o.ag||[],custosFixos:o.fix||[{nome:'Aluguel',valor:800},{nome:'Internet',valor:100}],resumoFinanceiro:{mesAnterior:{mes:'2026-11',impostos:300},mesAtual:{mes:'2026-12',impostos:400,retirado:o.ret||0,lucroLiquido:o.luc??3000}},proLabore:{restanteSugerido:5000}};
 KV.set('cfg:snapshot',JSON.stringify({ts:Date.parse(HJ+'T14:00:00Z'),dados:D})); if(o.mp!==null) KV.set('mpx:saldo',JSON.stringify({valor:o.mp??10000,data:'2026-12-27',em:Date.parse(HJ+'T06:00:00Z')}));
 for(let i=1;i<=90;i+=3) lan(dd(-i),90,'combustivel','Diesel posto'); for(const n of [-8,-18,-28,-38,-48,-58,-68,-78,-88]) lan(dd(n),1500,'mao_obra','Pagamento equipe'); if(o.pagos) o.pagos.forEach(x=>lan(...x)); };
const E=()=>T.ctEstado(env), perto=(a,b,t=2)=>Math.abs(a-b)<=t;

const vai=(d,h=11)=>G('globalThis.__f='+Date.parse(d+'T'+String(h).padStart(2,'0')+':30:00Z'))(), agora=()=>G('return globalThis.__f')(), zerar=()=>{sent.length=0;}, novo=(v,cat,desc,type='out',x={})=>{const id=agora()+(fid++);const k='fin:'+id+'-'+(100+fid);KV.set(k,JSON.stringify({id,k,waId:'wa'+id+(100+fid),type,value:v,date:new Date(agora()-3*36e5).toISOString().slice(0,10),desc,cat,importado:false,...x}));return k;};
// pergunta sozinha, na segunda cedo
cen({mp:null}); vai('2026-12-28'); zerar(); await T.ctPerguntaRotina(env); let r=D(); ok(/Quanto tem agora no \*banco\* e em \*dinheiro\*\?/.test(r),'pergunta o saldo cedo',r); console.log(r+'\n---'); zerar(); await T.ctPerguntaRotina(env); ok(!D(),'pergunta uma vez',D());
r=await diz('3500 no banco e 200 em dinheiro'); ok(/Banco R\$ 3\.500,00, Dinheiro R\$ 200,00\. Total \*R\$ 3\.700,00\*/.test(r)&&/Da próxima vez/.test(r),'entende os dois juntos',r); console.log(r+'\n---');
// quarta: sumiu dinheiro
vai('2026-12-29'); novo(300,'insumos','Disco de corte'); novo(1000,'','Maria pagou','in'); vai('2026-12-30'); KV.delete('ct:pede'); await T.ctPerguntaRotina(env); r=await diz('3900, 100'); ok(/Faltam R\$ 400,00 que ninguém anotou[\s\S]*Deveria ter R\$ 4\.400,00, mas tem R\$ 4\.000,00/.test(r)&&/Foi pessoal\|Foi da loja\|Não sei/.test(r),'3700 + 1000 − 300 = 4400: faltam 400',r); console.log(r+'\n---');
const kd=()=>[...KV.keys()].filter(k=>k.startsWith('ct:dif:')).pop()?.slice(7); await diz('meu limite 900'); await bt(dono,'ctd|pes|'+kd()); ok(/Lancei R\$ 400,00 como retirada sua[\s\S]*500,00/.test(D())&&fins().some(x=>x.value===400&&x.cat==='prolabore'),'foi pessoal: sai do limite',D());
// sexta: tudo batendo (o ajuste não conta de novo)
vai('2026-12-31'); novo(150,'combustivel','Diesel'); vai('2027-01-01'); await T.ctPerguntaRotina(env); r=await diz('3750 no banco e 100 em dinheiro'); ok(/os gastos batem/.test(r)&&!/Faltam/.test(r),'batendo: diz que bate',r);
// explicou escrevendo: na próxima não vira sobra
vai('2027-01-04'); r=await diz('tenho 3650 no banco e 50 em dinheiro'); ok(/Faltam R\$ 150,00/.test(r),'faltou 150',r); vai('2027-01-04',12); novo(150,'mao_obra','Almoço da equipe'); vai('2027-01-06'); r=await diz('tenho 3650 no banco e 50 em dinheiro'); ok(/os gastos batem/.test(r),'explicação escrita não conta duas vezes',r); vai('2027-01-08'); r=await diz('tenho 4000 no banco e 50 em dinheiro'); ok(/R\$ 350,00 a mais/.test(r),'sobrou: pergunta se alguém pagou',r);
vai('2027-01-11'); r=await diz('tenho 3800 no banco e 50 em dinheiro'); await bt(dono,'ctd|nao|'+kd()); ok(/sem explicação/.test(D()),'não sei: soma no mês',D());
// disse só uma conta: pede a outra, sem acusar falta
vai('2027-01-13'); r=await diz('tenho 2000 no banco'); ok(/falta o dinheiro em mãos/.test(r)&&!/ninguém anotou/.test(r),'faltou dizer o dinheiro: pede',r); r=await diz('nada em dinheiro'); ok(/Faltam R\$ 1\.850,00 que ninguém/.test(r),'completou: aí confere',r);
// Mercado Pago: usa as datas do extrato e as saídas que esperam resposta
cen({mp:null}); vai('2026-12-28'); KV.set('mpx:saldo',JSON.stringify({valor:2000,data:'2026-12-27',em:agora()})); await diz('tenho 100 em dinheiro'); vai('2026-12-30'); novo(200,'','Cliente','in',{origem:'mp',date:'2026-12-28'}); KV.set('mpx:p:abc',JSON.stringify({h:'abc',valor:500,data:'2026-12-29',sentido:'out',desc:'Fulano'})); KV.set('mpx:saldo',JSON.stringify({valor:1700,data:'2026-12-29',em:agora()})); r=await diz('tenho 100 em dinheiro'); ok(/os gastos batem/.test(r),'Mercado Pago bate com a saída pendente',r);
// ver gastos
cen(); vai('2026-12-28',15); novo(180,'insumos','Supermercado Central'); novo(75,'outros','Pagamento avulso'); novo(60,'combustivel','Posto Beira Rio'); const kr=novo(60,'combustivel','Posto Beira Rio'); novo(40,'prolabore','Farmácia'); r=await diz('ver gastos'); ok(/Gastos dos últimos 7 dias/.test(r)&&/Supermercado Central.*pode ser pessoal/.test(r)&&/Pagamento avulso.*sem categoria/.test(r)&&/Posto Beira Rio.*parece repetido/.test(r)&&!/Farmácia.*pode ser/i.test(r),'aponta o que olhar',r); console.log(r+'\n---');
const ks=[...KV].find(([k,v])=>/^fin:/.test(k)&&/Supermercado/.test(v))[0]; await bt(dono,'ctg|'+ks); ok(/Foi com o quê/.test(D()),'corrigir: pergunta',D()); await bt(dono,'ctg|'+ks+'|prolabore'); ok(JSON.parse(KV.get(ks)).cat==='prolabore','virou pessoal',D()); await bt(dono,'ctg|'+kr+'|rep'); ok(KV.has(kr)&&/apague só um/.test(D()),'repetido: não apaga sozinha',D());
// jeitos de falar e o que não pode confundir
cen(); vai('2026-12-28',15); KV.set('ct:pede',String(agora())); for(const t of ['gastei 300 com disco','posso gastar 200?','recebi 500 da Maria','3 metros de soleira']){ const a=KV.get('cfg:ct'); await diz(t); ok(KV.get('cfg:ct')===a,'não vira saldo: '+t,KV.get('cfg:ct')); }
KV.delete('ct:pede'); { const a=KV.get('cfg:ct'); await diz('3500'); ok(KV.get('cfg:ct')===a,'número solto sem pergunta não vira saldo'); } KV.set('ct:pede',String(agora())); r=await diz('1.250,50 no banco, nada em dinheiro'); ok(/Banco R\$ 1\.251,00, Dinheiro R\$ 0,00|Banco R\$ 1\.250/.test(r),'centavos e nada',r);
r=await diz('me pergunta o saldo todo dia'); ok(/segunda a sábado/.test(r)&&JSON.parse(KV.get('cfg:ct')).dias.length===6,'todo dia',r); r=await diz('só uso mercado pago'); ok(/só pergunto do dinheiro/.test(r),'só Mercado Pago',r); await diz('desligar avisos de saldo'); vai('2026-12-29'); zerar(); await T.ctPerguntaRotina(env); ok(!D(),'dá para desligar',D()); zerar(); await msg(outro,'ver gastos'); ok(!/Gastos dos/.test(sent.map(s=>s.txt).join()),'só o dono vê');
console.log('ERROS:',e); clearInterval(keep); process.exit(e?1:0);
