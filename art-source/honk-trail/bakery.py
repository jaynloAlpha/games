"""Bakehouse, china and street furniture. All bases are actual contact heights."""
from math import sqrt, sin, cos, pi, tau
from random import Random

# Small details need fewer rings than a face or the body of a bird.
def orb(b,mat,x,y,z,w,d,h,ang=0):
    b.ellipsoid(mat,w,d,h,(x,y,z),(0,ang,0),10 if w>.1 else 8,6 if w>.1 else 5)

def block(b,mat,x,y,z,w,d,h,a=0,s=.016,tilt=0):
    b.box(mat,w,d,h,(x,y,z),(tilt,a,0),min(s,w*.41,d*.41,h*.41) if min(w,d,h)>.061 else 0)

for key,code in {
    'CanvasBerry':'CA473A','CanvasRose':'EE9581','CanvasFlax':'E9BC76',
    'China':'FFF7DE','EnamelTeal':'187275','AppleJam':'AF3731','Crumb':'EFAD54',
    'Honey':'E58911','WoodCherry':'894325','BrickFire':'BB4F31','BrickAsh':'82382A',
    'BrickLoaf':'D57847','StoneToast':'C89B70','StoneBiscuit':'DFB788'
}.items():
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(code)))

def pastries():
    # Overlapping laps of dough wrapped around a bent, tapered centre line.
    b=B()
    for i in range(-3,4):
        verts,faces=[],[]
        for j,(span,thick) in enumerate([(-.67,.62),(-.56,.96),(-.18,1),(.42,.94),(.64,.68)]):
            a=(i+span)*.383
            radius=(.153-.0108*i*i)*thick
            for k in range(12):
                angle=tau*k/12
                r=.349+cos(angle)*radius
                verts.append((r*sin(a),r*cos(a)-.211,.128-.008*i*i+radius*.84*sin(angle)))
                if j:
                    p=(j-1)*12+k
                    q=(j-1)*12+(k+1)%12
                    faces.append((p,p+12,q+12,q))
        faces.extend([tuple(range(12)),tuple(range(59,47,-1))])
        b.add_raw('Crumb' if i%2 else 'Dough',verts,faces,True)
        a=i*.383
        b.ellipsoid('Score',.024,.066-.005*i*i,.012,(.35*sin(a),.35*cos(a)-.211,.253-.0178*i*i),(0,0,-a),8,5)
    b.build('Croissant')
    b=B()
    turn(b,'Crust',[(0,.004),(.205,.004),(.258,.023),(.302,.129),(.278,.14),(0,.085)])
    orb(b,'AppleJam',0,0,.118,.268,.268,.056)
    for i in range(-2,3):
        u=i*.098
        for axis in range(2):
            points=[]
            for j in range(-6,7):
                v=j*sqrt(.267**2-u*u)/6
                z=.147+.042*(1-(u*u+v*v)/.267**2)+.009*cos(v*pi/.098)*(-1)**(i+axis)
                points.append((u,v,z) if axis else (v,u,z))
            tube(b,'Crumb',points,.022,6)
    for i in range(23):
        a=tau*i/23
        b.ellipsoid('Dough',.052,.034,.036,(.269*sin(a),.269*cos(a),.154),(.26,.13,-a+.29),8,5)
    b.build('Pie')
    b=B()
    turn(b,'Honey',[(0,0),(.125,0),(.168,.042),(.178,.24),(.136,.296),(.133,.33),(0,.33)],20)
    turn(b,'CanvasCream',[(.174,.093),(.184,.207)],20)
    coin(b,'EnamelTeal',0,-.183,.154,.066,.012)
    for s in [-1,1]:orb(b,'China',s*.023,-.193,.174,.02,.008,.026,s*.68)
    orb(b,'Honey',0,-.202,.143,.039,.012,.025)
    circle(b,'WoodOak',0,0,.31,.141,.011)
    for i in range(12):
        a=tau*i/12
        b.ellipsoid('CanvasBerry' if i%2 else 'CanvasRose',.059,.049,.054,(.126*cos(a),.126*sin(a),.333),(0,.45,a),8,5)
    b.cyl('CanvasBerry',.129,.06,(0,0,.363),segs=20)
    b.build('Honey')
    b=B()
    turn(b,'China',[(0,0),(.09,0),(.092,.028),(.142,.074),(.183,.235),(.18,.25),(.16,.25),(.144,.148),(0,.14)],24)
    circle(b,'EnamelTeal',0,0,.245,.17,.011,24)
    circle(b,'EnamelTeal',0,0,.077,.14,.009,24)
    tube(b,'EnamelTeal',[(.148+.124*sin(i*pi/14),0,.148+.064*cos(i*pi/14)) for i in range(15)],.021,8)
    b.cyl('WoodCherry',.151,.012,(0,0,.198),segs=24)
    b.build('Cup')

