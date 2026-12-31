class Arena {
  // Reserve enough room for a normal jump before takeoff. The apex uses the
  // same position-first integration and tucked rig as the actual character.
  static jumpProfiles = new Map();
  static jumpProfile(style) {
    if (!this.jumpProfiles.has(style.kind)) {
      const frames = Math.ceil(style.jump / Duel.gravity);
      const apex = frames * (style.jump - (frames - 1) * Duel.gravity / 2);
      const actor = Duel.fighter(0,0,style);
      actor.y=apex;
      actor.state='air';
      const crown = -Cats.pose(actor,0).head.y * style.height + 102;
      this.jumpProfiles.set(style.kind,{apex,top:apex+Math.max(198,crown)});
    }
    return this.jumpProfiles.get(style.kind);
  }

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.backdrop = new Image();
    this.backdrop.src = 'terrace.webp';
    this.venue=0;
    this.reset();
  }

  // Assets and cached scenery surfaces are not part of a replay snapshot.
  get scenery() {
    if(!this.layers)Object.defineProperty(this,'layers',{value:new Scenery(this.backdrop)});
    return this.layers;
  }

  reset() {
    this.clock = this.motion = 0;
    this.zoom = 1;
    this.camera = 640;
    this.focus = this.cue = null;
    this.gusts = [];
    this.shake = this.punch = this.flash = this.blackout = 0;
    this.effects = [];
    this.fxSerial = 0;
    this.emptyMeter = [0, 0];
    this.guardFlash = [0, 0];
    this.pawTrails=[[],[]];
    this.trails=[[],[]];
    this.headroom=0;
  }

  resize(w, h, scale) {
    this.width = w;
    this.height = h;
    this.floor = h * .783;
    this.resolution = Math.min(2, scale * devicePixelRatio);
    this.canvas.width = Math.round(w * this.resolution);
    this.canvas.height = Math.round(h * this.resolution);
  }

  event(name, cat, data) {
    if (name === 'round') {
      this.reset();
      return;
    }
    if (!cat) return;
    if (name==='heave') {
      this.gusts.push({x:cat.x,age:0,dir:cat.face});
      FightFX.event(this,'jump',cat);
    } else if (name === 'super') {
      this.cue={phase:'open',age:0,id:cat.id,dir:cat.face,kind:cat.style.kind};
      this.blackout = 20;
    } else if (name === 'empty') {
      this.emptyMeter[cat.id] = 18;
    } else if (name === 'hit') {
      const force=data.ko?1.38:data.final?1.24:data.toss?1.09:data.heavy?1:data.ultimate?.63:.59;
      this.shake = 8 * force;
      this.punch = .041 * force;
      this.flash = data.ko?.1:0;
      const kind=cat.style.kind;
      const strike=Duel.strike(cat);
      let {x,y}=data;
      if (strike?.active && !strike.card && (!(strike.signature||strike.chase) || !['tank','bamboo','volt','sand','calico'].includes(kind))) {
        const paw=Cats.pose(cat,this.motion).paws[strike.far?1:3];
        x=cat.x+cat.face*(paw.x*cat.style.width+16);
        y=cat.y+cat.lift-paw.y*cat.style.height;
      }
      if (strike?.signature && kind==='volt' && !strike.form) y=31;
      if (strike?.chase) this.focus={x,age:0,duration:21,pull:49,zoom:.069};
      if (strike?.skill) {
        const lift=strike.form ? strike.form==='upper' : kind==='snow' || kind==='box';
        const slam=strike.form ? strike.form==='pounce' : kind==='tank'||kind==='tiger';
        if(strike.finisher && strike.heavy) this.focus={x,age:0,duration:lift?20:15,pull:lift?38:12,zoom:slam?.075:.041};
        else this.punch*=.34;
      } else if (strike?.power && cat.airFollow) {
        // The second heavy drives down. Don't replay the launch camera over it.
        this.focus=null;
        this.punch*=.4;
      } else if (strike?.signature && (data.heavy || kind==='snow')) {
        const lift=kind==='snow' || kind==='box';
        const slam=kind==='tiger' || kind==='volt';
        this.focus={x,age:0,duration:lift?24:slam?20:15,
          pull:lift?56:slam?24:14,zoom:(slam?.138:lift?.087:.064)*(strike.finisher?1.25:1)};
      }
      if(data.final) {
        this.cue={phase:'impact',age:0,id:cat.id,dir:cat.face,x,y};
        this.focus=null;
        this.flash=.065;
      } else if(data.toss) this.focus={x,age:0,duration:22,pull:13,zoom:.14};
      FightFX.strike(this,cat,strike,data,x,y,force);
    } else FightFX.event(this,name,cat,data);
  }

  step(match) {
    this.clock += 1 / 60;
    if (!match.freeze) this.motion += 1 / 60;
    this.shake *= .82;
    this.punch *= .87;
    this.flash *= .6;
    this.gusts = this.gusts.filter(g=>++g.age<39);
    if (this.focus && ++this.focus.age>=this.focus.duration) this.focus=null;
    if (this.blackout) this.blackout--;
    if (this.cue && ++this.cue.age>(this.cue.phase==='open'?20:40)) this.cue=null;
    this.effects = this.effects.filter(e => (e.age += match.freeze ? (e.big?.51:.65) : 1) < e.life);
    for (let i=0; i<2; i++) {
      if (this.emptyMeter[i]) this.emptyMeter[i]--;
      if (this.guardFlash[i]) this.guardFlash[i]--;
    }
    for (const cat of match.cats) {
      if (match.freeze) {
        // The fighters hold the contact pose. Clear the old flight path
        // progressively instead of leaving a floating mark in the cut-in.
        this.trails[cat.id].shift();
        this.pawTrails[cat.id].shift();
        continue;
      }
      const moving = cat.state==='dash' || cat.moves[cat.state] &&
        (cat.lift>34 || Math.abs(cat.vx)>12 || cat.state==='flurry');
      const line=this.trails[cat.id];
      if (moving) line.push({x:cat.x,y:cat.lift+cat.y+98});
      if (!moving || line.length>8) line.shift();
      const pawLine=this.pawTrails[cat.id], hit=Duel.strike(cat);
      if(hit && hit.t>=-5 && hit.t<=4 && !['tank','volt','bamboo','calico','sand'].includes(cat.style.kind)) {
        const p=Cats.pose(cat,this.motion).paws[hit.far?1:3];
        if(hit.t===-5) pawLine.length=0;
        pawLine.push({x:cat.x+cat.face*p.x*cat.style.width,y:cat.y+cat.lift-p.y*cat.style.height});
        if(pawLine.length>7)pawLine.shift();
      } else pawLine.splice(0,2);
    }
    const [a, b] = match.cats;
    const gap = Math.abs(b.x-a.x);
    const proximity = Duel.ease((710-gap)/405);
    const close = match.phase==='fight' ? Duel.ease((890-gap)/365) : 0;
    const profiles=match.cats.map(c=>Arena.jumpProfile(c.style));
    const margin=match.training?114:87;
    const room=this.floorLimit-margin;
    const limit=room/Math.max(profiles[0].top,profiles[1].top);
    const closeZoom=1+.086*proximity+.060*close+(match.phase==='finish'?.05:0);
    const target=Math.min(closeZoom,this.width/(gap+490));
    // Dolly only for a change in ground spacing. A jumping fighter drives a
    // vertical camera track instead, even during a forward jump or an air hit.
    const flying=match.cats.some(c=>c.y || c.vy || c.state==='coil');
    if(!flying) {
      const rate=(gap>760||this.zoom<.99) ? .12 : .06;
      this.zoom+=Duel.clamp((target-this.zoom)*rate,-.022,.011);
    }
    // Airborne zoom is held unless a retreat would actually leave the frame.
    this.zoom=Math.min(this.zoom,(this.width-20)/(gap+402));
    if (match.phase==='fight' || match.phase==='intro') this.zoom=Math.min(this.zoom,limit);
    const track=Math.max(0,...match.cats.map((c,i)=>{
      const {apex,top}=profiles[i];
      return (top*this.zoom+margin-this.floor)*Duel.ease((c.y+c.lift)/apex);
    }));
    this.headroom+=Duel.clamp(track-this.headroom,-9,9);
    const midpoint = (a.x + b.x) / 2;
    this.camera+=(midpoint-this.camera)*.13;
    this.camera=this.keepInFrame(match,this.camera,this.zoom);
  }

  keepInFrame(match,center,zoom) {
    const [a,b]=match.cats;
    const mid=(a.x+b.x)/2;
    const slack=Math.max(0,(this.width-18)/(2*zoom)-Math.abs(a.x-b.x)*.5-198);
    return Duel.clamp(center,mid-slack,mid+slack);
  }

  get floorLimit() {
    return this.height-(this.touch?116:22);
  }

  framing(match,poses,view,extra,pull) {
    const highest=Math.max(...match.cats.map((cat,i)=>{
      const roll=cat.grip?.rotation || poses[i].rollAngle || 0;
      const crown=-poses[i].head.y*cat.style.height+98;
      return cat.y+cat.lift+Math.max(198+98*Math.abs(Math.sin(roll)),crown);
    }));
    const top=view?.grip?126:view?.hero?106:match.training?114:87;
    const base=view?.hero ? 1.04 : this.zoom;
    // Only extreme launches, throws and cinematic pushes can run out of
    // vertical travel. Preserve the feet above the touch buttons as well.
    const required=highest*base+top-this.floor;
    const up=Math.min(this.floorLimit-this.floor,Math.max(required,this.headroom+pull+(view?.up||0)));
    const span=Math.abs(match.cats[1].x-match.cats[0].x);
    const zoom=Math.min(base+this.punch+extra+(view?.zoom||0),(this.floor+up-top)/highest,
      view?Infinity:(this.width-20)/(span+402));
    return {up,zoom};
  }

  text(label, x, y, size, color = '#fff8e1', align = 'center', width = 5, italic = true) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (italic) ctx.transform(1, 0, -.12, 1, 0, 0);
    ctx.lineJoin = 'round';
    const latin = /^[\dA-Z.]+$/.test(label);
    ctx.font = (latin ? 'normal ' : '900 ') + size + 'px Impact, "Arial Black", "Microsoft YaHei", sans-serif';
    if (latin) ctx.letterSpacing = '2px';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = width * 2;
    ctx.strokeStyle = '#1b1021';
    ctx.strokeText(label, 0, 1);
    ctx.fillStyle = color;
    ctx.fillText(label, 0, 0);
    if (!latin) {
      ctx.lineWidth = Math.max(.6, size / 40);
      ctx.strokeStyle = color;
      ctx.strokeText(label, 0, 0);
    }
    ctx.restore();
  }

  poly(points, color) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  shadow(cat, size, pose) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cat.x, 2);
    ctx.scale(size * cat.style.width, size * .135);
    const blur = ctx.createRadialGradient(0, 0, 20, 0, 0, 185);
    blur.addColorStop(0, '#17071ed9');
    blur.addColorStop(.65, '#230c23a1');
    blur.addColorStop(1, '#23091c00');
    ctx.fillStyle = blur;
    ctx.globalAlpha = Math.max(.12,1 - (cat.y + cat.lift) / 330);
    ctx.fillRect(-185, -185, 370, 370);
    ctx.restore();
    if (cat.y+cat.lift>12) return;
    ctx.save();
    ctx.translate(cat.x,0);
    ctx.scale(size*cat.face*cat.style.width,size*cat.style.height);
    for (const foot of pose.paws) {
      if (foot.y<-33) continue;
      ctx.globalAlpha=Duel.ease((foot.y+33)/20)*(1-pose.tuck);
      ctx.beginPath();
      ctx.ellipse(foot.x+2,foot.y+13,29,6,0,0,Math.PI*2);
      ctx.fillStyle='#1d1021b8';
      ctx.fill();
    }
    ctx.restore();
  }

  // Trace the animated silhouette in forward-facing local space. Only the
  // leading edge is needed. Reuse both small surfaces across actors and frames.
  guardLight(cat, pose, size, time) {
    const ctx = this.ctx, {width,height} = cat.style;
    const w=352, h=364, ox=106, oy=334;
    if (!this.rim) {
      const layer = () => {
        const canvas = document.createElement('canvas');
        canvas.width=w; canvas.height=h;
        return canvas.getContext('2d');
      };
      this.mask = layer();
      this.rim = layer();
    }
    const mask=this.mask, edge=this.rim;
    const low=cat.keys.has('down'), heat=cat.guardHits>2, flash=this.guardFlash[cat.id]/10;
    const color=heat?'#ff6842':low?'#ffac18':'#04eaff';
    const white=heat?'#ffe9ac':low?'#fff9c0':'#deffff';
    const x=ox+pose.head.x*width, y=oy+pose.head.y*height;
    mask.clearRect(0,0,w,h);
    mask.save();
    mask.translate(ox,oy);
    mask.scale(cat.face,1);
    Cats.draw(mask,cat,time,size,false,pose);
    mask.restore();
    const tint = fill => {
      mask.globalCompositeOperation='source-in';
      mask.fillStyle=fill;
      mask.fillRect(0,0,w,h);
      mask.globalCompositeOperation='source-over';
    };
    edge.clearRect(0,0,w,h);
    // Two nested, forward offsets give a narrow white bevel and a coloured falloff.
    const trace = (r,fill) => {
      tint(fill);
      for (const [dx,dy] of [[0,-1],[.8,-.64],[1,0],[.8,.64],[0,1]]) {
        edge.drawImage(mask.canvas,r*dx,r*dy);
      }
    };
    edge.save();
    trace(4.8+flash*2,color);
    trace(2.1+flash,white);
    edge.globalCompositeOperation='destination-out';
    edge.drawImage(mask.canvas,-.7,0);
    edge.globalCompositeOperation='destination-in';
    const across=edge.createLinearGradient(x-98,0,x+53,0);
    across.addColorStop(0,'transparent');
    across.addColorStop(.52,'#000a');
    across.addColorStop(1,'#000');
    edge.fillStyle=across;
    edge.fillRect(0,0,w,h);
    const vertical=low ? edge.createLinearGradient(0,y-46,0,oy-33) :
      edge.createLinearGradient(0,y+19,0,oy+3);
    vertical.addColorStop(0,low?'transparent':'#000');
    vertical.addColorStop(1,low?'#000':'transparent');
    edge.fillStyle=vertical;
    edge.fillRect(0,0,w,h);
    edge.restore();
    ctx.save();
    ctx.scale(cat.face,1);
    ctx.globalAlpha*=Math.min(1,(.58+.42*cat.brace)*(.93+.065*Math.sin(time*4))+flash*.5);
    ctx.shadowColor=color;
    ctx.shadowBlur=(10+flash*8)*this.resolution;
    ctx.drawImage(edge.canvas,-ox,-oy);
    ctx.restore();
  }

  fighter(cat, size, time = this.motion, pose) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cat.x, -cat.y - cat.lift);
    if(cat.state==='skill' && cat.pass) {
      const u=(cat.frame-cat.pass.start)/(cat.pass.end-cat.pass.start);
      ctx.globalAlpha*=1-.76*Math.sin(Math.PI*u);
    }
    Cats.draw(ctx, cat, time, size, false, pose);
    if (cat.state === 'guard' || cat.state === 'block') this.guardLight(cat,pose || Cats.pose(cat,time),size,time);
    if (cat.state === 'down' || cat.state === 'stagger') {
      for (let i = 0; i < 3; i++) {
        const phase = this.clock * 6 + i * Math.PI * 2 / 3;
        const y = cat.state === 'down' ? -143 : -217;
        const x=91*cat.face+Math.cos(phase)*46, py=y+Math.sin(phase)*12;
        FightFX.glint(ctx,x,py,14+Math.sin(phase)*3,phase*.32,'#ff9218');
        FightFX.glint(ctx,x,py,10+Math.sin(phase)*3,phase*.32,'#fff7a3');
      }
    }
    ctx.restore();
  }

  // A short, tapered wake follows actual world positions through a vault or dash.
  wake(cat) {
    const color=Cinema.palette(cat.style.kind);
    FightFX.ribbon(this.ctx,this.trails[cat.id],35,color,.7);
  }

  // All paths are in facing space. The lead edge tracks the same beat as contact.
  artTrail(cat, pose) {
    const ctx=this.ctx, {kind}=cat.style, s=pose.attack;
    const t=Math.max(0,s.t), x=s.extension, y=-s.level;
    const [,edge,bright]=Cinema.palette(kind);
    const blade=(ax,ay,cx,cy,bx,by,w,fill=bright,outline=edge)=>
      FightFX.blade(ctx,ax,ay,cx,cy,bx,by,w,fill,outline);
    const diamond=(px,py,r,angle,c)=>FightFX.glint(ctx,px,py,r,angle,c);
    const ring=(px,py,r,h,c,w)=>{
      FightFX.sweep(ctx,px,py,r,h,-1.4+t*.23,2.98,w*2,edge,c);
      FightFX.sweep(ctx,px,py,r,h,1.96+t*.23,2.27,w,edge,c);
    };
    FightFX.light(ctx,x,y,92,75,edge,.49);
    switch(kind) {
      case 'cream': {
        const sign=s.index?-1:1;
        for (const i of [0,1]) blade(x-115-i*30,y-80*sign,x+45-i*25,y-32*sign,
          x+19-i*22,y+(48+t*10)*sign,sign*(i?10:25),i?'#efffff':bright);
        break;
      }
      case 'shadow':
        for (let j=0;j<3;j++) {
          const dy=j*21;
          blade(x-125+30*j,y-16+dy,x-47,y+dy,x+42+t*5,y-64+dy,10+j*3,j===1?'#fff4c3':bright);
        }
        break;
      case 'tiger':
        if(!s.finisher) {ring(x,y,26+9*t,45+6*t,bright,6);break}
        for(const j of [-1,0,1]){
          const dx=x+j*26;
          blade(dx-51,-208,dx+18,-143,dx+20,-5,22,'#fff2a9');
          this.poly([dx-19,-3,dx+13,-39,dx+8,-17,dx+39,-4],bright);
        }
        break;
      case 'baby':
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3+t*.11, r=29+t*9;
          diamond(x+r*Math.cos(a),y+r*Math.sin(a),i%2?6:10,a,i%2?'#fff9c0':bright);
        }
        ring(x,y,22+7*t,18+7*t,'#fff5e5',4);
        break;
      case 'snow':
        for(let j=0;j<3;j++){
          const dx=x-49*j;
          blade(dx-60,-13,dx+80,-79,dx+8,-194-t*15,24,'#e8ffff','#54c5ff');
          diamond(dx+8,-163-t*13-j*18,9,.56*j,'#edffff');
        }
        break;
      case 'tank':
        for(let k=0;k<3;k++) {
          const dx=x-17+k*29+t*4;
          this.poly([dx,y-61,dx+43,y,dx,y+61,dx+20,y],k===2?'#fff4b1':edge);
        }
        break;
      case 'calico':
        ctx.translate(15+(x-131)*pose.swipe,-106);
        ctx.rotate(t*.34);
        for(let j=0;j<7;j++){
          ctx.rotate(Math.PI*2/7);
          const r=109+t*5;
          blade(0,-r,64,-r,89,-r+52,14,'#ffecda','#ff6993');
          this.poly([8,-r,17,-r-15,32,-r-17,29,-r-11,35,-r-12,26,-r-2],'#ffb9d2');
        }
        break;
      case 'tux':
        blade(x-133,y-2,x-67,y-15,x+82+t*4,y,25,'#afffe3');
        for(let i=0;i<3;i++)diamond(x-48+i*51+t*4,y+(i===1?-35:28),i===1?14:8,t*.18,bright);
        break;
      case 'sand':
        blade(109,-256,x+69,-196,x+21,y+46+t*8,35,'#ffdd78','#cf5822');
        blade(127,-217,x+38,-187,x+6,y+37+t*7,16,'#fff5c4');
        break;
      case 'bamboo':
        blade(12,-24,x+58,-3,x+22-11*t,-103,19,'#d6ff85');
        for(let i=0;i<5;i++){
          const dx=x-i*39-t*7,dy=-32-i*11-t*(3+i);
          blade(dx-14,dy+5,dx+4,dy-17,dx+19,dy-4,18,i%2?bright:'#d3f682','#439c52');
        }
        break;
      case 'box':
        if(s.finisher)blade(x-92,y+81,x+65,y+43,x+23,y-99-t*7,37,'#fff1b1','#ff3964');
        else ring(x,y,27+t*9,43+t*6,bright,6);
        for(let i=-1;i<=1;i++)diamond(x+31+t*5,y+i*(33+t*6),9,.76,'#fff39a');
        break;
      case 'volt':
        ring(x*.52,-6,115+t*14,17+t*2,'#fff88e',5);
        for(let i=0;i<3;i++){
          const dx=x+42-i*82;
          const h=(s.index?126:82)+i*13+t*5;
          this.poly([dx-17,0,dx+9,-h*.46,dx-7,-h*.38,dx+35,-h,dx+18,-h*.53,dx+34,-h*.6,dx+8,0],edge);
          this.poly([dx-6,0,dx+14,-h*.43,dx+4,-h*.42,dx+31,-h*.91,dx+12,-h*.49,dx+24,-h*.53,dx+4,0],'#fffaa6');
        }
        break;
    }
  }

  slash(cat,pose) {
    const s=pose.attack;
    if(s?.skill) return FightFX.technique(this.ctx,cat,pose,false);
    if(!s || s.t>9 || s.t<(s.signature && !s.index?-8:-2))return;
    const c=this.ctx, {kind}=cat.style;
    const [,edge,bright]=Cinema.palette(kind);
    c.save();
    c.translate(cat.x,-cat.y-cat.lift);
    c.scale(cat.face,1);
    const t=Math.max(0,s.t);
    if(s.t<-2) {
      FightFX.gather(c,cat,pose,s);
      c.restore();
      return;
    }
    const connected=cat.connected===s.index;
    const alpha=Math.min(1,(s.t+3)/3)*(1-Duel.ease((s.t-1)/8));
    c.globalAlpha*=alpha*(connected?cat.blocked?.18:.51:1);
    if(s.art || cat.state==='flurry' || (s.chase && !['snow','tiger','box','volt'].includes(kind))) {
      this.artTrail(cat,pose);
    } else if(cat.state==='sweep') {
      FightFX.sweep(c,74,-48,s.extension-24+t*6,46,.52,2.07,11,edge,bright);
      FightFX.blade(c,46,-9,s.extension-32,1,s.extension+25,-43,11,bright,edge);
    } else if(s.signature && ['volt','tank','box','calico','baby'].includes(kind)) {
      if(kind==='volt'||kind==='calico'||kind==='baby'){
        this.artTrail(cat,pose);
      } else {
        const x=s.extension-17, y=-s.level;
        const r=64+t*8;
        const tilt=kind==='box'?-.9:-.1;
        FightFX.sweep(c,x-15,y,r,r+17,tilt-1.38,2.75,19,edge,bright);
        FightFX.sweep(c,x-15,y,r+14,r+33,tilt-1.11,1.78,5,bright,'#fff7d1');
        FightFX.light(c,x+18,y,74,65,edge,.52);
        if(kind==='tank'){
          for(let j=-1;j<=1;j+=2)FightFX.blade(c,x-159,y+j*71,x-27,y+j*89,x+23,y+j*39,12*j,bright,edge);
        }
      }
    } else {
      const paw=pose.paws[s.far?1:3];
      const handX=paw.x*cat.style.width, handY=paw.y*cat.style.height;
      const x=s.signature && ['sand','bamboo'].includes(kind)?s.extension:handX;
      const y=s.signature && ['sand','bamboo'].includes(kind)?-s.level:handY;
      c.translate(x,y);
      c.rotate(s.chase?.72:cat.state==='dive'?.55:s.signature?({bamboo:-.89,shadow:-.64,tiger:.55,sand:.45,tux:-.72}[kind]||.04):.09);
      if((s.signature && kind==='snow') || s.far)c.scale(1,-1);
      const scale=s.heavy?1:.66;
      c.scale(scale,scale);
      FightFX.light(c,0,0,79,71,edge,.47);
      for(let i=-1;i<=1;i++) {
        const bend=i*18;
        const len=138+(i===0?38:0)-t*7;
        FightFX.blade(c,-len+bend*.6,-106+bend*1.5,13-bend*.44,-72+bend,50-bend,39+bend+3*t,i?14:25,bright,edge);
        if(i!==1)FightFX.blade(c,-len*.62,-106+bend,27-bend,-57+bend,54-bend,21+bend+4*t,3,bright,bright);
      }
    }
    c.restore();
  }

  speedLines(intensity) {
    const c=this.ctx, w=this.width, h=this.height;
    const [,edge,bright]=this.cue?.kind?Cinema.palette(this.cue.kind):['','#ff8431','#fff6c9'];
    c.save();
    c.translate(w*.5,h*.55);c.scale(w/1280,h/720);
    const vignette=c.createRadialGradient(0,0,194,0,0,768);
    vignette.addColorStop(0,'#160b2600');vignette.addColorStop(1,'#160b26c9');
    c.globalAlpha=intensity;
    c.fillStyle=vignette;c.fillRect(-640,-410,1280,750);
    for(let i=0;i<42;i++) {
      const x=i%2===0?-698:698,y=Math.sin(i*1.47)*458;
      const t=(this.clock*3.1+i*.381)%1, k=.75-t*.34;
      c.globalAlpha=intensity*(1-t)*.85;
      const width=i%4?5:16;
      this.poly([x,y-width,x*.91,y*.91-1,x*k,y*k,x*.84,y*.84+3,x,y+width],i%3?bright:edge);
    }
    c.restore();
  }

  versus() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(640, -126);
    ctx.rotate(-.11);
    this.poly([-55, 54, -11, 1, -32, -1, 61, -76, 20, -19, 42, -17], '#9a201c');
    this.poly([-36, 46, 1, -2, -21, -3, 49, -61, 12, -12, 31, -14], '#ff5723');
    this.text('VS', 0, 6, 69, '#ffdb48', 'center', 6);
    ctx.restore();
  }

  bars(match) {
    const ctx=this.ctx, w=this.width;
    const ink='#21132b', gold='#ffdd6c';
    ctx.save();
    const fade=ctx.createLinearGradient(0,0,0,104);
    fade.addColorStop(0,'#190d26ad');
    fade.addColorStop(1,'#190d2600');
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,w,104);
    for (const cat of match.cats) {
      const {id,style,meter}=cat, dir=id?-1:1;
      const anchor=id?w:0, align=id?'right':'left', coat=style.coat;
      const x=73, span=w/2-x-53;
      ctx.save();
      ctx.translate(anchor,0);
      ctx.scale(dir,1);
      ctx.translate(x,0);
      const plate=(start,end,y,height,fill) => {
        const cut=Math.min(height*.38,(end-start)*.35);
        this.poly([start,y,end,y,end-cut,y+height,start+cut,y+height],fill);
      };
      plate(-4,span+4,36,26,ink);
      plate(0,span,39,20,'#59354a');
      if(cat.trailHp>cat.hp) plate(0,span*cat.trailHp/100,39,20,'#f56148');
      const life=ctx.createLinearGradient(0,39,0,59);
      life.addColorStop(0,'#fff2c2');
      life.addColorStop(.14,coat.trim);
      life.addColorStop(1,coat.ribbon);
      if(cat.hp) plate(0,span*cat.hp/100,39,20,life);
      for(let j=1;j<10;j++) {
        const mark=span*j/10;
        this.poly([mark,39,mark+1.5,39,mark-5,59,mark-6.5,59],'#2c142939');
      }
      // Flash the rail itself on insufficient energy.
      const flash=this.emptyMeter[id], rail=span*.33;
      for (let j=0;j<2;j++) {
        const left=11+j*(rail+2), fraction=Duel.clamp(meter/50-j,0,1);
        plate(left-3,left+rail+3,63,11,flash && flash%9>3?'#ff9371':ink);
        plate(left,left+rail,65,6,'#604258');
        if(fraction) plate(left,left+rail*fraction,65,6,meter===100?gold:meter>=50?'#70ffe3':'#d4c1a3');
      }
      for(let j=0;j<2;j++) {
        const cx=span-15-j*21;
        this.poly([cx,59,cx+10,69,cx,79,cx-10,69],ink);
        this.poly([cx,63,cx+6,69,cx,75,cx-6,69],j<match.wins[id]?gold:'#694a60');
      }
      ctx.restore();
      this.text(style.name,anchor+dir*(x+2),20,23,'#fff6dd',align,2.8);
      const mine=match.localSeat===id;
      this.text(mine?'● 你':id ? match.solo?'CPU':'2P':'1P',anchor+dir*(x+62),21,18,
        mine?'#8effc9':coat.trim,align,2.5);
      if (cat.comboTime && cat.combo>1) {
        ctx.globalAlpha=Math.min(1,cat.comboTime/12);
        this.text('×'+cat.combo,anchor+dir*(x+span-5),20,25,gold,id?'left':'right',2.7);
        ctx.globalAlpha=1;
      }
    }
    ctx.translate(w/2,42);
    this.poly([-54,-19,-34,-31,34,-31,54,-19,39,19,0,37,-39,19],ink);
    this.poly([-31,22,0,31,31,22,0,34],gold);
    this.text(String(Math.ceil(match.time/60)).padStart(2,'0'),0,-1,45,match.time<=600?'#ff754b':'#fff9e7','center',2);
    ctx.restore();
  }

  banner(match) {
    let label;
    if (match.phase === 'intro') label = '第 ' + match.round + ' 回合';
    if (match.phase === 'fight' && match.tick < 14) label = '开战！';
    if (match.phase === 'finish' && match.tick > 9) {
      label = match.time ? 'K.O.' : '时间到';
      if (match.tick > 82) label = match.winner < 0 ? '平局' : match.cats[match.winner].style.name + ' 胜';
    }
    if (!label) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.width / 2, this.height * .33);
    ctx.rotate(-.055);
    const scale = 1 + Math.max(0, 9 - match.tick) * .04;
    const k = match.phase === 'finish' ? scale : scale*.72;
    ctx.scale(k,k);
    this.poly([-268, 24, -148, -16, -193, -35, 104, -35, 245, -13, 182, -4, 259, 26, 29, 22, -85, 39, -63, 25], '#291322d9');
    this.text(label, 0, 0, label === 'K.O.' ? 126 : 78, '#ffda38', 'center', 8);
    ctx.restore();
  }

  draw(match) {
    const ctx = this.ctx;
    const w = this.width, h = this.height;
    const menu = match.phase === 'menu';
    const poses=match.cats.map(cat=>Cats.pose(cat,this.motion));
    ctx.setTransform(this.resolution, 0, 0, this.resolution, 0, 0);
    if (match.phase === 'select') {
      const floor = h * .498;
      this.scenery.draw(this,640,1,floor,true);
      ctx.save();
      ctx.translate(w/2 - 640, floor);
      if(match.demo) {
        const demo=match.demo, [a,b]=demo.cats;
        const scale=.53;
        ctx.translate(640,0);
        ctx.scale(scale,scale);
        ctx.translate(-(a.x+b.x)*.5,0);
        const order=a.state==='throwing'?[b,a]:[a,b];
        for(const c of order)this.shadow(c,1,Cats.pose(c,this.motion));
        for(const c of order)this.fighter(c,1,this.motion,Cats.pose(c,this.motion));
        ctx.restore();
        return;
      }
      for (const cat of match.cats) {
        const base = ['cream','tux','box','sand','tiger','snow'].includes(cat.style.kind) ? .84 : 1;
        // Compress the jump below the nameplates without shrinking the model.
        const scale=base;
        const preview={...cat,lift:cat.lift*.38};
        this.shadow(cat,scale,poses[cat.id]);
        ctx.save();
        ctx.translate(cat.x,0);
        ctx.scale(scale,scale);
        ctx.translate(-cat.x,0);
        FightFX.technique(ctx,preview,poses[cat.id],true);
        this.fighter(preview,1,this.motion,poses[cat.id]);
        this.slash(preview,poses[cat.id]);
        ctx.restore();
      }
      this.versus();
      ctx.restore();
      return;
    }
    // The short camera accent follows a confirmed hit. Whiffs and guard never start it.
    const view=Cinema.view(this,match);
    const f=this.focus;
    const intensity=f?Duel.ease(f.age/4)*(1-Duel.ease((f.age-4)/(f.duration-4))):0;
    const extra=f?intensity*f.zoom:0;
    const {up,zoom}=this.framing(match,poses,view,extra,f?intensity*f.pull:0);
    const aim=view?this.camera+(view.center-this.camera)*view.fade:f?this.camera+Duel.clamp(f.x-this.camera,-84,84)*intensity*.72:this.camera;
    const center=view?aim:this.keepInFrame(match,aim,zoom);
    const shakeX = Math.sin(this.clock * 132) * this.shake;
    const shakeY = Math.sin(this.clock * 253) * this.shake * .62;
    this.scenery.draw(this,center,zoom,this.floor+up,false,shakeX,shakeY);
    if (this.blackout) {
      ctx.fillStyle = 'rgba(18,9,42,' + Math.min(.62, this.blackout / 18) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    Cinema.backdrop(this,view);

    const knockout = match.phase === 'finish' && match.time && match.tick < 26;
    if (knockout || this.blackout) this.speedLines(knockout ? 1 - match.tick / 26 : this.blackout / 20);
    ctx.save();
    ctx.translate(w / 2 + shakeX, this.floor + shakeY + up);
    if(view) {
      const y=view.y*zoom;
      ctx.translate(0,-y);
      ctx.rotate(view.angle);
      ctx.translate(0,y);
    }
    ctx.scale(zoom, zoom);
    ctx.translate(-center, 0);
    const size = menu ? 1.12 : match.phase === 'intro' ? 1 + .12 * (1 - Duel.ease(match.tick / 20)) : 1;
    // Let trailing tails curl before they touch the frame, including the
    // opening dolly. No changes to the root, hurtbox or attacking tail tip.
    for(const cat of match.cats){
      const room=w/(2*zoom)+(cat.x-center)*cat.face;
      poses[cat.id].tailRoom=room/(size*cat.style.width);
    }
    Cinema.motif(this,view);
    FightFX.shade(this);
    for (const cat of match.cats) this.shadow(cat, size, poses[cat.id]);
    for (const e of this.effects) FightFX.draw(this,e,true);
    for (const cat of match.cats) {
      this.wake(cat);
      FightFX.technique(ctx,cat,poses[cat.id],true);
      FightFX.ribbon(ctx,this.pawTrails[cat.id],cat.moves[cat.state]?.beats?16:11,Cinema.palette(cat.style.kind),.87);
    }

    const [a, b] = match.cats;
    const order = poses[0].attack || a.state==='throwing' ? [b,a] : [a,b];
    for (const cat of order) this.fighter(cat,size,this.motion,poses[cat.id]);
    for (const cat of order) this.slash(cat,poses[cat.id]);
    if(this.effects.length) {
      const heads=FightFX.faceCenters(match.cats,poses);
      for (const e of this.effects) FightFX.draw(this,e,false,heads);
    }
    if (menu) this.versus();
    ctx.restore();
    if(!view&&!this.blackout)this.scenery.foreground(this,center,zoom,this.floor+up);
    if (this.flash > .008) {
      ctx.fillStyle = 'rgba(255,234,196,' + this.flash + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (!menu) {
      if(!match.training) this.bars(match);
      if(!match.training && !view?.hero && !view?.grip)this.banner(match);
      Cinema.intro(this,match);
    }
  }
}
