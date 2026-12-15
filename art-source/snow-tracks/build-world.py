"""Build the Snow Tracks 3D Ligne Claire cabin, pine trees, terrain props, and footprint stamps.

Saves editable source to art-source/snow-tracks/snow-world.blend and exports
runtime-ready merged props to games/snow-tracks/art/snow-world.glb.
"""
import math
import random
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

SOURCE_DIR = Path(__file__).resolve().parent
BLEND_OUT = SOURCE_DIR / "snow-world.blend"
GLB_OUT = SOURCE_DIR.parent.parent / "games" / "snow-tracks" / "art" / "snow-world.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "SnowTracksWorld"

world_col = bpy.data.collections.new("SnowWorldAssets")
scene.collection.children.link(world_col)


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
    "snow": make_mat("MatSnow", (0.968, 0.974, 0.984), roughness=0.96),
    "snow_shade": make_mat("MatSnowShade", (0.76, 0.84, 0.92), roughness=0.96),
    "wood_ochre": make_mat("MatWoodOchre", (0.76, 0.52, 0.26), roughness=0.88),
    "wood_warm": make_mat("MatWoodWarm", (0.64, 0.41, 0.20), roughness=0.90),
    "wood_dark": make_mat("MatWoodDark", (0.44, 0.28, 0.15), roughness=0.92),
    "wood_end": make_mat("MatWoodEnd", (0.83, 0.64, 0.39), roughness=0.88),
    "stone": make_mat("MatStone", (0.57, 0.62, 0.68), roughness=0.92),
    "stone_dark": make_mat("MatStoneDark", (0.43, 0.48, 0.55), roughness=0.94),
    "iron": make_mat("MatIron", (0.20, 0.22, 0.26), roughness=0.75),
    "ink": make_mat("MatInk", (0.09, 0.11, 0.14), roughness=0.98),
    "window_warm": make_mat("MatWindowWarm", (0.98, 0.73, 0.30), roughness=0.4, emissive=(0.98, 0.70, 0.26)),
    "rust_cloth": make_mat("MatRustCloth", (0.76, 0.29, 0.18), roughness=0.90),
    "pine_cone": make_mat("MatPineCone", (0.50, 0.31, 0.16), roughness=0.90),
    "track_ink": make_mat("MatTrackInk", (0.16, 0.20, 0.26), roughness=0.98),
    "track_rim": make_mat("MatTrackRim", (0.50, 0.62, 0.76), roughness=0.96),
    "hay_gold": make_mat("MatHayGold", (0.87, 0.70, 0.35), roughness=0.92),
    "birch_bark": make_mat("MatBirchBark", (0.93, 0.92, 0.89), roughness=0.88),
    "ice_thin": make_mat("MatIceThin", (0.56, 0.72, 0.85), roughness=0.35),
    "ice_crystal": make_mat("MatIceCrystal", (0.77, 0.89, 0.97), roughness=0.28),
}


class MeshAccumulator:
    """Collects sub-bmeshes keyed by material key, then builds one clean multi-material Mesh."""

    def __init__(self, name):
        self.name = name
        self.parts = {}  # mat_key -> bmesh

    def _bm(self, mat_key):
        if mat_key not in self.parts:
            self.parts[mat_key] = bmesh.new()
        return self.parts[mat_key]

    def add_box(self, mat_key, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02, z_bottom=True):
        bm = self._bm(mat_key)
        res = bmesh.ops.create_cube(bm, size=1.0)
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        for v in verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z = (v.co.z + 0.5) * sz if z_bottom else v.co.z * sz
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES")
            # collect newly created bevel verts by bounding region isn't trivial, so transform via temp bm!
        # Wait: transforming only newly added verts after bevel requires a temporary bmesh!

    def add_from_bmesh(self, mat_key, src_bm, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        mat_xform = (
            Matrix.Translation(Vector(loc))
            @ Euler(rot, "XYZ").to_matrix().to_4x4()
            @ Matrix.Diagonal(Vector((*scale, 1.0)))
        )
        bmesh.ops.transform(src_bm, matrix=mat_xform, verts=src_bm.verts)
        bmesh.ops.recalc_face_normals(src_bm, faces=src_bm.faces)
        tmp = bpy.data.meshes.new("_tmp")
        src_bm.to_mesh(tmp)
        src_bm.free()
        dst = self._bm(mat_key)
        dst.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

    def box(self, mat_key, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02, z_bottom=True):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z = (v.co.z + 0.5) * sz if z_bottom else v.co.z * sz
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES")
        self.add_from_bmesh(mat_key, bm, loc=loc, rot=rot)

    def cyl(self, mat_key, r1, r2, depth, segs=12, loc=(0, 0, 0), rot=(0, 0, 0), z_bottom=True):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r1, radius2=r2, depth=depth)
        if z_bottom:
            for v in bm.verts:
                v.co.z += depth * 0.5
        self.add_from_bmesh(mat_key, bm, loc=loc, rot=rot)

    def build_object(self, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False):
        combined = bmesh.new()
        mat_keys = list(self.parts.keys())
        for mat_idx, mkey in enumerate(mat_keys):
            part_bm = self.parts[mkey]
            tmp = bpy.data.meshes.new("_part")
            part_bm.to_mesh(tmp)
            part_bm.free()
            for poly in tmp.polygons:
                poly.material_index = mat_idx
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
        world_col.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = rot
        if parent:
            obj.parent = parent
        return obj


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    world_col.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if parent:
        obj.parent = parent
    return obj


