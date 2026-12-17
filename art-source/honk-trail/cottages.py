"""Village facades, bound to the kit built by build-world.py."""
for key,hexcode in {
    'clay':'ca5840','peony':'e47a50','ember':'ad4234','bell':'f6ae43','oat':'fbe8c2',
    'eaves':'603e33','terrace':'c99c73','walnut':'89523c','milk':'fff4d9','plank':'d88655',
    'bay':'316069','lagoon':'427880','dusk':'254352','frost':'8ebbb9','rouge':'b9483e',
    'ivy':'488157','pear':'8ebc59','enamel':'386777','apron':'729a9b','loaf':'e99538',
    'pearled':'a8cda0','jade':'5da080','needle':'377665','juniper':'285d56','moss':'75ac69'
}.items():
    mats[key]=kit['make_mat']('Village'+key.title(),tuple(c/255 for c in bytes.fromhex(hexcode)))

def casing(b,x,z,w,h,m,y=-2.07):
    # Deep frame with a full sill and a dark reveal around the glazing.
    block(b,'eaves',x,y,z,w+.18,.19,h+.19,s=.055)
    block(b,'dusk',x,y-.103,z,w,.065,h)
    block(b,'enamel',x,y-.14,z+h*.12,w-.12,.02,h*.6)
    block(b,'frost',x,y-.161,z+h*.32,w-.12,.023,h*.17)
    for d in [-1,1]:
        block(b,m,x+d*w*.5,y-.18,z,.068,.135,h+.05)
        block(b,m,x,y-.18,z+d*h*.5,w+.088,.14,.079)
    block(b,m,x,y-.164,z,.065,.116,h)
    block(b,m,x,y-.16,z+.06,w,.12,.056)
    block(b,'terrace',x,y-.18,z-h*.5-.07,w+.38,.43,.135,s=.036)

def planter(b,x,z):
    block(b,'walnut',x,-2.375,z,1.36,.35,.29,s=.042)
    block(b,'plank',x,-2.39,z+.11,1.43,.411,.105)
    for j in range(6):
        u=x-.51+j*.2
        orb(b,'ivy' if j%2 else 'pear',u,-2.39,z+.26,.18,.179,.187)
        if j%2:bloom(b,u,-2.547,z+.327,'milk' if j==3 else 'bell')

def roof(b,points,shades,wall):
    # Each roof has its own section. Courses run the whole length of a slope.
    outline=[(-x,z) for x,z in reversed(points[1:])]+points
    n=len(outline)
    verts=[(x,y,z) for y in [-2.048,2.048] for x,z in outline]
    b.add_raw(wall,verts,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+
              [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],True)
    for sign in (-1,1):
        for (x,z),(xx,zz) in zip(points,points[1:]):
            angle=math.atan2(z-zz,xx-x)
            length=math.hypot(xx-x,zz-z)
            block(b,'eaves',sign*(x+xx)/2,0,(z+zz)/2,length+.15,4.98,.248,sign*angle,.048)
            count=round(length/.56)
            for i in range(count):
                t=(i+.5)/count
                block(b,shades[i%len(shades)],sign*(x+t*(xx-x)),0,z+t*(zz-z)+.21,
                      length/count+.108,5.09,.18,sign*(angle-.067),.05)
            for y in [-2.606,2.606]:
                block(b,'oat',sign*(x+xx)/2,y,(z+zz)/2+.03,length+.197,.145,.19,sign*angle,.039)
        x,z=points[-1]
        block(b,shades[0],sign*x,0,z+.096,.257,5.175,.343,s=.057)
    block(b,shades[1],0,0,points[0][1]+.28,.426,5.29,.268,s=.09)

