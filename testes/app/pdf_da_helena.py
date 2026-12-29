# PDF pedido pela Helena enquanto o dono usa o app (nomes inventados). Bibliotecas: LIBS=/pasta com html2canvas@1.4.1 e jspdf@2.5.1 (npm).
#   python3 -m http.server 8765 (na raiz) e depois: LIBS=/tmp/libs python3 testes/app/pdf_da_helena.py
import sys,os,json,base64; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
L=os.environ.get('LIBS','/tmp/libs')+'/node_modules/'; er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:600],flush=True)
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate; fila=[]; env=[]; sts=[]; outro=[False]
    def rota(r):
        u=r.request.url; H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
        if 'html2canvas' in u: return r.fulfill(path=L+'html2canvas/dist/html2canvas.min.js',content_type='text/javascript')
        if 'jspdf' in u: return r.fulfill(path=L+'jspdf/dist/jspdf.umd.min.js',content_type='text/javascript')
        if 'helena.test' in u:
            if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=H)
            if u.endswith('/bot/pedidos'): return r.fulfill(json={'pedidos':list(fila)},headers=H)
            if u.endswith('/pedidos/enviar'): env.append(json.loads(r.request.post_data)); fila.clear(); return r.fulfill(json={'ok':True},headers=H)
            if u.endswith('/pedidos/status'): sts.append(json.loads(r.request.post_data)); return r.fulfill(json={'ok':True,'ocupado':outro[0]},headers=H)
            return r.fulfill(json={'ok':True},headers=H)
        return r.fallback()
    g.context.route('**/*',rota)
    E(SEED); E("()=>{botPedidosParar(); window._getBotCfg=()=>({url:'https://helena.test',key:'k'}); window._botHeaders=()=>({'Content-Type':'application/json'}); window.__viu=0; window.__fx=0; window.__noMeio=null; new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{ if(n.id==='botPdfFaixa'){ window.__fx++; const f=window.__noMeio; window.__noMeio=null; if(f) f(); } }))).observe(document.body,{childList:true}); (function q(){ if(document.getElementById('pdfOv')) window.__viu++; requestAnimationFrame(q); })(); }")
    pedra=E("CFG.stones[0].nm"); d=E("addD(td(),2)")
    ped=lambda i,n:{'id':i,'origem':'dono','nome':n,'numero':'','ambiente':'Peitoril','pedra':pedra,'acabamento':'2_lados','pecas':[{'desc':'Peitoril','comp_cm':178,'larg_cm':14.5,'qtd':1}],'pagamento':'vista','prazo_dias':2,'entrega_prevista':d,'fase':'gerar'}
    # o dono está no meio de um orçamento
    E("()=>{ go(1); novoOrcamento&&0; document.getElementById('oCliente').value='Cliente do Dono'; document.getElementById('oObs').value='minha observação'; ambientes=[{id:1,tipo:'Soleira',selCuba:null,acState:{},svState:{sol1:{lados:1}},selMat:CFG.stones[1].id,pecas:[{id:2,desc:'',w:90,h:15,q:2}]}]; renderAmbientes(); calcular(); }"); g.wait_for_timeout(3500)
    est="()=>({cli:oCliente.value,obs:oObs.value,amb:JSON.stringify(ambientes),pend:pendQ&&pendQ.id,res:(r=>r.style.display+'|'+r.innerText+'|'+[...r.querySelectorAll('input,select')].map(i=>i.id+'='+i.value).join())(document.getElementById('resArea')),y:Math.round(pageYOffset),pg:[...document.querySelectorAll('.pg,.page')].filter(e=>e.offsetParent).map(e=>e.id).join()})"
    antes=E(est); fila.append(ped(101,'Rita Teste')); E("botPedidosAgora()"); g.wait_for_timeout(1200)
    # continua digitando DURANTE a geração
    g.wait_for_function('()=>window.__fx>=1',timeout=40000); E("()=>{const t=document.getElementById('toast');if(t)t.style.display='none'}"); g.screenshot(path='/tmp/faixa.png'); E("()=>{const t=document.getElementById('toast');if(t)t.style.display=''}")
    ok(E("oCliente.value")=='Cliente do Dono','formulário já é do dono',E(est)['cli']); E("()=>{document.getElementById('oObs').value='digitei durante'}")
    for _ in range(80):
        if env: break
        g.wait_for_timeout(500)
    g.wait_for_timeout(600); dep=E(est)
    ok(len(env)==1 and base64.b64decode(env[0]['pdf'])[:4]==b'%PDF' and len(env[0]['pdf'])>20000,'PDF enviado à Helena',[len(env),sts]); ok(E("__viu")==0,'a tela de PDF nunca apareceu',E("__viu"))
    if env: open('/tmp/rita.pdf','wb').write(base64.b64decode(env[0]['pdf']))
    ok(dep['obs']=='digitei durante','o que ele digitou durante não se perde',dep['obs']); ok(all(antes[k]==dep[k] for k in('cli','amb','pend','res','y','pg')),'tela do dono igual a antes',{k:(lambda i:(str(antes[k])[max(0,i-90):i+90],str(dep[k])[max(0,i-90):i+90]))(next((n for n,(x,y) in enumerate(zip(str(antes[k]),str(dep[k]))) if x!=y),0)) for k in('cli','amb','pend','res','y','pg') if antes[k]!=dep[k]})
    ok(not E("document.getElementById('botPdfFaixa')"),'aviso some no fim'); ok(E("DB.q.some(q=>q.cli==='Rita Teste')"),'orçamento fica no histórico')
    # dono com PDF dele: a Helena espera, e um não vira o outro
    E("n=>{const q=JSON.parse(JSON.stringify(DB.q.find(x=>x.cli==='Rita Teste')));q.id=Date.now();q.orcNum='';q.cli='Dono Cliente';DB.q.push(q);pendQ=q;window._pdfPrazoData={dias:2,base:td(),dataEst:addD(td(),2),lastEnd:null,emProd:0,hoje:td()};gerarPDF();}",0)
    fila.append(ped(102,'Sara Teste')); E("botPedidosAgora()"); g.wait_for_timeout(9000); ok(len(env)==1,'com o PDF do dono aberto, a Helena espera',len(env)); ok(E("_ultimoPdf.q.cli")=='Dono Cliente' and E("!pdfBtnDown.disabled"),'PDF do dono normal')
    E("()=>{window.__noMeio=()=>{const q=DB.q.find(x=>x.cli==='Dono Cliente');pendQ=q;window._pdfPrazoData={dias:2,base:td(),dataEst:addD(td(),2),lastEnd:null,emProd:0,hoje:td()};gerarPDF();}; pdfBtnClose.click();}"); g.wait_for_function("()=>window.__fx>=2",timeout=60000) # abre o dele bem no meio
    for _ in range(80):
        if len(env)>1: break
        g.wait_for_timeout(500)
    try: g.wait_for_function("()=>document.getElementById('pdfBtnDown')&&!pdfBtnDown.disabled",timeout=40000)
    except Exception: print('  botão:',E("(b=>b?[b.disabled,b.innerText]:document.querySelectorAll('#pdfOv').length)(document.getElementById('pdfBtnDown'))"))
    g.wait_for_timeout(500); ok(len(env)==2 and 'Sara' in env[1]['arquivo'],'no meio: Helena recebe o PDF certo',[e['arquivo'] for e in env]); ok(E("_ultimoPdf.q.cli")=='Dono Cliente' and E("!!document.getElementById('pdfOv')") and E("!pdfBtnDown.disabled"),'no meio: o do dono continua o dele',E("_ultimoPdf.q.cli"))
    E("document.getElementById('pdfOv').remove()"); n0=E('DB.q.length'); outro[0]=True; fila.append(ped(103,'Tina Teste')); E('botPedidosAgora()'); g.wait_for_timeout(9000); ok(len(env)==2 and E('DB.q.length')==n0 and sts[-1].get('aparelho'),'outro aparelho pegou: este não cria orçamento repetido',[len(env),n0,E('DB.q.length'),sts[-1]])
    outro[0]=False; E('botPedidosAgora()')
    for _ in range(60):
        if len(env)>2: break
        g.wait_for_timeout(500)
    ok(len(env)==3,'o outro soltou: este assume',len(env))
    # valor do PDF: dono sem falar, dono falou "à vista", cliente que confirmou o à vista
    for i,(n,x,quer) in enumerate([('Uma Teste',{},False),('Vera Teste',{'mostrar_vista':True},True),('Zoe Teste',{'origem':'cliente'},True),('Yara Teste',{'origem':'cliente','pagamento':'parcelado'},False)]):
        k=len(env); fila.append({**ped(200+i,n),**x}); E('botPedidosAgora()')
        for _ in range(80):
            if len(env)>k: break
            g.wait_for_timeout(500)
        g.wait_for_timeout(300); mv=E("n=>DB.q.find(q=>q.cli===n).mostrarVista===true",n); ok(len(env)>k and mv==quer,'à vista no PDF: '+n+' → '+str(quer),mv)
        if len(env)>k: open('/tmp/pdf_'+n.split()[0]+'.pdf','wb').write(base64.b64decode(env[-1]['pdf']))
    # refazer o PDF de um orçamento que já existe: mesmo número, sem duplicar
    q=E("(q=>({id:q.id,orc:q.orcNum,bot:q.origemBot,v:q.vista}))(DB.q.find(q=>q.cli==='Uma Teste'))"); n0=E('DB.q.length')
    for i,(rf,nome) in enumerate([({'ped':q['bot'],'id':'','orcNum':''},'pelo pedido'),({'ped':'','id':str(q['id']),'orcNum':q['orc']},'pelo orçamento')]):
        k=len(env); fila.append({'id':300+i,'origem':'dono','nome':'Uma Teste','numero':'','pecas':[],'fase':'gerar','pagamento':'vista','refaz':rf,'mostrar_vista':True}); E('botPedidosAgora()')
        for _ in range(80):
            if len(env)>k: break
            g.wait_for_timeout(500)
        g.wait_for_timeout(400); d=E("(q=>({orc:q.orcNum,mv:q.mostrarVista,v:q.vista}))(DB.q.find(q=>q.cli==='Uma Teste'))"); ok(len(env)>k and q['orc'] in env[-1]['arquivo'] and d=={'orc':q['orc'],'mv':True,'v':q['v']} and E('DB.q.length')==n0,'refaz '+nome+': mesmo número, à vista, sem cópia',[len(env)-k,env[-1]['arquivo'],d,sts[-1]])
    open('/tmp/pdf_refaz.pdf','wb').write(base64.b64decode(env[-1]['pdf'])); ok(E('oCliente.value')=='Cliente do Dono','refazer não mexe na tela do dono')
    fila.append({'id':310,'origem':'dono','nome':'Ninguém','numero':'','pecas':[],'fase':'gerar','refaz':{'ped':'','id':'999','orcNum':'ORC-9999'}}); E('botPedidosAgora()'); g.wait_for_timeout(6000); ok(sts[-1]['status']=='revisar' and 'Não achei' in sts[-1]['motivo'],'orçamento que não está no aparelho: avisa',sts[-1])
    # peça acrescentada, com outra pedra: troca o mesmo orçamento
    p2=E('CFG.stones[2].nm'); n0=E('DB.q.length'); it=lambda pd,c:{'ambiente':'Peitoril','acabamento':'2_lados','pedra':pd,'pecas':[{'comp_cm':c,'larg_cm':14,'qtd':1}]}
    def manda(o):
        k=len(env); fila.append(o); E('botPedidosAgora()')
        for _ in range(80):
            if len(env)>k: return env[-1]
            g.wait_for_timeout(500)
    a1=manda({**ped(400,'Bela Teste'),'numero':'5574991484460'}); orc=E("DB.q.find(q=>q.cli==='Bela Teste').orcNum"); v1=E("DB.q.find(q=>q.cli==='Bela Teste').vista")
    ok(E("DB.q.find(q=>q.cli==='Bela Teste').tel")=='' and not E("CLDB.get().some(c=>/91484460/.test(c.tel||''))"),'telefone do dono não vira telefone do cliente',E("DB.q.find(q=>q.cli==='Bela Teste').tel"))
    a2=manda({**ped(401,'Bela Teste'),'substitui':{'ped':'400'},'itens':[it(pedra,178),it(p2,120)]}); g.wait_for_timeout(400); d=E("DB.q.filter(q=>q.cli==='Bela Teste').map(q=>({orc:q.orcNum,v:q.vista,n:q.ambSnap.length,b:q.origemBot}))")
    ok(a2 and orc in a2['arquivo'] and len(d)==1 and d[0]['orc']==orc and d[0]['n']==2 and d[0]['v']>v1 and E('DB.q.length')==n0+1,'mais uma pedra: mesmo número, 2 pedras, sem cópia',[d,orc,a2 and a2['arquivo'],sts[-1]])
    if a2: open('/tmp/pdf_duas.pdf','wb').write(base64.b64decode(a2['pdf']))
    print('VALOR2',E("(q=>[q.vista,q.parc,CFG.stones[0].pr,CFG.stones[2].pr])(DB.q.find(q=>q.cli==='Bela Teste'))"))
    a3=manda({**ped(402,'Bela Teste'),'substitui':{'ped':'401'}}); ok(a3 and orc in a3['arquivo'] and E("DB.q.filter(q=>q.cli==='Bela Teste').length")==1,'troca de novo em cima da troca',a3 and a3['arquivo'])
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
