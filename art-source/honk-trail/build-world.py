"""Mountain village model kit. All pivots are local, +Z up, -Y front.
Run with Blender in background from any directory. See WORKFLOW.md.
"""
import bpy
import math
import runpy
from pathlib import Path

folder = Path(__file__).resolve().parent
kit = runpy.run_path(str(folder / 'build-scene.py'))
B = kit['PartBuilder']
empty = kit['make_empty']
mats = kit['MATS']
pi = math.pi

for key, color in {
    'quill':'f4efe4','petal':'fff9e0','nectar':'ffb633','rosebud':'ff744f',
    'canopy':'80ba5e','meadow':'69ae63','mossy':'509456','shadeleaf':'3d8258',
    'drift':'805c44','under':'286044','fern':'36794c','laurel':'4e934e',
    'lush':'75ac48','sunleaf':'a0c550','brass':'d59b49','sandstone':'b7ab90','limestone':'d3c7ac',
    'plaster':'f7e8ca', 'butter':'ffd07a', 'timber':'805746', 'oak':'9b6749',
    'cedar':'bb885c', 'brick':'b05036', 'tile':'d46445', 'lip':'d07552',
    'tile2':'bf573e', 'spruce':'33565a', 'pond':'428078', 'mint':'5dc4a4',
    'night':'253950', 'window':'518696', 'light':'fff4cd', 'canvas':'fff7df',
    'sand':'d8af81', 'chimney':'ac5841', 'slab':'aa9182', 'fruit':'ef3324',
    'band':'f9ad32', 'tomato':'cf2739','bark':'693c2a', 'bud':'bed954',
    'spring':'80b937','pine':'267553', 'orange':'fa7623','lilac':'ad84da',
    'straw':'f7be53','jeans':'33648b','denim':'264367','peach':'fdad77',
    'wheat':'ffe391','berry':'88384c','fog':'c0dbde','rust':'b14f2e'
}.items():
    mats[key] = kit['make_mat']('Mat'+key.title(), tuple(x/255 for x in bytes.fromhex(color)))


def block(b,mat,x,y,z,w,d,h,a=0,s=.016,tilt=0):
    b.box(mat,w,d,h,(x,y,z),(tilt,a,0),min(s,w*.42,d*.42,h*.42))


def orb(b,mat,x,y,z,w,d,h,ang=0):
    b.ellipsoid(mat,w,d,h,(x,y,z),(0,ang,0),14,8)


def dot(b,mat,x,y,z,r):
    b.ico(mat,r,r,r,(x,y,z),subdiv=2)


def coin(b,mat,x,y,z,r,thick=.08):
    b.cyl(mat,r,thick,(x,y,z),(pi/2,0,0),segs=24)


def bloom(b,x,y,z,mat):
    for j in range(5):
        a = j*2*pi/5
        b.ellipsoid(mat,.052,.042,.055,(x+.063*math.cos(a),y,z+.063*math.sin(a)))
    b.ellipsoid('gold',.046,.04,.049,(x,y-.035,z))


runpy.run_path(str(folder / 'cottages.py'),init_globals=globals())


