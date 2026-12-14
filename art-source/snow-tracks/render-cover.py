"""Render the 16:9 Ligne Claire cover illustration (games/snow-tracks/cover.jpg) in Blender 4.0
directly from snow-world.blend and characters.blend using deterministic cel lighting + Freestyle ink."""
import math
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Vector

SOURCE_DIR = Path(__file__).resolve().parent
WORLD_BLEND = SOURCE_DIR / "snow-world.blend"
CHAR_BLEND = SOURCE_DIR / "characters.blend"
COVER_OUT = SOURCE_DIR.parent.parent / "games" / "snow-tracks" / "cover.jpg"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "SnowTracksCover"
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 6
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.cycles.diffuse_bounces = 0
scene.cycles.glossy_bounces = 0
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.filter_size = 1.15
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 93

scene.display_settings.display_device = "sRGB"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

# Freestyle Ligne Claire calligraphy ink
scene.render.use_freestyle = True
scene.render.line_thickness_mode = "ABSOLUTE"
scene.render.line_thickness = 1.45

vl = scene.view_layers[0]
vl.use_freestyle = True
fs = vl.freestyle_settings
fs.crease_angle = math.radians(124.0)
fs.use_culling = True
while len(fs.linesets) > 0:
    fs.linesets.remove(fs.linesets[0])

ink_col = bpy.data.collections.new("InkDiorama")
scene.collection.children.link(ink_col)
ground_col = bpy.data.collections.new("NoInkGround")
scene.collection.children.link(ground_col)

ls_set = fs.linesets.new("CoverInk")
ls = bpy.data.linestyles.new("CoverInkStyle")
ls_set.linestyle = ls
ls_set.select_by_collection = True
ls_set.collection = ink_col
ls_set.collection_negation = "INCLUSIVE"
ls_set.select_silhouette = True
ls_set.select_border = True
ls_set.select_contour = True
ls_set.select_crease = True
ls_set.select_material_boundary = False
ls.color = (0.045, 0.05, 0.065)
ls.thickness = 2.05
ls.caps = "ROUND"
mod_t = ls.thickness_modifiers.new(name="Calli", type="CALLIGRAPHY")
mod_t.orientation = math.radians(38.0)
mod_t.thickness_min = 1.25
mod_t.thickness_max = 2.75
mod_g = ls.geometry_modifiers.new(name="Wobble", type="PERLIN_NOISE_2D")
mod_g.frequency = 18.0
mod_g.amplitude = 0.45

world = bpy.data.worlds.new("CoverSky")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Strength"].default_value = 0.0

# Append assets from snow-world.blend and characters.blend
with bpy.data.libraries.load(str(WORLD_BLEND), link=False) as (data_from, data_to):
    data_to.objects = list(data_from.objects)

with bpy.data.libraries.load(str(CHAR_BLEND), link=False) as (data_from, data_to):
    data_to.objects = list(data_from.objects)

loaded_objs = {o.name: o for o in bpy.data.objects}


# Upgrade all Principled BSDF materials to deterministic zero-noise Ligne Claire cel shaders!
def upgrade_to_cel(mat):
    if not mat.use_nodes:
        return
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if not bsdf:
        return
    base_col = tuple(bsdf.inputs["Base Color"].default_value[:3])
    is_glow = "Window" in mat.name or "Track" in mat.name
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if is_glow:
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*base_col, 1.0)
        em.inputs["Strength"].default_value = 1.0
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    else:
        add = nt.nodes.new("ShaderNodeAddShader")
        diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
        diff.inputs["Color"].default_value = (*base_col, 1.0)
        diff.inputs["Roughness"].default_value = 1.0
        amb = nt.nodes.new("ShaderNodeEmission")
        amb.inputs["Color"].default_value = (base_col[0] * 0.205, base_col[1] * 0.308, base_col[2] * 0.445, 1.0)
        nt.links.new(diff.outputs["BSDF"], add.inputs[0])
        nt.links.new(amb.outputs["Emission"], add.inputs[1])
        nt.links.new(add.outputs["Shader"], out.inputs["Surface"])


