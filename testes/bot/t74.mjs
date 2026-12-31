// v667: o dono dita o ponto e a batida que já existe no mesmo horário com o tipo errado é corrigida, sem duplicar
import fs from 'fs';
const src=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js', import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W74=')+'\n;globalThis.__P74=ferrPontoFuncionario;';
(0,eval)('(()=>{'+src+'\n})()'); const P=globalThis.__P74;
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,JSON.stringify(x).slice(0,500));} else console.log('ok  ',m); };
const KV=new Map(), env={HR_KV:{get:async k=>KV.get(k)??null,put:async(k,v)=>{KV.set(k,v)},delete:async k=>KV.delete(k),list:async()=>({keys:[]})}};
KV.set('ponto:cfg',JSON.stringify({funcs:[{id:'f1',nome:'Exemplo'}]})); const K='ponto:d:2026-12-29:f1';
const poe=(...b)=>KV.set(K,JSON.stringify(b.map(([tipo,hora,status],i)=>({id:'b'+i,tipo,hora,ts:Date.parse('2026-12-29T'+hora+':00-03:00'),status:status||'ok'}))));
const vale=()=>JSON.parse(KV.get(K)).filter(b=>b.status!=='recusada').map(b=>b.tipo+' '+b.hora+' '+b.status).sort().join(', ');
const d=a=>P(env,{funcionarios:['Exemplo'],data:'2026-12-29',...a});
poe(['saida_almoco','13:47'],['saida','17:45']); await d({}); ok(vale()==='saida 17:45 ok, saida_almoco 13:47 ok','só mostrar não muda nada',vale());
const r=await d({entrada:'13:47',saida:'17:45'}); ok(vale()==='entrada 13:47 ok, saida 17:45 ok','chegou à tarde: almoço vira entrada',[vale(),r.texto]);
poe(['saida_almoco','13:47'],['saida','17:45']); await d({entrada:'07:00',volta_almoco:'14:20'}); ok(vale()==='entrada 07:00 ok, saida 17:45 ok, saida_almoco 13:47 ok, volta_almoco 14:20 ok','trabalhou de manhã: só completa',vale());
poe(['entrada','06:53'],['saida_almoco','13:07'],['volta_almoco','13:12'],['saida','16:08','pendente']); await d({entrada:'06:53',saida_almoco:'13:07',volta_almoco:'13:12',saida:'16:08'}); ok(vale()==='entrada 06:53 ok, saida 16:08 ok, saida_almoco 13:07 ok, volta_almoco 13:12 ok','mesmos horários: só aprova',vale());
console.log('ERROS:',e); process.exit(e?1:0);
