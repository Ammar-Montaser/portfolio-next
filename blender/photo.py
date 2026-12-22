import cv2,numpy as np
im=cv2.imread('ref.jpg').astype(np.float32);L=np.load('ref.npy');h,w=im.shape[:2]
# 1. split each pixel into skin colour + white shine, remove most of the shine
n=im/255.;n=np.where(n<=.04045,n/12.92,((n+.055)/1.055)**2.4);c=np.array([.10,.19,.46]);c=c/c[2]
B,G,Rr=n[...,0],n[...,1],n[...,2];A=np.clip((Rr-B)/(1-c[0]),0,None);sp=np.clip(Rr-A,0,None)
hull=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hull,cv2.convexHull(L[:,:2].astype(np.int32)),255);face=cv2.dilate(hull,np.ones((31,31)))
keep=np.zeros((h,w),np.float32)
for a_,b_ in ((33,133),(362,263)):
    q=(L[a_,:2]+L[b_,:2])/2;cv2.ellipse(keep,(int(q[0]),int(q[1])),(46,20),0,0,360,1,-1)
cv2.ellipse(keep,(652,676),(85,22),0,0,360,.7,-1)
wide=cv2.dilate(face,np.ones((61,61)))
mm=cv2.GaussianBlur((wide>0).astype(np.float32),(0,0),12)*(1-cv2.GaussianBlur(keep,(0,0),6))
rem=np.clip(sp-.012,0,None)*.93*mm
n=np.clip(n-rem[...,None],0,1);out=np.where(n<=.0031308,n*12.92,1.055*n**(1/2.4)-.055)*255;out=out.astype(np.float32)
# 2. fingers over the chin: mirror the beard down across a line just above them
yl=770;Y,X=np.mgrid[0:h,0:w].astype(np.float32)
src=np.where(Y>yl,2*yl-Y+6*np.sin(X/9),Y);refl=cv2.remap(out,X,np.clip(src,690,h).astype(np.float32),cv2.INTER_LINEAR)
a=np.clip((Y-yl+6)/12,0,1)*((X>500)&(X<800))*(Y<870);a=cv2.GaussianBlur(a.astype(np.float32),(9,9),0)[...,None]
out=out*(1-a)+refl*a
# 3. even out the lighting over the skin
m=(face>0).astype(np.float32);lum=out.mean(2);b=cv2.GaussianBlur(lum*m,(0,0),70)/np.maximum(cv2.GaussianBlur(m,(0,0),70),.05)
t=np.median(b[face>0]);g=np.clip((t/np.maximum(b,1))**.5,.75,1.35);out=out*(1+(g-1)*cv2.GaussianBlur(m,(0,0),20))[...,None]
# neutral: hair picked up the blue backdrop
G_=np.minimum(out[...,1],out[...,2]*.97);B_=np.minimum(out[...,0],G_*.95);f_=cv2.GaussianBlur((face>0).astype(np.float32),(0,0),8)*(1-cv2.GaussianBlur(keep,(0,0),5)*(np.abs(np.mgrid[0:h,0:w][0]-500)<40));out[...,1]+=(G_-out[...,1])*f_;out[...,0]+=(B_-out[...,0])*f_
cv2.imwrite('photo_clean.png',np.clip(out,0,255).astype(np.uint8))
cv2.imwrite('pc.jpg',np.hstack([im[200:900,400:920],out[200:900,400:920]]))
