type Reading = number | null;
export function period(id: string, draw: (hours: number) => void, week = true) {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-range="${id}"] button`);
  function choose(hours: number) {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(+b.value === hours)));
    draw(hours);
  }
  const current = Array.from(buttons).find((b) => b.getAttribute('aria-pressed') === 'true');
  buttons.forEach((b) => {
    b.hidden = +b.value === 168 && !week;
    b.onclick = () => choose(+b.value);
  });
  choose(current && !current.hidden ? +current.value : 24);
}

export function plot(
  id: string,
  series: Reading[][],
  end: number,
  step: number,
  format: (v: number) => string,
  mode: 'percent' | 'steps' | 'line' = 'line',
) {
  const boxes = document.querySelectorAll<HTMLElement>(`[data-plot="${id}"]`);
  if (!boxes.length) return;
  const values = series.flat().filter((v): v is number => v != null);
  const low = mode === 'steps' ? Math.max(0, Math.min(...values) - 1) : 0;
  const high = mode === 'percent' ? 100 : Math.max(1, ...values);
  const count = series[0].length;
  const x = (i: number) => 2 + (596 * i) / Math.max(1, count - 1);
  const base = series.length === 2 ? 60 : 116;
  boxes.forEach((box) => {
    const svg = box.querySelector('svg')!;
    const guide = box.querySelector<HTMLElement>('[data-guide]')!;
    const tip = guide.querySelector('output')!;
    guide.hidden = true;
    let changed = false;
    svg.querySelectorAll('g').forEach((g, k) => {
      let line = '',
        area = '';
      const data = series[k];
      data.forEach((v, i) => {
        if (v == null) return;
        const y = base + ((k ? 1 : -1) * (base - 4) * (v - low)) / Math.max(1, high - low);
        const segment =
          data[i - 1] == null
            ? 'M' + x(i) + ' ' + y
            : mode === 'steps'
              ? 'H' + x(i) + 'V' + y
              : 'L' + x(i) + ' ' + y;
        line += segment + 'h.01';
        area +=
          (data[i - 1] == null ? 'M' + x(i) + ' ' + base + 'V' + y : segment) +
          (data[i + 1] == null ? 'V' + base + 'Z' : '');
      });
      const stroke = g.querySelector('[data-stroke]')!;
      changed ||= stroke.getAttribute('d') !== line;
      stroke.setAttribute('d', line);
      g.querySelector('[data-area]')!.setAttribute('d', area);
    });
    if (changed && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      svg.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 350 });
    box.tabIndex = values.length ? 0 : -1;
    let index = count - 1;
    function show(i: number) {
      if (!values.length) return;
      index = Math.max(0, Math.min(count - 1, i));
      guide.hidden = false;
      guide.style.left = x(index) / 6 + '%';
      const date = new Date(end - (count - 1 - index) * step);
      tip.textContent =
        date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) +
        '\n' +
        series
          .map(
            (s, k) =>
              (series.length === 2 ? (k ? '↑ ' : '↓ ') : '') + (s[index] == null ? '—' : format(s[index]!)),
          )
          .join('  ');
      const rect = guide.getBoundingClientRect();
      tip.style.left =
        Math.min(
          innerWidth - rect.left - tip.offsetWidth - 12,
          Math.max(10 - rect.left, -tip.offsetWidth / 2),
        ) + 'px';
    }
    box.onpointerdown = box.onpointermove = (e) =>
      show(
        Math.round(
          ((((e.clientX - box.getBoundingClientRect().left) / box.clientWidth) * 600 - 2) * (count - 1)) / 596,
        ),
      );
    box.onfocus = () => {
      if (guide.hidden) show(index);
    };
    box.onblur = box.onpointerleave = () => {
      guide.hidden = true;
    };
    box.onkeydown = (e) => {
      if (e.key === 'Escape') guide.hidden = true;
      if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault();
        show(index + (e.key === 'ArrowRight' ? 1 : -1));
      }
    };
  });
}
