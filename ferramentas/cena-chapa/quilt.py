import cv2,numpy as np
rng=np.random.default_rng(4);s0=cv2.imread('/home/claude/hr/site/img/pedra-p-indiano.jpg').astype(np.float32);s0=cv2.resize(s0,(560,560),interpolation=cv2.INTER_LANCZOS4)[12:-12,12:-12];F=[s0,s0[::-1,::-1]];s=s0;B,O=250,90;St=B-O;W,H=1420,920
usa=np.ones((4,)+s0.shape[:2],np.float32);nx,ny=(W-O)//St+1,(H-O)//St+1;out=np.zeros((ny*St+O,nx*St+O,3),np.float32);h,w=s.shape[:2]
def corte(e):
  E=e.copy()
  for i in range(1,len(E)):
    a=np.pad(E[i-1],1,constant_values=1e9);E[i]+=np.minimum(np.minimum(a[:-2],a[1:-1]),a[2:])
  m=np.zeros(e.shape,np.float32);j=E[-1].argmin()
  for i in range(len(E)-1,-1,-1):
    m[i,j:]=1
    if i:
      c=[k for k in(j-1,j,j+1) if 0<=k<e.shape[1]];j=min(c,key=lambda k:E[i-1,k])
  return m
for y in range(ny):
  for x in range(nx):
    Y,X=y*St,x*St;t=out[Y:Y+B,X:X+B].copy();m=np.zeros((B,B),np.float32)
    if x:m[:,:O]=1
    if y:m[:O]=1
    best=None
    for q,sr in enumerate(F):
      sr=np.ascontiguousarray(sr)
      if x or y:e=np.maximum(np.nan_to_num(cv2.matchTemplate(sr,t,cv2.TM_SQDIFF,mask=np.dstack([m]*3)),nan=1e12,posinf=1e12),0)
      else:e=np.ones((h-B+1,w-B+1),np.float32)
      e=(e+m.sum()*300)*usa[q][:h-B+1,:w-B+1]*rng.uniform(1,1.12,e.shape);k=np.unravel_index(e.argmin(),e.shape)
      if best is None or e[k]<best[0]:best=(e[k],q,k)
    _,q,p=best;s=np.ascontiguousarray(F[q]);yy,xx=np.mgrid[:h,:w];usa[q]*=1+1.6*np.exp(-((yy-p[0])**2+(xx-p[1])**2)/(2*70.**2))
    for o2 in range(0):usa[o2]*=1.0
    b=s[p[0]:p[0]+B,p[1]:p[1]+B];k=np.ones((B,B),np.float32)
    if x:k[:,:O]=np.minimum(k[:,:O],corte(((b[:,:O]-t[:,:O])**2).sum(2)))
    if y:k[:O]=np.minimum(k[:O],corte(((b[:O]-t[:O])**2).sum(2).T).T)
    k=cv2.GaussianBlur(k,(0,0),1.2)[...,None] if x or y else k[...,None];out[Y:Y+B,X:X+B]=t*(1-k)+b*k
o=out[:H,:W];o=(o/255.);o=np.clip(o,0,1)**1.28*255*1.04;o=o.clip(0,255).astype(np.uint8);o=cv2.resize(o,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4);cv2.imwrite('chapa.png',o)