# ==============================================================================
# 1. WARM LOG CABIN (WarmCabin) with hinged CabinDoorPivot, CabinWindowGlow, ChimneyTip
# ==============================================================================
def build_warm_cabin(layout_offset=(0, 0, 0)):
    cabin_root = make_empty("WarmCabin", loc=layout_offset)
    W, D, H_WALL, H_PEAK = 4.6, 3.1, 1.98, 3.38

    acc = MeshAccumulator("CabinStructure")

    # Recessed dark ink core so horizontal plank gaps show crisp comic ink seams!
    acc.box("ink", W - 0.05, D - 0.05, H_WALL - 0.04, loc=(0, 0, 0.02), bevel=0.0)

    # 8 horizontal ochre wood clapboard bands
    n_planks = 8
    ph = H_WALL / n_planks
    for i in range(n_planks):
        z0 = i * ph
        acc.box("wood_ochre", W, D, ph * 0.88, loc=(0, 0, z0 + ph * 0.04), bevel=0.014)

    # Gable triangles with horizontal plank seams on -X and +X walls
    n_gable = 6
    gh = (H_PEAK - H_WALL) / n_gable
    for i in range(n_gable):
        za = H_WALL + i * gh
        zb = za + gh * 0.87
        fa = 1.0 - (za - H_WALL) / (H_PEAK - H_WALL)
        fb = max(0.05, 1.0 - (zb - H_WALL) / (H_PEAK - H_WALL))
        ya, yb = (D * 0.5) * fa, (D * 0.5) * fb
        bm = bmesh.new()
        coords = [
            (-W * 0.498, -ya, za), (W * 0.498, -ya, za), (W * 0.498, ya, za), (-W * 0.498, ya, za),
            (-W * 0.498, -yb, zb), (W * 0.498, -yb, zb), (W * 0.498, yb, zb), (-W * 0.498, yb, zb),
        ]
        gv = [bm.verts.new(c) for c in coords]
        for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)):
            bm.faces.new([gv[k] for k in f])
        acc.add_from_bmesh("wood_ochre", bm)
        # Thin ink seam below gable plank
        if i > 0:
            acc.box("ink", W + 0.01, ya * 1.96, 0.024, loc=(0, 0, za - 0.018), bevel=0.0)

    # Corner dark timber posts & door frame on front (-Y) wall
    for sx in (-1, 1):
        for sy in (-1, 1):
            acc.box("wood_dark", 0.17, 0.17, H_WALL + 0.03, loc=(sx * W * 0.49, sy * D * 0.49, 0), bevel=0.015)

    # Door frame & threshold step on -Y front wall
    acc.box("wood_dark", 0.94, 0.16, 1.54, loc=(0.0, -D * 0.50, 0.0), bevel=0.015)
    acc.box("ink", 0.78, 0.17, 1.44, loc=(0.0, -D * 0.49, 0.02), bevel=0.0)
    acc.box("stone", 1.12, 0.48, 0.10, loc=(0.0, -D * 0.5 - 0.22, 0.0), bevel=0.02)

    # Window frames + cross mullions + snow sills (panes go into separate CabinWindowGlow mesh!)
    win_Configs = [
        ((-1.34, -D * 0.50, 0.68), 0.0),
        ((1.34, -D * 0.50, 0.68), 0.0),
        ((W * 0.50, -0.05, 0.78), math.radians(90.0)),
    ]
    glow_acc = MeshAccumulator("CabinWindowGlow")
    # Also add warm interior hearth glow right inside the doorway when door swings open!
    glow_acc.box("window_warm", 0.72, 0.08, 1.38, loc=(0.0, -D * 0.44, 0.04), bevel=0.0)

    for wloc, wrot in win_Configs:
        acc.box("wood_dark", 0.78, 0.15, 0.74, loc=wloc, rot=(0, 0, wrot), bevel=0.014)
        acc.box("ink", 0.06, 0.20, 0.62, loc=(wloc[0], wloc[1], wloc[2] + 0.06), rot=(0, 0, wrot), bevel=0.0)
        acc.box("ink", 0.64, 0.20, 0.06, loc=(wloc[0], wloc[1], wloc[2] + 0.35), rot=(0, 0, wrot), bevel=0.0)
        sill_off = Euler((0, 0, wrot)).to_matrix() @ Vector((0, -0.05, -0.04))
        acc.box("snow", 0.84, 0.25, 0.11, loc=Vector(wloc) + sill_off, rot=(0, 0, wrot), bevel=0.035)
        glow_acc.box("window_warm", 0.62, 0.17, 0.58, loc=(wloc[0], wloc[1], wloc[2] + 0.08), rot=(0, 0, wrot), bevel=0.0)

    # Overhanging timber eaves
    OVERHANG_X, OVERHANG_Y = 0.34, 0.38
    roof_slope = math.atan2(H_PEAK - H_WALL, D * 0.5)
    slope_len = math.hypot(D * 0.5 + OVERHANG_Y, (H_PEAK - H_WALL) * (1.0 + OVERHANG_Y / (D * 0.5)))
    for side in (-1, 1):
        cy = side * (slope_len * 0.5 - 0.04) * math.cos(roof_slope)
        cz = H_PEAK - (slope_len * 0.5 - 0.04) * math.sin(roof_slope) - 0.09
        acc.box("wood_dark", W + OVERHANG_X * 1.92, slope_len, 0.11, loc=(0, cy, cz), rot=(-side * roof_slope, 0, 0), bevel=0.02)

    # Sculpted puffy Snow Roof Blanket
    bm = bmesh.new()
    nx, ny = 18, 14
    for ix in range(nx + 1):
        ux = (ix / nx - 0.5) * (W + OVERHANG_X * 2.15)
        for iy in range(ny + 1):
            vy_norm = (iy / ny - 0.5) * 2.0
            dr = abs(vy_norm)
            uy = vy_norm * (D * 0.5 + OVERHANG_Y)
            bz = H_PEAK + 0.06 - dr * (H_PEAK - H_WALL) * (1.0 + OVERHANG_Y / (D * 0.5))
            puff = 0.26 * (1.0 - 0.18 * (dr ** 2)) + 0.028 * math.sin(ux * 2.1 + uy * 1.7)
            bm.verts.new((ux, uy, bz + puff))
    bm.verts.ensure_lookup_table()
    tv = list(bm.verts)
    gfaces = []
    for ix in range(nx):
        for iy in range(ny):
            gfaces.append(bm.faces.new((
                tv[ix * (ny + 1) + iy],
                tv[(ix + 1) * (ny + 1) + iy],
                tv[(ix + 1) * (ny + 1) + (iy + 1)],
                tv[ix * (ny + 1) + (iy + 1)],
            )))
    ext = bmesh.ops.extrude_face_region(bm, geom=gfaces)
    for ele in ext["geom"]:
        if isinstance(ele, bmesh.types.BMVert):
            ele.co.z -= 0.23
    acc.add_from_bmesh("snow", bm)

    # Stone Chimney + mortar ink bands + iron flue
    chim_x = -0.88
    acc.box("stone", 0.68, 0.68, 0.96, loc=(chim_x, 0.0, H_PEAK - 0.14), bevel=0.04)
    acc.box("ink", 0.70, 0.70, 0.025, loc=(chim_x, 0.0, H_PEAK + 0.24), bevel=0.0)
    acc.box("ink", 0.70, 0.70, 0.025, loc=(chim_x, 0.0, H_PEAK + 0.54), bevel=0.0)
    acc.box("snow", 0.76, 0.76, 0.11, loc=(chim_x, 0.0, H_PEAK + 0.78), bevel=0.04)
    acc.cyl("iron", 0.17, 0.17, 0.46, segs=12, loc=(chim_x, 0.0, H_PEAK + 0.84))
    acc.cyl("iron", 0.22, 0.22, 0.06, segs=12, loc=(chim_x, 0.0, H_PEAK + 1.26))

    # Stacked Firewood Pile against right gable (+X) with individual round logs!
    rng = random.Random(77)
    for row in range(4):
        n_logs = 7 - (row % 2)
        for col in range(n_logs):
            ly = -0.72 + col * 0.26 + (row % 2) * 0.12
            lz = 0.09 + row * 0.165
            lx = W * 0.5 + 0.34 + (rng.random() - 0.5) * 0.03
            acc.cyl("wood_dark", 0.09, 0.09, 0.58, segs=8, loc=(lx, ly, lz), rot=(0, math.radians(90), 0), z_bottom=False)
            acc.cyl("wood_end", 0.072, 0.072, 0.60, segs=8, loc=(lx, ly, lz), rot=(0, math.radians(90), 0), z_bottom=False)
    # Snow blanket over firewood stack
    acc.box("snow", 0.68, 2.02, 0.22, loc=(W * 0.5 + 0.34, 0.10, 0.68), bevel=0.08)

    # Wooden Barrel + Iron Hoops + Snow-topped Bucket at front-right corner
    acc.cyl("wood_warm", 0.24, 0.22, 0.62, segs=12, loc=(W * 0.5 + 0.35, -D * 0.5 + 0.25, 0.0))
    acc.cyl("iron", 0.248, 0.248, 0.04, segs=12, loc=(W * 0.5 + 0.35, -D * 0.5 + 0.25, 0.16))
    acc.cyl("iron", 0.242, 0.242, 0.04, segs=12, loc=(W * 0.5 + 0.35, -D * 0.5 + 0.25, 0.44))
    acc.cyl("snow", 0.23, 0.19, 0.09, segs=12, loc=(W * 0.5 + 0.35, -D * 0.5 + 0.25, 0.60))

    acc.cyl("wood_dark", 0.19, 0.22, 0.32, segs=10, loc=(W * 0.5 + 0.88, -D * 0.5 - 0.16, 0.0))
    acc.cyl("snow", 0.23, 0.18, 0.12, segs=10, loc=(W * 0.5 + 0.88, -D * 0.5 - 0.16, 0.30))

    # Snow-covered wooden porch bench on front-left (-Y)
    acc.box("wood_dark", 1.24, 0.42, 0.30, loc=(-1.35, -D * 0.5 - 0.28, 0.0), bevel=0.025)
    acc.box("snow", 1.30, 0.48, 0.14, loc=(-1.35, -D * 0.5 - 0.28, 0.28), bevel=0.06)

    acc.build_object(parent=cabin_root, smooth=False)
    glow_acc.build_object(parent=cabin_root, smooth=False)

    # Hinged Front Door Pivot at left jamb (-0.37, -D*0.51, 0.03)
    door_pivot = make_empty("CabinDoorPivot", loc=(-0.37, -D * 0.51, 0.03), parent=cabin_root)
    door_acc = MeshAccumulator("CabinDoorMesh")
    for p in range(3):
        door_acc.box("wood_warm", 0.23, 0.09, 1.38, loc=(0.12 + p * 0.25, 0.0, 0.0), bevel=0.012)
    door_acc.box("wood_dark", 0.70, 0.11, 0.09, loc=(0.37, -0.01, 0.25), bevel=0.01)
    door_acc.box("wood_dark", 0.70, 0.11, 0.09, loc=(0.37, -0.01, 1.08), bevel=0.01)
    door_acc.cyl("iron", 0.04, 0.04, 0.06, segs=8, loc=(0.64, -0.06, 0.68), rot=(math.radians(90), 0, 0), z_bottom=False)
    door_acc.build_object(parent=door_pivot, smooth=False)

    # Chimney smoke spawn point
    make_empty("ChimneyTip", loc=(chim_x, 0.0, H_PEAK + 1.32), parent=cabin_root)
    return cabin_root


