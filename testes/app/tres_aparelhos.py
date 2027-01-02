# Celular, tablet e computador na mesma nuvem (simulada, com fila e queda de internet). Nomes inventados.
import sys,json; sys.dont_write_bytecode=True
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'RUIM',m,'' if c else str(x)[:600])
# imita o Firebase: escrita local na hora, confirmação só quando a nuvem recebe
FAKE=r"""(cfg)=>{const W=window;W.__arv={};W.__saida=W.__saida||[];W.__ouv=[];W.__ack={};let nn=0;
const pega=(a,p)=>p.split('/').filter(Boolean).reduce((o,k)=>o==null?undefined:o[k],a);
W.__poe=(a,p,v)=>{const s=p.split('/').filter(Boolean),u=s.pop();let o=a;for(const k of s)o=o[k]=(o[k]&&typeof o[k]=='object')?o[k]:{};if(v==null)delete o[u];else o[u]=JSON.parse(JSON.stringify(v))};
const valida=(o,c)=>{for(const k in o){if(/[.#$\[\]]/.test(k))throw Error('chave proibida '+k);if(o[k]===undefined)throw Error('undefined em '+c+k);if(o[k]&&typeof o[k]=='object')valida(o[k],c+k+'.')}};
const snap=v=>({val:()=>v===undefined?null:JSON.parse(JSON.stringify(v))});
W.__avisa=()=>{if(!W.__ligado)return;for(const l of W.__ouv){const v=pega(W.__arv,l.p),t=JSON.stringify(v);if(t!==l.t||!l.ja){l.t=t;l.ja=1;l.f(snap(v))}}};
const ref=p=>({on:(e,f)=>{if(p==='.info/serverTimeOffset')return f(snap(cfg.desvio||0));const l={p,f};W.__ouv.push(l);if(W.__ligado){l.t=JSON.stringify(pega(W.__arv,p));l.ja=1;f(snap(pega(W.__arv,p)))}},off(){},once:async()=>snap(pega(W.__arv,p)),child:c=>ref(p+'/'+c),set:async v=>{},remove:async()=>{},
 update:o=>{for(const k in o)if(o[k]===undefined)throw Error('undefined');valida(Object.fromEntries(Object.entries(o).map(([k,v])=>['k',v])),'');for(const k in o)W.__poe(W.__arv,p+'/'+k,o[k]);const id=++nn;W.__saida.push([id,p,JSON.parse(JSON.stringify(o))]);W.__avisa();return new Promise(r=>W.__ack[id]=r)}});
SYNC.db={ref};SYNC.user={email:'x'};SYNC.code='T';SYNC.on=true;HRSync._tipo(cfg.tipo);window._hrTocou=true}"""
LIGA="()=>{window.__ligado=1;SYNC._listen();HRSync.liga()}"
nuvem={}
def poe(a,p,v):
    s=[x for x in p.split('/') if x]; u=s.pop(); o=a
    for k in s:
        if not isinstance(o.get(k),dict): o[k]={}
        o=o[k]
    if v is None: o.pop(u,None)
    else: o[u]=json.loads(json.dumps(v))
def passa(*gs,n=5):
    for _ in range(n):
        for g in gs:
            for i,p,o in g.evaluate("()=>{const s=__saida;__saida=[];return s}"):
                for k,v in o.items(): poe(nuvem,p+'/'+k,v)
                g.evaluate("i=>{__ack[i]&&__ack[i]()}",i)
        for g in gs: g.evaluate("a=>{if(!window.__ligado)return;__arv=a;__avisa()}",nuvem)
        for g in gs: g.evaluate("()=>HRSync.roda()")
        gs[0].wait_for_timeout(420)
def igual(a,b): 
    x,y=a.evaluate("HRSync.retrato()"),b.evaluate("HRSync.retrato()"); return {k:(x.get(k),y.get(k)) for k in x if k in y and x[k]!=y[k]}
