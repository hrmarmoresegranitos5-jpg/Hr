// v658: dois aparelhos com o app aberto e o mesmo pedido (nomes inventados)
import {W,KV,env,sent} from './sim.mjs'; import {d1} from './d1sqlite.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':'\n   '+x); }; const keep=setInterval(()=>{},1e3);
env.HR_DB=d1(); env.BOT_KEY='k'; const ctx={waitUntil:p=>Promise.resolve(p).catch(()=>{})};
const api=async(c,b)=>{ const r=await W.fetch(new Request('https://x.test'+c,{method:'POST',headers:{'x-bot-key':'k','Content-Type':'application/json'},body:JSON.stringify(b)}),env,ctx); return {http:r.status,...await r.json()}; };
const D=()=>sent.filter(s=>String(s.to).slice(-8)==='91484460').map(s=>s.txt).join('\n'), dorme=ms=>new Promise(r=>setTimeout(r,ms));
let n=1e12; const novo=()=>{ const id=Date.now()+(++n%1000); KV.set('ped:'+String(id).padStart(13,'0'),JSON.stringify({id,status:'pendente',origem:'dono',nome:'Lia Teste',numero:'5574991484460',ambiente:'Peitoril',interesse:'peitoril',pedra:'Preto São Gabriel',pecas:[{qtd:1,comp_cm:178,larg_cm:14.5}],acabamento:'2_lados'})); sent.length=0; return id; };
const est=id=>JSON.parse(KV.get('ped:'+String(id).padStart(13,'0'))).status, pdf=Buffer.from('%PDF-1.4 teste').toString('base64'), st=(id,s,a,m)=>api('/bot/pedidos/status',{id,status:s,aparelho:a,motivo:m});
let id=novo(); let [a,b]=await Promise.all([st(id,'aceito','pc'),st(id,'aceito','cel')]); ok([a,b].filter(x=>x.ocupado).length===1,'dois ao mesmo tempo: só um pega',JSON.stringify([a,b]));
const g=a.ocupado?'cel':'pc', o=a.ocupado?'pc':'cel'; ok(!(await st(id,'aceito',g)).ocupado,'quem pegou continua'); 
sent.length=0; let r=await st(id,'revisar',o,'O PDF demorou demais para ficar pronto.'); ok(r.ignorado&&!/não conseguiu/.test(D()),'desistência do outro não avisa',JSON.stringify(r)+D());
r=await api('/bot/pedidos/enviar',{id,pdf,arquivo:'x.pdf',valor:10,aparelho:o}); ok(r.http===409,'o outro não entrega um 2º PDF',JSON.stringify(r));
r=await api('/bot/pedidos/enviar',{id,pdf,arquivo:'x.pdf',valor:10,aparelho:g}); ok(r.ok&&est(id)==='enviado','quem pegou entrega',JSON.stringify(r)+est(id));
sent.length=0; r=await st(id,'revisar',g,'O PDF demorou demais para ficar pronto.'); ok(r.ignorado&&!D()&&est(id)==='enviado','aviso atrasado depois de entregue: ignora',JSON.stringify(r)+D()); r=await st(id,'revisar',undefined,'demorou'); ok(r.ignorado&&!D(),'app antigo também não gera aviso falso',D());
id=novo(); await st(id,'aceito','pc'); r=await st(id,'revisar','pc','Pedra "X" não encontrada.'); ok(!r.ignorado&&/não conseguiu/.test(D()),'erro de verdade continua avisando',JSON.stringify(r)+D());
id=novo(); await st(id,'aceito','pc'); await env.HR_DB.prepare('UPDATE ped_reserva SET ate = 1 WHERE id = ?').bind(id+':gerar').run(); ok(!(await st(id,'aceito','cel')).ocupado,'aparelho fechou no meio: o outro assume');
id=novo(); await st(id,'aceito','pc'); r=await st(id,'revisar','pc','Failed to fetch'); ok(r.retentar&&!(await st(id,'aceito','cel')).ocupado,'sem internet: solta para o outro',JSON.stringify(r));
console.log('ERROS:',e); clearInterval(keep); process.exit(e?1:0);
