"""Blender 4.5: build the six river landmarks and their web meshes.
All dimensions below are in river metres, Y up, +Z toward the approaching boat.
"""
import math
import sys
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

SOURCE = Path(__file__).resolve().parent
ART = SOURCE.parents[1] / "games" / "fruit-drift" / "art"
sys.dont_write_bytecode = True
sys.path.insert(0, str(SOURCE))
from occlusion import bake

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = "Six bends"
rng = Random(368)
sin, cos, tau = math.sin, math.cos, math.tau
wood, stone, leaves, plaster, plank = range(5)
tiles = [(0,.5,.5,.5), (.5,.5,.5,.5), (0,0,.5,.5), (.5,0,.5,.20), (.5,.20,.5,.30)]
oak, beam, rope, jade, blue, clay, cream = "623937", "ac6539", "f7c582", "249588", "1f505e", "d64023", "ffdfa1"
granite = ["897988","97838e","c69d92","ac8d8d","827887"]
red = ["bb3c27","cd4621","de5624","f57530","e75d36"]
snow = ["ecdeda","deefff","fff7e4"]
mat = bpy.data.materials.new("Orchard joinery")
mat.use_nodes = True
nodes, links = mat.node_tree.nodes, mat.node_tree.links
grain = nodes.new("ShaderNodeTexImage")
grain.image = bpy.data.images.load(str(ART / "riverbank-paint.jpg"))
color = nodes.new("ShaderNodeVertexColor")
color.layer_name = "Paint"
mul = nodes.new("ShaderNodeMixRGB")
mul.blend_type = "MULTIPLY"
mul.inputs[0].default_value = 1
links.new(grain.outputs["Color"],mul.inputs[1])
links.new(color.outputs["Color"],mul.inputs[2])
links.new(mul.outputs[0],nodes["Principled BSDF"].inputs["Base Color"])
parts = []


def blender(v):
    return v[0],-v[2],v[1]


class Model:
    def __init__(self, name, display):
        self.name = name
        self.display = display
        self.vertices, self.faces, self.uv, self.colors = [], [], [], []

    def solid(self, points, sides, tint, tile):
        start = len(self.vertices)
        self.vertices.extend(map(blender, points))
        px,py,w,h = tiles[tile]
        for face in sides:
            self.faces.append([start+i for i in face])
            origin = Vector(points[face[0]])
            u = (Vector(points[face[1]])-origin).normalized()
            v = u.cross(Vector(points[face[-1]])-origin).cross(u).normalized()
            coords = [(u.dot(Vector(points[i])-origin), v.dot(Vector(points[i])-origin)) for i in face]
            a,b = [min(c) for c in zip(*coords)]
            du,dv = [max(.001,max(c)-min(c)) for c in zip(*coords)]
            self.uv.extend((px+w*(.04+.92*(x-a)/du), py+h*(.04+.92*(y-b)/dv)) for x,y in coords)
            rgb = tuple(int(tint[i:i+2],16)/255 for i in (0,2,4))
            self.colors.extend([(*rgb,1)]*len(face))

    def bar(self, a, b, width, depth, tint=beam, tile=plank, axis=(0,0,1), sides=4):
        a,b = Vector(a),Vector(b)
        d = (b-a).normalized()
        if abs(d.dot(Vector(axis))) > .999:
            axis = (1,0,0)
        u = Vector(axis).cross(d).normalized()
        v = d.cross(u)
        if sides == 4:
            ring = [(-1,-1),(1,-1),(1,1),(-1,1)]
        else:
            ring = [(cos(i*tau/sides),sin(i*tau/sides)) for i in range(sides)]
        loop = [u*(width*.5*x)+v*(depth*.5*y) for x,y in ring]
        points = [p+off for p in (a,b) for off in loop]
        faces = [list(reversed(range(sides))),list(range(sides,2*sides))]
        for i in range(sides):
            j = (i+1)%sides
            faces.append((i,j,j+sides,i+sides))
        self.solid(points,faces,tint,tile)

    def box(self, x,y,z,w,h,t,tint=beam,tile=plank):
        self.bar((x-w*.5,y,z),(x+w*.5,y,z),h,t,tint,tile)

    def cord(self, a,b,r,tint=rope,n=6):
        self.bar(a,b,r*2,r*2,tint,plaster,sides=n)

    def panel(self, outline, z, depth, color, tile=plaster):
        # Outline in counter-clockwise order as seen from upstream.
        n = len(outline)
        vertices = [(x,y,k) for k in (z+depth*.5,z-depth*.5) for x,y in outline]
        faces = [list(range(n)),list(reversed(range(n,2*n)))]
        for i in range(n):
            j = (i+1)%n
            faces.append((j,i,i+n,j+n))
        self.solid(vertices,faces,color,tile)

    def globe(self, x, y, z, radius, height, tint, segments=8, rows=5):
        points, faces = [], []
        for row in range(rows+1):
            a = (row/rows-.5)*2.34
            for j in range(segments):
                angle = j*tau/segments
                points.append((x+radius*cos(a)*cos(angle),y+height*sin(a),z+radius*cos(a)*sin(angle)))
                if row<rows:
                    i = row*segments+j
                    k = row*segments+(j+1)%segments
                    faces.append((i,i+segments,k+segments,k))
        faces.extend([list(range(segments)),list(reversed(range(rows*segments,len(points))))])
        self.solid(points,faces,tint,plaster)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices,[],self.faces)
        if mesh.validate():
            raise ValueError(self.name)
        mesh.update()
        mesh.materials.append(mat)
        mesh.uv_layers.new(name="Gouache").data.foreach_set("uv",[x for uv in self.uv for x in uv])
        paint = mesh.color_attributes.new(name="Paint",type="BYTE_COLOR",domain="CORNER")
        paint.data.foreach_set("color_srgb",[x for c in self.colors for x in c])
        obj = bpy.data.objects.new(self.name,mesh)
        scene.collection.objects.link(obj)
        if self.name != "Silk":
            bake([obj],.48,.65,existing=True)
        obj.location = blender(self.display)
        parts.append(obj)


