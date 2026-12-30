// v665: relatórios de ponto no Google Drive do dono (Google falso, nomes fictícios)
import {W,KV,env,sent,msg} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c){e++;console.log('ERRO',m,String(typeof x==='string'?x:JSON.stringify(x)).slice(0,400));} else console.log('ok  ',m); };
Object.assign(env,{BOT_KEY:'chave-de-teste-123456789',GBP_CLIENT_ID:'cid',GBP_CLIENT_SECRET:'sec',SITE_URL:'https://exemplo.test'});
const ctx={waitUntil(p){return p},passThroughOnException(){}}, dono='5574991484460', func='5574999000009';
const D={arq:{},n:0,ch:[],recusa:'',escopo:'https://www.googleapis.com/auth/drive.file'};
const R=(o,s=200)=>new Response(JSON.stringify(o),{status:s});
globalThis.__fetchFn=async(u,o={})=>{
  if(u.includes('oauth2.googleapis.com/token')){ const b=new URLSearchParams(String(o.body)); if(D.recusa==='grant'&&b.get('grant_type')==='refresh_token') return R({error:'invalid_grant'},400); return R({access_token:'at',refresh_token:b.get('code')?'rt':undefined,expires_in:3600,scope:D.escopo}); }
  if(!u.includes('googleapis.com')||!u.includes('drive/v3')) return null;
  const corpo=o.body&&o.body.arrayBuffer?Buffer.from(await o.body.arrayBuffer()).toString('latin1'):o.body&&o.body.byteLength!=null?Buffer.from(o.body).toString('latin1'):String(o.body||''); D.ch.push({m:o.method,u,corpo,tipo:(o.headers||{})['content-type']});
  if(D.recusa==='api') return R({error:{message:'Drive API has not been used'}},403);
  if(!u.includes('/upload/')){ const id='pasta'+(++D.n); D.arq[id]={pasta:1}; return R({id}); }
  if(o.method==='PATCH'){ const id=u.match(/files\/([^?]+)/)[1]; if(!D.arq[id]) return R({error:{message:'nf'}},404); return R({id,trashed:!!D.arq[id].lixo}); }
  const pai=(corpo.match(/"parents":\["([^"]+)"/)||[])[1]; if(!D.arq[pai]) return R({error:{message:'nf'}},404); const id='arq'+(++D.n); D.arq[id]={pai,lixo:D.arq[pai].lixo}; return R({id,trashed:!!D.arq[id].lixo}); };
const ir=(p,o)=>W.fetch(new Request('https://exemplo.test'+p,o),env,ctx);
const api=(p,b,k=env.BOT_KEY)=>ir(p,{method:'POST',headers:{'x-bot-key':k,'content-type':'application/json'},body:JSON.stringify(b)});
const pdf=Buffer.from('%PDF-1.4 '+'x'.repeat(900)).toString('base64'), rel={funcId:'f1',nome:'Funcionário Exemplo',di:'2026-12-21',df:'2026-12-31',pdf};
let j=await (await api('/bot/ponto/relatorio-drive',rel)).json(); ok(j.ok&&j.drive===false&&!D.ch.length,'sem conectar: não guarda nem dá erro',j);
await msg(func,'conectar drive'); ok(!/google\/conectar/.test(JSON.stringify(sent)),'só o dono recebe o link',sent);
let t=await msg(dono,'conectar drive'); const link=(t.match(/https?:\/\/[^\s]+\/google\/conectar\?k=\w+/)||[])[0]; ok(link,'dono recebe o link',t);
const conecta=async(l)=>{ const r=await ir(new URL(l).pathname+new URL(l).search,{redirect:'manual'}); const loc=new URL(r.headers.get('location')); return {loc,r:await ir('/google/callback?code=c&state='+loc.searchParams.get('state'))}; };
D.escopo='openid'; let c=await conecta(link); ok(c.loc.searchParams.get('scope')==='https://www.googleapis.com/auth/drive.file','pede só a permissão mínima',c.loc.href); ok(!KV.get('drv:rt'),'sem a permissão marcada, não conecta'); D.escopo='https://www.googleapis.com/auth/drive.file';
const novo=async()=>((await msg(dono,'conectar drive')).match(/https?:\/\/[^\s]+\/google\/conectar\?k=\w+/)||[])[0];
D.recusa='api'; c=await conecta(await novo()); ok(/precisa estar ativada/.test(await c.r.text())&&!KV.get('drv:rt'),'Drive API desligada: explica'); D.recusa='';
c=await conecta(await novo()); ok(/Pronto/.test(await c.r.text())&&KV.get('drv:rt')==='rt'&&!KV.get('gbp:rt'),'conecta sem mexer no perfil do Google');
c=await ir('/google/callback?code=c&state='+c.loc.searchParams.get('state')); ok(/Não deu certo/.test(await c.text()),'link só vale uma vez');
sent.length=0; D.ch=[]; j=await (await api('/bot/ponto/relatorio-drive',rel)).json(); ok(j.arquivo==='2026-12 dia 21 a 31 - Funcionário Exemplo.pdf'&&D.ch.length===1&&/%PDF-1\.4/.test(D.ch[0].corpo),'guarda o PDF com nome claro',j);
await api('/bot/ponto/relatorio-drive',rel); ok(D.ch.length===2&&D.ch[1].m==='PATCH'&&Object.values(D.arq).filter(a=>a.pai).length===1,'corrigiu: troca o mesmo arquivo, sem duplicar'); ok(!sent.length,'não manda mensagem a ninguém',sent);
for(const a of Object.values(D.arq)) a.lixo=true; j=await (await api('/bot/ponto/relatorio-drive',rel)).json(); ok(j.arquivo&&Object.values(D.arq).some(a=>a.pai&&!a.lixo),'pasta apagada: cria outra',j);
ok((await api('/bot/ponto/relatorio-drive',rel,'errada')).status===401||(await api('/bot/ponto/relatorio-drive',rel,'errada')).status===403,'sem a chave, recusa');
ok((await api('/bot/ponto/relatorio-drive',{...rel,pdf:'QUJD'.repeat(300)})).status===400,'só aceita PDF');
j=await (await api('/bot/ponto/previa',{funcId:'f1',nome:'X',di:rel.di,df:rel.df,valor:600,fin:[]})).json(); ok(j.drive===true,'app fica sabendo que o Drive está ligado',j);
t=await msg(dono,'drive status'); ok(/conectado[\s\S]*Funcionário Exemplo/.test(t),'drive status',t);
KV.delete('drv:at'); D.recusa='grant'; sent.length=0; const f=await api('/bot/ponto/relatorio-drive',rel); ok(f.status===502&&/desconectou/.test(JSON.stringify(sent))&&!KV.get('drv:rt'),'autorização caiu: avisa o dono uma vez',sent);
console.log('ERROS:',e); process.exit(e?1:0);
