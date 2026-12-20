import test from 'node:test';
import assert from 'node:assert/strict';
import {azazie,birdy} from './swatch-data.js';
import {reconcile} from './reconcile-swatches.js';
import {readBirdy} from './swatch-sources.mjs';

test('a drop requires two complete observations six days apart, and restoration clears the archive',()=>{
  const {Agave,...rest}=azazie;
  const first=reconcile('azazie',azazie,rest,{}, {},0);
  assert.deepEqual(first.active.Agave,Agave);
  const retry=reconcile('azazie',first.active,rest,first.pending,{},100);
  assert.deepEqual(retry.active.Agave,Agave);
  const later=reconcile('azazie',retry.active,rest,retry.pending,{},7*86400000);
  assert.equal(later.active.Agave,undefined);
  assert.equal(later.retired.Agave,Agave.hex);
  const reappeared=reconcile('azazie',later.active,azazie,{},later.retired);
  assert.deepEqual(reappeared.active.Agave,Agave);
  assert.equal(reappeared.retired.Agave,undefined);
});
test('reject incomplete snapshots and untrusted display values',()=>{
  assert.throws(()=>reconcile('azazie',azazie,{}));
  assert.throws(()=>reconcile('birdy',birdy,{...birdy,New:{fabrics:['Velvet'],image:'https://example.com/image'}}));
  assert.throws(()=>readBirdy('<urlset>',birdy));
});
test('new Birdy Grey swatches retain retailer photos with no invented hex',()=>{
  const xml='<urlset><url><loc>https://www.birdygrey.com/products/chiffon-swatch-new-shade</loc><image:loc>https://cdn.shopify.com/files/photo.jpg</image:loc></url></urlset>';
  const rows=readBirdy(xml,{});
  assert.equal(rows['New Shade'].image,'https://cdn.shopify.com/files/photo.jpg?width=240');
  assert.equal(rows['New Shade'].hex,undefined);
});
