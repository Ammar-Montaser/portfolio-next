import cv2,numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter
N_=2048;m=np.load('mesh.npz');V,Nn,T,UV=m['V'],m['N'],m['T'],m['UV'];pj=np.load('proj.npz');Lr=np.load('ref.npy')
pos=np.zeros((N_,N_,3),np.float32);nor=np.zeros_like(pos);cov=np.zeros((N_,N_),bool)
for t,uv in zip(T,UV):
    if V[t][:,2].max()<.6: continue
    p=uv*[N_,-N_]+[0,N_];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+2
    if x1-x0>300 or y1-y0>300: continue
    x0,y0=max(x0,0),max(y0,0);X,Y=np.meshgrid(np.arange(x0,min(x1,N_)),np.arange(y0,min(y1,N_)))
    a,b,c=p;d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if abs(d)<1e-9: continue
    w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2
    k=(w0>-.02)&(w1>-.02)&(w2>-.02)
    if not k.any(): continue
    W=np.stack([w0[k],w1[k],w2[k]],1);pos[Y[k],X[k]]=W@V[t];nor[Y[k],X[k]]=W@Nn[t];cov[Y[k],X[k]]=1
P=pos[cov];Nr=nor[cov];Nr/=np.linalg.norm(Nr,axis=1,keepdims=True)
R,k,C,off=pj['R'],pj['k'],pj['C'],pj['off']
def fwd(A): return A[:,[0,2,1]]*[1,1,-1]
q=fwd((P-off)/k)@R.T;px=q*[1,-1,-1]+C;nq=fwd(Nr)@R.T;facing=nq[:,2]
im=cv2.imread('photo_clean.png').astype(np.float32)
# keep the studio backdrop out: grow skin/hair colours outwards past the silhouette
raw=cv2.imread('ref.jpg').astype(np.float32);bg=(raw[...,0]>raw[...,2]+3)&(raw.mean(2)>48);bg=cv2.morphologyEx(bg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7)))
bg[790:]=1;bg=cv2.dilate(bg,np.ones((9,9)))>0;i=distance_transform_edt(bg,return_distances=False,return_indices=True);im=im[i[0],i[1]]
G_=np.minimum(im[...,1],im[...,2]*.90);im=np.dstack([np.minimum(im[...,0],G_*.90),G_,im[...,2]])
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
from scipy.ndimage import map_coordinates
ph=np.stack([map_coordinates(im[...,c],[px[:,1],px[:,0]],order=1,mode='nearest') for c in range(3)],1)
sk=cv2.imread(__import__('glob').glob('/Users/ammarmontaser/Library/Application Support/Blender/5.3/extensions/.user/blender_org/mpfb/data/skins/young_caucasian_male/*diffuse*.png')[0]);sk=cv2.resize(sk,(N_,N_),interpolation=cv2.INTER_AREA).astype(np.float32)[cov]
x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]
# colour the library skin to match the portrait's forehead and cheeks
ref=np.median(im[330:400,600:710].reshape(-1,3),0)*.5+np.median(im[560:600,530:570].reshape(-1,3),0)*.5
fz=(z>1.55)&(facing>.6);med=np.median(sk[fz],0);armc=np.median(raw[1230:1420,760:900].reshape(-1,3),0)*1.02;print('arm',armc);arm=(x>.25);ma=np.median(sk[arm],0)
chin=float(np.load('fitted.npz')['T'][152][2]);neckw=S(chin+.005,chin-.03,z)[:,None];base=np.where(arm[:,None],armc*(sk/ma)**1.1,(ref*(1-neckw)+armc*1.04*neckw)*(sk/med)**.55)
rng=np.random.RandomState(3);nz=np.zeros((N_,N_),np.float32);r0=rng.randn(N_,N_).astype(np.float32);fine=gaussian_filter(r0,.8);fine/=fine.std();mid=gaussian_filter(r0,2.5);mid/=mid.std();fine=fine[cov];mid=mid[cov]
eye=float(np.load('fitted.npz')['T'][468][2]);chin=float(np.load('fitted.npz')['T'][152][2]);H=eye-chin;print('eye',eye,'chin',chin,'ref',ref)
hair=np.array([20,22,26.])
ear=(x>.071)&(y>-.02)&(np.abs(Nr[:,0])<2)
# skin fade on the sides and back, measured from the eye line
n1=1+.16*fine+.10*mid
edge=S(-.092,-.076,y+.35*np.clip(z-eye-.045,0,.05))
fade=(.30+.70*S(eye+.004,eye+.056,z))*S(eye-.012,eye+.006,z)
nape=S(-.030,-.016,y)*S(eye-.062,eye-.022,z)*(.35+.65*S(eye-.03,eye+.04,z))
dens=np.clip(np.maximum(edge*fade,nape)*n1,0,1)
dens=np.maximum(dens,S(eye+.060,eye+.076,z)*S(-.128,-.112,y))
isear=S(.0735,.077,x)*S(-.078,-.070,y)*S(eye+.020,eye+.012,z)*S(eye-.062,eye-.054,z)
back=np.clip(y+.115,0,.07)
bd=S(chin+.040,chin+.018,z-.62*back)*S(chin-.016,chin+.004,z-.45*back)*S(-.040,-.052,y)*.62
burn=S(-.082,-.076,y)*S(-.050,-.056,y)*S(chin+.03,chin+.05,z)*S(eye+.012,eye,z)*.55
bd=np.clip(np.maximum(bd,burn)*n1,0,1)*(1-isear);dens=dens*(1-isear)
col=base*(1-dens[:,None]*.95)+hair*dens[:,None]*.95
col=col*(1-bd[:,None])+(hair*1.3)*bd[:,None]
w=S(.30,.62,facing)*S(chin-.006,chin+.006,z)*S(1.50,1.52,z)*S(.02,-.01,y)*(1-isear*.4)
w=w*(1-((px[:,1]>772)&(facing<.55)))
col=col*(1-w[:,None])+ph*w[:,None]
out=np.zeros((N_,N_,3),np.float32);out[cov]=col;i=distance_transform_edt(~cov,return_distances=False,return_indices=True);out=out[i[0],i[1]]
cv2.imwrite('skin.png',np.clip(out,0,255).astype(np.uint8));cv2.imwrite('skin_s.jpg',cv2.resize(np.clip(out,0,255).astype(np.uint8),(900,900)))
