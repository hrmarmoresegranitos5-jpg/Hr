// v659: "à vista" no PDF só quando o dono falou (nomes inventados)
import {T,KV,env,sent} from './sim.mjs'; let e=0; const ok=(c,m,x='')=>{ if(!c)e++; console.log(c?'ok  ':'ERRO',m,c?'':'\n   '+x); }; const keep=setInterval(()=>{},1e3), dono='5574991484460';
const caso=async(bruto,hist=[],x={})=>{ KV.clear(); sent.length=0; KV.set('ag:hist',JSON.stringify(hist)); const en=Object.assign(Object.create(env),{_ctx:{bruto,de:dono,textos:[],paraDono:[],tx:[],crm:[]}}); await T.registrarPedidoOrc(en,dono,{cliente:'Lia Teste',ambiente:'Peitoril',pedra:'Preto São Gabriel',pecas:[{comp_cm:178,larg_cm:14.5,qtd:1}],acabamento:'2_lados',prazo_dias:2,pagamento:'vista',...x});
  const p=[...KV].filter(([k])=>/^ped:/.test(k)).map(([,v])=>JSON.parse(v))[0]; return {mv:!!p.mostrar_vista,t:sent.map(s=>s.txt).join('\n')}; };
const u=c=>({role:'user',content:c}), a=c=>({role:'assistant',content:c});
let r=await caso('é pra Lia, 2 dias'); ok(!r.mv&&!/Pagamento:\* À vista/.test(r.t),'a IA supôs "vista", ele não falou: não marca',JSON.stringify(r)); console.log(r.t.split('\n').find(l=>/Pagamento/.test(l)));
r=await caso('é pra Lia, 2 dias, à vista'); ok(r.mv&&/À vista \(o PDF mostra/.test(r.t),'falou agora',r.t);
r=await caso('2 dias',[u('178x14,5 peitoril preto são gabriel pra Lia à vista'),a('Qual o prazo?')]); ok(r.mv,'falou na mensagem anterior');
r=await caso('2 dias',[u('178x14,5 peitoril preto são gabriel'),a('*À vista: R$ 240,00*\nParcelado: R$ 276,00')]); ok(!r.mv,'"à vista" escrito pela Helena não conta');
r=await caso('agora pra Bia, 3 dias',[u('peitoril da Lia à vista'),a('OK\n[registrado: orçamento {"cliente":"Lia"}]')]); ok(!r.mv,'"à vista" do cliente anterior não passa para o próximo');
r=await caso('2 dias, não mostra o à vista'); ok(!r.mv,'"não mostra o à vista"'); r=await caso('2 dias à vista',[],{pagamento:'parcelado'}); ok(!r.mv,'parcelado prevalece');
console.log('ERROS:',e); clearInterval(keep); process.exit(e?1:0);
