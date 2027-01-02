# Robô: toca em todos os botões (telas, menu, janelas, configurações; 2 níveis) com dados de exemplo e a senha do dono já aceita.
# Acusa: erro, botão mudo, "undefined/NaN" na tela e sobra de largura. Uso: robo.py [largura] [entradas]  (4,30,m:mais:3,c:5,fab,lista)
import sys,json,os; PORTA=os.environ.get('PORTA','8765'); sys.dont_write_bytecode=True
from cronograma_base import *
W=int(sys.argv[1]) if len(sys.argv)>1 else 390; H=844 if W<600 else 768; QUAIS=sys.argv[2] if len(sys.argv)>2 else '12,0,1,2,8,10,3,13,4,30,40,11,77'
DADOS="""()=>{localStorage.setItem('hr_funcionarios',JSON.stringify({f1:{id:'f1',nome:'Ana Equipe',cargo:'Polidor',salario:1800,jornadaDiaria:8,ativo:true,telefone:'74999990000',pix:'x',admissao:'2025-01-10'},f2:{id:'f2',nome:'Beto Equipe',cargo:'Instalador',salario:2000,jornadaDiaria:8,ativo:true}}));
const r={};for(let d=1;d<12;d++)r['r'+d]={id:'r'+d,funcionarioId:'f1',data:addD(td(),-d),entrada:'07:00',saida:'17:00',saidaAlmoco:'12:00',voltaAlmoco:'13:20',horas:8.67,extra:.67,tipoExtra:'normal',tipo:'normal'};localStorage.setItem('hr_registros',JSON.stringify(r));
localStorage.setItem('hr_pagamentos',JSON.stringify({p1:{id:'p1',funcionarioId:'f1',data:addD(td(),-3),valor:100,tipo:'vale',forma:'pix'}}));
localStorage.setItem('hr_clientes',JSON.stringify([{id:1,nome:'Ana Teste',tel:'74999990000',cidade:'Pilão Arcado'}]));
CFG.caixaInicio={data:addD(td(),-5),base:0,banco:8000,dinheiro:0,em:1};
DB.q.forEach((q,i)=>{Object.assign(q,{mat:['Preto São Gabriel','Branco Siena'][i%2],parc:q.vista*1.1,ent:q.vista/2,pds:[{desc:'Bancada',w:200,h:60,q:1}],sfPcs:[],acN:[],m2:1.2,orcNum:'ORC-00'+i,prazo:10})});
DB.t=[{id:1,type:'in',value:900,date:td(),desc:'Entrada — Beto Exemplo'},{id:2,type:'out',value:320,date:td(),desc:'Combustível',cat:'combustivel'}];
DB.b=[{id:9,tipo:'pagar',cli:'Chapas Exemplo',cat:'material',valor:700,venc:addD(td(),3),status:'pendente'},{id:10,tipo:'receber',cli:'Ana Teste',valor:300,venc:addD(td(),-3),status:'pendente'}];
DB.n=[{id:5,cliente:'Carla Modelo',texto:'Pia 1,20 x 0,60',tipo:'medida'}];DB.v=[{id:6,cli:'Davi Amostra',tel:'74999990000',date:td(),hora:'10:00',status:'agendada'}];DB.sv()}"""
SEL="button,[onclick],[role=button],summary,.fin-tab,.ctr-tab,.hc-row,.hc-chip,.fb,.ct,.cfgtab"
KEY=r"""const chv=e=>{const t=(e.innerText||e.getAttribute('aria-label')||e.title||'').replace(/\s+/g,' ').trim().slice(0,40);return (t.replace(/\d+/g,'#')||'?')+'|'+(e.getAttribute('onclick')||e.className||'').toString().replace(/\d+/g,'#').slice(0,60)};"""
# raiz: a janela de cima ou a tela aberta
RAIZ=r"""()=>{document.querySelectorAll('#ag2Pop').forEach(e=>e.remove());document.querySelectorAll('[data-rj]').forEach(e=>e.removeAttribute('data-rj'));let f=[...document.querySelectorAll('body *')].filter(e=>{if(e.closest('#nav,#hdr,#toast,#ab-toast,#fabPlus'))return 0;const c=getComputedStyle(e);return c.position=='fixed'&&c.display!='none'&&c.visibility!='hidden'&&e.offsetWidth>innerWidth*.25&&e.offsetHeight>100&&+c.opacity>.1&&e.id!='sApp'&&!e.contains(document.getElementById('pages'))&&e.querySelector('button,[onclick],input')}).pop(),j=!!f;f=f||document.querySelector('.pg.on');if(!f)return null;f.querySelectorAll('details').forEach(d=>d.open=true);f.setAttribute('data-rj','1');return [j,f.id+'.'+String(f.className).slice(0,30)+'|'+(f.innerText||'').replace(/[\d/,.:]+/g,'#').replace(/\s+/g,' ').slice(0,70)]}"""
LISTA="()=>{"+KEY+"const p=document.querySelector('[data-rj]'),o=[],q={};if(!p)return o;p.querySelectorAll('"+SEL+"').forEach(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(r.width<4||r.height<4||c.visibility=='hidden'||e.disabled)return;if(e.parentElement.closest('button'))return;const k=chv(e);if(q[k])return;q[k]=1;o.push(k)});return o}"
TOCA="([k])=>{"+KEY+r"""const p=document.querySelector('[data-rj]');const e=p&&[...p.querySelectorAll('"""+SEL+r"""')].find(e=>e.offsetWidth&&chv(e)===k);if(!e)return 'sumiu';
if(!window.__mo){__mo=new MutationObserver(l=>{for(const m of l){const x=m.target.nodeType==3?m.target.parentElement:m.target;if(!x||x===window.__eu||(x.closest&&x.closest('#nav,.hr-aj')))continue;__mut++}});__mo.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});const op=window.open;window.open=function(){__api++;return null};const f=window.fetch;window.fetch=function(){__api++;return f.apply(this,arguments)};HTMLAnchorElement.prototype.click=function(){__api++};const ic=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){__api++;if(this.type!='file')HTMLElement.prototype.click.call(this)};window.print=()=>{__api++};const st=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(){__api++;return st.apply(this,arguments)};const sf=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(){if(/INPUT|TEXTAREA/.test(this.tagName))__api++;return sf.apply(this,arguments)};try{navigator.clipboard.writeText=async()=>{__api++}}catch(x){}}
window.__eu=e;window.__mut=0;window.__api=0;e.click();return 'ok'}"""
RUIM=r"""()=>{const o=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||/SCRIPT|STYLE|OPTION|TEXTAREA/.test(p.tagName)||!p.offsetWidth)continue;if(/\bundefined\b|\bNaN\b|\[object|\bnull\b|Invalid Date/.test(n.data))o.push(n.data.trim().slice(0,80))}return [[...new Set(o)].slice(0,4),document.documentElement.scrollWidth-innerWidth]}"""
ABRE="""e=>{try{_adOn=true;_applyMode()}catch(x){};if(e==='fab')return document.querySelector('#fabPlus').click();if(e[0]==='m'){const [,a,i]=e.split(':');const A=hrMenuAreas().find(x=>x.k===a);return A.itens.filter(x=>!x[4]||x[4]())[+i][3]()}if(e[0]==='c'){openApp(6);setTimeout(()=>document.querySelectorAll('.cfgtab')[+e.slice(2)].click(),350);return}openApp(+e)}"""
er={'erro':[],'rede':[],'vazio':[],'mudo':[],'texto':[],'largura':[]}; tot=0; vistos=set()
with sync_playwright() as p:
    b,g=abre(p,W,H); E=g.evaluate; E(SEED); E(DADOS); BOT=os.environ.get('HELENA','')
    if BOT: E("u=>localStorage.setItem('hr_bot_cfg',JSON.stringify({url:u,key:'chave-de-teste-123456789'}))",BOT)
    REDE=[]
    def resp(r):
        if '/bot/' in r.url and r.request.method!='OPTIONS':
            try: t=r.text()[:160] if 'json' in (r.headers.get('content-type') or '') else ''
            except Exception: t=''
            if r.status>=400 or '"ok":false' in t: REDE.append([r.request.method,r.url.split('/bot/')[1][:60],r.status,t])
    g.on('response',resp); g.wait_for_timeout(300); EST=E("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
    if QUAIS=='lista':
        E("()=>{_adOn=true;_applyMode();openApp(6)}"); g.wait_for_timeout(500)
        print(','.join(E("()=>hrMenuAreas().flatMap(a=>(a.itens||[]).filter(x=>!x[4]||x[4]()).map((x,i)=>'m:'+a.k+':'+i))")+['c:%d'%i for i in E("[...document.querySelectorAll('.cfgtab')].map((x,i)=>i)")])); print(E("[...document.querySelectorAll('.cfgtab')].map(x=>x.innerText+' '+(x.getAttribute('onclick')||JSON.stringify(x.dataset)))")); b.close(); sys.exit()
    g.add_init_script("(()=>{const e="+json.dumps(EST)+";if(location.protocol.startsWith('http')&&window===top){localStorage.clear();for(const k in e)localStorage.setItem(k,e[k]);sessionStorage.setItem('hr_intro','1')}})()")
    def volta(n):
        g.goto('http://127.0.0.1:'+PORTA+'/index.html',wait_until='domcontentloaded'); g.wait_for_timeout(700); E(ABRE,n); g.wait_for_timeout(600); g.erros.clear(); return E(RAIZ)
    VAZ="()=>{const p=document.querySelector('[data-rj]');return p?[...p.querySelectorAll('button')].filter(e=>e.offsetWidth>8&&getComputedStyle(e).visibility!='hidden'&&!e.innerText.trim()&&!e.querySelector('svg,img,canvas,i')&&getComputedStyle(e).backgroundImage=='none'&&!e.className.match(/sw|chave|tog/)).map(e=>(e.id||e.className)+' '+(e.getAttribute('onclick')||'').slice(0,50)).slice(0,5):[]}"
    def vazio(n,c):
        v=E(VAZ)
        if v: er['vazio'].append([n,c,v])
    def mede(n,c):
        global tot; tot+=1; g.wait_for_timeout(300); m=E("[window.__mut||0,window.__api||0]"); t,s=E(RUIM)
        if g.erros: er['erro'].append([n,c,g.erros[0]])
        if REDE: er['rede'].append([n,c]+REDE[:3]); REDE.clear()
        if m==[0,0]: er['mudo'].append([n,c])
        if t: er['texto'].append([n,c,t])
        if s>1: er['largura'].append([n,c,s])
    for n in QUAIS.split(','):
        try: r=volta(n)
        except Exception as x: er['erro'].append([n,'ABRIR',str(x)[:200]]); continue
        if not r: er['mudo'].append([n,'não abriu']); continue
        t,_=E(RUIM); 
        if t: er['texto'].append([n,'ao abrir',t])
        vistos.add(r[1]); vazio(n,'ao abrir'); L=E(LISTA)
        if not L: er['mudo'].append([n,'sem botão nenhum',r[1]])
        for k in L[:80]:
            try:
                if E(TOCA,[k])!='ok':
                    volta(n)
                    if E(TOCA,[k])!='ok': continue
                mede(n,k); r2=None if g.erros else E(RAIZ)
                if r2 and r2[0] and r2[1] not in vistos:
                    vistos.add(r2[1]); g.wait_for_timeout(300); E(RAIZ); vazio(n,k)
                    for k2 in E(LISTA)[:60]:
                        try:
                            volta(n); E(TOCA,[k]); g.wait_for_timeout(650); E(RAIZ)
                            if E(TOCA,[k2])=='ok': mede(n,k.split('|')[0]+' > '+k2)
                        except Exception as x: er['erro'].append([n,k+' > '+k2,'FALHOU '+str(x)[:160]])
                r3=E(RAIZ) if not g.erros else None
                if not (r3 and r3[1].split('|')[0]==r[1].split('|')[0] and r3[0]==r[0]) or (r2 and r2[0] and not r[0]): volta(n) # só recarrega se abriu janela ou mudou de tela
            except Exception as x:
                er['erro'].append([n,k,'FALHOU '+str(x)[:160]])
                try: volta(n)
                except Exception: pass
    b.close()
for k,v in er.items():
    print('##',k,len(v))
    for x in v: print('  ',json.dumps(x,ensure_ascii=False)[:330])
print('botões:',tot,'ERROS:',len(er['erro'])+len(er['texto']))