# ==============================================================================
# 2. THREE LAYERED SNOW PINES (SnowPineTall, SnowPineMid, SnowPineSmall)
# ==============================================================================
def build_snow_pine(name, height, n_tiers, seed, layout_offset):
    rng = random.Random(seed)
    acc = MeshAccumulator(name)
    acc.cyl("wood_dark", height * 0.065, height * 0.055, height * 0.22, segs=8, loc=(0, 0, 0))

    base_rad = height * 0.35
    for t in range(n_tiers):
        frac = t / max(1, n_tiers - 1)
        z_bot = height * (0.09 + 0.63 * frac)
        tier_h = height * (0.37 - 0.10 * frac)
        r_bot = base_rad * (1.03 - 0.73 * frac)
        r_top = max(0.05, r_bot * 0.26) if t < n_tiers - 1 else 0.025

        bm = bmesh.new()
        segs = 14
        ring_b, ring_m, ring_t = [], [], []
        for s in range(segs):
            ang = (s / segs) * math.tau + t * 0.41
            scallop = 1.0 + 0.15 * math.sin(s * 3.0 + t * 1.7) + 0.06 * (rng.random() - 0.5)
            rb = r_bot * scallop
            rmid = (r_bot * 0.70 + r_top * 0.30) * (1.05 + 0.08 * math.cos(s * 2.0))
            zb_w = z_bot - 0.09 * math.cos(s * 3.0 + t) * (r_bot * 0.45)
            ring_b.append(bm.verts.new((rb * math.cos(ang), rb * math.sin(ang), zb_w)))
            ring_m.append(bm.verts.new((rmid * math.cos(ang), rmid * math.sin(ang), z_bot + tier_h * 0.48)))
            ring_t.append(bm.verts.new((r_top * math.cos(ang), r_top * math.sin(ang), z_bot + tier_h)))
        c_bot = bm.verts.new((0, 0, z_bot + 0.06))
        c_top = bm.verts.new((0, 0, z_bot + tier_h + 0.03))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_b[s], ring_b[sn], ring_m[sn], ring_m[s]))
            bm.faces.new((ring_m[s], ring_m[sn], ring_t[sn], ring_t[s]))
            bm.faces.new((c_bot, ring_b[sn], ring_b[s]))
            bm.faces.new((ring_t[s], ring_t[sn], c_top))
        acc.add_from_bmesh("snow", bm)

        # Comic interior pen-stroke accents tucked along bough tier underside rim
        for k in range(3):
            ang = k * (math.tau / 3.0) + t * 0.85
            rr = r_bot * 0.84
            acc.box(
                "ink", 0.16 * (1.0 - 0.4 * frac), 0.032, 0.032,
                loc=(rr * math.cos(ang), rr * math.sin(ang), z_bot + 0.05),
                rot=(0, 0, ang + math.pi * 0.5),
                bevel=0.0,
            )

    return acc.build_object(loc=layout_offset, smooth=True)


# ==============================================================================
# 3. ROCKS, SNOW MOUND, FALLEN LOG, STUMP, FIREWOOD BUNDLE, PINECONE, LANTERN
# ==============================================================================
def build_crag_rock(name, sx, sy, sz, seed, layout_offset):
    rng = random.Random(seed)
    acc = MeshAccumulator(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.85)
    for v in bm.verts:
        v.co.x *= sx * (0.84 + 0.32 * rng.random())
        v.co.y *= sy * (0.84 + 0.32 * rng.random())
        v.co.z = max(-0.05, (v.co.z + 0.56) * sz * (0.82 + 0.36 * rng.random()))
    acc.add_from_bmesh("stone", bm)

    # Snow cap cushion on top of crag
    bm_s = bmesh.new()
    bmesh.ops.create_uvsphere(bm_s, u_segments=10, v_segments=6, radius=0.52)
    for v in bm_s.verts:
        v.co.x *= sx * 0.85
        v.co.y *= sy * 0.78
        v.co.z = max(0.0, v.co.z * 0.32) + sz * 0.68
    acc.add_from_bmesh("snow", bm_s)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_snow_mound(layout_offset):
    acc = MeshAccumulator("SnowMound")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=0.78)
    for v in bm.verts:
        v.co.x *= 1.12
        v.co.y *= 0.96
        v.co.z = max(0.0, v.co.z * 0.68)
    acc.add_from_bmesh("snow", bm)
    acc.box("ink", 0.24, 0.03, 0.03, loc=(-0.22, -0.52, 0.22), rot=(0, 0, 0.3), bevel=0.0)
    acc.box("ink", 0.18, 0.03, 0.03, loc=(0.28, -0.46, 0.16), rot=(0, 0, -0.25), bevel=0.0)
    return acc.build_object(loc=layout_offset, smooth=True)


