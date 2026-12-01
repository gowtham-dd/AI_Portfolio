'use client';
import { useEffect, useRef } from 'react';

/**
 * Scroll-driven robot for the Work (/projects) page, in the sticky left column.
 * The robot video (10 s, 24 fps) is cut into 240 transparent frames in public/robot-seq.
 * The frame follows the scroll through the three modules, each playing its own part of the video:
 *   01 Vision : frames 30–84   eyes light up green
 *   02 Voice  : frames 85–151  mouth moves
 *   03 Brain  : frames 152–239 cranium opens, brain glows
 * Same props as before (activeModule, scrollProgress, sound toggle, tab navigation).
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision' },
  { id: 'voice', num: '02', label: 'Voice' },
  { id: 'brain', num: '03', label: 'Brain' },
];

const FRAME_COUNT = 240;
const SRC = (i) => `/robot-seq/f${String(i + 1).padStart(4, '0')}.webp`;
const RANGES = [
  [29, 84], // vision
  [85, 151], // voice
  [152, 239], // brain
];
const LOAD_CONCURRENCY = 6;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** scrollProgress 0..1 across the three modules → frame index */
function frameFor(sp) {
  const p = clamp(sp, 0, 1) * RANGES.length;
  const k = Math.min(RANGES.length - 1, Math.floor(p));
  const [a, b] = RANGES[k];
  return a + (p - k) * (b - a);
}

export default function WorkMorph({
  activeModule = 'vision',
  scrollProgress = 0,
  muted = false,
  onToggleMute,
  onSelectModule,
}) {
  const canvasRef = useRef(null);
  const spRef = useRef(scrollProgress);
  spRef.current = scrollProgress;

  const activeIdx = Math.max(0, MODULES.findIndex((m) => m.id === activeModule));
  const activeNum = MODULES[activeIdx].num;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const frames = new Array(FRAME_COUNT);
    let current = frameFor(spRef.current);
    let shown = -1;
    let w = 0;
    let h = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      shown = -1;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener('resize', resize);

    const nearest = (i) => {
      if (frames[i]) return i;
      for (let d = 1; d < FRAME_COUNT; d++) {
        if (frames[i - d]) return i - d;
        if (frames[i + d]) return i + d;
      }
      return -1;
    };

    const draw = () => {
      if (w <= 0 || h <= 0) return;
      const i = nearest(Math.round(current));
      if (i < 0 || i === shown) return;
      const img = frames[i];
      shown = i;
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      // fit the stage height, centred; the frame's own faded bottom edge blends into the page
      // the robot sits low in each frame, so anchor to the bottom and leave headroom for the zoomed frames
      const s = Math.min(w / img.naturalWidth, (h * 0.94) / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, (w - dw) / 2, h - dh, dw, dh);
    };

    // load in order of distance from the current frame, a few at a time
    const order = Array.from({ length: FRAME_COUNT }, (_, i) => i).sort(
      (a, b) => Math.abs(a - current) - Math.abs(b - current)
    );
    let next = 0;
    let active = 0;
    const loadNext = () => {
      while (active < LOAD_CONCURRENCY && next < order.length) {
        const i = order[next++];
        active++;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          frames[i] = img;
          active--;
          if (Math.abs(i - Math.round(current)) < 6) shown = -1;
          loadNext();
        };
        img.onerror = () => {
          active--;
          loadNext();
        };
        img.src = SRC(i);
      }
    };
    loadNext();

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const target = frameFor(spRef.current);
      current = reduce ? target : current + (target - current) * 0.14;
      if (Math.abs(target - current) < 0.02) current = target;
      draw();
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="wm-wrap">
      <span
        className="wm-ghost"
        aria-hidden="true"
        style={{ transform: `translate3d(0, ${(scrollProgress * -36).toFixed(1)}px, 0)` }}
      >
        {activeNum}
      </span>

      <div className="wm-stage">
        <canvas
          ref={canvasRef}
          className="wm-canvas"
          aria-label={`Robot, ${MODULES[activeIdx].label}`}
          role="img"
        />
      </div>

      <div className="wc-bar">
        <div className="wp-nav" role="tablist" aria-label="Project categories">
          {MODULES.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={activeModule === m.id}
              className={`wp-tab ${activeModule === m.id ? 'active' : ''}`}
              onClick={() => onSelectModule?.(m.id)}
            >
              <span className="wp-tab-num">{m.num}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`wc-sound ${!muted ? 'on' : ''}`}
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute scroll sounds' : 'Mute scroll sounds'}
          title={muted ? 'Enable scroll sound' : 'Mute scroll sound'}
        >
          <span className="wc-sound-bars" aria-hidden="true">
            <i /><i /><i />
          </span>
          <span>{muted ? 'Muted' : 'Sound'}</span>
        </button>
      </div>
    </div>
  );
}
