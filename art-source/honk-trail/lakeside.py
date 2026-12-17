"""Lakeside kit in metres. Boat pivots on the waterline, bow towards -Y."""
from random import Random
from math import pi, tau, sin, cos, sqrt

for key,code in {
    'WoodMarine':'1C6569','WoodTide':'398682','WoodDeep':'1E4650',
    'WoodKeel':'784733','WoodDory':'D99F61','WoodWorn':'B98254','WoodSpar':'CB8D4D',
    'CanvasRope':'E5C184','CanvasBuoy':'EE5642','CanvasSail':'FFF1CE','MetalSalt':'526665',
    'LilyWater':'378965','LilyShade':'267761','LilySpring':'78AF48',
    'PetalLake':'FC989B','PetalPearl':'FFF3D5','PetalRose':'CE5371',
    'ReedTip':'934B2D','ReedGold':'DA8F3A','LeafRush':'649540','LeafLake':'3F7D44',
    'LeafOchre':'BCC554','StrawBase':'9C592E','StrawBlade':'DBA555','StrawTip':'ECC876',
    'StrawStem':'BF8448','EnamelFish':'328A93','EnamelFin':'EF8946'
}.items():
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(code)))

def spot(b,m,x,y,z,w,d,h,a=0,tilt=0):
    b.ellipsoid(m,w,d,h,(x,y,z),(tilt,0,a),10,6)

def plank(b,m,x,y,z,w,d,h,a=0,bevel=.011):
    b.box(m,w,d,h,(x,y,z),(0,0,a),bevel)

def cord(b,m,p,r,loop=False):
    tube(b,m,p,r,6,loop)

def mooring():
    b=B()
    for s in (-1,1):
        plank(b,'WoodKeel',0,s*.659,-.188,3.43,.152,.263)
        for j,x in enumerate([-1.507,-.137,1.204]):
            y=s*.787
            top=.54 if s==1 else .365
            b.cyl('WoodHeart',.109,top+.893,(x,y,(top-.893)/2),segs=14)
            b.cyl('WoodDory',.106,.021,(x,y,top),segs=14)
            b.cyl('WoodWorn',.071,.016,(x,y,top+.009),segs=14)
            b.cyl('MetalSalt',.118,.081,(x,y,top-.059),segs=14)
            for i in range(3):circle(b,'CanvasRope',x,y,top-.13-i*.035,.116,.021,14)
            if j<2 and s==1:
                cord(b,'CanvasRope',[(x+1.36*i/12,y+.028*sin(i*pi/12),.366-.171*sin(i*pi/12)) for i in range(13)],.028)
    for i in range(13):
        x=(i-6)*.257
        plank(b,['WoodSpar','WoodDory','WoodWorn','WoodHoney','WoodDory'][i%5],
              x,0,-.065,.251,1.762+.053*sin(4*i),.128,.006*sin(i),.015)
        for s in [-1,1]:
            b.cyl('MetalSalt',.017,.009,(x,s*.651,.001),segs=8)
    # The coils and a painted life ring leave the boarding gap on the west open.
    for i in range(3):
        circle(b,'CanvasRope',-.952,.431,.039+.009*i,.106+.044*i,.023,22)
    cord(b,'CanvasRope',[(-.76,.42,.052),(-.68,.256,.031),(-.514,.32,.029),(-.349,.649,.034)],.021)
    x,y,z=-.127,-.925,-.004
    for j in range(8):
        cord(b,'CanvasSail' if j%2 else 'CanvasBuoy',
             [(x+.261*cos((j+t/5)*pi/4),y,z+.261*sin((j+t/5)*pi/4)) for t in range(6)],.076)
    cord(b,'CanvasRope',[(x+.33*cos(i*tau/32),y+.021,z+.33*sin(i*tau/32)) for i in range(32)],.013,True)
    for s in [-1,1]:
        cord(b,'CanvasRope',[(x+s*.106,-.784,.213),(x+s*.076,-.959,.289),(x+s*.056,-1,.21)],.022)
    b.build('TimberPier',smooth=False)

