"""Stone spring and market kit for the orchard crossing.
Executed at the end of build-world.py. Dimensions in metres. The cart's bread,
the spring water, statue, leaves and arcs remain independent named meshes.
"""
from math import sin, cos, tau, pi, sqrt
from mathutils import Vector
from random import Random


def replace(name):
    obj = bpy.data.objects.get(name)
    if obj is None:
        return
    for child in list(obj.children_recursive)[::-1]+[obj]:
        mesh = child.data
        bpy.data.objects.remove(child,do_unlink=True)
        if mesh is not None and mesh.users == 0:
            bpy.data.meshes.remove(mesh)


for name in ('FountainRoot','Stall','PropBread','Rail','Bench','Garden','Lantern','OrchardWall','Planter'):
    replace(name)

for key,hex_color in {
        'StoneJoint':'78654E','StoneFoot':'8F795B','StoneLower':'B59873','StoneShell':'C4AA84',
        'StoneCoping':'D2B48C','StoneLightCap':'DAC09C','StoneWaterline':'897658',
        'BrassStatue':'E39A32','BrassTip':'F6BA55','BrassShade':'AA6426','BrassEdge':'D8A05C',
        'MetalForge':'4E433A','MetalBolt':'60564B','MetalVerdigris':'36494A',
        'FoamRun':'96D9D8','FoamGlimmer':'D8F8EC','PoolTop':'569E9C','Lily':'659746',
        'LilyLight':'91B543','LilyDark':'486F38','LilyPink':'F26354','LilyBlush':'FF9B77',
        'WoodOak':'A4673B','WoodHoney':'BC8048','WoodPlank':'AA6E43','WoodHeart':'825033',
        'WoodBark':'673F2B','WoodCut':'CF955D','WoodDry':'DBAD74',
        'CanvasStripe':'E4AA55','CanvasCream':'FFF0C9','CanvasPiping':'FED885',
        'Crust':'C97827','Score':'F6C66C','Dough':'E49A3D','Glaze':'B95C39',
        'GlazeLip':'D97842','Sprout':'9EBA4B','Greens':'628F39','Romaine':'427249'
        }.items():
    polished=key.startswith('Brass')
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(hex_color)),
                              roughness=.28 if polished else .83,metallic=.56 if polished else 0)


def turn(b,material,profile,n=32):
    b.add_raw(material,*kit['lathe'](profile,n))


def tube(b,material,points,r,n=6,loop=False):
    """Thin bent pipes, with the radial basis transported along the curve."""
    verts,faces=[],[]
    p=[Vector(o) for o in points]
    last=len(p)-1
    for i,point in enumerate(p):
        t=(p[(i+1)%len(p) if loop else min(i+1,last)]-p[i-1 if loop or i else 0]).normalized()
        if i==0:
            u=t.orthogonal().normalized()
        else:
            u=(u-t*t.dot(u)).normalized()
        v=t.cross(u)
        for j in range(n):
            a=tau*j/n
            verts.append(tuple(point+(u*cos(a)+v*sin(a))*(r[i] if isinstance(r,list) else r)))
            if i<last or loop:
                k=i*n+j
                l=i*n+(j+1)%n
                faces.append((k,l,(l+n)%(len(p)*n),(k+n)%(len(p)*n)))
    b.add_raw(material,verts,faces)


def circle(b,material,x,y,z,r,t,n=20):
    # Use an analytic cross-section so the ring has no seam at its origin.
    vertices,faces=[],[]
    for i in range(n):
        a=tau*i/n
        for k in range(6):
            f=tau*k/6
            rho=r+t*cos(f)
            vertices.append((x+rho*cos(a),y+rho*sin(a),z+t*sin(f)))
            p=i*6+k
            q=i*6+(k+1)%6
            faces.append((p,(p+6)%(n*6),(q+6)%(n*6),q))
    b.add_raw(material,vertices,faces)


