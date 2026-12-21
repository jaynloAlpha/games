// Only the named sites and the collection are permanent. A tile may be
// evicted and rebuilt without changing its plants, keepsakes or architecture.
(function(T){
  'use strict';
  const W=T.wild,{min,max,abs,hypot,sin,cos,floor}=Math,{dist,smooth}=T;
  const titles=['东 · 悬泉水道','西 · 落叶空村','北 · 叠云钟寺','南 · 沉船渡口'];
  const relics=[[84,2],[-88,1],[10,-82],[12,81]].map(([x,z],i)=>({
    x,z,i,id:'relic'+i,relic:true,label:titles[i],base:i===3?.58:W.height(x,z)
  }));
  const names=['金翅蜂','枫叶邮戳','露水莲','卷角羊','琥珀心','夜枭','雪花','五角星',
    '麦风轮','南瓜扣','知更鸟','鸭脚印','水车','铜钥匙','云钟','船锚'];
  const colors=[0xe59727,0xe45a37,0x249e9e,0xbb723c,0xc94f21,0x268067,0x579eca,0x866ac0];
  const plants=[
    '蜜露菌 金羽雀 柚绒果 虎纹蝶 黄晶 蜜釉陶片',
    '红伞菌 枫尾雀 纸枫籽 朱砂蝶 赤玉 印泥封片',
    '水灯菌 鱼鹰羽 芦絮 水蓝蝶 水晶 贝纹瓷片',
    '奶油菇 牧笛雀 绵花籽 晚霞蝶 玫瑰石 羊角瓦',
    '砂岩菌 岩鸽羽 灯笼籽 沙金蝶 火欧泊 熔铜片',
    '松露 林鸮羽 云松果 苔纹蝶 孔雀石 松纹瓦',
    '霜伞菌 雪雀羽 冰绒籽 霜白蝶 冰石 雪釉瓷',
    '月光菇 星尾雀 蓝风籽 月影蝶 紫晶 星纹砖'
  ].map(v=>v.split(' '));
  const hints=['靠近蘑菇翻找','在树洞旁嘎叫','对着绒球扇翅','切换轻步，停在蝶花旁','冲刺擦过矿石','翻找旧陶罐'];
  // The same footprint table clears trees, flattens foundations, blocks
  // movement and locates the walls in the renderer. Keep the approach open.
  const plots=new Map(),hills=new Map(),remains=[],peaks=[];
  function index(table,p,r){
    for(let i=W.ix(p.x-r);i<=W.ix(p.x+r);i++)for(let j=W.iz(p.z-r);j<=W.iz(p.z+r);j++){
      const k=W.code(i,j);
      if(!table.has(k))table.set(k,[]);
      table.get(k).push(p);
    }
  }
  function plot(p){
    p.walls=[];
    const wall=(x,z,w,d,type)=>p.walls.push({x,z,w,d,type});
    switch(p.style){
      case 0:case 2:case 4:
        for(const x of [-7.5,-2.5,2.5,7.5])wall(x,0,.72,.96,'pier');break;
      case 1:case 3:
        wall(-4.93,-.31,2.19,1.65,'gable');wall(.38,-1.51,1.91,1.46,'broken');
        wall(5.31,.17,1.56,1.44,'tower');break;
      case 5:case 6:
        for(const x of [-2.66,2.66])wall(x,0,.57,.74,'pillar');
        for(const x of [-6.5,6.5])wall(x,-.4,1.45,1.34,'tower');break;
      case 7:
        for(const x of [-3.79,3.79])wall(x,0,.76,1.17,'arm');break;
      case 8:
        wall(-5,0,1.92,1.51,'gable');wall(5,0,1.92,1.51,'broken');
        for(const x of [-1.62,1.62])wall(x,-.62,.17,.17,'pole');break;
    }
    index(plots,p,14);remains.push(p);
  }
  for(const [j,p] of [...W.riddles,...relics].entries()){
    const style=[0,1,2,3,4,5,6,7,3,1,5,8,2,1,5,8][j];
    // Behind the clearing, never under the existing puzzle or the arrival.
    const z=p.z-(j<12?10.25:5.8);
    plot({x:p.x,z,style,j,scale:j<8?1.21:j<12?.74:1,base:j<12?T.land(p.x,z):p.base});
  }
  // Distant ridges have a climbable saddle and a second, lower shoulder.
  // Avoid towns and waterways, whose shore profiles are used for gameplay.
  function peak(x,z,h,r){
    const q={x,z,r,h,i:W.sector(x,z)};index(hills,q,r*1.4);peaks.push(q);
  }
  for(const p of W.sites){
    if(!p.scenery||!p.id.startsWith('field-d')||p.kind==='pond'||W.edge(p.x,p.z)<100||
       W.inTown(p.x,p.z,44)||W.nearby(p.x,p.z,54).some(a=>!a.scenery))continue;
    const rand=W.random(Math.round(p.x),Math.round(p.z),3867);
    const y=W.height(p.x,p.z);
    if(y<1.9)continue;
    if(rand()<[.25,.26,.1,.21,.54,.43,.67,.32][p.i]){
      const r=24+rand()*18;
      peak(p.x,p.z,r*(.35+rand()*.24),r);
    }else if(!W.traces.includes(p.kind)){
      const style=rand()<.64?p.i:floor(rand()*9);
      plot({x:p.x,z:p.z-4.36,base:y,style,scale:.61+.48*rand(),j:-1});
    }
  }
  peak(-9,-104,16,25);peak(30,-112,21,32);
  peak(94,-24,12,21);peak(-114,-11,13,22);
  const titlesHigh=['蜜色断崖','霜叶台','千湖角','逐风脊','琥珀天阶','松海屏风','雪顶天门','夜蓝山'];
  const lookouts=titlesHigh.map((label,i)=>{
    const list=peaks.filter(q=>q.i===i&&q.h>11&&W.edge(q.x,q.z)>110);
    const score=q=>q.h-.008*hypot(q.x,q.z)+.23*W.height(q.x,q.z);
    const p=list.sort((a,b)=>score(b)-score(a))[0];
    return {...p,label,id:'lookout'+i,findable:true,lookout:true,relic:true,word:'远眺',range:2.2};
  });
  const at=(x,z)=>W.code(W.ix(x),W.iz(z));
  function terrain(x,z,y){
    const key=at(x,z),ridge=hills.get(key);
    if(ridge&&y>0){
      let top=0;
      for(const p of ridge){
        const dx=(x-p.x)/p.r,dz=(z-p.z)/p.r;
        if(abs(dx)>1.35||abs(dz)>1.35)continue;
        const d=hypot(dx+.1*sin(4*dz),dz+.07*sin(5*dx));
        const second=hypot(dx-.59,dz+.19);
        const crest=max(1-smooth(.02,1,d),.66*(1-smooth(.07,.72,second)));
        top=max(top,crest*p.h);
      }
      y+=top*smooth(0,3.4,y);
    }
    const nearby=plots.get(key);
    if(nearby)for(const p of nearby){
      const dx=abs(x-p.x),dz=abs(z-p.z);
      const w=max(dx/p.scale-8.4,dz/p.scale-2.41);
      if(w<4)y+=(p.base-y)*(1-smooth(0,4,w));
    }
    if(abs(x)<110&&abs(z)<103)for(const p of relics){
      const dx=x-p.x,dz=z-p.z;
      if(abs(dx)>17||abs(dz)>17)continue;
      const d=hypot(dx,dz);
      y+=(p.base-y)*(1-smooth(7.9,16,d));
      if(p.i===3)y-=1.92*(1-smooth(.71,1.14,hypot(dx/3.96,(dz+1.43)/2.57)));
    }
    return y;
  }
  function reserve(x,z,m){
    if(lookouts.some(q=>abs(x-q.x)<4+m&&abs(z-q.z)<4+m))return true;
    if(abs(x)<104&&abs(z)<99&&relics.some(p=>hypot(x-p.x,z-p.z)<7.3+m))return true;
    const area=plots.get(at(x,z));
    return !!area&&area.some(p=>abs(x-p.x)<9*p.scale+m&&abs(z-p.z)<2.18*p.scale+m);
  }
  const chests=[[4.86,1.91],[4.32,.11],[-4.49,-2.32],[4.58,1.08]];
  function ruinWall(x,z,m){
    if(abs(x)<100&&abs(z)<92){
      // Struts and load-bearing parts, leaving the middle of each aisle clear.
      for(const p of relics){
        const u=x-p.x,v=z-p.z;
        if(abs(u)>8||abs(v)>7)continue;
        const pier=(x,z,w,d)=>abs(u-x)<w+m&&abs(v-z)<d+m;
        if(pier(...chests[p.i],.63,.42))return true;
        if(p.i===0&&(pier(-4.49,-3.63,.76,.71)||pier(4.44,-.68,.91,.55)))return true;
        if(p.i===1&&(pier(-4.46,-.57,.102,.102)||pier(-.46,-.57,.102,.102)))return true;
        if(p.i===2&&pier(u<0?-1.57:1.57,-2.16,.362,.34))return true;
      }
    }
    const area=plots.get(at(x,z));
    if(!area)return false;
    for(const p of area){
      if(abs(z-p.z)>3.5+m)continue;
      const dx=(x-p.x)/p.scale,dz=(z-p.z)/p.scale;
      for(const a of p.walls)if(abs(dx-a.x)<a.w+m/p.scale&&abs(dz-a.z)<a.d+m/p.scale)return true;
    }
    return false;
  }
  const words=['翻找','唤鸟','扇风','观蝶','撞石','拾陶'];
  function populate(cell,central){
    const finds=cell.finds=[];
    if(central)return;
    const rand=W.random(cell.i,cell.j,82264);
    for(let j=0;j<4;j++){
      // Keep the strong road axis and all settlement stage marks walkable.
      for(let attempt=0;attempt<6;attempt++){
        const x=cell.x+16*(j%2)+2.3+rand()*11.4,z=cell.z+16*floor(j/2)+2.3+rand()*11.4;
        if(!W.inside(x,z)||W.edge(x,z)<10||W.inTown(x,z,4)||reserve(x,z,1.3))continue;
        if(cell.props.some(p=>hypot(p.x-x,p.z-z)<1.92)||W.nearby(x,z,9).some(p=>!p.scenery))continue;
        const i=W.sector(x,z),wet=T.wet(x,z),k=wet?floor(rand()*6):(j+floor(rand()*6))%6;
        if(!wet&&(T.land(x,z)<.3||abs(W.cover(x,z))>.6))continue;
        const id=i*6+k;
        finds.push({x,z,i,k,id:'specimen'+W.code(cell.i,cell.j)+'_'+j,token:id,wet,
          findable:true,label:plants[i][k],word:wet?'潜寻':words[k],range:1.57,h:.58});
        break;
      }
    }
  }
  Object.assign(W,{terrain,reserve,populate,ruinWall,plots,remains,peaks,relics,lookouts,album:{names,plants,colors,hints}});
  // The lock, bill, lid and emerging enamel share this single timeline.
  T.unlatch=function(t){
    const pull=smooth(.05,.39,t)*(1-smooth(.39,.64,t));
    const rise=smooth(.39,.88,t),spring=sin((t-.88)*15)*Math.exp(-max(0,t-.88)*7);
    return {pull,lid:rise*1.94+(t>.88?.23*spring:0),glint:smooth(.56,1.02,t)*(1-smooth(1.48,1.91,t))};
  };
  T.explore=function(g,l,e,send,go){
    const badges=new Set(),samples=new Set(),solved=new Set();
    const seen=new Set();
    const f={seen,panorama:0,badges,samples,solved,display:-1,local:null,opening:null,near:[],finds:[],age:0};
    const busy=()=>!!f.opening&&f.opening.t<.65;
    const vaults=[...W.riddles,...relics].map((p,j)=>{
      const a={p,j,steps:[],flow:[0,0,0],key:0,swing:0,velocity:0,ropes:[true,true]};
      function add(x,z,word,range=1.55){
        const item={x:p.x+x,z:p.z+z,id:'vault'+j+'-'+a.steps.length,findable:true,a,word,range,h:.72};
        a.steps.push(item);return item;
      }
      const [cx,cz]=chests[j-12]||[3.72,3.06];
      a.box=add(cx,cz,'开箱',1.68);
      if(j===12)for(const x of [-2.68,0,2.68])add(x,-.84,'转闸');
      if(j===13)add(-2.61,-.57,'取匙',2.27);
      if(j===14)add(0,-2.16,'撞钟',2.42);
      if(j===15)for(const x of [-1.92,1.92])add(x,-1.43,'解缆',1.48);
      return a;
    });
    f.vaults=vaults;
    const unlocked=a=>a.j<12?e.lit.has(a.p.id):solved.has(a.j);
    const text=['三道闸共用传动杆。转动左闸会带动右闸，蓝槽朝向水流就能接通。','旧钥匙挂在晾衣绳上。扇起风，再去捡。','在钟下嘎叫。等钟摆回红线附近，再叫一声。','两根绳子系在水下。游到浮标下潜水解开。'];
    const sound=k=>send('sound',k);
    function spark(q,c='gold',n=10,h=.74){send('burst',{x:q.x,z:q.z,h},c,n);}
    function unlock(a){
      if(unlocked(a))return;
      solved.add(a.j);send('reward','ruin',4,{at:a.box,zone:a.j-12});spark(a.box,'gold',18);
      send('field','锁开了 · '+a.p.label,1.9);send('save');
    }
    function collect(q){
      if(samples.has(q.token))return;
      samples.add(q.token);spark(q,q.wet?'blue':'gold');
      const first=q.token-q.token%6;
      const regionDone=[0,1,2,3,4,5].every(j=>samples.has(first+j));
      send('reward','sample',samples.size===48?5:regionDone?3:1,{at:q,full:samples.size===48});
      send('field',q.label+'　'+samples.size+' / 48',1.63);send('save');
    }
    function inspect(q){
      if(q.wet)return '在水光处潜水';
      return hints[q.k];
    }
    function use(q){
      if(busy()||e.flight||l.ride||dist(g,q)>q.range+.19)return;
      g.yaw=T.angle(g,q);
      const a=q.a;
      if(q.lookout){
        f.panorama=f.panorama?0:6.4;
        if(f.panorama){
          g.yaw=Math.PI;
          const first=!seen.has(q.i);seen.add(q.i);spark(q,'leaf');
          send('reward','vista',first?(seen.size===8?5:3):1,{at:q,full:first&&seen.size===8});
          send('field',q.label+'　'+seen.size+' / 8',1.72);send('save');
        }
        return;
      }
      if(!a){
        if(!q.wet&&(q.k===0||q.k===5)){g.peck=.38;collect(q);}
        else send('field',inspect(q));
        return;
      }
      if(q===a.box&&unlocked(a)){
        if(badges.has(a.j)||f.opening)return;
        g.route=[];g.yaw=T.angle(g,q);f.opening={a,t:0};sound('drop');return;
      }
      if(unlocked(a))return;
      if(q===a.box){send('field',text[a.j-12]);return;}
      if(a.j===12){
        const k=a.steps.indexOf(q)-1;
        g.peck=.38;
        // One quarter turn also rotates the next gate by half a turn.
        a.flow[k]=(a.flow[k]+1)%4;
        if(k<2)a.flow[k+1]=(a.flow[k+1]+2)%4;
        spark(q,'blue',5);sound('clatter');
        if(a.flow.every(v=>v===1))unlock(a);
      }else if(a.j===13&&a.key===1){g.peck=.38;a.key=2;unlock(a);}
      else send('field',text[a.j-12]);
    }
    function actions(list){
      if(e.flight||l.ride||busy())return;
      for(const p of lookouts)if(dist(g,p)<16)list.push(p);
      for(const a of f.near){
        if(badges.has(a.j))continue;
        const open=unlocked(a);
        if(a.j<12&&!open)continue;
        a.box.word=open?'开箱':'看锁';list.push(a.box);
        if(!open)for(let i=1;i<a.steps.length;i++){
          if(a.j===15&&!a.ropes[i-1])continue;
          if(a.j===13)a.steps[i].word=a.key?'取匙':'看绳';
          list.push(a.steps[i]);
        }
      }
      for(const q of f.finds)if(!samples.has(q.token)&&dist(g,q)<15)list.push(q);
    }
    function skill(call){
      if(busy())return true;
      const a=f.local;
      if(a&&!unlocked(a)){
        const q=a.steps[1];
        if(!call&&a.j===13){
          l.spread();
          if(!a.key&&dist(g,q)<2.82){a.key=1;spark(q,'leaf');sound('drop');}
          return true;
        }
        if(call&&a.j===14&&dist(g,q)<2.84){
          if(abs(a.swing)<.39){
            a.velocity=(a.velocity<0?-1:1)*(abs(a.velocity)+2.26);
            sound('chime');spark(q,'gold',7,1.65);
          }else sound('clatter');
          return true;
        }
      }
      for(const q of f.finds)if(!q.wet&&!samples.has(q.token)&&dist(g,q)<2.16&&q.k===(call?1:2)){
        if(!call)l.spread();
        collect(q);return true;
      }
      return false;
    }
    let refX=Infinity,refZ=Infinity,still=0;
    function refresh(){
      refX=g.x;refZ=g.z;f.finds.length=0;
      for(let i=W.ix(g.x)-2;i<=W.ix(g.x)+2;i++)for(let j=W.iz(g.z)-2;j<=W.iz(g.z)+2;j++){
        const cell=W.cell(i,j);f.finds.push(...cell.finds);
      }
      f.near=vaults.filter(a=>dist(a.p,g)<35);
    }
    function tick(dt,time){
      f.age+=dt;
      f.panorama=g.speed>.25||e.flight?0:max(0,f.panorama-dt);
      if(hypot(g.x-refX,g.z-refZ)>11)refresh();
      const o=f.opening;
      if(o){
        o.t+=dt;
        if(o.t>=.55&&!badges.has(o.a.j)){
          badges.add(o.a.j);f.display=o.a.j;
          send('reward','badge',badges.size===16?5:o.a.j>=12?4:3,{at:o.a.box,full:badges.size===16,zone:o.a.j%4,priority:5});
          spark(o.a.box,'gold',21,1.08);send('save');
          send('field','获得胸针 · '+names[o.a.j]+'　'+badges.size+' / 16',2.1);
        }
        if(o.t>1.98)f.opening=null;
      }
      if(e.flight||l.ride||g.holding){f.local=null;return;}
      const a=f.near.find(a=>a.j>=12&&dist(g,a.p)<7.85)||null;
      if(a!==f.local){
        if(a&&!unlocked(a))send('field',a.p.label+' · '+['水道断流了','风吹得衣架直晃','钟声需要再响一些','水下有什么拉着浮标'][a.j-12],2.6);
        f.local=a||null;
      }
      if(a?.j===14){
        a.velocity-=dt*(9.81*a.swing+.92*a.velocity);
        a.swing+=dt*a.velocity;
        if(abs(a.swing)>.86)unlock(a);
      }
      if(a?.j===15&&!unlocked(a)&&l.dive>0&&T.wet(g.x,g.z)){
        for(let i=0;i<2;i++)if(a.ropes[i]&&dist(a.steps[i+1],g)<1.34){
          a.ropes[i]=false;sound('splash');spark(a.steps[i+1],'blue');
          if(!a.ropes.some(Boolean))unlock(a);
        }
      }
      still=g.quiet&&g.speed<.14&&!g.honk?still+dt:0;
      for(const q of f.finds){
        if(samples.has(q.token)||dist(g,q)>q.range)continue;
        if(q.wet?l.dive>0:q.k===3?still>.57:q.k===4&&g.rush&&g.speed>4.63)collect(q);
      }
    }
    function listen(){
      if(e.pin){e.aim(e.pin);return;}
      if(f.local&&!unlocked(f.local)){send('field',text[f.local.j-12]);return;}
      let q,d=19;
      for(const p of f.finds)if(!samples.has(p.token)&&dist(g,p)<d){q=p;d=dist(g,p);}
      if(q){spark(q,'gold',6);sound('pick');send('field',inspect(q),1.88);}
      else send('field','地图里可以查看附近的遗迹');
    }
    function wear(j){if(badges.has(j)){f.display=f.display===j?-1:j;send('save');}}
    function save(){return {seen:[...seen],badges:[...badges],samples:[...samples],solved:[...solved],display:f.display};}
    function restore(data){
      if(!data)return;
      for(const [key,set,limit,first] of [['seen',seen,8,0],['badges',badges,16,0],['samples',samples,48,0],['solved',solved,16,12]]){
        for(const j of Array.isArray(data[key])?data[key]:[])if(Number.isInteger(j)&&j>=first&&j<limit)set.add(j);
      }
      if(badges.has(data.display))f.display=data.display;
      if(solved.has(12))vaults[12].flow.fill(1);
      if(solved.has(13))vaults[13].key=2;
      if(solved.has(15))vaults[15].ropes.fill(false);
    }
    return Object.assign(f,{actions,tick,use,skill,save,restore,wear,unlocked,busy,listen});
  };
})(globalThis.Trail);