def cottage(name, snowy):
    m = Model(name,(0,0,24) if snowy else (0,0,0))
    walls = "bb7242" if snowy else "ffe0a5"
    m.box(0,.58,0,5.42,2.1,4.62,"736074",stone)
    m.box(0,2.84,0,5.14,2.58,4.48,walls,plank if snowy else plaster)
    m.panel([(-2.58,4.08),(2.58,4.08),(0,6.33)],0,4.5,walls)
    for x in (-2.52,-.86,.86,2.52):
        m.box(x,2.95,0,.17,2.72,4.66,oak)
    for y in (1.58,4.09):
        m.box(0,y,0,5.56,.22,4.82,oak)
        m.box(0,y+.1,0,5.62,.055,4.87,rope)
    for x in (-1.67,0,1.67):
        y,h = (2.7,1.95) if not x else (2.98,1.26)
        m.box(x,y,2.3,1.11,h+.16,.22,blue)
        m.box(x,y,2.42,.86,h,.04,"ffc148" if snowy else "358692",plaster)
        m.box(x,y,2.48,.055,h,.05,cream)
        m.box(x,y+.11,2.48,.92,.065,.05,cream)
        m.box(x,y-h*.5,2.48,1.31,.14,.35,oak)
        if x:
            for s in (-1,1):
                m.box(x+s*.645,y,2.40,.23,h,.12,"88302b" if snowy else jade)
            m.box(x,y-.46,2.65,1.07,.24,.32,clay)
            for k in range(7):
                tint = rng.choice(snow if snowy else ["458448","7bae46","ff8127","ed3429"])
                m.globe(x-.46+k*.155,y-.25+rng.random()*.15,2.67,.136,.165,tint,6,3)
    m.cord((0,4.95,2.25),(0,4.95,2.40),.57,oak,16)
    m.cord((0,4.95,2.39),(0,4.95,2.45),.46,"ffbf38" if snowy else jade,16)
    for i in range(2):
        m.box(0,4.95,2.46,.95 if i else .08,.08 if i else .95,.06,cream)
    for s in (-1,1):
        def roof(t,z,lift=0):
            return (s*3.24*t,6.49-3.04*t+.54*t*t+lift,z)
        for j in range(7):
            start = j/7
            end = (j+1)/7
            m.bar(roof(start,0),roof(end,0),.32,5.57,oak)
            for k in range(9):
                z=(k-4)*.62
                m.bar(roof(start,z,.25),roof(end+.028+rng.random()*.017,z,.19),
                      .20,.617,rng.choice(snow if snowy else red))
            m.bar(roof(start,2.81),roof(end+.014,2.81),.19,.16,blue if not snowy else oak)
            m.bar(roof(start,2.89,.07),roof(end+.014,2.89,.07),.055,.06,cream)
        for z in (-1.32,1.25):
            m.box(s*2.6,2.98,z,.13,1.48,1.25,oak)
            m.box(s*2.69,2.98,z,.1,1.27,1.02,"ffb22b" if snowy else blue,plaster)
            m.box(s*2.76,2.98,z,.1,.09,1.14,rope)
            m.box(s*2.76,2.98,z,.1,1.38,.07,rope)
    m.cord((0,6.71,-2.91),(0,6.71,2.91),.16,"e9faff" if snowy else clay,10)
    m.box(1.46,5.76,-1.22,.74,2.52,.78,"956a66",stone)
    m.box(1.46,7.01,-1.22,.97,.26,1.02,"f4ede6" if snowy else oak)
    for k in range(3):
        m.box(0,1.59-k*.21,2.76+k*.39,1.78+k*.14,.28,.49,"be9880",stone)
    if not snowy:
        m.cord((-4.62,1.75,0),(-2.4,1.75,0),.17,oak,12)
    m.finish()


