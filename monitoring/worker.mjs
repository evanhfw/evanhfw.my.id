const interval = 300000;
const inRange = (n, max) => n === null || (Number.isFinite(n) && n >= 0 && n <= max);

function metric(value, max, integer = false) {
  if (value == null) return null;
  if (!inRange(value,max) || (integer && !Number.isInteger(value))) throw Error();
  return value;
}

function series(values) {
  if (values == null) return null;
  if (!Array.isArray(values) || values.length !== 168) throw Error();
  return values.map(value => metric(value, 1e8));
}

export function sanitize(data, now) {
  const time = Date.parse(data?.updatedAt);
  if (!(time >= now - interval && time <= now + 30000) ||
      !Array.isArray(data.nodes) || data.nodes.length !== 4 ||
      !inRange(data.containers, 100000) ||
      (data.containers !== null && !Number.isInteger(data.containers))) throw Error();
  const nodes = data.nodes.map(({online, cpu, ram, disk, uptime, temperature}) => {
    if (![true,false,null].includes(online) || !inRange(cpu,100) || !inRange(ram,100)) throw Error();
    return {online, cpu, ram, disk:metric(disk,100), uptime:metric(uptime,1e8,true),
      temperature:metric(temperature,150)};
  });
  if (data.workstation != null && typeof data.workstation !== 'boolean') throw Error();
  const byHost = data.byHost ?? [null,null,null];
  if (!Array.isArray(byHost) || byHost.length !== 3) throw Error();
  const counts = byHost.map(value=>metric(value,1e5,true));
  if (data.byHost && (counts.includes(null) ? null : counts.reduce((a,b)=>a+b,0)) !== data.containers) throw Error();
  return {nodes, containers:data.containers, updatedAt:new Date(time).toISOString(),
    byHost:counts, restarts24h:metric(data.restarts24h,1e9,true),
    containerHistory:series(data.containerHistory)?.map(n=>metric(n,1e5,true)) ?? null,
    workstation:data.workstation ?? null, watts:metric(data.watts,1e5), gpu:metric(data.gpu,100),
    lastSeenHours:metric(data.lastSeenHours,1e6,true), energy:metric(data.energy,1e6),
    wakes:metric(data.wakes,1e6,true),
    rx:series(data.rx), tx:series(data.tx)};
}

// Keep raw five-minute samples private. Only expose daily totals.
export function activity(previous, snapshot) {
  const slot = Math.floor(Date.parse(snapshot.updatedAt)/interval);
  const slots = (previous ?? []).filter(([s])=>s > slot-2016 && s < slot);
  if (snapshot.workstation != null) slots.push([slot,snapshot.workstation]);
  const week = Array.from({length:7},()=>({online:0,observed:0}));
  let joins = 0;
  slots.forEach(([s,up],i)=>{
    const day = week[6-Math.floor((slot-s)/288)];
    day.observed += 5;
    if (up) day.online += 5;
    if (up && slots[i-1]?.[0]===s-1 && !slots[i-1][1]) joins++;
  });
  return {slots,week,joins};
}

export function record(history, now, ms) {
  const slot = Math.floor(now / interval);
  return [...(history ?? []).filter(([i]) => i > slot - 8640 && i < slot), [slot, ms]];
}

export function summarize(history) {
  if (!history?.length) return null;
  const last = history.at(-1)[0];
  const days = Array.from({length:30}, () => ({checks:0, passed:0}));
  const samples = Array(288).fill(null);
  for (const [slot, ms] of history) {
    const age = last - slot;
    const day = days[29 - Math.floor(age / 288)];
    day.checks++;
    if (ms !== null) day.passed++;
    if (age < 288) samples[287 - age] = ms;
  }
  return {days, samples, checkedAt:new Date(last * interval).toISOString()};
}

export default {
  async scheduled(event, env) {
    const start = Date.now();
    let ms = null;
    try {
      const response = await fetch('https://evanhfw.my.id/', {signal:AbortSignal.timeout(10000)});
      if (response.ok && (await response.text()).includes('Evan Hanif Widiatama')) ms = Date.now() - start;
    } catch { /* timeout or network failure counts as a failed check */ }
    const history = await env.STATUS.get('history','json');
    await env.STATUS.put('history', JSON.stringify(record(history, event.scheduledTime, ms)));
  },
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/status') return new Response(null,{status:404});
    if (request.method === 'GET') {
      const [stored, history] = await Promise.all(['snapshot','history'].map(key => env.STATUS.get(key,'json')));
      const {slots, ...snapshot} = stored ?? {};
      return Response.json({snapshot:stored ? snapshot : null, probe:summarize(history)}, {headers:{
        'Access-Control-Allow-Origin':'*', 'Cache-Control':'public, max-age=30'
      }});
    }
    if (request.method !== 'POST') return new Response(null,{status:405});
    if (!env.PUBLISH_TOKEN || request.headers.get('Authorization') !== 'Bearer ' + env.PUBLISH_TOKEN)
      return new Response(null,{status:401});
    if (Number(request.headers.get('content-length') ?? Infinity) > 8192) return new Response(null,{status:413});
    let snapshot;
    try { snapshot = sanitize(await request.json(), Date.now()); }
    catch { return new Response(null,{status:400}); }
    const previous = await env.STATUS.get('snapshot','json');
    if (Date.parse(previous?.updatedAt) > Date.parse(snapshot.updatedAt)) return new Response(null,{status:409});
    await env.STATUS.put('snapshot',JSON.stringify({...snapshot,...activity(previous?.slots,snapshot)}));
    return new Response(null,{status:204});
  }
};
