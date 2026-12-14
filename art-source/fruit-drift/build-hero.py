"""Build the fruit-drift art asset and export its animated runtime model."""
import math
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

SOURCE = Path(__file__).resolve().parent
GAME = SOURCE.parent.parent / "games" / "fruit-drift"
ART = GAME / "art"

# Work in boat coordinates: X across the river, Y up, negative Z toward the bow.
TO_BLENDER = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def point(coords):
    return TO_BLENDER @ Vector(coords)


def rotation(rx=0, ry=0, rz=0):
    return (TO_BLENDER @ Euler((rx, ry, rz)).to_matrix() @ TO_BLENDER.transposed()).to_quaternion()


bpy.ops.wm.read_factory_settings(use_empty=True)
ship_scene = bpy.context.scene
ship_scene.name = "Fruit Drift Hero"
ship_scene.render.fps = 30
ship_scene.frame_start = 1
ship_scene.frame_end = 49
asset = bpy.data.collections.new("Playable asset")
ship_scene.collection.children.link(asset)
preview = bpy.data.collections.new("Model review")
ship_scene.collection.children.link(preview)


def object_in(name, data, parent=None, location=(0, 0, 0), collection=asset):
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.parent = parent
    obj.location = point(location)
    return obj


hero = object_in("Canoe", None)


