// v636: "chamar clientes" — lista dos orçamentos aguardando, nada sai sem o toque do dono, sem envio em dobro (nomes e números fictícios)
import {T,KV,env,sent,msg} from './sim.mjs';
import fs from 'fs';
// relógio fixo dentro do bot: quarta, 10h na Bahia
const vmDate=T.agoraBahia.constructor('return Date')(); const real=vmDate.now; const fixo=Date.parse('2026-12-23T13:00:00Z');
T.agoraBahia.constructor('f',`const D=Date; globalThis.Date=class extends D{constructor(...a){ if(a.length) super(...a); else super(f);} static now(){return f}};`)(fixo);
let e=0; const ok=(c,m)=>{ if(!c){e++;console.log('ERRO',m);} };
const keep=setInterval(()=>{},1000), dono='5574991484460', D=n=>new Date(fixo-n*86400000).toISOString().slice(0,10);
const o=(id,cliente,dias,x={})=>({id,orcNum:'ORC-'+id,cliente,projeto:'Cozinha',material:'Preto São Gabriel',valor:3000,prazo:3390,status:'pendente',data:D(dias),...x});
const tel=n=>'(74) 99900-00'+String(n).padStart(2,'0');
KV.set('cfg:historico',JSON.stringify({clientes:[{nome:'Ana Exemplo',tel:tel(1)},{nome:'João Repetido',tel:tel(20)},{nome:'João Repetido',tel:tel(21)}],orcamentos:[
  o('1','Ana Exemplo',5,{valor:4200}),                                   // telefone só no cadastro
  o('2','Dona Bia Exemplo',9,{tel:tel(2),projeto:'🪨 Soleira',material:'Branco Itaúnas',valor:380}),
  o('3','Caio Exemplo',12,{tel:tel(3),projeto:'Túmulo',valor:5100}),
  o('4','Davi Fechou',10,{tel:tel(4)}), o('4b','Davi Fechou',8,{tel:tel(4),status:'aprovado'}),
  o('5','Eva Conversou',10,{tel:tel(5)}), o('6','Fabio Recusou',10,{tel:tel(6)}), o('7','Gil Perdido',10,{tel:tel(7),status:'perdido'}),
  o('8','Hugo SemTelefone',6), o('9','Ivo Antigo',90,{tel:tel(9)}), o('10','Joana Hoje',0,{tel:tel(10)}), o('11','Lia Arquivada',9,{tel:tel(11),arquivado:1}),
  o('12','João Repetido',9), o('13','Mara Voltou',4,{tel:tel(13),projeto:'Banheiro',valor:900}), o('13b','Mara Voltou',40,{tel:tel(13),status:'aprovado'}),
  o('14','Nilo Produzindo',9,{tel:tel(14),job:{etapa:'producao'}})]}));
