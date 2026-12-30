// Authored clearings. Coordinates here are also the anchors for the props in
// road-view. Walking onto a site never counts as solving it.
(function(T){
  'use strict';
  const W=T.wild,{dist,clamp}=T,{min,max,cos,sin,PI,hypot,abs}=Math;
  const hints=[
    '贴近花，左翼右翼各沾一种颜色，再向中间的花苞扇风。嘎一声抖掉花粉。',
    '站在信的上风一侧扇风，信会滑到挡桩。送到中央信箱，啄信可重来。',
    '游过水池、潜水或等雨淋湿双翅，靠近鸢尾甩水。站在中间能浇到两边。',
    '红领羊怕嘎叫，戴耳罩的只跟轻步走。让它们各守一块草垫。',
    '别让水沟浇熄火星。借中间的火盆，把火传到冰灯。',
    '叫醒铜钟，别吵醒两只猫头鹰。松木挡声，绒帽也能消音。',
    '冲撞雪松，沿雪地滚大雪球，再推到围巾旁。啄雪球可以重来。',
    '啄星点会翻转两侧邻星，嘎叫连自己也翻转。让五颗星全亮。',
    '风从鹅身边向外吹。两架风轮都要向金色风旗那边转。',
    '石头重两格，南瓜和鹅各重一格。让两边都压到金线。',
    '听两只鸟唱完，去没唱的那只身边嘎叫，补上空声。啄铃重听。',
    '远处叫小鸭跟来。穿过狐狸身边要轻步，沿外侧绕行也行。'
  ];
  const clues=[
    '中间的花苞缺两种颜色','信封会一直滑到碰上木桩','鸢尾缺水，看看翅尖的水滴','一只羊戴着耳罩',
    '水会浇熄尾尖的火星','让钟听到，别吵醒猫头鹰','冲刺撞雪树，雪球越滚越大','啄星和嘎叫，影响的范围不同',
    '让两架风轮顺着旗尖转','鹅站上去也有重量','替没唱的鸟补一声','别让狐狸听见'
  ];
  function create(p,done){
    const k=p.riddle,parts=[],s={p,k,parts,done,age:0,bits:0,carry:null,progress:0,cue:0,wait:0};
    function add(type,x,z,word='',range=1.35){
      const q={x:p.x+x,z:p.z+z,type,word,range,h:.73,road:true,id:p.id+'-'+parts.length,
        home:{x:p.x+x,z:p.z+z},pulse:0,on:done};
      parts.push(q);return q;
    }
    switch(k){
      case 0:
        add('poppy',-2.43,-.58);add('lily',2.43,-.58);add('bud',0,-2.38);s.dust=[null,null];break;
      case 1:
        add('letter',done?0:-2.56,done?0:2.56,'重放',1.18);
        add('post',0,0);s.blocks=[[0,2],[1,-1],[-1,-2],[-2,0]];
        for(const [x,z] of s.blocks)add('peg',1.28*x,1.28*z);
        break;
      case 2:
        add('iris',-2.04,.68);add('iris',2.04,.68);add('spring',0,-2.77);break;
      case 3:
        add('pen',0,-2.13);
        for(const sign of [-1,1])add('sheep',sign*(done?1.36:2.42),done?-2.13:1.45);
        for(const sign of [-1,1])add('grass',sign*1.36,-2.13);
        break;
      case 4:
        add('hearth',-3.51,.79).on=true;add('ember',0,-2.21);add('ice',3.51,.79);
        break;
      case 5:
        add('bell',0,-2.27);add('owl',-3.1,-1.4);add('owl',3.1,-1.4);
        add('stump',-1.55,-.2);add('stump',1.55,-.2);add('hat',-2.7,2.21,'叼帽');
        break;
      case 6:
        add('pine',-2.55,-1.22);add('snow',-1.36,.09,'重放');add('scarf',2.63,.96);
        s.radius=.23;break;
      case 7:
        s.bits=done?31:5;
        for(let j=0;j<5;j++){
          const a=2*PI*j/5;
          add('star',2.5*sin(a),-2.5*cos(a),'拨星').on=!!(s.bits&(1<<j));
        }
        break;
      case 8:
        add('mill',-2.35,-.34).dir=done?1:0;
        add('mill',2.35,-.34).dir=done?1:0;break;
      case 9:
        add('plate',-2.14,-.95,'放下');add('plate',2.14,-.95,'放下');
        add('weight',done?-2.14:-1.23,done?-.95:1.62,'叼石');
        add('gourd',done?2.14:1.23,done?-.95:1.62,'叼瓜');break;
      case 10:
        add('robin',-2.68,.16);add('finch',0,-2.22);add('bluebird',2.68,.16);
        add('repeat',0,2.13,'重听');s.notes=[1,0,2,0];s.beat=-1;break;
      case 11:
        add('duck',done?3.56:-3.53,1.27);add('fox',0,.35);add('nest',3.56,1.27);
        break;
    }
    return s;
  }
  function travel(q,to,v,dt){
    const d=dist(q,to);if(d<.025)return;
    const f=min(1,v*dt/d);
    q.yaw=T.turn(q.yaw||0,T.angle(q,to),1-Math.exp(-dt*10));
    q.x+=(to.x-q.x)*f;q.z+=(to.z-q.z)*f;
    q.stride=(q.stride||0)+d*f*4;
  }
  function shield(g,owl,log){
    const dx=g.x-owl.x,dz=g.z-owl.z,rx=log.x-owl.x,rz=log.z-owl.z;
    const t=clamp((rx*dx+rz*dz)/(dx*dx+dz*dz||1),0,1);
    return hypot(rx-t*dx,rz-t*dz)<.425;
  }
  T.roads=function(g,l,e,send,reward,oven){
    const states=new Map(),r={current:null,heat:0,snow:0,impact:0,lock:0,tree:null};
    // One reservoir for rain, swimming, gardening, the trial and fire.
    Object.defineProperty(r,'drip',{get:()=>l.body?.water>=.17?l.body.water:0});
    const kiln=W.riddles[4];
    const hearths=[{x:oven.x,z:oven.z+.707},{x:kiln.x-3.5,z:kiln.z-1.38}];
    for(const q of W.towns[4].buildings)if(q.model==='Workshop'){
      hearths.push({x:q.x+(-.87*q.c+2.77*q.s)*q.size,z:q.z+(.87*q.s+2.77*q.c)*q.size});
    }
    const fireStop=W.ways[14];
    r.campfire={x:fireStop.x+3,z:fireStop.z-4.06};hearths.push(r.campfire);
    const sound=k=>send('sound',k);
    function spark(q,color='gold',n=9,h=.78){send('burst',{x:q.x,z:q.z,h},color,n);}
    function flash(q,c='gold',tone='knock'){q.pulse=.62;spark(q,c);sound(tone);}
    function sing(s,j){
      const q=s.parts[j];q.pulse=.62;spark(q,'gold');
      send('voice',T.wildlife.chorus[j],1.32);
    }
    function state(p){
      if(!states.has(p))states.set(p,create(p,e.lit.has(p.id)));
      return states.get(p);
    }
    function splash(radius){
      const p=W.riddles[2];
      if(dist(g,p)>6.4)return;
      const s=state(p);if(s.done)return;
      const [a,b]=s.parts;
      for(const q of [a,b])if(dist(g,q)<radius){q.on=true;flash(q,'blue');}
      if(a.on&&b.on)done(s);
    }
    function done(s){
      if(s.done)return;
      s.done=true;s.carry=null;
      for(const q of s.parts)q.on=true;
      reward(s.p,s.k);
    }
    function hint(s){send('field',hints[s.k],3.9);}
    function cool(){
      if(r.heat){r.heat=0;spark(g,'flour');sound('splash');}
    }
    function ignite(){
      if(r.lock||r.heat)return;
      if(r.snow||r.drip){l.body.water=r.snow?.68:max(0,l.body.water-.46);r.snow=0;r.lock=.85;spark(g,'blue');sound('splash');return;}
      r.heat=5.6;r.lock=.82;r.impact=.56;l.flap=max(.48,l.flap);
      spark(g,'gold',13);sound('wings');
    }
    function strike(q,s){
      l.eco?.event('tree',q);
      r.tree=r.bump=q;r.impact=.56;r.lock=1.04;
      const snow=s||W.climate(q.x,q.z,6)>=.375||W.inTown(q.x,q.z)?.i===6;
      if(snow){
        cool();r.snow=5.7;spark(q,'flour',22,2.39);sound('drop');l.frolic?.snowfall(q);
        if(s&&!s.progress){s.progress=1;flash(s.parts[1],'flour','pick');}
      }else{
        spark(q,'leaf',13,2.14);sound('clatter');
        if(q.model==='Tree1Root'){e.wind=max(e.wind,6);spark(q,'gold',5,1.6);}
        l.frolic?.branch(q);
      }
    }
    function stir(dt){
      r.scatter=max(0,(r.scatter||0)-dt);
      r.wave=max(0,(r.wave||0)-dt);
      const patch=e.flight&&!e.air.skim||l.ride?0:W.cover(g.x,g.z);
      r.cover=patch;
      if(abs(patch)<.35)return;
      const force=!!(g.honk>.39||l.flap>.38||g.rush&&g.speed>4.3);
      if(!force||r.wave)return;
      r.wave=.91;r.center=T.pos(g.x,g.z);l.eco?.event('grass',g);
      spark(g,patch<0?'flour':'leaf',12,1.04);
      if(r.scatter||abs(patch)<.63)return;
      r.scatter=2.57;r.roost={x:g.x,z:g.z,y:T.floor(g.x,g.z),yaw:g.yaw};
      sound('chirp');
    }
    function contacts(dt,s){
      const melting=r.snow>0&&!e.flight&&W.climate(g.x,g.z,6)<.45;
      for(const k of ['impact','lock','heat','snow'])r[k]=max(0,r[k]-dt);
      if(melting)l.body.water=min(1,l.body.water+dt*.21);
      for(const p of hearths)if(p.doused>0)p.doused=max(0,p.doused-dt);
      if(e.flight||l.ride)return;
      if(l.nature.wet(g.x,g.z)&&e.roof.y===null){cool();r.snow=0;}
      if(r.heat&&l.rain>.25)r.heat=max(0,r.heat-1.3*dt);
      // The furnace and the running water work even after the lamp is lit.
      if(abs(g.x-kiln.x)<.64&&g.z>kiln.z-1.21&&g.z<kiln.z+3.88)cool();
      const fire=hearths.find(q=>!q.doused&&dist(g,q)<.83);
      if(!fire)r.leftFire=true;
      if(fire&&r.leftFire!==false&&!r.lock){ignite();r.leftFire=false;}
      // Require a new run-up. Holding the stick against the same trunk
      // cannot keep shaking it at the end of every cooldown.
      if(r.bump&&dist(r.bump,g)>1.31)r.bump=null;
      if(r.lock||r.bump||!g.rush||g.quiet)return;
      const town=W.inTown(g.x,g.z,2),trees=town?town.props:W.cell(W.ix(g.x),W.iz(g.z)).trees;
      function hit(q){
        const d=dist(q,g);
        return d<.52+.27*(q.size||1)&&cos(T.angle(g,q)-g.yaw)>.39;
      }
      if(s?.k===6&&hit(s.parts[0])){strike(s.parts[0],s);return;}
      for(const q of trees)if(q.model.startsWith('Tree')&&hit(q)){strike(q);return;}
    }
    function nearest(s,n=s.parts.length){
      let best=-1,d=1.62;
      for(let j=0;j<n;j++){
        const m=dist(g,s.parts[j]);if(m<d){best=j;d=m;}
      }
      return best;
    }
    function restart(s){
      // Keep the anchors stable for picking and the cached Three meshes.
      const fresh=create(s.p,false),parts=s.parts;
      const replace=(target,src)=>{
        for(const key of Object.keys(target))delete target[key];
        Object.assign(target,src);
      };
      parts.forEach((q,i)=>replace(q,fresh.parts[i]));
      replace(s,{...fresh,parts});
    }
    function replay(p){
      if(e.lit.has(p.id))restart(state(p));
      e.aim(p);
    }
    function use(q){
      const s=r.current;
      if(!s||s.done||!s.parts.includes(q))return;
      const [a,b,c,d]=s.parts;
      g.peck=.38;
      if(s.k===9||s.k===5){
        if(s.carry){
          if(s.k===5&&q!==b&&q!==c||s.k===9&&q!==a&&q!==b)return hint(s);
          Object.assign(s.carry,{x:q.x,z:q.z,at:q});s.carry=null;sound('drop');
        }else if(['hat','weight','gourd'].includes(q.type)){
          s.carry=q;q.at=null;sound('pick');
        }else hint(s);
      }else if(s.k===7)toggle(s,s.parts.indexOf(q),false);
      else if(s.k===10){s.beat=-1;s.age=0;}
      else if(s.k===1||s.k===6){restart(s);sound('drop');}
      else hint(s);
    }
    function actions(list){
      const s=r.current;if(!s||s.done)return;
      for(const q of s.parts){
        if(s.k===9||s.k===5){
          const target=['plate','owl'].includes(q.type);
          if(target){
            if(s.carry){q.word=s.k===5?'盖帽':'放下';list.push(q);}
          }else if(!s.carry&&q.word)list.push(q);
        }else if(q.word&&(s.k!==6||s.progress))list.push(q);
      }
    }
    function starMask(j,self){
      return (1<<((j+4)%5))|(1<<((j+1)%5))|(self?1<<j:0);
    }
    function toggle(s,j,self){
      const mask=starMask(j,self);
      s.bits^=mask;
      s.parts.forEach((o,i)=>{o.on=!!(s.bits&(1<<i));if(mask&(1<<i))o.pulse=.62;});
      if(s.bits===31)done(s);else sound('petal1');
    }
    function slide(s){
      const [q,b]=s.parts;if(s.dest||dist(g,q)>2.8||dist(g,q)<.22)return;
      const x=q.x-g.x,z=q.z-g.z,dx=abs(x)>abs(z)?Math.sign(x):0,dz=dx?0:Math.sign(z);
      let i=Math.round((q.x-b.x)/1.28),j=Math.round((q.z-b.z)/1.28);
      while(abs(i+dx)<=2&&abs(j+dz)<=2&&!s.blocks.some(([u,v])=>u===i+dx&&v===j+dz)){
        i+=dx;j+=dz;if(!i&&!j)break;
      }
      s.dest=T.pos(b.x+i*1.28,b.z+j*1.28);
    }
    function skill(call){
      if(e.flight)return false;
      const s=r.current;
      if(!call&&(r.heat||r.snow)&&(!s||s.done)){
        if(r.snow){spark(g,'flour',15);l.frolic?.shake();}
        cool();r.snow=0;l.spread();return true;
      }
      if(!s||s.done)return false;
      if(!call)l.spread();
      const [a,b,c,d,f,hat]=s.parts;
      const j=nearest(s);
      switch(s.k){
        case 0:
          if(call){s.dust=[null,null];a.on=b.on=false;spark(g,'gold');}
          else if(dist(g,c)<2.26&&s.dust.includes(a)&&s.dust.includes(b)){
            flash(c,'pink');done(s);
          }
          break;
        case 1:if(!call)slide(s);break;
        case 2:break; // The same splash already watered every flower in range.
        case 3:
          if(call&&!b.on&&dist(g,b)<3.84){
            const q=b;
            const angle=T.angle(g,q);
            q.flee=1.02;q.target=T.pos(q.x+sin(angle)*3.48,q.z+cos(angle)*3.48);
            sound('baa');
          }
          break;
        case 4:
          if(!call&&r.heat){
            for(const q of [b,c])if((q===b||b.on)&&dist(g,q)<2.57&&
                (g.x-s.p.x)*(q.x-s.p.x)>=0){
              q.on=true;flash(q);cool();if(q===c)done(s);break;
            }
          }
          break;
        case 5:
          if(call){
            const fail=[b,c].filter((q,i)=>hat.at!==q&&!(s.hush===q&&s.until>s.age)&&!shield(g,q,i?f:d));
            fail.forEach(q=>flash(q,'leaf','chirp'));
            if(!fail.length&&dist(g,a)<3.72){flash(a);done(s);}
            else if(dist(g,a)>=3.72)send('field','钟声太远了');
          }
          break;
        case 6:if(!call&&s.progress&&dist(g,b)<2.33){
          const angle=T.angle(g,b);s.vx=3.8*sin(angle);s.vz=3.8*cos(angle);
        }break;
        case 7:if(call&&j>=0)toggle(s,j,true);break;
        case 8:
          if(!call)for(const q of [a,b]){
            if(dist(g,q)>3.04||abs(g.x-q.x)<.29)continue;
            q.dir=Math.sign(q.x-g.x);q.on=q.dir===1;flash(q,q.on?'gold':'leaf');
            if(a.on&&b.on){done(s);break;}
          }
          break;
        case 10:
          if(call&&j>=0&&j<3&&s.beat>=2){
            if(j===s.notes[s.progress]){
              sing(s,j);
              if(++s.progress===4)done(s);
            }else sound('drop');
            s.age=0;s.beat=-1;
          }
          break;
        case 11:
          if(call&&dist(g,a)<3.21){s.follow=true;flash(a,'blue','chirp');}
          if(call&&dist(g,b)<2.65)b.pulse=1;
          break;
      }
      return true;
    }
    function roll(s,q,goal,dt){
      const d=dist(g,q),push=s.radius+.44;
      let dx=0,dz=0;
      if(d<push&&g.speed>.1){
        dx=(q.x-g.x)*(push-d)/(d||1);dz=(q.z-g.z)*(push-d)/(d||1);
      }
      if(s.vx||s.vz){
        dx+=s.vx*dt;dz+=s.vz*dt;
        s.vx*=Math.exp(-dt*2.35);s.vz*=Math.exp(-dt*2.35);
      }
      const x=clamp(q.x+dx,s.p.x-4,s.p.x+4),z=clamp(q.z+dz,s.p.z-3.41,s.p.z+3.41);
      const step=hypot(q.x-x,q.z-z);
      s.radius=min(.76,s.radius+step*.12);
      q.x=x;q.z=z;
      if(s.radius>.59&&dist(q,goal)<1.23){flash(goal,'flour');done(s);}
    }
    // A helper handles a single physical step or points to a clue. The
    // original completion checks and all solo solutions remain in charge.
    function starHint(bits){
      const queue=[{bits}],seen=new Set([bits]);
      for(const q of queue){
        for(let j=0;j<5;j++)for(const call of [false,true]){
          const b=q.bits^starMask(j,call);
          if(seen.has(b))continue;
          const first=q.first||{j,call};
          if(b===31)return first;
          seen.add(b);queue.push({bits:b,first});
        }
      }
    }
    function request(i){
      const s=r.current;
      if(!s||s.done||s.k!==[0,10,2,3,9,5,6,7][i])return;
      const [a,b,c]=s.parts;
      let target;
      switch(i){
        case 0:target=dist(g,a)<dist(g,b)?a:b;break;
        case 1:target=s.parts[s.notes[s.progress]];break;
        case 2:target=c;break;
        case 3:if(!b.on)target=b;break;
        case 4:if(!c.at&&s.carry!==c)target=c;break;
        case 5:target=s.parts[5].at===b?c:b;break;
        case 6:if(!s.progress)target=a;break;
        case 7:target=s.parts[starHint(s.bits)?.j];break;
      }
      if(target)return {site:s,target};
    }
    function help({site:s,target:p,i}){
      if(r.current!==s||s.done)return;
      const [a,b,c,d]=s.parts;
      switch(i){
        case 0:{
          if(!s.dust.includes(p)){
            const slot=s.dust[0]?1:0;
            s.dust[slot]=p;p.on=true;flash(p,'gold','petal1');
          }
          break;
        }
        case 1:if(p===s.parts[s.notes[s.progress]])flash(p,'leaf','chirp');break;
        case 2:l.body.soak();flash(c,'blue','paddle');break;
        case 3:
          if(!b.on){b.target=d.on?s.parts[4]:d;b.flee=2.88;sound('bark');}
          break;
        case 4:
          if(!c.at&&s.carry!==c){
            s.pushTo=d.at===a?b:d.at===b?a:dist(a,g)<dist(b,g)?b:a;
            sound('knock');
          }
          break;
        case 5:s.hush=p;s.until=s.age+9;flash(p,'leaf','rustle');break;
        case 6:if(!s.progress)strike(a,s);break;
        case 7:{
          const hint=starHint(s.bits);
          if(hint&&s.parts[hint.j]===p){
            flash(p,'gold',hint.call?'chirp':'knock');
            send('field',hint.call?'在蝶光处嘎叫':'轻啄蝶光落下的那颗星',2);
          }
          break;
        }
      }
    }
    function puzzle(s,dt){
      const [a,b,c,d]=s.parts,p=s.p;
      s.started=true;s.age+=dt;
      for(const q of s.parts)q.pulse=max(0,q.pulse-dt);
      switch(s.k){
        case 0:{
          const flower=[a,b].find(q=>dist(g,q)<1.24);
          if(!flower){s.brush=null;break;}
          const side=(flower.x-g.x)*cos(g.yaw)-(flower.z-g.z)*sin(g.yaw);
          if(abs(side)>.2&&s.brush!==flower){
            s.brush=flower;s.dust[side<0?0:1]=flower;flash(flower,'gold','pick');
            for(const q of [a,b])q.on=s.dust.includes(q);
          }
          break;
        }
        case 1:
          if(s.dest){
            travel(a,s.dest,5.6,dt);
            if(dist(a,s.dest)<.03){
              Object.assign(a,s.dest);s.dest=null;flash(a,'leaf','drop');
              if(dist(a,b)<.05)done(s);
            }
          }break;
        case 2:
          if(!s.water&&r.drip)flash(c,'blue','splash');
          s.water=r.drip;
          break;
        case 3:
          for(const q of [b,c]){
            if(q.on)continue;
            if(q.flee>0){q.flee-=dt;travel(q,q.target,3.36,dt);}
            else if(q===c&&g.quiet&&dist(q,g)<3.12&&dist(q,g)>.92)travel(q,g,1.92,dt);
            q.x=clamp(q.x,p.x-4,p.x+4);q.z=clamp(q.z,p.z-3.7,p.z+3.7);
            const pad=s.parts.slice(3).find(m=>!m.on&&dist(m,q)<1.23);
            if(pad){q.on=pad.on=true;flash(q,'leaf','baa');}
          }
          if(b.on&&c.on)done(s);
          break;
        case 4:
          if(dist(g,a)<1.12||b.on&&dist(g,b)<1.12)ignite();
          if(r.heat){
            if(!b.on&&dist(g,b)<1.06){b.on=true;flash(b);r.heat=5.6;}
            if(b.on&&dist(g,c)<1.06){cool();flash(c,'blue');done(s);}
          }break;
        case 6:if(s.progress)roll(s,b,c,dt);break;
        case 9:
          if(s.pushTo){
            if(!c.at&&s.carry!==c){
              travel(c,s.pushTo,2.73,dt);
              if(dist(c,s.pushTo)<.062){
                c.at=s.pushTo;c.x=c.at.x;c.z=c.at.z;flash(c,'leaf','knock');
              }
            }
            if(c.at||s.carry===c)s.pushTo=null;
          }
          for(const q of [a,b]){
            const weight=(dist(g,q)<1.09?(s.carry===c?3:s.carry===d?2:1):0)+2*Number(c.at===q)+Number(d.at===q);
            if(q.mass!==weight&&weight===2)flash(q);
            q.mass=weight;q.on=weight===2;
          }
          if(a.on&&b.on)done(s);
          break;
        case 10:
          if(s.beat<2&&s.age>(s.beat+1)*.82+.48){
            const j=[0,1,2].filter(i=>i!==s.notes[s.progress])[++s.beat];
            if(j!==undefined)sing(s,j);
          }break;
        case 11:
          if(s.follow){
            if(!g.quiet&&g.speed>2.5&&dist(g,b)<2.12)b.pulse=1;
            if(b.pulse>0){s.follow=false;flash(b,'leaf','clatter');}
            else if(dist(g,a)>.82)travel(a,g,2.73,dt);
          }else travel(a,a.home,3.26,dt);
          if(dist(a,c)<1.26){flash(c,'blue');done(s);}
          break;
      }
    }
    function tick(dt){
      const p=e.near.find(o=>o.kind==='riddle'&&dist(o,g)<6.32&&!state(o).done);
      const s=p&&!e.flight&&!l.ride&&!g.holding&&(!e.pin||e.pin===p)?state(p):null;
      stir(dt);contacts(dt,s);
      if(s!==r.current){
        // A carried puzzle object belongs to its clearing. Leave it on
        // its stand on exit so it can't follow the bird across the valley.
        const hand=r.current?.carry;
        if(hand){Object.assign(hand,hand.home);r.current.carry=null;}
        if(s){send('field',p.label+' · '+clues[s.k],3.2);if(s.k===10&&!s.resuming){s.age=0;s.beat=-1;}s.resuming=false;}
        r.current=s;
      }
      if(s)puzzle(s,dt);
    }
    // Persist puzzle state by part index. Live input stays with the device.
    function snapshot(){
      const trials=[];
      for(const [p,s] of states){
        if(s.done||e.lit.has(p.id)||!s.started)continue;
        const index=q=>s.parts.indexOf(q);
        trials.push({k:s.k,bits:s.bits,progress:s.progress,radius:s.radius,
          hand:index(s.carry),push:index(s.pushTo),follow:!!s.follow,age:s.age,beat:s.beat,
          vx:s.vx,vz:s.vz,
          slide:s.dest?[s.dest.x-p.x,s.dest.z-p.z]:null,
          dust:s.dust?.map(index),parts:s.parts.map(q=>{
            const t=q===s.carry?q.home:q;
            return [t.x-p.x,t.z-p.z,!!q.on,index(q.at),q.dir];
          })});
      }
      return {trials,heat:r.heat,snow:r.snow,doused:hearths.map(q=>q.doused||0)};
    }
    function restore(data){
      if(!data)return;
      const number=(x,hi,lo=0)=>Number.isFinite(x)?clamp(x,lo,hi):lo;
      r.heat=r.drip?0:number(data.heat,5.6);r.snow=r.heat?0:number(data.snow,5.7);
      hearths.forEach((q,i)=>q.doused=number(data.doused?.[i],12));
      if(!Array.isArray(data.trials))return;
      for(const v of data.trials.slice(0,W.riddles.length)){
        const p=Number.isInteger(v?.k)&&W.riddles[v.k];
        if(!p||e.lit.has(p.id)||!Array.isArray(v.parts))continue;
        const s=state(p),k=s.k;s.started=true;
        s.bits=number(v.bits,31)|0;
        s.progress=number(v.progress,k===10?3:1)|0;
        if(k===1&&Array.isArray(v.slide)&&v.slide.length===2&&v.slide.every(Number.isFinite)){
          const [x,z]=v.slide.map(a=>clamp(Math.round(a/1.28),-2,2));
          if(!s.blocks.some(([u,w])=>x===u&&z===w))s.dest=T.pos(p.x+x*1.28,p.z+z*1.28);
        }
        if(k===6)s.radius=number(v.radius,.76,.23);
        if(k===0&&Array.isArray(v.dust))s.dust=[0,1].map(i=>[0,1].includes(v.dust[i])?s.parts[v.dust[i]]:null);
        for(const [i,q] of s.parts.entries()){
          const a=v.parts[i];if(!Array.isArray(a))continue;
          q.on=a[2]===true;
          if(k===7)q.on=!!(s.bits&(1<<i));
          if(k===8)q.dir=[-1,1].includes(a[4])?a[4]:0;
          if(['weight','gourd','letter','snow','sheep','duck'].includes(q.type)&&Number.isFinite(a[0])&&Number.isFinite(a[1])){
            q.x=p.x+clamp(a[0],-4,4);q.z=p.z+clamp(a[1],-3.7,3.7);
          }
          if((k===9&&i>=2&&[0,1].includes(a[3]))||(k===5&&i===5&&[1,2].includes(a[3]))){
            const target=s.parts[a[3]];
            Object.assign(q,{at:target,x:target.x,z:target.z});
          }
        }
        if(k===6){s.vx=number(v.vx??0,4,-4);s.vz=number(v.vz??0,4,-4);}
        if(k===9&&[0,1].includes(v.push))s.pushTo=s.parts[v.push];
        if(k===11)s.follow=!!v.follow;
        if(k===10&&Number.isFinite(v.age)){s.age=number(v.age,8);s.beat=number(v.beat,2,-1)|0;s.resuming=true;}
        if(dist(g,p)<6.32&&((k===5&&v.hand===5)||(k===9&&[2,3].includes(v.hand)))){
          s.carry=s.parts[v.hand];s.carry.at=null;
        }
      }
    }
    return Object.assign(r,{snapshot,restore,splash,cool,ignite,hearths,request,help,tap(q){if(!r.lock)strike(q);},tick,state,actions,skill,use,hint,replay});
  };
})(globalThis.Trail);
