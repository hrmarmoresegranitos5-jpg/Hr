import re
s=open('cena.py').read();i=s.index("import time\nfor f in FR:");exec(compile(s[:i].replace("A=sys.argv[1:]","A=['x','0','1','800']"),'c','exec'))
from bpy_extras.object_utils import world_to_camera_view as W
import json
alvo={'frontao':(front,(.62,(FY0+FY1)/2,TH)),'bancada':(banc,(-.62,0,TH)),'sainha':(saia,(-.45,(SY0+SY1)/2,TH)),'cuba':(cu,(.3,-.2,-.1))};r={}
for f in range(52,80):
  cena(f/(N-1));bpy.context.view_layer.update();r[f]={k:[round(W(S,co,o.matrix_world@V(p)).x,4),round(1-W(S,co,o.matrix_world@V(p)).y,4)] for k,(o,p) in alvo.items()}
json.dump(r,open('pontos.json','w'),separators=(',',':'));print(r[60])