def material(name, color, roughness=.72, metal=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    return mat


# Tinted versions of the project's generated material plates. The maps themselves
# are baked into the exportable base color input below.
relief_maps = {}


def relief(mat, source, key, shader):
    """Bake a small tangent-space detail normal per shared material plate."""
    import numpy as np

    strength = {"canvas-paint": .54, "weave": .68,
                "alder-paint": .40, "wood": .32, "canoe-paint": .20, "felt": .38}
    if key not in strength:
        return
    if key not in relief_maps:
        # Keep broad painted shadows out of the relief. Wrapping the central
        # differences preserves continuity at repeated material UV boundaries.
        plate = source.copy()
        plate.scale(256, 256)
        pixels = np.empty(256*256*4, dtype=np.float32)
        plate.pixels.foreach_get(pixels)
        bpy.data.images.remove(plate)
        rgba = pixels.reshape(256, 256, 4)
        value = rgba[:, :, :3] @ np.array([.24, .68, .08], dtype=np.float32)
        def slope(axis):
            return np.roll(value, 1, axis) - np.roll(value, -1, axis)
        dx, dy = slope(1), slope(0)
        scale = .28 / max(.025, np.sqrt(np.mean(dx*dx + dy*dy)))
        normal = np.stack((dx*scale, dy*scale, np.ones_like(dx)), axis=-1)
        normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
        rgba[:, :, :3] = normal*.5 + .5
        rgba[:, :, 3] = 1
        image = bpy.data.images.new(key + " relief", 256, 256, alpha=False)
        image.colorspace_settings.name = "Non-Color"
        image.pixels.foreach_set(pixels)
        image.pack()
        relief_maps[key] = image
    tree = mat.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = relief_maps[key]
    tex.location = (-660, -360)
    bump = tree.nodes.new("ShaderNodeNormalMap")
    bump.location = (-325, -360)
    bump.inputs["Strength"].default_value = strength[key]
    tree.links.new(tex.outputs["Color"], bump.inputs["Color"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def tinted(name, color, map_name, roughness=.74, pigment=.0):
    from array import array

    mat = material(name, color, roughness)
    source = bpy.data.images.load(str(ART / f"material-{map_name}.jpg"), check_existing=True)
    width, height = source.size
    image = bpy.data.images.new(name + " color", width, height)
    pixels = array("f", [0]) * (width * height * 4)
    source.pixels.foreach_get(pixels)
    for i in range(0, len(pixels), 4):
        sample = pixels[i:i+3]
        density = sample[0]*.24+sample[1]*.68+sample[2]*.08
        value = .35 + density*.65
        for c in range(3):
            linear = min(1, color[c]*(value+pigment*(sample[c]-density)))
            pixels[i + c] = 12.92 * linear if linear <= .0031308 else 1.055 * linear ** (1 / 2.4) - .055
        pixels[i+3] = 1
    image.pixels.foreach_set(pixels)
    image.file_format = "PNG"
    image.pack()
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    shader = mat.node_tree.nodes.get("Principled BSDF")
    mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    relief(mat, source, map_name, shader)
    return mat


teal = tinted("Petrol blue painted hull", (.030, .216, .212), "canoe-paint", .68, .25)
lap = tinted("Warm shadow within painted seams", (.017,.102,.096), "wood")
pine = tinted("Golden cedar gunwale", (.63, .291, .105), "alder-paint", .72, .12)
deck = tinted("Honey cedar floor", (.47, .207, .085), "alder-paint", .78, .14)
dark_wood = tinted("Dark exposed cedar", (.31, .116, .048), "wood")
ivory = material("Cream paint and seams", (.82, .61, .31), .80)
wicker = tinted("Rattan weave", (.65, .32, .092), "weave")
skin = material("Peach skin", (1,.566,.332))
rose = material("Rose", (1,.245,.209))
mouth = material("Cherry smile", (.163,.022,.032))
iris = material("Chestnut eyes", (.169,.057,.026), .31)
hair = material("Espresso hair", (.051,.021,.018), .54)
strand = material("Sable hair", (.072,.029,.020), .53)
yellow = tinted("Star tee", (1,.822,.374), "felt")
shorts = tinted("Graphite canvas", (.058,.056,.081), "canvas-paint", .89)
scarlet = material("Tee red", (.79,.024,.045))
gingham = material("Tee gingham", (.89,.064,.078))
thread = material("Tee thread", (1,.70,.57))
slate = material("Tee grey", (.205,.189,.196))
navy = tinted("Indigo canvas", (.037,.053,.132), "canvas-paint")
gold = material("Marigold", (1,.429,.011))
cream = material("Bucket ivory", (.98,.837,.610), .46)
linen = material("Bucket grooves", (.83,.648,.438), .54)
orange = tinted("Russet jacket canvas", (.88, .178, .024), "canvas-paint", .91, .22)
quilt = material("Dark quilt seams", (.25, .046, .024))
scarf = tinted("Deep teal scarf", (.016, .342, .344), "felt")
scarf_edge = material("Woven scarf border", (.14,.38,.302))
paddle_face = tinted("Oxblood paddle face", (.49,.083,.049), "wood")
strap = material("Brown leather", (.117, .046, .025))
brass = material("Aged brass", (.68, .391, .088), .36, metal=.40)
nose = material("Nose and pupils", (.029, .009, .010), .34)
tooth = material("Warm enamel", (.94,.60,.31), .53)
glint = material("Warm eye highlights", (.94,.86,.70), .36)


def surface(name, coords, faces, mat, parent=hero, uvs=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([point(v) for v in coords], [], faces)
    mesh.update()
    mesh.materials.append(mat)
    if uvs:
        uv = mesh.uv_layers.new()
        for loop in mesh.loops:
            uv.data[loop.index].uv = uvs[loop.vertex_index]
    for face in mesh.polygons:
        face.use_smooth = smooth
    return object_in(name, mesh, parent)


def sphere(name, location, size, mat, parent=hero, segments=16, rings=12, shape=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1)
    obj = bpy.context.object
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    asset.objects.link(obj)
    obj.name = name
    obj.parent = parent
    obj.location = point(location)
    obj.scale = (size[0], size[2], size[1])
    if shape:
        for vert in obj.data.vertices:
            shape(vert.co)
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def pipe(name, coords, radius, mat, parent=hero, closed=False, resolution=5):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    # Preserve the silhouette on the gunwale, spend fewer vertices on woven fibre.
    curve.resolution_u = min(resolution, 1 if len(coords) >= 18 else 3)
    curve.bevel_resolution = 1 if radius >= .018 else 0
    curve.bevel_depth = radius
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(coords)-1)
    spline.use_cyclic_u = closed
    for handle, xyz in zip(spline.bezier_points, coords):
        handle.co = point(xyz)
        handle.handle_left_type = handle.handle_right_type = "AUTO"
    curve.materials.append(mat)
    return object_in(name, curve, parent)


def plank(name, x, y, z, width, thickness, length, mat, parent=hero):
    vertices = [(sx*width*.5, sy*thickness*.5, sz*length*.5)
                for sx,sy,sz in [(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),
                                 (-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)]]
    faces = [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    obj = surface(name, vertices, faces, mat, parent, [(v[0]/width+.5,v[2]/length+.5) for v in vertices], False)
    obj.location = point((x,y,z))
    bevel = obj.modifiers.new("Rounded timber edges", "BEVEL")
    bevel.width = min(.024, thickness*.27)
    bevel.segments = 2
    obj.modifiers.new("Face corner normals", "WEIGHTED_NORMAL")
    return obj


# Treated as an editable loft. Each station controls beam, keel and sheer.
sections = [
    (-1.88,.025,.57,.91),(-1.70,.18,.29,.76),(-1.46,.39,.10,.64),
    (-1.20,.55,.01,.59),(-.90,.69,-.043,.56),(-.54,.80,-.065,.54),
    (-.14,.84,-.079,.52),(.24,.82,-.079,.52),(.57,.74,-.051,.54),
    (.83,.62,.005,.56),(1.08,.44,.104,.63),(1.31,.23,.259,.72),(1.49,.035,.51,.81)
]


def shell_row(z,width,keel,sheer,u,inset=0):
    curve = math.sin(u*math.pi/2)
    x = curve * max(.012,width-inset)
    y = sheer - (sheer-keel) * math.cos(u*math.pi/2)**.91
    return (x,y+inset*.72,z)


def make_shell(inset, mat, reverse=False):
    vertices, coords, faces = [], [], []
    grid = 19
    for j, station in enumerate(sections):
        for i in range(grid):
            u = (i/(grid-1))*2-1
            vertices.append(shell_row(*station,u,inset))
            coords.append((u*.5+.5,j/(len(sections)-1)))
            if i<grid-1 and j<len(sections)-1:
                n=j*grid+i
                face=(n,n+1,n+grid+1,n+grid)
                faces.append(face[::-1] if reverse else face)
    obj = surface("Carved cedar liner" if inset else "Painted lapstrake hull", vertices, faces, mat, hero, coords)
    modifier = obj.modifiers.new("Fair the hull", "SUBSURF")
    modifier.levels = 1
    modifier.render_levels = 1
    return obj


make_shell(0, teal)
make_shell(.067, dark_wood, True)
for side in (-1,1):
    pipe("Rounded gunwale", [shell_row(*s,side) for s in sections], .055, pine)
    for station in (3, 7, 9, 10):
        z,width,keel,sheer = sections[station]
        for winding in range(3):
            wrap = [(side*(width+.059*math.cos(a)),sheer+.060*math.sin(a),
                     z+(winding-1)*.031) for a in (i*math.tau/10 for i in range(10))]
            pipe("Gunwale lashing",wrap,.013,ivory,closed=True,resolution=1)
    pipe("Ivory sheer stripe", [shell_row(*s,side*.83) for s in sections], .014, ivory)
    pipe("Raised cedar inlay", [shell_row(*s,side*.56) for s in sections], .013, pine)
    for seam in (.68,.91):
        pipe("Recessed lapstrake seam", [shell_row(*s,side*seam) for s in sections],
             .008,lap)
    for z, width, keel, sheer in sections[2:-2:2]:
        x,y,_ = shell_row(z,width,keel,sheer,side*.974)
        sphere("Inset gunwale rivet",(x,y+.014,z),(.027,.019,.024),brass,segments=10,rings=6)

for i in range(3, len(sections)-3):
    z,width,keel,sheer = sections[i]
    neighbor_width = min(sections[i-1][1], width, sections[i+1][1])
    plank("Fitted deck slat",0,max(.201,keel+.11),z,neighbor_width*1.45,.058,.28,deck)
plank("Paddler bench",0,.43,.20,1.47,.11,.35,pine)
for side in (-1,1):
    for z in (.095,.305):
        sphere("Recessed brass pin",(side*.657,.487,z),(.024,.009,.024),brass,hero,10,5)
    sphere("Padded seat",(side*.14,.485,.16),(.280,.037,.145),lap,hero,16,8)
    pipe("Stern rib",[(0,.285,1.02),(side*.26,.316,1.02),(side*.39,.406,1.02),
                      (side*.415,.585,1.02)],.027,pine)
plank("Basket bench",0,.43,.824,.862,.10,.32,pine)
for z,y in ((-1.78,.77),(1.36,.71)):
    sphere("Hammered stem tip",(0,y,z),(.11,.062,.19),brass)
pipe("Stern tow loop",[(-.104,.694,1.39),(-.077,.601,1.54),
                        (.077,.601,1.54),(.104,.694,1.39)],.031,brass)
for turn in range(4):
    z=1.42+turn*.023
    pipe("Tow loop whipping",[(-.053,.628,z),(0,.594,z+.014),(.054,.628,z)],
         .013,ivory,resolution=3)

def basket_point(turn, y, radius):
    return (math.sin(turn)*radius,y,.83+math.cos(turn)*radius*.80)


basket = object_in("BasketFlex",None,hero)
sphere("Inset basket floor",(0,.490,.83),(.313,.023,.254),dark_wood,basket)
for row in range(7):
    radius=.297 + math.sin(row*.216)*.102
    ring = [basket_point(i*math.pi/16,.502+row*.035+math.cos(i*math.pi)*.009,radius)
            for i in range(32)]
    pipe("Basket weft",ring,.025,wicker if row%2==0 else pine,basket,closed=True,resolution=2)
for segment in range(18):
    turn=segment*math.pi/9
    stave = [basket_point(turn,.50+row*.035,.293+math.sin(row*.215)*.107+
                          (.017 if (row+segment)%2 else -.019)) for row in range(7)]
    pipe("Basket warp",stave,.016,wicker,basket,resolution=2)
rim = [basket_point(i*math.pi/12,.726,.405) for i in range(24)]
pipe("Bound wicker rim",rim,.038,pine,basket,closed=True,resolution=3)
pipe("Wicker arch",[(.365*math.cos(i*math.pi/16),.734+.240*math.sin(i*math.pi/16),
                      .810-.078*math.sin(i*math.pi/16)) for i in range(17)],.022,wicker,basket)
# Gingham cloth tucked into the stern basket, behind the fruit.
cloth,faces=[],[]
for row,(y,z,width) in enumerate(((.69,1.04,.134),(.773,1.122,.164),(.77,1.17,.164),
                                 (.71,1.19,.147),(.62,1.178,.085),(.561,1.16,.012))):
    for j in range(11):
        x=.114+(j/5-1)*width
        cloth.append((x,y+.008*math.cos(j*1.5),z-.95*x*x+.008*math.cos(j*1.5)))
        if row<5 and j<10:
            n=row*11+j
            faces.append((n,n+1,n+12,n+11))
napkin=surface("Picnic napkin",cloth,faces,cream,basket)
napkin.data.materials.append(paddle_face)
for face in napkin.data.polygons:
    face.material_index=int(face.index%10 in (2,7) or face.index//10==3)
harvest = object_in("Harvest",None,basket,(0,.756,.860))

def body_loft(name, rows, parent, mat, segments=32):
    # Each station gives height, half-width, muzzle-side depth, back depth and center.
    vertices, uv, faces = [], [], []
    for row,(y,width,front,back,z) in enumerate(rows):
        for i in range(segments):
            angle=i*math.tau/segments
            side=math.sin(angle)
            depth=math.cos(angle)
            outline=1+.035*math.sin(3*angle+row*.54)
            vertices.append((width*side*outline,y,z-depth*(front if depth>=0 else back)))
            uv.append((i/segments,row/(len(rows)-1)))
            if row<len(rows)-1:
                n,j=row*segments+i,row*segments+(i+1)%segments
                faces.append((n,n+segments,j+segments,j))
    faces.extend((tuple(range(segments)),tuple(reversed(range(len(vertices)-segments,len(vertices))))))
    obj=surface(name,vertices,faces,mat,parent,uv)
    unwrap_seam(obj)
    return obj


def unwrap_seam(obj):
    uv=obj.data.uv_layers.active.data
    for face in obj.data.polygons:
        if len(face.vertices)==4 and max(uv[i].uv.x for i in face.loop_indices)>.93:
            for i in face.loop_indices:
                if uv[i].uv.x<.03:
                    uv[i].uv.x=1


rider = object_in("RiderLean",None,hero,(0,.51,.17))
torso = object_in("Chest",None,rider,(0,.166,-.024))
# Bucket Captain, in boat coordinates.
head = object_in("Head",None,torso,(0,.835,-.036))
sphere("Neck",(0,.516,-.04),(.133,.119,.137),skin,torso)
body_loft("Navy shorts",[
    (-.022,.194,.158,.174,.050),(.03,.293,.227,.228,.051),
    (.108,.348,.234,.245,.045),(.197,.320,.209,.216,.040),
    (.283,.246,.188,.190,.018),
],rider,shorts)
for side in (-1,1):
    thigh=body_loft("Loose shorts",[
        (-.170,.129,.100,.115,0),(-.161,.142,.106,.124,0),
        (-.126,.144,.111,.124,0),(-.112,.139,.108,.114,0),
        (.031,.149,.130,.137,0),(.118,.153,.124,.133,0),
        (.172,.121,.099,.105,0)
    ],rider,shorts,22)
    thigh.location=point((side*.205,.121,-.142))
    thigh.rotation_mode="QUATERNION"
    thigh.rotation_quaternion=rotation(math.pi*.5,side*.10,0)
    cuff=[(.141*math.sin(i*math.tau/24),-.127,.116*math.cos(i*math.tau/24))
          for i in range(24)]
    pipe("Shorts cuff",[TO_BLENDER.transposed() @ (thigh.location+thigh.rotation_quaternion @ point(p))
                        for p in cuff],.004,navy,rider,True)
    leg=body_loft("Bent knee and calf",[
        (-.171,.063,.066,.071,-.412),(-.116,.077,.076,.078,-.406),
        (-.051,.084,.081,.089,-.391),(.008,.096,.091,.102,-.370),
        (.060,.098,.101,.123,-.354),(.119,.110,.111,.135,-.335),
        (.163,.102,.108,.119,-.317),(.197,.078,.073,.094,-.302),
        (.209,.038,.036,.052,-.298)
    ],rider,skin,18)
    leg.location=point((side*.228,0,0))
    sphere("Sock cuff",(side*.228,-.060,-.392),(.102,.073,.108),cream,rider,20,12)
    sphere("Canvas sneaker",(side*.221,-.164,-.454),(.138,.116,.198),cream,rider,24,14)
    sphere("Rubber sole",(side*.221,-.222,-.459),(.138,.057,.197),linen,rider,16,8)
    for k in range(2):
        strap_points=[]
        for i in range(15):
            a=(i-7)*.171
            length=-.37-k*.265
            r=math.sqrt(1-length*length)
            strap_points.append((side*.221+.138*r*math.sin(a),-.164+.116*r*math.cos(a),-.454+.198*length))
        pipe("Shoe strap",strap_points,.019,ivory,rider,resolution=1)
# The shirt and the open waistcoat have independent profiles. Keep the print
# on the cotton, even where the vest turns back over the shoulder.
# Rows: height, half-width, front depth, back depth, half opening in radians.
tee_rows = [
    (-.041,.321,.271,.272,0),(-.028,.344,.298,.292,0),
    (.001,.349,.308,.288,0),(.032,.340,.298,.286,0),
    (.070,.333,.310,.279,0),(.176,.324,.320,.270,0),
    (.294,.318,.310,.252,0),(.360,.303,.287,.236,0),
    (.405,.266,.244,.213,0),(.463,.177,.172,.152,0),
]
vest_rows = [
    (.033,.344,.340,.323,.876),(.043,.374,.360,.346,.780),
    (.071,.395,.371,.361,.734),(.120,.394,.372,.362,.722),
    (.143,.377,.354,.344,.712),(.154,.362,.348,.322,.736),
    (.175,.384,.370,.343,.727),(.234,.389,.365,.340,.696),
    (.322,.374,.352,.314,.674),(.395,.338,.312,.264,.648),
    (.437,.279,.268,.228,.617),(.472,.219,.220,.178,.491),
]


def dress_point(row, u):
    y,w,f,b,gap=row
    angle=gap+u*(math.tau-2*gap)
    c=math.cos(angle)
    return (w*math.sin(angle),y,-c*(f if c>0 else b))


def garment(name,rows,mat):
    verts,uv,faces=[],[],[]
    count=52
    for j,row in enumerate(rows):
        for i in range(count+1):
            n=len(verts)
            verts.append(dress_point(row,i/count))
            uv.append((i/count,j/(len(rows)-1)))
            if i<count and j<len(rows)-1:
                faces.append((n,n+count+1,n+count+2,n+1))
    mesh=surface(name,verts,faces,mat,torso,uv)
    if mat==orange:
        inner=mesh.modifiers.new("Padded lining","SOLIDIFY")
        inner.thickness=.022
        edge=mesh.modifiers.new("Rolled front edges","BEVEL")
        edge.width=.009
        edge.segments=2
        edge.limit_method="ANGLE"
        edge.angle_limit=1.0


garment("Loose cotton tee",tee_rows,yellow)
garment("Quilted flotation vest",vest_rows,orange)
pipe("Tee hem",[dress_point(tee_rows[2],i/48) for i in range(48)],
     .005,ivory,torso,True)
for row,m,r in ((0,scarf,.012),(5,quilt,.007)):
    pipe("Jacket waist",[dress_point(vest_rows[row],i/48) for i in range(49)],r,m,torso)
for u in (0,1):
    pipe("Bound opening",[dress_point(row,u) for row in vest_rows],.012,scarf,torso)
    trim=.014 if u==0 else .986
    pipe("Inset thread",[dress_point(row,trim) for row in vest_rows[1:-1]],.004,ivory,torso)
    for j in (3,7):
        x,y,z=dress_point(vest_rows[j],trim)
        sphere("Brass snap",(x,y,z-.007),(.015,.016,.010),brass,torso,10,6)
for u in (.075,.37,.63,.925):
    pipe("Quilt seam",[dress_point(row,u) for row in vest_rows[1:-1]],.005,quilt,torso)


def print_point(x,y,back=False,offset=.005):
    rows=vest_rows if back else tee_rows
    for a,b in zip(rows,rows[1:]):
        if y<=b[0]:
            break
    t=(y-a[0])/(b[0]-a[0])
    def depth(row):
        return row[3 if back else 2]*math.sqrt(1-(x/row[1])**2)
    z=(1-t)*depth(a)+t*depth(b)+offset
    return x,y,z if back else -z


def star_patch(x,y,r,angle,mat,back=False):
    # Subdivide each point of the star so the tips follow the cloth curvature.
    boundary=[]
    for i in range(10):
        a=angle+i*math.pi/5
        d=r if i%2==0 else r*.435
        boundary.append(Vector((x+d*math.sin(a),y+d*math.cos(a))))
    center=Vector((x,y))
    verts,faces,uv=[],[],[]
    steps=4
    ring=steps*len(boundary)
    verts.append(print_point(x,y,back))
    uv.append((.5,.5))
    for j in range(1,steps+1):
        for i,p in enumerate(boundary):
            q=boundary[(i+1)%10]
            for k in range(steps):
                pos=center.lerp(p.lerp(q,k/steps),j/steps)
                verts.append(print_point(*pos,back))
                uv.append(tuple((pos-center)*(.5/r)+Vector((.5,.5))))
                a=len(verts)-1
                b=1+(j-1)*ring+(i*steps+k+1)%ring
                face=(0,a,b) if j==1 else (a-ring,a,b,b-ring)
                faces.append(face[::-1] if back else face)
    surface("Stitched star" if back else "Printed star",verts,faces,mat,torso,uv)
    if back:
        for i,p in enumerate(boundary):
            q=boundary[(i+1)%10]
            for j in range(3):
                pipe("Backstitch",[print_point(*center.lerp(p.lerp(q,t),.88),True,.011)
                                   for t in (j/3+.02,j/3+.247)],.0037,ivory,torso,resolution=1)
    if mat==gingham:
        # The photo's red star has crossing pale threads. Clip each thread
        # against the star, including the separated tips on the same row.
        for axis in (0,1):
            for line in range(-5,6):
                v=center[axis]+line*.016
                cuts=[]
                for i,p in enumerate(boundary):
                    q=boundary[(i+1)%10]
                    if (p[axis]<=v)!=(q[axis]<=v):
                        cuts.append(p.lerp(q,(v-p[axis])/(q[axis]-p[axis])))
                cuts.sort(key=lambda pt:pt[1-axis])
                for a,b in zip(cuts[::2],cuts[1::2]):
                    pipe("Gingham weave",[print_point(*a.lerp(b,k/5),offset=.008)
                                          for k in range(6)],.0019,thread,torso,resolution=1)


# Right and left here are the captain's own right and left.
star_patch(.137,.242,.085,.08,gingham)
star_patch(-.008,.288,.102,-.29,navy)
star_patch(-.152,.231,.058,.09,gold)
star_patch(.096,.098,.059,-.19,scarlet)
star_patch(-.101,.118,.067,.05,slate)
star_patch(0,.286,.137,0,navy,True)
body_loft("Knitted collar",[
    (.443,.201,.183,.195,-.029),(.471,.269,.229,.230,-.025),
    (.501,.276,.225,.237,-.028),(.548,.235,.19,.212,-.027),
    (.567,.184,.168,.171,-.033),
],torso,scarf)
pipe("Scarf fold",[(-.236,.485,.083),(-.11,.463,.2),(.07,.489,.211),
                   (.176,.522,.140),(.242,.502,.055)],.018,scarf_edge,torso)
sphere("Scarf knot",(-.164,.475,.166),(.102,.081,.085),scarf,torso)
ribbons=[]
for layer in range(2):
    pivot=object_in(("FlyingScarf","SecondRibbon")[layer],None,torso,(-.164,.475,.166))
    pivot.rotation_mode="QUATERNION"
    ribbons.append(pivot)
    vertices,uv,faces=[],[],[]
    for row in range(17):
        u=row/16
        for j in range(5):
            t=(j-2)*.5
            a=u+.042*t*t*u**4
            w=(.055+.045*math.sin(u*2.25))
            x=-(.88-.10*layer)*a+t*w*.32
            y=(.14-.27*layer)*a+.062*math.sin(7*a+layer)*u+w*t*.77
            z=(.406+.168*layer)*a+.077*math.sin(6*a)+w*(-t*.64+.23*(1-t*t))
            vertices.append((x,y,z))
            uv.append((u,j/4))
            if j<4 and row<16:
                n=row*5+j
                faces.append((n,n+1,n+6,n+5))
    surface("Silk ribbon",vertices,faces,scarf,pivot,uv)
    for j in (0,4):
        pipe("Selvage",vertices[j::5],.008,scarf_edge,pivot,resolution=2)
    for frac,radius in ((.44,.006),(.91,.004)):
        trim=[]
        for i in range(0,len(vertices),5):
            a=Vector(vertices[i])
            b=Vector(vertices[i+1])
            trim.append(tuple(a.lerp(b,frac)+Vector((0,.004,.004))))
        pipe("Gold border",trim,radius,ivory,pivot,resolution=1)
# A rounded vinyl-toy face. The mouth and cheek markings conform to the
# cheek surface so they stay flush when the head turns towards a branch.
def cheek_shape(v):
    v.x*=1-.12*v.z
    v.z*=1-.09*max(0,-v.z)**2


def cheek_z(x,y):
    h=y/.342
    for _ in range(4):
        h=y/(.342*(1-.09*max(0,-h)**2))
    return -.039-.341*math.sqrt(max(.0,1-h*h-(x/(.418*(1-.12*h)))**2))


sphere("Soft cheeks",(0,0,-.039),(.418,.342,.341),skin,head,52,36,cheek_shape)
sphere("Bob",(0,.065,.071),(.458,.391,.383),hair,head,40,24)
sphere("Nape",(0,-.009,.130),(.424,.285,.318),hair,head,32,18)
for i in range(-3,4):
    x=.101*i
    y=.217+.049*(i/3)**2+.013*math.sin(i*2.1)
    z=-.339+.117*(i/3)**2
    lock=sphere("Rounded fringe",(x,y,z),(.086,.147,.055),
                strand if i in (-2,1) else hair,head,20,12)
    lock.rotation_mode="QUATERNION"
    lock.rotation_quaternion=rotation(.19,-x*1.88,-.24+.14*i)

# Round glossy eyes with one warm lower reflection and a pair of catchlights.
for side,label in ((-1,"L"),(1,"R")):
    sphere("Ear",(side*.401,-.084,-.040),(.078,.086,.067),skin,head)
    sphere("Ear shell",(side*.429,-.083,-.092),(.034,.043,.018),rose,head,14,10)
    curl=sphere("Side curl",(side*.371,.081,-.172),(.065,.170,.105),hair,head,20,14)
    curl.rotation_mode="QUATERNION"
    curl.rotation_quaternion=rotation(.13,side*.12,-side*.08)
    eye=object_in("Blink"+label,None,head,(side*.178,-.047,cheek_z(.178,-.047)))
    eye.rotation_mode="QUATERNION"
    eye.rotation_quaternion=rotation(.11,-side*.37,0)
    sphere("Lash line",(0,.006,.001),(.065,.081,.025),hair,eye,24,16)
    sphere("Toffee iris",(0,-.002,-.008),(.061,.074,.028),iris,eye,24,16)
    sphere("Cocoa pupil",(0,.012,-.020),(.056,.058,.021),nose,eye,22,14)
    sphere("Catch light",(-.016,.032,-.041),(.018,.019,.005),glint,eye,14,8)
    sphere("Sky dot",(.020,-.023,-.036),(.008,.009,.004),glint,eye,10,6)
    brow=object_in("Brow"+label,None,head,(side*.178,.058,cheek_z(.178,.058)))
    line=pipe("Brows",[(-side*.041,-.012,-.018),(0,.003,-.008),
                       (side*.041,-.012,.010)],.010,hair,brow)
    for bp,r in zip(line.data.splines[0].bezier_points,(.21,1,.14)):
        bp.radius=r
    # Peach blush on the curved face.
    vertices=[(side*.272,-.133,cheek_z(.272,-.133)-.005)]
    for i in range(28):
        angle=math.tau*i/28
        x=side*.272+.057*math.cos(angle)
        y=-.133+.029*math.sin(angle)
        vertices.append((x,y,cheek_z(x,y)-.005))
    surface("Blush",vertices,[(0,(i+1)%28+1,i+1) for i in range(28)],rose,head)
    pivot=object_in("Pigtail"+label,None,head,(side*.352,-.082,.190))
    sphere("Ribbon tie",(0,0,0),(.082,.086,.085),scarf,pivot,16,10)
    sphere("Bobble",(side*.066,.014,-.027),(.051,.051,.054),gold,pivot,16,10)
    for i in range(3):
        curl=sphere("Ponytail",(side*(.127-.019*i),-.084+.027*i,.056+.065*i),
                    (.111,.143,.086),strand if i==1 else hair,pivot,18,12)
        curl.rotation_mode="QUATERNION"
        curl.rotation_quaternion=rotation(-.21,.15,side*(.48+.19*i))
# A small open smile with a rounded pink tongue.
for name,mat,lo,hi,bias in (("Smile",mouth,0,1,.006),("Tongue",rose,.56,.98,.010)):
    vertices,faces=[],[]
    for i in range(25):
        u=(i-12)/12
        x=u*.072
        for j in range(5):
            a=lo+(hi-lo)*j/4
            y=-.111-.007*(1-u*u)-a*.066*math.sqrt(max(0,1-u*u))
            vertices.append((x,y,cheek_z(x,y)-bias))
            if i<24 and j<4:
                p=i*5+j
                faces.append((p,p+5,p+6,p+1))
    surface(name,vertices,faces,mat,head)


# The upside-down bin has a flared rolled lip, a closed inset base, and
# eighteen recessed flutes which fade out toward the top and bottom.
hat=object_in("BucketHat",None,head,(0,.204,.004))
hat.rotation_mode="QUATERNION"
hat.rotation_quaternion=rotation(-.063,.038,-.062)
hat.scale=(1.19,1.21,1.025)
profile=[(-.018,.373,0),(-.025,.399,0),(-.020,.418,0),(-.007,.426,0),
         (.009,.424,0),(.021,.414,0),(.027,.405,0),(.046,.401,0),
         (.051,.400,.46),(.063,.397,1),(.249,.355,1),(.261,.352,.46),
         (.266,.351,0),(.279,.348,0),(.291,.341,0),(.298,.327,0),
         (.296,.306,0),(.283,.293,0),(.282,.260,0),(.284,.08,0)]
vertices,faces=[],[]
segments=144
for j,(level,r,indent) in enumerate(profile):
    for i in range(segments):
        theta=i*math.tau/segments
        radius=r-indent*(.012 if i%8 in (2,3,4,5,6) else 0)
        vertices.append((radius*math.sin(theta),level,-radius*math.cos(theta)*.968))
        n=j*segments+i
        b=j*segments+(i+1)%segments
        if j<len(profile)-1:
            faces.append((n,n+segments,b+segments,b))
faces.append(tuple(reversed(range(len(vertices)-segments,len(vertices)))))
shell=surface("Fluted ivory bucket",vertices,faces,cream,hat)
shell.data.materials.append(linen)
for face in shell.data.polygons:
    if 8<=face.index//segments<=10 and face.index%8 in (2,3,4,5):
        face.material_index=1

# Plain ivory rolled rim as in the original Bucket Captain portrait.
paddles = []
hands = []
grasp_points = []
for side, label in ((-1,"L"),(1,"R")):
    paddle = object_in("Oar"+label,None,rider)
    paddle.rotation_mode="QUATERNION"
    pipe("Turned oar shaft",[(side*-.045,.014,0),(side*.49,-.145,0),(side*1.16,-.414,.029)],.047,pine,paddle)
    outline=[(1.03,-.028),(1.22,-.082),(1.42,-.135),(1.56,-.151),
             (1.65,-.114),(1.69,-.05),(1.69,.061),(1.644,.129),
             (1.55,.154),(1.37,.125),(1.20,.079),(1.03,.033)]
    blade_top = [(side*x,-.379-(x-1.03)*.40,z+.025) for x,z in outline]
    if side==1:
        blade_top.reverse()
    count=len(blade_top)
    blade_uv = [((abs(x)-1.03)/.66,(z+.14)/.32) for x,y,z in blade_top]
    rim = surface("Lacquered cherrywood blade",blade_top+
                  [(x,y-.040,z) for x,y,z in blade_top],
                  [tuple(range(count)),tuple(reversed(range(count,count*2)))]+
                  [((i+1)%count,i,i+count,(i+1)%count+count) for i in range(count)],
                  paddle_face,paddle,blade_uv+blade_uv,False)
    bevel=rim.modifiers.new("Worn paddle edges","BEVEL")
    bevel.width,bevel.segments=.017,2
    pipe("Paddle inlay rim",[(x*.999,y+.014,z*.84) for x,y,z in blade_top],
         .010,pine,paddle,True,resolution=3)
    pipe("Inlaid stem",[(side*1.25,-.447,.027),(side*1.42,-.515,.032),
                       (side*1.565,-.574,.028)],.008,ivory,paddle,resolution=3)
    for x,z in ((1.346,-.053),(1.424,.084),(1.50,-.050)):
        leaf=sphere("Leaf inlay",(side*x,-.364-(x-1.03)*.40,z),(.040,.012,.022),
                    ivory,paddle,9,5)
        leaf.rotation_mode="QUATERNION"
        leaf.rotation_quaternion=rotation(ry=.46*side if z<0 else -.46*side)
    grip = []
    for i in range(25):
        turn=i*math.pi/3
        x=.255+i*.008
        grip.append((side*x,-.30*x+.05*math.cos(turn),.049*math.sin(turn)))
    pipe("Spiral handle whipping",grip,.010,strap,paddle,resolution=2)
    blade=object_in("Blade"+label,None,paddle,(side*1.58,-.575,.038))
    # A single mitten grip astride the shaft, with an opposed thumb. The
    # wrist is concentric with the pivot even when the oar is raised in play.
    hand=object_in("Grip"+label,None,paddle)
    hand.rotation_mode="QUATERNION"
    sphere("Rounded palm",(0,.006,.014),(.116,.113,.117),skin,hand,22,14)
    sphere("Thumb pad",(-side*.068,-.033,-.059),(.055,.058,.062),skin,hand,16,10)
    for i in range(3):
        x=(i-1)*.050
        sphere("Curved knuckle",(x,.026-side*.31*x,-.057),
               (.050,.076,.054),skin,hand,14,10)
    wrist=object_in("Wrist"+label,None,hand)
    hands.append(hand)
    paddles.append(paddle)
    grasp_points.append((blade.location.copy(),wrist.location.copy()))


def key(obj, frame, loc=False, rot=False, scale=False):
    if loc:
        obj.keyframe_insert("location",frame=frame)
    if rot:
        obj.keyframe_insert("rotation_quaternion",frame=frame)
    if scale:
        obj.keyframe_insert("scale",frame=frame)


# One cycle per paddle, with the right side delayed by half a cycle.
# Time, hand across/up/forward, blade water height, travel angle and feather.
stroke=[
    (0.00,.526,.387,-.364,.244,-.57,.25),
    (.085,.537,.367,-.373,-.049,-.56,.04),
    (.180,.546,.328,-.338,-.206,-.39,.04),
    (.320,.568,.312,-.252,-.196,.02,-.08),
    (.440,.553,.318,-.175,-.062,.43,.08),
    (.535,.530,.369,-.148,.199,.57,.43),
    (.666,.515,.408,-.177,.422,.46,.93),
    (.799,.507,.424,-.268,.497,.10,1.03),
    (.917,.513,.403,-.338,.399,-.35,.64),
]


def stroke_sample(t):
    for i,(a,b) in enumerate(zip(stroke,stroke[1:]+[(1,*stroke[0][1:])])):
        if t<b[0]:
            break
    before=stroke[i-1] if i else (stroke[-1][0]-1,*stroke[-1][1:])
    after=stroke[(i+2)%len(stroke)]
    after_time=after[0]+(1 if after[0]<b[0] else 0)
    duration=b[0]-a[0]
    u=(t-a[0])/duration
    u2,u3=u*u,u*u*u
    return [
        (2*u3-3*u2+1)*x + (u3-2*u2+u)*(y-prev)*duration/(b[0]-before[0])
        + (-2*u3+3*u2)*y + (u3-u2)*(nxt-x)*duration/(after_time-a[0])
        for x,y,prev,nxt in zip(a[1:],b[1:],before[1:],after[1:])
    ]


def paddle_pose(index,t):
    side=(-1,1)[index]
    x,y,z,height,travel,feather=stroke_sample((t+index*.5)%1)
    grip=point((side*x,y,z))
    blade=grasp_points[index][0]
    dy=height-y-.51
    advance=math.sqrt(blade.length_squared-dy*dy)
    direction=point((side*advance*math.cos(travel),dy,advance*math.sin(travel)))
    tilt=Quaternion(direction.normalized(),side*feather) @ blade.rotation_difference(direction)
    return grip,tilt,Quaternion(blade.normalized(),-side*feather*.88)


def chest_pose(t):
    angle=t*math.tau
    return rotation(.070+.105*math.cos(angle*2+.23),
                    .145*math.cos(angle-.38),-.052*math.sin(angle+.62))


def arm_points(index,grip,oar_turn,chest_turn):
    side=(-1,1)[index]
    shoulder=point((side*.314,.315,-.026))
    wrist=chest_turn.inverted() @ (grip+oar_turn @ grasp_points[index][1]-torso.location)
    reach=wrist-shoulder
    forward=reach.normalized()
    preferred=point((side*.92,-.78,.68))
    pole=(preferred-forward*preferred.dot(forward)).normalized()
    sleeve_len,forearm_len=.265,.262
    along=(sleeve_len**2-forearm_len**2+reach.length_squared)/(2*reach.length)
    assert 0<along<sleeve_len, "Grip must be reachable without stretching the arm"
    elbow=shoulder+forward*along+pole*math.sqrt(sleeve_len*sleeve_len-along*along)
    return shoulder,elbow,wrist


rest=[arm_points(i,*paddle_pose(i,0)[:2],chest_pose(0)) for i in range(2)]
rig=object_in("Paddler armature",bpy.data.armatures.new("Paddler"),torso)
rig.show_in_front=True
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
for label,(shoulder,elbow,wrist) in zip(("L","R"),rest):
    upper=rig.data.edit_bones.new("UpperArm"+label)
    upper.head,upper.tail=shoulder,elbow
    lower=rig.data.edit_bones.new("Forearm"+label)
    lower.head,lower.tail=elbow,wrist
    lower.parent=upper
    lower.use_connect=True
bpy.ops.object.mode_set(mode="OBJECT")
rig.select_set(False)


def sleeve_mesh(label,stations):
    # Two overlapping, rounded volumes. Each ring belongs to exactly one bone,
    # so the inner elbow never collapses or twists when the blade feathers.
    vertices,coords,faces,materials,weights=[],[],[],[],[]
    sides=18

    def sweep(start,end,rows,bone):
        axis=(end-start).normalized()
        width=axis.cross(Vector((0,0,1))).normalized()
        height=axis.cross(width)
        base=len(vertices)
        for row,(along,radius,mat) in enumerate(rows):
            center=start.lerp(end,along)
            for i in range(sides):
                a=i*math.tau/sides
                offset=radius*(width*math.cos(a)+height*math.sin(a))
                vertices.append(TO_BLENDER.transposed() @ (center+offset))
                coords.append((i/sides,row/(len(rows)-1)))
                weights.append(bone)
                if row<len(rows)-1:
                    n=base+row*sides+i
                    b=base+row*sides+(i+1)%sides
                    faces.append((n,b,b+sides,n+sides))
                    materials.append(mat)
        faces.extend([tuple(reversed(range(base,base+sides))),tuple(range(len(vertices)-sides,len(vertices)))])
        materials.extend([rows[0][2],rows[-1][2]])

    shoulder,elbow,wrist=stations
    sweep(shoulder,elbow,[
        (-.32,.034,0),(-.24,.089,0),(-.08,.118,0),(.17,.132,0),
        (.43,.131,0),(.54,.137,1),(.575,.139,0),(.61,.130,0),(.63,.087,2),
        (.74,.090,2),(.97,.093,2),(1.14,.084,2),(1.26,.059,2),(1.33,.022,2)
    ],0)
    sweep(elbow,wrist,[
        (-.34,.02,2),(-.25,.060,2),(-.15,.085,2),(0,.094,2),
        (.24,.096,2),(.51,.090,2),(.76,.077,2),(.96,.069,2),(1,.032,2)
    ],1)
    mesh=surface("Puff sleeve and bent arm "+label,vertices,faces,yellow,rig,coords)
    unwrap_seam(mesh)
    mesh.data.materials.append(ivory)
    mesh.data.materials.append(skin)
    for face,index in zip(mesh.data.polygons,materials):
        face.material_index=index
    for i,part in enumerate(("UpperArm","Forearm")):
        group=mesh.vertex_groups.new(name=part+label)
        group.add([j for j,value in enumerate(weights) if value==i],1,"REPLACE")
    deform=mesh.modifiers.new("Elbow hinge","ARMATURE")
    deform.object=rig


for label,stations in zip(("L","R"),rest):
    sleeve_mesh(label,stations)
chains=[[rig.pose.bones[part+label] for part in ("UpperArm","Forearm")] for label in ("L","R")]
for chain in chains:
    for bone in chain:
        bone.rotation_mode="QUATERNION"


def pose_arm(chain,stations,frame):
    for bone,start,end in zip(chain,stations,stations[1:]):
        base=bone.bone.matrix_local.to_quaternion()
        align=(base @ Vector((0,1,0))).rotation_difference((end-start).normalized())
        pose=(align @ base).to_matrix().to_4x4()
        pose.translation=start
        bone.matrix=pose
        bpy.context.view_layer.update()
        key(bone,frame,rot=True)


torso.rotation_mode=head.rotation_mode="QUATERNION"
for step in range(49):
    frame=1+step
    t=(step%48)/48
    beat=t*math.tau
    torso.rotation_quaternion=chest_pose(t)
    head.rotation_quaternion=rotation(-.054*math.cos(beat*2),
                                      -.135*math.cos(beat-.20),.034*math.sin(beat+.19))
    for layer,ribbon in enumerate(ribbons):
        phase=beat-.77*layer
        ribbon.rotation_quaternion=rotation(.068*math.sin(phase-.52),
                                            .105*math.cos(phase-.70),.073*math.sin(phase*2-.40))
    for obj in (torso,head,*ribbons):
        key(obj,frame,rot=True)
    for i,paddle in enumerate(paddles):
        grip,tilt,unroll=paddle_pose(i,t)
        hands[i].rotation_quaternion=unroll
        key(hands[i],frame,rot=True)
        paddle.location,paddle.rotation_quaternion=grip,tilt
        key(paddle,frame,loc=True,rot=True)
        pose_arm(chains[i],arm_points(i,grip,tilt,torso.rotation_quaternion),frame)

ship_scene.frame_set(1)
ship_scene.world = bpy.data.worlds.new("Warm showroom")
ship_scene.world.use_nodes = True
ship_scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = .43
camera = object_in("Stern review",bpy.data.cameras.new("Stern review"),location=(3.9,4.5,5.8),collection=preview)
camera.rotation_euler=(point((0,.74,-.27))-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.lens=57
ship_scene.camera=camera
for label, xyz, power, size, color in (
    ("Soft key",(-3,6,-1),630,5,(1,.81,.62)),("Rim",(3,4,1),380,4,(.77,.92,1)),
    ("Fill",(2,2,-4),180,4,(1,.91,.76)),
):
    light = bpy.data.lights.new(label,"AREA")
    light.energy,light.size,light.color=power,size,color
    light_obj=object_in(label,light,location=xyz,collection=preview)
    light_obj.rotation_euler=(point((0,.5,0))-light_obj.location).to_track_quat("-Z","Y").to_euler()
ship_scene.render.resolution_x=940
ship_scene.render.resolution_y=760
ship_scene.render.resolution_percentage=100
ship_scene.render.engine="CYCLES"
ship_scene.cycles.samples=8
ship_scene.cycles.use_denoising=True
ship_scene.render.film_transparent=True
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "canoe-captain.blend"),compress=True)

# Merge by material within each rig pivot only in the export copy.
for obj in bpy.context.selected_objects:
    obj.select_set(False)
mesh_sets = defaultdict(list)
for obj in list(asset.objects):
    if obj.type not in {"CURVE","MESH"} or obj.animation_data or any(m.type=="ARMATURE" for m in obj.modifiers):
        continue
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    if obj.type=="CURVE" or obj.modifiers:
        bpy.ops.object.convert(target="MESH")
        obj=bpy.context.view_layer.objects.active
    obj.select_set(False)
    if len(obj.data.materials)==1:
        mesh_sets[(obj.parent,obj.data.materials[0])].append(obj)
for group in mesh_sets.values():
    if len(group)<2:
        continue
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=group[0]
    bpy.ops.object.join()
    bpy.context.view_layer.objects.active.select_set(False)
sys.dont_write_bytecode=True
sys.path.insert(0,str(SOURCE))
from occlusion import bake
bpy.context.view_layer.update()
islands=defaultdict(list)
for obj in asset.objects:
    if obj.type=="MESH":
        islands[obj.parent].append(obj)
    obj.select_set(True)
for meshes in islands.values():
    bake(meshes,.17,.72)
bpy.ops.export_scene.gltf(
    filepath=str(ART / "canoe-captain.glb"),export_format="GLB",use_selection=True,
    use_active_scene=True,export_yup=True,export_apply=True,export_animations=True,
    export_animation_mode="SCENE",export_anim_scene_split_object=False,
    export_vertex_color="NAME",export_vertex_color_name="Contact",
    export_image_format="JPEG",export_jpeg_quality=87
)
if "--preview" in sys.argv:
    ship_scene.frame_set(13)
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "captain-review.png")
    bpy.ops.render.render(write_still=True)
    camera.location=point((1.4,2.4,-5.4))
    camera.rotation_euler=(point((0,.76,-.10))-camera.location).to_track_quat("-Z","Y").to_euler()
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "captain-portrait.png")
    bpy.ops.render.render(write_still=True)
    camera.location=point((2.62,2.96,4.35))
    camera.rotation_euler=(point((0,.92,.22))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.lens=61
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "captain-close.png")
    bpy.ops.render.render(write_still=True)

if "--atlas" in sys.argv:
    # Orthographic, straight down the boat's axis. The canvas fallback places
    # collected fruit over this projection of the Harvest locator.
    camera.data.type="ORTHO"
    camera.data.ortho_scale=5.2
    camera.location=point((0,7.6,5.2))
    camera.rotation_euler=(point((0,.72,-.10))-camera.location).to_track_quat("-Z","Y").to_euler()
    ship_scene.render.resolution_x=384
    ship_scene.render.resolution_y=320
    ship_scene.cycles.samples=6
    ship_scene.render.image_settings.color_mode="RGBA"
    ship_scene.view_settings.view_transform="Standard"
    for index in range(12):
        ship_scene.frame_set(1+4*index)
        ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / f"captain-row-{index}.png")
        bpy.ops.render.render(write_still=True)
