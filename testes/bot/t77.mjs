// v670: nome do Pix nos e-mails do banco + IA que falha depois de registrar (dados fictícios)
import fs from 'fs'; import {KV,env} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,(typeof x==='string'?x:JSON.stringify(x)).slice(0,500));} else console.log('ok  ',m); };
const dono='5574991484460';
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W77=')+'\n;globalThis.__R={gpixLer,mpxAplicarItens,gpixRota,responderAgente};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R;
const casos=[
 ['formato do Mercado Pago','Seu Pix foi enviado','Seu Pix de R$ 5.000 foi enviado\nQuarta-feira, 25 de novembro de 2026, às 10:16:50.\nJoel Exemplo Ferreira\nCPF/CNPJ: ***.924.815-**\nBANCO X S.A.','out',5000,'Joel Exemplo Ferreira'],
 ['recebido','Você recebeu um Pix','Você recebeu um Pix de R$ 500,00\nMaria Teste da Silva\nCPF/CNPJ: ***.111.222-**','in',500,'Maria Teste da Silva'],
 ['"quem recebeu" num enviado','Comprovante de pagamento','Pagamento realizado\nR$ 20,65\nQuem recebeu\nPadaria Exemplo Ltda\nCNPJ: 00.000.000/0001-00','out',20.65,'Padaria Exemplo Ltda'],
 ['comprovante com os dois (eu primeiro)','Seu Pix foi enviado','R$ 200,00\nDe\nGiliarde Exemplo\nCPF: ***.1\nPara\nGibson Exemplo Souza\nCPF: ***.2','out',200,'Gibson Exemplo Souza'],
 ['os dois, sem rótulo','Pix enviado','R$ 200,00\nGiliarde Exemplo\nCPF: ***.1\nGibson Exemplo Souza\nCPF: ***.2','out',200,'Gibson Exemplo Souza'],
 ['numa frase','Transferência realizada','Você enviou R$ 35,90 para Posto Exemplo Sertão no dia 30/12. Para mais informações acesse o app.','out',35.9,'Posto Exemplo Sertão'],
 ['com dois pontos','Pix enviado','Valor: R$ 10,00\nDestinatário: *Ana Exemplo*\nInstituição: Banco X','out',10,'Ana Exemplo'],
 ['recebido numa frase','Pix recebido','Carlos Exemplo te enviou R$ 80,00.','in',80,'Carlos Exemplo'],
 ['valor só no assunto','Você pagou R$ 12,50','Para: Mercadinho Exemplo','out',12.5,'Mercadinho Exemplo'],
 ['sem nome: não inventa','Seu Pix foi enviado','R$ 9,00\nPara mais informações, acesse sua conta.\nEquipe Mercado Pago','out',9,'']];
for(const [n,assunto,txt,sen,val,nome] of casos){ const x=R.gpixLer({assunto,txt,ts:Date.now()}); ok(x.sentido===sen&&x.valor===val&&x.nome===nome,n,x); }
// casar e-mail com o Pix sem nome
const poe=(h,valor,data,hora)=>KV.set('mpx:p:'+h,JSON.stringify({h,valor,data,hora,sentido:'out',desc:'payment',semNome:true})), le=h=>(JSON.parse(KV.get('mpx:p:'+h)||'null')||{}).desc;
const mail=(nome,valor,data,hora)=>({nome,valor,data,hora,sentido:'out',tipo:'pix',mail:1});
poe('n1',10,'2026-12-30','20:06'); let r=await R.mpxAplicarItens(env,[mail('Pessoa Da Manhã',10,'2026-12-30','09:00')],['n1']); ok(le('n1')==='payment','e-mail da manhã não dá nome ao Pix da noite',le('n1'));
await R.mpxAplicarItens(env,[mail('Pessoa Da Noite',10,'2026-12-30','20:07')],['n1']); ok(le('n1')==='Pessoa Da Noite','e-mail do mesmo horário dá o nome',le('n1'));
poe('n2',33,'2026-12-30','23:59'); await R.mpxAplicarItens(env,[mail('Fulana Virada',33,'2026-12-31','00:01')],['n2']); ok(le('n2')==='Fulana Virada','virada da meia-noite',le('n2'));
poe('n3',15,'2026-12-30','14:00'); poe('n4',15,'2026-12-30','14:12'); await R.mpxAplicarItens(env,[mail('Primeira Exemplo',15,'2026-12-30','14:04'),mail('Segunda Exemplo',15,'2026-12-30','14:13')],['n3','n4']); ok(le('n4')!=='Primeira Exemplo'&&le('n3')!=='Segunda Exemplo','dois Pix iguais: nunca troca os nomes',[le('n3'),le('n4')]);
// formato desconhecido: a IA lê o nome, mas só vale se estiver no e-mail
let diz='',nIA=0,falhaNa=0,uso=null; globalThis.fetch=async(u,o)=>{ u=String(u); if(/api\.(anthropic|openai)\.com/.test(u)){ nIA++; if(falhaNa&&nIA>=falhaNa) return new Response('{"error":{"message":"overloaded"}}',{status:529}); if(uso){const q=uso;uso=null;return new Response(JSON.stringify({content:[{type:'tool_use',id:'t1',name:q.name,input:q.input}],stop_reason:'tool_use',usage:{}}));} return new Response(JSON.stringify({content:[{type:'text',text:diz}],choices:[{message:{content:diz}}],stop_reason:'end_turn',usage:{}})); } if(/messages/.test(u)&&o&&o.body){saiu.push(o.body);} return new Response(JSON.stringify({messages:[{id:'w'}]})); };
const saiu=[]; KV.set('cfg:gpixkey','kk'); KV.set('gpix:ligado','1');
const manda=async(id,txt)=>{ await (await R.gpixRota(new Request('https://x.test/gpix',{method:'POST',body:JSON.stringify({chave:'kk',itens:[{id,ts:Date.now(),assunto:'Seu Pix foi enviado',tipo:'pix',txt}]})}),Object.assign(Object.create(null),env),new URL('https://x.test/gpix'),null)).json(); return JSON.parse(KV.get('gpix:'+id)||'{}').nome; };
diz='{"nome":"Oficina Exemplo"}'; ok(await manda('ia1','Pix de R$ 61,00 feito - oficina exemplo / chave telefone')==='Oficina Exemplo','formato novo: lê o nome com a IA',KV.get('gpix:ia1'));
diz='{"nome":"Pessoa Inventada"}'; ok(await manda('ia2','Pix de R$ 62,00 feito - ver no aplicativo')==='','nome que não está no e-mail é recusado',KV.get('gpix:ia2'));
// a IA falha depois de já ter registrado
saiu.length=0; nIA=0; falhaNa=2; uso={name:'memorizar',input:{texto:'a serra nova chega na sexta',escopo:'dono'}};
await R.responderAgente(Object.assign(Object.create(null),env),dono,'guarda aí que a serra nova chega na sexta',{},false); const t=saiu.join('\n'); ok(/Já fiz/.test(t)&&/Não precisa repetir/.test(t),'IA falhou depois de registrar: conta o que fez',t);
saiu.length=0; nIA=0; falhaNa=1; await R.responderAgente(Object.assign(Object.create(null),env),dono,'me explica uma coisa da loja',{},false); ok(!/Já fiz/.test(saiu.join())&&saiu.length,'falhou sem registrar nada: avisa normal',saiu);
console.log('ERROS:',e); process.exit(e?1:0);
