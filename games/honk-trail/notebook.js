// Save facts, never images, in the portable game save. The photo shelf is
// slot-local and optional. A full browser quota must not block progression.
(function(T){
  'use strict';
  const W=T.wild,{dist,pos,clamp}=T;
  T.notebook=function({g,l,e,npcs,clock,send}){
    const cards=new Map(),pending=[],visitorNames=['Kid','Gardener','Gran','Ranger','Farmer','Traveler'];
    const titles=['水族廊','蝴蝶温室','种子庭院','遗迹复原厅','矿物厅','恶作剧小剧场'];
    const book={cards,titles,visitorNames,pending,style:0,guest:-1,opened:0,showcase:[0,0,0,0,0,0],trace:0};
    const nearby=()=>npcs.find(n=>dist(g,n)<3)?.name;
    function note(key,title,how,amount=0,group=-1){
      const old=cards.get(key);
      if(old&&amount<=old.amount)return;
      const r=l.rooms.active,c=e.cave.active;
      const place=r?.name||c?.label||W.yards?.at(g.x,g.z)?.label||W.passAt(g.x,g.z)?.label||W.inTown(g.x,g.z)?.p.label||T.zone(g);
      const buddy=e.towns.buddy;
      const who=c||r?null:buddy>=0?W.regions[buddy].name+'的伙伴':nearby();
      const card={key,title,how,place,day:l.museum.day()+1,phase:l.period,season:l.almanac.season,weather:l.weather,
        who:who||'',amount,group,shot:Date.now()};
      if(old)cards.delete(key);
      cards.set(key,card);
      // Batch simultaneous milestones into a single readback after the next render.
      if(pending.length<12)pending.push(key);
    }
    function fish(q){
      const i=q.species,v=q.variant||i,title=l.museum.colors[v]+' · '+T.fishNames[i];
      const way=l.dive?'潜入水中捕获':g.quiet?'轻步靠近后捕获':'用鹅喙捕获';
      const records=l.museum.records;
      if(!records.some(r=>r.species===i&&r.color===v&&r.cm>q.cm))
        note('fish'+i+'-'+v,title,way+' · '+q.cm+' 厘米',q.cm,0);
      if(!records.some(r=>r.cm>q.cm))note('biggest','最长的一条鱼',title+' · '+q.cm+' 厘米',q.cm);
    }
    function sample(q){
      const i=q.token%6;
      note('sample'+q.token,q.label,q.wet?'潜水找到':'在'+W.regions[Math.floor(q.token/6)].name+'采集',0,[2,1,2,1,4,3][i]);
    }
    function remember(o,cave){
      note('treasure-'+o.id,o.label,cave?'打开洞中宝箱':(o.word||'找到')+' · 带回鹅窝的纪念品',0,3);
    }
    function festival(){note('reunion','归家节的合照','在石泉广场和大家留下合影');}
    let flight=null,prev=null;
    function tick(dt){
      const c=e.cave.active;
      if(c){note('cave'+c.i,c.label,c.branch?'从另一侧的密道进入':'第一次走进洞里');return;}
      if(l.rooms.active)return;
      if(g.holding?.id==='hat')note('hat','偷帽子的那天','从旅人的头上叼走帽子',0,5);
      const n=!cards.has('chase')&&npcs.find(n=>n.mode==='chase'&&dist(g,n)<12);
      if(n)note('chase','第一次被追','追在身后的是'+n.name,0,5);
      if(e.flight){
        if(e.region===6)note('snow','越过雪线','第一次飞越雪绒峰');
        if(prev&&dist(prev,g)>Math.max(9,dt*140))flight=null;
        if(flight===null)flight=0;else flight+=dist(prev,g);
        if(!prev)prev=pos(g.x,g.z);else{prev.x=g.x;prev.z=g.z;}
      }else if(flight!==null){
        const meters=Math.round(flight);flight=prev=null;
        if(meters>5)note('flight','最远的一次飞行','连续飞行 '+meters+' 米',meters);
      }
    }
    function exhibits(i){
      const list=[...cards.values()].filter(q=>q.group===i);
      // Older saves have no weather or image metadata. Only use verified names.
      const add=(key,title,how='往日馆藏',amount=0)=>{if(!cards.has(key))list.push({key,title,how,amount});};
      if(!i)for(const q of l.museum.records)add('fish'+q.species+'-'+q.color,T.fishNames[q.species],q.place+' · '+q.cm+' 厘米',q.cm);
      if(i===1)for(const id of e.fauna.seen)if(T.wildlife.bugs.includes(id))add('bug-'+id,T.wildlife.species.get(id).name);
      for(const id of e.explore.samples)if([2,1,2,1,4,3][id%6]===i)add('sample'+id,W.album.plants[Math.floor(id/6)][id%6]);
      if(i===3){
        for(const key of l.memories)add('treasure-'+key,l.find(key)?.label||'旧物');
        for(const a of l.journeys.chapters)if(l.museum.relics&(1<<a.i))add('relic'+a.i,a.relic,a.history);
      }
      if(i===5)for(const id of l.stamps){
        const s=T.secrets.find(z=>z[0]===id);if(s)add('secret'+id,s[1]);
      }
      return list;
    }
    function stage(){
      let n=0;for(let i=0;i<6;i++)if(exhibits(i).length)n++;
      return (l.museum.full()?1:0)+(n>=2?1:0)+(n>=5?1:0);
    }
    function look(i,d=1){
      const a=exhibits(i);
      if(!a.length){send('field',['这里等着你亲自捉到的第一条鱼。','蝴蝶会在花旁停留。','带一颗旅途中找到的种子来。','洞里的旧物还在等你。','各地都有不同的矿石。','旅人有一顶特别显眼的帽子。'][i],2.4);return;}
      book.showcase[i]=(book.showcase[i]+d+a.length)%a.length;
      const v=a[book.showcase[i]];
      if(d)send('field',v.title+' · '+(v.place||v.how),2.5);
      send('sound','rustle');l.rooms.spark=.75;
      return v;
    }
    function snapshot(){
      return {cards:[...cards.values()],style:book.style,guest:book.guest,opened:book.opened,showcase:book.showcase.slice()};
    }
    function restore(data){
      if(!data)return;
      cards.clear();pending.length=0;
      for(const v of Array.isArray(data.cards)?data.cards.slice(0,375):[]){
        if(!v||typeof v.key!=='string'||!/^[-A-Za-z0-9_]{1,52}$/.test(v.key))continue;
        if(!['title','how','place','phase','season','weather','who'].every(k=>typeof v[k]==='string'&&v[k].length<120))continue;
        if(!Number.isFinite(v.amount+v.day)||!Number.isInteger(v.group)||v.group< -1||v.group>5)continue;
        cards.set(v.key,{...v});
      }
      book.guest=clamp(data.guest|0,-1,9);book.style=clamp(data.style|0,0,2);book.opened=data.opened&63;
      book.showcase=book.showcase.map((_,i)=>clamp(data.showcase?.[i]|0,0,375));
    }
    return Object.assign(book,{fish,note,sample,remember,festival,tick,exhibits,stage,look,save:snapshot,restore});
  };
})(globalThis.Trail);
