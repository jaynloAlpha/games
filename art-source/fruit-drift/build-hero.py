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
    return mat


teal = tinted("Petrol blue painted hull", (.030, .216, .212), "canoe-paint", .68, .25)
lap = tinted("Warm shadow within painted seams", (.017,.102,.096), "wood")
pine = tinted("Golden cedar gunwale", (.63, .291, .105), "alder-paint", .72, .12)
deck = tinted("Honey cedar floor", (.47, .207, .085), "alder-paint", .78, .14)
dark_wood = tinted("Dark exposed cedar", (.31, .116, .048), "wood")
ivory = material("Cream paint and seams", (.82, .61, .31), .80)
wicker = tinted("Rattan weave", (.65, .32, .092), "weave")
fur = tinted("Chestnut guard hairs", (.38,.159,.077), "beaver-paint", .89, .16)
cheek = tinted("Warm oat muzzle", (.76,.50,.284), "felt")
ear = material("Warm inner ear", (.33,.114,.087))
orange = tinted("Russet jacket canvas", (.61, .119, .046), "canvas-paint", .91, .22)
quilt = material("Dark quilt seams", (.25, .046, .024))
scarf = tinted("Deep teal scarf", (.049, .270, .242), "felt")
scarf_edge = material("Woven scarf border", (.14,.38,.302))
paddle_face = tinted("Oxblood paddle face", (.49,.083,.049), "wood")
strap = material("Brown leather", (.117, .046, .025))
tail_mat = tinted("Dark scaled tail", (.139,.071,.048), "weave")
brass = material("Aged brass", (.68, .391, .088), .36, metal=.40)
nose = material("Nose and pupils", (.040, .019, .013), .34)
tooth = material("Warm enamel", (.94,.60,.31), .53)
glint = material("Warm eye highlights", (.94,.86,.70), .36)
fruit_red = material("Apple skin", (.72, .052, .021), .38)
leaf_green = material("Apple leaf", (.16, .29, .064))
fruit_green = material("Golden pear skin", (.62,.53,.13), .43)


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
    curve.resolution_u = resolution
    curve.bevel_resolution = 2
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
plank("Basket bench",0,.43,-.84,1.18,.10,.32,pine)
for z,y in ((-1.78,.77),(1.36,.71)):
    sphere("Hammered stem tip",(0,y,z),(.11,.062,.19),brass)
pipe("Stern tow loop",[(-.104,.694,1.39),(-.077,.601,1.54),
                        (.077,.601,1.54),(.104,.694,1.39)],.031,brass)
for turn in range(4):
    z=1.42+turn*.023
    pipe("Tow loop whipping",[(-.053,.628,z),(0,.594,z+.014),(.054,.628,z)],
         .013,ivory,resolution=3)

for side in (-1,1):
    for j in range(3):
        z = -.84 + j*.050
        pipe("Wrapped basket lashing",[(side*.633,.50,z),(side*.679,.63,z),(side*.734,.57,z),(side*.724,.46,z)],.019,ivory)

def basket_point(turn, y, radius):
    return (math.sin(turn)*radius,y,-.83+math.cos(turn)*radius*.80)


basket = object_in("BasketFlex",None,hero)
sphere("Inset basket floor",(0,.490,-.83),(.313,.023,.254),dark_wood,basket)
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
harvest = object_in("Harvest",None,basket,(0,.736,-.83))
for name,x,y,z,r,mat in (("Red apple",-.153,.023,.060,.116,fruit_red),
                          ("Russet apple",.092,.081,-.091,.113,fruit_red),
                          ("Golden pear",.123,.028,.113,.110,fruit_green),
                          ("Small pear",-.041,.014,-.159,.094,fruit_green)):
    sphere(name,(x,y,z),(r,r*(1.23 if mat==fruit_green else .96),r),
           mat,harvest,segments=16,rings=11)
    pipe("Fruit stem",[(x,y+r*.79,z),(x-.017,y+r*1.33,z+.009)],.012,strap,harvest)
    leaf = sphere("Fruit leaf",(x+.042,y+r*1.15,z-.007),(.069,.015,.033),leaf_green,harvest,10,7)
    leaf.rotation_mode="QUATERNION"
    leaf.rotation_quaternion=rotation(rz=.38,ry=.32)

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
head = object_in("Head",None,torso,(0,.518,-.095))

