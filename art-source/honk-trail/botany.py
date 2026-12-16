"""Shared foliage geometry for the fruit orchard and the plaza.
All leaf growth is in local model coordinates. The palette is linear COLOR_0
multiplied by the corresponding material, so instancing and pivot cuts survive.
"""
from mathutils import Vector
from math import sin, cos, pi, tau
from random import Random

up=Vector((0,0,1))
def ray(a):
    return Vector((sin(a),-cos(a),0))

# Albedos are upper bounds. Separate material names also select the game shader.
albedos={'LeafCanopy':'cbda75','LeafLime':'e8e982','LeafIvy':'78af75',
         'BarkWalnut':'ba8452','AppleRuby':'ff7133','PetalIvory':'fff9dd',
         'PetalSaffron':'ffbc3c','PetalCoral':'ff864d','PetalRose':'fe5641'}
for key,c in albedos.items():
    if key not in mats:
        mats[key]=kit['make_mat'](key,tuple(ch/255 for ch in bytes.fromhex(c)))

class Plant:
    def __init__(self):
        self.materials={}
        self.verts=[]
        self.colors=[]
        self.uv=[]
        self.faces=[]
        self.indices=[]

    def vertex(self,v,shade=1,tint=(1,1,1)):
        self.verts.append(tuple(v))
        self.uv.append((v.z,v.x+.62*v.y))
        self.colors.extend([min(1,max(0,x*shade)) for x in tint]+[1])
        return len(self.verts)-1

    def face(self,m,*i):
        self.faces.append(i)
        self.indices.append(self.materials.setdefault(m,len(self.materials)))

    def bridge(self,m,prev,row):
        for i in range(len(row)):
            self.face(m,prev[i-1],prev[i],row[i],row[i-1])

    def build(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        for key in self.materials:
            mesh.materials.append(mats[key])
        mesh.polygons.foreach_set('material_index',self.indices)
        mesh.polygons.foreach_set('use_smooth',[True]*len(self.indices))
        color=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
        color.data.foreach_set('color',self.colors)
        mesh.color_attributes.active_color=color
        # Separate parameter strip for leaf ribs. Non-leaf faces keep local coordinates.
        layer=mesh.uv_layers.new(name='LeafAndBark',do_init=False)
        for loop in mesh.loops:
            layer.data[loop.index].uv=self.uv[loop.vertex_index]
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        kit['col'].objects.link(obj)
        return obj

    def stalk(self,p,q,r,s,mat='LeafIvy',count=5):
        tangent=(q-p).normalized()
        ref=up if abs(tangent.z)<.9 else Vector((1,0,0))
        u=tangent.cross(ref).normalized()
        v=tangent.cross(u)
        rings=[]
        for o,w in ((p,r),(q,s)):
            rings.append([self.vertex(o+(u*cos(i*tau/count)+v*sin(i*tau/count))*w,
                                      .54+.19*sin(i*2.79)) for i in range(count)])
        self.bridge(mat,*rings)

    def blade(self,root,tip,lateral,width,mat,power=1,arch=.112,sway=0,tint=(1,1,1)):
        # Offset the two margins toward the tip for a shallow central fold.
        # Smoothly tapered shoulders avoid a sawtooth silhouette at a distance.
        d=tip-root
        scale=d.length
        n=d.cross(lateral).normalized()
        side=n.cross(d).normalized()
        stem=self.vertex(root,power*.21,tint)
        self.uv[stem]=(4,1)
        prev=None
        # Keep small foliage cheap. The close orchard silhouettes have a curled
        # lip, a raised midrib and two shoulders instead of a flat diamond.
        large=scale>.42
        ribs=(-1,-.48,0,.48,1) if large else (-1,0,1)
        for t,w,c in ((.17,.65,.45),(.39,1,.76),(.622,.938,.97),(.85,.49,1)):
            center=root+d*t+n*(arch*scale*sin(pi*t))+side*(sway*scale*sin(pi*t))
            row=[]
            for j in ribs:
                off=width*w*j
                v=center+side*off
                if j:
                    roll=.12*sin(t*pi)+sway*3*(t-.36)
                    v+=d*(.038*w*abs(j))+n*(off*roll-abs(off)*(.34-.16*j*j))
                row.append(self.vertex(v,power*c*(1.12-.38*abs(j)+.074*j),tint))
                self.uv[-1]=(4+j,1-t)
            for j in range(len(ribs)-1):
                if prev:
                    self.face(mat,prev[j],row[j],row[j+1],prev[j+1])
                else:
                    self.face(mat,stem,row[j],row[j+1])
            prev=row
        end=self.vertex(tip,power*1.12,tint)
        self.uv[end]=(4,0)
        for j in range(len(ribs)-1):
            self.face(mat,prev[j],end,prev[j+1])

    def bloom(self,root,n,r,mat='PetalIvory',count=5):
        n=n.normalized()
        u=n.cross(Vector((1,.1,.25))).normalized()
        v=n.cross(u)
        for i in range(count):
            a=tau*i/count
            d=cos(a)*u+sin(a)*v
            w=n.cross(d)
            # Round scalloped rim, gently cupped base, warm centre.
            middle=self.vertex(root+d*(r*.52)+n*(r*.163),1)
            rim=[]
            for j in range(12):
                b=tau*j/12
                point=root+r*(d*(.523+.55*cos(b))+w*(.47*sin(b)*(.92+.18*cos(b)))
                              +n*(.117+.103*cos(b)+.038*cos(2*b)))
                rim.append(self.vertex(point,.86+.12*cos(b)))
            for j in range(12):
                self.face(mat,middle,rim[j-1],rim[j])
        prev=None
        for t,h in ((.36,.11),(.34,.265),(.209,.373)):
            row=[self.vertex(root+r*(t*(u*cos(i*pi/4)+v*sin(i*pi/4))+n*h),.51+1.28*h)
                 for i in range(8)]
            if prev:self.bridge('PetalSaffron',prev,row)
            prev=row
        self.face('PetalSaffron',*prev)

class Crown:
    """A lobed understorey carrying overlapping tiers of fanned leaves."""
    def __init__(self,model,rng,center,radii,phase=0,low=False,apple=False):
        self.model=model
        self.rng=rng
        self.center=Vector(center)
        self.rx,self.ry,self.rz=radii
        self.phase=phase
        self.low=low
        self.apple=apple

    def point(self,a,t,scale=1):
        radial=ray(a)
        x=a+self.phase
        k=sin(t)
        lobes=.087*sin(3*x+.33*t)+.073*cos(5*x-.65*t)+.03*sin(9*x+1.6*t)
        rise=.134*sin(3*x-.73)+.075*cos(5*x-.34*t)+.035*sin(8*x+t)
        if self.low:
            rise+=.126*sin(a-.41)+.055*cos(4*x)
        layer=k*(1+k*lobes)
        return self.center+Vector((self.rx*(layer*radial.x+.094*cos(t)),
                                   self.ry*(layer*radial.y+.046*cos(2*t)),
                                   self.rz*(cos(t)+rise*k)))*scale

    def normal(self,a,t):
        du=self.point(a+.01,t)-self.point(a-.01,t)
        dv=self.point(a,t+.01)-self.point(a,t-.01)
        return dv.cross(du).normalized()

    def grow(self):
        b=self.model
        rng=self.rng
        # A dark closed interior seen only through gaps and from underneath.
        base=b.vertex(self.point(0,pi,.84),.11)
        prev=None
        for j in range(1,10):
            t=pi*(1-j/10)
            row=[b.vertex(self.point(tau*i/24,t,.864),.092+.068*(1+cos(t)),(.59,.86,.84))
                 for i in range(24)]
            if prev:b.bridge('LeafIvy',prev,row)
            else:
                for i in range(24):b.face('LeafIvy',base,row[i],row[i-1])
            prev=row
        b.face('LeafIvy',*prev)
        # Each tier starts beneath the previous one and curves over its neighbour.
        # The gradient and overlapping tips make a dense, readable outline in motion.
        layers=(.44,.72,1,1.28,1.56,1.84,2.10,2.35)
        for j,t in enumerate(layers):
            count=round((32 if self.low else 38)*sin(t))
            offset=rng.uniform(0,1)
            for i in range(count):
                a=tau*(i+offset+.113*sin(i*2.38))/count
                q=a+.088*sin(3*a+2*t)
                fan=sin(6*q+1.8*t+self.phase)
                v=t+rng.uniform(-.104,.104)+.091*fan
                u=max(.043,v-rng.uniform(.48,.61))
                spread=sin(i*2.1)*.122
                root=self.point(q+spread,u,.928)
                tip=self.point(q,v,rng.uniform(1.047,1.14)+.043*fan)
                if self.low and tip.z<.025:
                    tip.z=.025+rng.random()*.048
                side=ray(q+pi/2)
                # Width follows local circumference rather than a fixed leaf size.
                pitch=(self.point(q+.025,t)-self.point(q-.025,t)).length*tau/(.05*count)
                width=min(.244 if self.low else .418,pitch*rng.uniform(.79,1.02))
                light=.215+.768*(.5+.5*cos(v+.056))
                light*=rng.uniform(.77,1.14)*(.95+.11*cos(a*5+t*2))
                mat='LeafLime' if (j<3 and i%4==1) else 'LeafCanopy' if j<5 or (j==5 and fan>0) else 'LeafIvy'
                warm=(.72+.26*cos(v*.94)) if self.low or self.apple else .76
                tint=(warm*rng.uniform(.74,1),.99,.47+rng.random()*.29)
                b.blade(root,tip,side,width,mat,light,.164,rng.uniform(-.089,.089),tint)
        # Young, lighter growth projects beyond the old crown in small fans.
        # Use independent randomness so fruit and trunk positions stay stable.
        shoots=Random(149 if self.low else 331 if self.apple else 217)
        for i in range(10 if self.low else 21):
            a=2.4*i+self.phase
            t=shoots.uniform(.58,1.94)
            origin=self.point(a,t-.16,1.037)
            for j in (-1,0,1):
                q=a+.094*j
                tip=self.point(q,t+.2-.088*abs(j),1.174+shoots.random()*.05)
                width=(.101 if self.low else .197)*shoots.uniform(.73,1.09)
                if self.low and tip.z<.09:continue
                light=(.68+.28*cos(t))*(1.09-.18*abs(j))
                b.blade(origin,tip,ray(q+pi/2),width,'LeafCanopy' if t>1.06 else 'LeafLime',
                        light,.15,.064*j,(.82,.99,.57))
        # A separate terminal shoot closes the centre of the radial whorls.
        crown=self.point(0,0,1.098)
        span=.232 if self.low else .475
        for i in range(8):
            a=i*2.4+self.phase
            n=ray(a)
            root=crown-n*(span*.29)
            tip=crown+span*(n*(.82+.179*sin(7*a))+up*(.158*cos(3*a)-.069))
            b.blade(root,tip,ray(a+pi/2),span*.41,'LeafLime' if i%3==0 else 'LeafCanopy',
                    .782+.105*sin(i),.207,.035,(.922,1,.59))

def rosette(b,o,r,rng,count=6):
    for i in range(count):
        a=i*2.41+o.x
        tip=o+r*(ray(a)*rng.uniform(.59,1.03)+up*rng.uniform(.22,.94))
        b.blade(o,tip,ray(a+pi/2),r*.303,'LeafIvy' if i%3 else 'LeafCanopy',
                rng.uniform(.39,.81),arch=.172)

def hedge():
    b=Plant()
    rng=Random(610)
    shrub=Crown(b,rng,(0,0,.47),(1.084,.733,.599),low=True)
    shrub.grow()
    for a,t,r in [(-.77,.886,.102),(-.551,.97,.065),(.45,1.217,.098),(.34,1.406,.069),
                  (1.586,.792,.077),(2.883,1.134,.104),(3.147,.946,.063),(4.56,1.173,.085)]:
        n=shrub.normal(a,t)
        root=shrub.point(a,t,1.14)
        b.stalk(shrub.point(a,t,.794),root,.012,.008)
        b.bloom(root,n+up*.28,r)
    for i in range(16):
        a=i*2.4
        n=ray(a)
        o=Vector((n.x*1.074,n.y*.71,.007))
        rosette(b,o,.163,rng,4)
    b.build('Hedge')

def posy(wild):
    b=Plant()
    rng=Random(829)
    base=up*.008
    rosette(b,base,.282,rng,9)
    for x,h,y,r in [(-.127,.286,-.064,.103),(.117,.33,-.069,.092),(.01,.434,-.014,.122)]:
        root=Vector((x,h*.021+y,h))
        b.stalk(base,root,.017,.014)
        b.bloom(root,Vector((1.94*x,-.68,.86)),r,
                'PetalIvory' if wild else 'PetalCoral' if h>.4 else 'PetalRose',7 if wild else 5)
    if not wild:
        for i in (-1,1):
            b.blade(up*.121,Vector((i*.113,-.169,.074)),Vector((1,0,.4))*.2,.046,
                    'PetalSaffron',.91,.155)
    b.build('Verge' if wild else 'Posy')

if __name__!='foliage_library':
    hedge()
    posy(True)
    posy(False)

