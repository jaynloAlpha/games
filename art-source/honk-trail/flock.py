"""Small animals shared by the fountain, hills and farm."""
def lamb():
    root=empty('Sheep',(0,0,0))
    b=B()
    orb(b,'wool',0,.024,.522,.421,.517,.359)
    for j in range(10):
        a=.6283*j
        orb(b,'wool',.318*math.sin(a),.375*math.cos(a),.594+.061*math.sin(3*a),.162,.185,.163)
    for i in range(6):
        orb(b,'wool',.174*math.sin(i*1.047),.253*math.cos(i*1.047),.755,.161,.194,.158)
    orb(b,'wool',0,0,.828,.195,.219,.174)
    orb(b,'berry',0,-.371,.507,.252,.191,.182)
    dot(b,'brass',0,-.568,.408,.071)
    b.build('SheepMesh',root)
    for i in range(4):
        b=B()
        orb(b,'sheep_leg',0,0,-.127,.067,.073,.191)
        orb(b,'night',0,-.018,-.288,.074,.089,.064)
        b.build('SheepFoot'+str(i),root,((i%2-.5)*.434,-.262 if i<2 else .263,.35))
    b=B()
    orb(b,'wool',0,.067,0,.117,.14,.117)
    b.build('SheepTail',root,(0,.476,.568))
    b=B()
    orb(b,'sheep_face',0,-.103,.036,.243,.227,.237)
    orb(b,'sheep_face',0,-.226,-.042,.161,.131,.123)
    for s in (-1,1):
        orb(b,'sheep_face',s*.265,-.075,.105,.141,.079,.068,s*.38)
        orb(b,'blush',s*.278,-.127,.107,.093,.043,.038,s*.38)
        orb(b,'eye_white',s*.095,-.303,.091,.051,.038,.059)
        orb(b,'eye',s*.094,-.33,.094,.029,.024,.036)
        orb(b,'wool',s*.111,-.108,.218,.13,.142,.117)
    orb(b,'wool',0,-.161,.254,.111,.123,.133)
    orb(b,'blush',0,-.358,-.017,.058,.031,.037)
    b.build('SheepHead',root,(0,-.384,.602))

def bluebird():
    root=empty('Bird',(0,0,0))
    root.scale=(1.25,)*3
    b=B()
    orb(b,'bird_blue',0,.013,.193,.117,.183,.128)
    orb(b,'bird_belly',0,-.048,.161,.106,.145,.094)
    for s in (-1,1):
        b.cyl('beak',.013,.122,(s*.057,0,.067),segs=7)
        orb(b,'beak',s*.057,-.027,.016,.029,.049,.015)
    b.build('BirdBody',root)
    b=B()
    orb(b,'bird_blue',0,-.043,.045,.117,.111,.115)
    orb(b,'beak',0,-.154,.034,.052,.079,.039)
    for s in (-1,1):
        orb(b,'eye',s*.058,-.142,.079,.022,.019,.024)
        dot(b,'canvas',s*.061,-.157,.087,.007)
        orb(b,'bird_belly',s*.083,-.117,.04,.024,.023,.014)
    b.build('BirdHead',root,(0,-.096,.241))
    b=B()
    for s in (-1,1):
        b.ellipsoid('bird_dark',.039,.137,.022,(s*.025,.069,.022),(.25,0,-s*.183))
    b.build('BirdTail',root,(0,.138,.197))
    for s,tag in [(-1,'L'),(1,'R')]:
        b=B()
        orb(b,'bird_blue',s*.041,.045,0,.076,.127,.054)
        for j in range(3):
            b.ellipsoid('bird_dark',.037,.123-j*.017,.025,(s*(.03+j*.04),.128,-.008),(.06,0,-s*.26))
        for j in range(4):
            b.ellipsoid('bird_blue',.028,.076-j*.009,.024,(s*(.029+j*.032),.077,.014),(.104,0,-s*.21),10,6)
        b.build('BirdWing'+tag,root,(s*.069,-.031,.231))
lamb()
bluebird()
