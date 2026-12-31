// The landscape, distant weather, railing, ground and foreground have different
// depths. None of their state is used by combat, including in a network match.
class Scenery {
  static names=['落樱台','晴海栈桥','听竹涧','雪灯温泉'];

  constructor(terrace) {
    this.art=[terrace,...['tide.webp','mist.webp','snow.webp'].map(src=>{
      const img=new Image();
      img.src=src;
      return img;
    })];
    this.cache=new Map();
    // Stable phase offsets keep a replay repeatable without advancing the AI RNG.
    this.dust=Array.from({length:78},(_,i)=>({
      x:this.fract(i*.75487766+.34),y:this.fract(i*.56984029+.81),
      v:this.fract(i*.381966),phase:2.714*i,near:i%8===4
    }));
    this.reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  }

  load() {return this.art.map(img=>img.decode())}
  fract(x) {return x-Math.floor(x)}

  gradient(c,y,h,...stops) {
    const g=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }

  glow(c,x,y,rx,ry,color) {
    c.save();
    c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }

  draw(a,center,zoom,floor,select,dx=0,dy=0) {
    const {ctx:c,width:w,height:h,venue:id}=a, img=this.art[id];
    const t=this.reduced?.matches?0:a.clock;
    const pan=center-Duel.bounds.center;
    const edge=select?-.037*h:-51;
    const deck=floor+dy+edge*zoom;
    // Preserve the horizon while panning. Extend the plate past both camera
    // limits and reserve space for film shake, tall displays and airborne views.
    const bottom=deck+2-(select?0:(floor-a.floor)*.78);
    const crop=id===0?694/img.height:1;
    const ratio=img.width/(img.height*crop);
    const bw=Math.max(w+164,(bottom+20)*ratio)*(1+Math.max(0,zoom-1)*.075);
    // On an ultra-wide display keep the horizon clear of the health bars.
    const bh=Math.min(bw/ratio,Math.max(h*.86,bottom*1.2));
    const x=(w-bw)*.5-pan*.10+dx*.18;
    const y=bottom-bh+dy*.12;
    c.save();
    c.fillStyle=['#73383d','#4fa2b6','#91caae','#5675a5'][id];
    c.fillRect(0,0,w,h);
    // At the apex of a jump the extra height is below the horizon. Extend
    // only the lower band, leaving the mountain skyline almost stationary.
    const extra=Math.max(0,deck-bottom+3);
    const cut=img.height*crop;
    const split=id===0?.88:.79;
    const splitY=y+bh*split;
    c.drawImage(img,0,0,img.width,cut*split,x,y,bw,bh*split);
    c.drawImage(img,0,cut*split-1,img.width,cut*(1-split)+1,x,splitY-1,bw,bh*(1-split)+extra+2);
    c.save();
    c.beginPath();c.rect(0,0,w,deck);c.clip();
    c.translate(x,y);c.scale(bw/img.width,bh/cut);
    this.landscape(c,id,t,pan);
    c.restore();
    // A low-contrast strip behind the silhouettes separates them from ink
    // details in the far plate, without putting a filter over the fighters.
    const haze=['#f4ac8c','#c2e3fb','#c7eed5','#c5d5ff'][id];
    c.fillStyle=this.gradient(c,deck-342,350,haze+'00',haze+'26',haze+'15');
    c.fillRect(0,deck-342,w,350);
    if(id){
      c.save();
      c.translate(w/2-pan*.61+dx*.62,deck);
      const k=.78+.22*zoom;
      c.scale(k,k);
      this.railing(c,id,t,w/k+Math.abs(pan)*1.5);
      c.restore();
    }
    // The combat plane moves at exactly the same rate as a planted paw.
    c.save();
    c.translate(w/2-pan*zoom+dx,deck-1);
    c.scale(zoom,zoom);
    this.floor(c,id,(w/zoom)/2+Math.abs(pan)+100,(h-deck+2)/zoom,t);
    c.restore();
    if(!a.blackout&&!a.cue)this.weather(a,id,t,pan,zoom,floor,false);
    c.fillStyle=this.gradient(c,0,h*.29,'#19163252','#19163208','#19163200');
    c.fillRect(0,0,w,h*.29);
    const dim=c.createLinearGradient(0,0,w,0);
    dim.addColorStop(0,'#20172d2e');dim.addColorStop(.19,'#20172d00');
    dim.addColorStop(.81,'#20172d00');dim.addColorStop(1,'#20172d2e');
    c.fillStyle=dim;c.fillRect(0,0,w,h);
    c.restore();
  }

