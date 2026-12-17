"""Regional joinery for build-world.py. Front is -Y. Dimensions in metres.

A Hall includes the roof, masonry, side and back windows. Its wall at y=-2
accepts either a trade counter or a domestic porch, without duplicating the
rest of the building in the GLB. The small badges also fit the roadside stops.
"""
from math import pi, tau, sin, cos, atan2, hypot
import bmesh

districts = ('Honey', 'Post', 'Reed', 'Dairy', 'Forge', 'Pine', 'Frost', 'Moon')
# Wall, roof glaze, high glaze, painted wood and deep trim.
paints = (
    ('FFE1A1','D88A29','EFA741','317168','75432A'),
    ('F1D2A6','A13B32','C05038','AD3730','643930'),
    ('E7D9AF','247078','408C8C','42878C','344958'),
    ('B84433','435366','5D6E79','AE3C30','623833'),
    ('BE8764','9D492B','BD6533','3F5C5D','543634'),
    ('C58A53','235752','307268','3F7155','51362A'),
    ('AB623D','D6E6F2','F3F8FD','B9312D','543A38'),
    ('B4D9D5','52639B','7A8AC0','7362A3','37465B'),
)
for name, cols in zip(districts, paints):
    for prefix, rgb in zip(('Plaster','Tile','TileSun','WoodPaint','WoodBeam'), cols):
        key=prefix+name
        mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(rgb)))

for key,rgb in {'GlassDawn':'5399A2','GlassSky':'83BFBD','GlassMid':'3C7786',
                'Pane':'376175','PaneHigh':'709DA8','PaneLow':'253F50',
                'WoodMilk':'FFF0CC','StoneBlue':'73666A','WoodPear':'DBA957'}.items():
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(rgb)))

milk='WoodMilk'
iron='MetalIron'
gold='BrassTip'
oak='WoodHoney'
dark='WoodBark'
sides=(-1,1)


class Joinery(B):
    """Small parts only need a single bevel. Preserve crisp uncut edges."""
    def box(self, key, sx, sy, sz, loc=(0,0,0), rot=(0,0,0), bevel=0):
        bm=bmesh.new()
        bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:
            v.co.x*=sx
            v.co.y*=sy
            v.co.z*=sz
        if bevel:
            bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=1,affect="EDGES")
        self._append(key,bm,loc=loc,rot=rot)

    def finish(self,name):
        o=self.build(name)
        # Split square corners, leave chamfers continuous. Weight big faces so
        # the highlight stays on the bevel instead of rolling across the wall.
        o.data.set_sharp_from_angle(angle=1.02)
        mod=o.modifiers.new("Joinery normals",'WEIGHTED_NORMAL')
        mod.keep_sharp=True
        mod.weight=70
        bpy.context.view_layer.objects.active=o
        bpy.ops.object.modifier_apply(modifier=mod.name)
        return o


def board(b,m,x,y,z,w,d,h,angle=0,s=0,tilt=0):
    block(b,m,x,y,z,w,d,h,angle,s,tilt)


def seed(b,m,x,y,z,w,d,h,angle=0):
    b.ellipsoid(m,w,d,h,(x,y,z),(0,angle,0),10,6)


def profile(b,m,points,y,d):
    n=len(points)
    vv=[(x,v,z) for v in (y-d/2,y+d/2) for x,z in points]
    ff=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    ff.extend((j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n))
    b.add_raw(m,vv,ff,True)


def rim(b,m,x,y,z,r,t,n=24):
    tube(b,m,[(x+r*cos(tau*j/n),y,z+r*sin(tau*j/n)) for j in range(n)],t,6,True)


def ray(b,m,x,z,u,v,y,d,h,extra=.02,s=.012):
    board(b,m,(x+u)/2,y,(z+v)/2,hypot(u-x,v-z)+extra,d,h,atan2(z-v,u-x),s)


def lantern(b,x,z,y=-2.47):
    board(b,iron,x,y+.11,z+.3,.08,.43,.083,s=.014)
    b.cyl('lamp',.139,.325,(x,y,z),segs=8)
    b.cone(iron,.215,.073,.14,(x,y,z+.215),segs=8)
    b.cyl(iron,.17,.074,(x,y,z-.177),segs=8)
    for j in sides:
        board(b,'BrassEdge',x+j*.108,y-.087,z,.026,.03,.323)
    seed(b,gold,x,y,z-.25,.064,.064,.07)


# The profile of the roof gives each street its own skyline.
profiles=(
    [(0,5.54),(1.39,4.91),(2.41,3.66),(3.36,2.99)],
    [(0,5.97),(1.59,5.21),(2.77,3.27),(3.39,3.02)],
    [(0,5.06),(2.18,3.65),(3.52,3.17)],
    [(0,5.73),(2.15,4.97),(3.31,2.91)],
    [(0,5.37),(1.04,5.37),(3.31,3.14)],
    [(0,6.4),(2.31,4.04),(3.46,2.61)],
    [(0,6.03),(2.67,3.6),(3.56,3.04)],
    [(0,5.59),(1.08,5.49),(2.1,5.06),(2.89,4.26),(3.28,3.05)]
)


def shingles(b,m,x,z,a,side,length,row,scallop):
    # Adjacent tabs share a course, except at the scalloped drip edge.
    # Each piece has a real thickness at the lip and an inset shadow line.
    count=7 if scallop else 6
    step=5.18/count
    seams=[-2.59]+[-2.59+(j-(row%2)*.5)*step for j in range(1,count+row%2)]+[2.59]
    for j,(v,w) in enumerate(zip(seams,seams[1:])):
        shade=m[1] if (row*7+j*13+side)%5<2 else m[0]
        back=-.074
        edge=length+.08
        base=edge-(.125 if scallop else .026)
        points=[(back,v+.008),(base,v+.008)]
        if scallop:
            points.extend([(edge-.024,v+(w-v)*.24),(edge,(v+w)*.5),(edge-.024,w-(w-v)*.24)])
        else:
            points.extend([(edge,v+.04),(edge,w-.04)])
        points.extend([(base,w-.008),(back,w-.008)])
        n=len(points)
        vertices=[]
        for h in (.055,.153):
            for u,y in points:
                t=h+.077*u/length
                vertices.append((side*(x+u*cos(a)+t*sin(a)),y,z-u*sin(a)+t*cos(a)))
        faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        faces.extend((k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n))
        b.add_raw(shade,vertices,faces,True)


