"""Goose skeleton and editable outstretched wing surfaces."""
wing=runpy.run_path(str(folder/'flight.py'),init_globals=globals())['wing']

def rig(body,root,head):
    for side,tag in [(-1,'L'),(1,'R')]:
        b=B()
        b.ellipsoid("eye",.047,.044,.062,(0,0,0),segs=14)
        b.ellipsoid("eye_white",.017,.017,.019,(side*.018,-.026,.03),segs=8,rings=5)
        b.build('GooseEye'+tag,head,(side*.181,-.166,.053))
        wing(body,side,tag)
        b=B()
        b.ellipsoid("goose",.091,.101,.111,(0,0,.035))
        b.cyl("beak",.036,.318,(0,0,-.145),segs=10,r_top=.045)
        leg=b.build('GooseLeg'+tag,root,(side*.137,0,.36))
        b=B()
        # A continuous web with three soft leading lobes.
        top,bottom=[],[]
        for i in range(32):
            a=2*pi*i/32
            spread=.106+.037*math.cos(a)
            x=spread*math.sin(a)
            y=-.067-.156*math.cos(a)-.018*math.cos(7*a)*max(0,math.cos(a))
            top.append((x,y,-.024))
            bottom.append((x,y,-.058))
        verts=top+bottom+[(0,-.054,.004),(0,-.054,-.063)]
        faces=[]
        for i in range(32):
            j=(i+1)%32
            faces.extend([(i,j,64),(32+j,32+i,65),(j,i,32+i,32+j)])
        b.add_raw('beak',verts,faces,recalc=True)
        for i in [-1,0,1]:
            b.ellipsoid('beak',.037,.125,.024,(i*.048,-.104,-.022),(0,0,i*.443))
        b.ellipsoid("beak_dark",.043,.073,.028,(0,.03,-.026))
        b.build('GooseFoot'+tag,leg,(0,0,-.297))

def neck_joints(neck):
    b=B()
    b.ellipsoid('goose',.136,.139,.198,(0,0,.079),(-.067,0,0),20,12)
    middle=b.build('GooseThroat',neck,(0,-.038,.286))
    b=B()
    b.ellipsoid('goose',.148,.159,.19,(0,-.058,.078),(.51,0,0),20,12)
    upper=b.build('GooseNape',middle,(0,0,.185))
    return upper,(0,-.142,.205)

