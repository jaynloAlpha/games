(function(T){
  'use strict';
  const $=id=>document.getElementById(id),sound=HonkSound,icons=HonkIcons;
  const cover=location.search.includes('cover=1');
  let playing=false,paused=false,view,noticeUntil=0,stepIndex=0;
  const photos=new Map(),keys=new Set(),touch=new Map();
  let stick=null,quiet=false,pinch=null,goal=null;
  const game=T.newGame(event),g=game.goose;
  let held=null,hover=null;
  function tip(words,duration=1.65){
    $('notice').textContent=words;$('notice').hidden=false;noticeUntil=game.time+duration;
  }
  function mark(){
    $('book').animate([{transform:'rotate(0)'},{transform:'rotate(-19deg) scale(1.3)'},{transform:'rotate(11deg)'},{transform:'rotate(0)'}],{duration:560});
    $('book').classList.add('unread');
  }
  function event(kind,p,value){
    if(kind==='base'){collection(true);return;}
    if(kind==='save'){save();return;}
    if(kind==='secret'){mark();sound.stamp();save();return;}
    if(kind==='win'){
      mark();view.burst(g,'gold',9);sound.stamp();save();
      if(game.done.size===4)showPhoto('第一张山谷明信片');
    }
    if(kind==='complete')showPhoto('七区通关 · 山谷捣蛋大师');
    if(kind==='burst')view.burst(p,value);
    if(kind==='sound')sound[p]?.(p==='honk'?g.streak:undefined);
    if(kind==='move')view.move(p);
    // Limit unsolicited text to instructions that have no visible equivalent yet.
    if(kind==='tip'&&/再靠近|先把水壶|放高|高处|先游到|收集一件|过不去/.test(p))tip(p);
    if(kind==='tip'&&p.startsWith('收藏了'))mark();
  }
  function showPhoto(title){
    requestAnimationFrame(()=>{
      photos.set(title,view.postcard());mark();sound.happy();
      try{localStorage.setItem('clayplay.honktrail.save.v1',JSON.stringify({postcards:1}));}catch{}
    });
  }
  function panel(title,html){
    paused=true;$('uses').hidden=true;release();$('panel-title').textContent=title;$('content').innerHTML=html;
    $('overlay').hidden=false;$('close').focus();
  }
  function close(){$('overlay').hidden=true;paused=false;input();}
  $('close').onclick=close;
  $('overlay').onclick=e=>{if(e.target===$('overlay'))close();};
  const L=game.life,saveKey='clayplay.honktrail.valley.2';
  let restored=false,canSave=true,resetting=false,lastSave=-1,lastBeat=-1;
  try{restored=game.restore(JSON.parse(localStorage.getItem(saveKey)));}catch{canSave=false;}
  function save(){
    if(!playing||resetting)return;
    try{localStorage.setItem(saveKey,JSON.stringify(game.save()));lastSave=game.time;}
    catch{if(canSave)tip('浏览器没有存储空间，这一局只能暂时保留');canSave=false;}
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){release();save();}});
  let page=0;
  function section(title){
    panel(title,'<div class="tabs"></div><div id="pages"></div>');
    $('overlay').querySelector('.panel').scrollTop=0;
    const buttons=[['任务 '+game.done.size+'/'+T.jobs.length,()=>journal(page)],['秘密 '+L.stamps.size+'/'+T.secrets.length,secrets],['收藏 '+L.memories.size+'/'+L.treasures.length,()=>collection(false)]];
    if(photos.size)buttons.push(['明信片',()=>{
      section('旅途相册');
      for(const [title,src] of photos){
        const img=document.createElement('img');img.src=src;img.alt=title;
        const p=document.createElement('p');p.textContent=title;$('pages').append(p,img);
      }
    }]);
    buttons.forEach(([label,click],i)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=click;
      if(i===['捣蛋手册','秘密印章','芦苇收藏册','旅途相册'].indexOf(title))b.className='current';
      $('content').querySelector('.tabs').append(b);
    });
  }
  function journal(area){
    page=(area+T.areas.length)%T.areas.length;
    section('捣蛋手册');
    const jobs=T.jobs.filter(j=>j[5]===page);
    $('pages').innerHTML='<div class="turn"><button id="prev" aria-label="上一页">‹</button><strong>'+T.areas[page][0]+'　'+jobs.filter(j=>game.done.has(j[0])).length+' / '+jobs.length+'</strong><button id="next" aria-label="下一页">›</button></div><div class="grid"></div><p class="fine">第 '+(page+1)+' / 7 页　·　点任务跟随金色光点，再点一次取消</p>';
    $('prev').onclick=()=>journal(page-1);$('next').onclick=()=>journal(page+1);
    for(const [id,name,desc,item,site] of jobs){
      const b=document.createElement('button'),done=game.done.has(id);
      b.className='quest'+(done?' done':game.tracked===id?' active':'');
      b.innerHTML='<strong>'+(done?'✓ ':game.tracked===id?'➜ ':'○ ')+name+(id==='picnic'?' '+L.food.size+'/6':'')+'</strong><small>'+desc+'</small>';
      const sticker=document.createElement('img');
      sticker.className='sticker';sticker.alt='';sticker.src=view.stamp(item||site);
      b.append(sticker);
      b.onclick=()=>{game.track(game.tracked===id||done?null:id);close();save();};
      $('pages').querySelector('.grid').append(b);
    }
  }
  function secrets(){
    section('秘密印章');
    $('pages').innerHTML='<p>我的称号　<b>'+L.title()+'</b>　·　探索 '+L.seen.size+' / 7 区</p><div class="grid">'+
      T.secrets.map(([id,name,desc])=>'<div class="quest '+(L.stamps.has(id)?'done':'')+'"><strong>'+(L.stamps.has(id)?'✓ '+name:'？ 未发现')+'</strong><small>'+desc+'</small></div>').join('')+'</div>';
  }
  function collection(base=false,slot=Math.max(0,L.slots.indexOf(null))){
    if(!base)section('芦苇收藏册');
    else panel('芦苇鹅窝','<div id="pages"></div>');
    const p=$('pages');
    if(base){
      p.innerHTML='<p>先选一个位置，再选下方收藏品。摆放会自动记住。</p><div class="slots"></div>';
      L.slots.forEach((id,j)=>{
        const b=document.createElement('button');b.textContent=(j+1)+' '+(L.find(id)?.label||'空位');
        if(j===slot)b.className='current';b.onclick=()=>collection(true,j);p.querySelector('.slots').append(b);
      });
      if(!L.memories.size)p.innerHTML+='<p>附近有发亮的纪念品，捡一件再来吧。</p>';
      for(const id of L.memories){
        const b=document.createElement('button');b.textContent=L.find(id).label;
        const icon=document.createElement('img');icon.className='token';icon.alt='';icon.src=view.stamp(L.find(id).shape);b.prepend(icon);
        b.onclick=()=>{L.decorate(id,slot);save();close();tip('已摆在第 '+(slot+1)+' 个位置');};p.append(b);
      }
      if(!L.memories.size){
        const b=document.createElement('button');b.textContent='去找最近的一件';b.onclick=()=>{close();game.go(L.treasures.reduce((a,c)=>T.dist(g,a)<T.dist(g,c)?a:c),true);};p.append(b);
      }
      const rest=document.createElement('button');rest.textContent='在鹅窝小睡一会儿';
      rest.onclick=()=>{close();game.rest();save();tip('睡醒啦！现在是'+L.period+'，天气'+L.weather);};
      p.append(document.createElement('br'),rest);
      return;
    }
    p.innerHTML='<p>每区有七种纪念品。点未收齐的区域就会出发寻宝。</p><div class="grid"></div><button class="gold" id="home">去鹅窝布置收藏</button>';
    $('home').onclick=()=>{close();game.go(game.sites.nest,true);};
    T.areas.forEach(([name],a)=>{
      const b=document.createElement('button'),group=L.treasures.filter(o=>o.a===a),todo=group.filter(o=>!L.memories.has(o.id));
      b.className='quest'+(!todo.length?' done':'');b.innerHTML='<strong>'+name+'　'+(group.length-todo.length)+'/7</strong><small>'+group.map(o=>L.memories.has(o.id)?T.treasures[o.kind][0]:'·').join(' ')+'</small>';
      b.onclick=()=>{if(todo.length){close();game.track(null);game.go(todo[0],true);tip('去寻找'+todo[0].label);}};
      p.querySelector('.grid').append(b);
    });
  }
  $('book').onclick=()=>{$('book').classList.remove('unread');journal(game.tracked?T.jobs.find(j=>j[0]===game.tracked)[5]:T.area(g));};
  function atlas(){
    panel('山谷地图','<canvas id="map" width="912" height="624" aria-label="点地图上的目的地行走"></canvas><div id="places"></div><p>白点是你，橘点是居民，黄点是追踪目标。也可以点地图走动。</p>');
    const map=$('map'),c=map.getContext('2d');
    c.scale(12,12);c.translate(38,26);c.fillStyle='#accc75';c.fillRect(-38,-26,76,52);
    function spot(x,z,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();
    }
    c.lineWidth=3.94;c.strokeStyle='#5aafc6';c.beginPath();
    for(let z=-27;z<=27;z+=.25)c.lineTo(T.stream(z),z);c.stroke();
    for(const z of T.crossings){
      c.fillStyle='#ebca82';c.fillRect(-38,z-.63,76,1.26);
      c.fillStyle='#945637';c.fillRect(T.stream(z)-3,z-1,6,2);
    }
    for(const o of game.map.decor){
      if(o.model.startsWith('Tree'))spot(o.x,o.z,.82,'#53895b');
      if(['Barn','Clock','Cottage','Cafe','Mill'].includes(o.model)){c.fillStyle='#c55e39';c.fillRect(o.x-2,o.z-1.55,4,3);}
    }
    for(const n of game.npcs)spot(n.x,n.z,.65,'#ff6728');
    c.fillStyle='#5aafc6';c.beginPath();c.ellipse(-4,22.56,8.45,4.72,0,0,2*Math.PI);c.fill();
    const target=game.guide();if(target){spot(target.x,target.z,1.12,'#924828');spot(target.x,target.z,.86,'#ffdd52');}
    c.font='bold 1.76px "Microsoft YaHei",sans-serif';c.textAlign='center';
    T.areas.forEach(([name,x,z],a)=>{
      c.lineWidth=.38;c.strokeStyle='#fff9dd';c.strokeText(name,x,z-2.6);c.fillStyle='#274839';c.fillText(name,x,z-2.6);
      const b=document.createElement('button');b.textContent='去'+name;
      b.onclick=()=>{close();game.go({x,z});tip(T.areas[a][0]+'　·　'+T.areas[a][4]);};
      $('places').append(b);
    });
    spot(g.x,g.z,1.1,'#20433c');spot(g.x,g.z,.83,'white');
    map.onclick=e=>{
      const r=map.getBoundingClientRect();close();game.go({x:76*(e.clientX-r.left)/r.width-38,z:52*(e.clientY-r.top)/r.height-26});
    };
  }
  $('atlas').onclick=atlas;
  $('settings').onclick=()=>{
    panel('山谷小贴士','<p>点地面走路，点目标互动。白色微光提示附近的物品，金色光点指向手册中选定的目标。<br>手指在左半屏拖动，推到底就能跑。按住展翅再嘎叫，可以吓退面前的人。水中点同一键潜水。</p><p>方向键或 WASD 移动，Shift 冲刺，X 切换轻步，E 互动，空格嘎叫。F 展翅或潜水，C 查看手中物品的用途，M 地图，Q 手册。滚轮或双指缩放。</p><p>'+L.period+' · '+L.weather+'　已探索 '+L.seen.size+'/7 区　·　'+(canSave?'本机自动存档':'仅本次有效')+'</p><button id="restart">重新开始</button><button class="gold" id="back">继续玩</button>');
    $('restart').onclick=()=>{panel('重开这次探险？','<p>此浏览器的任务、秘密印章和收藏会清空。</p><button id="again">确定重开</button><button id="cancel">取消</button>');$('again').onclick=()=>{resetting=true;try{localStorage.removeItem(saveKey);}catch{}location.reload();};$('cancel').onclick=close;};
    $('back').onclick=close;
  };
  function release(){
    dragId=null;L.brace(false);$('stick').classList.remove('moving');keys.clear();stick=null;touch.clear();pinch=null;$('stick').firstElementChild.style.transform='';
    game.walk(0,0);
  }
  function input(){
    let dx=stick?.x||0,dz=stick?.z||0;
    dx+=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    dz+=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    const c=Math.cos(T.bearing),s=Math.sin(T.bearing);
    game.walk(dx*c+dz*s,dz*c-dx*s,keys.has('ShiftLeft')||keys.has('ShiftRight')||stick?.run,quiet);
  }
  window.addEventListener('blur',release);
  for(const type of ['pointermove','pointerdown'])window.addEventListener(type,()=>$('play').classList.remove('keyboard'));
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!$('uses').hidden){$('uses').hidden=true;return;}
    if(e.code==='Escape'&&paused){close();return;}
    if(!playing||paused||e.ctrlKey||e.metaKey||e.altKey)return;
    $('play').classList.add('keyboard');
    if(e.code==='KeyX'&&!e.repeat)$('quiet').click();
    if(['KeyQ','KeyM','Space','KeyE','KeyF','KeyC'].includes(e.code)){
      e.preventDefault();if(e.repeat)return;
      if(e.code==='KeyC')cargo();else if(e.code==='KeyF')L.brace(true);else if(e.code==='Space')game.honk();else if(e.code==='KeyE')game.use();
      else if(e.code==='KeyQ')$('book').click();else atlas();
      return;
    }
    if(e.code.startsWith('Arrow'))e.preventDefault();
    keys.add(e.code);input();
  });
  window.addEventListener('keyup',e=>{if(e.code==='KeyF')L.brace(false);keys.delete(e.code);input();});
  const pad=$('stick'),canvas=$('valley');
  function drag(e){
    const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
    const l=Math.hypot(x,z),k=Math.min(r.width*.33/(l||1),1);
    pad.firstElementChild.style.transform='translate('+x*k+'px,'+z*k+'px)';
    stick=l>6?{x:x/l,z:z/l,run:l>r.width*.32}:null;input();
  }
  let dragId=null;
  function stopStick(){
    dragId=null;stick=null;pad.classList.remove('moving');
    pad.firstElementChild.style.transform='';input();
  }
  function nearbyAt(e){
    let nearest=null,d=matchMedia('(pointer:coarse)').matches?38:28;
    const target=game.guide();
    for(const p of game.actions()){
      if(p!==target&&T.dist(p,g)>14)continue;
      for(const h of [p.h||.22,(p.h||.3)*.56,(p.h||.56)+.61]){
        const pt=view.screen(p,h),q=Math.hypot(e.clientX-pt.x,e.clientY-pt.y);
        if(!pt.behind&&q<d){nearest=p;d=q;}
      }
    }
    return nearest;
  }
  canvas.onpointerdown=e=>{
    if(!playing||paused||e.button!==0)return;
    $('uses').hidden=true;canvas.setPointerCapture(e.pointerId);
    touch.set(e.pointerId,{x:e.clientX,z:e.clientY});
    if(touch.size===2){stopStick();pinch=T.dist(...touch.values());}
  };
  canvas.onpointermove=e=>{
    if(!playing||paused)return;
    const down=touch.get(e.pointerId);
    if(!down){if(e.pointerType==='mouse')hover=nearbyAt(e);return;}
    if(pinch!==null){
      if(touch.size===2){
        touch.set(e.pointerId,{x:e.clientX,z:e.clientY});
        const l=T.dist(...touch.values());view.scale(pinch/Math.max(1,l));pinch=l;
      }return;
    }
    if(dragId===null&&down.x<innerWidth*.56&&Math.hypot(e.clientX-down.x,e.clientY-down.z)>10){
      dragId=e.pointerId;pad.classList.add('moving');
      put(pad,down.x-pad.offsetWidth*.5,down.z-pad.offsetHeight*.5);
    }
    if(dragId===e.pointerId)drag(e);
  };
  canvas.onpointerleave=()=>{hover=null;};
  canvas.onpointercancel=()=>{stopStick();touch.clear();pinch=null;};
  canvas.onpointerup=e=>{
    const down=touch.get(e.pointerId);touch.delete(e.pointerId);
    if(e.pointerId===dragId){stopStick();return;}
    if(pinch!==null){if(!touch.size)pinch=null;return;}
    if(!down||!playing||paused)return;
    const nearest=nearbyAt(e);
    if(nearest)game.go(nearest,true);else game.go(view.ground(e.clientX,e.clientY));
  };
  canvas.onwheel=e=>{if(playing&&!paused){e.preventDefault();view.scale(e.deltaY>0?1.12:.89);}};
  $('quiet').onclick=()=>{quiet=!quiet;$('quiet').classList.toggle('on',quiet);input();};
  function cargo(){
    const item=g.holding;if(!item)return;
    const strip=$('uses');strip.hidden=!strip.hidden;
    if(strip.hidden)return;
    strip.replaceChildren();
    for(const p of game.actions().filter(p=>p.id!=='gate')){
      const b=document.createElement('button');b.textContent=p.label;
      if(p===game.guide())b.className='current';
      b.onclick=()=>{strip.hidden=true;if(g.holding===item)game.go(p,true);};strip.append(b);
    }
    const put=document.createElement('button');put.textContent='放下';
    put.onclick=()=>{strip.hidden=true;game.releaseItem();save();};strip.append(put);
  }
  $('cargo').onclick=cargo;
  const wing=$('skill');
  wing.onpointerdown=e=>{
    if(e.button!==0)return;
    wing.setPointerCapture(e.pointerId);L.brace(true);
  };
  wing.onlostpointercapture=wing.onpointercancel=()=>L.brace(false);
  wing.onclick=e=>{if(e.detail===0)L.ability();};
  $('honk').onclick=()=>game.honk();$('use').onclick=()=>game.use();
  $('mute').innerHTML=sound.isMuted()?icons.soundOff:icons.soundOn;
  $('mute').onclick=()=>{sound.toggle();$('mute').innerHTML=sound.isMuted()?icons.soundOff:icons.soundOn;};
  $('pointer').onclick=()=>{if(goal)game.go(goal,game.actions().includes(goal));};

  function put(el,x,y){
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
  }
  function label(id,words){if($(id).textContent!==words)$(id).textContent=words;}
  function hud(){
    const w=innerWidth,h=innerHeight,list=game.actions(),target=game.guide();
    if(held!==g.holding){
      held=g.holding;$('uses').hidden=true;$('cargo').hidden=!held;
      if(held){$('cargo').innerHTML=icons[held.id]||held.label;$('cargo').title=held.label+' · 用途 C';}
    }
    const close=game.nearest(list,target);
    label('skill',T.wet(g.x,g.z)&&!L.ride?'潜水':L.braced?'威慑':'展翅');
    wing.classList.toggle('spread',L.braced);
    const commands={keep:'收集',call:'嘎！',flap:'展翅',duck:'钻过',step:'踩踏',push:'推动',base:'布置',ride:'乘船',open:'开门',ring:'摇铃',dive:'潜水'};
    label('use',L.ride?'下船':!g.holding&&close?.verb?commands[close.verb]:close?.id==='gate'?'开门':g.holding?(close?'交付':'放下'):close?(close.model?'叼起':close.id==='pump'?'开水':'嘎！'):'叼起');
    $('use').classList.toggle('on',!!close||!!g.holding);
    if(game.time>noticeUntil)$('notice').hidden=true;
    const hot=hover&&list.includes(hover)&&T.dist(g,hover)<9?hover:null;
    // Only mark the actual interaction or a deliberate hover.
    const near=hot||close;
    goal=target||(g.holding?list.filter(p=>p.id!=='gate'&&T.dist(g,p)<6).sort((a,b)=>T.dist(g,a)-T.dist(g,b))[0]:null);
    view.hint(near,goal);
    const arrow=$('pointer');arrow.hidden=!target;
    if(target){
      const pt=view.screen(target,(target.h||.56)+.61);
      const dx=(pt.x-w/2)*(pt.behind?-1:1),dy=(pt.y-h/2)*(pt.behind?-1:1);
      const k=Math.min(1,(w/2-37)/Math.max(1,Math.abs(dx)),(h/2-78)/Math.max(1,Math.abs(dy)));
      const edge=k<1;
      arrow.classList.toggle('edge',edge);
      // Let taps through to the world when an action button covers this location.
      const behindPanel=dx*k>w/2-236&&dy*k>h/2-158;
      arrow.hidden=behindPanel&&!edge;
      if(behindPanel&&edge){put(arrow,w-42,h-178);}
      else put(arrow,w/2+dx*k,h/2+dy*k);
      arrow.style.setProperty('--dir',Math.atan2(dy,dx)+'rad');
      arrow.setAttribute('aria-label','前往'+(target.label||'花丛'));
    }
  }
  $('start').onclick=()=>{
    sound.init();playing=true;$('intro').hidden=true;$('play').hidden=false;
    view.render(0,false,false);
    if(!canSave)tip('浏览器无法保存进度');
  };
  async function boot(){
    view=await T.view(canvas,game);
    if(cover)$('intro').hidden=true;
    $('start').disabled=false;$('start').textContent=restored?'继续冒险 · '+game.done.size+'/'+T.jobs.length:'进山捣蛋';
    let last=performance.now();
    function frame(now){
      requestAnimationFrame(frame);
      let dt=Math.min(.12,(now-last)*.001);last=now;
      if(paused||document.hidden)return;
      if(playing){
        for(let t=dt;t>0;t-=1/40)game.tick(Math.min(t,1/40));
        const j=Math.floor(g.stride/Math.PI);
        if(j!==stepIndex){
          stepIndex=j;
          if(!quiet)sound.step(j%2,T.wet(g.x,g.z)||L.rain>.4?'water':T.bridge(g.x,g.z)||T.dock(g.x,g.z)?'wood':T.dist(g,game.sites.spring)<3.8?'stone':'grass');
        }
        const beat=Math.floor(game.time*3.6);
        if(beat!==lastBeat){lastBeat=beat;sound.music(T.area(g),beat,game.npcs.some(n=>n.mode==='chase'),L.rain>.4);}
        if(game.time-lastSave>=4)save();
      }
      view.render(dt,!playing,cover);if(playing)hud();
    }
    requestAnimationFrame(frame);
  }
  boot().catch(e=>{
    console.error(e);$('start').textContent='加载失败，点击重试';$('start').disabled=false;
    $('start').onclick=()=>location.reload();
  });
})(globalThis.Trail);