def build_fallen_log(layout_offset):
    acc = MeshAccumulator("FallenLog")
    acc.cyl("wood_dark", 0.30, 0.27, 2.2, segs=10, loc=(0, 0, 0.26), rot=(0, math.radians(90), 0), z_bottom=False)
    acc.cyl("wood_end", 0.23, 0.23, 2.23, segs=10, loc=(0, 0, 0.26), rot=(0, math.radians(90), 0), z_bottom=False)
    acc.cyl("ink", 0.15, 0.15, 2.25, segs=8, loc=(0, 0, 0.24), rot=(0, math.radians(90), 0), z_bottom=False)
    acc.box("snow", 2.05, 0.44, 0.18, loc=(0, 0, 0.46), bevel=0.07)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_tree_stump(layout_offset):
    acc = MeshAccumulator("TreeStump")
    acc.cyl("wood_dark", 0.38, 0.31, 0.48, segs=10, loc=(0, 0, 0))
    acc.cyl("wood_end", 0.27, 0.27, 0.50, segs=10, loc=(0, 0, 0))
    acc.box("snow", 0.42, 0.36, 0.12, loc=(-0.08, 0.06, 0.46), bevel=0.05)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_wood_bundle(layout_offset):
    acc = MeshAccumulator("WoodBundle")
    offsets = [(-0.09, 0.08), (0.09, 0.08), (0.0, 0.21), (-0.11, 0.20), (0.11, 0.20)]
    for oy, oz in offsets:
        acc.cyl("wood_warm", 0.065, 0.065, 0.72, segs=8, loc=(0, oy, oz), rot=(0, math.radians(90), 0), z_bottom=False)
        acc.cyl("wood_end", 0.048, 0.048, 0.74, segs=8, loc=(0, oy, oz), rot=(0, math.radians(90), 0), z_bottom=False)
    # Rust cloth tying strap + dusting of snow
    acc.box("rust_cloth", 0.12, 0.36, 0.26, loc=(0, 0.04, 0.04), bevel=0.02)
    acc.box("snow", 0.46, 0.24, 0.08, loc=(0, 0.04, 0.25), bevel=0.03)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_pine_cone(layout_offset):
    acc = MeshAccumulator("PineConeProp")
    for i in range(4):
        r = 0.07 + 0.045 * math.sin((i + 0.6) / 4.2 * math.pi)
        acc.cyl("pine_cone", r, r * 0.72, 0.08, segs=7, loc=(0, 0, i * 0.055))
    return acc.build_object(loc=layout_offset, smooth=False)


def build_trail_lantern(layout_offset):
    acc = MeshAccumulator("TrailLantern")
    acc.cyl("wood_dark", 0.06, 0.05, 1.55, segs=8, loc=(0, 0, 0))
    acc.box("wood_dark", 0.52, 0.08, 0.08, loc=(0.20, 0, 1.44), bevel=0.01)
    acc.box("iron", 0.24, 0.24, 0.06, loc=(0.38, 0, 1.32), bevel=0.01)
    acc.box("window_warm", 0.18, 0.18, 0.24, loc=(0.38, 0, 1.08), bevel=0.01)
    acc.box("iron", 0.22, 0.22, 0.05, loc=(0.38, 0, 1.03), bevel=0.01)
    acc.box("snow", 0.26, 0.26, 0.07, loc=(0.38, 0, 1.37), bevel=0.025)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_wood_bird_feeder(layout_offset):
    """Wooden cabin-yard bird feeder with snow-capped gable roof for Snow Detective cases."""
    acc = MeshAccumulator("WoodBirdFeeder")
    # Post & snow collar at base
    acc.cyl("wood_dark", 0.065, 0.058, 1.12, segs=8, loc=(0, 0, 0))
    acc.cyl("snow", 0.28, 0.18, 0.09, segs=10, loc=(0, 0, 0))
    # Feeding tray + raised rim
    acc.box("wood_ochre", 0.62, 0.50, 0.06, loc=(0, 0, 1.08), bevel=0.015)
    acc.box("wood_warm", 0.66, 0.06, 0.09, loc=(0, -0.23, 1.10), bevel=0.01)
    acc.box("wood_warm", 0.66, 0.06, 0.09, loc=(0, 0.23, 1.10), bevel=0.01)
    acc.box("wood_warm", 0.06, 0.44, 0.09, loc=(-0.30, 0, 1.10), bevel=0.01)
    acc.box("wood_warm", 0.06, 0.44, 0.09, loc=(0.30, 0, 1.10), bevel=0.01)
    # Corner pillars & pitched roof
    for sx in (-0.23, 0.23):
        for sy in (-0.17, 0.17):
            acc.box("wood_dark", 0.05, 0.05, 0.34, loc=(sx, sy, 1.14), bevel=0.008)
    acc.box("wood_warm", 0.46, 0.58, 0.05, loc=(-0.17, 0, 1.52), rot=(0, math.radians(-28), 0), bevel=0.012)
    acc.box("wood_warm", 0.46, 0.58, 0.05, loc=(0.17, 0, 1.52), rot=(0, math.radians(28), 0), bevel=0.012)
    # Thick snow cap on roof
    acc.box("snow", 0.44, 0.60, 0.08, loc=(-0.16, 0, 1.57), rot=(0, math.radians(-28), 0), bevel=0.03)
    acc.box("snow", 0.44, 0.60, 0.08, loc=(0.16, 0, 1.57), rot=(0, math.radians(28), 0), bevel=0.03)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_clue_feather(layout_offset):
    """Owl striped flight feather resting on a small snow tuft (Snow Story Theater clue)."""
    acc = MeshAccumulator("ClueFeather")
    acc.cyl("snow", 0.30, 0.20, 0.06, segs=10, loc=(0, 0, 0))
    # Tilted feather quill + cream/barred vane
    tilt = (math.radians(22), math.radians(-28), math.radians(15))
    acc.cyl("ink", 0.016, 0.008, 0.62, segs=6, loc=(-0.05, 0.02, 0.04), rot=tilt)
    acc.box("snow", 0.16, 0.03, 0.44, loc=(-0.14, 0.06, 0.16), rot=tilt, bevel=0.012)
    acc.box("wood_dark", 0.17, 0.034, 0.06, loc=(-0.16, 0.07, 0.24), rot=tilt, bevel=0.008)
    acc.box("wood_dark", 0.15, 0.034, 0.055, loc=(-0.21, 0.09, 0.36), rot=tilt, bevel=0.008)
    acc.box("ink", 0.12, 0.036, 0.05, loc=(-0.25, 0.11, 0.47), rot=tilt, bevel=0.008)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_clue_shell_heap(layout_offset):
    """Freshly stripped pinecone scales & cores scattered on snow (Squirrel feeding clue)."""
    acc = MeshAccumulator("ClueShellHeap")
    acc.cyl("track_rim", 0.40, 0.36, 0.02, segs=12, loc=(0, 0, 0))
    # Stripped central cob + scattered scale flakes
    acc.cyl("wood_end", 0.035, 0.028, 0.22, segs=7, loc=(-0.06, 0.04, 0.05), rot=(0.3, 1.2, 0.4))
    acc.cyl("pine_cone", 0.075, 0.05, 0.14, segs=7, loc=(0.12, -0.06, 0.03), rot=(1.1, 0.3, 0.8))
    flakes = [
        (-0.16, -0.10, 0.4), (0.04, 0.16, 1.1), (0.20, 0.08, 2.0),
        (-0.04, -0.18, 2.6), (-0.20, 0.11, 0.9), (0.14, -0.17, 1.7),
    ]
    for fx, fy, frot in flakes:
        acc.box("pine_cone", 0.085, 0.065, 0.024, loc=(fx, fy, 0.022), rot=(0.18, -0.15, frot), bevel=0.008)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_clue_gnawed_twig(layout_offset):
    """Low winter shrub branch with bright freshly gnawed 45-degree incisor cuts (Hare clue)."""
    acc = MeshAccumulator("ClueGnawedTwig")
    acc.cyl("snow", 0.32, 0.22, 0.06, segs=10, loc=(0, 0, 0))
    # Main woody stems + bright pale gnawed inner bark patches + wood chips on snow
    acc.cyl("wood_dark", 0.055, 0.045, 0.48, segs=8, loc=(-0.05, 0, 0.03), rot=(0.15, 0.32, 0))
    acc.box("wood_end", 0.065, 0.062, 0.15, loc=(0.02, 0.01, 0.22), rot=(0.15, 0.32, 0), bevel=0.01)
    acc.cyl("wood_end", 0.044, 0.040, 0.07, segs=8, loc=(0.10, 0.06, 0.44), rot=(0.15, 0.85, 0))
    acc.cyl("wood_dark", 0.042, 0.032, 0.34, segs=7, loc=(-0.08, -0.04, 0.10), rot=(-0.25, -0.48, 0))
    acc.box("wood_end", 0.05, 0.048, 0.10, loc=(-0.18, -0.09, 0.26), rot=(-0.25, -0.48, 0), bevel=0.008)
    for cx, cy, cr in [(0.14, -0.08, 0.4), (0.06, 0.14, 1.2), (-0.12, 0.10, 2.1)]:
        acc.box("wood_end", 0.055, 0.032, 0.016, loc=(cx, cy, 0.055), rot=(0, 0, cr), bevel=0.004)
    return acc.build_object(loc=layout_offset, smooth=False)