def tower():
    b=B()
    block(b,'plaster',0,0,2.78,2.65,2.61,6.1,s=.07)
    for h in [.28,3.46,5.87]:
        block(b,'timber',0,0,h,2.89,2.88,.2)
        block(b,'sand',0,0,h+.18,2.98,2.97,.15)
    for side in [-1,1]:
        block(b,'timber',1.24*side,-1.29,3.02,.18,.19,5.93)
    block(b,'sandstone',0,0,.032,2.97,2.97,.354,s=.065)
    for s in [-1,1]:
        block(b,'pond',s*1.019,-1.352,2.598,.305,.144,1.465)
        block(b,'light',s*1.019,-1.436,2.975,.197,.064,.371)
    coin(b,'timber',0,-1.37,4.76,.947)
    coin(b,'band',0,-1.434,4.76,.865)
    coin(b,'light',0,-1.49,4.76,.773)
    for i in range(12):
        a=i*pi/6
        block(b,'night',.646*math.sin(a),-1.558,4.76+.646*math.cos(a),.055,.027,.13,a,s=0)
    for a,d in [(-.92,.43),(.872,.61)]:
        block(b,'night',math.sin(a)*d/2,-1.591,4.76+math.cos(a)*d/2,.07,.05,d,a)
    coin(b,'gold',0,-1.63,4.76,.082)
    block(b,'timber',0,-1.31,1.15,1.58,.18,2.44,s=.08)
    coin(b,'timber',0,-1.31,2.34,.793,.2)
    block(b,'spruce',0,-1.45,1.16,1.32,.131,2.34)
    coin(b,'spruce',0,-1.451,2.32,.657,.13)
    for h in [.55,1.97]:
        block(b,'gold',0,-1.55,h,1.29,.04,.065)
    for i in range(3):
        b.cone(['spruce','pond','copper'][i],2.33-i*.622,1.52-i*.713,.785,(0,0,6.4+i*.718),(0,0,pi/4),4)
    dot(b,'gold',0,0,8.3,.224)
    b.cyl('oak',.037,1.12,(0,0,8.85))
    block(b,'scarf',.419,0,9.14,.84,.07,.42)
    for side in (-1,1):
        for h in (1.63,4.72):
            block(b,'oak',side*1.342,0,h,.139,1.15,1.58)
            block(b,'window',side*1.416,0,h,.047,.948,1.39)
            block(b,'light',side*1.445,0,h,.061,.069,1.42)
            block(b,'light',side*1.445,0,h,.061,.97,.061)
    block(b,'limestone',0,-1.547,.071,1.654,.337,.154,s=.043)
    b.build('Clock',smooth=False)


tower()


