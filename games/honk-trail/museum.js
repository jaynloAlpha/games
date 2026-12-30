// The old west barn is a field station. Exhibits are derived from the same
// observations as the fieldbook, including those made before it was repaired.
(function(T){
  'use strict';
  const W=T.wild,{pos,dist,clamp}=T,{min,max,cos,sin,PI}=Math;
  T.museum=function({l,e,g,map,npcs,sites,clock,send,feedback}){
    const h=l.home,j=l.journeys;
    const station=pos(-32,21.72);
    const point=(id,x,z,word)=>({...pos(x,z),id:'naturalist-'+id,word,museum:id,range:1.65,h:.87});
    const guide=point('guide',-34.76,22.37,'拜访');
    const work=point('work',-29.37,21.25,'修展柜');
    const cases=['鱼缸','虫箱','花圃','古物'].map((label,i)=>point('case'+i,-34.12+1.42*i,21.21,label));
    const rare=[
      ['darter','琥珀长尾蜻蜓',6,2.67,.35,'白鹭泽通航后，晴天的苇荡'],
      ['crane','霜翎鹤',18,4.17,1.47,'清晨的雪窝暖泉'],
      ['moon','玻璃月蛾',21,-3.34,.43,'入夜后的蓝铃花海'],
      ['swallow','枫渡燕',4,-8.73,-3.19,'雨后的红枫悬桥']
    ].map(([id,label,k,x,z,clue],i)=>({id,label,i,clue,base:pos(W.ways[k].x+x,W.ways[k].z+z),visible:false,focus:0}));
    const colors=['银蓝','珊瑚红','青碧','琥珀金','炉烤','珍珠白','晚霞紫'];
    const m={station,guide,work,cases,rare,records:[],colors,plants:{},repaired:0,specimens:0,
      relics:0,hat:0,scarf:0,host:-1,visits:0,study:0,display:-1};
    const night=()=>j.night(),day=()=>Math.floor((clock()+65)/480);
    const found=(k,i)=>!!(m[k]&(1<<i));
    const built=id=>h.built(id);
    const full=()=>m.repaired===2;
    const cue=t=>send('field',t,3),save=()=>send('save');
    function celebrate(q,color='leaf'){
      g.peck=.38;send('sound','chime');send('burst',q,color,9);save();
    }
    function count(k){
      switch(k){
        case 0:return Object.keys(feedback.fish).length;
        case 1:return T.wildlife.bugs.filter(id=>e.fauna.seen.has(id)).length+rare.filter(a=>a.i%2===0&&found('specimens',a.i)).length;
        case 2:return [...e.explore.samples].filter(n=>n%6===0||n%6===2).length;
        case 3:return j.chapters.filter(c=>found('relics',c.i)).length;
      }
    }
    const goals=[4,6,16,8],names=['湖鱼','昆虫','草木','古物'];
    const hatNames=['不戴帽子','芦苇草帽','调查员便帽','月桂花冠'],scarfNames=['山茶红','苇叶青','海盐蓝','蜂蜜黄','暮紫','枫糖橙','冰川青'];
    function usable(type,i){
      if(i===0)return true;
      if(type==='hat')return [true,full(),m.specimens!==0,m.relics!==0][i];
      return type==='scarf'&&[true,count(2)>0,count(0)>0,j.done(0)||h.repaired,j.done(7)||!!m.specimens,l.aerial?.lore.done.has(1),l.aerial?.lore.done.has(6)][i];
    }
    function wear(type,i){
      if(!usable(type,i))return;
      m[type]=i;send('sound','rustle');save();
    }
    function record(a){
      const k=a.species,way=W.passAt(g.x,g.z),town=W.inTown(g.x,g.z);
      const label=way?.label||town?.p.label||T.zone(g);
      const mark={species:k,cm:a.cm,color:a.variant||k,place:label,day:day()+1,phase:l.period,weather:l.weather};
      // Keep a personal best for every colour, even if the common form is larger.
      const best=m.records.find(q=>q.species===k&&q.color===mark.color);
      if(!best)m.records.push(mark);else if(best.cm<a.cm)Object.assign(best,mark);
    }
    function actions(out){
      if(e.flight||e.roof.y!==null||l.ride||g.holding||g.minnow)return;
      if(dist(g,station)<12){
        guide.word=m.repaired===0?'拜访':!full()?'问材料':'听讲解';
        work.word=full()?'拼古物':'修展柜';out.push(guide);
        if(m.repaired)out.push(work);
        if(full())out.push(...cases);
      }
      if(dist(g,sites.nest)>15)return;
      for(const q of h.layout){
        const a=m.plants[q.key];
        if(a&&a.water<.61&&a.age<1){
          const p=a.p??=point('water',q.x,q.z,'浇花');
          p.key=q.key;p.x=q.x;p.z=q.z;out.push(p);
        }
        if(['patio','shop','perch'].includes(q.key)){
          const p=q.service??=point(q.key,q.x,q.z,q.key==='patio'?'聚会':q.key==='shop'?'织布':'喂食');
          out.push(p);
        }
      }
    }
    const fresh=()=>({water:.24,age:.05,bloomed:false});
    function missing(){return j.chapters.find(c=>j.done(c.i)&&!found('relics',c.i));}
    function use(p){
      switch(p.museum){
        case 'guide':
          if(!m.repaired){m.repaired=1;celebrate(p);cue('旧仓能做自然馆。带一根树枝、一块布来修展柜吧。');return;}
          if(!full()){cue('树根下有枯枝，晾衣绳旁能取布。修理台在右手边。');return;}
          cue(rare.find(a=>!found('specimens',a.i))?.clue||'这些罕见的访客，都曾为你停留。');return;
        case 'work':{
          if(!full()){
            if(!h.stock[0]||!h.stock[1]){cue('需要树枝和布料各一份，带来后再修。');return;}
            h.stock[0]--;h.stock[1]--;m.repaired=2;
            send('reward','home',4,{at:station});celebrate(p,'gold');cue('自然馆开门了。以前的发现也已入馆。');return;
          }
          const c=missing();
          if(!c){cue(m.relics===255?'八件古物都修好了。':'八方故事各有一块残件，带回来和旧仓的底座拼合。');return;}
          m.relics|=1<<c.i;m.display=c.i;m.study=5;
          l.notebook?.note('relic'+c.i,c.relic,c.history,0,3);
          celebrate(p,'gold');cue(c.relic+' · '+c.history);return;
        }
        case 'water':{
          const a=m.plants[p.key];if(!a)return;
          if(l.body.water<.14&&!h.repaired){cue('去湖边沾湿羽毛，或修好水车。');return;}
          a.water=1;l.body.water=0;celebrate(p,'blue');return;
        }
        case 'patio':
          m.host=m.host===day()?-1:day();
          if(m.host===day()){cue('老朋友们来湖边做客了。');celebrate(p,'pink');}
          else save();return;
        case 'shop':
          if(!h.repaired){cue('修好鹅窝旁的水车，织机就能转了。');return;}
          if(h.stock[3]<2){cue('需要两份绒羽来织布。');return;}
          h.stock[3]-=2;h.stock[1]++;h.spin=7;cue('织出一块柔软的布。');celebrate(p,'flour');return;
        case 'perch':l.eco.sow(p);m.fed=clock()+30;celebrate(p,'gold');return;
      }
      const i=cases.indexOf(p);
      if(i<0)return;
      m.study=4;m.studyAt=i;
      if(i===3&&m.relics){
        for(let a=0;a<8;a++){m.display=(m.display+1)%8;if(found('relics',m.display))break;}
        const c=j.chapters[m.display];cue(c.relic+' · '+c.history);return;
      }
      cue(names[i]+'馆藏　'+count(i)+' / '+goals[i]+'　'+['水域越多，越容易见到不同鳞色。','轻步停在它身旁，等它落定。','采到的种子可以带回鹅窝栽种。','把残件拿去右侧的工作台。'][i]);
    }

    function enabled(i){
      return [j.done(2)&&l.weather==='晴'&&!night(),l.clock<70,night(),l.weather==='彩虹'][i];
    }
    // Root follows the flight path. Rendered wings blend down as it settles.
    function observe(a,dt){
      a.visible=dist(g,a.base)<32&&enabled(a.i);if(!a.visible){a.focus=0;return;}
      const bird=a.i%2,r=dist(g,a.base),fear=r<4.4&&(g.rush||g.honk>.1||l.flap>.3);
      if(fear)a.alarm=clock()+7;
      const flight=a.alarm>clock()||e.flight;
      a.lift=(a.lift||0)+clamp(Number(flight)-(a.lift||0),-dt*.45,dt*1.65);
      const t=clock()*(bird?.69:1.53)+a.i;
      const radius=bird?.14+a.lift*3.1:.56+a.lift*1.83;
      a.x=a.base.x+radius*sin(t);a.z=a.base.z+.68*radius*cos(t);
      a.yaw=t+1.57;a.height=a.lift*2.17+(bird?.04:.71+.23*sin(2.2*t));
      if(found('specimens',a.i))return;
      a.focus=!flight&&a.lift<.1&&g.quiet&&g.speed<.18&&r<4.33?a.focus+dt:0;
      if(a.focus>1.31){
        m.specimens|=1<<a.i;
        l.notebook?.note('rare'+a.i,a.label,'在野外目击',0,a.i%2?-1:1);
        send('reward','wildlife',3,{key:a.id,at:a});cue('珍稀访客 · '+a.label);save();
      }
    }
    // Short walks around the table, a landing at the feeder, and an
    // occasional return by a duckling we helped hatch.
    const guests=['Rabbit','Duck','Bird','Butterfly','Duck'].map((key,i)=>({
      key,i,visible:false,speed:0,stride:0,yaw:0,lift:0
    }));
    function gather(dt){
      const table=built('patio'),perch=built('perch'),hosting=table&&m.host===day(),fed=perch&&m.fed>clock();
      for(const a of guests){
        const i=a.i,bird=i===2,insect=i===3,back=i===4,t=clock()+i*3;
        const base=back?station:bird&&fed?perch:hosting?table:null;
        if(!base||dist(g,base)>20||back&&(!full()||l.clock>285||!l.body.broods.some(p=>p.hatched))){
          a.visible=false;continue;
        }
        const angle=i*1.65+.34*sin(t*.63);
        const range=insect?.89:bird&&fed?.15:back?.82:1.24;
        const x=base.x+range*sin(angle),z=base.z+range*cos(angle)+(back?2.52:0);
        if(!a.visible){
          a.visible=true;a.x=x+sin(angle)*2.15;a.z=z+cos(angle)*2.15;
          a.lift=bird?2.12:0;a.speed=0;a.yaw=angle+PI;
        }
        const d=Math.hypot(x-a.x,z-a.z);
        const speed=min(bird?2.5:1.36,max(0,d-.038)*2.94);
        a.speed+=(speed-a.speed)*min(1,dt*8);
        const step=min(d,a.speed*dt);
        const target=d>.19?Math.atan2(x-a.x,z-a.z):T.angle(a,base);
        a.yaw=T.turn(a.yaw,target,1-Math.exp(-dt*6));
        if(step>.00001){
          a.x+=(x-a.x)*step/d;a.z+=(z-a.z)*step/d;
          a.stride+=step*(i===0?6:7);
        }
        if(bird){
          const height=(fed?.27:.14)+min(1.92,d*.91);
          a.lift+=clamp(height-a.lift,-dt*1.68,dt*2.3);
        }else if(insect)a.lift=1.4+.21*sin(3.3*t);
      }
    }
    function tick(dt){
      gather(dt);
      m.study=max(0,m.study-dt);
      for(const a of rare)observe(a,dt);
      if(!h.layout.length)return;
      for(const q of h.layout){
        if(q.kind!=='plant')continue;
        const a=m.plants[q.key]??=fresh();
        if(l.rain>.47||h.repaired&&h.spin>0)a.water=1;
        if(a.age>=1)continue;
        const sunlight=q.cap?night()||l.rain>.31:!night();
        a.age=min(1,a.age+dt*(sunlight?.015:.003)*min(1,a.water*2.4));
        a.water=max(.047,a.water-dt*.005);
        if(a.age===1&&!a.bloomed){
          a.bloomed=true;h.stock[2]++;
          if(dist(g,q)<11){send('burst',q,'pink',9);cue(q.label+'成熟了，收下一朵花。');}
          save();
        }
      }
    }
    function visit(n,run){
      if(!full()||l.clock>350||l.rain>.5||dist(g,station)>15||!['Kid','Traveler'].includes(n.key))return;
      const kid=n.key==='Kid';
      if(kid&&!count(0)||n.visitDay===day())return;
      return run('museum',pos(kid?-34.1:-31.25,22.35),kid?'趴在鱼缸边看鱼':'画下新展品',kid?'bend':'cast',8);
    }
    function arrived(n,q){
      n.visitDay=day();m.visits++;
      if(dist(n,g)<9)send('say',n,n.key==='Kid'?'它刚刚摇尾巴了！':'这页画册终于有颜色了。');
    }
    function snapshot(){
      return {repaired:m.repaired,specimens:m.specimens,relics:m.relics,hat:m.hat,scarf:m.scarf,visits:m.visits,host:m.host,
        plants:Object.entries(m.plants).map(([id,a])=>[id,a.water,a.age,a.bloomed]),records:m.records.map(q=>({...q}))};
    }
    function restore(q){
      if(!q)return;
      m.repaired=clamp(q.repaired|0,0,2);m.specimens=q.specimens&15;m.relics=q.relics&255;
      m.host=q.host===day()?day():-1;m.visits=max(0,q.visits|0);
      for(const type of ['hat','scarf'])m[type]=usable(type,q[type]|0)?q[type]|0:0;
      if(Array.isArray(q.plants))for(const row of q.plants){
        if(!Array.isArray(row))continue;
        const [id,w,a,b]=row;
        if(!/^plant\d+$/.test(id)||!h.recipe(id)||!Number.isFinite(w+a))continue;
        m.plants[id]={water:clamp(w,0,1),age:clamp(a,0,1),bloomed:!!b};
      }
      if(Array.isArray(q.records))for(const a of q.records.slice(0,12)){
        if(!a||!T.fishNames[a.species]||!colors[a.color]||!Number.isInteger(a.cm)||a.cm<1||a.cm>99||
          !['place','phase','weather'].every(k=>typeof a[k]==='string'&&a[k].length<35))continue;
        m.records.push({...a,day:max(1,a.day|0)});
      }
    }
    return Object.assign(m,{wear,hatNames,scarfNames,usable,day,goals,names,count,record,full,visit,arrived,actions,use,
      guests,tick,save:snapshot,restore,party:()=>!!built('patio')&&m.host===day()});
  };
})(globalThis.Trail);