KV.set('cfg:snapshot',JSON.stringify({em:fixo,dados:{geradoEm:new Date(fixo).toISOString(),orcamentos:[],visitasOcupadas:[{data:'2027-01-06',hora:'09:00'}],agenda:[{cliente:'Obra Ficticia',inicio:'2026-12-28',entrega:'2027-01-04',etapa:'producao'}]}}));
KV.set('ult:5574999000005',String(fixo-3600000));
KV.set('rt:5574999000006',JSON.stringify({num:'5574999000006',status:'nao',em:fixo-9*86400000}));
const botao=async id=>msg(dono,'',{type:'interactive',interactive:{type:'button_reply',button_reply:{id,title:'x'}},text:undefined});
const paraCliente=()=>sent.filter(s=>s.to&&String(s.to).replace(/\D/g,'').slice(-8)!=='91484460');
for (const f of ['chamar clientes','Chama os clientes dos orçamentos','Helena, chama os clientes com orçamentos parados','pode chamar os clientes dos orçamentos do sistema?','chamar clientes dos últimos 30 dias','chame os clientes que tem orçamento']) { const r=await msg(dono,f); ok(/Clientes para chamar/.test(r),'frase: '+f+' => '+r.slice(0,150)); ok(!paraCliente().length,'nada sai antes do toque'); }
for (const f of ['chama o Gibson','chamar o cliente Ana','os clientes chamaram?','tirar 2']) { KV.delete('chm:ses:91484460'); const r=await msg(dono,f); ok(!/Clientes para chamar/.test(r),'não devia: '+f); }
let r=await msg(dono,'chamar clientes'); const shots=[['dono','chamar clientes',sent.map(s=>s.txt)]];
for (const n of ['Ana Exemplo','Dona Bia','Caio Exemplo','Mara Voltou']) ok(r.includes(n),'falta '+n);
for (const n of ['Davi','Eva','Fabio','Gil','Ivo','Joana','Lia','Nilo']) ok(!r.includes(n),'não devia ter '+n);
ok(/Sem telefone certo no app:[^\n]*Hugo/.test(r)&&/João Repetido/.test(r.split('Sem telefone')[1]||''),'sem telefone / cadastro duvidoso');
const s1=JSON.parse(KV.get('chm:ses:91484460'));
r=await msg(dono,'tirar 1'); ok(!/Caio/.test(r),'tirou o 1'); // Caio é o de maior valor
const it0=JSON.parse(KV.get('chm:ses:91484460')).itens, ds=it0.filter(i=>i.dia).flatMap(i=>i.bloco);
ok(ds.length===new Set(ds).size&&!ds.some(d=>['2027-01-04','2027-01-06'].includes(d)||d<'2027-01-02'||[0,6].includes(new Date(d+'T12:00Z').getUTCDay())),'dias livres de verdade: '+ds); ok(!it0.find(i=>/Bia/.test(i.nome)).dia,'soleira sem dia');
ok(/Qual proposta eu faço/.test(r)&&!/Enviar para/.test(r),'primeiro escolhe a proposta');
const p0=JSON.parse(KV.get('chm:ses:91484460')); r=await botao('chm|p|'+p0.id+'|5'); shots.push(['dono','5% no Pix',sent.map(s=>s.txt)]);
ok(/Fechando hoje, esse dia é seu e sai de R\$ 4\.200,00 por R\$ 3\.990,00 no Pix, com metade agora e a outra metade só na entrega\. A data vai para quem fechar primeiro: se outro cliente fechar antes, ela pode mudar\. Posso reservar\?/.test(r)&&/recebe perto de R\$ 2\.603,00/.test(r)&&!paraCliente().length,'proposta com valor: '+r);
r=await botao('chm|p|'+p0.id+'|3x'); ok(/3x de R\$ 1\.400,00 no cartão, em vez de|3x de R\$ 1\.400,00 no cartão/.test(r),'3x: '+r);
r=await msg(dono,'validade: amanhã'); ok(/Fechando até 24\/12/.test(r)&&/Vale até 24/.test(r),'validade amanhã: '+r); r=await msg(dono,'validade: hoje'); ok(/Fechando hoje/.test(r),'validade hoje');
r=await msg(dono,'proposta 20%'); ok(/passa do seu desconto máximo/.test(r),'aviso máximo');
r=await msg(dono,'proposta 5%'); r=await msg(dono,'brinde: uma cuba inox'); shots.push(['dono','brinde: uma cuba inox',sent.map(s=>s.txt)]); ok(/leva de brinde uma cuba inox/.test(r),'brinde');
r=await botao('chm|s|'+s1.id); ok(!paraCliente().length&&/não vale mais/.test(r),'botão velho não envia');
const s2=JSON.parse(KV.get('chm:ses:91484460'));
r=await botao('chm|v|'+s2.id); ok(/Dona Bia!/.test(r)&&!paraCliente().length,'ver todas'); ok(!/brinde/.test((r.split('Dona Bia Exemplo')[1]||'')),'soleira sem brinde'); 
// Mara fecha entre a prévia e o toque
const h=JSON.parse(KV.get('cfg:historico')); h.orcamentos.find(x=>x.id==='13').status='aprovado'; KV.set('cfg:historico',JSON.stringify(h));
r=await botao('chm|s|'+s2.id); shots.push(['dono','Enviar para 3',sent.filter(s=>String(s.to).slice(-8)==='91484460').map(s=>s.txt)]);
console.log(r); let c=paraCliente();
ok(c.length===2&&c.every(x=>/TEMPLATE hr_continuar_atendimento/.test(x.txt)),'2 modelos: '+JSON.stringify(c)); ok(/algo mudou[^\n]*Mara/.test(r),'Mara fora');
r=await botao('chm|s|'+s2.id); ok(!paraCliente().length,'toque em dobro não reenvia');
r=await msg(dono,'chamar clientes'); ok(!/Ana|Bia/.test(r)&&/Caio/.test(r),'não chama de novo quem já foi');
ok(/CONDIÇÃO AUTORIZADA.*por R\$ 3\.990,00.*fim do dia 23\/12/.test(KV.get('ca:5574999000001')||''),'assistente sabe a condição');
ok(shots.slice(1,3).every(z=>!/patrão|chefe|chefia|Hangel/.test(z[2].join(' '))),'prévia igual ao que o cliente recebe');
// cliente diz não
await msg('5574999000001','',{type:'button',button:{text:'Agora não',payload:'Agora não'},text:undefined}); ok([...KV.keys()].some(k=>k.startsWith('chm:dia:2027-01-')),'dia guardado'); ok(KV.get('chm:nao:99000001'),'gravou o não');
// condição acima do máximo avisa
r=await msg(dono,'chamar clientes condição: 20% no Pix'); ok(/passa do seu desconto máximo/.test(r),'aviso de desconto');
const s3=JSON.parse(KV.get('chm:ses:91484460')); ok(/Caio/.test(r)&&/ainda precise/.test(r)&&!/fechar/.test(r.split('Mensagem para')[1]||''),'tom do túmulo');
r=await msg(dono,'proposta 5%'); ok(/Até 30\/12, sai de R\$ 5\.100,00 por R\$ 4\.845,00/.test(r)&&!/especial|Posso fechar/.test(r),'túmulo com proposta: '+r);
r=await botao('chm|n|'+JSON.parse(KV.get('chm:ses:91484460')).id); ok(/não mandei nada/.test(r)&&!paraCliente().length,'cancelar');
// dias: do dono, sem dia e agenda velha
r=await msg(dono,'chamar clientes'); r=await msg(dono,'dias: 4/1'); ok(/segunda, 04\/01 \(já tem serviço/.test(r),'dia do dono ocupado avisa: '+r);
r=await msg(dono,'sem dia'); ok(!/Dia livre/.test(r)&&!/Não achei a agenda/.test(r),'sem dia');
const sn=JSON.parse(KV.get('cfg:snapshot')); sn.em=fixo-9*86400000; sn.dados.geradoEm=new Date(sn.em).toISOString(); KV.set('cfg:snapshot',JSON.stringify(sn));
r=await msg(dono,'chamar clientes'); ok(/Não achei a agenda atualizada/.test(r)&&!/Dia livre/.test(r),'agenda velha não inventa dia');
// não-dono não aciona
sent.length=0; await T.tratarMensagem(env,{from:'5574999000077',id:'z1',timestamp:String(fixo/1000|0),type:'text',text:{body:'chamar clientes'}}); ok(!sent.some(s=>/Clientes para chamar/.test(s.txt)),'só o dono');
if (process.env.SHOTS) fs.writeFileSync(process.env.SHOTS,JSON.stringify(shots));
clearInterval(keep); console.log('ERROS:',e); process.exit(e?1:0);