  landscape(c,id,t,pan) {
    if(id===0){
      this.glow(c,830,532,212,166,'#ffed9d48');
      const power=1+.07*Math.sin(1.6*t);
      for(const [x,y,r] of [[38,339,84],[106,379,52],[1565,386,48],[1630,306,91]])
        this.glow(c,x,y,r*power,r*1.27,'#ffad456d');
      this.flock(c,t,1490,290,'#6d404fab');
      return;
    }
    if(id===1){
      this.sail(c,t);
      this.flock(c,t,1620,330,'#305575bf');
      // A glassy highlight follows the distant lighthouse beacon.
      const pulse=Math.pow(Math.max(0,Math.cos(t*.82)),8);
      c.save();c.globalAlpha=pulse*.75;
      this.glow(c,230,462,26,19,'#fffabaee');
      c.restore();
    }else if(id===2){
      // The waterfall lives in plate coordinates. Only flecks of spray and
      // streaks of whitewater move, so the silhouette stays attached to rock.
      c.save();c.lineWidth=2;c.lineCap='round';
      for(let i=0;i<25;i++){
        const u=this.fract(t*(.37+.015*(i%6))+i*.383);
        const v=.08*u+.92*u*u;
        const x=366+20*(1-Math.pow(1-v,4))+11*Math.sin(i*77);
        const y=175+296*v;
        c.strokeStyle='rgba(250,255,244,'+(.47*Math.sin(u*Math.PI))+')';
        c.beginPath();c.moveTo(x,y);c.lineTo(x+1,y+6+22*v);c.stroke();
      }
      this.glow(c,387,478+6*Math.sin(t*1.3),100,64,'#e7ffe588');
      c.restore();
    }else{
      // The stock plate's upper crescent is outside the cropped skyline.
      // Keep one small moon in the visible sky across aspect ratios.
      this.glow(c,1110,293,121,116,'#ffefbe45');
      c.save();c.translate(1110,293);c.rotate(-.42);
      c.fillStyle='#fff4d2';c.fill(new Path2D('M-21 -15 A27 27 0 1 0 19 -20 A24 24 0 0 1 -21 -15Z'));
      c.restore();
      for(const [i,x] of [162,327,440,1494,1730].entries()){
        c.save();c.globalAlpha=.56+.14*Math.sin(t*1.2+i*2.3);
        this.glow(c,x,[359,432,464,451,411][i],87,38,'#ffbc5688');
        c.restore();
      }
    }
    if(id!==1)for(let i=0;i<6;i++){
      const x=i*379-pan*.21+Math.sin(t*.2+i)*120;
      this.glow(c,x,(id===2?622:524)+22*Math.sin(i*3+t*.35),355,48,id===2?'#d9fff665':'#cccfff49');
    }
    // Broken, drifting reflections. Keep the brightest glints at the edges.
    const sea=[0,574,689,534][id];
    for(let i=0;i<69;i++){
      const f=this.dust[i],u=this.fract(t*.29+f.v);
      const alpha=Math.sin(u*Math.PI);
      const len=(4+f.y*26)*alpha;
      const x=f.x*1881+Math.sin(t*.5+i)*14;
      const y=sea+f.y*(818-sea)+2*Math.sin(t+i);
      c.fillStyle=id===3?(x>530&&x<1350?'#d3edff3b':'#ffcc8786'):id===2?'#f4ffdd70':'#fffbe19c';
      c.fillRect(x-len*.5,y,len,.48+alpha*f.y*1.15);
    }
  }

