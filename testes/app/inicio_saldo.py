# Início: "Tenho" é o mesmo saldo da tela Dinheiro, e sem acerto não inventa número (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,re
from playwright.sync_api import sync_playwright
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
DADOS="""DB.q=[];DB.b=[];DB.tombstones={};DB._base=null;delete CFG.caixaInicio;CFG.fixos=[];
DB.t=[{id:1,type:'in',value:250000,date:addD(td(),-90),desc:'Vendas antigas'},{id:2,type:'out',value:150000,date:addD(td(),-80),desc:'Gastos antigos',cat:'outros'},{id:3,type:'pend',value:330,date:addD(td(),-3),desc:'Ana Exemplo'}];
DB.j=[{id:Date.now()-5*864e5,cli:'Beto Exemplo',desc:'Bancada',value:2000,pago:1000,stage:'producao',start:addD(td(),-2),end:addD(td(),6)}];
DB.b=[{id:9,tipo:'pagar',desc:'Fornecedor Exemplo',valor:800,venc:addD(td(),4),status:'pendente'}];DB.sv();"""
with sync_playwright() as p:
    for w,h in ((390,844),(1366,768)):
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1,timezone_id='America/Bahia',locale='pt-BR',service_workers='block',has_touch=w<600,is_mobile=w<600,color_scheme='dark')
        c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        g=c.new_page(); g.erros=[]; g.add_init_script("Object.defineProperty(window,'hrPergunta',{get:()=>async t=>{(window.__dlg=window.__dlg||[]).push(t);return window.__sim!==false},set(){}})"); g.on('pageerror',lambda e:g.erros.append(str(e)[:300])); g.on('dialog',lambda d:d.accept()); E=g.evaluate
        g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.wait_for_timeout(3500)
        E("()=>{"+DADOS+"openApp(12);HRInicio.desenhar(true)}"); g.wait_for_timeout(700); t=g.inner_text('#hrInicio')
        ok('Acertar o saldo' in t and '100.000' not in t,f'{w}: sem acerto, pede o saldo em vez de mostrar o número errado',t[:300]); g.screenshot(path=f'/tmp/t/ini_sem_{w}.png')
        g.click('#hrInicio [data-a="saldo"]'); g.wait_for_timeout(600); ok(E("!!document.getElementById('finAcerto')"),f'{w}: o botão abre o acerto'); g.screenshot(path=f'/tmp/t/ini_acerto_{w}.png'); E("document.getElementById('finAcerto').remove()")
        E("()=>{CFG.caixaInicio={data:td(),base:0,banco:7059.44,dinheiro:0,em:Date.now()};CFG.caixaInicio.base=7059.44-finSaldoCaixa()+(finSaldoCaixa()*0)}"); 
        r=E("()=>{const c=HRInicio._calcula();return [c.tem,finSaldoCaixa(),c.ent,c.sai]}"); ok(r[0]==r[1],f'{w}: Tenho é igual ao saldo de Dinheiro',r); ok(r[2]==1000 and r[3]>=800,f'{w}: conta o serviço a receber, sem repetir',r)
        s=E("montarSnapshot().caixaAcertado"); ok(s and abs(s['atual']-r[1])<.01 and s['em']>0,f'{w}: a Helena recebe o saldo acertado',s)
        E("()=>{openApp(12);HRInicio.desenhar(true)}"); g.wait_for_timeout(600); t=g.inner_text('#hrInicio'); ok(re.search('sobram|faltam',t) is not None,f'{w}: com saldo, mostra a previsão',t[:300]); g.screenshot(path=f'/tmp/t/ini_com_{w}.png')
        ok(E("document.documentElement.scrollWidth<=innerWidth"),f'{w}: não passa da largura')
        v=E("HR_VERSAO"); ok(f'hr-shell-v{v}' in open('sw.js').read(),f'{w}: versão igual à do sw.js',v)
        g.click('#nav .mn-ni[data-mn="mais"]'); g.wait_for_timeout(500); ok('Atualizar o aplicativo' in g.inner_text('#mnSheet'),f'{w}: botão de atualizar no Mais'); g.screenshot(path=f'/tmp/t/ini_mais_{w}.png')
        with g.expect_navigation(timeout=15000): g.click('#mnSheet .mn-it:has-text("Atualizar o aplicativo")')
        ok(True,f'{w}: o botão recarrega o app'); ok(not g.erros,f'{w}: sem erro',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
