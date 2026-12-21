"""Author the three ruins as a small pivoted, vertex-painted Blender library.
Run in a fresh background process. Blender Z maps to game Y, -Y faces the camera.
"""
import bpy, bmesh, math, random
from math import sin,cos,pi,tau
from mathutils import Vector,Euler
from pathlib import Path
rng=random.Random(73021)
out=Path(__file__).resolve().parents[2]/'games/honk-trail/art/grotto.glb'
scene=bpy.data.scenes.new("Cavern workshop")
bpy.context.window.scene=scene
clay=bpy.data.materials.new("Pigment")
clay.diffuse_color=(1,1,1,1)
clay.roughness=.86
oak=0x98532b; honey=0xd48842; iron=0x385256; brass=0xeaa341; cream=0xffdb88
cedar=0x542f28; aqua=0x39b9ac; red=0xae4625; leaf=0x599840
slate=0x567480; stone=0xa1a28a
vs=[];fs=[];cs=[]
def solid(rings,tint,at=(0,0,0),rot=(0,0,0),caps=True):
    start=len(vs);size=len(rings[0]);mat=Euler(rot).to_matrix()
    for row in rings:
        for p in row:vs.append(mat@Vector(p)+Vector(at))
    def face(ids):
        fs.append([start+k for k in ids]);cs.append(tint)
    for n in range(len(rings)-1):
        for j in range(size):
            a=n*size+j;b=n*size+(j+1)%size
            face((a,b,b+size,a+size))
    if caps:
        face(reversed(range(size)));face(range(size*(len(rings)-1),size*len(rings)))
def lathe(at,profile,col,n=16,rot=(0,0,0)):
    solid([[(r*sin(tau*j/n),-r*cos(tau*j/n),z) for j in range(n)] for z,r in profile],col,at,rot)
def block(at,dims,col,rot=(0,0,0),bevel=.04):
    a,b,h=(t*.5 for t in dims);r=min(a*.5,b*.5,h*.7,bevel)
    def section(x,y,z):
        return [(x-r,y,z),(-x+r,y,z),(-x,y-r,z),(-x,-y+r,z),(-x+r,-y,z),(x-r,-y,z),(x,-y+r,z),(x,y-r,z)]
    solid([section(a-r*.53,b-r*.53,-h),section(a,b,-h+r),section(a,b,h-r),section(a-r*.53,b-r*.53,h)],col,at,rot)
def rod(a,b,r,col,n=8,r2=None):
    v=Vector(b)-Vector(a)
    lathe(a,[(0,r),(v.length,r2 or r)],col,n,v.to_track_quat('Z','Y').to_euler())
def bolt(x,z,y,c=cream,r=.045):
    lathe((x,y,z),[(0,r),(.035,r),(.046,r*.65)],c,8,(pi/2,0,0))
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh);bm.free()
    layer=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    for face,c in zip(mesh.polygons,cs):
        shade=(.86+.14*face.normal.z)*rng.uniform(.964,1.03)
        for j in face.loop_indices:
            v=mesh.vertices[mesh.loops[j].vertex_index].co
            k=shade*(.95+.05*sin(v.x*7+v.z*5))
            layer.data[j].color_srgb=tuple(min(1,((c>>i)&255)/255*k) for i in (16,8,0))+(1,)
    mesh.materials.append(clay)
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
    vs.clear();fs.clear();cs.clear()
# Water wheel on its axle. Separate boards and two riveted rims.
for i in range(16):
    a=i*pi/8
    def spoke(r,y):return (r*sin(a),y,r*cos(a))
    block(spoke(1.87,0),(.31,.94,.13),[oak,honey][i%2],(0,a+.16,0))
    for y in (-.38,.38):
        block(spoke(1.62,y),(.699,.15,.19),oak,(0,a,0))
        if y<0:bolt(1.63*sin(a),1.63*cos(a),-.46)
        if i%2==0:rod(spoke(.13,y),spoke(1.84,y),.11,honey,6,.078)
for r,y,d,c in [(.41,-.57,1.15,iron),(.31,-.62,.11,brass),(.19,-.75,1.48,cedar)]:
    rod((0,y,0),(0,y+d,0),r,c,16)
finish('PaddleWheel')
# Curved clinker planks, caulk lines, seating and reinforced lifting post.
for j in range(5):
    z=-.24+.139*j;d=.43+.081*j
    rows=[]
    for k in range(11):
        x=(k-5)/5;w=d*(1-.84*x*x);h=z+x*x*.22
        rows.append([(x*(1.73+j*.074),v,t) for v,t in [(-w,h),(w,h),(w+.042,h+.11),(-w-.042,h+.11)]])
    solid(rows,[cedar,oak,honey,oak,brass][j])
