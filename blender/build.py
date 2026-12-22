import bpy,os,sys,numpy as np,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
from common import *
def S(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
bpy.ops.wm.open_mainfile(filepath='asm.blend');sc=bpy.context.scene
body=bpy.data.objects['Human'];suit=bpy.data.objects['Human.male_casualsuit06'];shoes=bpy.data.objects['Human.shoes01'];rig=bpy.data.objects['Human.rig'];rig.name='rig'
fit=np.load('fitted.npz');T=fit['T'];eye=T[468][2];chin=T[152][2]
U=os.path.expanduser('~/Library/Application Support/Blender/5.3/extensions/.user/blender_org/mpfb/data/clothes/')
def co(o): a=np.zeros(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',a);return a.reshape(-1,3)
def setco(o,a): o.data.vertices.foreach_set('co',np.asarray(a,np.float32).ravel());o.data.update()
def nrm(o): return np.array([v.normal[:] for v in o.data.vertices])
def bvh(o): return BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
def texmat(name,img,rough,normal=None,alpha=False,ns=1):
    m=mat(name,rough,color=(1,1,1));nt=m.node_tree;b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    if img: t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(img));nt.links.new(t.outputs[0],b.inputs['Base Color'])
    if normal:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(normal);t.image.colorspace_settings.name='Non-Color';n=nt.nodes.new('ShaderNodeNormalMap');n.inputs[0].default_value=ns;nt.links.new(t.outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs['Normal'])
    return m
def setmat(o,m): o.data.materials.clear();o.data.materials.append(m)
def bone_group(o,w): 
    for b,k in w.items(): (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add(range(len(o.data.vertices)),k,'REPLACE')
    a=o.modifiers.new('arm','ARMATURE');a.object=rig;o.parent=rig
# ---------- body: drop helpers and everything the clothes cover
bpy.context.view_layer.objects.active=body
full=bvh(body)
hide=set()
for g in body.vertex_groups:
    if g.name.lower().startswith('delete') : hide.add(g.index)
bm=bmesh.new();bm.from_mesh(body.data);dl=bm.verts.layers.deform.verify();bm.verts.ensure_lookup_table()
def covered(v):
    x,y,z=v.co; return z<1.38 and abs(x)<.30
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index>=13380 or covered(v)],context='VERTS');bm.to_mesh(body.data);bm.free()
for m in list(body.modifiers):
    if m.type=='MASK': body.modifiers.remove(m)
setmat(body,texmat('skin','skin.png',.56))
sub=body.modifiers.new('sub','SUBSURF');sub.levels=sub.render_levels=1
bpy.context.view_layer.objects.active=body;bpy.ops.object.select_all(action='DESELECT');body.select_set(True);bpy.ops.object.modifier_move_to_index(modifier='sub',index=0);bpy.ops.object.modifier_apply(modifier='sub')
for p in body.data.polygons: p.use_smooth=True
B=co(body);bb=bvh(body)
# morphs: blink, brow raise, grin
body.shape_key_add(name='Basis')
LU=[263,466,388,387,386,385,384,398,362];LL=[263,249,390,373,374,380,381,382,362];RU=[33,246,161,160,159,158,157,173,133];RL=[33,7,163,144,145,153,154,155,133];ER=.0162
eyes={}
bl=B.copy()
for s,(u,l,ic) in {'l':(LU,LL,473),'r':(RU,RL,468)}.items():
    c=np.vstack([T[u],T[l]]);ctr=np.array([c[:,0].min()*.5+c[:,0].max()*.5,0,c[:,2].mean()+.0002]);d2=((c-ctr)[:,[0,2]]**2).sum(1)
    ctr[1]=-.1279 if s=='l' else -.1268;eyes[s]=(ctr,T[ic])
    o1=np.argsort(T[u][:,0]);o2=np.argsort(T[l][:,0]);zu=np.interp(B[:,0],T[u][o1,0],T[u][o1,2]);zl=np.interp(B[:,0],T[l][o2,0],T[l][o2,2])
    ex=np.abs(B[:,0]-ctr[0]);wx=S(.021,.0145,ex);near=(ex<.021)&(B[:,1]<ctr[1]+.004)&(np.abs(B[:,2]-ctr[2])<.03);mid=(zu+zl)/2
    w=np.where(B[:,2]>zu,S(.0125,0,B[:,2]-zu),1)*(B[:,2]>mid)*near*wx
    bl[:,2]-=w*(zu-zl+.0006)
    lim=ctr[1]-np.sqrt(np.maximum((ER+.0009)**2-(bl[:,0]-ctr[0])**2-(bl[:,2]-ctr[2])**2,0));mv=w>.02;bl[mv,1]=np.minimum(bl[mv,1],lim[mv])
