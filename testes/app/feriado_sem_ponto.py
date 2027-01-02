# Natal e Ano Novo sem ponto: folga (não desconta, não é pendência). Dia útil sem ponto continua descontando. Dados de exemplo.
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2027-01-05T18:30:00-03:00'); E=g.evaluate
    def poe(pula,exc={}):
        E("""([pula,exc])=>{const r={};let n=0;for(const f of ['a','b'])for(let d=new Date('2026-12-21T12:00:00');d<=new Date('2027-01-05T12:00:00');d.setDate(d.getDate()+1)){const i=d.toISOString().slice(0,10),w=d.getDay();if(w==0||pula.includes(f+i)||pula.includes(i))continue;r['r'+(++n)]={id:'r'+n,funcionarioId:f,data:i,entrada:'07:00',saidaAlmoco:w==6?'':'12:00',voltaAlmoco:w==6?'':'13:00',saida:w==6?'11:00':'16:00',horas:w==6?4:8,extra:0,tipo:'normal',semAlmocoConfirmado:true}}
        const F=(i,n)=>({id:i,nome:n,salario:1760,dec1:500,dec2:500,dec3:760,ativo:true,admissao:'2025-01-02'});localStorage.setItem('hr_funcionarios',JSON.stringify({a:F('a','Ana'),b:F('b','Beto')}));localStorage.setItem('hr_registros',JSON.stringify(r));localStorage.setItem('hr_excecoes',JSON.stringify(exc))}""",[pula,exc])
    de=lambda f,i,x:E("([f,i,x])=>HR_RELATORIO_PONTO.calcDeficitPeriodo(f,i,x)",[f,i,x])
    poe(['2026-12-25','2027-01-01']); ok(de('a','2026-12-21','2026-12-31')==0,'Natal sem ponto não desconta',de('a','2026-12-21','2026-12-31')); ok(de('a','2027-01-01','2027-01-10')==0,'Ano Novo sem ponto não desconta',de('a','2027-01-01','2027-01-10'))
    poe(['2026-12-25','2027-01-01','2026-12-23']); ok(de('a','2026-12-21','2026-12-31')==480,'dia útil sem ponto continua descontando 8h',de('a','2026-12-21','2026-12-31'))
    poe(['2026-12-25','2027-01-01'],{x:{'id':'x','data':'2027-01-01','tipo':'declarado'} for x in ['x']}); ok(de('a','2027-01-01','2027-01-10')==480,'feriado com trabalho combinado: quem não veio desconta',de('a','2027-01-01','2027-01-10'))
    poe(['2026-12-25','2027-01-01','2026-12-30']); ok(de('a','2026-12-21','2026-12-31')==0,'feriado da cidade sem ninguém no ponto: folga'); poe(['2026-12-25','2027-01-01','a2026-12-30']); ok(de('a','2026-12-21','2026-12-31')==480,'feriado da cidade com a equipe trabalhando: quem faltou desconta',de('a','2026-12-21','2026-12-31'))
    ok(E("['2027-02-08','2027-02-09','2027-03-26','2027-03-28','2026-04-03'].map(HR_RELATORIO_PONTO.feriadoNome)")==['Carnaval','Carnaval','Sexta-feira Santa','','Sexta-feira Santa'],'Carnaval e Sexta-feira Santa na data certa',E("['2027-02-08','2027-02-09','2027-03-26','2027-03-28','2026-04-03'].map(HR_RELATORIO_PONTO.feriadoNome)"))
    poe(['2026-12-25','2027-01-01']); E("()=>{window._getBotCfg=()=>({url:'http://127.0.0.1:1',key:'k'});HRPonto.corrigir('a','2027-01-05')}"); g.wait_for_timeout(1500); t=g.inner_text('#crP'); ok('01/01' not in t and '25/12' not in t,'Corrigir ponto não lista o feriado',t)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
