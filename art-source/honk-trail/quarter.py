"""The eight trading places. Front elevation in game metres, looking down -Z.
Origin is the visitor's mark. The posts straddle a clear through route.
The moving tool is a separate mesh with a local pivot, also used in the editor.
"""
from math import sin, cos, atan2, hypot, tau
import random
from mathutils import Vector

styles = ['Honey','Post','Reed','Dairy','Forge','Pine','Frost','Moon']
paints = ['nectar','brick','pond','tile','rust','spruce','denim','lilac']
for key, colour in {'WoodAsh':'604135','WoodElm':'ad693c','WoodPeel':'e7ac65',
                    'RockBlue':'686679','RockVein':'96857b','RockShadow':'534e5a',
                    'GlassRime':'98d8e4','TileSea':'317276','TileIndigo':'444264',
                    'LeafCold':'457359','Lamp':'ffdb81','CopperPatina':'5ea89a',
                    'ClothWine':'ac3a37'}.items():
    if key not in mats:
        mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(colour)))

def slab(b,m,x,y,z,w,h,d,r=.035,a=0):
    block(b,m,x,-z,y,w,d,h,-a,r)

def oval(b,m,x,y,z,w,h=None,d=None,a=0):
    b.ellipsoid(m,w,d or w,h or w,(x,-z,y),(0,-a,0),10,6)

def post(b,m,x,y,z,r,h,r2=None):
    b.cone(m,r,r if r2 is None else r2,h,(x,-z,y),segs=14)

def beam(b,m,x,y,u,v,z,w=.12,d=.12):
    slab(b,m,(x+u)/2,(y+v)/2,z,hypot(u-x,v-y)+.038,w,d,.019,atan2(v-y,u-x))

def pipe(b,m,x,y,z,u,v,k,r,r2=None):
    vec=Vector((u-x,z-k,v-y))
    b.cone(m,r,r if r2 is None else r2,vec.length,((x+u)/2,-(z+k)/2,(y+v)/2),
           vec.to_track_quat('Z','Y').to_euler(),segs=9)

def arc(b,m,x,y,z,r,t,n=24,start=0,end=tau):
    for j in range(n):
        a=start+(end-start)*j/n
        h=a+(end-start)/n
        pipe(b,m,x+r*cos(a),y+r*sin(a),z,x+r*cos(h),y+r*sin(h),z,t)

def corner(b,x,y,z):
    oval(b,'brass',x,y,z,.062,.062,.03)

def roof(b,m,x,y,z,w,d,h):
    # Hand-laid copper or clay tiles. The last two rows kick up at the eaves.
    for sign in [-1,1]:
        for row in range(4):
            a=row/4
            u=x+sign*w*.5*a
            v=y+h*(1-a)**1.54
            k=x+sign*w*.5*(a+.25)
            l=y+h*(.75-a)**1.54
            for t in range(7):
                beam(b,m if (t+row)%5 else 'brass' if row==3 else m,
                     u,v,k,l,z+d*(t-3)/7,.156,d/7+.018)
            beam(b,'WoodPeel',u,v-.132,k,l-.132,z+d/2-.02,.14,.14)
        slab(b,'WoodAsh',x+sign*w*.47,y-.17,z,.21,.24,d+.17)
    pipe(b,'brass',x,y+h+.08,z-d*.58,x,y+h+.08,z+d*.58,.15)
    oval(b,'brass',x,y+h+.08,z+d*.58,.186)

def lantern(b,x,y,z,c):
    post(b,'WoodAsh',x,y+.437,z,.042,.437)
    oval(b,'Lamp',x,y,z,.252,.346,.249)
    for s in [-1,1]:
        post(b,c,x,y+s*.284,z,.17,.087)
    for j in range(5):
        a=tau*j/5
        pipe(b,'WoodAsh',x+cos(a)*.208,y-.21,z+sin(a)*.208,x+cos(a)*.208,y+.21,z+sin(a)*.208,.017)
    post(b,'ClothWine',x,y-.47,z,.07,.234,.028)

def leaves(b,x,y,z,k):
    for j in range(k):
        a=j*2.4
        oval(b,['laurel','mossy','sunleaf'][j%3],x+sin(a)*.2,y+.138*cos(a),z+cos(a)*.182,
             .112,.287,.09,sin(a)*1.07)