def table():
    b=B()
    turn(b,'EnamelTeal',[(0,.001),(.119,.001),(.119,.018),(.23,.046),(.262,.063),(.252,.066),(.214,.053),(.09,.027),(0,.027)])
    turn(b,'China',[(0,.035),(.135,.035),(.232,.07),(.254,.073),(.26,.065)])
    circle(b,'EnamelTeal',0,0,.063,.221,.009,32)
    for i in range(12):
        a=tau*i/12
        b.ellipsoid('Dough',.018,.008,.005,(.174*cos(a),.174*sin(a),.052),(0,-.33,a),8,4)
    b.build('Plate')
    b=B()
    for s in (-1,1):
        for y in (-.44,.44):
            block(b,'WoodOak',s*.45,y,.405,.114,.114,.837,-s*.19)
            block(b,'WoodHeart',s*.518,y,.065,.128,.123,.106,-s*.19)
        block(b,'WoodPlank',s*.48,0,.31,.086,.96,.09)
        block(b,'WoodHeart',0,s*.44,.738,1.123,.103,.146)
        for x in [-.39,.39]:coin(b,'BrassEdge',x,s*.497,.741,.025,.014)
    block(b,'WoodOak',0,0,.31,1,.096,.091)
    turn(b,'WoodHeart',[(0,.773),(.855,.773),(.923,.808),(.945,.856),(.92,.891),(0,.891)],48)
    circle(b,'WoodHoney',0,0,.847,.935,.019,48)
    # Plank tops with arc-cut ends.
    for i in range(-4,5):
        verts=[]
        for j in range(6):
            y=i*.2-.098+j*.196/5
            x=sqrt(.917**2-y*y)
            verts.extend([(-x,y,.899),(x,y,.899)])
        b.add_raw('WoodHoney' if i%2 else 'WoodCut',verts,[(j,j+1,j+3,j+2) for j in range(0,10,2)])
    # A curved gingham runner, draped over both edges with a stitched hem.
    for i in range(-3,4):
        x=i*.111
        r=sqrt(.933**2-x*x)
        points=[(r+.035,.57),(r+.036,.688),(r+.031,.803),(r,.894)]
        points+=[(j*.109,.912) for j in range(8,-9,-1)]
        points+=[(-y,z) for y,z in reversed(points[:4])]
        for j,((y,z),(yy,zz)) in enumerate(zip(points,points[1:])):
            m=['CanvasCream','CanvasRose','CanvasBerry'][i%2+j%2]
            b.add_raw(m,[(x-.0557,y,z),(x-.0557,yy,zz),(x+.0557,yy,zz),(x+.0557,y,z)],
                      [(0,1,2,3)])
        for s in (-1,1):block(b,'CanvasCream',x,s*(r+.037),.582,.113,.018,.023,s=.004)
    b.build('Table',smooth=False)

def rack():
    b=B()
    for s in (-1,1):
        for t in (-1,1):
            block(b,'WoodHeart',s*.498,t*.298,.384,.093,.098,.768)
            block(b,'MetalForge',s*.498,t*.298,.056,.113,.114,.092)
        for j in range(4):
            block(b,'WoodHoney' if j%2 else 'WoodPlank',0,s*.296,.182+j*.148,.961,.077,.135)
        block(b,'WoodOak',s*.49,0,.399,.082,.592,.564)
    block(b,'WoodHeart',0,0,.731,1.26,.81,.088,s=.028)
    block(b,'WoodDry',0,0,.792,1.287,.84,.063,s=.026)
    block(b,'CanvasCream',0,-.04,.828,1.024,.693,.014)
    for x in (-.411,.411):block(b,'CanvasBerry',x,-.045,.837,.045,.69,.009)
    coin(b,'MetalVerdigris',0,-.352,.404,.21,.037)
    for i in range(3):
        for s in [-1,1]:orb(b,'Score',.047*s,-.381,.317+i*.076,.036,.018,.058,-s*.72)
    b.build('PastryCase',smooth=False)
    b=B()
    for s in [-1,1]:
        block(b,'WoodOak',s*.44,0,.312,.074,.566,.624)
        block(b,'WoodHeart',s*.44,0,.042,.104,.596,.084)
    block(b,'WoodHeart',0,.236,.389,.884,.053,.388)
    block(b,'WoodDry',0,0,.632,1.1,.744,.083)
    block(b,'CanvasCream',0,0,.68,.906,.623,.014)
    b.build('TopShelf',smooth=False)
    b=B()
    turn(b,'WoodPlank',[(0,0),(.251,0),(.292,.039),(.308,.4),(.285,.445),(0,.448)],24)
    for z in [.073,.358]:circle(b,'MetalForge',0,0,z,.29 if z<.2 else .305,.018,24)
    b.cyl('WoodCut',.345,.057,(0,0,.45),segs=24)
    circle(b,'WoodHoney',0,0,.481,.326,.019,24)
    b.build('TeaStand')

