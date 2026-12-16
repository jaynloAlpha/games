"""Spread reference mesh. X measures span, -Y chord, Z camber in metres.
Keep a single smooth surface for the shoulder, with overlapping feather tracts.
"""
from math import sin, cos, pi, sqrt, hypot

def wing(body,side,tag):
    mesh=B()
    def loft(mat,m,n,section):
        vertices=[]
        faces=[]
        for i in range(m+1):
            for j in range(n):
                a=2*pi*j/n
                x,z,h=section(i/m,cos(a),sin(a))
                vertices.append((x*side,-z,h))
                if i:
                    k=(i-1)*n+j
                    l=(i-1)*n+(j+1)%n
                    faces.append((k,l,l+n,k+n))
        faces.extend([tuple(reversed(range(n))),tuple(range(m*n,(m+1)*n))])
        mesh.add_raw(mat,vertices,faces,recalc=True)
    def mantle(t,c,s):
        r=sqrt(max(.0001,1-(2*t-1)**2))
        return (.129+1.086*t,.007+.074*sin(pi*t)+.116*t+(.319-.077*t)*r*c,
                .02+(.151-.086*t)*r*s+.032*c*r)
    loft('goose',24,16,mantle)
    def feather(x,z,u,v,w,d,h,bow,mat='quill'):
        length=hypot(u-x,v-z)
        def vane(a,c,s):
            t=.5-.5*cos(pi*a)
            r=max(.0001,sin(pi*a))**.76
            offset=w*r*c+bow*sin(pi*t)
            return (x+t*(u-x)-(v-z)*offset/length,z+t*(v-z)+(u-x)*offset/length,
                    h+s*d*r+.028*sin(t*pi)-.024*t)
        loft(mat,11,8,vane)
    for i in range(6):
        t=i/5
        feather(.244+.536*t,.114+.03*t,.305+.69*t,-.428-.087*sin(pi*t)+.012*t+.012*cos(12*t),
                .121,.038,-.033+.019*t,.032)
    for i,(x,z) in enumerate([(1.174,-.451),(1.36,-.434),(1.547,-.381),(1.692,-.267),
                               (1.752,-.114),(1.708,.063),(1.488,.228)]):
        feather(.687+.029*i,.014+.04*i,x,z,.116-.004*i,.043,-.028+.006*i,.057,
                'quill' if i<3 else 'goose')
    for i in range(7):
        t=i/6
        feather(.235+.616*t,.175+.051*t,.363+.788*t,-.19+.044*t-.106*sin(t*pi)+.016*cos(16*t),
                .133,.043,.031-.01*t,.024,'goose')
    mesh.build('GooseWing'+tag,body)

