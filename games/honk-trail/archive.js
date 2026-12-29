// Three independent local games. A checkpoint is committed by one atomic
// setItem. Losing the photo store must never invalidate a checkpoint.
(function(T){
  'use strict';
  const key='clayplay.honktrail.valley.2',slots=[key,key+'.slot2',key+'.slot3'];
  function parse(raw){
    if(typeof raw!=='string'||raw.length>5000000)throw Error('无法读取这份存档');
    const data=JSON.parse(raw,(k,v)=>{
      if(['__proto__','prototype','constructor'].includes(k)||/[<>]/.test(k)||
        typeof v==='string'&&(v.length>2048||/[<>]/.test(v))||
        typeof v==='number'&&!Number.isFinite(v))throw Error('存档内容异常');
      return v;
    });
    if(data?.version!==2||!Array.isArray(data.done)||!data.done.every(k=>typeof k==='string')||
      !Number.isFinite(data.time)||data.time<0||![data.x,data.z].every(x=>Number.isFinite(x)&&Math.abs(x)<10000)||
      (data.revision??0)>1)throw Error('版本不兼容或存档不完整');
    return data;
  }
  function validate(raw){
    const data=parse(raw),probe=T.newGame();
    if(!probe.restore(data))throw Error('无法恢复存档');
    probe.tick(.001);
    return data;
  }
  T.diary=function(storage){
    const get=k=>storage?.getItem(k)??null;
    const current=[0,1,2].find(i=>String(i)===get(key+'.active'))??0;
    const name=slots[current],backup=name+'.backup';
    let known=get(name),then=0,recovered=false,blocked=false;
    function unpack(raw){try{return raw&&validate(raw);}catch{return null;}}
    function open(){
      const data=unpack(known);
      if(data||!known)return data;
      // Never replace a save written by a newer build with an older backup.
      try{
        const header=JSON.parse(known);
        if(header?.version>2||header?.revision>1){blocked=true;return null;}
      }catch{/* damaged JSON can be recovered */}
      const other=unpack(get(backup));
      recovered=!!other;blocked=!other;
      return other;
    }
    function write(data,force=false){
      if(!storage||blocked)throw Error('本机存档不可用，请导出进度');
      if(get(name)!==known)throw Error('另一窗口已写入此档，请先导出当前进度');
      const now=Date.now(),raw=JSON.stringify({...data,revision:1,savedAt:now});
      const before=known;
      if(force&&before&&!recovered)storage.setItem(backup,before);
      storage.setItem(name,raw);
      known=raw;
      if(!force&&!recovered&&now-then>=60000){
        try{storage.setItem(backup,before||raw);then=now;}catch{/* primary is safe */}
      }else if(force||recovered)then=now;
      recovered=false;
    }
    function inspect(i,copy=false){
      const raw=get(slots[i]+(copy?'.backup':''));
      if(!raw)return null;
      try{return parse(raw);}catch{return {bad:true};}
    }
    function switchTo(i){
      if(!slots[i]||!storage)throw Error('无法切换存档');
      storage.setItem(key+'.active',String(i));
    }
    function replace(i,data,expected){
      if(!slots[i]||!storage)throw Error('无法写入');
      const raw=get(slots[i]);
      if(raw!==expected)throw Error('存档刚刚有变化，请重试');
      const candidate=validate(JSON.stringify(data));
      if(i===current){write(candidate,true);return;}
      if(raw&&unpack(raw))storage.setItem(slots[i]+'.backup',raw);
      storage.setItem(slots[i],JSON.stringify({...candidate,revision:1,savedAt:Date.now()}));
    }
    function restoreBackup(){
      const data=validate(get(backup));
      write(data,true);
    }
    function loadFile(raw){
      const file=JSON.parse(raw);
      if(file?.format==='honk-trail'&&file.schema===1)return validate(JSON.stringify(file.game));
      return validate(raw);
    }
    function pack(data){return JSON.stringify({format:'honk-trail',schema:1,game:data});}
    return {name,current,open,inspect,write,switchTo,replace,restoreBackup,loadFile,pack,raw:i=>get(slots[i]),
      get recovered(){return recovered;},get blocked(){return blocked;}};
  };

  // Keep each JPEG independent. Read the old title-keyed album in place.
  T.photoShelf=function(storage,name){
    const moments=new Map(),photos=new Map(),prefix=name+'.photo.',legacy=name+'.postcards';
    function add(id,title,src,shot){
      const captured=id.startsWith(prefix+'memory-');
      if(typeof title==='string'&&typeof src==='string'&&src.startsWith('data:image/jpeg;base64,'))
        (captured?moments:photos).set(captured?id.slice((prefix+'memory-').length):id,{title,src,shot});
    }
    try{
      const old=JSON.parse(storage.getItem(legacy));
      if(Array.isArray(old))for(const [title,src] of old)add('legacy-'+photos.size,title,src);
    }catch{}
    let db;
    const ready=new Promise(resolve=>{
      fallbackLocal();
      function fallbackLocal(){
        try{
          for(let i=0;i<storage.length;i++){
            const k=storage.key(i);if(!k?.startsWith(prefix))continue;
            const a=JSON.parse(storage.getItem(k));add(k,a.title,a.src,a.shot);
          }
        }catch{}
      }
      try{
        const req=indexedDB.open('honk-trail-photos',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('album');
        req.onerror=req.onblocked=()=>resolve();
        req.onsuccess=()=>{
          db=req.result;db.onversionchange=()=>{db.close();db=null;};
          const r=db.transaction('album').objectStore('album').openCursor(IDBKeyRange.bound(prefix,prefix+'~'));
          r.onerror=()=>resolve();
          r.onsuccess=()=>{
            const row=r.result;
            if(!row){resolve();return;}
            add(row.key,row.value.title,row.value.src,row.value.shot);row.continue();
          };
        };
      }catch{resolve();}
    });
    async function put(title,src,card,shot){
      const id=card?prefix+'memory-'+card:prefix+Date.now()+'-'+Math.random().toString(36).slice(2);
      add(id,title,src,shot);await ready;
      // A cursor opened at startup can finish after the first new record.
      if(card)add(id,title,src,shot);
      if(db)try{
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('album','readwrite');
          tx.oncomplete=resolve;tx.onerror=tx.onabort=reject;
          tx.objectStore('album').put({title,src,shot},id);
        });return;
      }catch{}
      // Reserve room for game saves when IndexedDB is unavailable.
      if(!card||moments.size<=12)storage.setItem(id,JSON.stringify({title,src,shot}));
    }
    return {photos,moments,ready,put};
  };
})(globalThis.Trail);