def basin(b):
    turn(b,'StoneJoint',[(1.413,.14),(1.424,.23),(1.424,.644),(1.444,.676),
                        (1.444,.867),(1.203,.867),(1.203,.73)],64)
    turn(b,'StoneFoot',[(1.47,-.06),(1.525,.018),(1.539,.073),(1.536,.154),
                       (1.521,.183),(1.48,.203),(1.396,.203)],64)
    # Rounded independent wedge stones, with narrow shadowed joints between courses.
    for row,(count,lo,hi,ri,ro) in enumerate([(15,.184,.635,1.255,1.465),(18,.646,.922,1.154,1.537)]):
        for i in range(count):
            offset=tau*(i+.48*row)/count
            radius=ro+.013*sin(i*2.7)
            top=hi+.005*cos(2.1*i)
            p=[(ri+.042,lo),(radius-.043,lo),(radius-.012,lo+.007),(radius,lo+.026),
               (radius,top-.046),(radius-.009,top-.015),(radius-.031,top),(radius-.083,top+.003),
               (ri+.055,top),(ri+.018,top-.007),(ri,top-.031),(ri,lo+.031),(ri+.009,lo+.009)]
            verts,faces=[],[]
            profile=len(p)
            for j,(d,c) in enumerate([(.004,.017),(.013,.005),(.038,0),(.29,0),(.58,0),
                                       (.962,0),(.987,.005),(.996,.017)]):
                angle=offset+.001+d*(tau/count-.002)
                for k,(r,h) in enumerate(p):
                    rr=r+c*(1 if r<(ri+ro)/2 else -1)
                    hh=h+c*(1 if h<(lo+hi)/2 else -1)
                    verts.append((rr*cos(angle),rr*sin(angle),hh))
                    if j:
                        a=(j-1)*profile+k
                        z=(j-1)*profile+(k+1)%profile
                        faces.append((a,a+profile,z+profile,z))
            faces.extend([tuple(range(profile)),tuple(reversed(range(7*profile,8*profile)))])
            colors=('StoneCoping','StoneLightCap','StoneCoping','StoneShell') if row else (
                'StoneLower','StoneShell','StoneFoot','StoneLower','StoneShell')
            b.add_raw(colors[i%len(colors)],verts,faces,recalc=True)
    turn(b,'StoneWaterline',[(1.154,.854),(1.147,.849),(1.147,.79)],64)
    turn(b,'StoneWaterline',[(.409,.765),(.413,.835),(.397,.86),(.37,.878)])
    turn(b,'StoneShell',[(.392,.843),(.395,.889),(.381,.93),(.341,.971),(.292,1.047),
                         (.252,1.141),(.244,1.236),(.259,1.304),(.309,1.356),(.393,1.388)])
    turn(b,'StoneLower',[(.302,1.333),(.341,1.361),(.456,1.418),(.559,1.49),
                         (.632,1.566),(.672,1.652),(.625,1.69),(.545,1.623)])
    turn(b,'BrassEdge',[(.649,1.617),(.694,1.646),(.706,1.69),(.701,1.718),
                         (.688,1.743),(.64,1.761),(.614,1.75),(.597,1.704),(.592,1.668)],48)
    b.add_raw('PoolTop',*kit['disc'](.614,1.709))
    turn(b,'BrassShade',[(.246,1.692),(.248,1.763),(.217,1.779),(.216,1.808),
                          (.267,1.822),(.269,1.854),(.233,1.875),(.015,1.877)])
    circle(b,'BrassEdge',0,0,1.84,.256,.016,32)


