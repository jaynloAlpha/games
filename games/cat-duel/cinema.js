// Cinematic effects read the simulation, never drive hit tests or camera-dependent input.
const Cinema=(()=>{
  const {ease,clamp}=Duel;
  const pi=Math.PI;
  // ink, accent, highlight, lens push, camera roll, horizontal lead, vertical lead
  const shots={
    cream: ['#072643','#1ab5fa','#abffff',.31,-.072,20,17],
    shadow:['#180e31','#ff3056','#ffdf78',.43,-.13,66,-16],
    tiger: ['#310f0a','#ff6124','#ffdf57',.42,.06,21,66],
    baby:  ['#4c1346','#fa539a','#fff298',.26,.135,41,24],
    snow:  ['#071f54','#57baff','#e4ffff',.21,-.115,14,41],
    tank:  ['#1d2231','#ed7120','#ffe6a4',.39,.043,71,11],
    calico:['#490e32','#fc6291','#ffe5d1',.27,.168,14,21],
    tux:   ['#0c1337','#12c495','#ccfff1',.45,-.04,60,2],
    sand:  ['#441133','#ff7229','#fff184',.32,.137,9,23],
    bamboo:['#072b22','#53b73f','#deff72',.36,-.078,59,-16],
    box:   ['#381336','#fc355c','#ffdc75',.39,-.119,36,34],
    volt:  ['#160d41','#9344ff','#fffa83',.24,.055,10,73]
  };

  // Track through the opening pose, follow the active body, and cut to the
  // actual impact point only for an unblocked last strike.
  function view(arena,match){
    const s=arena.cue;
    const actor=match.cats.find(c=>c.state==='flurry' && c.frame>0);
    if(s?.phase==='impact'){
      const cat=match.cats[s.id],kind=cat.style.kind;
      const [ink,edge,light,zoom,tilt,pan,rise]=shots[kind];
      const t=s.age/40, fade=1-ease((t-.59)/.41), enter=ease(t/.16);
      const hard=['tiger','volt','tank'].includes(kind);
      const push=hard? .48+.66*enter-.3*ease(t/.52) : .23+.77*ease(t/.49);
      const swing=kind==='calico'||kind==='baby'?Math.cos(4.5*t):1-t*.86;
      return {kind,ink,edge,light,fade,age:s.age,x:s.x,y:s.y,dir:s.dir,
        zoom:zoom*push*fade,angle:tilt*s.dir*swing*fade,
        center:s.x+s.dir*(pan*(ease(t/.5)-.78)-42),
        up:(rise*enter-22)*fade,hero:true};
    }
    if(actor){
      const kind=actor.style.kind,[ink,edge,light,zoom,tilt,pan]=shots[kind];
      const reach=actor.moves.flurry.beats.at(-1)[0];
      const t=actor.frame/reach;
      const fade=ease(actor.frame/6)*(1-ease((actor.frame-reach)/11));
      const slide=kind==='shadow'||kind==='tux'||kind==='tank';
      const dive=kind==='sand'||kind==='volt'||kind==='tiger';
      const beat=kind==='box'?Math.sin(actor.frame*pi/6):Math.sin(pi*t);
      return {kind,ink,edge,light,fade,age:actor.frame,x:actor.x,y:actor.lift+100,dir:actor.face,
        zoom:(dive?-.09:slide?.08:.065+.055*beat)*fade,
        angle:tilt*(slide?.38:dive?-beat:.66*beat)*fade*actor.face,
        center:actor.x+actor.face*(actor.spacing*.46+pan*beat),up:dive?13*fade:0};
    }
    if(match.pair){
      const {id,frame}=match.pair;
      const c=match.cats[id],d=match.cats[1-id], t=frame/c.style.toss.end;
      const fade=ease(frame/9)*ease((1-t)/.23);
      const [ink,edge,light,zoom,tilt]=shots[c.style.kind];
      return {kind:c.style.kind,ink,edge,light,fade,age:frame,x:c.x,y:c.lift+90,dir:c.face,
        zoom:zoom*fade*.53,angle:tilt*Math.sin(pi*2*t)*fade*c.face,
        center:(c.x+d.x)/2,up:0,grip:true};
    }
    return null;
  }

  function intro(arena,game) {
    const cue=arena.cue;
    if(cue?.phase!=='open')return;
    const {id,age}=cue, {ctx,width:w,height:h}=arena;
    const c=game.cats[id], {style}=c;
    const [ink,edge,light]=shots[style.kind];
    const t=age/20, alpha=ease(age/3)*ease((21-age)/4);
    const d=cue.dir;
    ctx.save();
    ctx.translate(w*.5,h*.485);
    ctx.scale(Math.min(w/1280,h/720),Math.min(w/1280,h/720));
    ctx.globalAlpha=alpha;
    ctx.save();
    ctx.scale(d,1);
    ctx.translate(-320*(1-ease(t*4))+120*ease((t-.74)/.26),0);
    ctx.rotate(-.056);
    arena.poly([-1250,-137,492,-162,399,-145,948,-147,812,142,-500,159,-352,141,-1250,151],edge);
    arena.poly([-1200,-121,450,-147,379,-132,935,-131,779,107,476,131,-1000,135],ink);
    ctx.clip();
    const radial=ctx.createRadialGradient(-223,38,30,-246,23,575);
    radial.addColorStop(0,light);radial.addColorStop(.38,edge);radial.addColorStop(1,ink);
    ctx.fillStyle=radial;ctx.fillRect(-987,-186,1920,390);
    for(let j=0;j<39;j++){
      const x=-440+(j*71+age*24)%1260, y=j*71%292-145;
      arena.poly([x-440,y+4,x,y,x-140,y+7],j%3?ink+'63':light+'a6');
    }
    const tile=Roster.findIndex(r=>r.kind===style.kind)*8+(t<.39?5:1);
    const size=668+t*76;
    ctx.translate(-330+t*116,24);
    ctx.rotate(-.06+t*.19);
    ctx.drawImage(Cats.studio,tile%10*360,Math.floor(tile/10)*360,360,360,-size*.5,-size*.55,size,size);
    ctx.restore();
    ctx.translate(d*(213+164*(1-ease(t*3)) - t*22),-9);
    ctx.rotate(-.052*d);
    arena.text(style.ultimate.name,5,10,80,edge,'center',9);
    arena.text(style.ultimate.name,0,2,80,'#fff9e9','center',5);
    ctx.restore();
  }

  function backdrop(arena,v){
    if(!v)return;
    const {ctx,width:w,height:h}=arena;
    ctx.save();
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,v.ink);grad.addColorStop(.64,v.hero?v.ink:v.edge+'70');grad.addColorStop(1,v.ink);
    ctx.globalAlpha=v.fade*(v.grip?.29:v.hero?.94:.66);
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    if(v.hero){
      ctx.globalAlpha=v.fade;
      arena.poly([0,0,w,0,w,20,0,20],v.ink);
      arena.poly([0,h-28,w,h-28,w,h,0,h],v.ink);
    }
    ctx.restore();
  }

  // Back layer is in arena coordinates. The whole motif follows the contact,
  // even on side switches. The central silhouette stays readable.
  function motif(arena,v){
    if(!v || v.grip)return;
    const {ctx}=arena,{edge,light,ink,age:f,hero}=v;
    const poly=(p,c)=>arena.poly(p,c);
    const line=(points,c,w)=>{
      ctx.beginPath();
      for(let j=0;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
    };
    const disc=(x,y,r,c,width=0)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,2*pi);
      if(width){ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()}
      else {ctx.fillStyle=c;ctx.fill()}
    };
    const gleam=(x,y,r,c)=>poly([x-r,y,x-r*.2,y-r*.25,x,y-1.5*r,x+r*.24,y-r*.2,x+r,y,x+r*.14,y+r*.27,x,y+1.5*r,x-r*.19,y+r*.21],c);
    const blade=(x,y,r,t,c,w)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(t);
      ctx.beginPath();
      ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,-r*1.4,r,0);
      ctx.quadraticCurveTo(0,-r*1.4+w,-r,0);
      ctx.fillStyle=c;ctx.fill();
      ctx.restore();
    };
    const z=ease(f/12);
    ctx.save();
    ctx.translate(v.x,-v.y);
    ctx.scale(v.dir,1);
    ctx.globalAlpha=v.fade*(hero?.98:.58);
    const glow=ctx.createRadialGradient(0,0,10,0,0,hero?474:269);
    glow.addColorStop(0,light);glow.addColorStop(.37,edge+'da');glow.addColorStop(1,edge+'00');
    ctx.fillStyle=glow;ctx.fillRect(-480,-480,960,960);
    if(!hero)ctx.scale(.6,.6);
    else {
      for(let j=0;j<34;j++) {
        const a=2.4*j+.014*f,r=165+(j*139)%163+z*52,k=357+(j*31)%460;
        const x=Math.cos(a),y=Math.sin(a),d=j%4===0?12:3;
        poly([x*r,y*r,x*k-y*d,y*k+x*d,x*k+y*d,y*k-x*d],j%3?edge+'78':light+'64');
      }
    }
    ctx.globalAlpha*=hero?.86:.78;
    switch(v.kind){
      case 'cream':
        for(let j=0;j<9;j++){
          const angle=f*.058+j*2.4;
          blade(0,0,195+z*87+j*21,angle,j%2?light:edge,j%2?25:56);
          gleam(Math.cos(angle)*308,Math.sin(angle)*243,17,light);
        }
        break;
      case 'shadow':
        disc(153,-102,164,light);disc(177,-132,158,ink);
        for(let j=0;j<3;j++){
          const x=j*116-71, y=(j-1)*67;
          const h=187+z*257;
          poly([x-h*1.76,y+h*.8,x-64,y-21,x+h*1.38,y-h*.69,x+1,y+24],edge);
          line([x-h*1.21,y+h*.58,x+12,y,x+h*1.23,y-h*.62],'#fff4d7',7);
        }
        break;
      case 'tiger': {
        const lava=ctx.createLinearGradient(0,-357,0,v.y);
        lava.addColorStop(0,ink);lava.addColorStop(.61,'#c03719');lava.addColorStop(1,'#ffb42f');
        for(let j=-5;j<=5;j++){
          const x=j*91, h=(441-Math.abs(j)*41+52*Math.sin(j*41))*(.33+.67*ease((f-Math.abs(j)*1.4)/11));
          const peak=x*1.5-37, rise=-h;
          poly([x-67,v.y,peak-25,rise*.58,peak,rise,peak+55,rise*.72,x+65,v.y],lava);
          poly([peak,rise,peak+55,rise*.72,x+65,v.y,x+22,v.y,peak+26,rise*.7],ink+'b9');
          poly([x-48,v.y,peak-25,rise*.58,peak,rise,peak-7,rise*.51,x+14,v.y],edge);
          poly([x+13,v.y,peak+23,rise*.42,peak+15,rise*.55,peak+44,rise*.39,x+52,v.y],light);
          line([peak+53,rise*.67,peak+12,rise*.44,x+36,rise*.52,x+16,v.y],edge,3);
        }
        FightFX.light(ctx,0,v.y-19,615,101,'#ff8916',.86);
        for(let j=0;j<44;j++){
          const x=(j%2?1:-1)*(98+(j*71)%438+f*.94);
          const y=-Math.sin(.9+j*1.72)*196-127-6*f+.15*f*f;
          const r=4+(j*53%25);
          ctx.save();ctx.translate(x,y);ctx.rotate(j*1.7+f*.022);
          poly([-r,-r,r,-r*.6,r*.67,r,-r*1.5,r*.35],ink);
          poly([-r,-r,r,-r*.6,0,-4],edge);
          poly([-r,-r,-r*1.5,r*.35,-r*.7,r*.23],light);
          ctx.restore();
        }
        break;
      }
      case 'baby':
        for(let j=0;j<25;j++){
          const a=j*2.4+f*.027,r=147+j%7*48+f*3;
          const x=Math.cos(a)*r*1.26,y=Math.sin(a)*r-54,sz=14+j%4*8;
          if(j%3===0)gleam(x,y,sz,light);
          else {
            FightFX.light(ctx,x,y,sz*2,sz*2,edge,.61);
            disc(x,y,sz,'#ff91d6');disc(x,y,sz,'#fff0b7',3);
            disc(x-sz*.31,y-sz*.43,sz*.21,'#ffffff');
            disc(x+sz*.19,y+sz*.23,sz*.47,edge);
          }
        }
        break;
      case 'snow': {
        const ice=ctx.createLinearGradient(0,-404,0,v.y);
        ice.addColorStop(0,'#94faff');ice.addColorStop(.42,'#3ea2ee');ice.addColorStop(1,'#14235c');
        for(let j=-6;j<=6;j++) {
          const x=j*72,p=x*1.53+23*Math.cos(j*5.3);
          const u=ease((f-Math.abs(j)*.9)/12);
          const h=(391-Math.abs(j)*35+Math.cos(j*29)*57)*(.33+u*.67);
          const l=p*.72+x*.28-39,r=p*.62+x*.38+44;
          poly([x-55,v.y,l,-h*.71,p,-h,r,-h*.59,x+35,v.y],ice);
          poly([p,-h,r,-h*.59,x+35,v.y,x+7,v.y,p-6,-h*.58],ink+'9d');
          poly([l,-h*.71,p,-h,p-6,-h*.58],light);
          poly([p,-h,r,-h*.59,p-6,-h*.58],'#89eaff');
          poly([x-55,v.y,l,-h*.71,l+9,-h*.64,x-33,v.y],light+'bb');
          poly([l+10,-h*.53,p-3,-h*.63,x+15,v.y,x-15,v.y],'#78f6ff57');
          line([l,-h*.71,p,-h,r,-h*.59],light,2.6);
          if(j%2)gleam(p,-h,12+6*Math.sin(f*.27+j),'#ffffff');
          for(let b=0;b<3;b++){
            const y=-h*.4-((j+8)*53+b*74)%235-f*3;
            const k=p+44*Math.sin(b*4+j*8+f*.05);
            poly([k-11,y,k-3,y-24,k+5,y+7,k-2,y+15],b?edge:light);
          }
        }
        FightFX.light(ctx,0,v.y,571,121,'#9bfaff',.88);
        break;
      }
      case 'tank': {
        for(let j=0;j<24;j++){
          const x=((f*30+j*313)%1510)-722, y=j*31-418;
          const w=22+(j*41)%124, h=(j*7)%25+2;
          poly([x-w*4,y,x,y-h*.4,x+w,y,x+w*.31,y+h*.41,x-w*2,y+h],j%4?edge+'bc':light);
          line([x-w*5,y+2,x+w,y],light,j%4+1);
        }
        for(let j=0;j<4;j++){
          const r=(82+f*11+j*126)%616;
          FightFX.sweep(ctx,r*.94-157,-64,r*.52,r*1.2,-1.92,3.98,52,ink,edge);
          FightFX.sweep(ctx,r*.94-148,-64,r*.52,r*1.2,-1.73,3.57,9,edge,light);
        }
        break;
      }
      case 'calico':
        ctx.rotate(f*.051);
        for(let j=0;j<10;j++){
          ctx.rotate(pi*.2);
          const size=j%2?227+106*z:305+122*z;
          ctx.beginPath();ctx.moveTo(0,0);
          ctx.quadraticCurveTo(185,-size*.69,43,-size);
          ctx.lineTo(0,-size+37);ctx.lineTo(-44,-size);
          ctx.quadraticCurveTo(-174,-size*.71,0,0);
          const petal=ctx.createLinearGradient(0,-size,0,-size*.16);
          petal.addColorStop(0,j%2?edge:'#ffc6e0');petal.addColorStop(1,ink);
          ctx.fillStyle=petal;ctx.fill();
          ctx.strokeStyle=light;ctx.lineWidth=4;ctx.stroke();
          gleam(0,-size+71,19,light);
        }
        break;
      case 'tux':
        for(const side of [-1,0,1]){
          const x=side*(390-3*f);
          poly([x-41,-620,x+41,-620,side*118+179,179,side*118-173,179],light+'50');
        }
        for(let j=0;j<11;j++){
          const x=(j%2?-1:1)*(169+(j*51)%379),y=-358+(j*63+f*8)%545;
          ctx.save();ctx.translate(x,y);ctx.rotate(j+f*.047);ctx.scale(.28+.71*Math.abs(Math.cos(j+f*.055)),1);
          ctx.fillStyle=j%2?light:edge;ctx.fillRect(-31,-46,62,92);
          poly([0,-29,19,0,0,29,-19,0],ink);ctx.restore();
          gleam(x+43,y,15,light);
        }
        break;
      case 'sand':
        disc(21,-119,229+z*30,light);
        for(let j=0;j<12;j++){
          const y=j*27-154;
          poly([-540,y,543,y,426,y+j*1.7,-393,y+j*1.3],edge);
        }
        for(let j=0;j<4;j++)blade(0,30,305+27*j,.45+j*.18+f*.025,j%2?light:edge,26);
        break;
      case 'bamboo':
        for(let j=0;j<14;j++){
          const x=(j*193+74)%1420-740;
          const wobble=109*Math.sin(j*71+f*.013);
          line([x,268,x+wobble,-651],j%2?edge+'aa':ink+'b9',16);
          for(let k=0;k<5;k++) {
            const y=147-140*k;
            line([x+wobble*(268-y)/919-11,y,x+wobble*(268-y)/919+11,y],light,5);
          }
        }
        for(let j=0;j<31;j++){
          const x=(j*231+f*17)%1200-600,y=Math.sin(j*117+f*.055)*238-66;
          poly([x-63,y+31,x-22,y-8,x+39,y-20,x-14,y+12],j%2?edge:light);
        }
        break;
      case 'box':
        for(let j=0;j<8;j++){
          const a=j*2.4+f*.021,x=Math.cos(a)*(194+33*(j%5)),y=Math.sin(a)*(192+32*(j%3))-57;
          const r=22+(j*19+f*4)%66;
          FightFX.sweep(ctx,x,y,r,r,.71+a,5.11,21,edge,light);
          FightFX.sweep(ctx,x,y,r+11,r+11,a+.34,4.04,7,light,edge);
          for(let k=-1;k<=1;k++)line([x-288,y+159+k*28,x,y+k*28],k?edge:light,k?13:6);
        }
        break;
      case 'volt':
        for(let j=-4;j<=4;j++){
          const x=j*117, path=[x,v.y], tick=Math.floor(f/4);
          const thin=j%2===0;
          for(let n=1;n<=19;n++){
            const dx=(21+30*Math.abs(Math.sin(n*27+j)))*Math.sin(n*13.77+j*6.81+tick*2.17);
            const px=x+dx+n*j*6, py=v.y-n*34-13*Math.sin(n*3.4+j);
            path.push(px,py);
            if(n%4===2) {
              const d=(n+j)%3?-1:1;
              const fork=[px,py,px+d*62,py-32,px+d*46,py-45,px+d*112,py-99];
              line(fork,edge,6);line(fork,light,1.8);
            }
          }
          ctx.lineJoin='bevel';
          line(path,edge+'4a',thin?22:45);line(path,edge,thin?9:23);line(path,light,thin?3:8);line(path,'#fff',thin?1:3.5);
          FightFX.light(ctx,x,v.y,109,43,light,.74);
        }
        break;
    }
    if(hero) {
      // Frame the impact with falloff at the edges. Light the actual contact,
      // leaving the two silhouettes darker than both the rim and the core.
      const shade=ctx.createRadialGradient(0,-53,86,0,-73,628);
      shade.addColorStop(0,ink+'94');shade.addColorStop(.45,ink+'1c');shade.addColorStop(1,ink+'c9');
      ctx.fillStyle=shade;ctx.fillRect(-1152,-905,2304,1740);
      FightFX.light(ctx,0,0,315,238,edge,.62);
      for(let i=0;i<49;i++){
        const angle=i*2.4, r=152+(i*71+f*(2+i%5))%473;
        const dx=Math.cos(angle),dy=Math.sin(angle)*.87;
        const x=dx*r, y=dy*r-44, len=(i*11)%39+6;
        poly([x-dx*len,y-dy*len,x-dy*2,y+dx*2,x+dx*5,y+dy*5,x+dy*2,y-dx*2],i%3?light:edge);
      }
    }
    ctx.restore();
  }
  return {view,intro,backdrop,motif,palette:kind=>shots[kind].slice(0,3)};
})();
