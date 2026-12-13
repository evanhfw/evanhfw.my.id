import { period, plot } from './plot';
import { nodes } from '../data/homelab';
import { renderActivity, type Activity } from './activity';
type Probe = {
  changes?: { time: number; ok: boolean }[];
  checkedAt: string;
  days: { checks: number; passed: number }[];
  samples: (number | null)[];
};
type Status = { snapshot?: Activity & { updatedAt: string }; probe?: Probe };
const endpoint = import.meta.env.PUBLIC_STATUS_URL || '/api/status';
const age = (date?: string) =>
  date ? Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000)) : Infinity;

export async function refresh() {
  const root = document.querySelector('[data-lab]');
  let data: Status = {};
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (response.ok) data = await response.json();
  } catch {
    /* Use unknown values if the API cannot be reached. */
  }
  if (!root?.isConnected) return;
  const set = (key: string, value: string | number) => {
    const target = document.querySelector('[data-' + key + ']');
    if (!target || target.textContent === String(value)) return;
    const old = Number(target.textContent);
    if (
      key.startsWith('stat') &&
      typeof value === 'number' &&
      Number.isFinite(old) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const start = performance.now();
      function frame(t: number) {
        const f = Math.min(1, Math.max(0, (t - start) / 450));
        target!.textContent = String(Math.round(old + (Number(value) - old) * f));
        if (f < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    } else target.textContent = String(value);
  };
  const minutes = age(data.snapshot?.updatedAt);
  const snapshot = minutes < 30 ? data.snapshot : null;
  const probe = data.probe;
  const fresh = age(probe?.checkedAt) < 30;
  const checks = probe?.days.reduce((s, d) => s + d.checks, 0) ?? 0;
  const passed = probe?.days.reduce((s, d) => s + d.passed, 0) ?? 0;
  const uptime = checks ? ((100 * passed) / checks).toFixed(2).replace(/\.00$/, '') + '%' : '—';
  set(
    'stat="0"',
    snapshot && snapshot.nodes.every((n) => n.online !== null)
      ? snapshot.nodes.filter((n) => n.online).length + '/' + snapshot.nodes.length
      : '—',
  );
  set('stat="1"', snapshot?.containers ?? '—');
  const warming = fresh && checks < 288;
  set('site-label', warming ? 'Site checks' : 'Site uptime');
  set('stat="2"', fresh ? (warming ? passed + '/' + checks : uptime) : '—');
  const stamp = snapshot
    ? (minutes >= 10 ? 'Delayed · ' : '') + 'Updated ' + minutes + 'm ago'
    : 'Host status unknown';
  set(
    'age',
    stamp +
      ' · ' +
      (fresh
        ? warming
          ? 'Collecting uptime data'
          : checks.toLocaleString() + ' checks in 30d'
        : 'Site checks unavailable'),
  );
  renderActivity(snapshot);
  for (let i = 0; i < 5; i++) {
    const host = snapshot?.nodes[i];
    const online = i === 4 ? snapshot?.workstation : host?.online;
    const state =
      online == null ? 'Unknown' : online ? 'Online' : i === 4 ? 'Offline on Tailscale' : 'Unreachable';
    const dot = document.querySelector<HTMLElement>(`[data-dot="${i}"]`);
    if (dot) dot.dataset.status = online == null ? 'unknown' : online ? 'up' : 'down';
    document.querySelector(`[data-route="${i}"]`)?.classList.toggle('online', online === true);
    const percent = (n?: number | null) => (n == null ? '—' : n + '%');
    set(
      'hint="' + i + '"',
      !host
        ? state
        : state +
            ' · CPU ' +
            percent(host.cpu) +
            ' · RAM ' +
            percent(host.ram) +
            ' · Disk ' +
            percent(host.disk) +
            (host.uptime == null ? '' : ' · ' + Math.floor(host.uptime / 60) + 'h up'),
    );
    if (i === 4) continue;
    set('state="' + i + '"', state);
    const minutesUp = host?.uptime;
    set(
      'uptime="' + i + '"',
      minutesUp == null
        ? ''
        : Math.floor(minutesUp / 1440) + 'd ' + Math.floor((minutesUp % 1440) / 60) + 'h up',
    );
    for (const key of ['cpu', 'ram', 'disk'] as const) {
      const id = '="' + key.toUpperCase() + i + '"';
      const value = host?.[key];
      const j = ['cpu', 'ram', 'disk'].indexOf(key);
      const readings = snapshot?.resources?.map((row) => row?.[i]?.[j] ?? null) ?? [
        ...Array(71).fill(null),
        value ?? null,
      ];
      plot(
        key.toUpperCase() + i,
        [readings],
        Math.floor(Date.parse(snapshot?.updatedAt ?? '') / 300000) * 300000,
        300000,
        percent,
        'percent',
      );
      set('value' + id, value == null ? '—' : value + '%');
      const bar = document.querySelector<HTMLElement>('[data-bar' + id + ']');
      if (bar) bar.style.width = (value ?? 0) + '%';
    }
  }
  const feed = document.querySelector('[data-feed]');
  if (!feed) return;
  const events = (snapshot?.events ?? []).map((e) => ({
    time: e.time,
    label:
      e.key === 'containers'
        ? 'Running containers · ' + e.from + ' → ' + e.to
        : nodes[e.key].name + (e.to ? ' reachable again' : ' unreachable'),
  }));
  const end = Date.parse(probe?.checkedAt ?? '');
  if (fresh)
    for (const event of probe?.changes ?? [])
      events.push({
        time: event.time,
        label: event.ok ? 'Homepage check recovered' : 'Homepage check failed',
      });
  const recent = fresh ? (probe?.samples.slice(-288) ?? []) : [];
  const peak = Math.max(...recent.map((v) => v ?? -1));
  if (peak >= 0 && recent.lastIndexOf(peak) !== recent.length - 1)
    events.push({
      time: end - (recent.length - 1 - recent.lastIndexOf(peak)) * 300000,
      label: '24h HTTP peak · ' + peak + ' ms',
    });
  if (recent.at(-1) != null)
    events.push({ time: end, label: 'Homepage responded in ' + recent.at(-1) + ' ms' });
  feed.replaceChildren(
    ...events
      .sort((a, b) => b.time - a.time)
      .slice(0, 6)
      .map((e) => {
        const li = document.createElement('li');
        const time = document.createElement('time');
        time.className = 'mr-3 text-xs text-[var(--text-muted)]';
        time.textContent = new Date(e.time).toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        li.append(time, e.label);
        return li;
      }),
  );
  if (!events.length) feed.textContent = 'No recent observations.';
  const failures = document.querySelector('[data-failures]')!;
  failures.replaceChildren();
  probe?.days.forEach((day, i) => {
    if (day.checks === day.passed) return;
    const item = document.createElement('li');
    const end = new Date(Date.parse(probe.checkedAt) - (29 - i) * 86400000);
    item.textContent =
      '24h ending ' +
      end.toLocaleString() +
      ' · ' +
      (day.checks - day.passed) +
      ' of ' +
      day.checks +
      ' HTTP checks failed';
    failures.prepend(item);
  });
  set(
    'incidents',
    !checks
      ? 'No checks available.'
      : failures.childElementCount
        ? 'Failed portfolio checks by observation window'
        : 'No failures in ' + checks + ' recorded portfolio checks.',
  );
  set(
    'check',
    probe
      ? (fresh ? '' : 'Historical · ') +
          passed +
          ' of ' +
          checks +
          ' passed · Last check ' +
          new Date(probe.checkedAt).toLocaleString()
      : 'No HTTP checks available.',
  );
  set('day-info', '');
  document.querySelectorAll<HTMLElement>('[data-day]').forEach((el, i) => {
    const day = probe?.days[i];
    el.style.background = !day?.checks ? '' : day.passed === day.checks ? '#16a34a' : '#d97706';
    el.title =
      (probe ? '24h ending ' + new Date(end - (29 - i) * 86400000).toLocaleString() + ' · ' : '') +
      (day?.checks ? day.passed + '/' + day.checks + ' passed' : 'No checks');
    el.setAttribute('aria-label', el.title);
    el.onpointerenter = el.onfocus = el.onclick = () => set('day-info', el.title);
  });
  period(
    'response',
    (hours) => {
      set('start', hours === 168 ? '7 days ago' : hours + ' hours ago');
      const samples = probe?.samples.slice(-hours * 12) ?? [];
      const values = samples.filter((n): n is number => n !== null);
      const max = Math.max(0, ...values);
      values.sort((a, b) => a - b);
      const middle = Math.floor(values.length / 2);
      const median = values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
      set(
        'speed',
        values.length
          ? 'Median ' + median + ' ms · Peak ' + max + ' ms'
          : 'No successful checks in this period',
      );
      plot('response', [samples], end, 300000, (v) => v + ' ms');
    },
    (probe?.samples.length ?? 0) >= 2016,
  );
}
