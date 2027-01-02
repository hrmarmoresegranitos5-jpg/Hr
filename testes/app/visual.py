# Visual "pedra polida": contraste, largura, menu de cinco lugares e avisos, no claro e no escuro (nomes inventados). Servidor: python3 -m http.server 8765 na raiz.
import sys,os,io; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cronograma_base import *
from PIL import Image
er=0
def ok(c,m,x=''):
    global er
    if not c: er+=1
    print('ok  ' if c else 'ERRO',m,'' if c else str(x)[:700])
# contraste do texto contra o pior fundo possível: a parte mais clara (escuro) ou mais escura (claro) da pedra com o véu, mais as camadas até o texto
CONTR="""([i,base])=>{const P=s=>{const m=s.match(/[\\d.]+/g).map(Number);return [m[0],m[1],m[2],m[3]===undefined?1:m[3]]},L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},sob=(a,b)=>[0,1,2].map(k=>a[k]*a[3]+b[k]*(1-a[3]));
const r=[];document.querySelectorAll('#pg'+i+' *').forEach(e=>{if(e.closest('svg,[data-cru]')||!e.offsetWidth||![...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim()))return;const s=getComputedStyle(e);if(+s.opacity<.9||s.visibility=='hidden')return;let pilha=[],p=e,foto=false;while(p&&p.id!='sApp'){const q=getComputedStyle(p);if(/url\\(/.test(q.backgroundImage)){foto=true;break}pilha.push(P(q.backgroundColor));p=p.parentElement}if(foto)return;let f=base;pilha.reverse().forEach(c=>{if(c[3])f=sob(c,f)});const t=sob(P(s.color),f),a=L(t),b=L(f),c=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(c<4.5)r.push(c.toFixed(1)+' '+e.textContent.trim().slice(0,24)+' <'+(e.className||e.tagName)+'>')});return [...new Set(r)]}"""
with sync_playwright() as p:
    for w,h,esq in ((360,740,'dark'),(390,844,'light'),(1366,768,'dark'),(1366,768,'light')):
        b,g=abre(p,w,h); g.emulate_media(color_scheme=esq); E=g.evaluate; E(SEED); E("DB.sv()"); ruim=[]; larg=[]
        # o pior ponto da pedra de verdade, tirado de uma tela vazia
        E("openApp(20)"); g.wait_for_timeout(3500); E("()=>{document.querySelectorAll('#fabPlus,#toast,#ab-toast').forEach(x=>x.style.setProperty('visibility','hidden','important'))}"); I=Image.open(io.BytesIO(g.screenshot())).convert('RGB').crop((260 if w>900 else 0,215,w,h-110)); px=sorted(I.getdata(),key=sum); base=list(px[int(len(px)*(.998 if esq=='dark' else .002))]); print('   fundo pior:',base); E("()=>{document.querySelectorAll('#fabPlus,#toast,#ab-toast').forEach(x=>x.style.removeProperty('visibility'))}")
        for i in (12,0,1,2,8,10,3,13,4,30,40,11,77):
            E("i=>openApp(i)",i); g.wait_for_timeout(450); ruim+=[(i,x) for x in E(CONTR,[i,base])]
            if E("document.documentElement.scrollWidth>innerWidth+1"): larg.append(i)
        ok(not ruim,f'{w} {esq}: texto legível em todas as telas',ruim); ok(not larg,f'{w} {esq}: nada passa da largura',larg)
        v=E("[...document.querySelectorAll('#nav .mn-ni')].filter(x=>x.offsetWidth).map(x=>x.dataset.mn)")
        if w<900:
            ok(v==['inicio','vendas','producao','dinheiro','mais'],f'{w}: cinco lugares no menu',v); E("openApp(11)"); g.wait_for_timeout(600); ok(E("document.querySelector('#nav .mn-ni[data-mn=mais]').classList.contains('on')&&document.querySelector('.hr-marca').offsetWidth>40"),f'{w}: Helena acende o Mais')
            g.click('#nav .mn-ni[data-mn=mais]'); g.wait_for_timeout(300); t=g.inner_text('#mnSheet'); ok('Helena' in t and 'Equipe' in t,f'{w}: Helena e Equipe dentro do Mais',t[:200]); g.screenshot(path=f'/tmp/t/vis_mais_{esq}.png'); g.click('#mnSheet .mn-it:has-text("Ponto, pagamentos")'); g.wait_for_timeout(300); ok('RH' in g.inner_text('#mnSheet'),f'{w}: Equipe abre a lista dela'); E("document.getElementById('mnSheet').remove()")
        else: ok(len(v)==7,f'{w}: no computador, os sete na lateral',v)
        E("toast('Salvo')"); g.wait_for_timeout(350); r=E("(e=>{const b=e.getBoundingClientRect();return [b.top,b.bottom]})(document.getElementById('toast'))"); ok(0<=r[0]<40 and r[1]<90,f'{w}: aviso em cima, longe dos botões',r); ok(not g.erros,f'{w}: sem erro',g.erros); b.close()
print('ERROS:',er); sys.exit(1 if er else 0)
