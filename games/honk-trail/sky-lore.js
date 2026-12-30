// These discoveries use the same daylight, footsteps, water and cold as the
// rest of the valley. There is no independent daily timer in the save.
(function(T){
  'use strict';
  const {regions:P}=T.wild.skyRoutes,{dist,clamp}=T,{min,max,abs,sin,cos,hypot,PI}=Math;
  T.skyLore=function({g,l,e,map,send,clock},a){
    const done=new Set(),deer={x:P[3].x,z:P[3].z,visible:false,yaw:0,wait:0,alarm:0,speed:0,phase:0};
    const ice=[[-2.36,.23],[.2,-1.2],[2.24,.63]];
    const b={done,deer,ice,keys:0,tip:-1,scan:0,shell:false,veil:false,days:0,last:-1,shade:0,bloom:0,echo:false,echoTime:0};
    const night=()=>l.clock>=387,day=()=>l.museum.day();
    function finish(i){
      if(done.has(i))return;
      const p=P[i];done.add(i);a.seen.add(i);
      if(!i)b.echo=true;
      send('sound',i===4?'bellTower':'chime');send('burst',g,i===2||i===6?'blue':'gold',16);
      l.notebook.note('sky-'+i,p.title,p.gift+' · '+p.hint,0,3);
      send('reward','ruin',done.size===8?5:4,{zone:i,at:g,full:true});
      send('field',p.title+' · '+p.gift,3.1);send('save');
    }
    function fish(){
      if(!b.shell&&!done.has(2)){
        b.shell=true;send('sound','bubble');send('field','银鳞下露出了蚌壳，收翅去看看',2.6);send('save');
      }
    }
    function soak(){
      if(!b.veil&&!done.has(5)){
        b.veil=true;send('field','水帘后的窗扇松开了',2.6);send('save');
      }
    }
    function call(){
      if(b.echo&&b.echoTime<=0)b.echoTime=.46;
      if(deer.visible&&dist(g,deer)<10)deer.alarm=5;
      if(!done.has(4)&&!e.flight&&dist(g,P[4])<3.2){
        if(b.shade>.92)finish(4);
        else {send('sound','knock');send('field','影子还没碰到门上的太阳',2.4);}
      }
    }
    function near(){
      if(e.flight||g.holding||l.ride)return;
      function at(i,x,z,word,range,h=.63){
        const p=P[i],q={x:p.x+x,z:p.z+z,range,h,word,label:p.title,skyAct:i+1};
        if(!done.has(i)&&dist(g,q)<range)return q;
      }
      if(e.roof.on)return at(1,0,1.52,'拆信',1.92,6.3);
      if(e.roof.y!==null)return;
      return (b.scan>=1&&at(0,0,4.8,'叩木',1.8))||
        (b.shell&&map.wet(g.x,g.z)&&at(2,.84,-.62,'捞蚌',1.94,.12))||
        (b.veil&&at(5,0,-3.4,'推窗',2.28,1.5))||
        (night()&&b.last!==day()&&at(7,0,0,b.days===2?'摘果':'拢花',2.26));
    }
    function use(q){
      if(near()?.skyAct!==q)return;
      const i=q-1;
      g.peck=.5;send('sound',i===2?'splash':'rustle');
      if(i===2)l.dive=.67;
      if(i===7){
        b.days=b.last===day()-1?b.days+1:1;b.last=day();
        if(b.days!==3){
          send('burst',g,'pink',7);send('field','长出第'+b.days+'片月叶 · 明晚再来',2.4);send('save');return;
        }
      }
      finish(i);
    }
    function hoof(dt){
      const p=P[3],q=deer,d=dist(g,q);
      q.visible=dist(g,p)<76&&(l.clock>=325&&l.clock<387||done.has(3));
      if(!q.visible){q.wait=q.alarm=0;return;}
      const loud=d<6.4&&(g.rush||g.speed>2.52||e.flight||!g.quiet&&g.speed>.22);
      q.alarm=loud?4:max(0,q.alarm-dt);
      q.wait=!q.alarm&&d<3.7&&g.speed<.16&&!e.flight?min(2.2,q.wait+dt):0;
      const r=clock()*.27,x=p.x+sin(r)*2.3,z=p.z+cos(r*.61)*1.96;
      let yaw=q.alarm?T.angle(g,q):T.angle(q,{x,z});
      if(q.alarm&&dist(q,p)>5.3)yaw=T.angle(q,p)+1.1;
      if(q.wait)yaw=T.angle(q,g);
      const turn=clamp(Math.atan2(sin(yaw-q.yaw),cos(yaw-q.yaw))*(1-Math.exp(-dt*5)),-3.23*dt,3.23*dt);
      q.yaw+=turn;
      const v=q.wait||!q.alarm&&d<4.4?0:q.alarm?4.36:min(1.17,hypot(q.x-x,q.z-z));
      q.speed+=(v-q.speed)*(1-Math.exp(-dt*8));
      q.rate=min(14,max(3,4.6*q.speed));
      if(q.speed>.016||abs(turn)>.002)q.phase+=max(q.rate*dt,abs(turn)*3.1);
      q.x+=sin(q.yaw)*q.speed*dt;q.z+=cos(q.yaw)*q.speed*dt;
      if(q.wait>=2.2)finish(3);
    }
    function tick(dt){
      if(b.echoTime>0&&(b.echoTime-=dt)<=0)send('sound','chirp');
      if(!done.has(0)&&b.scan<1){
        b.scan=clamp(b.scan+(e.air.orbit&&dist(g,P[0])<13?dt*.49:-dt*.28),0,1);
        if(b.scan===1){send('sound','knock');send('field','羽柄尽头传来了空响',2.6);send('save');}
      }
      b.shade=1-T.smooth(16,72,abs(l.clock-200));
      b.bloom=clamp(b.bloom+dt*(night()||done.has(7)?1:-1),0,1);
      if(b.days&&b.days<3&&b.last<day()-1)b.days=0;
      hoof(dt);
      if(!done.has(6)){
        const p=P[6],x=g.x-p.x,z=g.z-p.z;
        if(abs(x)>6||abs(z)>5||e.flight||!l.nature.frozen(g.x,g.z)){b.keys=0;return;}
        const j=ice.findIndex(([u,v])=>hypot(x-u,z-v)<.84);
        if(j<0)b.tip=-1;
        else if(b.tip!==j){
          b.tip=j;
          if(j===b.keys){
            send('sound',['knock','bubble','chime'][j]);send('burst',g,'blue',6);
            if(++b.keys===3)finish(6);
          }else if(j!==b.keys-1){b.keys=j===0?1:0;send('sound','drop');}
        }
      }
    }
    function save(){return {done:[...done],shell:b.shell,scan:b.scan===1,veil:b.veil,days:b.days,last:b.last,echo:b.echo};}
    function restore(q){
      done.clear();if(Array.isArray(q.done))for(const i of q.done)if(Number.isInteger(i)&&P[i]){done.add(i);a.seen.add(i);}
      b.scan=q.scan===true?1:0;b.shell=q.shell===true;b.veil=q.veil===true;b.keys=0;b.tip=-1;
      b.echo=done.has(0)&&q.echo!==false;b.echoTime=0;b.last=Number.isInteger(q.last)&&q.last<=day()&&q.last>=0?q.last:-1;
      b.days=done.has(7)?3:b.last<0?0:clamp(q.days|0,0,2);
      Object.assign(deer,{x:P[3].x,z:P[3].z,wait:0,visible:false,speed:0,alarm:0});
    }
    return Object.assign(b,{fish,soak,call,near,use,tick,save,restore});
  };
})(globalThis.Trail);
