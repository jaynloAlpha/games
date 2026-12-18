// Simulate install/activate and fetch events with the shipped worker and files.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.join(__dirname,'../../games/honk-trail'),scope='https://test.invalid/games/honk-trail/';
const src=fs.readFileSync(path.join(base,'sw.js'),'utf8');
const store=new Map([['unrelated',new Map()]]);
const caches={
  async keys(){return [...store.keys()]},
  async delete(name){return store.delete(name)},
  async match(key,{cacheName}){return store.get(cacheName)?.get(key)?.clone()},
  async open(name){
    if(!store.has(name))store.set(name,new Map());
    const c=store.get(name);
    return {put:async(k,v)=>c.set(k,v),match:async k=>c.get(k)?.clone()};
  }
};
let requests=[],fail=false,offline=false;
async function fetch(url){
  requests.push(url);
  if(offline)throw Error('offline');
  const p=new URL(url).pathname.slice(new URL(scope).pathname.length);
  return new Response(fail&&p==='index.html'?'truncated':fs.readFileSync(path.join(base,p)));
}
function worker(code){
  const events={};
  const self={registration:{scope},addEventListener:(k,cb)=>events[k]=cb};
  vm.runInNewContext(code+'\nself.files=FILES',{self,URL,crypto:require('node:crypto').webcrypto,TextEncoder,caches,fetch});
  return {
    files:Object.keys(self.files),
    run(name,request){
      let promise;
      events[name]({request,waitUntil:p=>promise=p,respondWith:p=>promise=p});
      return promise;
    },
    get(key,mode='cors',headers={}){return this.run('fetch',{url:scope+key,mode,method:'GET',headers:new Headers(headers)})}
  };
}
(async()=>{
  const a=worker(src);
  assert.equal(a.files.filter(k=>k.startsWith('art/music/')&&k.includes('.mp3?v=')).length,5);
  await a.run('install');await a.run('activate');
  assert.equal(requests.length,a.files.length);
  requests=[];offline=true;
  let bytes=0;
  for(const file of a.files)bytes+=(await (await a.get(file)).arrayBuffer()).byteLength;
  assert.equal(requests.length,0);
  assert.match(await (await a.get('?cover=1','navigate')).text(),/name="release"/);
  assert.equal(a.get('classic.html','navigate'),undefined);
  assert.equal(a.get(a.files[0],'cors',{Range:'bytes=1-2'}),undefined);
  assert.equal(a.get('world.js?v=old'),undefined);
  const b=worker(src.replace('const BUILD="','const BUILD="test-').replace('sound.js?v=','sound.js?v=a'));
  fail=true;offline=false;
  await assert.rejects(b.run('install'),/Incomplete game update/);
  assert.equal(store.size,2);
  assert((await a.get('','navigate')).ok);
  fail=false;requests=[];
  await b.run('install');assert.equal(requests.length,2);
  assert(requests.every(url=>/index.html|sound.js/.test(url)));
  assert.equal(store.size,3);
  await b.run('activate');assert.equal(store.size,2);assert(store.has('unrelated'));
  console.log('OK',a.files.length,'assets',bytes,'bytes served offline, no resource fetches. Corrupt install rejected. Incremental install fetched',requests.length);
})().catch(e=>{console.error(e);process.exitCode=1});
