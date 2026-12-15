(function (root) {
 'use strict';
 var Fair=root.FruitDriftFair, Catalog=root.FruitDriftCatalog, Sound=root.FruitDriftSound;
 function $(id) { return document.getElementById(id); }
 function add(parent,classes,tag) {
  var el=document.createElement(tag || 'i');
  el.className=classes;
  parent.appendChild(el);
  return el;
 }
 function create(pictures,farm,save) {
  var card=$('order'),last='',previous;
  function fruit(parent,model) {
   var icon=add(parent,'produce','canvas');
   icon.width=icon.height=120;
   var src=pictures[Catalog.image(model)],s=120/Math.max(src.width,src.height);
   icon.getContext('2d').drawImage(src,(120-src.width*s)/2,(120-src.height*s)/2,src.width*s,src.height*s);
   return icon;
  }
  function ticket(run,lesson) {
   var c=run.course;
   var age=c && c.delivered ? run.time-c.deliveredAt : Infinity;
   card.hidden=!c || lesson || (c.departed && (!c.reward || age>3.25));
   if (card.hidden) return;
   var recipe=c.recipe;
   var mode=!c.departed?'order':c.bonus && age<1.38?'mix':c.bonus && age<2.48?'juice':'gift';
   var swap=recipe.colors && mode==='order' && !c.slots.every(Boolean) ? Math.floor(run.time/2.6) : 0;
   var key=mode+c.slots.join('/')+':'+swap;
   if (previous===c && key===last) return;
   previous=c;
   last=key;
   card.textContent='';
   card.dataset.mode=mode;
   var guest=Fair.guests[recipe.guest];
   add(card,'market guest art-'+recipe.guest);
   if (mode==='order') {
    recipe.items.forEach(function (id,i) {
     var slot=add(card,'order-slot'+(c.slots[i]?' filled':''));
     if (recipe.colors) {
      var color=recipe.colors[i],examples=Fair.palette[color];
      slot.classList.add('color-'+color);
      if (swap) id=examples[swap%examples.length];
     }
     fruit(slot,c.slots[i] || id);
    });
    var wish=recipe.colors ? recipe.colors.join('色、')+'色水果' : recipe.items.map(function (id) {return Catalog.names[id];}).join('、');
    card.setAttribute('aria-label',guest+'想要'+wish+'，已摘 '+c.slots.filter(Boolean).length+' 个');
   } else if (mode==='mix') {
    var mixer=add(card,'market mixer art-5');
    mixer.style.setProperty('--juice',recipe.hue+'deg');
    c.slots.forEach(function (id,i) {
     fruit(mixer,id).style.animationDelay=i*.14+'s';
    });
    card.setAttribute('aria-label','榨果汁');
    Sound.play('blend');
   } else if (mode==='juice') {
    add(card,'market drink art-4').style.filter='hue-rotate('+recipe.hue+'deg)';
    card.setAttribute('aria-label',guest+'收到果汁啦');
   } else {
    add(card,'plant reward art-'+(c.reward==='water'?7:1));
    if (c.reward!=='water') fruit(card,c.reward);
    card.setAttribute('aria-label',c.reward==='water'?'果园长大啦':'种下了'+Catalog.names[c.reward]);
   }
  }

  function counts() {
   $('drinks').textContent=farm.drinks;
   $('picked').textContent=farm.picked;
   var active=farm.plots.some(function (p) {return p.water;});
   var ripe=farm.plots.some(function (p) {return p.stage===4;});
   $('garden-tip').textContent=ripe?'点一点，摘果子':active?'点水壶，浇浇水':'划船送水果，果园会长大';
  }

  function plot(el,p) {
   el.textContent='';
   el.disabled=!p.water && p.stage!==4;
   el.setAttribute('aria-label',!p.stage?'空地':Catalog.names[p.id]+(p.stage===4?'，摘果子':p.water?'，浇水':'，正在生长'));
   add(el,'plant soil art-0');
   if (!p.stage) return;
   var berry=p.id==='strawberry', vine=p.id==='grape';
   var art=p.stage===1?1:p.stage===2 && !berry && !vine?2:berry?4:vine?5:3;
   var plant=add(el,'plant crop stage-'+p.stage+' art-'+art);
   if (p.stage>=3) {
    var places=berry?[[30,50],[51,62],[72,43]]:vine?[[27,30],[54,25],[78,34]]:[[25,40],[46,20],[72,34],[53,53]];
    places.forEach(function (point) {
     var bud=p.stage===3 ? add(plant,'plant flower art-6') : fruit(plant,p.id);
     bud.style.left=point[0]+'%';
     bud.style.top=point[1]+'%';
    });
   }
   if (p.water) add(el,'plant can art-7');
  }

  function show() {
   var plots=$('plots');
   plots.textContent='';
   farm.plots.forEach(function (p,i) {
    var el=add(plots,'plot','button');
    el.type='button';
    plot(el,p);
    el.addEventListener('click',function () {
     var action=Fair.tend(farm,i);
     if (!action) return;
     save();
     counts();
     Sound.play(action);
     plot(el,p);
     if (action==='water') add(el,'plant watering art-7');
     else fruit(el,p.id).classList.add('picked');
    });
   });
   counts();
  }
  return {show:show,ticket:ticket};
 }
 root.FruitDriftGarden={create:create};
}(window));
