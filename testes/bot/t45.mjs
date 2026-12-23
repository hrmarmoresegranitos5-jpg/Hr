// v637: respostas da Helena depois da proposta (nomes e números fictícios)
import {T,KV,env,sent,msg} from './sim.mjs';
import fs from 'fs';
const fx=T.agoraBahia.constructor('f',`const D=globalThis.__D||(globalThis.__D=Date); globalThis.Date=class extends D{constructor(...a){ if(a.length) super(...a); else super(f);} static now(){return f}};`);
const fixo=Date.parse('2026-12-23T13:00:00Z'); fx(fixo);
let e=0; const ok=(c,m)=>{ if(!c){e++;console.log('ERRO',m);} }; const keep=setInterval(()=>{},1000), dono='5574991484460', cli='5574999000001', u='99000001';
const base=(x={},s={})=>({x:{num:cli,nome:'Ana Exemplo',id:'1',orcNum:'ORC-1',valor:4200,prazo:4746,data:'2026-12-18',prazoDias:5,projeto:'Cozinha',material:'Preto São Gabriel',dias:5,dia:'2027-01-11',bloco:['2027-01-11','2027-01-12'],...x},s:{of:{t:'pix',pct:5},ate:'2026-12-23',ate7:'2026-12-30',...s},etapa:'oferta',em:Math.random()});
const snap=ag=>KV.set('cfg:snapshot',JSON.stringify({em:fixo,dados:{geradoEm:new Date(fixo).toISOString(),orcamentos:[],agenda:ag||[]}}));
const novo=(x,s)=>{ KV.clear(); snap(); KV.set('ini:'+u,'1'); KV.set('apr2:'+u,'1'); KV.set('chm:cv:'+u,JSON.stringify(base(x,s))); KV.set('ca:'+cli,JSON.stringify({dados:{nome:'Ana'},hist:[]})); KV.set('rt:'+cli,JSON.stringify({num:cli,nome:'Ana',status:'enviado',em:fixo,tipo:'rtp',pedido:'cozinha'})); };
const p=n=>sent.filter(s=>s.to&&s.txt&&String(s.to).slice(-8)===n).map(s=>s.txt);
const fala=async(t,x,s)=>{ novo(x,s); await msg(cli,t); return {c:p(u).join(' '),d:p('91484460').join('\n')}; };
const casos={sim:['sim','Pode reservar','quero fechar','bom dia, pode sim','manda o pix'],pensar:['vou falar com meu marido','vou pensar'],caro:['tá caro','ficou puxado pra mim'],desconto:['faz por 3500?','tem mais desconto?','tá caro, tem desconto?'],data:['tem outro dia?','só em fevereiro'],pagar:['posso parcelar no cartão?','como fica o pagamento'],prazo:['quanto tempo demora?'],muda:['quero trocar a pedra'],pdf:['me manda o orçamento de novo','qual orçamento?'],garantia:['tem garantia?'],golpe:['isso é golpe?','quem é?'],nao:['não quero mais','já fiz com outro']};
const sinal={sim:/Combinado, Ana! Vou confirmar o dia 11\/01 \(segunda\) com o Sr\. Hangel\. Depois te mando o Pix da entrada, de R\$ 1\.995\. O resto fica para a entrega/,pensar:/pode ver com calma.*fim do dia de hoje/,caro:/valor a prazo do orçamento, R\$ 4\.746/,desconto:/melhor condição|vou levar esse pedido/,data:/Qual semana fica melhor|mais perto disso/,pagar:/R\$ 1\.995 agora e R\$ 1\.995 só na entrega/,prazo:/cerca de 5 dias úteis/,muda:/Qual pedra você prefere\?.*refaz a conta/,pdf:/Vou pedir o seu orçamento/,garantia:/12 meses/,golpe:/Faz bem em conferir/,nao:/Tudo bem, Ana/};
const doc=[]; for (const [k,l] of Object.entries(casos)) for (const t of l) { const r=await fala(t); ok(sinal[k].test(r.c),`${k}: "${t}" => ${r.c}`); if (t===l[0]) doc.push([t,r.c]); if (['sim','pensar','caro','desconto','data','muda','pdf','nao'].includes(k)) ok(/Ana/.test(r.d),'avisa o dono: '+t); }
for (const [,c] of doc) ok(!/[\u{1F300}-\u{1FAFF}]|—/u.test(c),'sem emoji/travessão');
for (const t of ['bom dia','quero mas tá caro, dá pra parcelar no cartão e trocar a pedra?','tem cuba redonda?']) { const r=await fala(t); ok(!Object.values(sinal).some(x=>x.test(r.c)),'vai para a assistente: '+t+' => '+r.c); }
// conversa inteira: botão do modelo → resumo → confirmar → dados → dono confirma → Pix da entrada
const bt=(from,id,title)=>msg(from,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title}},text:undefined}); const shots=[]; const g=(who,t)=>shots.push([who,t,p(who==='cliente'?u:'91484460')]);
novo(); await msg(cli,'',{type:'button',button:{text:'Quero continuar',payload:'Quero continuar'},text:undefined}); g('cliente','Quero continuar'); ok(/Fica R\$ 3\.990 no Pix: R\$ 1\.995 agora/.test(p(u).join(' ')),'resumo'); ok(!/quer fechar/.test(p('91484460').join()),'botão ainda não é fechamento');
await bt(cli,'chcl|sim','Pode confirmar'); g('cliente','Pode confirmar'); const cartao=p('91484460'); ok(/quer fechar/.test(cartao.join())&&/Confirmar/.test(cartao.join()),'cartão do dono');
await msg(cli,'Ana Exemplo da Silva, Rua Fictícia 10, Centro'); g('cliente','Ana Exemplo da Silva, Rua Fictícia 10, Centro'); ok(/Anotado, Ana/.test(p(u).join(' ')),'dados');
await bt('5574999000099','chc|ok|'+u,'Confirmar'); ok(!/Confirmado/.test(p(u).join(' ')),'só o dono confirma');
await bt(dono,'chc|ok|'+u,'Confirmar'); shots.push(['dono','Confirmar',p('91484460').slice(0,1)]); shots.push(['cliente','',p(u)]); const fim=p(u).join(' '); ok(/Confirmado, Ana! O seu serviço começa no dia 11\/01 \(segunda\)/.test(fim),'confirmado: '+fim); ok(/mude o valor para R\$ 3\.990/.test(p('91484460').join()),'lembra o app');
await bt(dono,'chc|ok|'+u,'Confirmar'); ok(!p(u).length,'não confirma duas vezes');
// dia tomado
novo(); snap([{cliente:'Outra Obra',inicio:'2027-01-11',entrega:'2027-01-12',etapa:'producao'}]); await msg(cli,'pode reservar'); ok(/outro cliente fechou antes[\s\S]*próximo livre é/.test(p(u).join(' '))&&!/quer fechar/.test(p('91484460').join()),'dia tomado: '+p(u)); doc.push(['pode reservar (dia já ocupado)',p(u).join('\n')]);
await bt(cli,'chcl|sim','Pode confirmar'); ok(/Combinado/.test(p(u).join(' ')),'aceita o novo dia: '+p(u));
// depois da validade
let r=await fala('pode fechar',{}, {ate:'2026-12-22'}); ok(/era até 22\/12/.test(r.c)&&/depois da validade/.test(r.d)&&!/Pix da entrada, de/.test(r.c),'venceu: '+r.c); doc.push(['pode fechar (depois do prazo)',r.c]);
r=await fala('vou pensar',{projeto:'Túmulo'}); ok(/no seu tempo/.test(r.c)&&!/primeiro/.test(r.c),'túmulo sem pressa');
r=await fala('sim',{dias:45}); ok(!/R\$/.test(r.c),'orçamento antigo não cita valor: '+r.c);
r=await fala('sim',{}, {of:{t:'3x'}}); ok(/3x de R\$ 1\.400/.test(r.c),'3x');
novo(); await msg(cli,'tem desconto?'); await msg(cli,'e desconto?'); ok(!/melhor condição/.test(p(u).join(' ')),'não repete a mesma fala');
novo(); KV.set('humano:'+cli,'{}'); await msg(cli,'sim'); ok(!/Combinado/.test(p(u).join(' ')),'dono assumiu: fica quieta');
novo(); KV.delete('chm:cv:'+u); KV.delete('rt:'+cli); await msg(cli,'sim'); ok(!/Combinado|quer fechar/.test(p(u).concat(p('91484460')).join()),'sem proposta não muda nada');
if (process.env.SHOTS) fs.writeFileSync(process.env.SHOTS,JSON.stringify({doc,shots})); clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
