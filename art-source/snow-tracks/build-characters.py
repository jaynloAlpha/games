"""Build the Snow Tracks 3D Ligne Claire characters (WinterRanger + 6 woodland animals).

All characters face -Y in Blender (which maps to +Z in Three.js via glTF +Y-up export,
so rotation.y = atan2(vx, vz) in Three.js faces directly along movement direction).
Saves editable art-source/snow-tracks/characters.blend and exports games/snow-tracks/art/characters.glb.
"""
import math
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

SOURCE_DIR = Path(__file__).resolve().parent
BLEND_OUT = SOURCE_DIR / "characters.blend"
GLB_OUT = SOURCE_DIR.parent.parent / "games" / "snow-tracks" / "art" / "characters.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "SnowTracksCharacters"

char_col = bpy.data.collections.new("Characters")
scene.collection.children.link(char_col)


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def make_mat(name, srgb, roughness=0.92):
    lin = tuple(srgb_to_lin(c) for c in srgb)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    return mat


MATS = {
    "ink": make_mat("CharInk", (0.08, 0.09, 0.12)),
    "parka": make_mat("CharParka", (0.21, 0.25, 0.31)),
    "pants": make_mat("CharPants", (0.16, 0.19, 0.24)),
    "rust": make_mat("CharRust", (0.78, 0.30, 0.18)),
    "ochre": make_mat("CharOchre", (0.86, 0.60, 0.26)),
    "skin": make_mat("CharSkin", (0.95, 0.80, 0.69)),
    "blush": make_mat("CharBlush", (0.88, 0.45, 0.38)),
    "cream": make_mat("CharCream", (0.96, 0.93, 0.86)),
    "ivory_fur": make_mat("CharIvoryFur", (0.965, 0.955, 0.925)),
    "fawn": make_mat("CharFawn", (0.79, 0.49, 0.25)),
    "fox": make_mat("CharFox", (0.88, 0.37, 0.15)),
    "squirrel": make_mat("CharSquirrel", (0.72, 0.29, 0.14)),
    "boar": make_mat("CharBoar", (0.43, 0.28, 0.19)),
    "boar_stripe": make_mat("CharBoarStripe", (0.79, 0.65, 0.47)),
    "snout": make_mat("CharSnout", (0.85, 0.60, 0.53)),
    "boot": make_mat("CharBoot", (0.38, 0.24, 0.14)),
    "comb_red": make_mat("CharCombRed", (0.86, 0.22, 0.17)),
}


