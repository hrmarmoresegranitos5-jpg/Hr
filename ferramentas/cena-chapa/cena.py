import bpy,math,random,sys,os
from mathutils import Matrix as M,Vector as V,Euler
A=sys.argv[1:];OUT=A[0];FR=[int(x) for x in A[1].split(',')] if ',' in A[1] or A[1].isdigit() else list(range(*map(int,A[1].split(':'))));SAMP=int(A[2]);RES=int(A[3]);N=96
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data;C=S.collection
def cl(x):return max(0,min(1,x))
def ss(a,b,t):x=cl((t-a)/(b-a));return x*x*x*(x*(6*x-15)+10)
def mix(a,b,k):return a+(b-a)*k
# ---- materiais
def mat(n,**k):
  m=D.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
  for a,v in k.items():p.inputs[a.replace('_',' ')].default_value=v
  return m,p,m.node_tree
pedra,p,nt=mat('pedra',Roughness=.13,Specular_IOR_Level=.36);co=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');im=nt.nodes.new('ShaderNodeTexImage');im.image=D.images.load(os.path.abspath('chapa.png'));im.projection='BOX';im.projection_blend=.02;im.extension='REPEAT'
mp.inputs['Scale'].default_value=(1/2.7,1/1.75,1/1.75);mp.inputs['Location'].default_value=(.5,.5,.5);nt.links.new(co.outputs['Object'],mp.inputs[0]);nt.links.new(mp.outputs[0],im.inputs[0]);nt.links.new(im.outputs[0],p.inputs['Base Color'])
inox=mat('inox',Base_Color=(.78,.78,.77,1),Metallic=1,Roughness=.24)[0];ouro=mat('ouro',Base_Color=(.83,.6,.27,1),Metallic=1,Roughness=.2)[0];aco=mat('aco',Base_Color=(.62,.63,.65,1),Metallic=1,Roughness=.3)[0];seg=mat('seg',Base_Color=(.35,.3,.22,1),Metallic=1,Roughness=.5)[0];preto=mat('preto',Base_Color=(.012,.011,.01,1),Roughness=.5)[0]
agua=mat('agua',Base_Color=(.86,.93,.97,1),Roughness=.04,Transmission_Weight=.45,IOR=1.33)[0];limao=mat('limao',Base_Color=(.86,.42,.004,1),Roughness=.42)[0];louca=mat('louca',Base_Color=(.88,.86,.81,1),Roughness=.25)[0]
mad,p,nt=mat('madeira',Roughness=.42);co=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(14,14,.9);no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=3.2;no.inputs['Detail'].default_value=9;no.inputs['Distortion'].default_value=.7;cr=nt.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.32;cr.color_ramp.elements[0].color=(.05,.021,.009,1);cr.color_ramp.elements[1].position=.72;cr.color_ramp.elements[1].color=(.2,.092,.04,1)
for a,b in((co.outputs['Object'],mp.inputs[0]),(mp.outputs[0],no.inputs['Vector']),(no.outputs[0],cr.inputs[0]),(cr.outputs[0],p.inputs['Base Color'])):nt.links.new(a,b)
# ---- peças
def obj(n,me,m):o=D.objects.new(n,me);C.objects.link(o);o.data.materials.append(m);return o
def caixa(n,x0,x1,y0,y1,z0,z1,m,bev=.0015,seg_=2):
  me=D.meshes.new(n);v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)];me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);import bmesh as BM;q=BM.new();q.from_mesh(me);BM.ops.recalc_face_normals(q,faces=q.faces);q.to_mesh(me);q.free();o=obj(n,me,m)
  if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg_;b.harden_normals=False
  return o
def suave(o):
  for f in o.data.polygons:f.use_smooth=True
  return o
