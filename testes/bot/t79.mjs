// v670: pagamento da equipe e ponto do jeito que se fala (dados fictícios)
import {KV,env,ai,msg} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,400));} else console.log('ok  ',m); };
const dono='5574991484460', d=new Date(Date.now()-3*3600e3).toISOString().slice(0,10), F=[['g','Gibson'],['f','Fabrício'],['l','Lucas'],['h','Hugo']].map(([id,nome])=>({id,nome,ativo:true}));
const zera=()=>{KV.clear();KV.set('ponto:cfg',JSON.stringify({funcs:F.map(({id,nome})=>({id,nome}))}));KV.set('cfg:snapshot',JSON.stringify({dados:{funcionarios:F}}));};
const pags=()=>[...KV].filter(([k])=>k.startsWith('pag:')).map(([,v])=>JSON.parse(v)), fins=()=>[...KV.keys()].filter(k=>k.startsWith('fin:')).length, rhp=()=>[...KV].filter(([k])=>k.startsWith('rhp:'));
const dia=(id,q=d)=>JSON.parse(KV.get(`ponto:d:${q}:${id}`)||'[]').map(b=>b.tipo+' '+b.hora).join(', ');
const diz=async t=>{const n=ai.length,r=await msg(dono,t);return{r,ia:ai.length-n};}; let x;
for(const t of ['paguei 200 a gibson','paguei gibson 200 no pix','mandei R$ 200,00 pra gibson','Pagamento do Gibson 200']){ zera(); x=await diz(t); ok(!x.ia&&/Vai para o RH/.test(x.r)&&!fins()&&!pags().length&&JSON.parse(rhp()[0][1]).valor===200,'pergunta o tipo, sem virar gasto: '+t,x); }
const id=rhp()[0][0].slice(4), bot=t=>msg(dono,'',{type:'interactive',text:undefined,interactive:{type:'button_reply',button_reply:{id:`rhp|${id}|${t}`,title:t}}});
x=await bot('adiantamento'); ok(pags().length===1&&pags()[0].tipo==='adiantamento'&&pags()[0].valor===200,'tocou no botão: entra no RH',[x,pags()]); x=await bot('vale'); ok(pags().length===1,'tocou duas vezes: não duplica',x);
x=await diz('paguei 200 a gibson'); ok(/já está anotado/.test(x.r)&&pags().length===1,'repetiu: avisa que já está',x);
for(const [t,tp,v] of [['vale de 50 pro hugo','vale',50],['dei um vale de 100,50 pra lucas','vale',100.5],['adiantei 1.150 pro lucas','adiantamento',1150],['gibson recebeu 400 ontem da quinzena','decendio',400]]){ zera(); x=await diz(t); ok(!x.ia&&pags().length===1&&pags()[0].tipo===tp&&pags()[0].valor===v&&!fins(),'direto no RH: '+t,[x,pags()]); }
zera(); KV.set('mpx:p:m1',JSON.stringify({h:'m1',valor:200,data:d,hora:'20:06',sentido:'out',desc:'payment',semNome:true})); x=await diz('dei um vale de 200 pra gibson hoje'); ok(pags().length===1&&!KV.get('mpx:p:m1'),'resolve junto o Pix que estava sem nome',[x,pags()]);
// não é pagamento da equipe
for(const t of ['paguei o almoço do gibson 20','paguei 80 de disco de corte','paguei 100 de diesel pro gibson','gastei 50 com o gibson no mercado','paguei 300 a carlos']){ zera(); x=await diz(t); ok(!pags().length&&!rhp().length,'não vira pagamento da equipe: '+t,x); }
for(const t of ['não paguei 200 a gibson','vou pagar 200 a gibson amanhã','paguei 200 a gibson e 100 a lucas','recebi 200 de gibson','paguei 200 a gibson?']){ zera(); x=await diz(t); ok(!pags().length&&!rhp().length,'não age sozinha: '+t,x); }
// ponto
for(const [t,id,q] of [['lança ponto do fabricio hoje 7h as 12h e 13h as 17h','f','entrada 07:00, saida_almoco 12:00, volta_almoco 13:00, saida 17:00'],['Fabrício trabalhou hoje das 13:47 às 17:45','f','entrada 13:47, saida 17:45'],['coloca que o hugo entrou 7h e saiu 17h30 hoje','h','entrada 07:00, saida 17:30']]){ zera(); x=await diz(t); ok(!x.ia&&dia(id)===q,'ponto: '+t,[x,dia(id)]); }
x=await diz('que horas o hugo chegou hoje?'); ok(!x.ia&&/Entrada: 07:00/.test(x.r),'pergunta do ponto na hora',x);
for(const t of ['fabricio não trabalhou hoje das 7h as 12h','fabricio trabalhou hoje das 17h as 12h','fabricio trabalhou das 7h as 12h','fabricio trabalhou hoje das 7h as 12h?','fabricio trabalhou hoje das 7h as 12h na obra da maria']){ zera(); await diz(t); ok(!dia('f'),'não lança: '+t,dia('f')); }
console.log('ERROS:',e); process.exit(e?1:0);
