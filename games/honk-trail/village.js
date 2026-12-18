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
    if(!ev.target.closest?.('.panel,#uses')||ev.touches.length>1)suppress(ev);
  },{passive:false});
  const coarse=matchMedia('(pointer:coarse)');
  app.classList.toggle('touch',coarse.matches);
  app.addEventListener('pointerdown',e=>{
    app.classList.toggle('touch',e.pointerType!=='mouse');
    $('play').classList.remove('keyboard');clearRange();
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
  const photos=new Map(),keys=new Set(),touch=new Map();
  let stick=null,quiet=false,pinch=null;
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
  function panel(title,html){
    paused=true;$('uses').hidden=true;release();$('panel-title').textContent=title;$('content').innerHTML=html;
    $('overlay').hidden=false;$('close').focus({preventScroll:true});$('overlay').querySelector('.panel').scrollTop=0;
  }
  function close(){$('overlay').hidden=true;paused=false;input();}
  $('close').onclick=close;
  $('overlay').onclick=e=>{if(e.target===$('overlay'))close();};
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
  let page=0;
  function section(title){
    panel(title,'<div class="tabs"></div><div id="pages"></div>');
    $('overlay').querySelector('.panel').scrollTop=0;
    const buttons=[['任务 '+game.done.size+'/'+T.jobs.length,()=>journal(page)],['秘密 '+L.stamps.size+'/'+T.secrets.length,secrets],['收藏 '+L.memories.size+'/'+L.treasures.length,()=>collection(false)]];
    buttons.push(['山野珍藏',()=>fieldbook()]);
    if(photos.size)buttons.push(['明信片',()=>{
      section('旅途相册');
      for(const [title,src] of photos){
        const img=document.createElement('img');img.src=src;img.alt=title;
        const p=document.createElement('p');p.textContent=title;$('pages').append(p,img);
      }
    }]);
    buttons.forEach(([label,click],i)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=click;
      if(i===['捣蛋手册','秘密印章','芦苇收藏册','山野珍藏','旅途相册'].indexOf(title))b.className='current';
      $('content').querySelector('.tabs').append(b);
    });
  }
  function fieldbook(which=0){
    if(game.cave.active)return caveBook();
    const f=trip.explore,box=W.album;
    section('山野珍藏');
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
        const panel=$('overlay').querySelector('.panel'),top=panel.scrollTop;
        f.wear(a.j);fieldbook();panel.scrollTop=top;
      };
      grid.append(row);row.append(go,pin);
    }
  }
  function journal(area){
    if(game.cave.active)return caveBook();
    page=(area+T.areas.length)%T.areas.length;
    section('捣蛋手册');
    const jobs=T.jobs.filter(j=>j[5]===page);
    $('pages').innerHTML='<div class="turn"><button id="prev" aria-label="上一页">‹</button><strong>'+T.areas[page][0]+'　'+jobs.filter(j=>game.done.has(j[0])).length+' / '+jobs.length+'</strong><button id="next" aria-label="下一页">›</button></div><div class="grid"></div><p class="fine">第 '+(page+1)+' / 7 页　·　点任务在地图上标记，再点一次取消</p>';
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
  const W=T.wild,trip=game.trip;
  let relief;
  function worldAtlas(stories=false,puzzles=false){
    const towns=trip.towns,events=towns.all.reduce((n,s)=>n+s.stage,0);
    const count=W.summits.filter(p=>trip.lit.has(p.id)).length;
    const ports=W.ports.filter(p=>trip.lit.has(p.id)).length;
    const focus=trip.pin||trip.next(g.x,g.z,245)||W.summits.filter(p=>!trip.lit.has(p.id)).sort((a,b)=>T.dist(a,g)-T.dist(b,g))[0];
    panel(puzzles?'山道谜题　'+W.riddles.filter(p=>trip.lit.has(p.id)).length+' / 12':stories?'八方人家　'+events+' / 16':'八方灯火　'+count+' / 8','<div class="journey"><div><canvas id="far-map" width="1000" height="800" aria-label="点星标寻灯，点亮后可以飞回"></canvas>'+
      '<div class="mapnote">白点是你　 ✦ 山顶大灯　 ⌂ 聚落　 · 沿途驿站</div></div><div id="routes"></div></div>');
    const c=$('far-map').getContext('2d'),menu=$('routes');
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
      if(L.ride){close();tip('先在码头下船');return;}
      close();
      if(trip.jump(p))return;
      trip.aim(p);
      if(p.kind==='summit')tip(p.label+' · '+W.regions[p.i].gift+'　'+Math.round(T.dist(g,p))+' 米',2.75);
    }
    function button(label,fn,cls=''){
      const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;menu.append(b);return b;
    }
    button('三处洞天　'+game.cave.sites.filter(p=>game.cave.done(p.i)).length+'/3',caveBook,'way');
    button('遗迹与宝箱　'+trip.explore.badges.size+'/16',()=>fieldbook(),'way');
    if(puzzles){
      for(const p of [...W.riddles.slice(8),...W.riddles.slice(0,8)]){
        const solved=trip.lit.has(p.id),prefix=p.riddle<8?W.regions[p.i].name+' · ':'';
        button((solved?'◆ ':'◇ ')+prefix+p.label,()=>{
          close();if(L.ride){tip('先在码头下船');return;}
          if(g.holding){tip('先放下嘴里的东西');return;}
          trip.road.replay(p);
        },solved?'lit':'');
      }
      button('已解开的谜题可以重玩 · 返回远行地图',()=>worldAtlas(),'way');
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
    button('山道谜题　'+W.riddles.filter(p=>trip.lit.has(p.id)).length+'/12',()=>worldAtlas(false,true),'way');
    button('八方人家　'+events+'/16',()=>worldAtlas(true),'way');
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
      panel('三处洞天','<div id="places"></div><p>选洞口乘风前往。落地后按 E 入洞。洞里的变化会保留，随时可以打开地图离开。</p>');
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
    panel('山谷地图','<div class="atlas-spread"><canvas id="map" width="912" height="624" aria-label="点地图上的目的地行走"></canvas><div id="places"><button id="homes" class="gold">八方人家</button><button id="caves">三处洞天</button><button id="ruins" class="gold">遗迹与宝箱</button><button id="further">远行地图</button><button id="launch">乘风出村</button></div></div><p>白点是你，橘点是居民，黄点是追踪目标。也可以点地图走动。</p>');
    const puzzles=document.createElement('button');puzzles.textContent='山道谜题';puzzles.onclick=()=>worldAtlas(false,true);$('places').insertBefore(puzzles,$('further'));
    $('caves').onclick=caveBook;
    $('ruins').onclick=()=>fieldbook();
    $('homes').onclick=()=>worldAtlas(true);
    $('further').onclick=()=>worldAtlas();
    $('launch').onclick=()=>{close();trip.aim(W.home);};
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
      const r=map.getBoundingClientRect();
      const q={x:76*(e.clientX-r.left)/r.width-38,z:52*(e.clientY-r.top)/r.height-26};
      close();
      if(target&&T.dist(target,q)<1.55)game.go(target,game.actions().includes(target));
      else game.go(q);
    };
  }
  $('atlas').onclick=atlas;
  $('settings').onclick=()=>{
    panel('山谷小贴士','<div id="mixer"></div><p>点地面走路，点目标互动。靠近鱼影、居民和小动物，按 R 或点出现的动作。潜水能抓更远的鱼。抓住后按 R 吃鱼，短时间游得更快。按 E 放生，带到猫旁边可以喂猫。地图里选「三处洞天」探索洞穴，M 查看洞内通道。飞到屋顶上空按 F 收翅落脚。近处物品会闪光，手册选中的目标可以在地图里查看。<br>手指在左半屏拖动，推到底就能跑。按住展翅再嘎叫，可以吓退面前的人。水中点同一键潜水。</p><p>按 B 或点地图里的「遗迹与宝箱」。切换轻步，在动物附近停下就能记录生灵。找到遗迹机关后可以开宝箱。手册里能换胸针、查物藏。<br>拖右半屏或鼠标右键转动视角，双指捏合或滚轮缩放。</p><p>地图里的「山道谜题」可以选地点和重玩。谜题旁按 F 扇风，E 或点「线索」查看提示。轻步能躲进高草，冲刺能撞落积雪。</p><p>在地图选「八方人家」拜访聚落。到达后按 M 看本地街巷，沿街有三处新发现。完成第一段就能飞回，完成第二段可带伙伴去野外。按 E 或点「线索」听居民提示。</p><p>广场旁的热气球带你乘风出村。野外按 F 起飞或收翅，靠近按 E 互动。飞行时在金环旁嘎叫可以加速。沿途按 E 探索，在地图里可继续行程。M 可切换远行地图，点亮的驿站能直接飞回。</p><p>方向键或 WASD 移动，Shift 冲刺，X 切换轻步，E 互动，空格嘎叫。F 展翅或潜水，C 查看手中物品的用途，M 地图，Q 手册。滚轮或双指缩放。</p><p>'+L.period+' · '+L.weather+'　已探索 '+L.seen.size+'/7 区　·　'+(canSave?'本机自动存档':'仅本次有效')+'<br>v'+buildId+(!hosted?' · 离线单文件':localReady?' · 已缓存':'')+'</p><button id="restart">重新开始</button><button class="gold" id="back">继续玩</button>');
    for(const [key,caption] of Object.entries({music:'音乐',world:'环境和鸟鸣',action:'动作和提示'})){
      const row=document.createElement('label'),slider=document.createElement('input');
      row.textContent=caption;slider.type='range';slider.value=Math.round(sound.volume(key)*100);
      slider.oninput=()=>sound.volume(key,Number(slider.value)/100);
      row.append(slider);$('mixer').append(row);
    }
    $('restart').onclick=()=>{panel('重开这次探险？','<p>此浏览器的任务、秘密印章和收藏会清空。</p><button id="again">确定重开</button><button id="cancel">取消</button>');$('again').onclick=()=>{resetting=true;try{localStorage.removeItem(saveKey);}catch{}location.reload();};$('cancel').onclick=close;};
    $('back').onclick=close;
  };
  function release(){
    dragId=wingId=null;L.brace(false);$('stick').classList.remove('moving');keys.clear();stick=null;touch.clear();pinch=null;$('stick').firstElementChild.style.transform='';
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
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&(e.movementX||e.movementY))$('play').classList.remove('keyboard');
  });
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!$('uses').hidden){$('uses').hidden=true;return;}
    if(e.code==='Escape'&&paused){close();return;}
    if(!playing||paused||e.ctrlKey||e.metaKey||e.altKey)return;
    app.classList.remove('touch');$('play').classList.add('keyboard');
    if(e.code==='KeyB'&&!e.repeat){e.preventDefault();fieldbook();return;}
    if(e.code==='KeyX'&&!e.repeat)$('quiet').click();
    if(['KeyQ','KeyM','KeyR','Space','KeyE','KeyF','KeyC'].includes(e.code)){
      e.preventDefault();if(e.repeat)return;
      if(e.code==='KeyR')game.nip();else if(e.code==='KeyC')cargo();else if(e.code==='KeyF')L.brace(true);else if(e.code==='Space')game.honk();else if(e.code==='KeyE')game.use();
      else if(e.code==='KeyQ')$('book').click();else atlas();
      return;
    }
    if(e.code.startsWith('Arrow'))e.preventDefault();
    keys.add(e.code);input();
  });
  window.addEventListener('keyup',e=>{if(e.code==='KeyF')L.brace(false);keys.delete(e.code);input();});
  const pad=$('stick'),canvas=$('valley');
  function drag(e){
    // Movement stays relative to first contact even when the circle has to
    // move inwards to fit a corner of the screen.
    const start=touch.get(e.pointerId),x=e.clientX-start.x,z=e.clientY-start.z;
    const l=Math.hypot(x,z),w=pad.offsetWidth,k=Math.min(w*.33/(l||1),1);
    pad.firstElementChild.style.transform='translate('+x*k+'px,'+z*k+'px)';
    stick=l>6?{x:x/l,z:z/l,run:l>w*.32}:null;input();
  }
  let dragId=null,wingId=null;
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
    if(!playing||paused||e.button!==0&&e.button!==2)return;
    trip.explore.panorama=0;
    $('uses').hidden=true;canvas.setPointerCapture(e.pointerId);
    touch.set(e.pointerId,{x:e.clientX,z:e.clientY,turn:e.button===2,angle:T.bearing});
    if(touch.size===2){stopStick();pinch=Math.max(1,T.dist(...touch.values()));}
  };
  canvas.onpointermove=e=>{
    if(!playing||paused)return;
    const down=touch.get(e.pointerId);
    if(!down){if(e.pointerType==='mouse')hover=nearbyAt(e);return;}
    if(pinch!==null){
      if(touch.size===2){
        touch.set(e.pointerId,{x:e.clientX,z:e.clientY});
        const l=Math.max(1,T.dist(...touch.values()));view.scale(pinch/l);pinch=l;
      }return;
    }
    if(Math.hypot(e.clientX-down.x,e.clientY-down.z)>10)down.moved=true;
    if(down.turn||down.moved&&down.x>=app.clientWidth*.56){
      T.bearing=down.angle+(down.x-e.clientX)*4.3/app.clientWidth;input();return;
    }
    if(dragId===null&&down.moved){
      dragId=e.pointerId;pad.classList.add('moving');
      put(pad,T.clamp(down.x-pad.offsetWidth*.5,8,innerWidth-pad.offsetWidth-8),
        T.clamp(down.z-pad.offsetHeight*.5,8,innerHeight-pad.offsetHeight-8));
    }
    if(dragId===e.pointerId)drag(e);
  };
  canvas.onpointerleave=()=>{hover=null;};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(!touch.delete(e.pointerId))return;
    if(e.pointerId===dragId)stopStick();
    if(!touch.size)pinch=null;
  };

  canvas.onpointerup=e=>{
    const down=touch.get(e.pointerId);touch.delete(e.pointerId);
    if(e.pointerId===dragId){stopStick();return;}
    if(pinch!==null){if(!touch.size)pinch=null;return;}
    if(!down||down.moved||down.turn||!playing||paused)return;
    const nearest=nearbyAt(e);
    if(nearest&&trip.divert(nearest))return;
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
    if(e.button!==0||wingId!==null)return;
    wingId=e.pointerId;wing.setPointerCapture(e.pointerId);L.brace(true);
  };
  wing.onpointerup=wing.onlostpointercapture=wing.onpointercancel=e=>{
    if(e.pointerId===wingId){wingId=null;L.brace(false);}
  };
  wing.onclick=e=>{if(e.detail===0)L.ability();};
  $('nip').onclick=()=>game.nip();
  $('honk').onclick=()=>game.honk();$('use').onclick=()=>game.use();
  $('mute').innerHTML=sound.isMuted()?icons.soundOff:icons.soundOn;
  $('mute').onclick=()=>{sound.toggle();$('mute').innerHTML=sound.isMuted()?icons.soundOff:icons.soundOn;};
  function put(el,x,y){
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
  }
  function label(id,words){if($(id).textContent!==words)$(id).textContent=words;}
  function hud(){
    const list=game.actions(),target=game.guide();
    if(held!==g.holding){
      held=g.holding;$('uses').hidden=true;$('cargo').hidden=!held;
      if(held){$('cargo').innerHTML=icons[held.id]||held.label;$('cargo').title=held.label+' · 用途 C';}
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
    wing.classList.toggle('spread',L.braced);
    const commands={riddle:'探看',stop:close?.task==='use'?'动手':'线索',haven:'拜访',launch:'乘风',summit:'点灯',lamp:'点灯',spring:'起飞',keep:'收集',call:'嘎！',flap:'展翅',duck:'钻过',step:'踩踏',push:'推动',base:'布置',ride:'乘船',open:'开门',ring:'摇铃',dive:'潜水'};
    const local=trip.towns.active;
    const hit=game.beak.target(),primary=hit&&(g.minnow||!close&&!trip.detour&&!road.current&&!local);
    $('nip').hidden=!g.minnow&&(!hit||!!primary||hit.type==='site'||hit.type==='item'&&!hit.p.loud);
    if(!$('nip').hidden)label('nip',g.minnow?'吃鱼':hit.word);
    label('use',game.cave.active?close?.word||'线索':trip.roof.on?'起飞':close?.cave?'入洞':primary?hit.word:close?.local||close?.road||close?.findable?close.word:road.current?'线索':local&&local.stage<2?'线索':trip.detour?commands[trip.detour.kind]:close?.field&&trip.post(close)&&trip.lit.has(close.id)?'地图':L.ride?'下船':!g.holding&&close?.verb?commands[close.verb]:close?.id==='gate'?'开门':g.holding?(close?'交付':'放下'):close?(close.model?'叼起':close.id==='pump'?'开水':'嘎！'):trip.inside?trip.pin?'续程':'查看':'叼起');
    $('use').classList.toggle('on',!!primary||!!close||!!g.holding||!!trip.detour||!!road.current);
    if(game.time+game.cave.clock>noticeUntil)$('notice').hidden=true;
    const hot=hover&&list.includes(hover)&&T.dist(g,hover)<9?hover:null;
    // Only mark the actual interaction or a deliberate hover.
    const near=g.minnow?null:hot||trip.detour||close;
    // A local response on the object in reach. Navigation lives on the map.
    view.hint(near?.findable?null:near,null);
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
      if(paused||document.hidden)return;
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