body_loft("Seated haunches",[
    (-.018,.162,.139,.160,.080),(.035,.298,.246,.248,.075),
    (.136,.353,.255,.273,.067),(.237,.319,.248,.251,.039),
    (.322,.254,.199,.203,.019),(.368,.174,.125,.151,.019),
],rider,fur)
body_loft("Continuous canvas jacket",[
    (-.036,.245,.205,.228,.040),(.026,.331,.288,.287,.028),
    (.127,.383,.292,.312,.017),(.252,.401,.295,.302,-.006),
    (.350,.371,.278,.268,-.021),(.421,.293,.228,.219,-.020),
    (.478,.208,.162,.156,-.026),(.505,.169,.135,.132,-.027),
],torso,orange)
# Seams sit directly on the tailored surface and follow the shape of the body.
for y,width,front,back,z,mat in (
    (.037,.338,.287,.295,.027,quilt),(.185,.396,.300,.315,.006,quilt),
):
    contour=[]
    for i in range(20):
        angle=i*math.tau/20
        c=math.cos(angle)
        contour.append((width*math.sin(angle),y+.015*math.sin(angle)**2,z-c*(front if c>=0 else back)))
    pipe("Inset curved vest seam",contour,.009,mat,torso,True,resolution=3)
for side in (-1,1):
    pipe("Shoulder topstitch",[(side*.089,.453,.119),(side*.24,.407,.145),
                               (side*.306,.357,.162),(side*.334,.292,.181)],
         .006,ivory,torso,resolution=3)
    foot=sphere("Flattened hind paw",(side*.237,.065,-.233),(.143,.094,.192),fur,rider,24,16)
    foot.rotation_mode="QUATERNION"
    foot.rotation_quaternion=rotation(.13,side*.19,side*.06)
    for i in range(3):
        x=side*.227+(i-1)*.058
        pipe("Hind paw toe fold",[(x,.100,-.343),(x+.008,.094,-.372)],
             .006,strap,rider,resolution=2)

tail = object_in("Tail",None,rider,(0,.065,.29))
tail.rotation_mode="QUATERNION"
tail_profile=[
    (0,.102,.067,.033),(.125,.153,.058,.010),(.291,.219,.053,-.027),
    (.467,.259,.046,-.073),(.624,.264,.043,-.109),
    (.749,.222,.037,-.137),(.839,.150,.029,-.149),
    (.893,.064,.018,-.151),(.905,.022,.010,-.151)
]
tail_vertices,tail_uv,tail_faces=[],[],[]
for row,(z,width,thickness,height) in enumerate(tail_profile):
    for i in range(28):
        angle=i*math.tau/28
        tail_vertices.append((width*math.cos(angle),height+thickness*math.sin(angle),z))
        tail_uv.append((i/28,z/.91))
        if row<len(tail_profile)-1:
            n,j=row*28+i,row*28+(i+1)%28
            tail_faces.append((n,j,j+28,n+28))
tail_faces.extend((tuple(reversed(range(28))),tuple(range(len(tail_vertices)-28,len(tail_vertices)))))
unwrap_seam(surface("Flattened paddle tail",tail_vertices,tail_faces,tail_mat,tail,tail_uv))
for side in (-1,1):
    for i in range(6):
        base=.255+i*.087
        marks=[]
        for x in (-.184,-.095,.0,.095,.184):
            z=base+side*x*.51
            low,high=next((a,b) for a,b in zip(tail_profile,tail_profile[1:]) if a[0]<=z<=b[0])
            t=(z-low[0])/(high[0]-low[0])
            width,thickness,height=(low[k]+(high[k]-low[k])*t for k in (1,2,3))
            depth=1-(x/width)**2
            if depth>.26:
                marks.append((x,height+thickness*math.sqrt(depth)+.002,z))
        if len(marks)>1:
            pipe("Subtle tail scale",marks,.004,strap,tail,resolution=2)

