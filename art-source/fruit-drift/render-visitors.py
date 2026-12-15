"""Render the Canvas fallback from the same duck, otter and minnow as WebGL."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

SOURCE = Path(__file__).resolve().parent
ART = SOURCE.parents[1] / 'games' / 'fruit-drift' / 'art'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.render.film_transparent = True
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 192
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('Skylight')
scene.world.color = (.74, .81, .92)
bpy.ops.object.light_add(type='SUN', rotation=(.5, -.42, -.35))
bpy.context.object.data.energy = 2.45
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.type = 'ORTHO'

with bpy.data.libraries.load(str(SOURCE / 'landmarks.blend')) as (src,dest):
    dest.objects = [name for name in src.objects if name.startswith(('Duck','Otter'))]
actors = dest.objects
for obj in actors:
    scene.collection.objects.link(obj)
paw = bpy.data.objects['OtterPaw'].copy()
paw.location.x -= .48
paw.scale.x = -1
scene.collection.objects.link(paw)
actors.append(paw)
with bpy.data.libraries.load(str(SOURCE / 'riverbank.blend')) as (src,dest):
    dest.collections = ['Minnow']
fish = dest.collections[0]
scene.collection.children.link(fish)
for obj in fish.objects:
    obj.location = (0,0,0)

for name, aim, offset, size in [
    ('Duck',(0,-98,.22),(-5,-4,3),1.19),
    ('Otter',(2,-97.8,.18),(-7,-3.5,3.8),1.86),
    ('Minnow',(0,0,0),(5,0,1.1),.84)
]:
    for obj in actors:
        obj.hide_render = not obj.name.startswith(name)
    fish.hide_render = name != 'Minnow'
    cam.location = Vector(aim) + Vector(offset)
    cam.rotation_euler = (-Vector(offset)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale = size
    scene.render.filepath = str(ART / ('visitor-' + name.lower() + '.png'))
    bpy.ops.render.render(write_still=True)
