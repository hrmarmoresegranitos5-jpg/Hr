import sys,json
from playwright.sync_api import sync_playwright
SEED=r"""()=>{const t=td(),A=(n)=>addD(t,n);
const ms=n=>new Date(A(n)+'T12:00:00').getTime();
DB.q=[];DB.t=[];DB.j=[
{id:ms(-20),cli:'Ana Teste',desc:'Cozinha em L · Preto São Gabriel',start:A(-6),end:A(1),value:6800,pago:3400,instala:true,stage:'producao',qId:'q1',medido:true,promessa:A(1)},
{id:ms(-18),cli:'Beto Exemplo',desc:'Bancada e frontão · Branco Siena',start:A(-9),end:A(-2),value:2400,pago:1200,instala:true,stage:'pronto',qId:'q2',medido:true},
{id:ms(-15),cli:'Carla Modelo',desc:'Banheiro · Verde Ubatuba',start:A(1),end:A(8),value:1900,pago:950,instala:true,stage:'producao',qId:'q3',matChega:A(3)},
{id:ms(-8),cli:'Davi Amostra',desc:'Ilha gourmet · Preto Absoluto',start:A(9),end:A(18),value:9200,pago:4600,instala:true,stage:'producao',qId:'q4'},
{id:ms(-12),cli:'Elisa Ensaio',desc:'Cozinha · Cinza Andorinha',start:A(18),end:A(25),value:5100,pago:2550,instala:true,stage:'producao',qId:'q5',promessa:A(20)},
{id:ms(-3),cli:'Fábio Prova',desc:'Lavatório · Travertino',start:A(25),end:A(29),value:1400,pago:700,instala:false,stage:'producao',qId:'q6'},
{id:ms(-2),cli:'Gina Rascunho',desc:'Soleiras (4)',start:A(0),end:A(3),value:480,pago:480,instala:false,stage:'producao',qId:'q7'},
{id:ms(-60),cli:'Hugo Antigo',desc:'Pia',start:A(-40),end:A(-30),value:900,pago:900,instala:true,stage:'instalado',done:true,doneAt:A(-31)},
{id:ms(-50),cli:'Iara Antiga',desc:'Bancada',start:A(-30),end:A(-22),value:900,pago:900,instala:true,stage:'instalado',done:true,doneAt:A(-19)}];
DB.q=DB.j.map((j,i)=>({id:j.qId||('x'+i),cli:j.cli,status:'aceito',tipo:'Cozinha',date:A(-20),cidade:'Pilão Arcado',tel:'74999990000',vista:j.value}));
DB.q.push({id:'q9',cli:'Júlia Nova',status:'pendente',tipo:'Cozinha',date:A(-1),prazoDias:10,vista:4000});}"""
def abre(p,w,h,tema='dark'):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1,color_scheme=tema,service_workers='block',has_touch=w<600,is_mobile=w<600)
    c.route('**/*',lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    g=c.new_page(); g.erros=[]; g.on('pageerror',lambda e:g.erros.append(str(e)[:200])); g.on('dialog',lambda d:d.dismiss())
    g.goto('http://127.0.0.1:8765/index.html',wait_until='domcontentloaded'); g.wait_for_timeout(3500)
    return b,g
