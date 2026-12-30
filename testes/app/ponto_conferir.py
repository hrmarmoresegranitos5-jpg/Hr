# bateu no celular mas espera aprovação (ou o RH está sem horas): o relatório manda conferir e NÃO desconta falta
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:400])
B=lambda st:[{'tipo':t,'hora':h,'status':st if t=='saida' else 'ok'} for t,h in (('entrada','06:53'),('saida_almoco','13:07'),('volta_almoco','13:12'),('saida','16:08'))]
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2026-12-30T20:15:00-03:00'); E=g.evaluate; st=['pendente']
    g.context.route('**/bot.test/**',lambda r:r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},content_type='application/json',body=json.dumps({'ok':True,'cfg':{},'funcs':[{'id':'q','nome':'Exemplo'}],'dias':{'2026-12-17':{'q':B(st[0])}}})))
    base="()=>{window._getBotCfg=()=>({url:'https://bot.test',key:'k'});localStorage.setItem('hr_funcionarios',JSON.stringify({q:{id:'q',nome:'Exemplo',salario:1200,dec1:600,dec2:600,periodicidade:'quinzenal',ativo:true}}));localStorage.setItem('hr_registros',JSON.stringify(REG))}"
    def roda(reg): E(base.replace('REG',reg)); E("()=>HRPonto.sincronizarAuto(false)"); g.wait_for_timeout(1500); return E("HR_RELATORIO_PONTO.calcDeficitPeriodo('q','2026-12-17','2026-12-18')")
    n="{z:{id:'z',funcionarioId:'q',data:'2026-12-18',entrada:'07:00',saida:'15:00',horas:8,tipo:'normal'}}"
    d=roda(n); ok(d==0,'esperando aprovação: não desconta',[d,E("localStorage.hr_ponto_sync")])
    st[0]='ok'; d=roda(n); r=E("Object.values(JSON.parse(localStorage.hr_registros)).find(x=>x.data=='2026-12-17')"); ok(r and r['saida']=='16:08' and abs(r['horas']-9.1667)<0.001,'aprovou: entra com 9h10',r)
    d=roda("{f:{id:'f',funcionarioId:'q',data:'2026-12-17',horas:0,tipo:'falta',origem:'manual'},z:{id:'z',funcionarioId:'q',data:'2026-12-18',entrada:'07:00',saida:'15:00',horas:8,tipo:'normal'}}"); ok(d==0,'RH marcado sem horas, mas bateu: manda conferir',[d,E("localStorage.hr_ponto_sync")])
    E("localStorage.removeItem('hr_ponto_sync')"); E(base.replace('REG',n)); d=E("HR_RELATORIO_PONTO.calcDeficitPeriodo('q','2026-12-17','2026-12-18')"); ok(d==480,'sem batida nenhuma: continua falta de 8h',d)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
