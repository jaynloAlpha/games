"""Run with Blender --background --factory-startup --python art-source/cat-duel/roll.py.
Render the curled calico's rotating attack from an isolated scene. Run pack-roll.cjs afterwards.
"""
import math
from pathlib import Path
import bpy
from mathutils import Vector

out = Path(__file__).resolve().parents[2] / "target" / "cat-roll"
out.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes.new("Petal Wheel")
bpy.context.window.scene = scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 1
scene.render.resolution_x = scene.render.resolution_y = 352
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.fps = 30
scene.frame_end = 16
camera = bpy.data.cameras.new("Orthographic")
camera.type = 'ORTHO'
camera.ortho_scale = 3.4
scene.camera = bpy.data.objects.new("Camera", camera)
scene.collection.objects.link(scene.camera)
scene.camera.location = (0, -9, 0)
scene.camera.rotation_euler.x = math.pi / 2

def color(hexcode):
    return tuple((int(hexcode[i:i+2],16) / 255) ** 2.2 for i in (0,2,4)) + (1,)

def material(label, light, shade, shell=False):
    mat = bpy.data.materials.new(label)
    if not mat.use_nodes:
        mat.use_nodes = True
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    nodes.clear()
    output = nodes.new('ShaderNodeOutputMaterial')
    geometry = nodes.new('ShaderNodeNewGeometry')
    glow = nodes.new('ShaderNodeEmission')
    if shell:
        glow.inputs[0].default_value = color(light)
        mix = nodes.new('ShaderNodeMixShader')
        link(geometry.outputs['Backfacing'], mix.inputs[0])
        link(nodes.new('ShaderNodeBsdfTransparent').outputs[0], mix.inputs[1])
        link(glow.outputs[0], mix.inputs[2])
        link(mix.outputs[0],output.inputs[0])
    else:
        dot = nodes.new('ShaderNodeVectorMath')
        dot.operation = 'DOT_PRODUCT'
        dot.inputs[1].default_value = (.48,-.42,.79)
        link(geometry.outputs['Normal'],dot.inputs[0])
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'CONSTANT'
        lo, hi = ramp.color_ramp.elements
        lo.color = color(shade)
        hi.position = .18
        hi.color = color(light)
        rim = ramp.color_ramp.elements.new(.88)
        rim.color = tuple(min(v + .12, 1) for v in color(light))
        link(dot.outputs['Value'],ramp.inputs[0])
        link(ramp.outputs[0],glow.inputs[0])
        link(glow.outputs[0],output.inputs[0])
    return mat

ink = material('Ink','241427','241427',True)
black = material('Onyx','352738','211525')
white = material('Ivory','fff4d8','dba887')
orange = material('Ginger','ff993b','ce521d')
pink = material('Sakura','ff5792','b91753')
gold = material('Pollen','ffde37','eb8016')
rose = material('Pads','ff9395','d75055')

def pivot(name, parent=None, at=(0,0,0)):
    obj = bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    return obj

def ball(parent,name,at,radii,mat,angle=0,stroke=.031):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14)
    obj = bpy.context.object
    obj.name = name
    obj.parent = parent
    for vertex in obj.data.vertices:
        for i in range(3):
            vertex.co[i] *= radii[i]
    obj.location = at
    obj.rotation_euler.y = angle
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.update()
    if stroke:
        hull = obj.copy()
        hull.data = obj.data.copy()
        hull.name = name + ' outline'
        for vertex in hull.data.vertices:
            vertex.co += vertex.normal * stroke
        hull.data.materials[0] = ink
        scene.collection.objects.link(hull)
    return obj

root = pivot('Somersault')
head = pivot('Chin tuck',root,(.4,-.44,.42))
ball(root,'Spine',(-.24,.08,0),(.98,.74,1.08),white,-.45)
ball(root,'Black saddle',(-.75,-.15,.45),(.48,.55,.54),black,.47,0)
ball(root,'Ginger saddle',(-.86,-.24,-.12),(.42,.48,.55),orange,-.42,0)
ball(root,'Hind leg',(-.15,-.46,-.61),(.58,.44,.48),orange)
ball(root,'Hind paw',(.38,-.63,-.81),(.38,.32,.29),white,-.18)
ball(root,'Forepaw',(.84,-.37,-.36),(.31,.26,.41),white,.24)
ball(root,'Paw pad',(.89,-.62,-.38),(.14,.04,.10),rose,0,.012)
for x in [-1,0,1]:
    ball(root,'Toe',(.9+x*.105,-.59,-.21+.04*x*x),(.045,.048,.065),rose,0,.008)
tail = pivot('Tail wrap',root,(-.84,-.74,-.36))
ball(tail,'Tail base',(.16,0,-.18),(.26,.22,.47),black,-.56)
ball(tail,'Tail bend',(.58,-.04,-.48),(.47,.24,.24),orange,.2)
ball(tail,'Tail tip',(.99,-.06,-.46),(.31,.21,.23),white,-.35)
ball(head,'Head',(0,0,0),(.74,.59,.64),white)
for side, coat in [(-1,black),(1,orange)]:
    ear = ball(head,'Ear',(side*.47,.02,.43),(.27,.22,.4),coat,side*.4)
    ball(head,'Inner ear',(side*.50,-.13,.5),(.14,.09,.21),rose,side*.4,.014)
    ball(head,'Mask',(side*.37,-.34,.21),(.335,.2,.35),coat,side*.2,0)
    ball(head,'Closed eyes',(side*.3,-.57,-.01),(.157,.038,.035),black,-side*.29,0)
    ball(head,'Cheek',(side*.38,-.493,-.175),(.105,.039,.045),rose,0,0)
    ball(head,'Muzzle',(side*.097,-.58,-.18),(.12,.075,.087),white,0,.016)
ball(head,'Nose',(0,-.66,-.11),(.076,.038,.053),rose,0,.011)
for j in range(5):
    a = math.tau*j/5
    ball(head,'Petal',(-.46+.135*math.sin(a),-.50,.37+.135*math.cos(a)),(.102,.071,.141),pink,a,.014)
ball(head,'Pollen',(-.46,-.59,.37),(.089,.052,.089),gold,0,.014)

for i in range(17):
    phase = math.tau*i/16
    root.rotation_euler = (.19*math.sin(phase),phase,.54*math.cos(phase))
    head.rotation_euler = (.17*math.cos(phase),.13*math.sin(2*phase),-.16*math.sin(phase))
    tail.rotation_euler.y = -.21*math.sin(phase-.7)
    for obj in (root,head,tail):
        obj.keyframe_insert(data_path='rotation_euler',frame=i+1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'calico.blend'),copy=True)
scene.render.filepath = str(out/'wheel-')
bpy.ops.render.render(animation=True,scene=scene.name)