for x in [-1.17,-.73,0,.73,1.17]:
    block((x,0,.49),(.24,1.33-.33*abs(x),.1),honey)
    for d in [-1,1]:bolt(x,.347,d*(.755-.156*x*x),iron)
block((0,0,.86),(.26,.34,1.16),cedar)
block((0,0,1.44),(.72,.5,.18),brass)
for x in [-.71,.71]:rod((x,0,.5),(0,0,1.27),.074,honey)
finish('Barge')
# Keystone arch in separately dressed voussoirs.
for i in range(13):
    a=i*pi/13+.006;b=(i+1)*pi/13-.006
    rows=[]
    for t in (a,b):
        rows.append([(r*cos(t),y,r*sin(t)) for y,r in [(-.39,1.7),(.39,1.7),(.39,2.38),(-.39,2.38)]])
    solid(rows,[slate,0x7e9288,0x8a9387][i%3])
for d in (-1,1):
    for i in range(5):block((2*d,0,-.296-i*.6),(.73,.89,.594),slate if i%2 else stone)
    for z in [-2.89,0]:
        block((2*d,0,z),(.93,1.03,.24),iron)
        block((2*d,0,z+.12),(.94,1.05,.063),brass)
block((0,-.16,2.03),(.73,1.03,.73),iron,(0,pi/4,0))
block((0,-.71,2.03),(.42,.12,.42),aqua,(0,pi/4,0))
finish('Aqueduct')
# Bronze instruments with cast bands, chase work and hammer.
lathe((0,0,0),[(-1.85,.86),(-1.76,.96),(-1.66,.94),(-1.52,.77),(-1.16,.62),(-.53,.56),(-.35,.49),(-.21,.31),(-.19,.13)],0xc68235,32)
for z,r in [(-1.73,.96),(-1.59,.87),(-.62,.59),(-.5,.57),(-.27,.45)]:
    lathe((0,0,z),[(0,r-.02),(.035,r+.01),(.073,r-.017)],cream,32)
for i in range(12):
    a=i*pi/6
    block((.633*sin(a),-.633*cos(a),-1.13),(.206,.078,.29),iron,(0,pi/4,a))
rod((0,0,-.26),(0,0,.15),.13,iron)
lathe((0,0,-1.84),[(-.24,.05),(-.11,.19),(0,.16)],iron)
finish('TempleBell')
lathe((0,0,0),[(0,.27),(.09,.37),(.45,.54),(.64,.49),(.84,.23),(.98,.25)],0xb35531)
for z,r in [(.15,.43),(.64,.51),(.91,.29)]:
    lathe((0,0,z),[(0,r),(.074,r)],brass)
lathe((0,0,.99),[(0,.21),(.01,.21)],0x251c24)
finish('Resonator')
# Gem latch and barrel lid use a rear-edge hinge.
for j in range(5):block(((j-2)*.26,0,.337),(.26,.91,.62),honey if j%2 else oak)
for z in (.085,.59):block((0,0,z),(1.43,1.02,.13),iron)
for x in (-.49,.49):
    block((x,0,.33),(.131,1,.61),brass)
    for z in (.18,.48):bolt(x,z,-.513)
block((0,-.524,.5),(.32,.11,.32),brass,(0,pi/4,0));bolt(0,.52,-.59,aqua,.1)
finish('Coffer')
for j in range(9):
    a=pi*(j+.5)/9
    block((0,-.5+.5*cos(a),.34*sin(a)),(1.39,.18,.104),oak if j%2 else honey,(-a,0,0))
    for x in (-.49,.49):
        block((x,-.5+.54*cos(a),.39*sin(a)),(.143,.21,.127),brass,(-a,0,0))
finish('CofferLid')
# Double-skinned petals and pendent ferns. Petal root is the local origin.
for col,name in [(0xff8765,'Petal'),(0x79ae4c,'Frond')]:
    rows=[]
    for j in range(11):
        u=j/10
        w=.038+(.44 if name=='Petal' else .33)*sin(pi*u)**.64
        y=.49*u*u+.06*sin(5*u)
        z=u*1.62
        rows.append([(-w,y,z),(-.42*w,y-.1,z),(0,y-.146,z),(.42*w,y-.1,z),(w,y,z),(0,y+.006,z-.024)])
        if j:
            rod((0,last-.152,z-.162),(0,y-.152,z),.021,0xffc776 if name=='Petal' else 0xbbd45e,5,.015)
        last=y
    solid(rows,col)
    finish(name)
