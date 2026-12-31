// World-space action effects. All distances are stage units. The arena advances age
// at 60 Hz, so a paused frame or a saved replay has exactly the same geometry.
const FightFX = (()=>{
  const {ease,clamp}=Duel;
  const tau=Math.PI*2;
  // Travel direction of the leading edge in right-facing screen space.
  const axes={cream:.38,shadow:-.21,tiger:.89,baby:.29,snow:-1.21,tank:-.06,
    calico:-.63,tux:-.13,sand:.78,bamboo:-.36,box:-.98,volt:-1.34};
  const gold=['#771932','#ff671b','#ffcf48'];
  const cool=['#0f4a80','#16befe','#c2ffff'];
  const mint=['#136354','#30f1c7','#dbffea'];

  function seedFor(arena) {
    // Variation is chosen once on emission. Never depend on render order or FPS.
    return (Math.imul(++arena.fxSerial,16807)>>>0)%65521;
  }
  function noise(seed,i) {
    let n=Math.imul((seed^Math.imul(i+1,747796405))>>>0,1597334677);
    n=Math.imul(n^(n>>>16),2246822507);
    return ((n^(n>>>13))>>>0)/4294967296;
  }
  function polygon(c,color,...p) {
    c.beginPath();
    for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    c.closePath();
    c.fillStyle=color; c.fill();
  }
  function light(c,x,y,rx,ry,color,alpha) {
    if(alpha<.004 || rx<=0 || ry<=0)return;
    c.save();
    c.translate(x,y); c.scale(rx,ry);
    c.globalAlpha*=Math.min(1,alpha);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.26,color+'aa');
    g.addColorStop(.64,color+'37');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function glint(c,x,y,r,tilt,color) {
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(r,r);
    c.beginPath();c.moveTo(0,-1.6);
    for(let j=0;j<4;j++) {
      c.quadraticCurveTo(.07,-.09,j%2?1.6:.81,0);
      c.rotate(Math.PI/2);
    }
    c.fillStyle=color;c.fill();
    c.restore();
  }

  // Each envelope has separate clocks for the core, debris and surface response.
  function burst(arena,cat,o) {
    const kind=cat.style.kind, tint=Cinema.palette(kind);
    const {x,y,force=1,dir=cat.face,final=false,ko=false}=o;
    const guard=o.guard, big=final||ko;
    const palette=o.palette || (o.themed?tint:gold);
    const life=guard?o.perfect?23:14:big?45:force>.86?40:18;
    const heavy=!guard && force>.8;
    const heat=guard?palette:o.themed && ['cream','snow','volt','bamboo','tux','calico'].includes(kind)?
      palette:['#85333a','#ff761d','#ffda66'];
    const surface=heavy && (o.ground || (o.themed && o.angle>.48 && y<148));
    const floorDelay=surface?clamp((y-42)/46,0,1.7):undefined;
    arena.effects.push({type:'burst',x,y,dir,force,kind,palette,age:0,life,
      seed:seedFor(arena),big,heat,floorDelay,angle:o.angle||0,guard,perfect:o.perfect,ground:o.ground,
      themed:o.themed,fracture:o.fracture});
  }

  function strike(arena,cat,s,data,x,y,force) {
    const kind=cat.style.kind;
    const drop=s?.chase || (s?.power && cat.airFollow) || cat.state==='dive';
    const toss=data.toss, low=cat.state==='sweep';
    const ground=low || y<48 || (toss&&y<96);
    const themed=!!(s?.signature||s?.chase||toss);
    let angle=themed?axes[kind]:s?.far?-.39:.2;
    if (drop) angle=1.08;
    else if(toss) angle=ground?-.98:-.47;
    else if(low) angle=-.12;
    else if(s?.form) angle={dart:-.08,riposte:-.52,upper:-1.32,pounce:1.07}[s.form];
    else if(s?.skill) {
      const dir={cream:s.index?.61:-.7,shadow:s.index?-.94:-.24,tiger:1.14,baby:.91,snow:-1.35,
        tank:-.07,calico:-.33,tux:-.08,sand:s.index?.95:-.51,bamboo:s.index?-1.08:-.14,
        box:s.finisher?-1.07:s.far?-.23:.24,volt:s.index?-1.42:-.03};
      angle=dir[kind];
    }
    else if(s?.art && !s.finisher) angle=s.far?-.25:.2;
    else if(kind==='cream' && s?.far) angle=-.48;
    burst(arena,cat,{x,y,angle,ground,force,themed,final:data.final,ko:data.ko,fracture:data.broken});
    if (ground || (themed && ['tiger','sand','tank'].includes(kind) && data.heavy && y<149)) {
      plume(arena,cat,x,0,force*(ground?1.09:.97),cat.face,true);
    }
  }

  function event(arena,name,cat,data) {
    const {x,face,style}=cat;
    switch(name) {
      case 'jump':
      case 'dash':
      case 'land': {
        const dash=name==='dash', land=name==='land';
        // A chase bounce has its own, stronger contact on this same tick.
        if(land && cat.vy>0)return;
        const skid=dash?-(Math.sign(cat.vx)||face):0;
        const hard=land && (cat.wake>5 || cat.state==='hurt' || style.kind==='volt' && cat.moves[cat.state]);
        plume(arena,cat,x+skid*75,0,hard?1.08:dash?.84:land?.74:.54,skid,hard);
        if(land || dash)arena.gusts.push({x,age:0,dir:-skid});
        break;
      }
      case 'wall':
      case 'bounce': {
        const wall=name==='wall', px=x-(wall?face*80:0);
        arena.shake=wall?8:6;
        burst(arena,cat,{x:px,y:wall?cat.y+110:11,force:wall?.96:1.04,angle:wall?-.41:-1.26,ground:!wall});
        if(!wall)plume(arena,cat,px,0,1.12,cat.face,true);
        break;
      }
      case 'catch':
      case 'tech':
      case 'armor':
      case 'parry':
      case 'block': {
        const perfect=name==='parry'||name==='tech',low=data.defense==='蹲防';
        const grab=name==='catch', armor=name==='armor';
        if(name==='parry'||name==='block')arena.guardFlash[1-cat.id]=perfect?14:9;
        arena.shake=perfect?5:armor?3:2;
        const palette=perfect?mint:low?gold:armor?['#36436d','#718bc8','#fff3cc']:grab?Cinema.palette(style.kind):cool;
        burst(arena,cat,{x:data.x,y:low?Math.min(49,data.y):data.y,dir:-face,
          guard:true,perfect,ground:low,angle:low?-.55:-.16,force:perfect?1.08:grab?.55:.76,palette});
        break;
      }
    }
  }
  function plume(arena,cat,x,y,force,dir,hot) {
    const kind=cat.style.kind;
    const cold=hot && (kind==='snow' || kind==='cream');
    arena.effects.push({type:'plume',x,y,dir:hot?dir||cat.face:dir,force,hot,age:0,life:hot?43:26,seed:seedFor(arena),
      cold,heat:cold?cool:gold});
  }
  // A lobe unfolds, tears at the neck and leaves two smaller, rising curls.
  // Its lit edge stays on the impact side even when the motion is reversed.
  function puff(c,x,y,r,phase,flip,bend) {
    c.save();
    c.translate(x,y);
    c.transform(flip*r,0,bend*r,r*(.69+.31*phase),0,0);
    const split=ease((phase-.36)/.58), crest=.23*Math.sin(phase*6+bend*8);
    c.globalAlpha*=(1-ease((phase-.5)*2))*.83;
    c.fillStyle='#965967';
    c.beginPath();
    c.moveTo(-1.31,.36);
    c.bezierCurveTo(-1.23,-.3,-.92,-.54,-.64,-.5);
    c.bezierCurveTo(-.57,-1.15,.27,-1.16+crest,.47,-.64);
    c.bezierCurveTo(.96,-.83,1.19,-.14,1.02,.05);
    c.quadraticCurveTo(1.51+split,.39,1.57+split,.42);
    c.quadraticCurveTo(.85,.36,.55,.57);
    c.quadraticCurveTo(.12,.79,-.13,.56);
    c.quadraticCurveTo(.51,.18,.23,-.14);
    c.quadraticCurveTo(.29+split*.22,.24,-.22-split*.36,.4);
    c.quadraticCurveTo(-.46,.73,-1.31,.36);
    c.fill();
    c.fillStyle='#ffc996';
    c.beginPath();c.moveTo(-1.33,.31);
    c.quadraticCurveTo(-1.09,-.65,-.62,-.5);
    c.bezierCurveTo(-.55,-1.2,.31,-1.12+crest,.44,-.61);
    c.quadraticCurveTo(.99,-.78,1.04,.05);
    c.quadraticCurveTo(.67,-.34,.45,-.16);
    c.quadraticCurveTo(.59,-.42,.14,-.54);
    c.quadraticCurveTo(-.3,-.48,-.16,.01);
    c.quadraticCurveTo(-.73,-.21,-.81,.21);
    c.closePath();c.fill();
    c.fillStyle='#ffe4ba';
    c.beginPath();c.moveTo(-.69,-.38);
    c.quadraticCurveTo(-.32,-1.42,.35,-.75+crest*.3);
    c.quadraticCurveTo(-.17,-.95,-.34,-.37);
    c.quadraticCurveTo(-.63,-.48,-.69,-.38);
    c.fill();
    if(split>.02){
      for(const d of [-1,1]){
        c.beginPath();
        c.ellipse(d*(.78+split*.55),-.51-split*(d>0?.93:.39),.24,.19,d*.43,0,tau);
        c.fillStyle=d>0?'#ffdb9e':'#d89775'; c.fill();
      }
    }
    c.restore();
  }

  // A rolling billow is made from overlapping lobes. Their centres orbit,
  // but the lighting stays fixed above the stage, with warm bounce from below.
  // As the gaps open the small lobes lift away from the denser base.
  const soot=['#514052','#826064','#c39478','#efc79a','#fff0c7'];
  const frost=['#454361','#696794','#939fbe','#c4dfeb','#f1ffff'];
  function curl(c,x,y,r,u,seed,lit,cold) {
    if(r<.8 || u>=1)return;
    const colors=cold?frost:soot;
    const split=ease((u-.31)/.66);
    const turn=.86*noise(seed,1)-.45-u*2.37;
    c.save();c.translate(x,y);c.scale(r,r*(.72+.38*ease(u*3)));
    c.globalAlpha*=1-ease((u-.56)/.44);
    for(let i=0;i<5;i++){
      const phase=i*2.39+turn;
      const lane=.32+.29*noise(seed,i+3)+split*(.23+.68*(i%2));
      const px=i?Math.cos(phase)*lane:0;
      const py=i?Math.sin(phase)*lane-.51*split:0;
      const size=(i?.35+.43*noise(seed,i+11):.88)*(1-split*(i?.45:.94));
      const j=py<-.12?1:0;
      c.save();c.translate(px,py);c.scale(size,size);
      c.beginPath();c.moveTo(-1,.05);
      c.bezierCurveTo(-1.08,-.62,-.49,-1.08,.18,-.95);
      c.bezierCurveTo(.66,-1.06,1.37,-.22,.87,.47);
      c.quadraticCurveTo(.55,.94,.06,.83);
      c.quadraticCurveTo(-.95,.91,-1,.05);
      c.fillStyle=colors[j];c.fill();
      // Bent, stepped terminator. Its notch moves through the cloud as it rolls.
      const cut=.32*Math.sin(phase+u*4);
      c.beginPath();c.moveTo(-.98,-.04);
      c.bezierCurveTo(-1.01,-.63,-.34,-1.1,.16,-.92);
      c.quadraticCurveTo(.96,-.95,.98,0);
      c.quadraticCurveTo(.78,-.26,.47,.06+cut*.5);
      c.bezierCurveTo(.22,-.36+cut,-.37,-.27,-.36,.26+cut);
      c.quadraticCurveTo(-.71,.01,-.98,.31);
      c.fillStyle=colors[j+2];c.fill();
      c.beginPath();c.moveTo(-.94,-.23);
      c.quadraticCurveTo(-.59,-1.22,.31,-.9);
      c.quadraticCurveTo(-.11,-.87,-.22,-.56+cut*.3);
      c.quadraticCurveTo(-.65,-.63,-.94,-.23);
      c.fillStyle=colors[lit>.45?4:3];c.fill();
      if(lit>.07) {
        c.beginPath();c.moveTo(-.86,.36);
        c.quadraticCurveTo(-.68,.91,.26,.79);
        c.quadraticCurveTo(-.26,.68,-.33,.45);
        c.quadraticCurveTo(-.66,.55,-.86,.36);
        c.globalAlpha*=lit;
        c.fillStyle=cold?'#b2eaff':'#ffb34a';c.fill();
      }
      c.restore();
    }
    // Detached eddies leave flecks of grit between the rounded masses.
    for(let i=0;i<6;i++){
      const a=turn+i*2.4;
      const d=(1.02+noise(seed,26+i)*.81)*(1+.54*split);
      const k=.035+noise(seed,i+18)*.065;
      const dx=d*Math.cos(a),dy=d*Math.sin(a)-u*.61;
      polygon(c,colors[i%4],dx-k,dy,dx,dy-k,dx+k,dy-k*.67,dx+.5*k,dy+k);
    }
    c.restore();
  }

  function dustWave(c,e,rear) {
    const {age,seed,force,life,dir,cold}=e;
    const front=dir;
    const t=age/life;
    const heat=1-ease(age/17);
    for(const d of [-1,1]){
      const long=d===front;
      c.save();c.scale(d*force,force);
      if(rear && t<.49){
        c.save();
        c.globalAlpha*=1-ease(t/.49);
        const w=39+(long?346:251)*(1-(1-t)**6);
        blade(c,2,-1,w*.82,-3,w,-24,19,cold?'#c1f4ff':'#ffd285',cold?'#85c0e7':'#f3883d');
        blade(c,32,0,w*.73,6,w+39,-7,8,'#fff9d7','#ffc464');
        c.restore();
      }
      // One broad crest carries the wave. Smaller, later curls fill its wake.
      const count=rear?(long?6:5):2;
      for(let i=0;i<count;i++){
        const k=seed+47*(d+1)+i*101;
        const a=noise(k,4),b=noise(k,6);
        const delay=rear?(i*.72+a*.52):.46+b*1.6;
        const u=clamp((age-delay)/(life*(.58+a*.26)),0,1);
        if(!u || u>=1)continue;
        const wind=1-(1-u)**(rear?5:3.45);
        const radius=(rear?51:18)*(.64+b*.54)*(1-.076*i);
        const r=radius*(1-(1-clamp(u*6.2,0,1))**4)*(1-.67*ease((u-.37)/.63));
        const run=(long?297:228)*(1-i*.136)+a*43;
        const x=13+run*wind+u*31+Math.sin(u*4+i)*11;
        // Keep the foreground row below the ankles and let the far row billow up.
        const y=rear?6-r*.58-(26+70*b)*u**1.38:4-r*.32-u*12;
        curl(c,x,y,r,u,k,heat,cold);
      }
      c.restore();
    }
  }

  // Uneven pools of reflected light and skips break up across the wood grain.
  function groundLight(c,e,rear) {
    const f=e.age;
    if(f>=19)return;
    const hot=1-ease((f-2)/16), [,edge,bright]=e.heat;
    c.save();c.scale(e.dir*e.force,e.force);
    c.globalAlpha*=hot;
    light(c,53,6,306,54,edge,rear?.96:.63);
    light(c,3,2,194,21,bright,rear?.97:.7);
    if(!rear){
      c.save();c.transform(1,.11,.68,1,0,0);
      const run=1-(1-clamp(f/16,0,1))**3;
      for(let i=0;i<16;i++){
        const k=e.seed+i*61;
        const n=noise(k,1),v=noise(k,9);
        const x=(9+(50+355*v)*run)*(i%4?1:-.55);
        const y=2+16*n;
        const l=(16+42*n)*(1-.49*run);
        const w=(1+3.6*v)*(1-.41*run);
        c.globalAlpha=hot*(.36+.64*v);
        polygon(c,i%3?bright:'#fffad5',x-l,y-w,x,y-w*.44,x+l*.43,y+w*.68,x-l*.6,y+w);
      }
      c.restore();
    }
    c.restore();
  }

  // A few low, fast packets travel along the boards, each breaking into
  // smaller coasting fragments. Their reflection lags the hot head.
  function skips(c,e) {
    const {age,seed,force,dir,heat:[,edge,bright]}=e;
    if(age>24)return;
    c.save();c.scale(dir*force,force);
    for(let i=0;i<19;i++){
      const k=seed+101*i;
      const n=noise(k,2), m=noise(k,3), v=noise(k,8);
      const t=age-(i<8?.25+n*.9:2+6*n);
      const end=9+14*m;
      if(t<=0 || t>end)continue;
      const u=t/end, d=i%5===3?-1:1;
      const x=d*(19+((32+47*v)*t)/(1+t*.076));
      const hop=(i%3?10:44)+n*34;
      const y=2+9*v-hop*Math.abs(Math.sin(u*5.64))*(1-u);
      const shutter=(i%3===0?15:44)*(.8+.57*n)*(1-u)**1.1;
      const thickness=(1.9+2.6*m)*(1-u*.76);
      c.save();c.translate(x,y);
      c.scale(d,1);
      c.rotate(-.36*(hop/73)*Math.cos(u*5.64));
      c.globalAlpha*=ease(t*1.22)*(1-ease((u-.52)/.48));
      if(i%3)light(c,-shutter*.36,0,shutter*1.26,thickness*4.1,edge,.76);
      polygon(c,bright,-shutter,0,-shutter*.36,-thickness,3,-thickness*.62,6,thickness*.39,-shutter*.26,thickness);
      polygon(c,'#fffbd8',-shutter*.72,0,-shutter*.34,-thickness*.5,1,-thickness*.44,4,thickness*.3,-8,thickness*.48);
      if(i%2 && u<.67){
        polygon(c,bright,-shutter*1.66,0,-shutter*1.37,-thickness*.46,-shutter*1.14,.6,-shutter*1.46,thickness*.36);
      }
      c.restore();
    }
    c.restore();
  }

  function pressure(c,e,rear) {
    if(e.hot){
      groundLight(c,e,rear);
      dustWave(c,e,rear);
      if(!rear)skips(c,e);
      return;
    }
    const {age:f,seed,force,dir}=e;
    const t=f/e.life;
    for(const d of [-1,1]){
      if(dir && d!==dir)continue;
      c.save(); c.scale(d*force,force);
      const start=dir?0:54;
      const step=1-(1-t)**3;
      if(rear && t<.64){
        c.save();
        const x=start+step*(dir?246:184);
        c.globalAlpha*=1-ease(t/.64);
        // Short, interrupted crescents following the boards.
        for(let i=0;i<3;i++){
          const a=x*(1-i*.19), y=i*5-2;
          blade(c,a*.1,y+3,a*.87,y+6,a+53-i*12,y-9-i*5,7-i,'#ffc590','#bc6956');
        }
        c.restore();
      }
      const count=dir?6:4;
      for(let i=0;i<count;i++){
        const k=seed+(d+2)*31+i*691;
        const n=noise(k,1),z=noise(k,2);
        if(rear!==(i%3!==0))continue;
        const u=clamp((t-.17*noise(k,3))/(.59+z*.38),0,1);
        if(!u || u>=1)continue;
        const wind=(1-(1-u)**(dir?2.1:2.8));
        const x=start+(dir?53:31)*z+wind*((dir?242:166)*n+63)+24*u;
        const size=(.62+.51*z)*(rear?1:.66)*27*(1-(1-clamp(u*4,0,1))**3)*(1-.68*ease((u-.42)/.58));
        const y=4-size*.32-31*u*(1.12-n*.58)-z*u*16;
        puff(c,x,y,size,u,i%2?-1:1,(n-.53)*.84-u*.26);
      }
      c.restore();
    }
  }

  // Tapered pigment, a narrower cutting edge and a sliver of reflected light.
  function blade(c,ax,ay,cx,cy,bx,by,w,bright,edge) {
    const d=Math.hypot(bx-ax,by-ay)||1;
    const dx=-(by-ay)*w/d,dy=(bx-ax)*w/d;
    const fill=(u,v,color)=>{
      c.beginPath();
      c.moveTo(ax,ay);
      c.quadraticCurveTo(cx+dx*u,cy+dy*u,bx,by);
      c.quadraticCurveTo(cx+dx*v,cy+dy*v,ax,ay);
      c.fillStyle=color;c.fill();
    };
    fill(-.19,1.16,edge);
    fill(-.11,.65,bright);
    if(Math.abs(w)>8)fill(-.06,.19,'#fffdf2');
  }
  // Three exposure drawings in the direction of the blow. A broad, compressed
  // patch opens on ONE side, then breaks into two disconnected brush strokes.
  // Keeping the far splash behind the fighters leaves the paw visible on release.
  function flashInk(c,q,wide,color) {
    c.fillStyle=color;
    c.beginPath();
    if(q<1.15) {
      c.moveTo(-16,-4);
      c.bezierCurveTo(-17,-14,-4,-26,18,-23);
      c.lineTo(31,-29);c.lineTo(25,-20);
      c.quadraticCurveTo(57,-21,71,-10);
      c.quadraticCurveTo(45,-12,30,-3);
      c.lineTo(52,2);
      c.bezierCurveTo(24,9,25,32,-6,20);
      c.quadraticCurveTo(-17,14,-16,-4);
    } else if(q<3.7) {
      // A curved leading edge, a fat incandescent shoulder and a torn lower lip.
      const reach=79+31*ease((q-1)/2.8);
      c.moveTo(-11,4);
      c.bezierCurveTo(-14,-2,-7,-18,6,-21);
      c.quadraticCurveTo(18,-26,23,-43);
      c.lineTo(24,-31);
      c.bezierCurveTo(39,-43,63,-30,77,-51);
      c.quadraticCurveTo(68,-33,49,-27);
      c.lineTo(61,-26);
      c.quadraticCurveTo(52,-16,34,-15);
      c.bezierCurveTo(60,-4,reach-8,-34,reach+19,-20);
      c.quadraticCurveTo(reach-10,-19,reach-17,-8);
      c.lineTo(reach-10,-8);
      c.quadraticCurveTo(69,4,42,5);
      c.quadraticCurveTo(51,13,73,10);
      c.quadraticCurveTo(63,19,46,18);
      c.lineTo(54,29);
      c.bezierCurveTo(28,14,30,45,5,27);
      c.quadraticCurveTo(9,35,16,39);
      c.quadraticCurveTo(-9,34,-11,4);
    } else {
      const h=ease((q-3.7)/4.4);
      c.moveTo(5+h*49,-11-h*16);
      c.bezierCurveTo(32,-41,66,-19,101+h*43,-67);
      c.quadraticCurveTo(88,-34-h*14,65,-29);
      c.lineTo(82,-32);
      c.quadraticCurveTo(60,-14,34+h*16,-20);
      c.quadraticCurveTo(21+h*26,-20,5+h*49,-11-h*16);
      c.moveTo(16+h*39,11+h*4);
      c.quadraticCurveTo(42,12,67+h*28,32);
      c.quadraticCurveTo(56,23,39+h*21,27);
      c.quadraticCurveTo(19+h*23,27,16+h*39,11+h*4);
    }
    c.closePath(); c.fill();
    if(wide && q>2){
      const x=65+q*10;
      polygon(c,color,x,-37,x+12,-44,x+33,-48,x+13,-38);
      polygon(c,color,x-50,42,x-25,49,x-17,56,x-41,52);
    }
  }

  // Surface break. Keep the opaque lip below the ankles, with the taller
  // jets in the far plane. The ground streaks are aligned with the boards.
  function eruption(c,e,rear) {
    const q=e.age-(e.floorDelay||0);
    if(q<=0 || q>=10)return;
    const u=q/10, power=e.force;
    const [,edge,bright]=e.heat;
    c.save();
    c.translate(0,e.y);
    c.scale(power,power);
    const t=1-ease((u-.24)/.74);
    c.globalAlpha*=t;
    light(c,33,0,238,37,edge,rear?1:.63);
    light(c,8,-10,169,46,bright,rear?.83:.38);
    c.save();
    const h=(.41+.68*ease(q/2.4))*(1-.62*ease((q-3)/6));
    c.scale(.73+.38*ease(q/4),h*(rear?1.14:e.y<49?.84:.76));
    c.translate(10*u,0);
    // One connected fountain with a leaning top and broken flanks.
    const front=(color,sx,sy)=>{
      c.save(); c.scale(sx,sy);
      c.fillStyle=color;c.beginPath(); c.moveTo(-94,1);
      c.quadraticCurveTo(-60,-4,-49,-18);
      c.quadraticCurveTo(-54,-30,-82,-42);
      c.quadraticCurveTo(-57,-42,-33,-26);
      c.lineTo(-42,-53);
      c.quadraticCurveTo(-33,-39,-19,-36);
      c.bezierCurveTo(-17,-61,-45,-87,-34,-137-18*u);
      c.bezierCurveTo(-25,-95,-9,-96,4,-60);
      c.lineTo(15,-84); c.lineTo(17,-56);
      c.quadraticCurveTo(36,-63,48,-99);
      c.quadraticCurveTo(49,-66,31,-38);
      c.bezierCurveTo(50,-40,63,-66,100,-62);
      c.quadraticCurveTo(77,-54,61,-27);
      c.lineTo(89,-35);
      c.quadraticCurveTo(63,-13,142,-5);
      c.lineTo(86,0);c.lineTo(45,-3);
      c.quadraticCurveTo(22,5,-11,-2);c.closePath();c.fill();c.restore();
    };
    if(q<6.1) {
      c.globalAlpha*=1-ease((q-4)/2.1);
      front(bright,1.05,1.04);
      front('#fffce1',1,1);
      front('#ffffff',.72,.63);
    }
    c.restore();
    for(const d of [-1,1]){
      const x=d*(56+123*u), py=-(10+43*u);
      blade(c,d*3,1,x,-11-15*t,x+d*65,-7,18*d,'#fffce7',bright);
      polygon(c,bright,x-11*d,py,x+13*d,py-7,x+24*d,py-7,x+7*d,py-1);
    }
    c.restore();
  }

  function flare(c,e,rear) {
    const {force,guard,perfect,big}=e;
    if(e.floorDelay!==undefined)eruption(c,e,rear);
    if(e.ground && !guard && e.y<48 && force>.8)return;
    const q=e.age/(big?1.1:force<.8?.73:1);
    if(q>10)return;
    const [,edge,bright]=e.heat;
    const fall=1-ease((q-2)/7);
    c.save();
    // Bound only the paint, leaving reflected light and smoke on the boards.
    if(!guard && e.y<235){
      c.beginPath();c.rect(-470,-490,940,490+e.y+1);c.clip();
    }
    c.rotate(e.angle);c.scale(force,force);
    if(guard) {
      if(!rear){
        const r=(perfect?1.23:.82)*fall;
        light(c,0,0,71,54,edge,.72*fall);
        for(const j of [-1,1]){
          blade(c,-4,j*3,8*r,-28*r*j,49*r,-52*r*j,14*j*r,'#ffffff',edge);
        }
      }
    } else if(rear) {
      light(c,23,0,241,186,edge,fall*.91);
      light(c,43,-6,152,116,bright,fall);
      c.globalAlpha*=fall*.9;
      c.scale(1.88,1.63);
      if(e.angle<.46 || e.y>130)flashInk(c,q,true,bright);
    } else {
      const compact=force<.8;
      const drift=ease((q-1.3)/6);
      light(c,12,0,108,75,edge,.55*fall);
      light(c,14,-4,84,38,'#fffac0',.8*fall);
      c.translate(drift*26,0);
      c.scale(compact?.64:.93,compact?.44:1.09);
      if(!compact && q>1.1 && q<6){
        const n=ease((q-1.1)/4.9);
        c.save();c.globalAlpha*=1-n;
        c.translate(38+n*56,-20-n*7);
        blade(c,-28,16,-12,-35,43+n*18,-51,16,'#fff7ce',bright);
        polygon(c,'#fff7da',-13,-12,-9,-32,6,-36,-5,-25);
        polygon(c,bright,6,47,36,46,58,61,24,55);
        c.restore();
      }
      c.globalAlpha*=1-ease((q-2.5)/5.4);
      c.save();
      c.scale(1.07,1.08);flashInk(c,q,false,bright);
      c.restore();
      flashInk(c,q,false,'#fffde5');
      if(q<3.7){
        c.scale(.75,.7);flashInk(c,q,false,'#ffffff');
      }
    }
    c.restore();
  }

  // Sparks have a ballistic flight and at most one low skip. Long shutters
  // belong to the fast, first spray. Later embers cool into short flecks.
  function splinters(c,e,rear,heads) {
    const {age,force,seed,guard,big}=e;
    if(age>=41)return;
    const heavy=force>.8 && !guard;
    const n=guard?9:big?53:heavy?43:10;
    const [,edge,bright]=e.heat;
    const floor=e.y/force;
    c.save();c.scale(force,force);
    for(let i=0;i<n;i++){
      if(rear!==(i%3===2))continue;
      const k=seed+101*i;
      const z=noise(k,3),v=noise(k,5),w=noise(k,9);
      const jet=heavy && i>=n-12;
      const chip=jet || i%3===1;
      const late=heavy && !jet && i%5<2;
      const delay=late?1.85+6*w:z*.8;
      const t=age-delay;
      if(t<=0)continue;
      const life=(heavy?14+16*v:8+6*v)*(chip?1.1:.95);
      if(t>=life)continue;
      const backward=heavy && i%5===0;
      const spray=e.ground || (late && e.floorDelay!==undefined);
      const fromY=spray?Math.max(0,floor-5):0;
      // Split a fast directional stream and slower upward scatter.
      const base=spray?-.14:guard?-.42:e.angle;
      const angle=jet?-.35-1.85*z:backward?-2.94+1.28*w:
        chip?-.3-1.46*z:base+(z-.55)*(guard?1.81:spray?.52:1.06);
      const speed=(jet?23+24*v:chip?13+15*v:24+30*v)*(late?.74:1);
      const vx=speed*Math.cos(angle);
      const vy=speed*Math.sin(angle)*.84;
      const g=jet?2.43:chip?1.26:.95;
      const touch=(Math.sqrt(vy*vy+2*g*(floor-fromY))-vy)/g;
      const hop=Math.max(0,t-touch), kick=Math.min(7,(vy+touch*g)*.31);
      if(hop>2*kick/g)continue;
      const drag=1+t*.025;
      const x=vx*(t-.38*hop)/drag;
      const y=hop>0?floor+hop*(.5*g*hop-kick):fromY+t*(vy+.5*g*t);
      const dy=hop>0?g*hop-kick:vy+g*t;
      const dx=vx/(drag*drag)*(hop>0?.62:1);
      const fade=(1-ease((t/life-.56)/.44))*(rear?1:clearance(heads,e,x*force,y*force));
      const height=(chip?1.8+2.4*z:2.1+2.55*w)*(.38+.62*fade);
      const shutter=jet?.34+.33*w:chip?.29+.24*w:.48+.73*w;
      const len=Math.max(1,Math.min(t,shutter,hop>0?hop+.13:3)*Math.hypot(dx,dy)*fade);
      c.save();
      c.translate(x,y);c.rotate(Math.atan2(dy,dx));
      c.globalAlpha*=fade*ease(t/.94);
      if((!chip || jet) && heavy && i%2)light(c,-len*.42,0,len+12,height*4.6,edge,.61);
      // A broken tail, angled hot head and a white facet, never a symmetric ray.
      polygon(c,edge,-len,height*.17,-len*.5,-height*.66,-1,-height,4,-.22*height,1,height,-len*.6,.73*height);
      polygon(c,bright,-len*.94,0,-len*.39,-height*.62,1,-height*.83,4,height*.6,-len*.31,height*.64);
      if(t<life*.71)polygon(c,'#fffdeb',-len*.43,0,-1,-height*.61,3,0,-len*.08,height*.46);
      if(len>19 && i%2)polygon(c,bright,-len*1.34,1,-len*1.15,-1,-len*1.03,0,-len*1.21,1.6);
      c.restore();
    }
    c.restore();
  }

  // Material fragments outlive the core. The dominant scatter follows the move,
  // with slower, tumbling pieces left over once the opponent starts to travel.
  function fragments(c,e,rear,heads) {
    if(!e.themed && !e.fracture)return;
    const {kind,seed,age:f,force,palette:[ink,edge,bright]}=e;
    const count=e.big?12:force>.85?7:3;
    for(let i=0;i<count;i++){
      if(rear!==(i%3===2))continue;
      const k=seed+109*i;
      const z=noise(k,40), v=noise(k,41), delay=.8+noise(k,38)*5;
      const t=(f-delay)/(e.life*(.62+.35*v)-delay);
      if(t<=0||t>=1)continue;
      let a=e.angle+(z-.5)*3.4;
      if(e.ground || e.angle>.7) a=-Math.abs(a);
      if(i%4===0) a=-Math.PI*.66-.91*v;
      const range=force*(62+(1-(1-t)**2)*(73+v*207));
      const x=range*Math.cos(a),y=range*Math.sin(a)+.28*(f-delay)**2;
      if(y>e.y+3)continue;
      const r=force*(4+6*z)*(e.big?1.22:1)*ease(t*9)*(1-ease((t-.6)*2.5));
      c.save();c.translate(x,y);c.rotate(a+t*(v*7-3));c.scale(r,r);
      if(!rear)c.globalAlpha*=clearance(heads,e,x,y);
      switch(e.fracture?'glass':kind){
        case 'snow': case 'glass':
          polygon(c,edge,-1.86,0,.31,-.68,1.4,-.22,.58,.63);
          polygon(c,bright,-1.9,0,.26,-.79,.31,.1,.58,.63);
          polygon(c,'#ffffff',.26,-.79,1.4,-.22,.31,.1);
          if(t<.48 && i%3===1)light(c,.2,0,1.8,1.2,bright,.54);
          break;
        case 'bamboo': case 'calico': {
          const leaf=kind==='bamboo';
          c.beginPath();c.moveTo(-1.4,0);
          c.quadraticCurveTo(.1,-1.48,1.57,leaf?0:-.34);
          if(!leaf){ c.lineTo(1,.03);c.lineTo(1.58,.28); }
          c.quadraticCurveTo(.31,1.13,-1.4,0);
          c.fillStyle=leaf?edge:'#ffa3c3';c.fill();
          polygon(c,bright,-1.4,0,.12,-.23,1.28,0,.2,.02);
          break;
        }
        case 'tiger': case 'tank':
          polygon(c,ink,-1.03,-.14,-.54,-.85,.49,-.61,1,.22,.48,.68,-.7,.47);
          polygon(c,edge,-1.03,-.14,-.54,-.85,.49,-.61,-.1,.07);
          polygon(c,bright,-1.03,-.14,-.54,-.85,.49,-.61,-.56,-.54);
          break;
        case 'tux':
          polygon(c,bright,-.72,1,-.72,-1,.72,-1,.72,1);
          polygon(c,ink,-.52,0,0,-.79,.52,0,0,.79);
          break;
        case 'volt':
          polygon(c,edge,-2,.54,-.21,-.57,-.19,-.15,1.83,-.6,.18,.59,.09,.14);
          polygon(c,bright,-2,.54,-.07,-.32,0,.21,1.83,-.6,-.04,.39,-.19,-.1);
          break;
        case 'baby':
          c.beginPath();c.arc(0,0,.74,0,tau);c.fillStyle=edge;c.fill();
          c.beginPath();c.arc(-.2,-.23,.32,0,tau);c.fillStyle=bright;c.fill();
          break;
        case 'box':
          blade(c,-1.55,.24,-.4,-1.2,1.57,-.19,1.46,bright,edge);
          polygon(c,'#fffde2',-1.75,0,0,-.19,1.77,0,0,.19);
          break;
        default:
          blade(c,-2.4,.24,-.17,-1.2,1.57,-.19,1.2,bright,edge);
      }
      c.restore();
    }
  }

  function recoil(c,e) {
    if(e.force<.82 || e.guard || e.ground)return;
    const {age,seed,force,kind}=e;
    const cold=kind==='snow'||kind==='cream';
    const rise=e.angle<-.73;
    // Air displaced behind the victim continues outward after the hit stop.
    // Leave the space over the attacker free so the follow-through reads.
    c.save();
    const airborne=e.y>170;
    const down=e.angle>.45;
    c.globalAlpha*=airborne?.52:cold?.63:.78;
    for(let i=0;i<6;i++){
      const k=seed+127*i;
      const v=noise(k,4),z=noise(k,7);
      const u=clamp((age-.35-i*.53)/((airborne?13:18)+8*z),0,1);
      if(!u || u>=1)continue;
      const wind=1-(1-u)**3.6;
      const distance=force*(24+(314-i*44+v*54)*wind);
      const r=(airborne?19+15*z:28+21*z)*Math.min(1.18,force)*(1-(1-clamp(5*u,0,1))**3)*(1-.78*ease((u-.29)/.71));
      const y=down?Math.min(e.y-19,wind*(e.y*.68+i%2*26)-u*73):
        -(19+i%2*35)*wind-39*u-(rise?.39:.12)*distance;
      curl(c,distance*(rise?.74:1),y,r,u,k,1-ease(age/14),cold);
    }
    c.restore();
  }

  // Fade foreground debris near the eyes. Measure the current rig again on
  // every draw, including the airborne pitch, rather than caching hit poses.
  function faceCenters(cats,poses) {
    return cats.map((cat,i)=>{
      const pose=poses[i], style=cat.style;
      const spin=cat.grip?.rotation*cat.face || pose.rollAngle || 0;
      const pitch=cat.state==='hurt' && cat.heavy && cat.y>0?
        (cat.slam?.7:-.69*clamp(cat.vy/14,-.65,1))*ease(cat.y/104):0;
      const a=spin+pitch, x=pose.head.x*style.width, y=pose.head.y*style.height+100;
      return {x:cat.x+cat.face*(x*Math.cos(a)-y*Math.sin(a)),
        y:cat.y+cat.lift+100-x*Math.sin(a)-y*Math.cos(a),r:49*style.head*style.width};
    });
  }
  function clearance(heads,e,x,y){
    let a=1;
    if(heads)for(const h of heads){
      const d=Math.hypot(e.x+e.dir*x-h.x,e.y-y-h.y);
      if(d<h.r+33)a=Math.min(a,.09+.91*ease((d-h.r+9)/42));
    }
    return a;
  }
  function shade(arena) {
    let strength=0;
    for(const e of arena.effects){
      if(e.type==='burst' && !e.guard && e.force>.82)
        strength=Math.max(strength,(1-ease((e.age-1.1)/6.9))*(e.big?.18:.15));
    }
    if(strength>0){
      const ctx=arena.ctx;
      ctx.save();ctx.globalAlpha=strength;ctx.fillStyle='#29142d';
      ctx.fillRect(-820,-1460,2920,2048);ctx.restore();
    }
  }

  function draw(arena,e,rear,heads) {
    const c=arena.ctx;
    c.save();
    c.translate(e.x,-e.y);
    if(e.type==='plume') pressure(c,e,rear);
    else {
      c.scale(e.dir,1);
      if(rear)recoil(c,e);
      splinters(c,e,rear,heads);
      flare(c,e,rear);
      fragments(c,e,rear,heads);
    }
    c.restore();
  }
  // Trace the centre of mass and the active paw separately. Use a normal to the
  // sampled path, so a vertical launch is just as legible as a horizontal dash.
  function ribbon(c,line,width,palette,alpha) {
    if(line.length<3)return;
    let len=0;
    const nodes=[];
    for(let i=0;i<line.length;i++){
      const a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)];
      const dx=b.x-a.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
      if(d<1)continue;
      len+=d*.5;
      nodes.push({x:line[i].x,y:-line[i].y,nx:-dy/d,ny:dx/d});
    }
    if(len<22 || nodes.length<3)return;
    c.save(); c.globalAlpha*=alpha*Math.min(1,len/94);
    const a=nodes[0], b=nodes.at(-1);
    const fill=c.createLinearGradient(a.x,a.y,b.x,b.y);
    fill.addColorStop(0,palette[1]+'00');fill.addColorStop(.57,palette[1]+'9a');
    fill.addColorStop(1,palette[2]+'89');
    function strip(lo,hi,color){
      c.beginPath();
      for(const sign of [1,-1]){
        for(let j=0;j<nodes.length;j++){
          const i=sign===1?j:nodes.length-1-j, q=nodes[i], u=i/(nodes.length-1);
          const k=width*(sign===1?lo:hi)*(u**.86)*(1-.56*ease((u-.78)/.26));
          const x=q.x+q.nx*k, y=q.y+q.ny*k;
          if(j===0)c.lineTo(x,y);
          else if(j<nodes.length-1){
            const next=nodes[sign===1?i+1:i-1];
            c.quadraticCurveTo(x,y,(x+next.x+next.nx*k)*.5,(y+next.y+next.ny*k)*.5);
          } else c.lineTo(x,y);
        }
      }
      c.closePath();c.fillStyle=color;c.fill();
    }
    strip(-1,.78,fill);
    strip(-1,-.89,palette[2]);
    strip(.69,.85,palette[1]);
    strip(-.62,-.44,palette[2]+'ba');
    c.restore();
  }

  function sweep(c,x,y,r,h,angle,span,width,edge,bright) {
    const cut=(base,thickness,color)=>{
      c.beginPath();
      for(let k=0;k<=18;k++){
        const u=k/18, a=angle+span*u;
        c.lineTo(x+Math.cos(a)*(r+base), y+Math.sin(a)*(h+base));
      }
      for(let k=17;k>=0;k--){
        const u=k/18,a=angle+span*u, dr=base-Math.sin(Math.PI*u)*thickness*(.45+u);
        c.lineTo(x+Math.cos(a)*(r+dr),y+Math.sin(a)*(h+dr));
      }
      c.closePath();c.fillStyle=color;c.fill();
    };
    cut(0,width,edge);cut(0,width*.54,bright);cut(.4,width*.17,'#fffef4');
  }

  // A silhouette behind the model, with a short leading edge in front. All
  // phase clocks follow the simulator, including through hit stop and replays.
  function technique(c,cat,pose,behind) {
    const s=pose.attack;
    if (!s?.skill) return;
    const {kind}=cat.style, [ink,edge,bright]=Cinema.palette(kind);
    const f=cat.frame, floor=cat.lift, last=s.move.beats.at(-1)[0];
    const end=last+(s.card?s.move.active+3:14);
    if(f>=end) return;
    const x=s.extension, y=-s.level, t=Math.max(0,s.t);
    const full=ease(f/7)*ease((end-f)/(s.card?4:12));
    const flare=ease((s.t+5)/5)*ease((11-t)/8);
    const hit=cat.connected===s.index;
    const cut=(ax,ay,cx,cy,bx,by,w)=>blade(c,ax,ay,cx,cy,bx,by,w,bright,edge);
    const arc=(x,y,r,h,a,l,w)=>sweep(c,x,y,r,h,a,l,w,edge,bright);
    const leaf=(x,y,theta,size)=>{
      c.save(); c.translate(x,y); c.rotate(theta); c.scale(size,size);
      polygon(c,edge,-16,0,-2,-6,14,0,-3,6);
      polygon(c,bright,-16,0,5,-2,14,0,-3,4);
      c.restore();
    };
    c.save();
    c.translate(cat.x,-cat.y-floor); c.scale(cat.face,1);
    c.globalAlpha*=full*(behind?.92:hit?cat.blocked?.14:.49:.94);
    if(behind) {
      const velocity=Math.min(1,Math.abs(cat.vx)/25);
      if(velocity>.08) {
        c.save(); c.globalAlpha*=velocity*.78;
        c.scale(Math.sign(cat.face*cat.vx),1);
        for(let i=0;i<4;i++) {
          const level=-42-i*38;
          const tail=-185-117*velocity-38*Math.sin(f*.46+i*3);
          cut(tail,level+cat.rise*3,-128,level+cat.rise*2,63,level,21-i*3);
        }
        c.restore();
      }
      light(c,x,y,140,112,edge,.59*flare);
    }
    if(s.form) {
      // One readable motion line per command. Bigger shapes stay on the far
      // layer and the near edge falls away as soon as the hit flash takes over.
      const u=ease((s.t+4)/7);
      const lead=pose.paws[s.far?1:3];
      const arm=!['bamboo','tank','sand','calico'].includes(kind);
      const px=arm?lead.x*cat.style.width+14:x;
      const py=arm?lead.y*cat.style.height:y;
      if(behind) {
        const spin=f*.21;
        if(s.form==='riposte') {
          const evade=ease(f/4)*ease(-s.t/6);
          c.save();c.globalAlpha*=evade;
          for(let i=0;i<3;i++) {
            const x0=130+i*33;
            cut(x0-63,-182,x0+67,-128,x0-26,-5,18-i*4);
          }
          c.restore();
        }
        if(s.form==='pounce') {
          const h=ease(floor/75);
          c.save();c.globalAlpha*=h;
          arc(4,-93,174,168,-3.48+spin,2.58,25);
          arc(4,-93,197,185,-3.17+spin,1.41,8);
          c.restore();
        }
        if(s.form==='upper') {
          light(c,75,floor,157,38,edge,.68);
          for(const i of [-1,1])cut(23+i*82,floor,100+i*151,-34,76+i*112,-65-163*u,17*i);
        }
        if(s.form==='dart')cut(-226,y+8,-66,y-18,x,y,23);
      }
      c.globalAlpha*=flare;
      if(behind) {
        if(kind==='calico'||kind==='sand')arc(32,-101,171,124,f*.26,4.16,25);
        else if(kind==='tiger'||kind==='tank') {
          for(const dir of [-1,1])cut(46,y+dir*71,x,y+dir*66,x+29,y,34*dir);
        } else if(kind==='snow') {
          for(let i=-1;i<=1;i++){
            const xx=x+i*42, yy=y-69-u*65+Math.abs(i)*45;
            polygon(c,edge,xx-29,floor,xx+i*31,yy,xx+24,floor);
            polygon(c,bright,xx,floor,xx+i*31,yy,xx+10,floor);
          }
        }
      } else {
        if(s.form==='dart') {
          cut(px-143,py+24,px-48,py-13,px+28,py+1,17);
          cut(px-126,py-21,px-50,py-23,px+14,py-11,7);
        } else if(s.form==='upper') {
          cut(78,-12,x+66,-53,x-26,-134-105*u,24);
          cut(130,-21,x+63,-95,x+20,-119-111*u,9);
        } else if(s.form==='pounce') {
          cut(x-106,-256,x+56,-151,x+23,-29+24*u,26);
          cut(x-45,-212,x+68,-132,x+45,-44+31*u,10);
        } else {
          cut(73,-32,x+49,-43,x+29,y-61*u,21);
          arc(x-55,y,94+t*7,61,-.2-u*1.66,1.65,11);
        }
        if(kind==='volt') {
          let a=74,b=-57;
          for(let j=1;j<=6;j++) {
            const xx=74+(x-60)*j/6, yy=-57+(y+48)*j/6+33*(noise(f,j)-.5);
            cut(a,b,(a+xx)/2,(b+yy)/2,xx,yy,12);
            a=xx;b=yy;
          }
        } else if(kind==='bamboo'||kind==='calico'||kind==='tux'||kind==='baby') {
          for(let j=0;j<4;j++){
            const a=j*1.72+f*.15;
            leaf(x+Math.cos(a)*(61+t*6),y+Math.sin(a)*54,a+1.05,.66);
          }
        } else if(kind==='box')arc(px,py,28+3*t,32+4*t,-.65+u*2.3,4.7,12);
        else if(kind==='shadow')cut(x-170,y+19,x+5,y+12,x+63,y-58,-14);
        else if(kind==='cream')arc(px-57,py,74,62,-2.4+u,2.8,9);
      }
      c.restore();
      return;
    }
    switch(kind) {
      case 'cream': {
        const d=s.index?1:-1;
        const r=116+14*t;
        if(behind) {
          arc(51,-91,r+98,120,-2.7+d*.42*t,3.46,34);
          for(let i=0;i<8;i++) {
            const a=i*.86+f*.17;
            leaf(41+Math.cos(a)*(r+103),-101+Math.sin(a)*121,a+1.57,.34+.32*(i%3));
          }
        } else {
          c.globalAlpha*=flare;
          cut(x-92,y-100*d,x+86,y-54*d,x+14,y+(54+t*11)*d,32*d);
          cut(x-119,y-83*d,x+46,y-38*d,x-4,y+(41+t*8)*d,10*d);
        }
        break;
      }
      case 'shadow': {
        if(behind) {
          const n=cat.pass?2:1;
          for(let i=0;i<5;i++){
            const k=-24-i*26, a=-n*(165+(i*89+f*7)%170);
            polygon(c,ink,a,k+23,-15,k-14,104,k+9,-92,k+24);
            cut(a,k+24,-38,k+4,143,k+7,i%2?19:9);
          }
        } else {
          c.globalAlpha*=flare;
          if(s.index) {
            cut(69,-13,x+65,-70,x+9,-195-t*8,26);
            cut(106,-21,x+68,-93,x+42,-188-t*5,10);
          } else for(let i=0;i<2;i++)cut(57-i*41,-27+i*15,x,-18-i*17,x+67+t*9,-98-i*21,14-i*6);
        }
        break;
      }
      case 'tiger': {
        const fall=ease((f-14)/9);
        if(behind) {
          for(let j=-1;j<=1;j++){
            const dx=x+j*57;
            cut(dx-185,-267+38*j,dx-30,-340,dx+28, -173+fall*185,41);
            if(fall===1) cut(dx-38,1,dx+8,-5,dx+(t+3)*(18+5*j),-14-t*(j+1)*5,20);
          }
          light(c,x,0,250,54,edge,flare*.9);
        } else {
          c.globalAlpha*=flare;
          cut(x-89,-228,x+42,-174,x+17,0,29);
          cut(x-41,-235,x+51,-133,x+53,-27,8);
        }
        break;
      }
      case 'baby': {
        const cx=x-21;
        if(behind) {
          for(let i=0;i<3;i++) {
            const radius=59+i*32+6*t;
            arc(cx,-21-i*14,radius,21+i*2,f*.4+i,4.38,12);
          }
          for(let i=0;i<7;i++){
            const a=i*2.41+.05*f;
            leaf(cx+Math.cos(a)*(109+t*8),-43-Math.abs(Math.sin(a))*(66+t*9),a+f*.2,.62);
          }
        } else {
          c.globalAlpha*=flare;
          for(const dir of [-1,1])cut(cx+dir*78,-144,cx+dir*88,-29,cx+dir*12,-23+3*t,dir*21);
        }
        break;
      }
      case 'snow': {
        if(behind) {
          for(let i=0;i<5;i++){
            const a=i-2, u=ease((f-10-i*2)/8)*ease((end-f-i)/8);
            const base=x+a*55, tip=base+a*46, h=(256-52*Math.abs(a)+f)*u;
            const notch=base+a*18;
            polygon(c,ink,base-25,floor,notch-23,floor-h*.57,tip,floor-h,notch+29,floor-h*.52,base+20,floor);
            polygon(c,edge,base-16,floor,notch-21,floor-h*.53,tip,floor-h,notch+23,floor-h*.53,base+17,floor);
            polygon(c,bright,base+6,floor,notch-5,floor-h*.45,tip,floor-h,notch+18,floor-h*.53);
          }
        } else {
          for(let i=0;i<9;i++) {
            const u=((f+7*i)%26)/26;
            leaf(x+Math.sin(i*1.7)*(47+u*99),floor-299*u,1.2+u*3,.65*(1-u)+.21);
          }
          c.globalAlpha*=flare;
          cut(x-83,-24,x+50,-53,x+7,-166-10*t,23);
        }
        break;
      }
      case 'tank': {
        if(behind) {
          for(let i=0;i<5;i++) {
            const d=(f*22+i*71)%330;
            cut(42-d,-4,160-d,-15,239-d,-7,20-i*2);
          }
          arc(52,-90,148,117,-1.45,2.9,39);
        } else {
          c.globalAlpha*=flare;
          for(const d of [-1,1]) {
            cut(28,y+d*70,168,y+d*107,x+11+t*6,y+d*17,d*28);
            cut(66,y+d*80,162,y+d*115,x+14+t*5,y+d*39,d*9);
          }
        }
        break;
      }
      case 'calico': {
        const cx=15+pose.swipe*(x-131);
        for(let i=0;i<3;i++){
          const a=f*.29+i*tau/3;
          if(behind) arc(cx,-106,151,131,a,1.83,32);
          else {
            arc(cx,-106,135,112,a+.5,1.17,9);
            leaf(cx+145*Math.cos(a),-111+116*Math.sin(a),a+1.23,1.28);
          }
        }
        break;
      }
      case 'tux': {
        if(hit)break;
        const px=s.reach;
        c.globalAlpha*=ease((s.t+5)/5);
        if(behind) {
          light(c,px,y,95,49,edge,.92);
          for(const d of [1,-1])cut(px-145,y+d*10,px-72,y+d*28,px,y,17*d);
        } else {
          c.translate(px,y); c.rotate(.62*f);
          c.fillStyle=ink;c.fillRect(-24,-33,48,66);
          c.fillStyle=bright;c.fillRect(-21,-30,42,60);
          c.fillStyle=edge;c.fillRect(-17,-25,34,50);
          polygon(c,ink,-14,0,0,-20,14,0,0,20);
          polygon(c,bright,-8,0,0,-12,8,0,0,12);
        }
        break;
      }
      case 'sand': {
        const a=f*.29+1.22;
        if(behind) {
          for(const k of [0,Math.PI])arc(28,-112,207,153,a+k,2.19,32);
        } else {
          c.globalAlpha*=flare;
          const sign=s.index?1:-1;
          cut(x-173,y-128*sign,x+20,y-91*sign,x+33,y+(36+9*t)*sign,sign*28);
          cut(x-99,y+67*sign,x+44,y+37*sign,x+46,y-63*sign,sign*13);
        }
        break;
      }
      case 'bamboo': {
        if(behind) {
          const r=(pose.rope||x)*.62;
          arc(r-22,-46,r+42,51,.18+f*.19,4.34,19);
        } else {
          const pull=pose.hook;
          cut(31,-14,x+103,-2,x+9-72*pull,-105-49*pull,13);
          for(let i=0;i<7;i++){
            const u=((f+8*i)%31)/31;
            leaf(x+46-(pose.hook?196:98)*u,-37-u*(27+(i*31)%112),u*6+i,.52+(i%3)*.25);
          }
        }
        break;
      }
      case 'box': {
        const d=s.index%2?-1:1;
        if(behind) {
          for(let i=-1;i<2;i++){
            const yy=y+i*46;
            cut(-78-71*i,yy-24*d,x-52,yy+13*d,x+17,yy,27);
          }
        } else {
          c.globalAlpha*=flare;
          const r=38+t*12;
          arc(x-11,y,r,r*.9,1.86+f*.7,4.5,16);
          cut(65,y-45*d,x+37,y-44*d,x+22,y+21*d,14);
        }
        break;
      }
      case 'volt': {
        const bolt=(ax,ay,bx,by,amp)=>{
          let px=ax,py=ay;
          for(let i=1;i<=9;i++){
            const u=i/9, n=i===9?0:amp*(noise(f+613,i)-.5);
            const xx=ax+(bx-ax)*u+n, yy=ay+(by-ay)*u+n;
            cut(px,py,(px+xx)/2+n*.12,(py+yy)/2,xx,yy,behind?25:10);
            px=xx;py=yy;
          }
        };
        if(behind) {
          bolt(-288,floor-12,x+21,floor-18,52);
          if(f>=21)bolt(x-178,floor-355,x+24,floor,92);
          light(c,x,floor,181,77,edge,.86);
        } else {
          c.globalAlpha*=flare;
          bolt(s.index?x-71:50,s.index?-202:-60,x+33,floor-17,44);
        }
        break;
      }
    }
    c.restore();
  }

  function gather(c,cat,pose,s) {
    const {kind}=cat.style, [,edge,bright]=Cinema.palette(kind);
    const u=ease((s.t+9)/8);
    const paw=pose.paws[s.far?1:3];
    const x=['tank','sand','bamboo','volt','calico'].includes(kind)?84:paw.x*cat.style.width;
    const y=kind==='volt'?-26:['tank','sand','bamboo','calico'].includes(kind)?-97:paw.y*cat.style.height;
    light(c,x,y,65+31*u,42+27*u,edge,.53*u);
    for(let j=0;j<7;j++){
      const a=j*2.4-u*.55, d=(1-u)*(70+10*j)+22;
      const x1=Math.cos(a)*d,y1=Math.sin(a)*d;
      blade(c,x+x1*1.45,y+y1*1.45,x+x1*.87-y1*.24,y+y1*.87+x1*.24,x+x1*.45,y+y1*.45,5*u,bright,edge);
    }
    light(c,x,y,26*u,19*u,bright,u*.72);
  }
  return {event,strike,draw,blade,glint,light,ribbon,sweep,gather,technique,faceCenters,shade};
})();
