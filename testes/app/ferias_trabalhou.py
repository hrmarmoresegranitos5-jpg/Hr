# de férias, mas trabalhou: batida pela metade aparece para conferir; meio dia trabalhado nunca vira falta (dados de exemplo)
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2026-12-30T22:50:00-03:00'); E=g.evaluate; bat=[[('saida_almoco','13:47'),('saida','17:45')]]
    g.context.route('**/bot.test/**',lambda r:r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},content_type='application/json',body=json.dumps({'ok':True,'cfg':{},'funcs':[{'id':'f','nome':'Exemplo'}],'dias':{'2026-12-29':{'f':[{'tipo':t,'hora':h,'status':'ok'} for t,h in bat[0]]}}})))
    g.context.route('**/html2canvas*',lambda r:r.fulfill(path='/tmp/libs/node_modules/html2canvas/dist/html2canvas.min.js',content_type='text/javascript')); g.context.route('**/jspdf*',lambda r:r.fulfill(path='/tmp/libs/node_modules/jspdf/dist/jspdf.umd.min.js',content_type='text/javascript'))
    def roda(at):
        E("a=>{window._getBotCfg=()=>({url:'https://bot.test',key:'k'});localStorage.setItem('hr_funcionarios',JSON.stringify({f:{id:'f',nome:'Exemplo',salario:1600,dec1:500,dec2:500,dec3:600,ativo:a,feriasInicio:'2026-12-14',feriasFim:'2027-01-12'}}));localStorage.setItem('hr_registros','{}')}",at)
        E("()=>HRPonto.sincronizarAuto(false)"); g.wait_for_timeout(1500)
        r=E("()=>HR_RELATORIO_PONTO.gerarParaBot('f','2026-12-21','2026-12-31','').then(r=>({v:r.valor,d:r.dias}))"); return r['v'],[d for d in r['d'] if '29' in str(d.get('data',''))[-2:]],E("HR_RELATORIO_PONTO.calcDeficitPeriodo('f','2026-12-21','2026-12-31')")
    v,d,df=roda(True); print(v,d); ok(d and d[0]['tipo']=='pendente' and v==600 and df==0,'batida pela metade: aparece para conferir, sem desconto',[v,d,df])
    bat[0]=[('entrada','13:47'),('saida','17:45')]
    for a in (True,'ferias'):
        v,d,df=roda(a); print('ficha',a,'->',v,d); ok(abs(v-663.47)<0.02 and df==0,'tarde nas férias: 600 + 3h58 em dobro = 663,47',[v,d,df])
        pg=E("()=>{const s=HR_FUNC.calcSaldoFuncionario('f','2026-12-21','2026-12-31');return HR_FUNC._calcValorAPagar(s,HR_FUNC.getFuncionarios().f,true,3,'2026-12')}"); ok(abs(pg-663.47)<0.02,'tela de pagamento dá o mesmo valor',pg)
    E("()=>{HR_FUNC.abrirFormPagamento('f')}"); g.wait_for_timeout(500); g.click('#btn_dec_3'); g.wait_for_timeout(400); E("HR_FUNC._gerarRelatorioPonto()"); g.wait_for_function("()=>document.querySelector('#hrPontoPDFOverlay img')",timeout=60000); g.wait_for_timeout(4500); g.screenshot(path='/tmp/fer.png')
    E("()=>{const r=JSON.parse(localStorage.hr_registros);const k=Object.keys(r)[0];Object.assign(r[k],{entrada:'07:00',saidaAlmoco:'12:00',voltaAlmoco:'13:00',saida:'16:00',horas:8});localStorage.setItem('hr_registros',JSON.stringify(r))}"); v=E("()=>HR_RELATORIO_PONTO.gerarParaBot('f','2026-12-21','2026-12-31','').then(r=>r.valor)"); ok(abs(v-728)<0.02,'dia inteiro nas férias: 600 + 8h em dobro = 728,00',v)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
