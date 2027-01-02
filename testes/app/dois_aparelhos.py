# Celular e computador com a mesma nuvem (simulada): o que muda num aparece no outro. Nomes inventados. Servidor: python3 -m http.server 8765 na raiz.
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
LIGA="""()=>{window._env=0;const recusa=(o,c)=>{for(const k in o){if(o[k]===undefined)throw new Error('undefined em '+c+k);if(o[k]&&typeof o[k]=='object')recusa(o[k],c+k+'.')}};
SYNC.db={ref:c=>({on:(e,f)=>{if(c==='hr/T'&&!window._ouve)window._ouve=f},once:async()=>({val:()=>null}),off(){},set:async()=>{},update:async o=>{if(c!=='hr/T')return;recusa(o,'');window._nuvem=JSON.stringify(o);window._env++}})};SYNC.user={email:'x'};SYNC.code='T';SYNC.on=true;localStorage.setItem('hr_sync_ts',Date.now()-9e6);SYNC._listen();window._hrTocou=true}"""
with sync_playwright() as p:
    bc,cel=abre(p,390,844); bp,pc=abre(p,1366,768)
    for g in (cel,pc): g.evaluate(LIGA)
    def passa(a,b):
        a.evaluate("()=>SYNC.push()"); d=a.evaluate("window._nuvem"); b.evaluate("s=>{const d=JSON.parse(s);d._ts=Date.now()+5000;localStorage.setItem('hr_sync_ts',1);window._ouve({val:()=>d})}",d); b.wait_for_timeout(150)
    for g in (cel,pc): g.evaluate("()=>{DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.n=[];DB.v=[];DB.tombstones={};hrElos.acao(['elo','x']);DB._base=null;DB.sv()}")
    cel.evaluate("()=>{DB.q=[{id:1,cli:'Ana Teste',tipo:'Pia',mat:'X',vista:1000,status:'pendente',date:td(),prazoDias:5}];DB.sv();_abrirModalStatusOrc(DB.q[0],'aceito');_stModalConfirmar()}"); cel.wait_for_timeout(1500); passa(cel,pc)
    V="()=>({st:DB.q[0].status,rec:DB.q[0]._valorRecebido,val:DB.j[0]&&DB.j[0].value,pago:DB.j[0]&&DB.j[0].pago,et:DB.j[0]&&DB.j[0].stage,t:DB.t.length,v:(_getV()[0]||{}).status,nv:_getV().length,end:DB.j[0]&&DB.j[0].end})"
    a,b=cel.evaluate(V),pc.evaluate(V); ok(a==b and a['st']=='aceito' and a['nv']==1,'aceite feito no celular chega inteiro no computador, com a visita',[a,b])
    cel.evaluate("()=>{jobAdvance(DB.j[0].id)}"); cel.wait_for_timeout(20); passa(cel,pc); ok(pc.evaluate("DB.j[0].stage")=='pronto','etapa mudada no celular chega no computador',pc.evaluate(V))
    pc.evaluate("()=>{DB.q[0].vista=1500;DB.sv()}"); pc.wait_for_timeout(20); passa(pc,cel); r=cel.evaluate(V); ok(r['val']==1500 and r==pc.evaluate(V),'valor mudado no computador chega no celular, na agenda também',[r,pc.evaluate(V)])
    pc.evaluate("()=>{openEditTr(DB.t[0].id);teVal.value='400';saveTrEdit()}"); pc.wait_for_timeout(20); passa(pc,cel); r=cel.evaluate(V); ok(r['pago']==400 and r['rec']==400,'pagamento corrigido chega uma vez só',r); cel.evaluate("DB.sv()"); ok(cel.evaluate(V)['pago']==400,'e não desconta de novo ao salvar')
    pc.evaluate("()=>{openEditTr(DB.t[0].id);delTr()}"); pc.wait_for_timeout(20); passa(pc,cel); r=cel.evaluate(V); ok(r['pago']==0 and r['rec']==0 and r['t']==0,'pagamento excluído no computador some no celular e volta a cobrar',r)
    cel.evaluate("()=>{window.hrPergunta=async()=>true;delVisita(_getV()[0].id)}"); passa(cel,pc); passa(pc,cel); ok(cel.evaluate("_getV().length")==0 and pc.evaluate("_getV().length")==0,'visita excluída não volta')
    # os dois mexem em coisas diferentes ao mesmo tempo
    cel.evaluate("()=>{DB.n=[{id:5,cliente:'Nota',texto:'a',tipo:'x'}];DB.sv();DB.n[0].texto='b';DB.sv()}"); pc.evaluate("()=>{DB.b=[{id:8,tipo:'pagar',cli:'Luz',valor:9,venc:td(),status:'pendente'}];DB.sv()}"); passa(cel,pc); passa(pc,cel); ok(cel.evaluate("[DB.n[0].texto,DB.b.length]")==['b',1]==pc.evaluate("[DB.n[0].texto,DB.b.length]"),'mudanças diferentes nos dois se juntam')
    # pingue-pongue
    n=cel.evaluate("window._env"); passa(pc,cel); cel.wait_for_timeout(2500); ok(cel.evaluate("window._env")-n<=1,'sem ficar mandando de um para o outro',cel.evaluate("window._env")-n); x="()=>JSON.stringify(DB._listas.map(k=>(DB[k]||[]).map(o=>[o.id,o._up||0]).sort()))"; ok(cel.evaluate(x)==pc.evaluate(x),'os dois terminam iguais',[cel.evaluate(x),pc.evaluate(x)])
    for g in (cel,pc): ok(not g.erros,'sem erro',g.erros)
    bc.close(); bp.close()
print('ERROS:',er); sys.exit(1 if er else 0)
