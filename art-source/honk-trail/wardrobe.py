"""The three regulars at the crossing and the goose's knitted scarf.
Executed with build-world.py's part builder and material library. Keep rig
nodes (including eyes, hands and the free-standing hat) at their old pivots.
"""
import bmesh
from math import cos, sin, tau, pi, sqrt
from mathutils import Vector


for key,hex_color in {
        'ClothMarine':'2c4167','ClothStorm':'203551','ClothBlue':'45608a',
        'ClothMint':'69bfa0','ClothGreen':'429783','ClothMaize':'f6ba52',
        'ClothOchre':'db8c38','ClothThread':'eac591','ClothStraw':'ffd985',
        'CanvasSaddle':'945233','CanvasChestnut':'733e29','ClothPersimmon':'dc792b',
        'ClothRed':'c73928','ScarfFold':'ec281d','ScarfHem':'fd5137'}.items():
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(hex_color)))


def reclothe(name,b):
    """Change the mesh without changing the object's identity, scale or children."""
    target=bpy.data.objects[name]
    temp=b.build('_tailoring')
    old=target.data
    target.data=temp.data
    bpy.data.objects.remove(temp,do_unlink=True)
    if old.users==0:
        bpy.data.meshes.remove(old)
    target.data.name=name


def seam(b,material,points,width,closed=False,dashes=False):
    """Rounded piping or running stitches following a sampled contour."""
    verts,faces=[],[]
    pts=[Vector(p) for p in points]
    sides=5
    for i,p in enumerate(pts):
        start=pts[i-1] if i or closed else p
        end=pts[(i+1)%len(pts)] if closed or i<len(pts)-1 else p
        direction=(end-start).normalized()
        if not i:
            u=direction.orthogonal().normalized()
        else:
            u=(u-direction*direction.dot(u)).normalized()
        v=direction.cross(u)
        for j in range(sides):
            a=tau*j/sides
            verts.append(tuple(p+width*(u*cos(a)+v*sin(a))))
            if (closed or i+1<len(pts)) and (not dashes or i%2==0):
                r=i*sides+j
                s=i*sides+(j+1)%sides
                faces.append((r,s,(s+sides)%(len(pts)*sides),(r+sides)%(len(pts)*sides)))
        if dashes or not closed and i in (0,len(pts)-1):
            cap=tuple(range(i*sides,(i+1)*sides))
            faces.append(cap[::-1] if i==0 or dashes and not i%2 else cap)
    b.add_raw(material,verts,faces)


def rim(b,material,x,y,z,rx,ry,width,count=28,dashes=False):
    seam(b,material,[(x+rx*cos(tau*i/count),y+ry*sin(tau*i/count),z)
                     for i in range(count)],width,True,dashes)


def shell(b,mat,profile,segments=28):
    kit['loft'](b,mat,[(z,0,r,r) for z,r in profile],segments)


def boot(name,tag):
    b=B()
    orb(b,{'Farmer':'jeans','Traveler':'ClothStorm','Post':'denim'}[name],
        0,0,-.198,.147,.17,.288)
    # Rounded welt, heel and toe. Move the centre of each section forward
    # as the boot widens, then turn up the toe at the sole.
    kit['loft'](b,'bark',[(-.71,-.07,.128,.186),(-.707,-.078,.154,.222),
        (-.693,-.082,.169,.24),(-.666,-.087,.169,.25),(-.654,-.087,.161,.247)],22)
    kit['loft'](b,'boot',[(-.669,-.088,.153,.231),(-.65,-.089,.166,.245),
        (-.589,-.093,.165,.241),(-.539,-.087,.158,.225),(-.505,-.067,.147,.203),
        (-.471,-.023,.139,.167),(-.442,0,.143,.149),(-.348,0,.148,.146)],22)
    shell(b,'leather',[(-.452,.149),(-.444,.164),(-.413,.167),(-.365,.169),
                       (-.352,.162),(-.351,.145)],20)
    rim(b,'CanvasChestnut',0,0,-.423,.165,.165,.007,20)
    reclothe(name+'Leg'+tag,b)