cottage("Mill",False)
cottage("Chalet",True)
wheel = Model("Wheel",(-4.21,1.75,0))
for j in range(16):
    a = j*tau/16
    def at(x,r,offset=0):
        return (x,r*cos(a+offset),r*sin(a+offset))
    for x in (-.43,.43):
        wheel.bar(at(x,1.62,-.2),at(x,1.62,.2),.19,.16,oak,axis=(1,0,0))
        wheel.bar(at(x*1.22,1.62,-.2),at(x*1.22,1.62,.2),.067,.043,rope,axis=(1,0,0))
        if not j%2:
            wheel.bar(at(x,.08),at(x,1.64),.15,.13,beam,axis=(1,0,0))
    wheel.bar(at(0,1.45),at(0,2.02),.10,.94,jade if not j%4 else clay,axis=(1,0,0))
wheel.cord((-.61,0,0),(.61,0,0),.34,beam,12)
wheel.cord((-.67,0,0),(-.60,0,0),.22,rope,10)
wheel.finish()

# The sagging deck meets high forest lookouts at both ends.
m = Model("Footbridge",(0,0,12))
def deck(x):
    return 7.32+.018*x*x


for s in (-1,1):
    x = s*10.32
    for z in (-.94,.94):
        for dx in (-.68,.68):
            m.cord((x+dx,0,z),(x+dx,10.74,z),.22,oak,9)
            for y in (3.4,6.25,9.06,10.36):
                m.cord((x+dx,y,z),(x+dx,y+.24,z),.253,rope,8)
        for y in (.64,3.49,6.39):
            m.bar((x-.69,y,z),(x+.69,y+2.72,z),.22,.22,beam)
            m.bar((x+.69,y,z),(x-.69,y+2.72,z),.22,.22,beam)
    for z in (-.94,.94):
        m.box(x,.93,z,2.17,1.62,.96,"776c6b",stone)
        m.box(x,1.71,z,2.26,.18,1.04,"bd9077",stone)
    m.box(x,8.98,0,2.46,.36,2.9,beam)
    for dx in (-1,1):
        m.bar((x,12,0),(x+dx*1.55,10.48,0),.24,3.26,jade)
        m.bar((x,12,1.65),(x+dx*1.63,10.41,1.65),.17,.14,rope)
    m.cord((x,11.64,0),(x,13.2,0),.062,beam)
    m.panel([(x,12.36),(x+s*1.37,12.66),(x,13.12)][::s],0,.052,clay)
