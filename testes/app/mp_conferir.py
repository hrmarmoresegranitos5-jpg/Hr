# Conferir o Mercado Pago em grupo (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys
from playwright.sync_api import sync_playwright
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
def mv(h,d,s,v,n): return {'h':h,'data':'2027-01-%02d'%d,'sentido':s,'valor':v,'descr':n,'tipo':'Pix enviado' if s=='out' else 'Pagamento','status':'pend'}
def movs():
    l=[mv('p%d'%i,2+i,'out',50+i,'Posto Exemplo Ltda') for i in range(12)]+[mv('s%d'%i,3+i,'out',100+i,'Pix enviado 1%d:20'%i) for i in range(6)]+[mv('l%d'%i,9,'out',20+i,'Loja Modelo %d'%i) for i in range(24)]
    return l+[mv('j1',10,'out',600,'Joao Modelo Souza'),mv('j2',11,'out',153.2,'Mercado Teste'),mv('j3',11,'out',700,'Chapas Exemplo SA'),mv('j4',12,'out',33,'Pix enviado 09:10'),mv('j5',12,'out',33,'Pix enviado 09:30'),mv('e1',8,'in',300,'Ana Teste'),mv('e2',8,'in',90,'payment')]
with sync_playwright() as p:
    for w,h in ((390,844),(1366,768)):
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1,timezone_id='America/Bahia',locale='pt-BR',service_workers='block',has_touch=w<600,is_mobile=w<600,color_scheme='dark')
        g=c.new_page(); g.erros=[]; g.posts=[]; g.cai=False; g.M=movs()
        def rota(r):
            u=r.request.url
            if '127.0.0.1' in u: return r.continue_()
            if 'helena.test' not in u: return r.abort()
            H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
            if r.request.method=='OPTIONS': return r.fulfill(status=200,headers=H)
            d={'ok':True}
            if '/bot/mp/painel' in u: d={'ativo':True,'saldo':{'valor':9.22,'data':'2027-01-14'},'movs':g.M[:5],'pend':g.M,'mes':{'ent':0,'sai':0},'ultimaLeitura':1,'categorias':{'material':'Material','mao_obra':'Mão de obra','insumos':'Insumos','fixo':'Custo fixo','combustivel':'Combustível','ferramentas':'Ferramentas','prolabore':'Pró-labore (retirada)','outros':'Outros','doacoes':'Doações'}}
            elif u.endswith('/bot/financas'): d={'lancamentos':[],'correcoes':[]}
            elif u.endswith('/bot/mp/decidir'):
                i=r.request.post_data_json['itens']; g.posts.append(i)
                if g.cai and len(g.posts)>=g.cai: return r.abort()
                d={'ok':True,'res':{x['h']:{'ok':True,'status':{'ja':'ok','ignorar':'ignorado'}.get(x['acao'],'lancado')} for x in i}}
            r.fulfill(status=200,headers=H,json=d)
        c.route('**/*',rota); g.add_init_script("Object.defineProperty(window,'hrPergunta',{get:()=>async t=>{(window.__dlg=window.__dlg||[]).push(t);return window.__sim!==false},set(){}})"); g.on('pageerror',lambda e:g.erros.append(str(e)[:300])); g.on('dialog',lambda d:d.accept()); E=g.evaluate
        g.clock.install(time='2027-01-15T10:00:00-03:00'); g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.clock.run_for(4000); g.wait_for_timeout(2500)
        E("""()=>{DB.q=[];DB.j=[];DB.tombstones={};DB._base=null;localStorage.setItem('hr_bot_cfg',JSON.stringify({url:'https://helena.test',key:'k'}));
DB.t=[{id:1,type:'out',value:600,date:'2027-01-10',desc:'Decêndio — João',cat:'mao_obra'},{id:2,type:'out',value:153.2,date:'2027-01-11',desc:'material de limpeza',cat:'insumos',waId:'wa9',origem:'whatsapp'},{id:3,type:'out',value:33,date:'2027-01-12',desc:'Almoço',cat:'outros'},{id:4,type:'out',value:50,date:'2027-01-02',desc:'Posto Exemplo (Mercado Pago)',cat:'combustivel',waId:'w1'},{id:5,type:'out',value:20,date:'2027-01-09',desc:'Café',cat:'outros',fpag:'dinheiro'}];
DB.b=[{id:9,tipo:'pagar',cli:'Chapas Exemplo',cat:'material',valor:700,venc:'2027-01-08',status:'pendente'}];DB.sv();openApp(4);mpPainelCarregar()}"""); g.clock.run_for(2000); g.wait_for_timeout(900)
        ok('Conferir 49 de uma vez' in g.inner_text('#mpPainel') and 'Mostrar mais (29)' in g.inner_text('#mpPainel'),f'{w}: botão do grupo e Mostrar mais',g.inner_text('#mpPainel')[:300])
        g.click('[data-mp="mais"]'); ok('Mostrar mais' not in g.inner_text('#mpPainel'),f'{w}: mostra o resto'); g.click('[data-mp="grupo"]'); g.wait_for_timeout(200)
        r=E("[...document.querySelectorAll('#mpConf .mc-i')].map(x=>[x.dataset.mc,x.getAttribute('aria-checked')])"); d=dict(r)
        ok(d.get('m:j1')=='true' and d.get('m:j2')=='true' and d.get('m:j3')=='false' and len(r)==4,f'{w}: acha os que já estão no app; boleto e dúvida não vêm marcados',r); g.screenshot(path=f'/tmp/t/mc_ja_{w}.png')
        g.click('[data-mc="m:j3"]'); n0=E("DB.t.length"); g.click('[data-mc="vai:ja"]'); g.wait_for_timeout(400)
        r=E("[DB.t.length,DB.b[0].status,DB.b[0].dtPag,DB.t.find(t=>t.id==1).mpxH,DB.t.find(t=>t._bolId==9).mpxH]"); ok(r==[n0+1,'pago','2027-01-11','j1','j3'],f'{w}: liga sem lançar de novo e dá baixa no boleto',r); ok(g.posts[-1][0]['acao']=='ja' and any(x['cat']=='mao_obra' for x in g.posts[-1]),f'{w}: avisa a Helena',g.posts)
        k=E("document.querySelector('#mpConf .mc-i').dataset.mc"); g.click(f'[data-mc="{k}"]'); g.click('[data-mc="naoe"]'); ok(E("hrMPConferir._casar(hrMPDados.pendentes()).length")==0,f'{w}: "Não são" fica anotado'); ok(E("finCasarChegada({type:'out',value:33,date:'2027-01-12',desc:'Almoco (Mercado Pago)',mpId:'5'})") is None,f'{w}: e não junta os dois depois')
        g.click('[data-mc="a:out"]'); g.click('[data-mc="g:posto exemplo ltda"]'); ok('Escolha com o que foi' in g.inner_text('#mpConf'),f'{w}: pede a categoria'); np=len(g.posts); g.click('[data-mc="vai:out"]'); ok(len(g.posts)==np,f'{w}: sem categoria não lança')
        g.click('[data-mc="c:combustivel"]'); g.screenshot(path=f'/tmp/t/mc_out_{w}.png'); t=g.inner_text('[data-mc="vai:out"]'); ok('Lançar 12, R$ 666,00' in t,f'{w}: mostra quantos e quanto',t)
        g.click('[data-mc="vai:out"]'); g.wait_for_timeout(500); ok([len(x) for x in g.posts[np:]]==[10,2] and all(y['cat']=='combustivel' for x in g.posts[np:] for y in x),f'{w}: manda de 10 em 10',g.posts[np:])
        g.cai=len(g.posts)+2; antes=E("hrMPDados.pendentes().length"); g.click('[data-mc="g:"]')
        for i in range(8): g.click(f'[data-mc="m:l{i}"]')
        g.click('[data-mc="c:outros"]'); g.click('[data-mc="vai:out"]'); g.wait_for_timeout(600); r=E("[hrMPDados.pendentes().length,document.querySelector('#mpConf .mc-i[aria-checked=true]')?1:0]"); ok(r==[antes-10,1],f'{w}: a rede caiu no meio: o que foi, foi; o resto continua marcado',[antes,r]); g.cai=False
        g.click('[data-mc="a:ent"]'); g.click('[data-mc="m:e2"]'); g.click('[data-mc="vai:nao"]'); g.wait_for_timeout(300); ok(g.posts[-1]==[{'h':'e2','acao':'ignorar'}],f'{w}: entrada que não é venda sai da lista',g.posts[-1]); g.click('[data-mc="m:e1"]'); g.screenshot(path=f'/tmp/t/mc_ent_{w}.png')
        ok(E("[...document.querySelectorAll('#mpConf button')].every(b=>b.getBoundingClientRect().height>=44)") and E("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#mpConf .mc-l').scrollWidth<=document.querySelector('#mpConf .mc-l').clientWidth"),f'{w}: botões e largura'); ok(not g.erros,f'{w}: sem erro',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