def strata(b,x,y,z,r,h,phase,winter=False):
    # Match the strike of adjacent beds, retaining a broken edge and an undercut.
    for level in range(4):
        rows=[]
        for k,f in enumerate([.84,1,.93,.71]):
            ring=[]
            for j in range(11):
                a=tau*j/11
                d=r*f*(.87+.09*sin(3*a+phase)+.087*cos(5*a+phase+level*.4))*(1-.054*level)
                u=cos(a)*d
                ring.append((x+u+.069*level,-z+sin(a)*d*.87,y+h*(level+[0,.13,.78,1.06][k])/4+.1*u))
            rows+=ring
        faces=[tuple(range(10,-1,-1)),tuple(range(33,44))]
        for l in range(3):
            for j in range(11):
                q=l*11+j;t=l*11+(j+1)%11
                faces.append((q,t,t+11,q+11))
        b.add_raw(['RockShadow','RockBlue','RockVein','fog' if winter else 'sandstone'][level],rows,faces,True)
    oval(b,'quill' if winter else 'mossy',x+.179,y+h,z,r*.66,h*.098,r*.58)

def stand(b,i):
    c=paints[i]
    for sign in [-1,1]:
        x=2.46*sign
        if i in (3,5,6,7):continue
        for u in [-.55,.55]:
            slab(b,'RockBlue',x,.12,-1.82+u,.84,.63,.83,.109)
            slab(b,'WoodAsh',x,2.05,-1.82+u,.424,3.82,.43)
            for y in [.58,2.79,3.21]:
                slab(b,c,x,y,-1.82+u,.502,.172,.501)
                corner(b,x,y,-1.539+u)
        beam(b,'WoodElm',x,2.22,x-sign*.96,3.3,-1.27,.213,.27)
    if i not in (3,5,6,7):
        for u in [-2.38,-1.26]:
            slab(b,'WoodAsh',0,3.45,u,6.72,.382,.418)
            slab(b,'WoodPeel',0,3.29,u,6.85,.067,.448)
        for j in range(15):
            slab(b,'WoodElm',.43*(j-7),3.72,-1.82,.411,.15,2.09,.016)