def resident(name,coat,pants,hair,hat):
    root=empty(name,(0,0,0))
    body=empty(name+'Chest',(0,0,.83),parent=root)
    b=B()
    kit['loft'](b,coat,[(-.28,0,.36,.26),(-.20,0,.39,.29),(.06,0,.355,.273),
                       (.345,0,.37,.249),(.456,0,.249,.201),(.50,0,.138,.14)])
    block(b,pants,0,-.054,-.107,.656,.457,.357,s=.119)
    block(b,pants,0,-.239,.116,.422,.12,.35,s=.047)
    block(b,'leather',0,-.314,.039,.28,.054,.147,s=.022)
    for sign in [-1,1]:
        block(b,pants,sign*.211,-.206,.29,.091,.126,.351,sign*.209)
        dot(b,'gold',sign*.177,-.309,.217,.04)
        block(b,'cloth_cream',sign*.329,0,.23,.12,.41,.075)
    if name=='Post':
        block(b,'leather',.31,-.15,-.048,.29,.421,.414,s=.049)
        block(b,'band',.34,-.369,0,.26,.025,.083)
    if name=='Traveler':
        block(b,'leather',0,.297,.089,.642,.325,.78,s=.121)
        b.cyl('mint',.15,.761,(0,.35,.47),(0,pi/2,0))
        orb(b,'scarf',0,0,.452,.31,.311,.121)
    # Neckline, patch seams and role-specific silhouettes.
    orb(b,'canvas',0,-.014,.443,.256,.246,.086)
    if name in ('Baker','Gardener','Gran'):
        kit['loft'](b,'oat' if name=='Baker' else pants,[(-.38,0,.414,.305),(-.33,0,.428,.323),
                    (.012,0,.368,.298),(.073,0,.374,.288)])
        block(b,coat,0,-.314,-.144,.249,.043,.161,s=.02)
    elif name in ('Ranger','Fisher','Shepherd'):
        block(b,'leather',-.06,-.288,.123,.072,.055,.677,-.826)
        block(b,'oak',.322,-.125,-.103,.224,.346,.265,s=.064)
        dot(b,'brass',.333,-.302,-.064,.042)
        orb(b,'tomato' if name=='Shepherd' else 'wheat',0,0,.439,.285,.272,.097)
    elif name=='Kid':
        block(b,'butter',0,.262,.064,.494,.247,.534,s=.094)
        block(b,'tile',0,.399,.022,.33,.071,.16,s=.032)
    b.build(name+'Coat',body)

    for side,tag in [(-1,'L'),(1,'R')]:
        b=B()
        orb(b,pants,0,0,-.198,.147,.17,.288)
        b.cyl('boot',.146,.257,(0,0,-.467))
        b.cyl('leather',.165,.095,(0,0,-.384))
        orb(b,'boot',0,-.088,-.589,.159,.24,.129)
        block(b,'bark',0,-.082,-.664,.305,.421,.082,s=.037)
        b.build(name+'Leg'+tag,root,(side*.179,0,.71))
        b=B()
        orb(b,coat,side*.039,0,-.155,.148,.152,.255)
        b.cyl('canvas',.146,.116,(side*.071,0,-.317))
        orb(b,'skin',side*.075,-.058,-.471,.106,.107,.173)
        orb(b,'skin',side*.066,-.11,-.617,.128,.142,.134)
        dot(b,'skin',side*.008,-.216,-.583,.061)
        # Palm, folded fingers and a bound cuff share the existing grasp point.
        for k in (-1,0,1):
            orb(b,'skin',side*(.059+k*.051),-.203,-.646+.013*abs(k),.039,.064,.078,.132*side)
        b.cyl('oak',.15,.026,(side*.071,0,-.346),segs=14)
        dot(b,'brass',side*.074,-.146,-.318,.024)
        b.build(name+'Arm'+tag,body,(side*.341,0,.337))

    b=B()
    kit['loft'](b,'skin',[(-.347,-.064,.062,.062),(-.319,-.063,.174,.151),
         (-.256,-.066,.302,.251),(-.142,-.058,.384,.338),(.012,-.047,.398,.365),
         (.137,-.038,.371,.341),(.272,-.013,.295,.254),(.378,0,.082,.074)],24)
    eyes=B()
    orb(b,hair,0,.046,.146,.407,.369,.361)
    for i in range(8):
        a=i*pi/4
        orb(b,hair,.306*math.cos(a),.31*math.sin(a),.222+.043*math.sin(i*4),.139,.138,.145)
    for side in [-1,1]:
        orb(b,hair,side*.35,0,.096,.083,.188,.192)
        orb(b,'peach',side*.386,-.061,-.02,.082,.095,.105)
        orb(eyes,'eye',side*.148,-.379,0,.049,.04,.064)
        orb(eyes,'canvas',side*.148-.009,-.413,.023,.015,.012,.016)
        orb(b,'blush',side*.237,-.335,-.046,.071,.026,.041)
        orb(eyes,'canvas',side*.151+.012,-.412,-.019,.007,.009,.008)
        orb(b,'peach',side*.197,-.358,-.061,.011,.012,.009)
        if name=='Farmer':
            orb(b,hair,side*.088,-.408,-.094,.124,.067,.067,.294*side)
    orb(b,'peach',0,-.412,-.026,.066,.057,.056)
    if hat:
        if name=='Farmer':
            b.cyl('straw',.599,.072,(0,.015,.32),segs=24)
            b.cone('wheat',.403,.303,.273,(0,.015,.489),segs=24)
            b.cyl('tomato',.398,.084,(0,.015,.402),segs=24)
            bloom(b,-.347,-.257,.422,'canvas')
        else:
            b.cyl('denim',.458,.233,(0,0,.385),segs=24)
            orb(b,'night',0,-.289,.291,.345,.346,.043)
            coin(b,'gold',0,-.455,.401,.087)
            orb(b,hair,0,.349,.02,.234,.216,.239)
    if name in ('Gardener','Kid','Traveler','Baker'):
        for side in [-1,1]:
            orb(b,hair,side*.274,.241,-.017,.141,.14,.167)
            if name=='Gardener':
                orb(b,hair,side*.323,.259,-.154,.104,.103,.128)
                orb(b,'berry',side*.344,.257,-.219,.088,.091,.052)
    head=b.build(name+'Head',body,(0,-.029,.757))
    eyes.build(name+'Eyes',head,(0,0,.042))
    for sign,tag in [(-1,'L'),(1,'R')]:
        brow=B()
        orb(brow,hair,0,0,0,.067,.018,.017)
        brow.build(name+'Brow'+tag,head,(sign*.148,-.36,.131))
    # One shallow arc at rest, one round opening for a startled gasp.
    smile=B()
    for j in range(-3,4):
        u=j/3
        orb(smile,'berry',u*.079,.005*u*u,.028*u*u,.019,.012,.013,-u*.49)
    mouth=(0,-.366,-.179) if name!='Farmer' else (0,-.353,-.199)
    smile.build(name+'Smile',head,mouth)
    gasp=B()
    orb(gasp,'berry',0,0,0,.051,.023,.064)
    orb(gasp,'blush',0,-.02,-.022,.031,.009,.016)
    gasp.build(name+'Gasp',head,mouth)


