# Mercado Pago × Helena × app, e um ano separado do outro (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:600])
def abre(p,w,h,tema='dark'):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1,timezone_id='America/Bahia',locale='pt-BR',service_workers='block',has_touch=w<600,is_mobile=w<600,color_scheme=tema)
    g=c.new_page(); g.erros=[]; g.posts=[]; g.fila=[]
    def rota(r):
        u=r.request.url
        if '127.0.0.1' in u: return r.continue_()
        if 'helena.test' in u:
            H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
            if r.request.method=='OPTIONS': return r.fulfill(status=200,headers=H)
            if r.request.method=='POST': g.posts.append((u.split('helena.test')[1],r.request.post_data_json))
            d={'ok':True}
            if u.endswith('/bot/financas'): d={'lancamentos':g.fila,'correcoes':[]}
            return r.fulfill(status=200,headers=H,json=d)
        r.abort()
    c.route('**/*',rota); g.add_init_script("Object.defineProperty(window,'hrPergunta',{get:()=>async t=>{(window.__dlg=window.__dlg||[]).push(t);return window.__sim!==false},set(){}})"); g.on('pageerror',lambda e:g.erros.append(str(e)[:300])); g.on('dialog',lambda d:d.accept())
    g.clock.install(time='2027-01-15T10:00:00-03:00'); g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.clock.run_for(4000); g.wait_for_timeout(2500); g.evaluate("openApp(4)"); g.clock.run_for(2000); g.wait_for_timeout(900); return b,g
