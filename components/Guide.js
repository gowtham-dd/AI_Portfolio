'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import GuideBot from '@/components/GuideBot';
import Icon from '@/components/Icons';

/**
 * The narrating agent.
 *
 * Every [data-chapter] element provides:
 *   data-say    what the agent says     data-label  short chapter name
 *   data-wp     where it hovers: l | r | tl | tr (default r)
 *   data-target CSS selector (inside the chapter) it flies to; defaults to the chapter itself
 *
 * Desktop (≥1024px): the agent has its own physics — it flies to the active chapter on its own
 * time with momentum and arcing paths, keeps patrolling while you read, and leaves a short wake.
 * Smaller screens: it docks in the corner. Clicking it starts a guided tour that scrolls the page.
 */

const FREE_MIN = 1024;
const BOT = 92;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Critically damped spring (the "SmoothDamp" used for game cameras): smooth start and stop, no overshoot.
function smoothDamp(cur, target, vel, key, smoothTime, maxSpeed, dt) {
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const maxChange = maxSpeed * smoothTime;
  const change = clamp(cur - target, -maxChange, maxChange);
  const t = cur - change;
  const temp = (vel[key] + omega * change) * dt;
  vel[key] = (vel[key] - omega * temp) * exp;
  let out = t + (change + temp) * exp;
  if (target - cur > 0 === out > target) {
    out = target;
    vel[key] = (out - target) / dt;
  }
  return out;
}