def loft(b,i,beam,paint):
    # Glazed lofts, ventilation shutters, a lifting beam and fretwork.
    z=4.133
    if i==0:
        for j,(x,h) in enumerate(((0,4.522),(-.395,3.886),(.395,3.886))):
            for m,r,y in [(beam,.458,-2.067),('WoodPear',.377,-2.141),('Pane',.303,-2.186)]:
                b.cyl(m,r,.166,(x,y,h),(pi/2,0,0),6)
            board(b,milk,x,-2.283,h,.04,.046,.517)
    elif i==1:
        # Twin shuttered windows and a ledge for homing pigeons.
        for k in sides:
            x=.512*k
            board(b,beam,x,-2.068,z,.947,.236,1.173,s=.05)
            board(b,'Pane',x,-2.197,z,.721,.091,.964)
            board(b,'PaneHigh',x,-2.25,z+.314,.721,.046,.324)
            board(b,milk,x,-2.295,z,.054,.064,.978)
            board(b,milk,x,-2.296,z+.141,.738,.064,.053)
            board(b,paint,1.226*k,-2.117,z,.411,.136,1.17,s=.024)
            for j in range(5):
                board(b,'WoodWine',1.226*k,-2.215,z-.421+.211*j,.38,.102,.081,tilt=.31)
        board(b,oak,0,-2.254,3.537,2.923,.49,.123,s=.027)
        for k in sides:
            ray(b,milk,0,4.983,k*1.489,4.644,-2.288,.526,.15)
    elif i==2:
        # Rope-wrapped porthole and the painted break of a wave.
        coin(b,beam,0,-2.095,3.914,.619,.27)
        coin(b,'GlassMid',0,-2.23,3.914,.488,.095)
        rim(b,'WoodDry',0,-2.296,3.914,.512,.073)
        for j in range(8):
            a=pi*j/4
            coin(b,gold,.517*sin(a),-2.371,3.914+.517*cos(a),.031,.029)
        for sign in sides:
            tube(b,milk,[(sign*(.581+j*.198),-2.187,3.328+.087*sin(j*1.067)) for j in range(8)],.046)
    elif i==3:
        board(b,dark,0,-2.113,z,2.053,.201,1.669,s=.046)
        for j in range(8):
            board(b,'WoodBarn' if j%3 else 'WoodRed',.228*(j-3.5),-2.226,z,.219,.095,1.377,s=.022)
        for k in sides:
            board(b,milk,k*.91,-2.336,z,.116,.149,1.494)
            board(b,milk,0,-2.336,z+k*.711,1.932,.153,.126)
            ray(b,milk,-.862,z+.652*k,.862,z-.652*k,-2.307,.093,.104)
        board(b,beam,0,-2.499,5.122,.184,1.31,.192,s=.032)
        b.cyl(iron,.152,.106,(0,-2.974,4.921),(0,pi/2,0))
        tube(b,'WoodDry',[(0,-3.09,4.954),(0,-3.09,4.382)],.023)
        rim(b,gold,0,-3.09,4.279,.1,.039,12)
    elif i==4:
        coin(b,'StoneBlue',0,-2.079,z,.764,.222)
        rim(b,'BrassShade',0,-2.257,z,.616,.112)
        for j in range(12):
            a=j*pi/6
            board(b,'BrassEdge',.744*sin(a),-2.249,z+.744*cos(a),.191,.181,.205,a,s=.023)
            if j%2==0:
                ray(b,gold,0,z,.572*sin(a),z+.572*cos(a),-2.269,.098,.066)
        coin(b,'MetalForge',0,-2.341,z,.246)
        coin(b,gold,0,-2.382,z,.119)
    elif i==5:
        for k in sides:
            ray(b,beam,0,5.668,1.594*k,3.388,-2.119,.234,.218)
            ray(b,oak,0,5.621,1.594*k,3.341,-2.249,.085,.081)
        profile(b,'PaneLow',[(-1.22,3.537),(0,5.315),(1.22,3.537)],-2.139,.165)
        board(b,milk,0,-2.271,4.317,.071,.074,1.598)
        board(b,milk,0,-2.272,4.194,1.623,.074,.067)
        board(b,beam,0,-2.282,3.435,2.947,.371,.143,s=.028)
        for k in range(7):
            x=(k-3)*.371
            b.cyl('WoodCut',.083,.231,(x,-2.319,3.398),(pi/2,0,0))
    elif i==6:
        board(b,beam,0,-2.159,4.331,1.403,.28,1.404,pi/4,.045)
        board(b,milk,0,-2.311,4.331,1.187,.137,1.187,pi/4,.019)
        board(b,'Pane',0,-2.389,4.331,.972,.084,.972,pi/4)
        for j in (0,1):
            board(b,milk,0,-2.469,4.331,1.331,.076,.066,j*pi/2)
        for k in sides:
            for j in range(3):
                board(b,milk,k*(1.097+j*.31),-2.161,3.543,.189,.081,.189,pi/4,.012)
    else:
        coin(b,beam,0,-2.084,z,.944,.218)
        coin(b,'Pane',0,-2.203,z,.807,.132)
        for j in range(8):
            a=j*pi/4
            seed(b,'GlassSky' if j%2 else 'lilac',.481*sin(a),-2.274,z+.481*cos(a),.156,.067,.289,a)
        rim(b,milk,0,-2.318,z,.827,.058)
        coin(b,'lamp',0,-2.317,z,.212)
        for k in sides:
            for j in range(4):
                x=k*(1.18+.316*j)
                board(b,'GlassMid' if j%2 else 'GlassSky',x,-2.056,3.915,.269,.101,1.46-j*.123)
                board(b,milk,x,-2.151,3.92,.296,.071,.058)