body_loft("Wrapped teal collar",[
    (.414,.221,.206,.202,-.023),(.451,.248,.209,.229,-.034),
    (.488,.245,.205,.234,-.034),(.523,.221,.183,.198,-.032),
    (.554,.192,.165,.163,-.032),
],torso,scarf)
pipe("Collar folded edge",[(-.215,.481,.077),(-.12,.495,.184),(.022,.502,.196),
                          (.148,.486,.159),(.221,.465,.086)],.011,scarf_edge,torso,resolution=3)
scarf_tail = object_in("FlyingScarf",None,torso,(-.135,.52,.212))
scarf_tail.rotation_mode = "QUATERNION"
strip = [(.016,.021,-.016,.089),(-.116,.019,.079,.099),(-.254,-.034,.19,.112),
         (-.392,-.078,.32,.117),(-.517,-.049,.472,.112),(-.623,-.036,.570,.108)]
front, back, uv = [], [], []
for i,(x,y,z,width) in enumerate(strip):
    for j in range(5):
        t=j*.5-1
        front.append((x+t*width*.62,y+.045*t+.017*(1-t*t),z+t*width*.81))
        back.append((x+t*width*.62,y+.045*t-.014,z+t*width*.81))
        uv.append((j/4,i/(len(strip)-1)))
faces = [(i,i+1,i+6,i+5) for i in range(len(front)-5) if i%5!=4]
scarf_count=len(front)
surface("Bias-cut scarf ribbon",front+back,faces+
        [tuple(vertex+scarf_count for vertex in reversed(face)) for face in faces],
        scarf,scarf_tail,uv+uv)
for edge in (0,4):
    pipe("Scarf selvage",front[edge::5],.010,scarf_edge,scarf_tail,resolution=3)
for i in range(5):
    x,y,z=front[-5+i]
    pipe("Scarf fringe",[(x,y,z),(x-.020,y-.024,z+.049)],.010,scarf_edge,scarf_tail,resolution=3)


body_loft("Continuous cheek and nape sculpt",[
    (-.219,.133,.139,.124,-.076),(-.177,.225,.221,.191,-.051),
    (-.101,.313,.268,.245,-.018),(.007,.365,.264,.274,.010),
    (.121,.354,.233,.284,.015),(.220,.306,.229,.251,.029),
    (.286,.229,.187,.201,.041),(.323,.124,.107,.120,.046),
    (.331,.044,.046,.044,.039),
],head,fur,40)
sphere("Lower jaw",(0,-.141,-.243),(.221,.101,.136),fur,head,26,17)
sphere("Mouth shadow",(0,-.104,-.348),(.135,.052,.030),nose,head,20,14)
for side,label in ((-1,"L"),(1,"R")):
    rim=sphere("Rounded ear "+label,(side*.291,.219,.021),(.117,.125,.089),fur,head,24,16)
    rim.rotation_mode="QUATERNION"
    rim.rotation_quaternion=rotation(.15,-side*.32,-side*.28)
    sphere("Shaded ear interior",(side*.304,.235,-.045),(.077,.089,.028),ear,head,22,14)
    muzzle=sphere("Joined muzzle pad",(side*.113,-.047,-.268),(.166,.099,.148),cheek,head,30,18)
    muzzle.rotation_mode="QUATERNION"
    muzzle.rotation_quaternion=rotation(.05,side*.16,-side*.093)
    eye=object_in("Blink"+label,None,head,(side*.210,.078,-.213))
    eye.rotation_mode="QUATERNION"
    eye.rotation_quaternion=rotation(-.07,-side*.39,side*.06)
    sphere("Soft eyelid rim",(0,.001,-.012),(.091,.101,.034),fur,eye,24,16)
    sphere("Brown eye",(0,.002,-.037),(.070,.080,.034),nose,eye,24,16)
    sphere("Eye highlight",(-.015,.027,-.062),(.016,.017,.010),glint,eye,14,10)
    pipe("Soft brow",[(side*.132,.170,-.228),(side*.187,.181,-.236),
                     (side*.244,.156,-.200)],.015,fur,head,resolution=4)
    for i in range(2):
        x=side*(.204+i*.016)
        y=-.057-i*.033
        pipe("Fine muzzle whisker",[(x,y,-.371),(x+side*.045,y-.009,-.398),
                                   (x+side*.104,y-.019,-.402+i*.010)],
             .004,strap,head,resolution=3)
    plank("Paired beaver incisor",side*.042,-.122,-.397,.068,.086,.042,tooth,head)
