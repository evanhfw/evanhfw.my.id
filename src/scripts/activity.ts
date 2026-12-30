import { period, plot } from './plot';
type Bucket = { online: number; observed: number };
type Host = {
  online: boolean | null;
  cpu: number | null;
  ram: number | null;
  disk: number | null;
  uptime: number | null;
};

type Reading = number | null;
export type Activity = {
  nodes: Host[];
  updatedAt: string;
  resources?: ((number | null)[][] | null)[];
  events?: { time: number; key: number | 'containers'; from: number | boolean; to: number | boolean }[];
  hours?: Bucket[];
  containers: Reading;
  byHost: Reading[];
  restarts24h: Reading;
  containerHistory: Reading[] | null;
  workstation: boolean | null;
  lastSeenHours: Reading;
  wakes: Reading;
  rx: Reading[];
  tx: Reading[];
  week: { online: number; observed: number }[];
  joins: number;
};

function volume(mb: number) {
  return mb >= 1000 ? (mb / 1000).toFixed(1) + ' GB' : mb.toFixed(1) + ' MB';
}

export function renderActivity(data: Activity | null | undefined) {
  setWorkstation(data);
  if (!document.querySelector('[data-week]')) return;
  const end = Math.floor(Date.parse(data?.updatedAt ?? '') / 3600000) * 3600000;
  function set(key: string, value: string) {
    document.querySelector('[data-' + key + ']')!.textContent = value;
  }
  document.querySelectorAll<HTMLElement>('[data-container]').forEach((el) => {
    const i = Number(el.dataset.container);
    const count = data?.byHost?.[i];
    const share = count != null && data?.containers ? (100 * count) / data.containers : null;
    el.textContent = String(count ?? '—');
    set('share="' + i + '"', share == null ? '' : share.toFixed(1) + '%');
    document.querySelector<HTMLElement>('[data-segment="' + i + '"]')!.style.width = (share ?? 0) + '%';
  });
  const restarts = data?.restarts24h;
  set(
    'restarts',
    restarts == null
      ? '24h restart estimate unavailable'
      : 'Estimated restarts in the last 24 hours · ' + restarts,
  );
  const history = data?.containerHistory ?? [];
  const counts = history.filter((n): n is number => n != null);
  const low = Math.min(...counts);
  const high = Math.max(...counts);
  set(
    'history',
    counts.length
      ? 'Range ' + low + '–' + high + ' · ' + counts.length + ' of 168 hours sampled across all three hosts'
      : 'No hourly samples available.',
  );
  plot('running', [history], end, 3600000, (v) => v + ' running', 'steps');
  period('network', (hours) => {
    const rx = data?.rx?.slice(-hours) ?? [];
    const tx = data?.tx?.slice(-hours) ?? [];
    const valid = rx.map((n, i) => n != null && tx[i] != null);
    const count = valid.filter(Boolean).length;
    const peak = Math.max(0, ...rx.flatMap((n, i) => (valid[i] ? [n!, tx[i]!] : [])));
    for (const [key, series] of [
      ['rx', rx],
      ['tx', tx],
    ] as const) {
      const total = series.reduce<number>((sum, v, i) => sum + (valid[i] ? v! : 0), 0);
      set(key, count ? volume(total) : '—');
    }
    plot(
      'network',
      [rx, tx].map((a) => a.map((v, i) => (valid[i] ? v : null))),
      end,
      3600000,
      volume,
    );
    const scale = document.querySelector('[data-scale]')!;
    scale.replaceChildren(
      ...[hours + 'h ago', count ? 'Peak ' + volume(peak) + '/h' : '', 'Last full hour'].map((label) => {
        const span = document.createElement('span');
        span.textContent = label;
        return span;
      }),
    );
    set('coverage', count + ' of ' + hours + ' hours with samples from all four hosts.');
  });
  let online = 0,
    observed = 0;
  for (const day of data?.week ?? []) {
    online += day.online;
    observed += day.observed;
  }
  function heatmap(key: string, buckets: Bucket[] | undefined, length: number, max: number) {
    const row = document.querySelector('[data-' + key + ']')!;
    for (let i = 0; i < length; i++) {
      const cell = (row.children[i] as HTMLButtonElement) ?? document.createElement('button');
      const b = buckets?.[i];
      const label =
        length === 7
          ? '24h ending ' +
            (data ? new Date(Date.parse(data.updatedAt) - (6 - i) * 86400000).toLocaleString() : '—')
          : String(i).padStart(2, '0') + ':00 WIB';
      cell.className = 'rounded-md text-xs cursor-pointer ' + (length === 7 ? 'h-12' : 'h-8');
      cell.style.background = !b?.observed
        ? 'transparent'
        : !b.online
          ? 'var(--border)'
          : 'color-mix(in srgb,#ea8313 ' + (22 + (78 * b.online) / max) + '%,var(--surface))';
      cell.style.border = b?.observed ? 'none' : '1px dashed var(--border-strong)';
      cell.textContent = length === 7 && b?.observed ? (b.online / 60).toFixed(1) + 'h' : '';
      cell.title =
        label +
        ' · ' +
        (b?.observed ? b.online + ' min connected / ' + b.observed + ' min observed' : 'No observations');
      cell.setAttribute('aria-label', cell.title);
      cell.onfocus = cell.onpointerenter = cell.onclick = () => set('inspect', cell.title);
      if (!cell.isConnected) row.append(cell);
    }
  }
  set('inspect', 'Choose a block to inspect coverage.');
  heatmap('week', data?.week, 7, 1440);
  heatmap('hours', data?.hours, 24, 420);
  const duration = (m: number) => Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  set(
    'runtime',
    observed
      ? duration(online) +
          ' connected · ' +
          duration(observed) +
          ' observed · ' +
          data?.joins +
          ' reconnects' +
          (data?.wakes == null ? '' : ' · ' + data.wakes + ' wake requests in 7d')
      : 'Waiting for tailnet observations',
  );
}

function setWorkstation(data?: Activity | null) {
  const text =
    data?.workstation == null
      ? 'Tailnet state unknown'
      : data.workstation
        ? 'Connected to Tailscale'
        : 'Offline on Tailscale' +
          (data.lastSeenHours == null
            ? ''
            : data.lastSeenHours === 0
              ? ' · Seen within the hour'
              : ' · Last seen ' + data.lastSeenHours + 'h ago');
  document.querySelectorAll('[data-ws]').forEach((el) => {
    el.textContent = text;
  });
}
