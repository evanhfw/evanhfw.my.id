import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {activity,sanitize,record,summarize} from '../src/worker.mjs';
const now = Date.now();
const input = {updatedAt:new Date(now).toISOString(),containers:0,private:'secret',
  nodes:Array(4).fill({online:true,cpu:0,ram:100,hostname:'secret'})};

test('only public fields and fresh readings',()=>{
  assert.ok(!JSON.stringify(sanitize(input,now)).includes('secret'));
  assert.throws(()=>sanitize(input,now+301000));
  assert.throws(()=>sanitize({...input,containers:-1},now));
  assert.throws(()=>sanitize({...input,nodes:[]},now));
});
test('reject unauthorized writes',async()=>{
  const response = await worker.fetch(new Request('https://example.org/api/status',{method:'POST'}),{});
  assert.equal(response.status,401);
});
test('keep 30 days, replace duplicate slot and preserve gaps',()=>{
  const old = record([],now-8640*300000,100);
  const h = record(record(record(old,now-600000,null),now,7),now,14);
  assert.equal(h.length,2);
  const summary = summarize(h);
  assert.deepEqual(summary.days.at(-1),{checks:2,passed:1});
  assert.deepEqual(summary.samples.slice(-3),[null,null,14]);
});

test('traffic, disk and workstation fields reject malformed values',()=>{
  assert.throws(()=>sanitize({...input,rx:Array(168).fill('private')},now));
  assert.throws(()=>sanitize({...input,tx:[0]},now));
  assert.throws(()=>sanitize({...input,workstation:'peer'},now));
  assert.throws(()=>sanitize({...input,nodes:input.nodes.map(n=>({...n,disk:120}))},now));
  assert.equal(sanitize({...input,rx:Array(168).fill(null)},now).rx.length,168);
});

test('tailnet joins require contiguous observations, not missing slots',()=>{
  const s=Math.floor(now/300000);
  const a=activity([[s-2016,true],[s-5,false],[s-3,true],[s-1,false]],{...input,workstation:true});
  assert.equal(a.slots.length,4);
  assert.equal(a.joins,1);
  assert.deepEqual(a.week.at(-1),{online:10,observed:20});
});

test('API excludes raw slots and private labels',async()=>{
  const map=new Map();
  const env={PUBLISH_TOKEN:'test',STATUS:{get:key=>map.get(key),put:(k,v)=>map.set(k,JSON.parse(v))}};
  const url='https://example.org/api/status';
  const body=JSON.stringify({...input,workstation:true});
  const request=new Request(url,{method:'POST',body,headers:{Authorization:'Bearer test','Content-Length':String(body.length)}});
  assert.equal((await worker.fetch(request,env)).status,204);
  assert.equal(map.get('snapshot').slots.length,1);
  const response=await worker.fetch(new Request(url),env);
  assert.doesNotMatch(await response.text(),/slots|secret|hostname/);
});

test('host distribution agrees with total and preserves missing readings',()=>{
  const data={...input,containers:6,byHost:[1,2,3],containerHistory:Array(168).fill(null)};
  assert.deepEqual(sanitize(data,now).byHost,[1,2,3]);
  assert.throws(()=>sanitize({...data,containers:7},now));
  assert.throws(()=>sanitize({...data,byHost:[1,2,null]},now));
  assert.throws(()=>sanitize({...data,containerHistory:Array(168).fill(0.5)},now));
  assert.equal(sanitize({...data,containers:null,byHost:[1,2,null]},now).containers,null);
});

test('resource history preserves gaps and events require adjacent observations',async()=>{
  const {trends}=await import('../src/worker.mjs');
  const first=sanitize(input,now);
  const next={...first,updatedAt:new Date(now+300000).toISOString(),containers:2};
  const previous={...first,...trends(null,first)};
  const result=trends(previous,next);
  assert.equal(result.events[0].to,2);
  assert.equal(trends({...next,...result},next).readings.length,2);
  assert.equal(trends(previous,{...next,updatedAt:new Date(now+900000).toISOString()}).events.length,0);
  assert.equal(activity([],{...first,workstation:true}).hours.reduce((n,h)=>n+h.online,0),5);
});

test('report HTTP transitions only across adjacent checks and retain seven days',()=>{
  const summary=summarize([[0,40],[2012,22],[2013,null],[2015,10]]);
  assert.equal(summary.samples.length,2016);
  assert.equal(summary.samples[0],40);
  assert.deepEqual(summary.changes,[{time:2013*300000,ok:false}]);
});