# Sedimentary wall segments with worn shoulders and shelves of moss.
for kind in range(3):
    for j in range(6):
        h=.45+j*.09
        r=1.05-.04*j+rng.random()*.16
        profile=[(rng.uniform(.82,1.08),rng.uniform(.85,1.11)) for k in range(9)]
        rows=[]
        for z,f in [(0,.81),(.07,1),(.34,.96),(.41,.76)]:
            rows.append([(f*r*cos(k*tau/9)*a,f*sin(k*tau/9)*b,z+j*.34+.066*sin(k+kind)) for k,(a,b) in enumerate(profile)])
        solid(rows,([0x335362,0x466276,0x688584],[0x514559,0x695164,0x887065],[0x355953,0x51705b,0x789258])[kind][j//2])
    for j in range(4):
        lathe((rng.uniform(-.45,.45),rng.uniform(-.4,.4),2),[(-.08,.39),(.1,.43),(.17,.19)],(0x638651,0x997059,0x83aa50)[kind],8)
    finish('Strata'+str(kind))
# Pegged drive valve and temple suspension brackets.
for j in range(10):
    a=j*tau/10
    block((.648*sin(a),0,.648*cos(a)),(.47,.126,.132),brass,(0,a,0))
    if j%2==0:rod((0,0,0),(.82*sin(a),0,.82*cos(a)),.055,honey)
bolt(0,0,-.09,iron,.23);bolt(0,0,-.15,cream,.14)
finish('Crank')
for d in (-1,1):
    for z,w,col in [(.12,.48,iron),(.38,.29,honey),(2,.245,red),(3.38,.44,honey)]:
        block((d*1.61,0,z),(w,w,.26 if z!=2 else 3.13),col)
    rod((d*1.58,0,2.32),(d*.58,0,3.31),.136,honey)
for z,w,c in [(3.39,4.08,cedar),(3.61,4.29,red),(3.8,4.52,iron)]:
    block((0,0,z),(w,.71,.19),c)
for j in range(17):
    x=(j-8)*.27
    rod((x,-.55,3.9+.04*x*x),(x,.55,3.9+.04*x*x),.137,0x39716a)
    bolt(x,3.9+.04*x*x,-.55,brass,.069)
finish('Belfry')
# The same small objects are raised out of the chests, photographed in the
# album and displayed in the nest. Ground their bases at Z=0.
def hoop(x,z,r,tint=brass,y=0):
    def pt(i):return x+r*sin(i*tau/14),y,z+r*cos(i*tau/14)
    for i in range(14):rod(pt(i),pt(i+1),.017,tint,6)
def bud(a,b,w,tint):
    v=Vector(b)-Vector(a)
    lathe(a,[(0,.01),(v.length*.33,w*.88),(v.length*.57,w),(v.length*.8,w*.66),(v.length,.008)],tint,9,v.to_track_quat('Z','Y').to_euler())
def orb(at,r,tint):
    lathe(at,[(r*cos(j*pi/8),r*max(.04,sin(j*pi/8))) for j in range(9)],tint,12)
def mount():
    lathe((0,0,0),[(0,.17),(.04,.19),(.07,.14)],iron)
    lathe((0,0,.04),[(0,.19),(.02,.18)],cream)
mount()
lathe((0,0,.07),[(0,.134),(.26,.147),(.36,.073)],0xffc741)
for u in (-1,1):rod((u*.139,0,.058),(u*.139,0,.358),.022,iron)
lathe((0,0,.351),[(0,.2),(.042,.2),(.1,.069)],iron)
hoop(0,.485,.069)
finish('TideLantern')
mount()
lathe((0,0,.058),[(0,.079),(.326,.082),(.365,.147),(.445,.147),(.466,.115)],0xb06732,8)
for j in range(23):
    def screw(k):return (.089*cos(k),.089*sin(k),.088+k*.021)
    rod(screw(j*.62),screw((j+1)*.62),.019,cream)
block((0,0,.527),(.209,.047,.028),iron,(0,0,.44))
finish('TideBolt')
for j in range(-4,5):
    a=.26*j
    bud((0,0,.01),(.36*sin(a),.01,.04+.38*cos(a)),.064,0x5dddd8 if j%2 else 0xb2fff3)
orb((0,-.086,.13),.082,0xffedb9)
finish('TideShell')
mount()
hoop(0,.274,.183,oak)
for j in range(8):
    a=j*.25*pi
    rod((0,0,.274),(.186*sin(a),0,.274+.186*cos(a)),.021,honey)
    block((.21*sin(a),0,.274+.21*cos(a)),(.084,.138,.048),brass,(0,a,0))
bolt(0,.274,-.053,aqua,.082)
finish('TideAxle')
mount()
for j in range(-1,2):
    lathe((j*.119,0,.072),[(0,.089),(.168,.08),(.38-.128*abs(j),.071),(.483-.16*abs(j),.009)],
          [0xd6a6eb,0x9264ba,0xd673a3][j+1],6,(0,j*.22,0))
    bolt(j*.14,.188,-.08,cream,.022)
finish('EchoStone')
lathe((0,0,.021),[(0,.19),(.067,.199),(.14,.125),(.277,.105),(.335,.059)],brass,20)
for h,r in [(.063,.203),(.134,.15),(.259,.118)]:lathe((0,0,h),[(0,r),(.024,r)],cream)
hoop(0,.398,.058)
for j in range(-1,2):bolt(j*.073,.178,-.105,iron,.026)
finish('EchoBell')
block((0,.027,.17),(.5,.125,.319),0x34536a)
for j in range(-3,4):rod((j*.07,.011,.342),(j*.07,-.075,.342),.041,aqua)
for u in (-1,1):
    for j in range(3):bud((0,-.065,.188),(u*(.23-j*.041),-.073,.28-j*.078),.041,brass)
orb((0,-.069,.188),.053,cream)
finish('EchoTile')
for j in range(-1,2,2):
    rod((j*.157,0,.031),(j*.157,0,.41),.028,oak)
    for n in range(2):rod((0,0,.015+n*.435),(j*.157,0,.05+n*.342),.029,honey)
for n in range(10):rod((-.16,-.024,.09+n*.029),(.16,-.024,.115+n*.029),.018,[0xffbf8b,0xe27172,0xfae0ba][n%3])
finish('EchoShuttle')
mount()
rod((0,0,.046),(0,0,.185),.027,leaf)
for j in range(8):
    a=j*tau/8
    bud((0,0,.143),(.225*sin(a),.225*cos(a),.311+j%2*.095),.08,0x85ebdd if j%2 else 0xb8ede2)
orb((0,0,.283),.094,cream)
finish('BloomGlass')
mount()
bud((0,0,.042),(0,0,.482),.153,brass)
for j in range(6):
    r=.164-.009*(2.7-j)**2
    lathe((0,0,.13+j*.049),[(0,r),(.022,r)],cream)
for u in [-1,1]:bud((0,0,.061),(u*.225,0,.264),.072,leaf)
finish('BloomSilk')
bud((0,0,0),(0,0,.387),.192,0xf77940)
for u in (-1,1):
    bud((0,0,.324),(u*.198,0,.432),.068,leaf)
    bud((0,-.006,.311),(u*.151,-.115,.156),.047,cream)
hoop(0,.417,.057)
finish('BloomFruit')
lathe((0,0,0),[(0,.089),(.185,.148),(.216,.144)],red)
lathe((0,0,.172),[(0,.167),(.059,.161)],honey)
rod((0,0,.2),(.01,0,.422),.027,leaf)
for u in (-1,1):bud((0,0,.347),(.216*u,0,.481+u*.054),.087,0x95ca55)
finish('BloomSprout')
# The three gifts use distinct silhouettes even in the short opening shot.
orb((0,0,.193),.17,0x62f3e7)
hoop(0,.205,.21,cream)
bolt(-.065,.259,-.135,0xeafff4,.041)
finish('PearlGift')
mount()
hoop(0,.286,.174,0x4ae5b5)
for j in range(-1,2):rod((j*.08,0,.224-abs(j)*.025),(j*.08,0,.358-abs(j)*.025),.023,brass)
finish('JadeGift')
orb((0,0,.174),.159,0xffad4d)
for u in (-1,1):
    for j in range(3):bud((u*.081,0,.176),(u*(.337-j*.046),.024,.259+j*.102),.049,0xffebc0)
bud((0,0,.3),(.036,0,.484),.054,leaf)
finish('WindGift')
bpy.context.view_layer.update()
print('Grotto pieces',[(o.name,len(o.data.polygons)) for o in scene.objects])
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_active_scene=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_yup=True)
