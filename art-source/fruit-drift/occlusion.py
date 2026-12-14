"""Bake short-range visibility into vertex colours, preserving UV seams."""
from math import cos, sin, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def bake(objects, radius, strength, existing=False):
    points, faces, batches = [], [], []
    for obj in objects:
        mesh = obj.data
        first = len(points)
        points.extend(obj.matrix_world @ v.co for v in mesh.vertices)
        faces.extend(tuple(first+i for i in face.vertices) for face in mesh.polygons)
        batches.append((obj, first))
    tree = BVHTree.FromPolygons(points, faces)
    rays = []
    for i in range(12):
        z = sqrt((i+.5)/12)
        r = sqrt(1-z*z)
        rays.append(Vector((cos(i*2.4)*r, sin(i*2.4)*r, z)))
    up = Vector((0, 0, 1))
    for obj, first in batches:
        mesh = obj.data
        normal_matrix = obj.matrix_world.to_3x3().inverted_safe().transposed()
        factors = []
        for vertex in mesh.vertices:
            normal = (normal_matrix @ vertex.normal).normalized()
            if normal.length < .1:
                factors.append(1.)
                continue
            rotation = up.rotation_difference(normal)
            origin = points[first+vertex.index]+normal*radius*.016
            shade = 0
            for ray in rays:
                distance = tree.ray_cast(origin, rotation @ ray, radius)[3]
                if distance is not None:
                    shade += 1-distance/radius
            factors.append(1-strength*shade/len(rays))
        if existing:
            layer = mesh.color_attributes["Paint"]
            for loop in mesh.loops:
                entry = layer.data[loop.index]
                f = factors[loop.vertex_index]
                r,g,b,a = entry.color
                entry.color = r*f,g*f,b*(.2+.8*f),a
        else:
            layer = mesh.color_attributes.new(name="Contact", type="BYTE_COLOR", domain="POINT")
            for entry, f in zip(layer.data, factors):
                entry.color = f,f,.18+.82*f,1
