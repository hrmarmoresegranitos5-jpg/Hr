// v638: AUDITORIA das respostas depois da proposta — não repete pergunta nem resposta, não pede o que já tem, "ok/sim/não" só valem para a última pergunta (nomes fictícios)
import {T,KV,env,sent,msg} from './sim.mjs';
import fs from 'fs';
const fx=T.agoraBahia.constructor('f',`const D=Date; globalThis.Date=class extends D{constructor(...a){ if(a.length) super(...a); else super(f);} static now(){return f}};`), fixo=Date.parse('2026-12-23T13:00:00Z'); fx(fixo);
let e=0,n=0; const ok=(c,m)=>{ n++; if(!c){e++;console.log('ERRO',m);} }, keep=setInterval(()=>{},1000), cli='5574999000001',u='99000001';
const novo=(x={},s={})=>{KV.clear();KV.set('cfg:snapshot',JSON.stringify({em:fixo,dados:{geradoEm:new Date(fixo).toISOString(),orcamentos:[],agenda:[]}}));KV.set('ini:'+u,'1');KV.set('apr2:'+u,'1');KV.set('chm:cv:'+u,JSON.stringify({em:Math.random(),x:{num:cli,nome:'Ana Exemplo',id:'1',orcNum:'ORC-1',valor:4200,prazo:4746,data:'2026-12-18',prazoDias:5,projeto:'Cozinha',material:'Preto São Gabriel',dias:5,dia:'2027-01-11',bloco:['2027-01-11'],...x},s:{of:{t:'pix',pct:5},ate:'2026-12-23',ate7:'2026-12-30',...s},etapa:'oferta'}));KV.set('ca:'+cli,JSON.stringify({dados:{nome:'Ana'},hist:[]}));};
let sys=''; globalThis.__aiFn=(a)=>{ if(/JÁ SABEMOS|PRÓXIMA PERGUNTA|HR M/.test(a)) sys=a; return JSON.stringify({resposta:'[IA]'}); };
const H=()=>sent.filter(s=>s.txt&&String(s.to).slice(-8)===u).map(s=>s.txt).join(' '), D=()=>sent.filter(s=>s.txt&&String(s.to).slice(-8)==='91484460').map(s=>s.txt).join('\n');
const conv=async(l,x,s)=>{ novo(x,s); const r=[]; for(const t of l){ if(t.loc) await msg(cli,'',{type:'location',location:t.loc,text:undefined}); else await msg(cli,t); r.push({c:H(),d:D()}); const b=sent.filter(s=>s.txt&&String(s.to).slice(-8)===u).map(s=>s.txt.replace(/ \[[^\]]*\]$/,'')); ok(b.length<=3&&b.every(y=>y.length<=170),'balão grande ou demais: '+JSON.stringify(b.map(y=>[y.length,y]))); } return r; };
const FECHA=/quer fechar/, NAO=/Obrigada por me responder/; let r;
// 1) "ok/sim/não" fora de hora não fecham nem encerram
for (const p1 of ['tá caro','isso é golpe?','tem garantia?','me manda o orçamento de novo','vou pensar','tem desconto?','quero trocar a pedra','tem outro dia?','posso parcelar no cartão?']) for (const p2 of ['ok','sim','não','obrigada','beleza']) { r=await conv([p1,p2]); ok(!FECHA.test(r[1].d)&&!NAO.test(r[1].c),`${p1} → ${p2}: ${r[1].c}`); ok(!r[1].c||r[1].c!==r[0].c,'repetiu: '+p1+' → '+p2); }
// 2) nunca a mesma fala duas vezes, e a 3ª vez não sai resposta pronta
for (const t of ['tá caro','tem desconto?','tem outro dia?','posso parcelar no cartão?','quanto tempo demora?','quero trocar a pedra','me manda o orçamento de novo','tem garantia?','isso é golpe?','vou pensar']) { r=await conv([t,t,t]); const f=r.map(y=>y.c).filter(y=>y&&y!=='[IA]'); ok(new Set(f).size===f.length,'mesma fala: '+t+' '+JSON.stringify(f)); }
// 3) não pergunta o que o cliente já disse
r=await conv(['faz por 3500?']); ok(!/Qual valor/.test(r[0].c),'valor já dito'); r=await conv(['só em fevereiro']); ok(!/Qual semana/.test(r[0].c),'data já dita'); r=await conv(['quero trocar a pedra por branco itaúnas']); ok(!/\?/.test(r[0].c),'pedra já dita: '+r[0].c);
r=await conv(['tem desconto?','3500']); ok(/fecha por: "3500"/.test(r[1].d)&&/Anotado/.test(r[1].c),'valor respondido'); r=await conv(['tem outro dia?','depois do dia 20']); ok(/prefere esta data/.test(r[1].d),'data respondida: '+r[1].d);
r=await conv(['posso parcelar no cartão?','no pix mesmo','sim']); ok(/Posso confirmar/.test(r[1].c)&&FECHA.test(r[2].d),'pix e fecha');
// 4) pede só o que falta
r=await conv(['quero fechar'],{temEnd:1}); ok(!/me mande/.test(r[0].c),'nada falta: '+r[0].c); r=await conv(['quero fechar']); ok(/só o endereço/.test(r[0].c)&&!/nome completo/.test(r[0].c),'só endereço'); r=await conv(['quero fechar'],{nome:'Ana'}); ok(/nome completo e o endereço/.test(r[0].c),'os dois'); r=await conv(['quero fechar'],{projeto:'Soleira',dia:undefined,bloco:undefined}); ok(!/me mande/.test(r[0].c),'soleira não pede endereço');
r=await conv(['quero fechar','Ana Fictícia de Souza','Rua Fictícia 10, Centro','ok'],{nome:'Ana'}); ok(/Falta só o endereço/.test(r[1].c)&&/Assim que o Sr\. Hangel/.test(r[2].c)&&!r[3].c,'um de cada vez: '+JSON.stringify(r.map(y=>y.c)));
r=await conv(['quero fechar','meu nome é Ana Fictícia de Souza, rua Fictícia 10'],{nome:'Ana'}); ok(/nome: Ana Fictícia de Souza · endereço: rua Fictícia 10/.test(r[1].d),'juntos: '+r[1].d);
r=await conv(['quero fechar',{loc:{latitude:-10,longitude:-42}}]); ok(/Localização recebida/.test(r[1].c)&&/maps/.test(r[1].d),'localização');
for (const t of ['me chama amanhã às 10','quanto custa a cuba?','estou no trabalho agora','boa tarde tudo bem']) { r=await conv(['quero fechar',t],{nome:'Ana'}); ok(!/mandou os dados/.test(r[1].d),'pegou à toa: '+t+' '+r[1].d); }
// 5) "sim" repetido: um cartão só para o dono, e não fica respondendo
r=await conv(['sim','sim','sim']); ok(r.filter(y=>FECHA.test(y.d)).length===1&&!r[2].c,'sim repetido'); r=await conv(['ok']); ok(/Posso confirmar/.test(r[0].c)&&!FECHA.test(r[0].d),'ok mostra o resumo, não fecha');
r=await conv(['tem desconto?','quero fechar']); ok(/também tinha pedido mais desconto/.test(r[1].d),'avisa pendência');
// 6) se outra pessoa falou depois, "sim" não vale para a pergunta antiga
novo(); await msg(cli,'quanto tempo demora?'); { const k=JSON.parse(KV.get('ca:'+cli)); k.hist.push({role:'assistant',content:'Quer ver fotos?'}); KV.set('ca:'+cli,JSON.stringify(k)); } await msg(cli,'sim'); ok(!FECHA.test(D()),'sim para outra pergunta');
// 7) o que a IA recebe
sys=''; r=await conv(['tem garantia?','a cuba é redonda ou quadrada?']); ok(/CLIENTE COM PROPOSTA ABERTA/.test(sys)&&/NÃO peça CPF, foto/.test(sys)&&/JÁ CONVERSADO[^.]*garantia/.test(sys)&&!/FUNIL DA VISITA, JÁ/.test(sys),'orientação da IA: '+sys.length);
// 8) Pix do valor antigo não sai pela conversa
novo(); KV.set('orcenv:'+cli,JSON.stringify({em:fixo-86400000,nome:'Ana',valor:4200,orcNum:'ORC-1'})); await msg(cli,'pode fechar'); ok(!/4\.200/.test(H()),'valor antigo: '+H());
if (process.env.SHOTS) { const S=[]; for (const [l,x] of [[['faz por 3500?','ok']],[['tá caro','sim']],[['isso é golpe?','ok']],[['tem desconto?','conseguiu o desconto?']],[['pode reservar','ok'],{temEnd:1}]]) { r=await conv(l,x); l.forEach((t,i)=>S.push([t,r[i].c])); S.push(['---','']); } fs.writeFileSync(process.env.SHOTS,JSON.stringify(S)); }
clearInterval(keep); console.log('CONFERIDOS:',n,'ERROS:',e); process.exit(e?1:0);