def cast_goose(root):
    b=B()
    kit['loft'](b,'BrassStatue',[(-.476,.311,.019,.027),(-.42,.25,.09,.062),
         (-.322,.192,.152,.115),(-.224,.166,.181,.151),(-.04,.162,.213,.173),
         (.129,.174,.187,.166),(.205,.199,.142,.139),(.258,.229,.099,.101),
         (.289,.242,.046,.051)],22,True)
    kit['loft'](b,'BrassStatue',[(.176,-.118,.165,.16),(.267,-.16,.136,.141),
        (.35,-.18,.112,.113),(.427,-.174,.099,.101),(.498,-.183,.11,.108),(.574,-.203,.126,.127)],20)
    b.ellipsoid('BrassStatue',.16,.175,.157,(0,-.224,.618),segs=22,rings=14)
    b.ellipsoid('BrassShade',.078,.139,.042,(0,-.412,.588),segs=14,rings=7)
    b.ellipsoid('BrassTip',.076,.137,.045,(0,-.414,.605),segs=14,rings=7)
    for s in [-1,1]:
        b.ellipsoid('BrassStatue',.048,.209,.102,(s*.188,.097,.199),(.224,0,0),20,10)
        for j in range(2):
            b.ellipsoid('BrassEdge',.024,.099,.042,(s*.205,.196,.164+j*.065),(.275,0,0),10,5)
        orb(b,'MetalForge',s*.124,-.319,.658,.03,.026,.031)
        orb(b,'CanvasCream',s*.14,-.337,.673,.008,.008,.008)
    b.build('SpringGoose',root,(0,0,1.862),(0,0,1.16))


def cascades(root):
    b=B()
    for s in [-1,1]:
        points,radii=[],[]
        for i in range(19):
            t=i/18
            points.append((s*(.479+.306*t),-.366-.194*t,1.732+.065*sin(pi*t)-.91*t*t))
            radii.append(.024+.019*(1-t)**3+.009*t**7)
        tube(b,'FoamRun',points,radii,10)
        tube(b,'FoamGlimmer',[(x-s*r*.45,y-r*.805,z+.006) for (x,y,z),r in zip(points,radii)],.007,5)
        x,y,z=points[-1]
        b.ellipsoid('FoamGlimmer',.067,.061,.017,(x,y,.831),segs=12,rings=5)
        for j in range(6):
            a=2.4*j
            d=.058+.028*cos(j*3)
            b.ellipsoid('FoamGlimmer',.013,.012,.019,(x+d*cos(a),y+d*sin(a),.86+.025*sin(4*j)),
                        (0,.3,a),6,4)
        for j in range(2):
            r=.106+.071*j
            # Broken arcs leave room for the animated waves of the lower bowl.
            for f in (0,pi):
                arc=[f+j*1.7+i*.235 for i in range(12)]
                tube(b,'FoamRun' if j else 'FoamGlimmer',
                     [(x+r*cos(a),y+r*sin(a),.826+.001*sin(4*a)) for a in arc],.0055,4)
    b.build('SpringJets',root)
    water=B()
    water.add_raw('water',*kit['disc'](1.19,0,64))
    water.build('FountainWater',root,(0,0,.82))


def lilies(root):
    b=B()
    for i,(x,y) in enumerate([(-.817,.25),(.53,.536),(-.373,-.803)]):
        for j in range(3):
            a=i+j*tau/3
            b.ellipsoid(('Lily','LilyDark','LilyLight')[j],.148,.117,.015,
                        (x+.094*cos(a),y+.094*sin(a),.84+.002*j),(0,.025,a),12,5)
        for j in range(8):
            a=2.4*j
            r=.072 if j<5 else .038
            b.ellipsoid('LilyPink' if j<5 else 'LilyBlush',.087 if j<5 else .061,.047,.025,
                        (x+r*cos(a),y+r*sin(a),.901 if j<5 else .928),(0,-.56,a),8,5)
        b.ellipsoid('flower_yellow',.043,.043,.042,(x,y,.947),segs=10,rings=5)
    for a in (-2.55,-.38):
        for i in range(5):
            t=a+.183*cos(i*2.4)
            r=1.28+.082*i
            tilt=-.31 if i<2 else .25 if i<4 else .96
            b.ellipsoid(('LilyDark','Lily','LilyLight')[i%3],.176,.103,.05,
                        (r*cos(t),r*sin(t),.964-.099*max(0,i-3)),(0,tilt,t+.38*sin(i*2.4)),12,6)
    b.build('WaterLilies',root)


spring=empty('FountainRoot',(0,0,0))
stone=B()
basin(stone)
stone.build('Fountain',spring)
cast_goose(spring)
cascades(spring)
lilies(spring)


