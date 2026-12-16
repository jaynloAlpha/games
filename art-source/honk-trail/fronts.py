"""Finish the clock tower and barn in place before the fibre UV pass.
Coordinates follow the original tower() and cottages.homestead() jambs.
"""
import bmesh
from math import sin, cos, pi


for key,hexcode in {
    'WoodSpruce':'234747','WoodGreen':'315e59','WoodGreenLit':'3b7068',
    'WoodLarch':'985738','WoodWine':'983a2d','WoodBarn':'bb4c36',
    'WoodRed':'c65236','WoodStraw':'e9ce99','WoodButtermilk':'f6e2b7',
    'MetalIron':'47362d','MetalHandle':'795035','StoneCourse':'b89b77',
    'StoneToe':'988164','StoneFlint':'9f866e','StoneSand':'c7af8b'
}.items():
    mats[key]=kit['make_mat']('Mat'+key,tuple(c/255 for c in bytes.fromhex(hexcode)))


def fit(name,b):
    # Keep a single static mesh per building and the existing local transform.
    target=bpy.data.objects[name].data
    trim=b.build('_front',smooth=False)
    slots=[]
    for mat in trim.data.materials:
        if target.materials.find(mat.name)<0:
            target.materials.append(mat)
        slots.append(target.materials.find(mat.name))
    bm=bmesh.new()
    bm.from_mesh(target)
    count=len(bm.faces)
    bm.from_mesh(trim.data)
    for f in bm.faces[count:]:
        f.material_index=slots[f.material_index]
    bm.to_mesh(target)
    bm.free()
    extra=trim.data
    bpy.data.objects.remove(trim,do_unlink=True)
    bpy.data.meshes.remove(extra)


def arch(b,mat,y,z,outer,inner,depth):
    verts,faces=[],[]
    n=32
    for i in range(n+1):
        a=i*pi/n
        for r,d in [(outer,0),(outer,-depth),(inner,-depth),(inner,0)]:
            verts.append((r*cos(a),y+d,z+r*sin(a)))
        if i:
            for j in range(4):
                u=4*(i-1)+j
                v=4*(i-1)+(j+1)%4
                faces.append((u,v,v+4,u+4))
    faces.append((3,2,1,0))
    faces.append(tuple(range(n*4,n*4+4)))
    b.add_raw(mat,verts,faces,recalc=True)


def masonry(name,b,height,half_width,half_depth,opening,cap):
    # Recess just the visible front skin of the existing plinth by 24 mm.
    # The outer faces of the individual stones stop at the old footprint.
    mesh=bpy.data.objects[name].data
    material=mats['sandstone' if name=='Clock' else 'slab']
    indices={i for f in mesh.polygons if mesh.materials[f.material_index]==material
             for i in f.vertices}
    for i in indices:
        p=mesh.vertices[i].co
        if p.y<0 and p.z<height+.01:
            p.y+=.024
    mesh.update()
    for sign in (-1,1):
        width=(half_width-opening)/2
        for i in range(2):
            x=sign*(opening+(i+.5)*width)
            block(b,'StoneToe' if i else 'StoneFlint',x,-half_depth+.064,
                  height*.5-.029,width-.006,.128,height+.057,s=.018)
        block(b,'StoneSand',sign*(half_width+opening)/2,-half_depth+.075,
              height+cap*.5,width*2-.014,.149,cap,s=.019)


def clock():
    b=B()
    masonry('Clock',b,.209,1.485,1.485,.793,.171)
    # Original door backing is at -1.5155. Rails project toward the camera,
    # staying behind the two horizontal brass strips at -1.57.
    for side in (-1,1):
        block(b,'WoodLarch',side*.719,-1.454,1.415,.135,.138,1.828,s=.022)
        block(b,'WoodSpruce',side*.629,-1.529,1.395,.045,.038,1.848,s=.008)
        block(b,'WoodGreenLit',side*.565,-1.538,1.432,.096,.049,1.689,s=.011)
        block(b,'WoodGreen',side*.259,-1.526,1.256,.501,.03,1.082,s=.012)
        block(b,'WoodSpruce',side*.502,-1.544,1.256,.035,.03,1.105,s=.008)
        block(b,'WoodGreenLit',side*.48,-1.547,1.256,.022,.027,1.058,s=.007)
        # Stone shoes under the timber posts.
        block(b,'StoneLightCap',side*1.136,-1.433,.462,.692,.128,.147,s=.021)
        block(b,'WoodHeart',side*1.24,-1.299,.604,.23,.205,.159,s=.019)
        block(b,'WoodCut',side*1.24,-1.308,.688,.247,.217,.05,s=.01)
    for h in (.657,1.86):
        block(b,'WoodGreenLit',0,-1.538,h,1.105,.049,.125,s=.017)
    for h in (.747,1.768):
        block(b,'WoodSpruce',0,-1.544,h,.993,.028,.032,s=.007)
    block(b,'WoodSpruce',0,-1.546,1.256,.032,.034,1.022,s=.007)
    block(b,'WoodGreen',0,-1.54,.391,1.296,.05,.227,s=.014)
    for h in (.55,1.97):
        block(b,'BrassTip',0,-1.568,h,1.276,.035,.055,s=.012)
    coin(b,'MetalIron',.565,-1.57,1.177,.066,.027)
    coin(b,'BrassShade',.565,-1.593,1.177,.045,.03)
    orb(b,'BrassTip',.565,-1.617,1.177,.046,.051,.046)
    # Arched transom and a shallow fanlight above the glazed upper rail.
    arch(b,'WoodLarch',-1.392,2.321,.79,.655,.132)
    arch(b,'WoodSpruce',-1.516,2.321,.655,.568,.042)
    arch(b,'WoodGreenLit',-1.533,2.321,.578,.522,.034)
    arch(b,'dusk',-1.515,2.321,.528,.003,.015)
    for a in (-.91,0,.91):
        block(b,'WoodGreen',.26*sin(a),-1.546,2.32+.26*cos(a),.044,.049,.534,a,s=.009)
    coin(b,'BrassEdge',0,-1.553,2.321,.066,.045)
    block(b,'WoodGreenLit',0,-1.546,2.294,1.132,.05,.079,s=.012)
    for i in range(4):
        block(b,'WoodGreen',.263*(i-1.5),-1.525,2.119,.25,.032,.227,s=.008)
    # The original single sill ends at -1.7155. Split its tread and give it
    # a second, narrower rise, both within that limit.
    for side in (-1,1):
        block(b,'StoneSand',side*.405,-1.59,.159,.803,.25,.07,s=.016)
    block(b,'StoneCourse',0,-1.538,.231,1.449,.157,.105,s=.017)
    block(b,'StoneLightCap',0,-1.563,.287,1.469,.154,.04,s=.012)
    fit('Clock',b)


