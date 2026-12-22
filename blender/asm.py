import bpy,sys,os,numpy as np
sys.path.insert(0,'/Users/ammarmontaser/portfolio/blender')
from bl_ext.blender_org.mpfb.services.humanservice import HumanService as H
from bl_ext.blender_org.mpfb.services.locationservice import LocationService as L
bpy.ops.wm.open_mainfile(filepath='base.blend');u=L.get_user_data();o=bpy.data.objects['Human']
for k,a in (('male_casualsuit06','Clothes'),('shoes01','Clothes')):
    H.add_mhclo_asset(f'{u}/clothes/{k}/{k}.mhclo',o,asset_type=a,subdiv_levels=0,material_type='MAKESKIN')
for x in bpy.data.objects: print(x.name,x.type,[m.type for m in x.modifiers],len(x.data.vertices) if x.type=='MESH' else '',len(x.vertex_groups))
new=np.load('fitted.npz')['new'];o.shape_key_clear();o.data.vertices.foreach_set('co',new.astype(np.float32).ravel());o.data.update()
# eyes: sphere fit of the helper eye
for s in 'lr':
    g=o.vertex_groups[f'helper-{s}-eye'].index;c=np.array([v.co[:] for v in o.data.vertices if any(q.group==g and q.weight>.5 for q in v.groups)]);print(s,'eye',c.mean(0),np.ptp(c,axis=0)/2)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('asm.blend'))
# subdivided head+neck+arms for the texture rasteriser
import bmesh
bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index>=13380],context='VERTS')
t=bpy.data.meshes.new('t');bm.to_mesh(t);to=bpy.data.objects.new('t',t);bpy.context.collection.objects.link(to);to.modifiers.new('s','SUBSURF').levels=1
e=to.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
V=np.array([v.co[:] for v in e.vertices]);N=np.array([v.normal[:] for v in e.vertices]);T=np.array([t.vertices[:] for t in e.loop_triangles]);TL=np.array([t.loops[:] for t in e.loop_triangles])
UV=np.zeros(len(e.loops)*2);e.uv_layers[0].data.foreach_get('uv',UV);np.savez('mesh.npz',V=V,N=N,T=T,UV=UV.reshape(-1,2)[TL]);print(V.shape,T.shape)
from common import shot
bpy.data.objects.remove(to)
o.hide_render=False
shot(os.path.abspath('a1.png'),(0,-5,1.25),(0,0,1.2),85,(600,860),(.5,.5,.5),12)
shot(os.path.abspath('a2.png'),(4.6,-2,1.25),(0,0,1.2),85,(600,860),(.5,.5,.5),12)