X0,X1,Y0,Y1,TH=-1.3,1.3,-.8,.8,.03;g=.002
BX0,BX1=-.95,.95;BY0,BY1=-.33,.27;FY0,FY1=.27,.40;SY0,SY1=-.41,-.33
inteira=caixa('inteira',X0,X1,Y0,Y1,0,TH,pedra)
def furo(o,x0,x1,y0,y1,r=.05):
  c=caixa('fz',x0,x1,y0,y1,-.1,.2,pedra,0);b=c.modifiers.new('b','BEVEL');b.width=r;b.segments=10;b.limit_method='NONE'
  # só cantos verticais
  for e in c.data.edges:
    a,b2=[c.data.vertices[i].co for i in e.vertices]
  w=c.data.attributes.new('bevel_weight_edge','FLOAT','EDGE')
  for e in c.data.edges:
    a,b2=[c.data.vertices[i].co for i in e.vertices];w.data[e.index].value=1. if abs(a.z-b2.z)>.1 else 0.
  b.limit_method='WEIGHT';c.hide_render=True;m=o.modifiers.new('f','BOOLEAN');m.object=c;m.solver='EXACT';return c,m
SX0,SX1,SYa,SYb=.02,.58,-.22,.17
k=D.curves.new('b','CURVE');k.dimensions='2D';k.fill_mode='BOTH';k.extrude=TH/2-.0012;k.bevel_depth=.0012;k.bevel_resolution=2;k.offset=-.0012
def anel(p):
  s=k.splines.new('POLY');s.points.add(len(p)-1);s.use_cyclic_u=True
  for q,(x,y) in zip(s.points,p):q.co=(x,y,0,1)
anel([(BX0+g,BY0+g),(BX1-g,BY0+g),(BX1-g,BY1-g),(BX0+g,BY1-g)]);rr=.045;anel([(cx+rr*math.cos(a),cy+rr*math.sin(a)) for cx,cy,q in((SX1-rr,SYb-rr,0),(SX0+rr,SYb-rr,1),(SX0+rr,SYa+rr,2),(SX1-rr,SYa+rr,3)) for a in[math.pi/2*(q+u/10) for u in range(11)]])
kt=D.objects.new('kt',k);C.objects.link(kt);bpy.context.view_layer.update();me=D.meshes.new_from_object(kt.evaluated_get(bpy.context.evaluated_depsgraph_get()));D.objects.remove(kt)
for v in me.vertices:v.co.z+=TH/2
me.materials.clear();banc=obj('banc',me,pedra);print('BANCADA',len(me.vertices),len(me.polygons))
miolo=caixa('miolo',SX0+.004,SX1-.004,SYa+.004,SYb-.004,0,TH,pedra,.0015)
front=caixa('front',BX0+g,BX1-g,FY0+g,FY1-g,0,TH,pedra);saia=caixa('saia',BX0+g,BX1-g,SY0+g,SY1-g,0,TH,pedra)
sob=[caixa('s1',X0,X1,FY1+g,Y1,0,TH,pedra),caixa('s2',X0,X1,Y0,SY0-g,0,TH,pedra),caixa('s3',X0,BX0-g,SY0+g,FY1-g,0,TH,pedra),caixa('s4',BX1+g,X1,SY0+g,FY1-g,0,TH,pedra)]
# riscos do corte (x0,x1,y)
riscos=[caixa('r%d'%i,0,1,-.0022,.0022,0,.0008,preto,0) for i in range(6)]
# disco
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.235,depth=.004);disco=bpy.context.object;disco.data.materials.append(aco);partes=[disco]
for i in range(26):
  a=i/26*2*math.pi;o=caixa('g%d'%i,.228,.247,-.021,.021,-.0032,.0032,seg,.0008,1);o.parent=disco;o.matrix_local=M.Rotation(a,4,'Z');partes.append(o)
for r,h,m in((.075,.022,aco),(.03,.05,preto),(.018,.3,aco)):
  bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=h);o=bpy.context.object;o.data.materials.append(m);suave(o) if 0 else None;o.parent=disco;o.location=(0,0,(.13 if h>.2 else 0));b=o.modifiers.new('b','BEVEL');b.width=.002;b.segments=2;b.limit_method='ANGLE';partes.append(o)
for i in range(8):
  a=i/8*2*math.pi+.2;bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.011,depth=.0046,location=(0,0,0));o=bpy.context.object;o.data.materials.append(preto);o.parent=disco;o.location=(.15*math.cos(a),.15*math.sin(a),0);partes.append(o)
