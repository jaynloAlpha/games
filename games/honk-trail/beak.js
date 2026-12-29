// Contact is separate from a call. A nip never rings a nearby bell, solves
// a sound puzzle or confiscates an NPC's cargo.
(function(T){
  'use strict';
  const W=T.wild,{dist,wet,pos}=T;
  T.beak=function(g,life,trip,map,npcs,items,sites,act,emit,send,clock){
    const wet=(x,z)=>map.wet(x,z);
    const {angle}=T,{fauna,towns,road}=trip;
    const cat=life.animals.find(a=>a.key==='Cat'),shoal=life.animals.filter(a=>a.key==='Minnow');
    const field=[],cargo=Object.values(items),stations=Object.values(sites);
    const fixed=new Map();
    for(const p of map.decor){
      if(p.model==='Verge'||p.model==='Garden')continue;
      const k=W.code(W.ix(p.x),W.iz(p.z));
      if(!fixed.has(k))fixed.set(k,[]);
      fixed.get(k).push(p);
    }
    // Stable species and length per pool, including after the cell is streamed out.
    function size(a,species,u){
      const cm=[12,24,42,51][species]+Math.floor(u*[10,19,29,34][species]);
      return Object.assign(a,{species,cm,scaleFish:.65+cm*.012});
    }
    shoal.forEach((a,i)=>size(a,i%3,[.28,.55,.35][i%3]));
    let ready=0,lastX=Infinity,lastZ=Infinity;
    // Only allocate swimmers within sight. The same positions drive the
    // water shader, the catch test and the mouth attachment.
    function pools(t){
      const p=W.ways[23],stocked=life.legacy?.coast&&dist(g,p)<20;
      // Spawn the rescued fish in the actual catchable pool. Keep existing
      // fish and their release timers intact while moving between the banks.
      if(stocked&&!field.some(a=>a.rescued)){
        while(field.length>2)field.pop();
        for(const d of [-1,1]){
          const b=pos(p.x+5.6*d,p.z-6.32);
          field.unshift(size({...b,base:b,phase:1+d,yaw:0,stride:0,i:'moon'+d,key:'Minnow',rescued:true},d>0?3:2,.76));
        }
      }
      const ferry=life.journeys?.points.keel;
      if(ferry&&life.journeys.done(2)&&dist(g,ferry)<17&&!field.some(a=>a.ferry)){
        while(field.length>2)field.pop();
        for(const d of [-1,1]){
          const b=pos(ferry.x+d*.93,ferry.z-1.84);
          const fish=size({...b,base:b,phase:1+d,yaw:0,stride:0,i:'ferry'+d,key:'Minnow',ferry:true},d>0?2:1,.71);
          if(d>0)fish.variant=5;
          field.unshift(fish);
        }
      }
      if(Math.abs(lastX-g.x)+Math.abs(lastZ-g.z)<6)return;
      lastX=g.x;lastZ=g.z;
      for(let i=field.length-1;i>=0;i--)if(dist(g,field[i])>21)field.splice(i,1);
      if(W.edge(g.x,g.z)<-15)return;
      const x=Math.floor(g.x/6),z=Math.floor(g.z/6);
      for(let r=0;r<=2&&field.length<4;r++){
        for(let i=x-r;i<=x+r&&field.length<4;i++)for(let j=z-r;j<=z+r&&field.length<4;j++){
          if(Math.max(Math.abs(i-x),Math.abs(j-z))!==r)continue;
          const rand=W.random(i,j,821),a=i*6+1+rand()*4,b=j*6+1+rand()*4;
          if(W.edge(a,b)<3||!W.inside(a,b)||W.onArch(a,b)||T.land(a,b)>-.52||field.some(q=>q.i===i&&q.j===j))continue;
          const pass=W.passAt(a,b);
          if(pass?.i===6&&pass.j===0&&Math.hypot(a-pass.x-1,b-pass.z+8)<7)continue;
          const q={i,j,x:a,z:b,base:pos(a,b),phase:rand()*6.28,yaw:rand()*6.28,stride:0,key:'Minnow'};
          const roll=rand();
          field.push(size(q,roll<.09?3:roll<.32?2:roll<.66?1:0,rand()));
          const hue=rand();
          if(hue<.118)q.variant=hue<.055?5:6;
        }
      }
    }
    function tick(dt){
      const t=clock();pools(t);
      for(const a of field){
        a.dry=!wet(a.x,a.z);
        if(a.dry||a.caught||a.hiddenUntil>t)continue;
        const fast=a.species===3,r=t*(fast?1.46:.94)+a.phase;
        const shy=(trip.flight||a.cm>=46)&&!life.dive&&!g.quiet&&dist(g,a)<(fast?2.5:1.96);
        const dx=shy?(a.x-g.x)*2.3:0,dz=shy?(a.z-g.z)*2.3:0;
        life.swim(a,a.base.x+1.43*Math.sin(r)+dx,a.base.z+.97*Math.cos(r*.69)+dz,shy?3.7:fast?2.48:1.68,dt);
      }
      // Roast from the edge of a hearth, without stepping into the flame.
      const fish=g.minnow;
      if(fish&&!fish.cooked&&!trip.flight&&!life.ride){
        const fire=road.hearths.find(p=>!p.doused&&!p.vent&&dist(g,p)<1.9);
        if(fire&&g.speed<.35&&!wet(g.x,g.z)){
          g.yaw=T.turn(g.yaw,T.angle(g,fire),1-Math.exp(-dt*6));
          fish.warm=(fish.warm||0)+dt;
          if(fish.warm>=1.45){
            fish.cooked=true;fish.until=t+25;
            send('sound','hiss');send('burst',g,'flour',6);
            send('field','鱼烤好了，可以吃掉或分给猫',2.25);
          }
        }else fish.warm=0;
      }
      if(g.minnow&&(trip.flight||life.ride||t>g.minnow.until))release(false);
    }
    function feeding(){
      // Leave the fish in the bowl even if the cat is already waiting beside it.
      return dist(g,sites.bowl)<1.68?sites.bowl:dist(g,cat)<1.65?cat:null;
    }
    function release(offer){
      const a=g.minnow,meal=offer&&feeding();
      if(a.cooked&&!meal){eat();return;}
      a.caught=false;g.minnow=null;g.peck=.38;
      a.cooked=false;a.warm=0;
      const sameWater=wet(g.x,g.z)&&!trip.flight&&!life.ride&&
        ('i' in a?W.edge(g.x,g.z)>3:W.edge(g.x,g.z)<=0);
      if(meal){
        life.feedCat(meal);send('sound','meow');send('burst',meal,'pink',8);
        a.hiddenUntil=clock()+15;
      }else if(sameWater){
        Object.assign(a,pos(g.x,g.z),{yaw:g.yaw,vx:Math.sin(g.yaw)*2,vz:Math.cos(g.yaw)*2});
        send('sound','splash');send('burst',g,'blue',9);
      }else{
        // Out of water a wriggling fish slips free and returns to its pool.
        send('sound','bubble');send('burst',g,'blue',6);
      }
      if(!sameWater||meal)Object.assign(a,a.base,{vx:0,vz:0});
      else if(dist(a,a.base)>4)a.base=pos(a.x,a.z);
      a.safe=clock()+1.1;
    }
    // Rank contacts in the forward half circle, but allow close side bites
    // for touch players. A target behind a wall cannot be bitten.
    function eat(){
      const a=g.minnow,t=clock();
      if(!a||t<ready)return false;
      const cooked=a.cooked;
      g.minnow=null;a.caught=a.cooked=false;a.warm=0;a.hiddenUntil=t+24;
      Object.assign(a,a.base,{vx:0,vz:0});
      g.swallow=t+.87;g.full=t+(cooked?36:16);g.peck=.38;ready=t+.84;
      life.eco.event('eat',g);send('sound','gulp');send('burst',g,'blue',6);
      send('field',cooked?'暖乎乎的烤鱼 · 畅游更久':'饱餐一顿 · 游得更快了',1.65);send('save');return true;
    }
    function target(){
      if(trip.roof.y!==null||trip.cave.active)return;
      if(life.frolic?.busy()||g.holding||life.ride||life.journeys?.voyage||trip.flight||trip.explore.busy())return;
      if(g.minnow)return {p:feeding()||g,type:'release',word:feeding()?'喂猫':g.minnow.cooked?'吃烤鱼':wet(g.x,g.z)?'放生':'送回'};
      const dx=Math.sin(g.yaw),dz=Math.cos(g.yaw),t=clock(),water=wet(g.x,g.z);
      let best=Infinity,hit;
      function offer(p,type,word,r=1.42,extra=0){
        const x=p.x-g.x,z=p.z-g.z;
        if(Math.abs(x)>r||Math.abs(z)>r)return;
        const d=Math.sqrt(x*x+z*z),ahead=x*dx+z*dz;
        if(d>r||ahead<-.23&&d>.79&&type!=='fish')return;
        const score=d-.27*ahead+extra;
        if(score>=best||!Number.isFinite(score))return;
        if(!['plant','tree','hard','site'].includes(type)&&!map.sight(g,p))return;
        hit={p,type,word};best=score;
      }
      function fish(a){
        if(!a.dry&&!a.caught&&!(a.safe>t||a.hiddenUntil>t))offer(a,'fish','抓鱼',life.dive?2.12:g.quiet?1.66:a.cm>=46?.99:1.58,life.dive?-1.6:-.14);
      }
      if(water){
        for(const a of shoal)fish(a);
        for(const a of field)fish(a);
      }
      for(const n of npcs)if(!(n.safe>t))offer(n,'person','咬裤脚');
      for(const list of [towns.view?.people,towns.street?.neighbours]){
        if(list)for(const n of list)if(!(n.safe>t))offer(n,'local','咬裤脚');
      }
      for(const list of [life.animals,towns.view?.animals,towns.street?.fauna]){
        if(list)for(const a of list)if(a.key!=='Minnow'&&!(a.safe>t||a.altitude>1.27))offer(a,'pet','逗一逗',1.62,.15);
      }
      for(const a of towns.traces.values())if(a.altitude<1.27&&!(a.safe>t))offer(a,'pet','逗一逗',1.62,.15);
      const visitor=towns.view?.visitor;
      if(visitor&&visitor.altitude<1.27&&!(visitor.safe>t))offer(visitor,'pet','逗一逗',1.62,.15);
      if(towns.friend&&!(towns.friend.safe>t))offer(towns.friend,'pet','嬉戏',1.85,.44);
      for(const a of fauna.plaza)if(!a.flee)offer(a,'plaza','逗鸟');
      for(const a of fauna.active.values())if(a.visibility>.4&&!a.escape&&a.y<1.58)offer(a,'wild','轻啄');
      for(const o of cargo)if(['home','ground','placed'].includes(o.state)&&!life.inOven(o)&&o.target!=='pump')
        offer(o,'item',o.loud?'敲一敲':'叼起',1.39,.31);
      for(const p of stations)if((p.verb&&!(p.id==='glint'&&life.foundWatch))||['gate','pump','tree','clock','flock'].includes(p.id))
        offer(p,'site',p.verb==='push'?'拱动':p.id==='clock'?'敲钟':p.id==='flock'?'赶羊':'碰一碰',Math.min(1.94,p.range),.53);
      for(const p of life.eco.beds){
        if(Math.abs(g.x-p.x)>1.49||Math.abs(g.z-p.z)>1.49)continue;
        offer(p,'bed',p.fruit>.74?'收籽':g.seeds?'播种':road.drip?'浇花':p.damage>.23?'扶苗':'拨花',1.49,.24);
      }
      if(hit)return hit;
      if(Math.abs(road.cover)>.39)return {p:g,type:'grass',word:'拨草'};
      function decor(list){
        if(!list)return;
        for(const p of list){
          if(Math.abs(p.x-g.x)>1.6||Math.abs(p.z-g.z)>1.6)continue;
          if(/^Tree/.test(p.model))offer(p,'tree','啄树',1.5);
          else if(/Hedge|Posy|Plant|Flower|Bush/.test(p.model))offer(p,'plant','拨弄',1.32);
          else offer(p,'hard','敲一敲',1.31,.31);
        }
      }
      const i=W.ix(g.x),j=W.iz(g.z);
      decor(fixed.get(W.code(i,j)));decor(W.cell(i,j).props);decor(towns.street?.b.props);
      if(!hit&&W.ix(g.x+dx*1.54)!==i)decor(fixed.get(W.code(W.ix(g.x+dx*1.54),j)));
      if(!hit&&W.iz(g.z+dz*1.54)!==j)decor(fixed.get(W.code(i,W.iz(g.z+dz*1.54))));
      if(!hit&&map.blocked(g.x+dx*1.04,g.z+dz*1.04))offer(pos(g.x+dx*.89,g.z+dz*.89),'hard','敲一敲');
      return hit;
    }
    function snap(){
      const t=clock(),hit=target();
      if(t<ready||!hit)return false;
      const {p,type}=hit;
      ready=t+.43;if(type!=='tree')life.eco.event(type,p);
      if(p!==g)g.yaw=angle(g,p);
      g.peck=.38;g.snooze=0;
      switch(type){
        case 'release':release(true);break;
        case 'fish':
          p.caught=true;p.cooked=false;p.warm=0;p.until=t+25;g.minnow=p;life.dive=0;
          send('burst',p,'blue',p.cm>=46?16:8);send('landed',p);break;
        case 'person':case 'local':
          p.yaw=angle(p,g);p.safe=t+2.16;p.react=1.54;p.nipped=t+.48;
          if(type==='person'){
            p.flinch=.54;p.unfazedUntil=t+3;p.think=0;
          }
          emit(g,5.2);send('sound','nip');send('burst',p,'flour',5);break;
        case 'plaza':case 'wild':case 'pet':
          p.nipped=t+.46;p.safe=t+1.22;
          if(type==='plaza')p.flee=.01;
          else if(type==='wild'){p.cool=5;p.away=angle(g,p);p.escape=.001;p.reply=0;}
          else{
            p.fright=1.53;p.plan=0;p.startle=t+1.46;
            if(p===towns.friend)p.playUntil=trip.age+.46;
            p.fleeTo=pos(p.x+2.2*Math.sin(g.yaw),p.z+2.2*Math.cos(g.yaw));
          }
          if(p.species||type!=='pet')send('voice',p.species||p.id,1);
          send('sound',({Sheep:'baa',Cat:'meow',Dog:'bark',Hen:'cluck',Duck:'paddle',Bird:'wings'})[p.key]||'rustle');
          send('burst',p,'leaf',4);break;
        case 'item':case 'site':
          if(type==='item'&&p.loud){send('sound','clatter');emit(g,5.8);}
          else act(p);
          break;
        case 'bed':break; // event() already applied the garden action
        case 'tree':road.tap(p);emit(g,3);break;
        case 'grass':case 'plant':
          road.wave=.91;road.center=pos(g.x,g.z);
          send('sound','rustle');send('burst',p,'leaf',9);emit(g,2.2);break;
        case 'hard':send('sound','knock');emit(g,4.8);send('burst',p,'flour',4);break;
      }
      return true;
    }
    // A catch is a live swimmer. Preserve its identity, not a second item
    // in the inventory. Relative timers also survive a day change.
    function save(){
      const a=g.minnow;if(!a)return null;
      const index=shoal.indexOf(a);
      const fish={index,cm:a.cm,species:a.species,variant:a.variant,cooked:!!a.cooked,
        left:Math.max(.05,a.until-clock()),warm:a.warm||0,cool:Math.max(0,ready-clock())};
      if(index<0)Object.assign(fish,{i:a.i,j:a.j,x:a.base.x,z:a.base.z,phase:a.phase});
      return fish;
    }
    function restore(q){
      if(!q||g.holding||trip.cave.active||life.rooms.active||life.ride||trip.flight||
        !Number.isInteger(q.species)||q.species<0||q.species>3||!Number.isInteger(q.cm)||q.cm<1||q.cm>99||
        !Number.isFinite(q.left)||q.left<=0||q.left>25.01||!Number.isInteger(q.index))return;
      let a=shoal[q.index];
      if(q.index===-1){
        const rescued=/^moon-?1$/.test(q.i),ferry=/^ferry-?1$/.test(q.i);
        if(!Number.isFinite(q.x+q.z+q.phase)||!W.inside(q.x,q.z)||
           !(rescued||ferry||Number.isInteger(q.i)&&Number.isInteger(q.j)))return;
        pools(clock());
        a=field.find(b=>b.i===q.i&&b.j===q.j);
        // The goose may already be several cells away from this pool.
        if(!a){
          a={key:'Minnow',i:q.i,j:q.j,base:pos(q.x,q.z),x:q.x,z:q.z,yaw:0,stride:0,phase:q.phase,
            rescued,ferry,cm:q.cm,species:q.species,scaleFish:.65+q.cm*.012};
          if(field.length<4&&dist(g,a)<21)field.push(a);
        }
      }
      if(!a||a.species!==q.species||a.cm!==q.cm)return;
      if(q.variant===5||q.variant===6)a.variant=q.variant;
      a.until=clock()+q.left;a.warm=Number.isFinite(q.warm)?T.clamp(q.warm,0,1.45):0;
      a.cooked=q.cooked===true;a.caught=true;g.minnow=a;
      ready=clock()+(Number.isFinite(q.cool)?T.clamp(q.cool,0,.84):0);
    }
    return {eat,snap,target,tick,field,release,save,restore};
  };
})(globalThis.Trail);