sphere("Broad satin nose",(0,-.004,-.399),(.115,.050,.052),nose,head,26,16)
paddles = []
grasp_points = []
for side, label in ((-1,"L"),(1,"R")):
    paddle = object_in("Oar"+label,None,rider)
    paddle.rotation_mode="QUATERNION"
    pipe("Turned oar shaft",[(side*-.13,0,0),(side*.49,-.145,0),(side*1.16,-.414,.029)],.047,pine,paddle)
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
    paw=object_in("Grip"+label,None,paddle,(0,0,0))
    sphere("Paw wrapped around the shaft",(-side*.018,.026,.032),(.106,.072,.078),fur,paw,22,14)
    for i in range(3):
        x=(i-1)*.046
        pipe("Curled paddle finger",[(x,.043,.062),(x,.064,.021),
                   (x+side*.006,.045,-.025),(x+side*.012,.012,-.052)],
             .022,fur,paw,resolution=3)
    pipe("Opposed thumb",[(-side*.058,.005,.056),(-side*.077,-.019,.027),
                         (-side*.046,-.038,-.018)],.026,fur,paw,resolution=3)
    wrist=object_in("Wrist"+label,None,paw,(-side*.069,.016,.039))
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
    (0.00,.536,.546,-.238,.244,-.67,.25),
    (.085,.568,.528,-.253,-.049,-.65,.04),
    (.180,.570,.485,-.172,-.206,-.47,.04),
    (.320,.530,.474,.010,-.196,.02,-.08),
    (.440,.482,.488,.194,-.062,.53,.08),
    (.535,.495,.566,.210,.199,.70,.43),
    (.666,.532,.603,.125,.422,.56,.93),
    (.799,.539,.592,-.062,.497,.12,1.03),
    (.917,.548,.577,-.213,.399,-.42,.64),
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
    return grip,tilt


def chest_pose(t):
    angle=t*math.tau
    return rotation(.070+.105*math.cos(angle*2+.23),
                    .217*math.cos(angle-.38),-.083*math.sin(angle+.62))


def arm_points(index,grip,oar_turn,chest_turn):
    side=(-1,1)[index]
    shoulder=point((side*.302,.318,.021))
    wrist=chest_turn.inverted() @ (grip+oar_turn @ grasp_points[index][1]-torso.location)
    reach=wrist-shoulder
    forward=reach.normalized()
    preferred=point((side*.55,-.74,.52))
    pole=(preferred-forward*preferred.dot(forward)).normalized()
    sleeve_len,paw_len=.259,.249
    along=(sleeve_len**2-paw_len**2+reach.length_squared)/(2*reach.length)
    assert 0<along<sleeve_len, "Grip must be reachable without stretching the arm"
    elbow=shoulder+forward*along+pole*math.sqrt(sleeve_len*sleeve_len-along*along)
    return shoulder,elbow,wrist