# água
random.seed(5);gotas=[]
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);gb=bpy.context.object.data;D.objects.remove(bpy.context.object);gb.materials.append(agua)
for f in gb.polygons:f.use_smooth=True
for i in range(420):
  o=D.objects.new('a%d'%i,gb);C.objects.link(o);an=random.gauss(.55,.3);v=random.uniform(.8,3.1);gotas.append((o,random.random(),V((-math.cos(an)*v,random.gauss(0,.33)*(.4+v*.25),abs(math.sin(an))*v)),random.choice((.002,.003,.004,.0055,.008))))
# armário
arm=[];ZA=-.86
def ar(*a,**k):o=caixa(*a,**k);arm.append(o);return o
ar('corpo',-.93,.93,-.28,.27,ZA+.08,-.004,mad,bev=.002);corpo=arm[0];import bmesh as BM;q=BM.new();q.from_mesh(corpo.data);BM.ops.delete(q,geom=[f for f in q.faces if f.normal.z>.9],context='FACES_ONLY');q.to_mesh(corpo.data);q.free();corpo.modifiers.clear();sf=corpo.modifiers.new('s','SOLIDIFY');sf.thickness=.018;sf.offset=-1;ar('rodape',-.9,.9,-.22,.25,ZA,ZA+.08,preto)
for i in range(4):
  a=-.93+i*.465;ar('porta%d'%i,a+.003,a+.462,-.302,-.281,ZA+.085,-.07,mad,bev=.003);cx=a+(.42 if i%2==0 else .045);ar('px%d'%i,cx-.006,cx+.006,-.325,-.313,-.36,-.16,ouro,bev=.003)
  for z in(-.34,-.18):ar('pp%d%f'%(i,z),cx-.004,cx+.004,-.314,-.300,z-.004,z+.004,ouro,bev=.001)
# cuba
cu=caixa('cuba',SX0-.012,SX1+.012,SYa-.012,SYb+.012,-.2,-.001,inox,0);import bmesh
bm=bmesh.new();bm.from_mesh(cu.data);bm.faces.ensure_lookup_table();top=[f for f in bm.faces if all(abs(v.co.z+.001)<1e-4 for v in f.verts)];bmesh.ops.delete(bm,geom=top,context='FACES_ONLY');ed=[e for e in bm.edges if not e.is_boundary];bmesh.ops.bevel(bm,geom=ed,offset=.05,segments=8,profile=.5,affect='EDGES');bm.to_mesh(cu.data);bm.free();suave(cu);q=cu.modifiers.new('s','SOLIDIFY');q.thickness=.0025;q.offset=1
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.042,depth=.006,location=(.3,-.02,-.196));ralo=bpy.context.object;ralo.data.materials.append(aco);
bpy.ops.mesh.primitive_torus_add(major_radius=.042,minor_radius=.004,major_segments=48,location=(.3,-.02,-.192));ra2=bpy.context.object;ra2.data.materials.append(inox);suave(ra2)
# torneira
cv=D.curves.new('t','CURVE');cv.dimensions='3D';cv.bevel_depth=.0125;cv.bevel_resolution=8;cv.resolution_u=24;sp=cv.splines.new('BEZIER');pts=[((.3,.215,TH),(.3,.215,TH+.1),(.3,.215,TH-.1)),((.3,.215,TH+.27),(.3,.215,TH+.36),(.3,.215,TH+.18)),((.3,.115,TH+.375),(.3,.07,TH+.375),(.3,.16,TH+.375)),((.3,.015,TH+.27),(.3,.015,TH+.24),(.3,.015,TH+.325))];sp.bezier_points.add(3)
for bp,(c,r,l) in zip(sp.bezier_points,pts):bp.co,bp.handle_right,bp.handle_left=c,r,l
to=[obj('tor',cv,ouro)]
def cil(r,h,loc,m,rot=(0,0,0)):
  bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=h,location=loc,rotation=rot);o=bpy.context.object;o.data.materials.append(m);b=o.modifiers.new('b','BEVEL');b.width=.002;b.segments=3;b.limit_method='ANGLE';return o