  flock(c,t,x,y,color) {
    const flight=this.fract((t+4)/38);
    const lead=x+440-2470*flight;
    c.save();c.strokeStyle=color;c.lineWidth=2;c.lineCap='round';
    for(let i=0;i<4;i++){
      const px=lead+i*41,py=y+(i%2?-18:17)*i+16*Math.sin(i+t*.47);
      const flap=4*Math.sin(t*4.2+i*2.5)-2;
      c.beginPath();c.moveTo(px-10,py+flap);
      c.quadraticCurveTo(px-3,py+flap*.84-4,px,py+1);
      c.quadraticCurveTo(px+3,py+flap*.76-4,px+10,py+flap);
      c.stroke();
    }
    c.restore();
  }
  // The middle plane has a low, open profile. Larger landmarks are outside
  // the neutral starting area and come into view as the fighters approach a wall.
  railing(c,id,t,width) {
    const step=id===1?300:id===2?305:182;
    const half=Math.ceil(width/2/step)+1;
    for(let i=-half;i<=half;i++){
      c.save();c.translate((i+.5)*step,0);
      if(id===1){
        for(const [y,col,weight] of [[-50,'#49394a',6],[-52,'#cb9869',3],[-30,'#543e4b',3]]){
          c.strokeStyle=col;c.lineWidth=weight;
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(step/2,y+28+Math.sin(t*1.7+i)*2,step,y);c.stroke();
        }
        c.fillStyle='#3a3945';c.fillRect(-13,-71,26,72);
        c.fillStyle='#95604d';c.fillRect(-10,-68,19,67);
        c.fillStyle='#c08964';c.fillRect(-9,-68,5,67);
        c.fillStyle='#fac795';c.fillRect(-11,-72,22,4);
        for(let n=0;n<3;n++){
          c.fillStyle='#503742';c.fillRect(-14,-59+5*n,28,6);
          c.fillStyle='#e8ba85';c.fillRect(-13,-59+5*n,26,3);
        }
        if(Math.abs(i+.5)===2.5)this.buoy(c,t,i);
      }else if(id===2){
        // Mossy stepping stones and small grass clusters.
        for(let j=0;j<12;j++){
          const n=i*12+j,x=j*step/12,y=-4-6*Math.sin(n*13);
          c.fillStyle=n%2?'#42685e':'#355968';
          c.beginPath();c.ellipse(x,y,23,13,Math.sin(n)*.3,0,Math.PI*2);c.fill();
          c.fillStyle=n%2?'#a1b95f':'#769548';
          c.beginPath();c.ellipse(x-3,y-8,17,5,Math.sin(n)*.22,0,Math.PI*2);c.fill();
          if(j%4===0)for(let k=-2;k<=2;k++){
            const lean=k*8+Math.sin(t*1.1+n)*4;
            const tip=y-18-11*Math.cos(k*1.4+n);
            c.fillStyle=k%2?'#497e5a':'#709647';
            c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+k,tip+9,x+lean,tip);
            c.quadraticCurveTo(x+k+5,tip+10,x+4,y);c.fill();
          }
        }
        if(Math.abs(i+.5)===2.5)this.stoneLamp(c,t);
      }else{
        c.fillStyle='#302d47';c.fillRect(-3,-47,step+6,12);c.fillRect(-3,-18,step+6,6);
        c.fillStyle='#724353';c.fillRect(0,-44,step,5);
        c.fillStyle='#c6d9ff';c.fillRect(0,-51,step,5);
        c.fillStyle='#383047';c.fillRect(-11,-62,22,66);
        c.fillStyle='#793e48';c.fillRect(-7,-61,10,62);
        c.fillStyle='#b5c9ff';c.beginPath();c.ellipse(0,-62,15,5,0,0,Math.PI*2);c.fill();
        if(Math.abs(i+.5)===3.5)this.paperLamp(c,t,i);
      }
      c.restore();
    }
  }

  buoy(c,t,i) {
    c.translate(0,-43);c.rotate(i*.6+.05*Math.sin(t));
    c.beginPath();c.arc(0,0,31,0,Math.PI*2);
    c.lineWidth=17;c.strokeStyle='#542d3b';c.stroke();
    c.lineWidth=13;c.strokeStyle='#ec653d';c.stroke();
    for(let j=0;j<4;j++){
      c.beginPath();c.arc(0,0,31,-.24,.24);
      c.strokeStyle='#ffe6bc';c.stroke();
      c.rotate(Math.PI*.5);
    }
  }

  paperLamp(c,t,i) {
    c.scale(Math.sign(i),1);
    c.fillStyle='#221f39';c.fillRect(-7,-247,17,247);c.fillRect(-91,-247,127,12);
    c.fillStyle='#69384a';c.fillRect(-5,-234,6,215);c.fillRect(-91,-244,120,6);
    c.fillStyle='#a1665a';c.fillRect(-7,-228,2,205);
    c.fillStyle='#30213c';c.fill(new Path2D('M-43 -236 L-6 -197 L-6 -212 L-29 -236Z'));
    c.fillStyle='#855145';c.fillRect(-11,-29,24,6);c.fillRect(-11,-18,24,5);
    c.fillStyle='#b7c7ee';c.fillRect(-90,-253,124,6);
    c.fillStyle='#d9e6ff';c.fill(new Path2D('M-89 -252 Q-82 -261 -60 -258 Q-41 -268 -7 -258 Q26 -260 34 -252Z'));
    c.translate(-62,-237);c.rotate(.043*Math.sin(1.3*t+i));
    c.fillStyle='#432035';c.fillRect(-2,0,4,38);
    this.glow(c,0,73,98,110,'#ff804781');
    c.fillStyle=this.gradient(c,26,90,'#e35239','#ffad53','#ffdb82','#d34832');
    c.beginPath();c.roundRect(-28,30,56,84,25);c.fill();
    c.strokeStyle='#512033';c.lineWidth=3;c.stroke();
    c.fillStyle='#562536';c.fillRect(-15,26,30,9);c.fillRect(-15,109,30,9);
    c.fillStyle='#b73b416e';
    for(let j=0;j<8;j++)c.fillRect(-26,46+j*7,52,1.5);
    c.fillStyle='#7b3033';
    for(const [x,y,r] of [[0,78,9],[-12,69,4],[-4,63,4],[5,63,4],[12,69,4]]){
      c.beginPath();c.ellipse(x,y,r,r*.95,0,0,Math.PI*2);c.fill();
    }
    c.fillStyle='#b4303c';c.fillRect(-2,117,4,21);c.fillRect(-4,135,8,14);
  }

  stoneLamp(c,t) {
    const path=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))};
    c.translate(0,-6);
    path('M-38 0 L-27 -14 H-17 L-12 -72 H-29 L-35 -85 H35 L29 -72 H12 L17 -14 H27 L38 0Z','#334f50');
    path('M-26 -5 L-16 -15 L-10 -66 H2 V-16 L5 -5Z','#74917a');
    c.fillStyle='#344549';c.fillRect(-25,-134,50,52);
    c.fillStyle='#ffdf88';c.fillRect(-18,-127,13,37);c.fillRect(0,-127,17,37);
    path('M-49 -126 Q-15 -142 -9 -156 L0 -174 L9 -156 Q21 -139 49 -126Z','#3c605c');
    path('M-46 -132 Q-19 -143 -9 -156 Q-1 -164 9 -156 L37 -133 Q-3 -141 -46 -132Z','#86a84c');
    this.glow(c,0,-107,66+3*Math.sin(1.7*t),61,'#ffca5a82');
  }

  // Bake long, non-repeating material sections once. The cached strip scrolls
  // in world space and repeats only beyond the normal playable span.
  texture(id) {
    if(this.cache.has(id))return this.cache.get(id);
    const tile=document.createElement('canvas');
    tile.width=2560;tile.height=358;
    const c=tile.getContext('2d'),w=tile.width,h=tile.height;
    let seed=181+id;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    if(id===0){
      const img=this.art[0];
      for(const origin of [640,-640,1920]){
        c.save();c.translate(origin+(origin===640?0:1280),0);c.scale(origin===640?1:-1,1);
        c.drawImage(img,0,694,img.width,img.height-694,0,0,1280,220);
        c.drawImage(img,0,img.height-128,img.width,128,0,220,1280,138);
        c.restore();
      }
    }else{
      const colors=[null,['#fdcd93','#c98e62','#ac6954','#684657'],
        ['#a7bfaa','#7d9e95','#5e827c','#3b5c60'],['#8a7ca0','#665c83','#4a4568','#302d52']][id];
      c.fillStyle=this.gradient(c,0,h,...colors);c.fillRect(0,0,w,h);
      const stone=id===2;
      let j=0;
      for(let y=0;y<h;j++){
        const size=Math.floor((stone?26:14)*Math.pow(1.19,j));
        c.fillStyle='#251a3344';c.fillRect(0,y,w,3);
        c.fillStyle='#fff8d965';c.fillRect(0,y+3,w,1);
        for(let x=-500;x<w;){
          const unit=(stone?141:338)*(1+.08*j)*(.73+rand()*.62);
          const slope=size*.36*(x/w-.5);
          c.fillStyle=rand()>.5?'#18334413':'#fff1bd14';
          c.fillRect(x,y,unit,size);
          c.strokeStyle='#31223b70';c.lineWidth=2;
          c.beginPath();c.moveTo(x,y+1);c.lineTo(x+slope,y+size);c.stroke();
          if(!stone){
            for(let k=-1;k<2;k+=2){
              c.fillStyle='#3f2d4166';c.fillRect(x+8*k,y+size*.43,4,2.4);
              c.fillStyle='#ffe6b16d';c.fillRect(x+8*k,y+size*.43+2.4,4,1);
            }
          }
          x+=unit;
        }
        y+=size;
      }
      for(let i=0;i<4600;i++){
        const x=rand()*w,y=rand()*h;
        c.fillStyle=i%3===0?'#ffe9b328':'#291d3a17';
        c.fillRect(x,y,rand()**3*(stone?19:98)+2,.6+rand()*1.75);
      }
      // Scattered stones, dappled light or little banks of fresh snow at back.
      if(stone || id===3)for(let i=0;i<360;i++){
        const x=rand()*w,y=rand()**3*(stone?45:19);
        const radius=Math.pow(rand(),2)*25+2;
        c.fillStyle=stone?(i%2?'#8ca45696':'#b3bf679a'):(i%2?'#c5daffb4':'#96addaeb');
        c.beginPath();c.ellipse(x,y-1,radius,radius*.26,rand()*.14,0,Math.PI*2);c.fill();
      }
    }
    this.cache.set(id,tile);
    return tile;
  }

  floor(c,id,half,height,t) {
    const tile=this.texture(id);
    c.fillStyle=['#381e30','#65424a','#355153','#272040'][id];
    c.fillRect(-half,0,half*2,Math.max(height,0));
    for(let x=-tile.width/2-Math.ceil(Math.max(0,half-tile.width/2)/tile.width)*tile.width;x<half;x+=tile.width){
      const hh=Math.max(height,tile.height);
      c.drawImage(tile,0,0,tile.width,156,x,0,tile.width+.6,156);
      c.drawImage(tile,0,156,tile.width,tile.height-156,x,156,tile.width+.6,hh-156);
    }
    if(id===1){
      this.glow(c,0,13,563,117,'#ffe39451');
      for(let i=-5;i<5;i++){
        const x=(i+.5)*300;
        c.fillStyle='#54334734';
        c.beginPath();c.moveTo(x-12,0);c.lineTo(x+12,0);
        c.lineTo(x+6+x*.073,24);c.lineTo(x-11+x*.073,24);c.fill();
      }
    }
    if(id===2){
      for(let i=0;i<22;i++)this.glow(c,Math.sin(i*64)*1042+13*Math.sin(.7*t+i),27+i%5*27,76+i%3*62,11+i%4*7,'#edff9c2e');
    }
    if(id===3)for(const x of [-578,578])this.glow(c,x,15,180,123,'#ff984675');
    // Inlaid boundary marks, behind the paws and aligned with both hard stops.
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      c.translate(Duel.bounds.right-Duel.bounds.center,0);
      c.transform(1,0,.6,1,-30,0);
      c.fillStyle='#24193738';c.fillRect(-2,0,20,366);
      c.fillStyle=['#f7bd6d9c','#fff5bdad','#eeffe37d','#a9dafea1'][id];
      c.fillRect(0,0,3,366);c.fillRect(12,0,2,366);
      c.restore();
    }
    c.fillStyle=this.gradient(c,55,Math.max(95,height-55),'#18163600','#1c142856','#110e27b0');
    if(height>55)c.fillRect(-half,55,half*2,height-55);
  }


  // Paint a shallow-focus foreground in small cached patches. Each side has
  // its own depth offset. Even at maximum pan, patches stop below the paws.
  fringe(id) {
    const key='fringe'+id;
    if(this.cache.has(key))return this.cache.get(key);
    const art=document.createElement('canvas');
    art.width=332;art.height=155;
    const c=art.getContext('2d');
    let seed=577+id;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const stroke=(path,color,width)=>{
      c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(path));
    };
    c.lineCap='round';
    if(id===1){
      // A coil of mooring rope passes below the playable walkway.
      for(const [path,bold] of [['M-20 36 Q49 124 281 173',0],['M-20 46 Q82 104 244 204',1]]){
        stroke(path,'#271f36',24);
        stroke(path,bold?'#5b3d37':'#885946',16);
        c.setLineDash([4,11]);stroke(path,'#fbc57b82',16);c.setLineDash([]);
      }
      c.fillStyle='#27233c';c.fillRect(14,66,72,108);
      c.fillStyle='#413c4d';c.fillRect(39,62,22,99);
      c.beginPath();c.ellipse(50,58,51,16,0,0,Math.PI*2);c.fillStyle='#734942';c.fill();
      c.beginPath();c.ellipse(50,52,51,15,0,0,Math.PI*2);c.fillStyle='#d4915d';c.fill();
      c.beginPath();c.ellipse(50,52,41,11,0,0,Math.PI*2);c.fillStyle='#68413d';c.fill();
      for(let j=0;j<4;j++){
        const y=80+j*11;
        const path='M6 '+y+' Q53 '+(y+16)+' 93 '+(y+1);
        stroke(path,'#352336',15);stroke(path,'#a26345',10);
        c.setLineDash([3,7]);stroke(path,'#ffd59678',10);c.setLineDash([]);
      }
    }else if(id===2){
      for(const [x,y,r] of [[-12,126,-.69],[-16,151,-.22],[39,181,-.34]]){
        c.save();c.translate(x,y);c.rotate(r);
        stroke('M0 0 Q129 -11 248 35','#0d3234',6);
        for(let i=0;i<14;i++){
          c.save();c.translate(17*i,-4+.194*i*i);
          c.rotate(.17+rand()*.49-(i%2?1.2:0));c.scale(.65+rand()*.72,.64+rand()*.87);
          c.fillStyle=i%3?'#103839':'#27594a';
          c.fill(new Path2D('M0 1 Q46 -26 96 13 Q29 5 0 1Z'));
          c.restore();
        }
        c.restore();
      }
    }else{
      stroke('M-13 152 Q142 80 241 123 M69 142 Q174 71 188 58 M28 124 Q6 54 42 27',
        id===0?'#3e1b39':'#162044',14);
      for(let i=0;i<68;i++){
        const x=rand()**1.44*261,y=42+rand()*70+x*.26;
        c.save();c.translate(x,y);c.rotate(rand()*6.28);
        if(id===0){
          c.fillStyle=['#5d214b','#9f325e','#e0638b','#ffacac'][Math.floor(rand()*4)];
          const r=6+rand()*10;
          for(let j=0;j<5;j++){
            c.rotate(1.257);c.beginPath();c.ellipse(r*.71,0,r,r*.66,0,0,Math.PI*2);c.fill();
          }
          c.fillStyle='#ffc491';c.beginPath();c.arc(0,0,r*.23,0,Math.PI*2);c.fill();
        }else{
          for(let j=0;j<8;j++){
            c.rotate(.65);
            stroke('M0 0 L'+(10+rand()*31)+' 0',j%2?'#101936':'#202b51',5);
          }
          if(i%3===0){
            c.fillStyle='#829edc';c.rotate(-Math.atan2(c.getTransform().b,c.getTransform().a));
            c.beginPath();c.ellipse(0,0,24,10,0,0,Math.PI*2);c.fill();
          }
        }
        c.restore();
      }
    }
    const soft=document.createElement('canvas');
    soft.width=art.width;soft.height=art.height;
    const out=soft.getContext('2d');
    out.filter='blur(3.5px)';out.drawImage(art,0,0);
    this.cache.set(key,soft);
    return soft;
  }

  sail(c,t) {
    const u=this.fract((t+25)/84);
    const x=1980-u*2070;
    c.save();
    c.translate(x,604+1.6*Math.sin(t*1.6));
    c.rotate(.034*Math.sin(t*1.33));
    c.globalAlpha*=.78;
    c.fillStyle='#42677c';c.fillRect(-3,-46,1.4,46);
    c.fill(new Path2D('M-29 -6 L29 -6 L20 1 L-21 1Z'));
    c.fillStyle='#fff4d9';
    c.fill(new Path2D('M-5 -44 Q-13 -22 -24 -10 L-5 -10Z M1 -38 L22 -10 L0 -10Z'));
    c.fillStyle='#e7825b';c.fillRect(0,-16,15,3);
    c.fillStyle='#ebf9ffbf';c.fillRect(-17,0,60,1.8);
    c.fillRect(18,3,49,1.6);
    for(let i=0;i<6;i++)c.fillRect(-11+Math.sin(t*2+i)*6,6+i*3,25-i*3,1.5);
    c.restore();
  }

  foreground(a,center,zoom,floor) {
    if(!a.touch){
      const c=a.ctx,fringe=this.fringe(a.venue);
      const pan=center-Duel.bounds.center;
      const t=this.reduced?.matches?0:a.clock;
      const depth=Math.min(1,(a.height-floor-30)/130);
      for(const sign of [-1,1]){
        c.save();
        c.translate(sign<0?0:a.width,a.height);
        c.scale(-sign,1);
        const size=(sign===1?.85:.67)*depth;
        c.scale(size,size);
        c.globalAlpha*=.8;
        const slide=sign*pan*.58+(zoom-1)*130;
        c.drawImage(fringe,Math.min(-8,(a.venue===1?-27:-98)+slide),-135+4*Math.sin(t*1.38+sign));
        c.restore();
      }
    }
    this.weather(a,a.venue,this.reduced?.matches?0:a.clock,center-Duel.bounds.center,zoom,floor,true);
  }

  weather(a,id,t,pan,zoom,floor,front) {
    if(this.reduced?.matches||id===1)return;
    const {ctx:c,width:w,height:h}=a;
    const snow=id===3,leaves=id===2;
    const count=snow?74:leaves?27:38;
    c.save();
    for(let i=0;i<count;i++){
      const p=this.dust[i];
      if(p.near!==front)continue;
      const z=front?1.17:.19+.27*p.v;
      const speed=(snow?17:13)+p.v*27;
      const sway=Math.sin(t*1.16+p.phase);
      let x=this.fract(p.x+(t*speed*(snow?.32:1.07)+sway*34-pan*z)/(w+80))*(w+80)-40;
      let y=this.fract(p.y+(speed*t+9*Math.sin(t+p.phase))/(h+60))*(h+60)-30;
      for(const gust of a.gusts) {
        const dx=x-w/2-(gust.x-Duel.bounds.center-pan)*zoom;
        const power=Duel.ease(1-Math.hypot(dx,y-floor+64)/240)*Math.sin(gust.age*Math.PI/39);
        x+=(gust.dir||Math.sign(dx))*power*88;
        y-=power*(78+23*Math.sin(gust.age*.26+p.phase));
      }
      const outer=Duel.ease((Math.abs(x/w-.5)-.25)/.23);
      const above=1-Duel.ease((y-84)/125);
      const strength=front?Math.max(outer,above*.6):.44+.55*outer;
      if(strength<.01)continue;
      c.save();
      c.globalAlpha*=strength*(front?.63:.82);
      c.translate(x,y);
      c.rotate(t*(leaves?1.16:1.52)+p.phase);
      const size=(front?5.4:1.8+2*p.v)*(snow?.63:1);
      c.fillStyle=snow?'#eefbff':leaves?(i%2?'#5d9149':'#bdc951'):'#ffc9df';
      if(snow){
        c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fill();
      }else{
        c.scale(size,size*(.62+.36*sway));
        c.beginPath();
        if(leaves){
          c.moveTo(-2.3,0);c.quadraticCurveTo(-.34,-1.64,2.31,-.7);c.quadraticCurveTo(.42,.75,-2.3,0);
        }else{
          c.moveTo(-1.3,0);c.quadraticCurveTo(.1,-1.3,1.3,-.37);
          c.lineTo(.83,0);c.lineTo(1.2,.16);c.quadraticCurveTo(.4,1.2,-1.3,0);
        }
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }
}
