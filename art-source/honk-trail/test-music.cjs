'use strict';
// A deterministic audio clock. No hardware, network or elapsed-time sleeps.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const game=path.resolve(__dirname,'../../games/honk-trail');
const code=fs.readFileSync(path.join(game,'music.js'),'utf8');
const html=fs.readFileSync(path.join(game,'index.html'),'utf8');
assert(html.indexOf('music.js?v=')>=0&&html.indexOf('music.js?v=')<html.indexOf('sound.js?v='));
const ids=['01-goose-adventure','08-lakeside-village','13-amber-mine','24-goose-chase','25-feather-flight'];
for(const id of ids){
  const file='art/music/'+id+'.mp3';
  assert(code.includes(file+'?v=')&&fs.statSync(path.join(game,file)).size>1e6);
}
const base={area:0,region:-1,flight:false,chase:false,cave:false};
const flight={flight:true},chase={chase:true},lake={area:6},mine={region:4};
function player(){
  const starts=[],requests=[],gains=[],errors=new Set(),wait=new Map();
  const rate=1000,window={};
  const ctx={
    currentTime:0,
    createGain(){
      const points=[],targets=[];
      const gain={points,targets,setTargetAtTime:(v,t)=>targets.push([v,t]),
        setValueAtTime:(v,t)=>points.push([v,t]),linearRampToValueAtTime:(v,t)=>points.push([v,t])};
      gains.push(gain);
      return {gain,connect(dest){return dest}};
    },
    createBufferSource(){
      return {
        connect(node){this.gain=node.gain;return node},
        start(time,offset){
          const buf=this.buffer;
          assert(this.loop&&this.loopStart>0&&this.loopEnd<buf.length/rate);
          assert(time>=ctx.currentTime&&offset>=0&&offset<this.loopEnd);
          this.id=buf.id;this.time=time;this.offset=offset;
          assert(starts.filter(s=>s.stopTime>time).length<2,'three songs overlap');
          starts.push(this);
        },
        stop(time){assert(time>this.time);this.stopTime=time}
      }
    },
    decodeAudioData(id,ok){
      const data=Float32Array.from({length:120*rate},(_,j)=>Math.sin(j*.031));
      ok({id,length:data.length,numberOfChannels:1,sampleRate:rate,getChannelData:()=>data});
    }
  };
  const fetch=async url=>{
    const id=Number(url.match(/music\/(\d+)/)[1]);
    requests.push(id);
    if(wait.has(id))await wait.get(id);
    return {ok:!errors.has(id),arrayBuffer:async()=>id};
  };
  vm.runInNewContext(code,{window,fetch,AbortController,clearTimeout,setTimeout});
  const score=window.HonkMusic.create(ctx,{});
  function step(t,flags){
    ctx.currentTime=t;
    return score.update({...base,...flags});
  }
  async function run(t,n,flags){
    for(let j=0;j<n;j++)await step(t+j*.1,flags);
  }
  return {step,run,score,starts,requests,errors,wait,mix:gains[0]};
}
(async()=>{
  const p=player();
  await p.run(0,20);
  await p.run(2,10,lake);
  await p.run(3,5,flight);
  await p.run(3.5,6);
  assert.deepEqual(p.starts.map(s=>s.id),[1]);
  await p.run(4.1,50,lake);
  await p.run(9.1,20,{region:2});
  await p.run(11.1,35,{...flight,...chase});
  await p.run(14.6,10,mine);
  await p.run(15.6,10,flight);
  assert.deepEqual(p.starts.map(s=>s.id),[1,8,24]);
  await p.run(16.6,45,mine);
  await p.run(21.1,30,chase);
  await p.run(24.1,40);
  assert.deepEqual(p.starts.map(s=>s.id),[1,8,24,13,25,1]);
  assert(p.starts[4].offset>25&&p.starts[4].offset<27);
  assert(p.starts[5].offset>6,'returned to the intro');
  for(const [j,s] of p.starts.entries()){
    const samples=s.gain.points;
    assert.equal(samples[0][0],0);
    assert(samples[32][0]>.3&&samples[32][0]<.5);
    assert(samples.every(([v,t],k)=>v>=0&&v<.5&&(!k||t>=samples[k-1][1])));
    if(j===p.starts.length-1)break;
    const next=p.starts[j+1];
    assert(s.stopTime>next.time&&s.stopTime<next.time+2.4);
    assert.equal(samples.at(-1)[0],0);
    assert.equal(samples[33][1],next.time);
    for(let i=0;i<=32;i++){
      const power=samples[i+33][0]**2+next.gain.points[i][0]**2;
      assert(power>.08&&power<.18,'hole or swell in crossfade');
    }
  }
  await p.run(28.1,2,{listen:true});
  await p.run(28.3,2,{dive:true});
  await p.run(28.5,2,{night:true});
  await p.run(28.7,30,{cave:true,chase:true});
  assert.deepEqual(p.mix.targets.map(t=>t[0]),[.17,.48,.74,0]);
  assert(p.starts.at(-1).stopTime<30);
  await p.run(31.7,20);
  assert.equal(p.starts.at(-1).id,1);
  assert.equal(p.mix.targets.at(-1)[0],1);
  assert(p.starts.at(-1).offset>p.starts[5].offset);
  const q=player();
  let finish;
  q.wait.set(8,new Promise(resolve=>{finish=resolve}));
  const late=q.step(0,lake);
  q.step(.2,flight);
  finish();await late;
  await q.run(.4,30,flight);
  assert.deepEqual(q.starts.map(s=>s.id),[24]);
  q.errors.add(13);
  await q.run(3.4,60,mine);
  assert.deepEqual(q.starts.map(s=>s.id),[24,1]);
  assert.deepEqual(q.requests,[8,24,13,1]);
  const r=player();
  r.errors.add(1);
  await r.run(0,20,{disabled:true});
  assert.equal(r.requests.length,0);
  await r.run(2,30);
  assert(r.score.fallback());
  r.errors.clear();
  await r.run(28,30);
  assert(!r.score.fallback());
  assert.deepEqual(r.requests,[1,1]);
  assert.equal(r.starts.length,1);
  console.log('OK five cue mappings, short hops, loop bounds, crossfades, resume, ducking, cave silence, late loads and recovery');
})().catch(e=>{console.error(e);process.exitCode=1});