# ==============================================================================
# 3B. CABIN YARD HOMESTEAD BUILDINGS & WINTER SOLSTICE STRUCTURES (Stage 2)
# ==============================================================================
def build_yard_stake(layout_offset):
    """Unbuilt homestead plot marker: 4 pegged timber corner stakes + small wooden placard."""
    acc = MeshAccumulator("YardBuildStake")
    for sx in (-0.65, 0.65):
        for sy in (-0.55, 0.55):
            acc.cyl("wood_warm", 0.055, 0.048, 0.34, segs=7, loc=(sx, sy, 0))
            acc.cyl("snow", 0.072, 0.062, 0.05, segs=7, loc=(sx, sy, 0.33))
    # Rope/slat outline bars + small sign post
    acc.box("wood_ochre", 1.24, 0.045, 0.035, loc=(0, -0.55, 0.20), bevel=0.008)
    acc.box("wood_ochre", 1.24, 0.045, 0.035, loc=(0, 0.55, 0.20), bevel=0.008)
    acc.cyl("wood_dark", 0.045, 0.04, 0.72, segs=7, loc=(0, -0.58, 0))
    acc.box("wood_end", 0.46, 0.06, 0.28, loc=(0, -0.60, 0.46), rot=(0.12, 0, 0), bevel=0.015)
    acc.box("snow", 0.48, 0.08, 0.055, loc=(0, -0.60, 0.73), bevel=0.015)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_yard_birdhouse(layout_offset):
    """Tall Pine Owl Roost & Birdhouse (attracts SnowyOwl to the Cabin Yard!)."""
    acc = MeshAccumulator("YardBirdhouse")
    acc.cyl("snow", 0.46, 0.30, 0.14, segs=12, loc=(0, 0, 0))
    acc.cyl("wood_dark", 0.095, 0.078, 1.88, segs=9, loc=(0, 0, 0))
    # Crossbar roosting perch with snow dust + diagonal braces
    acc.cyl("wood_warm", 0.045, 0.045, 1.22, segs=8, loc=(0, -0.06, 1.56), rot=(0, math.radians(90), 0), z_bottom=False)
    acc.box("wood_dark", 0.36, 0.07, 0.07, loc=(-0.18, 0, 1.68), rot=(0, math.radians(38), 0), bevel=0.01)
    acc.box("wood_dark", 0.36, 0.07, 0.07, loc=(0.18, 0, 1.68), rot=(0, math.radians(-38), 0), bevel=0.01)
    # Cozy elevated wooden owl house + dark round doorway + glowing mini lantern
    acc.box("wood_warm", 0.76, 0.64, 0.08, loc=(0, 0, 1.82), bevel=0.015)
    acc.box("wood_ochre", 0.64, 0.52, 0.56, loc=(0, 0, 1.88), bevel=0.02)
    acc.cyl("ink", 0.13, 0.13, 0.06, segs=12, loc=(0, -0.26, 2.16), rot=(math.radians(90), 0, 0), z_bottom=False)
    acc.cyl("wood_dark", 0.032, 0.032, 0.22, segs=7, loc=(0, -0.33, 1.98), rot=(math.radians(90), 0, 0), z_bottom=False)
    # Pitched gable roof + thick snow cap
    acc.box("wood_dark", 0.54, 0.68, 0.06, loc=(-0.21, 0, 2.48), rot=(0, math.radians(-32), 0), bevel=0.012)
    acc.box("wood_dark", 0.54, 0.68, 0.06, loc=(0.21, 0, 2.48), rot=(0, math.radians(32), 0), bevel=0.012)
    acc.box("snow", 0.54, 0.72, 0.10, loc=(-0.20, 0, 2.55), rot=(0, math.radians(-32), 0), bevel=0.03)
    acc.box("snow", 0.54, 0.72, 0.10, loc=(0.20, 0, 2.55), rot=(0, math.radians(32), 0), bevel=0.03)
    # Warm mini lantern hanging from right eave
    acc.box("window_warm", 0.12, 0.12, 0.16, loc=(0.44, -0.10, 1.66), bevel=0.01)
    acc.box("iron", 0.15, 0.15, 0.04, loc=(0.44, -0.10, 1.82), bevel=0.008)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_yard_haystack(layout_offset):
    """Warm Golden Winter Haystack & Sun-Nest (attracts BabyLynx to the Cabin Yard!)."""
    acc = MeshAccumulator("YardHaystack")
    acc.cyl("snow", 1.10, 0.96, 0.10, segs=14, loc=(0, 0, 0))
    # Plump tiered golden straw dome + wooden center pole
    acc.cyl("hay_gold", 0.92, 0.86, 0.54, segs=14, loc=(0, 0, 0.06))
    acc.cyl("hay_gold", 0.84, 0.64, 0.50, segs=14, loc=(0, 0, 0.54))
    acc.cyl("hay_gold", 0.62, 0.28, 0.38, segs=12, loc=(0, 0, 0.98))
    acc.cyl("wood_dark", 0.065, 0.055, 1.72, segs=8, loc=(0, 0, 0))
    # Thick winter snow cap resting atop haystack + rust tie rope + cozy front lynx cushion
    acc.cyl("snow", 0.68, 0.18, 0.34, segs=12, loc=(-0.04, 0.04, 1.12))
    acc.cyl("rust_cloth", 0.88, 0.88, 0.07, segs=14, loc=(0, 0, 0.48))
    acc.cyl("rust_cloth", 0.44, 0.40, 0.09, segs=12, loc=(0.46, -0.68, 0.05))
    acc.cyl("hay_gold", 0.35, 0.32, 0.08, segs=12, loc=(0.46, -0.68, 0.10))
    return acc.build_object(loc=layout_offset, smooth=True)