def tunic(name,main,edge):
    b=B()
    # Fitted shoulders and a slightly flared lower hem. A double layer makes
    # the thin shadow under the edge independent of the direction of light.
    kit['loft'](b,edge,[(-.296,0,.336,.25),(-.29,0,.373,.277),(-.271,0,.371,.271)],28)
    kit['loft'](b,main,[(-.281,0,.362,.266),(-.273,0,.378,.286),(-.24,0,.386,.291),
                        (-.126,0,.371,.283),(.086,0,.344,.27),(.292,0,.359,.259),
                        (.374,0,.348,.248),(.429,0,.271,.218),(.467,0,.192,.165)],28)
    rim(b,'ClothThread',0,0,-.237,.385,.291,.0055,64,True)
    seam(b,edge,[(0,-.283,-.255),(0,-.287,-.19),(0,-.27,.081),
                 (0,-.257,.313),(0,-.233,.387)],.009)
    for z,y in ((-.129,-.282),(.057,-.272),(.226,-.262)):
        b.ellipsoid('boot',.03,.019,.036,(.044,y,z),segs=10,rings=6)
    kit['loft'](b,'canvas',[(.369,0,.243,.215),(.396,0,.273,.234),(.421,0,.282,.246),
                            (.468,0,.264,.23),(.478,0,.208,.173)],24)
    if name=='Traveler':
        # Rolled blanket, saddle bag and straps are part of the torso, so they
        # never drift off when the traveler bends to retrieve his stolen hat.
        block(b,'CanvasChestnut',0,.287,.063,.607,.352,.685,s=.116)
        block(b,'CanvasSaddle',0,.393,-.025,.547,.207,.462,s=.068)
        block(b,'oak',0,.481,.062,.535,.064,.166,s=.026)
        b.cyl('ClothGreen',.142,.693,(0,.342,.409),(0,pi/2,0),22)
        for side in (-1,1):
            b.cyl('ClothMint',.118,.012,(side*.346,.342,.409),(0,pi/2,0),20)
            b.cyl('CanvasChestnut',.148,.057,(side*.212,.342,.409),(0,pi/2,0),18)
            block(b,'CanvasChestnut',side*.172,.511,-.011,.054,.031,.233,s=.012)
            coin(b,'brass',side*.172,.522,-.07,.022,.023)
            seam(b,'CanvasSaddle',[(side*.24,-.164,.13),(side*.237,-.184,.293),
                    (side*.245,-.153,.401),(side*.25,.02,.43),(side*.235,.219,.305)],.034)
            coin(b,'brass',side*.237,-.207,.168,.024,.014)
            # Canted, curved pocket welts, following the side of the coat.
            seam(b,edge,[(side*.11,-.262,-.061),(side*.186,-.241,-.057),
                         (side*.247,-.203,-.042)],.016)
        orb(b,'ClothRed',0,-.008,.414,.298,.271,.091)
        orb(b,'scarf',0,-.025,.456,.303,.274,.084)
    elif name=='Post':
        seam(b,'CanvasSaddle',[(-.238,.093,.42),(-.24,-.125,.416),(-.197,-.214,.333),
                (-.054,-.271,.207),(.11,-.26,.082),(.252,-.178,-.022)],.034)
        block(b,'CanvasChestnut',.293,-.174,-.087,.287,.349,.364,s=.065)
        block(b,'CanvasSaddle',.293,-.342,-.078,.268,.074,.313,s=.031)
        block(b,'oak',.293,-.369,.014,.278,.06,.157,s=.023)
        block(b,'CanvasChestnut',.293,-.398,-.046,.065,.034,.128,s=.014)
        coin(b,'brass',.293,-.415,-.065,.026,.012)
    else:
        # One patch pocket is enough for the farm shirt.
        seam(b,edge,[(-.248,-.189,.196),(-.25,-.195,.075),
                   (-.201,-.222,.041),(-.154,-.244,.071),(-.154,-.239,.194)],.008)
        seam(b,edge,[(-.248,-.191,.186),(-.203,-.217,.185),(-.154,-.24,.186)],.015)
    reclothe(name+'Coat',b)
    for side,tag in ((-1,'L'),(1,'R')):
        boot(name,tag)
        b=B()
        # Rounded, turned-up cuffs. Keep the grab point at the palm centre.
        orb(b,main,side*.039,0,-.155,.148,.152,.255)
        b.cyl('canvas',.146,.112,(side*.071,0,-.318),segs=20)
        for h,r in ((-.268,.142),(-.369,.14)):
            rim(b,'canvas',side*.071,0,h,r,r,.012,20)
        rim(b,'ClothThread',side*.071,0,-.338,.146,.146,.005,32,True)
        orb(b,'skin',side*.075,-.058,-.471,.106,.107,.173)
        orb(b,'skin',side*.066,-.11,-.617,.128,.142,.134)
        dot(b,'skin',side*.008,-.216,-.583,.061)
        reclothe(name+'Arm'+tag,b)


