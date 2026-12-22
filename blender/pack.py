import cv2,numpy as np,json,os
from scipy.ndimage import distance_transform_edt,gaussian_filter
from PIL import Image
P=os.path.expanduser('~/portfolio/public/me/')
F=np.load('fgc.npy');a=np.load('alpha.npy');z=np.load('depth.npy');L=np.load('ref.npy');h,w=a.shape
# grow colours past the edge so filtering never pulls in backdrop
i=distance_transform_edt(a<.6,return_distances=False,return_indices=True);G=F[i[0],i[1]];C=F*np.clip(a*1.6,0,1)[...,None]+G*(1-np.clip(a*1.6,0,1))[...,None]
rgba=(np.dstack([C,np.clip((a-.04)/.92,0,1)])*255).clip(0,255).astype(np.uint8)
Image.fromarray(rgba).save(P+'ammar.webp',quality=88,method=6,exact=True);Image.fromarray(rgba).resize((w//2,h//2),Image.LANCZOS).save(P+'ammar-sm.webp',quality=84,method=6)
m=a>.9;z0,z1=np.percentile(z[m],.5),np.percentile(z[m],99.5);d=np.clip((z-z0)/(z1-z0),0,1)
i=distance_transform_edt(~cv2.erode(m.astype(np.uint8),np.ones((9,9))).astype(bool),return_distances=False,return_indices=True);d=d[i[0],i[1]]
# a rounder face than the depth network gives: add the measured landmark relief
from scipy.interpolate import RBFInterpolator
k=np.arange(468);zz=-L[k,2]*.0;zr=L[k,2];zr=(zr.max()-zr)/(zr.max()-zr.min());Y,X=np.mgrid[340:820:6,460:860:6];r=RBFInterpolator(L[k,:2],zr,neighbors=40,smoothing=2)(np.c_[X.ravel(),Y.ravel()]).reshape(X.shape)
hull=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hull,cv2.convexHull(L[:468,:2].astype(np.int32)),1);R=np.zeros((h,w),np.float32);R[340:820,460:860]=cv2.resize(r.astype(np.float32),(400,480));wm=gaussian_filter(cv2.erode(hull,np.ones((45,45))).astype(np.float32),14);wm[770:]=0;wm=gaussian_filter(wm,8)
d=d+wm*(R-.62)*.20;d=gaussian_filter(d,1.6);print('d',d.min(),d.max());d=(d-d.min())/(d.max()-d.min())
hsv=cv2.cvtColor((C[...,::-1]*255).clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV);yy,xx=np.mgrid[0:h,0:w]
cl=((hsv[...,1]<48)&(hsv[...,2]>88)&(yy>770)&(a>.5)).astype(np.uint8);cl[1010:1200,610:800]=0;cl=cv2.morphologyEx(cv2.morphologyEx(cl,cv2.MORPH_OPEN,np.ones((9,9))),cv2.MORPH_CLOSE,np.ones((15,15)));cl=gaussian_filter(cl.astype(np.float32),5)
t=np.clip((yy-770)/150,0,1);hd=1-t*t*(3-2*t)
s=(w//2,h//2);pk=np.dstack([cv2.resize(x.astype(np.float32),s,interpolation=cv2.INTER_AREA) for x in(d,cl,hd)]);Image.fromarray((pk*255).clip(0,255).astype(np.uint8)).save(P+'maps.webp',lossless=True,method=6)
U=lambda i:[round(float(L[i,0]/w),5),round(float(L[i,1]/h),5)]
eye=lambda up,lo,ic:dict(up=[U(i) for i in up],lo=[U(i) for i in lo],iris=U(ic))
json.dump(dict(w=w,h=h,eyes=[eye([33,160,159,158,133],[33,144,145,153,133],468),eye([362,385,386,387,263],[362,380,374,373,263],473)],mouth=[U(61),U(291)],chin=U(152)),open(P+'face.json','w'))
cv2.imwrite('pk.jpg',cv2.resize(np.hstack([(pk[...,j]*255).clip(0,255) for j in range(3)]),(1000,500)));print({f:os.path.getsize(P+f) for f in os.listdir(P)});print(open(P+'face.json').read())