def key(n,a): k=body.shape_key_add(name=n);k.data.foreach_set('co',a.astype(np.float32).ravel());k.value=0
key('blink',bl)
g=B.copy();f=S(-.10,-.125,B[:,1]);x=np.abs(B[:,0]);g[:,2]+=.0055*np.exp(-(((x-.032)/.022)**2+((B[:,2]-eye-.019)/.012)**2))*f;key('brow',g)
g=B.copy();mc=T[291];e=np.exp(-(((x-abs(mc[0]))/.013)**2+((B[:,2]-mc[2])/.014)**2))*f;ch=np.exp(-(((x-.042)/.02)**2+((B[:,2]-mc[2]-.03)/.018)**2))*f
g[:,2]+=.0055*e+.0028*ch;g[:,0]+=np.sign(B[:,0])*.0042*e;g[:,1]+=.002*e-.002*ch;key('grin',g)
# ---------- eyes
for s,(c,ic) in eyes.items():
    nu,nv=36,34;Vv,C,F=[],[],[];look=np.array([ic[0]-c[0],0,ic[2]-c[2]]);n=np.array([look[0],-np.sqrt(ER**2-look@look),look[2]])/ER;t=np.cross(n,[0,0,1]);t/=np.linalg.norm(t);b=np.cross(t,n)
    for i in range(nv+1):
        th=np.pi*(i/nv)**1.6
        for j in range(nu):
            a=2*np.pi*j/nu;Vv.append(ER*(np.cos(th)*n+np.sin(th)*(np.cos(a)*t+np.sin(a)*b)));dg=np.degrees(th);r=.75+.5*((j*7)%5)/5
            C.append((.002,.002,.002) if dg<11.5 else (.022*r,.0095*r,.0045*r) if dg<25 else (.010,.006,.005) if dg<28.5 else (.38,.33,.31))
    F=[(i*nu+j,i*nu+(j+1)%nu,(i+1)*nu+(j+1)%nu,(i+1)*nu+j)[::-1] for i in range(nv) for j in range(nu)]
    o=obj('eye_'+s,np.array(Vv)+c,F,mat('eye',.06),np.array(C));bone_group(o,{'head':1})
# ---------- hair
N=nrm(body);x=np.abs(B[:,0]);y=B[:,1];z=B[:,2]
line=eye+.0725-.95*np.maximum(x-.042,0)-.016*S(-.10,-.04,y)-.018*S(-.02,.04,y)
inside=z-line
thick=.0006+.0195*S(0,.040,inside)+.005*S(.04,.08,inside)
pol=[p.vertices[:] for p in body.data.polygons if all(inside[i]>-.001 for i in p.vertices) and all(z[i]>eye for i in p.vertices)]
ids=sorted({i for p in pol for i in p});mp={i:k for k,i in enumerate(ids)}
cap=B[ids]+N[ids]*(thick[ids]*.62)[:,None];hm=mat('hair',.5,color=(.0085,.0070,.0065))
cf=[tuple(mp[i] for i in p) for p in pol];rng=np.random.RandomState(5)
capb=BVHTree.FromPolygons(cap.tolist(),cf);parts=[(list(cap),cf)]
fa=np.array([cap[list(p)].mean(0) for p in cf]);cnt=0;pts=[]
tri=rng.choice(len(cf),22000);cand=[]
for i in tri:
    q=cap[list(cf[i])];w=rng.dirichlet(np.ones(len(q)));cand.append(w@q)