class PartBuilder:
    def __init__(self, name):
        self.name = name
        self.parts = {}

    def _bm(self, mat_key):
        if mat_key not in self.parts:
            self.parts[mat_key] = bmesh.new()
        return self.parts[mat_key]

    def _append(self, mat_key, src_bm, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        xf = (
            Matrix.Translation(Vector(loc))
            @ Euler(rot, "XYZ").to_matrix().to_4x4()
            @ Matrix.Diagonal(Vector((*scale, 1.0)))
        )
        bmesh.ops.transform(src_bm, matrix=xf, verts=src_bm.verts)
        bmesh.ops.recalc_face_normals(src_bm, faces=src_bm.faces)
        tmp = bpy.data.meshes.new("_tmp_char")
        src_bm.to_mesh(tmp)
        src_bm.free()
        self._bm(mat_key).from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

    def box(self, mat_key, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.03, z_origin="center"):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            if z_origin == "bottom":
                v.co.z = (v.co.z + 0.5) * sz
            elif z_origin == "top":
                v.co.z = (v.co.z - 0.5) * sz
            else:
                v.co.z *= sz
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES")
        self._append(mat_key, bm, loc=loc, rot=rot)

    def ellipsoid(self, mat_key, rx, ry, rz, loc=(0, 0, 0), rot=(0, 0, 0), segs=12, rings=8):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
        self._append(mat_key, bm, loc=loc, rot=rot, scale=(rx, ry, rz))

    def cone(self, mat_key, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=10):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=depth)
        self._append(mat_key, bm, loc=loc, rot=rot)

    def build(self, parent, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
        combined = bmesh.new()
        mat_keys = list(self.parts.keys())
        for midx, mkey in enumerate(mat_keys):
            pbm = self.parts[mkey]
            tmp = bpy.data.meshes.new("_p")
            pbm.to_mesh(tmp)
            pbm.free()
            for poly in tmp.polygons:
                poly.material_index = midx
                poly.use_smooth = smooth
            combined.from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        mesh = bpy.data.meshes.new(self.name)
        combined.to_mesh(mesh)
        combined.free()
        for mkey in mat_keys:
            mesh.materials.append(MATS[mkey])
        for poly in mesh.polygons:
            poly.use_smooth = smooth
        obj = bpy.data.objects.new(self.name, mesh)
        char_col.objects.link(obj)
        obj.parent = parent
        obj.location = loc
        obj.rotation_euler = rot
        return obj


def make_root(name, loc=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    char_col.objects.link(obj)
    obj.location = loc
    return obj


# ==============================================================================
# 1. WINTER RANGER (小守林人)
# ==============================================================================
def build_ranger(offset):
    root = make_root("WinterRanger", offset)

    # Torso + parka + scarf + rust backpack
    body = PartBuilder("Body")
    body.box("parka", 0.44, 0.34, 0.50, loc=(0, 0, 0.25), bevel=0.08, z_origin="center")
    body.box("cream", 0.46, 0.36, 0.07, loc=(0, 0, 0.02), bevel=0.025)
    body.box("ink", 0.035, 0.36, 0.46, loc=(0, -0.01, 0.25), bevel=0.005)
    # Cozy rust scarf
    body.ellipsoid("rust", 0.21, 0.19, 0.08, loc=(0, -0.02, 0.50))
    body.box("rust", 0.09, 0.06, 0.20, loc=(0.08, -0.18, 0.39), rot=(0.15, 0, -0.1), bevel=0.02)
    # Rust canvas backpack (+Y is back!)
    body.box("rust", 0.33, 0.21, 0.39, loc=(0, 0.22, 0.27), bevel=0.05)
    body.box("ochre", 0.34, 0.22, 0.11, loc=(0, 0.22, 0.42), bevel=0.04)
    body.box("boot", 0.05, 0.24, 0.22, loc=(-0.10, 0.22, 0.36), bevel=0.01)
    body.box("boot", 0.05, 0.24, 0.22, loc=(0.10, 0.22, 0.36), bevel=0.01)
    body_obj = body.build(root, loc=(0, 0, 0.38))

    # Attachment point for carried firewood sticks on backpack
    wood_slot = make_root("WoodCarry", (0, 0.24, 0.50))
    wood_slot.parent = body_obj

    # Hooded Head
    head = PartBuilder("Head")
    head.ellipsoid("parka", 0.23, 0.24, 0.23, loc=(0, 0.02, 0.18))
    head.ellipsoid("cream", 0.20, 0.14, 0.20, loc=(0, -0.08, 0.17))
    head.ellipsoid("skin", 0.155, 0.13, 0.155, loc=(0, -0.11, 0.17))
    head.ellipsoid("blush", 0.032, 0.032, 0.028, loc=(0, -0.235, 0.155))
    head.ellipsoid("ink", 0.024, 0.018, 0.030, loc=(-0.06, -0.22, 0.185))
    head.ellipsoid("ink", 0.024, 0.018, 0.030, loc=(0.06, -0.22, 0.185))
    head.ellipsoid("rust", 0.055, 0.055, 0.055, loc=(0, 0.12, 0.41))
    head.build(body_obj, loc=(0, 0, 0.52))

    # Arms pivoted at shoulders
    for side, sname in ((-1, "ArmL"), (1, "ArmR")):
        arm = PartBuilder(sname)
        arm.box("parka", 0.13, 0.14, 0.30, loc=(0, 0, -0.13), bevel=0.045)
        arm.ellipsoid("ochre", 0.072, 0.082, 0.078, loc=(0, -0.01, -0.30))
        arm.build(body_obj, loc=(side * 0.26, 0.0, 0.43), rot=(0, side * -0.14, 0))

    # Legs pivoted at hips (z = 0.38 -> bottom at z = 0)
    for side, sname in ((-1, "LegL"), (1, "LegR")):
        leg = PartBuilder(sname)
        leg.box("pants", 0.14, 0.15, 0.26, loc=(0, 0, -0.13), bevel=0.04)
        leg.box("boot", 0.16, 0.23, 0.15, loc=(0, -0.03, -0.305), bevel=0.045)
        leg.build(root, loc=(side * 0.11, 0, 0.38))

    return root


# ==============================================================================
# 2. FAWN (小梅花鹿)
# ==============================================================================
def build_fawn(offset):
    root = make_root("Fawn", offset)
    body = PartBuilder("Body")
    body.ellipsoid("fawn", 0.19, 0.34, 0.19, loc=(0, 0, 0))
    body.ellipsoid("cream", 0.15, 0.27, 0.11, loc=(0, -0.02, -0.08))
    # Dappled cream winter spots on back
    for sx, sy, sz in ((-0.10, -0.08, 0.13), (0.10, -0.04, 0.13), (-0.09, 0.10, 0.12), (0.10, 0.13, 0.12), (0.0, 0.02, 0.17)):
        body.ellipsoid("cream", 0.038, 0.048, 0.025, loc=(sx, sy, sz))
    body_obj = body.build(root, loc=(0, 0, 0.44))

    head = PartBuilder("Head")
    head.cone("fawn", 0.10, 0.08, 0.24, loc=(0, -0.04, 0.10), rot=(0.35, 0, 0))
    head.ellipsoid("fawn", 0.125, 0.15, 0.12, loc=(0, -0.11, 0.23))
    head.ellipsoid("fawn", 0.075, 0.12, 0.072, loc=(0, -0.22, 0.20))
    head.ellipsoid("ink", 0.026, 0.024, 0.022, loc=(0, -0.33, 0.21))
    head.ellipsoid("ink", 0.024, 0.024, 0.028, loc=(-0.095, -0.15, 0.25))
    head.ellipsoid("ink", 0.024, 0.024, 0.028, loc=(0.095, -0.15, 0.25))
    head_obj = head.build(body_obj, loc=(0, -0.24, 0.08))

    for side, ename in ((-1, "EarL"), (1, "EarR")):
        ear = PartBuilder(ename)
        ear.ellipsoid("fawn", 0.045, 0.028, 0.11, loc=(side * 0.04, 0, 0.08), rot=(0, side * 0.52, 0))
        ear.ellipsoid("cream", 0.025, 0.018, 0.075, loc=(side * 0.04, -0.012, 0.08), rot=(0, side * 0.52, 0))
        ear.build(head_obj, loc=(side * 0.07, -0.05, 0.30))

    tail = PartBuilder("Tail")
    tail.ellipsoid("fawn", 0.045, 0.08, 0.055, loc=(0, 0.06, 0.03), rot=(0.45, 0, 0))
    tail.ellipsoid("cream", 0.040, 0.07, 0.040, loc=(0, 0.06, 0.01), rot=(0.45, 0, 0))
    tail.build(body_obj, loc=(0, 0.31, 0.06))

    leg_specs = [("LegFL", -0.10, -0.19), ("LegFR", 0.10, -0.19), ("LegBL", -0.10, 0.19), ("LegBR", 0.10, 0.19)]
    for lname, lx, ly in leg_specs:
        leg = PartBuilder(lname)
        leg.cone("fawn", 0.036, 0.052, 0.34, loc=(0, 0, -0.17))
        leg.box("ink", 0.065, 0.082, 0.07, loc=(0, -0.01, -0.355), bevel=0.015)
        leg.build(root, loc=(lx, ly, 0.39))

    return root


# ==============================================================================
# 3. RED FOX (红毛赤狐)
# ==============================================================================
def build_fox(offset):
    root = make_root("RedFox", offset)
    body = PartBuilder("Body")
    body.ellipsoid("fox", 0.17, 0.31, 0.16, loc=(0, 0, 0))
    body.ellipsoid("cream", 0.13, 0.16, 0.13, loc=(0, -0.18, -0.01))
    body_obj = body.build(root, loc=(0, 0, 0.30))

    head = PartBuilder("Head")
    head.ellipsoid("fox", 0.15, 0.15, 0.13, loc=(0, -0.05, 0.10))
    head.ellipsoid("cream", 0.145, 0.11, 0.075, loc=(0, -0.07, 0.06))
    head.cone("fox", 0.085, 0.025, 0.17, loc=(0, -0.19, 0.08), rot=(math.radians(85), 0, 0))
    head.ellipsoid("ink", 0.024, 0.024, 0.022, loc=(0, -0.28, 0.09))
    head.ellipsoid("ink", 0.022, 0.020, 0.025, loc=(-0.075, -0.16, 0.12))
    head.ellipsoid("ink", 0.022, 0.020, 0.025, loc=(0.075, -0.16, 0.12))
    head_obj = head.build(body_obj, loc=(0, -0.23, 0.08))

    for side, ename in ((-1, "EarL"), (1, "EarR")):
        ear = PartBuilder(ename)
        ear.cone("fox", 0.055, 0.012, 0.13, loc=(0, 0, 0.06))
        ear.cone("ink", 0.028, 0.008, 0.055, loc=(0, 0, 0.105))
        ear.build(head_obj, loc=(side * 0.09, -0.03, 0.19), rot=(0, side * 0.22, 0))

    tail = PartBuilder("Tail")
    tail.ellipsoid("fox", 0.105, 0.22, 0.105, loc=(0, 0.18, 0.05), rot=(0.28, 0, 0))
    tail.ellipsoid("cream", 0.088, 0.12, 0.088, loc=(0, 0.34, 0.10), rot=(0.28, 0, 0))
    tail.build(body_obj, loc=(0, 0.26, 0.02))

    for lname, lx, ly in [("LegFL", -0.09, -0.17), ("LegFR", 0.09, -0.17), ("LegBL", -0.09, 0.17), ("LegBR", 0.09, 0.17)]:
        leg = PartBuilder(lname)
        leg.cone("fox", 0.042, 0.052, 0.15, loc=(0, 0, -0.075))
        leg.box("ink", 0.068, 0.085, 0.11, loc=(0, -0.01, -0.185), bevel=0.02)
        leg.build(root, loc=(lx, ly, 0.24))

    return root


# ==============================================================================
# 4. SNOW HARE (白雪兔)
# ==============================================================================
def build_hare(offset):
    root = make_root("SnowHare", offset)
    body = PartBuilder("Body")
    body.ellipsoid("ivory_fur", 0.19, 0.24, 0.18, loc=(0, 0.02, 0))
    body_obj = body.build(root, loc=(0, 0, 0.22))

    head = PartBuilder("Head")
    head.ellipsoid("ivory_fur", 0.145, 0.155, 0.135, loc=(0, -0.04, 0.07))
    head.ellipsoid("blush", 0.024, 0.022, 0.020, loc=(0, -0.19, 0.065))
    head.ellipsoid("ink", 0.023, 0.022, 0.026, loc=(-0.09, -0.12, 0.095))
    head.ellipsoid("ink", 0.023, 0.022, 0.026, loc=(0.09, -0.12, 0.095))
    head_obj = head.build(body_obj, loc=(0, -0.16, 0.09))

    for side, ename in ((-1, "EarL"), (1, "EarR")):
        ear = PartBuilder(ename)
        ear.ellipsoid("ivory_fur", 0.038, 0.024, 0.14, loc=(0, 0, 0.11))
        ear.ellipsoid("ink", 0.028, 0.020, 0.042, loc=(0, 0, 0.225))
        ear.build(head_obj, loc=(side * 0.055, 0.0, 0.16), rot=(-0.18, side * 0.18, 0))

    tail = PartBuilder("Tail")
    tail.ellipsoid("cream", 0.068, 0.068, 0.068, loc=(0, 0.04, 0.02))
    tail.build(body_obj, loc=(0, 0.23, 0.0))

    for side, lname in ((-1, "LegFL"), (1, "LegFR")):
        leg = PartBuilder(lname)
        leg.ellipsoid("ivory_fur", 0.045, 0.065, 0.08, loc=(0, -0.02, -0.06))
        leg.build(root, loc=(side * 0.085, -0.13, 0.14))

    for side, lname in ((-1, "LegBL"), (1, "LegBR")):
        leg = PartBuilder(lname)
        leg.ellipsoid("ivory_fur", 0.065, 0.13, 0.055, loc=(0, -0.03, -0.09))
        leg.build(root, loc=(side * 0.115, 0.09, 0.14))

    return root


# ==============================================================================
# 5. RED SQUIRREL (欧亚红松鼠)
# ==============================================================================
def build_squirrel(offset):
    root = make_root("RedSquirrel", offset)
    body = PartBuilder("Body")
    body.ellipsoid("squirrel", 0.125, 0.135, 0.175, loc=(0, 0, 0.02), rot=(0.22, 0, 0))
    body.ellipsoid("cream", 0.092, 0.085, 0.135, loc=(0, -0.055, 0.01), rot=(0.22, 0, 0))
    # Front paws holding a treasured pine cone!
    body.ellipsoid("squirrel", 0.038, 0.06, 0.038, loc=(-0.07, -0.12, 0.05))
    body.ellipsoid("squirrel", 0.038, 0.06, 0.038, loc=(0.07, -0.12, 0.05))
    body.ellipsoid("boot", 0.052, 0.052, 0.072, loc=(0, -0.155, 0.04), rot=(0.3, 0, 0))
    body_obj = body.build(root, loc=(0, 0, 0.19))

    head = PartBuilder("Head")
    head.ellipsoid("squirrel", 0.11, 0.125, 0.105, loc=(0, -0.03, 0.07))
    head.ellipsoid("ink", 0.018, 0.018, 0.018, loc=(0, -0.15, 0.06))
    head.ellipsoid("ink", 0.021, 0.020, 0.024, loc=(-0.075, -0.09, 0.085))
    head.ellipsoid("ink", 0.021, 0.020, 0.024, loc=(0.075, -0.09, 0.085))
    head_obj = head.build(body_obj, loc=(0, -0.04, 0.16))

    # Iconic winter ear tufts!
    for side, ename in ((-1, "EarL"), (1, "EarR")):
        ear = PartBuilder(ename)
        ear.cone("squirrel", 0.032, 0.006, 0.10, loc=(0, 0, 0.045))
        ear.build(head_obj, loc=(side * 0.068, 0.0, 0.14), rot=(0, side * 0.25, 0))

    # Huge S-curved fluffy plume tail arched up behind back
    tail = PartBuilder("Tail")
    tail.ellipsoid("squirrel", 0.095, 0.11, 0.18, loc=(0, 0.10, 0.14), rot=(-0.35, 0, 0))
    tail.ellipsoid("squirrel", 0.115, 0.125, 0.14, loc=(0, 0.14, 0.30), rot=(0.35, 0, 0))
    tail.build(body_obj, loc=(0, 0.09, -0.06))

    for side, lname in ((-1, "LegBL"), (1, "LegBR")):
        leg = PartBuilder(lname)
        leg.ellipsoid("squirrel", 0.048, 0.095, 0.042, loc=(0, -0.02, -0.06))
        leg.build(root, loc=(side * 0.085, 0.02, 0.10))

    return root


# ==============================================================================
# 6. LITTLE BOAR (小野猪崽)
# ==============================================================================
def build_boar(offset):
    root = make_root("LittleBoar", offset)
    body = PartBuilder("Body")
    body.ellipsoid("boar", 0.20, 0.27, 0.185, loc=(0, 0.02, 0))
    # Cute longitudinal watermelon stripes!
    for sx in (-0.12, -0.045, 0.045, 0.12):
        body.ellipsoid("boar_stripe", 0.022, 0.21, 0.045, loc=(sx, 0.03, 0.135))
    body_obj = body.build(root, loc=(0, 0, 0.25))

    head = PartBuilder("Head")
    head.ellipsoid("boar", 0.155, 0.16, 0.145, loc=(0, -0.04, 0.01))
    head.cone("boar", 0.12, 0.078, 0.14, loc=(0, -0.15, -0.01), rot=(math.radians(86), 0, 0))
    # Flat rooting snout disk + nostrils
    head.ellipsoid("snout", 0.075, 0.032, 0.065, loc=(0, -0.225, -0.015))
    head.ellipsoid("ink", 0.014, 0.016, 0.018, loc=(-0.026, -0.252, -0.015))
    head.ellipsoid("ink", 0.014, 0.016, 0.018, loc=(0.026, -0.252, -0.015))
    head.ellipsoid("ink", 0.021, 0.021, 0.024, loc=(-0.095, -0.11, 0.045))
    head.ellipsoid("ink", 0.021, 0.021, 0.024, loc=(0.095, -0.11, 0.045))
    head_obj = head.build(body_obj, loc=(0, -0.18, 0.02))

    for side, ename in ((-1, "EarL"), (1, "EarR")):
        ear = PartBuilder(ename)
        ear.ellipsoid("boar", 0.042, 0.032, 0.072, loc=(side * 0.02, 0, 0.04), rot=(0.2, side * 0.45, 0))
        ear.build(head_obj, loc=(side * 0.10, -0.02, 0.10))

    tail = PartBuilder("Tail")
    tail.ellipsoid("boar", 0.026, 0.075, 0.026, loc=(0, 0.05, 0.03), rot=(0.55, 0, 0))
    tail.build(body_obj, loc=(0, 0.27, 0.04))

    for lname, lx, ly in [("LegFL", -0.10, -0.13), ("LegFR", 0.10, -0.13), ("LegBL", -0.10, 0.15), ("LegBR", 0.10, 0.15)]:
        leg = PartBuilder(lname)
        leg.box("boar", 0.072, 0.078, 0.14, loc=(0, 0, -0.07), bevel=0.022)
        leg.box("ink", 0.074, 0.084, 0.05, loc=(0, -0.005, -0.15), bevel=0.015)
        leg.build(root, loc=(lx, ly, 0.175))

    return root


# ==============================================================================
# 7. SNOW PTARMIGAN (冬羽雪松鸡)
# ==============================================================================
def build_ptarmigan(offset):
    root = make_root("SnowPtarmigan", offset)
    body = PartBuilder("Body")
    body.ellipsoid("ivory_fur", 0.165, 0.21, 0.155, loc=(0, 0.01, 0), rot=(-0.16, 0, 0))
    body_obj = body.build(root, loc=(0, 0, 0.21))

    head = PartBuilder("Head")
    head.ellipsoid("ivory_fur", 0.105, 0.11, 0.105, loc=(0, -0.02, 0.07))
    head.cone("ink", 0.032, 0.006, 0.075, loc=(0, -0.135, 0.06), rot=(math.radians(88), 0, 0))
    # Signature black eye-lore stripe + red eyebrow comb!
    for side in (-1, 1):
        head.ellipsoid("ink", 0.018, 0.038, 0.020, loc=(side * 0.078, -0.07, 0.072))
        head.ellipsoid("comb_red", 0.018, 0.038, 0.022, loc=(side * 0.072, -0.06, 0.105))
    head.build(body_obj, loc=(0, -0.13, 0.11))

    for side, wname in ((-1, "WingL"), (1, "WingR")):
        wing = PartBuilder(wname)
        wing.ellipsoid("cream", 0.048, 0.165, 0.105, loc=(side * 0.02, 0.03, -0.02), rot=(-0.18, 0, 0))
        wing.build(body_obj, loc=(side * 0.15, 0.0, 0.02))

    tail = PartBuilder("Tail")
    tail.box("ink", 0.14, 0.13, 0.035, loc=(0, 0.06, -0.01), rot=(-0.22, 0, 0), bevel=0.012)
    tail.box("ivory_fur", 0.11, 0.09, 0.035, loc=(0, 0.03, 0.01), rot=(-0.22, 0, 0), bevel=0.012)
    tail.build(body_obj, loc=(0, 0.19, -0.03))

    for side, lname in ((-1, "LegL"), (1, "LegR")):
        leg = PartBuilder(lname)
        leg.box("ivory_fur", 0.062, 0.072, 0.10, loc=(0, 0, -0.05), bevel=0.02)
        leg.box("cream", 0.088, 0.125, 0.035, loc=(0, -0.02, -0.105), bevel=0.015)
        leg.build(root, loc=(side * 0.068, -0.01, 0.12))

    return root


characters = [
    build_ranger((0.0, 0.0, 0.0)),
    build_fawn((1.5, 0.0, 0.0)),
    build_fox((3.0, 0.0, 0.0)),
    build_hare((4.5, 0.0, 0.0)),
    build_squirrel((6.0, 0.0, 0.0)),
    build_boar((7.5, 0.0, 0.0)),
    build_ptarmigan((9.0, 0.0, 0.0)),
]

BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

for c in characters:
    c.location = (0.0, 0.0, 0.0)

GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(GLB_OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=False,
    export_materials="EXPORT",
)
print(f"CHARACTERS_GLB_OK: {GLB_OUT} ({GLB_OUT.stat().st_size} bytes)")
