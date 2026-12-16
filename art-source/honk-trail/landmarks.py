"""Small landmarks which need a recognizable silhouette at gameplay scale."""
def joint(b,mat,a,c,r):
    x,y,z=(v-u for u,v in zip(a,c))
    length=math.sqrt(x*x+y*y+z*z)
    b.cyl(mat,r,length,tuple((u+v)/2 for u,v in zip(a,c)),
          (0,math.acos(z/length),math.atan2(y,x)),9)

def oven():
    b=B()
    block(b,'sandstone',0,0,.317,1.554,1.05,.627,s=.052)
    block(b,'eaves',0,-.54,.322,1.135,.045,.421)
    for i in range(4):
        b.cyl('oak',.124,.409,((i-1.5)*.248,-.437,.26),(pi/2,0,0),8)
        coin(b,'terrace',(i-1.5)*.248,-.651,.26,.085,.028)
    block(b,'terrace',0,0,.653,1.751,1.31,.157,s=.059)
    orb(b,'clay',0,.028,.793,.803,.576,.748)
    block(b,'brick',.419,.23,1.434,.342,.339,1.247,s=.024)
    block(b,'peony',.419,.23,2.01,.477,.446,.135,s=.024)
    block(b,'eaves',.419,.23,2.093,.321,.299,.044)
    for j in range(9):
        a=(j-4)*pi/9
        block(b,'terrace' if j%2 else 'oat',.553*math.sin(a),-.47,.786+.553*math.cos(a),.196,.37,.19,a,s=.03)
    coin(b,'eaves',0,-.563,.773,.466,.146)
    for k in range(4):
        x=(k-1.5)*.149
        orb(b,'orange',x,-.668,.853,.114,.063,.195+.04*math.cos(k*2),-.15)
        orb(b,'lamp',x,-.71,.82,.073,.048,.127,.19)
    block(b,'slab',0,-.658,.716,1.52,.507,.132,s=.039)
    b.build('Oven',smooth=False)
    b=B()
    kit['loft'](b,'wheat',[(0,0,.264,.248),(.143,0,.41,.374),(.417,0,.316,.286),(.557,0,.342,.315)])
    b.cyl('oak',.347,.056,(0,0,.49),segs=14)
    orb(b,'milk',0,0,.547,.349,.315,.128)
    orb(b,'milk',0,-.458,.021,.729,.56,.05)
    for i in range(6):orb(b,'milk',math.sin(i*2.4)*.791,-.504-.46*math.cos(i*2.4),.029,.11,.069,.031)
    for i in range(3):
        for side in [-1,1]:orb(b,'clay',.052*side,-.369,.195+i*.072,.038,.019,.059,side*.73)
    b.build('Flour')

def campsite():
    b=B()
    for side in [-1,1]:
        block(b,'bell' if side<0 else 'straw',side*.659,0,.915,2.19,2.467,.084,side*.931,s=.031)
        for y in [-1.199,1.199]:
            block(b,'milk',side*.659,y,.92,2.21,.119,.107,side*.931,s=.023)
        for y in [-1.059,1.059]:
            joint(b,'oat',(side*.313,y,1.449),(side*1.656,y,.077),.018)
            b.cyl('walnut',.04,.272,(side*1.656,y,.078),(0,side*.27,0),6)
        for y in [-1.287,1.287]:
            joint(b,'walnut',(side*1.222,y,.012),(-side*.114,y,2.097),.043)
    b.add_raw('eaves',[(-1.26,-.838,0),(1.26,-.838,0),(0,-.838,1.788)],[(0,1,2)])
    for s in [-1,1]:
        b.add_raw('peony',[(s*1.296,-1.201,0),(s*.51,-1.2,0),(s*.789,-1.32,.647),(0,-1.2,1.793)],
                  [(0,1,2),(0,2,3)] if s<0 else [(2,1,0),(3,2,0)])
        orb(b,'oat',s*.8,-1.329,.62,.124,.08,.061)
    block(b,'lagoon',0,-1.089,.068,1.127,.527,.113,s=.04)
    b.cyl('pond',.18,1.01,(.019,-1.253,.263),(0,pi/2,0))
    for s in [-1,1]:b.cyl('oat',.186,.061,(s*.317,-1.253,.263),(0,pi/2,0))
    b.build('Tent',smooth=False)
    b=B()
    b.cone('walnut',.654,.556,1.384,(0,0,.592),segs=13)
    for i in range(9):
        a=2.4*i
        x,y=math.sin(a),math.cos(a)
        joint(b,'drift',(.79*x,.79*y,.021),(.435*x,.435*y,.68),.139)
        if y>-.6:joint(b,'oak',(.591*x,.591*y,.475),(.529*x,.529*y,1.201),.061)
    for i in range(5):
        b.cyl('sand' if i%2==0 else 'terrace',.521-.105*i,.026,(0,0,1.281+.021*i),segs=13)
    for m,y,r in [('oak',-.505,.448),('bark',-.54,.387),('eaves',-.578,.317)]:
        coin(b,m,0,y,.611,r,.122)
    for j in range(4):
        a=j*1.55
        orb(b,'moss',.42*math.cos(a),.352*math.sin(a),1.312,.182,.154,.119)
    for x,z in [(.423,.77),(.553,.586),(-.469,.35)]:
        orb(b,'wheat',x,-.368,z,.191,.171,.058)
    b.build('Hollow',smooth=False)
oven()
campsite()

