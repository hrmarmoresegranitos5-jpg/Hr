# Uma aba conversa com a outra: orçamento, histórico, agenda, visitas e finanças (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:600])
AJUDA="""()=>{try{botPedidosParar()}catch(e){};window.EV={stopPropagation(){}};
window.FECHA=()=>{const n=document.querySelector('.hrq-n');if(n)n.click();document.querySelectorAll('[data-st-modal],#elosAsk,#hrRecModal').forEach(x=>x.remove());try{hideCB()}catch(e){};try{closeAll()}catch(e){}};
window.LIMPA=()=>{FECHA();DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.tombstones={};DB._base=null;_getV().length=0;CFG.finOk={};pendEditId=null;hrElos.acao(['elo','x']);DB.sv()};
window.EST=()=>{const q=DB.q[0]||{},j=DB.j[0]||{},t=DB.t[0]||{},v=_getV()[0]||{};return {st:q.status,rec:q._valorRecebido||0,tot:hrElos.total(q),qc:q.cli,val:j.value,pago:j.pago,et:j.stage,done:!!j.done,jc:j.cli,t:t.value,td:t.desc||'',tj:!!t.jId&&t.jId===j.id,v:v.status,vc:v.cli,falta:finAReceber().total}}}"""
with sync_playwright() as p:
    for w,h in ((390,844),(1366,768)):
        b,g=abre(p,w,h); E=g.evaluate; E(AJUDA); z=lambda x,y:abs((x or 0)-(y or 0))<0.011
        E("LIMPA()"); E("()=>{oCliente.value='Ana Teste';oTel.value='74999990000';const P=(i,t,n)=>({id:i,tipo:t,selCuba:null,acState:{},svState:{},selMat:CFG.stones[0].id,pecas:[{id:i+1,desc:'',w:200,h:60,q:n}]});ambientes=[P(1,'Peitoril',3),P(3,'Cozinha',2)];renderAmbientes();calcular();DB.q[0].prazoDias=6;_abrirModalStatusOrc(DB.q[0],'aceito');_stModalConfirmar()}"); g.wait_for_timeout(1600); E("FECHA()")
        a=E("EST()"); T=a['tot']; M=a['rec']
        ok(a['st']=='aceito' and M>0 and z(a['pago'],M) and a['tj'] and z(a['falta'],T-M),f'{w}: aceite com entrada: a agenda já nasce com o que foi pago',a)
        E("()=>{orcRefazer(DB.q[0].id,EV)}"); g.wait_for_timeout(500); E("()=>{ambientes[0].pecas[0].q=6;oCliente.value='Ana Teste Silva';calcular()}"); g.wait_for_timeout(300); r=E("EST()")
        ok(r['st']=='aceito' and z(r['rec'],M) and r['tot']>T and z(r['val'],r['tot']) and z(r['falta'],r['tot']-M),f'{w}: editar orçamento fechado mantém aceite e pagamento, e a agenda pega o valor novo',[a,r])
        ok(r['jc']==r['qc']=='Ana Teste Silva'==r['vc'] and 'Ana Teste Silva' in r['td'] and E("DB.q.length")==1,f'{w}: nome novo em todas as abas',r)
        ok(E("_orcPagamentos(DB.q[0])[0].trId===DB.t[0].id"),f'{w}: o comprovante ainda acha o pagamento')
        E("()=>{openEditTr(DB.t[0].id);teVal.value='500';saveTrEdit()}"); r=E("EST()"); ok(z(r['pago'],500) and z(r['rec'],500) and z(r['falta'],r['tot']-500),f'{w}: corrigir o pagamento em Finanças corrige o serviço',r)
        E("()=>{openEditTr(DB.t[0].id);delTr()}"); r=E("EST()"); ok(z(r['pago'],0) and z(r['rec'],0) and z(r['falta'],r['tot']),f'{w}: excluir o pagamento volta a cobrar',r)
        E("document.querySelector('#undoToast button').click()"); r=E("EST()"); ok(z(r['pago'],500) and z(r['rec'],500) and r['tj'],f'{w}: desfazer devolve',r)
        E("()=>{openJobModal(DB.j[0].id);jVal.value='3000';saveJob()}"); r=E("EST()"); ok(z(r['val'],3000) and z(r['tot'],3000),f'{w}: valor mudado na agenda chega no orçamento',r); g.wait_for_timeout(200); E("FECHA()")
        E("()=>{jobAdvance(DB.j[0].id);jobAdvance(DB.j[0].id)}"); r=E("EST()"); ok(r['et']=='entregue' and r['st']=='entregue',f'{w}: entregue na agenda, entregue no histórico',r); E("jobBack(DB.j[0].id)"); r=E("EST()"); ok(r['st']=='aceito',f'{w}: voltou a etapa, volta no histórico',r); g.wait_for_timeout(1200); E("FECHA()")
        E("_orcMarcarEntregue(DB.q[0],true)"); g.wait_for_timeout(1200); E("FECHA()"); E("_aplicarStatusOrc(DB.q[0],'aceito')"); r=E("EST()"); ok(r['et']=='pronto' and not r['done'],f'{w}: histórico voltou para aceito, a agenda volta',r)
        E("_orcEscolherStatus(DB.q[0].id,'perdido')"); g.wait_for_timeout(900); t=g.inner_text('#elosAsk'); ok('Tirar Ana Teste Silva da agenda?' in t and '500,00' in t,f'{w}: perdido pergunta antes de tirar da agenda',t); g.screenshot(path=f'/tmp/t/elo_ask_{w}.png')
        g.click('#elosAsk [data-el="1"]'); r=E("[DB.j.length,DB.t.length,_getV()[0].status,finAReceber().total]"); ok(r==[0,1,'cancelada',0],f'{w}: tirou o serviço e a visita; o dinheiro fica',r); E("document.querySelector('#undoToast button').click()"); r=E("[DB.j.length,_getV()[0].status]"); ok(r==[1,'agendada'],f'{w}: desfazer traz os dois',r); g.wait_for_timeout(600); E("FECHA()")
        E("()=>{openApp(4);hrFinAcerto.abrir()}"); t=g.inner_text('#finAcerto'); ok('Ana Teste Silva está fechado?' in t,f'{w}: Conferir mostra o que não bate',t); E("document.querySelector('[data-fa^=\"elo:of:\"]').click()"); ok(E("DB.q[0].status")=='aceito' and E("hrElos.achar().n")==0,f'{w}: resolve com um toque',E("EST()")); E("document.getElementById('finAcerto').remove()")
        # dados de antes: valores diferentes, entrada que o serviço não conta, entregue em aberto
        E("""()=>{LIMPA();const q=(i,c,v,s,r)=>({id:i,cli:c,tipo:'Pia',mat:'Preto',vista:v,status:s,_valorRecebido:r,date:td()}),j=(i,c,v,p,e)=>({id:i,cli:c,desc:'Pia — Preto',value:v,pago:p,stage:e,done:e=='entregue',qId:i,start:td(),end:addD(td(),3)});
DB.q=[q(11,'Beto Exemplo',2000,'aceito',0),q(12,'Carla Modelo',900,'aceito',0),q(13,'Davi Prova',700,'aceito',700)];DB.j=[j(11,'Beto Exemplo',1500,0,'producao'),j(12,'Carla Modelo',900,0,'producao'),j(13,'Davi Prova',700,700,'entregue')];
DB.t=[{id:21,type:'in',desc:'Entrada (aceito) — Carla Modelo — Pia · Pix',value:450,date:td()}];hrElos.acao(['elo','x']);DB.sv();CFG.caixaInicio={data:td(),base:0,em:1}}"""); r=E("(a=>[a.orf.length,a.val.length,a.pag.length,a.ent.length])(hrElos.achar())"); ok(r==[0,1,1,1],f'{w}: acha o que não batia antes',r)
        E("hrFinAcerto.abrir()"); g.wait_for_timeout(200); g.screenshot(path=f'/tmp/t/elo_conf_{w}.png'); ok(E("[...document.querySelectorAll('#finAcerto button')].every(b=>b.getBoundingClientRect().height>=44)"),f'{w}: botões grandes')
        for s in ('^="elo:ps:"','^="elo:vo:"','="elo:en"'): E("s=>document.querySelector('[data-fa'+s+']').click()",s)
        r=E("[DB.j[1].pago,DB.q[1]._valorRecebido,DB.t.length,DB.j[0].value,DB.q[2].status,hrElos.achar().n]"); ok(r==[450,450,1,2000,'concluido',0],f'{w}: resolve os três sem lançar dinheiro',r); E("document.getElementById('finAcerto').remove()")
        E("()=>{const c=CLDB.add({nome:'Beto Exemplo',tel:''});cliAbrirEditar(c.id);cfNome.value='Roberto Exemplo';cliSalvarForm(c.id)}"); r=E("[DB.q[0].cli,DB.j[0].cli,_cliHist('Roberto Exemplo').orcs]"); ok(r==['Roberto Exemplo','Roberto Exemplo',1],f'{w}: trocar o nome no cadastro não perde o histórico',r)
        x=E("JSON.stringify([DB.q,DB.j,DB.t].map(l=>l.map(o=>{const c={...o};delete c._up;return c})))"); E("()=>{DB.sv();DB.sv()}"); ok(E("JSON.stringify([DB.q,DB.j,DB.t].map(l=>l.map(o=>{const c={...o};delete c._up;return c})))")==x,f'{w}: salvar de novo não muda nada')
        E("()=>{DB.t=_syncMergeById(DB.t,DB.t,{});DB.t[0].value=100;DB.j[1].pago=100;DB.q[1]._valorRecebido=100}"); g.wait_for_timeout(50); E("DB.sv()"); r=E("[DB.j[1].pago,DB.q[1]._valorRecebido]"); ok(r==[100,100],f'{w}: o que vem do outro aparelho não é aplicado duas vezes',r); ok(E("document.documentElement.scrollWidth<=innerWidth"),f'{w}: largura'); ok(not g.erros,f'{w}: sem erro',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