for m in list(bpy.data.materials):
    upgrade_to_cel(m)


def clone_hierarchy(root_name, target_col, loc=(0, 0, 0), rot_z=0.0, scale=1.0):
    src = loaded_objs[root_name]

    def _dup(o, parent_new):
        new_o = o.copy()
        target_col.objects.link(new_o)
        new_o.parent = parent_new
        for ch in [c for c in bpy.data.objects if c.parent == o and c != new_o]:
            _dup(ch, new_o)
        return new_o

    # collect original children snapshot first so copies don't recurse
    children_map = {}
    for o in list(bpy.data.objects):
        if o.parent:
            children_map.setdefault(o.parent.name, []).append(o)

    def _dup_safe(o, parent_new):
        new_o = o.copy()
        target_col.objects.link(new_o)
        new_o.parent = parent_new
        for ch in children_map.get(o.name, []):
            _dup_safe(ch, new_o)
        return new_o

    inst = _dup_safe(src, None)
    inst.location = loc
    inst.rotation_euler = (0, 0, rot_z)
    inst.scale = (scale, scale, scale)
    return inst


# Ground Snowfield with clustered ink stippling
def make_snow_ground_mat():
    mat = bpy.data.materials.new("CoverPaperSnow")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    add = nt.nodes.new("ShaderNodeAddShader")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    amb = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.34
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 3.2
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    dr = nt.nodes.new("ShaderNodeValToRGB")
    dr.color_ramp.interpolation = "CONSTANT"
    dr.color_ramp.elements[0].color = (1, 1, 1, 1)
    dr.color_ramp.elements[1].position = 0.085
    dr.color_ramp.elements[1].color = (0, 0, 0, 1)
    nt.links.new(vor.outputs["Distance"], dr.inputs["Fac"])

    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.interpolation = "CONSTANT"
    cr.color_ramp.elements[0].color = (0, 0, 0, 1)
    cr.color_ramp.elements[1].position = 0.61
    cr.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(noise.outputs["Fac"], cr.inputs["Fac"])

    mult = nt.nodes.new("ShaderNodeMath")
    mult.operation = "MULTIPLY"
    nt.links.new(dr.outputs["Color"], mult.inputs[0])
    nt.links.new(cr.outputs["Color"], mult.inputs[1])

    ml = nt.nodes.new("ShaderNodeMixRGB")
    ml.inputs["Color1"].default_value = (0.965, 0.970, 0.978, 1.0)
    ml.inputs["Color2"].default_value = (0.06, 0.07, 0.09, 1.0)
    nt.links.new(mult.outputs["Value"], ml.inputs["Fac"])

    ma = nt.nodes.new("ShaderNodeMixRGB")
    ma.inputs["Color1"].default_value = (0.200, 0.302, 0.438, 1.0)
    ma.inputs["Color2"].default_value = (0.05, 0.07, 0.10, 1.0)
    nt.links.new(mult.outputs["Value"], ma.inputs["Fac"])

    nt.links.new(ml.outputs["Color"], diff.inputs["Color"])
    nt.links.new(ma.outputs["Color"], amb.inputs["Color"])
    nt.links.new(diff.outputs["BSDF"], add.inputs[0])
    nt.links.new(amb.outputs["Emission"], add.inputs[1])
    nt.links.new(add.outputs["Shader"], out.inputs["Surface"])
    return mat


bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=32, y_segments=32, size=36.0)
gm = bpy.data.meshes.new("CoverSnowGround")
bm.to_mesh(gm)
bm.free()
gm.materials.append(make_snow_ground_mat())
go = bpy.data.objects.new("CoverSnowGround", gm)
ground_col.objects.link(go)

