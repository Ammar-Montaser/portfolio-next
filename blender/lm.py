import sys,cv2,numpy as np,mediapipe as mp
from mediapipe.tasks.python import vision,BaseOptions
im=cv2.imread(sys.argv[1]);h,w=im.shape[:2]
d=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='face.task'),output_facial_transformation_matrixes=True))
r=d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)))
if not r.face_landmarks: print('NO FACE',sys.argv[1]);sys.exit(1)
L=np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]]);np.save(sys.argv[2],L)
print(w,h,L.shape,'eyes',L[468],L[473],'chin',L[152],'top',L[10],'sides',L[234],L[454]);print(np.round(r.facial_transformation_matrixes[0],3))
for p in L: cv2.circle(im,(int(p[0]),int(p[1])),2,(0,255,255),-1)
x0,y0=L[:,:2].min(0).astype(int)-90;x1,y1=L[:,:2].max(0).astype(int)+60
cv2.imwrite(sys.argv[2]+'_dots.jpg',im[max(y0,0):y1,max(x0,0):x1])
