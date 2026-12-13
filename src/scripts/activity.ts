type Host = {online:boolean|null, cpu:number|null, ram:number|null,disk:number|null,uptime:number|null};

type Reading = number | null;
export type Activity = {
  nodes: Host[];
  containers:Reading;
  byHost:Reading[];
  restarts24h:Reading;
  containerHistory:Reading[] | null;
  workstation:boolean|null;
  lastSeenHours:Reading;
  wakes:Reading;
  rx:Reading[];
  tx:Reading[];
  week:{online:number,observed:number}[];
  joins:number;
};

function volume(mb:number) {
  return mb >= 1000 ? (mb/1000).toFixed(1)+' GB' : mb.toFixed(1)+' MB';
}

export function renderActivity(data:Activity|null|undefined) {
  const period = document.querySelector<HTMLSelectElement>('[data-window]');
  if (!period) return;
  function set(key:string,value:string) {
    document.querySelector('[data-'+key+']')!.textContent=value;
  }
  set('ws',data?.workstation==null ? 'Tailnet state unknown' : data.workstation ? 'Connected to Tailscale' : 'Offline on Tailscale'+
    (data.lastSeenHours==null?'':data.lastSeenHours===0?' · Seen within the hour':' · Last seen '+data.lastSeenHours+'h ago'));
  document.querySelectorAll<HTMLElement>('[data-container]').forEach(el=>{
    const i = Number(el.dataset.container);
    const count = data?.byHost?.[i];
    const share = count != null && data?.containers ? 100*count/data.containers : null;
    el.textContent = String(count ?? '—');
    set('share="'+i+'"', share == null ? '' : share.toFixed(1)+'%');
    document.querySelector<HTMLElement>('[data-segment="'+i+'"]')!.style.width = (share ?? 0)+'%';
  });
  const restarts = data?.restarts24h;
  set('restarts',restarts == null ? '24h restart estimate unavailable' :
    'Estimated restarts in the last 24 hours · '+restarts);
  const history = data?.containerHistory ?? [];
  const counts = history.filter((n):n is number=>n!=null);
  const low = Math.min(...counts);
  const high = Math.max(...counts);
  set('history',counts.length ? 'Range '+low+'–'+high+' · '+counts.length+' of 168 hours sampled across all three hosts' : 'No hourly samples available.');
  const path = history.map((v,i)=>{
    if (v == null) return '';
    const x = 2+596*i/167;
    const y = high===low ? 40 : 76-72*(v-low)/(high-low);
    return (history[i-1]==null ? 'M'+x+' '+y : 'H'+x+'V'+y)+'h0.1';
  }).join(' ');
  document.querySelector('[data-running]')!.setAttribute('d',path);
  const draw = () => {
    const hours = Number(period.value);
    const rx = data?.rx?.slice(-hours) ?? [];
    const tx = data?.tx?.slice(-hours) ?? [];
    const valid = rx.map((n,i)=> n!=null && tx[i]!=null);
    const count = valid.filter(Boolean).length;
    const peak = Math.max(0,...rx.flatMap((n,i)=>valid[i]?[n!,tx[i]!]:[]));
    for (const [key,series] of [['rx',rx],['tx',tx]] as const) {
      const total = series.reduce<number>((sum,v,i)=>sum+(valid[i]?v!:0),0);
      set(key,count ? volume(total) : '—');
      const path = series.map((v,i)=>valid[i] ? (valid[i-1]?'L':'M')+
        (2+596*i/(hours-1))+' '+(116-112*v!/Math.max(peak,1))+'h0.1':'').join(' ');
      document.querySelector('[data-line="'+key+'"]')!.setAttribute('d',path);
    }
    const scale = document.querySelector('[data-scale]')!;
    scale.replaceChildren(...[hours+'h ago',count?'Peak '+volume(peak)+'/h':'','Last full hour'].map(label=>{
      const span = document.createElement('span');
      span.textContent=label;
      return span;
    }));
    set('coverage',count+' of '+hours+' hours with samples from all four hosts.');
  };
  period.onchange=draw;
  draw();

  let online=0, observed=0;
  document.querySelectorAll<HTMLElement>('[data-week] > div').forEach((el,i)=>{
    const day=data?.week?.[i];
    const seen=day?.observed ?? 0;
    const active=day?.online ?? 0;
    online+=active;
    observed+=seen;
    el.querySelector<HTMLElement>('[data-connected]')!.style.height=active/14.4+'%';
    el.querySelector<HTMLElement>('[data-observed]')!.style.height=seen/14.4+'%';
    el.querySelector('span')!.textContent=seen ? (active/60).toFixed(1)+'h' : '—';
    el.title=seen ? active+' minutes connected / '+seen+' minutes observed' : 'No observations';
  });
  const duration=(m:number)=>Math.floor(m/60)+'h '+m%60+'m';
  set('runtime',observed ? duration(online)+' connected · '+duration(observed)+' observed · '+data?.joins+' reconnects'+
    (data?.wakes==null?'':' · '+data.wakes+' wake requests in 7d') : 'Waiting for tailnet observations');
}