def homestead(name):
    b=B()
    farm=name=='Barn'
    baker=name=='Cafe'
    wall='rouge' if farm else 'butter' if baker else 'oat'
    trim='milk' if farm else 'walnut' if baker else 'enamel'
    z=2.85 if farm else 3.18 if baker else 3.43
    block(b,wall,0,0,z*.5,5.7,4.1,z+.09,s=.086)
    block(b,'slab',0,0,-.087,5.9,4.32,.65,s=.067)
    block(b,'sandstone',0,0,.231,5.85,4.28,.176,s=.034)
    for side in [-1,1]:
        for sy in [-1,1]:
            block(b,trim,side*2.79,sy*1.998,z*.5+.093,.209,.23,z-.14,s=.034)
        for k in [-1,1]:
            y=k*.986
            block(b,'eaves',side*2.84,y,1.69,.138,1.139,1.45)
            block(b,'bay',side*2.917,y,1.69,.06,.921,1.235)
            block(b,'frost',side*2.945,y,2.1,.05,.904,.327)
            block(b,'oat',side*2.979,y,1.69,.073,.078,1.257)
            block(b,'oat',side*2.977,y,1.75,.066,1.06,.077)
            block(b,'terrace',side*2.902,y,.934,.342,1.289,.157)
    if farm:
        roof(b,[(0,5.32),(2.29,4.37),(3.18,2.85)],['bay','lagoon','bay'],wall)
        for j in range(-8,9):
            block(b,'clay',j*.308,-2.06,1.62,.079,.08,2.61)
        block(b,'eaves',0,-2.142,1.49,3.77,.16,2.966)
        for k in [-1,1]:
            block(b,'ember',k*.869,-2.239,1.441,1.68,.079,2.66)
            for j in range(5):
                block(b,'clay',k*(.22+j*.322),-2.291,1.442,.302,.053,2.59)
            for a in [-1,1]:
                block(b,'oat',k*.869,-2.345,1.465,.097,.096,2.911,a*.526)
            block(b,'milk',k*1.784,-2.352,1.47,.157,.146,2.91)
            block(b,'milk',k*2.24,-2.136,3.657,.136,.128,1.77,k*.65)
            dot(b,'eaves',k*.199,-2.434,1.52,.084)
        block(b,'milk',0,-2.36,1.48,.129,.117,2.92)
        block(b,'milk',0,-2.15,2.988,5.71,.21,.178)
        casing(b,0,4.05,1.324,1.171,'milk')
        block(b,'eaves',0,-2.29,3.232,3.84,.15,.133)
        # Ventilator above the ridge.
        block(b,'oat',0,.998,5.768,1.06,1.06,.882)
        for i in range(3):block(b,'bay',0,.451,5.608+.155*i,.747,.129,.076)
        b.cone('bay',1.122,.117,.695,(0,.998,6.485),(0,0,pi/4),4)
        dot(b,'bell',0,.998,6.89,.126)
    else:
        roof(b,[(0,4.826 if baker else 5.55),(3.298,z)],['clay','peony','clay'] if baker else ['bay','lagoon','enamel'],wall)
        block(b,trim,0,-2.092,z-.088,5.689,.164,.172)
        # Painted arch, inset port and brass handle.
        x=1.48 if baker else -.81
        for m,y,r in [('eaves',-2.115,.854),('oat',-2.211,.727),('pond' if baker else 'rouge',-2.274,.638)]:
            block(b,m,x,y,1.01,2*r,.125,1.94,s=.03)
            coin(b,m,x,y,1.962,r,.126)
        for r,m,y in [(.365,'oat',-2.352),(.29,'dusk',-2.389)]:coin(b,m,x,y,1.903,r)
        block(b,'brass',x,-2.423,1.3,.434,.095,.086)
        dot(b,'bell',x+.435,-2.414,1.065,.091)
        block(b,'sandstone',x,-2.439,.074,1.935,.717,.168,s=.058)
        block(b,'limestone',x,-2.239,.196,1.72,.45,.125)
        if baker:
            casing(b,-1.02,1.57,2.445,1.32,'milk')
            for i in range(7):
                u=-1.02+(i-3)*.455
                m='rouge' if i%2 else 'milk'
                block(b,m,u,-2.65,2.658,.462,1.19,.146,tilt=.346)
                orb(b,m,u,-3.199,2.399,.231,.074,.202)
            for j in range(2,4):orb(b,'loaf',-1.8+j*.513,-2.381,1.026,.221,.158,.145,-.143)
            # Oversized scored loaf, readable from the bridge.
            block(b,'eaves',0,-2.197,3.787,2.23,.268,.994,s=.13)
            orb(b,'loaf',0,-2.413,3.809,.924,.25,.382,-.12)
            for i in range(-1,2):
                orb(b,'wheat',i*.414,-2.63,3.867+i*.043,.061,.065,.234,.44)
        else:
            casing(b,1.22,1.706,1.45,1.32,trim)
            planter(b,1.22,.963)
            for j in [-1,1]:block(b,'pond',1.22+j*1.027,-2.16,1.77,.415,.173,1.35)
            # Gable-post office enamel envelope and wax seal.
            coin(b,'enamel',0,-2.146,4.164,.777,.128)
            coin(b,'bell',0,-2.232,4.164,.662)
            block(b,'milk',0,-2.34,4.164,.98,.085,.627,s=.042)
            for i in [-1,1]:block(b,'terrace',i*.224,-2.395,4.269,.568,.043,.056,-i*.606)
            dot(b,'rouge',0,-2.409,4.115,.11)
            for i in range(11):
                u=-2.72+.063*i
                orb(b,'ivy' if i%2 else 'pear',u,-2.155,3.18-1.36*(1-i/10)**2,.177,.169,.275,.54)
        block(b,'brick',-1.794,1.013,4.652,.738,.714,2.407,s=.064)
        block(b,'oat',-1.794,1.013,5.692,.853,.861,.193)
        block(b,'clay',-1.794,1.013,5.864,.978,.97,.218,s=.042)
        block(b,'dusk',-1.794,1.013,5.981,.651,.66,.043)
    # Projecting rafter tails and sill brackets cast a narrow band of real shade.
    for side in (-1,1):
        for k in range(7):
            block(b,'walnut' if baker else 'eaves',side*2.993,(k-3)*.719,
                  z+.015,.493,.107,.137,side*(.36 if farm else .19),s=.025)
        for y in (-.986,.986):
            for k in (-1,1):
                block(b,'walnut',side*2.922,y+.421*k,.821,.192,.132,.204,s=.024)
        if farm:
            for h in (.558,2.312):
                block(b,'eaves',side*1.563,-2.433,h,.412,.062,.101,s=.025)
                dot(b,'brass',side*1.492,-2.471,h,.031)
        else:
            block(b,'oat',x+side*.784,-2.248,.355,.245,.298,.302,s=.04)
    if not farm:
        for h in (5.246,5.451):
            block(b,'clay',-1.794,1.013,h,.784,.761,.07,s=.024)
    b.build(name,smooth=False)

for name in ['Cafe','Barn','Cottage']:homestead(name)
