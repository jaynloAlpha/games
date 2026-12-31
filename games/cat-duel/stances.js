// Local rig measurements. Negative Y points up. Each rest pose has its own supports.
// hip, shoulder, skull, back depth, brisket, belly, far hind, far front, near hind, near front
const Stances = (() => {
  const poses = {
    cream:  [[-30,-94],[20,-148],[50,-189], 49,51,47, [49,-18],[130,-146],[-90,-13],[43,-97]],
    shadow: [[-77,-126],[41,-133],[98,-178], 39,43,38, [-39,-18],[98,-18],[-113,-13],[37,-13]],
    tiger:  [[-65,-114],[21,-134],[72,-171], 58,68,57, [-14,-21],[119,-21],[-125,-16],[37,-17]],
    baby:   [[-18,-63],[-2,-114],[26,-168], 53,44,52, [36,-20],[101,-111],[-51,-16],[45,-85]],
    snow:   [[-45,-49],[20,-126],[43,-167], 65,63,55, [5,-18],[87,-18],[-37,-13],[39,-13]],
    tank:   [[-66,-93],[25,-101],[77,-120], 78,65,60, [-36,-21],[97,-21],[-107,-16],[39,-15]],
    calico: [[-74,-122],[26,-92],[83,-118], 48,42,42, [-48,-21],[129,-19],[-105,-16],[61,-15]],
    tux:    [[-27,-80],[-16,-147],[10,-188], 41,41,39, [30,-18],[82,-133],[-64,-13],[-48,-105]],
    sand:   [[-34,-107],[18,-159],[53,-198], 36,36,34, [62,-69],[119,-148],[-65,-13],[-10,-109]],
    bamboo: [[-67,-60],[4,-103],[43,-128], 43,47,40, [11,-18],[125,-78],[-119,-13],[28,-58]],
    box:    [[-18,-93],[17,-154],[41,-203], 53,50,43, [61,-18],[133,-166],[-83,-13],[58,-135]],
    volt:   [[-70,-101],[30,-114],[73,-134], 38,42,34, [-20,-18],[140,-18],[-132,-13],[46,-13]]
  };
  const biped = new Set(['cream','baby','tux','sand','bamboo','box']);
  const length = {cream:144,shadow:171,tiger:156,baby:118,snow:141,tank:126,calico:148,tux:137,sand:168,bamboo:156,box:143,volt:164};

  function foot(cat, offset, x, y) {
    const t = ((cat.stride + offset) % 1 + 1) % 1;
    const stride = length[cat.style.kind];
    const swing = Duel.clamp((t - .56) / .44, 0, 1);
    const lift = cat.style.kind === 'shadow' ? 15 : cat.style.kind === 'tank' ? 18 : 34;
    return { x: x + (t < .56 ? .28 - t : .56 * (Duel.ease(swing) - .5)) * stride * cat.walk,
      y: y - lift * Math.sin(swing * Math.PI) * cat.walk - cat.walk * (1 - cat.walk) * 25 };
  }

  // A short stance-specific gesture rides on top of breathing. Fade it out as
  // soon as the fighter puts weight on a moving foot or winds up a strike.
  function idleGesture(kind, time, weight, hip, shoulder, head, paws) {
    const phase=(time+2.2)%5.3;
    if (phase>1.55 || weight<.001) return;
    const accent=weight*Duel.ease(phase/.48)*Duel.ease((1.55-phase)/.64);
    const flick=Math.sin(phase*10)*accent;
    const [heel,front,,near]=paws;
    switch(kind) {
      case 'cream': // open the guard, then bring the lead paw up to the muzzle
        near.y-=34*accent;near.x+=18*accent;front.x+=13*flick;
        head.angle+=.16*accent;break;
      case 'shadow':
        hip.y-=14*accent;hip.x+=9*flick;head.x+=14*accent;
        shoulder.y+=7*accent;head.angle+=.07*flick;break;
      case 'tiger':
        shoulder.y-=17*accent;head.y-=23*accent;head.angle-=.19*accent;
        near.x-=19*accent;near.y-=8*accent;break;
      case 'baby':
        near.y-=50*accent;front.y-=28*accent;
        head.angle-=.27*accent;head.x-=10*accent;break;
      case 'snow':
        near.x+=18*accent;near.y-=73*accent+7*flick;
        shoulder.x+=8*accent;head.y+=17*accent;head.angle+=.24*accent;break;
      case 'tank':
        shoulder.y-=12*accent;head.y-=12*accent;head.x-=10*accent;
        head.angle+=.09*flick;break;
      case 'calico':
        hip.y-=13*accent;hip.x+=12*flick;head.angle+=.20*accent;
        front.x+=13*accent;break;
      case 'tux':
        near.x+=44*accent;near.y-=104*accent;head.angle+=.2*accent;
        head.y+=13*accent;front.y+=20*accent;break;
      case 'sand':
        heel.y-=36*accent;heel.x+=15*accent;near.x-=31*accent;
        head.angle-=.12*accent;break;
      case 'bamboo':
        shoulder.x+=10*accent;head.y+=13*accent;head.angle+=.13*accent;
        front.x-=24*accent;front.y-=22*accent;break;
      case 'box':
        head.x+=17*flick;head.y+=13*accent;
        shoulder.x+=13*flick;near.y-=23*accent-9*flick;front.x-=23*accent;break;
      case 'volt':
        front.y-=20*accent;front.x-=28*accent;head.angle+=.17*flick;
        shoulder.y-=19*accent;head.y-=21*accent;break;
    }
  }

  function stance(cat, time, attack) {
    const kind = cat.style.kind;
    const [h,s,n,back,chest,belly,...feet] = poses[kind];
    const tall = biped.has(kind);
    const w = cat.walk, wave = Math.sin(time * 3.8), bob = Math.sin(time * 3.8 - .65);
    const gait = Math.cos(cat.stride * Math.PI * 4) * w;
    const sway = Math.sin(cat.stride * Math.PI * 2) * w;
    const bounce = kind === 'baby' || kind === 'box' ? 6 : 2.5;
    const rock = Math.sin(time*3.8 + .7) * (kind==='box' ? 9 : 3.5);
    const hip = {x:h[0]+rock*.25,y:h[1]+bob*bounce*.6+gait*4};
    const shoulder = {x:s[0]+rock+w*(tall?13:0),y:s[1]+wave*bounce+gait*(tall?6:-5)};
    const head = {x:n[0]+rock+w*(tall?19:0),y:n[1]+wave*bounce+bob*2+gait*(tall?6:-3),angle:.024*bob};
    const paws = feet.map(([x,y],i) => {
      if (tall && i%2) return {x:x+rock+(i===1?25:-27)*sway,y:y+(i===1?wave:bob)*6+gait*4};
      if (kind==='sand' && i===0) y += (-18-y)*w+wave*4*(1-w);
      return foot(cat,[.5,.24,0,.74][i],x,y);
    });
    const relax = (1-w)*(1-cat.crouch)*(attack?0:1);
    if (kind === 'snow') {
      hip.y-=35*w;
      shoulder.y+=22*w;
      head.y+=31*w;
      head.angle=-.07+wave*.042;
      paws[2].x-=45*w;
    }
    if (kind === 'calico') {
      hip.y+=24*w;
      shoulder.y-=31*w;
      head.y-=29*w;
      head.angle+=.075*wave;
    }
    if (kind==='tiger') head.angle+=.085;
    if (kind==='baby') {
      head.angle+=.10*Math.sin(time*2.3);
      paws[1].y-=18*relax*Math.max(0,wave);
      paws[3].y-=18*relax*Math.max(0,-wave);
    }
    if (kind==='tux') head.angle-=.10;
    if (kind==='bamboo') head.angle+=.10;
    if (kind==='shadow') head.angle-=.09;
    if (kind==='sand') head.angle-=.08;
    if(cat.state==='ready') idleGesture(kind,time,relax,hip,shoulder,head,paws);
    return {hip,shoulder,head,paws,back,chest,belly,tall};
  }
  return {stance, length, poses};
})();