for i in range(40):
    x = (i-20)*.48
    m.bar((x,deck(x),0),(x+.46,deck(x+.46),0),.19,1.94,rng.choice([beam,"bc8251","cf8b54"]))
    for z in (-.78,.78):
        for h in (0,1.11):
            m.cord((x,deck(x)+h,z),(x+.485,deck(x+.485)+h,z),.075,rope if h else oak)
        if i%2==0:
            m.cord((x,deck(x)-.21,z),(x,deck(x)+1.24,z),.058,oak)
    if i%3==0:
        y = deck(x)
        m.panel([(x-.39,y-.06),(x+.02,y-.76),(x+.42,y-.06)],.88,.046,[clay,cream,jade,"ffc635"][i%4])
m.finish()

# Voussoirs fitted around an elliptical opening, with a wider central keystone.
m = Model("StoneSpan",(0,0,36))
def arch(angle,r=0):
    return ((9.94+r)*sin(angle),2.4+(5.63+r)*cos(angle))


for i in range(-11,12):
    a,b = (i-.50)*math.pi/23,(i+.50)*math.pi/23
    m.panel([arch(a),arch(b),(arch(b)[0],9.29),(arch(a)[0],9.29)],0,2.21,rng.choice(granite),stone)
    a+=.002
    b-=.002
    m.panel([arch(a),arch(b),arch(b,1.02 if i==0 else .89),arch(a,.89)],0,2.62,
            "ffdc8f" if not i else rng.choice(["e0ac85","f8c795","d79272"]),stone)
    if abs(i)>5:
        x,y = arch((a+b)*.5,.87)
        for j in range(3):
            length = rng.uniform(.25,1.54)
            m.cord((x,y,1.34),(x+.17*j-.18,y-length,1.4),.085,rng.choice(["527a41","8dab43","286953"]),5)
for s in (-1,1):
    m.box(s*12.9,4.42,0,6,9.6,2.44,"876273",stone)
    for k in range(8):
        m.box(s*11.41,.54+k*1.15,0,3.12,1.13,3.07,rng.choice(granite),stone)
    m.box(s*11.46,2.28,0,3.5,.4,3.59,"dcab87",stone)
m.box(0,9.36,0,31,.32,2.95,"9e6357",stone)
for i in range(-13,14):
    m.box(i*1.14,9.79,0,1.12,.56,2.66,rng.choice(granite),stone)
    m.box(i*1.14,10.12,0,1.14,.14,2.84,"8eaa54",leaves)
m.finish()

m = Model("AppleFair",(0,0,49))
m.box(0,.61,0,6.05,1.58,3.41,"795158",stone)
m.box(0,1.38,0,6.26,.19,3.64,beam)
for x in (-2.72,2.72):
    for z in (-1.32,1.32):
        m.cord((x,.5,z),(x,4.52,z),.125,oak)
        m.cord((x,3.5,z),(x,3.73,z),.153,rope)
    m.bar((x,3.41,1.37),(x*.68,4.37,1.37),.16,.17,beam)
for j in range(-5,6):
    x = .57*j
    tint = "ffe6a7" if j%2 else "d33325"
    for s in (-1,1):
        m.bar((x,5.51,0),(x,4.36,s*1.98),.11,.57,tint,plaster,(1,0,0))
        m.panel([(x-.285,4.46),(x-.285,4.04),(x,3.91),(x+.285,4.04),(x+.285,4.46)],s*1.95,.07,tint)
m.box(0,4.29,1.38,5.81,.19,.19,oak)
for j in range(4):
    x = (j-1.5)*1.29
    m.box(x,1.93,.82,1.2,.97,.98,beam)
    for h in (1.58,2.12,2.38):
        m.box(x,h,1.34,1.23,.12,.09,rope)
    for i in range(7):
        a = i*tau/7
        m.globe(x+.39*sin(a),2.48+rng.random()*.1,.82+.32*cos(a),
                .173,.196,["82b53c","fea21a","d83123","ffe570"][j],7,4)
m.finish()

