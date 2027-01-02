# pagamento em partes e adiantamento no fim do mês: o desconto cai no dia 15 do mês SEGUINTE (dados de exemplo)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
S=r"""()=>{localStorage.setItem('hr_funcionarios',JSON.stringify({q:{id:'q',nome:'Quinzenal Exemplo',salario:1200,dec1:600,dec2:600,periodicidade:'quinzenal',tipoPagamento:'quinzenal',ativo:true}}));
const R={},T=[['16','06:48','','','08:19',91],['18','06:58','12:11','12:40','15:40',493],['19','07:43','','','08:05',22],['21','06:55','12:19','12:52','15:30',482],['22','06:51','12:43','13:01','15:18',489],['23','06:59','14:08','14:18','15:44',515],['24','06:40','','','11:08',268]];
for(const [d,e,a,v,s,m] of T)R['r'+d]={id:'r'+d,funcionarioId:'q',data:'2026-12-'+d,entrada:e,saidaAlmoco:a,voltaAlmoco:v,saida:s,horas:m/60,tipo:'normal'};
localStorage.setItem('hr_registros',JSON.stringify(R));localStorage.setItem('hr_pagamentos','{}');localStorage.removeItem('hr_creditos');}"""
with sync_playwright() as p:
    b,g=abre(p,390,844); g.clock.set_fixed_time('2026-12-30T20:05:00-03:00'); E=g.evaluate; E("()=>{window.hrPergunta=async()=>true}")
    def lanca(valor,tipo='decendio',desc=None):
        E("()=>{HR_FUNC._closePagamento();HR_FUNC.abrirFormPagamento('q')}"); g.wait_for_timeout(500); g.click('#btn_dec_2'); g.wait_for_timeout(300)
        if tipo!='decendio': g.select_option('#pag_tipo',tipo); g.wait_for_timeout(200); g.select_option('#pag_desconto_dec',desc)
        E("v=>{pag_valor.value=v}",valor); dev=E("pag_devido.value"); E("HR_FUNC._salvarPagamento()"); g.wait_for_timeout(300); return dev
    LS=lambda k:E("k=>Object.values(JSON.parse(localStorage.getItem(k)||'{}'))",k)
    E(S); print('periodos:',E("[HR_FUNC._periodoDecendio(2,'2026-12','q')]"))
    d1=lanca(400); d2=lanca(200); print('devido antes:',d1,'| depois dos 400:',d2); ok(d1=='476.00' and d2=='76.00','400 lançado: resta 76,00',[d1,d2])
    c=[x for x in LS('hr_creditos') if not x.get('aplicado')]; print('crédito:',[(x['valor'],x.get('creditarDecendio'),x.get('mesRefDestino')) for x in c]); ok(len(c)==1 and abs(c[0]['valor']-124)<0.02 and (c[0].get('creditarDecendio'),c[0].get('mesRefDestino'))==(1,'2027-01'),'mais 200: só 124,00 vão para 15/01',c)
    E(S); lanca(200,'adiantamento','1'); a=[x for x in LS('hr_pagamentos') if x['tipo']=='adiantamento'][0]; ok((a['descontarDecendio'],a['descontarMes'])==(1,'2027-01'),'adiantamento para a 1ª quinzena: janeiro, não dezembro',a)
    E(S); lanca(200,'adiantamento','2'); a=[x for x in LS('hr_pagamentos') if x['tipo']=='adiantamento'][0]; ok(a['descontarMes']=='2026-12','para a quinzena atual: continua dezembro',a)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close(); sys.exit(1 if er else 0)