def build_yard_feed_table(layout_offset):
    """Timber Treats Trestle & Snow Belly-Slide Ramp (attracts RiverOtter to the Cabin Yard!)."""
    acc = MeshAccumulator("YardFeedTable")
    # Low covered log feeding table on left
    for lx in (-0.52, 0.12):
        for ly in (-0.30, 0.30):
            acc.cyl("wood_dark", 0.055, 0.05, 0.62, segs=7, loc=(lx, ly, 0))
    acc.box("wood_ochre", 0.86, 0.78, 0.08, loc=(-0.20, 0, 0.58), bevel=0.02)
    # Treats & pinecones on tray
    for tx, ty in [(-0.36, -0.12), (-0.12, 0.10), (-0.24, -0.18), (-0.04, -0.08)]:
        acc.cyl("pine_cone", 0.065, 0.045, 0.10, segs=7, loc=(tx, ty, 0.66))
    # Shelter canopy over feed table
    for lx in (-0.52, 0.12):
        acc.box("wood_warm", 0.06, 0.06, 0.56, loc=(lx, 0.28, 0.64), bevel=0.01)
    acc.box("wood_warm", 0.96, 0.86, 0.06, loc=(-0.20, 0.02, 1.16), rot=(0.22, 0, 0), bevel=0.015)
    acc.box("snow", 0.98, 0.88, 0.10, loc=(-0.20, 0.02, 1.23), rot=(0.22, 0, 0), bevel=0.03)
    # Playful sculpted snow belly-slide ramp on right with ice-blue chute!
    acc.box("snow", 0.72, 1.38, 0.42, loc=(0.66, 0.06, 0.0), rot=(0.28, 0, 0), bevel=0.10)
    acc.box("track_rim", 0.38, 1.28, 0.06, loc=(0.66, 0.02, 0.42), rot=(0.28, 0, 0), bevel=0.025)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_yard_woodshed(layout_offset):
    """Hearth Firewood Lean-to Shed & Festive Solstice Lantern Rack (boosts smoke & unlocks Solstice Night!)."""
    acc = MeshAccumulator("YardWoodShed")
    # Timber lean-to shed frame
    acc.box("wood_dark", 1.56, 0.92, 0.09, loc=(0, 0, 0), bevel=0.02)
    for px in (-0.68, 0.68):
        acc.box("wood_dark", 0.09, 0.09, 1.38, loc=(px, -0.36, 0.08), bevel=0.01)
        acc.box("wood_dark", 0.09, 0.09, 1.12, loc=(px, 0.36, 0.08), bevel=0.01)
    # Stacked rows of split seasoned firewood logs inside shed!
    for row in range(4):
        for col in range(6):
            lx = -0.50 + col * 0.20 + (row % 2) * 0.03
            lz = 0.18 + row * 0.17
            acc.cyl("wood_warm", 0.082, 0.082, 0.72, segs=8, loc=(lx, 0, lz), rot=(math.radians(90), 0, 0), z_bottom=False)
            acc.cyl("wood_end", 0.062, 0.062, 0.74, segs=8, loc=(lx, 0, lz), rot=(math.radians(90), 0, 0), z_bottom=False)
    # Slanted timber roof + thick snow blanket
    acc.box("wood_ochre", 1.76, 1.14, 0.07, loc=(0, 0.02, 1.28), rot=(-0.22, 0, 0), bevel=0.018)
    acc.box("snow", 1.78, 1.16, 0.12, loc=(0, 0.02, 1.35), rot=(-0.22, 0, 0), bevel=0.04)
    # Attached Solstice Lantern Crossbar with 3 warm glowing lanterns & rust bunting!
    acc.cyl("wood_dark", 0.05, 0.042, 1.98, segs=8, loc=(0.98, -0.25, 0))
    acc.box("wood_warm", 1.24, 0.07, 0.07, loc=(0.44, -0.25, 1.88), bevel=0.01)
    for lx in (0.02, 0.48, 0.94):
        acc.box("iron", 0.16, 0.16, 0.04, loc=(lx, -0.25, 1.80), bevel=0.008)
        acc.box("window_warm", 0.13, 0.13, 0.18, loc=(lx, -0.25, 1.62), bevel=0.01)
        acc.box("rust_cloth", 0.10, 0.04, 0.09, loc=(lx + 0.20, -0.25, 1.81), bevel=0.008)
    return acc.build_object(loc=layout_offset, smooth=False)


# ==============================================================================
# 3C. STAGE 3 WINTER VALLEY BIOME PROPS (Birch Creek, Frozen Mirror Lake, Windy Ridge)
# ==============================================================================
def build_white_birch(layout_offset):
    """Slender Ligne Claire paper-birch tree with black ink bark stripes and snow branch tufts."""
    acc = MeshAccumulator("WhiteBirchTree")
    acc.cyl("snow", 0.54, 0.36, 0.14, segs=10, loc=(0, 0, 0))
    # Main slightly leaning white trunk + ink lenticel bands
    acc.cyl("birch_bark", 0.20, 0.15, 1.85, segs=9, loc=(0, 0, 0.04), rot=(0.04, -0.05, 0))
    acc.cyl("birch_bark", 0.145, 0.095, 1.95, segs=9, loc=(-0.09, -0.07, 1.82), rot=(-0.06, 0.07, 0))
    # Secondary upper fork limb
    acc.cyl("birch_bark", 0.10, 0.055, 1.48, segs=8, loc=(-0.04, -0.04, 1.68), rot=(0.24, -0.34, 0))
    acc.cyl("wood_dark", 0.048, 0.024, 0.88, segs=7, loc=(0.12, 0.06, 2.75), rot=(-0.34, 0.30, 0))

    # Crisp horizontal black ink birch-bark markings along trunk
    bark_marks = [
        (0.0, -0.185, 0.42, 0.17, 0.045),
        (0.14, -0.11, 0.78, 0.15, 0.040),
        (-0.15, -0.08, 1.14, 0.18, 0.048),
        (0.03, -0.155, 1.52, 0.14, 0.038),
        (-0.08, -0.19, 2.15, 0.13, 0.036),
        (0.04, -0.17, 2.68, 0.12, 0.034),
        (-0.16, -0.11, 3.12, 0.10, 0.032),
    ]
    for mx, my, mz, mw, mh in bark_marks:
        acc.box("ink", mw, 0.05, mh, loc=(mx, my, mz), rot=(0, 0, mx * 2.2), bevel=0.0)

    # Airy snow-draped winter canopy puffs (distinct rounded pillows vs conical pines!)
    canopy_puffs = [
        ((0.02, -0.06, 3.62), (0.86, 0.78, 0.38)),
        ((-0.56, -0.34, 2.96), (0.66, 0.60, 0.32)),
        ((0.46, 0.32, 3.34), (0.62, 0.56, 0.30)),
    ]
    for (px, py, pz), (sx, sy, sz) in canopy_puffs:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=7, radius=1.0)
        for v in bm.verts:
            v.co.x *= sx
            v.co.y *= sy
            v.co.z = v.co.z * sz if v.co.z > 0 else v.co.z * sz * 0.45
        acc.add_from_bmesh("snow", bm, loc=(px, py, pz))
    return acc.build_object(loc=layout_offset, smooth=True)


def build_birch_small(layout_offset):
    """Twin young white-birch saplings along the winter creek bank."""
    acc = MeshAccumulator("BirchSmall")
    acc.cyl("snow", 0.44, 0.30, 0.11, segs=9, loc=(0, 0, 0))
    acc.cyl("birch_bark", 0.12, 0.068, 2.35, segs=8, loc=(-0.10, 0, 0.03), rot=(0.06, -0.12, 0))
    acc.cyl("birch_bark", 0.095, 0.052, 1.85, segs=8, loc=(0.12, 0.04, 0.03), rot=(-0.08, 0.18, 0))
    for mz, mx in [(0.48, -0.14), (0.96, -0.18), (1.48, -0.24), (0.66, 0.22), (1.22, 0.30)]:
        acc.box("ink", 0.11, 0.045, 0.036, loc=(mx, -0.09, mz), bevel=0.0)
    for (px, py, pz), r in [((-0.34, -0.12, 2.28), 0.52), ((0.42, 0.16, 1.82), 0.44)]:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=r)
        for v in bm.verts:
            v.co.z *= 0.48
        acc.add_from_bmesh("snow", bm, loc=(px, py, pz))
    return acc.build_object(loc=layout_offset, smooth=True)


