import {renderActivity, type Activity} from './activity';
type Probe = {checkedAt:string, days:{checks:number,passed:number}[], samples:(number|null)[]};
type Status = {snapshot?:Activity & {updatedAt:string,}, probe?:Probe};
const endpoint = import.meta.env.PUBLIC_STATUS_URL || '/api/status';
const age = (date?:string) => date ? Math.max(0,Math.floor((Date.now()-Date.parse(date))/60000)) : Infinity;

export async function refresh() {
  const root = document.querySelector('[data-lab]');
  let data:Status = {};
  try {
    const response = await fetch(endpoint,{signal:AbortSignal.timeout(8000)});
    if (response.ok) data = await response.json();
  } catch { /* Use unknown values if the API cannot be reached. */ }
  if (!root?.isConnected) return;
  const set = (key:string,value:string|number) => {
    const target = document.querySelector('[data-'+key+']');
    if (target) target.textContent = String(value);
  };
  const minutes = age(data.snapshot?.updatedAt);
  const snapshot = minutes < 30 ? data.snapshot : null;
  const probe = data.probe;
  const fresh = age(probe?.checkedAt) < 30;
  const checks = probe?.days.reduce((s,d)=>s+d.checks,0) ?? 0;
  const passed = probe?.days.reduce((s,d)=>s+d.passed,0) ?? 0;
  const uptime = checks ? (100*passed/checks).toFixed(2).replace(/\.00$/,'')+'%' : '—';
  set('stat="0"',snapshot && snapshot.nodes.every(n=>n.online!==null)
    ? snapshot.nodes.filter(n=>n.online).length+'/'+snapshot.nodes.length : '—');
  set('stat="1"',snapshot?.containers ?? '—');
  const warming = fresh && checks < 288;
  set('site-label',warming ? 'Site checks' : 'Site uptime');
  set('stat="2"',fresh ? (warming ? passed+'/'+checks : uptime) : '—');
  const stamp = snapshot ? (minutes>=10?'Delayed · ':'')+'Updated '+minutes+'m ago' : 'Host status unknown';
  set('age',stamp+' · '+(fresh ? (warming ? 'Collecting uptime data' : checks.toLocaleString()+' checks in 30d') : 'Site checks unavailable'));
  for (let i=0;i<4;i++) {
    const host = snapshot?.nodes[i];
    const state = host?.online == null ? 'Unknown' : host.online ? 'Online' : 'Unreachable';
    set('state="'+i+'"',state);
    const minutesUp = host?.uptime;
    set('uptime="'+i+'"',minutesUp == null ? '' : Math.floor(minutesUp/1440)+'d '+Math.floor(minutesUp%1440/60)+'h up');
    for (const key of ['cpu','ram','disk'] as const) {
      const id = '="'+key.toUpperCase()+i+'"';
      const value = host?.[key];
      set('value'+id,value == null ? '—' : value+'%');
      const bar = document.querySelector<HTMLElement>('[data-bar'+id+']');
      if (bar) bar.style.width = (value ?? 0)+'%';
    }
  }
  const select = document.querySelector<HTMLSelectElement>('[data-period]');
  if (!select) return;
  renderActivity(snapshot);
  const failures = document.querySelector('[data-failures]')!;
  failures.replaceChildren();
  probe?.days.forEach((day,i)=>{
    if (day.checks===day.passed) return;
    const item = document.createElement('li');
    const end = new Date(Date.parse(probe.checkedAt)-(29-i)*86400000);
    item.textContent='24h ending '+end.toLocaleString()+' · '+(day.checks-day.passed)+' of '+day.checks+' HTTP checks failed';
    failures.prepend(item);
  });
  set('incidents',!checks?'No checks available.': failures.childElementCount ? 'Failed portfolio checks by observation window' : 'No failures in '+checks+' recorded portfolio checks.');
  set('check',probe ? (fresh?'':'Historical · ')+passed+' of '+checks+' passed · Last check '+new Date(probe.checkedAt).toLocaleString() : 'No HTTP checks available.');
  document.querySelectorAll<HTMLElement>('[data-day]').forEach((el,i)=>{
    const day = probe?.days[i];
    el.style.background = !day?.checks ? '' : day.passed===day.checks ? '#16a34a' : '#d97706';
    el.title = day?.checks ? day.passed+'/'+day.checks+' passed' : 'No checks';
  });
  function draw() {
    const samples = probe?.samples.slice(-Number(select!.value)*12) ?? [];
    const values = samples.filter((n):n is number=>n!==null);
    const max = Math.max(1,...values);
    values.sort((a,b)=>a-b);
    const middle = Math.floor(values.length/2);
    const median = values.length%2 ? values[middle] : (values[middle-1]+values[middle])/2;
    set('speed',values.length ? 'Median '+median+' ms · Peak '+max+' ms' : 'No successful checks in this period');
    const path = samples.map((ms,i)=>ms===null?'':(samples[i-1]==null?'M':'L')+
      (2+i*572/(samples.length-1))+' '+(106-ms/max*100)+'h0.1').join(' ');
    document.querySelector('[data-trend]')?.setAttribute('d',path);
  }
  select.onchange = draw;
  draw();
}
