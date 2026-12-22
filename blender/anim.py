import bpy,os,sys,numpy as np
from mathutils import Matrix,Vector,Quaternion
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
from common import *
bpy.ops.wm.open_mainfile(filepath='char.blend');rig=bpy.data.objects['rig'];RB=rig.data.bones;sc=bpy.context.scene;sc.render.fps=30
v=lambda *a:Vector(a);H=lambda n:Vector(RB[n].head_local)
def frame(d,s): d=d.normalized();n=(s-d*s.dot(d)).normalized();return Matrix((d,n,d.cross(n))).transposed()
def aim(d0,s0,d1,s1): return frame(d1,s1)@frame(d0,s0).transposed()
def rot(ax,deg): return Matrix.Rotation(np.radians(deg),3,ax)
order=[b.name for b in RB]
HR={}
for s in 'lr':
    w=H('hand_'+s);m=H('middle_01_'+s);d=(m-w).normalized();ac=H('index_01_'+s)-H('pinky_01_'+s);n=d.cross(ac).normalized()
    if n.z<0:n=-n
    HR[s]=(d,n)          # hand direction, dorsal normal at rest
def euler(p=0,y=0,r=0): return rot('Z',y)@rot('X',p)@rot('Y',r)     # pitch fwd(+), yaw, roll
HS=1.16
class Pose:
    def __init__(s): s.D={b:None for b in order};s.off=Vector((0,0,0))
    def chin(s):
        n=H('neck_01');hd=H('head');T_=np.load('fitted.npz')['T'][152];return s.head('neck_01')+s.d('neck_01')@((hd-n)*HS)+s.d('head')@((Vector(T_)-hd)*HS)
    def d(s,b):
        while b and s.D[b] is None: b=RB[b].parent.name if RB[b].parent else None
        return s.D[b] if b else Matrix.Identity(3)
    def head(s,b):
        if RB[b].parent is None: return H(b)
        p=RB[b].parent.name;h=s.head(p)+s.d(p)@(H(b)-H(p));return h+s.off if b=='pelvis' else h
    def ik(s,a,b,c,tgt,pole,hinge):
        A=s.head(a);l1=(H(b)-H(a)).length;l2=(H(c)-H(b)).length;t=Vector(tgt)-A;L=min(t.length,(l1+l2)*.9985);t.normalize();x=(l1*l1-l2*l2+L*L)/(2*L);p=(Vector(pole)-t*Vector(pole).dot(t)).normalized();E=A+t*x+p*np.sqrt(max(l1*l1-x*x,0))
        u=(E-A).normalized();f=(A+t*L-E).normalized();u0=(H(b)-H(a)).normalized();f0=(H(c)-H(b)).normalized();h0=u0.cross(f0);h1=u.cross(f)
        if h0.length<.04: h0=hinge
        if h1.length<.02: h1=t.cross(p)*-1
        s.D[a]=aim(u0,h0,u,h1);s.D[b]=aim(f0,h0,f,h1)
    def arm(s,sd,tgt,pole,hd,dn,curl=(18,22,14),thumb=(8,8),spread=0,twist=.6):
        s.ik('upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,pole,Vector((0,0,1)));d0,n0=HR[sd];Dh=aim(d0,n0,Vector(hd),Vector(dn));s.D['hand_'+sd]=Dh
        f=(s.head('hand_'+sd)-s.head('lowerarm_'+sd)).normalized();a=s.D['lowerarm_'+sd]@n0;b=Dh@n0;a=(a-f*a.dot(f)).normalized();b=(b-f*b.dot(f)).normalized();an=np.arctan2(a.cross(b).dot(f),a.dot(b));s.D['lowerarm_'+sd]=Matrix.Rotation(an*twist,3,f)@s.D['lowerarm_'+sd];s.tw=np.degrees(an)
        for i,fg in enumerate(('index','middle','ring','pinky')):
            M=Dh;c=curl[i] if isinstance(curl[0],(tuple,list)) else curl
            for j in (1,2,3):
                n=f'{fg}_0{j}_{sd}';nx=f'{fg}_0{j+1}_{sd}';dr=(Vector(RB[n].tail_local)-H(n)).normalized();ax=dr.cross(n0).normalized();M=M@Matrix.Rotation(np.radians(-c[j-1]),3,ax);s.D[n]=M
        M=Dh
        for j,c in zip((1,2,3),(0,)+tuple(thumb)):
            n=f'thumb_0{j}_{sd}';dr=(Vector(RB[n].tail_local)-H(n)).normalized();ax=dr.cross(n0).normalized();M=M@Matrix.Rotation(np.radians(-c),3,ax);s.D[n]=M
    def leg(s,sd,ank,toe=0,pitch=0):
        s.ik('thigh_'+sd,'calf_'+sd,'foot_'+sd,ank,Vector((np.sin(np.radians(toe)),-1,0)),Vector((1,0,0)));s.D['foot_'+sd]=euler(pitch,toe);s.D['ball_'+sd]=euler(min(pitch,0) if pitch<0 else 0,toe) if pitch<=0 else euler(max(pitch-30,0)*.3,toe)
    def key(s,f):
        for b in order:
            pb=rig.pose.bones[b];pb.rotation_mode='QUATERNION';R=RB[b].matrix_local.to_3x3();Dp=s.d(RB[b].parent.name) if RB[b].parent else Matrix.Identity(3)
            q=(R.transposed()@Dp.transposed()@s.d(b)@R).to_quaternion();last=getattr(Pose,'q',{}).get(b)
            if last and last.dot(q)<0:q.negate()
            Pose.q=getattr(Pose,'q',{});Pose.q[b]=q.copy();pb.rotation_quaternion=q;pb.keyframe_insert('rotation_quaternion',frame=f)
        pb=rig.pose.bones['pelvis'];pb.location=RB['pelvis'].matrix_local.to_3x3().transposed()@s.off;pb.keyframe_insert('location',frame=f)
W=2*np.pi
AN={s:H('foot_'+s) for s in 'lr'}
def stand(p,t,sway=1,wide=.105,shift=0):
    a=np.sin(W*t);p.off=v(.012*np.sin(W*t)*sway+shift,0,-.006-.004*np.cos(W*2*t)*.5);br=np.sin(W*2*t)
    p.D['pelvis']=euler(0,0,shift*60);p.D['spine_01']=euler(1.0-.5*br,0,-shift*40);p.D['spine_02']=euler(-1-.6*br,0,-shift*30);p.D['spine_03']=euler(-1.5-1.2*br,1.2*a*sway,0)
    for sd,k in (('l',1),('r',-1)):
        p.leg(sd,(k*wide,AN[sd].y+(.02 if sd=='r' else -.03),AN[sd].z),10*k);p.D['clavicle_'+sd]=p.d('spine_03')@rot('Y',k*(.8*br+3))
    p.D['neck_01']=euler(4,1.5*a*sway,0);p.D['head']=euler(1-.6*br,2.5*a*sway,1.0*a*sway)
def rest(p,sd,t,ph=0):
    k=1 if sd=='l' else -1;a=np.sin(W*t+ph);p.arm(sd,(k*(.285+.004*a),-.055+.008*a,.985),(k*.55,1,-.1),(k*.05,-.14,-1),(k*1,-.30,.05),curl=((20,26,16),(26,30,18),(30,34,20),(34,36,22)),thumb=(12,14))
def idle(t): p=Pose();stand(p,t);rest(p,'l',t);rest(p,'r',t,1);return p
def think(t):
    p=Pose();stand(p,t,.6,shift=.012);a=np.sin(W*t);b=np.sin(W*2*t);c=np.maximum(0,np.sin(W*t*1+.8))
    p.D['neck_01']=euler(5,0,0);p.D['head']=euler(-1.5-.8*b,1.0+1.5*a,1.0+1.0*a);z=.004*b
    C=p.chin();p.arm('l',(C.x+.030,C.y-.020,C.z-.118),(.80,.10,-.6),(-.26,.18,.95),(-.16,-.95,.25),curl=((52,86,44),(60,88,44),(66,90,46),(72,90,48)),thumb=(34,26),twist=.75)
    E=p.head('lowerarm_l');p.arm('r',(E.x-.150,E.y-.012,E.z-.045+z*.5),(-1,.10,-.30),(.97,.20,.06),(.05,-.72,-.70),curl=((30,40,24),(34,44,26),(38,48,28),(42,50,30)),thumb=(14,10));return p
def phone(t):
    p=Pose();stand(p,t,.7,shift=-.012);a=np.sin(W*t);b=np.sin(W*2*t);p.D['head']=euler(1,-7+2*a,-3);p.D['neck_01']=euler(4,-4,-1)
    p.arm('r',(-.265+.004*a,-.345,1.400+.007*b),(-.55,.5,-.9),(-.10,-.06,1),(.10,1,.06),curl=((6,14,10),(4,14,10),(6,16,10),(10,18,12)),thumb=(26,30))
    rest(p,'l',t);return p
def wave(t):
    p=Pose();stand(p,t,.6,shift=-.008);a=np.sin(W*3*t);p.D['head']=euler(0,-2,-4-1.5*np.sin(W*t));p.D['clavicle_r']=p.d('spine_03')@rot('Y',-9)
    p.arm('r',(-.385+.035*a,-.200,1.560-.008*abs(a)),(-1,.15,-.75),(-.10+.36*a,-.05,1),(0.06,1,.08),curl=((3,5,3),(2,4,2),(4,6,3),(8,8,4)),thumb=(-8,-4),twist=.8);rest(p,'l',t);return p
def walk(t):
    p=Pose();c=np.cos(W*t);s_=np.sin(W*t);p.off=v(.018*s_,-.01,-.026+.016*np.cos(W*2*t+np.pi*.15));p.D['pelvis']=euler(3,-7*c,2.2*s_)
    p.D['spine_01']=euler(4,-3*c,0);p.D['spine_02']=euler(4,2*c,-.5*s_);p.D['spine_03']=euler(3,7*c,-1.2*s_);p.D['neck_01']=euler(4,3*c,0);p.D['head']=euler(1,1*c,0)
    for sd,k,ph in (('l',1,0),('r',-1,.5)):
        u=(t+ph)%1;st=.60;A=AN[sd]
        if u<st: q=u/st;y=-.27+.54*q;z=0;pi=-20*(1-min(q/.16,1))+ (max(q-.60,0)/.40)**1.5*38;z=.075*(max(q-.62,0)/.38)**1.6
        else: q=(u-st)/(1-st);e=q*q*(3-2*q);y=.27-.54*e;z=.075*(1-q)**1.5+.085*np.sin(np.pi*q)**1.2;pi=38*(1-q)**1.4-20*q**1.5+8*np.sin(np.pi*q)
        p.leg(sd,(k*.080,A.y+y+.02,A.z+z),5*k,pi)
        an=(-1 if sd=='l' else 1)*c;p.arm(sd,(k*(.285-.03*max(-an,0)*0),-.075-.17*max(-an,0)*1+.15*max(an,0),1.000+.055*abs(an)*(1.0 if an<0 else .5)),(k*.4,1,-.15),(k*.02,-.30-.35*max(-an,0)+.2*max(an,0),-1),(k*1,-.2,.05),curl=((30,38,22),(36,42,24),(40,44,26),(44,46,28)),thumb=(18,16))
        p.D['clavicle_'+sd]=p.d('spine_03')
    return p
# phone prop, held in the right palm
d0,n0=HR['r'];pn=-n0;ac=d0.cross(pn);c=H('hand_r')+d0*.098+pn*.0335+ac*.0;w_,h_,r_=.0365,.0765,.011
def rr(w,h,r,z,k=6):
    q=[]
    for cx,cy,a0 in ((w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180),(w-r,-h+r,270)):
        for j in range(k+1): a=np.radians(a0+90*j/k);q.append((cx+r*np.cos(a),cy+r*np.sin(a),z))
    return q
pt=lambda q:[tuple(c+ac*x+d0*y+pn*z) for x,y,z in q]
A=rr(w_-.001,h_-.001,r_,-.0042);B=rr(w_,h_,r_,-.003);C=rr(w_,h_,r_,.003);Dd=rr(w_-.0012,h_-.0012,r_,.0042);n=len(A);Vv=pt(A+B+C+Dd);F=[tuple(range(n))[::-1],tuple(range(3*n,4*n))]+[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(3) for j in range(n)]
def bg(o,b): o.vertex_groups.new(name=b).add(range(len(o.data.vertices)),1,'REPLACE');m=o.modifiers.new('arm','ARMATURE');m.object=rig;o.parent=rig
import bmesh
ph=obj('phone',Vv,F,mat('phone',.25,.6,(.02,.02,.022)),smooth=False);bg(ph,'hand_r')
S_=rr(w_-.0022,h_-.0022,r_-.001,.00435);so=obj('screen',pt(S_),[tuple(range(len(S_)))],mat('screen',.3,color=(1,.97,0)),smooth=False);uv=so.data.uv_layers.new(name='UVMap')
for i,l in enumerate(so.data.loops): x,y,_=S_[l.vertex_index];uv.data[i].uv=((x/(w_-.0022)+1)/2,(y/(h_-.0022)+1)/2)
bg(so,'hand_r')
for o in (ph,so):
    bm=bmesh.new();bm.from_mesh(o.data)
    if o is ph:bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    elif bm.faces[:][0].normal.dot(pn)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(o.data);bm.free()
rig.pose.bones['neck_01'].scale=(HS,)*3
rig.animation_data_create();acts={}
for nme,fn,N,step in (('idle',idle,120,6),('think',think,120,6),('phone',phone,120,6),('wave',wave,60,2),('walk',walk,32,2)):
    a=bpy.data.actions.new(nme);a.use_fake_user=True;rig.animation_data.action=a;Pose.q={}
    for f in range(0,N+1,step): fn(f/N).key(f)
    acts[nme]=a;tr=rig.animation_data.nla_tracks.new();tr.name=nme;st=tr.strips.new(nme,0,a);tr.mute=True
rig.animation_data.action=None
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('anim.blend'))
sh=[('think',10,(0,-4.2,1.3),1.32,70),('phone',10,(0,-4.2,1.3),1.32,70),('wave',4,(0,-4.2,1.3),1.32,70),('idle',0,(0,-6,1.1),.92,75),('walk',0,(4.5,-3.6,1.1),.92,72),('walk',8,(4.5,-3.6,1.1),.92,72)]
sel=sys.argv[-1] if sys.argv[-1].isdigit() else ''
for i,(n_,f,cam,tz,ln) in enumerate(sh):
    if sel and str(i) not in sel: continue
    rig.animation_data.action=acts[n_]
    try: rig.animation_data.action_slot=acts[n_].slots[0]
    except Exception as e: pass
    ph.hide_render=so.hide_render=n_!='phone';sc.frame_set(f);shot(os.path.abspath(f'p{i}.png'),cam,(0,0,tz),ln,(480,640),(.5,.5,.5),10)
