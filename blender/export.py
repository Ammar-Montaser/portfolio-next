import bpy,os
bpy.ops.wm.open_mainfile(filepath='anim.blend')
rig=bpy.data.objects['rig']
bpy.ops.object.select_all(action='DESELECT')
trim=[bpy.data.objects[n] for n in ('strap','case','bezel','dial','marks','sub','collar','placket','buttons')]
for o in trim:o.select_set(True)
bpy.context.view_layer.objects.active=trim[0];bpy.ops.object.join();trim[0].name='trim'
for t in rig.animation_data.nla_tracks:t.mute=False
keep=[o for o in bpy.data.objects if o.type in('MESH','ARMATURE') and not o.name.startswith('Cube')]
bpy.ops.object.select_all(action='DESELECT')
for o in keep:o.hide_set(False);o.select_set(True)
print([o.name for o in keep])
bpy.ops.export_scene.gltf(filepath=os.path.abspath('ammar_raw.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_morph=True,export_morph_normal=True,export_yup=True,export_image_format='AUTO',export_vertex_color='MATERIAL',export_force_sampling=True,export_frame_step=2)
print('size',os.path.getsize('ammar_raw.glb'))