def canopy(b):
    # The awning bows under its own weight between the two wooden battens.
    for i in range(7):
        x=(i-3)*.305
        verts,faces=[],[]
        edges=[]
        n=10
        for j in range(n+1):
            t=j/n
            u=x+(t-.5)*.305
            wave=sin(pi*t)**.69
            # A separate front valance per stripe, with a sewn lower rim.
            top=2.228-.012*wave
            low=1.868-.127*wave
            profile=[(.625,top),(.562,top+.009),(.445,top-.013),(.173,top-.106),
                     (-.128,top-.181),(-.441,top-.232),(-.679,top-.261),
                     (-.73,top-.286),(-.742,top-.332),(-.746,low),
                     (-.712,low),(-.706,top-.333),(-.69,top-.312),
                     (-.651,top-.299),(-.441,top-.275),(-.128,top-.224),
                     (.173,top-.149),(.445,top-.056),(.567,top-.034),(.625,top-.04)]
            edges.append((u,-.543,low+.012))
            m=len(profile)
            for k,(y,z) in enumerate(profile):
                verts.append((u,.82*y+.071,z))
                if j:
                    a=(j-1)*m+k
                    q=(j-1)*m+(k+1)%m
                    faces.append((a,a+m,q+m,q))
        faces.extend([tuple(range(m)),tuple(reversed(range(m*n,m*(n+1))))])
        b.add_raw('CanvasCream' if i%2 else 'CanvasStripe',verts,faces,recalc=True)
        tube(b,'CanvasPiping',edges,.009,5)
    for s in [-1,1]:
        block(b,'WoodHeart',s*.875,.392,1.36,.102,.107,1.51,s=.018)
        block(b,'WoodOak',s*.875,-.333,1.227,.083,.095,1.252,s=.014)
        block(b,'WoodOak',s*.886,.057,1.97,.121,1.07,.098,tilt=.247)
        block(b,'WoodHoney',s*.885,.268,1.797,.069,.076,.472,tilt=-.675)
        block(b,'WoodHeart',s*.894,.021,1.061,.125,.919,.123)
        for y,h in ((.468,2.074),(-.395,1.857)):
            b.cyl('MetalBolt',.042,.047,(s*.958,y,h),(0,pi/2,0),12)
    block(b,'WoodHeart',0,.506,2.118,1.887,.086,.093)
    block(b,'WoodOak',0,-.425,1.896,1.884,.081,.093)


def wheel(b,x,y):
    # Radiused tire and continuous felloe. Keep an actual opening between spokes.
    for material,r,d,half in [('MetalForge',.349,.025,.073),('WoodHeart',.328,.046,.078),
                              ('WoodHoney',.304,.031,.08)]:
        verts,faces=kit['lathe']([(r-d,-half),(r-.011,-half),(r,-half+.011),
                                   (r,half-.011),(r-.011,half),(r-d,half),(r-d,-half)],28)
        b.add_raw(material,[(x+u,y-w,.349+v) for u,v,w in verts],faces)
    for j in range(9):
        a=tau*j/9
        block(b,'WoodOak',x+.169*sin(a),y,.349+.169*cos(a),.043,.058,.235,a,s=.005)
    for m,r,d in [('WoodHeart',.104,.164),('WoodHoney',.082,.193),('MetalForge',.054,.222),('BrassTip',.037,.252)]:
        coin(b,m,x,y,.349,r,d)


