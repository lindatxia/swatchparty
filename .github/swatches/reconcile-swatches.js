const sixDays=6*86400000;
export function reconcile(key,before,incoming,history={},legacy={},now=Date.now()){
  if(!incoming || typeof incoming!=='object' || Array.isArray(incoming))throw Error('Invalid catalog');
  const names=Object.keys(incoming);
  if(names.length<Object.keys(before).length*.9)throw Error('Unexpected catalog drop');
  const counts=Object.create(null);
  for(const [name,item] of Object.entries(incoming)){
    const host=key==='azazie'?'cdn-1.azazie.com':'cdn.shopify.com';
    if(!/^[\p{L}\d &'.-]{1,100}$/u.test(name) || Object.hasOwn(Object.prototype,name) ||
       !Array.isArray(item.fabrics)||new Set(item.fabrics).size!==item.fabrics.length||!item.fabrics.length||!item.fabrics.every(f=>/^[a-zA-Z -]{1,60}$/.test(f))||
       (item.hex!==undefined?typeof item.hex!=='string'||!/^#[a-f0-9]{6}$/i.test(item.hex)||item.image!==undefined:typeof item.image!=='string'||
        !/^https:\/\/[\w./?&=%-]+$/.test(item.image)||new URL(item.image).hostname!==host))
      throw Error('Invalid swatch '+name);
    for(const f of item.fabrics)counts[f]=(counts[f]??0)+1;
  }
  const all=Object.values(before).flatMap(s=>s.fabrics);
  for(const f of new Set(all)){
    if((counts[f]??0)<all.filter(x=>x===f).length*.7)throw Error('Incomplete fabric list '+f);
  }
  const active={},pending={},retired={...legacy};
  for(const name of new Set([...Object.keys(before),...names])){
    const old=before[name],next=incoming[name];
    const fabrics=[...new Set(next?.fabrics??[])];
    for(const f of old?.fabrics??[]){
      if(fabrics.includes(f))continue;
      const id=name+'|'+f;
      const since=history[id]??now;
      if(now-since<sixDays){pending[id]=since;fabrics.push(f);}
    }
    if(fabrics.length){
      const item=next??old;
      active[name]={fabrics,...(item.hex?{hex:item.hex}:{image:item.image})};
      delete retired[name];
    }else retired[name]=old.hex??'url("'+old.image+'") center / cover';
  }
  return {active,pending,retired};
}