# Two carved posts support a garland of ribbed lamps and tassels.
m = Model("Garland",(0,0,61))
paper = Model("Silk",(0,0,61))
for s in (-1,1):
    x = s*10.7
    m.cord((x,.28,0),(x,11.13,0),.233,oak,9)
    m.cord((x,.28,0),(x,2.75,0),.53,blue,8)
    for y in (2.83,8.76,10.62):
        m.cord((x,y-.16,0),(x,y+.13,0),.32,rope,8)
    m.box(x,10.21,0,2.31,.27,.46,clay)
    m.bar((x,8.75,0),(x-s*.96,10.21,0),.19,.22,beam)
def sag(x):
    return 8.89+1.3*(x/10.7)**2


for j in range(-6,6):
    x = j*10.7/6
    m.cord((x,sag(x),0),(x+10.7/6,sag(x+10.7/6),0),.054,rope)
for j in range(-5,6):
    x=j*10.7/6
    y=sag(x)-.95+(j%2)*.22
    m.cord((x,y+.43,0),(x,sag(x),0),.034,oak)
    m.cord((x,y-.56,0),(x,y-.91,0),.067,clay)
    for sign in (-1,1):
        m.cord((x,y+sign*.45,0),(x,y+sign*.59,0),.26,oak,10)
    paper.globe(x,y,0,.46,.53,"ffd55e" if j%2 else "ff7234",14,10)
    for s in (-1,1):
        m.cord((x,y+s*.43,0),(x,y+s*.47,0),.29,rope,12)
m.finish()
paper.finish()

# Gameplay props share the same palette and texture page. Anchors on shore
# are on the right bank, mirrored around X by the left-bank instances.
m = Model("Floe",(0,0,69))
for x,y,z,w,d in ((0,.12,0,1.11,.78),(.21,.31,.05,.73,.46)):
    outline = [(cos(i*tau/9)*rng.uniform(.83,1),sin(i*tau/9)*rng.uniform(.83,1)) for i in range(9)]
    for low,high,r1,r2,tint in ((-.28,.06,.9,1,"58b7da"),(.06,.15,1,.88,"c4efff")):
        ring = [(x+a*r*w,y+h,z+b*r*d) for h,r in ((low,r1),(high,r2)) for a,b in outline]
        sides = [(i,i+9,(i+1)%9+9,(i+1)%9) for i in range(9)]
        sides.extend([list(range(9)),list(reversed(range(9,18)))])
        m.solid(ring,sides,tint,plaster)
m.finish()

def frond(m,base,tip,width,arch,tint):
    a,b = Vector(base),Vector(tip)
    across = Vector((b.z-a.z,0,a.x-b.x)).normalized()
    points,faces = [],[]
    for i in range(6):
        t=i/5
        head = a.lerp(b,t)+Vector((0,arch*sin(math.pi*t),0))
        span = width*(.035+sin(math.pi*t))
        for side in (-1,0,1):
            points.append(head+side*span*across-Vector((0,.24*abs(side)*span,0)))
        if i:
            for k in (0,1):
                n=(i-1)*3+k
                faces.append((n,n+3,n+4,n+1))
    m.solid(points,faces,tint,leaves)

for j,name in enumerate(("BananaPlant","CoconutPalm")):
    m=Model(name,(j*10,0,76))
    high = 4.4 if j else 3.04
    for k in range(10):
        def trunk(t):
            return (8.45-4.72*t**1.6-.34*t, .26+high*t, -.42+.41*t)
        m.cord(trunk(k/10),trunk((k+1)/10),.32-.012*k,"88623f" if j else "81a035",9)
        m.cord(trunk(k/10),trunk((k+.11)/10),.343-.012*k,"c28f55" if j else "b1bd42",9)
    for k in range(12):
        angle=k*2.4
        x,y,z=trunk(1)
        mag=1.8+.68*rng.random()
        frond(m,(x,y,z),(x+mag*cos(angle),y-.97+1.41*rng.random(),z+mag*sin(angle)),
              .34 if j else .51,.64+.48*rng.random(),rng.choice(["1c7350","68a63a","a7c83d","408847"]))
    m.cord(trunk(1),(3.16,high-.18,.04),.089,"8da139")
    if not j:
        for n in range(6):
            m.cord((3.13,high-.15,.03),(3.13+.32*cos(n),high-.52,.3*sin(n)),.108,"ffcb38")
    m.finish()

