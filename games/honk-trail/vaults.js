// Local simulations in the ruins. Only restorations and reached balconies are
// permanent; a lift saved in transit restarts at its lower landing.
(function(T){
  'use strict';
  const W=T.wild,{abs,hypot,cos}=Math;
  T.vaults=function({g,e,l,send,map},free){
    const complete=new Set(),views=new Set(),sites=W.front.list;
    const blank=()=>({step:0,bits:0,clock:0,t:0,until:0,aux:0,beat:0,open:false});
    const states=sites.map(blank);
    const lifts=sites.map(p=>p.hall.shafts.map(t=>({x:t.u+p.x,z:t.v+p.z,site:p.j,lift:t,word:'升塔',
      label:p.hall.name+' · 塔内升降台',range:1.91,h:.45,wonderAct:true})));
    let current=null,shown=null;
    const floor=()=>e.roof.y??map.floor(g.x,g.z);
    const say=(text,d=2.35)=>send('field',text,d);
    const pulse=(q,c='gold')=>{send('burst',q,c,7);send('sound','chime');};
    function point(p){
      if(!free()||e.roof.lift)return;
      const h=floor()-p.base;
      if(!e.flight)for(const q of lifts[p.j]){
        const top=abs(h-q.lift.level)<.4;
        if((top||abs(h)<.52)&&T.dist(q,g)<q.range){
          q.word=top?'下塔':'升塔';q.h=(top?q.lift.level:0)+.43;
          return q;
        }
      }
      if(complete.has(p.j)||e.flight)return;
      for(const q of p.hall.stations){
        if(['moon','gate','dip','dive'].includes(q.kind)||T.dist(q,g)>q.range)continue;
        if(abs(h-q.y)>.86&&!(q.y===0&&map.wet(g.x,g.z)))continue;
        if(q.kind==='cog')q.word=states[p.j].step?'刹车':'松制动';
        if(q.kind==='eye'&&q.station===1)continue;
        return q;
      }
    }
    function finish(p){
      const j=p.j,h=p.hall;
      if(complete.has(j))return;
      complete.add(j);states[j].until=0;
      l.notebook.note('restore'+j,h.title,h.story,0,3);
      const full=complete.size===sites.length;
      send('burst',g,'gold',18);send('reward','ruin',full?5:4,{zone:p.i,at:g,full});
      say(h.story+'　'+complete.size+' / 16',3);send('save');
    }
    function reset(p,text){
      Object.assign(states[p.j],blank());
      if(text){say(text);send('sound','knock');}
    }
    function start(r,q,text,seconds=0){
      r.step=1;r.t=0;r.until=seconds;pulse(q);say(text);
    }
    function chime(p,q){
      const r=states[p.j],k=q.station;
      if(p.j===4&&k===1&&r.step)finish(p);
      else if(p.j===6){
        if(!k)start(r,q,'追上金色回声，等它到达第二根骨笛再嘎叫。',8);
        else if(r.step&&r.t>=2.5&&r.t<=6)finish(p);
        else say(!r.step?'先在靠头骨的骨笛下鸣叫。':r.t<2.5?'回声还在路上。':'回声散了，回头再来。');
      }else if(p.j===12&&k&&r.step){
        const gap=r.clock-r.beat;
        if(r.bits===0||r.bits===1&&gap>=1.6&&gap<4||r.bits===2&&gap<1.55){
          r.beat=r.clock;r.bits++;pulse(q);
          if(r.bits===3)finish(p);else say(r.bits===1?'等两秒，再叫。':'紧跟着再叫一声！');
        }else{r.bits=0;say('风箱还开着，重新起拍。');}
      }else say(p.hall.hint);
    }
    function use(q){
      const p=sites[q.site],j=p.j,r=states[j],k=q.station,H=p.hall;
      if(q.lift){
        e.roof.board(p,q.lift,q.word==='下塔');return;
      }
      if(complete.has(j))return;
      const hint=()=>say(H.hint,3);
      switch(j){
        case 0:
          if(!k)start(r,q,'残页上是榕叶印。送回下层横排书架的北面。');
          else if(r.step)finish(p);else hint();
          break;
        case 1:
          if(!k){start(r,q,'按住轻步。往斜坡上走，别抖掉花粉。');r.aux=1;}
          else if(r.step)finish(p);else hint();
          break;
        case 2:
          if(k<2){
            r.bits^=1<<k;send('sound','knock');
            say((r.bits&1?'左岔通':'左岔断')+' · '+(r.bits&2?'右岔通':'右岔断'));
            r.step=0;
          }else if(r.bits===3)start(r,q,'信号灯亮了，看脚下的车轨。');
          else say(r.bits&1?'车库前还有一处断轨。':'去南边的扳道房扳回左岔。');
          break;
        case 3:
          if(!k){start(r,q,'看鼓面亮起的次序，演完三拍。');r.bits=0;}
          else if(!r.step)hint();
          else if(r.t<2.4)say('等灯熄了再接拍。');
          else if([2,1,2][r.bits]===k){
            pulse(q);r.bits++;if(r.bits===3)finish(p);
          }else reset(p,'错了一拍。到台口重演。');
          break;
        case 4:case 6:case 12:
          if(j===12&&!k){start(r,q,'风箱在送风。到管风琴前鸣叫三声，先慢后快。');r.bits=0;}
          else if(j===4&&!k){if(l.dive)start(r,q,'沿东侧坡道去断桥尽头，朝钟鸣叫。',38);else say('按展翅潜入水下听钟。');}
          else chime(p,q);
          break;
        case 5:{
          // Both yards are lashed to a common line. Turning the fore yard
          // also drags the aft one by a quarter turn.
          if(!k)r.bits=(r.bits+1)%4;
          r.aux=(r.aux+1)%4;
          send('sound','knock');
          const direction=['北','东','南','西'];
          if(r.bits===1&&r.aux===3)finish(p);
          else say('前帆朝'+direction[r.bits]+'，后帆朝'+direction[r.aux]+'。旗子指向东和西，前索会带动后索。',3.2);
          break;
        }
        case 7:
          r.bits=0;start(r,q,'向南飞过三道彩旗门，别落地。',18);
          e.flight=true;e.still=-2.2;l.flap=1;send('sound','wings');break;
        case 8:
          if(!r.step)start(r,q,'看吊斗。到达金色横梁时刹车。');
          else if(abs(r.aux-.73)<.13)finish(p);
          else reset(p,r.aux<.6?'还差一点高度，再试一次。':'升得太高了，再降一点。');
          break;
        case 9:
          if(!k){l.flap=1;start(r,q,'沿着亮起的铸槽跑到东边模具！',7.5);}
          else if(r.step&&!e.flight)finish(p);else hint();
          break;
        case 10:
          if(!k)start(r,q,'把种子带到下方的树心。');
          else if(r.step)finish(p);else hint();
          break;
        case 11:
          start(r,q,'眼睛闭上时穿过石墙，亮起红光就停住。');
          r.open=false;break;
        case 13:
          if(k===2){if(r.bits!==4)hint();else say('停下来，听泉水声。');break;}
          r.bits=T.clamp(r.bits+(k?-2:3),0,9);
          pulse(q,k?'blue':'gold');
          say('水温 '+(22+4*r.bits)+'°　'+(r.bits===4?'回前院的露天池泡一会儿。':'调到 38°，热泉加 12°，凉泉减 8°。'));
          break;
        case 14:
          if(abs(r.aux)<.48){
            pulse(q);r.step++;
            if(r.step===2)finish(p);else say('第二圈反向转，等青星到顶。');
          }else say('等星珠转到正上方的金线再锁。');
          break;
        case 15:
          start(r,q,'你走西岸，让东岸的倒影从南到北点亮月相。');
          r.bits=0;break;
      }
    }
    function tick(dt){
      const p=W.front.at(g.x,g.z,89);
      if(current!==p){if(current)reset(current);current=p;shown=null;}
      if(!p||e.cave.active||l.rooms.active)return;
      const j=p.j,r=states[j],h=p.hall,Q=h.stations,x=g.x-p.x,z=g.z-p.z;
      r.clock+=dt;r.t+=dt;
      const high=e.roof.on&&!e.roof.lift&&W.heritage.towerAt(p,x,z,.28);
      if(high&&abs(e.roof.y-p.base-high.level)<.4){
        const id=j+'-'+high.i;
        if(!views.has(id)){
          views.add(id);pulse(g);send('save');
          say(h.title+' · '+high.level+' 米　'+h.hint,4.2);
        }
      }
      if(complete.has(j))return;
      if(j===14)r.aux=Math.atan2(Math.sin(r.clock*(r.step?-1.93:1.26)),cos(r.clock*(r.step?-1.93:1.26)));
      if(j===8)r.aux=r.step?.5-.5*cos(2.2*r.t):0;
      if(!free())return;
      const close=point(p);
      if(!r.step&&shown!==p&&(!e.flight&&z< -19||close?.station===0)){
        shown=p;say(h.title+' · '+h.hint,4);
      }
      if(j===4&&!r.step&&l.dive&&T.dist(g,Q[0])<3.6)use(Q[0]);
      if(j===13&&r.bits===4){
        r.aux=map.wet(g.x,g.z)&&T.dist(g,Q[2])<4&&g.speed<.55&&!e.flight?r.aux+dt:0;
        if(r.aux>2.5)finish(p);
      }
      if(!r.step)return;
      if(r.until&&r.t>r.until){reset(p,j===9?'铜液凝住了，回炉边重新鼓风。':'回到起点再试一次。');return;}
      switch(j){
        case 1:
          if(e.flight||g.rush||r.t>.52&&!g.quiet&&g.speed>1.89||map.wet(g.x,g.z))reset(p,'花粉散了。再去花丛里沾一些。');
          break;
        case 2:if(r.t>=5)finish(p);break;
        case 3:
          if(r.t<2.4&&Math.floor((r.t-dt)/.8)!==Math.floor(r.t/.8))send('sound','knock');break;
        case 7:
          if(!e.flight&&r.t>.2){reset(p,'纸鸢落下了。回放鸢台再借一次风。');return;}
          if(e.flight){
            const a=Q[r.bits],b=Q[r.bits+1],len=T.dist(a,b);
            const dx=(b.u-a.u)/len,dz=(b.v-a.v)/len;
            const along=(x-b.u)*dx+(z-b.v)*dz,side=(x-b.u)*dz-(z-b.v)*dx;
            if(abs(along)<.81&&abs(side)<3.27&&floor()-p.base<12.3){
              pulse(g);if(++r.bits===3)finish(p);
            }
          }
          break;
        case 9:if(e.flight||map.wet(g.x,g.z))reset(p,'火种熄灭了。');break;
        case 11:{
          const phase=r.t%6;
          r.open=phase>4.1;
          if(e.flight||phase>4.55&&phase<5.91&&g.speed>.35){
            reset(p,'守卫醒了。回南侧眼纹重新屏息。');return;
          }
          if(T.dist(g,Q[1])<2.76)finish(p);
          break;
        }
        case 15:
          if(!e.flight&&!e.roof.on&&hypot(-x-Q[1+r.bits].u,z-Q[1+r.bits].v)<2.61){
            pulse(Q[r.bits+1],'blue');if(++r.bits===3)finish(p);
          }
          break;
      }
    }
    function save(){return {complete:[...complete],views:[...views]};}
    function restore(o){
      complete.clear();views.clear();current=shown=null;
      for(const p of sites){
        reset(p);
        if(o?.complete?.includes(p.j))complete.add(p.j);
        for(const t of p.hall.shafts){
          const id=p.j+'-'+t.i;
          if(o?.views?.includes(id))views.add(id);
        }
      }
    }
    function call(){
      const p=W.front.at(g.x,g.z,82);
      if(!p||complete.has(p.j))return;
      const q=point(p);
      if(q&&['horn','pipes','bell'].includes(q.kind))chime(p,q);
    }
    return {states,complete,views,point,use,tick,call,save,restore,lifts};
  };
})(globalThis.Trail);