def roofline(b,i,beam,paint,wall):
    pts=profiles[i]
    skin=['Tile'+districts[i],'TileSun'+districts[i]]
    # Close the gable only to the actual wall. Eaves overhang the frame.
    (u,v),(x,z)=pts[-2:]
    end=(2.81,v+(z-v)*(2.81-u)/(x-u))
    edge=pts[:-1]+[end]
    profile(b,wall,[(-2.81,2.83)]+[(-x,z) for x,z in reversed(edge[1:])]+edge+[(2.81,2.83)],0,3.99)
    for side in sides:
        row=0
        for k,((x,z),(xx,zz)) in enumerate(zip(pts,pts[1:])):
            a=atan2(z-zz,xx-x)
            l=hypot(xx-x,zz-z)
            ray(b,beam,side*x,z,side*xx,zz,0,5.1,.211,.087,.036)
            if i==7:
                for j in range(6):
                    ray(b,'GlassDawn' if (j+k)%3 else 'GlassMid',side*x,z+.147,side*xx,zz+.147,
                        (j-2.5)*.84,.843,.126,.086,.022)
                for j in range(-3,4):
                    ray(b,milk,side*x,z+.2,side*xx,zz+.2,j*.84,.083,.19,.12,.018)
                board(b,paint,x*side,0,z+.194,.125,5.22,.115,s=.024)
            else:
                count=max(1,round(l/.574))
                for j in range(count):
                    shingles(b,skin,x+(xx-x)*j/count,z+(zz-z)*j/count,a,side,l/count,row,i in (0,1,5,6))
                    row+=1
            for sy in sides:
                ray(b,beam,side*x,z-.026,side*xx,zz-.026,sy*2.561,.18,.25,.113,.03)
                ray(b,milk if i not in (4,5) else oak,side*x,z+.057,side*xx,zz+.057,sy*2.653,.124,.127,.129,.022)
        x,z=pts[-1]
        board(b,beam,side*x,0,z-.063,.21,5.33,.238,s=.049)
        board(b,'quill' if i==6 else skin[1],side*x,0,z+.109,.26,5.37,.165,s=.052)
        for y in (-2.41,-1.32,0,1.32,2.41):
            board(b,beam,side*3.04,y,z-.204,.68,.16,.19,side*.38,.027)
        if i==6:
            for j in range(17):
                y=j*.302-2.43
                seed(b,'quill',x*side,y,z+.11,.203,.25,.17+.035*sin(j*7))
                if j%3!=1:
                    b.cone('fog',.017,.067,.23+.28*cos(j)**2,(side*(x+.078),y,z-.104))
        # Timber braces support each end. The long exposed wall is finished
        # on the back as well as on the side facing the road.
        for sy in sides:
            x=side*2.67
            board(b,beam,x,sy*2.028,3.22,.205,.206,.778,s=.02)
            if i!=7 or sy==1:
                ray(b,beam,side*2.49,3.11,side*1.64,3.88,sy*2.062,.145,.154)
                board(b,beam,side*1.62,sy*2.036,3.57,.124,.175,1.039,s=.016)
    peak=pts[0][1]
    for k in range(8):
        b.cyl('quill' if i==6 else skin[k%2],.192,.691,(0,(k-3.5)*.663,peak+.161),(pi/2,0,0),12)
    for sy in sides:
        board(b,beam,0,2.051*sy,2.982,5.91,.225,.224,s=.038)
        board(b,oak if i in (0,4,5) else milk,0,2.14*sy,3.074,5.8,.098,.085,s=.018)
        if sy<0:
            loft(b,i,beam,paint)
            continue
        board(b,beam,0,2.035*sy,(peak+3)/2,.163,.135,peak-3,s=.019)
        b.cyl(beam,.507,.279,(0,2.093*sy,3.907),(pi/2,0,0),24)
        b.cyl('PaneHigh',.41,.24,(0,2.162*sy,3.907),(pi/2,0,0),24)
        rim(b,milk,0,sy*2.277,3.907,.419,.052)
        for j in (0,1):
            board(b,milk,0,2.302*sy,3.907,.804,.061,.061,j*pi/2)
    return peak


def back_window(b,beam,x,z,side=0):
    # side=0 is the rear. Split glass panes keep the interior dark at the sill.
    def put(m,u,v,h,w,d,r,s=0):
        if side:
            board(b,m,side*(2.81+v),x+u,z+h,d,w,r,s=s)
        else:
            board(b,m,x+u,2+v,z+h,w,d,r,s=s)
    put(beam,0,.07,0,1.27,.175,1.52,.044)
    put('PaneLow',0,.171,0,1.063,.057,1.319)
    put('Pane',0,.201,.165,1.065,.029,.969)
    put('PaneHigh',0,.222,.458,1.067,.021,.286)
    for h in sides:
        put(milk,h*.535,.224,0,.066,.082,1.368)
        put(milk,0,.224,h*.657,1.128,.082,.067)
    put(milk,0,.234,.021,.053,.081,1.31)
    put(milk,0,.239,.121,1.05,.071,.049)
    put(oak,0,.144,-.771,1.426,.43,.145,.027)
    put(beam,0,.144,.801,1.398,.337,.131,.027)
    for j in sides:
        put(beam,j*.44,.151,-.927,.123,.263,.177,.019)