def build_stepping_stone(layout_offset):
    """Flat slate creek stepping boulder with wet dark rim and crescent snow cap."""
    acc = MeshAccumulator("SteppingStone")
    acc.cyl("stone_dark", 0.64, 0.58, 0.24, segs=10, loc=(0, 0, -0.10))
    acc.cyl("stone", 0.56, 0.50, 0.15, segs=10, loc=(0, 0, 0.10))
    acc.box("snow", 0.44, 0.26, 0.08, loc=(-0.16, 0.24, 0.22), rot=(0, 0, 0.42), bevel=0.035)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_push_bridge_log(layout_offset):
    """Tall notched cedar trunk hinged at base (0,0,0): tips from upright (+Z in Blender / +Y in Three.js)
    to horizontal (+Z in Three.js when rotation.x = +pi/2) to form a flat-topped creek footbridge!"""
    acc = MeshAccumulator("PushBridgeLog")
    L = 4.55
    # Main cedar trunk extending from z=0 to z=L
    acc.cyl("wood_dark", 0.36, 0.32, L, segs=10, loc=(0, 0, 0.0))
    acc.cyl("wood_end", 0.27, 0.25, L + 0.03, segs=10, loc=(0, 0, -0.015))
    # Flattened ochre plank walkway along +Y face (becomes +Y top surface when fallen horizontal!)
    acc.box("wood_ochre", 0.54, 0.14, L - 0.24, loc=(0, 0.23, 0.12), bevel=0.025)
    # Snow-trimmed side curbs along the bridge walkway
    acc.box("snow", 0.13, 0.10, L - 0.36, loc=(-0.25, 0.28, 0.18), bevel=0.03)
    acc.box("snow", 0.13, 0.10, L - 0.36, loc=(0.25, 0.28, 0.18), bevel=0.03)
    # Bright beaver/axe wedge notch on -Y face near base so players immediately spot it can tip over!
    acc.box("wood_end", 0.48, 0.22, 0.28, loc=(0, -0.23, 0.36), bevel=0.015)
    acc.box("ink", 0.50, 0.12, 0.05, loc=(0, -0.30, 0.48), bevel=0.0)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_thin_ice_patch(layout_offset):
    """Darker translucent-look thin ice slab on the Frozen Mirror Lake."""
    acc = MeshAccumulator("ThinIcePatch")
    acc.cyl("ice_thin", 1.85, 1.80, 0.024, segs=11, loc=(0, 0, 0.0))
    acc.cyl("ice_crystal", 1.94, 1.90, 0.012, segs=11, loc=(0, 0, -0.004))
    # Subtle frost snow beads along rim
    for k in range(5):
        ang = k * (math.tau / 5.0) + 0.3
        acc.box("snow", 0.36, 0.16, 0.04, loc=(math.cos(ang) * 1.78, math.sin(ang) * 1.78, 0.018), rot=(0, 0, ang + 1.57), bevel=0.015)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_thin_ice_crack(layout_offset):
    """Crisp Ligne Claire ink & white-frost fracture star that appears when ThinIcePatch cracks!"""
    acc = MeshAccumulator("ThinIceCrack")
    rays = [
        (0.0, 0.0, 1.55, 0.15),
        (0.10, -0.05, 1.42, 1.18),
        (-0.08, 0.06, 1.48, 2.26),
        (0.38, 0.32, 0.78, 0.72),
        (-0.42, -0.26, 0.82, -0.58),
    ]
    for rx, ry, rlen, rrot in rays:
        acc.box("snow", rlen + 0.08, 0.075, 0.014, loc=(rx, ry, 0.008), rot=(0, 0, rrot), bevel=0.0)
        acc.box("ink", rlen, 0.036, 0.020, loc=(rx, ry, 0.014), rot=(0, 0, rrot), bevel=0.0)
    return acc.build_object(loc=layout_offset, smooth=False)


def build_lake_reed_drift(layout_offset):
    """Snow-drift bumper on the Frozen Lake with golden winter reeds and cattails."""
    acc = MeshAccumulator("LakeReedDrift")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=7, radius=0.88)
    for v in bm.verts:
        v.co.x *= 1.32
        v.co.y *= 0.82
        v.co.z = max(0.0, v.co.z * 0.52)
    acc.add_from_bmesh("snow", bm)
    reeds = [(-0.42, 0.05, 1.15, 0.12), (-0.12, -0.08, 1.38, -0.06), (0.22, 0.08, 1.24, 0.15), (0.48, -0.04, 0.96, 0.22)]
    for rx, ry, rh, rtilt in reeds:
        acc.cyl("hay_gold", 0.024, 0.018, rh, segs=6, loc=(rx, ry, 0.15), rot=(0.05, rtilt, 0))
        if rh > 1.1:
            acc.cyl("wood_dark", 0.048, 0.044, 0.24, segs=7, loc=(rx + math.sin(rtilt) * (rh * 0.76), ry, 0.15 + rh * 0.72), rot=(0.05, rtilt, 0))
    return acc.build_object(loc=layout_offset, smooth=True)


def build_ridge_stone_cairn(layout_offset):
    """North Windy Ridge summit stone cairn & rust-pennant wind beacon."""
    acc = MeshAccumulator("RidgeStoneCairn")
    tiers = [
        (1.15, 1.05, 0.36, 0.0, 0.0),
        (0.90, 0.82, 0.34, 0.32, 0.25),
        (0.68, 0.62, 0.30, 0.62, -0.20),
        (0.46, 0.44, 0.26, 0.88, 0.40),
    ]
    for sx, sy, sz, z0, rz in tiers:
        acc.box("stone", sx, sy, sz, loc=(0, 0, z0), rot=(0, 0, rz), bevel=0.05)
        acc.box("snow", sx * 0.86, sy * 0.82, 0.09, loc=(-0.03, 0.03, z0 + sz - 0.02), rot=(0, 0, rz), bevel=0.035)
    # Weathered timber wind-post + rust cloth pennant streaming in the wind
    acc.cyl("wood_dark", 0.055, 0.045, 1.65, segs=8, loc=(0, 0, 1.05))
    acc.box("wood_warm", 0.86, 0.06, 0.06, loc=(0.36, 0, 2.52), bevel=0.01)
    acc.box("rust_cloth", 0.72, 0.035, 0.26, loc=(0.44, 0, 2.24), bevel=0.01)
    acc.box("rust_cloth", 0.34, 0.032, 0.16, loc=(0.92, 0, 2.29), bevel=0.008)
    return acc.build_object(loc=layout_offset, smooth=False)


# ==============================================================================
# 4. ELEVEN AUTHENTIC 3D SNOW FOOTPRINT & WING STAMPS (oriented facing -Y / +Z forward)
# ==============================================================================
def build_track_stamp(name, blobs, layout_offset):
    """Each blob is (x, y, sx, sy, rot_z). Builds recessed blue snow rim + dark ink center."""
    acc2 = MeshAccumulator(name)
    for bx, by, sx, sy, brot in blobs:
        acc2.box("track_rim", sx * 1.34, sy * 1.30, 0.012, loc=(bx + 0.02, by - 0.018, 0.0), rot=(0, 0, brot), bevel=min(sx, sy) * 0.45)
        acc2.box("track_ink", sx, sy, 0.020, loc=(bx, by, 0.007), rot=(0, 0, brot), bevel=min(sx, sy) * 0.40)
    return acc2.build_object(loc=layout_offset, smooth=True)