resident('Farmer','butter','jeans','timber',True)
resident('Post','jeans','denim','hair',True)
resident('Traveler','mint','spruce','bark',False)


def props():
    b=B()
    for x in [-.91,.91]:
        block(b,'oak',x,0,.52,.176,.159,1.29)
        b.cone('cedar',.139,.104,.094,(x,0,1.192),(0,0,pi/4),segs=4)
        block(b,'sand',x,0,1.251,.165,.167,.056,s=.022)
    for z in [.377,.873]:
        block(b,'cedar',0,0,z,1.96,.103,.151)
        for x in [-.91,.91]:
            dot(b,'night',x,-.073,z,.034)
    b.build('Rail',smooth=False)
    b=B()
    for side in [-1,1]:
        for j in range(3):
            block(b,'oak',.24*side,0,.122+.175*j,.115,.86,.144)
            block(b,'cedar',0,.39*side,.122+.175*j,.846,.089,.143)
        for sy in [-1,1]:
            block(b,'timber',side*.385,sy*.34,.319,.106,.099,.626)
    block(b,'timber',0,0,.078,.7,.71,.121)
    b.build('Crate',smooth=False)
    b=B()
    block(b,'soil',0,0,.018,3.83,1.43,.143,s=.06)
    for x in [-1.915,1.915]: block(b,'oak',x,0,.123,.109,1.612,.25)
    for y in [-.75,.75]: block(b,'cedar',0,y,.123,3.81,.095,.25)
    for i in range(7):
        for j in [-1,1]:
            x,y=(i-3)*.521,j*.311
            # Alternate unfurling cabbage leaves and smaller root crops.
            for k in range(8):
                a=k*2.399+i
                r=.085 if k<4 else .163
                tilt=.61 if k<4 else 1.19
                b.ellipsoid('fern' if k%2 else 'laurel',.038,.116,.156,
                    (x+r*math.cos(a),y+r*math.sin(a),.251 if k>3 else .297),
                    (.15,tilt,a),8,5)
            orb(b,'bud',x,y,.312,.131,.139,.136)
            orb(b,'lush',x-.039,y+.037,.398,.091,.097,.078)
    b.build('Garden')
    b=B()
    block(b,'wood',0,0,.547,.144,.148,1.284)
    for i in [-1,1]:
        block(b,'oak',0,0,.872+i*.19,1.12,.135,.268,i*.057)
        for s in [-1,1]:
            block(b,'light',i*.268,-.088,.872+i*.19+s*.043,.206,.035,.058,i*s*.51)
        for sign in [-1,1]:
            dot(b,'brass',sign*.422,-.071,.872+i*.19-i*sign*.024,.025)
    block(b,'timber',0,0,1.253,.222,.209,.079,s=.035)
    b.build('Directions')
    b=B()
    b.cone('orange',.042,.162,.575,(0,0,.314))
    orb(b,'orange',0,0,.588,.166,.172,.116)
    for i in [-1,0,1]:
        orb(b,'spring' if i else 'pine',i*.084,0,.776,.057,.079,.209,i*.57)
    b.build('Carrot')
    b=B()
    b.cone('copper',.245,.224,.382,(0,0,.24),segs=20)
    for x in [-.242,.242]: block(b,'spruce',x,0,.508,.05,.067,.46)
    block(b,'oak',0,0,.73,.521,.097,.086)
    b.cone('mint',.093,.054,.518,(.331,0,.353),(0,.75,0))
    b.cyl('gold',.103,.089,(.514,0,.552),(0,.75,0))
    b.build('Can')
    b=B()
    b.cone('gold',.253,.095,.357,(0,0,.277),segs=16)
    b.cyl('band',.283,.081,(0,0,.103))
    dot(b,'bark',0,0,.051,.056)
    dot(b,'gold',0,0,.456,.085)
    b.build('Bell')
    b=B()
    for x in [-.65,.65]:
        for y in [-.31,.31]:
            block(b,'timber',x,y,.406,.127,.109,.81)
    for j in range(4):
        block(b,'cedar',0,(j-1.5)*.264,.824,1.94,.251,.125)
    for i in range(9):
        block(b,'canvas' if 1<i<7 else 'sand',(i-4)*.206,0,1.927,.205,1.602,.096,tilt=.18)
        orb(b,'canvas' if 1<i<7 else 'sand',(i-4)*.206,-.785,1.74,.103,.053,.105)
    for x in [-.869,.869]:
        block(b,'timber',x,.421,1.351,.081,.081,1.252)
    for side in [-1,1]:
        coin(b,'drift',side*.643,-.354,.316,.33,.145)
        coin(b,'cedar',side*.643,-.451,.316,.259)
        coin(b,'brass',side*.643,-.516,.316,.066)
    for i in range(4):
        block(b,'oak',0,-.28,.416+i*.094,1.553,.064,.087)
    for x in [-.692,.692]:
        b.cone('oak',.149,.173,.21,(x,0,1.022))
        for k in range(3):
            orb(b,'bread',x+(k-1)*.081,0,1.19,.062,.079,.217,(k-1)*.296)
    block(b,'timber',0,-.691,1.688,1.99,.092,.107,s=.028)
    for side in (-1,1):
        block(b,'oak',side*.866,-.637,1.242,.076,.081,.91)
        block(b,'cedar',side*.866,-.428,1.518,.077,.075,.554,tilt=-.81)
        for j in range(5):
            a=j*pi/5
            block(b,'oak',side*.643,-.503,.316,.048,.045,.53,a)
    b.build('Stall',smooth=False)
    b=B()
    block(b,'timber',0,0,.868,.13,.137,1.806)
    block(b,'timber',0,0,1.201,1.794,.136,.116)
    orb(b,'jeans',0,0,1.061,.316,.245,.448)
    for s in [-1,1]:
        block(b,'tomato',s*.495,0,1.184,.505,.261,.245)
        for i in range(3):
            block(b,'wheat',s*.804,-.02,1.21+i*.043,.311,.121,.046,s*(i-1)*.33)
    orb(b,'wheat',0,0,1.692,.324,.317,.322)
    for x in [-.121,.121]: dot(b,'eye',x,-.289,1.736,.033)
    orb(b,'orange',0,-.305,1.647,.051,.089,.051)
    # Stitched work shirt, straw brim and a slightly lopsided crown.
    b.cyl('straw',.455,.062,(0,0,1.907),(0,.156,0),segs=22)
    b.cone('wheat',.313,.21,.205,(.025,0,2.016),(0,.156,0),segs=22)
    b.cyl('berry',.302,.071,(.01,0,1.974),(0,.156,0),segs=22)
    orb(b,'tomato',0,0,1.397,.302,.301,.093)
    for i in [-1,1]:
        block(b,'wheat',i*.173,-.222,1.19,.081,.081,.293,i*.38)
        dot(b,'brass',i*.14,-.259,1.083,.044)
        orb(b,'tile',i*.185,-.263,1.652,.047,.038,.036)
    block(b,'sand',.119,-.22,.915,.138,.04,.147,.24)
    b.build('Strawman')
    b=B()
    b.cyl('straw',.59,1.06,(0,0,.561),(0,pi/2,0),20)
    for i in range(34):
        a=i*2*pi/34
        b.cyl('wheat' if i%4 else 'band',.024,1.04+.088*math.sin(i*4.18),
              (0,.585*math.cos(a),.561+.585*math.sin(a)),(0,pi/2,0),5)
    for i in range(4):
        b.cyl('wheat' if i%2 else 'straw',.514-i*.126,1.074+i*.009,(0,0,.561),(0,pi/2,0),20)
    for x in [-.316,.316]: b.cyl('oak',.612,.063,(x,0,.561),(0,pi/2,0),14)
    b.build('Hay',smooth=False)


