if(typeof module==='object'&&module.exports)require('./vaults.js');
// Each action is attached to a visible feature of the site. Only a solved
// site or a completed step persists. Timed actions and fly-throughs reset.
(function(T){
  'use strict';
  const W=T.wild,{abs,hypot,max}=Math;
  const controls=[
    [[0,4,'解藤'],[0,-3,'鸣叫']], [[-4,4,'轻步'],[0,-2,'扇风']],
    [[1,-2,'扳岔'],[-10,8,'鸣叫']], [[0,5,'扇风'],[0,5,'拉钟']],
    [[0,2,'潜水'],[0,2,'鸣叫']], [[-7,2,'解锚'],[11,0,'扇风']],
    [[0,9,'低飞'],[0,-9,'鸣叫']], [[-8,5,'解线'],[0,1,'扇风']],
    [[4,-1,'松闸'],[-4,4,'冲刺']], [[-4,0,'扇风'],[4,0,'开闸']],
    [[3,4,'系绳'],[3,0,'收绳']], [[-3,5,'鸣叫'],[3,5,'鸣叫']],
    [[0,4,'冲刺'],[0,4,'绞盘']], [[7,3,'引水'],[0,1,'泡汤']],
    [[-5,1,'校准'],[0,2,'鸣叫']], [[-6,3,'潜水'],[7,4,'转镜']]
  ];
  const inscriptions=[
    '老榕每长一圈，守书人便在木简上多刻一道。',
    '六角巢印里藏着第一只蜂后的翅纹。',
    '末班车的轮印旁，还留着一枚小小的鹅掌印。',
    '灯会最后一盏灯，留给翻山回家的旅人。',
    '潮水漫过钟座时，唱诗人就改用手势报时。',
    '船匠把鲸骨的弧度留在了每一条龙骨上。',
    '肋骨收拢的地方，石上刻着两种大小的足印。',
    '织工把四季的风向绣进同一匹帆布。',
    '凿穿山脊那天，两队矿工在此交换了矿灯。',
    '第一炉铜水，铸成了全城共用的火钳。',
    '大树下的约定，只取被风折断的枝条。',
    '王冠底下，碑文记下了每一位石匠的名字。',
    '冬至的日光穿过花窗，恰好落在羽尖。',
    '山泉初涌的日子，村民用竹筒把水送入雪谷。',
    '观星者用十二片羽毛，记下群星出没的方位。',
    '月圆之夜，湖的两岸各自保管着一半月光。'
  ];
  const devices=new Set(['拓印','解藤','扳岔','拉钟','解锚','解线','松闸','开闸','系绳','收绳','绞盘','引水','校准','转镜']);
  T.wonders=function({g,e,l,send,map}){
    const seen=new Set(),seals=new Set(),stage=W.front.list.map(()=>0);
    const points=controls.map((pair,j)=>pair.map(([u,v,word],step)=>{
      const p=W.front.list[j];
      return {x:p.x+u,z:p.z+v,word,label:p.label+' · '+word,step,site:j,wonderAct:true,
        range:word==='鸣叫'?3.6:word==='扇风'?3.7:word==='低飞'?3.4:2.25,h:word==='收绳'?11.6:.74};
    }));
    const marks=W.front.list.map(p=>({x:p.x+p.hall.mx,z:p.z+p.hall.mz,word:'拓印',label:p.hall.name,site:p.j,
      range:2.6,h:.36,wonderAct:true}));
    let current,entered,held=0,flight=0,trace=0,remaining=0;
    const a={seen,seals,stage,points,age:0,active:null};
    // Keep the restored deck local to this save. A second game should
    // still be able to approach the hive before the bees arrive.
    const hive=W.front.list[1],span=hive.comb;
    e.roof.combAt=(x,z)=>{
      if(stage[1]!==2||abs(z-hive.z)>span.half)return null;
      const k=Math.round(abs(x-hive.x)/span.step);
      return k<=span.last?hive.base+span.top(k)+.018:null;
    };
    const free=()=>!g.holding&&!g.minnow&&!l.ride&&!l.rooms?.active&&!e.cave.active;
    const vaults=a.vaults=T.vaults({g,e,l,send,map},free);
    function near(){
      const p=W.front.at(g.x,g.z,89);
      if(!p||!free())return;
      const optional=vaults.point(p);
      if(optional)return optional;
      const mark=marks[p.j];
      if(!e.flight&&e.roof.y===null&&!seals.has(p.j)&&T.dist(g,mark)<mark.range)return mark;
      if(stage[p.j]>=2)return;
      const q=points[p.j][stage[p.j]];
      if(q.word==='收绳'?!e.roof.on||e.roof.y<p.base+10:e.roof.on||e.flight&&p.j!==6)return;
      if(T.dist(g,q)<=q.range)return q;
    }
    function advance(p){
      const j=p.j;
      if(stage[j]>=2)return;
      seen.add(j);stage[j]++;a.active=p;a.age=0;held=flight=trace=0;
      send('burst',g,p.water?'blue':'gold',10);
      if(stage[j]===2){
        const count=stage.filter(v=>v===2).length;
        l.notebook.note('wonder'+j,p.label,p.story,0,4);
        send('reward','ruin',count===16?5:4,{zone:p.i,at:g,full:count===16});
        send('field',p.story+'　'+count+' / 16',2.65);
      }else{
        remaining=j===9?9:0;
        send('sound',p.water?'splash':'happy');
        send('field',p.hint.split(/[，。]/)[1]||p.hint,2.15);
      }
      send('save');
    }
    function actions(list){
      const q=near();
      if(q&&(q.lift||q.station!==undefined||devices.has(q.word)))list.push(q);
    }
    function use(q){
      if(!q||q!==near())return;
      if(q.lift||q.station!==undefined){g.peck=.46;vaults.use(q);return;}
      if(!devices.has(q.word))return;
      g.yaw=T.angle(g,q);g.peck=.46;
      if(q.word!=='拓印'){advance(W.front.list[q.site]);return;}
      const j=q.site,p=W.front.list[j];
      seen.add(j);seals.add(j);
      l.notebook.note('vault'+j,p.hall.name,inscriptions[j],0,3);
      const full=seals.size===marks.length;
      send('burst',q,'gold',12);
      send('reward','ruin',full?5:3,{zone:p.i,at:g,full});
      send('field',p.hall.name+' · 拓印　'+seals.size+' / '+marks.length,2.34);
      send('save');
    }
    function call(){
      vaults.call();
      const q=near();
      if(q?.word==='鸣叫'&&!l.dive)advance(W.front.list[q.site]);
    }
    function fan(){
      const q=near();
      if(q?.word!=='扇风')return false;
      l.flap=1.12;send('sound','wings');advance(W.front.list[q.site]);return true;
    }
    function tick(dt){
      a.age+=dt;vaults.tick(dt);
      const p=W.front.at(g.x,g.z,82);
      if(current!==p){held=flight=trace=0;current=p;entered=null;}
      if(remaining>0){
        remaining=max(0,remaining-dt);
        if(!remaining&&stage[9]===1){stage[9]=0;if(p?.j===9)send('field','炉火暗了，再扇一次风',1.65);}
      }
      if(!p||!free())return;
      const j=p.j,d=T.dist(p,g);
      const inside=j===12&&!e.flight&&!e.roof.on&&abs(g.x-p.x-p.hall.x)<p.hall.r&&abs(g.z-p.z+52)<13;
      if(inside&&entered!==p){
        entered=p;send('field',p.hall.name,1.84);
        if(!seen.has(j)){seen.add(j);send('save');}
      }else if(!seen.has(j)&&d<(e.flight?45:24)){
        seen.add(j);send('field',p.label,1.86);send('save');
      }
      if(d<19&&!e.flight&&!stage[j]&&a.hint!==p){a.hint=p;send('field',p.hint,3.46);}
      if(j===6&&!stage[j]){
        const v=g.z-p.z;
        if(!e.flight||e.air.low<.36||abs(g.x-p.x)>3.05||v>14||v< -10){flight=trace=0;return;}
        if(v>7){flight=1;trace=v;}
        if(flight&&v<=trace&&trace-v<2){
          trace=v;
          if(v< -6)advance(p);
        }
        return;
      }
      const q=near();
      if(!q){held=0;return;}
      switch(q.word){
        case '轻步':if(g.quiet&&!g.rush){held+=dt;if(held>.57)advance(p);}else held=0;break;
        case '泡汤':if(map.wet(g.x,g.z)&&g.speed<.61){held+=dt;if(held>2.21)advance(p);}else held=0;break;
        case '潜水':if(l.dive>0&&map.wet(g.x,g.z))advance(p);break;
        case '冲刺':if(g.rush&&g.speed>4.34)advance(p);break;
      }
    }
    function blocks(x,z,m){
      const castle=W.front.list[12];
      return stage[12]!==2&&abs(x-castle.x)<4.27+m&&abs(z-castle.z+3)<.24+m;
    }
    function save(){return {vaults:vaults.save(),seen:[...seen],seals:[...seals],stage:stage.map((v,j)=>j===9&&v===1?0:v)};}
    function restore(data){
      seen.clear();seals.clear();vaults.restore(data?.vaults);entered=current=a.active=a.hint=null;held=flight=trace=remaining=0;
      for(let j=0;j<stage.length;j++){
        const v=data?.stage?.[j];
        stage[j]=v===2||v===1&&j!==9?v:0;
        if(data?.seals?.includes(j))seals.add(j);
        if(stage[j]||seals.has(j)||data?.seen?.includes(j))seen.add(j);
      }
    }
    return Object.assign(a,{blocks,actions,near,call,fan,tick,save,restore,use});
  };
})(globalThis.Trail);
