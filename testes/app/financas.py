# Finanças: cada erro corrigido em janeiro/2027 (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,os
from playwright.sync_api import sync_playwright
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
def abre(p,w,h,quando=None,tema='dark'):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1,timezone_id='America/Bahia',locale='pt-BR',service_workers='block',has_touch=w<600,is_mobile=w<600,color_scheme=tema)
    c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    g=c.new_page(); g.erros=[]; g.dlg=[]; g.sim=True
    g.add_init_script("Object.defineProperty(window,'hrPergunta',{get:()=>async t=>{(window.__dlg=window.__dlg||[]).push(t);return window.__sim!==false},set(){}})"); g.on('pageerror',lambda e:g.erros.append(str(e)[:300])); g.on('dialog',lambda d:(g.dlg.append(d.message),d.accept() if g.sim else d.dismiss()))
    if quando: g.clock.install(time=quando)
    g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded')
    if quando: g.clock.run_for(4000)
    g.wait_for_timeout(3000); g.evaluate("openApp(4)")
    if quando: g.clock.run_for(2000)
    g.wait_for_timeout(1200); return b,g
ZERA="DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.tombstones={};DB._base=null;delete CFG.caixaInicio;delete CFG.finOk;"
with sync_playwright() as p:
    # 1) 31/12 às 22h30: nada pode cair no dia seguinte
    b,g=abre(p,390,844,'2026-12-31T22:30:00-03:00'); E=g.evaluate
    ok(E("td()")=='2026-12-31','hoje às 22h30 ainda é hoje',E("td()"))
    r=E("()=>{"+ZERA+"DB.q=[{id:1,cli:'Ana Teste',tipo:'Cozinha',vista:1000,status:'aceito',date:td()}];_abrirModalStatusOrc(DB.q[0],'aceito');const d=document.getElementById('_stModalData').value;document.querySelector('[data-st-modal]').remove();_orcPainelPagamento(DB.q[0]);const e=document.getElementById('_pgData').value;document.getElementById('_orcPagSheet').remove();return [d,e]}"); ok(r==['2026-12-31']*2,'aceite e pagamento sugerem o dia certo à noite',r)
    ok(E("HR_FUNC?1:0") and E("()=>{"+ZERA+"DB.j=[{id:new Date('2026-12-31T22:00:00-03:00').getTime(),cli:'A',value:500}];return [_plVendidoNoMes('2026-12'),_plVendidoNoMes('2027-01')]}")==[500,0],'venda da última noite do mês fica no mês'); ok(not g.erros,'sem erro',g.erros); b.close()

    b,g=abre(p,390,844); E=g.evaluate; M="const A=n=>addD(td(),n),m=td().slice(0,7),d1=m+'-01';"
    # 2) boleto
    r=E("()=>{"+ZERA+M+"DB.b=[{id:5,tipo:'pagar',cli:'Fornecedor X',cat:'material',valor:500,venc:A(-9),status:'pendente'}];bMarcarPago(5,{dtPag:A(-9),silent:true});bMarcarPago(5,{silent:true});return {n:DB.t.length,d:DB.t[0].date==A(-9),c:DB.t[0].cat,b:DB.t[0]._bolId}}"); ok(r=={'n':1,'d':True,'c':'material','b':5},'boleto pago: 1 lançamento, na data paga, com categoria',r)
    E("()=>{DB.t=[];DB.b=[{id:6,tipo:'pagar',cli:'Luz Exemplo',cat:'energia',valor:170,venc:addD(td(),1),status:'pendente',linhaDig:'123'}]}")
    async_js="""async()=>{const s=(i,v)=>{const e=document.getElementById(i);if(e.tagName=='SELECT'&&![...e.options].some(o=>o.value==v)){const o=document.createElement('option');o.value=v;e.append(o)}e.value=v};
      const put=st=>{_editBoletoId=6;_bTipoAtual='pagar';s('bCli','Luz Exemplo');s('bDesc','');s('bValor','170');s('bVenc',addD(td(),1));s('bCat','energia');s('bStatus',st);return saveBoleto()};
      await put('pago');const a=[DB.t.length,DB.b[0].status,DB.t[0]&&DB.t[0].cat,DB.b[0].linhaDig];await put('pago');a.push(DB.t.length,!!DB.b[0].dtPag);await put('pendente');a.push(DB.t.length,DB.b[0].status);return a}"""
    r=E(async_js); ok(r==[1,'pago','fixo','123',1,True,0,'pendente'],'formulário: marcar pago lança 1 vez; reabrir tira',r)
    # 3) exclusão marca e desfaz; não volta pela sincronização
    r=E("()=>{"+ZERA+"DB.t=[{id:77,type:'out',value:9,date:td(),desc:'a',cat:'outros'}];DB.sv();const nuvem=JSON.parse(JSON.stringify(DB.t));editTrId=77;delTr();const depois=_syncMergeById(DB.t,nuvem,DB.tombstones.t).length;document.querySelector('#undoToast button').click();return [depois,DB.t.length,DB.tombstones.t[77]===undefined]}"); ok(r==[0,1,True],'apagado não volta do outro aparelho; desfazer funciona',r)
    # 4) dois aparelhos: vale a edição mais nova
    r=E("()=>{"+ZERA+"DB.t=[{id:1,type:'out',value:10,date:td(),desc:'x',cat:'outros'},{id:2,type:'pend',value:5,date:td(),desc:'y'}];DB.sv();DB.sv();const pc=JSON.parse(JSON.stringify(DB.t));const sem=DB.t[0]._up===undefined;DB.t[0].value=99;DB.sv();const cel=DB.t;const m=_syncMergeById(pc,cel,{});const v=_syncMergeById(cel,pc,{});const dd=_syncDedupWa([{id:5,waId:'w'},{id:3,waId:'w'},{id:4}],{});return [sem,m.find(x=>x.id==1).value,v.find(x=>x.id==1).value,m.length,dd.map(x=>x.id)]}"); ok(r==[True,99,99,2,[3,4]],'valor corrigido no celular chega no computador',r)
    ok('undefined' not in E("()=>{const u=[];const f=(o,c)=>{for(const k in o){if(o[k]===undefined)u.push(c+k);else if(o[k]&&typeof o[k]=='object')f(o[k],c+k+'.')}};f({t:DB.t,b:DB.b},'');return u.length?'undefined '+u:'limpo'}"),'nada que a nuvem recuse')
    # 5) lucro: luz paga e luz estimada não somam; custo apagado não volta; dias do mês
    r=E("()=>{"+ZERA+M+"CFG.saudeFinanceira.custosRecorrentes={impostoPct:6,_padrao:1,fixosMensais:[{n:'Luz',v:170},{n:'Contador',v:300}]};DB.t=[{id:1,type:'in',value:10000,date:d1,desc:'x'},{id:2,type:'out',value:150,cat:'fixo',desc:'Conta de energia',date:d1},{id:3,type:'out',value:200,cat:'fixo',desc:'Guia — Imposto',date:d1,_imposto:true}];const u=String(new Date(+m.slice(0,4),+m.slice(5),0).getDate());const l=_plLucroNoPeriodo(d1,m+'-'+u);const s=[1,2,3].reduce((a,n)=>{const p=_plPeriodoDecendio(m,n);return a+_plRecorrentesNoPeriodo(p.di,p.df)},0);CFG.saudeFinanceira.custosRecorrentes.fixosMensais.pop();return [l.despesasReais,Math.round(l.recorrentes*100)/100,l.imposto,Math.round(l.lucroLiquido*100)/100,Math.round(s*100)/100,_sfGetConfig().custosRecorrentes.fixosMensais.length]}"); ok(r==[150,320,600,8930,320,1],'lucro do mês sem custo em dobro',r)
    r=E("()=>{"+ZERA+"DB.t=[{id:2,type:'out',value:50,cat:'outros',desc:'x',date:td()}];renderFin();return document.getElementById('pg4').innerText.match(/Infinity|NaN|undefined/)}"); ok(r is None,'mês sem entrada não mostra Infinity',r)
    # 6) salário pela Secretária: uma vez só
    r=E("()=>{"+ZERA+"const f={};f.f1={id:'f1',nome:'João Modelo',ativo:true,salario:1800};localStorage.setItem('hr_funcionarios',JSON.stringify(f));const fn=HR_FUNC.getFuncionarios();return Object.values(fn).map(x=>x.nome)}"); ok(r==['João Modelo'],'funcionário de teste',r)
    r=E("()=>{const x=HR_FUNC.registrarPagamento({funcionarioId:'f1',data:td(),valor:600,tipo:'decendio',forma:'pix',notificar:false});return [x.ok,DB.t.length,DB.t[0]&&DB.t[0].cat]}"); ok(r==[True,1,'mao_obra'],'pagamento do RH entra 1 vez como mão de obra',r)
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','app-secretaria-chat.js'),encoding='utf-8').read(); ok("addTr('out', descFin" not in src,'Secretária não lança o salário de novo')
    r=E("()=>{DB.t=[{id:1,type:'out',desc:'Pagamento João Modelo',value:600,date:td()}];const x=HR_FUNC.migrarPagamentosParaFinancas();return [x.importados,x.ligados,DB.t.length,DB.t[0].cat]}"); ok(r==[0,1,1,'mao_obra'],'importar do RH liga ao que já estava lançado',r)
    E("()=>{const p=HR_FUNC.getPagamentos();Object.keys(p).forEach(k=>delete p[k]);HR_FUNC.savePagamentos(p)}")
    # 7) serviço: pagar pela agenda atualiza o orçamento; editar não apaga a entrega
    r=E("()=>{"+ZERA+M+"DB.q=[{id:'q1',cli:'Ana Teste',vista:1000,status:'aceito',_valorRecebido:500}];DB.j=[{id:10,cli:'Ana Teste',desc:'Cozinha',value:1000,pago:500,qId:'q1',start:A(0),end:A(9),stage:'producao'}];const o=showCB;showCB=(x,sim)=>sim();try{pagRest(10)}finally{showCB=o}return 1}")
    r=E("[DB.j[0].pago,DB.q[0]._valorRecebido,DB.t.length]"); ok(r==[1000,1000,1],'recebeu pela agenda: orçamento fica quitado',r); E("hideCB()")
    r=E("()=>{"+M+"DB.j=[{id:10,cli:'Ana',desc:'Pia',value:900,pago:0,start:A(0),end:A(9),stage:'producao'}];openJobModal(10);togJUrg();document.getElementById('jVal').value='950';saveJob();const j=DB.j[0];const a=[j.end==A(9),j.value,j.urgente];openJobModal(10);a.push(document.getElementById('jUrgBtn').textContent.includes('Urgente'));togJUrg();saveJob();a.push(DB.j[0].urgente);openJobModal();a.push(_jobUrgOn);closeAll();return a}"); ok(r==[True,950,True,True,False,False],'editar mantém a entrega; botão Urgente funciona',r)
    # 8) a receber e saldo
    r=E("()=>{"+ZERA+M+"DB.q=[{id:'q1',cli:'Ana Teste',vista:6800,tipo:'Cozinha',status:'aceito'}];DB.j=[{id:1,cli:'Ana Teste',desc:'Cozinha — Preto',value:6800,pago:3400,qId:'q1',stage:'producao'},{id:2,cli:'Beto Exemplo',desc:'Bancada',value:2400,pago:1200,done:true,stage:'entregue'},{id:3,cli:'Pago Total',desc:'x',value:10,pago:10}];DB.t=[{id:7,type:'pend',desc:'A Receber (orçamento aprovado) — Ana Teste — Cozinha',value:6800,date:A(-9)},{id:8,type:'pend',desc:'Aluguel de máquina',value:100,date:A(3)}];const a=finAReceber();return [a.total,a.totalServ,a.pend.length]}"); ok(r==[4700,4600,1],'a receber soma os serviços e não conta em dobro',r)
    E("()=>{DB.t.unshift({id:20,type:'in',desc:'velho',value:9999,date:addD(td(),-400)},{id:21,type:'in',desc:'hoje',value:100,date:td()});DB.sv();renderFin();hrFinAcerto.abrir('saldo')}"); g.fill('#faBanco','3.500,50'); g.fill('#faDin','200'); g.click('[data-fa="salvasaldo"]'); r=[E("finSaldoCaixa()")]
    E("()=>{addTr('out','Gasolina',50);editTrId=20;DB.t.find(t=>t.id==20).value=1}"); r+=[E("finSaldoCaixa()"),E("document.getElementById('finSaldo').textContent")]; ok(r==[3700.5,3650.5,'R$ 3.650,50'],'saldo parte do dinheiro de verdade',r); E("document.getElementById('finAcerto')?.remove()")
    # 9) lançar: valor obrigatório, toque duplo, aviso de repetido
    def lanca(v,sim):
        g.sim=sim; E('v=>{window.__sim=v}',sim); E("v=>{openFin('out');fDesc.value='Gasolina posto';fVal.value=v;fCat.value='combustivel';saveFin()}",v)
    E("()=>{"+ZERA+"}"); lanca('',True); n0=E("DB.t.length"); lanca('80',True); lanca('80',True); n1=E("DB.t.length"); g.wait_for_timeout(4200); lanca('80',False); n2=E("DB.t.length"); lanca('80',True); ok([n0,n1,n2,E("DB.t.length")]==[0,1,1,2] and any('Já existe' in d for d in E('window.__dlg||[]')),'sem valor não lança; toque duplo ignora; repetido pergunta',[n0,n1,n2,E("DB.t.length")]); E("closeAll()"); g.sim=True
    # 10) conferir finanças
    E("()=>{"+ZERA+M+"""DB.b=[{id:9,tipo:'pagar',cli:'Fornecedor Exemplo',cat:'material',valor:900,venc:A(-3),dtPag:A(-3),status:'pago'}];DB.j=[{id:50,cli:'Ana Teste',desc:'Cozinha em L',value:6800,pago:3400,stage:'producao'}];
DB.t=[{id:1,type:'in',desc:'Entrada (aceito) — Ana Teste — Cozinha · Pix',value:3400,date:A(-1),jId:50},{id:2,type:'in',desc:'Recebido de Ana Teste (Mercado Pago)',value:3400,date:A(-1),waId:'wa1',mpId:'mp1',origem:'whatsapp'},
{id:3,type:'out',desc:'Decêndio — João Modelo',value:600,date:A(0),origem:'rh_pagamento',_rhPagId:'r1'},{id:4,type:'out',desc:'Pagamento João Modelo',value:600,date:A(0)},{id:5,type:'out',desc:'Almoço equipe',value:50,cat:'outros',date:A(0)},{id:11,type:'out',desc:'Parafuso',value:50,cat:'insumos',date:A(0)},
{id:6,type:'out',desc:'Fornecedor Exemplo — Material',value:900,date:A(0)},{id:7,type:'pend',desc:'A Receber (orçamento aprovado) — Ana Teste — Cozinha',value:6800,date:A(-9)},{id:8,type:'out',desc:'Compra sem nome',value:80,date:A(0)},{id:10,type:'in',desc:'Venda de sobra',value:150,date:A(5)}];DB.sv();renderFin();}""")
    r=E("()=>{const a=hrFinAcerto.achar();return [a.saldo,a.rep.map(p=>p.map(x=>x.id).sort()),a.bol.length,a.cat.map(x=>x.id),a.fut.map(x=>x.id),a.pend.map(x=>x.id)]}"); ok(r[0] and sorted(r[1])==[[1,2],[3,4]] and r[2:]==[1,[8],[10],[7]],'acha repetidos, boleto, categoria, data e a receber em dobro',r)
    ok(E("document.querySelector('#finAcertoCard b').textContent") not in ('✓','0'),'cartão no Resumo mostra quantos faltam'); g.screenshot(path='/tmp/t/novo_cel.png')
    g.click('#finAcertoCard'); g.wait_for_timeout(300); g.screenshot(path='/tmp/t/acerto_cel.png')
    peq=E("()=>[...document.querySelectorAll('#finAcerto button')].filter(b=>b.getBoundingClientRect().height<44).length"); ok(peq==0 and E("document.documentElement.scrollWidth<=innerWidth"),'botões de 44 px e nada sai da tela',peq)
    g.click('[data-fa^="um:"] >> nth=0'); E("addTr('out','No meio do caminho',7)"); E("document.querySelector('#undoToast button').click()"); g.wait_for_timeout(200)
    r=E("[DB.t.length,DB.t.filter(t=>t.value==7).length,hrFinAcerto.achar().rep.length,DB.t.find(t=>t.id==1).mpId||'']"); ok(r==[11,1,2,''],'desfazer volta só o par',r); E("()=>{DB.t=DB.t.filter(t=>t.value!=7);DB.sv();hrFinAcerto.abrir()}")
    g.click('[data-fa^="um:"] >> nth=0'); g.wait_for_timeout(150); g.click('[data-fa^="um:"] >> nth=0'); g.wait_for_timeout(150)
    r=E("DB.t.filter(t=>t.value==3400||t.value==600).map(t=>[t.id,t.jId||t._rhPagId,t.mpId||''])"); ok(sorted(map(str,r))==sorted(map(str,[[1,50,'mp1'],[3,'r1','']])),'tira o repetido e guarda os vínculos',r)
    g.click('[data-fa="bol"]'); g.click('[data-fa="pend"]'); g.click('[data-fa="hoje:10"]'); g.click('[data-fa="cat:8:insumos"]'); g.click('[data-fa="saldo"] >> nth=0'); g.fill('#faBanco','1000'); g.screenshot(path='/tmp/t/saldo_cel.png'); g.click('[data-fa="salvasaldo"]'); g.wait_for_timeout(200)
    r=E("()=>{const a=hrFinAcerto.achar(),b=DB.t.find(t=>t.id==6);return [a.saldo,a.rep.length,a.bol.length,a.cat.length,a.fut.length,a.pend.length,b.date==addD(td(),-3),b.cat,finSaldoCaixa()]}"); ok(r==[False,0,0,0,0,0,True,'material',1000],'depois de resolver, nada sobra',r); g.screenshot(path='/tmp/t/acerto_ok.png')
    E("document.getElementById('finAcerto').remove()"); E("finTab('areceber')"); g.wait_for_timeout(300); g.screenshot(path='/tmp/t/areceber_cel.png')
    ok(not g.erros,'sem erro no app',g.erros); b.close()
    b,g=abre(p,1366,768,tema='light'); E=g.evaluate; E("()=>{"+ZERA+"DB.j=[{id:50,cli:'Ana Teste',desc:'Cozinha em L',value:6800,pago:3400,stage:'producao'}];DB.t=[{id:8,type:'out',desc:'Compra sem nome',value:80,date:td()}];DB.sv();renderFin()}"); g.wait_for_timeout(2600); g.screenshot(path='/tmp/t/novo_pc.png'); g.click('#finAcertoCard'); g.wait_for_timeout(300); g.screenshot(path='/tmp/t/acerto_pc.png'); ok(not g.erros,'notebook sem erro',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
