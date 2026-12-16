"""Map boards along their grain, in metres, before exporting the prefab sheet."""
import re

def fibers(obj):
    mesh=obj.data
    if mesh.uv_layers or not any(re.search('Bark|Wood|Cedar|Oak|Timber|Plank|Drift|Walnut|Canvas|Cloth|Denim|Scarf|Straw',m.name) for m in mesh.materials):
        return
    # Each plank, handle and post is a separate connected component in the kit.
    roots=list(range(len(mesh.vertices)))
    def root(i):
        while i!=roots[i]:
            roots[i]=roots[roots[i]]
            i=roots[i]
        return i
    for e in mesh.edges:
        a,b=e.vertices
        roots[root(a)]=root(b)
    groups={}
    for v in mesh.vertices:
        groups.setdefault(root(v.index),[]).append(v.index)
    coords=[None]*len(roots)
    for ids in groups.values():
        points=[tuple(mesh.vertices[i].co) for i in ids]
        bounds=[max(vals)-min(vals) for vals in zip(*points)]
        axis=bounds.index(max(bounds))
        for i,p in zip(ids,points):
            coords[i]=(p[axis],p[(axis+1)%3]+.73*p[(axis+2)%3])
    layer=mesh.uv_layers.new(name='Fiber',do_init=False)
    for loop in mesh.loops:
        layer.data[loop.index].uv=coords[loop.vertex_index]

for obj in kit['col'].objects:
    if obj.type=='MESH':
        fibers(obj)
