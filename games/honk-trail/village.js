(function(T){
  'use strict';
  const $=id=>document.getElementById(id),sound=HonkSound,icons=HonkIcons;
  // This is a standalone game surface. Dialogs may still scroll vertically.
  const app=$('app');
  const buildId=document.querySelector('meta[name="release"]')?.content;
  const hosted=!!document.currentScript?.src;
  let localReady=false;
  function keepLocal(){
    if(!hosted||!window.isSecureContext||!('serviceWorker' in navigator))return;
    // Register after the first scene is ready. Never force-refresh a live game.
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(()=>navigator.serviceWorker.ready).then(()=>{localReady=true;}).catch(()=>{});
  }
  function clearRange(){
    const selection=window.getSelection?.();
    if(selection&&!selection.isCollapsed&&app.contains(selection.anchorNode))selection.removeAllRanges();
  }
  function suppress(ev){if(ev.cancelable)ev.preventDefault();}
  for(const type of ['selectstart','contextmenu','dragstart','gesturestart','gesturechange','gestureend']){
    app.addEventListener(type,suppress,{passive:false,capture:true});
  }
  document.addEventListener('selectionchange',clearRange);
  app.addEventListener('touchmove',ev=>{
    if(!ev.target.closest?.('.sheet,#uses')||ev.touches.length>1)suppress(ev);
  },{passive:false});
  const UI=T.fieldUI,coarse=matchMedia('(pointer:coarse)');
  for(const el of app.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',UI.icon(el.dataset.icon));
  const prefsKey='clayplay.honktrail.controls',prefs={touch:false,hints:true,sensitivity:1};
  try{
    const data=JSON.parse(localStorage.getItem(prefsKey));
    prefs.touch=data?.touch===true;prefs.hints=data?.hints!==false;
    if(Number.isFinite(data?.sensitivity))prefs.sensitivity=T.clamp(data.sensitivity,.5,1.8);
  }catch{}
  function storePrefs(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs));}catch{}}
  function mode(touch,keyboard=false){
    app.classList.toggle('touch',prefs.touch||touch);
    $('play').classList.toggle('keyboard',keyboard&&!prefs.touch);
  }
  mode(coarse.matches);
  app.addEventListener('pointerdown',e=>{
    mode(e.pointerType!=='mouse');clearRange();
  },true);
  function fit(){
    // Safari's visual viewport follows the shrinking address bar before
    // window.innerHeight changes. Keep the pointer and canvas in CSS pixels.
    const rect=window.visualViewport;
    app.style.height=Math.round(rect?.height||innerHeight)+'px';
    app.style.width=Math.round(rect?.width||innerWidth)+'px';
  }
  fit();window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  const cover=location.search.includes('cover=1');
  let playing=false,paused=false,view,noticeUntil=0,stepIndex=0;
  const photos=new Map(),keys=new Set();
  let stick=null,quiet=false;
  const gestures=UI.gestures();
  const game=T.newGame(event),g=game.goose;
  let held=null,hover=null;
  function tip(words,duration=1.65){
    $('notice').textContent=words;$('notice').hidden=false;noticeUntil=game.time+game.cave.clock+duration;
  }
  function mark(){
    $('book').animate([{transform:'rotate(0)'},{transform:'rotate(-19deg) scale(1.3)'},{transform:'rotate(11deg)'},{transform:'rotate(0)'}],{duration:560});
    $('book').classList.add('unread');
  }
  function event(kind,p,value,amount){
    if(kind==='field'){tip(p,value||2.2);return;}
    if(kind==='atlas'){worldAtlas();return;}
    if(kind==='base'){collection(true);return;}
    if(kind==='save'){save();return;}
    if(kind==='secret'){mark();sound.stamp();save();return;}
    if(kind==='win'){
      mark();view.burst(g,'gold',9);sound.stamp();save();
      if(game.done.size===4)showPhoto('第一张山谷明信片');
    }
    if(kind==='complete')showPhoto('七区通关 · 山谷捣蛋大师');
    if(kind==='burst')view.burst(p,value,amount);
    if(kind==='voice')sound.voice(p,value);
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
  const overlay=$('overlay'),sheet=overlay.querySelector('.sheet');
  let pane='',opener=null;
  const openers={map:atlas,book:()=>book(),album:()=>fieldbook(lastShelf),settings:()=>settings()};
  function panel(title,html,section='map',back=null){
    if(!paused)opener=document.activeElement;
    paused=true;release();$('uses').hidden=true;
    $('play').setAttribute('inert','');pane=section;
    for(const b of overlay.querySelectorAll('[data-pane]'))b.setAttribute('aria-pressed',b.dataset.pane===pane);
    $('panel-title').textContent=title;
    if(back){
      const b=document.createElement('button');b.className='back';b.innerHTML=UI.icon('back');
      b.setAttribute('aria-label','返回上一页');b.onclick=back;$('panel-title').prepend(b);
    }
    $('content').innerHTML=html;
    overlay.hidden=false;sheet.scrollTop=0;
    overlay.querySelector('.panel').focus({preventScroll:true});
  }
  function close(){
    overlay.hidden=true;paused=false;pane='';$('play').removeAttribute('inert');
    if(opener?.isConnected&&!opener.hidden)opener.focus({preventScroll:true});
    opener=null;input();
  }
  for(const b of overlay.querySelectorAll('[data-pane]'))b.onclick=()=>openers[b.dataset.pane]();
  $('close').onclick=close;
  overlay.onclick=e=>{if(e.target===overlay)close();};
  const L=game.life,saveKey='clayplay.honktrail.valley.2';
  let restored=false,canSave=true,resetting=false,lastSave=-1,lastBeat=-1;
  try{restored=game.restore(JSON.parse(localStorage.getItem(saveKey)));}catch{canSave=false;}
  function save(){
    if(!playing||resetting)return;
    try{localStorage.setItem(saveKey,JSON.stringify(game.save()));lastSave=game.time+game.cave.clock;}
    catch{if(canSave)tip('浏览器没有存储空间，这一局只能暂时保留');canSave=false;}
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){release();save();}});
  let page=0,lastShelf=0,unfinished=false;
  function section(title,album=false){
    const buttons=album
      ?[['山野珍藏',()=>fieldbook(lastShelf)],['芦苇收藏 '+L.memories.size+'/'+L.treasures.length,()=>collection(false)]]
      :[['任务 '+game.done.size+'/'+T.jobs.length,()=>journal(page)],['秘密 '+L.stamps.size+'/'+T.secrets.length,secrets]];
    panel(title,'<div class="tabs"></div><div id="pages"></div>',album?'album':'book');
    if(photos.size&&!album)buttons.push(['明信片',()=>{
      section('旅途相册');
      for(const [title,src] of photos){
        const img=document.createElement('img');img.src=src;img.alt=title;
        const p=document.createElement('p');p.textContent=title;$('pages').append(p,img);
      }
    }]);
    buttons.forEach(([label,click],i)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=click;
      const names=album?['山野珍藏','芦苇收藏册']:['捣蛋手册','秘密印章','旅途相册'];
      b.setAttribute('aria-pressed',i===names.indexOf(title));
      $('content').querySelector('.tabs').append(b);
    });
  }
  function fieldbook(which=0){
    if(game.cave.active)return caveBook();
    const f=trip.explore,box=W.album;
    lastShelf=which;section('山野珍藏',true);
    const page=$('pages');
    const tabs=document.createElement('div');tabs.className='shelves';
    const content=document.createElement('div');page.append(tabs,content);
    const choices=['胸针 '+f.badges.size+'/16','物藏 '+f.samples.size+'/48','登高 '+f.seen.size+'/8','生灵 '+trip.fauna.seen.size+'/'+T.wildlife.list.length];
    choices.forEach((name,i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.classList.toggle('selected',i===which);b.onclick=()=>fieldbook(i);tabs.append(b);
    });
    if(which===3){
      const note=document.createElement('p');
      note.textContent='切换轻步，在附近停一会儿就能记录。点已发现的鸟或雨蛙，听听它的声音。';
      content.append(note);
      const list=document.createElement('div');list.className='wild-album';content.append(list);
      for(const {name,zone,clue,id,notes} of T.wildlife.list){
        const known=trip.fauna.seen.has(id);
        const card=document.createElement('button'),im=document.createElement('img'),caption=document.createElement('span');
        const title=document.createElement('b'),desc=document.createElement('small');
        card.disabled=!known||!notes.length;card.className=known?'recorded':'unknown';
        im.src=view.stamp('wild/'+id);im.alt='';
        title.textContent=(known?name:'？')+' · '+W.regions[zone].name;
        desc.textContent=clue;caption.append(title,desc);card.append(im,caption);
        card.onclick=()=>sound.voice(id,1);
        list.append(card);
      }
      return;
    }
    if(which===2){
      const note=document.createElement('p');
      note.textContent='到山巅的旗杆旁停步，按 E 或点远眺，走动即可结束。';
      content.append(note);
      const grid=document.createElement('div');grid.className='leaves';content.append(grid);
      for(const p of W.lookouts){
        const b=document.createElement('button');b.textContent=(f.seen.has(p.i)?'✓ ':'')+W.regions[p.i].name+' · '+p.label;
        b.onclick=()=>{close();if(L.ride||g.holding){tip('先下船或放下东西，再出发');return;}trip.aim(p);};
        grid.append(b);
      }
      return;
    }
    if(which){
      const note=document.createElement('p');
      note.textContent='各地各有六种。水面泛光的莲花下也能潜到当地物藏。';
      content.append(note);
      const grid=document.createElement('div');grid.className='leaves';content.append(grid);
      for(const r of W.regions){
        const row=document.createElement('div'),title=document.createElement('strong');
        const found=box.plants[r.i].filter((_,k)=>f.samples.has(6*r.i+k)).length;
        title.textContent=r.name+'　'+found+'/6';row.append(title);grid.append(row);
        box.plants[r.i].forEach((name,k)=>{
          const known=f.samples.has(6*r.i+k),tag=document.createElement('span');
          tag.className=known?'known':'missing';
          tag.textContent=known?'✓ '+name:'· '+box.hints[k];row.append(tag);
        });
      }
      return;
    }
    const note=document.createElement('p');
    note.textContent='选地点出发。解开机关后到宝箱旁开箱，点已获得的胸针可以佩戴或取下。';
    content.append(note);
    const grid=document.createElement('div');grid.className='keepsakes';content.append(grid);
    for(const a of [...f.vaults.slice(12),...f.vaults.slice(8,12),...f.vaults.slice(0,8)]){
      const row=document.createElement('div'),go=document.createElement('button'),pin=document.createElement('button');
      const owns=f.badges.has(a.j),worn=f.display===a.j;
      row.style.setProperty('--dye','#'+box.colors[a.j%8].toString(16).padStart(6,'0'));
      go.textContent=a.p.label;go.title='前往 '+a.p.label;
      go.onclick=()=>{
        close();
        if(L.ride||g.holding){tip('先下船或放下东西，再出发');return;}
        trip.aim(a.p);
      };
      pin.disabled=!owns;pin.className=worn?'worn':owns?'have':'locked';
      pin.textContent=owns?(worn?'◆ ':'◇ ')+box.names[a.j]:f.unlocked(a)?'等你开箱':'未开启';
      pin.onclick=()=>{
        const top=sheet.scrollTop;
        f.wear(a.j);fieldbook();sheet.scrollTop=top;
      };
      grid.append(row);row.append(go,pin);
    }
  }
  function journal(area){
    if(game.cave.active)return caveBook();
    page=(area+T.areas.length)%T.areas.length;
    section('捣蛋手册');
    const jobs=T.jobs.filter(j=>j[5]===page);
    $('pages').innerHTML='<div class="turn"><button id="prev" aria-label="上一页">‹</button><strong>'+T.areas[page][0]+'　'+jobs.filter(j=>game.done.has(j[0])).length+' / '+jobs.length+'</strong><button id="next" aria-label="下一页">›</button></div><div class="grid"></div><p class="fine">第 '+(page+1)+' / 7 页　·　点任务标记或取消</p>';
    $('prev').onclick=()=>journal(page-1);$('next').onclick=()=>journal(page+1);
    const grid=$('pages').querySelector('.grid');
    const filter=document.createElement('button');filter.className='filter';
    filter.textContent=unfinished?'显示全部':'只看未完成';
    filter.setAttribute('aria-pressed',unfinished);
    filter.onclick=()=>{unfinished=!unfinished;journal(page);};
    $('pages').querySelector('.fine').append(filter);
    for(const [id,name,desc,item,site] of jobs){
      const b=document.createElement('button'),done=game.done.has(id);
      if(unfinished&&done)continue;
      b.disabled=done;b.setAttribute('aria-pressed',game.tracked===id);
      b.className='quest'+(done?' done':game.tracked===id?' active':'');
      b.innerHTML='<strong>'+(done?'✓ ':game.tracked===id?'➜ ':'○ ')+name+(id==='picnic'?' '+L.food.size+'/6':'')+'</strong><small>'+desc+'</small>';
      const sticker=document.createElement('img');
      sticker.className='sticker';sticker.alt='';sticker.src=view.stamp(item||site);
      b.append(sticker);
      b.onclick=()=>{
        const select=game.tracked!==id;
        game.track(select?id:null);close();save();
        if(select)tip(name+' · 已标在村图上');
      };
      grid.append(b);
    }
    if(!grid.children.length)grid.innerHTML='<p>这里的任务都完成了</p>';
  }
  function secrets(){
    section('秘密印章');
    $('pages').innerHTML='<p>我的称号　<b>'+L.title()+'</b>　·　探索 '+L.seen.size+' / 7 区</p><div class="grid">'+
      T.secrets.map(([id,name,desc])=>'<div class="quest '+(L.stamps.has(id)?'done':'')+'"><strong>'+(L.stamps.has(id)?'✓ '+name:'？ 未发现')+'</strong><small>'+desc+'</small></div>').join('')+'</div>';
  }
  function collection(base=false,slot=Math.max(0,L.slots.indexOf(null))){
    if(!base)section('芦苇收藏册',true);
    else panel('芦苇鹅窝','<div id="pages"></div>','album');
    const p=$('pages');
    if(base){
      p.innerHTML='<p>先选一个位置，再选下方收藏品。摆放会自动记住。</p><div class="slots"></div>';
      L.slots.forEach((id,j)=>{
        const b=document.createElement('button');b.textContent=(j+1)+' '+(L.find(id)?.label||'空位');
        if(j===slot)b.className='current';b.onclick=()=>collection(true,j);p.querySelector('.slots').append(b);
      });
      if(!L.memories.size)p.insertAdjacentHTML('beforeend','<p>附近有发亮的纪念品，捡一件再来吧。</p>');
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
  function book(){
    $('book').classList.remove('unread');
    journal(T.jobs.find(j=>j[0]===game.tracked)?.[5]??T.area(g));
  }
  $('book').onclick=book;
  const W=T.wild,trip=game.trip;
  let relief;
  function worldAtlas(stories=false,puzzles=false){
    const towns=trip.towns,events=towns.all.reduce((n,s)=>n+s.stage,0);
    const count=W.summits.filter(p=>trip.lit.has(p.id)).length;
    const ports=W.ports.filter(p=>trip.lit.has(p.id)).length;
    const focus=trip.pin||trip.next(g.x,g.z,245)||W.summits.filter(p=>!trip.lit.has(p.id)).sort((a,b)=>T.dist(a,g)-T.dist(b,g))[0];
    panel(puzzles?'山道谜题　'+W.riddles.filter(p=>trip.lit.has(p.id)).length+' / 12':stories?'八方人家　'+events+' / 16':'八方灯火　'+count+' / 8','<div class="journey"><div><canvas id="far-map" width="1000" height="800" aria-label="点星标寻灯，点亮后可以飞回"></canvas>'+
      '<div class="mapnote">白点是你　 ✦ 山顶大灯　 ⌂ 聚落　 · 沿途驿站</div></div><div id="routes"></div></div>','map',puzzles||stories?()=>worldAtlas():W.edge(g.x,g.z)<=0?villageAtlas:null);
    const c=$('far-map').getContext('2d'),menu=$('routes');
    if(puzzles||stories)c.canvas.setAttribute('aria-label',puzzles?'点编号前往山道谜题':'点小屋前往聚落');
    const px=x=>500+x/5,pz=z=>400+z/5;
    if(!relief){
      relief=document.createElement('canvas');relief.width=400;relief.height=320;
      const r=relief.getContext('2d'),img=r.createImageData(400,320);
      let last=0;
      for(let j=0;j<320;j++)for(let i=0;i<400;i++){
        const x=i*12.5-2500,z=j*12.5-2000,h=W.height(x,z),k=(j*400+i)*4;
        const angle=W.bearing(x,z),mix=T.smooth(.24,.76,angle%1);
        const left=W.regions[Math.floor(angle)%8].grass,right=W.regions[(Math.floor(angle)+1)%8].grass;
        const a=.82+T.clamp((h-last)*.038,-.14,.16)+.002*h;
        last=h;
        for(let n=0;n<3;n++){
          const channel=rgb=>(rgb>>(16-8*n))&255;
          const tint=h<-.27?channel(0x72b4bc):channel(left)*(1-mix)+channel(right)*mix;
          img.data[k+n]=tint*a+[35,33,23][n];
        }
        img.data[k+3]=255;
      }
      r.putImageData(img,0,0);
    }
    c.drawImage(relief,0,0,1000,800);
    function dot(p,r,col,border){
      c.beginPath();c.arc(px(p.x),pz(p.z),r,0,Math.PI*2);c.fillStyle=col;c.fill();
      if(border){c.strokeStyle=border;c.lineWidth=3;c.stroke();}
    }
    if(trip.pin)dot(trip.pin,12,'#ef873a','#fff');
    for(const p of W.ports)if(p.kind==='lamp'){
      const lit=trip.lit.has(p.id);
      dot(p,lit?8:4,lit?'#ffc83c':'#465443',lit?'#593a29':null);
    }
    c.textAlign='center';c.lineJoin='round';
    for(const r of W.regions){
      const p=W.summits[r.i],x=px(p.x),y=pz(p.z),ok=trip.lit.has(p.id);
      dot(p,22,ok?'#ffc83a':'#275645','#fff2c7');
      c.font='bold 34px sans-serif';c.fillStyle=ok?'#883d1c':'#fff5ba';c.fillText('✦',x,y+12);
      const u=T.clamp(x,78,922),v=y+(y>700?-35:54);
      c.font='bold 29px "Microsoft YaHei", sans-serif';c.lineWidth=7;c.strokeStyle='#fff0ce';
      c.strokeText(r.name,u,v);c.fillStyle='#2e493e';c.fillText(r.name,u,v);
    }
    for(const p of W.havens){
      const s=towns.all[p.i],x=px(p.x),y=pz(p.z);
      dot(p,stories?19:12,s.stage===2?'#f9c756':s.stage?'#318274':'#a44e34','#fff4cf');
      c.fillStyle='#fff8dd';c.beginPath();c.moveTo(x-10,y-1);c.lineTo(x,y-11);c.lineTo(x+10,y-1);c.fill();c.fillRect(x-7,y-1,14,8);
    }
    dot(W.home,13,'#d96036','#fff0ca');dot(g,10,'white','#193e3a');
    function travel(p){
      if(L.ride||g.holding||g.minnow)return tipAfterClose('先下船或放下嘴里的东西');
      close();
      if(trip.jump(p))return;
      trip.aim(p);
      if(p.kind==='summit')tip(p.label+' · '+W.regions[p.i].gift+'　'+Math.round(T.dist(g,p))+' 米',2.75);
    }
    function button(label,fn,cls=''){
      const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;menu.append(b);return b;
    }
    if(!puzzles&&!stories){
      button('三处洞天　'+game.cave.sites.filter(p=>game.cave.done(p.i)).length+'/3',caveBook);
      button('遗迹与宝箱　'+trip.explore.badges.size+'/16',()=>fieldbook());
    }
    const markers=[];
    function replay(p){
      if(L.ride||g.holding||g.minnow)return tipAfterClose('先下船或放下嘴里的东西');
      close();trip.road.replay(p);
    }
    if(puzzles){
      const ordered=[...W.riddles.slice(8),...W.riddles.slice(0,8)];
      $('content').querySelector('.mapnote').textContent='金色已解开　·　按序号选地点';
      for(const [i,p] of ordered.entries()){
        const solved=trip.lit.has(p.id),prefix=p.riddle<8?W.regions[p.i].name+' · ':'';
        // Separate the four village approaches at this scale.
        const x=px(p.x),y=pz(p.z);
        const [dx,dz]=[[66,0],[-66,0],[0,-64],[0,64]][i]||[0,0];
        const u=x+dx,v=y+dz;
        markers.push({u,v,p});
        c.strokeStyle='#fff7d9';c.lineWidth=4;
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
        c.beginPath();c.arc(u,v,23,0,2*Math.PI);
        c.fillStyle=solved?'#ffdd7a':'#1c5249';c.fill();c.stroke();
        c.fillStyle=solved?'#5a3725':'#fffcde';c.font='bold 27px sans-serif';
        c.fillText(i+1,u,v+9);
        button((i+1)+'　'+prefix+p.label,()=>replay(p),solved?'lit':'');
      }
      const note=document.createElement('small');note.textContent='点编号或地名出发，已解开的谜题可重玩。';menu.append(note);
    }else if(stories){
      for(const s of towns.all){
        const {p,stage}=s;
        const b=button('',()=>travel(p),stage===2?'lit place':'place');
        const job=document.createElement('small');
        job.textContent=stage===2?p.story[4]+' · 已结伴':p.story[2+stage];
        b.append(p.label+' '+stage+'/2',job);
        b.title=W.regions[s.i].name+' · '+p.story.slice(0,2).map(a=>a[1]).join('与');
      }
      const note=document.createElement('small');
      note.innerText='第一段完成可飞回，第二段解锁同行伙伴。';
      menu.append(note);
      const pals=towns.all.filter(s=>s.stage===2);
      if(pals.length){
        const row=document.createElement('div');row.className='companions';menu.append(row);
        for(const s of pals){
          const choice=button((towns.buddy===s.i?'✓ ':'')+s.p.story[4],()=>{towns.select(s.i);worldAtlas(true);},towns.buddy===s.i?'gold':'');
          row.append(choice);
        }
      }
      button('八方灯火',()=>worldAtlas());button('回石泉广场',()=>travel(W.home));
    }else{
    button('山道谜题　'+W.riddles.filter(p=>trip.lit.has(p.id)).length+'/12',()=>worldAtlas(false,true));
    button('八方人家　'+events+'/16',()=>worldAtlas(true));
    if(focus)button((trip.pin?'继续 · ':'附近 · ')+focus.label,()=>travel(focus),'gold way');
    for(const r of W.regions){
      const p=W.summits[r.i],ok=trip.lit.has(p.id);
      const b=button((ok?'◆ ':'◇ ')+p.label,()=>travel(p),ok?'lit':'');
      b.title=r.name+' · '+r.gift+' · '+r.benefit;
    }
    const note=document.createElement('small');
    note.innerText='已点亮 '+ports+' 座驿灯　拾取 '+trip.plumes.size+' 枚风羽　穿环 '+trip.chains+' 组\n点地图出发，点亮后可直接飞回。';
    menu.append(note);
    button('回石泉广场',()=>travel(W.home));button('七区地图',villageAtlas);
    }
    $('far-map').onclick=ev=>{
      const rect=$('far-map').getBoundingClientRect();
      const q=T.pos(((ev.clientX-rect.left)/rect.width-.5)*5000,((ev.clientY-rect.top)/rect.height-.5)*4000);
      const closest=list=>list.reduce((a,p)=>T.dist(p,q)<T.dist(a,q)?p:a);
      if(puzzles){
        const distance=m=>Math.hypot(px(q.x)-m.u,pz(q.z)-m.v);
        const best=markers.reduce((a,m)=>distance(m)<distance(a)?m:a);
        if(distance(best)<Math.max(31,19000/rect.width))replay(best.p);
        return;
      }
      const dest=closest(W.summits),near=closest([...W.ports,...W.havens,W.home]);
      travel(T.dist(dest,q)<164?dest:T.dist(near,q)<71?near:q);
    };
  }
  function streets(b){
    const todo=[b.p,...b.stops],r=W.regions[b.i];
    const total=b.stops.filter(p=>trip.lit.has(p.id)).length;
    panel(r.name+' · 街区地图','<div class="journey"><div><canvas id="far-map" width="950" height="712" aria-label="点街道步行，点地标到访"></canvas><div class="mapnote">白点是你　 橙点是居民　 金色地标可以飞回</div></div><div id="routes"></div></div>');
    const sheet=$('far-map'),c=sheet.getContext('2d'),menu=$('routes');
    const scale=Math.min(856/b.w,618/b.h);
    const x=u=>475+(u-b.p.x)*scale,y=v=>356+(v-b.p.z)*scale;
    const dot=(p,r,fill,stroke)=>{
      c.beginPath();c.arc(x(p.x),y(p.z),r,0,Math.PI*2);c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}
    };
    c.fillStyle='#'+r.grass.toString(16).padStart(6,'0');c.fillRect(0,0,950,712);
    c.lineCap='round';
    for(const [thick,col] of [[4,'#928454'],[3.34,'#f4d495']]){
      c.lineWidth=scale*thick;c.strokeStyle=col;
      for(const {u,v,dx,dz} of b.lines){
        c.beginPath();c.moveTo(x(u),y(v));c.lineTo(x(u+dx),y(v+dz));c.stroke();
      }
    }
    for(const q of b.ponds.concat(b.i===2?[{x:b.p.x,z:b.p.z-4.6,w:5.86,h:4.23}]:[])){
      c.fillStyle='#529faf';c.beginPath();c.ellipse(x(q.x),y(q.z),q.w*scale,q.h*scale,0,0,2*Math.PI);c.fill();
    }
    for(const q of b.trees)dot(q,1.59*scale,'#3f7751');
    for(const q of b.houses){
      c.save();c.translate(x(q.x),y(q.z));c.rotate(-q.yaw);c.scale(scale,scale);
      c.fillStyle='#97593c';c.fillRect(-q.w,-q.d,2*q.w,2*q.d);
      c.fillStyle='#c98242';c.fillRect(-q.w,-q.d,2*q.w,q.d);c.restore();
    }
    for(const q of trip.towns.streets[b.i].neighbours)dot(q,6,'#ff9555','#964329');
    const button=(label,fn,cls='')=>{
      const el=document.createElement('button');el.className=cls;el.textContent=label;
      el.onclick=fn;menu.append(el);
    };
    function walk(p){
      if(L.ride){close();tip('先下船');return;}
      close();
      if(p.field){if(!trip.jump(p))trip.aim(p);}
      else game.go(p);
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 23px Pen,Microsoft YaHei,sans-serif';
    for(const q of todo){
      const lit=trip.lit.has(q.id);
      dot(q,16,lit?'#ffcc48':'#fdf0c5','#734732');
      c.lineWidth=6;c.strokeStyle='#fff1ce';c.fillStyle='#533929';
      c.strokeText(q.label,x(q.x),y(q.z)-34);c.fillText(q.label,x(q.x),y(q.z)-34);
      button(q.label,()=>walk(q),lit?'lit':'');
    }
    dot(g,10,'white','#214832');
    const note=document.createElement('small');note.textContent=b.w+' × '+b.h+' 米　沿街发现 '+total+' / 3';menu.append(note);
    button('三处洞天',caveBook,'way');
    button('八方人家',()=>worldAtlas(true),'gold');button('远行地图',()=>worldAtlas());
    button('山道谜题',()=>worldAtlas(false,true),'way');button('遗迹与宝箱',()=>fieldbook(),'way');
    button('回石泉广场',()=>walk(W.home),'way');
    sheet.onclick=ev=>{
      const rect=sheet.getBoundingClientRect();
      const cursor=T.pos(b.p.x+((ev.clientX-rect.left)/rect.width*950-475)/scale,
        b.p.z+((ev.clientY-rect.top)/rect.height*712-356)/scale);
      walk(todo.find(o=>T.dist(o,cursor)<5.21)||cursor);
    };
  }
  function caveBook(){
    const c=game.cave;
    if(!c.active){
      panel('三处洞天','<div id="places"></div><p>选洞口乘风前往。落地后选「入洞」。洞里的变化会保留，可从地图离开。</p>','map',atlas);
      for(const site of c.sites){
        const b=document.createElement('button');
        b.textContent=(c.done(site.i)?'✓ ':'')+site.label+' · '+(c.done(site.i)?site.bonus:site.clue);
        b.onclick=()=>{
          close();
          if(g.holding||g.minnow||L.ride){tip('先放下嘴里的东西或下船');return;}
          trip.aim(site);
        };
        $('places').append(b);
      }
      return;
    }
    const i=c.active.i;
    const names=[['分水厅','西井','引水阀','水轮厅','泄洪闸','东渠','珠室'],
      ['三钟厅','西号','前句','穹顶','后句','东号','玉室'],
      ['花圃','西风车','转帆台','中庭','种荚','吊篮','花门']][i];
    const tones=c.cipher.map((h,j)=>c.has(j<2?4:8)?['西¹','中²','东³'][h]:'？');
    const song=i===1?'<p>钟上的黑点代表音高　'+tones.join('　')+'　已应 '+c.state.song+'/4</p>':'';
    panel(c.active.label,'<canvas id="map" width="780" height="584" style="max-height:50vh;width:100%;object-fit:contain" aria-label="洞内地图"></canvas><p>'+c.hint()+'</p>'+song+'<button class="gold" id="resumeCave">继续探索</button> <button id="exitCave">返回洞口</button>');
    $('resumeCave').onclick=close;
    $('exitCave').onclick=()=>{close();c.exit();save();};
    const ctx=$('map').getContext('2d'),x=p=>390+p.x*19,z=p=>490+p.z*14;
    ctx.fillStyle=['#19394a','#382b46','#203e38'][i];ctx.fillRect(0,0,780,584);
    function circle(p,r,color){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(p),z(p),r,0,2*Math.PI);ctx.fill();
    }
    for(const edge of c.edges){
      ctx.lineWidth=11;ctx.strokeStyle=edge.open()?'#e8c484':'#827677';ctx.setLineDash(edge.open()?[]:[12,9]);
      ctx.beginPath();ctx.moveTo(x(edge.a),z(edge.a));ctx.lineTo(x(edge.b),z(edge.b));ctx.stroke();
    }
    ctx.font='bold 23px sans-serif';ctx.textAlign='center';
    c.rooms.forEach((p,j)=>{
      circle(p,39,c.state.seen&(1<<j)?'#78a186':'#5b6b73');
      ctx.fillStyle='#fff5ce';ctx.fillText(names[j],x(p),z(p)+8);
    });
    circle(g,11,'#ef7842');circle(g,7,'white');
  }
  function atlas(){
    if(game.cave.active)return caveBook();
    const b=W.inTown(g.x,g.z);
    if(b&&!trip.flight)streets(b);
    else if(W.edge(g.x,g.z)>0||trip.flight)worldAtlas();
    else villageAtlas();
  }
  function villageAtlas(){
    panel('山谷地图','<div class="atlas-spread"><div><div class="parchment"><canvas id="map" width="912" height="624" aria-label="点村图行走"></canvas></div><div class="mapnote">点地名出发　·　橘点是居民</div></div><div id="places"></div></div>');
    function go(p,act,name){
      close();game.go(p,act);
      if(name)tip(name);
    }
    T.villageMap($('content').querySelector('.parchment'),game,go);
    const target=game.guide(),job=T.jobs.find(j=>j[0]===game.tracked);
    const place=(id,k,name,action,cls='')=>{
      const b=document.createElement('button');b.innerHTML=UI.icon(k);b.append(name);b.id=id;b.className=cls;
      b.onclick=action;$('places').append(b);
    };
    if(job&&target&&!trip.pin&&!target.field&&W.edge(target.x,target.z)<=0){
      place('tracked','leaf',job[1],()=>go(target,false),'way gold');
    }
    place('further','map','远行地图',()=>worldAtlas());
    place('homes','home','八方人家',()=>worldAtlas(true));
    place('caves','cave','三处洞天',caveBook);
    place('puzzles','puzzle','山道谜题',()=>worldAtlas(false,true));
    place('ruins','box','遗迹与宝箱',()=>fieldbook());
    place('launch','wing','乘风出村',()=>{
      if(L.ride||g.holding||g.minnow){tipAfterClose('先下船或放下嘴里的东西');return;}
      close();trip.aim(W.home);
    },'gold');
  }
  function tipAfterClose(text){close();tip(text);}
  $('atlas').onclick=atlas;
  function resetView(){view.resetCamera();input();}
  function settings(){
    const touch=app.classList.contains('touch');
    panel('山谷设置','<div class="options"><section><div class="option-title">声音<button id="mute"></button></div><div id="mixer"></div>'+
      '<div class="option-title">操作<button id="centre">镜头回正</button></div><div id="prefs"></div></section>'+
      '<section class="manual"><div class="option-title">随手翻一翻</div></section></div>'+
      '<div class="record">'+L.period+' · '+L.weather+'　'+(canSave?'本机自动存档':'仅本次有效')+'<br>v'+buildId+(!hosted?' · 离线单文件':localReady?' · 已缓存':'')+'</div>'+
      '<div class="footer"><button id="restart">重新开始</button><button class="gold" id="back">继续玩</button></div>','settings');
    const mute=$('mute');
    function refresh(){
      mute.textContent=sound.isMuted()?'已静音':'声音开启';
      mute.setAttribute('aria-pressed',!sound.isMuted());
    }
    refresh();mute.onclick=()=>{sound.toggle();refresh();};
    function range(id,caption,value,fn,min=0,max=100){
      const row=document.createElement('label'),slider=document.createElement('input'),number=document.createElement('span');
      row.textContent=caption;slider.type='range';slider.min=min;slider.max=max;slider.value=Math.round(value*100);
      slider.setAttribute('aria-label',caption);
      number.textContent=slider.value+'%';
      slider.oninput=()=>{number.textContent=slider.value+'%';fn(Number(slider.value)/100);};
      row.append(slider,number);$(id).append(row);
    }
    for(const [key,caption] of Object.entries({music:'音乐',world:'环境鸟鸣',action:'动作提示'})){
      range('mixer',caption,sound.volume(key),v=>sound.volume(key,v));
    }
    range('prefs','转向速度',prefs.sensitivity,v=>{prefs.sensitivity=v;storePrefs();},50,180);
    for(const [key,caption] of [['hints','近处动作提示'],['touch','始终显示触屏按键']]){
      const row=document.createElement('label'),box=document.createElement('input');
      row.textContent=caption;box.type='checkbox';box.checked=prefs[key];
      box.onchange=()=>{prefs[key]=box.checked;storePrefs();if(key==='touch')mode(coarse.matches);};
      row.append(box);$('prefs').append(row);
    }
    $('centre').onclick=()=>{close();resetView();};
    const chapters=[
      ['移动与镜头',touch?'左侧拖动行走，推远奔跑。右侧拖动转向，可以边走边看。两指同时落下捏合缩放。':'WASD 或方向键走，Shift 跑。右键拖动转向，滚轮缩放，V 回正。点地面直接走过去。'],
      ['拾取与鹅嘴','点物品走近叼起，点左上的物品看能放到哪。靠近鱼影可抓鱼，衔住后能吃、放生或带到猫旁。按住展翅再嘎叫可威慑村民。'],
      ['乘风与收翅','从地图选乘风出村。野外借风起飞，飞过屋顶时收翅落脚。在金环旁嘎叫加速，落地后可点续程。'],
      ['解谜与洞穴','靠近机关看动作，在线索处听提示。解过的山道谜题可从地图重玩。洞内地图的实线是能走的路，虚线是未通的路。'],
      ['探索与珍藏','轻步靠近动物，停下记录。遗迹开箱可得胸针，在珍藏里佩戴。村内纪念品收进芦苇收藏册，可带回鹅窝布置。'],
      ['键盘快捷键','E 互动　R 轻啄　F 展翅或潜水　空格嘎叫　X 轻步　C 物品用途　M 地图　Q 手册　B 珍藏　Esc 设置或关闭。手册左右键翻页。']
    ];
    for(const [title,copy] of chapters){
      const d=document.createElement('details');d.open=title===chapters[0][0];
      d.innerHTML='<summary>'+title+'</summary><p>'+copy+'</p>';
      $('content').querySelector('.manual').append(d);
    }
    $('restart').onclick=()=>{
      panel('重开这次探险？','<p>此浏览器的任务、秘密印章和收藏会清空。</p><button id="cancel">取消</button> <button id="again">确定重开</button>','settings',settings);
      $('again').onclick=()=>{resetting=true;try{localStorage.removeItem(saveKey);}catch{}location.reload();};
      $('cancel').onclick=settings;
    };
    $('back').onclick=close;
  }
  $('settings').onclick=settings;
  function release(){
    wingId=null;L.brace(false);keys.clear();gestures.reset();hover=null;stopStick();
  }
  function input(){
    let dx=stick?.x||0,dz=stick?.z||0;
    dx+=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    dz+=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    const c=Math.cos(T.bearing),s=Math.sin(T.bearing);
    game.walk(dx*c+dz*s,dz*c-dx*s,keys.has('ShiftLeft')||keys.has('ShiftRight')||stick?.run,quiet);
  }
  window.addEventListener('blur',release);
  window.addEventListener('orientationchange',release);
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&(e.movementX||e.movementY)&&!paused)mode(false);
  });
  const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']);
  const pages={KeyQ:'book',KeyM:'map',KeyB:'album'};
  function trapTab(e){
    const list=[...overlay.querySelectorAll('button:enabled,input,summary')].filter(b=>b.getClientRects().length);
    const i=list.indexOf(document.activeElement);
    if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===list.length-1){
      e.preventDefault();list[e.shiftKey?list.length-1:0]?.focus();
    }
  }
  window.addEventListener('keydown',e=>{
    if(!playing||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const k=e.code;
    if(k==='Escape'||pages[k]){
      e.preventDefault();if(e.repeat)return;
      if(k==='Escape'){
        if(!$('uses').hidden)$('uses').hidden=true;
        else if(paused)close();else settings();
      }else if(pane===(game.cave.active?'map':pages[k]))close();
      else openers[pages[k]]();
      return;
    }
    if(paused){
      if(k==='Tab')trapTab(e);
      if($('prev')&&['ArrowLeft','ArrowRight'].includes(k)){
        e.preventDefault();if(!e.repeat)$(k==='ArrowLeft'?'prev':'next').click();
      }
      return;
    }
    if(k==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!$('play').classList.contains('keyboard'))return;
    if(movement.has(k)){
      e.preventDefault();mode(false,true);
      if(!keys.has(k)){keys.add(k);$('uses').hidden=true;input();}
    }else if(['KeyR','Space','KeyE','KeyF','KeyC','KeyX','KeyV'].includes(k)){
      e.preventDefault();if(e.repeat)return;
      mode(false,true);
      if(k==='KeyR')game.nip();
      else if(k==='KeyC')cargo();
      else if(k==='KeyF'){keys.add(k);if(wingId===null)L.brace(true);}
      else if(k==='Space')game.honk();
      else if(k==='KeyX')$('quiet').click();
      else if(k==='KeyV')resetView();
      else game.use();
    }
  });
  window.addEventListener('keyup',e=>{
    if(!keys.delete(e.code))return;
    if(e.code==='KeyF'&&wingId===null)L.brace(false);
    input();
  });
  const pad=$('stick'),canvas=$('valley');
  let wingId=null;
  function stopStick(){
    stick=null;pad.classList.remove('moving');
    pad.firstElementChild.style.transform='';input();
  }
  function drag({x,y,dx,dy}){
    if(!pad.classList.contains('moving')){
      pad.classList.add('moving');
      const size=pad.offsetWidth,css=getComputedStyle(app);
      const inset=side=>parseFloat(css.getPropertyValue('--safe-'+side))||10;
      put(pad,T.clamp(x-size/2,inset('left'),app.clientWidth-size-inset('right')),
        T.clamp(y-size/2,inset('top'),app.clientHeight-size-inset('bottom')));
    }
    const d=Math.hypot(dx,dy),w=pad.offsetWidth,k=Math.min(w*.33/(d||1),1);
    pad.firstElementChild.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
    stick=d>6?{x:dx/d,z:dy/d,run:d>w*.32}:null;
    pad.classList.toggle('run',!!stick?.run);input();
  }
  function nearbyAt(e){
    let nearest=null,d=e.pointerType==='mouse'?23:33;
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
    if(!playing||paused||e.button!==0&&e.button!==2)return;
    if(!$('uses').hidden){$('uses').hidden=true;return;}
    hover=null;trip.explore.panorama=0;
    if(!gestures.start(e,app.clientWidth))return;
    canvas.setPointerCapture(e.pointerId);
    if(gestures.zooming)stopStick();
  };
  canvas.onpointermove=e=>{
    if(!playing||paused)return;
    const action=gestures.move(e);
    if(!action){if(e.pointerType==='mouse'&&!e.buttons)hover=nearbyAt(e);return;}
    if(action.scale)view.scale(action.scale);
    else if(action.turn!==undefined){
      T.bearing+=action.turn*4.3*prefs.sensitivity/app.clientWidth;input();
    }else drag(action);
  };
  canvas.onpointerleave=()=>{hover=null;};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(gestures.end(e,true).stop)stopStick();};
  canvas.onpointerup=e=>{
    const {stop,tap}=gestures.end(e);
    if(stop)stopStick();
    if(!tap||!playing||paused)return;
    const nearest=nearbyAt(e);
    if(nearest&&trip.divert(nearest))return;
    if(nearest){game.go(nearest,true);return;}
    const hit=game.beak.target();
    if(hit&&hit.p!==g){
      const p=view.screen(hit.p,hit.type==='person'||hit.type==='local'?.9:.34);
      if(!p.behind&&Math.hypot(p.x-e.clientX,p.y-e.clientY)<(e.pointerType==='mouse'?26:36)){
        if(g.minnow)game.use();else game.nip();
        return;
      }
    }
    game.go(view.ground(e.clientX,e.clientY));
  };
  canvas.onwheel=e=>{
    if(playing&&!paused){e.preventDefault();view.scale(Math.exp(T.clamp(e.deltaY*(e.deltaMode?16:1),-126,126)*.0012));}
  };
  $('quiet').onclick=()=>{
    quiet=!quiet;$('quiet').classList.toggle('on',quiet);
    $('quiet').setAttribute('aria-pressed',quiet);input();
  };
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
    if(e.button!==0||wingId!==null)return;
    wingId=e.pointerId;wing.setPointerCapture(e.pointerId);
    if(!keys.has('KeyF'))L.brace(true);
  };
  wing.onpointerup=wing.onlostpointercapture=wing.onpointercancel=e=>{
    if(e.pointerId===wingId){wingId=null;if(!keys.has('KeyF'))L.brace(false);}
  };
  wing.onclick=e=>{if(e.detail===0)L.ability();};
  $('nip').onclick=()=>game.nip();
  $('honk').onclick=()=>game.honk();$('use').onclick=()=>game.use();
  function put(el,x,y){
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
  }
  function label(id,words){if($(id).textContent!==words)$(id).textContent=words;}
  function hud(){
    const list=game.actions(),target=game.guide();
    if(held!==g.holding){
      held=g.holding;$('uses').hidden=true;$('cargo').hidden=!held;
      if(held){
        $('cargo').innerHTML=icons[held.id]||held.label;
        $('cargo').title=held.label+' · 用途 C';
        $('cargo').setAttribute('aria-label',held.label+'的用途');
      }
    }
    const close=game.nearest(list,target);
    const road=trip.road;
    const gust=trip.explore.local?.j===13&&!trip.explore.unlocked(trip.explore.local)
      ||close?.findable&&close.k===2&&!close.wet;
    label('skill',game.cave.active?close?.kind==='pool'?'潜水':'扇风':trip.roof.on?'起飞':trip.flight?'收翅':road.heat&&!road.current?'扑火':road.snow&&!road.current?'抖雪':(road.current||gust)&&!T.wet(g.x,g.z)?'扇风':trip.inside&&!g.holding&&!T.wet(g.x,g.z)?'借风':T.wet(g.x,g.z)&&!L.ride?'潜水':L.braced?'威慑':'展翅');
    if(wing.getAttribute('aria-label')!==wing.textContent){
      wing.setAttribute('aria-label',wing.textContent);
      wing.title=game.cave.active?close?.kind==='pool'?'潜过水下栅栏':'扇动翅膀给风车送风':trip.roof.on?'从屋顶再次起飞':road.current?'在地面扇风，离开谜题后可借风飞行':trip.flight?'收翅落地':trip.inside?'借风飞行，F 收翅':'按住展翅，嘎叫威慑';
    }
    wing.classList.toggle('spread',L.braced||trip.flight);
    wing.hidden=!!L.ride;
    const act=UI.action(game,close,game.beak.target());
    const use=$('use'),nip=$('nip');
    use.hidden=!act.word;
    if(act.word)label('use',act.word);
    nip.hidden=!act.extra;
    if(act.extra)label('nip',act.extra);
    use.classList.toggle('on',!!act.object||!!g.holding||!!road.current);
    if(game.time+game.cave.clock>noticeUntil)$('notice').hidden=true;
    const hot=hover&&list.includes(hover)&&T.dist(g,hover)<9?hover:null;
    const near=hot||act.object;
    const tracked=prefs.hints&&game.tracked&&target&&list.includes(target)&&T.dist(g,target)<6?target:null;
    view.hint(near===g||near?.findable||act.beak&&!hot?null:near,tracked);
    focusCue(act);
  }
  const cue=$('cue');
  let cueItem,cueSince;
  function focusCue(act){
    const obj=act.object;
    if(obj!==cueItem){cueItem=obj;cueSince=game.time+game.cave.clock;}
    const moving=g.speed>4.5&&!act.detour;
    if(!prefs.hints||!obj||obj===g||moving||game.time+game.cave.clock-cueSince<.16
        ||!$('uses').hidden||act.beak&&['tree','hard','grass'].includes(act.type)){
      cue.hidden=true;return;
    }
    const pt=view.screen(obj,act.beak?1.35:(obj.h||.38)+.54);
    const x=Math.round(pt.x),y=Math.round(pt.y-13);
    const w=app.clientWidth,h=app.clientHeight;
    if(pt.behind||x<42||x>w-42||y<78||y>h-44||(x>w-200&&y>h-156)){
      cue.hidden=true;return;
    }
    const word=act.detour?obj.label:act.word;
    const margin=24+7*(word?.length||0);
    if(!word||x<margin||x>w-margin){cue.hidden=true;return;}
    label('cue',word);
    cue.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)';
    cue.hidden=false;
  }
  $('start').onclick=()=>{
    sound.init();playing=true;$('intro').hidden=true;$('play').hidden=false;
    view.render(0,false,false);
    if(!canSave)tip('浏览器无法保存进度');
  };
  async function boot(){
    // Reuse the invitation button. GLTFLoader reports bytes from the same
    // request that supplies the scene, including when Content-Length is absent.
    const start=$('start');
    view=await T.view(canvas,game,e=>{
      const amount=e.total>0?Math.min(100,Math.floor(100*e.loaded/e.total))+'%':(e.loaded/1048576).toFixed(1)+' MB';
      label('start',e.total&&e.loaded>=e.total?'正在布置山谷…':'正在进山 · '+amount);
    });
    if(cover)$('intro').hidden=true;
    view.render(0,true,cover);
    keepLocal();
    start.disabled=false;start.textContent=restored?'继续冒险 · '+(trip.lit.size?T.zone(g):game.done.size+'/'+T.jobs.length):'进山捣蛋';
    let last=performance.now();
    function frame(now){
      requestAnimationFrame(frame);
      let dt=Math.min(.12,(now-last)*.001);last=now;
      if(document.hidden)return;
      if(paused){view.redraw();return;}
      if(playing){
        // Use equal substeps so a tiny remainder cannot decide the pose
        // and follow speed of the entire displayed frame.
        const steps=Math.ceil(dt*40);
        for(let i=0;i<steps;i++)game.tick(dt/steps);
        const j=Math.floor(g.stride/Math.PI);
        if(j!==stepIndex){
          stepIndex=j;
          if(!quiet&&!trip.flight)sound.step(j%2,game.cave.active?L.dive?'water':'stone':trip.roof.on?'wood':T.wet(g.x,g.z)?'water':T.bridge(g.x,g.z)||T.dock(g.x,g.z)?'wood':T.dist(g,game.sites.spring)<3.8?'stone':'grass');
        }
        const beat=Math.floor(game.time*3.6),area=T.area(g),region=trip.region;
        const chase=game.npcs.some(n=>n.mode==='chase'&&T.dist(g,n)<11);
        const night=L.period==='夜晚',local=trip.towns.active;
        sound.score({area,region,chase,night,flight:trip.flight,cave:!!game.cave.active,
          dive:L.dive>0,listen:trip.road.current?.k===10||local?.i===7&&!local.stage});
        if(!game.cave.active&&beat!==lastBeat){
          lastBeat=beat;
          sound.music(region>=0?region:area,beat,chase,L.rain>.4,night,
            T.wet(g.x,g.z)?1:Math.max(0,1-T.dist(g,game.sites.spring)/5));
        }
        if(game.time+game.cave.clock-lastSave>=4)save();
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