def canopy():
    b=B()
    for s in [-1,1]:
        x=s*.978
        block(b,'WoodOak',x,0,.963,.132,.136,1.925)
        block(b,'MetalVerdigris',x,0,.152,.167,.167,.308)
        block(b,'WoodPlank',x,0,1.854,.122,1.424,.106,tilt=.173)
        block(b,'WoodHoney',s*.785,0,1.625,.087,.088,.641,s*.746)
        for z in [.261,1.431,1.817]:coin(b,'BrassEdge',x,-.081,z,.033,.032)
    block(b,'WoodHeart',0,0,1.849,2.17,.125,.124)
    b.build('Awning',smooth=False)
    b=B()
    for i in range(-3,4):
        x=i*.349
        m='CanvasBerry' if i%2 else 'CanvasCream'
        block(b,m,x,0,1.989,.353,1.48,.066,tilt=.173)
        block(b,m,x,-.717,1.819,.351,.057,.145)
        orb(b,m,x,-.719,1.746,.176,.029,.111)
        tube(b,'CanvasPiping',[(x+.173*cos(a*pi/9),-.748,1.754-.109*sin(a*pi/9)) for a in range(10)],.012)
    b.build('Sunshade',smooth=False)

def hearth():
    b=B()
    block(b,'StoneFoot',0,0,.316,1.544,1.08,.626,s=.042)
    block(b,'eaves',0,-.544,.317,1.23,.034,.501)
    for j in range(2):
        for i in range(5-j):
            x=(i-2+.5*j)*.243
            z=.197+.21*j
            y=-.7+.046*cos(i*2+j)
            b.cyl('WoodBark',.12,.364,(x,y+.184,z),(pi/2,0,0),10)
            coin(b,'WoodCut',x,y,z,.099,.016)
            coin(b,'WoodOak',x-.009,y-.01,z+.007,.061,.011)
            coin(b,'WoodHoney',x,y-.021,z,.043,.012)
    for s in (-1,1):
        for i in range(3):
            block(b,'BrickFire' if i%2 else 'BrickLoaf',s*.707,-.503,.108+i*.206,.209,.391,.2)
    block(b,'StoneSand',0,0,.655,1.766,1.341,.168,s=.048)
    orb(b,'BrickAsh',0,.035,.799,.812,.612,.758)
    for j in range(4):
        a=(j+.45)*.333
        for i in range(16):
            u=(i+.5*(j%2))*tau/16
            r=cos(a)
            b.box('BrickFire' if (i+j)%3 else 'BrickLoaf',.307*r,.148,.237,
                  (.772*r*sin(u),-.574*r*cos(u),.785+.69*sin(a)),(-a,0,u),.024)
    for j in range(7):
        block(b,'BrickFire' if j%2 else 'BrickLoaf',.503,.026,1.145+j*.139,.373,.34,.138,s=.013)
    block(b,'StoneCoping',.503,.026,2.054,.491,.439,.119,s=.026)
    block(b,'eaves',.503,.026,2.116,.316,.288,.018)
    for j in range(9):
        a=(j-4)*pi/9
        block(b,'StoneCoping' if j%2 else 'StoneSand',.564*sin(a),-.53,.8+.564*cos(a),.184,.43,.211,a,s=.029)
    coin(b,'WoodBark',0,-.594,.769,.487,.113)
    coin(b,'eaves',0,-.652,.767,.441,.039)
    block(b,'StoneFoot',0,-.622,.705,1.54,.783,.143,s=.04)
    block(b,'MetalForge',0,-.637,.783,.923,.731,.028)
    b.build('Oven',smooth=False)
    b=B()
    for i in range(-2,3):
        x=i*.139
        orb(b,'orange',x,0,.063,.102,.062,.103+.112*cos(i*.71),-.26)
        orb(b,'lamp',x,-.04,.034,.073,.047,.113+.032*cos(i),.28)
    b.build('HearthFire')
    b=B()
    block(b,'MetalForge',0,0,0,.816,.596,.034,s=.013)
    block(b,'BrassEdge',0,-.303,.014,.843,.034,.045)
    for s in (-1,1):
        block(b,'MetalBolt',s*.392,0,.018,.042,.617,.064)
    b.build('BakingTray',smooth=False)
    b=B()
    kit['loft'](b,'CanvasFlax',[(0,0,.273,.234),(.106,0,.409,.357),(.281,0,.371,.34),(.429,0,.291,.258),(.552,0,.338,.31)])
    for i in range(3):
        circle(b,'WoodHoney',0,0,.417+i*.019,.291,.017)
    circle(b,'CanvasCream',0,0,.53,.315,.043)
    orb(b,'milk',0,0,.548,.31,.307,.118)
    for i in range(3):
        for s in [-1,1]:orb(b,'WoodCherry',.054*s,-.38+i*.016,.18+i*.071,.036,.023,.057,-s*.72)
    # A shallow spill with a fine broken edge, not a collection of balls.
    rand=Random(18)
    verts=[(0,-.17,.105)]
    faces=[]
    for j in range(48):
        a=j*tau/48
        r=.574+.067*sin(5*a)+rand.uniform(-.068,.062)
        for scale,z in ((.62,.047),(1,.011)):
            verts.append((r*scale*cos(a),-.351+.83*r*scale*sin(a),z))
        p,q=1+j*2,1+((j+1)%48)*2
        faces.extend([(0,p,q),(p,p+1,q+1,q)])
        if j%2:
            w=rand.uniform(.017,.057)
            orb(b,'milk',(r+.099)*cos(a),-.351-.83*(r+.147)*sin(a),.014,w,w*.72,.014)
    b.add_raw('milk',verts,faces)
    b.build('Flour')

