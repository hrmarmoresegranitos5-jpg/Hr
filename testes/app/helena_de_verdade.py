# App ligado ao código real da Helena: cada botão é conferido pelo que ficou guardado no servidor, não só pela tela.
# Antes: node testes/bot/servidor.mjs 8899 (reinicie para começar do zero) e o app em 127.0.0.1:8765.
import os,sys,json,urllib.request; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(__file__))
from cronograma_base import *; from playwright.sync_api import sync_playwright
BOT=os.environ.get('HELENA','http://127.0.0.1:8899'); K='chave-de-teste-123456789'; ruins=0
def s(p,b=None):
    r=urllib.request.Request(BOT+p,data=json.dumps(b).encode() if b is not None else None,headers={'x-bot-key':K,'content-type':'application/json'}); return json.load(urllib.request.urlopen(r,timeout=40))
def ok(n,c,x=''):
    global ruins; ruins+=not c; print('ok   ' if c else 'RUIM ',n,'' if c else str(x)[:400])
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate
    E("u=>{localStorage.setItem('hr_bot_cfg',JSON.stringify({url:u,key:'%s'}))}"%K,BOT)
    g.set_default_timeout(6000); g.add_init_script("Object.defineProperty(window,'hrPergunta',{get:()=>async()=>true,set(){}})"); g.reload(); g.wait_for_timeout(4000)
    def abrir(f): E("f=>{document.querySelectorAll('#hrGar,#hrFEq,#hrApv,#hrCrm,#hrBon,#hrPrd').forEach(e=>e.remove());window[f]()}",f); g.wait_for_timeout(1500)
    # garantia
    abrir('abrirGarantias'); q=E("()=>{const r=document.querySelector('.gar-fab').getBoundingClientRect();return [r.left,r.right]}"); ok('garantia: botão inteiro na tela',q[0]>=0 and q[1]<=390,q)
    g.click('.gar-fab'); g.fill('#gfCli','Dora Teste'); g.fill('#gfTel','74999990033'); g.fill('#gfSv','Bancada'); g.fill('#gfIni','2026-12-20'); g.click('.gar-sheet [data-x=ok]'); g.wait_for_timeout(1500)
    l=s('/bot/garantias')['garantias']; ok('garantia: salvou no servidor',len([x for x in l if x['cliente']=='Dora Teste' and x['inicio']=='2026-12-20'])==1,l); ok('garantia: aparece na tela','Dora Teste' in g.inner_text('#garLista'))
    # funções
    abrir('abrirFuncoesEquipe'); g.click('#hrFEq [data-a=t][data-id=f2][data-k=corte]'); g.click('#hrFEq [data-a=s][data-id=f2]'); g.wait_for_timeout(1500)
    f=[x for x in s('/bot/equipe/funcoes')['equipe'] if x['id']=='f2'][0]; ok('funções: salvou',"corte" in f['funcoes'],f)
    w=E("[...document.querySelectorAll('#hrFEq [data-a=t]')].map(e=>e.parentNode.offsetWidth)"); ok('funções: cartão na largura da tela',min(w)>280,w)
    # aprovar produção
    abrir('abrirAprovarProducao')
    ok('produção: aparece o que espera aprovação',g.locator('#hrApv [data-a=ok1]').count()==1); g.click('#hrApv [data-a=ok1]'); g.wait_for_timeout(1800); d=s('/bot/producao/aprovar'); ok('produção: aprovar',[x['st'] for x in d['itens']]==[1],d)
    g.click('#hrApv [data-a=sw]'); g.wait_for_timeout(1500); ok('produção: desligar aprovação',s('/bot/producao/aprovar')['ativo'] is False); g.click('#hrApv [data-a=sw]'); g.wait_for_timeout(1500); ok('produção: ligar de novo',s('/bot/producao/aprovar')['ativo'] is True)
    # conversa
    abrir('abrirCRM'); g.click('[data-num="5574999990021"]'); g.wait_for_timeout(1500); ok('conversa: abre com as mensagens','bancada' in g.inner_text('#crmChat'),g.inner_text('#crmChat'))
    g.fill('#crmTxt','Oi, sua bancada fica pronta na segunda.'); g.click('#crmEnv'); g.wait_for_timeout(2500); ok('conversa: mostra antes de mandar',g.locator('#crmPrevTx').count()==1,E("(document.querySelector('#toast')||{}).innerText"))
    if g.locator('#crmPrevTx').count():
        g.fill('#crmPrevTx','Oi, sua bancada fica pronta na segunda.'); g.click('.crm-prev .ok'); g.wait_for_timeout(1500)
        z=json.dumps(json.load(urllib.request.urlopen(BOT+'/_zap')),ensure_ascii=False); ok('conversa: saiu uma vez só no WhatsApp',z.count('pronta na segunda')==1,z[-600:])
    # ficha do funil
    abrir('abrirCRM'); g.click('[data-aba=funil]'); g.wait_for_timeout(1500); ok('funil: tem clientes',g.locator('[data-lead]').count()>0)
    if g.locator('[data-lead]').count():
        g.locator('[data-lead]').first.click(); g.wait_for_timeout(1500); g.fill('#crmFVal','1.250,50'); g.fill('#fNota','prefere preto'); g.click('.crm-sv'); g.wait_for_timeout(1500)
        t=json.dumps(s('/bot/crm/funil'),ensure_ascii=False); ok('funil: ficha salva com o valor certo','1250.5' in t,t[:500])
    E("()=>{const c=document.getElementById('hrCrm');c&&c.remove();document.querySelectorAll('.crm-sheet').forEach(e=>e.remove())}")
    # vale do WhatsApp entra uma vez na folha
    E("()=>{const f={f1:{id:'f1',nome:'Ana Equipe',cargo:'Polidor',salario:1800,ativo:true,admissao:'2025-01-02'},f2:{id:'f2',nome:'Beto Equipe',cargo:'Instalador',salario:2000,ativo:true,admissao:'2025-01-02'}};localStorage.setItem('hr_funcionarios',JSON.stringify(f));HRPonto.lancarVales&&0}"); g.reload(); g.wait_for_timeout(16000)
    v=E("()=>{let n=0;for(let i=0;i<localStorage.length;i++){const t=localStorage.getItem(localStorage.key(i));if(t.includes('vale_v1'))n++}return [n,Object.keys(HR_FUNC.getFuncionarios()),JSON.stringify(localStorage.hr_pagamentos||'').slice(0,300)]}"); pg=E("JSON.parse(localStorage.hr_pagamentos||'{}')"); ok('vale do WhatsApp: entrou uma vez na folha e saiu da fila',[x['valor'] for x in pg.values()]==[50] and s('/bot/ponto/vales')['vales']==[],[pg,s('/bot/ponto/vales')])
    # ponto corrigido
    E("HRPonto.corrigir('f1',td())"); g.wait_for_timeout(2500); g.screenshot(path='/tmp/t/hv_ponto0.png')
    for h,t in (('07:00','entrada'),('17:00','saida')):
        g.click('#crAdd'); r=g.locator('#crL [data-i]').last; r.locator('[data-k=tipo]').select_option(t); r.locator('[data-k=hora]').fill(h)
    g.fill('#crM','esqueceu de bater'); g.screenshot(path='/tmp/t/hv_ponto.png'); g.click('#crOk'); g.wait_for_timeout(2500)
    import datetime; hj=E("td()"); r=json.dumps(s('/bot/ponto/registros?de=%s&ate=%s'%(hj,hj)),ensure_ascii=False); ok('ponto: correção gravada','07:00' in r and '17:00' in r,r)
    E("()=>{const c=document.getElementById('hrPontoMd');c&&c.remove()}")
    # teto de gastos, voz e Mercado Pago
    E("abrirGastosHelena()"); g.wait_for_timeout(1500); g.fill('#gsTv','60'); g.click('#gsTs'); g.wait_for_timeout(1200); ok('gastos: teto salvo',s('/bot/custos').get('teto',{}).get('valor')==60,s('/bot/custos')); E("document.getElementById('gsFec').click()")
    E("abrirVozHelena()"); g.wait_for_timeout(1500); g.fill('#vzSot','baiano leve'); g.click('#vzSalvar'); g.wait_for_timeout(1200); ok('voz: salvou',"baiano leve" in json.dumps(s('/bot/voz/cfg'),ensure_ascii=False),s('/bot/voz/cfg'))
    l=json.load(urllib.request.urlopen(BOT+'/_log')); q=[(x['m'],x['p'],x['s'],x['t'][:120]) for x in l if str(x['s'])[0] in '5QE' and 'revisar' not in x['p']]  # a IA de teste recusa a revisão de propósito; ok('servidor: nenhuma chamada quebrou',not q,q[:4])
    print('erros',g.erros); b.close()
print('ERROS:',ruins); sys.exit(1 if ruins else 0)
