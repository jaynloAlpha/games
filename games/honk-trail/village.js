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
  const prefsKey='clayplay.honktrail.controls',prefs={touch:false,hints:true,sensitivity:1,left:false,centre:false,size:1,opacity:.91,height:.12};
  const pads=[['size','按键大小',90,126],['opacity','按键亮度',45,100],['height','按键上移',0,100]];
  function layout(){
    app.classList.toggle('southpaw',prefs.left);
    app.style.setProperty('--pad-size',prefs.size);
    app.style.setProperty('--pad-opacity',prefs.opacity);
    app.style.setProperty('--pad-lift',(prefs.height*13)+'dvh');
  }
  try{
    const data=JSON.parse(localStorage.getItem(prefsKey));
    prefs.touch=data?.touch===true;prefs.hints=data?.hints!==false;
    if(Number.isFinite(data?.sensitivity))prefs.sensitivity=T.clamp(data.sensitivity,.5,1.8);
    for(const [key,,lo,hi] of pads)if(Number.isFinite(data?.[key]))prefs[key]=T.clamp(data[key],lo/100,hi/100);
    prefs.left=!!data?.left;prefs.centre=!!data?.centre;
  }catch{}
  layout();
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
  const keys=new Set();
  let stick=null,quiet=false;
  const gestures=UI.gestures(()=>prefs.left);
  let cameraRest=0;
  const game=T.newGame(event),g=game.goose;
  let held=null,hover=null,pointer=null;
  function tip(words,duration=1.65){
    $('notice').textContent=words;$('notice').hidden=false;noticeUntil=game.time+game.cave.clock+game.rooms.elapsed+duration;
  }
  function mark(){
    $('book').animate([{transform:'rotate(0)'},{transform:'rotate(-19deg) scale(1.3)'},{transform:'rotate(11deg)'},{transform:'rotate(0)'}],{duration:560});
    $('book').classList.add('unread');
  }
  function event(kind,p,value,amount){
    if(kind==='travelAlbum'){travelAlbum();return;}
    if(kind==='field'){tip(p,value||2.2);return;}
    if(kind==='atlas'){worldAtlas();return;}
    if(kind==='base'){collection(true);return;}
    if(kind==='save'){save();return;}
    if(kind==='perform'){sound.perform(p);return;}
    if(kind==='portrait'){showPhoto(p);return;}
    if(kind==='echoWall'){sound.reflection(Math.sin(T.angle(g,p)-T.bearing),value);return;}
    if(kind==='melody'){sound.melody(p);return;}
    if(kind==='caveEcho'){sound.caveEcho(p);return;}
    if(kind==='secret'){mark();save();return;}
    if(kind==='win'){mark();view.burst(g,'gold',9);save();}
    if(kind==='burst')view.burst(p,value,amount);
    if(kind==='voice')sound.voice(p,value,amount&&sound.hearing(game,amount,17));
    if(kind==='starEcho')sound.starEcho(sound.hearing(game,p,32));
    if(kind==='bump')sound.bump(p);
    if(kind==='signature')sound.signature(p);
    if(kind==='say'&&p&&T.dist(g,p)<7)sound.signature(p.key,sound.hearing(game,p,8));
    if(kind==='sound')sound[p]?.(p==='honk'?g.streak:undefined);
    if(kind==='move')view?.move(p);
    // Limit unsolicited text to instructions that have no visible equivalent yet.
    if(kind==='tip'&&/再靠近|先把水壶|放高|高处|先游到|收集一件|过不去/.test(p))tip(p);
    if(kind==='tip'&&p.startsWith('收藏了'))mark();
  }
  let boardRevision=0;
  async function albumBoard(){
    const revision=++boardRevision,wall=[];
    for(const entry of [...photos.values()].reverse()){
      const p=await shelf.read(entry);
      if(revision!==boardRevision)return;
      if(p&&!p.title.startsWith('山谷归家节'))wall.unshift(p.src);
      if(wall.length===2)break;
    }
    game.legacy.cards=wall;
  }
  function showPhoto(title){
    const festival=title.startsWith('山谷归家节');
    if(festival)game.legacy.festival.flash=.32;
    requestAnimationFrame(()=>{
      if(game.cave.active||resetting)return;
      let shot;
      try{shot=view.postcard(title.startsWith('石泉合照'),title.startsWith('旧渡口'),festival);}catch{tip('明信片没拍成，游戏进度已保留');return;}
      if(festival){
        game.notebook.festival();
        const queue=game.notebook.pending,i=queue.indexOf('reunion');
        if(i!==-1)queue.splice(i,1);
        shelf.put(title,shot,'reunion',game.notebook.cards.get('reunion')?.shot).catch(()=>{});save();
      }
      shelf.put(title,shot).catch(()=>tip('这张照片暂存在本次游戏，请从明信片另存。',4));
      albumBoard();mark();
    });
  }
  const overlay=$('overlay'),sheet=overlay.querySelector('.sheet');
  let pane='',opener=null;
  // Touch browsers may retarget click after pointerdown opens a sheet.
  // Only accept a pointer click that began inside the current sheet.
  let pressedInPanel=false;
  overlay.addEventListener('pointerdown',()=>{pressedInPanel=true;},true);
  overlay.addEventListener('click',e=>{
    if(e.detail&&!pressedInPanel){e.preventDefault();e.stopImmediatePropagation();}
    pressedInPanel=false;
  },true);
  const openers={map:atlas,book:()=>book(),album:()=>fieldbook(lastShelf),settings:()=>settings()};
  function canWarm(){
    return !game.cave.active&&!game.rooms.active&&(!playing||paused||(!trip.flight&&!(g.speed>.1)&&!game.feedback.active));
  }
  function panel(title,html,section='map',back=null){
    if(!paused)opener=document.activeElement;
    pressedInPanel=false;paused=true;release();$('uses').hidden=true;
    view.warm(canWarm);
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
  const L=game.life;
  let restored=false,canSave=true,resetting=false,lastSave=-1,lastBeat=-1,warning='';
  let storage,diary;
  try{storage=window.localStorage;diary=T.diary(storage);}
  catch{storage=null;canSave=false;diary=T.diary(null);}
  const shelf=T.photoShelf(storage,diary.name),photos=shelf.photos;
  try{
    const data=diary.open();
    if(data)restored=game.restore(data);
    if(diary.recovered)warning='上次存档损坏，已从备份恢复';
    if(diary.blocked){canSave=false;warning='本档无法读取，已保留原件，请在设置中换档';}
  }catch{canSave=false;}
  shelf.ready.then(albumBoard);
  function save(){
    if(!playing||resetting)return false;
    lastSave=game.time+game.cave.clock+game.rooms.elapsed;
    try{diary.write(game.save());canSave=true;return true;}
    catch(err){
      if(canSave)tip(err.name==='Error'?err.message:'空间不足，进度可从设置导出',4);
      canSave=false;return false;
    }
  }
  function download(name,url){
    const a=document.createElement('a');a.href=url;a.download=name;app.append(a);a.click();a.remove();
  }
  function exportGame(){
    const data=new Blob([diary.pack(game.save())],{type:'application/json'});
    const src=URL.createObjectURL(data);
    download('honk-trail-'+(diary.current+1)+'-'+Date.now()+'.json',src);
    setTimeout(()=>URL.revokeObjectURL(src),60000);
  }
  function archives(){
    panel('存档与迁移','<div id="files" class="grid"></div><p id="saveInfo" role="status"></p>'+
      '<div class="footer"><button id="exportGame">导出当前进度</button><button id="recover">恢复备份</button></div>'+
      '<p>进度文件可以在网页版和离线版之间导入。照片独立保留在本机，在「珍藏 → 明信片」可另存原图。</p>'+
      '<input id="readGame" hidden type="file" accept=".json,application/json">','settings',settings);
    const note=$('saveInfo'),file=$('readGame');
    const desc=d=>!d?'空白旅程':d.bad?'存档无法读取':
      '第 '+(1+Math.floor((d.time+65)/480))+' 天 · '+d.done.length+' 件小事'+(d.savedAt?' · '+new Date(d.savedAt).toLocaleString():'');
    note.textContent=canSave?'选择空白旅程可从头开始。':'自动保存不可用，请先导出进度。';
    function guarded(fn){
      try{fn();}catch(err){resetting=false;note.textContent=err.name==='Error'?err.message:'保存失败，原进度未清除。';}
    }
    function reload(i){diary.switchTo(i);resetting=true;location.reload();}
    let target=0,expected;
    for(let i=0;i<3;i++){
      const data=diary.inspect(i),active=i===diary.current;
      const row=document.createElement('div'),b=document.createElement('button'),read=document.createElement('button');
      b.className='quest';b.textContent='旅程 '+(i+1)+(active?' · 当前':data?' · 切换':' · 新建');
      const sub=document.createElement('small');sub.textContent=desc(data);b.append(sub);
      b.disabled=active||!storage;
      b.onclick=()=>guarded(()=>{
        if(!diary.blocked&&!save())throw Error('未能保存当前进度，请先导出。');
        reload(i);
      });
      read.textContent='导入到旅程 '+(i+1);read.disabled=!storage||!!data?.bad;
      read.onclick=()=>{target=i;expected=diary.raw(i);file.value='';file.click();};
      row.append(b,read);$('files').append(row);
    }
    $('exportGame').onclick=exportGame;
    const copy=diary.inspect(diary.current,true);
    $('recover').disabled=!copy||copy.bad||diary.blocked;
    $('recover').onclick=()=>guarded(()=>{
      if(!confirm('恢复到'+desc(copy)+'？当前进度会转为备份。'))return;
      diary.restoreBackup();reload(diary.current);
    });
    file.onchange=async()=>{
      const f=file.files[0];if(!f)return;
      try{
        if(f.size>5000000)throw Error();
        const data=diary.loadFile(await f.text());
        if(!file.isConnected||!confirm('导入到旅程 '+(target+1)+'，'+desc(data)+'？'+(expected?'原进度将转为备份。':'')))return;
        guarded(()=>{
          if(target!==diary.current&&!diary.blocked&&!save())throw Error('请先导出当前进度');
          diary.replace(target,data,expected);reload(target);
        });
      }catch{note.textContent='文件不完整或版本不兼容，未覆盖原存档。';}
    };
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){release();save();}});
  let page=0,lastShelf=0,unfinished=false;
  // The image comes from the frame already drawn. Limit readbacks to events,
  // cap resolution, and keep compression and IndexedDB writes off the render path.
  let thumbnail;
  function expose(){
    const todo=game.notebook.pending;
    if(!todo.length)return;
    const ids=todo.splice(0);
    try{
      const c=thumbnail??=document.createElement('canvas');
      const w=canvas.width,h=canvas.height;
      c.width=Math.max(1,Math.round(w*512/Math.max(w,h)));
      c.height=Math.max(1,Math.round(h*512/Math.max(w,h)));
      c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
      const entries=ids.map(id=>game.notebook.cards.get(id)).filter(Boolean);
      c.toBlob(blob=>{
        if(!blob)return;
        const reader=new FileReader();
        reader.onload=()=>{
          for(const row of entries)if(game.notebook.cards.get(row.key)===row)
            shelf.put(row.title,reader.result,row.key,row.shot).catch(()=>{});
        };
        reader.readAsDataURL(blob);
      },'image/jpeg',.81);
    }catch{/* A restricted browser can still keep the written record. */}
  }
  function element(parent,tag,words,cls){
    const o=document.createElement(tag);
    if(words!=null)o.textContent=words;
    if(cls)o.className=cls;
    parent.append(o);return o;
  }
  const pageSize=12;
  function albumPage(parent,rows,page,open){
    if(rows.length>pageSize){
      const nav=element(parent,'div',null,'routeLinks');
      for(const [label,i] of [['上一页',page-1],['下一页',page+1]]){
        const button=element(nav,'button',label);
        button.disabled=i<0||i*pageSize>=rows.length;
        button.onclick=()=>open(i);
        if(i<page)element(nav,'span',(page+1)+' / '+Math.ceil(rows.length/pageSize));
      }
    }
    return rows.slice(page*pageSize,(page+1)*pageSize);
  }
  function travelAlbum(group=-2,page=0){
    const b=game.notebook;
    panel('我的足迹','<div class="tabs" id="byKind"></div><div id="scraps"></div>','album',game.rooms.active?households:()=>fieldbook());
    ['全部','旅途',...b.titles].forEach((title,i)=>{
      const tag=element($('byKind'),'button',title);tag.setAttribute('aria-pressed',group===i-2);
      tag.onclick=()=>travelAlbum(i-2);
    });
    const cards=[...b.cards.values()].reverse().filter(q=>group===-2||q.group===group);
    const biggest=b.cards.get('biggest');
    if(group===-2&&biggest){
      const match=cards.find(q=>q.group===0&&q.amount===biggest.amount&&biggest.how.startsWith(q.title+' · '));
      if(match)cards.splice(cards.indexOf(biggest),1);
    }
    const sky=game.starfall,stone=sky.fall;
    if(!page&&(group===4||group===-2&&(stone||sky.found.size))){
      const row=element($('scraps'),'div',null,'routeLinks');
      element(row,'strong','落星  '+sky.found.size+' / 8');
      if(stone&&stone.age>=1.68){
        element(row,'span',T.zone(stone)+' · 靠近后嘎叫，听星石回应');
        if(!game.rooms.active&&!game.cave.active&&!game.rooms.ride)
          element(row,'button','回到落点').onclick=()=>{
            if(g.holding||g.minnow||L.ride||game.home.held||game.journeys.voyage)return tipAfterClose('先放下东西或靠岸再出发。');
            close();game.go(stone,false);
          };
      }else element(row,'span',sky.found.size===8?'夜晚嘎叫，唤出八星。':'晴夜在开阔处稍作停留，留意划过山脊的星光。');
    }
    if(!cards.length&&group!==4&&!stone)element($('scraps'),'p','从一次偶遇开始吧。捉到鱼、找到旧物、第一次飞过雪线，都会在这里留下记录。');
    for(const q of albumPage($('content'),cards,page,i=>travelAlbum(group,i))){
      const article=element($('scraps'),'article');
      const text=element(article,'div');
      shelf.read(shelf.moments.get(q.key)).then(photo=>{
        if(!article.isConnected||!photo||photo.shot!==q.shot)return;
        const im=element(article,'img');im.alt=q.title;im.loading='lazy';im.decoding='async';im.src=photo.src;
        article.prepend(im);
        const btn=element(article,'button','另存照片');
        btn.onclick=()=>download('honk-'+q.key+'.jpg',photo.src);
      });
      element(text,'small','第 '+q.day+' 天　'+q.season+' · '+q.phase+' · '+q.weather);
      element(text,'strong',q.group===0&&biggest?.amount===q.amount?'个人纪录 · '+q.title:q.title);
      element(text,'p',q.how);
      element(text,'small',q.place+(q.who?'　同行 · '+q.who:''));
    }
  }
  function routeBook(){
    const a=game.sagas;
    panel('山谷纪行','<div id="expeditions"></div>','map',adventureBook);
    for(const [i,title] of a.names.entries()){
      const card=element($('expeditions'),'article',null,'journeyCard'),p=a.next(i);
      element(card,'strong',(a.complete(i)?'✓　':'')+title);
      element(card,'p',a.hint(i));
      const links=element(card,'div',null,'routeLinks');
      for(const [n,q] of a.stops[i].entries()){
        const button=element(links,'button',(a.visited(i,n)?'✓ ':'')+q.label,q===p?'gold':'');
        button.onclick=()=>{
          if(g.holding||g.minnow||L.ride||game.home.held||game.frolic.busy()||game.journeys.voyage||game.rooms.ride)
            return tipAfterClose('先把手头的事情放下，再出发。');
          close();a.travel(q);
        };
      }
      if(!a.complete(i))hintSteps(card,depth=>a.hint(i,depth));
    }
  }
  function hintSteps(parent,get){
    const tip=element(parent,'p',null,'fine'),next=element(parent,'button','想一想');
    let depth=0;tip.hidden=true;
    next.onclick=()=>{
      tip.hidden=false;tip.textContent=get(++depth);
      if(depth===2)next.hidden=true;else next.textContent='查看具体解法';
    };
  }
  function clueBook(){
    const j=game.journeys;
    panel('长卷线索','<div id="expeditions"></div>','map',adventureBook);
    for(const c of j.chapters){
      if(j.done(c.i))continue;
      const row=element($('expeditions'),'article',null,'journeyCard');
      element(row,'strong',c.name);element(row,'p',j.hint(c.i));
      hintSteps(row,depth=>j.hint(c.i,depth));
    }
  }
  function section(title,album=false){
    const buttons=album
      ?[['山野珍藏',()=>fieldbook(lastShelf)],['芦苇收藏 '+L.memories.size+'/'+(L.treasures.length+T.caveRelics.length),()=>collection(false)]]
      :[['任务 '+game.done.size+'/'+T.jobs.length,()=>journal(page)],['秘密 '+L.stamps.size+'/'+T.secrets.length,secrets]];
    panel(title,'<div class="tabs"></div><div id="pages"></div>',album?'album':'book');
    function postcards(page=0){
      section('旅途相册',album);
      const list=$('pages');
      for(const entry of albumPage(list,[...photos.values()].reverse(),page,postcards)){
        const p=element(list,'p');
        shelf.read(entry).then(photo=>{
          if(!p.isConnected)return;
          if(!photo){p.textContent='这张明信片暂时无法读取';return;}
          const {title,src}=photo;
          p.textContent=title+'　';
          element(p,'button','另存照片').onclick=()=>download(title+'-'+Date.now()+'.jpg',src);
          const img=element(p,'img');img.loading='lazy';img.decoding='async';img.src=src;img.alt=title;
        });
      }
    }
    if(photos.size)buttons.push(['明信片',()=>postcards()]);
    buttons.push(['我的足迹',()=>travelAlbum()]);
    buttons.forEach(([label,click],i)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=click;
      const names=album?['山野珍藏','芦苇收藏册','旅途相册']:['捣蛋手册','秘密印章','旅途相册'];
      b.setAttribute('aria-pressed',i===names.indexOf(title));
      $('content').querySelector('.tabs').append(b);
    });
  }
  function depart(p){
    if(g.minnow||g.holding||L.ride||game.home.held||game.journeys.voyage)return tipAfterClose('先放下东西或靠岸再出发。');
    close();
    if(p===game.museum.guide){
      if(W.edge(g.x,g.z)>0||trip.flight)trip.jump(W.home);
      game.go(p,false);
    }else if(!trip.jump(p))trip.aim(p);
  }
  function adventureBook(){
    const a=game.journeys;
    panel('八方长卷','<div class="routeLinks"><button class="gold" id="sagaBook">山谷纪行</button><button id="clueBook">长卷线索</button><button id="tripBook">我的足迹</button></div><p id="season"></p><div class="grid" id="chapters"></div>','map',atlas);
    $('sagaBook').onclick=routeBook;$('clueBook').onclick=clueBook;$('tripBook').onclick=()=>travelAlbum();
    $('season').textContent=game.almanac.report();
    for(const c of a.chapters){
      const p=a.where(c.i),done=a.done(c.i);
      const card=document.createElement('button'),where=document.createElement('small'),clue=document.createElement('small');
      card.className='quest'+(done?' done':'');
      card.textContent=c.name;
      where.textContent=done?'已找回 · '+c.relic:W.regions[c.i].name+'　'+(c.step+1)+' / '+c.end+'　→ '+p.label;
      clue.textContent=a.hint(c.i);
      card.append(where,clue);card.onclick=()=>{
          if(g.holding||g.minnow||game.frolic.busy()||L.ride||game.home.held||a.voyage)return tipAfterClose('先放下东西或靠岸再出发。');
          close();a.travel(c.i);
        };$('chapters').append(card);
    }
  }
  function showHall(content){
    const m=game.museum,b=document.createElement('button');
    b.textContent=m.full()?'参观湖畔自然馆':'去西侧旧仓找研究员';b.className='gold';b.onclick=()=>depart(m.guide);content.append(b);
    const tally=document.createElement('p');
    tally.textContent=m.names.map((n,i)=>n+' '+m.count(i)+'/'+m.goals[i]).join('　');content.append(tally);
    const shelf=document.createElement('div');shelf.className='wild-album';content.append(shelf);
    for(const a of m.rare){
      const q=document.createElement('button'),im=document.createElement('img'),text=document.createElement('span');
      im.src=view.stamp('wild/'+a.id);im.alt='';
      q.className=m.specimens&(1<<a.i)?'recorded':'unknown';
      text.textContent=a.label+' · '+a.clue;
      q.append(im,text);q.onclick=()=>depart(W.ways[[6,18,21,4][a.i]]);shelf.append(q);
    }
    const cases=document.createElement('div');cases.className='grid';content.append(cases);
    for(const c of game.journeys.chapters){
      const card=document.createElement('button'),line=document.createElement('small');
      const restored=m.relics&(1<<c.i),recovered=game.journeys.done(c.i);
      card.className='quest'+(restored?' done':'');card.textContent=c.relic;
      line.textContent=restored?c.history:recovered?'带去自然馆的工作台拼合':c.name;
      card.append(line);card.onclick=recovered?()=>depart(m.guide):adventureBook;cases.append(card);
    }
  }
  function fieldbook(which=0){
    if(game.rooms.active)return households();
    if(game.cave.active)return caveBook();
    const f=trip.explore,box=W.album;
    lastShelf=which;section('山野珍藏',true);
    const page=$('pages');
    const tabs=document.createElement('div');tabs.className='shelves';
    const content=document.createElement('div');page.append(tabs,content);
    const choices=['胸针 '+f.badges.size+'/16','物藏 '+f.samples.size+'/48','登高 '+f.seen.size+'/8','生灵 '+trip.fauna.seen.size+'/'+T.wildlife.list.length,'鱼谱 '+Object.keys(game.feedback.fish).length+'/4','自然馆'];
    choices.forEach((name,i)=>{
      const b=document.createElement('button');b.textContent=name;
      b.classList.toggle('selected',i===which);b.onclick=()=>fieldbook(i);tabs.append(b);
    });
    if(which===5)return showHall(content);
    if(which===4){
      const record=game.feedback;
      const text=document.createElement('p');
      text.textContent=record.caught?'捕获 '+record.caught+' 次　最长 '+T.fishNames[record.leader]+' '+record.best+' 厘米':'轻步靠近鱼群，或潜到水下截住它。';
      content.append(text);
      T.fishNames.forEach((name,i)=>{
        const p=record.fish[i],row=document.createElement('div');row.className='quest'+(p?' done':'');
        const label=document.createElement('strong'),desc=document.createElement('small');
        label.textContent=(p?name:'？')+(p?'　'+p.cm+' 厘米　× '+p.count:'');
        desc.textContent=['湖边成群游动，撒面包能引来一群。','红尾巴常在码头下出没。','体型大，听见快步声会避开。','偶尔在野外的水塘中闪过金光。'][i];
        row.append(label,desc);
        for(const q of game.museum.records.filter(q=>q.species===i)){
          const line=document.createElement('small');
          line.textContent=game.museum.colors[q.color]+'　'+q.cm+' 厘米　'+q.place+' · 第'+q.day+'天'+q.phase+' · '+q.weather;
          row.append(line);
        }
        content.append(row);
      });
      return;
    }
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
      const sub=document.createElement('p');
      sub.textContent='沿途风物　'+W.ways.filter(p=>trip.lit.has(p.id)).length+'/'+W.ways.length+'　到访后可直接飞回';
      content.append(sub);
      for(const r of W.regions){
        const line=document.createElement('div');line.className='waystops';
        const name=document.createElement('strong');name.textContent=r.name;line.append(name);
        for(const p of W.ways.filter(q=>q.i===r.i)){
          const b=document.createElement('button');
          const {basin,snow}=game.stories;
          const change=p===basin.lake&&basin.drain===1?' · 旧街':p===snow.pass&&snow.open===1?' · 石磬':
            p===W.ways[8]&&game.legacy.bridge?' · 通桥':p===W.ways[13]&&game.legacy.crane?' · 风索':
            p===W.ways[6]&&game.legacy.brood>1?' · 雏鸭':p===W.ways[23]&&game.legacy.coast?' · 鱼汛':'';
          b.textContent=p.label+change;
          if(trip.lit.has(p.id)){b.className='visited';b.setAttribute('aria-label','飞回'+b.textContent);}
          b.onclick=()=>{
            if(L.ride||g.holding||g.minnow){tip('先下船或放下嘴里的东西');return;}
            close();if(!trip.jump(p))trip.aim(p);
          };
          line.append(b);
        }
        content.append(line);
      }
      return;
    }
    if(which){
      const note=document.createElement('p');
      note.textContent='各地各有六种。沿屋脚和旧墙找陶片，在睡莲下潜寻矿石。';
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
    if(game.rooms.active)return households();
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
  function yard(tab=0,slot=Math.max(0,L.slots.indexOf(null))){
    panel('芦苇鹅窝','<div class="tabs"></div><div id="pages"></div>','album');
    const h=game.home,p=$('pages');
    function button(text,fn,parent=p){
      const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b;
    }
    function line(text){
      const row=document.createElement('p');row.textContent=text;p.append(row);
    }
    function start(key){
      if(h.begin(key)){close();tip('往西走，绿圈处可放下。按转向或 R 旋转，回窝可收起。',3);}
    }
    for(const [i,name] of ['营造','陈列','来客','装扮'].entries()){
      const b=button(name,()=>yard(i),$('content').querySelector('.tabs'));
      b.setAttribute('aria-pressed',i===tab);
    }
    if(tab===0){
      line(h.names.map((k,i)=>k+' '+h.stock[i]).join('　'));
      const grid=document.createElement('div');grid.className='grid';p.append(grid);
      for(const [key,name,,cost] of h.projects){
        const placed=h.built(key),ok=h.afford(h.recipe(key));
        const b=button((placed?'搬动 · ':'')+name,()=>start(key),grid);b.disabled=!ok;b.className='quest';
        const small=document.createElement('small');
        small.textContent=placed?'已建好':cost.map((n,i)=>n?h.names[i]+' × '+n:'').filter(Boolean).join('　');b.append(small);
      }
      line('沿树根捡枝，到晾衣绳取布，在花丛和鸟巢边找花与绒羽。每天清晨可再采。');
      const seeds=[...trip.explore.samples].filter(k=>k%6===0||k%6===2);
      if(!seeds.length)line('旅行找到的种子和菌菇可以移栽到院里。');
      for(const k of seeds){
        const id='plant'+k;button((h.built(id)?'搬动':'种下')+' · '+h.recipe(id).label,()=>start(id));
      }
      button('小睡一会儿',()=>{close();game.rest();save();tip('睡醒啦！现在是'+L.period);});
      button('去水车',()=>{close();game.go(h.wheel,true);});
    }else if(tab===1){
      line('选一个窝里的位置，或选「院里」叼出去自由摆放。');
      const row=document.createElement('div');row.className='slots';p.append(row);
      for(const [j,id] of [...L.slots,null].entries()){
        const b=button(j===6?'院里':(j+1)+' '+(L.find(id)?.label||'空位'),()=>yard(tab,j),row);
        if(j===slot)b.className='current';
      }
      for(const id of L.memories){
        const item=L.find(id);
        const b=button(item.label,()=>{if(slot===6)return start(id);L.decorate(id,slot);close();tip('摆在窝里的第 '+(slot+1)+' 格');});
        const icon=document.createElement('img');icon.className='token';icon.alt='';icon.src=view.stamp(item.shape);b.prepend(icon);
      }
      if(!L.memories.size)button('去找第一件纪念品',()=>{close();game.go(L.treasures.reduce((a,c)=>T.dist(g,a)<T.dist(g,c)?a:c),true);});
    }else if(tab===2){
      line('给老朋友留一张椅子。');
      const guests=element(p,'div',null,'routeLinks');
      game.npcs.forEach((n,i)=>{
        if(!n.memory.good&&i!==9)return;
        button((game.notebook.guest===i?'送别 ':'请来 ')+n.name,()=>{
          game.notebook.guest=game.notebook.guest===i?-1:i;save();yard(tab);
        },guests);
      });
      line('找到它喜欢的纪念品就能请它做客。结识后可在地图里选为随行伙伴，到谜题旁嘎叫请它帮忙。');
      for(const s of trip.towns.all){
        const i=s.i,ok=h.guestOK(i);
        const b=button((h.invite===i?'送别 ':ok?'邀请 ':'')+s.p.story[4]+' · '+h.talents[i],()=>{h.choose('invite',i);yard(tab);});
        if(!ok)b.textContent+=' · '+L.find(h.gifts[i]).label;
        b.disabled=!ok;
      }
    }else{
      function options(type,list,current,ok,locks){
        list.forEach((title,i)=>{
          const b=button((current===i?'✓ ':'')+title+(ok(i)?'':' · '+locks[i]),()=>{h.choose(type,i);yard(tab);});
          b.disabled=!ok(i);
        });
      }
      line('庭院配色');
      ['松石','枫叶','蓝铃'].forEach((name,i)=>button((game.notebook.style===i?'✓ ':'')+name,()=>{
        game.notebook.style=i;save();yard(tab);
      }));
      const m=game.museum;
      for(const [k,label,names,locks] of [['hat','帽子',m.hatNames,['','开馆','观察珍稀访客','修复古物']],['scarf','围巾',m.scarfNames,['','采集植物','抓鱼','修水车或唤醒蜂后','记录珍稀访客或点亮星台','拆开屋脊来信','奏响蓝冰琴湖']]]){
        line(label);
        for(const [i,name] of names.entries()){
          const ok=m.usable(k,i),b=button((m[k]===i?'✓ ':'')+name+(ok?'':' · '+locks[i]),()=>{
            const top=sheet.scrollTop;m.wear(k,i);yard(tab);sheet.scrollTop=top;
          });
          b.disabled=!ok;
        }
      }
      line('古谱　长按嘎叫演奏');
      options('song',h.tunes,h.tune,h.learned,['','旧街敲钟','旧驿鸣磬','暮钟石窟']);
      line('飞羽　收集风羽或找到珍稀鸟羽');
      options('coat',h.coats,h.coat,h.unlocked,['','风羽 3','鱼鹰羽或风羽 12','雪雀羽或风羽 32']);
      if(h.repaired)button('重拍旧渡口',()=>{close();showPhoto('旧渡口 · 水车初转');});
      line(h.repaired?'拨动水车能浇灌花圃，旧渡口的照片已放进明信片。':'修好湖边水车，找回旧渡口的记忆。');
    }
  }
  function collection(base=false){
    if(base)return yard();
    section('芦苇收藏册',true);
    const p=$('pages');
    p.innerHTML='<p>每区有七种纪念品。点未收齐的区域就会出发寻宝。</p><div class="grid"></div><button class="gold" id="home">去鹅窝布置收藏</button>';
    $('home').onclick=()=>{close();game.go(game.sites.nest,true);};
    T.areas.forEach(([name],a)=>{
      const b=document.createElement('button'),group=L.treasures.filter(o=>o.a===a),todo=group.filter(o=>!L.memories.has(o.id));
      b.className='quest'+(!todo.length?' done':'');b.innerHTML='<strong>'+name+'　'+(group.length-todo.length)+'/7</strong><small>'+group.map(o=>L.memories.has(o.id)?T.treasures[o.kind][0]:'·').join(' ')+'</small>';
      b.onclick=()=>{if(todo.length){close();game.track(null);game.go(todo[0],true);tip('去寻找'+todo[0].label);}};
      p.querySelector('.grid').append(b);
    });
    for(const site of game.cave.sites){
      const shelf=T.caveRelics.slice(4*site.i,4*site.i+4);
      const row=document.createElement('button');
      row.className='quest';row.innerHTML='<strong>'+site.label+'　'+shelf.filter(p=>L.memories.has(p.id)).length+'/4</strong><small>'+shelf.map(p=>L.memories.has(p.id)?p.label:'·').join(' ')+'</small>';
      row.onclick=caveBook;p.querySelector('.grid').append(row);
    }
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
      '<div class="mapnote">白点是你　✦ 山顶大灯　⌂ 聚落　△ 风物　◇ 奇观　· 驿站</div></div><div id="routes"></div></div>','map',puzzles||stories?()=>worldAtlas():W.edge(g.x,g.z)<=0?villageAtlas:null);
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
    c.save();c.lineCap="round";c.lineJoin="round";
    for(const [,k,points] of W.lanes){
      c.strokeStyle=["#ffe1a5","#976846","#fff2bd","#c7ebe4"][k];c.lineWidth=[3,2.5,1.38,1.9][k];
      c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(px(points[i]),pz(points[i+1]));
      c.stroke();
    }
    c.restore();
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
    if(!stories&&!puzzles)for(const p of W.ways){
      const x=px(p.x),y=pz(p.z),r=p.j===1?11:8;
      c.fillStyle=trip.lit.has(p.id)?'#f8d685':'#536955';
      c.beginPath();c.moveTo(x-r,y+r*.65);c.lineTo(x,y-r);c.lineTo(x+r,y+r*.65);c.fill();
    }
    if(!stories&&!puzzles)for(const p of W.yards.list)if(game.encounters.seen.has(p.key)){
      const active=game.encounters.state(p).live;
      dot(p,active?7:5,active?'#d67332':'#355b51','#fff2ce');
    }
    const discovered=[];
    if(!stories&&!puzzles)for(const j of game.wonders.seen){
      const site=W.front.list[j],p=site.landing;
      discovered.push(p);
      c.save();c.translate(px(p.x),pz(p.z));c.rotate(Math.PI/4);
      c.fillStyle=game.wonders.stage[j]===2?'#ffbd3d':'#34596a';c.strokeStyle='#fff1c6';c.lineWidth=3;
      c.fillRect(-8,-8,16,16);c.strokeRect(-8,-8,16,16);c.restore();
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
      button('八方长卷',adventureBook,'way');
      const sky=game.aerial,book=sky.lore;
      function routes(){
        menu.replaceChildren();
        button('返回远行地图',()=>worldAtlas());
        const intro=document.createElement('small');
        intro.textContent='找盘旋的候鸟，靠近后按伴飞。中途转向就能离队。飞完全程，可从这里直接回到栖息地。';
        menu.append(intro);
        for(const p of W.skyRoutes.regions){
          const i=p.i,seen=sky.seen.has(i),fly=sky.flown.has(i),done=book.done.has(i);
          button(W.regions[i].name+' · '+(fly?'归巢':seen?'重访':'去找候鸟')+(seen?'　'+p.title:''),()=>travel(fly||seen?p.end:p.start),fly?'gold':'way');
          if(seen){
            const clue=document.createElement('small');
            clue.textContent=done?'已发现 · '+p.gift:p.hint+(i===7?'　'+book.days+'/3':'');
            menu.append(clue);
            if(!fly)button('去找这群候鸟',()=>travel(p.start));
          }
        }
        if(book.done.has(0))button('嘎叫时的空芯哨　'+(book.echo?'开':'关'),()=>{book.echo=!book.echo;save();routes();});
        const note=document.createElement('small');
        note.textContent='已穿过 '+sky.crossed.size+' 处 · 低飞穿过岩门、古树、悬桥与水帘。靠近行进中的车可搭车。';
        menu.append(note);
        for(const c of sky.cars)button((sky.tickets.has(c.line.j)?'✓ ':'')+c.line.label+' · 去始发站',()=>travel(c.line.stop));
        menu.scrollTop=0;
      }
      button('乘风拾遗　归巢 '+sky.flown.size+'/8　秘闻 '+book.done.size+'/8',routes,'way');

      if(game.encounters.seen.size)button('旷野人家　'+game.encounters.seen.size+'/24　帮忙 '+game.encounters.helped.size+'　捣乱 '+game.encounters.pranks.size,()=>{
        menu.replaceChildren();button('返回大地图',()=>worldAtlas());
        for(const p of W.yards.list){
          if(!game.encounters.seen.has(p.key))continue;
          const a=game.encounters.state(p),s=a.live?'正在发生 · '+p.hint:a.activity;
          button(W.regions[p.i].name+'　'+p.label+'　'+s,()=>travel(p.landing),a.live?'gold':'way');
        }
      },'way');
      if(discovered.length)button('山海奇观　'+game.wonders.stage.filter(n=>n===2).length+'/16　拓印 '+game.wonders.seals.size+'/16　秘事 '+game.wonders.vaults.complete.size+'/16　登塔 '+game.wonders.vaults.views.size+'/72',()=>{
        menu.replaceChildren();button('返回八方灯火',()=>worldAtlas());
        for(const p of discovered){
          const a=W.front.list[p.wonder],ok=game.wonders.stage[a.j]===2;
          const visited=a.hall.shafts.filter(t=>game.wonders.vaults.views.has(a.j+'-'+t.i)).length;
          button((ok?'◆ ':'◇ ')+a.label+' · 塔 '+visited+'/'+a.hall.shafts.length+(game.wonders.seals.has(a.j)?' · 已拓印':'')+'　'+(game.wonders.vaults.complete.has(a.j)?a.hall.story:ok?a.hall.hint:a.hint),()=>travel(p),ok?'gold':'way');
        }
      });
      if(game.legacy.invited)button('山谷归家节',returnHome,'gold');
      button('三处洞天　'+game.cave.sites.filter(p=>game.cave.done(p.i)).length+'/3',caveBook);
      button('登门拜访',households);
      button('山谷纪行',routeBook);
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
          const choice=button((towns.buddy===s.i?'✓ ':'')+s.p.story[4]+' · '+game.home.talents[s.i],()=>{towns.select(s.i);worldAtlas(true);},towns.buddy===s.i?'gold':'');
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
    note.innerText='已点亮 '+ports+' 座驿灯　拾取 '+trip.plumes.size+' 枚风羽　逐风 '+trip.chains+' 组\n点地图出发，点亮后可直接飞回。';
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
      if(!stories){
        const stops=W.yards.list.filter(p=>game.encounters.seen.has(p.key)).map(p=>p.landing);
        if(stops.length&&T.dist(closest(stops),q)<36){travel(closest(stops));return;}
      }
      if(discovered.length&&T.dist(closest(discovered),q)<59){travel(closest(discovered));return;}
      const dest=closest(W.summits),near=closest([...W.ports,...W.havens,...(stories?[]:W.ways),W.home]);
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
    button('八方长卷',adventureBook,'way');
    button('山道谜题',()=>worldAtlas(false,true),'way');button('遗迹与宝箱',()=>fieldbook(),'way');
    button('回石泉广场',()=>walk(W.home),'way');
    sheet.onclick=ev=>{
      const rect=sheet.getBoundingClientRect();
      const cursor=T.pos(b.p.x+((ev.clientX-rect.left)/rect.width*950-475)/scale,
        b.p.z+((ev.clientY-rect.top)/rect.height*712-356)/scale);
      walk(todo.find(o=>T.dist(o,cursor)<5.21)||cursor);
    };
  }
  function households(){
    const h=game.rooms,r=h.active;
    if(!r){
      panel('登门拜访','<div id="places"></div><p>门灯下面有一块踏脚石。先放下东西，再走到门口。远行时收翅落地后再进门。</p>','map',atlas);
      for(const a of h.doors){
        const b=document.createElement('button');
        b.textContent=(h.memo[a.key].finished?'✓ ':'')+h.rooms[a.key].name+' · '+(['面包街','邮差巷','苹果园','山道边','河湾','松雾岭','琥珀峡','蓝花谷'][h.doors.indexOf(a)]);
        b.onclick=()=>{
          close();
          if(g.holding||g.minnow||L.ride||game.home.held||game.frolic.busy())return tip('先下船，放下东西。');
          if(T.dist(g,a)>80||trip.flight)trip.aim(a);else game.go(a,true);
        };
        $('places').append(b);
      }
      return;
    }
    const clue={
      bake:'面团要揉到滚圆。炉火落下来时，可以把面包送给邻居，也可以偷偷尝一口。',
      post:'信封上的火漆和投递格颜色相同。邮袋里倒是很适合躲猫猫。',
      farm:'撒点谷子把母鸡引开。暖窝的时候别乱动。',cell:'草堆里藏着明年的种子。',
      inn:'别跑，别吵醒客人。床边那只拖鞋还缺个伴。',gallery:'关掉灯，让鱼缸里的波光照到琥珀。',
      hall:'钟索牵着蓝色的门闩。找回地下的回声，便能从塔顶迎风飞走。',
      bells:'先碰亮起来的钟。最后一声回音要靠你自己。',
      forge:'装炭后鼓风。铁块变得橙亮时锻打，趁热淬火。',duct:'水闸控制着出料口。',
      library:'星图有三颗星。轻步走到相同颜色的书架，管理员很怕吵。',
      archive:'把天球仪转到星轨交会的地方。',
      foyer:'每道门都有一枚展区徽记。左右两侧的圆台可以翻阅藏品。',
      den:'翻看藏品，换一件纪念品放在鹅窝。相片墙会打开旅行相册。',
      sky:'花园里散落着几段星轨。观星台下有股向上的风。',
      coach:'车票在左边，行李舱在右边。转动拨盘选择终点，拉汽笛开车。到站后从下方出门。'
    };
    panel(r.name,'<p id="houseClue"></p><div id="places"><button id="doorBack"></button><button id="doorOut">回到户外</button></div>');
    $('doorBack').textContent=r.exit.word;
    const ride=game.sagas.coach;
    $('houseClue').textContent=r.wing!==undefined?game.notebook.exhibits(r.wing).length+' 件展品。转动两侧的圆盘，查看下一件藏品。':
      ride?game.sagas.stations[ride.from].label+' → '+game.sagas.stations[ride.to].label+'　'+clue.coach:clue[r.key];
    if(r.wing!==undefined)element($('places'),'button','翻看记录').onclick=()=>travelAlbum(r.wing);
    if(ride){
      $('doorOut').hidden=true;
      $('doorBack').disabled=ride.age>0&&ride.age<9;
    }
    $('doorBack').onclick=()=>{close();game.go(r.exit,true);};
    $('doorOut').onclick=()=>{close();h.leave();};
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
    const i=c.active.i,s=c.state;
    const tide=['退潮','中水','满水'][s.level];
    const detail=s.open?'遗迹已接通':!i?tide+' · '+(s.free?'松缆':'系泊'):i===1?(s.loop?'下层声道':'上层声道'):(s.up?'上升风':'横风')+(s.dust?' · 沾着花粉':s.wet?' · 羽毛湿润':'')+(s.shell?' · 衔着果壳':'');
    const count=c.relics[i].filter((_,j)=>s.cache&(1<<j)).length+Number(s.claimed);
    panel(c.active.label+' · '+detail,'<canvas id="map" width="970" height="608" style="display:block;width:100%;height:auto;max-width:min(100%,86vh);margin:auto;cursor:pointer;border-radius:12px" aria-label="选择探过的地点步行前往"></canvas>'+
      '<p class="fine">橙点是你　实线可走　点已探过的地方步行　宝箱 '+count+'/5</p>'+
      '<div class="footer"><button id="exitCave">返回洞口</button><button id="clue">想一想</button><button id="resumeCave" class="gold">继续探索</button></div><p id="riddle" hidden></p>');
    $('resumeCave').onclick=close;
    $('exitCave').onclick=()=>{close();c.exit();};
    let depth=0;
    $('clue').onclick=()=>{
      const hints=['看看拱顶、桅杆和水线的相对高度。','留意两边回声的先后。','风能托住花，也会带走东西。'];
      $('riddle').hidden=false;$('riddle').textContent=depth===1?hints[i]:c.hint(depth===2);
      depth++;$('clue').textContent=depth===1?'再给一点提示':'查看具体解法';
      $('clue').hidden=depth===3;$('riddle').scrollIntoView({block:'nearest'});
    };
    const canvas=$('map'),ctx=canvas.getContext('2d'),x=p=>472+p.x*18,z=p=>500+p.z*17;
    ctx.fillStyle=['#153641','#312539','#173936'][i];ctx.fillRect(0,0,970,608);
    for(const k of c.edges){
      ctx.strokeStyle=k.open()?'#c6a96e':'#8a9193';ctx.lineWidth=k.open()?11:6;
      ctx.setLineDash(k.open()?[]:[11,11]);ctx.beginPath();ctx.moveTo(x(k.a),z(k.a));ctx.lineTo(x(k.b),z(k.b));ctx.stroke();
    }
    ctx.setLineDash([]);ctx.textAlign='center';ctx.font='bold 25px Pen,sans-serif';
    for(const p of c.rooms){
      const seen=s.seen&p.bit,u=x(p),v=z(p);
      ctx.fillStyle=seen?'#92b69c':'#56696d';
      ctx.fillRect(u-p.w*15,v-p.d*14,p.w*30,p.d*28);
      ctx.fillStyle=seen?'#153531':'#eeead8';ctx.fillText(seen?p.name:'?',u,v+7);
      const chest=c.props.find(a=>a.room===p.id&&a.kind==='chest');
      if(chest&&seen){ctx.fillStyle='#ffdb77';ctx.fillText(c.collected(chest)?'✓':'◇',u,v-p.d*14-6);}
    }
    ctx.beginPath();ctx.arc(x(g),z(g),12,0,Math.PI*2);ctx.fillStyle='#f68238';ctx.fill();
    ctx.strokeStyle='#fff1cb';ctx.lineWidth=4;ctx.stroke();
    canvas.onclick=ev=>{
      const r=canvas.getBoundingClientRect(),u=(ev.clientX-r.left)*970/r.width,v=(ev.clientY-r.top)*608/r.height;
      const q=c.rooms.find(a=>Math.abs(u-x(a))<a.w*18&&Math.abs(v-z(a))<a.d*17);
      if(!q||!(q.bit&s.seen)||c.travel||c.opening)return;
      if(!c.route(q).length){$('riddle').hidden=false;$('riddle').textContent='这里的路暂时没通。';return;}
      close();game.go(q);
    };
  }
  function atlas(){
    if(game.rooms.active)return households();
    if(game.cave.active)return caveBook();
    const b=W.inTown(g.x,g.z);
    if(b&&!trip.flight)streets(b);
    else if(W.edge(g.x,g.z)>0||trip.flight)worldAtlas();
    else villageAtlas();
  }
  function returnHome(){
    if(L.ride||g.holding||g.minnow||game.home.held)return tipAfterClose('先下船或放下嘴里的东西');
    close();
    const w=game.legacy;
    if(w.festival.active){game.go(w.shutter,false);return;}
    if(T.dist(w.plaza,g)>16||trip.flight)trip.jump(W.home);
    game.go(w.flag,true);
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
    if(game.legacy.invited)place('reunion','home','山谷归家节',returnHome,'gold');
    if(job&&target&&!trip.pin&&!target.field&&W.edge(target.x,target.z)<=0){
      place('tracked','leaf',job[1],()=>go(target,false),'way gold');
    }
    place('further','map','远行地图',()=>worldAtlas());
    place('homes','home','八方人家',()=>worldAtlas(true));
    place('chronicles','map','八方长卷',adventureBook);
    place('caves','cave','三处洞天',caveBook);
    place('households','home','登门拜访',households);
    place('sagas','map','山谷纪行',routeBook);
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
      '<div class="footer"><button id="archives">存档与迁移</button><button id="restart">重新开始</button><button class="gold" id="back">继续玩</button></div>','settings');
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
    for(const [key,name,lo,hi] of pads)range('prefs',name,prefs[key],v=>{prefs[key]=v;layout();storePrefs();},lo,hi);
    for(const [key,caption] of [['left','左手操作，右手移动'],['centre','停步后镜头自动回正'],['hints','近处动作提示'],['touch','始终显示触屏按键']]){
      const row=document.createElement('label'),box=document.createElement('input');
      row.textContent=caption;box.type='checkbox';box.checked=prefs[key];
      box.onchange=()=>{prefs[key]=box.checked;storePrefs();layout();if(key==='touch')mode(coarse.matches);};
      row.append(box);$('prefs').append(row);
    }
    $('centre').onclick=()=>{close();resetView();};
    const chapters=[
      ['移动与镜头',touch?'空白一侧拖动行走，推远奔跑。按键一侧拖动转向，在奇观处下拉可仰望。两指同时落下捏合缩放。':'WASD 或方向键走，Shift 跑。右键拖动转向，在奇观处下拉可仰望。滚轮缩放，V 回正。点地面直接走过去。'],
      ['拾取与鹅嘴','点物品走近叼起，点左上的物品看能放到哪。靠近鱼影可抓鱼，衔住后能吃、放生或带到猫旁。叼住后用轻啄键（R）抛出。按住展翅再嘎叫可威慑村民。'],
      ['长按与轻步','朝向够不着的东西长按互动，长按嘎叫拖长尾音。按住轻步趴下，静止片刻会装死，朝下坡移动会滑行。切换轻步后展翅可扇风甩水，轻啄可理羽。'],
      ['苹果和桌布','咬住面包街的青色桌布往外退，慢拉会带翻杯子，冲刺抽布能让杯子留在桌上。捡起桌布，轻步靠近落地的苹果能兜住三颗，送还果车或拿去烤派。轻啄能抖出苹果。'],
      ['布料妙用','叼着空的桌布、野餐布或晾衣布轻步，可以挡住正面居民的视线。下水或在洗衣盆浸湿后，带到火旁扑火。湿布会变重，迎风晾干更快。'],
      ['树枝和火','撞树抖落树枝，或去面包炉旁叼柴。用火苗点亮路灯，雨天可以躲在檐下。'],
      ['飞行','飞行中按住冲刺俯冲，松开借势拉升。瀑布、炉火和迎面山坡有上升气流。跟候鸟同向飞能借到风。'],
      ['农场后门','低身钻过围板，或咬住绳结再往后拉。坐到蛋窝里保持安静，有动物靠近就叫一声护巢。'],
      ['石泉合照','靠近石泉南边的三脚架互动。找邮差、奶奶和孩子，长鸣邀请他们，或带来他们喜欢的物品。闪光后到珍藏里的明信片看照片。'],
      ['水殿与旧驿','沉钟水殿的闸后在冒泡，水獭也在听。雪埋旧驿两侧的岩壁会回应嘎叫，比较声音和雪粉的方向。'],
      ['乘风与收翅','旋叶处能升高，燕群旁嘎叫可加速。冲刺俯冲，松开拉升。低飞可掠水，按住低飞并松开方向可盘旋。候鸟与车队可在远行地图「乘风拾遗」寻找。'],
      ['山路上的发现','衔住藤蔓往后拉，试着向回音拱长鸣。地热能融冰，湿羽能浇花，叼鱼靠近火堆可以烤熟。坐船时展翅能加速，轻步靠近认得的鸟再长鸣会学它叫。'],
      ['解谜与洞穴','靠近机关看动作，在线索处听提示。解过的山道谜题可从地图重玩。洞内地图的实线是能走的路，虚线是未通的路。'],
      ['探索与珍藏','轻步靠近动物，停下记录。遗迹开箱可得胸针，在珍藏里佩戴。村内纪念品收进芦苇收藏册，可带回鹅窝布置。'],
      ['键盘快捷键','E 互动　R 轻啄　F 展翅或潜水　空格嘎叫　X 轻步　C 物品用途　M 地图　Q 手册　B 珍藏　Esc 设置或关闭。手册左右键翻页。']
    ];
    for(const [title,copy] of chapters){
      const d=document.createElement('details');d.open=title===chapters[0][0];
      d.innerHTML='<summary>'+title+'</summary><p>'+copy+'</p>';
      $('content').querySelector('.manual').append(d);
    }
    $('archives').onclick=()=>{save();archives();};
    $('restart').onclick=()=>{
      panel('重开这次探险？','<p>只重置当前旅程，保留相册和重开前的备份。也可以返回设置新建另一份旅程。</p><button id="cancel">取消</button> <button id="again">确定重开</button>','settings',settings);
      $('again').onclick=()=>{
        try{diary.write(T.newGame().save(),true);resetting=true;location.reload();}
        catch{close();tip('无法创建备份，未重开。');}
      };
      $('cancel').onclick=settings;
    };
    $('back').onclick=close;
  }
  $('settings').onclick=settings;
  function release(){
    game.body.cancel();holdIds.clear();
    wingId=null;L.brace(false);keys.clear();gestures.reset();pointer=hover=null;stopStick();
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
      }else if(pane===(game.cave.active||game.rooms.active?'map':pages[k]))close();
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
      else if(holds[k]){keys.add(k);press(holds[k]);}
      else if(k==='KeyV')resetView();
      else game.use();
    }
  });
  window.addEventListener('keyup',e=>{
    if(!keys.delete(e.code))return;
    if(e.code==='KeyF'&&wingId===null)L.brace(false);
    if(holds[e.code])lift(holds[e.code]);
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
    const tablet=game.quality.profile==='tablet';
    stick=d>(tablet?8:6)?{x:dx/d,z:dy/d,run:d>w*(tablet?.37:.32)}:null;
    pad.classList.toggle('run',!!stick?.run);input();
  }
  function nearbyAt(e,list=game.actions()){
    let nearest=null,d=e.pointerType==='mouse'?23:game.quality.profile==='tablet'?39:33;
    const target=game.guide();
    for(const p of list){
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
    pointer=hover=null;game.almanac.outlook=0;trip.explore.panorama=0;game.feedback.interrupt();
    if(!gestures.start(e,app.clientWidth))return;
    canvas.setPointerCapture(e.pointerId);
    if(gestures.zooming)stopStick();
  };
  canvas.onpointermove=e=>{
    if(!playing||paused)return;
    const action=gestures.move(e);
    if(!action){if(e.pointerType==='mouse'&&!e.buttons)pointer=e;return;}
    if(action.scale)view.scale(action.scale);
    else if(action.turn!==undefined){
      T.bearing+=action.turn*4.3*prefs.sensitivity/app.clientWidth;
      if(Math.abs(action.tilt)>Math.abs(action.turn)*.28)view.tilt(action.tilt*2*prefs.sensitivity/app.clientHeight);
      input();
    }else drag(action);
  };
  canvas.onpointerleave=()=>{pointer=hover=null;};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(gestures.end(e,true).stop)stopStick();};
  canvas.onpointerup=e=>{
    const {stop,tap}=gestures.end(e);
    if(stop)stopStick();
    if(!tap||!playing||paused)return;
    const nearest=nearbyAt(e);
    if(nearest&&!game.rooms.active&&trip.divert(nearest))return;
    if(nearest){game.go(nearest,true);return;}
    const hit=!game.rooms.active&&game.beak.target();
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
    if(playing&&!paused){e.preventDefault();game.feedback.interrupt();view.scale(Math.exp(T.clamp(e.deltaY*(e.deltaMode?16:1),-126,126)*.0012));}
  };
  function toggleQuiet(){
    quiet=!quiet;$('quiet').classList.toggle('on',quiet);
    $('quiet').setAttribute('aria-pressed',quiet);input();
  }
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
  const holds={Space:'honk',KeyX:'quiet',KeyE:'use'},holdIds=new Map();
  function press(id){
    if(game.rooms.active){
      if(id==='use')game.use();
      else if(id==='honk')game.honk();
      else if(id==='quiet')toggleQuiet();
      return;
    }
    if(id==='use'&&(game.home.held||!game.body.stretchTarget())){game.use();return;}
    game.body.press(id);
    if(id==='honk')game.honk();
  }
  function lift(id,cancel=false){
    if(game.rooms.active)return;
    const tap=game.body.release(id);
    if(!cancel&&tap){
      if(id==='quiet')toggleQuiet();
      if(id==='use')game.use();
    }
    if(id==='quiet')input();
  }
  for(const id of Object.values(holds)){
    const button=$(id);
    button.onpointerdown=e=>{
      if(e.button!==0||holdIds.has(id))return;
      holdIds.set(id,e.pointerId);button.setPointerCapture(e.pointerId);press(id);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(holdIds.get(id)!==e.pointerId)return;
      holdIds.delete(id);lift(id,e.type!=='pointerup');
    };
    button.onclick=e=>{if(!e.detail){press(id);lift(id);}};
  }
  function put(el,x,y){
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
  }
  function label(id,words){if($(id).textContent!==words)$(id).textContent=words;}
  function hud(){
    app.classList.toggle('striding',g.speed>2.2);
    const list=game.actions(),target=game.guide();
    if(pointer){hover=nearbyAt(pointer,list);pointer=null;}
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
    label('skill',game.aerial.ride?'离车':game.aerial.lore.done.has(2)&&game.map.wet(g.x,g.z)&&g.speed>1.4&&W.edge(g.x,g.z)>0&&!trip.flight?'起飞':game.wonders.near()?.word==='扇风'?'扇风':game.rooms.active?'扇风':L.ride?'鼓风':game.cave.active?close?.key==='wing'?close.word:'展翅':trip.roof.on?'起飞':trip.flight?'收翅':road.heat&&!road.current?'扑火':road.snow&&!road.current?'抖雪':(g.quiet||road.current?.k===2)&&!game.map.wet(g.x,g.z)&&road.drip?'甩水':(road.current||gust||game.journeys.canFan()||g.quiet)&&!game.map.wet(g.x,g.z)?'扇风':trip.inside&&!g.holding&&!game.map.wet(g.x,g.z)?'借风':game.map.wet(g.x,g.z)&&!L.ride?'潜水':L.braced?'威慑':'展翅');
    if(wing.getAttribute('aria-label')!==wing.textContent){
      wing.setAttribute('aria-label',wing.textContent);
      wing.title=game.rooms.active?'扇风 · F':L.ride?'扇动翅膀，给小船加速':game.cave.active?wing.textContent:trip.roof.on?'从屋顶再次起飞':road.current?'在地面扇风，离开谜题后可借风飞行':trip.flight?'收翅落地':trip.inside?'借风飞行，F 收翅':'按住展翅，嘎叫威慑';
    }
    wing.classList.toggle('spread',L.braced||trip.flight);
    wing.hidden=!!game.cave.active&&(!!game.cave.travel||!!game.cave.opening||close?.key==='wing');
    const act=UI.action(game,close,!game.rooms.active&&game.beak.target());
    const pose=game.body;
    label('quiet',trip.flight?(trip.air.orbit?'盘旋':trip.air.low>.5?'掠行':'低飞'):pose.dead?'装死':pose.low?'趴伏':'轻步');
    if(!game.rooms.active&&!game.frolic.carry&&g.quiet&&!game.home.held&&pose.coat()&&!game.cave.active&&!g.holding&&!g.minnow&&!trip.flight&&!game.map.wet(g.x,g.z))act.extra='理羽';
    const use=$('use'),nip=$('nip');
    use.hidden=!act.word;
    if(act.word)label('use',act.word);
    nip.hidden=!act.extra;
    if(act.extra)label('nip',act.extra);
    use.classList.toggle('on',!!act.object||!!g.holding||!!road.current);
    if(game.time+game.cave.clock+game.rooms.elapsed>noticeUntil)$('notice').hidden=true;
    const hot=hover&&list.includes(hover)&&T.dist(g,hover)<9?hover:null;
    const near=hot||act.object;
    game.intent=near&&near!==g&&T.dist(g,near)<3.6?near:null;
    const tracked=prefs.hints&&game.tracked&&target&&list.includes(target)&&T.dist(g,target)<6?target:null;
    view.hint(near===g||near===game.legacy.shutter||near?.findable||act.beak&&!hot?null:near,tracked);
    focusCue(act);
  }
  const cue=$('cue');
  let cueItem,cueSince;
  function focusCue(act){
    const obj=act.object;
    if(obj!==cueItem){cueItem=obj;cueSince=game.time+game.cave.clock+game.rooms.elapsed;}
    const moving=g.speed>4.5&&!act.detour;
    if(!prefs.hints||!obj||obj===game.legacy.shutter||obj===g||moving||game.time+game.cave.clock+game.rooms.elapsed-cueSince<.16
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
    if(warning||!canSave)tip(warning||'浏览器无法保存进度',4);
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
    let last=performance.now(),nextWarm=last+1100;
    const mist=$('river-mist');let ferryMist=0;
    function frame(now){
      requestAnimationFrame(frame);
      let dt=Math.min(.12,(now-last)*.001);last=now;
      if(document.hidden)return;
      if(now>nextWarm){
        nextWarm=view.warm(canWarm)?Infinity:now+1800;
      }
      if(paused){view.redraw();return;}
      if(playing){
        // Use equal substeps so a tiny remainder cannot decide the pose
        // and follow speed of the entire displayed frame.
        const steps=Math.ceil(dt*40);
        for(let i=0;i<steps;i++)game.tick(dt/steps);
        if(!prefs.centre||gestures.active||g.speed||game.cave.active||game.rooms.active||trip.flight)cameraRest=0;
        else if((cameraRest+=dt)>1.7&&T.bearing){
          T.bearing=T.turn(T.bearing,0,1-Math.exp(-dt*2.7))%(2*Math.PI);
          if(Math.abs(Math.sin(T.bearing/2))<.001)T.bearing=0;
        }
        const ride=game.journeys.voyage;
        const alpha=game.rooms.doorway||(ride?1-T.smooth(.14,.85,Math.abs(ride.age-1.44)):0);
        if(ferryMist!==alpha)mist.style.opacity=String(ferryMist=alpha);
        const j=Math.floor(g.stride/Math.PI);
        if(j!==stepIndex){
          stepIndex=j;
          if(!quiet&&!trip.flight)sound.step(j%2,game.rooms.active?'wood':game.cave.active?L.dive||game.cave.wet()?'water':game.cave.room()?.style==='timber'?'wood':'stone':game.almanac.surface());
        }
        const beat=Math.floor(game.time*3.6),area=T.area(game.rooms.active?game.rooms.returnAt:g),region=trip.region;
        const chase=!game.rooms.active&&game.npcs.some(n=>n.mode==='chase'&&T.dist(g,n)<11);
        const night=L.period==='夜晚',local=trip.towns.active;
        sound.score({area,region,chase,night,room:!!game.rooms.active,flight:trip.flight,cave:!!game.cave.active,
          dive:L.dive>0,listen:!!game.journeys.listening||trip.road.current?.k===10||local?.i===7&&!local.stage});
        sound.landscape(game,T.bearing);
        sound.advance(game.feedback.active);
        if(game.cave.active)sound.grotto(game.cave);
        if(!game.rooms.active&&!game.cave.active&&beat!==lastBeat){
          lastBeat=beat;
          sound.music(region>=0?region:area,beat,chase,L.rain>.4,night,
            game.map.wet(g.x,g.z)?1:Math.max(0,1-T.dist(g,game.sites.spring)/5));
        }
        if(game.time+game.cave.clock+game.rooms.elapsed-lastSave>=4)save();
      }
      view.render(dt,!playing,cover);if(playing){expose();hud();}
    }
    requestAnimationFrame(frame);
  }
  boot().catch(e=>{
    console.error(e);$('start').textContent='加载失败，点击重试';$('start').disabled=false;
    $('start').onclick=()=>location.reload();
  });
})(globalThis.Trail);

