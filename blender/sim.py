# usage: blender -b -P sim.py -- <clip> <frames>   -> cloth_<clip>.npy  (frames, verts, 3)
import bpy,os,sys,numpy as np,time
clip=sys.argv[-2];NF=int(sys.argv[-1])
src=open('anim.py').read();pre=src[:src.index('# phone prop')];exec(pre)          # rig, Pose, clip functions
fn={'idle':idle,'think':think,'phone':phone,'wave':wave,'walk':walk}[clip];period={'walk':32,'wave':60}.get(clip,120);RAMP=36
with bpy.data.libraries.load(os.path.abspath('asm.blend')) as (a,b): b.objects=['Human']
col=b.objects[0];sc.collection.objects.link(col);col.shape_key_clear() if col.data.shape_keys else None
for m in list(col.modifiers): col.modifiers.remove(m)
import bmesh
bm=bmesh.new();bm.from_mesh(col.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index>=13380 or v.co.z<.55 or v.co.z>1.62],context='VERTS');bm.to_mesh(col.data);bm.free()
m=col.modifiers.new('a','ARMATURE');m.object=rig;c=col.modifiers.new('c','COLLISION');col.collision.thickness_outer=.005;col.collision.cloth_friction=.6;col.collision.damping=.6
pants=bpy.data.objects['trousers'];pants.modifiers.new('c','COLLISION');pants.collision.thickness_outer=.004;pants.collision.cloth_friction=6
sh=bpy.data.objects['polo'];P=np.zeros(len(sh.data.vertices)*3,np.float32);sh.data.vertices.foreach_get('co',P);P=P.reshape(-1,3)
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# boxier cut, wider sleeves
x,y,z=P.T;ax=np.abs(x);sl=S(.22,.33,ax);tor=(1-sl)*S(1.42,1.20,z)
P[:,0]+=np.sign(x)*.014*tor*S(.03,.14,ax);P[:,1]+=(y+.045)*.10*tor
d=np.array([.76,-.13,-.63]);d/=np.linalg.norm(d);sg=np.stack([np.sign(x),np.ones_like(x),np.ones_like(x)],1);A=np.array([.19,-.045,1.47]);r=P*sg-A;al=(r@d);rad=r-al[:,None]*d
P+=rad*sg*(.07*sl)[:,None]
sh.data.vertices.foreach_set('co',P.ravel());sh.data.update()
pin=sh.vertex_groups.new(name='pin');n=np.array([.0,-.04,1.52]);rr=np.hypot(P[:,0],P[:,1]+.04)
w=S(1.455,1.505,P[:,2])*S(.150,.112,rr)
for i,k in enumerate(w):
    if k>.01: pin.add([i],float(k),'REPLACE')
cl=sh.modifiers.new('cloth','CLOTH');s=cl.settings;s.quality=7;s.mass=.42;s.air_damping=1.5;s.tension_stiffness=s.compression_stiffness=22;s.shear_stiffness=9;s.bending_stiffness=9;s.tension_damping=s.compression_damping=8;s.shear_damping=8;s.bending_damping=.8;s.vertex_group_mass='pin';s.pin_stiffness=1
q=cl.collision_settings;q.collision_quality=3;q.distance_min=.003;q.use_self_collision=True;q.self_distance_min=.003;q.self_friction=1
cl.point_cache.frame_start=1;cl.point_cache.frame_end=RAMP+NF+20
# rest pose -> clip start -> clip
rig.pose.bones['neck_01'].scale=(HS,)*3
rig.animation_data_create()
for t in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(t)
rig.animation_data.action=bpy.data.actions.new('sim');Pose.q={}
r0=Pose();r0.key(1)
for f in range(0,NF+13,2 if period<100 else 4): fn((f-12)/period).key(RAMP+f)
bpy.context.view_layer.update();sc.frame_start=1;sc.frame_end=RAMP+NF+20
out=[];t0=time.time()
for f in range(1,RAMP+12+NF+1):
    sc.frame_set(f)
    if f>RAMP+12 or f==RAMP+12:
        e=sh.evaluated_get(bpy.context.evaluated_depsgraph_get());a=np.zeros(len(e.data.vertices)*3,np.float32);e.data.vertices.foreach_get('co',a);out.append(a.reshape(-1,3))
    if time.time()-t0>float(os.environ.get('MAXT','100')): print('time cap at',f);break
np.save(f'cloth_{clip}.npy',np.array(out));np.save('cloth_rest.npy',P);print('SIM',clip,np.array(out).shape,round(time.time()-t0,1),'s')
