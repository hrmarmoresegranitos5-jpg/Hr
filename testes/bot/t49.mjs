// v643: pró-labore com limite + gasto pessoal visto no extrato do Mercado Pago (nomes e valores fictícios)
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
// períodos
ok(T.plPeriodo('2026-12-31').prox==='2027-01-01'&&T.plPeriodo('2027-02-25').fim==='2027-02-28'&&T.plPeriodo('2026-12-10').prox==='2026-12-11','períodos');
limpa('2026-12-28'); ok(/Ainda não há limite/.test(await diz('meu limite')),'sem limite explica',D());
ok(/\*R\$ 900,00\* por período/.test(await diz('meu limite 900')),'define',D()); ok(/Ainda pode tirar \*R\$ 900,00\*/.test(await diz('quanto posso tirar?')),'quanto posso',D());
ok(/^\*Pode\.\*[\s\S]*700,00/.test(await diz('posso gastar 200?')),'pode',D()); ok(/\*Não pode\.\*[\s\S]*R\$ 100,00 saem do próximo/.test(await diz('posso gastar 1000 reais?')),'não pode',D());
ok(!/Pode\.\*|Não pode/.test(await diz('posso gastar 200 em disco de corte para a loja?')),'compra da loja não entra',D()); ok(fins().length===0,'perguntar não lança nada');
snap(50); ok(/\*Melhor não\.\*/.test(await diz('posso tirar 200?')),'caixa apertado',D()); snap();
await msg(outro,'meu limite 50'); ok(await rest()===90000,'só o dono muda');
// extrato: netflix entra sozinha como pessoal, avisa e desconta
const c1=csv([['2026-12-28','111','Netflix.com',45.9],['2026-12-28','112','POSTO EXEMPLO LTDA',150],['2026-12-28','113','LOJA TAL DESCONHECIDA',80]]);
sent.length=0; let r=await T.ingerirRelatorioMP(env,c1,'2026-12-27','2026-12-28'); await T.plAvisarAutos(env,r.autos);
ok(fins().find(x=>x.value===45.9)?.retirada===true&&fins().find(x=>x.value===150)?.cat==='combustivel','pessoal e loja separados',JSON.stringify(fins())); ok(/Gasto pessoal no Mercado Pago\*\nR\$ 45,90 · Netflix[\s\S]*pode tirar \*R\$ 854,10\*[\s\S]*\[Foi da loja\]/.test(D())&&!/POSTO/i.test(D()),'aviso',D());
r=await T.ingerirRelatorioMP(env,c1,'2026-12-27','2026-12-28'); ok(fins().length===2&&!r.autos.length,'ler de novo não repete');
// corrigir: foi da loja
const kn=fins().find(x=>x.value===45.9).k; await bt(outro,'plj|'+kn+'|fixo'); ok(fins().find(x=>x.k===kn).cat==='prolabore','estranho não corrige'); await bt(dono,'plj|'+kn); ok(/lista|Escolher/.test(D())||/com o que, na loja/.test(D()),'pergunta categoria',D());
await bt(dono,'plj|'+kn+'|fixo'); let x=fins().find(x=>x.k===kn); ok(x.cat==='fixo'&&!x.retirada&&await rest()===90000&&KV.get('cor:'+x.waId+':cat'),'corrigiu e pediu ao app');
// desconhecido: sempre tem Pessoal
G('globalThis.__travas={}')(); sent.length=0; await T.perguntarDesconhecidosMPX(env,r.desconhecidos.length?r.desconhecidos:[...KV.keys()].filter(k=>k.startsWith('mpx:p:')).map(k=>k.slice(6))); ok(/loja ou pessoal\?[\s\S]*\[.*Pessoal \(retirada\)\|Não lembro\]/.test(D()),'botão Pessoal',D());
const h=[...KV.keys()].find(k=>k.startsWith('mpx:p:')).slice(6); await bt(dono,`mpq|${h}|prolabore`); ok(/Pessoal|Pró-labore/.test(D())&&/820,00/.test(D()),'respondeu pessoal mostra o que resta',D()); ok(await rest()===82000,'descontou uma vez');
r=await T.ingerirRelatorioMP(env,csv([['2026-12-28','120','LOJA TAL DESCONHECIDA',30]]),'2026-12-27','2026-12-28'); ok(r.autos[0]?.cat==='prolabore'&&await rest()===79000,'aprendeu a loja',JSON.stringify(r.autos));
// "foi pessoal" em texto
ok(/entrou no seu pró-labore/.test(await diz('o de 150 foi pessoal'))&&await rest()===64000,'virou pessoal pelo valor',D()); ok(/entrou no seu pró-labore|limite/.test(D()),'mostra resto');
const n0=fins().length; await diz('o cliente é pessoal gente boa'); ok(fins().length===n0&&await rest()===64000,'frase solta não muda nada',D());
// passou do limite → desconta no próximo período
r=await T.ingerirRelatorioMP(env,csv([['2026-12-28','130','Spotify',800]]),'2026-12-27','2026-12-28'); sent.length=0; await T.plAvisarAutos(env,r.autos); ok(/Passou R\$ 160,00[\s\S]*01\/01/.test(D()),'passou',D());
ok(/a partir de 01\/01/.test(await diz('meu limite 1000'))&&(await T.plEstado(env)).lim===90000,'aumento só depois',D());
dia('2027-01-02'); let s=await T.plEstado(env); ok(s.lim===100000&&s.deve===16000&&s.resta===84000,'virada desconta',JSON.stringify(s));
ok(/\*R\$ 500,00\* por período/.test(await diz('meu limite 500'))&&(await T.plEstado(env)).resta===34000,'baixar vale na hora',D());
dia('2027-01-12'); s=await T.plEstado(env); ok(s.lim===50000&&s.deve===0,'dívida quitada no período seguinte',JSON.stringify(s));
// app já importou e devolveu sem categoria (isProLabore): continua contando uma vez
limpa('2026-12-28'); await diz('meu limite 900'); await T.ingerirRelatorioMP(env,csv([['2026-12-28','111','Netflix.com',100]]),'2026-12-27','2026-12-28'); x=fins()[0]; x.importado=true; x.importadoTs=Date.parse('2026-12-28T14:00:00Z'); KV.set(x.k,JSON.stringify(x));
for (const cat of ['Pró-labore','']) { const item={id:'1',waId:x.waId,type:'out',value:100,date:x.date,desc:x.desc,cat}; KV.set('app:fin',JSON.stringify({ts:Date.parse('2026-12-28T15:00:00Z'),itens:[item],conf:{ok:true}})); ok(await rest()===80000,'depois do app: categoria "'+cat+'"',String(await rest())); }
// Pix pelo e-mail e pelo print: mesmo aviso; mercado sempre pergunta
limpa('2026-12-28'); await diz('meu limite 900'); const pd=(h,v)=>KV.set('mpx:p:'+h,JSON.stringify({h,valor:v,sentido:'out',data:'2026-12-28',hora:'12:00',desc:'Pix enviado',semNome:true,id:h}));
pd('aa1',60);pd('aa2',70);pd('aa3',80); KV.set('mpx:r:SUPERMERCADO_EXEMPLO',JSON.stringify({cat:'prolabore',n:3,med:70})); KV.set('mpx:r:BOUTIQUE_EXEMPLO',JSON.stringify({cat:'prolabore',n:2,med:60}));
sent.length=0; const it=(nome,valor)=>({nome,valor,sentido:'out',data:'2026-12-28',hora:'12:00'}); const ap=await T.mpxAplicarItens(env,[it('Boutique Exemplo',60),it('Supermercado Exemplo',70),it('Posto Exemplo',80)],['aa1','aa2','aa3']);
ok(/Gasto pessoal[\s\S]*60,00 · Boutique Exemplo[\s\S]*840,00/.test(D())&&!/Posto/.test(D()),'Pix do e-mail avisa',D()); ok(ap.comNome.length===1&&/Supermercado/.test(ap.comNome[0].desc),'mercado pergunta',JSON.stringify(ap.comNome)); ok(await rest()===84000,'descontou só o pessoal');
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