def chimney(b,x,y,z,wide=False,snow=False):
    w=.971 if wide else .684
    board(b,'StoneBlue' if wide else 'brick',x,y,(z+3)/2,w,w,z-3,s=.054)
    for j in range(4):
        board(b,'slab' if wide else 'tile2',x+(-1)**j*w*.237,y-w/2,z-.34-j*.35,w*.39,.07,.174,s=.03)
    for h,d,m in [(0,.176,'bark'),(.149,.255,'sandstone'),(.32,.109,'quill' if snow else 'limestone')]:
        board(b,m,x,y,z+h,w+d,w+d,.147,s=.034)
    for sign in (sides if wide else [0]):
        r=.199 if wide else .231
        b.cone('rust',r*.896,r,.35,(x+sign*.24,y,z+.482),segs=12)
        b.cyl('tile',r+.039,.11,(x+sign*.24,y,z+.677))
        b.cyl(iron,r*.81,.029,(x+sign*.24,y,z+.734))


def cupola(b,base,paint,beam,h,glass=False):
    board(b,beam,0,.44,base,1.33,1.36,.21,s=.043)
    board(b,'GlassSky' if glass else milk,0,.44,base+h/2,1.091,1.103,h,s=.034)
    for sign in sides:
        for t in sides:
            board(b,paint,.527*sign,.44+.524*t,base+h*.5,.139,.151,h,s=.024)
        if not glass:
            for j in range(4):
                z=base+.242+j*.15
                board(b,beam,0,.44+sign*.569,z,.686,.129,.087,tilt=-sign*.24)
                board(b,beam,sign*.569,.44,z,.129,.686,.087,sign*.24)
    board(b,milk,0,.44,base+h,1.37,1.373,.17,s=.04)
    z=base+h+.404
    b.cone(paint,1.132,.264,.738,(0,.44,z),(0,0,pi/4),4)
    b.cyl('BrassEdge',.046,1,(0,.44,z+.673))
    seed(b,gold,0,.44,z+.446,.166,.166,.16)
    if glass:
        rim(b,gold,0,.44,z+1.08,.201,.038)
        seed(b,'lamp',0,.44,z+1.08,.114,.106,.114)
    else:
        profile(b,'rouge',[(0,z+.99),(.842,z+.823),(0,z+.616)],.44,.069)


def shell(i,key):
    b=Joinery()
    wall,beam,paint='Plaster'+key,'WoodBeam'+key,'WoodPaint'+key
    board(b,wall,0,0,1.605,5.62,4,2.748,s=.057)
    if i==2:
        # Recess the foot of the fisher's house behind rope-bound pilings.
        board(b,'WoodSpruce',0,0,.03,5.116,3.66,.87,s=.035)
        for side in sides:
            for j in range(-2,3):
                x,y=j*1.354,side*1.98
                b.cyl(beam,.204,1.131,(x,y,.129))
                for h in (.263,.353):
                    b.cyl('WoodDry',.224,.068,(x,y,h))
        board(b,oak,0,0,.551,5.89,4.366,.214,s=.039)
    else:
        board(b,'StoneBlue' if i==4 else 'StoneToe',0,0,-.128,5.825,4.225,.786,s=.067)
        board(b,'StoneCourse',0,0,.357,5.857,4.238,.24,s=.032)
        board(b,beam,0,0,.511,5.79,4.155,.121,s=.02)
        for side in sides:
            for j in range(6):
                board(b,'StoneSand' if (j+i)%3 else 'sandstone',(j-2.5)*.949,side*2.122,.32,.934,.103,.247,s=.026)
    for side in sides:
        for sy in sides:
            x,y=side*2.764,sy*1.96
            board(b,beam,x,y,1.763,.253,.253,2.602,s=.03)
            for z in (.64,2.719):
                board(b,paint if i!=3 else milk,x,y,z,.293,.289,.145,s=.025)
            if i in (4,5,6):
                for j in range(7):
                    z=.699+j*.324
                    if i==4:
                        board(b,'slab' if j%2 else 'StoneToe',x,sy*2.052,z,.36 if j%2 else .534,.207,.305,s=.025)
                    else:
                        b.cyl('WoodCut',.133,.162,(x,sy*2.118,z),(pi/2,0,0))
                        b.cyl(beam,.084,.169,(x,sy*2.121,z),(pi/2,0,0))
            back_window(b,beam,sy*.903,1.764,side)
        board(b,beam,side*2.831,0,2.919,.15,4.56,.189,s=.035)
        board(b,beam,side*2.824,0,1.707,.116,.15,2.381,s=.02)
        back_window(b,beam,side*1.483,1.764)
        board(b,beam,side*.49,2.011,1.719,.139,.159,2.308,s=.017)
        if i in (3,5,6):
            for j in range(7):
                # Battens on the dairy, log siding on the two mountain huts.
                if i==3:
                    board(b,'WoodRed',side*(.15+j*.384),2.038,1.694,.067,.097,2.28)
                    board(b,'WoodRed',side*2.854,(j-3)*.553,1.694,.096,.065,2.28)
                else:
                    m='WoodLarch' if i==6 else 'WoodOak'
                    board(b,m,side*2.763,0,.699+j*.324,.298,4.025,.325,s=.064)
                    board(b,m,0,side*1.943,.699+j*.324,5.43,.235,.325,s=.057)
        if i==7:
            for j in (-1,1):
                board(b,'GlassDawn',side*2.833,j*.926,1.663,.057,1.686,2.063)
    peak=roofline(b,i,beam,paint,wall)
    b.finish('Hall'+key)
    b=Joinery()
    if i in (1,3,7):
        cupola(b,peak+.19,'Tile'+key,beam,1.09 if i!=7 else .69,i==7)
    elif i==4:
        chimney(b,1.61,.848,6.13,True)
        chimney(b,-1.891,1.014,5.279)
    elif i==2:
        # Slender mast and a wind pennant above the net loft.
        b.cyl(dark,.076,2.12,(-.63,.25,5.38))
        for j in range(2):
            z=6.362-j*.436
            profile(b,'rouge' if j else milk,[(-.63,z),(.493-j*.311,z-.196),(-.63,z-.379)],.25,.063)
        seed(b,gold,-.63,.25,6.463,.12,.12,.12)
    else:
        chimney(b,-1.944,.628,5.42 if i==0 else 5.658,snow=i==6)
    b.finish('Crown'+key)