def dory():
    b=B()
    # Sheer, flare and taper change along the keel. Strakes share their seams.
    n=28
    def shell(j,scale,h):
        a=j*tau/n
        r=cos(a)
        return (.774*scale*sin(a)*(1-.198*r-.22*r*r),-1.516*r*(.76+.24*scale),
                h+(.127*r*r+.064*r)*(.66+.34*scale))
    def strake(mat,low,high):
        pts=[shell(j,*row) for j in range(n) for row in (low,high)]
        faces=[(2*j,(2*j+2)%(n*2),(2*j+3)%(n*2),2*j+1) for j in range(n)]
        b.add_raw(mat,pts,faces)
    bands=[(.39,-.196),(.795,.015),(.906,.139),(.965,.235),(.978,.267),(1,.334),(.91,.347),(.766,.106)]
    for j,m in enumerate(['WoodDeep','WoodMarine','WoodTide','CanvasSail','WoodMarine','WoodDory','WoodKeel']):
        strake(m,bands[j],bands[j+1])
    for k in [1,2,5,6]:
        cord(b,'WoodDory' if k>2 else 'WoodDeep',[shell(j,*bands[k]) for j in range(n)],.036 if k>2 else .013,True)
    for j in range(-6,7):
        y=.181*j
        w=1.223*sqrt(max(.1,1-(y/1.348)**2))*(1+.14*y)
        plank(b,'WoodPlank' if j%3==0 else 'WoodWorn',0,y,.113,w,.174,.064,bevel=.009)
    for s in (-1,1):
        for j in [-.91,-.42,.42,.91]:
            w=.706*sqrt(1-(j/1.483)**2)*(1+.14*j)
            cord(b,'WoodOak',[(s*w*.64,j,.13),(s*w*.85,j,.175),(s*w,j,.341)],.03)
        plank(b,'WoodDory',0,s*.786,.339,1.139+s*.152,.243,.091,bevel=.024)
        for x in (-.39,.39):b.cyl('MetalSalt',.021,.012,(x,s*.786,.388),segs=10)
        # Resting oars, with narrow leather wraps and carved blades.
        cord(b,'WoodDry',[(s*.768,-.983,.425),(s*.913,1.063,.412)],.034)
        cord(b,'WoodKeel',[(s*.83,-.152,.42),(s*.85,.144,.42)],.043)
        spot(b,'WoodDory',s*.912,.947,.413,.091,.327,.034,-s*.073)
        plank(b,'BrassEdge',s*.78,0,.371,.125,.073,.094)
    plank(b,'WoodDory',0,0,.333,1.361,.704,.093,bevel=.021)
    for s in (-1,1):plank(b,'WoodHoney',0,s*.245,.383,1.333,.013,.009,bevel=0)
    cord(b,'CanvasRope',[(-.111,-1.337,.477),(-.119,-1.491,.564),(0,-1.564,.586),(.089,-1.475,.572),(.129,-1.364,.479)],.026)
    for i in range(3):circle(b,'CanvasRope',.032,.865,.406+.013*i,.098+.029*i,.017,18)
    b.build('Boat')

def pads():
    b=B()
    for i,(x,y,r) in enumerate([(0,0,.356),(-.427,.159,.28),(.471,.239,.296),
                                (.351,-.285,.218),(-.262,-.34,.159),(-.591,-.253,.104)]):
        h=.042-.004*i
        phase=i*1.997
        pts=[(x,y,h)]
        for j in range(21):
            a=phase+.153+j*(tau-.306)/20
            w=r*(1+.039*sin(4*a))
            pts.append((x+cos(a)*w,y+sin(a)*w*.91,h+.016+.009*sin(3*a)))
        b.add_raw(['LilyWater','LilyShade','LilySpring'][i%3],pts,[(0,k,k+1) for k in range(1,21)])
        for j in [2,7,11,15,20]:
            u,v,z=pts[j]
            cord(b,'LilySpring',[(x,y,h+.004),(.3*x+.7*u,.3*y+.7*v,.3*h+.7*z+.004)],.005)
        spot(b,'FoamGlimmer',x+.13*r,y+.37*r,h+.023,.018,.018,.011)
    for x,y,k in [(0,0,1),(-.521,.124,.53)]:
        for j in range(3):
            for i in range(8):
                a=(i+.49*j)*pi/4
                r=(.143-.033*j)*k
                spot(b,['PetalRose','PetalLake','PetalPearl'][j],x-r*sin(a),y+r*cos(a),
                     .065+(.036+.044*j)*k,.071*k,(.134-.014*j)*k,.033*k,a,.28+.31*j)
        spot(b,'nectar',x,y,.074+.127*k,.073*k,.073*k,.054*k)
    b.build('Lily')

