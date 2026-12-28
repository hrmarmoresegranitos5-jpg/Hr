// App: mudar o dia de uma obra não empurra as outras (nomes inventados)
import fs from 'fs'; import vm from 'vm';
const src=fs.readFileSync(process.argv[2]||new URL('../../app-agenda-auto.js',import.meta.url),'utf8');
const el=()=>new Proxy({style:{},classList:{add(){},remove(){}}},{get:(t,k)=>k in t?t[k]:(()=>el()),set:(t,k,v)=>(t[k]=v,true)});
const c={console,setTimeout:()=>0,setInterval:()=>0,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},document:{getElementById:()=>null,createElement:el,addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],body:el(),head:el(),readyState:'complete'},navigator:{},addEventListener(){},toast(){},DB:{j:[],q:[],sv(){}}};
c.window=c; c.td=()=>'2027-01-04'; c.addD=(i,n)=>new Date(Date.parse(i+'T12:00:00Z')+n*864e5).toISOString().slice(0,10); vm.createContext(c); vm.runInContext(src,c);
const J=()=>[{id:1,cli:'Ana',start:'2027-01-05',end:'2027-01-08',instala:true},{id:2,cli:'Beto',start:'2027-01-08',end:'2027-01-13',instala:true},{id:3,cli:'Carla',start:'2027-01-13',end:'2027-01-18',instala:true}];
let e=0; const ok=(b,m,x='')=>{if(!b)e++;console.log(b?'ok  ':'ERRO',m,b?'':x);}, atras=()=>c.hrPlanoFila().filter(m=>m.tipo==='atrasar').map(m=>m.job.cli+' '+m.para.e).join();
c.DB.j=J(); const antes=atras(), a=c.DB.j[0]; ok(!antes,'fila normal: ninguém atrasa',antes);
a.end='2027-01-29'; ok(/Beto/.test(atras()),'do jeito antigo empurrava o Beto');
c.DB.j=J(); c.hrMudarDiaObra(c.DB.j[0],'2027-01-29'); ok(!atras(),'não começou: ninguém é empurrado',atras()); ok(c.DB.j[0].end==='2027-01-29'&&c.DB.j[0].start>'2027-01-20','início e fim andam juntos',JSON.stringify(c.DB.j[0]));
c.DB.j=J(); c.DB.j[0].start='2027-01-04'; c.hrMudarDiaObra(c.DB.j[0],'2027-01-29'); ok(!atras(),'já começou: a oficina é liberada',atras());
c.DB.j=J(); ok(!c.hrMudarDiaObra(c.DB.j[0],'x')&&c.DB.j[0].end==='2027-01-08','data inválida não muda nada');
// ordem de fechamento (o número da obra é o momento do fechamento)
const id=d=>Date.parse(d+'T12:00:00Z'), F=()=>[{id:id('2026-12-01'),qId:'a',cli:'Ana',start:'2027-01-13',end:'2027-01-18',instala:true},{id:id('2026-12-10'),qId:'b',cli:'Beto',start:'2027-01-04',end:'2027-01-07',instala:true}];
c.DB.j=F(); let m=c.hrPlanoFila('fechamento'); const pr=n=>m.find(x=>x.job.cli===n)?.para.s; ok(pr('Beto')===undefined||pr('Ana')<=pr('Beto'),'quem fechou antes não fica atrás',JSON.stringify(m.map(x=>[x.job.cli,x.para])));
c.DB.j=F(); c.DB.j[1].start='2027-01-05'; c.DB.j[1].end='2027-01-08'; m=c.hrPlanoFila('fechamento'); ok(pr('Ana')==='2027-01-04'&&pr('Beto')>'2027-01-04','ordem de fechamento põe a Ana na frente',JSON.stringify(m.map(x=>[x.job.cli,x.para])));
c.DB.j=F(); Object.assign(c.DB.j[0],{matChega:'2027-01-06',start:'2027-01-06',end:'2027-01-11'}); Object.assign(c.DB.j[1],{start:'2027-01-11',end:'2027-01-20'}); m=c.hrPlanoFila('fechamento'); ok(!m.some(x=>x.job.cli==='Ana'&&x.tipo==='atrasar'),'quem espera a pedra não perde a vez para obra longa',JSON.stringify(m.map(x=>[x.job.cli,x.para])));
c.DB.j=F(); Object.assign(c.DB.j[0],{matChega:'2027-01-15',start:'2027-01-15',end:'2027-01-20'}); Object.assign(c.DB.j[1],{start:'2027-01-20',end:'2027-01-25'}); m=c.hrPlanoFila('fechamento'); ok(pr('Beto')==='2027-01-04','se dá tempo, a oficina não fica parada',JSON.stringify(m.map(x=>[x.job.cli,x.para])));
c._jobForaFila=j=>j.rap; c.DB.j=J(); c.DB.j.push({id:9,cli:'Soleira',rap:1,start:'2027-01-04',end:'2027-01-20'}); ok(!atras(),'peça rápida não empurra a fila',atras());
c.DB.j=J(); c.hrMudarDiaObra(c.DB.j[2],'2027-01-11'); ok(c.DB.j[2].end==='2027-01-11'&&c.DB.j[2].start==='2027-01-06','mais cedo: início e fim andam juntos',JSON.stringify(c.DB.j[2]));
console.log('ERROS:',e); process.exit(e?1:0);
