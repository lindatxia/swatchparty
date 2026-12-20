import test from 'node:test';
import assert from 'node:assert/strict';
import {publish} from './publish.mjs';
import {birdy} from './swatch-data.js';
const batch={observations:{birdy},created:Date.now()};
const key='test'.repeat(10);
test('no secret or write on initial check, 404, or dry run',async()=>{
  for(const status of [404,200]){
    let calls=0;
    await publish(batch,key,status===200,async(url,options)=>{
      calls++;
      assert.equal(options.headers,undefined);
      assert.equal(options.method,undefined);
      return Response.json({swatchApi:1},{status});
    });
    assert.equal(calls,1);
  }
});
test('stale data and unrecognized endpoints fail closed',async()=>{
  await assert.rejects(publish({...batch,created:0},key,false),/Stale/);
  await assert.rejects(publish(batch,key,false,async()=>Response.json({})),/Unexpected/);
});
test('only a fresh successful source is published and verified',async()=>{
  let writes=0;
  await publish(batch,key,false,async(url,o)=>{
    assert.equal(o.redirect,'error');
    if(!o.method)return Response.json({swatchApi:1,birdy});
    assert.equal(o.headers.Authorization,'Bearer '+key);
    assert.deepEqual(JSON.parse(o.body),{key:'birdy',incoming:birdy});
    writes++;
    return Response.json({key:'birdy',count:Object.keys(birdy).length});
  });
  assert.equal(writes,1);
});