def nest():
    b=B()
    # The nest rests on a low willow raft in the lee of the bank.
    turn(b,'WoodKeel',[(.69,-.614),(1.194,-.462),(1.419,-.088),(1.374,-.036),(0,-.024)],32)
    turn(b,'StrawBase',[(1.372,-.071),(1.433,.059),(1.301,.167),(1.14,.068),(.86,.012),(0,.007)],36)
    for j in range(15):
        r=.048+.077*j
        cord(b,['StrawTip','StrawBlade','StrawStem'][j%3],
             [(r*cos(a),r*sin(a),-.012+.024*r+.008*sin(a*6+j)) for a in [k*tau/44 for k in range(44)]],.046,True)
    for j in range(5):
        for t in (0,pi):
            pts=[]
            for i in range(96):
                a=i*tau/96
                r=1.382-j*.042+.019*sin(7*a)+.031*cos(15*a+t)
                z=-.015+j*.044+.027*sin(15*a+t)+.048*sin(a)
                pts.append((r*cos(a),r*sin(a),z))
            cord(b,'StrawStem' if t else 'StrawBlade',pts,.052,True)
    for j in range(56):
        a=j*tau/56
        r=1.34+.077*sin(j*7)
        spot(b,'StrawTip' if j%2 else 'StrawStem',r*cos(a),r*sin(a),
             .163+.062*sin(a),.198,.048,.047,a+.349*sin(j),.143)
    for i in range(5):
        a=1.66+.21*i
        spot(b,'petal' if i%2 else 'oat',1.111*cos(a),1.111*sin(a),.156,.175,.084,.053,a+.396)
    b.build('Nest')

def rush():
    b=B()
    for j in range(12):
        a=j*2.397
        v=[]
        h=.49+.33*sin(j*3.9)**2
        for i in range(7):
            f=i/6
            r=.047+.166*f+.317*f*f
            w=[.018,.048,.064,.072,.062,.041,.008][i]
            for side in (-1,0,1):
                v.append((r*cos(a)+side*w*sin(a),r*sin(a)-side*w*cos(a),
                          -.041+h*f-.299*f**3+.019*(1-abs(side))))
        faces=[(k,k+1,k+4,k+3) for t in range(6) for k in [t*3,t*3+1]]
        b.add_raw(['LeafRush','LeafLake','LeafOchre'][j%3],v,faces)
    for j in range(3):
        a=j*2.04
        x=.165*cos(a);y=.165*sin(a);z=.739+.133*j
        cord(b,'LeafRush',[(0,0,-.097),(x*.46,y*.46,z*.54),(x,y,z+.211)],.018)
        spot(b,'ReedTip' if j else 'ReedGold',x,y,z+.086,.049,.047,.152,a-pi/2,.13)
        spot(b,'StrawBlade',x*1.13,y*1.13,z+.239,.013,.013,.034)
    b.build('Rush')

def tackle():
    b=B()
    b.cyl('WoodOak',.091,.911,(0,0,.256),segs=12)
    for i in range(4):circle(b,'CanvasRope',0,0,.443+.032*i,.102,.019,14)
    cord(b,'WoodHeart',[(.159,0,.314),(-.163,0,.916)],.062)
    path=[(-.154-1.36*j/12,0,.916+1.27*sin(j/12*1.686)) for j in range(13)]
    tube(b,'WoodDry',path,[.038-.0022*j for j in range(13)],8)
    for j in (1,5,9,12):
        x,y,z=path[j]
        spot(b,'MetalForge',x,y,z,.047,.046,.047)
    for m,r,y in [('MetalSalt',.13,-.081),('BrassEdge',.092,-.133),('WoodHeart',.052,-.17)]:
        coin(b,m,-.077,y,.811,r,.062)
    cord(b,'CanvasSail',[path[-1],(-1.487,0,1.15),(-1.537,0,-.056)],.007)
    spot(b,'CanvasBuoy',-1.537,0,-.056,.071,.071,.111)
    spot(b,'CanvasSail',-1.537,0,.008,.069,.069,.064)
    b.build('Rod')
    b=B()
    spot(b,'EnamelFish',0,0,.168,.348,.126,.158)
    spot(b,'oat',-.006,-.018,.108,.306,.113,.091)
    for s in [-1,1]:
        b.ellipsoid('EnamelFin',.121,.039,.067,(-.366,0,.163+s*.052),(0,s*.543,0),10,6)
        spot(b,'China',.212,s*.104,.203,.049,.026,.051)
        spot(b,'night',.221,s*.119,.203,.036,.019,.035)
        for j in range(4):
            spot(b,'mint',-.206+.076*j,s*.097,.223+.029*sin(j),.019,.015,.019)
    spot(b,'EnamelFin',-.054,0,.311,.127,.029,.061)
    b.build('Trout')

mooring()
dory()
pads()
nest()
rush()
tackle()
