import bpy,sys,os,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='base.blend')
s=bpy.context.scene;o=bpy.data.objects['Human']
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(c);c.data.type='ORTHO';c.data.ortho_scale=.44;ctr=1.68
c.location=(0,-3,ctr);c.rotation_euler=(np.pi/2,0,0);s.camera=c
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True
l=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA'));l.data.energy=60;l.data.size=1;l.location=(-.8,-2,2.4);s.collection.objects.link(l);l.rotation_euler=(1.2,0,-.35)
m=bpy.data.materials.new('m');m.use_nodes=True;o.data.materials.clear();o.data.materials.append(m)
next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs[0].default_value=(.5,.3,.2,1)
s.render.engine='CYCLES';s.cycles.samples=12;s.render.resolution_x=s.render.resolution_y=1000;s.render.filepath=os.path.abspath('o.png');s.view_settings.view_transform='Standard'
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
bpy.ops.render.render(write_still=True)
import subprocess
print(subprocess.run(['mpv/bin/python','lm.py','o.png','o'],capture_output=True,text=True).stdout)
L=np.load('o.npy');e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();b=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons])
P=[]
for x,y,z in L:
    X=(x-500)/1000*.44;Z=ctr-(y-500)/1000*.44;h=b.ray_cast(Vector((X,-2,Z)),Vector((0,1,0)))[0];P.append(h[:] if h else (X,np.nan,Z))
np.savez('src.npz',P=np.array(P),L=L,sc=.44/1000)
full=o.data;kb=o.data.shape_keys
print(np.isnan(np.array(P)).any(1).sum(),'missed')
gi={g.index:g.name for g in o.vertex_groups}
for n in ('joint-l-eye','joint-r-eye','joint-head','joint-neck','helper-l-eye'):
    g=o.vertex_groups[n].index;co=np.array([v.co for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]) if 0 else None
