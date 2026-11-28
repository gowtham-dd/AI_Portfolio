'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * One rAF loop drives every scroll effect on the page:
 *  [data-fx]     → sets --p (0 when the element enters the viewport bottom, 1 when it leaves the top)
 *  [data-speed]  → parallax: translates the element by (distance from viewport centre × speed)
 * Values glide toward their targets (frame-rate independent easing), so motion stays fluid
 * even with a notchy mouse wheel. CSS turns the variables into 3D transforms.
 */
export default function ScrollFX() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('[data-fx]').forEach((el) => el.style.setProperty('--p', '0.5'));
      return;
    }
    let fx = [];
    let par = [];
    let raf = 0;
    let last = performance.now();
    const cur = new WeakMap(); // element → current (smoothed) value

    const collect = () => {
      fx = Array.from(document.querySelectorAll('[data-fx]'));
      par = Array.from(document.querySelectorAll('[data-speed]'));
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - last);
      last = now;
      const k = 1 - Math.exp(-dt / 110); // ~110ms glide
      const vh = window.innerHeight;

      for (const el of fx) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
        const target = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        const prev = cur.has(el) ? cur.get(el) : target;
        const next = Math.abs(target - prev) < 0.0005 ? target : prev + (target - prev) * k;
        if (next !== prev || !cur.has(el)) el.style.setProperty('--p', next.toFixed(4));
        cur.set(el, next);
      }

      for (const el of par) {
        const host = el.parentElement || el;
        const r = host.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const target = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
        const prev = cur.has(el) ? cur.get(el) : target;
        const next = Math.abs(target - prev) < 0.05 ? target : prev + (target - prev) * k;
        if (next !== prev || !cur.has(el)) el.style.translate = `0 ${next.toFixed(2)}px`;
        cur.set(el, next);
      }
    };

    collect();
    raf = requestAnimationFrame(tick);
    const mo = new MutationObserver(collect);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
