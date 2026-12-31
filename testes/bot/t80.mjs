// v671: não espera duas vezes por outra mensagem do dono
import fs from 'fs'; import {DatabaseSync} from 'node:sqlite'; import {env} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,JSON.stringify(x).slice(0,300));} else console.log('ok  ',m); };
const raw=fs.readFileSync(process.env.HRBOT||new URL('../../worker/hr-bot.js',import.meta.url),'utf8').replace(/^export default/m,'globalThis.__W80=')+'\n;globalThis.__R={juntarMsgsDono,esperarRajada};';
(0,eval)('(()=>{'+raw+'\n})()'); const R=globalThis.__R, dono='5574991484460';
const D=new DatabaseSync(':memory:'), db={prepare(q){let a=[];const o={bind(...v){a=v.map(z=>z===undefined?null:z);return o},async run(){const r=D.prepare(q).run(...a);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},async first(){return D.prepare(q).get(...a)||null},async all(){return{results:D.prepare(q).all(...a)}}};return o}};
const novo=()=>Object.assign(Object.create(env),{HR_DB:db,ESPERA_CLIENTE:'1'}), M=(id,b)=>({id,from:dono,type:'text',text:{body:b}});
const E1=novo(), a=M('a','Mostra as batidas do Gibson dia 16/12.'); ok(await R.esperarRajada(E1,a)===false,'mensagem sozinha segue');
let t=Date.now(); ok(await R.juntarMsgsDono(E1,a.text.body)===a.text.body&&Date.now()-t<500,'sem a segunda espera',Date.now()-t);
const E2=novo(),E3=novo(), b=M('b','quanto a gente gastou'), c=M('c','com combustível esse mês?'); const pb=R.esperarRajada(E2,b); await new Promise(z=>setTimeout(z,1000)); const rc=await R.esperarRajada(E3,c), rb=await pb;
ok(rb===true&&rc===false&&c.text.body==='quanto a gente gastou\ncom combustível esse mês?','duas seguidas continuam virando um pedido só',[rb,rc,c.text.body]);
console.log('ERROS:',e); process.exit(e?1:0);
