"""Build the Honk Trail (嘎嘎山道) diorama, characters and props in Blender.

Saves art-source/honk-trail/honk-trail.blend and exports
games/honk-trail/art/scene.glb for the Three.js runtime.

Coordinate convention:
  - Authoring uses Three.js ground coordinates (x, z) in the constants below.
  - Blender is Z-up, front is -Y. Helper bl(x, z, h) maps Three (x, h, z) to Blender.
  - Characters face Blender -Y, which is Three +Z.
"""
import math
import random
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

SOURCE_DIR = Path(__file__).resolve().parent
ROOT = SOURCE_DIR.parent.parent
GLB_OUT = ROOT / "games" / "honk-trail" / "art" / "scene.glb"
BLEND_OUT = SOURCE_DIR / "honk-trail.blend"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "HonkTrail"

col = bpy.data.collections.new("HonkTrail")
scene.collection.children.link(col)

rng = random.Random(38)

# Ground layout in Three.js (x, z) coordinates
FOUNTAIN = (0.25, -0.25)
HIKER = (-2.05, 0.35)
HIKER_YAW = 0.78
GOOSE_START = (-2.50, 2.35)
GOOSE_YAW = 1.08
MAILBOX = (-3.86, 0.28)
LETTER_POS = (-3.80, 0.56, 1.02)
PICNIC = (3.05, 0.22)
BREAD_POS = (2.95, 0.08, 0.22)
FLOWER_BED = (2.60, 1.75)
BIRD_ZONE = (2.60, -2.05)
SHEEP_POS = [(-2.77, -2.94, -0.58), (-3.59, -1.87, 0.64), (-1.78, -2.36, -0.52)]
TREES = [(-4.60, -2.90, 1.0), (4.60, -2.90, 0.82)]
RX, RZ = 6.50, 5.15


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def make_mat(name, srgb, roughness=0.92, metallic=0.0, emissive=None):
    lin = tuple(srgb_to_lin(c) for c in srgb)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emissive is not None:
        elin = tuple(srgb_to_lin(c) for c in emissive)
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*elin, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 1.0
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*elin, 1.0)
    return mat


MATS = {
    "grass": make_mat("MatGrass", (0.49, 0.70, 0.31)),
    "grass_dark": make_mat("MatGrassDark", (0.21, 0.40, 0.17)),
    "grass_light": make_mat("MatGrassLight", (0.55, 0.69, 0.27)),
    "soil": make_mat("MatSoil", (0.43, 0.32, 0.21)),
    "rock_side": make_mat("MatRockSide", (0.34, 0.34, 0.33)),
    "rock": make_mat("MatRock", (0.52, 0.52, 0.51)),
    "stone": make_mat("MatStone", (0.61, 0.57, 0.48)),
    "stone_light": make_mat("MatStoneLight", (0.79, 0.73, 0.59)),
    "stone_dark": make_mat("MatStoneDark", (0.36, 0.34, 0.30)),
    "moss": make_mat("MatMoss", (0.28, 0.45, 0.20)),
    "path": make_mat("MatPath", (0.93, 0.81, 0.58)),
    "path_edge": make_mat("MatPathEdge", (0.64, 0.49, 0.31)),
    "water": make_mat("MatWater", (0.20, 0.49, 0.58)),
    "wood": make_mat("MatWood", (0.55, 0.37, 0.19)),
    "wood_light": make_mat("MatWoodLight", (0.69, 0.50, 0.27)),
    "wood_dark": make_mat("MatWoodDark", (0.33, 0.22, 0.12)),
    "leaf": make_mat("MatLeaf", (0.18, 0.52, 0.34)),
    "leaf_light": make_mat("MatLeafLight", (0.54, 0.74, 0.29)),
    "leaf_dark": make_mat("MatLeafDark", (0.12, 0.36, 0.31)),
    "flower_white": make_mat("MatFlowerWhite", (0.96, 0.93, 0.84)),
    "flower_yellow": make_mat("MatFlowerYellow", (0.98, 0.78, 0.21)),
    "flower_blue": make_mat("MatFlowerBlue", (0.35, 0.51, 0.79)),
    "flower_coral": make_mat("MatFlowerCoral", (0.91, 0.36, 0.25)),
    "stem": make_mat("MatStem", (0.26, 0.40, 0.17)),
    "goose": make_mat("MatGooseWhite", (0.97, 0.95, 0.89)),
    "goose_shade": make_mat("MatGooseShade", (0.80, 0.85, 0.87)),
    "beak": make_mat("MatBeak", (0.97, 0.55, 0.12)),
    "beak_dark": make_mat("MatBeakDark", (0.74, 0.36, 0.09)),
    "eye": make_mat("MatInk", (0.06, 0.07, 0.09)),
    "eye_white": make_mat("MatEyeWhite", (0.98, 0.98, 0.96)),
    "scarf": make_mat("MatScarf", (1.00, 0.20, 0.10)),
    "scarf_dark": make_mat("MatScarfDark", (0.66, 0.15, 0.12)),
    "skin": make_mat("MatSkin", (0.93, 0.70, 0.51)),
    "skin_dark": make_mat("MatSkinDark", (0.82, 0.57, 0.40)),
    "blush": make_mat("MatBlush", (0.86, 0.52, 0.42)),
    "hair": make_mat("MatHair", (0.17, 0.12, 0.09)),
    "shirt": make_mat("MatShirt", (0.90, 0.85, 0.74)),
    "cloak": make_mat("MatCloak", (0.16, 0.46, 0.61)),
    "cloak_light": make_mat("MatCloakLight", (0.46, 0.53, 0.62)),
    "cloak_dark": make_mat("MatCloakDark", (0.25, 0.32, 0.40)),
    "pants": make_mat("MatPants", (0.33, 0.23, 0.15)),
    "boot": make_mat("MatBoot", (0.20, 0.14, 0.11)),
    "hat": make_mat("MatHat", (0.83, 0.46, 0.15)),
    "hat_band": make_mat("MatHatBand", (0.77, 0.24, 0.19)),
    "feather": make_mat("MatHatFeather", (0.88, 0.32, 0.19)),
    "leather": make_mat("MatLeather", (0.44, 0.28, 0.15)),
    "letter": make_mat("MatLetter", (0.96, 0.91, 0.79)),
    "letter_dark": make_mat("MatLetterDark", (0.69, 0.61, 0.47)),
    "wax": make_mat("MatWax", (0.80, 0.16, 0.14)),
    "bread": make_mat("MatBread", (0.86, 0.59, 0.26)),
    "bread_dark": make_mat("MatBreadDark", (0.59, 0.37, 0.15)),
    "cloth_red": make_mat("MatClothRed", (0.90, 0.25, 0.21)),
    "cloth_cream": make_mat("MatClothCream", (0.89, 0.81, 0.66)),
    "wool": make_mat("MatWool", (0.96, 0.94, 0.88)),
    "sheep_face": make_mat("MatSheepFace", (0.22, 0.21, 0.23)),
    "sheep_leg": make_mat("MatSheepLeg", (0.24, 0.21, 0.19)),
    "bird_blue": make_mat("MatBirdBlue", (0.15, 0.51, 0.78)),
    "bird_belly": make_mat("MatBirdBelly", (0.92, 0.84, 0.64)),
    "bird_dark": make_mat("MatBirdDark", (0.18, 0.21, 0.27)),
    "seed": make_mat("MatSeed", (0.63, 0.49, 0.27)),
    "copper": make_mat("MatCopper", (0.13, 0.47, 0.48)),
    "gold": make_mat("MatGold", (1.0, 0.68, 0.16)),
    "foam": make_mat("MatFoam", (0.71, 0.97, 1.0)),
    "slate": make_mat("MatSlate", (0.31, 0.38, 0.49)),
    "rose": make_mat("MatRose", (1.0, 0.42, 0.33)),
    "metal": make_mat("MatMetal", (0.27, 0.29, 0.32)),
    "lamp": make_mat("MatLamp", (0.98, 0.78, 0.35), roughness=0.5, emissive=(0.98, 0.72, 0.28)),
}


def bl(x, z, h=0.0):
    return Vector((x, -z, h))


def bl_xy(x, y):
    """Blender (x, y) for a Three.js ground point (x, z)."""
    return (x, -y)