const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export default function Guide() {
  const [mode, setMode] = useState(null); // 'free' | 'dock'
  const [chapter, setChapter] = useState(null);
  const [mood, setMood] = useState('idle');
  const [moving, setMoving] = useState(false);
  const [typed, setTyped] = useState('');
  const [bubbleSide, setBubbleSide] = useState('left');
  const [open, setOpen] = useState(true);
  const [rest, setRest] = useState(false);
  const [booted, setBooted] = useState(false);
  const [layerH, setLayerH] = useState(0);
  const [tour, setTour] = useState(null); // { step, total } while the guided tour runs

  const timers = useRef([]);
  const tourTimers = useRef([]);
  const reduce = useRef(false);
  const layerRef = useRef(null);
  const botRef = useRef(null);
  const tiltRef = useRef(null);
  const wakeRef = useRef(null);
  const wps = useRef(new Map());
  const activeEl = useRef(null);
  const touring = useRef(false);
  const scrollAnim = useRef(0);

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t) || clearInterval(t));
    timers.current = [];
  };

  // ── mode + boot ──────────────────────────────────────────────
  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      if (localStorage.getItem('guide-open') === '0') setOpen(false);
    } catch {}
    const pick = () => setMode(window.innerWidth >= FREE_MIN && !reduce.current ? 'free' : 'dock');
    pick();
    window.addEventListener('resize', pick);
    const t = setTimeout(() => setBooted(true), 900);
    return () => {
      window.removeEventListener('resize', pick);
      clearTimeout(t);
    };
  }, []);

  // ── narration: plain words only ──────────────────────────────
  const narrate = useCallback((el) => {
    clearTimers();
    const say = el.dataset.say || '';
    setChapter({ say, label: el.dataset.label || '' });
    setRest(false);
    setTyped('');
    el.classList.add('opened');
    const small = window.innerWidth < 760;
    const restLater = (ms) => timers.current.push(setTimeout(() => !touring.current && setRest(true), ms));

    if (reduce.current) {
      setTyped(say);
      setMood('idle');
      restLater(6000);
      return;
    }

    setMood('talk');
    let i = 0;
    const iv = setInterval(() => {
      i += 2;
      setTyped(say.slice(0, i));
      if (i < say.length) return;
      clearInterval(iv);
      setTyped(say);
      setMood('idle');
      restLater(small ? 2600 : 4200);
    }, 22);
    timers.current.push(iv);
  }, []);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll('[data-chapter]'));
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting && en.target !== activeEl.current) {
            activeEl.current?.classList.remove('is-active');
            activeEl.current = en.target;
            en.target.classList.add('is-active', 'seen');
            narrate(en.target);
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      clearTimers();
    };
  }, [narrate]);

  // ── guided tour: the agent scrolls the page itself ───────────
  const stopTour = useCallback(() => {
    touring.current = false;
    cancelAnimationFrame(scrollAnim.current);
    tourTimers.current.forEach(clearTimeout);
    tourTimers.current = [];
    setTour(null);
  }, []);

  const smoothScrollTo = (y, duration, done) => {
    cancelAnimationFrame(scrollAnim.current);
    const from = window.scrollY;
    const to = clamp(y, 0, document.documentElement.scrollHeight - window.innerHeight);
    const start = performance.now();
    const step = (now) => {
      if (!touring.current) return;
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + (to - from) * easeSine(t));
      if (t < 1) scrollAnim.current = requestAnimationFrame(step);
      else done?.();
    };
    scrollAnim.current = requestAnimationFrame(step);
  };

  const startTour = useCallback(() => {
    const chapters = Array.from(document.querySelectorAll('[data-chapter]'));
    if (!chapters.length) return;
    touring.current = true;
    setOpen(true);
    setRest(false);
    const total = chapters.length;
    // start from the chapter after the one in view (or the top if we're near it)
    let idx = Math.max(0, chapters.indexOf(activeEl.current));
    if (window.scrollY < 200) idx = 0;

    const visit = (i) => {
      if (!touring.current) return;
      if (i >= total) return stopTour();
      setTour({ step: i + 1, total });
      const ch = chapters[i];
      const sel = ch.dataset.target;
      const target = (sel && ch.querySelector(sel)) || ch;
      const r = target.getBoundingClientRect();
      const y = i === 0 ? 0 : r.top + window.scrollY - window.innerHeight * 0.18;
      const dist = Math.abs(y - window.scrollY);
      smoothScrollTo(y, clamp(dist * 0.75, 1100, 2400), () => {
        const talk = ((ch.dataset.say || '').length / 2) * 22 + 2600;
        tourTimers.current.push(setTimeout(() => visit(i + 1), talk));
      });
    };
    visit(idx === 0 ? 0 : idx);
  }, [stopTour]);

  // any manual input hands control back to the visitor
  useEffect(() => {
    if (!tour) return;
    const cancel = (e) => {
      if (e.type === 'keydown' && !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key)) return;
      stopTour();
    };
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    return () => {
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, [tour, stopTour]);

  useEffect(() => () => stopTour(), [stopTour]);

  // ── free flight with its own physics ─────────────────────────
  useEffect(() => {
    if (mode !== 'free') return;
    const layer = layerRef.current;
    if (!layer) return;
    let raf = 0;
    let last = performance.now();
    let lastSample = 0;
    // position + velocity in *screen* space, so scrolling never drags the agent around
    const pos = { x: window.innerWidth - BOT - 60, y: window.innerHeight * 0.35 };
    const vel = { x: 0, y: 0 };
    const wake = [];
    let wasMoving = false;
    let side = 'left';
    let tilt = 0;
    let lastViewTop = null;

    const measure = () => {
      const top = layer.getBoundingClientRect().top + window.scrollY;
      const vw = document.documentElement.clientWidth;
      const map = new Map();
      document.querySelectorAll('[data-chapter]').forEach((ch) => {
        const sel = ch.dataset.target;
        const target = (sel && ch.querySelector(sel)) || ch;
        const r = target.getBoundingClientRect();
        const docTop = r.top + window.scrollY - top;
        const place = ch.dataset.wp || 'r';
        let x;
        let y = docTop + Math.min(r.height * 0.3, 200);
        if (place === 'l') x = r.left - BOT - 24;
        else if (place === 'tl') {
          x = r.left - BOT * 0.35;
          y = docTop - BOT * 0.15;
        } else if (place === 'tr') {
          x = r.right - BOT * 0.65;
          y = docTop - BOT * 0.15;
        } else x = r.right + 24;
        map.set(ch, { x: clamp(x, 14, vw - BOT - 14), y });
      });
      wps.current = map;
      setLayerH(Math.max(0, document.documentElement.scrollHeight - top - 40));
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); // seconds
      last = now;
      const bot = botRef.current;
      if (!bot || dt <= 0) return;
      const top = layer.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;
      const viewTop = window.scrollY - top;

      // where it wants to be on screen: the active chapter's waypoint, plus a slow, gentle patrol
      const wp = (activeEl.current && wps.current.get(activeEl.current)) || { x: vw - BOT - 60, y: viewTop + vh * 0.35 };
      const patrolX = Math.cos(now * 0.00055) * 26 + Math.sin(now * 0.0012) * 8;
      const patrolY = Math.sin(now * 0.0008) * 16;
      const tx = clamp(wp.x + patrolX, 12, vw - BOT - 12);
      let ty = clamp(wp.y - viewTop + patrolY, 96, vh - BOT - 40);
      // a soft arc when crossing the page sideways
      ty -= Math.min(60, Math.abs(tx - pos.x) * 0.1);

      // a big jump (anchor link, tour) → glide in from the nearest edge, not across the whole page
      if (lastViewTop !== null && Math.abs(viewTop - lastViewTop) > vh * 1.5) {
        pos.y = viewTop > lastViewTop ? vh + 20 : -BOT - 20;
        vel.y = 0;
      }
      lastViewTop = viewTop;

      // critically damped springs: ease in, ease out, never overshoot
      pos.x = smoothDamp(pos.x, tx, vel, 'x', 0.85, 1100, dt);
      pos.y = smoothDamp(pos.y, ty, vel, 'y', 0.6, 1100, dt);

      bot.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`; // fixed layer: screen space
      tilt += (clamp(vel.x * 0.018, -14, 14) - tilt) * Math.min(1, dt * 6);
      if (tiltRef.current) tiltRef.current.style.transform = `rotate(${tilt.toFixed(2)}deg)`;

      const speed = Math.hypot(vel.x, vel.y);
      const isMoving = speed > 90;
      if (isMoving !== wasMoving) {
        wasMoving = isMoving;
        setMoving(isMoving);
      }
      // switch bubble side based on the chapter's target waypoint (never oscillates with patrol or mid-flight)
      const targetCx = wp.x + BOT / 2;
      const wantSide = targetCx > vw / 2 ? 'left' : 'right';
      if (wantSide !== side) {
        side = wantSide;
        setBubbleSide(wantSide);
      }

      // short fading wake behind the agent (stored in page space so it stays where it was drawn)
      if (now - lastSample > 40) {
        lastSample = now;
        wake.push({ x: pos.x + BOT / 2, y: pos.y + viewTop + BOT * 0.8, t: now });
      }
      while (wake.length && now - wake[0].t > 900) wake.shift();
      if (wakeRef.current) {
        wakeRef.current.setAttribute(
          'd',
          wake.length > 1 ? wake.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('') : ''
        );
        wakeRef.current.style.opacity = isMoving ? '1' : '0';
      }
    };

    measure();
    raf = requestAnimationFrame(frame);
    let mt;
    const remeasure = () => {
      clearTimeout(mt);
      mt = setTimeout(measure, 120);
    };
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    window.addEventListener('resize', remeasure);
    const late = setTimeout(measure, 1200);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', remeasure);
      clearTimeout(late);
      clearTimeout(mt);
    };
  }, [mode]);

  const hide = () => {
    setRest(false);
    setOpen(false);
    stopTour();
    try {
      localStorage.setItem('guide-open', '0');
    } catch {}
  };

  // clicking the agent starts (or stops) the guided tour
  const onBot = () => {
    if (touring.current) return stopTour();
    try {
      localStorage.setItem('guide-open', '1');
    } catch {}
    startTour();
  };

  if (!mode) return null;
  const shown = (open && !rest) || !!tour;
  const face = moving && mode === 'free' ? 'fly' : mood;

  const bubble = chapter && (
    <div className="guide-bubble" role="status" aria-live="polite">
      <div className="gb-head">
        <span className="gb-name">
          <span className={`gb-dot ${face}`} /> GD-Agent
          {chapter.label && <span className="gb-label">· {chapter.label}</span>}
        </span>
        <button className="gb-close" onClick={hide} aria-label="Hide the guide">
          <Icon name="close" size={14} />
        </button>
      </div>
      <p className="gb-say">
        {typed}
        {typed.length < chapter.say.length && <span className="gb-caret" />}
      </p>
      <div className="gb-foot">
        {tour ? (
          <>
            <span className="gb-tour">
              <span className="gb-bar">
                <i style={{ width: `${(tour.step / tour.total) * 100}%` }} />
              </span>
              Tour {tour.step}/{tour.total}
            </span>
            <button className="gb-btn" onClick={stopTour}>
              Stop
            </button>
          </>
        ) : (
          <button className="gb-btn primary" onClick={startTour}>
            <Icon name="play" size={12} /> Guided tour
          </button>
        )}
      </div>
    </div>
  );

  const botButton = (
    <button
      className={`guide-bot ${tour ? 'touring' : ''}`}
      onClick={onBot}
      aria-label={tour ? 'Stop the guided tour' : 'Start a guided tour'}
      title={tour ? 'Stop the tour' : 'Click for a guided tour'}
    >
      <GuideBot mood={face} look={bubbleSide === 'left' ? -3 : 3} />
    </button>
  );

  if (mode === 'dock') {
    return (
      <div className={`guide guide-dock guide-right ${booted ? 'booted' : 'booting'} ${shown ? 'open' : 'closed'}`}>
        <div className="guide-bob">
          {botButton}
          {bubble}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* the wake lives on the page; the agent itself lives on a fixed screen layer so scrolling never jolts it */}
      <div className="guide-layer" ref={layerRef} style={{ height: layerH }}>
        <svg className="guide-trail" width="100%" height={layerH} aria-hidden="true">
          <path ref={wakeRef} className="wake" d="" />
        </svg>
      </div>
      <div ref={botRef} className={`guide guide-free bubble-${bubbleSide} ${booted ? 'booted' : 'booting'} ${shown ? 'open' : 'closed'}`}>
        <div className="guide-bob">
          <div ref={tiltRef} className="guide-tilt">
            {botButton}
          </div>
          {bubble}
        </div>
      </div>
    </>
  );
}