def build(i,key):
    b=B()
    stand(b,i)
    c=paints[i]
    if i==0:  # screw press, wind drive and stacked wicker skeps
        roof(b,'tile',0,5.02,-1.82,6.91,2.85,1.48)
        for s in [-1,1]:
            beam(b,'WoodElm',2.28*s,3.78,2.28*s,4.91,-1.42,.22,.21)
            beam(b,'WoodPeel',2.28*s,4.78,1.37*s,3.75,-1.42,.13,.12)
            for j in range(5):
                post(b,'straw',s*2.81,.83+j*.171,-.49,.49-.017*j*j,.18)
                post(b,'WoodElm',s*2.81,.781+j*.171,-.49,.495-.017*j*j,.045)
            oval(b,'WoodAsh',s*2.81,1.029,.006,.142,.092,.052)
            slab(b,'WoodAsh',s*2.81,.59,-.49,1.19,.165,1.04)
            for x in [-.32,.32]:post(b,'timber',s*2.81+x,.276,-.49,.077,.588)
        for j in range(7):
            oval(b,'orange' if j%2 else 'nectar',1.55+.213*(j%3),3.94+.167*(j//3),-1.12,.162)
        for j in range(8):post(b,'brass',0,3.89+j*.147,-1.51,.235,.067)
        beam(b,'WoodPeel',-1.06,4.63,1.06,4.63,-1.42,.2,.24)
        pipe(b,'WoodAsh',0,4.56,-1.92,0,4.56,-.48,.223)
    elif i==1: # covered mountain post office, letter cubbies
        roof(b,'TileIndigo',0,4.43,-1.78,7.69,3.09,1.15)
        for j in range(-6,7):
            x=j*.5
            slab(b,'brick',x,4.08,-1.85,.16,.93,1.64)
            if j%2:
                lantern(b,x,2.66,-1.03,c)
        for s in [-1,1]:
            x=s*2.64
            slab(b,'WoodAsh',x,1.45,-.96,1.31,1.74,.61)
            for j in range(4):
                y=.873+j*.376
                slab(b,'cedar',x,y-.134,-.638,1.32,.073,.149)
                slab(b,'oak',x,y,-.627,.067,.363,.086)
                for k in [-1,1]:
                    slab(b,'canvas' if j%3 else 'butter',x+k*.304,y,-.561,.418,.164,.143,.013,k*.093)
                    oval(b,'ClothWine',x+k*.304,y,-.481,.053,.053,.035)
    elif i==2: # nets out to dry below the watchman's lantern room
        roof(b,'TileSea',0,4.76,-1.8,7.24,3.09,1.423)
        for j in range(-3,4):
            x=j*.55
            slab(b,'Lamp' if j in (-1,0) else 'window',x,4.22,-1.88,.522,.94,.116)
            slab(b,'timber',x+.264,4.22,-1.723,.066,1.02,.122)
        for y in [3.95,4.58]:slab(b,'WoodPeel',0,y,-1.693,4.11,.055,.11)
        for s in (-1,1):
            lantern(b,1.74*s,2.61,-.972,'tile')
            for j in range(7):
                x=2.004+.178*j
                pipe(b,'canvas',x*s,2.27,-.943,(x+.42)*s,.76,-.708,.018)
                pipe(b,'canvas',(x+.42)*s,2.27,-.943,x*s,.76,-.708,.018)
                oval(b,'tile' if j%2 else 'canvas',s*(x+.22),2.34,-.94,.091)
            for j in range(4):
                post(b,'WoodElm',s*3.11,.23+j*.109,-.39,.399,.113)
            leaves(b,s*3.31,.34,-.32,8)
        slab(b,'WoodAsh',0,6.24,-1.72,.13,1.28,.16)
        slab(b,'ClothWine',.41,6.53,-1.72,.8,.334,.069)
    elif i==3: # the wind carved gate
        for s in [-1,1]:
            strata(b,2.57*s,-.24,-1.81,1.11,3.59,.71*s)
            strata(b,3.23*s,-.17,-1.35,.77,1.19,1.04*s)
            for j in range(3):
                slab(b,'sandstone' if j%2 else 'slab',(2.42-j*.442)*s,3.25+j*.38,-1.82,1.61,1.091,1.85,.34,.09*s)
            leaves(b,s*2.81,3.87,-1.4,7)
        strata(b,0,3.65,-1.81,2.011,1.02,2.8)
        for j in range(-5,6):
            y=2.83+.017*j*j
            beam(b,'WoodAsh',j*.434,y,(j+1)*.434,2.83+.017*(j+1)**2,-.91,.034,.043)
            if j:slab(b,'petal' if j%2 else c,.434*j,y-.184,-.91,.297,.381,.04,.018)
    elif i==4: # rail trestle, interrupted sleepers and derailed ore hopper
        for x in [-3.25,-2.19,2.19,3.25]:
            beam(b,'RockShadow',x,0,x*.64,6.23,-1.83,.24,.39)
        for s in [-1,1]:
            for j in range(3):
                y=1.57*j+.07
                beam(b,'rust',s*3.19,y,s*1.78,y+1.58,-1.098,.147,.102)
            for j in range(3):
                slab(b,'RockBlue',s*2.86,.317+j*.441,-.487,1.55-j*.24,.37,.62,.061,j*.162)
            leaves(b,s*2.45,.474,-.059,7)
        slab(b,'RockShadow',0,6.27,-1.8,5.65,.3,.48)
        for j in range(-7,8):
            if j in (3,5):continue
            slab(b,'WoodElm',j*.51,3.97,-1.85,.32,.18,2.44,.026,.21 if j==4 else 0)
        for k in (-1.1,-2.27):slab(b,'RockBlue',-.93,4.131,k,6.033,.166,.147)
        slab(b,'rust',-1.97,4.99,-1.71,1.93,1.137,1.17,.11,-.29)
        for x in [-2.45,-1.37]:
            coin(b,'RockShadow',x,1.079,4.47,.32,.17)
            coin(b,'brass',x,.973,4.47,.128,.19)
        for j in range(8):
            oval(b,'nectar' if j%3 else 'rust',-2.6+.176*j,5.64-.068*j,-1.65,.304,.352,.26)
        for j in range(4):slab(b,'nectar' if j%2 else 'night',2.93,.52+j*.32,-.13,.77,.253,.188,.037,.32)
        pipe(b,'brass',.94,6.32,-1.81,.94,6.32,-.57,.29)
    elif i==5: # living pillars and a fruiting shelf
        for s in (-1,1):
            x=2.57*s
            post(b,'bark',x,2.63,-1.86,.851,5.86,.47)
            for j in range(7):
                a=tau*j/7
                pipe(b,'timber',x+1.21*sin(a),-.161,-1.83+1.06*cos(a),x,2.32,-1.83,.231,.194)
                u=x+.752*sin(a)
                z=-1.87+.677*cos(a)
                y=.571+j*.36
                oval(b,'butter',u,y,z,.411,.079,.427)
                oval(b,'rust' if j%2 else 'tile',u,y+.081,z,.43,.117,.453)
                oval(b,'canvas',u+.17,y+.186,z+.1,.068,.028,.071)
                oval(b,'fern' if j%2 else 'LeafCold',x+.829*sin(a),5.37+.403*cos(a),z,.986,.811,1.043)
            leaves(b,x,.26,-1,9)
        slab(b,'timber',0,3.333,-1.85,6.14,.37,2.68)
        slab(b,'cedar',0,4.23,-1.97,2.89,1.72,1.746)
        roof(b,'spruce',0,4.93,-1.859,4.009,2.664,1.75)
        coin(b,'WoodAsh',0,1.06,4.25,.689,.25)
        coin(b,'Lamp',0,.922,4.25,.558,.079)
        for x in (-.22,.22):slab(b,'timber',x,4.25,-.83,.068,1.052,.068)
        for j in range(-5,6):post(b,'oak',j*.474,3.74,-.614,.057,.794)
        slab(b,'WoodPeel',0,4.122,-.623,5.23,.089,.116)
        lantern(b,-1.2,2.53,-.76,'brass')
    elif i==6: # buried cable-station
        for s in [-1,1]:
            strata(b,2.45*s,-.318,-1.82,1.26,2.41,s*2,True)
            for j in range(5):
                x=s*(2.021+j*.298)
                h=2.56+1.082*sin(j*1.7)+j*.679
                b.cone('GlassRime' if j%2 else 'fog',.576,.132,h,(x,1.818,h*.5-.062),(0,.082*j*s,0),segs=6)
                oval(b,'quill',x+.048*j*h*s,h-.095,-1.818,.216,.161,.206)
        slab(b,'denim',0,3.45,-1.81,5.853,.426,1.83)
        slab(b,'quill',0,3.73,-1.825,5.963,.241,2.029,.111)
        for j in range(-6,7):
            b.cone('GlassRime',.028,.148,.73+.26*sin(j*3),(j*.402,.878,3.19),segs=7)
        post(b,'brick',0,4.469,-1.81,1.412,1.526,1.206)
        for j in range(14):
            a=tau*j/14
            x=sin(a)*1.258
            z=-1.81+cos(a)*1.258
            slab(b,'Lamp' if j%4 else 'pond',x,4.68,z,.322,.48,.315)
        oval(b,'quill',0,5.189,-1.81,1.57,.969,1.596)
        post(b,'brass',0,6.207,-1.81,.068,1.39)
        oval(b,'brass',0,6.97,-1.81,.144)
    else: # lunar armillary and split marble stair
        for s in [-1,1]:
            x=2.54*s
            post(b,'limestone',x,1.793,-1.8,.461,3.949,.349)
            for j in [0,.326,2.961,3.31,3.664]:
                post(b,'TileIndigo' if j==2.961 else 'brass',x,j,-1.81,.627,.224)
            oval(b,'lilac',x,4.011,-1.81,.386)
            leaves(b,x,.442,-1.236,9)
        for j in range(15):
            a=pi*j/14
            slab(b,'TileIndigo' if j%4 else 'limestone',2.438*cos(a),3.337+2.438*sin(a),-1.829,.727,.529,.773,.063,a)
            corner(b,2.438*cos(a),3.337+2.438*sin(a),-1.406)
        arc(b,'brass',0,3.341,-1.411,2.178,.043,26,0,pi)
        slab(b,'brass',0,3.163,-1.856,4.958,.189,.348)
        for j in range(-2,3):lantern(b,j*.777,2.594,-1.27,c)
    b.build('Yard'+key,smooth=False)
    # Moving tools. Placement and rotation axes are shared with district-view.
    b=B()
    if i==0:
        for j in range(8):
            a=tau*j/8
            beam(b,'WoodElm',0,0,1.49*cos(a),1.49*sin(a),0,.119,.156)
            slab(b,'canvas' if j%2 else 'nectar',1.317*cos(a),1.317*sin(a),.024,.86,.34,.184,.029,a+.247)
        arc(b,'WoodAsh',0,0,.142,.938,.079)
        coin(b,'brass',0,-.112,0,.319,.36)
    elif i==1:
        slab(b,'timber',0,0,0,1.01,.706,.52)
        slab(b,'ClothWine',0,.248,.014,1.133,.285,.586)
        slab(b,'petal',0,0,.285,.678,.346,.047)
        corner(b,0,0,.336)
        for s in (-1,1):beam(b,'WoodAsh',s*.36,.38,s*.26,.91,0,.06,.077)
    elif i==2:
        for j in range(8):
            oval(b,'orange' if j%2==0 else 'canvas',.24*j-.87,-.06*sin(j*.79),0,.309-j*.019,.448-j*.037,.281-j*.016)
        oval(b,'night',-.95,.086,.274,.083)
        for s in [-1,1]:oval(b,'brick',1.027,.149*s,0,.353,.122,.113,.54*s)
        for x in [-.53,.522]:post(b,'straw',x,.582,0,.015,.839)
    elif i in (3,5):
        post(b,'brass',0,-.321,0,.261,.397,.153)
        post(b,'WoodAsh',0,-.117,0,.033,.329)
        oval(b,'brass',0,-.521,0,.101)
    elif i==4:
        post(b,'RockShadow',0,-1.449,0,.046,2.949)
        slab(b,'nectar',0,-2.874,0,.496,.538,.236)
        for j in [-1,1]:slab(b,'night',0,-2.88+j*.113,.139,.462,.085,.066,.006,.287)
        arc(b,'RockBlue',0,-3.39,0,.255,.062,18,pi*.5,pi*2.05)
    elif i==6:
        slab(b,'ClothWine',.683,0,0,1.341,.44,.173,.077)
        for j in range(3):slab(b,'canvas',.231+.344*j,0,0,.156,.446,.181)
    else:
        arc(b,'brass',0,0,0,1.12,.079)
        arc(b,'CopperPatina',0,0,.042,.754,.061)
        oval(b,'Lamp',0,0,0,.423)
        for j in range(7):
            oval(b,'lilac' if j%2 else 'brass',1.12*sin(2.4*j),1.12*cos(2.4*j),0,.152)
    b.build('Gear'+key)
    b=B()
    post(b,'timber',0,1.119,0,.106,2.357,.083)
    post(b,'slab',0,.199,0,.236,.551,.186)
    post(b,c,0,2.263,0,.244,.133)
    b.cone('Lamp',.214,.269,.626,(0,0,2.669),segs=5+i)
    b.cone(c,.397,.038,.244+.06*(i%3),(0,0,3.085),segs=5+i)
    oval(b,'brass',0,3.296,0,.085)
    for j in range(4):
        a=pi/4+j*pi/2
        pipe(b,'WoodAsh',.2*sin(a),2.28,.2*cos(a),.269*sin(a),3.012,.269*cos(a),.027)
    slab(b,c,.112,1.723,0,.943,.226,.188,.027,.071)
    corner(b,-.073,1.714,.11)
    if i==6:oval(b,'quill',0,3.163,0,.373,.153,.376)
    if i in [0,3,5,7]:leaves(b,0,.472,0,6)
    b.build('Beacon'+key,smooth=False)

for i,key in enumerate(styles):
    build(i,key)

# The same leaf UVs, fruit and branch joins grow into different silhouettes.
for name in ['TreeFir','Tree0Root','Tree1Root']:
    original=bpy.data.objects[name]
    for j,tag in enumerate(('Young','Elder')):
        tree=original.copy()
        tree.data=original.data.copy()
        tree.name=tree.data.name=name+tag
        kit['col'].objects.link(tree)
        for v in tree.data.vertices:
            x,y,h=v.co
            t=max(0,min(1,(h-.24)/3.92))
            if not j:
                v.co=(x*(.77-.19*t)+.213*t*t,y*(.8-.18*t),h*(.77+.117*t))
            else:
                v.co=(x*(1.06+.15*t)+.461*t*t+.114*sin(2*h)*t,y*(1.16-.043*t),h*(1.06+.066*t)+.245*t*x)
        tree.data.update()

for i in range(3):
    b=B()
    strata(b,-.1,-.222,0,.98,.85+i*.19,i*1.932,i==2)
    if i==0:leaves(b,-.453,.346,.39,6)
    b.build('Stratum'+str(i),smooth=False)
