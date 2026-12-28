// v650: quem JÁ COMPROU: problema, cancelamento, mudança, e o dono na conversa (nomes, CPF e endereços inventados)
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

const PG={pago:1383.91,pagoEm:1}, PX={despachadoEm:0,aguardaPix:true,mp:{id:'9',copiaCola:'000201PIX',valor:1383.91,criadoEm:0,venceEm:4e12}}, EN={...PG,entregueEm:Date.now()};
for(const [n,x,re] of [['pago',PG,/está em produção/],['pix',PX,/esperando o Pix de R\$ 1\.383,91/],['pronto',{...PG,prontoEm:1},/está pronto/],['entregue',EN,/Ficou tudo certo/]]) for(const t of ['oi','bom dia']){ await ped(x); r=await diz(t); ok(re.test(r)&&!/Orçar/.test(r),n+': "'+t+'" fala do pedido dele',r); }
for(const x of [PG,EN]) for(const t of ['a pedra veio errada','quebrou um pedaço','ficou manchada','quero reclamar da instalação','não gostei do acabamento']){ await ped(x); r=await diz(t); ok(/Sinto muito/.test(r)&&/problema/.test(D())&&D().includes(t),'problema avisa o dono: '+t,r+D()); }
r=await diz('e a cuba também tá solta'); ok(/Já passei isso também/.test(r)&&/cuba também/.test(D()),'segunda reclamação também chega',r+D());
passa(1); sent.length=0; await msg(cli,'',{type:'image',image:{id:'foto1'},text:undefined}); ok(sent.some(s=>s.type==='image'&&/91484460$/.test(String(s.to)))&&/Recebi a foto/.test(C()),'foto do problema vai ao dono',JSON.stringify(sent));
await ped(PX); r=await diz('quero cancelar'); ok(/está esperando o Pix, quem resolve/.test(r)&&/cancelar/.test(D()),'cancelar',r); r=await diz('achei o prazo muito longo'); ok(/Obrigada por me contar/.test(r)&&/prazo muito longo/.test(D()),'motivo do cancelamento',r);
await ped(PG); r=await diz('quero mudar a data da instalação'); ok(/Qual dia/.test(r)&&/mudar o dia/.test(D()),'mudar o dia',r); r=await diz('sexta de manhã'); ok(/quando a equipe confirmar/.test(r)&&/sexta de manhã/.test(D()),'dia preferido chega, sem prometer',r);
await ped(PG); r=await diz('o endereço mudou, agora é Rua Nova 20'); ok(/Anotado/.test(r)&&/Rua Nova 20/.test(D()),'endereço novo chega',r);
for(const t of ['quero acrescentar uma soleira','vocês consertam pedra trincada?','quanto custa uma pia?']){ await ped(PG); r=await diz(t); ok(/\[IA\]/.test(r),'segue para a conversa normal: '+t,r); }
limpa(); r=await diz('oi'); ok(/Orçar soleira/.test(r),'cliente novo continua com o menu',r); r=await diz('digitei errado'); ok(!/Sinto muito/.test(r),'"digitei errado" não é reclamação',r);
await ped(PG); const ia=await T.pvdEstadoIA(env,cli); ok(/JÁ COMPROU: o pedido de cozinha está em produção/.test(ia),'IA sabe que já comprou',ia);
// o dono assumiu a conversa
await ped(PG); KV.set('humano:'+cli,'1'); r=await diz('a pedra veio errada'); ok(!/Sinto muito/.test(r),'com o dono na conversa, não atropela',r);
limpa(); await abre('boleto',1383.91,{n:2,ent:700,tot:1383.91}); let o=await O(); o.etapa='bol_docs'; o.dados={nome:'Marcos Exemplo da Silva',cpf:'52998224725',end:'Rua A, 1'}; await T.onbSalvar(env,o); KV.set('humano:'+cli,'1'); for(const t of ['oi','já mandei']){ r=await diz(t); ok(!/falta/.test(r),'dono na conversa, meio do pedido: "'+t+'"',r); } passa(30); KV.set('ult:'+cli,String(agora)); sent.length=0; G('globalThis.__onbRot=0;globalThis.__travas={}')(); await T.onbRotina(env); ok(!C(),'nem manda lembrete',C());
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