def basket(b,x,y,z):
    b.cone('WoodHeart',.142,.196,.253,(x,y,z+.127),segs=20)
    for k in range(6):
        r=.159+.0086*k
        h=z+.026+k*.043
        woven=[]
        for j in range(40):
            a=tau*j/40
            u=r+.006*cos(10*a+k*pi)
            woven.append((x+u*cos(a),y+u*sin(a),h))
        tube(b,'WoodHoney' if k%2 else 'WoodCut',woven,.0175,6,True)
    for j in range(10):
        a=tau*j/10
        tube(b,'WoodHoney',[(x+.151*cos(a),y+.151*sin(a),z+.013),
                            (x+.198*cos(a),y+.198*sin(a),z+.266)],.014)
    circle(b,'WoodDry',x,y,z+.254,.204,.023,24)
    for i in (-1,0,1):
        tilt=.376*i
        b.ellipsoid('Dough',.067,.077,.278,(x+.121*i,y+.047*cos(i*3),z+.365+.048*(1-abs(i))),
                    (-.11,tilt,.04),12,8)
        for j in (0,1):
            b.ellipsoid('Score',.044,.015,.013,(x+.121*i+sin(tilt)*(.043+.083*j),
                y+.047*cos(i*3)-.057,z+.429+.078*j+.048*(1-abs(i))),(0,-.42+.116*i,0),8,4)


def baker_cart():
    b=B()
    for s in (-1,1):
        b.cyl('MetalForge',.058,1.272,(s*.641,0,.35),(pi/2,0,0),segs=12)
        for y in (-.544,.544):
            wheel(b,s*.641,y)
        for v in (-1,1):
            block(b,'WoodHeart',s*.91,v*.42,.594,.114,.098,.63,s=.015)
            block(b,'MetalForge',s*.911,v*.423,.31,.127,.117,.082)
    block(b,'WoodBark',0,0,.336,1.89,.815,.116)
    for i in range(3):
        h=.476+i*.156
        for s in (-1,1):
            block(b,'WoodOak' if i==1 else 'WoodPlank',0,s*.392,h,1.746,.081,.153,s=.014)
            block(b,'WoodOak' if i==1 else 'WoodPlank',s*.92,0,h,.076,.786,.153,s=.014)
    for i in range(4):
        block(b,'WoodPlank' if i%2 else 'WoodHoney',0,(i-1.5)*.268,.901,2.032,.268,.11,s=.016)
    for s in (-1,1):
        block(b,'WoodHeart',0,s*.546,.882,2.058,.061,.111)
        block(b,'WoodHeart',s*1.018,0,.882,.061,1.084,.111)
        for v in (-1,1):
            coin(b,'MetalForge',s*.91,v*.579,.882,.021,.014)
    canopy(b)
    basket(b,-.572,-.135,.954)
    # PropBread is picked up independently. The tray remains empty after theft.
    block(b,'WoodHeart',.017,-.101,.981,.78,.575,.057,s=.022)
    for s in (-1,1):
        block(b,'WoodHoney',.017,-.101+s*.266,1.004,.776,.04,.042)
        block(b,'WoodHoney',.017+s*.37,-.101,1.004,.04,.523,.042)
    b.build('Stall')
    bread=B()
    kit['loft'](bread,'Crust',[(-.032,0,.233,.138),(-.021,0,.281,.163),
                                (.031,0,.316,.186),(.091,0,.324,.192),(.113,0,.32,.188)],22)
    kit['loft'](bread,'Dough',[(.101,0,.324,.191),(.138,0,.303,.187),
                                (.196,0,.244,.152),(.229,0,.161,.098),(.241,0,.037,.034)],22)
    for k in (-1,0,1):
        slit=[]
        for i in range(9):
            t=i/8-.5
            slit.append((k*.136+t*.092,.236*t,.244-.177*t*t-.027*k*k-.034*t*k))
        tube(bread,'Score',slit,[.006,.012,.018,.021,.022,.021,.018,.012,.006])
    bread.build('PropBread')


baker_cart()