clock()


def barn():
    b=B()
    masonry('Barn',b,.238,2.95,2.16,1.87,.087)
    # A warm and a cool board alternate sparingly under the original cross
    # braces, which start at -2.297. The darker gaps read as real narrow joints.
    for side in (-1,1):
        for i,material in enumerate(('WoodBarn','WoodRed','clay','WoodBarn','WoodRed')):
            x=side*(.22+i*.322)
            block(b,material,x,-2.317,1.442,.306,.027,2.58,s=.009)
        # Framing members, meeting the outer stile below the dark hinge straps.
        for x in (.111,1.637):
            block(b,'WoodWine',side*x,-2.338,1.438,.096,.039,2.61,s=.011)
        for h in (.189,2.698):
            block(b,'WoodWine',side*.869,-2.35,h,1.608,.046,.141,s=.011)
            for x in (.205,1.524):
                coin(b,'WoodLarch',side*x,-2.398,h,.026,.019)
        for h in (.558,2.312):
            b.cyl('MetalIron',.035,.177,(1.709*side,-2.443,h),segs=12)
            for dz in (-.079,.079):
                b.cyl('MetalHandle',.038,.024,(1.709*side,-2.443,h+dz),segs=12)
            coin(b,'MetalIron',side*1.614,-2.468,h,.023,.017)
            coin(b,'BrassEdge',side*1.614,-2.481,h,.013,.012)
        # The old round handle projects to -2.518. A forged drop pull hangs
        # from it, and all the new hardware stays behind its foremost point.
        block(b,'MetalIron',side*.199,-2.393,1.45,.142,.13,.32,s=.043)
        coin(b,'MetalHandle',side*.199,-2.482,1.52,.068,.027)
        coin(b,'BrassEdge',side*.199,-2.507,1.52,.027,.018)
        verts,faces=kit['lathe']([(.068,-.011),(.074,-.018),(.091,-.018),(.098,-.009),
                                   (.098,.009),(.091,.018),(.074,.018),(.068,.01),(.068,-.011)],20)
        b.add_raw('MetalHandle',[(side*.199+x,-2.48-z,1.398+y*1.18) for x,y,z in verts],faces)
        # Oak threshold, set just above ground. A thin strip of clean wood
        # catches light at the bottom edge of each door.
        block(b,'WoodHeart',side*.875,-2.325,.025,1.741,.338,.11,s=.019)
        block(b,'WoodHoney',side*.875,-2.365,.089,1.74,.253,.044,s=.011)
        block(b,'WoodButtermilk',side*1.784,-2.36,.158,.173,.167,.204,s=.015)
        block(b,'WoodStraw',side*1.784,-2.37,.26,.189,.177,.053,s=.012)
        block(b,'WoodButtermilk',side*1.784,-2.32,2.842,.204,.211,.161,s=.022)
        block(b,'WoodStraw',side*1.784,-2.333,2.769,.229,.222,.051,s=.012)
        block(b,'StoneSand',side*2.789,-2.049,.366,.225,.222,.105,s=.017)
    block(b,'WoodButtermilk',0,-2.327,2.953,3.781,.226,.139,s=.014)
    block(b,'WoodStraw',0,-2.355,2.859,3.774,.156,.053,s=.008)
    block(b,'WoodHeart',0,-2.323,3.071,3.785,.289,.089,s=.014)
    fit('Barn',b)


barn()