tunic('Traveler','ClothMint','ClothGreen')
tunic('Post','ClothMarine','ClothStorm')
tunic('Farmer','ClothMaize','ClothOchre')


def remove_hat(name,keys):
    head=bpy.data.objects[name+'Head']
    mesh=head.data
    old={mats[k] for k in keys}
    bm=bmesh.new()
    bm.from_mesh(mesh)
    faces=[f for f in bm.faces if mesh.materials[f.material_index] in old]
    bmesh.ops.delete(bm,geom=faces,context='FACES')
    bm.to_mesh(mesh)
    bm.free()
    for i in reversed(range(len(mesh.materials))):
        if mesh.materials[i] in old:
            mesh.materials.pop(index=i)
    return head


def sun_hat():
    head=remove_hat('Farmer',['straw','wheat','tomato','gold','canvas'])
    b=B()
    # A shallow rolled edge and one line of running stitches around the
    # straw plaits. The crown has a depressed centre instead of a flat lid.
    shell(b,'straw',[(.285,.32),(.28,.433),(.265,.579),(.272,.61),(.286,.621),
                     (.296,.615),(.304,.58),(.327,.433),(.336,.34)],40)
    rim(b,'ClothStraw',0,0,.288,.611,.611,.012,56)
    rim(b,'ClothOchre',0,0,.31,.551,.551,.0056,96,True)
    rim(b,'ClothStraw',0,0,.319,.488,.488,.007,44)
    shell(b,'ClothStraw',[(.293,.394),(.361,.403),(.438,.378),(.575,.35),
                          (.601,.334),(.608,.294),(.581,.166),(.579,.049)],32)
    shell(b,'ClothRed',[(.324,.401),(.331,.416),(.355,.416),
                        (.407,.399),(.418,.391),(.419,.371)],32)
    b.build('FarmerAccessory',head)


def post_cap():
    head=remove_hat('Post',['denim','night','gold'])
    b=B()
    shell(b,'ClothStorm',[(.243,.41),(.25,.442),(.283,.447),(.331,.446),(.353,.436)])
    shell(b,'ClothMarine',[(.283,.441),(.308,.46),(.428,.474),(.466,.473),(.491,.456),
                           (.506,.409),(.521,.298),(.531,.139),(.534,.053)],32)
    rim(b,'ClothBlue',0,0,.488,.453,.453,.009,40)
    rim(b,'ClothThread',0,0,.504,.423,.423,.005,80,True)
    b.ellipsoid('brass',.034,.034,.015,(0,0,.536))
    # Curved peak with a lower centre, tucked into the band.
    orb(b,'ClothStorm',0,-.306,.265,.35,.318,.04)
    seam(b,'ClothBlue',[(.34*cos(pi*i/18),-.306-.312*sin(pi*i/18),.259)
                         for i in range(19)],.008)
    coin(b,'brass',0,-.463,.379,.073,.021)
    coin(b,'ClothStorm',0,-.481,.379,.058,.016)
    block(b,'wheat',0,-.493,.379,.077,.011,.051,s=.004)
    seam(b,'CanvasSaddle',[(-.037,-.5,.396),(0,-.5,.37),(.037,-.5,.396)],.005)
    b.build('PostAccessory',head)


