// v650: FILA DAS OBRAS, ninguém passa na frente (nomes inventados)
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
const ped=async(x={})=>{ limpa(); const p={id:'1798400000555',nome:'Marcos Exemplo',numero:cli,valor:1383.91,status:'enviado',etapa:'concluido',projetoApp:'Cozinha',cor:'Preto São Gabriel',interesse:'cozinha',criado:agora-86400000,atualizado:agora,forma_pagto:'pix',fechDono:'pix',instalacao:1,entrega:{endereco:'Rua das Flores, 362'},referencia:'Rua das Flores, 362',despachadoEm:agora-80000000,...x}; await T.salvarPedido(env,p); KV.set('cliped:'+cli,p.id); return p; };

const PG={pago:1383.91,pagoEm:1}, OB=(cliente,fechadoEm,inicio,entrega,x={})=>({cliente,servico:'Bancada',fechadoEm,inicio,entrega,etapa:'producao',concluido:false,instala:true,valor:1000,pago:500,...x});
const AG=()=>[OB('Ana Teste','2026-12-01','2026-12-28','2027-01-06'),OB('Marcos Exemplo','2026-12-05','2027-01-06','2027-01-12'),OB('Beto Teste','2026-12-10','2027-01-12','2027-01-15')];
const snap=(ag=AG(),h=0)=>KV.set('cfg:snapshot',JSON.stringify({em:agora-h*36e5,dados:{geradoEm:new Date(agora-h*36e5).toISOString(),agenda:ag}}));
const fila=()=>JSON.parse(KV.get('fin:fila')||'[]').filter(t=>t.tipo==='orc_data'), btD=async id=>{passa(1);G('globalThis.__travas={}')();sent.length=0;await msg(dono,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});return D();};
const dizD=async t=>{passa(1);G('globalThis.__travas={}')();sent.length=0;await msg(dono,t);return D();}, dias=()=>JSON.parse(KV.get('fila:ped:'+cli)||'{}');
await ped({...PG,qId:'q9'}); snap(); r=await diz('quero mudar a data da instalação'); let L=dias().livres||[];
ok(/12\/01/.test(r)&&/seguem uma fila/.test(r)&&!/Qual dia/.test(r),'mostra o dia dele e a regra',r); ok(L.length===2&&L.every(d=>d>'2027-01-15'),'só oferece dias depois do último da fila',JSON.stringify(L));
r=await bt('filac|2027-01-07'); ok(!r&&!dias().dia,'botão forjado com dia de outro não vale',r);
r=await bt('filac|'+L[0]); ok(/Até lá, vale o dia de antes/.test(r)&&/Confirmo\?/.test(D())&&!fila().length,'escolheu: espera o dono, nada muda ainda',r+D());
KV.set('fila:cedo',JSON.stringify([{num:'5574900000002',nome:'Beto Teste',fech:'2026-12-10'},{num:'5574900000001',nome:'Ana Teste',fech:'2026-12-01'}]));
KV.set('ult:'+cli,String(agora)); r=await btD('filad|ok|'+cli); ok(/mudança confirmada/.test(C())&&fila().length===1&&fila()[0].dia===L[0]&&fila()[0].orcId==='q9','dono confirma: muda no app e avisa',C()+JSON.stringify(fila()));
ok(/Abriu vaga em 12\/01\/2027/.test(r)&&r.indexOf('Ana Teste')<r.indexOf('Beto Teste'),'vaga é oferecida pela ordem da fila',r); r=await btD('filad|ok|'+cli); ok(/já foi resolvido/.test(r)&&fila().length===1,'segundo toque não repete',r);
const res=KV.get('fila:res'); await ped({...PG,qId:'q9'}); snap(); KV.set('fila:res',res.replaceAll(cli,'5574900000003')); await diz('quero adiar a instalação'); ok(!(dias().livres||[]).includes(L[0])&&dias().livres.length,'dia já escolhido por outro não é oferecido',JSON.stringify(dias()));
await bt('filac|'+dias().livres[0]); r=await btD('filad|no|'+cli); ok(/Continua valendo/.test(C())&&!fila().length,'dono não aceita: fica o dia de antes',C());
await ped(PG); snap(); await diz('preciso trocar o dia da entrega'); r=await bt('filac|manter'); ok(/Fica como estava/.test(r)&&!D(),'manter o dia',r);
for(const t of ['dá pra adiantar a instalação?','tenho pressa, queria a entrega antes do dia','consegue antecipar?']){ await ped(PG); snap(); r=await diz(t); ok(/ordem de fechamento/.test(r)&&/2º da fila/.test(D())&&JSON.parse(KV.get('fila:cedo')).length===1&&!fila().length,'adiantar não fura: '+t,r+D()); }
await ped(PG); snap(AG(),72); r=await diz('quero mudar a data da instalação'); ok(!dias().livres&&/desatualizado/.test(D()),'cronograma velho: não oferece dia',r+D());
for(const t of ['quero trocar a pedra','quero trocar a cor','posso adiantar o pagamento?','quero mudar o modelo da cuba']){ await ped(PG); snap(); r=await diz(t); ok(!/fila|ordem de/.test(r),'não confunde com o dia: '+t,r); }
snap(); r=await dizD('ordem das obras'); ok(/1\. \*Ana Teste[\s\S]*2\. \*Marcos[\s\S]*3\. \*Beto/.test(r)&&/Ninguém está na frente/.test(r),'dono vê a ordem',r);
const A2=AG(); A2[2].entrega='2027-01-05'; snap(A2); r=await dizD('ordem das obras'); ok(/Beto Teste fechou depois e entrega antes de Ana, Marcos/.test(r),'mostra quem está fora da ordem',r);
A2[2].rapida=true; snap(A2); r=await dizD('ordem das obras'); ok(/peça rápida/.test(r)&&/Ninguém está na frente/.test(r),'peça rápida não conta como furar a fila',r); delete A2[2].rapida; A2[0].espera='pedra'; snap(A2); r=await dizD('ordem das obras'); ok(/entrega antes de Marcos/.test(r)&&/esperando a pedra/.test(r),'quem espera a pedra não conta como ultrapassado',r);
r=await diz('ordem das obras'); ok(!/Beto/.test(r),'cliente não vê a fila dos outros',r);
console.log('ERROS:',e); clearInterval(keep); process.exit(e?1:0);
