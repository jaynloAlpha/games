// Calendar time belongs to the journey, including when playing offline.
(function(T){
  'use strict';
  const {dist,pos,clamp,wild:W}=T;
  const seasons=['春','夏','秋','冬'];
  T.almanac=function({g,l,e,map,items,sites,npcs,send,clock,done}){
    const h=l.home,fountain=sites.spring,button=l.treasures[0];
    const visit=(base,dx,dz)=>({...pos(base.x+dx,base.z+dz),label:base.label,almanac:'trade',h:1.21,range:1.85});
    const stops=[visit(fountain,-4,5),visit(W.ways[0],4,5),visit(W.ways[9],-4,5),visit(W.ways[15],4,5)];
    const gift={almanac:'wish',word:'送花',range:1.53,h:1.33},seen=new Set();
    const rinse={...pos(fountain.x,fountain.z),almanac:'rinse',word:'洗苹果',range:2.52,h:1.05};
    const share={...pos(sites.birds.x,sites.birds.z),almanac:'share',word:'分苹果',range:1.65,h:.6};
    const a={day:-1,stops,look:null,outlook:0,startled:0,hatch:[-1,-1,-1],wish:-1,sold:-1,spun:-1};
    let reply=0,intro=0,invited=-1,rustle=0,bumpAt=-1;
    function schedule(){
      const t=(clock()+65)/480;
      a.yearPhase=t%12/12;
      if(a.day===Math.floor(t))return;
      a.day=Math.floor(t);a.quarter=Math.floor(a.day%12/3);a.season=seasons[a.quarter];
      a.guest=a.day%2?npcs[((a.day-1)/2)%npcs.length]:null;
      // A full circuit has both a market day and a rest day in each district.
      a.shop=a.day&&a.day%3===1?stops[Math.floor(a.day/3)%4]:null;
      a.pay=[0,2,0,1][a.quarter];a.receive=[1,3,2,3][a.quarter];
      if(a.shop)a.shop.word='换'+h.names[a.receive];
    }
    schedule();
    function report(){
      const lines=[a.season+'日 · 第 '+(a.day+1)+' 天'];
      if(a.guest)lines.push(a.guest.name+'过生日，'+(a.wish===a.day?'已送过祝福。':'送一朵花，或在身边嘎一声。'));
      if(a.shop)lines.push(a.shop.label+'有行商，'+(a.sold===a.day?'已换过货。':'一份'+h.names[a.pay]+'换一份'+h.names[a.receive]+'。'));
      lines.push(['白鹭正飞过芦苇滩。','白鹭在村口的湖边避暑。','白鹭沿芦苇滩南飞。','白鹭到暖湖过冬了。'][a.quarter]);
      if(h.repaired)lines.push('造好织机后，带一朵花拨水车染布。');
      return lines.join('　');
    }
    function free(){return !e.flight&&e.roof.y===null&&!g.holding&&!l.ride&&!l.legacy.festival.active;}
    function calm(){return a.guest&&!a.guest.carrying&&!['chase','bend','angry','flee','return'].includes(a.guest.mode);}
    function wish(flower){
      if(!calm()||a.wish===a.day||!free()||dist(g,a.guest)>(flower?1.73:2.8))return;
      if(flower&&!h.stock[2])return;
      a.wish=a.day;
      if(flower){h.stock[2]--;h.stock[3]++;}
      send('field',a.guest.name+'说，'+(flower?'花真好看！这根绒羽送给你。':'听到了，你在祝我生日快乐！'));
      send('burst',a.guest,'pink',14);send('signature','birthday');
      l.social.help(a.guest,'birthday');send('save');
    }
    function actions(list){
      if(g.holding===items.apple&&!l.ride&&!e.flight&&!l.legacy.festival.active)
        list.push(a.clean?share:rinse);
      if(!free())return;
      if(a.shop&&a.sold!==a.day&&dist(g,a.shop)<8)list.push(a.shop);
      if(calm()&&a.wish!==a.day&&h.stock[2]&&dist(g,a.guest)<6){
        gift.x=a.guest.x;gift.z=a.guest.z;list.push(gift);
      }
    }
    function use(p){
      if(g.holding===items.apple&&!l.ride&&!e.flight){
        if(p===rinse&&!a.clean&&dist(g,p)<2.71){
          a.clean=true;g.peck=.49;l.body.mud=0;
          send('burst',p,'blue',9);send('sound','splash');send('voice','tit',.68,share);send('save');
        }else if(p===share&&a.clean&&dist(g,p)<1.83){
          a.clean=false;g.holding=null;g.peck=.46;g.full=clock()+24;
          l.place(items.apple,sites.birds);send('burst',share,'gold',7);
          if(!l.memories.has(button.id)){intro|=1;rustle=clock()+.7;a.trail=true;}
          send('save');
        }
        return;
      }
      if(!free())return;
      if(p===gift){wish(true);return;}
      if(p!==a.shop||dist(p,g)>2.04||a.sold===a.day)return;
      if(!h.stock[a.pay]){send('field','行商想用'+h.names[a.receive]+'换一份'+h.names[a.pay]);return;}
      a.sold=a.day;h.stock[a.pay]--;h.stock[a.receive]++;
      send('burst',p,'gold',7);send('sound','pick');send('field','换到一份'+h.names[a.receive]);send('save');
    }
    function call(){
      wish(false);
      if(dist(g,fountain)<6&&!a.startled&&!l.legacy.festival.active){
        reply=.68;a.startled=7;intro|=1;
      }
    }
    function tick(dt){
      schedule();
      if(g.holding!==items.apple)a.clean=false;
      for(const q of l.body.broods)if(q.hatched&&a.hatch[q.i]<0)a.hatch[q.i]=clock();
      a.startled=Math.max(0,a.startled-dt);
      if(reply>0&&(reply-=dt)<=0)send('voice','robin',.64,fountain);
      a.look=null;
      if(clock()<600&&!l.legacy.festival.active&&dist(g,fountain)<12){
        // Follow the player's own mischief. The hedge itself hides the first keepsake.
        if(!intro)a.look=fountain;
        else if(!done.has('hat')&&items.hat.state==='home')a.look=items.hat;
        if(!l.memories.has(button.id)&&(a.trail||npcs[0].mode==='chase'||done.has('hat')||done.has('hide'))){
          a.look=button;
          if(clock()>rustle&&!(intro&2)){
            send('burst',button,'leaf',5);rustle=clock()+4;
            if(dist(g,button)<2.6||done.has('hide'))intro|=2;
          }
        }
      }
      if(calm()&&a.wish!==a.day&&invited!==a.day&&free()&&dist(g,a.guest)<4.5){
        invited=a.day;send('field',a.guest.name+'邀请你唱一声生日歌。');
      }
      a.outlook=g.speed>.3||g.route.length||e.flight?0:Math.max(0,a.outlook-dt);
      if(e.region>=0&&!e.flight){
        const p=W.summits[e.region];
        if(!g.route.length&&g.speed<.3&&p&&!seen.has(p.id)&&dist(g,p)<3.3){
          seen.add(p.id);a.outlook=3.6;
        }
      }
    }
    function surface(){
      if(e.roof.on)return 'wood';
      if(map.wet(g.x,g.z))return 'water';
      if(l.legacy.deck(g.x,g.z)!==null||T.bridge(g.x,g.z)||T.dock(g.x,g.z)||W.crossing(g.x,g.z)!==null)return 'wood';
      if(dist(g,fountain)<3.8||dist(g,W.ways[14])<8||dist(g,W.ways[17])<8)return 'stone';
      return e.region===6?'snow':l.rain>.38||l.body.mud>.4?'mud':e.region===5?'leaves':'grass';
    }
    function bump(){
      if(clock()<bumpAt)return;
      bumpAt=clock()+.82;send('bump',surface());
    }
    function restore(q){
      schedule();
      if(!q)return;
      for(const key of ['wish','sold','spun'])if(Number.isInteger(q[key])&&q[key]<=a.day)a[key]=q[key];
      for(const p of W.summits)if(Array.isArray(q.seen)&&q.seen.includes(p.id))seen.add(p.id);
      a.hatch=a.hatch.map((v,i)=>l.body.broods[i].hatched?clamp(Number(q.hatch?.[i])||0,0,clock()):-1);
      intro=q.intro&3;
      a.trail=q.trail===true;a.clean=q.clean===true&&g.holding===items.apple;
    }
    const save=()=>({seen:[...seen],intro,clean:!!a.clean,trail:!!a.trail,hatch:a.hatch.slice(),wish:a.wish,sold:a.sold,spun:a.spun});
    return Object.assign(a,{use,actions,tick,call,report,save,restore,surface,bump});
  };
})(globalThis.Trail);