props()


def landmarks():
    b=B()
    b.cone('plaster',1.84,1.27,5.76,(0,0,2.61),segs=16)
    for h,r in [(.24,1.89),(3.12,1.56),(5.39,1.43)]:
        b.cyl('timber',r,.21,(0,0,h),segs=16)
    b.cone('brick',1.88,.23,1.87,(0,0,6.42),segs=16)
    dot(b,'gold',0,0,7.4,.173)
    block(b,'timber',0,-1.74,1.21,1.37,.24,2.51)
    block(b,'pond',0,-1.9,1.11,1.12,.152,2.21)
    for sign in [-1,1]:
        for i in range(3):
            block(b,'window',sign*.86,-1.37,1.24+i*1.59,.429,.23,.7)
    b.cyl('sandstone',1.91,.51,(0,0,.017),segs=16)
    for i in range(16):
        a=i*pi/8
        b.ellipsoid('tile',.178,.397,.144,(1.64*math.cos(a),1.64*math.sin(a),5.545),(0,.09,a))
    for sign in (-1,1):
        for h in (1.24,2.83,4.42):
            block(b,'plaster',sign*.86,-1.505,h,.382,.045,.059)
            block(b,'plaster',sign*.86,-1.504,h,.059,.044,.647)
    coin(b,'brass',.398,-1.993,1.115,.069)
    block(b,'limestone',0,-1.913,.082,1.511,.405,.165,s=.048)
    base=b.build("Mill",smooth=False)
    b=B()
    for i in range(4):
        a=pi*.5*i+.44
        def wing(mat,d,w,h,side=0,y=0):
            block(b,mat,d*math.sin(a)+side*math.cos(a),y,d*math.cos(a)-side*math.sin(a),w,.092,h,a,s=.009)
        wing('timber',1.74,.153,3.62)
        wing('canvas',2.36,.706,2.19,.38)
        wing('brick',3.36,.713,.178,.38,-.068)
        for d in [1.28,1.9,2.46,3.01,3.48]:
            wing('cedar',d,.86,.057,.36,-.069)
    coin(b,'oak',0,0,0,.36,.42)
    coin(b,'gold',0,-.23,0,.19,.09)
    b.build('Rotor',base,(0,-1.97,4.81),smooth=False)
    b=B()
    for x in [-.79,.79]:
        block(b,'spruce',x,0,.28,.14,.55,.55)
        block(b,'spruce',x,.24,.701,.099,.112,.832)
    for y in [-.3,0,.3]:block(b,'cedar',0,y,.54,2.11,.264,.106)
    for h in [.824,1.084]:block(b,'oak',0,.344,h,2.1,.12,.232)
    b.build('Bench',smooth=False)
    b=B()
    b.cyl('spruce',.09,2.68,(0,0,1.34))
    b.cone('night',.24,.133,.53,(0,0,.274))
    for h in [.49,2.39,2.98]:b.cyl('gold',.154,.073,(0,0,h))
    b.cone('lamp',.18,.245,.517,(0,0,2.72),segs=6)
    for i in range(6):
        a=i*pi/3
        block(b,'night',.203*math.cos(a),.203*math.sin(a),2.72,.03,.03,.55,s=0)
    b.cone('spruce',.367,.082,.31,(0,0,3.13),segs=6)
    dot(b,'gold',0,0,3.32,.08)
    b.cyl('night',.267,.074,(0,0,2.447),segs=12)
    b.cyl('brass',.284,.044,(0,0,2.991),segs=12)
    b.cyl('spruce',.113,.39,(0,0,.632),segs=16)
    b.build('Lantern',smooth=False)
    b=B()
    b.cone('rust',.294,.452,.614,(0,0,.31),segs=12)
    b.cyl('tile',.487,.151,(0,0,.603),segs=12)
    for i in range(9):
        x=.326*math.cos(i*2.4)
        y=.304*math.sin(i*2.4)
        b.ico('pine' if i%2 else 'spring',.23,.231,.261,(x,y,.78),subdiv=2)
        bloom(b,x,y-.162,.927+.1*math.sin(i),['rose','light','gold'][i%3])
    b.build('Planter')
    b=B()
    block(b,'leather',0,0,0,.54,.235,.36,s=.037)
    block(b,'night',0,-.139,.054,.56,.092,.17)
    coin(b,'slate',0,-.188,0,.163,.177)
    coin(b,'window',0,-.289,0,.11)
    b.build('Camera')
    b=B()
    block(b,'oak',0,0,0,.096,.094,1.43)
    block(b,'metal',0,-.108,-.669,.297,.345,.081)
    b.build('Hoe')
