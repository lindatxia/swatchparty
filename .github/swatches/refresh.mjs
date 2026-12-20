import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {azazie,birdy,archived} from './swatch-data.js';
import {fetchAzazie} from './azazie.mjs';
import {fetchBirdy} from './swatch-sources.mjs';
import {reconcile} from './reconcile-swatches.js';

await mkdir('result',{recursive:true});
const file='result/catalog.json';
const prior=JSON.parse(await readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')return '{}';throw e;}));
const output={},observations={};
for(const [key,load] of [['birdy',fetchBirdy],['azazie',fetchAzazie]]){
  const seed={azazie,birdy}[key];
  const old=prior[key]??{active:seed,pending:{},retired:archived[key],checked:null};
  try{
    const incoming=await load(old.active);
    // Never let successive small drops erase most of the baseline.
    reconcile(key,seed,incoming);
    const next=reconcile(key,old.active,incoming,old.pending,old.retired);
    observations[key]=incoming;
    output[key]={...next,checked:new Date().toISOString()};
    console.log(key,Object.keys(next.active).length,'shades;',Object.keys(next.pending).length,'pending removals');
  }catch(error){
    output[key]=old;
    console.error(key,'retained previous catalog:',error.message);
    process.exitCode=1;
  }
}
await writeFile(file,JSON.stringify(output,null,2)+'\n');
await writeFile('result/fresh.json',JSON.stringify({observations,created:Date.now()}));
