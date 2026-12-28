// v647: taxas embutidas no 50% + boleto (mesma conta do app)
import {T} from './sim.mjs';
let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':JSON.stringify(x)); }, soma=p=>Math.abs(p.entrada+p.resto-p.total)<0.005;
let p=T.bolPlanoOrc({valor:6901.95,bol:{n:5,ent:3473.03,tot:6946.06}}); ok(p.total===6946.06&&p.entrada===3473.03&&p.resto===3473.03&&p.n===5,'plano do app não soma a taxa de novo',p);
p=T.bolPlanoOrc({valor:6901.95,bol:{n:5,tx:44.11}}); ok(p.total===6946.06&&p.n===5&&soma(p),'app mandou só a taxa',p);
p=T.bolPlanoOrc({valor:6901.95}); ok(p.n===4&&p.total===6944.07&&soma(p),'sem plano: 4 boletos, taxa 42,12',p); console.log(T.bolPlanoTxt(p));
for(const v of [350,900,1999.99,5000,20000]){ p=T.bolPlanoOrc({valor:v}); ok(soma(p)&&p.total>v&&p.total<v*1.02&&p.n>=1,'fecha a conta '+v,p); } ok(T.bolPlanoOrc({}).total===0,'sem valor');
console.log('ERROS:',e); process.exit(e?1:0);