ZERA="DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.tombstones={};DB._base=null;delete CFG.caixaInicio;delete CFG.finOk;CFG.saudeFinanceira.custosRecorrentes={impostoPct:6,_padrao:1,fixosMensais:[{n:'Contador',v:300}]};"
ID="const I=(s)=>new Date(s+'T12:00:00-03:00').getTime();"
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate
    E("()=>{_sfGetConfig();"+ZERA+ID+"""localStorage.setItem('hr_bot_cfg',JSON.stringify({url:'https://helena.test',key:'k'}));
DB.t=[{id:1,type:'in',desc:'Entrada (aceito) — Ana Teste — Cozinha · Pix',value:3400,date:'2027-01-15',jId:50},{id:2,type:'out',desc:'Decêndio — João Modelo',value:600,date:'2027-01-14',origem:'rh_pagamento',_rhPagId:'r1'},{id:3,type:'out',desc:'Retirada',value:100,date:'2027-01-14',isProLabore:true},{id:4,type:'in',desc:'velho',value:9,date:'2026-09-01'},{id:5,type:'out',desc:'sem data',value:5}];DB.sv()}""")
    m=E("hrFinPonte.montar()"); ok(len(m['lancamentos'])==3 and m['conferencia']=={'qtd':3,'entradas':3400,'saidas':700,'fora':1} and sorted(x['categoria'] for x in m['lancamentos'])==['','mao_obra','prolabore'],'cópia das finanças para a Helena',m)
    g.posts.clear(); E("hrFinPonte.enviar()"); ok([x for x in g.posts if x[0]=='/bot/financas-app'],'manda para a Helena',g.posts)
    g.posts.clear(); g.clock.run_for(16000); g.wait_for_timeout(200); g.clock.run_for(31000); g.wait_for_timeout(300); n=len([x for x in g.posts if x[0]=='/bot/financas-app']); E("addTr('out','Lixa',20)"); g.clock.run_for(16000); g.wait_for_timeout(200); g.clock.run_for(16000); g.wait_for_timeout(300); n2=len([x for x in g.posts if x[0]=='/bot/financas-app']); ok(n<=1 and n2==n+1,'só manda de novo quando muda',[n,n2])
    # chegada do Pix que já estava lançado
    def chega(*l): g.fila=list(l); E("botSyncFinancas(false)"); g.wait_for_timeout(350); g.fila=[]
    chega({'id':1799000000001,'waId':'wa1799000000001123','type':'in','desc':'Recebido de Ana Teste da Silva (Mercado Pago)','value':3400,'date':'2027-01-15','mpId':'777','origem':'mpx'})
    r=E("[DB.t.filter(t=>t.value==3400).length,DB.t.find(t=>t.id==1).mpId,DB.t.find(t=>t.id==1).waId]"); ok(r==[1,'777','wa1799000000001123'],'Pix já lançado no aceite não soma de novo',r)
    chega({'id':1799000000002,'waId':'wa1799000000002123','type':'in','desc':'Recebido de Outra Pessoa (Mercado Pago)','value':3400,'date':'2027-01-15','mpId':'778','origem':'mpx'}); ok(E("DB.t.filter(t=>t.value==3400).length")==2 and E("DB.t.find(t=>t.mpId=='778')?1:0"),'outra pessoa com o mesmo valor entra')
    chega({'id':1799000000003,'waId':'wa1799000000003123','type':'out','desc':'Joao Modelo Souza (Mercado Pago)','value':600,'date':'2027-01-15','origem':'mpx','cat':'mao_obra'}); ok(E("DB.t.filter(t=>t.value==600).length")==1,'Pix do salário que já está no RH não soma de novo')
    # baixa no serviço
    E("()=>{"+ZERA+ID+"""DB.j=[{id:I('2027-01-05'),cli:'Beto Exemplo',desc:'Bancada',value:2000,pago:1000,stage:'producao'},{id:I('2027-01-06'),cli:'Carla Modelo',desc:'Pia',value:900,pago:450,stage:'producao'}];
DB.t=[{id:1,type:'in',desc:'Sinal de Beto Exemplo (Pix Mercado Pago)',value:1000,date:'2027-01-05',mpId:'1'},{id:2,type:'in',desc:'Recebido de Carla Modelo (Mercado Pago)',value:450,date:'2027-01-14',mpId:'2'},{id:3,type:'in',desc:'Entrada — Carla Modelo',value:450,date:'2027-01-06',jId:I('2027-01-06')}];DB.sv();renderFin()}""")
    r=E("hrFinAcerto.achar().serv.map(x=>[x.t.id,x.j.cli])"); ok(r==[[2,'Carla Modelo']],'sugere a baixa certa e não repete o sinal',r)
    E("hrFinAcerto.abrir()"); g.click('[data-fa^="ssim:"]'); r=E("[DB.j[1].pago,DB.t.find(t=>t.id==2).jId==DB.j[1].id,DB.t.length,hrFinAcerto.achar().serv.length]"); ok(r==[900,True,3,0],'dar baixa quita sem lançar dinheiro de novo',r); E("document.getElementById('finAcerto').remove()")
    # 2026 × 2027
    E("()=>{"+ZERA+ID+"""CFG.caixaInicio={data:'2027-01-04',base:1000,banco:1000,dinheiro:0};
DB.j=[{id:I('2026-12-10'),cli:'Dora Antiga',desc:'Cozinha em L',value:8000,pago:4000,end:'2027-02-10',stage:'producao',m2:5,custoPedraEpoca:200},{id:I('2027-01-08'),cli:'Ester Nova',desc:'Ilha',value:5000,pago:2500,end:'2027-01-28',stage:'producao',m2:4,custoPedraEpoca:250},{id:I('2026-11-10'),cli:'Flora Duas',desc:'Pia',value:500,pago:500,done:true},{id:I('2027-01-09'),cli:'Flora Duas',desc:'Soleira',value:300,pago:300,done:true}];
DB.b=[{id:91,tipo:'pagar',cli:'Chapas Exemplo',cat:'material',valor:700,venc:'2027-02-20',status:'pendente'},{id:92,tipo:'pagar',cli:'Conta velha',cat:'outros_pagar',valor:150,status:'pago',dtCriado:'2026-12-01'}];
DB.t=[{id:1,type:'in',desc:'Recebido de Dora Antiga (Mercado Pago)',value:1000,date:'2027-01-10',mpId:'5'},{id:2,type:'in',desc:'Entrada — Ester Nova',value:2500,date:'2027-01-08',jId:I('2027-01-08')},{id:3,type:'in',desc:'Recebido de Flora Duas',value:300,date:'2027-01-09'},{id:4,type:'in',desc:'Entrada — Dora Antiga',value:3000,date:'2026-12-10'},{id:5,type:'out',desc:'Gasolina',value:200,cat:'combustivel',date:'2027-01-11'},{id:6,type:'out',desc:'Conta velha — Outros',value:150,cat:'outros',date:'2027-01-07',_bolId:92},{id:7,type:'out',desc:'Chapas — Material',value:900,cat:'material',date:'2027-01-12'},{id:8,type:'out',desc:'Salários',value:2000,cat:'mao_obra',date:'2026-12-20'}];DB.sv();renderFin()}""")
    r=E("()=>{const o=hrFinAnos.calcular();return {vr:o.velho.rec,vf:o.velho.falta,v:o.novo.vendido,r:o.novo.rec,f:o.novo.falta,mat:o.novo.material,imp:o.imposto,mg:o.margem,g:o.gastos,gv:o.gastosVelhos,res:o.resultado,sem:o.sem.map(t=>t.id),m:o.meses.map(x=>[x.k,x.velho,x.novo,x.boletos,x.custos,x.fim])}}")
    ok([r['vr'],r['vf'],r['v'],r['r'],r['f']]==[1000,4000,5300,2500,2500],'2026 e 2027 não se misturam',r)
    ok([r['mat'],r['imp'],r['mg'],r['g'],r['gv'],r['res']]==[1000,318,3982,200,150,3782],'margem e resultado do ano',r); ok(r['sem']==[3],'cliente com serviço nos dois anos: pergunta',r['sem'])
    s=E("finSaldoCaixa()"); ok(r['m']==[['2027-01',0,2500,0,1800,s+700],['2027-02',4000,0,700,2000,s+2000],['2027-03',0,0,0,2000,s]],'projeção dos 3 meses',[s,r['m']])
    g.screenshot(path='/tmp/t/anos_card.png'); g.click('#finAnosCard'); g.wait_for_timeout(200); g.screenshot(path='/tmp/t/anos_cel.png'); E("document.querySelector('#finAnos .fa-f').scrollTop=9999"); g.wait_for_timeout(100); g.screenshot(path='/tmp/t/anos_cel2.png')
    ok(E("[...document.querySelectorAll('#finAnos button')].every(b=>b.getBoundingClientRect().height>=44)") and E("document.documentElement.scrollWidth<=innerWidth"),'botões e largura'); g.click('[data-fan="sem"]'); g.click('[data-fan="ano:3:2027"]'); r=E("[hrFinAnos.calcular().sem.length,hrFinAnos.calcular().novo.rec]"); ok(r==[0,2800],'dizer o ano resolve',r)
    g.click('[data-fan="volta"]'); g.click('[data-fan="velho"]'); g.click('[data-fan^="troca:"]'); r=E("[hrFinAnos.calcular().velho.falta,hrFinAnos.calcular().novo.falta]"); ok(r==[0,6500],'mudar o serviço de ano',r)
    ok(E("montarSnapshot().resumoFinanceiro.porAno.servicosDesteAno.vendido")==13300,'a Helena recebe os dois anos separados'); ok(not g.erros,'sem erro no app',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
