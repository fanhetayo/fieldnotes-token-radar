import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { buildRadar, dataScript, eligible, parseSnapshot, quantile } from '../lib/model.ts';
import type { Protocol, Snapshot } from '../lib/model.ts';
const p: Protocol = {slug:'example',name:'Example',category:'Dexs',chains:['Ethereum'],tvl_usd:10000000,change_7d:null,mcap_usd:null,listed_at:null,gecko_id:null,symbol:null};
const snapshot: Snapshot = {as_of:'2026-11-14',source:'test',floor_usd:50000000,protocols:[p],watchlist:[]};
const sealed = parseSnapshot(readFileSync(new URL('../../official-kit/token-radar-01-kit/input/snapshot.json',import.meta.url),'utf8'));
test('off-watchlist exclusions include versions, wrappers, exchanges and existing tokens',()=>{
  for(const name of ['Example V2','Example 2.0','Wrapped Example','STAKED asset','Binance product','Coinbase product']) assert.equal(eligible({...p,name}),false,name);
  for(const category of ['Bridge','Canonical Bridge','Liquid Staking','Liquid Restaking','CEX','Restaked BTC','Stablecoin Wrapper']) assert.equal(eligible({...p,category}),false,category);
  assert.equal(eligible({...p,symbol:'EX'}),false);assert.equal(eligible(p),true);
  const r=buildRadar({...snapshot,protocols:[p,{...p,slug:'wrapper',name:'Wrapped Example'}]});assert.equal(r.rows.length,1);
});
test('sealed board covers watchlist and satisfies board gate shape',()=>{
  const r=buildRadar(sealed);assert.ok(r.rows.length>=100&&r.rows.length<=4000);
  assert.equal(new Set(r.rows.map(p=>p.slug)).size,r.rows.length);
  for(const slug of sealed.watchlist)assert.ok(r.rows.some(p=>p.slug===slug),slug);
  r.rows.forEach((p,i)=>{assert.equal(p.rank,i+1);assert.ok(Number.isSafeInteger(p.implied_value_usd)&&p.implied_value_usd>0&&p.implied_value_usd<=1e14);if(i)assert.ok(r.rows[i-1].implied_value_usd>=p.implied_value_usd);assert.ok(p.farm_steps.length>=3&&p.farm_steps.length<=12);p.farm_steps.forEach(s=>assert.ok(s.trim().length>=20&&s.trim().length<=600));assert.ok(p.scenario_low_usd<=p.implied_value_usd&&p.scenario_high_usd>=p.implied_value_usd);});
  assert.ok(Buffer.byteLength(JSON.stringify({rows:r.rows}))<8*1024*1024);
});
test('ranking deterministic under reordered input and repeated runs',()=>{
  const a=buildRadar(sealed);assert.deepEqual(a,buildRadar(sealed));assert.deepEqual(a,buildRadar({...sealed,protocols:[...sealed.protocols].reverse(),watchlist:[...sealed.watchlist].reverse()}));
});
test('sparse peers use transparent global or policy fallback; nulls are not invented facts',()=>{
  const row=buildRadar(snapshot).rows[0];assert.equal(row.evidence.mode,'policy fallback');assert.equal(row.evidence.peer_count,0);assert.equal(row.age_days,null);assert.equal(row.change_7d,null);assert.equal(row.evidence.momentum,1);assert.ok(Number.isFinite(row.implied_value_usd));
  const peers=Array.from({length:6},(_,i)=>({...p,slug:'peer'+i,category:'Lending',gecko_id:'id'+i,symbol:'T'+i,mcap_usd:10000000*(i+1)}));
  const global=buildRadar({...snapshot,protocols:[p,...peers]}).rows[0];assert.equal(global.evidence.mode,'global fallback');assert.equal(global.evidence.category_peer_count,0);
  const local=buildRadar({...snapshot,protocols:[{...p,category:'Lending'},...peers]}).rows[0];assert.equal(local.evidence.mode,'category');assert.equal(local.evidence.median_multiple,3.5);
  assert.equal(quantile([1,2,3,4,1000000],.5),3);
});
test('shared-token comparable rows count once',()=>{
  const peers=Array.from({length:6},(_,i)=>({...p,slug:'peer'+i,gecko_id:'shared',symbol:'S',mcap_usd:10000000}));assert.equal(buildRadar({...snapshot,protocols:[p,...peers]}).rows[0].evidence.mode,'policy fallback');
});
test('embedded data cannot terminate script and roundtrips hostile text',()=>{
  const input={name:'</script><script>alert(1)</script>&\u2028\u2029'};const script=dataScript(input);assert.ok(!script.includes('<'));assert.ok(!script.includes('\u2028'));const context={};runInNewContext(script,context);assert.equal(JSON.stringify((context as any).RADAR),JSON.stringify(input));
});
test('invalid inputs fail rather than silently coerce',()=>{
  assert.throws(()=>parseSnapshot(JSON.stringify({...snapshot,protocols:[p,p]})));assert.throws(()=>parseSnapshot(JSON.stringify({...snapshot,watchlist:['missing']})));assert.throws(()=>parseSnapshot(JSON.stringify({...snapshot,protocols:[{...p,tvl_usd:null}]})));
});
