import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {azazie,birdy} from './swatch-data.js';
import {reconcile} from './reconcile-swatches.js';

const endpoint='https://swatchparty.vercel.app/api/swatches';
export async function publish({observations,created},token,dryRun,send=fetch){
  if(!token || token.length<32)throw Error('Missing publishing credential');
  if(!Number.isSafeInteger(created)||Math.abs(Date.now()-created)>3600000)throw Error('Stale observations');
  const keys=['azazie','birdy'].filter(key=>Object.hasOwn(observations,key));
  if(!keys.length)throw Error('No successful retailer checks');
  const request=options=>send(endpoint,{redirect:'error',signal:AbortSignal.timeout(30000),...options});
  const check=await request();
  if(check.status===404){
    console.log('V1 endpoint not yet deployed. Catalog saved in Actions. No writes.');
    return;
  }
  if(!check.ok || (await check.json()).swatchApi!==1)throw Error('Unexpected production API response');
  const failures=[];
  for(const key of keys){
    try{
      const incoming=observations[key];
      reconcile(key,{azazie,birdy}[key],incoming);
      if(dryRun){console.log(key,'ready, dry run');continue;}
      const response=await request({method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({key,incoming})});
      if(!response.ok)throw Error('HTTP '+response.status);
      const saved=await response.json();
      const live=await (await request()).json();
      if(saved.key!==key || saved.count!==Object.keys(live[key]).length ||
        Object.entries(incoming).some(([name,item])=>{
          const row=live[key][name];
          return !row || row.hex!==item.hex || row.image!==item.image || item.fabrics.some(f=>!row.fabrics.includes(f));
        }))throw Error('Catalog verification failed');
      console.log(key,'verified',saved.count,'swatches');
    }catch(error){failures.push(key+': '+error.message);}
  }
  if(failures.length)throw Error(failures.join('; '));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  await publish(JSON.parse(await readFile('result/fresh.json','utf8')),process.env.SWATCH_PUBLISH_TOKEN,process.env.DRY_RUN!=='false');
}