for i,key in enumerate(districts):
    shell(i,key)


def flower(b,x,y,z,m,r=.14):
    for j in range(5):
        a=j*tau/5
        seed(b,m,x+.56*r*sin(a),y,z+.56*r*cos(a),.34*r,.26*r,.56*r,a)
    seed(b,'nectar',x,y-.26*r,z,.333*r,.32*r,.333*r)


def planter(b,x,z,y=-2.428,colour='rosebud'):
    board(b,'WoodHeart',x,y,z,1.417,.379,.246,s=.048)
    board(b,'WoodCut',x,y,z+.081,1.469,.441,.094,s=.024)
    for j in range(5):
        u=x+.244*(j-2)
        seed(b,'ivy' if j%2 else 'sunleaf',u,y,z+.204,.194,.195,.172,j)
        if not j%2:
            flower(b,u,y-.171,z+.298,colour if j!=2 else 'petal',.121)


def door(b,x,m,wood=dark):
    # A double reveal around a round-headed panel. The nose of the first
    # step is low enough for the terrain-following foot animation.
    for j,(mat,r,y) in enumerate(((wood,.783,-2.096),(milk,.675,-2.169),(m,.603,-2.208))):
        profile(b,mat,[(x-r,.171)]+[(x-r*cos(k*pi/16),1.974+r*sin(k*pi/16)) for k in range(17)]
                +[(x+r,.171)],y,.189)
    for j in sides:
        board(b,wood,x+j*.493,-2.314,.939,.079,.045,1.331,s=.013)
        board(b,'StoneSand',x+j*.718,-2.218,.386,.24,.337,.324,s=.034)
    for z in (.36,1.316):
        board(b,wood,x,-2.327,z,1.051,.083,.103,s=.021)
    board(b,'BrassEdge',x,-2.339,1.363,.561,.112,.104,s=.024)
    for u in (-.168,.168):
        board(b,wood,x+u,-2.313,.812,.018,.033,.81)
    coin(b,'PaneLow',x,-2.309,1.973,.352,.055)
    for j in sides:
        board(b,gold,x,-2.349,1.971,.662,.041,.029,j*pi/4)
    rim(b,milk,x,-2.363,1.974,.348,.049)
    coin(b,iron,x+.4,-2.356,1.103,.104)
    seed(b,gold,x+.4,-2.435,1.103,.092,.085,.092)
    board(b,'StoneToe',x,-2.378,.034,1.864,1.147,.152,s=.042)
    board(b,'StoneSand',x,-2.309,.169,1.666,.842,.123,s=.027)


def glazing(b,x,w,paint,shutters=False):
    board(b,dark,x,-2.097,1.657,w+.206,.255,1.687,s=.052)
    board(b,'PaneLow',x,-2.235,1.663,w,.061,1.442)
    board(b,'Pane',x,-2.272,1.813,w,.031,1.114)
    board(b,'PaneHigh',x,-2.292,2.17,w,.027,.32)
    count=2 if w<1.91 else 4
    for j in range(count+1):
        board(b,milk,x-w/2+w*j/count,-2.335,1.659,.065,.079,1.494,s=.012)
    for z in (.94,1.842,2.384):
        board(b,milk,x,-2.34,z,w+.086,.081,.073,s=.013)
    board(b,oak,x,-2.285,.822,w+.284,.516,.146,s=.031)
    if shutters:
        for j in sides:
            u=x+j*(w/2+.254)
            board(b,paint,u,-2.176,1.673,.321,.149,1.498,s=.029)
            for k in range(5):
                board(b,'WoodMilk' if k in (0,4) else paint,u,-2.27,1.132+.269*k,.291,.057,.079,tilt=.287)


def valance(b,x,w,m,y=-2.099,z=2.798,n=7):
    for j in range(n):
        colour=m if j%2==0 else 'CanvasCream'
        u=x+(j-(n-1)/2)*w/n
        board(b,colour,u,y-.47,z-.132,w/n+.002,1.067,.101,s=.024,tilt=.318)
        board(b,colour,u,y-.984,z-.393,w/n,.12,.231,s=.039)
        r=w/n*.485
        coin(b,colour,u,y-.988,z-.461,r,.124)
        tube(b,'CanvasPiping',[(u-r*cos(k*pi/8),y-1.049,z-.461-r*sin(k*pi/8)) for k in range(9)],.017,5)
    for k in sides:
        u=x+k*(w/2-.122)
        tube(b,dark,[(u,y,2.194),(u,y-.79,z-.34)],.042)


def domestic(j,paint,flower_colour):
    b=Joinery()
    door(b,0,paint)
    for sign in sides:
        x=sign*1.727
        glazing(b,x,1.046 if j==0 else 1.321,paint,j==0)
        if j!=2 or sign<0:
            planter(b,x,.722,colour=flower_colour)
        else:
            # A tiny window seat with a quilted cushion.
            board(b,oak,x,-2.454,.417,1.485,.478,.143,s=.037)
            board(b,'CanvasStripe',x,-2.477,.532,1.292,.424,.139,s=.053)
            for u in sides:
                board(b,dark,x+u*.566,-2.47,.192,.139,.294,.404,s=.022)
        if j==1:
            valance(b,x,1.763,paint,n=5)
        if j==2:
            u=2.552*sign
            board(b,dark,u,-2.771,1.279,.159,.166,2.588,s=.021)
            board(b,'StoneSand',u,-2.771,.229,.291,.327,.479,s=.048)
            ray(b,oak,u,1.981,u-sign*.599,2.602,-2.771,.131,.119)
    if j==2:
        board(b,dark,0,-2.783,2.658,5.643,.182,.223,s=.026)
        for k in range(3):
            board(b,paint,0,-2.301-k*.352,2.982-k*.109,5.832,.448,.126,s=.028,tilt=.302)
        board(b,milk,0,-3.172,2.619,5.867,.108,.123,s=.02)
    elif j==0:
        for k in sides:
            ray(b,paint,0,3.302,k*1.087,2.643,-2.611,1.111,.172,.172,.032)
            ray(b,milk,0,3.292,k*1.087,2.633,-3.189,.097,.161,.182,.021)
        profile(b,dark,[(-.98,2.68),(0,3.245),(.98,2.68)],-2.937,.298)
    lantern(b,.837,2.134)
    b.finish(('PorchRose','PorchBay','PorchLog')[j])