def travel_hat():
    b=B()
    # Local space of PropHat. The same loose object follows the owner's head,
    # a goose bill, a returning hand or the ground.
    shell(b,'ClothPersimmon',[(-.014,.22),(-.018,.336),(-.01,.377),(.002,.395),
                              (.013,.394),(.022,.38),(.02,.337),(.028,.219)],40)
    rim(b,'ClothOchre',0,0,.013,.386,.386,.008,44)
    rim(b,'ClothThread',0,0,.022,.36,.36,.0044,78,True)
    shell(b,'ClothPersimmon',[(.005,.224),(.05,.23),(.105,.211),(.231,.177),
                              (.259,.165),(.272,.148),(.271,.127),(.245,.078),(.238,.024)])
    shell(b,'band',[(.082,.222),(.099,.22),(.141,.206),(.144,.198)])
    shell(b,'ClothRed',[(.024,.224),(.033,.238),(.09,.227),(.102,.217),(.102,.207)])
    # A single swept, tapered feather and shaft, nestled behind the ribbon.
    b.ellipsoid('feather',.042,.016,.122,(.253,-.043,.165),(0,.45,-.32),12,6)
    seam(b,'wheat',[(.204,-.065,.064),(.233,-.057,.132),(.272,-.06,.216)],.0045)
    b.ellipsoid('CanvasChestnut',.036,.028,.026,(.218,-.078,.053))
    reclothe('PropHat',b)


sun_hat()
post_cap()
travel_hat()


def fit_hair(name,hair):
    """Keep the curls inside each crown, including when the hat is stolen."""
    mesh=bpy.data.objects[name+'Head'].data
    hair_points={i for polygon in mesh.polygons if mesh.materials[polygon.material_index]==mats[hair]
                 for i in polygon.vertices}
    for i in hair_points:
        p=mesh.vertices[i].co
        if p.z>.248:
            # The travel hat sits forward of the head centre. Fit the movable
            # prop and the underlying silhouette separately.
            cy=-.046 if name=='Traveler' else 0
            limit=.278 if name=='Traveler' else .377
            radius=sqrt(p.x*p.x+(p.y-cy)**2)
            if radius>limit:
                f=1-min(1,(p.z-.248)/.065)*(1-limit/radius)
                p.x*=f
                p.y=(p.y-cy)*f+cy
    mesh.update()


fit_hair('Traveler','bark')
fit_hair('Farmer','timber')


def scarf():
    b=B()
    # The knot stays on the neck. Two offset tails bend over the shoulder.
    # A rounded rectangular section keeps a broad face visible from overhead.
    for outer in (False,True):
        length=.402 if outer else .306
        width=.063 if outer else .052
        fabric='scarf' if outer else 'ScarfFold'
        def cloth(t,u,v=0):
            x=(-.105*t if outer else .037*t)+width*(.68+.32*sin(2.2*t))*u
            y=t*length+(.013*u if outer else -.009*u)*t
            z=(.013 if outer else -.026)+.023*sin(pi*t)-(.07 if outer else .017)*t*t
            z+=t*(.011*cos(4.2*u+.74*t)+.019*u)+.021*v
            return (x,y,z)
        verts,faces=[],[]
        section=[(-1,0),(-.964,.55),(-.84,.95),(-.46,1),(0,1),(.46,1),(.84,.95),
                 (.964,.55),(1,0),(.964,-.55),(.84,-.95),(.46,-1),(0,-1),(-.46,-1),
                 (-.84,-.95),(-.964,-.55)]
        n=len(section)
        for i in range(13):
            for k,(u,v) in enumerate(section):
                verts.append(cloth(i/12,u,v))
                if i:
                    r=(i-1)*n+k
                    s=(i-1)*n+(k+1)%n
                    faces.append((r,s,s+n,r+n))
        faces.extend([tuple(reversed(range(n))),tuple(range(12*n,13*n))])
        b.add_raw(fabric,verts,faces,recalc=True)
        seam(b,'ScarfHem',[cloth(.945,u/5,.99) for u in range(-4,5)],.0046)
        for i in range(4):
            u=(i-1.5)*.47
            a=Vector(cloth(.986,u))
            end=a+Vector(((-.011 if outer else .006)+u*.009,.043+.004*cos(i*5),-.013))
            seam(b,fabric,[a,a.lerp(end,.55)+Vector((0,0,.004)),end],.013)
            b.ellipsoid(fabric,.012,.012,.012,tuple(end),segs=7,rings=4)
    b.build('GooseScarf',bpy.data.objects['GooseNeck'],(-.145,.095,.234))


scarf()

