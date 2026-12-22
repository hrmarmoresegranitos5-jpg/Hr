import cv2,numpy as np,struct,glob,os,json,sys
D='/home/claude/hr/site/img/' if len(sys.argv)>1 else 'pub/';os.makedirs('pub',exist_ok=True);Q=60
bg=np.array([0xd8,0xe4,0xeb],np.float32);tem=sorted(int(os.path.basename(f)[1:4]) for f in glob.glob('q/f*.png'));B={}
def q(i):
  j=min(tem,key=lambda k:abs(k-i));a=cv2.imread(f'q/f{j:03d}.png',-1).astype(np.float32);al=a[...,3:]/255.
  return cv2.resize((a[...,:3]*al+bg*(1-al)).round().clip(0,255).astype(np.uint8),(720,720),interpolation=cv2.INTER_AREA)
for i in range(96):B[i]=cv2.imencode('.webp',q(i),[cv2.IMWRITE_WEBP_QUALITY,Q])[1].tobytes()
A=[i for i in range(96) if i%4==0]+[95];R=[i for i in range(96) if i not in A]
for n,l in(('a',A),('b',R)):open(D+f'cena1-{n}.bin','wb').write(struct.pack('>I',len(l))+b''.join(struct.pack('>II',i,len(B[i])) for i in l)+b''.join(B[i] for i in l))
open(D+'cena1-capa.webp','wb').write(cv2.imencode('.webp',q(0),[cv2.IMWRITE_WEBP_QUALITY,80])[1].tobytes())
for n in('a.bin','b.bin','capa.webp'):print(n,os.path.getsize(D+'cena1-'+n)//1024,'KB')