# Stage the 16:9 Cover Diorama!
cabin_yaw = math.radians(-32.0)
cabin_pos = Vector((-2.3, 1.25, 0.0))
clone_hierarchy("WarmCabin", ink_col, loc=cabin_pos, rot_z=cabin_yaw, scale=1.0)

# Smoke ribbon billowing from chimney across upper sky
mat_smoke = bpy.data.materials.new("CoverSmoke")
mat_smoke.use_nodes = True
mat_smoke.node_tree.nodes.clear()
s_out = mat_smoke.node_tree.nodes.new("ShaderNodeOutputMaterial")
s_em = mat_smoke.node_tree.nodes.new("ShaderNodeEmission")
s_em.inputs["Color"].default_value = (0.85, 0.87, 0.895, 1.0)
mat_smoke.node_tree.links.new(s_em.outputs["Emission"], s_out.inputs["Surface"])

chim_world = cabin_pos + Euler((0, 0, cabin_yaw)).to_matrix() @ Vector((-0.88, 0.0, 4.66))
bm = bmesh.new()
lv, rv = [], []
for idx in range(26):
    u = idx / 25.0
    dx = 4.6 * (u ** 1.35) + 0.18 * math.sin(u * math.pi * 2.5)
    dy = 0.55 * u
    dz = 3.55 * (1.0 - (1.0 - u) ** 1.7)
    env = math.sin(u * math.pi * 0.88) ** 0.76
    hw = 0.07 + 0.96 * env * (0.65 + 0.35 * u) + 0.07 * math.sin(u * 10.0)
    lv.append(bm.verts.new((dx - hw * 0.55, dy + 0.05, dz + hw * 0.42)))
    rv.append(bm.verts.new((dx + hw * 0.65, dy - 0.05, dz - hw * 0.34)))
for i in range(25):
    bm.faces.new((lv[i], rv[i], rv[i + 1], lv[i + 1]))
ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
for ele in ext["geom"]:
    if isinstance(ele, bmesh.types.BMVert):
        ele.co.y -= 0.06
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
sm = bpy.data.meshes.new("CoverSmokeMesh")
bm.to_mesh(sm)
bm.free()
sm.materials.append(mat_smoke)
so = bpy.data.objects.new("CoverSmoke", sm)
ink_col.objects.link(so)
so.location = chim_world

# Crag rocks & snow pines
clone_hierarchy("CragRockA", ink_col, loc=(-5.8, 1.9, -0.05), rot_z=0.35, scale=1.05)
clone_hierarchy("CragRockB", ink_col, loc=(-4.6, 2.9, -0.05), rot_z=0.15, scale=1.15)
clone_hierarchy("SnowMound", ink_col, loc=(4.4, -2.5, 0.0), rot_z=-0.3, scale=1.0)
clone_hierarchy("FallenLog", ink_col, loc=(-6.5, -3.5, 0.0), rot_z=0.52, scale=0.95)
clone_hierarchy("WoodBundle", ink_col, loc=(0.4, -1.6, 0.0), rot_z=-0.4, scale=1.0)

pines = [
    ("SnowPineTall", (-7.6, 4.5, 0), 0.2, 1.05),
    ("SnowPineSmall", (-5.7, 3.8, 0), 1.1, 1.0),
    ("SnowPineTall", (1.2, 2.8, 0), 0.7, 1.02),
    ("SnowPineMid", (3.0, 0.9, 0), -0.5, 1.06),
    ("SnowPineSmall", (4.8, 2.1, 0), 1.4, 1.02),
    ("SnowPineMid", (6.8, 4.4, 0), 0.3, 1.0),
    ("SnowPineSmall", (5.4, 4.0, 0), -1.0, 0.92),
    ("SnowPineMid", (-8.4, -1.8, 0), 0.9, 0.95),
    ("SnowPineMid", (-3.8, -4.4, 0), -0.4, 0.98),
    ("SnowPineSmall", (-5.1, -5.1, 0), 0.6, 0.92),
    ("SnowPineSmall", (7.6, -1.6, 0), 0.1, 0.96),
]
for ptype, ploc, prot, psc in pines:
    clone_hierarchy(ptype, ink_col, loc=ploc, rot_z=prot, scale=psc)

