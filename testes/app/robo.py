# Robô: toca em todos os botões de cada tela (com dados de exemplo) e acusa erro, botão mudo, "undefined/NaN" e sobra de largura. Uso: robo.py [largura] [telas 4,30]
import sys,json; sys.dont_write_bytecode=True
from cronograma_base import *
W=int(sys.argv[1]) if len(sys.argv)>1 else 390; H=844 if W<600 else 768; PGS=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [12,0,1,2,8,10,3,13,4,30,40,11,77]
DADOS="""()=>{localStorage.setItem('hr_funcionarios',JSON.stringify({f1:{id:'f1',nome:'Ana Equipe',cargo:'Polidor',salario:1800,jornadaDiaria:8,ativo:true,telefone:'74999990000',pix:'x',admissao:'2025-01-10'},f2:{id:'f2',nome:'Beto Equipe',cargo:'Instalador',salario:2000,jornadaDiaria:8,ativo:true}}));
const r={};for(let d=1;d<12;d++)r['r'+d]={id:'r'+d,funcionarioId:'f1',data:addD(td(),-d),entrada:'07:00',saida:'17:00',saidaAlmoco:'12:00',voltaAlmoco:'13:20',horas:8.67,extra:.67,tipoExtra:'normal',tipo:'normal'};localStorage.setItem('hr_registros',JSON.stringify(r));
localStorage.setItem('hr_pagamentos',JSON.stringify({p1:{id:'p1',funcionarioId:'f1',data:addD(td(),-3),valor:100,tipo:'vale',forma:'pix'}}));
localStorage.setItem('hr_clientes',JSON.stringify([{id:1,nome:'Ana Teste',tel:'74999990000',cidade:'Pilão Arcado'}]));
CFG.caixaInicio={data:addD(td(),-5),base:0,banco:8000,dinheiro:0,em:1};
DB.t=[{id:1,type:'in',value:900,date:td(),desc:'Entrada — Beto Exemplo'},{id:2,type:'out',value:320,date:td(),desc:'Combustível',cat:'combustivel'}];
DB.b=[{id:9,tipo:'pagar',cli:'Chapas Exemplo',cat:'material',valor:700,venc:addD(td(),3),status:'pendente'},{id:10,tipo:'receber',cli:'Ana Teste',valor:300,venc:addD(td(),-3),status:'pendente'}];
DB.n=[{id:5,cliente:'Carla Modelo',texto:'Pia 1,20 x 0,60',tipo:'medida'}];DB.v=[{id:6,cli:'Davi Amostra',tel:'74999990000',date:td(),hora:'10:00',status:'agendada'}];DB.sv()}"""
LISTA=r"""n=>{const p=document.getElementById('pg'+n),o=[],q={};const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>3&&r.height>3&&c.visibility!='hidden'&&c.display!='none'};
p.querySelectorAll('button,[onclick],[role=button],summary,.fin-tab,.ctr-tab,.hc-row,.hc-chip,.fb,.ct').forEach(e=>{if(!vis(e)||e.disabled)return;const a=e.parentElement.closest('button');if(a)return;const t=(e.innerText||e.getAttribute('aria-label')||e.title||'').replace(/\s+/g,' ').trim().slice(0,40),k=(t.replace(/\d+/g,'#')||'?')+'|'+(e.getAttribute('onclick')||e.className||'').toString().replace(/\d+/g,'#').slice(0,50);if(q[k])return;q[k]=1;o.push(k)});return o}"""
TOCA=r"""([n,k])=>{const p=document.getElementById('pg'+n);const e=[...p.querySelectorAll('button,[onclick],[role=button],summary,.fin-tab,.ctr-tab,.hc-row,.hc-chip,.fb,.ct')].find(e=>{if(!e.offsetWidth)return;const t=(e.innerText||e.getAttribute('aria-label')||e.title||'').replace(/\s+/g,' ').trim().slice(0,40);return (t.replace(/\d+/g,'#')||'?')+'|'+(e.getAttribute('onclick')||e.className||'').toString().replace(/\d+/g,'#').slice(0,50)===k});if(!e)return 'sumiu';
window.__mut=0;window.__api=0;if(!window.__mo){__mo=new MutationObserver(l=>{for(const m of l){const x=m.target.nodeType==3?m.target.parentElement:m.target;if(!x||x===window.__eu||(x.closest&&x.closest('#nav,.hr-aj')))continue;__mut++}});__mo.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});const op=window.open;window.open=function(){__api++;return null};const f=window.fetch;window.fetch=function(){__api++;return f.apply(this,arguments)};HTMLAnchorElement.prototype.click=function(){__api++};HTMLInputElement.prototype.click=function(){if(this.type=='file')__api++;else HTMLElement.prototype.click.call(this)};const pr=window.print;window.print=()=>{__api++};const st=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){__api++;return st.apply(this,arguments)}}
window.__eu=e;__mut=0;__api=0;e.click();return 'ok'}"""
RUIM=r"""()=>{const o=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||/SCRIPT|STYLE|OPTION|TEXTAREA/.test(p.tagName)||!p.offsetWidth)continue;if(/\bundefined\b|\bNaN\b|\[object|\bnull\b|Invalid Date/.test(n.data))o.push(n.data.trim().slice(0,80))}return [[...new Set(o)].slice(0,4),document.documentElement.scrollWidth-innerWidth]}"""
JAN=r"""()=>{const f=[...document.querySelectorAll('body *')].filter(e=>{const c=getComputedStyle(e);return c.position=='fixed'&&c.display!='none'&&c.visibility!='hidden'&&e.offsetWidth>innerWidth*.6&&e.offsetHeight>120&&+c.opacity>.1&&e.id!='sApp'&&!e.closest('#nav')&&!e.contains(document.getElementById('pages'))}).pop();document.querySelectorAll('[data-rj]').forEach(e=>e.removeAttribute('data-rj'));if(!f)return null;f.setAttribute('data-rj','1');return f.id+'.'+String(f.className).slice(0,30)+'|'+(f.innerText||'').replace(/\d+/g,'#').replace(/\s+/g,' ').slice(0,60)}"""
def em(js): return js.replace("document.getElementById('pg'+n)","document.querySelector('[data-rj]')")
LISTA2=em(LISTA); TOCA2=em(TOCA); vistos=set()
er={'erro':[],'mudo':[],'texto':[],'largura':[]}; tot=0
with sync_playwright() as p:
    b,g=abre(p,W,H); E=g.evaluate; E(SEED); E(DADOS); g.wait_for_timeout(300); EST=E("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    def volta(n):
        g.erros.clear(); g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.evaluate("e=>{localStorage.clear();for(const k in e)localStorage.setItem(k,e[k]);sessionStorage.setItem('hr_intro','1')}",EST); g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.wait_for_timeout(1100); g.evaluate("n=>openApp(n)",n); g.wait_for_timeout(450); g.erros.clear()
    for n in PGS:
        volta(n); L=E(LISTA,n); tot+=len(L)
        for k in L:
            try:
                u=E(TOCA,[n,k])
                if u!='ok': volta(n); u=E(TOCA,[n,k])
                if u!='ok': continue
                g.wait_for_timeout(450); m=g.evaluate("[window.__mut||0,window.__api||0]"); t,s=E(RUIM)
                if g.erros: er['erro'].append([n,k,g.erros[0]])
                if m==[0,0]: er['mudo'].append([n,k])
                if t: er['texto'].append([n,k,t])
                if s>1: er['largura'].append([n,k,s])
            except Exception as x: er['erro'].append([n,k,'FALHOU '+str(x)[:140]])
            j=None if g.erros else E(JAN)
            if j and j not in vistos:
                vistos.add(j); g.wait_for_timeout(500); E(JAN); L2=E(LISTA2,n); tot+=len(L2)
                for k2 in L2:
                    try:
                        volta(n); E(TOCA,[n,k]); g.wait_for_timeout(700)
                        if not E(JAN): continue
                        if E(TOCA2,[n,k2])!='ok': continue
                        g.wait_for_timeout(500); m=g.evaluate("[window.__mut||0,window.__api||0]"); t,s=E(RUIM); c=k.split('|')[0]+' > '+k2
                        if g.erros: er['erro'].append([n,c,g.erros[0]])
                        if m==[0,0]: er['mudo'].append([n,c])
                        if t: er['texto'].append([n,c,t])
                        if s>1: er['largura'].append([n,c,s])
                    except Exception as x: er['erro'].append([n,k+'>'+k2,'FALHOU '+str(x)[:140]])
                volta(n); continue
            suja=g.evaluate("n=>!document.querySelector('#pg'+n+'.on')||[...document.body.children].some(e=>{const c=getComputedStyle(e);return c.position=='fixed'&&c.display!='none'&&c.visibility!='hidden'&&e.offsetWidth>innerWidth*.8&&e.offsetHeight>innerHeight*.5&&+c.opacity>.1&&e.id!='sApp'&&!e.contains(document.getElementById('sApp'))})||document.querySelector('.hrq,.mov.on')!==null",n)
            if suja or g.erros: volta(n)
    b.close()
for k,v in er.items():
    print('##',k,len(v)); 
    for x in v: print('  ',json.dumps(x,ensure_ascii=False)[:300])
print('botões:',tot,'ERROS:',len(er['erro'])+len(er['texto']))
