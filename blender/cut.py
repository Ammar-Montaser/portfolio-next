import cv2,numpy as np,onnxruntime as ort
im=cv2.imread('ref.jpg');h,w=im.shape[:2];rgb=im[...,::-1].astype(np.float32)/255
s=ort.InferenceSession('dl/isnet.onnx',providers=['CPUExecutionProvider']);x=cv2.resize(rgb,(1024,1024))-.5
m=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0][0,0];m=(m-m.min())/(m.max()-m.min());m=cv2.resize(m,(w,h))
fg=cv2.erode((m>.9).astype(np.uint8),np.ones((13,13)));bg=cv2.erode((m<.05).astype(np.uint8),np.ones((9,9)));tri=np.full((h,w),.5);tri[fg>0]=1;tri[bg>0]=0
from pymatting import estimate_alpha_cf,estimate_foreground_ml
r=.5;S=(int(w*r),int(h*r));a=estimate_alpha_cf(cv2.resize(rgb,S,interpolation=cv2.INTER_AREA).astype(np.float64),cv2.resize(tri,S,interpolation=cv2.INTER_NEAREST));a=np.clip(cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC),0,1)
F=estimate_foreground_ml(rgb.astype(np.float64),a);np.save('alpha.npy',a.astype(np.float32));np.save('fgc.npy',F.astype(np.float32))
d=ort.InferenceSession('dl/depth.onnx',providers=['CPUExecutionProvider']);H,W=1036,686;x=cv2.resize(rgb,(W,H),interpolation=cv2.INTER_AREA);x=(x-[.485,.456,.406])/[.229,.224,.225]
z=d.run(None,{d.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze();z=cv2.resize(z,(w,h),interpolation=cv2.INTER_CUBIC);np.save('depth.npy',z);i=a>.95;print('depth range',z[i].min(),z[i].max(),z[a<.02].max())
zz=np.clip((z-z[i].min())/(z[i].max()-z[i].min()),0,1);c=(F*a[...,None]+np.array([1,.97,0])*(1-a[...,None]))[...,::-1]
cv2.imwrite('cut.jpg',np.hstack([cv2.resize((c*255).clip(0,255).astype(np.uint8),(667,1000),interpolation=cv2.INTER_AREA),cv2.resize(cv2.cvtColor((zz*a*255).astype(np.uint8),cv2.COLOR_GRAY2BGR),(667,1000)),cv2.resize((c[180:680,400:920]*255).clip(0,255).astype(np.uint8),(1040,1000))]))
