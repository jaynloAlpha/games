// Paint one world-space mask for paths, contact shade and canopy cover.
// Near-field texture is tiled in metres, independent of the size of the map.
(function(T,G){
  const {sin,cos,PI,hypot}=Math;
  function groundMask(mobile){
    const canvas=document.createElement('canvas'),scale=mobile?16:32;
    canvas.width=96*scale;canvas.height=68*scale;
    const c=canvas.getContext('2d');
    c.fillStyle='#000';c.fillRect(0,0,canvas.width,canvas.height);
    c.scale(scale,scale);c.translate(48,34);
    c.globalCompositeOperation='lighten';c.lineCap=c.lineJoin='round';
    function road(nodes,w){
      c.beginPath();
      nodes.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));
      for(let i=1;i<=12;i++){
        c.strokeStyle='rgb('+Math.round(255*i/12)+',0,0)';
        c.lineWidth=w*(1.48-.087*i);c.stroke();
      }
    }
    function shade(x,z,w,h,weight,angle=0,canopy=false){
      c.save();c.translate(x,z);c.rotate(angle);c.scale(w,h);
      const radial=c.createRadialGradient(0,0,0,0,0,1);
      function stop(t,k){
        const value=Math.round(weight*k*255);
        radial.addColorStop(t,canopy?'rgb(0,0,'+value+')':'rgb(0,'+value+',0)');
      }
      stop(0,1);stop(.36,.84);stop(.73,.26);stop(1,0);
      c.fillStyle=radial;c.fillRect(-1,-1,2,2);c.restore();
    }
    function finish(map){
      const size={Barn:[5,4],Cafe:[5,4],Cottage:[5,4],Clock:[2.7,2.6],Hedge:[1.59,1.37],
        Mill:[3.9,3.8],Garden:[3,1.51],OrchardWall:[3.3,1.03],Rail:[1.56,.56],Bench:[1.95,1.09],
        Stall:[1.79,1.37],Hay:[1,.92],FountainRoot:[2.33,2.33],Verge:[.45,.34]};
      for(const o of map.decor){
        const {model,x,z,size:k,yaw}=o;
        const tree=model.startsWith('Tree');
        const [w,h]=tree?[1.76,1.69]:size[model]||[.83,.72];
        shade(x,z,w*k,h*k,model==='Verge'?.36:tree||model==='Hedge'?.98:.76,-yaw);
        if(tree)shade(x+1.83*k,z+1.24*k,4.7*k,4.16*k,.99,-yaw,true);
        if(model==='Rail'){
          for(const d of [-1,1])shade(x+d*cos(yaw),z-d*sin(yaw),.43,.44,.97);
        }
      }
      for(const z of T.crossings)shade(T.stream(z),z,5.1,2.32,.84);
      shade(-11.18,7.62,.66,.48,.51);
      for(const [id,,,x,z] of T.cargo){
        const stand=T.foodStands[id];
        if(stand)shade(x,z,stand[2]*1.08,stand[3]*1.18,.79);
      }
      for(const [id,,x,z] of T.stations){
        if(id==='plates'||id==='oven')shade(x,z,1.33,1.17,.67);
        if(id==='flourBag')shade(x,z,.73,.69,.72);
      }
      const tex=new G.CanvasTexture(canvas);
      tex.anisotropy=2;return tex;
    }
    return {road,finish};
  }

  // Tileable short, curved brush marks. Bright tips catch the sun in broken groups.
  function nap(rand){
    const canvas=document.createElement('canvas'),n=512;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d');
    c.fillStyle='#808080';c.fillRect(0,0,n,n);c.lineCap='round';
    for(let i=0;i<6200;i++){
      const x=rand()*n,y=rand()*n,bend=sin(.063*x+.024*y)*2.7+(rand()-.5)*4;
      for(let j=-1;j<2;j++){
        const u=x+3*j,v=y+rand()*4,a=bend+1.92*j,h=2+rand()*6;
        c.strokeStyle=rand()>.46?'#ffffffe0':'#111111ac';c.lineWidth=.8+1.69*rand();
        for(const dx of (u<10?[0,n]:u>n-10?[0,-n]:[0]))for(const dy of (v<10?[0,n]:v>n-10?[0,-n]:[0])){
          c.beginPath();c.moveTo(u+dx,v+dy);
          c.quadraticCurveTo(u+dx+.18*a,v+dy-.72*h,u+dx+a,v+dy-h);c.stroke();
        }
      }
    }
    const tex=new G.CanvasTexture(canvas);tex.wrapS=tex.wrapT=G.RepeatWrapping;tex.anisotropy=4;
    return tex;
  }
  function streetAtlas(){
    // Four texels per metre, aligned to the same road graph as the paper map.
    const sheet=document.createElement('canvas');sheet.width=3072;sheet.height=1152;
    const c=sheet.getContext('2d');
    c.fillStyle='black';c.fillRect(0,0,sheet.width,sheet.height);
    c.lineJoin='round';c.lineCap='round';c.globalCompositeOperation='lighten';
    for(const b of T.wild.towns){
      c.save();
      c.translate((b.i%4+.5)*768,(Math.floor(b.i/4)+.5)*576);
      c.scale(4,4);c.translate(-b.p.x,-b.p.z);
      for(const {u,v,dx,dz} of b.lines){
        c.beginPath();c.moveTo(u,v);c.lineTo(u+dx,v+dz);
        for(let i=0;i<5;i++){
          c.strokeStyle='rgb('+(48+i*51)+',0,0)';
          c.lineWidth=(3.37-i*.506)*(dx*dx+dz*dz<100?.63:1);
          c.stroke();
        }
      }
      for(const q of b.stops){
        const paint=c.createRadialGradient(q.x,q.z,2,q.x,q.z,6);
        paint.addColorStop(0,'#e00000');paint.addColorStop(1,'black');
        c.fillStyle=paint;c.fillRect(q.x-6,q.z-6,12,12);
      }
      for(const q of b.buildings.concat(b.trees)){
        c.save();c.translate(q.x,q.z);c.rotate(-(q.yaw||0));c.scale(q.w?q.w+2:2.6,q.d?q.d+1.74:2.6);
        const shadow=c.createRadialGradient(0,0,.23,0,0,1);
        shadow.addColorStop(0,q.w?'#00dd00':'#0037bb');shadow.addColorStop(1,'black');
        c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
      }
      c.restore();
    }
    const texture=new G.CanvasTexture(sheet);texture.flipY=false;return texture;
  }
  function sod(mask,brush,decor,plot,weather){
    const streets=streetAtlas();
    const lamps=decor.filter(o=>o.model==='Lantern').map(o=>new G.Vector2(o.x,o.z));
    const mat=new G.MeshLambertMaterial();
    mat.onBeforeCompile=s=>{
      T.softLight(s);
      Object.assign(s.uniforms,{weather,roadPlot:plot,streets:{value:streets},hamlets:{value:T.wild.towns.map(b=>new G.Vector4(b.p.x,b.p.z,b.w/2,b.h/2))},wildGrass:{value:T.wild.regions.map(r=>new G.Color(r.grass).convertSRGBToLinear())},lanterns:{value:lamps},lampTime:T.night,paint:{value:mask},nap:{value:brush},fibers:{value:T.pigment()}});
      s.vertexShader='varying vec2 hillside;varying vec2 patchXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n patchXZ=position.xz;hillside=vec2(position.y,normal.y);');
      s.fragmentShader='uniform vec3 weather;uniform vec3 roadPlot;uniform sampler2D streets;uniform vec4 hamlets[8];uniform vec3 wildGrass[8];uniform sampler2D paint,nap,fibers; uniform float lampTime;uniform vec2 lanterns['+lamps.length+'];varying vec2 hillside;varying vec2 patchXZ;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec2 p=patchXZ;
        vec4 field=texture2D(fibers,p*.064)-.5;
        vec4 tufts=texture2D(fibers,p*.43)-.5;
        vec4 dirt=texture2D(fibers,p*.82)-.5;
        vec3 mask=texture2D(paint,(p+tufts.rg*.34+dirt.gb*.084)/vec2(96.,-68.)+.5).rgb;
        float napColor=texture2D(nap,(p+.062*tufts.rr)*vec2(.273,-.273)).r-.5;
        float broad=field.r+.49*field.g+.26*tufts.r;
        float v=clamp(.46+1.56*broad+.29*tufts.g,0.,1.);
        vec3 grass=mix(vec3(.136,.239,.04),vec3(.416,.443,.067),v);
        float forest=smoothstep(6.,17.,p.x)*smoothstep(5.,15.,-p.y);
        grass=mix(grass,grass*vec3(.34,.77,1.61),forest);
        grass*=mix(vec3(1.),vec3(1.37,.91,.91),smoothstep(9.,18.,-p.x)*smoothstep(6.,17.,-p.y));
        float openLand=smoothstep(-2.,5.,max(abs(p.x)-48.,abs(p.y)-32.));
        if(openLand>0.){
          float weight=smoothstep(35.,780.,length(p));
          vec2 warped=p+weight*vec2(142.*sin(p.y*.0062)+62.*cos(p.x*.015-p.y*.022),
            143.*sin(p.x*.0051)+55.*sin(p.y*.012+p.x*.024));
          float zoneAngle=atan(warped.y,warped.x)*1.27323954+8.;
          // The same soft widths as W.climate. Break up the seam with
          // irregular grass islands rather than a straight tint boundary.
          float band=.138+.128*(1.-smoothstep(180.,820.,length(p)));
          zoneAngle+=.019*sin(.158*p.x+.104*p.y)+.013*cos(.067*p.x-.192*p.y)+.061*broad;
          vec3 pasture=vec3(0.);
          for(int i=0;i<8;i++){
            float sectorGap=abs(mod(zoneAngle-float(i)+4.,8.)-4.);
            pasture+=wildGrass[i]*(1.-smoothstep(.5-band,.5+band,sectorGap));
          }
          grass=mix(grass,pasture*(.61+v*.48),openLand);
          vec2 lane=p-vec2(10.,3.);
          lane+=smoothstep(51.,115.,length(p))*vec2(sin(p.y*.083)*5.+cos(p.y*.031)*12.,sin(p.x*.071)*6.+cos(p.x*.044)*11.);
          vec2 gap=abs(mod(lane+55.,110.)-55.);
          float track=(1.-smoothstep(.23,1.49,min(gap.x,gap.y)+.46*broad));
          // Keep survey-grid roads out of courtyards and open water.
          vec2 local=p-roadPlot.xy;
          if(roadPlot.z>=20. && dot(local,local)<676.){
            float k=roadPlot.z-20.;
            float lane=abs(local.x+.62*sin(local.y*.46)+.4*broad);
            float road=(1.-smoothstep(.36,1.53,lane))*smoothstep(-4.,1.,local.y);
            if(abs(k-4.)<.4)road=(1.-smoothstep(.49,1.4,abs(local.y+5.)+.086*broad))*smoothstep(7.,10.,abs(local.x));
            if(abs(k-6.)<.4)road=1.-smoothstep(.11,.88,abs(local.x-3.4*sin(local.y*.25)));
            if(abs(k-3.)<.4||abs(k-9.)<.4||abs(k-11.)<.4)
              road=max(road,(1.-smoothstep(.65,2.4,abs(local.y+.84)+broad))*(1.-smoothstep(5.,10.,abs(local.x))));
            if(abs(k-18.)<1.6||k>20.5||abs(k-12.)<1.6)road=0.;
            track=mix(road*.72,track,smoothstep(11.,24.,length(local)));
          }
          // The cart lane and the pilgrims' path turn into the nearest north-south road.
          // Use world coordinates so the junction stays put as plots stream out.
          vec2 kiln=p-vec2(-1566.,-95.),choir=p-vec2(-1179.,-1147.);
          if(dot(kiln,kiln)<3600.||dot(choir,choir)<900.){
            bool mill=abs(kiln.x)<60.;
            vec2 yard=mill?kiln:choir;
            float turn=smoothstep(5.,mill?38.:19.,yard.y);
            float joinX=lane.x+(mill?1540.:1210.);
            float verge=abs(mix(yard.x,joinX,turn)+.53*sin(yard.y*.46)*(1.-turn)+.21*broad);
            float spur=(1.-smoothstep(mill?.88:.57,mill?2.15:1.61,verge))*smoothstep(2.,4.,yard.y);
            track=max(track,spur*(1.-smoothstep(mill?38.:19.,mill?42.:22.,yard.y)));
          }
          vec3 paths=vec3(track,0.,0.);
          for(int i=0;i<8;i++){
            vec2 delta=p-hamlets[i].xy;
            vec2 edge=abs(delta)-hamlets[i].zw;
            float street=1.-smoothstep(-2.,7.,max(edge.x,edge.y));
            if(street>0.){
              vec2 page=vec2(mod(float(i),4.),floor(float(i)/4.));
              vec2 coord=(page+.5+(delta+tufts.rg*.3+dirt.gb*.06)/vec2(192.,144.))/vec2(4.,2.);
              vec3 town=texture2D(streets,coord).rgb;
              float plaza=1.-smoothstep(6.,12.,length(delta+vec2(0.,3.6)));
              town.r=mix(town.r,.14+.23*smoothstep(-.2,.24,broad),plaza);
              paths=mix(paths,town,street);
              grass=mix(grass,wildGrass[i]*(.61+v*.48),street*.91);
            }
          }
          mask=mix(mask,paths,openLand);
        }
        // Two scales of broken brush marks, with broad sweeps between them.
        float under=texture2D(nap,(p.yx+.14*field.rg)*vec2(-.187,.223)).r-.5;
        grass*=1.+napColor*.47+under*.24+tufts.g*.19+dirt.b*.12;
        float fall=max(0.,cos(6.28318*(weather.z-.625)));
        float seasonFrost=max(0.,cos(6.28318*(weather.z-.875)));
        grass*=mix(vec3(1.),vec3(1.52,.86,.67),fall*fall);
        grass=mix(grass,vec3(.62,.74,.73),seasonFrost*seasonFrost*clamp(.29+broad*.52,0.,.59));
        grass*=mix(vec3(.71,.86,1.09),vec3(1.07,1.03,.96),smoothstep(-.22,.27,broad));
        float plaza=length(p-vec2(9.,2.));
        float worn=smoothstep(5.6,10.1,plaza+1.4*broad);
        float zone=mask.r+tufts.g*.93+dirt.g*.59+napColor*.12+field.g*.73;
        float trail=smoothstep(.25,.81,zone)*worn;
        float fringe=1.-smoothstep(.02,.22,abs(zone-.47));
        float rut=1.-smoothstep(.005,.071,abs(mask.r-.91));
        vec3 earth=mix(vec3(.478,.241,.098),vec3(.829,.521,.237),clamp(.43+broad+tufts.r+.76*dirt.g,0.,1.));
        float chips=smoothstep(.157,.262,dirt.g+.5*tufts.b);
        earth*=1.+dirt.b*.31+tufts.b*.25-rut*.086-.42*chips;
        float wornLane=smoothstep(.56,.97,mask.r)*worn;
        float mud=weather.x*smoothstep(-.28,.12,field.r+tufts.g+.18*dirt.b);
        earth*=1.-wornLane*(.076+.13*rut)-mud*vec3(.41,.39,.27);
        // Depressions on flat paths retain a broken reflection after rain.
        float basin=field.r+tufts.g*.36+dirt.b*.11;
        float puddle=smoothstep(.11,.18,basin)*smoothstep(.98,.999,hillside.y)*wornLane*smoothstep(.17,.88,weather.x);
        float glimmer=.5+.5*sin(p.y*38.+6.*tufts.r+weather.y*1.65);
        vec3 reflection=mix(vec3(.216,.305,.345),vec3(.573,.702,.721),glimmer*.34+field.g*.32);
        earth=mix(earth,reflection,puddle*.83);
        earth+=vec3(.077,.112,.16)*mud*smoothstep(.09,.19,dirt.g+.21*field.b);
        earth+=vec3(.17,.112,.048)*smoothstep(.21,.37,dirt.b);
        vec3 ground=mix(grass,earth,trail)*(1.-fringe*.086*worn);
        float bluff=(1.-smoothstep(.65,.886,hillside.y+.094*broad))*openLand*smoothstep(1.,5.,hillside.x);
        vec3 cliff=mix(vec3(.198,.15,.133),vec3(.42,.339,.249),v);
        cliff*=.86+.13*sin(hillside.x*3.4+field.r*4.+p.y*.25)+.28*dirt.r;
        ground=mix(ground,cliff,bluff*(1.-trail*.74));
        float frost=smoothstep(37.,52.,hillside.x+5.*broad)*smoothstep(.62,.93,hillside.y);
        ground=mix(ground,vec3(.71,.818,.853)*(1.+field.g*.164),frost*openLand);
        // Paint a worn approach and an irregular verge under each small
        // work site. The snowy track compresses to blue instead of brown.
        vec2 q=p-roadPlot.xy;
        if(abs(roadPlot.z-39.)<.4){
          // Snow banks taper around the glacial channel. Keep skate marks in
          // the ice pigment so they follow the terrain, even at its far end.
          vec2 bay=vec2(q.x+.21*sin(q.y*1.21),max(0.,abs(q.y+7.)-6.15));
          float ice=1.-smoothstep(1.86,2.84,length(bay)+.57*broad+.36*tufts.r);
          float seam=abs(sin(q.x*3.3+q.y*1.72+.36*field.r+.14*dirt.g));
          float streak=(1.-smoothstep(.02,.136,seam))*smoothstep(.046,.36,field.g+.28*broad);
          vec3 blue=mix(vec3(.19,.44,.63),vec3(.47,.78,.89),clamp(.58+.91*broad+.42*field.g,0.,1.));
          ground=mix(ground,blue+vec3(.25,.21,.17)*streak+.15*dirt.b,ice);
        }
        if(dot(q,q)<92. && roadPlot.z<20.){
          float k=roadPlot.z;
          float lane=abs(q.x-.053*q.y*q.y+.51*sin(q.y*1.11));
          float gate=(1.-smoothstep(.55,1.4,lane+.71*broad))*smoothstep(0.,3.,q.y)*(1.-smoothstep(5.,9.,q.y));
          float dist=length(q*vec2(.88,1.12))+.68*sin(q.x*1.4+q.y*.37)+broad*2.9;
          float floorMask=1.-smoothstep(2.73,5.18,dist);
          float worn=clamp(.56+.49*field.r+.47*dirt.g,.18,1.);
          float natural=step(abs(k-2.),.4)+step(abs(k-11.),.4)+step(abs(k),.4);
          vec3 bed=mix(earth*vec3(.78,.82,.81),grass*.76,natural);
          if(abs(k-6.)<.5)bed=vec3(.32,.491,.64)*(1.+broad*.42);
          ground=mix(ground,bed,max(floorMask,gate)*worn);
          ground*=1.-.12*smoothstep(3.65,5.33,dist)*(1.-smoothstep(5.47,7.11,dist));
        }
        float nearTree=mask.b;
        float silt=(1.-smoothstep(-.24,.14,hillside.x+tufts.g*.15))*(1.-openLand);
        ground=mix(ground,vec3(.195,.134,.068)*(1.+.47*broad),silt*.84);
        ground*=1.-.095*mud;
        float leaves=sin(weather.y*.65+p.y*1.4+field.r*5.)*.04;
        float dapple=smoothstep(.01,.22,leaves+tufts.r+tufts.g+.46*field.g+.29*dirt.b);
        float glade=nearTree*(.32+.24*field.g-.49*dapple);
        float roots=smoothstep(.72,.98,mask.g+tufts.g*.33);
        ground=mix(ground,vec3(.221,.12,.062)*(1.+tufts.g+dirt.b*.61),roots*.78);
        ground*=1.-mask.g*vec3(.52,.55,.37);
        ground*=1.-glade*vec3(1.18,.75,.26);
        ground+=vec3(.16,.119,.011)*dapple*(1.-weather.x*.8)*(.12+nearTree)*(1.-mask.g);
        float cloud=texture2D(fibers,p*.015-weather.y*vec2(.0054,.0027)).r;
        ground*=1.-vec3(.119,.097,.054)*smoothstep(.416,.632,cloud)*(1.-.68*weather.x);
        ground+=vec3(.31,.29,.21)*puddle*trail*smoothstep(.87,.98,glimmer)*(1.-lampTime);
        if(lampTime>.01){
          float warm=0.;
          for(int i=0;i<${lamps.length};i++){
            vec2 xy=p-lanterns[i];
            warm=max(warm,1.-smoothstep(0.,8.6,dot(xy,xy)));
          }
          ground+=lampTime*warm*(ground+vec3(.29,.08,.006))*vec3(1.31,.49,.06);
        }
        diffuseColor.rgb=mix(ground,vec3(.306,.184,.104),1.-smoothstep(3.59,3.65,plaza));
      `);
    };
    return mat;
  }

  // Four staggered courses. Each slab has a bevel, an uneven warm edge and
  // a dark foot. One indexed mesh for the entire square.
  function flagstones(scene,rand){
    const xyz=[],rgb=[],normal=[],indices=[];
    const shades=[0xd6aa86,0xd9b18c,0xcda37d,0xc9a688,0xe1bb91,0xd9b693].map(c=>new G.Color(c).convertSRGBToLinear());
    for(let row=0;row<4;row++){
      const inner=1.39+row*.564,count=14+4*row,delta=2*PI/count;
      for(let i=0;i<count;i++){
        const a0=(i+.31*row)*delta,outer=inner+.56+(row===3?(rand()-.54)*.064:0);
        const tone=shades[Math.floor(rand()*shades.length)],h=.014+rand()*.006;
        const begin=xyz.length/3;
        for(let level=0;level<3;level++){
          const edge=[.002,.004,.021][level],y=[-.019,h-.012,h][level];
          for(let k=0;k<=4;k++)for(const d of [0,1]){
            const r=d?outer-edge:inner+edge;
            const a=a0+delta*k/4+(.5-k*.25)*2*edge/r;
            const light=[.39,.78,1.01][level]*(.48+.52*T.smooth(1.44,2.32,r));
            const ca=cos(a),sa=sin(a);
            xyz.push(9+ca*r,y,2+sa*r);
            rgb.push(tone.r*light,tone.g*light,tone.b*light);
            const nr=[.94,.46,.029][level]*(d?1:-1),nt=(k===0?-1:k===4?1:0)*[.94,.53,.021][level];
            normal.push(nr*ca-nt*sa,[.3,.86,1][level],nr*sa+nt*ca);
            const j=xyz.length/3-1;
            if(level===2&&d&&k)indices.push(j-3,j-1,j-2,j-1,j,j-2);
          }
          if(!level)continue;
          const top=begin+level*10,loop=[0,2,4,6,8,9,7,5,3,1];
          for(let j=0;j<10;j++){
            const m=top+loop[j],n=top+loop[(j+1)%10];
            indices.push(m-10,n-10,m,m,n-10,n);
          }
        }
      }
    }
    // Broken edge of the bakehouse apron. Stay on the shared level terrace.
    // Separate deterministic variation keeps meadow seeds unchanged.
    const stone=(x,z,w,d,i)=>{
      const y=T.floor(x,z),h=.014+.004*sin(i*2.17);
      const tone=shades[i%shades.length],base=xyz.length/3;
      const corners=[[-1,-.72],[-1,.72],[-.83,1],[.83,1],[1,.72],[1,-.72],[.83,-1],[-.83,-1]];
      for(let layer=0;layer<2;layer++){
        for(let j=0;j<8;j++){
          const [a,b]=corners[j],bevel=.022*layer;
          const u=x+a*(w/2-bevel),v=z+b*(d/2-bevel);
          const contact=Math.min(hypot(u+18,v-16.3),hypot(u+22.4,v-15));
          const light=(layer?.94:.63)*(.67+.33*T.smooth(.29,1.22,contact))*(.945+.055*cos(i));
          xyz.push(u,y+(layer?h:-.012),v);
          rgb.push(tone.r*light,tone.g*light,tone.b*light);
          normal.push(a*(layer?.019:.64),layer?1:.62,b*(layer?.019:.64));
          const l=base+j,r=base+(j+1)%8;
          if(!layer)indices.push(l,r,r+8,l,r+8,l+8);
          else if(j>0&&j<7)indices.push(base+8,l+8,r+8);
        }
      }
    };
    for(let row=0;row<6;row++){
      const count=[8,8,7,6,4,2][row];
      const start=[0,0,1,1,3,4][row];
      for(let j=start;j<start+count;j++){
        const x=-22.81+j*.687-(row%2)*.309;
        stone(x,14.96+row*.422,.677,.413,1+row*11+j);
      }
    }
    const geo=new G.BufferGeometry();
    for(const [key,array] of [['position',xyz],['color',rgb],['normal',normal]])geo.setAttribute(key,new G.Float32BufferAttribute(array,3));
    geo.setIndex(indices);
    const mat=new G.MeshLambertMaterial({vertexColors:true});
    mat.onBeforeCompile=s=>{
      T.softLight(s);
      s.uniforms.fibers={value:T.pigment()};
      s.vertexShader='varying vec2 stoneXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stoneXZ=position.xz;');
      s.fragmentShader='uniform sampler2D fibers;varying vec2 stoneXZ;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 grit=texture2D(fibers,stoneXZ*.67)-.5;
        vec4 pits=texture2D(fibers,stoneXZ*.23)-.5;
        float mica=smoothstep(.181,.288,grit.g+.58*grit.b);
        float pore=smoothstep(.21,.322,pits.b+.5*pits.g);
        float wear=1.-smoothstep(1.59,2.25,length(stoneXZ-vec2(9.,2.)));
        diffuseColor.rgb*=.87+.52*grit.r+.35*grit.g+.36*grit.b+.31*pits.r+.4*mica-.32*pore;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.73,.82,.89),wear);
      `);
    };
    const m=new G.Mesh(geo,mat);m.receiveShadow=true;scene.add(m);
  }

  function verges(scene,game,mobile,rand,meadow,grass,flowers){
    const bins=new Map(),time={value:0},goose={value:new G.Vector2()};
    const mat=new G.MeshLambertMaterial({side:G.DoubleSide,vertexColors:true});
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{breeze:time,visitor:goose});
      s.vertexShader='attribute float growth;uniform float breeze;uniform vec2 visitor;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-visitor;
        float contact=1.-smoothstep(.23,.63,length(delta));
        float gust=.022*sin(position.z*2.3+position.x+breeze*2.7)+.013*cos(position.x*5.1-breeze*3.6);
        transformed.xz+=growth*(vec2(gust,.34*gust)+contact*delta*.42);
        float clump=.054*sin(position.x*1.83+position.z*.57)+.033*cos(position.z*2.1);
        transformed.y+=growth*(clump-.079*contact);
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal*faceDirection);');
    };
    const tones=[0xbdc553,0x96af36,0xadc340,0xe0d567,0x92ac3c].map(c=>new G.Color(c).convertSRGBToLinear());
    function tuft(x,z,h){
      if(hypot(x-9,z-2)<3.665||T.wet(x,z)||T.bridge(x,z))return;
      const y=T.land(x,z)-.026,bin=Math.floor(x/8)*16+Math.floor(z/8);
      if(!bins.has(bin))bins.set(bin,{pts:[],norm:[],tint:[],flex:[],tri:[]});
      const {pts,norm,tint,flex,tri}=bins.get(bin);
      const phase=rand()*PI*2;
      for(let i=0;i<(mobile?4:6);i++){
        const a=phase+2.39*i,dx=cos(a),dz=sin(a),c=tones[Math.floor(rand()*5)];
        const width=.011+.012*rand(),size=h*(.57+.54*rand()),bend=.31+.65*rand();
        const id=pts.length/3;
        for(const [t,w,k] of [[0,.65,.2],[.49,1,.68],[.89,.66,.99],[1,.21,1.14]]){
          const r=(.16+t*t*bend)*size;
          for(const d of [-1,1]){
            pts.push(x+dx*r+dz*d*w*width,y+size*(t-.152*t*t*bend),z+dz*r-dx*d*w*width);
            tint.push(c.r*k,c.g*k,c.b*(k+.14));norm.push(.41*dx,.91,.41*dz);flex.push(t);
          }
        }
        for(let j=id;j<id+6;j+=2)tri.push(j,j+1,j+2,j+2,j+1,j+3);
      }
    }
    function patch(x,z,r,count,large=false){
      const a=rand()*6.28;
      for(let i=0;i<count;i++){
        const u=x+r*cos(a+2.4*i)*rand(),v=z+r*sin(a+2.4*i)*rand();
        if(i===0&&large)(rand()>.78?flowers:grass).push([u,v,.84+rand()*.84,a]);
        tuft(u,v,(large?.13:.072)+rand()*(large?.131:.065));
      }
    }
    for(const o of game.map.decor){
      if(o.z>12||o.z< -10||o.x< -23||o.x>20)continue;
      const {x,z,model,yaw}=o;
      if(model==='Rail'||model==='OrchardWall'){
        const length=model==='Rail'?1:2;
        for(let j=0;j<length*6;j++){
          const d=length*(2*rand()-1),f=.23*(j%2?1:-1);
          const px=x+d*cos(yaw)+f*sin(yaw),pz=z+f*cos(yaw)-d*sin(yaw);
          patch(px,pz,.34,6,j%3===0);
          if(j%2===0&&!T.wet(px,pz))grass.push([px,pz,1.67+.34*Math.abs(sin(j+x)),j*2.4]);
        }
      }
      if(model.startsWith('Tree')||model==='Hedge'||model==='Lantern'){
        const r=model==='Lantern'?.25:model==='Hedge'?1.14:.86;
        for(let i=0;i<12;i++){
          const a=2.4*i,dist=r*(.73+.52*rand())*o.size;
          patch(x+dist*cos(a),z+dist*sin(a),.29,6,i%2===0);
        }
      }
    }
    for(let i=0;i<36;i++){
      const a=i*2.4,r=3.72+rand()*.14;
      patch(9+cos(a)*r,2+sin(a)*r,.18,3);
    }
    for(let i=0;i<225;i++){
      const x=-21+rand()*39,z=-8+rand()*21;
      if(meadow(x,z))patch(x,z,.53,4+Math.floor(rand()*8),i%8===1);
    }
    const meshes=[];
    for(const {pts,norm,tint,flex,tri} of bins.values()){
      const geo=new G.BufferGeometry();
      for(const [key,arr] of [['position',pts],['normal',norm],['color',tint],['growth',flex]]){
        geo.setAttribute(key,new G.Float32BufferAttribute(arr,key==='growth'?1:3));
      }
      geo.setIndex(tri);geo.computeBoundingSphere();
      const m=new G.Mesh(geo,mat);m.receiveShadow=true;scene.add(m);meshes.push(m);
    }
    return function update(p,t){
      time.value=t;goose.value.set(game.goose.x,game.goose.z);
      for(const m of meshes){
        const {center,radius}=m.geometry.boundingSphere;
        m.visible=hypot(p.x-center.x,p.z-center.z)<radius+(mobile?10:15);
      }
    };
  }
  T.turf=function(scene,game,mobile){
    let seed=1357;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const map=groundMask(mobile);
    flagstones(scene,rand);
    const weather={value:new G.Vector3()};
    const plot={value:new G.Vector3(1e4,1e4,-1)};
    return {road:map.road,material:()=>sod(map.finish(game.map),nap(rand),game.map.decor,plot,weather),
      seed:(...args)=>{
        const paint=verges(scene,game,mobile,rand,...args);
        return (p,t)=>{
          weather.value.set(Math.max(game.street?.rain??game.life.rain,game.life.damp||0),t,game.almanac.yearPhase);
          const site=game.trip.near.find(q=>(q.kind==='riddle'||q.pass)&&T.dist(q,p)<64);
          if(site)plot.value.set(site.x,site.z,site.pass?20+site.i*3+site.j:site.riddle);
          else plot.value.set(1e4,1e4,-1);
          paint(p,t);
        };
      }};
  };
})(globalThis.Trail,THREE);