grid={}
for p in cand:
    h=capb.find_nearest(Vector(p));ins=np.interp(0,[0],[0]);d=.0056
    k=tuple((p//d).astype(int));ok=True
    for a in (-1,0,1):
        for b in (-1,0,1):
            for c in (-1,0,1):
                for r in grid.get((k[0]+a,k[1]+b,k[2]+c),[]):
                    if ((p-r)**2).sum()<d*d: ok=False
    if ok: grid.setdefault(k,[]).append(p);pts.append((p,np.array(h[1][:])))
for p,n in pts:
    l=eye+.0725-.95*max(abs(p[0])-.042,0)-.016*S(-.10,-.04,p[1])-.018*S(-.02,.04,p[1]);ins=float(S(0,.03,p[2]-l+.016*S(-.085,-.11,p[1])))
    n=n+rng.randn(3)*.3;n/=np.linalg.norm(n);t=np.cross(n,rng.randn(3));t/=np.linalg.norm(t);b=np.cross(n,t);m=10
    R=rng.uniform(.0026,.0046)*(.55+.45*ins);a=np.linspace(0,rng.uniform(1.0,1.8)*2*np.pi,m)+rng.rand()*6;up=np.linspace(-.002,rng.uniform(.002,.0075)*(.2+.8*ins),m);sh=np.linspace(1,.45,m)
    path=p+np.outer(np.cos(a)*R*sh,t)+np.outer(np.sin(a)*R*sh,b)+np.outer(up,n);parts.append(tube(path,rng.uniform(.0016,.0023)*(.6+.4*ins)*np.linspace(1.15,.55,m),4,False))
hv,hf=join(parts);hair=obj('hair',hv,hf,hm);bone_group(hair,{'head':1});print('curls',len(pts),'hair verts',len(hv))
# ---------- shirt and trousers
bpy.ops.object.select_all(action='DESELECT');suit.select_set(True);bpy.context.view_layer.objects.active=suit;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='LOOSE');bpy.ops.object.mode_set(mode='OBJECT')
pcs=[o for o in bpy.data.objects if o.name.startswith('Human.male_casual')];print([(o.name,co(o)[:,2].min().round(2),co(o)[:,2].max().round(2),len(o.data.vertices)) for o in pcs])
shirtp=[o for o in pcs if co(o)[:,2].max()>1.2];pantsp=[o for o in pcs if o not in shirtp]
def joinobj(l,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active=l[0]
    if len(l)>1: bpy.ops.object.join()
    l[0].name=name;return l[0]
shirt=joinobj(shirtp,'polo');pants=joinobj(pantsp,'trousers')
P=co(shirt);n=nrm(shirt);ax=np.abs(P[:,0]);sg=np.sign(P[:,0]);sl=S(.215,.31,ax);d=np.array([.76,-.13,-.63]);d/=np.linalg.norm(d)
hem=S(1.20,.95,P[:,2])*(1-sl)
P=P+n*(.005+.004*sl+.009*hem)[:,None];P+=(d*np.array([1,1,1]))*np.stack([sg,np.ones_like(sg),np.ones_like(sg)],1)*(sl*.052)[:,None];P[:,2]-=.035*S(1.15,.93,P[:,2])*(1-sl)
P[:,0]+=sg*.010*hem
setco(shirt,P)
s2=shirt.modifiers.new('sub','SUBSURF');s2.levels=1
bpy.context.view_layer.objects.active=shirt;shirt.modifiers.move(1,0);bpy.ops.object.modifier_apply(modifier='sub')
cloth=texmat('polo',None,.86,U+'male_casualsuit06/male_casualsuit06_normal.png',ns=1.7);next(q for q in cloth.node_tree.nodes if q.type=='BSDF_PRINCIPLED').inputs[0].default_value=(.80,.79,.77,1);setmat(shirt,cloth)
sb=bvh(shirt)
def tint(src,dst,fn):
    im=bpy.data.images.load(src);w,h=im.size;a=np.array(im.pixels[:],np.float32).reshape(h,w,4);a[...,:3]=np.clip(fn(a[...,:3]),0,1);q=bpy.data.images.new('t',w,h);q.pixels=a.ravel();q.filepath_raw=os.path.abspath(dst);q.file_format='PNG';q.save()
lumf=lambda a:(a@np.array([.3,.6,.1],np.float32))[...,None]
import glob
print(sorted(os.listdir(U+'shoes01')))
tint(U+'male_casualsuit06/male_casualsuit06_diffuse.png','trousers.png',lambda a:lumf(a)**1.05*np.array([.235,.245,.265])+.035)
sd=[f for f in glob.glob(U+'shoes01/*.png') if 'diff' in f.lower() or 'text' in f.lower()] or glob.glob(U+'shoes01/*.png')
tint(sd[0],'shoes.png',lambda a:lumf(a)**.8*np.array([1.02,.70,.40])*1.05)
setmat(pants,texmat('trousers','trousers.png',.9,U+'male_casualsuit06/male_casualsuit06_normal.png'));setmat(shoes,texmat('shoes','shoes.png',.6))
# ---------- collar, placket, buttons
sl_=[v for v in B if 1.53<v[2]<1.56 and abs(v[0])<.085];cy=np.mean([v[1] for v in sl_]);print('neck axis y',cy)
def ray(tr,th,z0,default):
    dr=Vector((np.sin(th),-np.cos(th),0));best=default;o_=Vector((0,cy,z0));h=tr.ray_cast(o_,dr,.3)
    while h[0] is not None: best=h[3] if best is None or h[3]>best else best;h=(None,)
    return best
def outer(th,z0):
    dr=Vector((np.sin(th),-np.cos(th),0));h=sb.ray_cast(Vector((0,cy,z0))+dr*.5,-dr,.5);return .5-h[3] if h[0] else 0
nth=72;rows=[];g0=.20
for k in range(9):
    r=[]
    for i in range(nth):
        u=i/(nth-1);gap=g0+(.16 if k>2 else .10*(k==0));th=gap+u*(2*np.pi-2*gap);f=.5+.5*np.cos(th);pt=np.exp(-((min(th,2*np.pi-th)-.42)/.34)**2)
        zb=1.548-.050*f**1.3;top=zb+.036;nk=ray(full,th,top,.06) or .06;nk=min(max(nk,.052),.085);nb=min(max(ray(full,th,zb,.065) or .065,.055),.10)
        if k==0: R,zz=nb+.004,zb-.006
        elif k==1: R,zz=nk+.007,top-.004
        elif k==2: R,zz=nk+.0115,top
        else:
            t=(k-2)/6;L=(.050+.024*pt)*t;R=nk+.0125+L*.62;zz=top-.001-L*.80
            q=Vector((np.sin(th)*R,cy-np.cos(th)*R,zz))
            for _ in range(4):
                h=sb.find_nearest(q);dd=(q-h[0]).dot(h[1])
                if dd<.0055: q=q+h[1]*(.0055-dd)
            r.append(tuple(q));continue
        r.append((np.sin(th)*R,cy-np.cos(th)*R,zz))
    rows.append(r)
a=np.array(rows)
for _ in range(5): a[3:,1:-1]=a[3:,1:-1]*.5+(a[3:,:-2]+a[3:,2:])*.25
F=[(k*nth+i,k*nth+i+1,(k+1)*nth+i+1,(k+1)*nth+i)[::-1] for k in range(8) for i in range(nth-1)]
plain=mat('trim',.86,color=(.80,.79,.77))
def solid(o,t):
    m=o.modifiers.new('s','SOLIDIFY');m.thickness=t;m.offset=0;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='s')
collar=obj('collar',a.reshape(-1,3),F,plain);solid(collar,.0032);bone_group(collar,{'neck_01':.25,'spine_03':.75})
def front(xx,zz):
    h=sb.ray_cast(Vector((xx,-1,zz)),Vector((0,1,0)));return h[0][1] if h[0] else -.1
ztop=max(zz for zz in np.arange(1.40,1.56,.004) if sb.ray_cast(Vector((0,-1,zz)),Vector((0,1,0)),.98)[0] is not None and front(0,zz)<cy-.03);print('neckline',ztop)
zs=np.linspace(ztop+.002,ztop-.135,16);xs=np.linspace(-.0155,.0155,5);pv=[(xx,front(xx,min(zz,ztop))-.0022,zz) for zz in zs for xx in xs];pf=[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j)[::-1] for i in range(15) for j in range(4)]
pl=obj('placket',pv,pf,plain);solid(pl,.0026);bone_group(pl,{'spine_03':1})
bt=[]
for zz in (ztop-.030,ztop-.075,ztop-.118):
    m=14;yy=front(0,zz)-.0036;q=[(0,yy-.0014,zz)]+[(np.cos(t)*.0052,yy-.001,zz+np.sin(t)*.0052) for t in np.linspace(0,2*np.pi,m,False)]+[(np.cos(t)*.0056,yy+.002,zz+np.sin(t)*.0056) for t in np.linspace(0,2*np.pi,m,False)]
    bt.append((q,[(0,1+(j+1)%m,1+j)[::-1] for j in range(m)]+[(1+j,1+(j+1)%m,1+m+(j+1)%m,1+m+j)[::-1] for j in range(m)]))