landmarks()

# The first station's sculpted hero and spring keep their animation pivots.
kit['build_goose'](runpy.run_path(str(folder/'gander.py'),init_globals=globals()))
for f in ['build_fountain','build_mailbox','build_letter','build_bread','build_hiker']:
    kit[f]()
# Only the felt hat is needed from the original hiker kit.
old=bpy.data.objects['HikerRoot']
for obj in list(old.children_recursive)[::-1]+[old]:
    bpy.data.objects.remove(obj,do_unlink=True)
runpy.run_path(str(folder / 'flock.py'),init_globals=globals())
runpy.run_path(str(folder / 'orchard.py'),init_globals=globals())

def fir():
    b=B()
    b.cone('bark',.269,.104,3.9,(0,0,1.69),segs=9)
    for j,m in enumerate(['juniper','needle','ivy','jade']):
        z=1.374+j*.91
        r=1.593-j*.259
        kit['loft'](b,m,[(z,0,r*.7,r*.7),(z+.14,0,r,r),(z+.36,0,r*.94,r*.94),
                        (z+1.25,.03,r*.43,r*.43),(z+1.78,.07,.147,.143),(z+1.89,.07,.052,.052)],16)
        for i in range(9):
            a=i*2*pi/9+j*.32
            b.ellipsoid(m,r*.397,r*.38,.439,(math.cos(a)*r*.719,math.sin(a)*r*.719,z+.196+.112*math.sin(i*4)),(0,-.519,a))
    b.build('TreeFir')

