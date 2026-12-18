// Small painted symbols on the same 76 x 52 metre grid used for walking.
(function(T){
  'use strict';
  function villageMap(sheet,game,go){
    const map=sheet.querySelector('canvas'),c=map.getContext('2d');
    const x=v=>12*(v+38),y=v=>12*(v+26);
    const line=(color,w,points,fill)=>{
      c.beginPath();for(const [a,b] of points)c.lineTo(a,b);
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke();}
    };
    function oval(u,v,w,h,col){
      c.fillStyle=col;c.beginPath();c.ellipse(u,v,w,h,0,0,Math.PI*2);c.fill();
    }
    function block(u,v,w,h,col){c.fillStyle=col;c.fillRect(u,v,w,h);}
    c.lineCap=c.lineJoin='round';
    const grass=c.createLinearGradient(0,0,0,624);
    grass.addColorStop(0,'#8eb989');grass.addColorStop(.52,'#c5d891');grass.addColorStop(1,'#dfd391');
    block(0,0,912,624,grass);
    let seed=32;
    function rand(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    for(let j=0;j<112;j++)oval(rand()*912,rand()*624,18+rand()*68,9+rand()*33,j%3?'#feef9f21':'#4d9d7022');
    for(let j=0;j<480;j++){
      const u=rand()*912,v=rand()*624;
      line(j%4?'#467e4b40':'#fff8bdbc',2,[[u-3,v-2],[u,v+1],[u+3,v-3]]);
    }
    const river=[];
    for(let z=-27;z<24;z+=.25)river.push([x(T.stream(z)),y(z)]);
    for(const [size,col] of [[63,'#739d78'],[59,'#f5dda1'],[48,'#83caba'],[35,'#4dacb0']]){
      line(col,size,river);
      oval(x(-4),y(22.56),76+size*.55,39+size*.39,col);
    }
    for(let j=0;j<48;j++){
      const z=rand()*50-27,u=x(T.stream(z))+rand()*24-12;
      line('#c9eee1a6',2,[[u-4,y(z)],[u+5,y(z)]]);
    }
    for(const z of T.crossings){
      const v=y(z),u=x(T.stream(z));
      line('#c69c644a',22,[[0,v],[912,v]]);line('#ffdfa4',17,[[0,v],[912,v]]);
      block(u-38,v-14,76,32,'#875738');
      for(let j=-35;j<35;j+=9)block(u+j,v-9,7,22,'#d59b5b');
      for(const a of [-1,1])for(const b of [-1,1])oval(u+34*a,v+13*b,5,5,'#744435');
    }
    const trees=game.map.decor.filter(o=>o.model.startsWith('Tree')).sort((a,b)=>a.z-b.z);
    for(const p of trees){
      const u=x(p.x),v=y(p.z),r=8+rand()*6;
      oval(u+2,v+3,r,r*.54,'#4b774559');block(u-2,v-4,5,9,'#936443');
      if(p.model.includes('Fir')){
        for(let k=0;k<2;k++)line(null,0,[[u-r,v-11*k],[u,v-18-11*k],[u+r,v-11*k]],k?'#509163':'#34745a');
      }else{
        oval(u,v-9,r,r,'#498451');oval(u-2,v-14,r*.91,r*.89,'#79a851');oval(u-5,v-18,4,3,'#a2c567');
      }
    }
    for(const p of game.map.decor){
      if(!['Barn','Clock','Cottage','Cafe','Mill'].includes(p.model))continue;
      const u=x(p.x),v=y(p.z),tall=p.model==='Clock'||p.model==='Mill',h=tall?42:24,w=tall?13:22;
      oval(u+4,v,w+7,9,'#7a694344');block(u-w,v-h,2*w,h,'#ffebbc');
      block(u+5,v-h,w-5,h,'#e6b677');block(u-5,v-14,9,14,'#9b5f40');
      line('#934a33',3,[[u-w-5,v-h],[u-w+4,v-h-15],[u+w-4,v-h-15],[u+w+5,v-h]],'#d76f42');
      line('#ffac63',4,[[u-w+4,v-h-15],[u+w-5,v-h-15]]);
      if(p.model==='Mill'){
        for(let k=0;k<4;k++){
          const a=.48+Math.PI*.5*k;
          line('#8c5e3d',9,[[u,v-36],[u+31*Math.cos(a),v-36+31*Math.sin(a)]]);
          line('#fff4d4',6,[[u,v-36],[u+31*Math.cos(a),v-36+31*Math.sin(a)]]);
        }
      }else if(tall){
        oval(u,v-29,9,9,'#fff7da');line('#674825',2,[[u,v-35],[u,v-29],[u+4,v-29]]);
      }else for(const a of [-14,14])block(u+a-3,v-17,6,7,'#578e8b');
    }
    for(const p of game.npcs){
      oval(x(p.x),y(p.z),8,8,'#ffefc3');oval(x(p.x),y(p.z),5.7,5.7,'#d86638');
    }
    // Labels are real controls, so they remain legible and keyboard operable.
    const g=game.goose,target=game.tracked&&!game.trip.pin?game.guide():null;
    const markers=target?[g,target]:[g];
    T.areas.forEach(([name,u,v,,description],i)=>{
      const b=document.createElement('button');b.className='district';
      b.textContent=name;b.title=description;b.setAttribute('aria-label','去'+name);
      const crowded=markers.some(p=>Math.abs(p.x-u)<8.5&&p.z>=v-9&&p.z<=v+1);
      if(crowded&&v<0)b.classList.add('below');
      b.style.left=(x(u)/9.12)+'%';b.style.top=(y(crowded&&v>=0?v-6:v)/6.24)+'%';
      if(T.area(game.goose)===i)b.classList.add('here');
      b.onclick=()=>go({x:u,z:v},false,name);sheet.append(b);
    });
    if(target){
      const u=x(target.x),v=y(target.z);
      if(T.dist(target,g)<2)oval(x(g.x),y(g.z),27,27,'#ffdf58');
      oval(u,v,16,16,'#915732');oval(u,v,13,13,'#ffdf58');oval(u,v,6,6,'#fff8cf');
    }
    // The little goose faces the same direction as the player.
    const u=x(g.x),v=y(g.z);
    c.save();c.translate(u,v);
    oval(0,2,20,20,'#275547');oval(0,0,17,17,'#fff6d9');
    const d=Math.sin(g.yaw)<0?-1:1;
    oval(8*d,-5,2.5,2.5,'#2a413b');oval(16*d,1,8,4,'#f49531');block(-10,10,20,5,'#c74835');c.restore();
    map.onclick=ev=>{
      const r=map.getBoundingClientRect();
      const point=T.pos(76*(ev.clientX-r.left)/r.width-38,52*(ev.clientY-r.top)/r.height-26);
      if(target&&T.dist(point,target)<Math.max(1.55,1300/r.width))go(target,game.actions().includes(target));
      else go(point,false);
    };
  }
  T.villageMap=villageMap;
})(globalThis.Trail);