# Hero WinterRanger + Woodland Animals!
clone_hierarchy("WinterRanger", ink_col, loc=(2.4, -3.6, 0.0), rot_z=math.radians(142.0), scale=1.12)
clone_hierarchy("Fawn", ink_col, loc=(3.8, -4.5, 0.0), rot_z=math.radians(135.0), scale=1.08)
clone_hierarchy("RedFox", ink_col, loc=(-2.7, -4.1, 0.0), rot_z=math.radians(-45.0), scale=1.15)
clone_hierarchy("SnowHare", ink_col, loc=(5.2, -2.9, 0.0), rot_z=math.radians(65.0), scale=1.15)
clone_hierarchy("RedSquirrel", ink_col, loc=(-0.7, -2.5, 0.0), rot_z=math.radians(-25.0), scale=1.18)

# Stamp crisp trails of Ranger bootprints + Fawn hooves + Fox pawprints + Hare hops!
for i in range(13):
    t = (i + 1) / 14.0
    bx = 2.2 + (-1.35 - 2.2) * t + 0.25 * math.sin(t * math.pi * 1.4)
    by = -3.3 + (-0.45 + 3.3) * t
    side = -1 if i % 2 == 0 else 1
    clone_hierarchy("TrackBoot", ground_col, loc=(bx + side * 0.13, by + side * 0.08, 0.01), rot_z=math.radians(42.0), scale=1.05)

for i in range(10):
    t = (i + 1) / 11.0
    fx = 0.8 + (-2.55 - 0.8) * t
    fy = -2.7 + (-4.0 + 2.7) * t - 0.25 * math.sin(t * math.pi)
    clone_hierarchy("TrackFox", ground_col, loc=(fx, fy, 0.01), rot_z=math.radians(-115.0), scale=1.1)

for i in range(7):
    t = (i + 1) / 8.0
    hx = 7.4 + (5.4 - 7.4) * t
    hy = -4.2 + (-3.0 + 4.2) * t + 0.18 * math.sin(t * math.pi)
    clone_hierarchy("TrackHare", ground_col, loc=(hx, hy, 0.01), rot_z=math.radians(55.0), scale=1.1)

# Deterministic Winter Sun
sun_d = bpy.data.lights.new("CoverSun", type="SUN")
sun_d.energy = 5.38
sun_d.color = (1.0, 0.875, 0.700)
sun_d.angle = math.radians(0.05)
sun_o = bpy.data.objects.new("CoverSun", sun_d)
scene.collection.objects.link(sun_o)
sun_o.rotation_euler = Euler((math.radians(64.0), 0.0, math.radians(-104.0)), "XYZ")

# 16:9 Orthographic Isometric Camera
cam_d = bpy.data.cameras.new("CoverCam")
cam_d.type = "ORTHO"
cam_d.ortho_scale = 20.8
cam_o = bpy.data.objects.new("CoverCam", cam_d)
scene.collection.objects.link(cam_o)
cam_o.rotation_euler = Euler((math.radians(56.0), 0.0, 0.0), "XYZ")
fwd = cam_o.rotation_euler.to_matrix() @ Vector((0, 0, -1))
cam_o.location = Vector((-0.3, -0.55, 0.9)) - fwd * 40.0
scene.camera = cam_o

COVER_OUT.parent.mkdir(parents=True, exist_ok=True)
scene.render.filepath = str(COVER_OUT)
bpy.ops.render.render(write_still=True)
print(f"COVER_OK: {COVER_OUT} ({COVER_OUT.stat().st_size} bytes)")
