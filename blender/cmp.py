import cv2,numpy as np
a=cv2.resize(cv2.imread('ref.jpg'),(667,1000));m=cv2.imread('match.png',-1).astype(float);bg=cv2.GaussianBlur(a,(0,0),1).astype(float);g=np.linspace(0,1,1000)[:,None,None];bg=(np.array([58,50,46])*(1-g)+np.array([140,130,118])*g)*np.ones((1000,667,1))
al=m[...,3:]/255;o=m[...,:3]*al+bg*(1-al);cv2.imwrite('cmp.jpg',np.hstack([a,o.astype(np.uint8)]),[1,92]);cv2.imwrite('cmpf.jpg',np.hstack([a[90:440,190:470],o[90:440,190:470].astype(np.uint8)]).repeat(2,0).repeat(2,1))
