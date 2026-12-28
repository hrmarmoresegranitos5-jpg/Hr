# pedidos da Helena executados no app (nomes inventados): mesmo servidor local de cronograma.py
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:500])
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate; E(SEED); E("openApp(3)"); g.wait_for_timeout(5000); E(SEED); E("renderAg()")
    d=lambda n:E(f"addD(td(),{n})"); J=lambda n,k:E(f"DB.j.find(j=>j.cli[0]=='{n}').{k}"); P=lambda o:E("o=>hrAgPro.pedido(o)",o)
    r=E("montarSnapshot().crono"); ok(r and len(r['l'])==7 and r['cfg'] is not None,'retrato vai no envio para a Helena',r); ok(E("JSON.stringify(montarSnapshot().crono).length")<4000,'retrato é pequeno')
    a=E("DB.j.find(j=>j.cli[0]=='D').id"); r=P({'op':'dia','id':str(a),'de':d(18),'dia':d(39)}); ok(r['ok'] and J('D','end')==d(39),'mudar o dia',r)
    r=P({'op':'dia','id':str(a),'de':d(18),'dia':d(40)}); ok(not r['ok'] and J('D','end')==d(39),'se mudou no app, não atropela',r); E("hrDesfazerPlano()"); ok(J('D','end')==d(18),'dá para desfazer no app')
    its=E("hrPlanoFila('fechamento').map(m=>({i:String(m.job.id),ds:m.de.s,de:m.de.e,s:m.para.s,e:m.para.e}))"); r=P({'op':'fila','itens':its}); ok(r['ok'] and E("hrPlanoFila('fechamento').length")==0,'arrumar a fila',r); r=P({'op':'fila','itens':its}); ok(not r['ok'],'mesmo pedido de novo não repete',r)
    c=str(E("DB.j.find(j=>j.cli[0]=='C').id")); r=P({'op':'pedra','id':c,'dia':''}); ok(r['ok'] and J('C','matOk'),'pedra chegou',r); r=P({'op':'pedra','id':c,'dia':d(9)}); ok(J('C','matChega')==d(9) and not J('C','matOk'),'pedra atrasou',r); r=P({'op':'cliente','id':c,'dia':d(12)}); ok(J('C','clienteAte')==d(12),'cliente libera',r)
    r=P({'op':'medidas','id':str(E("DB.j.find(j=>j.cli[0]=='G').id"))}); ok(r['ok'] and J('G','medido'),'medidas',r); r=P({'op':'urgente','id':c,'dia':''}); ok(J('C','urgente'),'urgente',r); r=P({'op':'dia','id':'999','dia':d(9)}); ok(not r['ok'],'obra que não existe',r)
    ok(not g.erros,'sem erro no app',g.erros); print('ERROS:',er); b.close()