b_=obj('buttons',*join(bt),mat('button',.35,color=(.62,.61,.58)));bone_group(b_,{'spine_03':1})
# ---------- watch, on the left wrist as in the portrait
hb=rig.data.bones['hand_l'];fb=rig.data.bones['lowerarm_l'];w0=np.array(hb.head_local);ax=(w0-np.array(fb.head_local));ax/=np.linalg.norm(ax)
kn=np.array(rig.data.bones['index_01_l'].head_local);pk=np.array(rig.data.bones['pinky_01_l'].head_local);across=kn-pk;dors=np.cross(ax,across);dors-=ax*(dors@ax);dors/=np.linalg.norm(dors);th_=np.array(rig.data.bones['thumb_02_l'].head_local)
if dors[2]<0: dors=-dors
side=np.cross(ax,dors);ctr=w0-ax*.030
def wr(t,off):
    dr=np.cos(t)*dors+np.sin(t)*side;h=bb.ray_cast(Vector(ctr+dr*.12+ax*off),Vector(-dr),.12);return dr,(.12-h[3] if h[0] else .028)
m=40;sv=[];
for i in range(m):
    t=2*np.pi*i/m;dr,r=wr(t,0);r=max(r,.02)+.0012
    wd=.0098
    for off,ad in ((-wd,0),(-wd,.0028),(wd,.0028),(wd,0)): sv.append(ctr+dr*(r+ad)+ax*off)
