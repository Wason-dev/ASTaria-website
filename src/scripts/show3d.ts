// 三件事的 3D 展示：整组卡片跟着滚动轻微俯仰，指针移动时再倾斜一点；每块卡片按指针位置浮起、掠光扫过。
// 只在宽屏、没有开启减少动态效果时运行；其他情况什么都不做，CSS 里就是三张并排的卡片。
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function mountShow3d() {
  const root = document.querySelector<HTMLElement>('[data-show3d]');
  if (!root) return;
  const wide = matchMedia('(min-width: 900px)');
  if (!wide.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cards = [...root.querySelectorAll<HTMLElement>('.show3d-card')];
  root.classList.add('is-live');

  // 滚动：这一组进入画面时向下俯一点，滚到中央时正对，滚过去以后再往后仰一点。幅度很小，只在视口内计算。
  let targetR = 0, shownR = 0, raf = 0;
  const measure = () => {
    const r = root.getBoundingClientRect();
    const center = r.top + r.height / 2;
    const t = c01(center / innerHeight); // 0 底部刚出现 → 1 顶部离开
    targetR = (0.5 - t) * 14; // 约 ±7°
  };
  const tick = () => {
    raf = 0;
    shownR += (targetR - shownR) * 0.12;
    root.style.setProperty('--r', `${shownR.toFixed(3)}deg`);
    if (Math.abs(targetR - shownR) > 0.02) raf = requestAnimationFrame(tick);
  };
  const kick = () => { measure(); if (!raf) raf = requestAnimationFrame(tick); };
  measure();
  root.style.setProperty('--r', `${targetR}deg`);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);

  // 指针：整组随指针倾斜；指针在哪块卡片上，那块就往前浮、掠光跟着走
  let tx = 0, ty = 0;
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    tx = -py * 5;  // 上下移动 → 俯仰
    ty = px * 9;   // 左右移动 → 偏航
    root.style.setProperty('--tx', `${tx.toFixed(2)}deg`);
    root.style.setProperty('--ty', `${ty.toFixed(2)}deg`);
  });
  root.addEventListener('pointerleave', () => {
    root.style.setProperty('--tx', '0deg');
    root.style.setProperty('--ty', '0deg');
  });
  cards.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      c.style.setProperty('--gx', `${x.toFixed(1)}%`);
      c.style.setProperty('--gy', `${y.toFixed(1)}%`);
    });
  });
}
