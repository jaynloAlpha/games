'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../../games/honk-trail');
const starts=[],prefs=new Map(),listeners={};
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
let context;
function node(type){
  return {type,gain:param(),frequency:param(),Q:param(),playbackRate:param(),
    connect(dest){return dest},stop(){},start(...args){starts.push({type,buffer:this.buffer,args,loop:this.loop});this.onended?.();}};
}
class AudioContext{
  constructor(){this.sampleRate=16000;this.currentTime=1;this.state='running';context=this;}
  createBuffer(c,len){return {noise:true,getChannelData:()=>new Float32Array(len)}}
  createGain(){return node('gain')}
  createOscillator(){return node('osc')}
  createBufferSource(){return node('sample')}
  createBiquadFilter(){return node('filter')}
  createDynamicsCompressor(){return {threshold:param(),ratio:param(),knee:param(),attack:param(),release:param(),connect(){}}}
  decodeAudioData(data,ok){ok(data)}
  async resume(){this.state='running'}
  async suspend(){this.state='suspended'}
}
const localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
const document={addEventListener:(key,cb)=>listeners[key]=cb};
const bank=fs.readFileSync(path.join(root,'art/honk.wav'));
assert.equal(bank.toString('ascii',0,4),'RIFF');
assert.equal(bank.readUInt32LE(24),16000);
for(let i=0;i<3;i++){
  const pcm=new Int16Array(bank.buffer,bank.byteOffset+44+i*12800,6400);
  assert(Math.max(...pcm)>12000&&Math.max(...pcm)<32000);
  assert.equal(pcm.at(-1),0);
}
const fetch=async()=>({ok:true,arrayBuffer:async()=>bank});
const window={AudioContext};
vm.runInNewContext(fs.readFileSync(path.join(root,'sound.js'),'utf8'),{window,document,localStorage,fetch});
const s=window.HonkSound;
(async()=>{
  assert(!context);
  s.init();await new Promise(setImmediate);
  assert.equal(starts.length,0);
  s.honk();s.honk(1);s.echo();
  assert.equal(starts.length,4);
  assert.equal(starts[0].buffer,bank);
  assert.equal(starts[1].args[1],.4);
  assert.equal(starts[3].args[1],.8);
  s.volume('music',0);s.volume('world',0);s.music(1,0,false,true,true,1);
  assert.equal(starts.length,4);
  s.volume('music',.45);s.music(1,0,false,false);
  assert(starts.length>4);
  const hit=starts.length;
  s.setMuted(true);s.honk();s.nip();s.music(1,8,true,true);assert.equal(starts.length,hit);
  s.toggle();s.step(0,'wood');s.step(1,'wood');assert.equal(starts.length,hit+1);
  document.hidden=true;listeners.visibilitychange();assert.equal(context.state,'suspended');
  document.hidden=false;listeners.visibilitychange();assert.equal(context.state,'running');
  assert(!starts.some(t=>t.loop));
  console.log('OK sample bank, short and long honks, echo, no constant loops, mixer, mute, footsteps and suspend');
})().catch(err=>{console.error(err);process.exitCode=1});
