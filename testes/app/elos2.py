# Boleto, equipe, Compra Programada e assistente conversando com o financeiro (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:600])
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate
    E("""()=>{window.hrPergunta=async()=>true;window.Z=()=>{try{hideCB()}catch(e){};document.querySelectorAll('#hrRecModal,#elosAsk').forEach(x=>x.remove());DB.q=[];DB.j=[];DB.t=[];DB.b=[];DB.tombstones={};DB._base=null;CFG.finOk={};CFG.caixaInicio={data:td(),base:0,em:1};hrElos.acao(['elo','x']);DB.sv()};
window.J=(i,c,v,p,s)=>({id:Date.now()-864e5+i,cli:c,desc:'Pia',value:v,pago:p,stage:s||'producao',start:td(),end:addD(td(),3)});window.DESF=()=>document.querySelector('#undoToast button').click()}""")
    # boleto do cliente
    r=E("()=>{Z();DB.j=[J(1,'Ana Teste',1000,500)];DB.b=[{id:6,tipo:'receber',cli:'Ana Teste',valor:500,venc:td(),status:'pendente'}];DB.sv();bMarcarPago(6,{silent:true});return [finAReceber().total,DB.j[0].pago,DB.t[0].jId===DB.j[0].id,DB.t.length,DB.j[0].stage]}"); ok(r==[0,1000,True,1,'producao'],'boleto pago pelo cliente abate o serviço',r)
    r=E("()=>{DB.b[0].status='pendente';_bTirarTr(6);DB.sv();return [DB.t.length,DB.j[0].pago]}"); ok(r==[0,500],'boleto reaberto volta a cobrar',r)
    r=E("()=>{Z();DB.j=[J(1,'Ana Teste',1000,0),J(2,'Ana Teste',900,0)];DB.b=[{id:6,tipo:'receber',cli:'Ana Teste',valor:500,venc:td(),status:'pendente'}];DB.sv();bMarcarPago(6,{silent:true});return DB.j.map(j=>j.pago)}"); ok(r==[0,0],'com dois serviços não chuta',r)
    # gasto do boleto
    r=E("()=>{Z();DB.b=[{id:7,tipo:'pagar',cli:'Luz Exemplo',cat:'energia',valor:90,venc:td(),status:'pendente'}];DB.sv();bMarcarPago(7,{silent:true});openEditTr(DB.t[0].id);teVal.value='95';saveTrEdit();const a=DB.b[0].valorPago;editTrId=DB.t[0].id;delTr();const c=DB.b[0].status;DESF();return [a,c,DB.b[0].status,DB.b[0].valorPago,DB.t.length]}"); ok(r==[95,'pendente','pago',95,1],'corrigir, excluir e desfazer o gasto acompanha no boleto',r)
    # equipe
    r=E("()=>{Z();const F={f1:{id:'f1',nome:'Joao Modelo',ativo:true,salario:1500}};localStorage.setItem('hr_funcionarios',JSON.stringify(F));localStorage.setItem('hr_pagamentos',JSON.stringify({p1:{id:'p1',funcionarioId:'f1',valor:200,tipo:'vale',data:td(),forma:'pix'}}));HR_FUNC.migrarPagamentosParaFinancas&&HR_FUNC.migrarPagamentosParaFinancas();if(!DB.t.length){DB.t=[{id:31,type:'out',value:200,date:td(),desc:'Vale — Joao Modelo',cat:'mao_obra',_rhPagId:'p1',origem:'rh_pagamento'}];DB.sv()}openEditTr(DB.t[0].id);return !!document.getElementById('hrEditarPag')}"); ok(r,'gasto da equipe abre a tela da equipe',r)
    r=E("async()=>{const e=document.getElementById('edpag_valor');if(!e)return 'sem tela';e.value='250';HR_FUNC._salvarEdicaoPagamento('p1');const a=[DB.t[0].value,HR_FUNC.getPagamentos().p1.valor];await HR_FUNC._excluirPagamento('p1');return a.concat(DB.t.length,Object.keys(HR_FUNC.getPagamentos()).length)}"); ok(r==[250,250,0,0],'corrigir e excluir vale nos dois lugares',r)
    # Compra Programada
    r=E("()=>{Z();const C=HRdb.compraProgramada,c=C.criarCompra({clienteNome:'Carla Modelo',valorProjeto:1000,valorParcela:100}),p=C.registrarPagamento(c.id,100,{forma:'Pix',data:td()});const a=[DB.t.length,DB.t[0]&&DB.t[0].value,DB.t[0]&&DB.t[0].desc.indexOf('Carla Modelo')>0];C.estornarPagamento(p.id,'teste');a.push(DB.t.length);const p2=C.registrarPagamento(c.id,120,{forma:'Pix',data:td()});DB.t=[];DB.sv();a.push(hrElos.achar().cp.length);hrElos.acao(['elo','cs']);a.push(DB.t.length,hrElos.achar().cp.length);return a}"); ok(r==[1,100,True,0,1,1,0],'parcela entra, estorno sai e as antigas aparecem para conferir',r)
    # pagar antes da entrega
    r=E("()=>{Z();DB.j=[J(1,'Beto Exemplo',100,0)];DB.q=[{id:9,cli:'Beto Exemplo',tipo:'Pia',mat:'X',vista:100,status:'aceito',date:td()}];DB.j[0].qId=9;DB.sv();HRRec.baixar(DB.j[0],100);DB.sv();const a=[DB.q[0].status];jobAdvance(DB.j[0].id);jobAdvance(DB.j[0].id);a.push(DB.q[0].status);return a}"); ok(r==['aceito','concluido'],'quitou antes: só conclui quando entrega',r)
    # assistente do app
    r=E("()=>{Z();DB.j=[J(1,'Davi Prova',100,100)];DB.sv();_chatExecuteAction({action:'concluir_job',acao:'concluir_job',tipo:'concluir_job',cli:'Davi'});renderAg();return [DB.j[0].done,DB.j[0].stage]}"); ok(r==[True,'entregue'],'concluir pela assistente não volta sozinho para produção',r)
    E("()=>{Z();const d=addD(td(),-10);DB.q=[{id:1,cli:'Ana Teste',status:'aceito',date:d,vista:1},{id:2,cli:'Beto Exemplo',status:'pendente',date:d,vista:1}];DB.sv()}"); r=E("()=>[_secFollowUps(td()).map(q=>q.cli)]"); ok(r==[['Beto Exemplo']],'cliente que fechou não aparece como "sem retorno"',r)
    ok(not g.erros,'sem erro no app',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
