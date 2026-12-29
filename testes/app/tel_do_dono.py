# tira o telefone do dono da ficha e do orçamento dos clientes (nomes e números inventados)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:400])
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate; H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}; resp=[{'contatos':[],'donoFim8':['99990001']}]
    g.context.route('**/*',lambda r: (r.fulfill(status=204,headers=H) if r.request.method=='OPTIONS' else r.fulfill(json=resp[0],headers=H)) if 'helena.test' in r.request.url else r.fallback())
    E(SEED); E("botPedidosParar()"); E("()=>{window._getBotCfg=()=>({url:'https://helena.test',key:'k'});window._botHeaders=()=>({});window.enviarHistoricoBot=()=>{};CLDB.sv([{id:1,nome:'Rita Teste',tel:'(74) 99999-0001'},{id:2,nome:'Beto Exemplo',tel:'74988887777'},{id:3,nome:'Hangel',tel:'5574999990001'},{id:4,nome:'Sem Tel',tel:''}]);DB.q=[{id:11,cli:'Rita Teste',tel:'74999990001',status:'pendente',vista:1},{id:12,cli:'Beto Exemplo',tel:'74988887777',status:'pendente',vista:1}];DB.sv();}")
    E("hrSincronizarClientes(false)"); t=E("Object.fromEntries(CLDB.get().map(c=>[c.nome,c.tel]))")
    ok(t=={'Rita Teste':'','Beto Exemplo':'74988887777','Hangel':'5574999990001','Sem Tel':''},'só sai de quem não é o dono',t); ok(E("DB.q.map(q=>q.tel)")==['','74988887777'],'orçamento também',E("DB.q.map(q=>q.tel)"))
    ok(E("JSON.parse(localStorage.getItem('hr_tel_dono_copia'))[0].itens.length")==2,'guarda cópia'); E("hrSincronizarClientes(false)"); ok(E("JSON.parse(localStorage.getItem('hr_tel_dono_copia')).length")==1,'não repete')
    resp[0]={'contatos':[]}; E("CLDB.upd(1,{tel:'74999990001'})"); E("hrSincronizarClientes(false)"); ok(E("CLDB.get().find(c=>c.id===1).tel")=='74999990001','sem o número do dono: não apaga nada')
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
