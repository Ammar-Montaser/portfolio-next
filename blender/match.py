import bpy,os
bpy.ops.wm.open_mainfile(filepath='anim.blend')
exec(open('real.py').read())
rig=bpy.data.objects['rig'];body=bpy.data.objects['Human'];sc=bpy.context.scene;import time;t0=time.time()
seq=np.load('cloth_think.npy');rest=np.load('cloth_rest.npy');skin();eyes();po=bpy.data.objects['polo'];ro=np.zeros(len(po.data.vertices)*3,np.float32);po.data.vertices.foreach_get('co',ro);b=Bind(po,ro.reshape(-1,3));cloth(seq,rest);hair();b.set(seq[-1])
bpy.data.objects['hair'].hide_render=True;bpy.data.objects['phone'].hide_render=bpy.data.objects['screen'].hide_render=True
for t in rig.animation_data.nla_tracks:t.mute=True
a=bpy.data.actions['think'];rig.animation_data.action=a
try: rig.animation_data.action_slot=a.slots[0]
except Exception:pass
rig.pose.bones['neck_01'].scale=(1.16,)*3
sc.frame_set(0);pb=rig.pose.bones['head'];pb.rotation_quaternion=pb.rotation_quaternion@__import__('mathutils').Quaternion((1,0,0),np.radians(float(os.environ.get('PITCH','0'))));AH=ArmHair();AH.set()
kb=body.data.shape_keys.key_blocks;kb['blink'].value=.27;kb['grin'].value=.08
s2=body.modifiers.new('s','SUBSURF');s2.levels=0;s2.render_levels=1
ss=po.modifiers.new('s','SUBSURF');ss.levels=0;ss.render_levels=1
studio();engine(667,1000,64)
c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(c);sc.camera=c;c.data.sensor_fit='VERTICAL';c.data.sensor_height=24;D=3.2;H_=2000*.000389*1.16;c.data.lens=24*D/H_
bpy.context.view_layer.update();ch=rig.pose.bones['head'].matrix@rig.data.bones['head'].matrix_local.inverted()@Vector(Tm[152]);cx=ch.x+(667-651)*.000451;cz=ch.z-(1000-791)*.000451;c.location=(cx,-D,cz+.06);c.rotation_euler=(Vector((cx,-.1,cz))-c.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=os.path.abspath(os.environ.get('OUT','match.png'));print('setup',time.time()-t0);bpy.ops.render.render(write_still=True);print('render done',time.time()-t0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('match.blend'))
