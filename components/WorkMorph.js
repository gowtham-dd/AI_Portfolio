'use client';
import { useEffect, useRef } from 'react';

/**
 * Light-theme, background-free 3D Scroll Transformer for the Work (/projects) page.
 * Choreography on scroll (0 -> 1 -> 2):
 *   0.0 (Vision) : Crisp 3D VR Glasses (module_vr.png) that rotates slowly on scroll
 *   0.25 - 0.65  : VR Glasses dissolve into swirling 3D dots
 *   0.65 - 1.35  : Dots form LIVE animated 3D harmonic Audio Waves (continuous GIF-like motion)
 *   1.35 - 1.75  : Audio Waves dissolve back into swirling 3D dots
 *   1.75 - 2.0   : Dots assemble into crisp 3D Neural Brain (module_brain.png)
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision', src: '/static/assets/images/module_vr.png' },
  { id: 'voice', num: '02', label: 'Voice', src: null },
  { id: 'brain', num: '03', label: 'Brain', src: '/static/assets/images/module_brain.png' },
];

const PARTICLE_COUNT = 1600;
const RIBBONS = 5;
const SEGS = PARTICLE_COUNT / RIBBONS; // 320 points per ribbon for ultra-smooth waves

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function sampleImageParticles(img, count = PARTICLE_COUNT) {
  const size = 140;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d', { willReadFrequently: true });
  octx.drawImage(img, 0, 0, size, size);
  const { data } = octx.getImageData(0, 0, size, size);

  const candidates = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      if (data[idx + 3] < 45) continue;
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const nz = Math.max(-0.35, (1 - dist) * 0.42) * (Math.sin(nx * 3.1) * 0.35 + 0.65);
      candidates.push({
        x: nx,
        y: ny,
        z: nz,
        r: data[idx],
        g: data[idx + 1],
        b: data[idx + 2],
      });
    }
  }

  if (!candidates.length) {
    return Array.from({ length: count }, (_, i) => ({
      x: Math.cos(i) * 0.4,
      y: Math.sin(i) * 0.4,
      z: 0,
      r: 79,
      g: 70,
      b: 229,
      seed: i / count,
    }));
  }

  const pts = [];
  const step = candidates.length / count;
  for (let i = 0; i < count; i++) {
    const c = candidates[Math.min(candidates.length - 1, Math.floor(i * step))];
    pts.push({
      ...c,
      seed: ((i * 2654435761) % 1000) / 1000,
    });
  }
  return pts;
}

export default function WorkMorph({
  activeModule = 'vision',
  scrollProgress = 0,
  muted = false,
  onToggleMute,
  onSelectModule,
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ activeModule, scrollProgress });
  stateRef.current = { activeModule, scrollProgress };

  const activeIdx = Math.max(0, MODULES.findIndex((m) => m.id === activeModule));
  const activeNum = MODULES[activeIdx].num;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, w * dpr);
      canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let vrImg = null;
    let brainImg = null;
    let vrCloud = null;
    let brainCloud = null;

    const img0 = new Image();
    img0.crossOrigin = 'anonymous';
    img0.onload = () => {
      vrImg = img0;
      vrCloud = sampleImageParticles(img0, PARTICLE_COUNT);
    };
    img0.src = MODULES[0].src;

    const img2 = new Image();
    img2.crossOrigin = 'anonymous';
    img2.onload = () => {
      brainImg = img2;
      brainCloud = sampleImageParticles(img2, PARTICLE_COUNT);
    };
    img2.src = MODULES[2].src;

    let targetMX = 0, targetMY = 0, mx = 0, my = 0;
    let morph = 0;

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMX = clamp((e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth * 0.5), -1, 1);
      targetMY = clamp((e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight * 0.5), -1, 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (w <= 0 || h <= 0) return;

      const t = now * 0.001;
      const { scrollProgress: sp } = stateRef.current;
      const targetMorph = clamp(sp * 2, 0, 2);
      morph += (targetMorph - morph) * 0.085;

      mx += (targetMX - mx) * 0.06;
      my += (targetMY - my) * 0.06;

      ctx.clearRect(0, 0, w, h);

      const cxp = w * 0.5;
      const cyp = h * 0.5;
      const scale = Math.min(w, h) * 0.45;
      const imgSize = Math.min(w, h) * 0.92;

      // ── 1. VR GLASSES IMAGE (0.0 -> 0.45): rotates slowly then fades into dots ──
      const vrFade = 1 - smoothstep((morph - 0.16) / 0.34);
      if (vrImg && vrFade > 0.01) {
        const vrSpin = smoothstep(morph / 0.5) * 0.55; // slow 3D turn as scroll begins
        const scaleX = Math.max(0.25, Math.cos(vrSpin));
        ctx.save();
        ctx.globalAlpha = vrFade;
        ctx.translate(cxp + mx * 10, cyp + my * 8);
        ctx.rotate(-vrSpin * 0.14);
        ctx.scale(scaleX, 1 - vrSpin * 0.08);
        ctx.drawImage(vrImg, -imgSize * 0.5, -imgSize * 0.5, imgSize, imgSize);
        ctx.restore();
      }

      // ── 2. BRAIN IMAGE (1.55 -> 2.0): emerges smoothly from dots ──
      const brainFade = smoothstep((morph - 1.52) / 0.36);
      if (brainImg && brainFade > 0.01) {
        const bScale = 0.9 + brainFade * 0.1;
        ctx.save();
        ctx.globalAlpha = brainFade;
        ctx.translate(cxp + mx * 10, cyp + my * 8);
        ctx.scale(bScale, bScale);
        ctx.drawImage(brainImg, -imgSize * 0.5, -imgSize * 0.5, imgSize, imgSize);
        ctx.restore();
      }

      // ── 3. DOTS <-> LIVE ANIMATED AUDIO WAVES <-> DOTS ──
      // Wave coherence peaks around morph = 1.0 (Voice), drops to 0 in dot clouds (0.45 & 1.55)
      const wavePhase = clamp(1 - Math.abs(morph - 1) / 0.65, 0, 1);
      const waveLock = smoothstep(wavePhase); // 1.0 when settled on Voice audio waves

      // Overall visibility of the particle/wave system
      const visEnter = smoothstep((morph - 0.08) / 0.28);
      const visExit = 1 - smoothstep((morph - 1.64) / 0.32);
      const sysAlpha = visEnter * visExit;
      if (sysAlpha <= 0.01) return;

      // Determine source cloud (VR -> Wave -> Brain)
      const inFirstHalf = morph <= 1;
      const tHalf = inFirstHalf
        ? smoothstep((morph - 0.12) / 0.78) // 0 (VR) -> 1 (Wave)
        : smoothstep((morph - 1.1) / 0.78); // 0 (Wave) -> 1 (Brain)

      // Mid-transition dot dispersion burst peaks at 0.45 and 1.55
      const burst = inFirstHalf
        ? Math.sin(clamp((morph - 0.12) / 0.78, 0, 1) * Math.PI)
        : Math.sin(clamp((morph - 1.1) / 0.78, 0, 1) * Math.PI);

      const rotY = mx * 0.22 + burst * 0.55 * (inFirstHalf ? 1 : -1);
      const rotX = -my * 0.16 + burst * 0.18;
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const fov = 3.2;

      // Project & store ribbon points so we can draw fluid glowing wave lines when in Voice mode
      const ribbonPts = waveLock > 0.05 ? Array.from({ length: RIBBONS }, () => []) : null;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const rIdx = Math.floor(i / SEGS);
        const sIdx = i % SEGS;
        const u = (sIdx / (SEGS - 1)) * 2 - 1;
        const zWave = ((rIdx / (RIBBONS - 1)) - 0.5) * 0.75;

        // Live animated multi-harmonic audio wave (like a smooth looping GIF)
        const env = Math.cos(u * Math.PI * 0.48);
        const phase = reduce ? 0 : t * (3.2 + rIdx * 0.25);
        const yWave =
          (Math.sin(u * 5.2 - phase + rIdx * 0.85) * 0.26 +
            Math.cos(u * 9.0 + phase * 0.7 - rIdx) * 0.09) *
          env;
        const xWave = u * 0.92;

        // Fallback cloud coordinates if image hasn't finished decoding yet
        const vrP = vrCloud ? vrCloud[i] : { x: xWave, y: 0, z: 0, r: 79, g: 70, b: 229, seed: i / PARTICLE_COUNT };
        const brP = brainCloud ? brainCloud[i] : { x: xWave, y: 0, z: 0, r: 5, g: 150, b: 105, seed: i / PARTICLE_COUNT };

        let x, y, z, cr, cg, cb;
        if (inFirstHalf) {
          x = lerp(vrP.x, xWave, tHalf);
          y = lerp(vrP.y, yWave, tHalf);
          z = lerp(vrP.z, zWave, tHalf);
          cr = lerp(vrP.r, rIdx === 2 ? 5 : 79, tHalf);
          cg = lerp(vrP.g, rIdx === 2 ? 150 : 70, tHalf);
          cb = lerp(vrP.b, rIdx === 2 ? 105 : 229, tHalf);
        } else {
          x = lerp(xWave, brP.x, tHalf);
          y = lerp(yWave, brP.y, tHalf);
          z = lerp(zWave, brP.z, tHalf);
          cr = lerp(rIdx === 2 ? 5 : 79, brP.r, tHalf);
          cg = lerp(rIdx === 2 ? 150 : 70, brP.g, tHalf);
          cb = lerp(rIdx === 2 ? 105 : 229, brP.b, tHalf);
        }

        // Organic 3D dot dispersion swirl between shapes
        const seed = vrP.seed ?? (i / PARTICLE_COUNT);
        const ang = seed * Math.PI * 2 + (inFirstHalf ? tHalf : tHalf + 1) * 3.0;
        const swirl = burst * (0.2 + seed * 0.28);
        x += Math.cos(ang) * swirl;
        y += Math.sin(ang) * swirl * 0.65;
        z += Math.sin(ang + 1.4) * swirl;

        // 3D rotate
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;

        const s = fov / (fov + z2);
        const px = cxp + x1 * scale * s;
        const py = cyp + y2 * scale * s;
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;

        if (ribbonPts && sIdx % 4 === 0) {
          ribbonPts[rIdx].push({ px, py });
        }

        // Draw dot (subtle during full wave lock, crisp & vivid during dot transitions)
        const dotAlpha = sysAlpha * (0.35 + burst * 0.65);
        // Thin out dense wave dots when ribbon lines are drawn so it looks ultra-clean
        if (waveLock < 0.75 || sIdx % 3 === 0) {
          const rad = (1.15 + burst * 0.95) * s;
          ctx.fillStyle = `rgba(${Math.round(cr)}, ${Math.round(cg)}, ${Math.round(cb)}, ${dotAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw fluid animated audio wave ribbons when in Voice range
      if (ribbonPts && waveLock > 0.05) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let r = 0; r < RIBBONS; r++) {
          const pts = ribbonPts[r];
          if (pts.length < 2) continue;
          const isCenter = r === 2;
          const alpha = sysAlpha * waveLock * (isCenter ? 0.85 : 0.42);
          ctx.strokeStyle = isCenter
            ? `rgba(5, 150, 105, ${alpha.toFixed(3)})`
            : `rgba(79, 70, 229, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isCenter ? 2.4 : 1.35;
          ctx.beginPath();
          ctx.moveTo(pts[0].px, pts[0].py);
          for (let j = 1; j < pts.length; j++) {
            ctx.lineTo(pts[j].px, pts[j].py);
          }
          ctx.stroke();
        }
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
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
          aria-label={`3D transforming visual: ${MODULES[activeIdx].label}`}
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
