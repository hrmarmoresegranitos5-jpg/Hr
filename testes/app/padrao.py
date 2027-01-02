# Padrão HR no app: perguntas, cards, apresentação, Ir para, sem internet, toque de 44 px, sem janela do navegador
import sys; sys.dont_write_bytecode=True
from cronograma_base import *
T=0
def ok(c,t):
    global T
    if not c: T+=1
    print('ok ' if c else 'RUIM ',t)
LANC="""()=>{DB.t=[{id:71,type:'out',value:55,date:td(),desc:'Disco — teste',cat:'insumos'},{id:72,type:'in',value:90,date:td(),desc:'Pix teste'}];DB.b=[{id:71,tipo:'pagar',cli:'Chapas',valor:50,venc:td(),status:'pendente'},{id:73,tipo:'pagar',cli:'Luz',valor:60,venc:td(),status:'pendente'}];DB.sv();openApp(4);finTab('boletos')}"""
foto=sys.argv[1] if len(sys.argv)>1 else ''
with sync_playwright() as p:
    for w,h,tema in [(390,844,'dark'),(1366,768,'light')]:
        b,g=abre(p,w,h,tema); E=g.evaluate; E(SEED); nat=[]; g.on('dialog',lambda d:nat.append(d.message))
        # excluir: cancelar não apaga, confirmar apaga
        E(LANC); E("()=>{window._x=delBoleto(71)}"); g.wait_for_selector('.hrq.on'); g.wait_for_timeout(300)
        ok(g.inner_text('.hrq h2')=='Remover este boleto?' and g.inner_text('.hrq-s')=='Remover','pergunta com o nome certo no botão')
        ok(E("document.activeElement.className")=='hrq-n','ação perigosa começa no Cancelar')
        if foto: g.screenshot(path=f'{foto}perg_{w}.png')
        g.click('.hrq-n'); g.wait_for_timeout(300); ok(E("DB.b.length")==2,'cancelar não apaga')
        E("()=>{delBoleto(71)}"); g.wait_for_selector('.hrq.on'); g.click('.hrq-s'); g.wait_for_timeout(300); ok(E("DB.b.length")==1,'confirmar apaga só aquele')
        # texto
        E("()=>{window.R=[];hrTexto('Valor da retirada (R$):','10').then(v=>R.push(v));hrTexto('Data (AAAA-MM-DD):','2027-01-02').then(v=>R.push(v));hrPergunta('APAGAR TUDO? Não pode ser desfeito!').then(v=>R.push(v))}")
        g.wait_for_selector('.hrq.on input'); g.fill('.hrq input','25,50'); g.keyboard.press('Enter'); g.wait_for_timeout(350)
        ok(g.get_attribute('.hrq input','type')=='date','data abre o calendário'); g.keyboard.press('Escape'); g.wait_for_timeout(350)
        ok('Segure' in g.inner_text('.hrq-s'),'apagar tudo pede para segurar'); g.click('.hrq-s'); g.wait_for_timeout(200); ok(E("R.length")==2,'toque rápido não apaga')
        bx=g.locator('.hrq-s').bounding_box(); g.mouse.move(bx['x']+20,bx['y']+20); g.mouse.down(); g.wait_for_timeout(1300); g.mouse.up(); ok(E("JSON.stringify(R)")=='["25,50",null,true]','respostas na ordem: '+E("JSON.stringify(R)"))
        g.wait_for_timeout(300); E("()=>alert('Arquivo inválido.')"); g.wait_for_timeout(300); ok(g.inner_text('.hrq-s')=='Entendi','aviso no padrão'); g.click('.hrq-s'); g.wait_for_timeout(250)
        # cards
        for n in [12,0,10,3,4,30,40,11,13,1,2]:
            E("n=>openApp(n)",n); g.wait_for_timeout(450)
            r=E("n=>{const c=document.querySelectorAll('#pg'+n+' .hr-aj .hrt-card');const e=c[0];return [c.length,e?Math.round(e.getBoundingClientRect().height):0,document.documentElement.scrollWidth<=innerWidth]}",n)
            ok(r[0]==1 and 44<=r[1]<=66 and r[2],f'{w} tela {n}: um card de uma linha {r}')
        # apresentação de cada tela: alvo à vista e não coberto
        for n in [12,0,10,3,4,30,40,11,13,1,2]:
            E("n=>openApp(n)",n); g.wait_for_timeout(400); g.click(f'#pg{n} .hrt-cc'); g.wait_for_timeout(150)
            if foto and n==4: g.screenshot(path=f'{foto}card_{w}.png')
            g.click(f'#pg{n} [data-hrt-ver]'); k=0; rr=[]
            while True:
                g.wait_for_timeout(750)
                s=E("()=>{const c=document.getElementById('hrt');if(!c)return null;const a=document.querySelector('.hrt-alvo'),r=c.getBoundingClientRect(),q=a&&a.getBoundingClientRect();return {t:c.querySelector('h3').textContent,h:r.height/innerHeight,a:!!a,cobre:q?Math.max(0,Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top))*(Math.min(r.right,q.right)>Math.max(r.left,q.left)?1:0)/Math.min(q.height,300):0}}")
                if not s: break
                if not s['a'] or s['h']>.42 or s['cobre']>.5: rr.append(s)
                if foto and n==4 and k==2: g.screenshot(path=f'{foto}tour_{w}.png')
                k+=1; g.click('#hrt .pri'); 
                if k>8: break
            ok(not rr and k>0,f'{w} apresentação {n}: {k} passos {rr}')
        # esconder e trazer de volta
        E("openApp(4)"); g.wait_for_timeout(400); g.click('#pg4 .hrt-cc'); g.click('#pg4 [data-hrt-ok]'); g.wait_for_timeout(200); ok(E("!document.querySelector('#pg4 .hrt-card')"),'dica some'); E("hrDicas()"); g.wait_for_timeout(200); ok(E("!!document.querySelector('#pg4 .hrt-card')"),'dica volta')
        # Ir para
        g.keyboard.press('Control+k'); g.wait_for_timeout(250); g.keyboard.type('carla'); g.wait_for_timeout(150)
        if foto: g.screenshot(path=f'{foto}ir_{w}.png')
        g.keyboard.press('Enter'); g.wait_for_timeout(600); ok('Carla' in E("document.querySelector('#pg40.on')?.innerText||''"),'Ir para abre a ficha do cliente')
        # rede
        g.context.set_offline(True); g.wait_for_timeout(200); ok(E("!!document.getElementById('hrRede')"),'avisa sem internet')
        if foto: g.screenshot(path=f'{foto}rede_{w}.png')
        g.context.set_offline(False); g.wait_for_timeout(200); ok(E("!document.getElementById('hrRede')"),'aviso some')
        # receber o restante fora do Orçamento: antes a pergunta ficava invisível
        E("openApp(3)"); g.wait_for_timeout(300); E("()=>{const j=DB.j.find(x=>x.cli=='Beto Exemplo');window.JB=j;window.N0=DB.t.length;pagRest(j.id);pagRest(j.id)}"); g.wait_for_selector('.hrq.on'); g.wait_for_timeout(250)
        if foto: g.screenshot(path=f'{foto}receb_{w}.png')
        ok(E("JB.pago")==1200,'nada registrado antes do sim'); g.click('.hrq-s'); g.wait_for_timeout(900); ok(E("JB.pago==2400&&DB.t.length==N0+1"),'recebimento registrado uma vez só')
        if E("!!document.querySelector('.hrq')"): g.click('.hrq-n'); g.wait_for_timeout(300)
        ok(E("!document.querySelector('.hrq')"),'sem pergunta repetida'); E("()=>{DB.t=DB.t.filter(x=>x.id==71||x.id==72)}")
        # orçamento novo: cancelar mantém, confirmar limpa
        E("()=>{openApp(0);document.getElementById('oCliente').value='Zé';novoOrcamento().then(v=>window.NO=v)}"); g.wait_for_selector('.hrq.on'); g.wait_for_timeout(250); g.click('.hrq-n'); g.wait_for_timeout(250); ok(E("oCliente.value=='Zé'&&NO===false"),'cancelar mantém o orçamento')
        E("()=>{novoOrcamento().then(v=>window.NO=v)}"); g.wait_for_selector('.hrq.on'); g.wait_for_timeout(250); g.click('.hrq-s'); g.wait_for_timeout(250); ok(E("oCliente.value==''&&NO===true"),'confirmar começa do zero')
        # números que abrem a lista
        E("openApp(4)"); g.wait_for_timeout(300); g.click('#finMiniCards .fc:nth-child(2)'); g.wait_for_timeout(200); ok(E("_finTab")=='despesas','número abre a lista'); ok('—' not in g.inner_text('#pg4'),'sem travessão em Dinheiro')
        E("finTab('boletos')"); g.wait_for_timeout(200); ok('(s)' not in g.inner_text('#pg4'),'plural certo')
        ok(E("DB.t.length==2&&DB.b.length==1&&DB.b[0].id==73"),'dados intactos'); ok(not nat,'nenhuma janela do navegador '+str(nat)); ok(not g.erros,'sem erro na tela '+str(g.erros[:3])); b.close()
print('ERROS:',T)
