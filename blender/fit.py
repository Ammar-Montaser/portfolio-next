import bpy,sys,os,numpy as np
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
bpy.ops.wm.open_mainfile(filepath='base.blend')
o=bpy.data.objects['Human'];d=np.load('src.npz');P=d['P'];Lb=d['L'];sc=d['sc'];Lr=np.load('ref.npy')
# --- reference landmarks -> model space. undo head pitch/yaw of the portrait first
R=np.array([[.999,.002,-.046],[-.008,.991,-.133],[.045,.133,.990]])
def blend(L,s): return np.stack([L[:,0],L[:,2],-L[:,1]],1)*s        # image x right, z depth, y down -> X,Y(depth),Z up
C=Lr[:468].mean(0);q=(Lr-C)*[1,-1,-1]           # to right-handed, y up, z to viewer
qr=q@R                                           # R^T applied
ok=~np.isnan(P).any(1);ok[468:]=False;print('nan at',np.where(np.isnan(P).any(1)))
P=np.where(np.isnan(P),P[[152]],P)
Q=np.stack([qr[:,0],-qr[:,2],qr[:,1]],1)         # X, Y(back), Z
qb=(Lb-Lb[:468].mean(0))*[1,-1,-1];Qb=np.stack([qb[:,0],-qb[:,2],qb[:,1]],1)*sc
use=[10,152,234,454,33,263,133,362,1,61,291,127,356,58,288]
sp=lambda A:np.sqrt(((A[use]-A[use].mean(0))[:,[0,2]]**2).sum())
k=sp(P)/sp(Q);Q=Q*k
Q=Q-Q[use].mean(0)+np.where(np.isnan(P),0,P)[use].mean(0)
Qb=Qb-Qb[use].mean(0)+P[use].mean(0)
T=Q.copy();T[:,1]=P[:,1]+((Q[:,1]-Qb[:,1])-np.median((Q[:,1]-Qb[:,1])[ok]))*.8
# back-map model space -> portrait pixels, for projection
use0=Q[use].mean(0)*0
np.savez('proj.npz',R=R,k=k,C=C,off=(Q-np.stack([qr[:,0],-qr[:,2],qr[:,1]],1)*k)[0])
me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
kb=o.data.shape_keys;base=np.zeros((len(o.data.vertices),3));o.data.vertices.foreach_get('co',base.ravel()) if 0 else None
b0=np.array([v.co[:] for v in kb.key_blocks[0].data]);co=b0.copy()
for kbk in kb.key_blocks[1:]: co+=(np.array([v.co[:] for v in kbk.data])-b0)*kbk.value
# RBF, biharmonic (|r|) with light smoothing + affine
idx=np.where(ok)[0];S=P[idx];D=(T-P)[idx]
# drop near-duplicate source points
keep=[]
for i in range(len(S)):
    if all(((S[i]-S[j])**2).sum()>.0024**2 for j in keep): keep.append(i)
S=S[keep];D=D[keep]
# anchors: back of skull and neck stay put, sides follow width
A=co[(np.abs(co[:,2]-1.72)<.13)&(co[:,1]>.03)&(np.arange(len(co))<13380)][::14];N=co[(co[:,2]<1.50)&(co[:,2]>1.40)&(np.arange(len(co))<13380)][::14]
S=np.vstack([S,A,N]);D=np.vstack([D,np.zeros_like(A)+D.mean(0)*[0,.5,.5],np.zeros_like(N)])
r=np.linalg.norm(S[:,None]-S[None],axis=-1);n=len(S);M=np.zeros((n+4,n+4));M[:n,:n]=-r-np.eye(n)*.0004;M[:n,n]=1;M[:n,n+1:]=S;M[n,:n]=1;M[n+1:,:n]=S.T
W=np.linalg.solve(M,np.vstack([D,np.zeros((4,3))]))
def warp(X): return X+(-np.linalg.norm(X[:,None]-S[None],axis=-1)@W[:n]+W[n]+X@W[n+1:])*np.clip((X[:,2]-1.44)/.06,0,1)[:,None]
new=co.copy();h=co[:,2]>1.44;new[h]=warp(co[h])
print('disp max',np.abs(D).max(0),'resid',np.abs(warp(P[idx])-T[idx]).mean(0),'k',k)
np.savez('fitted.npz',co=co,new=new,T=T,P=P)
o.shape_key_clear()
o.data.vertices.foreach_set('co',new.astype(np.float32).ravel());o.data.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('fit.blend'))
# projection uv + quick look
pr=lambda X:(((X-np.load('proj.npz')['off'])/k)[:,[0,2,1]]*[1,1,-1])@R.T*[1,-1,-1]+C
px=pr(new);uv=o.data.uv_layers.new(name='photo');lv=np.zeros(len(o.data.loops),int);o.data.loops.foreach_get('vertex_index',lv)
u=np.stack([px[lv,0]/1334,1-px[lv,1]/2000],1);uv.data.foreach_set('uv',u.astype(np.float32).ravel())
print('err px',np.abs(pr(T[:468])-Lr[:468])[:,:2].mean())
m=bpy.data.materials.new('p');m.use_nodes=True;nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath('photo_clean.png'))
un=nt.nodes.new('ShaderNodeUVMap');un.uv_map='photo';nt.links.new(un.outputs[0],t.inputs[0]);bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED');nt.links.new(t.outputs[0],bs.inputs[0]);bs.inputs['Roughness'].default_value=.6
o.data.materials.clear();o.data.materials.append(m);o.modifiers.new('s','SUBSURF').render_levels=1
from common import shot
shot(os.path.abspath('f1.png'),(0,-2.6,1.68),(0,0,1.68),150,(700,860),(.5,.5,.5),16)
shot(os.path.abspath('f2.png'),(1.3,-2.2,1.70),(0,0,1.68),150,(700,860),(.5,.5,.5),16)
