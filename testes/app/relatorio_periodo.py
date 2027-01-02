# o relatório de ponto sai do período escolhido em Registrar Pagamento, mesmo sem batida (férias). LIBS igual ao pdf_da_helena.py
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
L=os.environ.get('LIBS','/tmp/libs')+'/node_modules/'; er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:400])
S=r"""()=>{const F={fa:{id:'fa',nome:'Funcionário Férias',salario:1600,dec1:500,dec2:500,dec3:600,ativo:true,feriasInicio:'2026-12-14',feriasFim:'2027-01-12'},tr:{id:'tr',nome:'Funcionário Sem Ponto',salario:1600,dec1:500,dec2:500,dec3:600,ativo:true}};
const R={};for(const f of ['fa','tr'])R[f+1]={id:f+1,funcionarioId:f,data:'2026-12-11',entrada:'07:00',saidaAlmoco:'12:00',voltaAlmoco:'13:00',saida:'16:00',horas:8,tipo:'normal'};
localStorage.setItem('hr_funcionarios',JSON.stringify(F));localStorage.setItem('hr_registros',JSON.stringify(R));localStorage.setItem('hr_pagamentos','{}');}"""
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2026-12-30T19:10:00-03:00'); E=g.evaluate; E(S)
    g.context.route('**/html2canvas*',lambda r:r.fulfill(path=L+'html2canvas/dist/html2canvas.min.js',content_type='text/javascript')); g.context.route('**/jspdf*',lambda r:r.fulfill(path=L+'jspdf/dist/jspdf.umd.min.js',content_type='text/javascript'))
    E("()=>{window._txt='';const o=new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType==1&&/RELAT[ÓO]RIO DE PONTO/i.test(n.textContent)&&n.style.left=='-9999px'){window._txt=n.innerText;const r=n.firstElementChild.getBoundingClientRect(),q=n.getBoundingClientRect();window._mg=[r.left-q.left,q.right-r.right]}})));o.observe(document.body,{childList:true});}")
    def rel(fid,dec):
        E("()=>{window._txt='';document.getElementById('hrPontoPDFOverlay')?.remove();HR_FUNC._closePagamento()}"); E("f=>HR_FUNC.abrirFormPagamento(f)",fid); g.wait_for_timeout(500)
        g.click('#btn_dec_%d'%dec); g.wait_for_timeout(300); E("HR_FUNC._gerarRelatorioPonto()"); g.wait_for_function("()=>document.querySelector('#hrPontoPDFOverlay img')",timeout=60000); return E("window._txt")
    t=rel('fa',3); print(t); ok('21/12 a 31/12' in t,'férias: 3º decêndio sai 21 a 31',t); ok('600,00' in t and 'faltou' not in t,'férias: R$ 600 sem desconto',t); m=E('_mg'); ok(abs(m[0]-m[1])<1,'folha centralizada',m)
    g.wait_for_timeout(4500); g.screenshot(path='/tmp/rel_cel.png')
    t=rel('fa',2); ok('11/12 a 20/12' in t,'2º decêndio continua 11 a 20',t)
    t=rel('tr',3); print(t); ok('21/12 a 31/12' in t,'sem ponto e sem férias: também respeita o período',t)
    E("()=>{document.getElementById('hrPontoPDFOverlay')?.remove();HR_FUNC._closePagamento();navigator.canShare=()=>true;navigator.share=d=>{window._sh=d.files.map(f=>[f.name,f.size,f.type]);return Promise.resolve()};HR_FUNC.abrirFormPagamento('fa')}"); g.wait_for_timeout(400); g.click('#btn_dec_3'); g.wait_for_timeout(300)
    E("HR_FUNC._relatoriosEquipe()"); g.wait_for_selector('#rel_eq_acoes button',timeout=90000); t=E("rel_eq_lista.innerText"); print(t); ok(t.count('21/12 a 31/12')==2 and 'férias' in t and 'não gerou' not in t,'equipe: todos no período escolhido',t)
    g.wait_for_timeout(4500); g.screenshot(path='/tmp/eq_cel.png'); g.click('text=Enviar 2 relatórios'); q=E('_sh'); ok(len(q)==2 and all(x[1]>3000 and '20261221'[:6] in x[0] and '_21_31' in x[0] for x in q),'equipe: envia os 2 PDFs juntos',q)
    ok(E("document.getElementById('hrRelEquipe').scrollWidth")<=E("innerWidth"),'equipe: nada sai da tela')
    # recesso 24/12 a 03/01, volta 04/01: hoje e DEPOIS da volta (quando antes virava falta)
    E("()=>{HR_FUNC._fecharRelEquipe();const R=JSON.parse(localStorage.hr_registros);for(const d of ['21','22','23'])R['tr'+d]={id:'tr'+d,funcionarioId:'tr',data:'2026-12-'+d,entrada:'07:00',saidaAlmoco:'12:00',voltaAlmoco:'13:00',saida:'16:00',horas:8,tipo:'normal'};R.volta={id:'volta',funcionarioId:'tr',data:'2027-01-04',entrada:'07:00',saidaAlmoco:'12:00',voltaAlmoco:'13:00',saida:'16:00',horas:8,tipo:'normal'};localStorage.setItem('hr_registros',JSON.stringify(R))}")
    D=lambda:E("HR_RELATORIO_PONTO.calcDeficitPeriodo('tr','2026-12-21','2026-12-31')")
    g.clock.set_fixed_time('2027-01-04T18:00:00-03:00'); antes=D(); ok(antes==2160,'sem marcar o recesso, na volta viraria falta (Natal e Ano Novo já não contam)',antes); print('falta indevida (min):',antes)
    g.clock.set_fixed_time('2026-12-30T19:10:00-03:00'); E("HR_FUNC._abrirRecesso()"); g.fill('#rec_ini','2026-12-24'); g.fill('#rec_volta','2027-01-04'); g.wait_for_timeout(4500); print(E("rec_previa.innerText")); g.screenshot(path='/tmp/rec_cel.png'); g.click('#rec_ok')
    x=E("Object.values(JSON.parse(localStorage.hr_excecoes)).map(e=>e.data+' '+e.tipo).sort()"); ok(x==['2026-12-24 acordo','2026-12-25 feriado','2026-12-26 acordo','2026-12-28 acordo','2026-12-29 acordo','2026-12-30 acordo','2026-12-31 acordo','2027-01-01 feriado','2027-01-02 acordo'],'recesso: marca os 9 dias certos',x)
    t=rel('tr',3); ok(t.count('recesso')==6 and 'faltou' not in t and 'não lançado' not in t and '600,00' in t,'recesso no relatório: folga, R$ 600',t); g.wait_for_timeout(4500); g.screenshot(path='/tmp/recrel_cel.png')
    ok(rel('fa',3).count('férias')>=10,'quem está de férias continua férias')
    g.clock.set_fixed_time('2027-01-04T18:00:00-03:00'); ok(D()==0,'depois da volta: nenhum desconto',D())
    E("()=>{window.hrPergunta=async()=>true;HR_FUNC._limparRecesso()}"); ok(E("localStorage.hr_excecoes")=='{}','desfazer limpa tudo')
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