# Lay out separated in .blend for comfortable inspection; reset to origin right before GLB export!
assets = [
    build_warm_cabin((0, 0, 0)),
    build_snow_pine("SnowPineTall", 4.1, 5, 101, (7.0, 0, 0)),
    build_snow_pine("SnowPineMid", 3.1, 4, 202, (11.0, 0, 0)),
    build_snow_pine("SnowPineSmall", 2.1, 4, 303, (14.5, 0, 0)),
    build_white_birch((18.0, 0, 0)),
    build_birch_small((21.5, 0, 0)),
    build_crag_rock("CragRockA", 1.45, 0.82, 1.32, 404, (-6.5, 0, 0)),
    build_crag_rock("CragRockB", 1.15, 0.95, 0.92, 505, (-10.0, 0, 0)),
    build_snow_mound((-6.5, -4.0, 0)),
    build_fallen_log((-10.5, -4.0, 0)),
    build_tree_stump((-14.0, -4.0, 0)),
    build_wood_bundle((-6.5, -7.0, 0)),
    build_pine_cone((-9.0, -7.0, 0)),
    build_trail_lantern((-11.5, -7.0, 0)),
    build_wood_bird_feeder((-14.0, -7.0, 0)),
    build_clue_feather((-6.5, -9.5, 0)),
    build_clue_shell_heap((-9.0, -9.5, 0)),
    build_clue_gnawed_twig((-11.5, -9.5, 0)),
    build_yard_stake((-6.5, -12.5, 0)),
    build_yard_birdhouse((-9.5, -12.5, 0)),
    build_yard_haystack((-12.5, -12.5, 0)),
    build_yard_feed_table((-15.8, -12.5, 0)),
    build_yard_woodshed((-19.5, -12.5, 0)),
    build_stepping_stone((-6.5, -16.0, 0)),
    build_push_bridge_log((-9.5, -16.0, 0)),
    build_thin_ice_patch((-13.5, -16.0, 0)),
    build_thin_ice_crack((-18.0, -16.0, 0)),
    build_lake_reed_drift((-22.0, -16.0, 0)),
    build_ridge_stone_cairn((-25.5, -16.0, 0)),
    # 11 Distinct Footprint & Swoop Stamps:
    # 1. Ranger Boot: sole + heel
    build_track_stamp("TrackBoot", [
        (0.0, 0.07, 0.13, 0.17, 0.0),
        (0.0, -0.10, 0.11, 0.10, 0.0),
    ], (0.0, -8.0, 0)),
    # 2. Fawn Cloven Hoof: paired slender pointed halves (( ))
    build_track_stamp("TrackFawn", [
        (-0.055, 0.0, 0.062, 0.21, 0.14),
        (0.055, 0.0, 0.062, 0.21, -0.14),
    ], (1.2, -8.0, 0)),
    # 3. Red Fox: 4 oval toes in clean chevron + heel pad
    build_track_stamp("TrackFox", [
        (0.0, -0.06, 0.10, 0.08, 0.0),
        (-0.045, 0.08, 0.052, 0.082, 0.12),
        (0.045, 0.08, 0.052, 0.082, -0.12),
        (-0.095, 0.015, 0.050, 0.078, 0.30),
        (0.095, 0.015, 0.050, 0.078, -0.30),
    ], (2.4, -8.0, 0)),
    # 4. Snowshoe Hare: Y-jump! 2 long hindfeet ahead + 2 small forepaws staggered behind
    build_track_stamp("TrackHare", [
        (-0.09, 0.13, 0.075, 0.22, 0.10),
        (0.09, 0.13, 0.075, 0.22, -0.10),
        (0.0, -0.06, 0.068, 0.075, 0.0),
        (0.02, -0.18, 0.068, 0.075, 0.0),
    ], (3.6, -8.0, 0)),
    # 5. Red Squirrel: side-by-side 4 small paws in neat bounding box
    build_track_stamp("TrackSquirrel", [
        (-0.085, 0.08, 0.055, 0.11, 0.12),
        (0.085, 0.08, 0.055, 0.11, -0.12),
        (-0.050, -0.06, 0.050, 0.07, 0.0),
        (0.050, -0.06, 0.050, 0.07, 0.0),
    ], (4.8, -8.0, 0)),
    # 6. Little Boar: compact wide cloven hooves + 2 outer dewclaw dots behind!
    build_track_stamp("TrackBoar", [
        (-0.058, 0.04, 0.078, 0.16, 0.10),
        (0.058, 0.04, 0.078, 0.16, -0.10),
        (-0.125, -0.10, 0.052, 0.058, 0.25),
        (0.125, -0.10, 0.052, 0.058, -0.25),
    ], (6.0, -8.0, 0)),
    # 7. Snow Ptarmigan (Bird): 3-toed bamboo-leaf fork \|/ + tiny rear hallux dot
    build_track_stamp("TrackBird", [
        (0.0, 0.07, 0.045, 0.19, 0.0),
        (-0.075, 0.04, 0.045, 0.17, 0.56),
        (0.075, 0.04, 0.045, 0.17, -0.56),
        (0.0, -0.08, 0.042, 0.065, 0.0),
    ], (7.2, -8.0, 0)),
    # 8. Owl Swoop Wing-Sweep Impression: dramatic fanned flight feathers brushed across the snow!
    build_track_stamp("TrackWingSweep", [
        (0.0, -0.04, 0.14, 0.20, 0.0),
        (-0.28, 0.02, 0.34, 0.065, 0.22),
        (-0.38, 0.14, 0.44, 0.058, 0.38),
        (-0.46, 0.27, 0.50, 0.052, 0.52),
        (-0.50, 0.41, 0.46, 0.046, 0.66),
        (0.28, 0.02, 0.34, 0.065, -0.22),
        (0.38, 0.14, 0.44, 0.058, -0.38),
        (0.46, 0.27, 0.50, 0.052, -0.52),
        (0.50, 0.41, 0.46, 0.046, -0.66),
    ], (9.0, -8.0, 0)),
    # 9. Snowy Owl Zygodactyl X-Talon Track: 2 toes forward + 2 toes backward in crisp X cross!
    build_track_stamp("TrackOwl", [
        (0.0, 0.0, 0.075, 0.075, 0.0),
        (-0.072, 0.095, 0.048, 0.165, 0.52),
        (0.072, 0.095, 0.048, 0.165, -0.52),
        (-0.068, -0.092, 0.046, 0.155, -0.55),
        (0.068, -0.092, 0.046, 0.155, 0.55),
    ], (10.8, -8.0, 0)),
    # 10. Baby Lynx Retracted-Claw Round Snowshoe Cat Paw: wide trilobed heel + 4 round asymmetrical toes (no claw tips!)
    build_track_stamp("TrackLynx", [
        (0.0, -0.065, 0.145, 0.112, 0.0),
        (-0.042, 0.096, 0.064, 0.078, 0.06),
        (0.046, 0.086, 0.064, 0.078, -0.06),
        (-0.116, 0.026, 0.060, 0.074, 0.22),
        (0.116, 0.016, 0.060, 0.074, -0.22),
    ], (12.0, -8.0, 0)),
    # 11. River Otter 5-Toed Webbed Fan + Belly-Slide Groove Trail!
    build_track_stamp("TrackOtter", [
        (0.0, 0.02, 0.135, 0.098, 0.0),
        (-0.105, 0.06, 0.044, 0.062, 0.45),
        (-0.055, 0.105, 0.044, 0.066, 0.20),
        (0.0, 0.120, 0.044, 0.068, 0.0),
        (0.055, 0.105, 0.044, 0.066, -0.20),
        (0.105, 0.06, 0.044, 0.062, -0.45),
        (0.0, -0.165, 0.068, 0.175, 0.0),
    ], (13.2, -8.0, 0)),
]

# Save editable .blend with props laid out side by side
BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

# Move each top-level asset root back to (0, 0, 0) for runtime instancing & export GLB
for obj in assets:
    obj.location = (0.0, 0.0, 0.0)

GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(GLB_OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=False,
    export_materials="EXPORT",
)
print(f"WORLD_GLB_OK: {GLB_OUT} ({GLB_OUT.stat().st_size} bytes)")
