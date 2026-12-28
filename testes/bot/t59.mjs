// v651: avisos automáticos (vídeo do dia desligado)
import {T,KV,env,sent,msg} from './sim.mjs'; import {d1} from './d1sqlite.mjs';
const G=c=>T.agoraBahia.constructor('f',c); G('globalThis.__D0=Date;globalThis.Date=class extends __D0{constructor(...a){ if(a.length) super(...a); else super(globalThis.__f);} static now(){return globalThis.__f}};')();
let agora=Date.parse('2026-12-28T13:00:00Z'); const passa=min=>{agora+=min*60000;G('globalThis.__f='+agora)();}; passa(0); const keep=setInterval(()=>{},1e3);
let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':'\n     '+String(x).slice(0,700)); }, cli='5574999000011', dono='5574991484460';
const C=()=>sent.filter(s=>String(s.to).slice(-8)==='99000011').map(s=>s.type+':'+(s.txt||'')).join('\n'), D=()=>sent.filter(s=>String(s.to).slice(-8)==='91484460').map(s=>s.txt).join('\n');
const zera=(jan=1)=>{G('globalThis.__travas={};globalThis.__onbTab=globalThis.__bolDocsTab=globalThis.__travasTabela=globalThis.__onbRot=0')();env.HR_DB=d1();KV.clear();sent.length=0;KV.set('ini:91484460','1');KV.set('ini:99000011','1');if(jan)KV.set('ult:'+cli,String(agora));};
let ext={}; globalThis.__aiFn=s=>/Extraia dados cadastrais/.test(s)?JSON.stringify(ext):JSON.stringify({resposta:'[IA]'});
const diz=async(t,x={})=>{passa(1);G('globalThis.__travas={}')();KV.set('ult:'+cli,String(agora));ext=x;sent.length=0;await msg(cli,t);return C();}, bt=async id=>{passa(1);G('globalThis.__travas={}')();sent.length=0;await msg(cli,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});return C();};
const audio=async t=>{passa(1);sent.length=0;await msg(cli,'',{type:'audio',audio:{id:'a',voice:true},_texto:t,text:undefined});return C();};
const O=()=>T.onbLer(env,cli); env.ASAAS_API_KEY='x'; let r;
const abre=(fp,v=5578.5,bol)=>T.onbIniciarApp(env,{num:cli,nome:'Marcos Exemplo',qId:'q1',orcNum:'ORC-1',valor:v,projeto:'Cozinha',material:'Preto São Gabriel',prazo:15,formaPag:fp,...(bol?{bol}:{})});

const limpa=()=>{zera(); passa(1500); KV.set('ult:'+cli,String(agora));};
const dizD=async t=>{passa(1);G('globalThis.__travas={}')();sent.length=0;await msg(dono,t);return D();}, J=k=>JSON.parse(KV.get(k)||'null');
const job=async(id,x)=>{await T.estGravar(env,{id,criado:agora,tipo:'video',midias:[],editar:true,montagem:true,estado:'na_fila',...x});};
zera(); KV.set('vd:cfg','{"ligado":true,"hora":9}'); await job('auto1',{pedidoDono:false}); await job('meu1',{pedidoDono:true}); KV.set('ed:fila','["auto1","meu1"]'); KV.set('vd:ultimo',JSON.stringify({pid:'auto1',em:agora-9e6})); env.IG_TOKEN='x'; env.IG_USER_ID='1';
sent.length=0; for(let i=0;i<4;i++){ await T.vdRotina(env); passa(30); } ok(!/v[ií]deo/i.test(D()),'nenhum aviso de vídeo durante a manhã',D());
ok(J('ed:fila').join()==='meu1','sai da fila só o que ela montaria sozinha',KV.get('ed:fila'));
ok(!(await T.vdCfg(env)).ligado,'desligado mesmo para quem tinha ligado antes'); r=await dizD('video do dia ligar'); ok((await T.vdCfg(env)).ligado,'dá para ligar de novo',r);
r=await dizD('para de mandar mensagem sobre vídeo'); ok(/não mando mais \*Vídeo do dia/.test(r)&&!(await T.vdCfg(env)).ligado,'fala normal desliga o vídeo',r);
r=await dizD('não quero mais receber dica'); ok(/Dica do dia/.test(r)&&KV.get('cfg:dicas')==='0','dica',r); r=await dizD('desligar avisos de post'); ok(J('avisos:off').insta===1,'post',r); r=await dizD('desligar avisos de orçamentos parados'); ok(J('avisos:off').parados===1,'parados',r);
r=await dizD('avisos automáticos'); ok(/Vídeo do dia: desligado/.test(r)&&/Dica do dia: desligado/.test(r)&&/Gastos da IA .*: \*ligado/.test(r),'lista mostra o que está ligado',r); r=await dizD('ligar avisos de post'); ok(!J('avisos:off').insta,'liga de novo',r);
r=await dizD('para de me mandar isso'); ok(/Qual destes/.test(r),'sem dizer qual: pergunta',r);
for(const t of ['para de mandar mensagem pra esse cliente','não precisa mandar o boleto','monta um vídeo da cozinha','manda o vídeo pro instagram']){ const a=KV.get('vd:cfg')+KV.get('avisos:off'); r=await dizD(t); ok(!/não mando mais|Qual destes/.test(r)&&a===KV.get('vd:cfg')+KV.get('avisos:off'),'não confunde: '+t,r); }
r=await diz('para de mandar mensagem de vídeo'); ok(!/Sr\. Hangel: não mando/.test(r),'cliente não mexe nos avisos',r);
console.log('ERROS:',e); clearInterval(keep); process.exit(e?1:0);
