"""Build editable riverbank props and batch them for WebGL."""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

SOURCE = Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(SOURCE))
from occlusion import bake
ART = SOURCE.parent.parent / "games" / "fruit-drift" / "art"
TAU = 2 * math.pi

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Riverbank Workshop"
models = bpy.data.collections.new("Playable assets")
scene.collection.children.link(models)

paint = bpy.data.materials.new("Riverbank gouache")
paint.use_nodes = True
paint.use_backface_culling = True
nodes = paint.node_tree.nodes
links = paint.node_tree.links
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = .86
colors = nodes.new("ShaderNodeVertexColor")
colors.layer_name = "Paint"
grain = nodes.new("ShaderNodeTexImage")
grain.image = bpy.data.images.load(str(ART / "riverbank-paint.jpg"))
multiply = nodes.new("ShaderNodeMixRGB")
multiply.blend_type = "MULTIPLY"
multiply.inputs[0].default_value = 1
links.new(grain.outputs["Color"], multiply.inputs[1])
links.new(colors.outputs["Color"], multiply.inputs[2])
links.new(multiply.outputs[0], shader.inputs["Base Color"])
mineral = paint.copy()
mineral.name = "Fractured stone and lichen"

WOOD, STONE, PLANT, CLEAN, PLANK = range(5)
TILES = ((0,.5,.5,.5),(.5,.5,.5,.5),(0,0,.5,.5),(.5,0,.5,.20),(.5,.20,.5,.30))
spray_mat=bpy.data.materials.new("Translucent leaf sprays")
spray_mat.use_nodes=True
spray_mat.use_backface_culling=False
leaf_map=spray_mat.node_tree.nodes.new("ShaderNodeTexImage")
leaf_map.image=bpy.data.images.load(str(ART / "woodland.png"))
leaf_bsdf=spray_mat.node_tree.nodes.get("Principled BSDF")
spray_mat.node_tree.links.new(leaf_map.outputs["Color"],leaf_bsdf.inputs["Base Color"])
spray_mat.node_tree.links.new(leaf_map.outputs["Alpha"],leaf_bsdf.inputs["Alpha"])
BARK = ("432c31", "714136", "a56342", "d79153")
LEAF = ("163b3b", "215445", "418252", "85aa53", "dbca65")
WILLOW = ("163945", "24615d", "488f70", "9bbd71")
SLATE = ("212e48", "334460", "586986", "9ca6b1")
SAND = ("462e47", "794358", "b76556", "e29c6d")
CEDAR = ("6c4b36", "896044", "ad7e54", "c79863")
MOSS = ("4f6240", "667c46", "849154")


def point(xyz):
    x, y, z = xyz
    return Vector((x, -z, y))


def linear(hex_color):
    srgb = (int(hex_color[i:i+2], 16)/255 for i in (0, 2, 4))
    return tuple(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in srgb)

def bend_point(start, control, end, t):
    return (1-t)**2*start + 2*(1-t)*t*control + t*t*end