to+=[cil(.026,.012,(.3,.215,TH+.006),ouro),cil(.0175,.075,(.3,.015,TH+.235),ouro),cil(.019,.05,(.3,.215,TH+.085),ouro),cil(.0065,.085,(.355,.215,TH+.09),ouro,(0,math.pi/2,0))]
# tábua e limões
pr=[caixa('tabua',-.72,-.34,-.16,.09,TH,TH+.022,mad,bev=.008,seg_=4)]
for i,(x,y,s) in enumerate(((-.6,-.03,.034),(-.52,.03,.032),(-.45,-.06,.033))):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=s,location=(x,y,TH+.022+s*.92));o=bpy.context.object;o.scale=(1.25,.95,.95);o.rotation_euler=(0,0,i*1.3);o.data.materials.append(limao);suave(o);pr.append(o)
base={o:o.matrix_world.copy() for o in [cu,ralo,ra2]+to+pr+arm}
bpy.context.view_layer.update();base={o:o.matrix_world.copy() for o in base}
# ---- chão, luz, câmera
bpy.ops.mesh.primitive_plane_add(size=40);chao=bpy.context.object;chao.is_shadow_catcher=True
w=D.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,.965,.91,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
def luz(loc,al,sx,sy,e,cor=(1,1,1)):
  l=D.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=cor;o=D.objects.new('l',l);C.objects.link(o);o.location=loc;o.rotation_euler=(V(al)-V(loc)).to_track_quat('-Z','Y').to_euler();return o
luz((-2.6,-1.6,3.4),(0,0,0),2.4,1.6,150,(1,.95,.87));luz((3.2,-.6,2.2),(0,0,0),.7,2.6,34);lz=luz((.2,3.2,2.6),(0,0,.2),4,.8,85,(1,.97,.92));lz.visible_glossy=False;luz((0,-4,1.),(0,0,-.3),3,1.2,26)
cam=D.cameras.new('c');cam.lens=58;cam.sensor_width=36;co=D.objects.new('c',cam);C.objects.link(co);S.camera=co
cam.dof.use_dof=False
R=S.render;R.engine='CYCLES';S.cycles.samples=SAMP;S.cycles.use_denoising=True;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.03;S.cycles.max_bounces=6;S.cycles.transmission_bounces=4;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False;R.film_transparent=True;R.resolution_x=R.resolution_y=RES;R.use_persistent_data=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35;R.threads_mode='FIXED';R.threads=2;S.cycles.use_guiding=False
def rot(ax,a):return M.Rotation(a,4,ax)
def poe(o,piv,pos,r):o.matrix_world=M.Translation(pos)@r@M.Translation(-V(piv))
def ver(o,v):
  o.hide_render=not v
  for c in o.children:c.hide_render=not v