sf=[(i*4+j,i*4+(j+1)%4,((i+1)%m)*4+(j+1)%4,((i+1)%m)*4+j) for i in range(m) for j in range(4)]
st=obj('strap',sv,sf,mat('strap',.55,color=(.012,.065,.135)),smooth=False);_,r0=wr(0,0);c0=ctr+dors*(r0+.001)
def disc(r,h0,h1,k=48,bev=0):
    q=[c0+dors*h0+ (np.cos(t)*ax+np.sin(t)*side)*r for t in np.linspace(0,2*np.pi,k,False)]+[c0+dors*h1+(np.cos(t)*ax+np.sin(t)*side)*(r-bev) for t in np.linspace(0,2*np.pi,k,False)]
    return q,[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)]+[tuple(range(k,2*k))]
steel=mat('steel',.25,1,(.55,.56,.58))
def box(cu,cv,lu,lv,h0,h1,rot=0):
    e1=np.cos(rot)*ax+np.sin(rot)*side;e2=-np.sin(rot)*ax+np.cos(rot)*side;q=[c0+cu*e1+cv*e2+a*lu*e1+b*lv*e2+dors*h for h in (h0,h1) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    return q,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
W=[st,obj('case',*join([disc(.0235,0,.0090,bev=.0015)]+[disc(.0235,0,.0090,bev=.0015)][:0]+[box(0,.0248,.0024,.002,.003,.0065),box(.008,.0232,.0018,.002,.003,.006),box(-.008,.0232,.0018,.002,.003,.006)]),steel,smooth=False),
 obj('bezel',*disc(.0222,.0090,.0100,bev=.001),mat('bezel',.3,.6,(.012,.014,.02)),smooth=False),obj('dial',*disc(.0186,.0100,.0103),mat('dial',.22,.2,(.035,.07,.16)),smooth=False)]
mk=[box(.0162,0,.0014,.0006,.0103,.0107,t) for t in np.linspace(0,2*np.pi,12,False)]+[box(.0045,0,.0050,.0007,.0106,.0111,2.2),box(.0060,0,.0068,.0005,.0106,.0112,.5)]
W.append(obj('marks',*join(mk),mat('marks',.4,color=(.8,.8,.8)),smooth=False))
def ring(cu,cv,r): 
    q=[];k=20
    for rr in (r,r*.82): q+=[c0+(cu+np.cos(t)*rr)*ax+(cv+np.sin(t)*rr)*side+dors*.0106 for t in np.linspace(0,2*np.pi,k,False)]
    return q,[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)]
W.append(obj('sub',*join([ring(0,.0080,.0048),ring(0,-.0080,.0048),ring(-.0080,0,.0048)]),mat('marks'),smooth=False))
for o in W: 
    bpy.context.view_layer.objects.active=o;o.select_set(True);bone_group(o,{'lowerarm_l':1})
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
for o in (body,shirt,pants,shoes):
    o.parent=rig
print({o.name:len(o.data.vertices) for o in bpy.data.objects if o.type=='MESH'})
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('char.blend'))
J=sys.argv[-1]
shot(os.path.abspath('c0.png'),(0,-2.6,1.66),(0,0,1.655),165,(720,800),(.5,.5,.5),16)
shot(os.path.abspath('c1.png'),(1.5,-2.1,1.68),(0,0,1.655),165,(720,800),(.5,.5,.5),16)