def badge(i,key):
    b=Joinery()
    m='WoodPaint'+key
    # The badge is its own prop so the market, gate and shop can share it.
    coin(b,'WoodBeam'+key,0,0,0,.584,.145)
    coin(b,m,0,-.081,0,.516,.069)
    rim(b,gold,0,-.126,0,.513,.031)
    y=-.177
    if i==0:
        for k in sides:
            seed(b,milk,.125*k,y,.179,.116,.083,.194,.537*k)
        seed(b,'nectar',0,y-.021,-.088,.303,.101,.182)
        for k in sides:
            seed(b,iron,.093*k,y-.091,-.088,.042,.041,.162)
        seed(b,iron,-.275,y-.05,-.069,.129,.139,.136)
    elif i==1:
        board(b,milk,0,y,0,.714,.093,.468,s=.039)
        for k in sides:
            ray(b,oak,0,-.089,k*.324,.183,y-.058,.063,.032)
        coin(b,'wax',0,y-.099,-.061,.091)
    elif i==2:
        seed(b,'CanvasCream',-.08,y,0,.289,.095,.156)
        profile(b,'nectar',[(.106,0),(.344,.192),(.344,-.182)],y,.102)
        coin(b,iron,-.231,y-.092,.036,.033)
        for k in sides:
            profile(b,'nectar',[(-.139,k*.121),(.009,k*.25),(.074,k*.092)],y,.096)
    elif i==3:
        profile(b,'nectar',[(-.338,-.177),(-.317,.032),(-.242,.27),(.299,.139),(.349,-.177)],y,.13)
        for x,z,r in [(-.139,.087,.068),(.151,-.069,.062),(-.248,-.081,.04)]:
            coin(b,'BrassShade',x,y-.074,z,r,.052)
    elif i==4:
        for k in sides:
            board(b,oak,.026*k,y,-.031,.09,.081,.756,.739*k,s=.012)
            board(b,'StoneLightCap',-.224*k,y-.043,.231,.434,.114,.131,.748*k,s=.026)
        profile(b,'lamp',[(0,.181),(-.143,0),(0,-.182),(.143,0)],y-.153,.086)
    elif i==5:
        board(b,oak,0,y,-.12,.091,.094,.443)
        for j in range(3):
            r=.331-.065*j
            z=-.215+.154*j
            profile(b,'pear' if j==1 else 'milk',[(-r,z),(0,z+.269),(r,z)],y-.043*j,.063)
    elif i==6:
        for j in range(6):
            a=j*pi/3
            ray(b,milk,0,0,.359*cos(a),.359*sin(a),y,.074,.05)
            for k in sides:
                ray(b,milk,.2*cos(a),.2*sin(a),.3*cos(a+.32*k),.3*sin(a+.32*k),y,.074,.042)
        coin(b,gold,0,y-.067,0,.082)
    else:
        flower(b,0,y,0,'petal',.336)
    b.finish('Crest'+key)


def stock(b,i,m):
    if i==0:
        # Amber pots with waxed covers.
        for j in range(5):
            x=-2.013+j*.582
            z=.937
            b.cone('BrassShade',.147,.18,.26,(x,-2.5,z+.129),segs=16)
            b.cyl(milk,.185,.119,(x,-2.5,z+.138),segs=16)
            seed(b,'nectar',x,-2.5,z+.271,.186,.186,.076)
            b.cyl(m if j%2 else 'rouge',.141,.077,(x,-2.5,z+.346),segs=16)
            coin(b,'nectar',x,-2.691,z+.144,.055,.028)
    elif i==1:
        # Letter pigeonholes and a hanging brass mail slot.
        for j in range(2):
            z=1.374+j*.452
            board(b,oak,-.87,-2.48,z,2.836,.373,.075,s=.015)
            for k in range(6):
                x=-2.237+k*.547
                board(b,dark,x,-2.47,z-.218,.053,.403,.43)
                if k and (j+k)%3:
                    board(b,'letter',x-.27,-2.551,z-.216,.411,.086,.289,(-1)**k*.13,.017)
                    coin(b,'wax',x-.27,-2.603,z-.208,.062,.049)
        board(b,'WoodWine',-.827,-2.388,.592,1.11,.462,.555,s=.06)
        board(b,gold,-.827,-2.636,.647,.742,.094,.155,s=.022)
        board(b,iron,-.827,-2.688,.661,.591,.038,.067)
    elif i==2:
        for j in range(2):
            x=-2.288+.216*j
            board(b,'WoodCut',x,-2.703,1.223,.068,.086,2.267,.187,s=.017)
            seed(b,m if j else oak,x-.139,-2.713,2.027,.133,.065,.412,.187)
        # A curved line of cork floats.
        pts=[]
        for j in range(12):
            x=-1.973+.228*j
            z=1.467+.419*((j-5.5)/5.5)**2
            pts.append((x,-2.595,z))
            if j%2:
                seed(b,'rouge' if j%4==1 else 'milk',x,-2.593,z,.104,.104,.174)
        tube(b,'WoodDry',pts,.026)
        rim(b,'rouge',-.621,-2.59,1.096,.359,.092)
        for j in range(4):
            a=j*pi/2+.749
            board(b,milk,-.621+.353*cos(a),-2.59,1.096+.353*sin(a),.213,.206,.114,-a,s=.041)
    elif i==3:
        for j in range(3):
            x=-1.862+.993*j
            for k in range(2 if j==0 else 1):
                z=1.023+k*.216
                b.cyl('nectar',.276,.202,(x,-2.522,z),segs=16)
                b.cyl('wheat',.282,.062,(x,-2.522,z),segs=16)
            b.cone('BrassEdge',.158,.091,.233,(x,-2.587,1.813))
            seed(b,iron,x,-2.58,1.69,.056,.053,.069)
            tube(b,dark,[(x,-2.584,1.879),(x,-2.584,2.41)],.021)
    elif i in (5,6):
        for row in range(2):
            for j in range(6-row):
                x=-2.057+.463*j+row*.23
                z=.261+row*.397
                for mat,r,y,w in [(dark,.224,-2.33,.729),('WoodCut',.189,-2.7,.04),('WoodHeart',.078,-2.727,.016)]:
                    b.cyl(mat,r,w,(x,y,z),(pi/2,0,0))
        if i==5:
            for j in range(4):
                x=-1.959+.657*j
                b.cone('WoodDry',.106,.054,.25,(x,-2.509,1.074))
                seed(b,'rouge' if j%2 else 'brick',x,-2.514,1.209,.19,.175,.139)
                for k in sides:
                    seed(b,'milk',x+k*.079,-2.671,1.244,.03,.028,.03)
        else:
            for j in range(3):
                x=-1.898+j*.968
                seed(b,'bread',x,-2.512,1.091,.382,.197,.162)
                for k in (-1,0,1):
                    seed(b,'wheat',x+.159*k,-2.658,1.147,.034,.043,.098,.47)
    elif i==7:
        for x in (-1.775,-.647,.176):
            b.cone('tile',.15,.225,.261,(x,-2.52,1.062),segs=12)
            b.cyl('clay',.246,.074,(x,-2.52,1.192))
            for k in sides:
                seed(b,'ivy',x+k*.092,-2.52,1.326,.097,.082,.252,k*.81)
            flower(b,x,-2.619,1.511,'lilac' if x<0 else 'petal',.207)