def make_empty(name, loc, rot=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    col.objects.link(obj)
    obj.empty_display_size = 0.3
    obj.location = loc
    obj.rotation_euler = rot
    if parent is not None:
        obj.parent = parent
    return obj


class PartBuilder:
    def __init__(self):
        self.parts = {}

    def _bm(self, mat_key):
        if mat_key not in self.parts:
            self.parts[mat_key] = bmesh.new()
        return self.parts[mat_key]

    def _append(self, mat_key, bm, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        xf = (
            Matrix.Translation(Vector(loc))
            @ Euler(rot, "XYZ").to_matrix().to_4x4()
            @ Matrix.Diagonal(Vector((*scale, 1.0)))
        )
        bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        tmp = bpy.data.meshes.new("_tmp_part")
        bm.to_mesh(tmp)
        bm.free()
        self._bm(mat_key).from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

    def box(self, mat_key, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z *= sz
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES")
        self._append(mat_key, bm, loc=loc, rot=rot)

    def ellipsoid(self, mat_key, rx, ry, rz, loc=(0, 0, 0), rot=(0, 0, 0), segs=12, rings=8):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
        self._append(mat_key, bm, loc=loc, rot=rot, scale=(rx, ry, rz))

    def ico(self, mat_key, rx, ry, rz, loc=(0, 0, 0), rot=(0, 0, 0), subdiv=1):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
        self._append(mat_key, bm, loc=loc, rot=rot, scale=(rx, ry, rz))

    def cone(self, mat_key, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=10):
        bm = bmesh.new()
        bmesh.ops.create_cone(
            bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=depth
        )
        self._append(mat_key, bm, loc=loc, rot=rot)

    def cyl(self, mat_key, r, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=12, r_top=None):
        self.cone(mat_key, r, r if r_top is None else r_top, depth, loc=loc, rot=rot, segs=segs)

    def add_raw(self, mat_key, verts, faces, recalc=False):
        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in verts]
        bm.verts.ensure_lookup_table()
        for f in faces:
            try:
                bm.faces.new([vs[i] for i in f])
            except ValueError:
                pass
        if recalc:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        tmp = bpy.data.meshes.new("_tmp_raw")
        bm.to_mesh(tmp)
        bm.free()
        self._bm(mat_key).from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

    def build(self, name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
        combined = bmesh.new()
        mat_keys = list(self.parts.keys())
        for midx, mkey in enumerate(mat_keys):
            pbm = self.parts[mkey]
            tmp = bpy.data.meshes.new("_part_mesh")
            pbm.to_mesh(tmp)
            pbm.free()
            for poly in tmp.polygons:
                poly.material_index = midx
                poly.use_smooth = smooth
            combined.from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        mesh = bpy.data.meshes.new(name)
        combined.to_mesh(mesh)
        combined.free()
        for mkey in mat_keys:
            mesh.materials.append(MATS[mkey])
        for poly in mesh.polygons:
            poly.use_smooth = smooth
        obj = bpy.data.objects.new(name, mesh)
        col.objects.link(obj)
        obj.parent = parent
        obj.location = loc
        obj.rotation_euler = rot
        return obj


# ==============================================================================
# Terrain, paths, paving
# ==============================================================================


def terrain_r(theta):
    return (
        1.0
        + 0.055 * math.sin(3 * theta + 0.4)
        + 0.035 * math.sin(5 * theta + 1.7)
        + 0.020 * math.sin(8 * theta + 2.2)
    )


def polar_xy(theta, frac):
    r = terrain_r(theta) * frac
    return (RX * r * math.cos(theta), RZ * r * math.sin(theta))


def build_terrain():
    b = PartBuilder()
    seg, rings = 96, 10
    verts = [(0.0, 0.0, 0.0)]
    for ri in range(1, rings + 1):
        frac = ri / rings
        for si in range(seg):
            th = 2 * math.pi * si / seg
            x, y = polar_xy(th, frac)
            verts.append((x, y, 0.0))
    faces = []
    for si in range(seg):
        faces.append((0, 1 + si, 1 + (si + 1) % seg))
    for ri in range(1, rings):
        a = 1 + (ri - 1) * seg
        b0 = 1 + ri * seg
        for si in range(seg):
            sn = (si + 1) % seg
            faces.append((a + si, b0 + si, b0 + sn, a + sn))
    b.add_raw("grass", verts, faces)

    # Side strata (soil band + rocky cliff), normals outward (CCW ring, top to bottom).
    bands = [
        (0.0, -0.30, 1.0, 1.015, "soil"),
        (-0.30, -0.78, 1.015, 0.975, "rock_side"),
        (-0.78, -1.08, 0.975, 0.88, "stone_dark"),
    ]
    for z0, z1, f0, f1, matkey in bands:
        sv = []
        for (z, frac, jit) in ((z0, f0, 0.0), (z1, f1, 1.0)):
            for si in range(seg):
                th = 2 * math.pi * si / seg
                x, y = polar_xy(th, frac)
                jag = 1.0 + jit * (0.025 * math.sin(th * 9.0 + 1.1) + 0.015 * math.sin(th * 17.0))
                sv.append((x * jag, y * jag, z + jit * 0.02 * math.sin(th * 5.0 + 0.3)))
        sf = []
        for si in range(seg):
            sn = (si + 1) % seg
            sf.append((si, seg + si, seg + sn, sn))
        b.add_raw(matkey, sv, sf)

    # Underside cap
    capv = [(0.0, 0.0, -1.10)]
    for si in range(seg):
        th = 2 * math.pi * si / seg
        x, y = polar_xy(th, 0.88)
        capv.append((x * 0.995, y * 0.995, -1.10))
    capf = [(0, 1 + (si + 1) % seg, 1 + si) for si in range(seg)]
    b.add_raw("rock_side", capv, capf)

    b.build("Terrain", smooth=True)


def catmull(points, steps=14):
    pts = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for s in range(steps):
            t = s / steps
            t2, t3 = t * t, t * t * t
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            out.append((x, z))
    out.append(points[-1])
    return out


def ribbon_faces(samples, width, z, seed=0.0):
    verts = []
    n = len(samples)
    for i, (x, zz) in enumerate(samples):
        if i == 0:
            dx, dz = samples[1][0] - x, samples[1][1] - zz
        elif i == n - 1:
            dx, dz = x - samples[i - 1][0], zz - samples[i - 1][1]
        else:
            dx, dz = samples[i + 1][0] - samples[i - 1][0], samples[i + 1][1] - samples[i - 1][1]
        ln = math.hypot(dx, dz) or 1.0
        nx, nz = -dz / ln, dx / ln
        w = width * (0.5 + 0.035 * math.sin(i * 0.43 + seed))
        # left and right edge in Three (x, z), mapped to Blender (x, -z)
        lx, lz = x + nx * w, zz + nz * w
        rx, rz = x - nx * w, zz - nz * w
        verts.append((lx, -lz, z))
        verts.append((rx, -rz, z))
    faces = []
    for i in range(n - 1):
        a, b, c, d = i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2
        faces.append((d, c, b, a))
    return verts, faces


PATH_DEFS = [
    ([(-4.02,3.6),(-3.16,2.68),(-2.17,2.33),(-1.16,1.73),(-.50,.86)], 1.14, 1.4),
    ([(-1.55,1.97),(-1.94,1.18),(-2.61,.81),(-3.28,.70),(-3.85,.45)], .77, 2.1),
    ([(-1.13,1.66),(.15,1.63),(1.36,1.24),(2.10,.60),(2.93,.38)], .89, 3.2),
    ([(1.64,1.02),(2.04,.15),(1.97,-1.11),(2.55,-2.07)], .60, 4.5)
]

def build_paths():
    edge = PartBuilder()
    top = PartBuilder()
    for layer, (pts, width, seed) in enumerate(PATH_DEFS):
        samples = catmull(pts)
        ev, ef = ribbon_faces(samples, width + 0.11, 0.014 + .002*layer, seed)
        edge.add_raw("path_edge", ev, ef)
        tv, tf = ribbon_faces(samples, width, 0.024 + .002*layer, seed)
        top.add_raw("path", tv, tf)
    edge.build("PathEdges", smooth=True)
    top.build("PathTop", smooth=True)


def build_paving():
    b = PartBuilder()
    for i in range(12):
        ang = i * math.tau / 12 + 0.18 * math.sin(i * 2.3)
        r = 1.86 + 0.15 * math.sin(i * 1.7 + 0.4)
        x = FOUNTAIN[0] + r * math.cos(ang)
        z = FOUNTAIN[1] + r * math.sin(ang)
        sx = 0.30 + 0.08 * math.sin(i * 3.1)
        sz = 0.24 + 0.07 * math.cos(i * 1.9)
        b.ellipsoid(
            "stone_light", sx, sz, 0.035,
            loc=(x, -z, 0.030), rot=(0, 0, ang + 0.4), segs=10, rings=4,
        )
    b.build("PavingStones", smooth=True)


# ==============================================================================
# Fountain
# ==============================================================================


def lathe(profile, segments=32):
    verts, faces = [], []
    for (r, z) in profile:
        for s in range(segments):
            th = 2 * math.pi * s / segments
            verts.append((r * math.cos(th), r * math.sin(th), z))
    for p in range(len(profile) - 1):
        for s in range(segments):
            sn = (s + 1) % segments
            a = p * segments + s
            b = p * segments + sn
            c = (p + 1) * segments + sn
            d = (p + 1) * segments + s
            faces.append((a, b, c, d))
    return verts, faces


def disc(radius, z, segments=48, up=True):
    verts = [(0.0, 0.0, z)]
    for s in range(segments):
        th = 2 * math.pi * s / segments
        verts.append((radius * math.cos(th), radius * math.sin(th), z))
    faces = []
    for s in range(segments):
        a, b = 1 + s, 1 + (s + 1) % segments
        faces.append((0, a, b) if up else (0, b, a))
    return verts, faces


def build_fountain():
    root = make_empty("FountainRoot", bl(*FOUNTAIN))
    b = PartBuilder()
    def turn(mat, profile, count=48):
        b.add_raw(mat, *lathe(profile, count))

    # Offset courses of individual chamfered travertine blocks.
    turn("stone_dark", [(1.48,.01),(1.53,.09),(1.52,.15),(1.37,.20),
                        (1.36,.73),(1.40,.80),(1.19,.85),(1.17,.49)])
    for row, (n,lo,hi,ri,ro) in enumerate([
            (16,.16,.665,1.28,1.41),(16,.66,.91,1.14,1.51)]):
        for i in range(n):
            a = (i+row*.5)*math.tau/n
            verts, faces = [], []
            profile = [(ri+.038,lo),(ro-.04,lo),(ro,lo+.04),(ro,hi-.045),
                       (ro-.045,hi),(ri+.032,hi),(ri,hi-.036),(ri,lo+.03)]
            for j in range(5):
                angle = a + (.009 + j*(math.tau/n-.018)/4)
                for k,(r,h) in enumerate(profile):
                    r += .014*math.sin(i*4.2)
                    verts.append((r*math.cos(angle),r*math.sin(angle),h+.009*math.cos(3*i)))
                    if j:
                        u = (j-1)*8+k
                        v = (j-1)*8+(k+1)%8
                        faces.append((u,u+8,v+8,v))
            faces.extend([tuple(range(8)),tuple(reversed(range(32,40)))])
            mat = ["stone_light","stone","stone_light","letter"][i%4] if row else ["stone","stone_light","stone"][i%3]
            b.add_raw(mat,verts,faces,recalc=True)

    # A turned pedestal and scalloped verdigris bowl with a gilt lip.
    turn("stone_light",[(.46,.65),(.46,.88),(.44,.935),(.33,.985),(.28,1.03),
                        (.20,1.27),(.22,1.41),(.32,1.48),(.39,1.49)])
    turn("gold",[(.26,1.31),(.28,1.34),(.27,1.39),(.2,1.405)])
    turn("copper",[(.24,1.38),(.48,1.47),(.64,1.63),(.66,1.71),(.59,1.72),(.51,1.56)])
    for j in range(14):
        a = j*math.tau/14
        b.ellipsoid("copper",.235,.117,.07,(.44*math.cos(a),.44*math.sin(a),1.48),(0,-.55,a),10,6)
    turn("gold",[(.636,1.66),(.686,1.69),(.686,1.737),(.642,1.77),(.59,1.748)])
    b.add_raw("foam",*disc(.607,1.73))
    turn("copper",[(.245,1.71),(.24,1.82),(.29,1.84),(.29,1.89),(.01,1.89)])
    b.build("Fountain",parent=root)

    # Little weather-vane goose, in profile for the orthographic view.
    statue = PartBuilder()
    statue.ellipsoid("gold",.195,.33,.183,(0,.035,.154),(.07,0,0),20,12)
    for side in (-1,1):
        statue.ellipsoid("lamp",.056,.185,.105,(side*.156,.069,.186),(.27,0,0))
    statue.ellipsoid("gold",.132,.17,.059,(0,.323,.247),(.68,0,0))
    loft(statue,"gold",[(.135,-.149,.14,.145),(.30,-.192,.096,.113),
                        (.47,-.186,.077,.078),(.57,-.216,.105,.10)])
    statue.ellipsoid("gold",.149,.15,.136,(0,-.222,.594))
    statue.ellipsoid("feather",.079,.118,.041,(0,-.40,.592))
    for side in (-1,1):
        statue.ellipsoid("eye",.024,.024,.026,(side*.111,-.306,.633))
    statue.build("SpringGoose",root,(0,0,1.87),(0,0,1.16))

    # Curved streams share their trajectory with the runtime water beads.
    spray = PartBuilder()
    for side in (-1,1):
        vs, fs = [], []
        for i in range(15):
            t = i/14
            x, y = side*(.47+.33*t), -.46-.14*t
            z = 1.745-.91*t*t+.07*math.sin(math.pi*t)
            for j in range(8):
                a = j*math.tau/8
                vs.append((x+.047*math.sin(a)*t,y+.053*math.cos(a),z+.04*math.sin(a)*(1-t)))
                if i:
                    k = 8*(i-1)+j
                    m = 8*(i-1)+(j+1)%8
                    fs.append((k,m,m+8,k+8))
        spray.add_raw("foam",vs,fs,recalc=True)
        spray.ellipsoid("foam",.151,.109,.041,(x,y,.843))
    spray.build("SpringJets", root)
    leaves = PartBuilder()
    for x,y in [(-.78,.21),(-.68,.56),(.69,.38),(-.46,-.71)]:
        leaves.ellipsoid("leaf",.212,.167,.029,(x,y,.842))
        for i in range(6):
            a = math.tau*i/6
            leaves.ellipsoid("rose",.086,.045,.044,(x+.065*math.cos(a),y+.065*math.sin(a),.889),(0,-.44,a),8,4)
        leaves.ellipsoid("flower_yellow",.05,.05,.064,(x,y,.906))
    for a in (-2.62,-.48,1.4):
        for k in range(8):
            ang = a+.09*math.sin(2.5*k)
            r = min(1.53,1.27+.095*k)
            leaves.ellipsoid("leaf" if k%2 else "leaf_light",.128,.09,.059,
                             (r*math.cos(ang),r*math.sin(ang),.943-.089*max(0,k-3)),(0,.41,ang))
    leaves.build("WaterLilies",root)
    w = PartBuilder()
    w.add_raw("water",*disc(1.19,0))
    w.build("FountainWater",root,(0,0,.82))


# ==============================================================================
# Hiker, hat, staff
# ==============================================================================


def build_hiker():
    root = make_empty("HikerRoot", bl(*HIKER), rot=(0, 0, HIKER_YAW))

    for side, nm in ((-1, "HikerLegL"), (1, "HikerLegR")):
        b = PartBuilder()
        # trousers, knee, boot cuff and sole
        b.ellipsoid("pants", 0.090, 0.095, 0.225, loc=(0, 0, -0.16), segs=14, rings=8)
        b.ellipsoid("pants", 0.085, 0.090, 0.145, loc=(0, 0.005, -0.345), segs=12, rings=7)
        b.ellipsoid("pants", 0.075, 0.085, 0.10, loc=(0, -0.01, -0.465), segs=12, rings=7)
        b.box("leather", 0.045, 0.04, 0.24, loc=(0, -0.06, -0.26), rot=(0.05, 0, 0), bevel=0.012)
        b.box("metal", 0.050, 0.030, 0.045, loc=(0, -0.085, -0.25), bevel=0.01)
        b.box("boot", 0.170, 0.265, 0.235, loc=(0, -0.045, -0.535), bevel=0.06)
        b.box("boot", 0.180, 0.280, 0.060, loc=(0, -0.045, -0.635), bevel=0.025)
        b.ellipsoid("boot", 0.095, 0.050, 0.075, loc=(0, -0.165, -0.52), segs=12, rings=6)
        b.cyl("leather", 0.098, 0.065, loc=(0, 0, -0.425), segs=12)
        b.build(nm, parent=root, loc=(side * 0.12, 0, 0.65))

    body = PartBuilder()
    # torso tunic
    body.ellipsoid("shirt", 0.245, 0.175, 0.31, loc=(0, 0, 0.0), segs=20, rings=12)
    body.box("shirt", 0.36, 0.27, 0.30, loc=(0, 0, -0.06), bevel=0.09)
    body.ellipsoid("shirt", 0.29, 0.20, 0.11, loc=(0, 0.01, 0.255), segs=18, rings=8)
    # collar / neckerchief
    body.ellipsoid("scarf", 0.205, 0.185, 0.070, loc=(0, -0.015, 0.335), segs=18, rings=8)
    body.ellipsoid("scarf_dark", 0.17, 0.155, 0.035, loc=(0, -0.02, 0.375), segs=16, rings=6)
    body.ellipsoid("scarf", 0.075, 0.065, 0.070, loc=(0.13, -0.10, 0.30), segs=12, rings=7)
    body.box("scarf", 0.055, 0.032, 0.23, loc=(0.17, -0.13, 0.19), rot=(0.18, 0, -0.22), bevel=0.018)
    for k in range(3):
        body.ellipsoid("scarf", 0.018, 0.018, 0.052, loc=(0.14 + k * 0.035, -0.146, 0.065 - k * 0.012),
                       rot=(0.1, 0, 0.1 * (k - 1)), segs=6, rings=4)
    # cape (custom curved sheet), open at the front
    cape = PartBuilder()
    segs_c = 30
    rows = [
        (0.285, 0.335, 0.200, 0.020),
        (0.150, 0.365, 0.225, 0.035),
        (-0.020, 0.395, 0.245, 0.045),
        (-0.205, 0.435, 0.265, 0.042),
        (-0.385, 0.460, 0.285, 0.030),
        (-0.475, 0.465, 0.290, 0.022),
    ]
    cv = []
    for ri, (zz, rx, ry, y0) in enumerate(rows):
        for i in range(segs_c):
            a = -1.82 + 3.64 * i / (segs_c - 1)
            fold = 1.0 + 0.055 * math.sin(a * 7.0 + ri * 0.9) + (0.035 * math.sin(a * 3.0) if ri == len(rows) - 1 else 0.0)
            hem = 0.045 * math.sin(a * 5.0 + 0.4) if ri == len(rows) - 1 else 0.0
            x = rx * fold * math.sin(a)
            y = y0 + ry * fold * math.cos(a)
            cv.append((x, y, zz + hem))
    cf = []
    for ri in range(len(rows) - 1):
        for i in range(segs_c - 1):
            a = ri * segs_c + i
            b2 = ri * segs_c + i + 1
            c2 = (ri + 1) * segs_c + i + 1
            d2 = (ri + 1) * segs_c + i
            cf.append((a, b2, c2, d2))
    cape.add_raw("cloak", cv, cf, recalc=True)
    # cape shoulder yoke and fold highlights
    body.ellipsoid("cloak", 0.345, 0.230, 0.120, loc=(0, 0.055, 0.265), segs=18, rings=8)
    for a in (-1.25, -0.62, 0.0, 0.62, 1.25):
        fx = 0.40 * math.sin(a)
        fy = 0.05 + 0.245 * math.cos(a)
        body.ellipsoid("cloak_dark", 0.030, 0.040, 0.285, loc=(fx, fy, -0.115),
                       rot=(0.08, 0, -a * 0.38), segs=8, rings=5)
        body.ellipsoid("cloak_light", 0.022, 0.030, 0.235, loc=(fx * 0.94, fy * 0.94 + 0.01, -0.10),
                       rot=(0.08, 0, -a * 0.38), segs=8, rings=5)
    # combine cape into the body mesh (parented to HikerBody later)
    for mk, pbm in cape.parts.items():
        tmp = bpy.data.meshes.new("_cape_tmp")
        pbm.to_mesh(tmp)
        pbm.free()
        body._bm(mk).from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    # front cloak lapels
    body.ellipsoid("cloak_light", 0.070, 0.030, 0.32, loc=(-0.145, -0.172, 0.02), rot=(0.02, 0, 0.10), segs=10, rings=6)
    body.ellipsoid("cloak_light", 0.070, 0.030, 0.32, loc=(0.145, -0.172, 0.02), rot=(0.02, 0, -0.10), segs=10, rings=6)
    for bz in (0.16, 0.04, -0.08, -0.20):
        body.ellipsoid("metal", 0.022, 0.016, 0.022, loc=(0.0, -0.193, bz), segs=8, rings=4)
    # belt, buckle and pouch
    body.box("leather", 0.50, 0.325, 0.065, loc=(0, 0, -0.195), bevel=0.02)
    body.box("leather", 0.095, 0.045, 0.125, loc=(0.02, -0.175, -0.20), bevel=0.02)
    body.box("metal", 0.060, 0.025, 0.080, loc=(0.02, -0.203, -0.20), bevel=0.012)
    body.box("cloth_cream", 0.105, 0.075, 0.14, loc=(-0.29, -0.03, -0.26), rot=(0.05, 0, 0.12), bevel=0.035)
    body.ellipsoid("cloth_cream", 0.075, 0.095, 0.055, loc=(-0.29, -0.03, -0.165), segs=10, rings=5)
    # satchel and strap
    body.box("leather", 0.115, 0.125, 0.225, loc=(0.30, 0.04, -0.135), rot=(0.05, 0.12, -0.10), bevel=0.045)
    body.box("leather", 0.120, 0.130, 0.075, loc=(0.31, 0.04, -0.055), rot=(0.05, 0.12, -0.10), bevel=0.035)
    body.box("metal", 0.035, 0.02, 0.035, loc=(0.31, -0.055, -0.06), bevel=0.008)
    body.box("leather", 0.045, 0.035, 0.44, loc=(0.12, -0.14, 0.08), rot=(0.03, 0.14, 0.42), bevel=0.012)
    body.cyl("wood_light", 0.030, 0.23, loc=(0.34, 0.075, 0.09), rot=(0.30, 0.25, 0.04), segs=8)
    body.cyl("cloth_cream", 0.035, 0.05, loc=(0.34, 0.082, 0.12), rot=(0.30, 0.25, 0.04), segs=8)
    # neck
    body.ellipsoid("skin", 0.09, 0.09, 0.12, loc=(0, -0.005, 0.34), segs=12, rings=7)
    body_obj = body.build("HikerBody", parent=root, loc=(0, 0, 0.92), smooth=True)

    h = PartBuilder()
    h.ellipsoid("skin", 0.185, 0.178, 0.19, loc=(0, -0.005, 0.0), segs=22, rings=13)
    # hair cap, curls, fringe and sideburns
    h.ellipsoid("hair", 0.198, 0.188, 0.165, loc=(0, 0.035, 0.070), segs=20, rings=11)
    h.ellipsoid("hair", 0.150, 0.080, 0.075, loc=(0, -0.135, 0.105), segs=14, rings=8)
    for k in range(6):
        ang = -1.2 + k * 0.48
        h.ellipsoid("hair", 0.068, 0.075, 0.070,
                    loc=(math.sin(ang) * 0.16, 0.04 + math.cos(ang) * 0.12, 0.115 + 0.02 * math.sin(k * 2.1)),
                    segs=10, rings=6)
    for side in (-1, 1):
        h.ellipsoid("hair", 0.045, 0.060, 0.095, loc=(side * 0.165, -0.02, 0.02), segs=10, rings=6)
        h.ellipsoid("skin", 0.040, 0.036, 0.060, loc=(side * 0.190, 0.0, -0.005), segs=10, rings=6)
        # eyes: dark glossy storybook eyes with a catchlight
        h.ellipsoid("eye", 0.029, 0.019, 0.033, loc=(side * 0.066, -0.158, 0.020), segs=12, rings=7)
        h.ellipsoid("eye_white", 0.009, 0.007, 0.011, loc=(side * 0.057, -0.173, 0.030), segs=8, rings=4)
        # brows and rosy cheeks
        h.ellipsoid("hair", 0.055, 0.020, 0.015, loc=(side * 0.067, -0.160, 0.078),
                    rot=(0, 0, -side * 0.16), segs=10, rings=5)
        h.ellipsoid("blush", 0.045, 0.018, 0.030, loc=(side * 0.115, -0.140, -0.040), segs=10, rings=5)
    # nose, smile and chin
    h.ellipsoid("skin_dark", 0.042, 0.058, 0.042, loc=(0, -0.188, -0.028), segs=12, rings=7)
    h.ellipsoid("eye", 0.036, 0.018, 0.016, loc=(-0.020, -0.176, -0.092), rot=(0, 0, 0.18), segs=8, rings=4)
    h.ellipsoid("eye", 0.036, 0.018, 0.016, loc=(0.020, -0.176, -0.092), rot=(0, 0, -0.18), segs=8, rings=4)
    h.ellipsoid("skin_dark", 0.032, 0.022, 0.016, loc=(0, -0.166, -0.118), segs=8, rings=4)
    h_obj = h.build("HikerHead", parent=body_obj, loc=(0, -0.02, 0.50), rot=(-0.34,0,0), smooth=True)
    h_obj.scale = (1.39, 1.39, 1.39)

    for side, nm, rotx in ((-1, "HikerArmL", 0.10), (1, "HikerArmR", -0.78)):
        a = PartBuilder()
        a.ellipsoid("cloak", 0.082, 0.095, 0.18, loc=(0, 0, -0.10), segs=14, rings=8)
        a.ellipsoid("cloak_light", 0.072, 0.082, 0.15, loc=(0, 0.005, -0.22), segs=12, rings=7)
        a.cyl("shirt", 0.072, 0.065, loc=(0, 0, -0.285), segs=12)
        a.ellipsoid("skin", 0.060, 0.066, 0.075, loc=(0, -0.005, -0.345), segs=12, rings=7)
        a.ellipsoid("skin", 0.030, 0.030, 0.050, loc=(side * 0.045, -0.035, -0.325),
                    rot=(0.3, 0, side * 0.5), segs=8, rings=4)
        a.build(nm, parent=body_obj, loc=(side * 0.295, 0, 0.20), rot=(rotx, side * 0.12, 0))

    # Hat (separate movable prop sitting on the head)
    bpy.context.view_layer.update()
    head_world = root.matrix_world @ Vector((0, -0.02, 0.92 + 0.50 + 0.24))
    hat = PartBuilder()
    # wavy brim made from a top and bottom disc
    segs_h = 36
    brim_v = []
    brim_f = []
    for layer, zc in ((0, 0.020), (1, 0.000)):
        brim_v.append((0.0, 0.0, zc + (0.012 if layer == 0 else 0.0)))
        for i in range(segs_h):
            a = math.tau * i / segs_h
            rr = 0.375 + 0.022 * math.sin(a * 3.0 + 0.4) + 0.012 * math.sin(a * 7.0)
            zz = zc + 0.020 * math.sin(a * 3.0 + 0.8) - (0.015 if layer == 1 else 0.0)
            brim_v.append((rr * math.cos(a), rr * math.sin(a), zz))
    for i in range(segs_h):
        j = (i + 1) % segs_h
        brim_f.append((0, 1 + i, 1 + j))
        off = 1 + segs_h
        brim_f.append((off, off + 1 + j, off + 1 + i))
        brim_f.append((1 + i, off + 1 + i, off + 1 + j, 1 + j))
    hat.add_raw("hat", brim_v, brim_f)
    # crown with pinched top and dent
    hat.cyl("hat", 0.200, 0.200, loc=(0, 0, 0.13), segs=24, r_top=0.165)
    hat.ellipsoid("hat", 0.170, 0.160, 0.065, loc=(0, 0, 0.245), segs=20, rings=8)
    hat.ellipsoid("hat", 0.070, 0.075, 0.035, loc=(0.0, 0.0, 0.285), segs=12, rings=5)
    hat.cyl("hat_band", 0.205, 0.052, loc=(0, 0, 0.065), segs=22)
    hat.ellipsoid("metal", 0.036, 0.020, 0.036, loc=(0.175, -0.105, 0.070), segs=10, rings=5)
    # two feathers and a little leaf
    hat.ellipsoid("feather", 0.030, 0.135, 0.018, loc=(0.255, 0.020, 0.225), rot=(0.25, 0.35, -0.62), segs=10, rings=5)
    hat.ellipsoid("feather", 0.022, 0.100, 0.014, loc=(0.232, 0.070, 0.200), rot=(0.35, 0.10, -0.78), segs=8, rings=4)
    hat.cyl("hat_band", 0.011, 0.22, loc=(0.235, 0.0, 0.145), rot=(0.15, 0.0, 0.55), segs=6)
    hat.ellipsoid("leaf", 0.045, 0.022, 0.012, loc=(0.205, -0.065, 0.095), rot=(0.2, 0.9, 0.4), segs=8, rings=4)
    hat.build(
        "PropHat",
        loc=(head_world.x, head_world.y, head_world.z - 0.005),
        rot=(-0.38, 0, HIKER_YAW + 0.04),
        smooth=True,
    )

    bpy.data.objects["PropHat"].scale = (1.22, 1.22, 1.22)

    # Staff, parented to hiker root so it turns with him
    staff = PartBuilder()
    staff.cyl("wood", 0.040, 1.62, loc=(0, 0, 0.81), segs=10, r_top=0.050)
    staff.cyl("wood_dark", 0.046, 0.24, loc=(0, 0, 0.86), segs=10)
    for k in range(4):
        staff.cyl("leather", 0.052, 0.030, loc=(0, 0, 0.78 + k * 0.055), segs=10)
    staff.cyl("wood", 0.050, 0.26, loc=(0.020, 0.0, 1.54), rot=(0.0, 0.28, 0.0), segs=10, r_top=0.026)
    staff.cyl("wood", 0.038, 0.24, loc=(-0.055, 0.0, 1.55), rot=(0.0, -0.36, 0.0), segs=9, r_top=0.020)
    staff.ellipsoid("wood", 0.085, 0.075, 0.060, loc=(0.015, 0.0, 1.68), segs=12, rings=6)
    staff.ellipsoid("wood_dark", 0.045, 0.045, 0.055, loc=(0.020, 0.0, 1.63), segs=10, rings=5)
    staff.ellipsoid("scarf", 0.085, 0.082, 0.032, loc=(0, 0, 1.47), segs=12, rings=6)
    staff.box("scarf", 0.045, 0.028, 0.23, loc=(0.10, -0.02, 1.35), rot=(0.2, 0, -0.28), bevel=0.014)
    staff.ellipsoid("scarf_dark", 0.038, 0.025, 0.035, loc=(0.075, -0.005, 1.46), segs=8, rings=4)
    staff.cyl("wood_dark", 0.045, 0.07, loc=(0, 0, 0.06), segs=10)
    staff.ellipsoid("wood_dark", 0.045, 0.042, 0.055, loc=(0.0, 0.0, 0.16), segs=8, rings=4)
    staff.build("HikerStaff", parent=root, loc=(0.34, -0.23, 0), rot=(0.05, 0.05, 0), smooth=True)

    return root


# ==============================================================================
# Goose
# ==============================================================================


def loft(builder, mat, profile, segments=20, forward=False):
    """Closed oval sections (station, offset, half-width, half-depth)."""
    verts, faces = [], []
    for i, (h, offset, rx, ry) in enumerate(profile):
        for j in range(segments):
            a = math.tau * j / segments
            x, y = rx * math.cos(a), offset + ry * math.sin(a)
            verts.append((x, -h, y) if forward else (x, y, h))
            if i:
                k = (i-1)*segments
                m, n = k+j, k+(j+1)%segments
                faces.append((m, n, n+segments, m+segments))
    faces += [tuple(reversed(range(segments))), tuple(range(len(verts)-segments, len(verts)))]
    builder.add_raw(mat, verts, faces)


def build_goose(rig=None):
    root = make_empty("GooseRoot", bl(*GOOSE_START), rot=(0, 0, GOOSE_YAW))
    body = PartBuilder()
    loft(body, "goose", [
        (-.57,.12,.035,.04), (-.49,.08,.21,.16), (-.34,.04,.32,.27),
        (-.13,.01,.39,.33), (.09,0,.40,.35), (.29,.02,.35,.33),
        (.45,.07,.24,.24), (.52,.11,.12,.14), (.54,.12,.04,.05)
    ], 24, True)
    body_obj = body.build("GooseBody", root, (0,0,.61))

    tail = PartBuilder()
    for side in (-1,0,1):
        tail.ellipsoid("goose", .104,.237,.077, (.104*side,.14,.073),
                       (.55-.16*abs(side),0,-side*.19))
    tail.build("GooseTail", body_obj, (0,.39,.085))
    neck = PartBuilder()
    loft(neck, "goose", [
        (-.12,0,.19,.20), (.02,-.035,.21,.20), (.14,-.052,.18,.175),
        (.24,-.042,.15,.154), (.39,-.023,.125,.13), (.49,-.043,.125,.14),
        (.60,-.11,.15,.15), (.69,-.155,.145,.14)
    ][:4 if rig else None])
    # The wrap sits above the shoulder, with a forked tail visible from behind.
    loft(neck, "scarf", [(.17,-.045,.17,.17),(.193,-.045,.218,.21),
         (.25,-.045,.223,.215),(.29,-.04,.20,.193),(.305,-.04,.15,.15)])
    neck.ellipsoid("scarf_dark",.21,.207,.043,(0,-.04,.202),(.12,.09,0))
    neck.ellipsoid("scarf",.107,.105,.098,(-.145,.095,.234))
    for i in range(0 if rig else 2):
        neck.box("scarf" if i==0 else "scarf_dark",.135,.42-i*.085,.062,
                 (-.22+i*.112,.303,.185-i*.04),(-.21,0,.34-i*.49),.027)
    neck_obj = neck.build("GooseNeck", body_obj, (0,-.277,.105))

    head = PartBuilder()
    loft(head, "goose", [
        (-.209,0,.06,.07),(-.18,0,.16,.17),(-.12,0,.225,.215),
        (-.042,0,.257,.248),(.045,0,.249,.251),(.135,.015,.213,.22),
        (.201,.028,.15,.158),(.235,.04,.065,.078),(.24,.04,.018,.02)
    ], 28)
    for side in (-1,1):
        if not rig: head.ellipsoid("eye",.047,.044,.062,(side*.181,-.166,.053),segs=14)
        if not rig: head.ellipsoid("eye_white",.017,.017,.019,(side*.199,-.192,.083),segs=8,rings=5)
        head.ellipsoid("rose",.025,.057,.027,(side*.222,-.119,-.025),(0,0,-side*.5))
    for i in range(2):
        head.ellipsoid("goose",.045,.131-i*.03,.044,(-.015+i*.065,.119,.228-i*.01),(.52,0,-.28))
    parent,offset = rig["neck_joints"](neck_obj) if rig else (neck_obj,(0,-.18,.676))
    head_obj = head.build("GooseHead", parent, offset, (-.115,0,0))
    bill = PartBuilder()
    loft(bill, "beak", [(0,.012,.085,.09),(.088,.013,.124,.083),
        (.165,0,.134,.060),(.261,-.012,.121,.041),(.318,-.018,.073,.031),
        (.332,-.025,.025,.017)],16,True)
    for side in (-1,1):
        bill.ellipsoid("beak_dark",.014,.03,.011,(side*.059,-.15,.055),(.28,0,0),8,4)
    bill.build("GooseBeakTop", head_obj, (0,-.174,-.015))
    jaw = PartBuilder()
    jaw.ellipsoid("beak_dark",.111,.161,.043,(0,-.142,0))
    jaw.build("GooseBeakBottom", head_obj, (0,-.182,-.078))
    if rig:
        rig["rig"](body_obj,root,head_obj)
        return root
    for side, nm in ((-1,"GooseWingL"),(1,"GooseWingR")):
        wing = PartBuilder()
        wing.ellipsoid("goose",.114,.314,.211,(side*.045,.115,0),(.12,0,0),18,10)
        for j in range(3):
            wing.ellipsoid("goose_shade" if j==0 else "goose",.071,.247,.085,
                           (side*.065,.253+j*.043,-.104+j*.097),(.16,0,side*.22))
        wing.build(nm, body_obj, (side*.309,-.086,.03))


    for side, nm in ((-1, "GooseLegL"), (1, "GooseLegR")):
        leg = PartBuilder()
        leg.ellipsoid("goose", 0.090, 0.100, 0.110, loc=(0, 0, 0.035), segs=12, rings=7)
        leg.cyl("beak", 0.035, 0.30, loc=(0, 0, -0.16), segs=10, r_top=0.045)
        leg.ellipsoid("beak", 0.120, 0.175, 0.042, loc=(0, -0.050, -0.325), segs=12, rings=6)
        leg.ellipsoid("beak", 0.050, 0.115, 0.032, loc=(-0.075, -0.120, -0.330), rot=(0, 0, -0.28), segs=8, rings=4)
        leg.ellipsoid("beak", 0.050, 0.115, 0.032, loc=(0.075, -0.120, -0.330), rot=(0, 0, 0.28), segs=8, rings=4)
        leg.ellipsoid("beak_dark", 0.040, 0.060, 0.030, loc=(0, 0.015, -0.330), segs=8, rings=4)
        leg.build(nm, parent=root, loc=(side * 0.12, 0.0, 0.36), smooth=True)

    return root


# ==============================================================================
# Mailbox, letter, picnic, bread
# ==============================================================================


def build_mailbox():
    root = make_empty("MailboxRoot", bl(*MAILBOX), rot=(0, 0, 0.12))
    b = PartBuilder()
    b.box("wood_dark", 0.17, 0.17, 1.02, loc=(0, 0, 0.51), bevel=0.03)
    b.box("wood", 0.11, 0.13, 0.10, loc=(0, 0, 0.05), bevel=0.02)
    b.box("scarf", 0.61, 0.43, 0.46, loc=(0, -0.02, 0.92), bevel=0.09)
    for side in (-1,1):
        b.box("copper",.47,.61,.085,(side*.19,-.02,1.22),(0,side*.49,0))
    b.box("gold",.54,.05,.10,(0,-.24,1.015))
    b.box("eye", 0.40, 0.025, 0.05, loc=(0, -0.268, 1.01), bevel=0.01)
    b.box("wood", 0.30, 0.03, 0.05, loc=(0, -0.17, 0.82), bevel=0.01)
    b.box("feather", 0.04, 0.035, 0.18, loc=(0.30, -0.05, 1.08), rot=(0, 0.25, 0), bevel=0.012)
    b.ellipsoid("feather", 0.06, 0.04, 0.06, loc=(0.30, -0.05, 1.17), segs=8, rings=4)
    # little tuft of grass at base
    b.ellipsoid("leaf", 0.14, 0.10, 0.09, loc=(-0.14, 0.06, 0.08), segs=8, rings=4)
    b.build("Mailbox", parent=root, loc=(0, 0, 0), smooth=True)


def build_letter():
    b = PartBuilder()
    # envelope lying at an angle
    b.box("letter", 0.34, 0.045, 0.24, loc=(0, 0, 0), bevel=0.015)
    # flap lines / fold hints
    b.box("letter_dark", 0.005, 0.012, 0.20, loc=(0, -0.025, 0.0), bevel=0.002)
    b.box("letter_dark", 0.19, 0.012, 0.005, loc=(0, -0.025, 0.055), rot=(0, 0.5, 0), bevel=0.002)
    b.box("letter_dark", 0.19, 0.012, 0.005, loc=(0, -0.025, -0.055), rot=(0, -0.5, 0), bevel=0.002)
    b.ellipsoid("wax", 0.055, 0.02, 0.055, loc=(0, -0.032, -0.04), segs=10, rings=4)
    b.ellipsoid("letter_dark", 0.02, 0.015, 0.02, loc=(0, -0.048, -0.04), segs=8, rings=4)
    b.build(
        "PropLetter",
        loc=(LETTER_POS[0], -LETTER_POS[1], LETTER_POS[2]),
        rot=(math.radians(68), 0.12, 0.2),
        smooth=True,
    )


def build_picnic():
    root = make_empty("PicnicRoot", bl(*PICNIC))
    b = PartBuilder()
    # cloth: subdivided flat slab, slightly irregular
    b.box("cloth_red", 1.55, 1.35, 0.045, loc=(0, 0, 0.035), bevel=0.06)
    for off in (-0.42, 0.0, 0.42):
        b.box("cloth_cream", 1.60, 0.12, 0.052, loc=(0, off, 0.038), bevel=0.018)
    for off in (-0.46, 0.0, 0.46):
        b.box("cloth_cream", 0.12, 1.40, 0.054, loc=(off, 0, 0.039), bevel=0.018)
    # soft wrinkles and hem folds
    for (fx, fy, fr, rot) in (
        (-0.52, -0.18, 0.28, 0.25), (0.40, -0.30, 0.22, -0.35),
        (-0.18, 0.42, 0.24, 0.15), (0.50, 0.10, 0.18, -0.20),
    ):
        b.ellipsoid("cloth_red", fr, fr * 0.22, 0.035, loc=(fx, fy, 0.062), rot=(0.03, 0, rot), segs=12, rings=5)
    # basket with woven bands and handle
    b.cyl("wood", 0.240, 0.255, loc=(0.48, 0.36, 0.195), segs=18, r_top=0.275)
    b.cyl("wood_dark", 0.275, 0.035, loc=(0.48, 0.36, 0.335), segs=18)
    b.cyl("cloth_cream", 0.160, 0.032, loc=(0.48, 0.36, 0.365), segs=16)
    for k in range(3):
        b.cyl("wood_dark", 0.245 - k * 0.010, 0.022, loc=(0.48, 0.36, 0.08 + k * 0.075), segs=18)
    for k in range(7):
        ang = math.pi * k / 6
        b.ellipsoid("wood", 0.035, 0.036, 0.034,
                    loc=(0.48 + math.cos(ang) * 0.255, 0.36, 0.40 + math.sin(ang) * 0.255),
                    rot=(0, ang, 0), segs=8, rings=4)
    # apples and a small jar
    b.ellipsoid("wax", 0.085, 0.085, 0.080, loc=(0.42, 0.31, 0.40), segs=12, rings=6)
    b.ellipsoid("flower_coral", 0.072, 0.072, 0.068, loc=(0.55, 0.33, 0.39), segs=12, rings=6)
    b.ellipsoid("flower_yellow", 0.062, 0.062, 0.057, loc=(0.48, 0.42, 0.39), segs=12, rings=6)
    b.cyl("cloth_cream", 0.045, 0.11, loc=(0.22, 0.38, 0.14), segs=12)
    b.cyl("wood_dark", 0.05, 0.03, loc=(0.22, 0.38, 0.205), segs=12)
    # a folded napkin and a small plate
    b.ellipsoid("cloth_cream", 0.26, 0.22, 0.020, loc=(-0.26, -0.26, 0.07), rot=(0, 0, 0.3), segs=14, rings=4)
    b.ellipsoid("letter", 0.18, 0.15, 0.018, loc=(-0.26, -0.26, 0.085), rot=(0, 0, 0.3), segs=12, rings=4)
    b.build("Picnic", parent=root, loc=(0, 0, 0), smooth=True)


def build_bread():
    b = PartBuilder()
    b.ellipsoid("bread", 0.11, 0.42, 0.105, loc=(0, 0, 0), rot=(0, 0.65, 0.1), segs=14, rings=8)
    b.ellipsoid("bread", 0.085, 0.14, 0.09, loc=(-0.18, -0.20, 0.02), rot=(0, 0.3, 0.2), segs=10, rings=5)
    for off in (-0.18, 0.0, 0.18):
        b.box("bread_dark", 0.16, 0.025, 0.03, loc=(off * 0.65, off * 0.35, 0.09), rot=(0, 0.65, 0.1), bevel=0.008)
    b.build(
        "PropBread",
        loc=(BREAD_POS[0], -BREAD_POS[1], BREAD_POS[2]),
        rot=(0.0, 0.0, 0.35),
        smooth=True,
    )


# ==============================================================================
# Flowers and grass tufts
# ==============================================================================


def add_flower(b, x, y, h, mat_petal, seed, angle_base=0.0):
    """Add one flower to a PartBuilder. Coordinates are local Blender x, y, z.
    The flower is built at (x, y) with top at height h. Returns none."""
    r = random.Random(seed)
    lean = angle_base + (r.random() - 0.5) * 0.5
    top_x = x + math.sin(lean) * 0.06
    top_y = y + math.cos(lean) * 0.035
    b.cone("stem", 0.018, 0.012, h, loc=(top_x * 0.5 + x * 0.5, top_y * 0.5 + y * 0.5, h * 0.5), rot=(0.10, 0.08, 0), segs=6)
    # two leaves
    b.ellipsoid("leaf_light", 0.075, 0.032, 0.012, loc=(x + 0.05, y, h * 0.32), rot=(0, 0.35, 0.5), segs=8, rings=4)
    b.ellipsoid("leaf", 0.06, 0.028, 0.011, loc=(x - 0.055, y + 0.02, h * 0.26), rot=(0, -0.3, 2.3), segs=8, rings=4)
    # petals
    petals = 6
    for k in range(petals):
        ang = k * math.tau / petals + r.random() * 0.2
        px = top_x + math.cos(ang) * 0.052
        py = top_y + math.sin(ang) * 0.052
        b.ellipsoid(mat_petal, 0.052, 0.036, 0.013, loc=(px, py, h + 0.005), rot=(0.12, -0.08, ang), segs=8, rings=4)
    b.ellipsoid("flower_yellow", 0.034, 0.034, 0.024, loc=(top_x, top_y, h + 0.022), segs=8, rings=4)


def build_flower_tuft(name, x, z, seed, count=2, height=0.34, mat_petal="flower_white"):
    r = random.Random(seed)
    b = PartBuilder()
    for i in range(count):
        ox = (r.random() - 0.5) * 0.26
        oy = (r.random() - 0.5) * 0.26
        h = height * (0.80 + r.random() * 0.45)
        mat = mat_petal if i == 0 or r.random() < 0.6 else r.choice(["flower_white", "flower_yellow", "flower_blue", "flower_coral"])
        add_flower(b, ox, oy, h, mat, seed * 13 + i)
    # grass base
    for k in range(3):
        ang = r.random() * math.tau
        b.cone("grass_light", 0.03, 0.002, 0.28 + r.random() * 0.12, loc=(0.06 * math.cos(ang), 0.06 * math.sin(ang), 0.15), rot=(0.25 * math.cos(ang), 0.25 * math.sin(ang), 0), segs=4)
    obj = b.build(name, loc=(x, -z, 0.0), smooth=True)
    if name.startswith("SwayFlowerBed"):
        obj.scale = (1.65,1.65,1.21)
    return obj


def build_grass_tuft(name, x, z, seed, height=0.36):
    r = random.Random(seed)
    b = PartBuilder()
    for k in range(5):
        ang = r.random() * math.tau
        ox = 0.10 * math.cos(ang) * r.random()
        oy = 0.10 * math.sin(ang) * r.random()
        h = height * (0.65 + r.random() * 0.7)
        mat = r.choice(["grass_light", "grass_dark", "grass_light"])
        b.cone(mat, 0.032, 0.002, h, loc=(ox, oy, h * 0.5), rot=(0.28 * math.cos(ang), 0.28 * math.sin(ang), 0), segs=4)
    return b.build(name, loc=(x, -z, 0.0), smooth=True)


def build_flower_bed():
    # Cushion of overlapping leaves under the flowers
    b = PartBuilder()
    b.ellipsoid("grass_dark", 1.0, 0.72, 0.035, loc=(FLOWER_BED[0], -FLOWER_BED[1], 0.028), segs=16, rings=5)
    for i in range(24):
        a = math.tau*i/24
        b.ellipsoid("leaf" if i%2 else "leaf_light",.265,.117,.078,
                    (FLOWER_BED[0]+.68*math.cos(a),-FLOWER_BED[1]+.45*math.sin(a),.164),
                    (0,-.41,a),segs=8,rings=5)
    b.build("FlowerBedPatch", smooth=True)
    palette = ["flower_white", "flower_yellow", "flower_blue", "flower_coral"]
    r = random.Random(7)
    idx = 0
    # dense ring & center tufts
    positions = [(0, 0), (-0.48, 0.15), (0.45, 0.22), (-0.22, -0.32), (0.28, -0.30), (0.0, 0.38), (-0.62, -0.18), (0.65, -0.08), (0.1, 0.08)]
    for (ox, oz) in positions:
        mat = palette[idx % len(palette)]
        seed = 100 + idx * 7
        tuft_h = 0.44 + r.random() * 0.14 if idx < 5 else 0.34 + r.random() * 0.10
        build_flower_tuft(
            "SwayFlowerBed%02d" % idx,
            FLOWER_BED[0] + ox + (r.random() - 0.5) * 0.12,
            FLOWER_BED[1] + oz + (r.random() - 0.5) * 0.12,
            seed, count=2 if idx < 5 else 1, height=tuft_h, mat_petal=mat,
        )
        idx += 1
    # tall grass at bed edge
    for i in range(4):
        ang = i * math.tau / 4 + 0.5
        build_grass_tuft(
            "SwayGrassBed%d" % i,
            FLOWER_BED[0] + 0.95 * math.cos(ang), FLOWER_BED[1] + 0.62 * math.sin(ang),
            300 + i, height=0.48,
        )


def build_scatter():
    def near_path(x, z, margin=0.55):
        for pts, width, _ in PATH_DEFS:
            for p in pts:
                if math.hypot(x - p[0], z - p[1]) < width * 0.5 + margin:
                    return True
            # sample along line coarsely
        return False

    def blocked(x, z, margin=1.3):
        checks = [
            (FOUNTAIN[0], FOUNTAIN[1], 2.05),
            (HIKER[0], HIKER[1], 0.95),
            (MAILBOX[0], MAILBOX[1], 0.85),
            (PICNIC[0], PICNIC[1], 1.15),
            (FLOWER_BED[0], FLOWER_BED[1], 1.35),
            (BIRD_ZONE[0], BIRD_ZONE[1], 1.05),
            (TREES[0][0], TREES[0][1], 1.05),
            (TREES[1][0], TREES[1][1], 0.95),
        ]
        for sx, sz, _ in SHEEP_POS:
            checks.append((sx, sz, 0.70))
        for cx, cz, rr in checks:
            if math.hypot(x - cx, z - cz) < rr:
                return True
        return False

    def rand_inside(min_frac=0.45, max_frac=0.88):
        for _ in range(60):
            ang = rng.random() * math.tau
            frac = min_frac + rng.random() * (max_frac - min_frac)
            x, z = polar_xy(ang, frac) if False else (0, 0)
            # polar_xy maps Blender y; compute Three z = -y
            bx, by = polar_xy(ang, frac)
            x, z = bx, -by
            if not blocked(x, z) and not near_path(x, z):
                return x, z
        return (0.0, 0.0)

    palette = ["flower_white", "flower_yellow", "flower_blue", "flower_coral"]
    for i in range(30):
        x, z = rand_inside(0.35, 0.88)
        if x == 0 and z == 0:
            continue
        build_flower_tuft(
            "SwayFlowerScatter%02d" % i, x, z, 500 + i,
            count=1 + (i % 2), height=0.28 + (i % 4) * 0.035,
            mat_petal=palette[(i + i // 5) % len(palette)],
        )
    for i in range(32):
        x, z = rand_inside(0.30, 0.94)
        if x == 0 and z == 0:
            continue
        build_grass_tuft("SwayGrassScatter%02d" % i, x, z, 700 + i, height=0.30 + (i % 3) * 0.05)


# ==============================================================================
# Sheep, birds, trees, rocks, bushes, fence, signpost
# ==============================================================================


def build_sheep(name, x, z, yaw, seed=0):
    r = random.Random(seed)
    root = make_empty(name, bl(x, z), rot=(0, 0, yaw))
    b = PartBuilder()
    # legs
    for sx in (-0.20, 0.20):
        for sy in (-0.28, 0.26):
            b.box("sheep_leg", 0.09, 0.10, 0.36, loc=(sx, sy, 0.18), bevel=0.02)
    # fluffy wool body made of cloud-like puffs
    b.ellipsoid("wool", 0.38, 0.46, 0.30, loc=(0, 0, 0.52), segs=16, rings=10)
    for (px, py, pz, rr) in (
        (-0.16, -0.22, 0.70, 0.20), (0.16, -0.18, 0.72, 0.21),
        (-0.18, 0.18, 0.68, 0.20), (0.18, 0.20, 0.67, 0.19),
        (0.0, 0.02, 0.80, 0.22), (-0.30, 0.02, 0.58, 0.17), (0.30, 0.02, 0.58, 0.17),
        (0.0, 0.40, 0.58, 0.18),
    ):
        b.ellipsoid("wool", rr, rr, rr * 0.9, loc=(px, py, pz), segs=12, rings=7)
    # High-set faces and splayed ears read from the play camera.
    b.ellipsoid("sheep_face",.231,.202,.218,(0,-.452,.637),(-.27,0,0),16,10)
    for side in (-1,1):
        b.ellipsoid("sheep_face",.144,.077,.062,(side*.248,-.434,.708),(0,.35*side,0))
        b.ellipsoid("blush",.09,.039,.032,(side*.27,-.48,.727),(0,.35*side,0))
        b.ellipsoid("eye_white",.05,.043,.053,(side*.092,-.612,.709))
        b.ellipsoid("eye",.028,.026,.031,(side*.093,-.637,.722))
        b.ellipsoid("wool",.115,.12,.106,(side*.104,-.409,.811))
    b.ellipsoid("wool",.112,.105,.12,(0,-.468,.858))
    b.ellipsoid("blush",.062,.039,.04,(0,-.659,.611))
    b.ellipsoid("gold",.068,.059,.076,(0,-.516,.389))


    b.ellipsoid("wool", 0.15, 0.12, 0.15, loc=(0, 0.48, 0.56), segs=10, rings=5)
    b.build(name + "Mesh", parent=root, loc=(0, 0, 0), smooth=True)
    return root


def build_bird(name, x, z, yaw, seed=0):
    root = make_empty(name, bl(x, z), rot=(0, 0, yaw))
    b = PartBuilder()
    root.scale = (1.25,)*3
    # legs
    for sx in (-0.06, 0.06):
        b.cyl("beak", 0.012, 0.10, loc=(sx, 0.0, 0.06), segs=5)
    # body + belly
    b.ellipsoid("bird_blue", 0.10, 0.17, 0.115, loc=(0, 0, 0.20), segs=12, rings=7)
    b.ellipsoid("bird_belly", 0.085, 0.13, 0.085, loc=(0, -0.02, 0.15), segs=10, rings=5)
    # head
    b.ellipsoid("bird_blue", 0.111, 0.105, 0.107, loc=(0, -0.15, 0.30), segs=12, rings=7)
    for ex in (-0.05, 0.05):
        b.ellipsoid("eye", 0.021, 0.020, 0.023, loc=(ex, -0.234, 0.338), segs=6, rings=4)
        b.ellipsoid("eye_white", 0.005, 0.004, 0.006, loc=(ex - 0.004, -0.251, 0.348), segs=5, rings=3)
    b.ellipsoid("beak", 0.054, 0.083, 0.042, loc=(0, -0.255, 0.29), segs=8, rings=4)
    # tail
    b.box("bird_dark", 0.10, 0.22, 0.03, loc=(0, 0.24, 0.22), rot=(-0.15, 0, 0), bevel=0.01)
    body = b.build(name + "Body", parent=root, loc=(0, 0, 0), smooth=True)
    # wings as separate flutter parts
    for side, nm in ((-1, name + "WingL"), (1, name + "WingR")):
        w = PartBuilder()
        w.ellipsoid("bird_blue", 0.035, 0.16, 0.075, loc=(0, 0.08, 0), rot=(0.0, 0.0, side * 0.1), segs=10, rings=5)
        w.ellipsoid("bird_dark", 0.03, 0.09, 0.05, loc=(0, 0.20, -0.02), rot=(0.0, 0.0, side * 0.15), segs=8, rings=4)
        w.build(nm, parent=body, loc=(side * 0.09, -0.01, 0.24), smooth=True)
    return root


def build_tree(index, x, z, scale=1.0, seed=0):
    """Wind-swept pine. Each bough tier has a folded, drooping rim."""
    tree = make_empty("Tree%dRoot"%index,bl(x,z))
    tree.scale = (scale,)*3
    if index == 1:
        # Mountain crabapple. Open the canopy on the side facing the bluebirds.
        b = PartBuilder()
        loft(b,"wood",[(0,0,.29,.25),(.27,0,.207,.18),(.80,.08,.156,.17),
                       (1.31,.018,.118,.127),(1.99,.052,.077,.08)])
        for side in (-1,1):
            b.cone("wood",.135,.073,1.17,(side*.34,.02,1.36),(.05,side*.64,0))
        b.build("Tree1Trunk",tree)
        b = PartBuilder()
        for ox,oy,h,r in [(-.57,.13,.62,.82),(.67,.15,.54,.98),
                          (.03,.14,1.21,1.06),(-.81,-.05,1.04,.67),
                          (-.08,-.52,.84,.81),(.80,-.34,1.03,.72),
                          (.26,-.14,1.61,.76)]:
            b.ico("leaf_light" if h>1 else "leaf",r,r*.85,r*.84,(ox,oy,h),subdiv=3)
        for j,(ox,oy,h) in enumerate([(-.83,-.67,.63),(-1.08,-.54,1.31),
                (.24,-1.12,.88),(.62,-.79,1.54),(1.18,-.66,.75),
                (.84,-.54,1.84),(-.32,-.81,1.56),(.15,-.76,1.93)]):
            b.ellipsoid("scarf" if j%3 else "rose",.147,.143,.147,(ox,oy,h),segs=10,rings=6)
            b.ellipsoid("leaf_dark",.113,.056,.043,(ox+.059,oy,h+.15),(0,-.45,.1),8,4)
        b.build("SwayTree1Canopy",tree,(0,0,1.34))
        return
    b = PartBuilder()
    b.cone("wood",.172,.064,1.95,(0,0,.93))
    for j in range(5):
        a = j*math.tau/5
        b.ellipsoid("wood",.266,.09,.088,(.15*math.cos(a),.15*math.sin(a),.088),(0,.36,a))
    b.build("Tree%dTrunk"%index,tree)
    b = PartBuilder()
    for j,(height,radius,mat) in enumerate([(.75,1.09,"leaf_dark"),(1.32,.92,"leaf"),(1.85,.73,"leaf"),(2.38,.538,"leaf_light")]):
        vs,fs=[],[]
        n = 36
        for i,(frac,h) in enumerate([(.055,-.035),(.89,-.016),(1,.096),(.68,.386),(.3,.79),(.018,1.20)]):
            for k in range(n):
                a = math.tau*k/n + j*.39
                lobe = math.sin(a*9+seed)*.093+math.sin(a*3+j)*.043
                r = radius*frac*(1+lobe)
                vs.append((r*math.cos(a)+.04*j,r*math.sin(a),height+h-1.42-frac**2*lobe))
                if i:
                    p = (i-1)*n+k
                    q = (i-1)*n+(k+1)%n
                    fs.append((p,q,q+n,p+n))
        fs.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
        b.add_raw(mat,vs,fs)
    b.build("SwayTree%dCanopy"%index,tree,(0,0,1.42))


def build_rocks():
    # A continuous low shelf, with overlapping chipped pillars under the turf.
    b = PartBuilder()
    r = random.Random(46)
    for k in range(41):
        a = math.tau*k/41
        x,y = polar_xy(a,.944)
        h = r.uniform(.93,1.8)
        w = r.uniform(.56,.91)
        mat = r.choice(["rock_side","slate","rock","stone_dark"])
        verts, faces = [], []
        for i,(radius,z) in enumerate([(.59,-h),(.88,-h*.76),(1,-.37),(.86,-.121),(.67,-.052)]):
            for j in range(7):
                theta = math.tau*j/7
                u,v = radius*.62*math.cos(theta),radius*w*math.sin(theta)
                verts.append((x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a),
                              z+r.uniform(-.068,.042)))
                if i:
                    p = (i-1)*7+j
                    q = (i-1)*7+(j+1)%7
                    faces.append((p,q,q+7,p+7))
        faces.extend([tuple(reversed(range(7))),tuple(range(28,35))])
        b.add_raw(mat,verts,faces)
        if k%4 != 2:
            b.ico("grass" if k%3 else "moss",.68,.49,.247,(x,y,-.076),(.03,.02,a+1.57),2)
        if k%3 == 1:
            for i in range(r.randrange(3,7)):
                vx,vy = polar_xy(a+.015*math.sin(i*2),1.047)
                b.ico("leaf_light" if i%2 else "leaf",.13,.111,.15,(vx,vy,-.15*i-.125),subdiv=1)
    b.build("RocksCliff",smooth=False)
    # Steps leading up to the trail from below the edge.
    b = PartBuilder()
    for i in range(6):
        b.box("stone_light" if i%2 else "stone",1.08,.42,.242,
              (-4.0-.204*i,-3.55-.223*i,-.04-max(0,i-2)*.156),(0,0,-.74),.055)
    for side in (-1,1):
        for i in (1,4):
            x, y = -4.0-.204*i+side*.39, -3.55-.223*i-side*.35
            b.cyl("wood_dark",.076,.79,(x,y,-.075-max(0,i-2)*.156),segs=9)
            b.cyl("gold",.081,.065,(x,y,.30-max(0,i-2)*.156),segs=9)
    b.build("TrailStairs",smooth=False)


def build_bushes():
    b = PartBuilder()
    spots = [(-4.9, 0.6, 0.8), (-3.6, -3.6, 0.65), (1.9, 3.9, 0.6), (5.0, 0.9, 0.7), (4.2, -3.2, 0.6), (-0.9, -4.3, 0.55)]
    for i, (x, z, sc) in enumerate(spots):
        r = random.Random(900 + i)
        for k in range(4):
            ox = (r.random() - 0.5) * 0.7 * sc
            oz = (r.random() - 0.5) * 0.5 * sc
            mat = r.choice(["leaf", "leaf_dark", "leaf_light"])
            b.ellipsoid(mat, 0.38 * sc, 0.34 * sc, 0.32 * sc, loc=(x + ox, -z + oz, 0.20 * sc), segs=10, rings=6)
    b.build("Bushes", smooth=True)


def build_fence_and_sign():
    b = PartBuilder()
    # Small alpine fence behind the sheep, back-left edge
    posts = [(-4.55, -0.75), (-4.85, -1.45), (-4.95, -2.10)]
    for (px, pz) in posts:
        b.box("wood", 0.13, 0.13, 0.80, loc=(px, -pz, 0.40), rot=(0, 0, 0.1), bevel=0.025)
        b.box("wood_dark", 0.16, 0.16, 0.06, loc=(px, -pz, 0.83), rot=(0, 0, 0.1), bevel=0.02)
    for i in range(len(posts) - 1):
        x1, z1 = posts[i]
        x2, z2 = posts[i + 1]
        mx, mz = (x1 + x2) / 2, -(z1 + z2) / 2
        length = math.hypot(x2 - x1, z2 - z1)
        ang = math.atan2(-(z2 - z1), x2 - x1)
        for hh in (0.35, 0.62):
            b.box("wood", length * 1.05, 0.07, 0.11, loc=(mx, mz, hh), rot=(0, 0.06, ang), bevel=0.02)
    # Signpost at front-left path start
    b.box("wood_dark", 0.14, 0.14, 1.10, loc=(-4.35, -3.15, 0.55), rot=(0, 0, 0.2), bevel=0.025)
    b.box("wood", 0.86, 0.10, 0.24, loc=(-4.27, -3.17, 0.95), rot=(0, 0.05, 0.28), bevel=0.035)
    b.box("wood", 0.62, 0.08, 0.18, loc=(-4.22, -3.15, 0.66), rot=(0, 0.02, 0.28), bevel=0.025)
    b.ellipsoid("leaf_light", 0.30, 0.16, 0.16, loc=(-4.45, -3.05, 0.14), segs=10, rings=5)
    b.build("FenceSign", smooth=True)


def build_hills_and_pines():
    b = PartBuilder()
    for i,(x,y,h,w) in enumerate([(-3.25,3.96,.67,1.25),(-.36,4.46,1.18,1.86),
                                  (1.1,4.26,.83,1.62),(3.37,3.83,.70,1.15)]):
        b.ico("slate",w,1.02,h,(x,y,-.20),(.13,0,.2),2)
        b.ico("grass_dark",w*.94,.98,h*.54,(x,y,h*.43),(.08,.11,-.2),2)
    b.build("Hills")
    for i,(x,z,sc) in enumerate([(-3.82,-3.44,.55),(-1.12,-4.12,.72),
                                  (.02,-4.51,.92),(1.15,-4.21,.62),(3.56,-3.46,.68)]):
        build_tree(i+2,x,z,sc,60+i)


def build_ground_details():
    b = PartBuilder()
    # Seed patch near birds
    b.ellipsoid("seed", 0.50, 0.32, 0.025, loc=(BIRD_ZONE[0], -BIRD_ZONE[1], 0.030), segs=14, rings=4)
    # Scattered petals and pebbles
    petals = [
        (2.05, 1.15, "flower_white"), (1.75, 1.55, "flower_coral"), (2.95, 1.05, "flower_yellow"),
        (-1.15, 1.45, "flower_white"), (-2.35, 1.85, "flower_coral"), (0.95, 2.65, "flower_yellow"),
        (2.15, 2.25, "flower_blue"), (-0.25, -1.55, "flower_white"), (3.25, 1.55, "flower_coral"),
    ]
    for (px, pz, mat) in petals:
        b.ellipsoid(mat, 0.075, 0.055, 0.018, loc=(px, -pz, 0.036), rot=(0, 0, px * 0.7), segs=8, rings=4)
    for (px, pz, sx, sz) in (
        (2.75, 1.35, 0.16, 0.12), (1.9, 1.95, 0.13, 0.10), (-2.6, 1.45, 0.15, 0.11),
        (0.55, 2.95, 0.18, 0.12), (-1.55, -1.35, 0.14, 0.10), (3.45, -0.65, 0.13, 0.10),
    ):
        b.ellipsoid("stone_light", sx, sz, 0.045, loc=(px, -pz, 0.042), rot=(0, 0, px * 0.4), segs=8, rings=4)
    # Mushrooms near trees
    for (mx, mz) in ((-3.0, -2.9), (2.0, 2.7)):
        b.cyl("cloth_cream", 0.035, 0.12, loc=(mx, -mz, 0.06), segs=6)
        b.ellipsoid("flower_coral", 0.11, 0.11, 0.07, loc=(mx, -mz, 0.14), segs=10, rings=5)
        b.ellipsoid("cloth_cream", 0.03, 0.03, 0.02, loc=(mx + 0.04, -mz - 0.03, 0.17), segs=6, rings=3)
    b.build("GroundDetails", smooth=True)


# ==============================================================================
# Assemble everything
# ==============================================================================

if __name__ == "__main__":
    build_terrain()
    build_paths()
    build_paving()
    build_fountain()
    build_hiker()
    build_goose()
    build_mailbox()
    build_letter()
    build_picnic()
    build_bread()
    build_flower_bed()
    build_scatter()
    for i, (sx, sz, syaw) in enumerate(SHEEP_POS):
        build_sheep("Sheep" + "ABC"[i], sx, sz, syaw, seed=200 + i)
    bird_home = [(2.26, -1.93, 0.85), (3.01, -2.00, -0.64), (2.58, -2.58, 0.26)]
    for i, (bx, bz, byaw) in enumerate(bird_home):
        build_bird("Bird" + "ABC"[i], bx, bz, byaw, seed=400 + i)
    for i, (tx, tz, tscale) in enumerate(TREES):
        build_tree(i, tx, tz, scale=tscale, seed=40 + i)
    build_rocks()
    build_bushes()
    build_fence_and_sign()
    build_hills_and_pines()
    build_ground_details()

    # Remove helper selection state
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.update()

    # Stats
    tri_count = 0
    for obj in col.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            tri_count += len(obj.data.loop_triangles)
    print("HONK_TRI_COUNT", tri_count, "OBJECTS", len(col.objects))

    BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

    GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_OUT),
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
    )
    print(f"HONK_SCENE_GLB_OK: {GLB_OUT} ({GLB_OUT.stat().st_size} bytes)")
