# v665: o app guarda no Drive (via Helena) o relatório de cada um, inclusive de férias, e só sobe de novo se mudou
import sys,os,json,base64; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
L=os.environ.get('LIBS','/tmp/libs')+'/node_modules/'; er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:400])
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2026-12-30T19:50:00-03:00'); E=g.evaluate; cham=[]; drive=[False]
    def bot(r):
        u=r.request.url.split('bot.test')[1]; d=r.request.post_data; cham.append((u.split('?')[0],json.loads(d) if d else None))
        r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},content_type='application/json',body=json.dumps({'ok':True,'drive':drive[0],'arquivo':'x.pdf','cfg':{},'dias':{},'funcs':[]}))
    g.context.route('**/bot.test/**',bot); g.context.route('**/jspdf*',lambda r:r.fulfill(path=L+'jspdf/dist/jspdf.umd.min.js',content_type='text/javascript')); g.context.route('**/html2canvas*',lambda r:r.fulfill(path=L+'html2canvas/dist/html2canvas.min.js',content_type='text/javascript'))
    E("""()=>{localStorage.setItem('hr_funcionarios',JSON.stringify({fa:{id:'fa',nome:'Funcionário Férias',salario:1600,dec1:500,dec2:500,dec3:600,ativo:true,feriasInicio:'2026-12-14',feriasFim:'2027-01-12'},tr:{id:'tr',nome:'Funcionário Exemplo',salario:1600,dec1:500,dec2:500,dec3:600,ativo:true}}));localStorage.setItem('hr_registros','{}');window._getBotCfg=()=>({url:'https://bot.test',key:'k'})}""")
    up=lambda:[c[1] for c in cham if c[0]=='/bot/ponto/relatorio-drive']
    def roda(): cham.clear(); E("HRPontoPrevias(true)"); g.wait_for_timeout(6000)
    roda(); ok(any(c[0]=='/bot/ponto/previa' for c in cham),'prévia continua saindo',[c[0] for c in cham]); ok(not up(),'Drive desligado: não sobe nada')
    drive[0]=True; roda(); u=up(); ok(sorted(x['nome'] for x in u)==['Funcionário Exemplo','Funcionário Férias'] and all((x['di'],x['df'])==('2026-12-21','2026-12-31') for x in u),'sobe todos, inclusive de férias',[(x['nome'],x['di'],x['df']) for x in u]); ok(all(base64.b64decode(x['pdf'])[:5]==b'%PDF-' for x in u),'são PDFs de verdade')
    roda(); ok(not up(),'nada mudou: não sobe de novo',len(up()))
    E("""()=>localStorage.setItem('hr_registros',JSON.stringify({a:{id:'a',funcionarioId:'fa',data:'2026-12-29',entrada:'07:00',saidaAlmoco:'12:00',voltaAlmoco:'13:00',saida:'16:00',horas:8,tipo:'normal'}}))"""); roda(); u=up(); ok([x['nome'] for x in u if x['nome']=='Funcionário Férias'],'lançou o ponto: sobe corrigido',[(x['nome']) for x in u])
    ok(not [c for c in cham if 'enviar' in c[0] or c[0].endswith('relatorio-pdf')],'não dispara envio a funcionário')
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