def fence():
    b=B()
    # Two half-width posts meet across module boundaries.
    for s in (-1,1):
        x=.919*s
        h=1.188+.014*s
        block(b,'WoodPlank',x,0,h*.5-.058,.159,.208,h+.116,s=.021)
        block(b,'WoodCut',x,0,h,.149,.189,.024,s=.011)
        block(b,'WoodHeart',x,0,.039,.166,.215,.132,s=.014)
        for j,z in enumerate((.414,.887)):
            for side in (-1,1):
                coin(b,'MetalForge',x,side*.108,z,.042,.026)
                coin(b,'MetalBolt',x,side*.123,z,.029,.013)
        # End-grain checks are visible from the raised follow camera.
        tube(b,'WoodHeart',[(x+.02,0,h+.012),(x+.007,-.074,h+.012),
                            (x-.012,-.105,h-.016),(x,-.104,h-.137)],[.002,.006,.008,.002],4)
    for j,z in enumerate((.414,.887)):
        block(b,'WoodHoney' if j else 'WoodOak',0,0,z,1.743,.104,.169,(-1)**j*.011,s=.021)
    b.build('Rail')


def bench():
    b=B()
    for s in (-1,1):
        x=.788*s
        block(b,'MetalVerdigris',x,0,.471,.142,.793,.119,s=.027)
        for v in (-1,1):
            block(b,'MetalVerdigris',x,v*.263,.236,.119,.117,.501,s=.026,tilt=v*.112)
            block(b,'MetalForge',x,v*.289,.036,.16,.172,.084,s=.021)
        block(b,'MetalVerdigris',x,.354,.809,.093,.103,.836,s=.022,tilt=-.21)
        tube(b,'MetalVerdigris',[(x,y,z) for y,z in
            ((-.224,.228),(-.177,.309),(-.103,.363),(.019,.388),(.133,.369),(.235,.312),(.288,.22))],.033)
    for i in range(3):
        y=(i-1)*.24
        block(b,'WoodOak' if i==1 else 'WoodHoney',0,y,.573,2.097,.229,.092,s=.021)
        for s in (-1,1):
            b.cyl('MetalForge',.026,.01,(s*.788,y,.621),segs=12)
    for j in (0,1):
        z=.862+.226*j
        y=.296+.047*j
        block(b,'WoodOak' if j else 'WoodPlank',0,y,z,2.098,.084,.218,s=.024,tilt=-.21)
        for s in (-1,1):
            coin(b,'MetalForge',s*.788,y-.045,z,.034,.021)
            coin(b,'MetalBolt',s*.788,.362+.047*j,z,.032,.042)
    b.build('Bench')


def blade(b,mat,x,y,z,a,reach,h,w,curl):
    # A curved leaf with a raised midrib and cupped edges.
    points,faces=[],[]
    for j in range(6):
        t=j/5
        r=t*reach
        half=w*(.04+.96*sin(pi*t)**.66)*(.72+.41*t)
        for k in range(5):
            f=(k-2)*.5
            level=z+t*h+curl*sin(pi*t)+half*(.34*f*f+.084*(k==2))
            points.append((x+r*cos(a)-half*f*sin(a),y+r*sin(a)+half*f*cos(a),level))
            if k and j:
                i=j*5+k
                faces.append((i-6,i-1,i,i-5))
    # The runtime has backface culling. Give each leaf a shaded underside.
    points+= [(u,v,h-.009) for u,v,h in points]
    faces+=[tuple(i+30 for i in reversed(face)) for face in faces]
    for j in range(5):
        for i,k in [(5*j,5*j+5),(5*j+9,5*j+4)]:
            faces.append((i,k,k+30,i+30))
    for j in range(4):
        faces.append((25+j,55+j,56+j,26+j))
    b.add_raw(mat,points,faces)


def garden():
    b=B()
    rand=Random(278)
    block(b,'soil',0,0,.08,3.803,1.482,.208,s=.042)
    for s in (-1,1):
        block(b,'WoodOak',s*1.904,0,.124,.124,1.627,.272,s=.022)
        block(b,'WoodPlank',0,s*.745,.124,3.756,.122,.272,s=.022)
        for v in (-1,1):
            block(b,'WoodHeart',s*1.88,v*.763,.131,.166,.159,.314,s=.021)
            coin(b,'MetalBolt',s*1.88,v*.846,.192,.026,.012)
    for j in range(7):
        for row in (-1,1):
            x=(j-3)*.52+rand.uniform(-.032,.032)
            y=.333*row+rand.uniform(-.041,.041)
            base=rand.random()*tau
            b.ellipsoid('soil',.28,.285,.109,(x,y,.169),segs=10,rings=5)
            for i in range(9):
                if i<5:
                    height=.069+rand.random()*.092
                    blade(b,'Greens' if i%3 else 'Romaine',x,y,.23,base+i*tau/5,
                          .246+rand.random()*.031,height,.109,.071)
                else:
                    blade(b,'Sprout' if i%2 else 'Greens',x,y,.236,base+.57+i*tau/4,
                          .131+rand.random()*.037,.197+rand.random()*.06,.097,.028)
            b.ellipsoid('Sprout',.102,.096,.103,(x,y,.376),segs=10,rings=6)
    b.build('Garden')