class Prop:
    def __init__(self, name, seed, material):
        self.name = name
        self.material = material
        self.random = random.Random(seed)
        self.collection = bpy.data.collections.new(name)
        models.children.link(self.collection)
        self.pieces = []

    def piece(self, name, vertices, faces, coords, color, tile, smooth=True, vertex_paint=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        mesh.materials.append(self.material)
        mesh.update()
        mesh.uv_layers.new(name="Atlas")
        mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
        px,py,width,height=TILES[tile]
        mapped, tint = [], []
        for face in mesh.polygons:
            face.use_smooth = smooth
            rgb = None if vertex_paint else linear(color(face) if callable(color) else color)
            for loop in face.loop_indices:
                index=mesh.loops[loop].vertex_index
                u, v = coords[index]
                mapped.extend((px+(.034+u*.932)*width,py+(.034+v*.932)*height))
                tint.extend((*(vertex_paint(index) if vertex_paint else rgb), 1))
        mesh.uv_layers["Atlas"].data.foreach_set("uv", mapped)
        mesh.color_attributes["Paint"].data.foreach_set("color", tint)
        obj = bpy.data.objects.new(name, mesh)
        self.collection.objects.link(obj)
        self.pieces.append(obj)

    def tube(self, name, path, radii, palette=BARK, sides=9, tile=WOOD):
        centers = list(map(point, path))
        verts, uv, faces = [], [], []
        arris = [self.random.uniform(.85, 1.15) for _ in range(sides)]
        # A closed hoop has no end-to-end direction. Use the loop normal and
        # share the seam vertices so there is neither a kink nor a zero-area cap.
        closed = (centers[-1]-centers[0]).length < .0001
        if closed:
            centers.pop()
        direction = (centers[-1]-centers[0]).normalized()
        axis = direction.cross(Vector((1, 0, 0)))
        if axis.length < .1:
            axis = direction.cross(Vector((0, 1, 0)))
        if closed:
            axis = (centers[1]-centers[0]).cross(centers[-1]-centers[0]).normalized()
        for j, center in enumerate(centers):
            before = j-1 if closed else max(j-1,0)
            after = (j+1)%len(centers) if closed else min(j+1,len(centers)-1)
            tangent = (centers[after]-centers[before]).normalized()
            a = (axis-axis.dot(tangent)*tangent).normalized()
            if not closed:
                axis = a
            b = tangent.cross(a)
            for i in range(sides):
                angle = i*TAU/sides
                verts.append(center+(a*math.cos(angle)+b*math.sin(angle))*radii[j]*arris[i])
                uv.append((i/(sides-1), j/(len(centers)-1)))
                if closed or j < len(centers)-1:
                    n, nxt = j*sides+i, j*sides+(i+1)%sides
                    total = len(centers)*sides
                    faces.append((n,nxt,(nxt+sides)%total,(n+sides)%total))
        if not closed:
            faces.extend((tuple(reversed(range(sides))), tuple(range(len(verts)-sides,len(verts)))))
        colors = [Vector(linear(hex_color)) for hex_color in palette]

        def bark(index):
            side=index%sides
            j=index//sides
            spiral=1+.55*math.cos(side*TAU/sides+j*.34)
            color=spiral+(arris[side]-.94)*2.0
            pos=max(0,min(len(colors)-1,color+.37))
            low=int(pos)
            return colors[low].lerp(colors[min(low+1,len(colors)-1)],pos-low)

        self.piece(name, verts, faces, uv, None, tile, True, bark)

    def cluster(self, name, xyz, size, palette, tile, sides=11, rings=6,
                roughness=.15, lean=0, smooth=True):
        verts, uv, faces = [], [], []
        cx, cy, cz = xyz
        sx, sy, sz = size
        ribs = [self.random.uniform(1-roughness, 1+roughness) for _ in range(sides)]
        for j in range(rings+1):
            theta = math.pi*j/rings
            y = math.cos(theta)
            spread = max(.03, math.sin(theta))
            for i in range(sides):
                turn = TAU*(i+.15*(j%2))/sides
                stretch = spread*ribs[i]*self.random.uniform(1-roughness*.32,1+roughness*.32)
                verts.append(point((cx+sx*math.cos(turn)*stretch+y*lean,
                                    cy+sy*y,cz+sz*math.sin(turn)*stretch)))
                uv.append((i/(sides-1), 1-j/rings))
                if j < rings:
                    n, nxt = j*sides+i, j*sides+(i+1)%sides
                    faces.append((n,nxt,nxt+sides,n+sides))
        faces.extend((tuple(reversed(range(sides))), tuple(range(len(verts)-sides,len(verts)))))

        tones = [Vector(linear(color)) for color in palette]

        def shade(index):
            row = (index//sides)/rings
            angle = index%sides*TAU/sides
            score = .91-.77*row+.141*math.cos(angle+.78)+.061*math.cos(angle*3.2+row*4.5)
            position=max(0,min(len(tones)-1,score*(len(tones)-1)))
            lo=int(position)
            return tones[lo].lerp(tones[min(len(tones)-1,lo+1)],position-lo)

        self.piece(name, verts, faces, uv, None, tile, smooth,shade)

    def boards(self, name, xyz, size, palette=CEDAR, turn=0, tile=PLANK):
        cx, cy, cz = xyz
        sx, sy, sz = size
        verts = []
        for y in (-.5,.5):
            for x,z in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)):
                xx, yy = x*sx, y*sy
                verts.append(point((cx+xx*math.cos(turn)-yy*math.sin(turn),
                                    cy+yy*math.cos(turn)+xx*math.sin(turn),cz+z*sz)))
        faces = [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
        # Face-specific UVs keep the painted grain visible on every side.
        coords = [(0,0),(1,0),(1,1),(0,1)]
        self.piece(name, [verts[i] for face in faces for i in face],
                   [tuple(range(i,i+4)) for i in range(0,24,4)], coords*6,
                   lambda face: palette[(1,3,2,2,2,0)[face.index] % len(palette)], tile, False)

    def stone(self, name, base, size, profile, palette, turn, moss=()):
        cx,cy,cz=base
        sx,h,sz=size
        vertices, faces, coords, tones = [], [], [], []
        ca,sa=math.cos(turn),math.sin(turn)
        skirt, shoulders, crown, lip = [], [], [], []

        def local(x,y,z):
            return point((cx+sx*(x*ca-z*sa),cy+h*y,cz+sz*(x*sa+z*ca)))

        for i,(x,z,peak) in enumerate(profile):
            slip=.13 if i%3==1 else -.042
            skirt.append(local(x*.95, -.11+slip*.4,z*.95))
            shoulders.append(local(x+slip*.48,.29+.11*peak+slip*.37,z-slip*.52))
            crown.append(local(x*(.78+slip*.56),.69+peak*.23,z*(.81-slip*.55)))
            lip.append(crown[-1].lerp(shoulders[-1],.22))
            lip[-1].x+=(lip[-1].x-cx)*.058
            lip[-1].y+=(lip[-1].y+cz)*.058
        summit=local(-.19,.84,.105)

        def face(points, uv, tone):
            first=len(vertices)
            vertices.extend(points)
            coords.extend(uv)
            faces.append(tuple(range(first,len(vertices))))
            tones.append(tone)

        def surface_uv(vertices):
            return [(.47+(v.x-cx)*.36/sx,.51+(v.y+cz)*.39/sz) for v in vertices]

        for i in range(len(profile)):
            j=(i+1)%len(profile)
            a,b=skirt[i],skirt[j]
            d,e=shoulders[i],shoulders[j]
            u,v=crown[i],crown[j]
            offset=.09+(i*.173)%.41
            a_uv,b_uv=(offset,.08),(offset+.32,.064)
            d_uv,e_uv=(offset-.035,.39),(offset+.31,.34)
            u_uv,v_uv=(offset+.02,.88),(offset+.34,.79)
            face((a,d,e,b),(a_uv,d_uv,e_uv,b_uv),palette[0 if i%4!=0 else 1])
            l,r=lip[i],lip[j]
            face((d,l,r,e),(d_uv,u_uv,v_uv,e_uv),palette[1 if i%3 else 2])
            face((l,u,v,r),((.10,.15),(.12,.34),(.71,.41),(.73,.21)),palette[3 if i%3 else 2])
            slab=(summit,v,u)
            face(slab,surface_uv(slab),palette[2 if i in (2,3,4) else 3])
        self.piece(name,vertices,faces,coords,lambda polygon: tones[polygon.index],STONE,False)

        for i in moss:
            a,b=crown[i],crown[(i+1)%len(crown)]
            over=lip[(i+1)%len(crown)]
            lift=point((0,.008,0))
            opening=a.lerp(b,.16)
            closing=a.lerp(b,.79)
            cap=[
                opening+lift,a.lerp(b,.47)+lift,closing+lift,
                closing.lerp(summit,.21)+lift,
                a.lerp(b,.56).lerp(summit,.36)+lift,
                a.lerp(b,.37).lerp(summit,.14)+lift,
                opening.lerp(summit,.23)+lift,
            ]
            moss_color=("5b603d","717341","8d874f") if palette==SAND else ("415744","647344","818052")
            self.piece("Lichen pocket",cap,[(0,6,5),(0,5,1),(1,5,4),(1,4,2),(2,4,3)],
                       surface_uv(cap),lambda f:moss_color[(f.index//2)%3],PLANT,False)
            # A streak crosses the eroded lip and wraps down the two wall faces.
            side=[
                a.lerp(b,.34)+lift,a.lerp(b,.54)+lift,
                a.lerp(b,.53).lerp(over,.18)+lift,
                a.lerp(b,.41).lerp(over,.18)+lift,
            ]
            self.piece("Moss at the wet lip",side,[(0,3,2,1)],surface_uv(side),moss_color[0],PLANT,False)

        for i in (0,3,5):
            if i>=len(crown):
                continue
            a,b=crown[i],crown[(i+1)%len(crown)]
            lift=point((0,.012,0))
            mouth=a.lerp(b,.35)
            kink=a.lerp(b,.49).lerp(summit,.41)
            tip=a.lerp(b,.72).lerp(summit,.58)
            cut=[mouth+lift,mouth.lerp(b,.092)+lift,
                 kink+lift,kink.lerp(b,.065)+lift,tip+lift]
            self.piece("Tapered ink fracture",cut,[(0,1,2),(1,3,2),(2,3,4)],
                       surface_uv(cut),"242f3e" if palette==SLATE else "3a293d",CLEAN,False)

    def fruit_body(self, shape, palette, lobe=.037, bend=0):
        steps=20
        verts,faces,uv=[],[],[]
        for row,(y,radius) in enumerate(shape):
            for i in range(steps):
                a=i*TAU/steps
                ribs=1+math.cos(5*a)*lobe
                verts.append(point((math.cos(a)*radius*ribs+y*bend,y,
                                    .96*math.sin(a)*radius*ribs)))
                uv.append((i/(steps-1),row/(len(shape)-1)))
                if row<len(shape)-1:
                    k,j=row*steps+i,row*steps+(i+1)%steps
                    faces.append((k,k+steps,j+steps,j))
        faces.extend((tuple(range(steps)),tuple(reversed(range(len(verts)-steps,len(verts))))))

        tones=[Vector(linear(color)) for color in palette]

        def shade(index):
            wave=math.cos(index%steps*TAU/steps+.7)
            row=(index//steps)/(len(shape)-1)
            amount=3*max(0,min(1,.27+.42*row+.27*wave))
            low=int(amount)
            return tones[low].lerp(tones[min(low+1,3)],amount-low)

        self.piece("Painted fruit skin",verts,faces,uv,None,CLEAN,True,shade)

    def leaf(self, name, attach, tip, width, palette, roll=0, arch=.09, small=False):
        start,end=Vector(attach),Vector(tip)
        control=start.lerp(end,.47)+Vector((0,arch,0))
        direction=end-start
        cross=Vector((-direction.z,0,direction.x))
        across=cross.normalized() if cross.length>.0001 else Vector((1,0,0))
        sections=(
            ((.18,.52),(.48,1),(.79,.76),(.953,.39)) if small else
            ((.10,.37),(.32,.85),(.57,1),(.81,.75),(.95,.40),(.984,.22))
        )
        sides=4 if small else 6
        vertices,coords,colors,faces=[],[],[],[]
        shade,light=Vector(linear(palette[1])),Vector(linear(palette[-2]))
        u_offset,v_offset=self.random.uniform(.12,.56),self.random.uniform(.13,.55)
        for j,(t,radius) in enumerate(sections):
            center=bend_point(start,control,end,t)
            tangent=((1-t)*(control-start)+t*(end-control)).normalized()
            across_section=(across-tangent*across.dot(tangent)).normalized()
            normal=tangent.cross(across_section)
            side=across_section*math.cos(roll)+normal*math.sin(roll)
            up=tangent.cross(side)
            for i in range(sides):
                angle=i*TAU/sides
                spread,depth=math.cos(angle),math.sin(angle)
                offset=width*radius*(side*spread+up*depth*.18)
                vertices.append(point(center+offset))
                coords.append((u_offset+t*.32,v_offset+.135*(spread+1)))
                colors.append(shade.lerp(light,.30+.24*depth+.21*t))
                if j<len(sections)-1:
                    a,b=j*sides+i,j*sides+(i+1)%sides
                    faces.append((a,b,b+sides,a+sides))
        first,last=len(vertices),len(vertices)+1
        vertices.extend((point(start),point(end)))
        coords.extend(((u_offset,v_offset+.135),(u_offset+.32,v_offset+.135)))
        colors.extend((shade,shade.lerp(light,.46)))
        for i in range(sides):
            j=(i+1)%sides
            tail=(len(sections)-1)*sides
            faces.extend(((first,j,i),(last,tail+i,tail+j)))
        self.piece(name,vertices,faces,coords,None,PLANT,True,colors.__getitem__)


props = []


def prop(name, seed, material=paint):
    asset = Prop(name, seed, material)
    props.append(asset)
    return asset


def tree(name, seed, willow=False, apples=False):
    p = prop(name, seed)
    mantle=prop(name+"Leaves",seed+405,spray_mat)
    lean = -.76 if willow else .56
    p.tube("Bent trunk", [(0,-.13,0),(-.11,.49,0),(-.24,1.18,.08),(-.13,1.73,.15),
                         (lean*.52,2.27,-.02),(lean,2.91,-.12),
                         (lean*.77,3.65,.21),(lean*.50,4.70,.12)],
           [.54,.47,.38,.34,.29,.23,.14,.032], sides=13)
    for i in range(5):
        a = i*TAU/5+.4
        dx,dz = math.cos(a),math.sin(a)
        p.tube("Spreading root",[(0,.53,0),(dx*.46,.23,dz*.49),(dx*.88,.025,dz*.89),
                                (dx*1.12,-.14,dz*1.15)],[.21,.15,.08,.025],sides=6)
    palette = WILLOW if willow else LEAF
    for i in range(5):
        angle = i*2.399+seed*.32
        dx,dz = math.cos(angle),math.sin(angle)
        reach = p.random.uniform(1.04,1.93)
        y = 2.87+p.random.uniform(0,1.36)+(.26 if i%3==1 else 0)
        x,z = dx*reach+lean,dz*reach
        p.tube("Forked limb",[(lean*.56,y-1.2,.02),(x*.35,y-.88,z*.34),
                             (x*.60,y-.63,z*.47),(x*.75,y-.41,z*.78),(x,y-.12,z)],
               [.19,.15,.112,.068,.023],sides=7)
        breadth=1.24 if i%3==1 else 1.06
        height=.818 if willow else .65
        # Wrap the painted silhouette around the actual crown, with a bowed,
        # drooping lower edge. Keep the twigs at the branch attachment.
        for layer in range(5):
            angle_leaf=angle+layer*TAU/5
            size=mantle.random.uniform(.63,.96)
            verts,uv,faces=[],[],[]
            for j in range(4):
                t=j/3
                for k in range(5):
                    u=k/4
                    turn=angle_leaf+(u-.5)*1.42
                    radius=(.94-.56*t*t+.15*math.sin(math.pi*t))*breadth
                    h=y+(.71*t-.35)*size*2+(.11 if layer%2 else -.10)
                    if willow:
                        h-=.49*(1-t)
                    verts.append(point((x+radius*math.cos(turn),h,z+radius*math.sin(turn))))
                    uv.append((.50*willow+.01+.48*u,.54+.447*t))
                    if j<3 and k<4:
                        n=5*j+k
                        faces.append((n,n+5,n+6,n+1))
            mantle.piece("Draped foliage",verts,faces,uv,"ffffff",CLEAN,True)
            mantle.pieces[-1].data.uv_layers.active.data.foreach_set("uv",[f for loop in
                mantle.pieces[-1].data.loops for f in uv[loop.vertex_index]])
        p.cluster("Canopy lobe",(x,y,z),(breadth,height,1.01),palette,PLANT,11,6,.15,dx*.21)
        p.cluster("Broken canopy edge",(x*.80-dz*.36,y+.31,z*.77+dx*.30),(.84,.52,.81),
                  palette,PLANT,9,5,.15)
        p.cluster("Small outer foliage",(x+dx*.67,y-.35,z+dz*.45),
                  (.68,.62 if willow else .43,.57),palette,PLANT,9,5,.19,dx*.20)
        for leaf in range(6):
            arc=angle+leaf*.83-1.29
            ox,oz=math.cos(arc),math.sin(arc)
            height=y+p.random.uniform(.01,.39)
            start=(x+ox*.43,height,z+oz*.49)
            end=(x+ox*p.random.uniform(.91,1.16),
                 height-p.random.uniform(.14,.35 if willow else .27),
                 z+oz*p.random.uniform(.84,1.10))
            p.leaf("Soft canopy edge",start,end,p.random.uniform(.21,.30),
                   palette,p.random.uniform(-.48,.42),arch=.23,small=True)
        if willow:
            p.cluster("Hanging foliage",(x+dx*.34,y-.69,z+dz*.32),(.44,.82,.46),
                      palette,PLANT,9,5,.13,-dx*.18)
            for leaf in range(3):
                gap=leaf*.22-.22
                p.leaf("Drooping willow leaf",(x+dx*.39-dz*gap,y-.29,z+dz*.37+dx*gap),
                       (x+dx*.78-dz*gap,y-1.35-p.random.uniform(0,.27),z+dz*.70+dx*gap),
                       .175,WILLOW,gap*1.7,arch=.10)
        elif apples and i%2 == 0:
            p.cluster("Orchard apple",(x,y-.67,z+.45),(.126,.13,.12),
                      ("8f3327","bf4837","e57749"),CLEAN,8,5,.07)
    p.cluster("Windward crown",(lean*.81,4.35,.16),(1.34,.84,1.19),palette,PLANT,12,7,.18,lean*.21)


tree("OrchardTree", 8, apples=True)
tree("PickingTree", 8)
tree("BankWillow", 19, willow=True)

splinter=((-1,-.18,.08),(-.63,-.65,.77),(.31,-.74,.56),(.92,-.32,.22),
          (1.00,.27,-.45),(.45,.70,-.24),(-.39,.54,.07),(-.81,.64,-.25))
fault=((-1,-.38,-.10),(-.48,-.68,.29),(.17,-.82,.68),(.71,-.47,.93),
       (1.04,.12,.39),(.35,.47,-.38),(.08,.75,-.20),(-.67,.67,.40))
wedge=((-1,-.19,-.35),(-.53,-.64,.02),(.47,-.52,.34),(.92,.07,.53),
       (.56,.47,-.26),(-.22,.38,-.38),(-.68,.59,-.29))

p = prop("BankSlate", 4, mineral)
p.stone("Tipped shale bed",(-.14,-.10,-.07),(1.12,.74,.74),splinter,SLATE,.10,(3,5))
p.stone("Parted flank",(.57,-.12,.23),(.60,.42,.52),fault,SLATE,-.43,(5,))
p.stone("Detached stone chip",(-.63,-.09,.45),(.43,.32,.34),wedge,SLATE,.50)

p = prop("GorgeLedge", 9, mineral)
p.stone("Hewn cliff buttress",(-.16,-.08,.07),(.98,1.31,.86),fault,SAND,-.18,(0,5))
p.stone("Tilted escarpment",(.41,-.18,-.18),(.83,1.08,.67),splinter,SAND,.39,(2,6))
p.stone("Scree foot",(.34,-.12,.47),(.81,.48,.58),wedge,SAND,.44,(1,))

p = prop("rock", 17, mineral)
p.stone("Split channel boulder",(-.17,-.17,-.075),(.88,1.08,.73),fault,SLATE,.22,(1,5))
p.stone("Parted downstream side",(.55,-.21,.18),(.61,.65,.58),wedge,SLATE,-.51,(4,))
p.stone("Small submerged chip",(-.54,-.22,.43),(.47,.41,.34),splinter,SLATE,.22)

p = prop("CurrentRock", 39, mineral)
p.stone("Twisted channel boulder",(.11,-.17,.09),(.92,1.09,.78),splinter,SLATE,-.37,(0,4))
p.stone("Broken flake",(-.54,-.18,-.19),(.62,.66,.46),fault,SLATE,.36,(2,))
p.stone("Downstream chip",(.51,-.19,-.41),(.47,.39,.35),wedge,SLATE,-.32)

p = prop("BankThicket", 10)
for i in range(5):
    a = i*2.399
    p.cluster("Interlocking foliage",(math.cos(a)*.69,.46+i*.077,math.sin(a)*.60),
              (.75,.53,.70),LEAF,PLANT,9,5,.23)

p = prop("BankFern", 25)
p.cluster("Rooted fern crown",(0,.028,0),(.24,.080,.22),MOSS,PLANT,8,4,.12)
for i,(angle,height,length) in enumerate(((.04,.59,.70),(1.96,.69,.79),
                                           (3.32,.74,.75),(4.78,.57,.69),(5.54,.46,.53))):
    x,z=math.cos(angle),math.sin(angle)
    start=Vector((x*.053,.045,z*.042))
    bend=Vector((x*length*.49,height,z*length*.45))
    end=Vector((x*length,height*.54,z*length))
    stem=[bend_point(start,bend,end,t) for t in (0,.25,.5,.75,1)]
    p.tube("Curved fern stem",stem,[.029,.023,.020,.016,.009],LEAF,6)
    for j,t in enumerate((.33,.54,.74)):
        for side in (-1,1):
            attach=bend_point(start,bend,end,t+side*.019)
            span=(.21-j*.043)*side
            tip=attach+Vector((x*.16-z*span,.040-.024*j,z*.16+x*span))
            p.leaf("Rounded paired fern leaflet",attach,tip,.090-j*.016,LEAF,
                   roll=side*.23+(i%2)*.15,arch=.058,small=True)
    tip=end+Vector((x*.145,-.027,z*.145))
    p.leaf("Rounded terminal fern leaflet",end,tip,.056,LEAF,arch=.045,small=True)

p = prop("BankBlooms", 32)
p.cluster("Rooted wildflower base",(0,.021,0),(.19,.071,.18),MOSS,PLANT,8,4,.12)
for i in range(6):
    angle=i*2.399+.56
    x,z=math.cos(angle),math.sin(angle)
    height=.13+.13*(i%3)
    p.leaf("Broad wildflower leaf",(x*.06,.035,z*.06),(x*.57,height,z*.51),
           .175+i%2*.024,WILLOW,roll=(i%3-1)*.24,arch=.24,small=True)
for x,h,z in ((.13,.57,-.13),(-.23,.72,-.055),(.23,.61,.20),(-.10,.49,.285)):
    p.tube("Curved flower stalk",[(x*.18,.035,z*.16),(x*.55,h*.40,z*.45),
                                  (x*.86,h*.73,z*.74),(x,h,z)],
           [.026,.022,.019,.014],LEAF,6)
    for j in range(5):
        angle=j*TAU/5
        p.cluster("Rounded wildflower petal",(x+math.cos(angle)*.083,h+.030,z+math.sin(angle)*.083),
                  (.112,.054,.106),("b35432","f69747","ffd476","fff2bb"),CLEAN,6,3,.06)
    p.cluster("Pollen center",(x,h+.065,z),(.054,.043,.054),
              ("8a502e","c97f36","e9aa52"),CLEAN,7,3,.11)

p = prop("log", 12)
p.tube("Waterworn trunk",[(-1.45,.16,-.08),(-.84,.20,-.13),(-.21,.16,-.04),
                          (.60,.20,.12),(1.47,.15,.22)],[.34,.36,.29,.31,.26],sides=12)
p.tube("Broken bough",[(-.63,.26,-.10),(-.85,.44,-.39),(-1.03,.59,-.58)],
       [.17,.106,.046],sides=8)
p.tube("Crooked knot",[(.47,.17,.17),(.85,.31,.25),(1.12,.37,.57)],[.15,.095,.047],sides=7)
for x,y,z,side in ((-1.45,.16,-.08,-1),(1.47,.15,.22,1)):
    for thickness, radius, band in ((.013,.249,CEDAR),(.016,.181,BARK),(.019,.151,CEDAR),
                                    (.022,.103,BARK),(.024,.077,CEDAR)):
        p.cluster("Cedar growth ring",(x+side*thickness,y,z),(thickness,radius,radius),
                  band,CLEAN,12,5,.04,smooth=False)
for x,y,z in ((-.55,.48,.02),(.50,.46,.08),(1.17,.36,.24)):
    p.cluster("Wet moss",(x,y,z),(.32,.045,.18),MOSS,PLANT,8,4,.29)
for j in range(3):
    a = .27+j*.48
    path = [(x,y+r*math.sin(a),z+r*math.cos(a)) for x,y,z,r in
            ((-1.39,.16,-.08,.34),(-.84,.20,-.13,.36),(-.21,.16,-.04,.29),
             (.60,.20,.12,.31),(1.4,.15,.22,.26))]
    p.tube("Raised bark seam",path,[.008,.033,.023,.026,.008],BARK if j==1 else CEDAR,6)

p = prop("crate", 13)
p.boards("Crate floor",(0,.082,0),(1.40,.116,1.12),BARK)
for y in (.19,.47,.75):
    for side in (-1,1):
        p.boards("Cedar plank",(0,y,side*.534),(1.44,.265,.087))
        for x,width,skew in ((-.383,.44,.027),(.056,.37,-.016),(.427,.26,.012)):
            p.boards("Faded red paint",(x,y+skew,side*.579),
                     (width,.096,.028),("7d3b35","97483d","b15c47","b87458"),skew)
        if y<.75:
            p.boards("End grain panel",(side*.681,y,0),(.081,.265,1.12))
        else:
            for tab in (-1,1):
                p.boards("Handle cutout side",(side*.679,y,tab*.391),(.087,.265,.36))
            p.boards("Handle lower edge",(side*.679,.669,0),(.087,.103,.45))
            p.boards("Hewn carrying handle",(side*.679,.872,0),(.095,.083,1.12))
for side in (-1,1):
    p.boards("Top crosspiece",(0,.89,side*.45),(1.53,.107,.19))
    for x in (-.635,.635):
        p.boards("Upright corner cleat",(x,.48,side*.588),(.17,.89,.10))
        for y in (.23,.75):
            p.cluster("Forged nail",(x,y,side*.646),(.038,.038,.018),
                      ("373a35","50554d","7c8271"),CLEAN,7,3,.05)
    p.boards("Diagonal brace",(0,.47,side*.629),(1.42,.13,.09),turn=side*.53)
    for x in (-.627,.627):
        p.boards("Oxidised corner strap",(x,.895,side*.465),(.174,.125,.231),
                 ("183938","215556","398483","7cc6aa"))
        p.cluster("Strap rivet",(x,.962,side*.465),(.045,.018,.045),CEDAR,CLEAN,8,4,.01)

for name, seed, base in (
    ("apple", 14, ("9f372a","c95035","e57547","ecac6e")),
    ("apple-green", 18, ("51722c","7d993b","a9bb54","d9df83")),
    ("pear", 22, ("5f7837","829748","a6b558","d5d480")),
    ("pear-yellow", 22, ("9c702e","c6973c","ebc75a","f4dc87")),
    ("orange", 30, ("a94e1d","d97419","eb8e27","f7b749")),
):
    p = prop(name,seed)
    if name.startswith("pear"):
        p.fruit_body([(-.51,.055),(-.47,.23),(-.39,.345),(-.25,.419),
                      (-.10,.429),(.06,.381),(.20,.307),(.33,.242),
                      (.45,.164),(.50,.10),(.478,.043)],base)
    elif name=="orange":
        p.fruit_body([(-.425,.064),(-.405,.164),(-.347,.267),(-.25,.351),
                      (-.13,.400),(0,.415),(.13,.400),(.25,.351),
                      (.347,.267),(.405,.164),(.425,.064)],base,lobe=.004)
    else:
        p.fruit_body([(-.45,.059),(-.46,.19),(-.41,.296),(-.31,.373),
                      (-.15,.423),(.03,.452),(.17,.440),(.29,.371),
                      (.383,.255),(.398,.153),(.376,.075)],base)
    top=.51 if name.startswith("pear") else .41
    p.tube("Stem",[(0,top-.062,0),(.027,top+.046,.004),(.067,top+.194,-.012)],[.046,.036,.027],
           BARK,6)
    p.leaf("Rounded fruit leaf",(.037,top+.074,.009),(.345,top+.126,.073),
           .108,WILLOW,roll=.22,arch=.118)

# Each tray fruit is built around its own centre, with a shared unit picking diameter.
def skin(shadow, mid, light, highlight):
    return (shadow,mid,light,highlight)


gold=skin("ae4e17","eb841f","ffc330","ffec88")
berry=skin("781534","b41c31","f23b40","ff8e59")
wine=skin("31183f","5d265e","94468b","cb77a2")
citrus=skin("697824","a8ac30","e3ce51","f7eb93")
nut=skin("512c23","7d4331","a9683b","d59860")
leaf_tip=skin("195235","53802b","78a336","a5c653")


def calyx(model, y, count, length, radius, drop, palette=leaf_tip):
    for j in range(count):
        angle=TAU*j/count
        model.leaf("Calyx lobe",(0,y,0),(length*math.cos(angle),y-drop,length*math.sin(angle)),
                   radius,palette,roll=.26,arch=.068,small=True)


def blossom(model,y):
    model.tube("Fruit stem",[(0,y-.07,0),(.01,y+.045,-.01),(.042,y+.125,0)],
               [.033,.026,.017],BARK,7)
    model.leaf("Fresh orchard leaf",(.018,y+.04,0),(.32,y+.072,.085),.101,LEAF,roll=.35,arch=.09)


def round_fruit(name, size, palette, lobes=.01, slope=0):
    model=prop(name,91)
    w,h=size
    profile=[(h*math.sin(i*math.pi/12),w*max(.07,math.cos(i*math.pi/12))) for i in range(-6,7)]
    model.fruit_body(profile,palette,lobes,slope)
    return model


def dots(model,rows,palette,radius,flatten=1):
    for row,(y,width,n) in enumerate(rows):
        for i in range(n):
            a=TAU*(i+row*.47)/n
            model.cluster("Skin markings",(width*math.cos(a),y,width*.96*math.sin(a)),
                          (radius,radius*flatten,radius),palette,CLEAN,5,3,.05)


p=prop("banana",101)
banana_path=[(-.49,.21,0),(-.44,.074,0),(-.33,-.047,0),(-.15,-.122,.01),
             (.06,-.126,.025),(.26,-.066,.026),(.405,.086,.02),(.481,.272,0)]
p.tube("Banana peel",banana_path,[.032,.082,.125,.144,.145,.126,.095,.047],
       ("cc8316","ffb71d","ffdf44","fff197"),12,CLEAN)
p.tube("Tapered banana stalk",[(.475,.256,0),(.50,.345,0),(.497,.407,-.01)],
       [.046,.05,.051],citrus,8,CLEAN)
p.cluster("Banana tip",banana_path[0],(.038,.046,.04),nut,CLEAN,8,4,.03)

p=prop("strawberry",102)
p.fruit_body([(-.41,.03),(-.36,.126),(-.22,.228),(-.03,.323),(.115,.366),
              (.209,.341),(.277,.272),(.307,.124),(.30,.04)],berry,.022)
dots(p,[(-.265,.193,7),(-.12,.282,9),(.018,.345,11),(.155,.355,11)],gold,.017,1.57)
calyx(p,.326,7,.343,.088,.075)
p.tube("Berry stem",[(0,.30,0),(.048,.455,0)],[.035,.019],LEAF,6)

p=round_fruit("watermelon",(.464,.413),skin("11442c","257443","52a740","b4ce4b"))
for i in range(10):
    a=TAU*i/10
    verts=[]
    for j in range(11):
        theta=-1.46+j*.291
        for edge in (-1,1):
            angle=a+edge*(.069+.031*math.sin(j*3.7+i))+.036*math.sin(j*1.68+i)
            r=.473*math.cos(theta)
            verts.append(point((r*math.cos(angle),.419*math.sin(theta),r*.96*math.sin(angle))))
    p.piece("Striped melon rind",verts,[(j,j+2,j+3,j+1) for j in range(0,20,2)],
            [(i%2,i//2/10) for i in range(22)],"acc745",CLEAN,True)
p.tube("Curled melon stalk",[(0,.38,0),(.055,.467,0),(.125,.471,0),(.136,.441,0)],
       [.029,.026,.020,.012],MOSS,6)

p=prop("grape",103)
for row,(y,count,r) in enumerate(((.227,6,.242),(.029,5,.211),(-.15,4,.161),(-.316,3,.104),(-.448,1,0))):
    for j in range(count):
        a=TAU*j/count+row*.61
        p.cluster("Individual grape",(r*math.cos(a),y+.019*math.sin(a*2),r*math.sin(a)),
                  (.149,.161,.148),wine,CLEAN,10,6,.028)
blossom(p,.355)

p=prop("pineapple",104)
p.fruit_body([(-.44,.13),(-.397,.239),(-.298,.294),(-.08,.305),(.131,.268),(.235,.179),(.26,.065)],gold,.027)
dots(p,[(-.33,.263,10),(-.217,.275,11),(-.10,.281,11),(.016,.262,10),(.135,.236,9)],
     ("8a4314","bf6714","e28b10","ffb51a"),.052,1.17)
calyx(p,.21,8,.281,.083,-.233)
calyx(p,.22,6,.139,.073,-.405)

p=prop("mango",105)
p.fruit_body([(-.433,.032),(-.39,.162),(-.267,.271),(-.08,.36),(.119,.378),
              (.276,.32),(.368,.227),(.402,.12),(.377,.04)],
             skin("568132","e0b024","f4832a","df3836"),.013,.31)
p.leaf("Mango leaf",(.119,.371,0),(.424,.267,.091),.074,leaf_tip,arch=.164)
p=round_fruit("kiwi",(.336,.424),skin("604726","835c2b","b28a4a","ceac76"),.008,.26)
p.cluster("Stem scar",(.09,.396,0),(.093,.032,.095),BARK,CLEAN,9,4,.09)
p=prop("peach",106)
for side in (-1,1):
    p.cluster("Velvet cheek",(side*.103,.003,0),(.322,.39,.377),
              skin("c34044","ef6350","ff9e70","ffe0a0"),CLEAN,14,9,.034,side*.036)
blossom(p,.349)

p=prop("cherry",107)
for side in (-1,1):
    p.cluster("Cherry",(side*.214,-.103,side*.056),(.239,.23,.237),berry,CLEAN,14,8,.019)
    p.tube("Joined stalk",[(side*.214,.08,side*.056),(side*.155,.24,0),(.025,.46,0)],
           [.019,.014,.012],MOSS,6)
p.leaf("Cherry leaf",(.025,.454,0),(-.321,.313,.084),.094,LEAF,roll=.45)

p=prop("blueberry",108)
for x,y,z in ((-.214,-.13,.066),(.217,-.107,.058),(-.03,.203,-.103)):
    p.cluster("Bloomed blueberry",(x,y,z),(.253,.24,.24),
              skin("192644","2b437c","506db3","93ace0"),CLEAN,12,7,.036)
    p.cluster("Blueberry crown",(x,y+.211,z+.065),(.092,.038,.091),wine,CLEAN,10,4,.1)
    for j in range(5):
        a=TAU*j/5
        p.leaf("Crown point",(x,y+.217,z+.065),(x+math.cos(a)*.119,y+.26,z+.065+math.sin(a)*.11),
               .034,SLATE,arch=.01,small=True)

p=round_fruit("dragonfruit",(.344,.438),skin("8b1343","ce235b","f14672","ff9990"),.023)
for ring in range(3):
    for i in range(6):
        a=i*TAU/6+ring*.53
        r=.245 if ring==0 else .314
        y=-.28+ring*.21
        p.leaf("Swept dragon fruit scale",(r*math.cos(a),y,r*math.sin(a)),
               (.418*math.cos(a),y+.226,.418*math.sin(a)),.092,leaf_tip,roll=.24,arch=.082,small=True)
calyx(p,.36,5,.137,.077,-.184)
p=prop("pomelo",109)
p.fruit_body([(-.38,.08),(-.356,.248),(-.221,.396),(-.043,.439),(.115,.398),
              (.28,.271),(.411,.128),(.426,.061)],citrus,.01)
blossom(p,.402)
p=round_fruit("cantaloupe",(.412,.389),skin("656234","9a913e","c6b562","f0d38a"))
for i in range(12):
    a=i*TAU/12
    path=[]
    for j in range(11):
        t=-1.44+.288*j
        angle=a+.184*math.sin(2.9*j+math.pi*i)
        path.append((.414*math.cos(angle)*math.cos(t),.393*math.sin(t),.398*math.sin(angle)*math.cos(t)))
    p.tube("Netted melon rind",path,[.012]*11,("b6aa62","edd698","f8e3af"),4)
blossom(p,.38)
p=prop("papaya",110)
p.fruit_body([(-.471,.048),(-.42,.193),(-.319,.305),(-.12,.342),(.146,.261),
              (.324,.168),(.442,.111),(.475,.045)],skin("c46416","f08f19","ddbd30","599230"),.022,.226)

for name,palette,seed in (("lychee",berry,111),("longan",nut,112)):
    p=prop(name,seed)
    for j,(x,y,z) in enumerate(((-.212,-.107,.085),(.185,-.038,-.038))):
        p.cluster("Fruit shell",(x,y,z),(.256,.265,.252),palette,CLEAN,12,7,.031)
        if name=="lychee":
            for i in range(42):
                a=i*2.399
                h=(i+.5)/21-1
                r=.244*math.sqrt(1-h*h)
                p.cluster("Lychee shell knob",(x+r*math.cos(a),y+.25*h,z+r*math.sin(a)),
                          (.045,.044,.044),palette,CLEAN,5,3,.164)
        p.tube("Fruit stalk",[(x,y+.218,z),(x*.59,.322,0),(.036,.411,0)],[.021,.017,.013],BARK,6)
    p.leaf("Stem leaf",(.029,.39,0),(-.33,.272,.142),.108,LEAF,roll=.56)

p=round_fruit("plum",(.382,.412),wine,.027)
blossom(p,.394)
p=round_fruit("persimmon",(.456,.321),skin("ae371e","e95716","f79222","ffb253"),.051)
calyx(p,.325,4,.312,.136,.068)
p=round_fruit("pomegranate",(.409,.381),berry,.034)
for i in range(6):
    a=TAU*i/6
    p.tube("Pomegranate crown",[(.06*math.cos(a),.331,.06*math.sin(a)),
                                 (.08*math.cos(a),.437,.08*math.sin(a)),
                                 (.132*math.cos(a),.51,.132*math.sin(a))],[.051,.046,.006],berry,6)
p=round_fruit("coconut",(.414,.426),nut,.028)
for x,y,z in ((.081,.37,.176),(-.101,.361,.171),(-.005,.285,.292)):
    p.cluster("Coconut pore",(x,y,z),(.055,.025,.045),("271b20","3a2421","573124"),CLEAN,9,4,.06)

p = prop("PickingLimb", 34)
bough_reach=6.8
p.tube("Tapered orchard bough",[(-.25,2.21,-.13),(1.40,2.09,-.18),(2.86,1.99,-.125),
                                (4.31,1.955,-.084),(5.58,1.89,-.039),(bough_reach,1.73,.01)],
       [.28,.230,.184,.133,.082,.024],sides=10)

p = prop("BranchFoliage", 221)
p.tube("Rounded leafy twig",[(-.28,-.025,0),(.04,.085,-.055),(.39,.17,-.094),
                             (.62,.214,-.096)],[.064,.052,.033,.013],LEAF,sides=6)
for attach,tip,width,roll in (
    ((-.18,.021,-.014),(-.035,.12,.45),.177,.43),
    ((-.012,.065,-.039),(.14,.15,-.49),.165,-.54),
    ((.20,.128,-.066),(.33,.228,.43),.181,.24),
    ((.345,.159,-.086),(.54,.28,-.43),.144,-.37),
    ((.54,.198,-.094),(.86,.272,-.22),.125,.28),
):
    p.leaf("Rounded bough leaf",attach,tip,width,LEAF,roll=roll,arch=.16)

# A freestanding orchard keeper. Work in river coordinates, +Z faces the boat.
p = prop("OrchardKeeper",81)
coat = ("513632","74524b","a6806d","c09376")
cream = ("b27e59","efbe8a","ffe1ae","fff3db")
mask = ("221c25","37262d","483438","60413a")
rust = ("812e23","b54221","eb6231","fa9753")

def tuft(label, pos, size, colours, lean=0, sides=10):
    p.cluster(label,pos,size,colours,CLEAN,sides,6,.024,lean)

for i in range(7):
    r = (.13,.19,.22,.22,.19,.145,.077)[i]
    tuft("Ring tail",(-.29-.125*i,.54+.14*i-.020*i*i,-.30),(r,r*1.14,r),
         coat if i%2 else mask)
tuft("Parka", (0,.78,0),(.47,.61,.37),coat,sides=14)
tuft("Bib", (0,.82,.21),(.32,.46,.19),cream)
for sign in (-1,1):
    tuft("Leg",(.24*sign,.29,0),(.158,.255,.17),coat)
    tuft("Slipper",(.26*sign,.09,.08),(.159,.09,.222),cream)
    tuft("Ear",(.427*sign,2.02,0),(.199,.28,.122),cream,.06*sign)
    tuft("Ear fold",(.43*sign,2.033,.073),(.152,.205,.08),mask,.057*sign)
tuft("Crown",(0,1.71,0),(.647,.501,.437),coat,sides=18)
for sign in (-1,1):
    tuft("Cheek ruff",(.265*sign,1.65,.223),(.407,.303,.182),cream,.055*sign,14)
    tuft("Cheek blush",(.369*sign,1.555,.376),(.074,.032,.024),
         ("c76439","eb8457","f28f68"))
    tuft("Velvet mask",(.30*sign,1.717,.343),(.285,.168,.107),mask,-.099*sign,14)
    tuft("Eye",(.205*sign,1.751,.437),(.074,.09,.045),("140c11","200f12","281920"))
    tuft("Gleam",(.205*sign-.024,1.792,.473),(.026,.026,.015),cream)
    tuft("Muzzle",(.083*sign,1.564,.409),(.161,.122,.109),cream)
tuft("Smile",(0,1.493,.472),(.097,.062,.044),mask)
tuft("Nose",(0,1.664,.50),(.092,.065,.062),mask)
tuft("Kerchief",(0,1.257,0),(.411,.128,.384),rust)
tuft("Knot",(.1,1.228,.379),(.109,.10,.075),rust)
tuft("Scarf end",(.19,1.082,.382),(.074,.142,.049),rust,-.078)
p.tube("Raised sleeve",[(-.29,1.04,.01),(-.66,1.20,.042),(-.86,1.57,.06)],
       [.181,.142,.093],coat,10,CLEAN)
tuft("Palm",(-.881,1.595,.06),(.127,.165,.09),cream,-.036)
for i in range(3):
    tuft("Finger",(-.986+.078*i,1.72+.023*i,.07),(.044,.094,.048),cream,-.029,7)
p.tube("Sleeve",[(.27,1,0),(.57,.92,.06),(.66,.78,.141)],[.18,.15,.11],coat,10,CLEAN)
tuft("Paw",(.681,.77,.15),(.121,.111,.114),cream)
for i in range(5):
    r=.218+i*.022
    oval=[(.68+r*math.cos(j*TAU/12),.225+.052*i,.18+r*math.sin(j*TAU/12)) for j in range(13)]
    p.tube("Wicker hoop",oval,[.033]*13,CEDAR,6)
p.tube("Basket handle",[(.68+.28*math.cos(i*TAU/16),.43+.33*math.sin(i*TAU/16),.18)
                       for i in range(9)],[.032]*9,CEDAR,6)
tuft("Basket base",(.68,.226,.18),(.22,.045,.22),CEDAR)
for i in range(8):
    angle=TAU*i/8
    p.tube("Basket rib",[(.68+r*math.cos(angle),y,.18+r*math.sin(angle)) for y,r in
                         ((.207,.22),(.344,.278),(.429,.301))],[.014,.022,.017],CEDAR,5)

p = prop("OrchardDock",53)
for i in range(12):
    z=-1.49+i*.263
    p.boards("Oiled cedar pier board",(-1.08,.345,z),(4.38,.124,.253))
for z in (-1.63,1.55):
    p.boards("Painted jade side rail",(-1.08,.237,z),(4.46,.17,.13),
             ("244a42","335e51","557861","709081"))
p.boards("Painted end beam",(-3.29,.24,-.04),(.15,.164,3.14),
         ("244a42","335e51","557861","709081"))
for x,z in ((-3.12,-1.43),(-3.10,1.35),(-.62,-1.38),(-.62,1.32)):
    p.tube("Braced river pile",[(x,-.53,z),(x,.28,z),(x,.59,z),(x,.69,z)],
           [.094,.109,.079,.060],CEDAR,9)
    for ring in range(2):
        y=.49+.041*ring
        p.tube("Hitching rope winding",[(x+math.cos(angle*TAU/8)*.098,
               y+(angle-4)*.002,z+math.sin(angle*TAU/8)*.098) for angle in range(9)],
               [.019]*9,("b29767","c9ae81","e0c494","efdaaa"),6)
for x,y,z in ((.46,.32,-.08),(.88,.48,-.08),(1.27,.60,-.08)):
    p.boards("Landing steps",(x,y,z),(.59,.16,1.84),CEDAR)
for x,y,z in ((.94,.25,1.54),(.78,.21,-1.59)):
    p.stone("Foundation stones",(x,y,z),(.56,.35,.54),wedge,SLATE,.23)
for ring in range(6):
    w=.39+ring*.029
    y=.415+ring*.042
    oval=[(-2.45+math.cos(i*TAU/16)*w,y,.14+math.sin(i*TAU/16)*w*.78) for i in range(17)]
    p.tube("Shallow wicker landing basket",oval,[.029]*17,
           ("91603a","ae7950","ce9a64","dfb981"),7)
p.cluster("Woven basket floor",(-2.45,.432,.14),(.42,.047,.34),CEDAR,PLANK,12,5,.08)

p = prop("MarketPier",64)
for index in range(5):
    x=1.20+index*.622
    p.boards("Cedar fruit landing",(x,.443+index*.018,0),(.605,.114,1.55))
for z in (-.70,.70):
    for x in (1.2,1.822,3.688):
        p.cluster("Sunlit brass pin",(x,.506+.029*(x-1.2),z*.88),(.051,.015,.051),gold,CLEAN,7,3,.02)
    p.tube("Brace beneath landing",[(.96,.31,z),(2.41,.35,z),(3.98,.40,z)],
           [.087,.099,.113],("244a42","335e51","557861","709081"),8)
    for x in (1.41,3.39):
        p.tube("Cedar landing pile",[(x,-.55,z),(x,.25,z),(x,.54,z)],
               [.105,.086,.071],CEDAR,8)
for ring in range(4):
    width=.43+ring*.030
    y=.54+ring*.045
    oval=[(1.51+math.cos(i*TAU/16)*width,y,math.sin(i*TAU/16)*width*.87) for i in range(17)]
    p.tube("Woven fruit tray rim",oval,[.026]*17,("91603a","ae7950","ce9a64","dfb981"),7,PLANK)
p.cluster("Tray floor",(1.51,.537,0),(.43,.045,.36),CEDAR,PLANK,12,5,.07)

p=prop("RouteFloat",61)
p.cluster("Low lying river float",(0,.082,0),(.399,.175,.395),
          ("34534a","427361","6e9372","97a677"),PLANK,14,8,.09)
p.tube("Fixed timber float post",[(0,.158,0),(0,.50,0),(0,.92,0)],
       [.067,.053,.035],CEDAR,sides=8)
p.boards("Weathered route marker",(0,.72,.025),(.75,.52,.104),CEDAR)
p.boards("Stepped sign crown",(0,1.003,.025),(.58,.085,.113),CEDAR)

p=prop("RapidRamp",72)
for i in range(5):
    left=-.94+i*.376
    right=left+.362
    top=[(left,.035,3.72),(right,.035,3.72),(right,.548,0),(left,.548,0)]
    vertices=list(map(point,top+[(x,y-.117,z) for x,y,z in top]))
    faces=[(0,1,2,3),(7,6,5,4),(1,0,4,5),(2,1,5,6),(3,2,6,7),(0,3,7,4)]
    p.piece("Sloping cedar plank",vertices,faces,
            [(0,0),(1,0),(1,1),(0,1)]*2,
            lambda face:CEDAR[3 if face.index==0 else 1],PLANK,False)
for x in (-.83,.83):
    for z in (.23,1.33,2.45,3.48):
        p.cluster("Rail binding",(x,.55-z*.138,z),(.093,.09,.073),gold,CLEAN,8,4,.02)
    for z in (.76,1.68,2.6):
        # Painted chevrons sit flush with the sloping planks.
        verts=[point((u,.557-v*.138,v)) for u,v in
               ((0,z),(.69*x,z+.31),(.69*x,z+.45),(0,z+.14))]
        p.piece("Painted current",verts,[(0,1,2,3) if x<0 else (3,2,1,0)],
                [(0,0),(1,0),(1,1),(0,1)],"ffeab1",PLANK,False)
    p.tube("Jade-painted deck rail",[(x,.023,3.72),(x,.191,2.57),(x,.370,1.28),(x,.541,0)],
           [.073,.076,.076,.068],("27554b","3d7365","6a9781","9ab494"),sides=8)
    p.stone("Anchor stone",(x,-.074,.22),(.28,.55,.63),wedge,SLATE,0)
    p.stone("Submerged brace",(x,-.155,1.34),(.27,.45,.51),wedge,SLATE,.27)

p=prop("AlpineFir",233)
p.tube("Silver pine trunk",[(0,-.24,0),(.09,2.6,.05),(-.12,5.95,.07)],[.32,.16,.03],BARK,10)
needles=("0d3639","14514b","247267","65a077","bad19a")
for tier in range(5):
    radius=1.43-tier*.228
    y=1.77+.89*tier
    for limb in range(5):
        a=limb*TAU/5+tier*1.27
        x,z=math.cos(a),math.sin(a)
        p.cluster("Drooping pine fan",(x*radius*.57,y+z*.20,z*radius*.57),
                  (radius*.73,.70,radius*.67),needles,PLANT,8,4,.20,-x*radius*.40)
    p.cluster("Whorl",(0,y+.49,0),(.75*radius,.93,.73*radius),needles,PLANT,8,4,.18)

p=prop("MoonCaps",235)
for x,y,z in ((-.25,.33,.18),(.05,.53,-.12),(.28,.27,.11)):
    p.tube("Stem",[(x,0,z),(x+.05,y*.6,z),(x,y,z)],[.066,.048,.059],cream,7,CLEAN)
    p.cluster("Luminous gills",(x,y,z),(y*.55,.045,y*.53),cream,CLEAN,10,4,.03)
    p.cluster("Turquoise cap",(x,y+.067,z),(y*.61,.32*y,y*.59),
              ("344489","346fc0","4ccde8","94fff3"),CLEAN,12,6,.045)

p=prop("StreamBed",241,mineral)
for i in range(15):
    a=i*2.399
    size=p.random.uniform(.078,.255)
    p.cluster("River tumbled pebble",(.29*math.sqrt(i)*math.cos(a),.01,.33*math.sqrt(i)*math.sin(a)),
              (size*1.44,size*.72,size),SLATE if i%3 else CEDAR,CLEAN,8,4,.13)
for i in range(6):
    a=i*2.399
    p.leaf("River ribbon",(.14,0,0),(.43*math.cos(a),.17+i*.04,-.52+.39*math.sin(a)),
           .081,WILLOW,roll=.46,arch=.12)

p=prop("Minnow",247)
p.cluster("Sunlit scales",(0,0,0),(.094,.119,.302),gold,CLEAN,10,6,.02)
for sign in (-1,1):
    p.cluster("Tail fin",(sign*.044,0,.315),(.058,.032,.103),berry,CLEAN,7,4,.05)
    p.cluster("Pectoral fin",(sign*.101,-.017,.022),(.068,.028,.087),gold,CLEAN,7,4,.08)
    p.cluster("Pupil",(sign*.051,.044,-.196),(.018,.021,.021),mask,CLEAN,6,3,.02)

p=prop("RiverTern",255)
feather=("7a8492","bfced5","ffeed0","fff8ec")
p.cluster("Breast",(0,0,0),(.092,.095,.30),feather,CLEAN,10,6,.01)
p.cluster("Black cap",(0,.054,-.214),(.086,.073,.128),SLATE,CLEAN,10,6,.02)
p.tube("Beak",[(0,.026,-.302),(0,.015,-.467)],[.038,.003],gold,6,CLEAN)
for side in (-1,1):
    p.tube("Forked tail",[(0,0,.166),(side*.055,.008,.31),(side*.12,.017,.52)],
           [.065,.044,.004],feather,6,CLEAN)
    # Closed airfoil sections from shoulder through wrist to the dark tip.
    vertices,uv,faces=[],[],[]
    for j,(x,h,front,back) in enumerate(((.044,.039,-.112,.13),(.23,.099,-.139,.157),
            (.46,.123,-.207,.097),(.64,.075,-.071,.133),(.89,-.013,.18,.192))):
        for k,(dy,z) in enumerate(((0,front),(.024,front*.6+back*.4),(0,back),(-.018,front*.6+back*.4))):
            vertices.append(point((side*x,h+dy,z)))
            uv.append((j*.25,k/3))
            if j<4:
                n=4*j+k
                q=4*j+(k+1)%4
                f=(n,q,q+4,n+4)
                faces.append(f if side>0 else f[::-1])
    p.piece("Gliding wing",vertices,faces,uv,lambda f:feather[2] if f.index<12 else SLATE[1],CLEAN)

# The workshop file spaces the props out for editing. Export recenters each one.
for i, p in enumerate(props):
    for obj in p.pieces:
        obj.location = point(((i%4)*6, 0, (i//4)*6))
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "riverbank.blend"),compress=True)

far_detail = {
    "AlpineFir": .20, "StreamBed": .22, "MoonCaps": .22,
    "OrchardTree": .135, "PickingTree": .135, "BankWillow": .13, "BankThicket": .28, "BankFern": .15,
    "BankBlooms": .18, "BankSlate": .56, "GorgeLedge": .60,
}
for p in props:
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    for obj in p.pieces:
        obj.location = (0,0,0)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = p.pieces[0]
    if len(p.pieces)>1:
        bpy.ops.object.join()
    mesh = bpy.context.view_layer.objects.active
    mesh.name = p.name
    mesh.data.name = p.name
    if p.name in far_detail or p.name in {"rock","CurrentRock","crate","log","OrchardKeeper","MarketPier"}:
        bake([mesh],.72 if "Tree" in p.name or p.name=="BankWillow" else .32,.68,existing=True)
    if p.name=="PickingLimb":
        mesh["branchReach"]=bough_reach
    if p.name in far_detail:
        lod=mesh.copy()
        lod.data=mesh.data.copy()
        lod.name=lod.data.name=p.name+"Far"
        p.collection.objects.link(lod)
        simplify=lod.modifiers.new("Distant silhouette", "DECIMATE")
        simplify.ratio=far_detail[p.name]
        bpy.context.view_layer.objects.active=lod
        bpy.ops.object.modifier_apply(modifier=simplify.name)
        lod.data.validate(clean_customdata=False)

bpy.ops.export_scene.gltf(filepath=str(ART / "riverbank.glb"),export_format="GLB",
    use_active_scene=True,export_animations=False,export_extras=True,export_vertex_color="NAME",
    export_vertex_color_name="Paint",export_image_format="AUTO",export_jpeg_quality=88)