def poeL(g,k,v): g.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))",[k,v])
def le(g,k): return json.loads(g.evaluate("k=>localStorage.getItem(k)",k) or 'null')
with sync_playwright() as p:
    bc,cel=abre(p,390,844); bt,tab=abre(p,800,1280); bp,pc=abre(p,1366,768); tres=(cel,tab,pc)
    for g in tres: g.evaluate("()=>{DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.n=[];DB.v=[];DB.tombstones={};DB._base=null;localStorage.removeItem('hr_sync_ts')}")
    # cada um já vinha com as suas coisas, como está hoje
    poeL(cel,'hr_funcionarios',{'f1':{'id':'f1','nome':'Ana Equipe','salario':1500,'ativo':True},'f2':{'id':'f2','nome':'Beto Equipe','salario':1600,'ativo':True}})
    poeL(pc,'hr_funcionarios',{'f1':{'id':'f1','nome':'Ana Equipe','salario':1400,'ativo':True},'f3':{'id':'f3','nome':'Caio Equipe','ativo':True}})
    poeL(cel,'hr_registros',{'r1':{'id':'r1','funcionarioId':'f1','data':'2026-12-28','entrada':'07:00','saida':'17:00','horas':8,'origem':'ponto-celular','loteId':'pontocel_2026-12-28'}})
    poeL(pc,'hr_registros',{'z9':{'id':'z9','funcionarioId':'f1','data':'2026-12-28','entrada':'07:00','saida':'17:00','horas':8,'origem':'ponto-celular','loteId':'pontocel_2026-12-28'},'z8':{'id':'z8','funcionarioId':'f2','data':'2026-12-28','entrada':'07:00','saida':'16:00','horas':7,'origem':'manual'}})
    poeL(cel,'hr_clientes',[{'id':10,'nome':'Zélia Cliente','tel':'(74) 99999-0001','em':'2026-12-01'}])
    poeL(pc,'hr_clientes',[{'id':20,'nome':'Zelia Cliente','tel':'','cidade':'Pilão Arcado','em':'2026-12-02'},{'id':21,'nome':'José Cliente','tel':'74999990002'},{'id':22,'nome':'José Cliente','tel':'74999990003'}])
    poeL(pc,'hr_estoque',[{'id':1.5,'mat':'Chapa X','m2':5}])
    for g,t,d in ((cel,'celular',0),(tab,'tablet',-600000),(pc,'pc',300000)): g.evaluate(FAKE,{'tipo':t,'desvio':d}); g.evaluate("t=>localStorage.setItem('hr_aparelho_id',t)",t)
    cel.evaluate("()=>{DB.q=[{id:1,cli:'Ana Teste',tipo:'Pia',mat:'X',vista:1000,status:'pendente',date:td()}];DB.sv()}")
    cel.evaluate(LIGA); passa(cel)
    for g in (tab,pc): g.evaluate("a=>{__arv=a}",nuvem); g.evaluate(LIGA) # o Firebase só responde depois de conectar, já com o que há na nuvem
    passa(*tres,n=7)
    f=le(tab,'hr_funcionarios'); ok(f and sorted(f)==['f1','f2','f3'] and f['f1']['salario']==1500,'equipe dos três se junta; no mesmo cadastro vale o celular',f)
    ok(sorted(le(g,'hr_registros').keys())==['r1','z8'] if (g:=pc) else 0,'ponto igual vindo de dois aparelhos não conta em dobro',le(pc,'hr_registros'))
    c=le(tab,'hr_clientes'); ok(len(c)==3 and [x for x in c if 'lia' in x['nome']][0].get('cidade')=='Pilão Arcado','cliente repetido vira um só com os dados completos; homônimo com outro telefone fica',c)
    ok(le(cel,'hr_estoque')==[{'id':1.5,'mat':'Chapa X','m2':5}] and cel.evaluate("EST.itens.length")==1,'estoque do computador aparece no celular',le(cel,'hr_estoque'))
    ok(not igual(cel,tab) and not igual(cel,pc),'os três iguais',[igual(cel,tab),igual(cel,pc)])
    ok(any('xAntigo' in k for k in nuvem['hr']['T']),'a versão que perdeu fica guardada')
    # usa de verdade: vale no celular, com o registro no Dinheiro
    cel.evaluate("()=>HR_FUNC.registrarPagamento({funcionarioId:'f1',data:td(),valor:100,tipo:'vale',forma:'pix',obs:'teste'})"); cel.wait_for_timeout(1500); passa(*tres)
    ok(all(len(le(g,'hr_pagamentos') or {})==1 and g.evaluate("DB.t.filter(t=>+t.value==100).length")==1 for g in tres),'vale lançado no celular chega nos três, e no Dinheiro uma vez só',[(le(g,'hr_pagamentos'),g.evaluate("DB.t.length")) for g in tres])
    # o mesmo vale do WhatsApp pego por dois aparelhos ao mesmo tempo (jeito novo e os antigos que já repetiram)
    V="()=>HR_FUNC.registrarPagamento({id:'vale_w1',funcionarioId:'f2',data:td(),valor:77,tipo:'vale',forma:'pix',obs:'Vale pedido pelo WhatsApp'})"; cel.evaluate(V); pc.evaluate(V)
    W="()=>HR_FUNC.registrarPagamento({funcionarioId:'f2',data:td(),valor:66,tipo:'vale',forma:'pix',obs:'Vale pedido pelo WhatsApp: remédio'})"; cel.evaluate(W); tab.evaluate(W)
    cel.wait_for_timeout(1500); passa(*tres,n=8); r=[[sum(x['valor']==v for x in le(g,'hr_pagamentos').values()) for v in (77,66)]+g.evaluate("[77,66].map(v=>DB.t.filter(t=>+t.value==v).length)") for g in tres]; ok(r==[[1,1,1,1]]*3,'mesmo vale em dois aparelhos: um desconto e um gasto só',r)
    # ao mesmo tempo, coisas diferentes
    cel.evaluate("()=>CLDB.add({nome:'Novo Um',tel:'74999990011'})"); pc.evaluate("()=>CLDB.add({nome:'Novo Dois',tel:'74999990012'})"); tab.evaluate("()=>{EST.itens.push({id:7,mat:'Chapa Y',m2:3});_estSalvar()}"); passa(*tres)
    ok(all(len(le(g,'hr_clientes'))==5 and len(le(g,'hr_estoque'))==2 for g in tres),'três mexendo ao mesmo tempo: nada se perde',[len(le(g,'hr_clientes')) for g in tres])
    # contratos
    cel.evaluate("()=>{DB.c=null;_cDB();DB.c.push({qid:'1',status:'assinado',notas:'ok'});_cSv()}"); passa(*tres); ok(all(g.evaluate("_cStatus(1)")=='assinado' for g in tres),'contrato assinado num aparelho aparece nos três',[g.evaluate("_cStatus(1)") for g in tres])
    # excluir vale em todos e não volta
    pc.evaluate("()=>CLDB.del(21)"); passa(*tres); passa(*tres); ok(all(21 not in [x['id'] for x in le(g,'hr_clientes')] for g in tres),'cliente excluído some nos três e não volta')
    # mesma ficha: vale a última mudança
    def muda(g,v): g.evaluate("v=>{const f=JSON.parse(localStorage.hr_funcionarios);f.f2.salario=v;localStorage.setItem('hr_funcionarios',JSON.stringify(f));return HRSync.roda()}",v)
    muda(tab,1700); tab.wait_for_timeout(1100); muda(pc,1800); passa(*tres); ok([le(g,'hr_funcionarios')['f2']['salario'] for g in tres]==[1800]*3,'os dois mexeram na mesma ficha: vale a mais nova, mesmo com relógios errados',[le(g,'hr_funcionarios')['f2']['salario'] for g in tres])
    # sem internet: celular fora do ar mexe, fecha o app antes de enviar, e o computador trabalha nesse tempo
    cel.evaluate("()=>{CLDB.add({nome:'Feito Offline',tel:'74999990020'});DB.q[0].vista=1234;DB.sv();return HRSync.roda()}"); cel.wait_for_timeout(1500)
    pc.evaluate("()=>{CLDB.add({nome:'Feito No PC',tel:'74999990021'});DB.q.push({id:2,cli:'Beto Exemplo',tipo:'Pia',mat:'Y',vista:500,status:'pendente',date:td()});DB.sv()}"); pc.wait_for_timeout(1500); passa(pc,tab)
    ok('Feito Offline' not in json.dumps(le(pc,'hr_clientes')),'(celular está mesmo fora do ar)')
    cel.reload(wait_until='domcontentloaded'); cel.wait_for_timeout(3500); cel.evaluate(FAKE,{'tipo':'celular','desvio':0}); cel.evaluate("a=>{__arv=a}",nuvem); cel.evaluate("()=>{__saida=[]}"); cel.evaluate(LIGA); passa(*tres,n=7)
    n=[json.dumps(le(g,'hr_clientes'),ensure_ascii=False) for g in tres]; ok(all('Feito Offline' in x and 'Feito No PC' in x for x in n),'mexeu sem internet e fechou o app: ao voltar, tudo sobe e nada do outro se perde',n)
    q=[g.evaluate("DB.q.map(x=>[x.id,x.vista]).sort()") for g in tres]; ok(q==[[[1,1234],[2,500]]]*3,'orçamentos também',q)
    # memória limpa no tablet não apaga a dos outros
    tab.evaluate("()=>{localStorage.removeItem('hr_funcionarios');localStorage.removeItem('hr_clientes')}"); passa(*tres); ok(all(len(le(g,'hr_funcionarios'))==3 for g in tres),'memória limpa num aparelho: volta da nuvem',[le(g,'hr_funcionarios') for g in tres])
    # fim: iguais e quietos
    passa(*tres); ok(not igual(cel,tab) and not igual(cel,pc),'os três terminam iguais',[igual(cel,tab),igual(cel,pc)])
    passa(*tres); antes=[g.evaluate("HRSync.estado().enviados") for g in tres]; passa(*tres,n=8); dep=[g.evaluate("HRSync.estado().enviados") for g in tres]; ok(antes==dep,'parados, não ficam mandando um para o outro',[antes,dep])
    for g in tres: g.wait_for_timeout(2700); passa(*tres,n=1)
    for g,n in zip(tres,('cel','tab','pc')):
        g.evaluate("hrAparelhos()"); g.wait_for_timeout(300); t=g.inner_text('#hrApar'); ok(t.count('igual')==2 and 'diferente' not in t,n+': tela mostra os outros dois iguais',t); g.screenshot(path=f'/tmp/t/apar_{n}.png'); g.click('#hrApar [data-f]')
        ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+': sem sobra de largura'); ok(not g.erros,n+': sem erro na tela',g.erros[:3])
    for b in (bc,bt,bp): b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
