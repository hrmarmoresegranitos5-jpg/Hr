# à vista ajustado pelo dono: o parcelado nunca fica menor. LIBS igual ao pdf_da_helena.py
import sys,os,base64; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
L=os.environ.get('LIBS','/tmp/libs')+'/node_modules/'; er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:400])
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate; E(SEED); E("botPedidosParar()")
    g.context.route('**/html2canvas*',lambda r:r.fulfill(path=L+'html2canvas/dist/html2canvas.min.js',content_type='text/javascript')); g.context.route('**/jspdf*',lambda r:r.fulfill(path=L+'jspdf/dist/jspdf.umd.min.js',content_type='text/javascript'))
    E("()=>{oCliente.value='Cliente';ambientes=[{id:1,tipo:'Peitoril',selCuba:null,acState:{},svState:{},selMat:CFG.stones[0].id,pecas:[{id:2,desc:'',w:60,h:15,q:1}]}];renderAmbientes();calcular();}")
    Q=lambda:E("({v:pendQ.vista,p:pendQ.parc,p8:pendQ.p8,c:pendQ._vistaCalc||pendQ.vista,d:pendQ.desconto||0})"); a=Q(); print(a)
    perto=lambda x,y:abs(x-y)<0.011
    fixo=lambda v:E("v=>{setVistaMode('fixed');vistaDiscFixed.value=v;aplicarVistaAdj();}",v)
    alto=round(a['c']*1.2083,2); fixo(alto); q=Q(); ok(q['v']==alto and perto(q['p'],alto*1.15) and perto(q['p8'],q['p']/8) and not q['d'],'aumentou o à vista: parcelado sobe junto',[a,q])
    d=round(a['c']*0.98,2); fixo(d); q=Q(); ok(q['v']==d and perto(q['p'],a['c']*1.15) and q['d']>0,'com desconto: parcelado continua no calculado',q)
    E("setVistaMode('none')"); q=Q(); ok(perto(q['v'],a['c']) and perto(q['p'],a['c']*1.15),'sem ajuste: volta ao calculado',q)
    E("()=>{pendQ._vistaCalc=82.76;pendQ.vista=100;pendQ.parc=95.17;pendQ.p8=11.9;pendQ.mostrarVista=true;window._pdfPrazoData={dias:2,base:td(),dataEst:addD(td(),2),lastEnd:null,emProd:0,hoje:td()};}")
    E("()=>_libsPdf()"); E("()=>{gerarPDF()}"); q=Q(); ok(q['p']==115 and q['v']==100 and q['p8']==14.38,'orçamento antigo com 100 / 95,17: conserta ao gerar o PDF',q)
    try:
        g.wait_for_function("()=>window._ultimoPdf",timeout=60000)
        open('/tmp/preco.pdf','wb').write(base64.b64decode(E("()=>new Promise(o=>{const r=new FileReader();r.onload=()=>o(r.result.split(',')[1]);r.readAsDataURL(_ultimoPdf.blob)})")))
    except Exception as e: ok(False,'PDF pronto',e)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