def hearth(b):
    board(b,'StoneBlue',-.87,-2.186,1.282,2.86,.504,2.355,s=.068)
    x=-.868
    coin(b,iron,x,-2.467,1.267,.916)
    board(b,iron,x,-2.459,.94,1.83,.123,.795)
    for j in range(11):
        a=(j+.5)*pi/11
        board(b,'StoneLightCap' if j==5 else 'StoneToe',x+cos(a),-2.568,1.25+sin(a),.461,.419,.299,-a,.041)
    for k in sides:
        for j in range(3):
            board(b,'slab',x+k,-2.519,.537+j*.281,.49,.479,.276,s=.032)
    board(b,'StoneBlue',x,-2.56,.419,2.712,.581,.297,s=.046)
    for j in range(-2,3):
        u=x+j*.232
        seed(b,'tile',u,-2.568,.781,.234,.165,.191)
        seed(b,'orange',u,-2.618,1.043,.184,.136,.63-.139*abs(j),-.155+.153*j)
        seed(b,'lamp',u,-2.711,.97,.124,.139,.41-.095*abs(j),.127-.137*j)
        seed(b,'nectar',u,-2.749,.879,.115,.093,.233)
    for j in range(-3,4):
        board(b,iron,x+.215*j,-2.861,.815,.059,.058,.628)
    board(b,iron,x,-2.864,1.092,1.558,.11,.09,s=.016)


def shop(i,key):
    b=Joinery()
    m='WoodPaint'+key
    door(b,1.591,m)
    lantern(b,2.481,2.113)
    if i==4:
        hearth(b)
    else:
        glazing(b,-.87,2.847,m)
        if i in (0,1,3,7):
            valance(b,-.87,3.215,'CanvasStripe' if i==0 else m)
        else:
            for j in range(3):
                board(b,'Tile'+key,-.87,-2.212-.289*j,2.818-.103*j,3.362,.389,.128,s=.029,tilt=.351)
            board(b,milk if i==6 else dark,-.87,-2.989,2.441,3.431,.151,.164,s=.026)
            for x in (-2.387,.647):
                board(b,dark,x,-2.551,2.211,.099,.863,.098,s=.016,tilt=-.472)
        board(b,'WoodCut',-.87,-2.399,.88,3.194,.631,.11,s=.021)
        goods=Joinery()
        stock(goods,i,m)
        goods.finish('Goods'+key)
    # Two brass hangers hold the local trade badge in front of the gable.
    for u in sides:
        board(b,iron,-.98+.213*u,-3.239,3.581,.039,.043,.457)
        board(b,iron,-.98+.213*u,-2.654,3.777,.053,1.243,.058)
    b.finish('Shop'+key)


for j,(paint,tint) in enumerate((('WoodPaintReed','rosebud'),('WoodPaintPost','petal'),('WoodPaintPine','nectar'))):
    domestic(j,paint,tint)
for i,key in enumerate(districts):
    shop(i,key)
    badge(i,key)