rest=[arm_points(i,*paddle_pose(i,0),chest_pose(0)) for i in range(2)]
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
    shoulder,elbow,wrist=stations
    upper,lower=(elbow-shoulder).normalized(),(wrist-elbow).normalized()
    rows=[
        (-.13,.113,0),(.12,.144,0),(.36,.136,0),(.64,.119,.09),
        (.83,.110,.21),(.96,.102,.38),(1.07,.097,.64),
        (1.18,.090,.87),(1.40,.086,1),(1.65,.079,1),(1.89,.064,1),(2.01,.056,1),
    ]
    vertices,coords,faces=[],[],[]
    sides=14
    for row,(along,radius,weight) in enumerate(rows):
        center=shoulder.lerp(elbow,along) if along<=1 else elbow.lerp(wrist,along-1)
        axis=upper.lerp(lower,weight).normalized()
        width=axis.cross(Vector((0,0,1))).normalized()
        height=axis.cross(width)
        for i in range(sides):
            a=i*math.tau/sides
            offset=radius*(width*math.cos(a)+height*.90*math.sin(a))
            vertices.append(TO_BLENDER.transposed() @ (center+offset))
            coords.append((i/sides,row/(len(rows)-1)))
            if row<len(rows)-1:
                n,b=row*sides+i,row*sides+(i+1)%sides
                faces.append((n,b,b+sides,n+sides))
    faces.extend((tuple(reversed(range(sides))),tuple(range(len(vertices)-sides,len(vertices)))))
    mesh=surface("Continuous sleeve and forepaw "+label,vertices,faces,orange,rig,coords)
    unwrap_seam(mesh)
    mesh.data.materials.append(quilt)
    mesh.data.materials.append(fur)
    for face in mesh.data.polygons:
        band=face.index//sides
        face.material_index=0 if band<4 else 1 if band==4 else 2
    mesh.data.polygons[-2].material_index=0
    bones=[mesh.vertex_groups.new(name=part+label) for part in ("UpperArm","Forearm")]
    for row,(_,_,weight) in enumerate(rows):
        indices=list(range(row*sides,(row+1)*sides))
        bones[0].add(indices,1-weight,"REPLACE")
        bones[1].add(indices,weight,"REPLACE")
    deform=mesh.modifiers.new("Weighted elbow deformation","ARMATURE")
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
    head.rotation_quaternion=rotation(-.048*math.cos(beat*2),
                                      -.105*math.cos(beat-.20),.025*math.sin(beat+.19))
    scarf_tail.rotation_quaternion=rotation(.068*math.sin(beat-.52),
                                           .173*math.cos(beat-.70),.05*math.sin(beat*2-.40))
    tail.rotation_quaternion=rotation(.018+.029*math.sin(beat*2-.76),
                                      .061*math.sin(beat-.70),.027*math.cos(beat-.63))
    for obj in (torso,head,scarf_tail,tail):
        key(obj,frame,rot=True)
    for i,paddle in enumerate(paddles):
        grip,tilt=paddle_pose(i,t)
        paddle.location,paddle.rotation_quaternion=grip,tilt
        key(paddle,frame,loc=True,rot=True)
        pose_arm(chains[i],arm_points(i,grip,tilt,torso.rotation_quaternion),frame)

ship_scene.frame_set(1)
ship_scene.world = bpy.data.worlds.new("Warm showroom")
ship_scene.world.use_nodes = True
ship_scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = .43
camera = object_in("Stern review",bpy.data.cameras.new("Stern review"),location=(3.9,4.5,5.8),collection=preview)
camera.rotation_euler=(point((0,.74,-.27))-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.lens=54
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
ship_scene.cycles.samples=24
ship_scene.cycles.use_denoising=True
ship_scene.render.film_transparent=True
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "canoe-beaver.blend"),compress=True)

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
for obj in asset.objects:
    obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(ART / "canoe-beaver.glb"),export_format="GLB",use_selection=True,
    use_active_scene=True,export_yup=True,export_apply=True,export_animations=True,
    export_animation_mode="SCENE",export_anim_scene_split_object=False,
    export_image_format="JPEG",export_jpeg_quality=87
)
if "--preview" in sys.argv:
    ship_scene.frame_set(13)
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "drift-hero-review.png")
    bpy.ops.render.render(write_still=True)
    camera.location=point((4.5,3.5,-5.0))
    camera.rotation_euler=(point((0,.76,-.10))-camera.location).to_track_quat("-Z","Y").to_euler()
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "drift-hero-portrait.png")
    bpy.ops.render.render(write_still=True)
    camera.location=point((2.62,2.96,4.35))
    camera.rotation_euler=(point((0,.92,.22))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.lens=74
    ship_scene.render.filepath=str(SOURCE.parent.parent / "target" / "fruit-drift-beaver-close.png")
    bpy.ops.render.render(write_still=True)
