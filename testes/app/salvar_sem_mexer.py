# Padrão HR Loja, regra 1: abrir e salvar sem mexer não muda nada. Cadastros completos e antigos (faltando campos).
import sys,json; sys.dont_write_bytecode=True
from cronograma_base import *
er=0
T=[ # nome, onde está o registro, abrir, salvar
 ('Lançamento','DB.t.find(x=>x.id==%s)','openEditTr(%s)','saveTrEdit()',[1,2,3]),
 ('Serviço da agenda','DB.j.find(x=>x.id==%s)','openJobModal(%s)','saveJob()',[21,22]),
 ('Boleto','DB.b.find(x=>x.id==%s)','editBoleto(%s)','saveBoleto()',[31,32,33]),
 ('Visita','DB.v.find(x=>x.id==%s)',"openVisitaMd(%s)",'saveVisita()',[41,42]),
 ('Anotação','DB.n.find(x=>x.id==%s)','notasAbrir(%s)','notasSalvar()',[51,52]),
 ('Cliente','CLDB.get().find(x=>x.id==%s)','cliAbrirEditar(%s)','cliSalvarForm()',[61,62]),
 ('Funcionário','HR_FUNC.getFuncionarios()[%s]','HR_FUNC.abrirFormFuncionario(%s)','HR_FUNC._salvarFuncionario()',["'f1'","'f2'"]),
 ('Pagamento','HR_FUNC.getPagamentos()[%s]','HR_FUNC.abrirEditarPagamento(%s)',"HR_FUNC._salvarEdicaoPagamento(%s)",["'p1'","'p2'"]),
]
D="""()=>{const h=td();DB.q=[];DB.t=[{id:1,type:'in',value:900.5,date:h,desc:'Entrada — Beto Exemplo',jobId:21},{id:2,type:'out',value:320,date:h,desc:'Combustível',cat:'combustivel',origem:'whatsapp',waId:'w1'},{id:3,type:'out',value:15,date:addD(h,-400),desc:'Antigo sem categoria'}];
DB.j=[{id:21,cli:'Beto Exemplo',desc:'Bancada',start:addD(h,-2),end:addD(h,3),value:2400.9,pago:900.5,stage:'pronto',obs:'Ligar antes',medido:true,instala:true,promessa:addD(h,3)},{id:22,cli:'Iara Antiga',desc:'Pia',start:addD(h,-90),end:addD(h,-80),value:900,done:true}];
DB.b=[{id:31,tipo:'pagar',cat:'material',cli:'Chapas Exemplo',desc:'Chapas',valor:700.35,venc:addD(h,3),status:'pendente',parc:'1/3',grupo:'g1',codigo:'23790'},{id:32,tipo:'receber',cli:'Ana Teste',valor:300,venc:addD(h,-3),status:'pendente',tel:'74999990000'},{id:33,tipo:'pagar',cli:'Luz',valor:80,venc:addD(h,-30),status:'pago',dtPag:addD(h,-30)}];
DB.v=[{id:41,cli:'Davi Amostra',tel:'74999990000',end:'Rua A, 10',date:h,hora:'10:00',obs:'Levar trena',status:'agendada',jobId:21,auto:true},{id:42,cli:'Gina',date:addD(h,-9),status:'feita'}];
DB.n=[{id:51,cliente:'Carla',texto:'Pia 1,20 x 0,60',tipo:'medida',origem:'whatsapp',waId:'n1'},{id:52,cliente:'',texto:'Recado',tipo:'geral'}];
localStorage.setItem('hr_clientes',JSON.stringify([{id:61,nome:'Ana Teste',tel:'(74) 99999-0000',cidade:'Pilão Arcado',end:'Rua B',obs:'Boa pagadora',cpf:'',em:'2026-01-02',origem:'whatsapp',desconto:5},{id:62,nome:'Zé Antigo',em:'2024-01-01'}]));
localStorage.setItem('hr_funcionarios',JSON.stringify({f1:{id:'f1',nome:'Ana Equipe',cargo:'Polidor',salario:1800.55,tipoSalario:'mensal',jornadaDiaria:8,ativo:true,telefone:'74999990000',pix:'chave',banco:'BB',admissao:'2025-01-10',nascimento:'1990-02-03',feriasInicio:'2026-07-01',feriasFim:'2026-07-20',foto:'data:x',extraCampo:7},f2:{id:'f2',nome:'Beto Equipe',salario:1500,ativo:true}}));
localStorage.setItem('hr_pagamentos',JSON.stringify({p1:{id:'p1',funcionarioId:'f1',data:addD(h,-3),valor:100.5,tipo:'vale',forma:'pix',obs:'x',descontarDecendio:2,descontarMes:h.slice(0,7),descontoQuitado:false},p2:{id:'p2',funcionarioId:'f2',data:addD(h,-40),valor:500,tipo:'decendio'}}));DB._base=null;DB.sv()}"""
with sync_playwright() as p:
    b,g=abre(p,390,844); E=g.evaluate
    E("()=>{window.hrPergunta=async()=>true}")
    for nome,ler,abrir,salvar,ids in T:
        for i in ids:
            E(D); g.wait_for_timeout(350)
            R=lambda: json.loads(E("()=>JSON.stringify([%s,DB.t.length,DB.j.length,DB.b.length,DB.v.length,DB.n.length,DB.t.reduce((s,x)=>s+(x.type=='in'?1:-1)*x.value,0),DB.j.reduce((s,x)=>s+(x.pago||0),0)])"%(ler%i)))
            try:
                a=R(); E("()=>{%s}"%(abrir%i)); g.wait_for_timeout(500); E("async()=>{await (%s)}"%(salvar%i if '%s' in salvar else salvar)); g.wait_for_timeout(700); d=R()
            except Exception as x: er+=1; print('RUIM',nome,i,str(x)[:230].replace('\n',' ')); continue
            x,y=a[0],d[0]; vz=lambda v: v in (None,'',False,0,[],{})
            dif={k:(x.get(k),y.get(k)) for k in set(x)|set(y) if x.get(k)!=y.get(k) and not(vz(x.get(k)) and vz(y.get(k))) and k not in('_up','em','atualizadoEm','editadoEm','atualizado') and not (k in ('stage','fpag','cat','forma') and vz(x.get(k))) and not (k=='status' and y.get(k)=='vencido')} if x and y else 'sumiu'
            if dif or a[1:]!=d[1:]: er+=1; print('RUIM',nome,i,json.dumps(dif,ensure_ascii=False)[:400],a[1:] if a[1:]!=d[1:] else '',d[1:] if a[1:]!=d[1:] else '')
            else: print('ok  ',nome,i)
            E("()=>{try{closeAll()}catch(e){};document.querySelectorAll('.mov.on').forEach(e=>e.classList.remove('on'))}")
    if g.erros: print('erros de tela',g.erros[:4])
    b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
