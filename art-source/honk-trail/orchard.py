"""Two park tree silhouettes. Shared leaf library also builds the low hedges."""
from mathutils import Vector
from math import sin, cos, pi, tau
from random import Random

leaves=runpy.run_path(str(folder/'botany.py'),init_globals=globals(),run_name='foliage_library')
ray,up=leaves['ray'],leaves['up']

def branch(b,profile,segments=9,phase=0):
    # Sweep a lobed section along the fork, carrying longitudinal bark streaks.
    knots=[(Vector(p),r) for p,r in profile]
    axis=(knots[-1][0]-knots[0][0]).normalized()
    ref=Vector((0,1,0)) if abs(axis.z)>.9 else up
    prev=None
    for j,(p,r) in enumerate(knots):
        u=(knots[min(j+1,len(knots)-1)][0]-knots[max(0,j-1)][0]).normalized()
        v=u.cross(ref).normalized()
        w=u.cross(v)
        row=[]
        for i in range(segments):
            q=tau*i/segments+phase
            twist=q+.084*sin(j*.83+phase)
            lobe=.094*sin(5*q)+.045*cos(7*q+.4*j)+.044*sin(3*q+j*.34)
            center=p+r*(v*cos(twist)+w*sin(twist))*(1+lobe)
            grain=.57+.113*sin(7*q+.4*j)+.074*sin(13*q)+.101*sin(5*q)
            contact=.53+.47*min(1,max(0,p.z+.07)*2.21)
            row.append(b.vertex(center,grain*contact,(1,.967,.88)))
        if prev:b.bridge('BarkWalnut',prev,row)
        else:b.face('BarkWalnut',*row[::-1])
        prev=row
    b.face('BarkWalnut',*prev)

def apple(b,o,r,angle):
    # A small blossom hollow and pinched shoulder keep fruit from reading as balls.
    prev=None
    for h,w in [(-.91,.256),(-.771,.59),(-.34,.89),(.164,1.012),(.579,.932),
                (.895,.68),(.983,.399),(.829,.153),(.704,.044)]:
        row=[]
        for j in range(11):
            a=tau*j/11
            t=o+ray(a)*(r*w*(1+.035*sin(a*5)))+up*(h*r)
            shade=.65+.279*h+.068*cos(a+angle)
            row.append(b.vertex(t,shade,(1,.32+.393*max(0,h),.57)))
        if prev:b.bridge('AppleRuby',prev,row)
        else:b.face('AppleRuby',*row[::-1])
        prev=row
    b.face('AppleRuby',*prev)
    stem=o+up*(1.6*r)+ray(angle)*(.27*r)
    b.stalk(o+up*r*.693,stem,.014,.013,'BarkWalnut',6)
    b.blade(stem-up*r*.27,stem+ray(angle+.4)*r*1.28,
            ray(angle+pi/2),r*.401,'LeafLime',.795,.158)

def tree(name,fruit):
    b=leaves['Plant']()
    rng=Random(921 if fruit else 510)
    crown=leaves['Crown'](b,rng,(.032,.013,3.06 if fruit else 3.36),
                          (2.122,1.982,1.458) if fruit else (2.087,1.963,1.947),
                          phase=1.73 if fruit else .2,apple=fruit)
    crown.grow()
    branch(b,[((0,0,-.19),.492),((0,0,.035),.568),((.018,.011,.143),.466),
              ((.043,.033,.369),.37),((.032,.041,.715),.338),((-.014,.029,.98),.309),
              ((-.039,.015,1.24),.313),((-.037,.021,1.467),.316),((.024,.053,1.829),.219),
              ((.101,.132,2.385),.157),((.049,.146,2.963),.086)],28)
    for i in range(6):
        a=i*tau/6+rng.uniform(-.21,.21)
        n=ray(a)
        # Roots disappear into the terrain rather than terminating above the lawn.
        branch(b,[(up*.427+n*.122,.139),
                  (up*.198+n*.281,.117),(up*.091+ray(a+.144)*.484,.083),
                  (up*.036+ray(a+.253)*.612,.067),
                  (ray(a+.14)*rng.uniform(.891,1.012)-up*.064,.034)],9,a)
        if i%3!=1:
            leaves['rosette'](b,ray(a+.414)*.498+up*.016,rng.uniform(.204,.367),rng,7)
    for j in range(7):
        a=j*2.4+(.347 if fruit else 0)
        start=1.226+.081*j
        n=ray(a)
        branch(b,[(up*start,.158),(n*.368+up*(start+.293),.128),
                  (ray(a+.127)*.798+up*(start+.574),.088),
                  (n*1.237+up*(start+1.38),.041)],9,a)
        branch(b,[(n*.455+up*(start+.358),.085),(ray(a+.48)*.816+up*(start+.693),.052),
                  (ray(a+.69)*1.088+up*(start+1.28),.038)],7,a)
    if fruit:
        for i in range(9):
            a=tau*i/9+rng.uniform(-.194,.194)
            t=1.993+.244*sin(4*a)+.11*cos(7*a)
            r=rng.uniform(.176,.209)
            o=crown.point(a,t,1.077)-up*r*.15
            apple(b,o,r,a+.974)
            b.stalk(o+up*r*1.4+ray(a+.974)*(.27*r),crown.point(a,t-.09,.868),
                    .013,.023,'BarkWalnut')
    # Clover and oxeye daisies hug the roots, leaving the track clear.
    ground=Random(839 if fruit else 331)
    for j in range(9):
        a=j*2.4+.24
        foot=ray(a)*ground.uniform(.64,.89)+up*.014
        leaves['rosette'](b,foot,ground.uniform(.195,.31),ground,5)
        if j in (0,3,4,7):
            for i in range(2):
                flower=foot+ray(a+i*.78)*(.083+.129*i)+up*(.254+.11*i)
                b.stalk(foot,flower,.008,.006)
                b.bloom(flower,up+ray(a)*.83,.061+.019*i,'PetalIvory',7)
    b.build(name)

tree('Tree0Root',False)
tree('Tree1Root',True)

# Same hollow, stem and leaf as the fruit still on the bough.
fruit=leaves['Plant']()
apple(fruit,up*.184,.203,1.17)
fruit.build('Apple')