m=Model("VineArbor",(0,0,83))
for z in (-.84,.84):
    m.cord((7.66,.12,z),(7.66,3.17,z),.134,oak)
    m.bar((2.77,2.51,z),(8.08,3.16,z),.14,.18,beam)
    m.cord((7.66,.65,z),(5.4,2.86,z),.099,beam)
for k in range(9):
    x=2.91+k*.61
    y=2.55+k*.073
    m.bar((x,y,-1),(x,y,1),.11,.12,rope)
    for s in (-1,1):
        m.globe(x,y+.13,s*.53,.54,.38,rng.choice(["2a7244","8dac37","4c8836"]),7,4)
        frond(m,(x,y,.3*s),(x-.32,y-.41,1.18*s),.34,.15,"78aa47")
m.cord((3.12,2.58,0),(3.12,2.13,0),.055,"739638")
m.finish()

m=Model("BerryBox",(0,0,90))
for x in (6.21,7.9):
    for z in (-.59,.59):
        m.cord((x,-.36,z),(x,.92,z),.098,oak)
m.box(7.04,.76,0,2.2,.56,1.64,beam)
m.box(7.04,.96,0,2.32,.128,1.72,rope)
for i in range(12):
    a=i*2.4
    frond(m,(6.71,1.01,0),(6.71+1.19*cos(a),1+.44*rng.random(),sin(a)),.32,.33,"538232")
m.finish()

# River visitors. Separate neck, shoulder and tail origins for swimming.
def oval(m, x,y,z, w,h,d, tint):
    start=len(m.vertices)
    m.globe(x,y,z,w,h,tint,12,7)
    for i in range(start,len(m.vertices)):
        a,b,c=m.vertices[i]
        m.vertices[i]=(a,(b+z)*d/w-z,c)


for duck in (True,False):
    x=0 if duck else 2
    name="Duck" if duck else "Otter"
    base="ffbc24" if duck else "9f522b"
    light="ffe47b" if duck else "ffce92"
    m=Model(name+"Body",(x,0,98))
    oval(m,0,.079,0,.303,.235,.433 if duck else .59,base)
    oval(m,0,.063,.19,.247,.201,.286,light)
    if duck:
        oval(m,0,.163,-.348,.132,.144,.139,"f6ab28")
        for s in (-1,1):
            oval(m,.23*s,.13,-.071,.111,.142,.238,"ffde55")
    m.finish()
    m=Model(name+"Head",(x,.27,98.22))
    oval(m,0,.126,0,.32,.302,.301,base)
    for s in (-1,1):
        oval(m,.151*s,.154,.259,.045,.058,.036,"301d29")
        oval(m,.15*s,.179,.29,.015,.016,.011,"fffdeb")
        if duck:
            oval(m,.205*s,.083,.217,.05,.025,.021,"f28537")
        else:
            oval(m,.265*s,.289,0,.081,.079,.054,"673324")
            oval(m,.268*s,.29,.036,.054,.055,.025,"eaa777")
            oval(m,.093*s,.061,.268,.133,.102,.092,light)
            for j in range(2):
                m.cord((.17*s,.061-j*.032,.324),(.36*s,.109-j*.091,.35),.008,"ffebc2")
    if duck:
        oval(m,0,.061,.308,.145,.058,.134,"ff721b")
        oval(m,-.045,.406,-.04,.061,.086,.056,light)
    else:
        oval(m,0,.11,.364,.072,.045,.041,"341e27")
    m.finish()
    if not duck:
        m=Model("OtterPaw",(x+.24,.09,98.13))
        oval(m,.128,0,-.075,.165,.079,.103,"73341e")
        m.finish()
        m=Model("OtterTail",(x,0,97.6))
        oval(m,0,0,-.262,.108,.081,.362,"753723")
        m.finish()

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/"landmarks.blend"),compress=True)
for obj in parts:
    obj.location = (0,0,0)
bpy.ops.export_scene.gltf(filepath=str(ART/"landmarks.glb"),export_format="GLB",
    export_animations=False,export_vertex_color="NAME",export_vertex_color_name="Paint",
    export_image_format="AUTO",export_jpeg_quality=88)