fir()


def farm_details():
    b=B()
    b.cyl('sand',.51,.17,(0,0,.074),segs=12)
    for h,r,d in [(.19,.253,.11),(.26,.177,.12),(.644,.127,.81),(.913,.186,.06),(1.066,.161,.21),(1.225,.113,.225)]:
        b.cyl('pond' if h!=.913 else 'brass',r,d,(0,0,h),segs=16)
    b.cyl('pond',.081,.38,(.239,0,.983),(0,pi/2,0))
    b.cone('brass',.091,.071,.175,(.419,0,.921))
    block(b,'spruce',-.19,0,1.326,.694,.084,.086,-.148)
    b.cyl('drift',.061,.31,(-.563,0,1.269),(0,1.422,0))
    coin(b,'brass',0,-.111,1.287,.062)
    b.build('Pump')
    b=B()
    for i in range(3):
        for j in range(5):
            block(b,'sandstone' if (j+i)%3 else 'limestone',.8*(j-2)+.137*(i%2),0,.145+i*.278,.797,.419,.279,s=.039)
    for j in range(4):
        block(b,'limestone',j-1.43,0,.874,.993,.562,.149,s=.044)
    b.build('OrchardWall',smooth=False)


runpy.run_path(str(folder / 'botany.py'),init_globals=globals())
farm_details()
runpy.run_path(str(folder / 'residents.py'),init_globals=globals())
runpy.run_path(str(folder / 'landmarks.py'),init_globals=globals())

market = runpy.run_path(str(folder/'plaza.py'),init_globals=globals())
runpy.run_path(str(folder/'wardrobe.py'),init_globals=globals())
fronts = runpy.run_path(str(folder/'fronts.py'),init_globals=globals())
runpy.run_path(str(folder/'bakery.py'),init_globals=dict(globals(),fit=fronts['fit'],
    circle=market['circle'],tube=market['tube'],turn=market['turn']))
runpy.run_path(str(folder/'lakeside.py'),init_globals=dict(globals(),
    circle=market['circle'],tube=market['tube'],turn=market['turn']))
runpy.run_path(str(folder/'regional.py'),init_globals=dict(globals(),tube=market['tube']))
runpy.run_path(str(folder/'quarter.py'),init_globals=globals())
runpy.run_path(str(folder/'textures.py'),init_globals=globals())

# Lay the editable source out as a contact sheet. Runtime places the root of each prefab.
for i,obj in enumerate(o for o in kit['col'].objects if o.parent is None):
    obj.location=((i%6)*8,-(i//6)*8,0)
    obj.rotation_euler=(0,0,0)
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'village.blend'),compress=True)
out=folder.parents[1]/'games/honk-trail/art/village.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_materials='EXPORT',export_texcoords=True,export_vertex_color='ACTIVE')
print('HONK_VILLAGE',out.stat().st_size,len(kit['col'].objects))

