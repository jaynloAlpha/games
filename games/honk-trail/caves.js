// A cave has its own local coordinates and a reversible room graph. The
// same open edges drive collision, touch routing, the map and the bridges.
(function(T){
  'use strict';
  const {pos,dist,clamp}=T,{sin,cos,hypot,min,max}=Math;
  const sites=[
    ['落潮水宫',58,28,'碧潮珠','潜水延长两秒','西井有一道淹没的栅栏。'],
    ['暮钟石窟',-55,-26,'鸣玉','野鸟能从更远处应答','两翼石壁各藏着半段乐句。'],
    ['乘风花窖',50,-58,'风绒果','乘风起飞时获得顺风','风从高处来，种子要回到低处。']
  ].map(([label,x,z,gift,bonus,clue],i)=>({id:'cave'+i,i,label,x,z,gift,bonus,clue,cave:true,word:'入洞',range:2.04,h:1.56}));
  const layouts=[
    {H:[0,0],L:[-11,0],J:[-11,-13],A:[0,-13],R:[12,-13],T:[12,0],V:[0,-24]},
    {H:[0,0],L:[-11,1],J:[-15,-10],A:[0,-14],R:[15,-10],T:[11,1],V:[0,-25]},
    {H:[0,0],L:[-12,-5],J:[-12,-16],A:[0,-17],R:[13,-17],T:[13,-4],V:[0,-29]}
  ];
  const cipher=[1,0,2,1];
  function rooms(i){
    return Object.entries(layouts[i]).map(([id,[x,z]])=>({id,x,z,r:id==='H'?4.85:3.53}));
  }
  function fresh(){return {flags:0,song:0,seen:1};}
  T.caves=function(g,l,e,send){
    const states=sites.map(fresh),c={sites,states,active:null,clock:0,pulse:0,opening:0};
    const done=i=>!!(states[i].flags&128),has=n=>!!(c.state.flags&n);
    function sound(key){send('sound',key);}
    function note(text){send('field',text,2.42);}
    function flag(n){c.state.flags|=n;}
    function build(site){
      c.active=site;c.state=states[site.i];c.rooms=rooms(site.i);
      c.nodes=Object.fromEntries(c.rooms.map(q=>[q.id,q]));
      c.edges=[];c.props=[];c.sequence=null;c.flash=-1;c.pulse=0;c.opening=0;
      c.seed=site.i===2&&has(8)&&!has(32);
      c.ferry=c.gust=0;c.dive=0;c.cool=0;c.last=null;
      function edge(pair,open=()=>true,type='walk'){
        const a=c.nodes[pair[0]],b=c.nodes[pair[1]],d=dist(a,b);
        c.edges.push({pair,a,b,d,x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:T.angle(a,b),open,type});
      }
      function thing(room,x,z,kind,word,key='use',tone=0){
        const base=c.nodes[room];
        c.props.push({id:room+kind+tone,x:x+base.x,z:z+base.z,kind,word,room,key,tone,range:kind==='bell'?1.54:1.93,h:1.1,cave:true});
      }
      thing('H',0,3.6,'exit','出洞');
      thing('V',0,-.8,'chest','开箱');
      if(site.i===0){
        edge('HL',()=>!has(4)||has(16),'pontoon');
        edge('LJ',()=>c.dive>0||has(1),'grate');
        edge('JA',()=>has(1),'pontoon');
        edge('AH',()=>has(2),'stairs');
        edge('HT',()=>has(4),'pontoon');
        edge('TR',()=>has(8),'wheel');
        edge('RA',()=>has(16),'stairs');
        edge('AV',()=>has(16)&&!has(4),'pontoon');
        thing('L',0,-1.49,'pool','潜过','wing');
        thing('J',-.68,-.23,'valve','引水');
        thing('A',1.24,1.18,'chain','放梯');
        thing('H',0,-1.64,'split','分水');
        thing('T',.63,-.81,'wheel','扇动','wing');
        thing('R',.51,.22,'valve','泄洪');
      }else if(site.i===1){
        edge('HL');edge('LJ',()=>has(1),'chime');edge('HT');edge('TR',()=>has(2),'chime');
        edge('JA',()=>has(16),'chime');edge('AR',()=>has(16),'chime');
        edge('HA',()=>has(16),'chime');edge('AV',()=>has(32),'chime');
        thing('L',-.66,0,'horn','唤醒','call',1);
        thing('T',.66,0,'horn','唤醒','call',2);
        thing('J',0,-.45,'score','听前句','call');
        thing('R',0,-.45,'score','听后句','call',1);
        for(let i=0;i<3;i++)thing('H',(i-1)*3.04,i===1?-2.32:-.52,'bell','应声','call',i);
        thing('A',0,-.33,'echo','合鸣','call');
      }else{
        edge('HL');edge('LJ',()=>has(1),'wind');
        edge('JA',()=>has(2)&&!has(8),'wind');
        edge('AR',()=>has(4),'wind');
        edge('RT',()=>has(8),'wind');
        edge('TH',()=>has(32)&&!c.ferry,'wind');
        edge('HA',()=>has(16),'stairs');
        edge('AV',()=>has(64)&&!c.gust,'vine');
        thing('L',-.4,-.5,'fan','扇风','wing');
        thing('J',0,-.5,'sail','转帆');
        thing('A',1.12,.21,'fan','扇风','wing');
        thing('R',.8,-.57,'pod','衔种','nip');
        thing('T',.3,.2,'basket','放种');
        thing('H',0,-1.5,'soil','播种');
      }
    }
    function room(p=g){return c.rooms.find(q=>dist(p,q)<=q.r);}
    function project(p,k){
      const u=(k.b.x-k.a.x)/k.d,v=(k.b.z-k.a.z)/k.d;
      const x=p.x-k.a.x,z=p.z-k.a.z;
      return {along:x*u+z*v,side:x*v-z*u};
    }
    function pass(x,z){
      const p={x,z};
      if(room(p))return true;
      for(const k of c.edges){
        const {along,side}=project(p,k);
        if(Math.abs(side)>1.23||along<0||along>k.d)continue;
        if(k.open()||k.type!=='pontoon'&&Math.abs(along-k.d/2)>.57)return true;
      }
      return false;
    }
    function link(p){
      const r=room(p);if(r)return r;
      for(const k of c.edges){
        const q=project(p,k);
        if(q.along>=0&&q.along<=k.d&&Math.abs(q.side)<=1.3)return q.along<k.d/2?k.a:k.b;
      }
    }
    function direct(a,b){
      const n=Math.ceil(dist(a,b)*5);
      for(let j=1;j<=n;j++)if(!pass(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n))return false;
      return true;
    }
    function route(p){
      if(!pass(p.x,p.z))return [];
      if(direct(g,p))return [pos(p.x,p.z)];
      const start=link(g),dest=link(p);
      if(!start||!dest)return [];
      const queue=[start],prev=new Map([[start,null]]);
      for(const q of queue){
        if(q===dest)break;
        for(const k of c.edges){
          if(!k.open()||k.a!==q&&k.b!==q)continue;
          const next=k.a===q?k.b:k.a;
          if(!prev.has(next)){prev.set(next,q);queue.push(next);}
        }
      }
      if(!prev.has(dest))return [];
      const path=[pos(p.x,p.z)];
      for(let a=dest;a;a=prev.get(a))path.unshift(pos(a.x,a.z));
      return path;
    }
    function actions(){
      if(!c.active)return sites.filter(p=>dist(g,p)<18);
      return c.props.filter(p=>p.kind!=='chest'||!has(128));
    }
    function nearest(){return actions().filter(p=>dist(p,g)<p.range).sort((a,b)=>dist(g,a)-dist(g,b))[0];}
    function hint(){
      const i=c.active.i;
      if(c.ferry)return '吊篮正在顺风滑向入口。';
      if(c.gust)return '花粉正沿西风道飞向花圃。';
      if(has(128))return '原路返回，或打开地图离洞。';
      if(!i)return !has(1)?'西井栅栏没入水里，靠近后潜过去。':!has(2)?'水托起浮桥，去水轮厅放下长梯。':
        !has(4)&&!has(16)?'沿梯回入口，把水分到东渠。':!has(8)?'东渠水轮缺一点风。':!has(16)?'沿东渠北上，拉开泄洪闸。':
        has(4)?'洪水退了。回入口把水送回西侧，托起北桥。':'水轮厅北面的浮桥升了。';
      if(i===1)return !has(4)?'对着西边铜号叫，去听前半句。':!has(8)?'去东边的铜号，听后半句。':
        !has(16)?'回入口，按石壁的先后顺序，对四个音一一应声。':!has(32)?'去北边穹顶，让三间厅一起回响。':'北面的石门开了。';
      return !has(1)?'西风车需要一阵翼风。':!has(2)?'往西北转帆，将风送到中庭。':
        !has(4)?'在中庭扇风，吹开东侧种荚。':!has(8)?'去东边衔起种子。':!has(32)?'穿过东侧风道，在吊篮里放下种子。':
        !has(16)?'种子送回了入口，去花圃播种。':!has(256)?'花苞缺少花粉。回西北转帆台，把帆转向南方。':
        !has(64)?'帆已朝南，回西风车扇动翅膀，把花粉吹回入口。':'穿过入口北侧的藤廊，去中庭北面的花门。';
    }
    function enter(site){
      if(g.holding||g.minnow||e.flight||e.roof.y!==null||l.ride)return;
      build(site);e.pin=null;e.detour=null;
      Object.assign(g,{x:0,z:1.63,yaw:Math.PI,route:[],speed:0});
      l.dive=l.flap=l.display=0;l.braced=false;
      sound('echo');note(site.label+' · '+site.clue);send('save');
    }
    function exit(){
      if(!c.active)return;
      Object.assign(g,{x:c.active.x,z:c.active.z+.69,yaw:0,route:[],speed:0});
      c.active=null;c.seed=false;c.opening=0;l.dive=0;l.braced=false;
      sound('wings');send('save');
    }
    function play(notes){
      c.sequence=notes;c.nextBeat=.16;c.beat=0;
    }
    function act(p=nearest(),input='use'){
      if(!c.active){
        if(p?.cave&&dist(g,p)<=p.range+.18)enter(p);
        return;
      }
      if(c.opening||c.cool>0)return;
      if(input==='call'){g.honk=.74;sound('honk');}
      if(input==='wing'){l.flap=.81;sound('wings');}
      if(!p||dist(g,p)>p.range+.18){if(input==='use')note(hint());return;}
      // A tap on an action invokes its native goose gesture.
      if(input==='use'&&p.key!=='use'){act(p,p.key);return;}
      if(input!==p.key)return;
      c.cool=.38;c.pulse=.8;c.last=p;
      if(input==='use'||input==='nip')g.peck=.38;
      if(dist(g,p)>.12)g.yaw=T.angle(g,p);
      if(p.kind==='exit'){exit();return;}
      if(p.kind==='chest'){
        if(!has(128)){c.opening=.001;sound('clatter');}
        return;
      }
      const before=c.state.flags;
      switch(p.kind){
        case 'pool':c.dive=6;l.dive=3.6;sound('splash');g.route=[pos(-11,-12)];break;
        case 'valve':flag(p.room==='J'?1:16);sound('splash');break;
        case 'chain':flag(2);sound('clatter');break;
        case 'split':
          if(has(2)){c.state.flags^=4;sound('splash');}
          break;
        case 'wheel':flag(8);break;
        case 'horn':flag(p.room==='L'?1:2);play([p.tone]);break;
        case 'score':flag(p.room==='J'?4:8);play(cipher.slice(p.tone*2,p.tone*2+2));break;
        case 'bell':
          play([p.tone]);
          if(!has(4)||!has(8)||has(16))break;
          if(cipher[c.state.song]===p.tone)c.state.song++;
          else{c.state.song=p.tone===cipher[0]?1:0;sound('drop');}
          if(c.state.song===cipher.length)flag(16);
          else if(!c.state.song)note('石壁的前句在西，后句在东。');
          break;
        case 'echo':flag(32);play(cipher);break;
        case 'fan':
          if(p.room==='L'&&has(256)&&!has(64)){flag(64);c.gust=2.52;}
          else flag(p.room==='L'?1:4);
          break;
        case 'sail':
          if(has(16))flag(256);else flag(2);
          sound('rustle');break;
        case 'pod':
          if(!has(8)){flag(8);c.seed=true;sound('pick');}
          break;
        case 'basket':
          if(c.seed){flag(32);c.seed=false;c.ferry=2.27;sound('clatter');}
          break;
        case 'soil':if(has(32)&&!c.ferry){flag(16);sound('rustle');}break;
      }
      if(c.state.flags!==before){
        if(!c.sequence)sound('chime');
        send('save');
      }else if(!['bell','score','pool'].includes(p.kind))note(hint());
    }
    function tick(dt){
      c.clock+=dt;c.pulse=max(0,c.pulse-dt);c.cool=max(0,(c.cool||0)-dt);
      if(c.ferry>0&&(c.ferry=max(0,c.ferry-dt))===0)sound('pick');
      if(c.gust>0&&(c.gust=max(0,c.gust-dt))===0)sound('happy');
      if(c.dive>0){
        c.dive=max(0,c.dive-dt);
        if(!c.dive&&Math.abs(g.x+11)<1.45&&g.z< -4&&g.z> -9)c.dive=.25;
      }
      const q=room();
      if(q)c.state.seen|=1<<c.rooms.indexOf(q);
      if(c.sequence&&(c.nextBeat-=dt)<=0){
        c.flash=c.sequence[c.beat++];c.nextBeat=.68;c.pulse=.57;
        sound('petal'+c.flash);
        if(c.beat>=c.sequence.length)c.sequence=null;
      }
      if(c.opening){
        c.opening+=dt;g.peck=max(0,.38-c.opening);
        if(c.opening>=1.18){
          flag(128);c.opening=0;sound('happy');note(c.active.gift+' · '+c.active.bonus);send('save');
        }
      }
    }
    function save(){
      return {states:states.map(s=>({...s})),inside:c.active?.i,x:g.x,z:g.z};
    }
    function restore(data){
      if(!Array.isArray(data?.states))return;
      for(const [i,s] of states.entries()){
        const q=data.states[i];if(!q)continue;
        s.flags=q.flags&511;s.seen=(q.seen&127)|1;s.song=clamp(q.song|0,0,4);
      }
      if(Number.isInteger(data.inside)&&sites[data.inside]){
        build(sites[data.inside]);
        const safe=Number.isFinite(data.x+data.z)&&pass(data.x,data.z);
        Object.assign(g,safe?pos(data.x,data.z):pos(0,1.54),{route:[],speed:0});
      }
    }
    return Object.assign(c,{pass,route,room,actions,nearest,act,tick,exit,done,has,hint,save,restore,cipher});
  };
  T.caveSites=sites;
  T.caveWall=(x,z,r)=>sites.some(p=>Math.abs(x-p.x)<3.13+r&&z<p.z-1.01+r&&z>p.z-5.24-r);
})(globalThis.Trail);
