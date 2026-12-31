"""Blender background build for the whole roster.
Run from project root with Blender --background --factory-startup --python art-source/cat-duel/studio.py
The head plates and paws are orthographic 3D renders in game coordinates (1 unit = 1 cm).
"""
from pathlib import Path
import math
import bpy
from mathutils import Vector
from math import sqrt, pi, sin, cos

out = Path(__file__).resolve().parents[2] / "target" / "cat-studio" / "v2"
out.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes.new("Moon terrace")
bpy.context.window.scene = scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 1
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.view_transform = 'Standard'
scene.render.fps = 30
scene.frame_end = 60
scene.render.resolution_percentage = 100
scene.unit_settings.scale_length = .01
camera = bpy.data.objects.new("Studio lens", bpy.data.cameras.new("Flat projection"))
camera.data.type = 'ORTHO'
camera.data.clip_end = 5000
camera.rotation_euler.x = pi/2
scene.collection.objects.link(camera)
scene.camera = camera

def rgb(h):
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)) + (1,)

def mat(name, base, shade=None, shine=None, shell=False):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgb(base)
    m.use_nodes = True
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    nodes.clear()
    outp = nodes.new('ShaderNodeOutputMaterial')
    geo = nodes.new('ShaderNodeNewGeometry')
    paint = nodes.new('ShaderNodeEmission')
    paint.inputs[0].default_value = rgb(base)
    if shell:
        mix = nodes.new('ShaderNodeMixShader')
        link(geo.outputs['Backfacing'], mix.inputs[0])
        link(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
        link(paint.outputs[0],mix.inputs[2])
        link(mix.outputs[0],outp.inputs[0])
    else:
        if shade:
            dot = nodes.new('ShaderNodeVectorMath')
            dot.operation = 'DOT_PRODUCT'
            dot.inputs[1].default_value = (-.42,-.52,.74)
            link(geo.outputs['Normal'],dot.inputs[0])
            ramp = nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.interpolation = 'LINEAR'
            lo,hi = ramp.color_ramp.elements
            lo.color,hi.color = rgb(shade),rgb(shine or base)
            for pos,c in [(.078,shade),(.105,base),(.73,base),(.76,shine or base)]:
                ramp.color_ramp.elements.new(pos).color = rgb(c)
            link(dot.outputs['Value'],ramp.inputs[0])
            link(ramp.outputs[0],paint.inputs[0])
        link(paint.outputs[0],outp.inputs[0])
    return m

shell = mat('Hull','261428',shell=True)
ink = mat('Lash','261428')
black = mat('Charcoal','382939','22182b','54425b')
stripe = mat('Chestnut','68282a','3d1926','923938')
white = mat('Cream','fff6db','db9671','fffef5')
milk = mat('Milk','fff9e9','e5ab98','ffffff')
fur = mat('Mandarin','ff9632','cf4b26','ffcf60')
peach = mat('Apricot','ffb04f','de6333','ffda83')
flash = mat('Catchlight','fffdf9')
cherry = mat('Sakura','fa477e','b71959','ff9cb2')
pink = mat('Ear','ff9390','c74a56','ffbeb1')
gold = mat('Gold','ffba29','c45c18','fff899')
leaf = mat('Emerald','53d49b','17607d','cefd7a')
lime = mat('Lime','97e84b','3f873f','ffffa1')
toffee = mat('Cocoa','8e4932','522435','ce7d41')
rose = mat('Coral','f6848c')
jade = mat('Eyelight','edffab')
iris_dark = mat('Iris rim','245043')

def setobj(name, data, parent, at):
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    if parent: ob.parent=parent
    ob.location=at
    return ob

def pivot(name,parent=None,at=(0,0,0)):
    ob=setobj(name,None,parent,at)
    ob.empty_display_type='PLAIN_AXES'
    ob.empty_display_size=9
    return ob

def model(parent,name,at,vertices,faces,material,edge=0,angle=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.materials.append(material)
    for p in data.polygons: p.use_smooth=True
    data.update()
    ob=setobj(name,data,parent,at)
    ob.rotation_euler.y=angle
    if edge:
        mesh=data.copy()
        points=[v.co + v.normal*edge for v in data.vertices]
        for v,pos in zip(mesh.vertices,points): v.co=pos
        mesh.materials[0]=shell
        mesh.update()
        setobj(name+'.ink',mesh,ob,(0,0,0))
    return ob

def ball(parent,name,at,radius,material,edge=0,angle=0,fine=20):
    vs=[];fs=[]
    for j in range(fine//2+1):
        b=pi*(j/fine*2-.5)
        for i in range(fine):
            a=i*2*pi/fine
            vs.append((cos(a)*cos(b)*radius[0],sin(a)*cos(b)*radius[1],sin(b)*radius[2]))
            if j:
                k=(j-1)*fine+i
                l=(j-1)*fine+(i+1)%fine
                fs.append((k,l,l+fine,k+fine))
    return model(parent,name,at,vs,fs,material,edge,angle)

def taper(parent,name,sections,material,edge=0,seg=24):
    vs=[];fs=[]
    for j,(x,y,z,rx,ry) in enumerate(sections):
        for i in range(seg):
            a=i*2*pi/seg
            vs.append((x+rx*cos(a),y+ry*sin(a),z))
            if j:
                k=(j-1)*seg+i
                l=(j-1)*seg+(i+1)%seg
                fs.append((k,l,l+seg,k+seg))
    fs.append(tuple(reversed(range(seg))))
    fs.append(tuple(range(len(vs)-seg,len(vs))))
    return model(parent,name,(0,0,0),vs,fs,material,edge)

def line(parent,name,points,width,material,radii=None):
    data=bpy.data.curves.new(name,'CURVE')
    data.dimensions='3D'
    data.bevel_depth=width
    data.bevel_resolution=3
    data.resolution_u=8
    data.use_fill_caps=True
    data.materials.append(material)
    spline=data.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for i,(p,co) in enumerate(zip(spline.bezier_points,points)):
        p.co=co
        p.handle_left_type=p.handle_right_type='AUTO'
        if radii: p.radius=radii[i]
    return setobj(name,data,parent,(0,0,0))

def mesh_patch(parent,name,points,material,surface):
    # Project a hand shaped marking onto a curved facial surface.
    center=tuple(sum(p[j] for p in points)/len(points) for j in (0,1))
    vs=[];fs=[]
    for i,p in enumerate(points):
        q=points[(i+1)%len(points)]
        for j in range(7):
            u=j/7
            vs.append((p[0]*(1-u)+q[0]*u,p[1]*(1-u)+q[1]*u))
    n=len(vs)
    loop=vs
    vs=[]
    for r in range(6):
        u=r/5
        for i,(x,z) in enumerate(loop):
            vs.append(surface(center[0]*(1-u)+x*u, center[1]*(1-u)+z*u))
            if r:
                k=(r-1)*n+i
                l=(r-1)*n+(i+1)%n
                fs.append((k,k+n,l+n,l))
    return model(parent,name,(0,0,0),vs,fs,material)

import json
sheet=json.loads((out.parent/'models.json').read_text(encoding='utf8'))
coats={}
for kind,info in sheet.items():
    d={k:v[1:] for k,v in info['coat'].items() if v.startswith('#')}
    coats[kind]={
        'fur':mat(kind+' coat',d['fur'],d['shade'],d['top']),
        'mask':mat(kind+' marking',d['mask'],d['foot'],d['dark']),
        'foot':mat(kind+' boot',d['dark'],d['foot'],d['far']),
        'eye':mat(kind+' gem',d['iris'],d['iris'],d['gleam']),
        'light':mat(kind+' light',d['gleam']),
        'ribbon':mat(kind+' sash',d['ribbon'],d['fold'],d['trim']),
        'fold':mat(kind+' fold',d['fold']),
        'trim':mat(kind+' trim',d['trim']),
    }

def accessory(kind,skull,front):
    palette=coats[kind]
    accent=palette['ribbon']
    trim=palette['trim']
    def patch(name,coords,m):
        mesh_patch(skull,name,coords,m,lambda x,z: front(x,z,2))
    def hoop(x,y,z,rx,rz,metal):
        line(skull,'Earring',[(x+rx*cos(j*pi/7),y,z+rz*sin(j*pi/7)) for j in range(15)],2.6,metal)
    if kind in ('cream','bamboo','shadow','volt'):
        patch('Mask',[(-62,5),(-45,24),(-24,22),(0,10),(26,23),(43,22),(60,1),
                      (41,-29),(10,-25),(0,-18),(-10,-25),(-39,-27)],palette['mask'] if kind!='shadow' else ink)
    if kind=='cream':
        for j in range(3):
            x=-60+j*9
            patch('Siamese points',[(x,11+j*4),(x+5,25+j*5),(x+12,4+j*3)],palette['mask'])
        hoop(-52,-20,32,5,7,gold)
        ball(skull,'Charm',(-52,-20,22),(5,4,6),accent,1)
    elif kind=='shadow':
        patch('Lightning flash',[(-19,50),(14,33),(-1,34),(13,19),(-18,35),(-4,36)],white)
        for j in range(2):
            patch('Temple stripe',[(-60,7-j*12),(-39,1-j*9),(-58,-3-j*12)],black)
        for j in range(2): hoop(-54,-17,44+j*10,5,5,accent)
    elif kind=='tux':
        patch('Tuxedo blaze',[(0,22),(9,-1),(36,-29),(14,-43),(-13,-43),(-39,-26),(-8,-2)],milk)
        hat=pivot('Top hat',skull,(-8,-13,43))
        hat.rotation_euler.y=-.22
        taper(hat,'Silk crown',[(0,0,0,27,25),(0,0,45,33,28)],black,2.1)
        ball(hat,'Brim',(0,0,1),(50,40,4.5),ink,1.9)
        taper(hat,'Grosgrain',[(0,0,5,29,27),(0,0,18,31,28)],accent,1)
        ball(hat,'Hat pin',(-14,-25,11),(5,4,6),gold,1)
        line(hat,'Feather',[(-17,-24,10),(-34,-23,20),(-51,-23,43)],5,trim,[.3,1.24,.04])
    elif kind=='bamboo':
        cap=pivot('Bamboo hat',skull,(0,-3,29))
        cap.rotation_euler.y=.08
        taper(cap,'Straw',[(0,0,0,88,78),(0,0,50,8,7)],peach,2.4)
        for j in range(16):
            a=2*pi*j/16
            line(cap,'Reed',[(cos(a)*89,sin(a)*79,0),(cos(a)*9,sin(a)*8,50)],1.1,toffee)
        ball(cap,'Woven edge',(0,0,0),(90,80,3),gold,1.7)
        for j in (0,1):
            ball(cap,'Leaf',(-52+j*11,-59,13),(8,4,16),accent,1.2,-.78+j*1.14)
    elif kind=='tank':
        for i in (-1,0,1):
            x=i*16
            patch('Blue tabby',[(x-9,44),(x,51),(x+10,45),(x,23+abs(i)*8)],palette['foot'])
        for sign in (-1,1):
            patch('Brow ridge',[(sign*x,z) for x,z in [(7,16),(34,29),(44,21),(20,12)]],black)
        hoop(-52,-25,25,6,8,gold)
    elif kind=='sand':
        line(skull,'Gold diadem',[front(x,27-.002*x*x,2) for x in range(-54,55,9)],4.5,gold)
        hoop(-57,-20,3,9,13,gold)
        for j in range(5):
            ball(skull,'Spot',front(-46+j%3*6,-6-j*4,2),(2.5,2.8,2.8),toffee)
        taper(skull,'Turquoise',[(0,-55,15,1,1),(0,-53,26,11,7),(0,-51,39,1,1)],accent,1.8,6)
    elif kind=='box':
        line(skull,'Headband',[front(x,29-.002*x*x,3) for x in range(-54,55,9)],6.4,accent)
        ball(skull,'Championship badge',(0,-53,29),(11,5,11),gold,1.2)
        ball(skull,'Ruby',(0,-59,29),(6,3,6),accent)
        band=ball(skull,'Bandage',front(-42,-19,2),(12,4,4.8),white,1.2,.35)
        band.rotation_euler.z=-.58
        for i in [-1,1]: ball(skull,'Stitch',front(-42+5*i,-20-i,7),(1,1,1),toffee)
    elif kind=='volt':
        crown=pivot('Thunder crest',skull,(0,-29,36))
        for j in (-1,0,1):
            x=21*j
            taper(crown,'Spark',[(x,0,0,19,10),(x+j*4,-1,19,15,8),(x+15*j,0,53-abs(j)*11,1,1)],accent,1.8,8)
            taper(crown,'Charge',[(x,-11,8,10,2),(x+9*j,-9,36-abs(j)*11,1,1)],trim,0,6)
        patch('Flash',[(-55,9),(-31,-3),(-48,-1),(-32,-17),(-58,-4),(-46,-5)],trim)
    elif kind=='snow':
        for j in range(4):
            ball(skull,'Side fluff',(-54+4*j,-17,-5-9*j),(21-j*2,19-j,12),milk,1.5,-.24+j*.22)
        for j in range(3):
            ball(skull,'Forelock',(-30+j*14,-24,43+j*3),(13,18,24),milk,1.45,1.05)
        taper(skull,'Ice crystal',[(-36,-45,12,1,1),(-37,-45,25,13,7),(-34,-44,43,1,1)],accent,1.8,6)
        ball(skull,'Ice glint',(-39,-51,28),(3,2,4),flash)

def kitty(kind,root):
    tabby=kind=='tiger'
    kitten=kind=='baby'
    base=fur if tabby else milk if kitten else white if kind=='calico' else coats[kind]['fur']
    radius={
        'tiger':(70,55,57), 'baby':(66,55,60), 'snow':(69,55,58),
        'shadow':(61,50,51), 'tank':(73,56,53), 'calico':(65,52,55),
        'tux':(60,50,55), 'sand':(60,50,52), 'box':(69,55,58),
        'bamboo':(66,52,54), 'volt':(62,51,54)
    }.get(kind,(65,52,56))
    a,b,c=radius
    skull=pivot(kind+' / skull',root)
    skull.rotation_euler.z=.51 if tabby else .43
    ball(skull,'Cranium',(0,0,0),radius,base,2.7,fine=64)
    def front(x,z,d=.7):
        return (x,-b*sqrt(max(.01,1-(x/a)**2-(z/c)**2))-d,z)
    # Tapered cheek locks grow out of the jaw and break the circular silhouette.
    locks={'tiger':(3,19),'shadow':(2,16),'snow':(3,23),'volt':(3,19),
           'cream':(2,9),'bamboo':(2,13),'tux':(1,9),'sand':(2,12),'calico':(1,7)}
    count,span=locks.get(kind,(0,0))
    for sign in (-1,1):
        for i in range(count):
            drop=13+i*11
            x=a-14-i*4
            tint=milk if kind=='snow' else base
            taper(skull,'Cheek locks',[(sign*(x+span+12),-14,-drop-9,.6,.7),
                (sign*(x+10),-15,-drop-3,14,10),(sign*x,-15,-drop+5,17,15),
                (sign*(x-6),-11,-drop+20,5,7)],tint,1.4)
        if kind=='tank':
            ball(skull,'Jowl',(sign*44,-19,-19),(27,23,21),base,1.3)
        if kind in ('cream','baby','shadow','sand','calico','tiger'):
            tint=peach if kitten else base
            for i in range(2):
                x=sign*(12+i*10)
                taper(skull,'Crown lock',[(x,2,c-11,14,13),(x-4,1,c-1,11,9),
                    (x-15-i*2,3,c+7-i*3,.5,.6)],tint,1.05)
    if tabby or kitten:
        for i in [-1,0,1]:
            x=i*15
            mesh_patch(skull,'Brow stripe',[(x-8,49-abs(i)*4),(x,54-abs(i)*3),(x+7,49-abs(i)*4),
                (x*.84,28+abs(i)*4)],stripe if tabby else peach,front)
        if tabby:
            for sign in [-1,1]:
                for i in range(2):
                    mesh_patch(skull,'Cheek stripe',[(sign*(64-i*4),4-i*14),(sign*43,-9-i*9),
                        (sign*(63-i*5),-7-i*13)],stripe,front)
    elif kind=='calico':
        for sign,color in [(-1,black),(1,fur)]:
            mesh_patch(skull,'Face patch',[(sign*x,z) for x,z in [(3,51),(23,50),(44,39),(58,21),(62,-5),
                (45,-22),(21,-20),(6,-6),(13,15)]],color,front)
    ears=[]
    for sign in [-1,1]:
        ear=pivot('Ear hinge',skull,(sign*37,0,30))
        ears.append(ear)
        color=stripe if tabby else peach if kitten else black if sign<0 else fur
        if kind not in ('calico','baby','tiger'): color=coats[kind]['foot']
        if kind in ('shadow','sand'): ear.scale.z=1.35
        if kind=='tank': ear.scale.z=.47
        if kind=='box': ear.scale.z=.79
        if kind=='baby': ear.scale=(.87,.9,.78)
        if kind=='sand': ear.scale.x=.83
        if kind=='snow': ear.scale.x=1.1
        sections=[(0,0,-8,26,21),(2*sign,0,3,25,18),(7*sign,0,21,19,13)]
        if tabby and sign<0: sections.extend([(-9,0,26,17,11),(-4,0,29,10,10),(-11,0,32,14,9)])
        sections.extend([(sign*15,1,41,9,7),(sign*19,1,48,4,4),(sign*19,1,50,1,1)])
        taper(ear,'Outer ear',sections,color,2.2)
        taper(ear,'Ear rose',[(0,-16,1,17,4),(sign*8,-13,14,12,4),(sign*16,-6,39,1,1)],pink)
        for j in [-1,1]:
            taper(ear,'Ear fluff',[(j*5,-19,1,7,3),(sign*3+j*9,-17,14-j*3,1,1)],white)
        if kind in ('sand','shadow','snow'):
            line(ear,'Lynx tip',[(sign*15,0,40),(sign*19,2,49),(sign*26,3,59)],2.7,color,[1,.77,.06])
    if tabby:
        line(skull,'Scar edge',[front(-37,37,3),front(-30,15,4),front(-33,9,4),front(-20,-25,4)],4.4,stripe,[.18,1,.76,.1])
        line(skull,'Scar',[front(-37,37,5),front(-30,15,6),front(-33,9,6),front(-20,-25,6)],2.4,pink,[.1,1,.7,.09])
    if kitten:
        bow=pivot('Silk bow',skull,(-45,-25,41))
        bow.rotation_euler.y=.26
        for s in [-1,1]:
            ball(bow,'Ribbon',(s*14,0,0),(15,10,17),cherry,1.8,-s*.45)
            ball(bow,'Bow fold',(s*11,-9,0),(8,3,4),pink,0,-s*.12)
        ball(bow,'Button',(0,-10,0),(9,7,9),gold,1.6)
        ball(bow,'Twinkle',(-2,-17,3),(2,1,2),flash)
    if kind=='calico':
        flower=pivot('Cherry blossom',skull,(-45,-34,36))
        for i in range(5):
            angle=i*pi*.4+.3
            ball(flower,'Petal',(sin(angle)*14,0,cos(angle)*14),(10,8,13),cherry,1.7,angle)
        ball(flower,'Stamen',(0,-8,0),(9,7,9),gold,1.3)
        ball(flower,'Dewdrop',(-3,-14,3),(2,2,2),flash)
    accessory(kind,skull,front)
    eyes=[]
    for sign in [-1,1]:
        eye=pivot('Eye',skull,front((26 if sign>0 else 28)*sign,2,-.8))
        eye.rotation_euler.z=sign*.31
        if not (tabby and sign<0):
            eyes.append(eye)
            iris=leaf if kitten else lime if kind in ('tiger','calico') else coats[kind]['eye']
            scale=1.03 if kitten else .96
            eye.scale=(scale,.73,scale)
            ball(eye,'Liner',(0,0,0),(20,8,21),ink)
            ball(eye,'Sclera',(0,-1,0),(18.3,8,19),white)
            ball(eye,'Iris rim',(2,-5,-1),(15.7,6,18),ink)
            ball(eye,'Iris',(2,-6,-1),(14.4,5.6,16.8),iris)
            ball(eye,'Iris light',(3,-9,-8),(11.5,2.6,8),coats[kind]['light'])
            ball(eye,'Pupil',(4,-11,1),(10 if kitten else 6.4,4,14 if kitten else 12),ink)
            ball(eye,'Key light',(-2,-15,6),(4.4,1.4,4.4),flash)
            line(eye,'Iris crescent',[(11,-13,-6),(9,-14,-10),(3,-14,-14)],1.15,flash,[.1,1,.18])
            ball(eye,'Spark',(8,-15,-4),(1.9,1,1.9),flash)
            if kind not in ('baby','snow','box'):
                for part in eye.children:
                    if part.type!='MESH': continue
                    for vert in part.data.vertices:
                        z=(6.5 if part.name.startswith('Liner') else 4.9)+sign*.49*(vert.co.x+part.location.x)
                        vert.co.z=min(vert.co.z,z-part.location.z)
                    part.data.update()
                line(eye,'Eyeline',[(sign*-22,-11,-3.5),(sign*3,-14,8),(sign*23,-9,19)],3.5,ink,[.35,1,.15])
                ball(eye,'Glint',(-1,-15,2),(2.7,1,2.7),flash)
        else:
            line(eye,'Old wound',[(-20,-10,13),(-2,-10,1),(17,-10,-3)],3.7,ink,[.2,1,.35])
        if kitten: ball(skull,'Blush',front(sign*41,-18,1),(9,4,4.5),rose)
    if tabby:
        hoop=[(-57+7*cos(i*pi/6),-10,40+10*sin(i*pi/6)) for i in range(13)]
        line(skull,'Piercing',hoop,2.9,gold)
        ball(skull,'Stud',(-62,-12,39),(3,3,3),flash)
    for sign in [-1,1]:
        ball(skull,'Whisker pad',(sign*11,-b+4,-21),(20,13.5,13),milk,0,-sign*.11)
        for u,z in [(17,-17),(22,-20),(15,-21)]:
            ball(skull,'Freckle',(sign*u,-b-9,z),(1.15,1.3,1.15),toffee)
        for j in [0,1,2]:
            line(skull,'Whisker',[(sign*23,-58,-18-j*4),(sign*41,-54,-16-j*6),(sign*(76-j*4),-43,-10-j*13)],1.05,ink,[.8,1,.15])
    mouth=pivot('Smile',skull,(0,-b-11,-22))
    for sign in [-1,1]:
        line(mouth,'Lip',[(0,0,2),(sign*7,0,-3),(sign*16,1,-2)],1.55,ink,[1,1,.24])
    taper(skull,'Nose',[(0,-b-9,-20,1,1),(0,-b-9,-14,7,4),(0,-b-8,-11,7,4),(0,-b-7,-10,4,2)],pink,1.1)
    ball(skull,'Nose shine',(-1,-b-13,-13),(2.2,.6,1),flash)
    return skull,eyes,mouth,ears

def paw(kind,parent,at):
    color=white if kind=='baby' else stripe if kind=='tiger' else black
    if kind not in ('tiger','calico','baby'): color=coats[kind]['foot']
    ob=pivot('Paw',parent,at)
    ball(ob,'Wrist',(0,0,4),(18,15,13),color,1.7)
    for i in [-1,0,1]:
        ball(ob,'Toe',(i*10+4,-6-i,0),(9,11,10+2*(i==0)),color,1.05)
        ball(ob,'Pad',(i*10+4,-7-i,-8),(5,6,2),pink)
    ball(ob,'Bean',(0,3,-7),(10,7,3),pink)
    return ob
def lens(width,height,scale,x,z):
    scene.render.resolution_x=width
    scene.render.resolution_y=height
    camera.data.ortho_scale=scale
    camera.location=(x,-1300,z)

def render(name):
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True,scene=scene.name)

def show(root,visible):
    for obj in [root]+list(root.children_recursive): obj.hide_render=not visible

def expression(skull,eyes,mouth,ears,number):
    # Rest, contact, hurt, win, blink, gather, extension, high guard.
    for eye in eyes:
        show(eye,number not in (2,3,4))
        eye.scale.z=eye.scale.x*[1,.95,1,1,1,.69,.88,.57][number]
        eye.rotation_euler.y=(1 if eye.location.x<0 else -1)*[0,.07,0,0,0,.15,.08,.16][number]
    show(mouth,number in (0,4,5,7))
    for ob in skull.children:
        if ob.name.startswith('Closed'):
            show(ob,number in (2,3,4))
            ob.scale.z=-1 if number==2 else 1
        if ob.name.startswith('Shout'):
            show(ob,number in (1,2,3,6))
            ob.scale.z=1.22 if number==6 else .8 if number==2 else 1
    for i,ear in enumerate(ears):
        ear.rotation_euler.y=(-1 if i==0 else 1)*[0,.32,.67,-.05,.07,.41,.58,.72][number]
    skull.rotation_euler.z=[.45,.57,.32,.40,.45,.28,.71,.51][number]

def figure(kind,x):
    root=pivot(kind,None,(x,0,0))
    skull,eyes,mouth,ears=kitty(kind,root)
    for eye in eyes:
        line(skull,'Closed',[(eye.location.x+i*16,eye.location.y-11,3-i*i*6) for i in [-1,0,1]],2.7,ink,[.3,1,.3])
    jaw=pivot('Shout',skull,(0,mouth.location.y-1,-28))
    ball(jaw,'Mouth',(0,0,0),(14,4,10),ink,1.3)
    ball(jaw,'Tongue',(0,-3,-5),(8,2,4),cherry)
    for i in [-1,1]:
        taper(jaw,'Fang',[(i*7,-4,-1,1,1),(i*9,-4,6,3,2)],milk)
    body=pivot('Spine',root)
    tabby=kind=='tiger'
    baby=kind=='baby'
    data=sheet[kind]
    skin=coats[kind]['fur']
    shoulder,hip,head,feet=data['shoulder'],data['hip'],data['head'],data['feet']
    skull.location=(head[0],-10,head[1])
    skull.scale=(data['skull'],)*3
    neck=Vector((shoulder[0],0,shoulder[1]))
    joint=Vector((hip[0],0,hip[1]))
    path=neck-joint
    b={'tank':62,'tiger':57,'snow':60,'baby':49,'sand':36,'shadow':32,'bamboo':39}.get(kind,44)
    torso=ball(body,'Ribcage',(neck+joint)*.5,(path.length*.52+b*.88,b,b),skin,2.4,-math.atan2(path.z,path.x))
    bib=skin if kind in ('shadow','tank','volt','box') else milk
    ball(body,'Bib',neck+Vector((9,-6,-6)),(b,b,b*.94),bib,1.9)
    if tabby:
        for j in range(3):
            ball(torso,'Flank stripe',(-42+j*32,-26,26),(9,18,29),stripe,0,.21)
    elif kind in ('baby','calico'):
        ball(torso,'Saddle',(-26,-17,16),(34,24,29),peach if baby else black)
    elif kind=='sand':
        for i in range(8):
            ball(torso,'Leopard spot',(-35+i%4*16,-32,6+i//4*13),(4,5,3),toffee)
    collar=black if tabby else coats[kind]['ribbon']
    ball(body,'Collar',neck+Vector((0,-7,5)),(b+5,b+9,14),collar,1.9,.35)
    if kind in ('cream','shadow','box','volt'):
        for j in (0,1):
            ribbon=[(-16,-b-4,9),(-46,-b,25),(-98,-b+9,18+j*18),(-133,-b+12,35+j*17)]
            line(body,'Flying silk',[neck+Vector(v) for v in ribbon],9,coats[kind]['fold' if j else 'ribbon'],[.83,.92,1,.04])
    elif kind in ('baby','tux'):
        for j in (-1,1):
            ball(body,'Tie',neck+Vector((16+j*15,-b-8,-13)),(18,9,15),collar,1.7,.3*j)
        ball(body,'Knot',neck+Vector((16,-b-16,-13)),(10,8,9),collar,1.4)
    else:
        ball(body,'Bell',neck+Vector((18,-b-6,-17)),(12,11,13),gold,1.3)
        ball(body,'Clapper',neck+Vector((20,-b-15,-21)),(4,3,4),ink)
    tail=pivot('Tail',body,joint)
    pts={
        'cream':[(-10,0),(-80,16),(-114,51),(-98,87)],
        'shadow':[(-15,0),(-66,-7),(-99,17),(-91,53)],
        'tiger':[(-8,0),(-62,15),(-84,58),(-48,74),(-39,54)],
        'baby':[(-20,0),(-75,7),(-94,53),(-66,73),(-52,54)],
        'snow':[(-10,0),(-74,16),(-113,63),(-122,126)],
        'tank':[(-10,0),(-61,7),(-73,42),(-46,53)],
        'calico':[(-13,0),(-56,6),(-65,40),(-39,45),(-31,28)],
        'tux':[(-12,0),(-76,20),(-114,80),(-102,140)],
        'sand':[(-18,5),(-108,16),(-118,76),(-69,91)],
        'bamboo':[(-18,8),(-96,33),(-100,81),(-37,146)],
        'box':[(-8,0),(-75,14),(-119,52),(-115,98)],
        'volt':[(-8,0),(-75,0),(-42,47),(-92,45),(-75,104)]
    }[kind]
    radius={'sand':10,'snow':27,'bamboo':12,'tank':20}.get(kind,15)
    line(tail,'Tail rim',[(x,0,z) for x,z in pts],radius+2.2,ink)
    line(tail,'Tail colour',[(x,-4,z) for x,z in pts],radius,skin)
    tip=milk if kind in ('tux','snow','calico','baby') else stripe if tabby else coats[kind]['foot']
    ball(tail,'Tail tip',(pts[-1][0],-3,pts[-1][1]),(radius+1,)*3,tip,1.8)
    paws=[]
    for j,(px,pz) in enumerate(feet):
        far=j<2
        rear=j%2==0
        limb=joint if rear else neck
        a=limb+Vector((9 if far else -7,b*.82 if far else -b*.82,0))
        w=Vector((px,42 if far else -42,pz))
        knee=(a+w)*.5+Vector((22 if rear else -19,0,4))
        leg=pivot('Haunch' if rear else 'Shoulder',body,a)
        bulk={'tank':1.24,'tiger':1.26,'sand':.85,'baby':1.08,'snow':1.14}.get(kind,1)
        for part,u,v,size in [('Upper',a,knee,31 if rear else 25),('Lower',knee,w,20 if rear else 18)]:
            d=v-u
            r=size*bulk
            bone=pivot(part,leg,u-a)
            bone.rotation_euler=d.to_track_quat('Z','Y').to_euler()
            # Taper the haunch and forearm into the next joint, with overlap at the elbow.
            taper(bone,part+' muscle',[(0,0,h,r*k,r*k*.92) for h,k in
                [(-r*.75,.19),(-r*.48,.76),(0,.98),(.28*d.length,1),
                 (.81*d.length,.78),(d.length,.72),(d.length+r*.5,.25)]],skin,1.65)
            if part=='Lower' and rear==(kind=='sand') and kind not in ('calico','baby','snow'):
                cuff=black if kind in ('tank','tiger') else collar
                for t,material in [(0,cuff),(.17,gold if tabby else coats[kind]['trim'])]:
                    z=d.length*(.46+t)
                    taper(bone,'Cuff',[(0,0,z-3,r,r),(0,0,z+3,r*.95,r*.95)],material,.9)
            if part=='Upper' and kind in ('shadow','tiger','volt','tank'):
                for i in [0,1]:
                    ball(bone,'Coat stripe',(-r*.65,0,d.length*(.28+i*.28)),(r*.48,r*.72,3.5),
                        stripe if tabby else coats[kind]['foot'],0,-.29)
        p=paw(kind,leg,w-a)
        paws.append(p)
        if tabby: p.scale=(1.31,)*3
        if not rear and kind=='box':
            ball(p,'Glove',(4,-3,4),(30,28,31),collar,2.6)
            ball(p,'Thumb',(-10,-24,1),(15,15,17),collar,2)
    return root,body,skull,eyes,mouth,ears,paws

figures=[]
for i,k in enumerate(sheet):
    fighter=figure(k,(i%4-1.5)*375)
    fighter[0].location.z=(2-i//4)*362
    figures.append(fighter)
for root,body,skull,eyes,mouth,ears,paws in figures:
    expression(skull,eyes,mouth,ears,0)
    pos=skull.location.copy()
    for i in range(5):
        t=i*math.pi/2
        skull.location.z=pos.z+sin(t)*4
        skull.rotation_euler.y=sin(t)*.052
        skull.keyframe_insert(data_path='rotation_euler',frame=i*15+1)
        skull.keyframe_insert(data_path='location',frame=i*15+1)
        for obj in body.children:
            if obj.name.startswith('Tail'):
                obj.rotation_euler.y=.32*sin(t)
                obj.keyframe_insert(data_path='rotation_euler',frame=i*15+1)
scene.frame_set(1)
lens(2400,1740,1580,-19,508)
for obj in scene.objects:
    if obj.hide_render or '.ink' in obj.name: obj.hide_set(True)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.clip_end=8000
        view.shading.color_type='MATERIAL'
        view.overlay.show_overlays=False
        view.region_3d.view_distance=1100
        view.region_3d.view_location=(0,0,508)
        view.region_3d.view_rotation=(.7071068,.7071068,0,0)
        view.region_3d.view_perspective='ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fighters.blend'),copy=True)
for obj in scene.objects: obj.hide_set(False)
render('figures')
for root,*_ in figures: show(root,False)
for root,body,skull,eyes,mouth,ears,paws in figures:
    show(skull,True)
    skull.animation_data_clear()
    for j in range(8):
        expression(skull,eyes,mouth,ears,j)
        lens(360,360,222*skull.scale.x,root.location.x+skull.location.x,root.location.z+skull.location.z+12*skull.scale.x)
        render(root.name+str(j))
    show(skull,False)
    p=paws[2]
    show(p,True)
    center=p.matrix_world.translation
    lens(144,144,64*p.scale.x,center.x,center.z)
    render(root.name+'-paw')
    p.rotation_euler.x=-1.48
    render(root.name+'-beans')
    show(p,False)