def storefront():
    b=B()
    # Panelled door, brass grille, kick plate and warm lamps.
    for j in range(-2,3):
        block(b,'WoodGreen' if j%2 else 'WoodGreenLit',1.48+j*.232,-2.349,.94,.227,.039,1.287)
    for x in [1.22,1.74]:
        block(b,'WoodSpruce',x,-2.375,.756,.444,.044,.712)
        block(b,'WoodGreenLit',x,-2.404,.756,.379,.043,.632)
    block(b,'BrassEdge',1.48,-2.396,.335,1.122,.043,.084)
    for i in [-1,1]:block(b,'BrassEdge',1.48,-2.431,1.903,.571,.049,.024,i*pi/4)
    for s in [-1,1]:
        x=1.48+s*.986
        block(b,'WoodHeart',x,-2.166,1.875,.135,.199,.362)
        block(b,'MetalForge',x,-2.392,2.032,.065,.412,.066)
        b.cyl('lamp',.106,.292,(x,-2.531,1.836),segs=8)
        for z in [1.682,1.991]:b.cyl('MetalVerdigris',.144,.068,(x,-2.531,z),segs=8)
        for t in [-1,1]:block(b,'MetalForge',x+t*.069,-2.617,1.835,.018,.022,.326)
        block(b,'WoodHoney',s*.974,-2.349,3.78,.053,.039,.708)
        for z in [3.461,4.107]:coin(b,'BrassEdge',s*.971,-2.386,z,.041,.039)
    for i in [-1,1]:
        block(b,'WoodHoney',0,-2.339,3.789+i*.389,1.993,.046,.042)
    for j in range(7):
        x=-1.02+(j-3)*.455
        tube(b,'CanvasPiping',[(x+.217*cos(a*pi/12),-3.232,2.399-.188*sin(a*pi/12)) for a in range(13)],.014)
    for j in range(3):
        for i in range(6):
            block(b,'BrickLoaf' if (j+i)%3 else 'BrickFire',-2.406+i*.503+(j%2)*.089,-2.12,.336+j*.167,.496,.139,.158,s=.019)
    for z in [1.46,1.989]:
        block(b,'WoodPlank',-.56,-2.333,z,1.448,.271,.063)
        for i in range(2,5):
            x=-1.955+i*.462
            orb(b,'Crust' if i%2 else 'Dough',x,-2.359,z+.143,.183,.111,.119)
            for k in [-1,0,1]:orb(b,'Score',x+k*.082,-2.462,z+.18,.014,.029,.064,.43)
    for i in range(2,4):
        x=-1.8+i*.513
        for j in [-1,0,1]:orb(b,'Score',x+j*.09,-2.514,1.082,.023,.031,.071,.39)
    fit('Cafe',b)

pastries()
table()
rack()
canopy()
hearth()
storefront()
