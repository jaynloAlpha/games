"""Additional articulated villagers and fauna. Executed by build-world.py before export."""
for name,coat,pants,hair in [
    ('Baker','canvas','brick','timber'),('Gardener','mint','pine','bark'),
    ('Shepherd','rust','denim','timber'),('Ranger','pine','oak','hair'),
    ('Fisher','pond','night','slab'),('Gran','lilac','berry','fog'),('Kid','tile','jeans','timber')]:
    resident(name,coat,pants,hair,False)
    b=B()
    if name=='Baker':
        b.cyl('canvas',.445,.225,(0,0,.425),segs=20)
        for i in range(5):
            orb(b,'canvas',.235*math.sin(i*1.26),.235*math.cos(i*1.26),.586,.264,.264,.249)
    elif name in ('Ranger','Gardener','Fisher'):
        cloth={'Ranger':'pine','Gardener':'straw','Fisher':'denim'}[name]
        b.cyl(cloth,.56,.059,(0,0,.25),segs=24)
        b.cone(cloth,.435,.325,.303,(0,0,.424),segs=20)
        b.cyl('butter' if name!='Gardener' else 'rose',.424,.085,(0,0,.341),segs=20)
        if name=='Gardener':bloom(b,.3,-.357,.352,'light')
    elif name=='Gran':
        orb(b,'fog',0,.284,.426,.24,.25,.226)
        for x in [-.152,.152]:
            for i in range(14):
                a=i*pi/7
                dot(b,'denim',x+.113*math.cos(a),-.408,.041+.098*math.sin(a),.018)
        block(b,'denim',0,-.411,.041,.091,.031,.024)
    else:
        clr='tomato' if name=='Kid' else 'spruce'
        orb(b,clr,0,0,.358,.445,.428,.256)
        b.cyl(clr,.467,.121,(0,0,.297),segs=20)
        dot(b,'wheat',0,0,.653,.117)
    b.build(name+'Accessory',bpy.data.objects[name+'Head'])

def critter(name,fur,patch,kind):
    root=empty(name,(0,0,0))
    b=B()
    if kind=='fish':
        orb(b,fur,0,0,.13,.145,.349,.194)
        for side in [-1,1]:
            dot(b,'eye',side*.094,-.212,.175,.037)
            orb(b,patch,0,.335,.13+side*.089,.042,.121,.094)
    elif kind=='bug':
        orb(b,'night',0,0,0,.029,.155,.032)
        for side in [-1,1]:
            c=B()
            for y in [-.063,.071]:orb(c,fur,side*.104,y,0,.132,.096,.022)
            dot(c,patch,side*.131,-.064,.015,.043)
            c.build(name+('L' if side<0 else 'R'),root)
    else:
        bird=kind=='bird'
        orb(b,fur,0,0,.341,.246,.342,.218)
        torso=b
        if not bird:
            for j in range(5):
                a=j*1.257
                b.ellipsoid(patch,.072,.067,.144,(.137*math.cos(a),-.241,.367+.12*math.sin(a)),
                            (0,.31*math.cos(a),0),10,5)

        b=B()
        orb(b,fur,0,-.255,.545,.219,.203,.218)
        orb(b,patch,0,-.452,.488,.131,.114,.054 if bird else .091)
        if not bird:dot(b,'eye',0,-.524,.513,.042)
        for s in [-1,1]:
            dot(b,'eye',s*.093,-.438,.585,.032)
            if not bird:
                h=.229 if name=='Rabbit' else .113
                if name=='Dog':orb(b,'timber',s*.189,-.218,.554,.072,.126,.178)
                else:
                    orb(b,fur,s*.127,-.218,.694+h*.53,.084,.069,h,s*.21)
                    orb(b,'peach',s*.13,-.274,.704+h*.53,.048,.022,h*.72,s*.21)
                dot(b,'canvas',s*.101,-.46,.599,.011)
                orb(b,'peach',s*.142,-.411,.533,.038,.019,.02)
            else:orb(b,patch if name=='Hen' else 'wheat',s*.209,.025,.348,.066,.2,.11)
        if name=='Hen':orb(b,'tomato',0,-.255,.782,.055,.091,.075)
        neck=b.build(name+'Head',root,(0,-.169,.413))
        for vertex in neck.data.vertices:
            vertex.co.y+=.169
            vertex.co.z-=.413
        b=torso
        if name=='Duck':
            for s in [-1,1]:orb(b,'petal',s*.213,.121,.326,.047,.186,.078)
        if name=='Dog':
            orb(b,'tomato',0,-.172,.436,.222,.16,.071)
            dot(b,'gold',0,-.324,.396,.045)
        if name=='Cat':
            for i in range(3):orb(b,'night',0,.067+i*.073,.535-i*.024,.149,.025,.023)
        for i in range(2 if bird else 4):
            foot=B()
            orb(foot,patch if bird else fur,0,-.026,-.106,.074,.102,.111)
            if not bird:
                orb(foot,fur,0,.015,-.042,.069,.065,.107)
                for j in (-1,1):orb(foot,patch,j*.032,-.096,-.149,.037,.054,.041)
            foot.build(name+'Foot'+str(i),root,((i%2-.5)*.268,0 if bird else (-.169 if i<2 else .169),.219))
        c=B()
        orb(c,fur,0,.062,.085,.139 if name=='Squirrel' else .079,.143,.275 if name=='Squirrel' else .144)
        if name=='Squirrel':
            orb(c,'tile',0,.149,.316,.158,.168,.234)
            orb(c,'tile',0,.048,.514,.154,.204,.145)
            orb(c,'wheat',0,-.072,.498,.134,.119,.128)
        if name=='Dog' or name=='Cat':
            orb(c,fur,0,.144,.214,.057,.074,.147)
            orb(c,'canvas',0,.169,.347,.061,.076,.081)
        c.build(name+'Tail',root,(0,.286,.407))
    b.build(name+'Body',root)

for args in [('Dog','cedar','canvas','pet'),('Cat','slate','canvas','pet'),('Rabbit','canvas','light','pet'),
             ('Squirrel','tile','wheat','pet'),('Duck','butter','orange','bird'),('Hen','canvas','orange','bird'),
             ('Minnow','pond','orange','fish'),('Butterfly','band','berry','bug')]:
    critter(*args)

