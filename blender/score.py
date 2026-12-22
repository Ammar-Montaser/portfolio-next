import cv2,numpy as np,subprocess,sys
m=cv2.imread(sys.argv[1] if len(sys.argv)>1 else 'match.png',-1).astype(float);a=m[...,3:]/255;cv2.imwrite('m_.png',m[...,:3]*a+90*(1-a))
print(subprocess.run(['mpv/bin/python','lm.py','m_.png','mm'],capture_output=True,text=True).stdout[-330:])
A=np.load('ref.npy')[:468,:2];B=np.load('mm.npy')[:468,:2];a0,b0=A-A.mean(0),B-B.mean(0);U,S,Vt=np.linalg.svd(b0.T@a0);R=U@Vt;s=S.sum()/(b0**2).sum();E=(b0@R)*s-a0
iod=np.linalg.norm(np.load('ref.npy')[468,:2]-np.load('ref.npy')[473,:2]);print('mean landmark error %% of eye distance: %.1f'%(np.linalg.norm(E,axis=1).mean()/iod*100))
d=lambda L,i,j:np.linalg.norm(L[i]-L[j])
for n,(i,j) in dict(mouthW=(61,291),faceW=(234,454),eyeOuter=(33,263),noseLen=(168,2),noseW=(129,358),noseMouth=(2,13),mouthChin=(14,152),faceH=(10,152),eyeOpen=(159,145),lipH=(0,17)).items(): print(n,'photo %.3f render %.3f'%(d(A,i,j)/d(A,33,263),d(B,i,j)/d(B,33,263)))