def cena(t):
  # chapa: em pé girando, deita
  deita=ss(.10,.25,t);corte=ss(.27,.47,t);cortada=t>=.485
  giro=mix(-.55,0,ss(0,.24,t));Rs=rot('Z',giro)@rot('X',mix(math.radians(82),0,deita));zs=mix(.80,.0,deita)
  Ms=M.Translation((0,mix(.1,0,deita),zs))@Rs;inteira.matrix_world=Ms;ver(inteira,not cortada)
  # riscos: o principal segue o disco; os outros vêm logo atrás
  xb=mix(X0-.16,X1+.2,corte);lin=[(X0,X1,SY0),(X0,X1,SY1),(X0,X1,BY1),(X0,X1,FY1)]
  for i,o in enumerate(riscos):
    ok=False
    if i<4 and not cortada and corte>0:
      a,b,y=lin[i];fim=min(b,xb-(0 if i==0 else .28+.1*i)) if i==0 else min(b,mix(a,b,ss(.40+.012*i,.478,t)));ok=fim>a+.002
      if ok:o.matrix_world=M.Translation((a,y,TH))@M.Diagonal((fim-a,1,1,1))
    ver(o,ok)
  dv=.262<t<.52;alt=mix(.9,0,ss(.25,.30,t))+mix(0,1.1,ss(.475,.53,t));disco.matrix_world=M.Translation((xb,SY0,TH+.2+alt))@rot('X',math.pi/2)@rot('Z',t*70);ver(disco,dv)
  for o,f,v,s in gotas:
    ok=0<corte<.985 and X0-.05<xb<X1+.03
    if ok:
      life=.42;tt=((t*9+f)%1)*life;pos=V((xb-.05,SY0,TH+.004))+v*tt+V((0,0,-4.9*tt*tt))
      if pos.z<.004:pos.z=.003;esc=(s*1.6,s*1.6,s*.3)
      else:esc=(s,s,s)
      vel=v+V((0,0,-9.8*tt));q=vel.to_track_quat('X','Z');k=1+vel.length*.35
      o.matrix_world=M.Translation(pos)@q.to_matrix().to_4x4()@M.Diagonal((esc[0]*k,esc[1],esc[2],1))
    o.hide_render=not ok
  # separa e monta
  sep=ss(.485,.60,t);sob_=ss(.49,.63,t);HB=.86
  for o,d in zip(sob,((0,2.6,.25),(0,-2.4,-.1),(-2.6,0,.1),(2.6,0,.1))):
    o.matrix_world=M.Translation(V(d)*sob_);ver(o,cortada and sob_<.97)
  zarm=mix(-1.75,0,ss(.58,.74,t));des=ss(.70,.80,t)
  zb=mix(0,HB+.34,ss(.50,.66,t))-.34*des
  poe(banc,(0,0,0),(0,0,zb),rot('X',0));ver(banc,cortada)
  cai=ss(.52,.64,t);poe(miolo,(.3,-.02,0),(.3,-.02-.9*cai,zb-1.6*cai*cai+.35*math.sin(math.pi*min(1,cai*1.3))*(cai<.77)),rot('X',cai*2.4));ver(miolo,cortada and cai<.93)
  f1=ss(.52,.66,t);f2=ss(.74,.86,t) # frontão: gira de pé e encosta atrás
  poe(front,(0,FY0,0),(0,mix(FY0+.22*f1,BY1-TH,f2),mix(zb+.26*f1,HB+TH,f2) if t>.7 else zb+.26*f1),rot('X',mix(0,math.pi/2,ss(.62,.76,t))));ver(front,cortada)
  s1=ss(.72,.84,t) # sainha: dobra para baixo na frente
  poe(saia,(0,SY1,TH),(0,mix(SY1-.2*f1,BY0,s1),zb+TH-.12*f1*(1-s1)),rot('X',mix(0,math.pi/2,ss(.62,.76,t))));ver(saia,cortada)
  for o in arm:o.matrix_world=M.Translation((0,0,HB+zarm))@base[o];ver(o,t>.575)
  c1=1-ss(.585,.70,t)
  for o in(cu,ralo,ra2):o.matrix_world=M.Translation((0,0,zb-c1*1.0))@base[o];ver(o,t>.59)
  c2=1-ss(.83,.925,t)
  for o in to:o.matrix_world=M.Translation((0,0,HB+c2*1.1))@base[o];ver(o,t>.825)
  for i,o in enumerate(pr):
    c=1-ss(.875+.012*i,.945+.013*i,t);o.matrix_world=M.Translation((0,0,HB+c*1.1))@base[o];ver(o,t>.87)
  chao.location.z=mix(-.012,-.012,1) if t<.58 else 0
  # câmera
  P=[(0,(0,-5.3,1.15),(0,0,.80)),(.12,(0,-5.2,1.35),(0,0,.74)),(.27,(-1.5,-3.9,2.9),(0,-.1,.03)),(.47,(1.0,-4.0,2.75),(.05,-.05,.05)),(.60,(1.35,-4.3,2.9),(0,0,.72)),(.70,(1.5,-4.5,2.9),(0,0,.66)),(.82,(1.35,-4.1,2.7),(0,0,.62)),(1,(1.0,-3.15,2.55),(.05,0,.72))]
  for a,b in zip(P,P[1:]):
    if t<=b[0]:break
  k=ss(a[0],b[0],t);k=.55*k+.45*cl((t-a[0])/(b[0]-a[0]));co.location=V(a[1]).lerp(V(b[1]),k);al=V(a[2]).lerp(V(b[2]),k);co.rotation_euler=(al-co.location).to_track_quat('-Z','Y').to_euler()
import time
for f in FR:
  if os.path.exists(f'{OUT}/f{f:03d}.png') and len(A)<5:continue
  cena(f/(N-1));R.filepath=os.path.abspath(f'{OUT}/f{f:03d}.png');t0=time.time();bpy.ops.render.render(write_still=True);print('QUADRO',f,round(time.time()-t0,1),flush=True)
