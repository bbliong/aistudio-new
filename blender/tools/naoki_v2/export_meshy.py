"""Export the Meshy body in rest space for the showcase clips."""
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[3]
rig = bpy.data.objects['ARM_Naoki']
mesh = bpy.data.objects['Naoki Meshy']
rig.data.pose_position = 'REST'
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
mesh.select_set(True)
bpy.context.view_layer.objects.active = mesh
mod = mesh.modifiers.new('Web', 'DECIMATE')
mod.ratio = .19
bpy.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
bpy.ops.object.modifier_apply(modifier=mod.name)
tree=mesh.active_material.node_tree
tex=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
shader.inputs['Emission Strength'].default_value=0
bpy.ops.export_scene.gltf(filepath=str(root/'shared/characters/naoki/naoki_meshy.glb'),
                          use_selection=True, export_animations=False, export_rest_position_armature=True)