def lookout(clock):
    b=Joinery()
    m='WoodPaintPost' if clock else 'WoodPaintReed'
    material='PlasterPost' if clock else 'oat'
    # Octagonal cap above a squared gallery, visible from every approach.
    board(b,'StoneToe',0,0,-.134,3.443,3.443,.824,s=.125)
    board(b,material,0,0,2.712,3.046,3.046,5.087,s=.091)
    for z,w,h,c in [(.34,3.434,.222,'StoneSand'),(.574,3.233,.211,'StoneCourse'),
                     (2.838,3.251,.221,dark),(3.002,3.868,.157,oak),
                     (3.117,3.963,.11,milk),(5.425,3.363,.169,dark),(5.561,3.696,.167,oak)]:
        board(b,c,0,0,z,w,w,h,s=.039)
    board(b,material,0,0,5.23,3.046,3.046,.344,s=.051)
    for j in sides:
        for k in sides:
            board(b,dark,j*1.482,k*1.482,2.968,.194,.194,4.932,s=.026)
            for z in (.777,2.6,5.217):
                board(b,oak,j*1.482,k*1.482,z,.263,.263,.175,s=.019)
            board(b,'BrassEdge',j*1.87,k*1.87,3.606,.109,.109,1.088,s=.02)
            seed(b,gold,j*1.87,k*1.87,4.161,.094,.094,.094)
        for t in range(-4,5):
            board(b,m,t*.407,j*1.873,3.496,.071,.083,.794)
            board(b,m,j*1.873,t*.407,3.496,.083,.071,.794)
        board(b,dark,0,j*1.872,3.912,3.816,.127,.119,s=.021)
        board(b,dark,j*1.872,0,3.912,.127,3.816,.119,s=.021)
        for k in range(2):
            z=1.663+k*2.756
            board(b,dark,j*1.536,0,z,.223,1.381,1.669,s=.045)
            board(b,'Pane',j*1.667,0,z,.092,1.179,1.443)
            board(b,milk,j*1.731,0,z,.074,.091,1.451)
            board(b,milk,j*1.731,0,z+.157,.075,1.207,.077)
            board(b,oak,j*1.652,0,z-.811,.398,1.516,.147,s=.021)
            for h in sides:
                board(b,m,j*1.597,h*.921,z,.149,.348,1.467,s=.023)
            board(b,dark,0,1.563,z,1.22,.153,1.59,s=.042)
            board(b,'PaneHigh',0,1.648,z,1.052,.088,1.356)
            board(b,milk,0,1.715,z,.086,.096,1.353)
            board(b,milk,0,1.723,z+.131,1.089,.097,.083)
        for z in (1.28,1.92):
            ray(b,m,j*.015,z-.347,j*1.283,z+.345,1.559,.133,.102)
    if clock:
        coin(b,dark,0,-1.589,4.566,.991,.205)
        coin(b,'milk',0,-1.725,4.566,.874,.094)
        rim(b,gold,0,-1.783,4.566,.888,.061)
        for j in range(12):
            a=j*pi/6
            board(b,iron,.731*sin(a),-1.812,4.566+.731*cos(a),.067,.065,.14,a)
        ray(b,iron,0,4.566,.49,5.06,-1.862,.072,.076)
        ray(b,iron,0,4.566,-.362,4.826,-1.868,.083,.092)
        coin(b,gold,0,-1.933,4.566,.117)
    else:
        coin(b,oak,0,-1.734,4.571,.549,.61)
        coin(b,iron,0,-2.021,4.571,.359,.431)
    for k in range(3):
        r=2.164-k*.562
        b.cone(m if k%2==0 else 'TilePost' if clock else 'TileReed',r,r-.73,.823,(0,0,6.002+k*.673),(0,0,pi/8),8)
        b.cone('BrassEdge' if k==0 else dark,r+.043,r,.083,(0,0,5.613+k*.673),(0,0,pi/8),8)
    b.cyl(gold,.061,.801,(0,0,8.026))
    seed(b,gold,0,0,7.836,.252,.252,.291)
    profile(b,'CanvasStripe' if clock else 'WoodPaintPost',[(0,8.43),(.899,8.213),(0,8.046)],0,.049)
    # Reuse the arched door and bring it forward to the gallery wall.
    board(b,dark,0,-1.787,1.402,1.913,.639,2.681,s=.059)
    board(b,milk,0,-1.757,2.743,2.14,1.166,.141,s=.026)
    door(b,0,m)
    lantern(b,-1.033,1.982,-2.132)
    b.finish('WatchDial' if clock else 'WatchMill')


def pavilion():
    b=Joinery()
    for side in sides:
        x=2*side
        board(b,dark,x,0,1.772,.265,.331,3.61,s=.048)
        board(b,'StoneToe',x,0,.208,.534,.56,.695,s=.052)
        board(b,'StoneSand',x,0,.558,.576,.604,.151,s=.039)
        board(b,oak,x,0,2.952,.433,.491,.177,s=.021)
        for z in (.694,2.642,3.167):
            board(b,'BrassEdge',x,0,z,.311,.382,.115,s=.017)
        ray(b,oak,x,2.429,side*1.04,3.382,0,.229,.162)
        board(b,dark,x,0,3.324,.204,1.494,.163,s=.022)
        for j in range(3):
            board(b,'WoodGreen' if j%2 else 'WoodGreenLit',0,side*(.174+j*.253),3.968-j*.145,
                  5.344,.397,.148,s=.019,tilt=-side*.51)
        board(b,'WoodSpruce',0,side*.862,3.562,5.382,.171,.197,s=.036)
        board(b,'WoodDry',0,side*.956,3.562,5.399,.071,.081,s=.012)
        lantern(b,x,2.289,-.41)
        for sign in sides:
            board(b,oak,side*2.689,.445*sign,3.788,.137,1.139,.163,s=.021,tilt=-sign*.51)
    board(b,dark,0,0,3.431,5.032,.399,.251,s=.029)
    board(b,'WoodGreen',0,0,4.141,5.532,.323,.189,s=.048)
    b.finish('Bower')


lookout(False)
lookout(True)
pavilion()

def apron(deck):
    b=Joinery()
    if deck:
        for j in range(14):
            x=(j-6.5)*.42
            board(b,(oak,'WoodOak','WoodPlank')[j%3],x,-2.902,.026,.41,1.336,.119,s=.02)
            for y in (-2.493,-3.401):
                b.cyl(iron,.024,.033,(x,y,.084),segs=6)
    else:
        for j in range(3):
            for k in range(6):
                x=(k-2.5)*.937+(j%2)*.342
                y=-2.439-j*.453
                m=['StoneCourse','StoneSand','sandstone','StoneToe'][(k*3+j+j*k)%4]
                board(b,m,x,y,.007,.92,.446,.091,s=.033)
    b.finish('DoorDeck' if deck else 'DoorPavers')


apron(True)
apron(False)
