"""film-quality look: strands, skin, eyes, cloth. exec'd by the shot scripts after opening anim.blend"""
import bpy,os,sys,numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
from common import *
def S(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
Tm=np.load('fitted.npz')['T'];eye=Tm[468][2];chin=Tm[152][2];rig=bpy.data.objects['rig'];body=bpy.data.objects['Human']
rng=np.random.RandomState(11)
def P_(m): return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
def newmat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;return m,m.node_tree,P_(m)
def node(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items(): setattr(n,a,b)
    return n
# ---- skin
def skin():
    m,nt,b=newmat('skin_r');L=nt.links;t=node(nt,'ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath('skin.png'));t.interpolation='Cubic'
    uv=node(nt,'ShaderNodeUVMap');uv.uv_map='UVMap';L.new(uv.outputs[0],t.inputs[0]);hs=node(nt,'ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=1.0;hs.inputs['Value'].default_value=.92;L.new(t.outputs[0],hs.inputs['Color']);L.new(hs.outputs[0],b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value=.16;b.inputs['Subsurface Radius'].default_value=(1,.32,.16);b.inputs['Subsurface Scale'].default_value=.0045
    co=node(nt,'ShaderNodeTexCoord');vo=node(nt,'ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=1150;vo.feature='F1';L.new(co.outputs['Object'],vo.inputs['Vector'])
    no=node(nt,'ShaderNodeTexNoise');no.inputs['Scale'].default_value=420;no.inputs['Detail'].default_value=6;L.new(co.outputs['Object'],no.inputs['Vector'])
    bw=node(nt,'ShaderNodeRGBToBW');L.new(t.outputs[0],bw.inputs[0])
    b1=node(nt,'ShaderNodeBump');b1.inputs['Strength'].default_value=.22;b1.inputs['Distance'].default_value=.00025;L.new(vo.outputs['Distance'],b1.inputs['Height'])
    b2=node(nt,'ShaderNodeBump');b2.inputs['Strength'].default_value=.30;b2.inputs['Distance'].default_value=.0004;L.new(no.outputs[0],b2.inputs['Height']);L.new(b1.outputs[0],b2.inputs['Normal'])
    b3=node(nt,'ShaderNodeBump');b3.inputs['Strength'].default_value=.35;b3.inputs['Distance'].default_value=.0012;L.new(bw.outputs[0],b3.inputs['Height']);L.new(b2.outputs[0],b3.inputs['Normal']);L.new(b3.outputs[0],b.inputs['Normal'])
    n2=node(nt,'ShaderNodeTexNoise');n2.inputs['Scale'].default_value=60;L.new(co.outputs['Object'],n2.inputs['Vector']);mr=node(nt,'ShaderNodeMapRange');mr.inputs['To Min'].default_value=.42;mr.inputs['To Max'].default_value=.60;L.new(n2.outputs[0],mr.inputs[0]);dk=node(nt,'ShaderNodeMapRange');dk.inputs['From Min'].default_value=.02;dk.inputs['From Max'].default_value=.16;dk.inputs['To Min'].default_value=.42;dk.inputs['To Max'].default_value=0;L.new(bw.outputs[0],dk.inputs[0]);ad=node(nt,'ShaderNodeMath');ad.operation='ADD';L.new(mr.outputs[0],ad.inputs[0]);L.new(dk.outputs[0],ad.inputs[1]);L.new(ad.outputs[0],b.inputs['Roughness'])
    b.inputs['Specular IOR Level'].default_value=.42;body.data.materials.clear();body.data.materials.append(m)
# ---- eyes: iris detail + clear wet cornea
def eyes():
    m,nt,b=newmat('eye_r');L=nt.links;a=node(nt,'ShaderNodeVertexColor');a.layer_name='Col';no=node(nt,'ShaderNodeTexNoise');no.inputs['Scale'].default_value=900;no.inputs['Detail'].default_value=4
    mx=node(nt,'ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.35;L.new(a.outputs[0],mx.inputs[1]);L.new(no.outputs[0],mx.inputs[2]);g=node(nt,'ShaderNodeBrightContrast');g.inputs[1].default_value=.1;L.new(mx.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.6;b.inputs['Specular IOR Level'].default_value=.1;b.inputs['Coat Weight'].default_value=.4;b.inputs['Coat Roughness'].default_value=.02;b.inputs['Subsurface Weight'].default_value=.1;b.inputs['Subsurface Scale'].default_value=.002
    for s in 'lr': o=bpy.data.objects['eye_'+s];o.data.materials.clear();o.data.materials.append(m)
# ---- strands
def hairmat(n,mel=.96,rough=.32):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');h=nt.nodes.new('ShaderNodeBsdfHairPrincipled');h.parametrization='MELANIN'
    h.inputs['Melanin'].default_value=mel;h.inputs['Melanin Redness'].default_value=.45;h.inputs['Roughness'].default_value=rough;h.inputs['Radial Roughness'].default_value=.45;h.inputs['Random Roughness'].default_value=.2
    if 'Random Color' in h.inputs:h.inputs['Random Color'].default_value=.12
    nt.links.new(h.outputs[0],o.inputs[0]);return m
def curves(name,pts,rad,m):
    n,k,_=pts.shape;cu=bpy.data.hair_curves.new(name);cu.add_curves([k]*n);cu.attributes['position'].data.foreach_set('vector',pts.astype(np.float32).ravel())
    r=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT');r.data.foreach_set('value',(rad*np.ones((n,k))*np.linspace(1,.35,k)).astype(np.float32).ravel())
    cu.materials.append(m);o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o)
    o.parent=rig;o.parent_type='BONE';o.parent_bone='head';b=rig.data.bones['head'];o.matrix_parent_inverse=(rig.matrix_world@b.matrix_local@Matrix.Translation((0,b.length,0))).inverted();return o
def scalp_samples():
    me=body.data;me.calc_loop_triangles();n=len(me.vertices);B=np.zeros(n*3,np.float32)
    (me.shape_keys.key_blocks[0].data if me.shape_keys else me.vertices).foreach_get('co',B);B=B.reshape(-1,3);N=np.zeros(n*3,np.float32);me.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
    T=np.array([t.vertices[:] for t in me.loop_triangles]);TL=np.array([t.loops[:] for t in me.loop_triangles]);uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers['UVMap'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
    k=B[T][:,:,2].min(1)>1.56;T,TL=T[k],TL[k];ar=np.linalg.norm(np.cross(B[T[:,1]]-B[T[:,0]],B[T[:,2]]-B[T[:,0]]),axis=1)
    M=900000;i=rng.choice(len(T),M,p=ar/ar.sum());w=rng.dirichlet((1,1,1),M);p=(B[T[i]]*w[...,None]).sum(1);nn=(N[T[i]]*w[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);u=(uv[TL[i]]*w[...,None]).sum(1)
    im=bpy.data.images.load(os.path.abspath('skin.png'),check_existing=True);W=im.size[0];px=np.array(im.pixels[:],np.float32).reshape(W,W,4)[...,:3];q=px[np.clip((u[:,1]*W).astype(int),0,W-1),np.clip((u[:,0]*W).astype(int),0,W-1)]
    out=nn[:,1]<.95;return p,nn,q@np.array([.35,.5,.15]),ar.sum()/M
def hair():
    p,n,lum,da=scalp_samples();x=np.abs(p[:,0]);y,z=p[:,1],p[:,2]
    line=eye+.0725-.95*np.maximum(x-.042,0)-.016*S(-.10,-.04,y)-.018*S(-.02,.04,y);ins=z-line
    isear=(x>.0735)&(y>-.078)&(z<eye+.016)&(z>eye-.058)
    hm=hairmat('hair_r',.98,.24)
    def pick(prob,cnt): 
        k=np.where(rng.rand(len(p))<prob*cnt/max(prob.sum(),1))[0];return k
    # --- curls on top, grown in clumps
    a=np.where((ins>-.002)&(z>eye+.03))[0];g=[];grid={};d=.0060
    for i in a[:60000]:
        k=tuple((p[i]//d).astype(int));ok=True
        for u in range(27):
            for r in grid.get((k[0]+u%3-1,k[1]+u//3%3-1,k[2]+u//9-1),[]):
                if ((p[i]-r)**2).sum()<d*d: ok=False;break
            if not ok:break
        if ok: grid.setdefault(k,[]).append(p[i]);g.append(i)
    g=np.array(g);K=26;t=np.linspace(0,1,K);gi=S(-.004,.035,ins[g]);G=len(g)
    dirn=n[g]+rng.randn(G,3)*.28+np.array([0,-.12,-.02]);dirn/=np.linalg.norm(dirn,axis=1,keepdims=True);u=np.cross(dirn,rng.randn(G,3));u/=np.linalg.norm(u,axis=1,keepdims=True);v=np.cross(dirn,u)
    H=(.0030+.0100*gi)*rng.uniform(.75,1.25,G);R=(.0019+.0019*gi)*rng.uniform(.7,1.35,G);turn=rng.uniform(1.5,2.6,G)*(.5+.5*gi)*rng.choice([-1,1],G);ph=rng.rand(G)*6.28
    from mathutils.kdtree import KDTree
    kd=KDTree(G)
    for j,i in enumerate(g): kd.insert(p[i],j)
    kd.balance();s=a[rng.choice(len(a),34000,replace=False)] if len(a)>34000 else a
    c=np.array([kd.find(p[i])[1] for i in s]);J=len(s);off=p[s]-p[g[c]];wob=rng.randn(J,3)*.00042;fz=rng.rand(J)<.02
    an=ph[c][:,None]+turn[c][:,None]*2*np.pi*t**.85+rng.randn(J,1)*.22;Rr=R[c][:,None]*(.25+.75*np.sin(np.pi*np.clip(t*.85+.12,0,1)))*(1+rng.randn(J,1)*.18)
    up=H[c][:,None]*(t**.8)*(1-.18*t**3)*(1+rng.randn(J,1)*.10+.25*fz[:,None])
    Q=p[s][:,None]-off[:,None]*(.55*S(0,.6,t))[None,:,None]+dirn[c][:,None]*up[...,None]+u[c][:,None]*(np.cos(an)*Rr-np.cos(an[:,:1])*Rr[:,:1])[...,None]+v[c][:,None]*(np.sin(an)*Rr-np.sin(an[:,:1])*Rr[:,:1])[...,None]+wob[:,None]*(t[None,:,None]**1.3)
    curves('hair_top',Q,.000062,hm)
    # --- clipped sides and nape
    edge=S(-.092,-.076,y+.35*np.clip(z-eye-.045,0,.05));fade=edge*(.15+.85*S(eye+.0,eye+.050,z))*S(eye-.016,eye+.006,z);nape=S(-.030,-.016,y)*S(eye-.066,eye-.028,z)*(.25+.75*S(eye-.03,eye+.04,z));pr=np.maximum(fade,nape)*(~isear)*(ins<.012)
    k=pick(pr,30000);l=(.0010+.0065*S(eye-.02,eye+.060,z[k]))*rng.uniform(.7,1.2,len(k));dd=n[k]*.55+np.array([0,.55,-.55])+rng.randn(len(k),3)*.16;dd/=np.linalg.norm(dd,axis=1,keepdims=True);tt=np.linspace(0,1,5)
    curves('hair_side',p[k][:,None]+(dd[:,None]*tt[None,:,None]+n[k][:,None]*(.25*tt*(1-tt))[None,:,None])*l[:,None,None],.000045,hm)
    # --- beard follows the density in the portrait itself
    bm=hairmat('beard_r',.93,.38);fr=(z<eye-.055)&(z>chin-.022)&(y<-.045)&(~isear);dk=S(.36,.13,lum)*fr
    k=pick(dk,11000);m_=S(eye-.088,eye-.078,z[k])*S(.036,.030,x[k]);l=np.where(m_>.5,.0056,.0036+.0022*S(chin+.03,chin,z[k]))*rng.uniform(.55,1.25,len(k))
    sx=np.sign(p[k][:,0]);dd=n[k]*.42+np.stack([sx*(.10+.75*m_*S(0,.03,x[k])),-.05*np.ones(len(k)),-np.ones(len(k))],1)+rng.randn(len(k),3)*.20;dd-=n[k]*np.minimum((dd*n[k]).sum(1)-.12,0)[:,None];dd/=np.linalg.norm(dd,axis=1,keepdims=True);bend=rng.randn(len(k),3)*.18
    curves('beard',p[k][:,None]+(dd[:,None]*tt[None,:,None]+bend[:,None]*(tt**2)[None,:,None])*l[:,None,None],.000050,bm)
    # --- brows
    f=(z>eye+.007)&(z<eye+.034)&(y<-.09)&(x>.008)&(x<.058);k=pick(S(.32,.13,lum)*f,1300);sx=np.sign(p[k][:,0]);xx=x[k];o_=S(.012,.024,xx)
    dd=n[k]*.22+np.stack([sx*(.25+.9*o_),.35*o_,.95-1.05*o_-.35*S(.036,.05,xx)],1)+rng.randn(len(k),3)*.13;dd-=n[k]*np.minimum((dd*n[k]).sum(1)-.10,0)[:,None];dd/=np.linalg.norm(dd,axis=1,keepdims=True);l=.0056*rng.uniform(.6,1.15,len(k))
    curves('brows',p[k][:,None]+(dd[:,None]*tt[None,:,None]+n[k][:,None]*(.10*tt*(1-tt))[None,:,None])*l[:,None,None],.000052,bm)
    print('STRANDS top',J,'clumps',G)
# ---- pique knit polo
def cloth(seq,rest):
    o=bpy.data.objects['polo'];o.modifiers.clear();o.vertex_groups.clear()
    m,nt,b=newmat('knit');L=nt.links;b.inputs['Base Color'].default_value=(.80,.795,.78,1);b.inputs['Roughness'].default_value=.93;b.inputs['Sheen Weight'].default_value=.25;b.inputs['Sheen Roughness'].default_value=.5;b.inputs['Subsurface Weight'].default_value=.08;b.inputs['Subsurface Scale'].default_value=.004
    at=node(nt,'ShaderNodeAttribute');at.attribute_name='rest'
    vo=node(nt,'ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=950;vo.inputs['Randomness'].default_value=.25;L.new(at.outputs['Vector'],vo.inputs['Vector']);b1=node(nt,'ShaderNodeBump');b1.inputs['Strength'].default_value=.35;b1.inputs['Distance'].default_value=.0004;L.new(vo.outputs[0],b1.inputs['Height'])
    se=node(nt,'ShaderNodeAttribute');se.attribute_name='seam';b2=node(nt,'ShaderNodeBump');b2.inputs['Strength'].default_value=.9;b2.inputs['Distance'].default_value=.0022;L.new(se.outputs['Fac'],b2.inputs['Height']);L.new(b1.outputs[0],b2.inputs['Normal']);L.new(b2.outputs[0],b.inputs['Normal'])
    a=o.data.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',rest.astype(np.float32).ravel())
    d=np.array([.76,-.13,-.63]);d/=np.linalg.norm(d);q=rest.copy();q[:,0]=np.abs(q[:,0]);al=(q-np.array([.19,-.045,1.47]))@d;arm=q[:,0]>.2
    en=al[arm].max();s_=1-np.exp(-((al-.030)/.0035)**2)*(q[:,0]>.17)-.8*np.exp(-((al-(en-.022))/.0025)**2)*arm;zb=rest[~arm][:,2].min();s_-=.8*np.exp(-((rest[:,2]-zb-.024)/.0025)**2)*(~arm)
    a=o.data.attributes.new('seam','FLOAT','POINT');a.data.foreach_set('value',s_.astype(np.float32))
    o.data.materials.clear();o.data.materials.append(m)
    base=np.zeros(len(o.data.vertices)*3,np.float32)
    for n_ in ('collar','placket','buttons'):
        c=bpy.data.objects[n_];c.modifiers.clear();c.vertex_groups.clear()
        if n_!='buttons': c.data.materials.clear();c.data.materials.append(m);z_=c.data.attributes.new('seam','FLOAT','POINT');z_.data.foreach_set('value',np.ones(len(c.data.vertices),np.float32));r_=c.data.attributes.new('rest','FLOAT_VECTOR','POINT');co_=np.zeros(len(c.data.vertices)*3,np.float32);c.data.vertices.foreach_get('co',co_);r_.data.foreach_set('vector',co_)
    return o
class Bind:
    """collar, placket and buttons ride on the simulated cloth"""
    def __init__(s,o,rest_orig):
        from mathutils.bvhtree import BVHTree
        s.o=o;s.tris=[]; me=o.data;me.calc_loop_triangles();s.T=np.array([t.vertices[:] for t in me.loop_triangles]);bv=BVHTree.FromPolygons(rest_orig.tolist(),s.T.tolist());s.it=[]
        for n_ in ('collar','placket','buttons'):
            c=bpy.data.objects[n_];v=np.zeros(len(c.data.vertices)*3,np.float32);c.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);f=np.array([bv.find_nearest(Vector(x))[2] for x in v]);s.it.append((c,v,s.fr(rest_orig,f),f))
        s.wait=None
    def fr(s,V,f):
        a,b,c=(V[s.T[f][:,i]] for i in range(3));u=b-a;u/=np.linalg.norm(u,axis=1,keepdims=True);n=np.cross(b-a,c-a);n/=np.linalg.norm(n,axis=1,keepdims=True);return (a+b+c)/3,np.stack([u,np.cross(n,u),n],2)
    def set(s,V):
        s.o.data.vertices.foreach_set('co',V.astype(np.float32).ravel());s.o.data.update()
        for c,v,(o0,R0),f in s.it:
            o1,R1=s.fr(V,f);l=np.einsum('nji,nj->ni',R0,v-o0);w=o1+np.einsum('nij,nj->ni',R1,l)
            if c.name=='collar':                                   # average neighbours so the collar stays crisp
                k=len(w)//2
                for _ in range(6):
                    g=w[:72*9].reshape(9,72,3) if len(w)>=72*9*2 else None
                    if g is None:break
                    for h in (0,1):
                        g=w[h*648:(h+1)*648].reshape(9,72,3);g0=v[h*648:(h+1)*648].reshape(9,72,3);dlt=g-g0;dlt[:,1:-1]=dlt[:,1:-1]*.4+(dlt[:,:-2]+dlt[:,2:])*.3;dlt[1:-1]=dlt[1:-1]*.5+(dlt[:-2]+dlt[2:])*.25;w[h*648:(h+1)*648]=(g0+dlt).reshape(-1,3)
            c.data.vertices.foreach_set('co',w.astype(np.float32).ravel());c.data.update()
class ArmHair:
    def __init__(s):
        me=body.data;me.calc_loop_triangles();n=len(me.vertices);B=np.zeros(n*3,np.float32);(me.shape_keys.key_blocks[0].data if me.shape_keys else me.vertices).foreach_get('co',B);B=B.reshape(-1,3);T=np.array([t.vertices[:] for t in me.loop_triangles])
        hw={q:rig.data.bones['hand_'+q].head_local.copy() for q in 'lr'};el={q:rig.data.bones['lowerarm_'+q].head_local.copy() for q in 'lr'};s.T=T;pr=np.zeros(len(T));c=B[T].mean(1);ax=np.zeros((len(T),3))
        for q in 'lr':
            a=np.array(el[q]);b=np.array(hw[q]);L=np.linalg.norm(b-a);d=(b-a)/L;u=(c-a)@d;m=(np.sign(c[:,0])==np.sign(a[0]))&(u>-.03)&(u<L-.004)&(np.abs(c[:,0])>.3);ax[m]=d;pr[m]=1
        nn=np.cross(B[T[:,1]]-B[T[:,0]],B[T[:,2]]-B[T[:,0]]);ar=np.linalg.norm(nn,axis=1);nn/=ar[:,None]+1e-12;pr*=ar*(.25+.75*S(-.3,.6,nn[:,2]));k=rng.choice(len(T),5200,p=pr/pr.sum());w=rng.dirichlet((1,1,1),len(k));s.k,s.w=k,w
        d=ax[k]*.9+np.array([0,.25,-.1])+nn[k]*.28+rng.randn(len(k),3)*.22;d/=np.linalg.norm(d,axis=1,keepdims=True);s.l=rng.uniform(.005,.012,len(k));o,R=s.fr(B);s.dl=np.einsum('nji,nj->ni',R,d);s.nl=np.einsum('nji,nj->ni',R,nn[k])
        s.o=curves('armhair',np.zeros((len(k),6,3)),.000040,hairmat('arm_r',.85,.4));s.o.parent=None;s.o.matrix_world=Matrix.Identity(4)
    def fr(s,V):
        a,b,c=(V[s.T[s.k][:,i]] for i in range(3));u=b-a;u/=np.linalg.norm(u,axis=1,keepdims=True);n=np.cross(b-a,c-a);n/=np.linalg.norm(n,axis=1,keepdims=True);return a*s.w[:,:1]+b*s.w[:,1:2]+c*s.w[:,2:],np.stack([u,np.cross(n,u),n],2)
    def set(s):
        lv=[(m,m.show_viewport) for m in body.modifiers if m.type=='SUBSURF']
        for m,_ in lv:m.show_viewport=False
        bpy.context.view_layer.update();e=body.evaluated_get(bpy.context.evaluated_depsgraph_get());V=np.zeros(len(e.data.vertices)*3,np.float32);e.data.vertices.foreach_get('co',V);o,R=s.fr(V.reshape(-1,3));d=np.einsum('nij,nj->ni',R,s.dl);n=np.einsum('nij,nj->ni',R,s.nl);t=np.linspace(0,1,6)
        Q=o[:,None]+(d[:,None]*t[None,:,None]-n[:,None]*(.22*t**2)[None,:,None])*s.l[:,None,None];s.o.data.attributes['position'].data.foreach_set('vector',Q.astype(np.float32).ravel());s.o.data.update_tag()
def studio(power=1.0):
    sc=bpy.context.scene
    for o in [o for o in sc.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
    def area(loc,tgt,e,sx,sy,c=(1,1,1)):
        l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e*power;l.color=c;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
    k=area((-.35,-2.5,3.0),(0,0,1.55),62,.85,.85,(1,.965,.92))
    f=area((.3,-2.4,1.2),(0,0,1.45),15,1.6,1.2);f.visible_glossy=False
    for sx in (-1,1): r=area((sx*1.0,1.5,1.95),(0,.02,1.6),3.4,.16,1.2,(.95,.98,1))
    w=bpy.data.worlds.get('W') or bpy.data.worlds.new('W');sc.world=w;w.use_nodes=True;b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=(.42,.47,.52,1);b.inputs[1].default_value=.22
def engine(w,h,spp):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=spp;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.02;s.cycles.use_denoising=True;s.render.film_transparent=True;s.view_settings.exposure=0;s.view_settings.view_transform='Standard';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=16;s.render.use_persistent_data=True
    try: s.view_settings.look='Medium High Contrast'
    except Exception as e: print(e)
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
    for d in p.devices:d.use=d.type!='CPU'
    s.cycles.device='GPU'
