// v648: conversas reais de fechamento repetidas do começo ao fim (nomes, CPF e endereços inventados)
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
// 1. boleto: endereço sem rua, CEP dito pelo nome da cidade
zera(); await abre('boleto',5578.5,{n:5,ent:700,tot:5578.5}); ok((await O()).etapa==='dados','abriu',JSON.stringify(await O()));
await diz('Marcos Exemplo da Silva',{nome_completo:'Marcos Exemplo da Silva'}); await diz('52998224725',{cpf:'52998224725'});
r=await diz('362 bairro Centro',{endereco:'362 bairro Centro'}); ok(/nome da rua/i.test(r)&&!/confira os seus dados|onfira/.test(r),'endereço sem rua: pergunta a rua',r);
if((await O()).etapa==='dados'){ r=await diz('Rua das Flores',{endereco:'Rua das Flores'}); ok(/onfira[\s\S]*Rua das Flores, 362 bairro Centro/.test(r),'junta a rua com o número',r); }
r=await bt('onb_dc_ok|'+cli); ok(/boletos mensais de R\$ 975,70/.test(r)&&/CEP/.test(r),'pede os documentos',r);
r=await diz('quero pagar os boletos todo dia 10'); ok(/todo dia 10/.test(r),'dia do vencimento no meio dos documentos',r);
r=await diz('o CEP é o de Pilão Arcado mesmo'); ok(!/o CEP/.test(r)&&/documento/.test(r)&&(await O()).dados.cep==='47240000','CEP pelo nome da cidade',r);
zera(); await abre('boleto',5578.5,{n:5,ent:700,tot:5578.5}); await diz('x',{nome_completo:'Marcos Exemplo da Silva',cpf:'52998224725',endereco:'Rua das Flores, 362, Centro'}); await bt('onb_dc_ok|'+cli); r=await audio('Tá tudo certo, né? O CEP é o de Pinão a Carta, Bahia.'); ok((await O()).dados.cep==='47240000'&&/documento/.test(r),'CEP por áudio, mesmo mal transcrito',r);
r=await diz('olha aí, já mandei'); ok(/Só falta/.test(r)&&!/CEP/.test(r),'"já mandei": diz só o que falta',r); r=await diz('posso pagar com cartão?'); ok(!/Recebi sim/.test(r),'pergunta não vira "recebi sim"',r);
// 2. não repete o primeiro contato no mesmo dia
zera(0); await abre('vista',1383.91); passa(230); await T.onbContatoCliente(env,await O()); passa(15); await T.onbContatoCliente(env,await O()); ok(C().split('\n').filter(x=>/^template/.test(x)).length===1,'primeiro contato: 1 aviso por dia, não 3',C()); ok(/já mandei/i.test(D()),'explica ao dono',D());
// 3. à vista com instalação
zera(); await abre('?',1383.91); await diz('x',{nome_completo:'Marcos Exemplo da Silva',cpf:'52998224725',endereco:'Antônio Exemplo 415'}); await bt('onb_dc_ok|'+cli); r=await bt('onb_cf|'+cli+'|vista'); ok(/dinheiro\* ou no \*Pix/.test(r),'dinheiro ou Pix?',r); r=await diz('PIX'); ok(/agora\* ou \*na entrega/.test(r),'PIX entendido',r);
r=await bt('onb_fv|'+cli+'|pixent'); passa(15); sent.length=0; G('globalThis.__onbRot=0')(); await T.onbRotina(env); r=C(); ok(!/confirmar|nome completo/.test(r),'não cobra dado que já tem',r); // passou de 8 min sem o app: o contrato sai sozinho aqui
const n=r.split('\n').filter(x=>/^(text|document|interactive|image):/.test(x)).length; ok(n===2,'contrato em no máximo 2 mensagens',n+'\n'+r); ok(/Resumo[\s\S]*1\.383,91[\s\S]*15 dias úteis depois das medidas[\s\S]*1 ano[\s\S]*Li e concordo/.test(r),'resumo curto junto do botão',r); console.log('---\n'+r+'\n---');
r=await bt('onb_ct_ok|'+cli); ok(/Contrato aceito/.test(r)&&!/retirar/.test(r),'aceitou: não pergunta entrega ou retirada',r); r=await diz('Certo'); ok(!/Onde vai ser a entrega|onfira os seus dados/.test(r),'"Certo" não reabre endereço nem cadastro',r);
// 4. boleto: resumo com total, dia e atraso
zera(); await abre('boleto',5578.5,{n:5,ent:700,tot:5578.5,dia:10}); await diz('x',{nome_completo:'Marcos Exemplo da Silva',cpf:'52998224725',endereco:'Rua das Flores, 362'}); let o=await O(); o.etapa='pdf'; o.bolAprov=agora; await T.onbSalvar(env,o); sent.length=0; await T.onbContrato(env,o); r=C(); ok(/5\.578,50[\s\S]*700,00[\s\S]*5 boletos de R\$ 975,70, todo dia 10[\s\S]*2%[\s\S]*1% ao mês/.test(r),'resumo do boleto',r); console.log('---\n'+r+'\n---');
// 5. "banda" ditado pelo celular
sent.length=0; await T.enviarCli(env,cli,'Bom dia! A equipe está se preparando pra ir montar sua banda!'); ok(/montar sua bancada!/.test(C()),'banda vira bancada',C()); sent.length=0; await T.enviarCli(env,cli,'A banda toca sábado'); ok(/A banda toca/.test(C()),'outra banda fica',C());
for(const [t,q] of [['362 bairro Centro',1],['Centro, 45',1],['bairro São José 12',1],['nº 10 centro Pilão Arcado BA',1],['Antônio Exemplo 415',0],['Rua A, 10',0],['Av. Central 200 Centro',0],['Povoado Passagem',0],['Fazenda Boa Vista',0],['Atrás do mercado municipal',0],['Rodolfo Exemplo, 653, Centro',0]]) ok(!!T.endSemRua(t)===!!q,'endereço: '+t);
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
