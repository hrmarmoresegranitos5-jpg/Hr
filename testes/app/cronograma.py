# teste do cronograma no navegador: rode 'python3 -m http.server 8765' na raiz e depois este arquivo (nomes inventados)
import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from cronograma_base import *
SEED2=SEED.replace("DB.q.push({id:'q9'","DB.q.push({id:'q10',cli:'Kaio Novo',status:'aceito',tipo:'Banheiro',date:A(-1),vista:2000});DB.q.forEach(q=>{if(/Antig/.test(q.cli))q.agendaDispensada=true});DB.j.find(j=>j.cli[0]=='G').foraFila=true;DB.t.push({type:'pend',jId:DB.j[1].id,desc:'x',value:1200});DB.q.push({id:'q9'")
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
with sync_playwright() as p:
    b,g=abre(p,390,844); g.evaluate("window.open=(u)=>{window.__zap=u;return null}")
    E=g.evaluate; T=lambda:E("(document.getElementById('agpF')||{innerText:''}).innerText")
    def zera(): E(SEED2); E("openApp(3)"); E("renderAg()"); g.wait_for_timeout(200); E("document.getElementById('agpF')&&document.getElementById('agpF').remove()")
    E(SEED2); E("openApp(3)"); g.wait_for_timeout(5000); J=lambda n,k:E(f"(DB.j.find(j=>j.cli[0]=='{n}')||{{}}).{k}"); dia=lambda n:E(f"addD(td(),{n})")
    zera(); g.click('[data-agp="aba:fila"]'); g.click('.agp-o:has-text("Davi")'); g.wait_for_timeout(350); g.screenshot(path='/tmp/c1.png'); ok('Na frente' in E("document.getElementById('agPro').innerText"),'fila aponta quem passou na frente')
    antes=E("JSON.stringify(DB.j)"); g.click('#agpF >> text=Mudar o dia'); g.wait_for_timeout(200); g.fill('#agpDia',dia(4)); g.wait_for_timeout(350); t=T(); g.screenshot(path='/tmp/c2.png')
    ok('Passa na frente de' in t and 'Mudar mesmo assim' in t,'antecipar mostra quem é prejudicado',t); ok(E("JSON.stringify(DB.j)")==antes,'simular não altera nada')
    ND=39
    while True: # o dia do teste não pode cair em fim de semana nem feriado
        g.fill('#agpDia',dia(ND)); g.wait_for_timeout(350); t=T()
        if 'é folga' not in t: break
        ND+=1
    ok('Ninguém é prejudicado' in t,'adiar: ninguém é prejudicado',t); g.screenshot(path='/tmp/c3.png')
    g.click('#agpF .agp-b.p.g'); g.wait_for_timeout(250); ok(J('D','end')==dia(ND) and 'Dia mudado' in T(),'salva o dia novo',J('D','end')); ok(not E("hrPlanoFila().filter(m=>m.tipo=='atrasar'&&m.job.cli[0]=='E').length"),'Elisa não foi empurrada')
    g.click('#agpF >> text=Avisar o cliente'); g.wait_for_timeout(300); ok('wa.me' in (E("window.__zap||''")) or 'whats' in E("window.__zap||''"),'abre o WhatsApp do cliente',E("window.__zap")); E("hrDesfazerPlano()"); ok(J('D','end')==dia(18),'desfazer volta o dia',J('D','end'))
    zera(); g.click('[data-agp="aba:fila"]'); g.click('text=Arrumar a fila'); g.wait_for_timeout(300); g.screenshot(path='/tmp/c4.png'); g.click('#hrAutoPlanoOk'); g.wait_for_timeout(400); ok(J('E','end')<J('D','end') and 'Fila em ordem' in E("document.getElementById('agPro').innerText"),'arrumar: Elisa (fechou antes) volta para a frente',[J('E','end'),J('D','end')]); ok(J('A','end')==dia(1),'obra em produção não é mexida')
    zera(); g.click('[data-agp="aba:hoje"]'); g.click('.agp-t:has-text("Gina") >> text=Medidas conferidas'); g.wait_for_timeout(300); ok(J('G','medido'),'medidas conferidas')
    g.click('.agp-t:has-text("Beto") >> text=Entreguei'); g.wait_for_timeout(500); g.screenshot(path='/tmp/c5.png'); ok(J('B','stage')!='pronto' ,'Entreguei avança a etapa',J('B','stage'))
    E("document.getElementById('hrRecModal')&&document.getElementById('hrRecModal').remove()");     E("document.querySelectorAll('.modal.on,.mdbg.on').forEach(x=>x.classList.remove('on'))"); zera()
    g.click('[data-agp="aba:mes"]'); (dia(8)[:7]!=E("td()")[:7]) and g.click('[data-agp="mes:1"]'); g.click(f'[data-agp="d:{dia(8)}"]'); ok('Carla' in E("document.getElementById('agPro').innerText"),'calendário mostra as obras do dia')
    g.click('[data-agp="aba:linha"]'); g.wait_for_timeout(300); g.screenshot(path='/tmp/c6.png'); g.click('.agp-r:has-text("Carla")'); g.wait_for_timeout(300); ok('Pedra chega' in T(),'obra abre pela linha do tempo'); g.click('#agpF >> text=A pedra chegou'); g.wait_for_timeout(300); ok(J('C','matOk'),'pedra chegou')
    zera(); g.click('text=Ver a lista completa'); g.wait_for_timeout(200); ok(E("getComputedStyle(document.getElementById('agList')).display")!='none' and 'CONCLU' in E("document.getElementById('agList').innerText").upper(),'lista antiga continua lá'); g.click('text=Voltar para o cronograma novo')
    g.click('[data-agp="novo"]'); g.wait_for_timeout(400); ok(E("[...document.querySelectorAll('input')].some(i=>i.id=='jDias'&&i.offsetParent)"),'botão Novo abre o cadastro'); 
    E("DB.j=[];renderAg()"); ok('Tudo em dia' in E("(aba=>{document.querySelector('[data-agp=\"aba:hoje\"]').click();return document.getElementById('agPro').innerText})()") or 'Venda aceita' in E("document.getElementById('agPro').innerText") or 'fora do cronograma' in E("document.getElementById('agPro').innerText"),'sem obra nenhuma não quebra',E("document.getElementById('agPro').innerText"))
    ok(E("(()=>{DB.j=[{id:1,cli:'<img src=x onerror=window.__x=1>',desc:'a',start:td(),end:td(),value:1,stage:'producao'},{id:2,cli:'Sem data',stage:'producao'}];renderAg();return !window.__x&&!document.querySelector('#agPro img')})()"),'nome estranho não quebra a tela'); 
    zera(); g.click('[data-agp="aba:fila"]'); g.click('.agp-o:has-text("Davi")'); g.wait_for_timeout(300); g.click('#agpF [data-editjob]'); g.wait_for_timeout(400); fx=J('F','end'); g.fill('#jDias','60'); g.click('#btnSvJob'); g.wait_for_timeout(500); t=T(); g.screenshot(path='/tmp/c7.png'); ok('afeta outras obras' in t and 'atrasa' in t,'Editar avisa quem é afetado',t+str(J('D','end'))); fim=J('D','end'); g.click('text=Mudar sem empurrar ninguém'); g.wait_for_timeout(300); ok(J('D','end')==fim and not E("hrPlanoFila().filter(m=>m.tipo=='atrasar'&&/^[EF]/.test(m.job.cli)).length"),'mudar sem empurrar'); g.click('#agpF [data-agp=fecha]')
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close()