def fixture():
    b=B()
    turn(b,'MetalVerdigris',[(.247,-.131),(.246,.065),(.23,.104),(.215,.118),
          (.169,.452),(.142,.532),(.126,.575),(.101,.768),(.084,2.264),
          (.117,2.336),(.142,2.358),(.161,2.421),(.25,2.445),(.247,2.482)],16)
    for h,r in [(.116,.219),(.569,.145),(2.394,.164),(2.492,.226)]:
        circle(b,'BrassEdge',0,0,h,r,.017,16)
    b.cone('lamp',.18,.245,.485,(0,0,2.726),segs=8)
    for i in range(8):
        a=i*pi/4
        tube(b,'MetalVerdigris',[(r*cos(a),r*sin(a),h) for r,h in ((.184,2.473),(.256,2.994))],.019)
    turn(b,'MetalVerdigris',[(.268,2.952),(.308,2.992),(.357,3.024),(.357,3.059),
                             (.282,3.063),(.138,3.19),(.104,3.248),(.046,3.265)],8)
    circle(b,'BrassEdge',0,0,3.216,.118,.013,12)
    orb(b,'BrassEdge',0,0,3.305,.066,.066,.077)
    b.build('Lantern')


def stone_wall():
    b=B()
    for row in range(3):
        widths=[.78,.812,.756,.774,.878] if row%2==0 else [.419,.792,.753,.806,.816,.414]
        x=-2
        for i,w in enumerate(widths):
            mat=('StoneLower','StoneShell','StoneCoping')[(row+i*2)%3]
            block(b,mat,x+w*.5,0,.137+row*.265,w-.006,.443,.269,s=.027)
            x+=w
    for i in range(5):
        block(b,'StoneLightCap' if i%3==0 else 'StoneCoping',(i-2)*.822,0,.866,.817,.557,.169,s=.035)
    b.build('OrchardWall')


def flowers():
    b=B()
    turn(b,'Glaze',[(.279,-.019),(.307,.009),(.313,.073),(.418,.543),
                    (.405,.598),(.363,.605),(.338,.531)],20)
    turn(b,'GlazeLip',[(.405,.491),(.454,.496),(.463,.517),(.463,.596),(.449,.618),
                       (.38,.625),(.361,.611),(.361,.554)],20)
    b.cyl('soil',.371,.045,(0,0,.567),segs=20)
    for i in range(13):
        a=i*2.399
        blade(b,'Romaine' if i%2 else 'Greens',0,0,.568,a,.439+.069*cos(i),.097+.125*sin(i*3),.113,.206)
    for i in range(8):
        a=i*2.399
        x,y=.252*cos(a),.252*sin(a)
        h=.922+.087*cos(3*i)
        tube(b,'Greens',[(x*.29,y*.29,.576),(x*.74,y*.74,h-.123),(x,y,h)],.017)
        for j in range(6):
            t=j*tau/6
            b.ellipsoid('petal' if i%3 else 'nectar',.074,.044,.024,
                        (x+.061*cos(t),y+.061*sin(t),h+.029*sin(t)),(0,-.226,t),8,5)
        b.ellipsoid('nectar',.048,.045,.037,(x,y-.007,h+.012),segs=8,rings=5)
    b.build('Planter')


fence()
bench()
garden()
fixture()
stone_wall()
flowers()

