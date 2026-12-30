// UI policy shared by keyboard prompts, tap targets and the touch controls.
(function(T){
  'use strict';
  const paths={
    map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
    book:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 3v18m3-10 2 2 4-5m-6 9h5"/>',
    leaf:'<path d="M4 20c3-12 5-15 16-17 0 9-2 14-13 14M3 21l12-13m-4 5 5-.3"/>',
    gear:'<path d="m10 3 1-1h2l1 1 .7 2L17 6l2-.6 1.8 2-1 2.3.4 1.9L22 13l-.6 2.6-2.5.5-1.5 1.7-.1 2.3-2.9 1-1.6-1.8h-2l-1.9 1.6L6 19.6v-2.4l-1.3-1.5-2.4-.5L2 12.6l2-1.4.5-2-1-2.1L5.3 5l2.4.9L9.5 5z"/><circle cx="12" cy="12" r="3.5"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    back:'<path d="m11 5-7 7 7 7M4 12h16"/>',
    sky:'<path d="M5 18c-3-7 4-8 6-5 6-4 4-9 2-10 9 2 10 13 2 15H5ZM2 21h10M3 7h4"/>',
    home:'<path d="m2 11 10-8 10 8m-17-2v11h14V9m-9 11v-6h4v6"/>',
    cave:'<path d="M2 20 6 8l6-5 6 5 4 12H2Zm6 0 1-7 3-3 3 3 1 7"/>',
    box:'<path d="M3 11V8q0-4 5-4h8q5 0 5 4v12H3zm0 0h18m-11 0v4h4v-4M7 4v7m10-7v7"/>',
    puzzle:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
    wing:'<path d="M3 17C4 7 15 8 21 3c0 5-3 8-8 10l5-1c0 3-4 5-8 5l3 .5c-2 4-7 3-10-.5Z"/>',
    foot:'<path d="m12 3 2.6 8L21 7l-1 10-8 3-8-3L3 7l6.4 4Z"/>'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+paths[k]+'</svg>';
  const verbs={riddle:'探看',haven:'拜访',launch:'乘风',summit:'点灯',lamp:'点灯',spring:'起飞',
    keep:'收集',call:'嘎叫',flap:'展翅',duck:'钻过',step:'踩踏',push:'推动',base:'布置',ride:'乘船',open:'开门',ring:'摇铃',dive:'潜水'};
  function describe(p){
    if(p.word)return p.word;
    if(p.kind==='stop')return p.task==='use'?'动手':'线索';
    return verbs[p.verb]||verbs[p.kind]||(p.id==='gate'?'开门':p.id==='pump'?'开水':p.model?'叼起':'嘎叫');
  }
  function action(game,near,hit){
    const {trip:e,life:l,goose:g,cave}=game;
    if(near?.skyAct||near?.yardAction||near?.wonderAct||game.rooms?.active||game.rooms?.ride||near?.saga||near?.roomAct||near?.localLife)return near?{word:near.word,object:near}:{};
    const road=e.road.current,local=e.towns.active;
    // Mirror the order in simulation.use(). Only offer an extra peck when
    // it actually does something different from the main action.
    if(cave.active&&(cave.travel||cave.opening))return {};
    if(cave.active)return {word:near?.word||'线索',object:near};
    if(e.flight&&game.frolic?.carry)return e.detour?{word:e.air?.back?'折返':'转往',object:e.detour,detour:true}:{};
    if(game.frolic?.fabric?.carried()&&!e.flight&&!e.roof.on){
      const q=game.frolic.fabric.carried(),extra=q.fruit?'抖出':'抛出';
      if(near)return {word:near.frolic?near.word:near.id==='gate'?'开门':'交付',object:near,extra};
      return {word:'放下',extra};
    }
    if(game.frolic?.tug)return {word:'松嘴'};
    if(game.frolic?.carry&&!e.roof.on)return {word:near?.word||'放下',object:near,extra:'抛出'};
    if(game.home?.held)return {word:Math.hypot(g.x-game.sites.nest.x,g.z-game.sites.nest.z)<1.17?'收回':'放下',extra:'转向'};
    if(e.roof.on)return {word:'起飞'};
    if(game.body?.grip||game.trails?.pull)return {word:'松嘴'};
    if(game.body?.brood)return {word:'起身'};
    if(game.stories?.basin.drag)return {word:'松嘴'};
    if(g.minnow)return {word:hit?.word||'放生',extra:g.minnow.cooked?hit?.word==='喂猫'?'吃烤鱼':null:'吃鱼',object:hit?.p};
    if(e.detour)return {word:e.air?.back?'折返':'转往',object:e.detour,detour:true};
    if(l.ride)return {word:'下船'};
    const extra=g.holding?'抛出':hit&&hit.type!=='site'&&(hit.type!=='item'||hit.p.loud)?hit.word:null;
    if(near){
      // With an item in the bill, actions() exposes its destinations and contextual interactions.
      const delivery=g.holding&&!near.neighbour&&!near.almanac&&near.id!=='gate';
      const word=delivery?'交付':near.field&&e.post(near)&&e.lit.has(near.id)?'地图':describe(near);
      return {word,object:near,extra:word===extra?null:extra};
    }
    if(g.holding)return {word:'放下',extra};
    const reach=game.body?.stretchTarget();
    if(reach)return {word:'够取',object:reach,extra};
    if(!road&&!local&&hit)return {word:hit.word,object:hit.p,beak:true,type:hit.type};
    if(road||local&&local.stage<2)return {word:'线索',extra};
    if(e.inside){
      if(e.pin&&g.route?.length)return {extra};
      return {word:e.pin?'续程':'查看',extra};
    }
    return {};
  }

  // A committed walking thumb and a camera thumb can coexist. Two contacts
  // before steering lock to zoom. A pinch never generates a stray tap.
  function gestures(southpaw=()=>false){
    const points=new Map();
    let walk=null,zoom=null;
    function span(){const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y);}
    function start(e,width){
      if(points.size>=2||points.has(e.pointerId))return false;
      const x=e.clientX,y=e.clientY;
      const p={x,y,x0:x,y0:y,at:e.timeStamp,edge:e.pointerType!=='mouse'&&(x<14||x>width-14),role:e.button===2?'turn':null,left:southpaw()?x>=width*.5:x<width*.5};
      points.set(e.pointerId,p);
      if(points.size===2){
        const [first]=points.values();
        first.paired=p.paired=true;
        if(walk!==null&&!p.left)p.role='turn';
        else if(first.role==='turn'&&p.left)p.role='walk';
        else{
          for(const pt of points.values())pt.role='zoom';
          zoom=Math.max(12,span());walk=null;
        }
      }
      return true;
    }
    function move(e){
      const p=points.get(e.pointerId);
      if(!p)return;
      const turn=p.x-e.clientX,tilt=e.clientY-p.y;
      p.x=e.clientX;p.y=e.clientY;
      if(zoom!==null){
        if(points.size===2){
          const d=Math.max(12,span());if(Math.abs(d-zoom)<2.75)return;
          const scale=Math.min(2,Math.max(.5,zoom/d));
          zoom=d;return {scale};
        }
        return;
      }
      const dx=p.x-p.x0,dy=p.y-p.y0,d=Math.hypot(dx,dy);
      if(!p.role&&d>(e.pointerType==='mouse'?5:9))p.role=p.left?'walk':'turn';
      if(p.role==='turn')return {turn,tilt};
      if(p.role==='walk'){
        walk=e.pointerId;
        return {dx,dy,x:p.x0,y:p.y0};
      }
    }
    function end(e,cancel=false){
      const p=points.get(e.pointerId);
      if(!p)return {};
      points.delete(e.pointerId);
      const stop=walk===e.pointerId;
      if(stop)walk=null;
      if(!points.size)zoom=null;
      return {stop,tap:!cancel&&!p.paired&&!p.edge&&!p.role&&e.timeStamp-p.at<530&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<11};
    }
    return {start,move,end,reset(){points.clear();walk=zoom=null;},get active(){return points.size>0;},get zooming(){return zoom!==null;}};
  }
  T.fieldUI={icon,action,gestures};
})(globalThis.Trail);
