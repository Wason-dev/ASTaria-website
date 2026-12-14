// 「一句话之后」：整屏固定的舞台，整段滚动分成五步，右边那叠玻璃跟着翻到最前。
// 纯滚动进度，不依赖 IntersectionObserver：往回滚按同一套规则倒放；点进度点滚到那一步。
// 窄屏或减少动态效果时不钉住，只显示第一块（CSS 里已经处理）。
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

const TEXT: Array<[string, string]> = [
  ['估时', '示例估时 60 分钟。你说了具体时间就按你的来；资料不足以判断工作量时，才先留 30 分钟。'],
  ['拆步骤', '整理数据、画图、写结论、导出提交。创建时就拆好，工作台里逐项勾选。'],
  ['排时间', '放进今天下午的两节空课：14:25–14:55、15:00–15:30，中间留 5 分钟课间。'],
  ['核对', '金色回执写清截止、估时和每一段安排；改估时会重排，改截止不挪已有时段，也能整批撤销。'],
  ['开始做', '工作台把这件事排在最前，打开第一步就能计时。'],
];

export function mountBeats() {
  const track = document.querySelector<HTMLElement>('[data-beats]');
  if (!track) return;
  const stage = track.querySelector<HTMLElement>('.beat-stage');
  if (!stage) return;
  const cards = [...track.querySelectorAll<HTMLElement>('.deck-card')];
  const dots = [...track.querySelectorAll<HTMLElement>('.beat-dots li')];
  const deckIdx = [...track.querySelectorAll<HTMLElement>('.beat-deck-idx')];
  const idxEl = track.querySelector<HTMLElement>('[data-beat-idx]');
  const kEl = track.querySelector<HTMLElement>('[data-beat-k]');
  const tEl = track.querySelector<HTMLElement>('[data-beat-t]');
  if (!cards.length) return;

  let cur = -1;
  const paint = (i: number) => {
    if (i === cur) return;
    cur = i;
    cards.forEach((c, k) => {
      // 当前那张 0；后面第 1、2 张露边；更后面和已经翻过去的都藏起来
      const behind = k < i ? -1 : k - i <= 2 ? k - i : -1;
      c.dataset.behind = String(behind);
      if (k === i) { c.classList.remove('turn'); void c.offsetWidth; c.classList.add('turn'); }
      else c.classList.remove('turn');
    });
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (idxEl) idxEl.textContent = String(i + 1).padStart(2, '0');
    deckIdx.forEach((e, k) => e.setAttribute('data-on', String(k === i)));
    if (kEl) kEl.textContent = TEXT[i][0];
    if (tEl) tEl.textContent = TEXT[i][1];
  };

  const narrow = matchMedia('(max-width: 899px)');
  if (narrow.matches) { paint(0); return; }
  track.classList.add('live');

  const progress = () => {
    const run = track.offsetHeight - stage.offsetHeight;
    if (run <= 0) return 0;
    const top = parseFloat(getComputedStyle(stage).top) || 52;
    return c01((top - track.getBoundingClientRect().top) / run);
  };
  let raf = 0;
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const p = progress();
      paint(Math.min(TEXT.length - 1, Math.floor(p * TEXT.length * 0.999999)));
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // 进度点可点：滚到那一步的开头
  dots.forEach((d, i) => {
    d.style.cursor = 'pointer';
    d.addEventListener('click', () => {
      const run = track.offsetHeight - stage.offsetHeight;
      const top = track.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (run * i) / TEXT.length + 4, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });

  paint(0);
  onScroll();
}
