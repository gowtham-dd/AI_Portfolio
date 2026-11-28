'use client';
import { useEffect, useRef } from 'react';

/**
 * Light-theme, background-free 3D Image-to-Image Particle Transformer.
 * Loads the 3 real 3D studio renders (VR Glasses -> Audio Waves -> Neural Brain),
 * samples ~2,000 colored 3D points from each image, and continuously rotates +
 * transforms the particles from one image into the next as the user scrolls.
 * When settled on a section, blends into the crisp full-res 3D image.
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision', src: '/static/assets/images/module_vr.jpg' },
  { id: 'voice', num: '02', label: 'Voice', src: '/static/assets/images/module_voice.jpg' },
  { id: 'brain', num: '03', label: 'Brain', src: '/static/assets/images/module_brain.jpg' },
];

const PARTICLE_COUNT = 1800;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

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
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Skip near-white background pixels (#f7f7f4)
      if (r > 232 && g > 232 && b > 228) continue;
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      // Subtle spherical depth estimation for 3D rotation
      const dist = Math.hypot(nx, ny);
      const nz = Math.max(-0.4, (1 - dist) * 0.45) * (Math.sin(nx * 3.1) * 0.35 + 0.65);
      candidates.push({ x: nx, y: ny, z: nz, r, g, b });
    }
  }

  // Fallback if image had very few non-white pixels
  if (!candidates.length) {
    return Array.from({ length: count }, (_, i) => ({
      x: Math.cos(i) * 0.4,
      y: Math.sin(i) * 0.4,
      z: 0,
      r: 79,
      g: 70,
      b: 229,
    }));
  }

  // Deterministic stride sampling sorted spatially so morph paths stay coherent
  const pts = [];
  const step = candidates.length / count;
  for (let i = 0; i < count; i++) {
    const c = candidates[Math.min(candidates.length - 1, Math.floor(i * step))];
    pts.push({
      ...c,
      // Per-particle swirl phase for organic 3D vortex transformation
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

    // Load all 3 images and extract 3D particle clouds
    const loadedImgs = [null, null, null];
    const clouds = [null, null, null];

    MODULES.forEach((m, idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedImgs[idx] = img;
        clouds[idx] = sampleImageParticles(img, PARTICLE_COUNT);
      };
      img.src = m.src;
    });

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
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (w <= 0 || h <= 0) return;

      const { scrollProgress: sp } = stateRef.current;
      const targetMorph = clamp(sp * 2, 0, 2);
      morph += (targetMorph - morph) * 0.1;

      mx += (targetMX - mx) * 0.06;
      my += (targetMY - my) * 0.06;

      ctx.clearRect(0, 0, w, h);

      const cxp = w * 0.5;
      const cyp = h * 0.5;
      const scale = Math.min(w, h) * 0.45;

      // Determine segment: 0->1 (VR to Voice) or 1->2 (Voice to Brain)
      const seg = morph < 1 ? 0 : 1;
      const rawT = morph < 1 ? morph : morph - 1;
      const k = smoothstep(clamp(rawT, 0, 1));

      // How much we are mid-transformation (0 at rest, 1 at midpoint 0.5)
      const midBurst = Math.sin(k * Math.PI);
      const crispAlpha = Math.pow(1 - midBurst, 2.2);

      // Draw crisp full-res image when settled (blended into #f7f7f4 via multiply)
      const nearestIdx = Math.round(morph);
      const activeImg = loadedImgs[nearestIdx];
      if (activeImg && crispAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = crispAlpha;
        ctx.globalCompositeOperation = 'multiply';
        const imgSize = Math.min(w, h) * 0.9;
        const px = cxp - imgSize * 0.5 + mx * 10;
        const py = cyp - imgSize * 0.5 + my * 8;
        ctx.drawImage(activeImg, px, py, imgSize, imgSize);
        ctx.restore();
      }

      // Draw 3D transforming particle field during scroll transitions
      const cloudA = clouds[seg];
      const cloudB = clouds[seg + 1];
      if (!cloudA || !cloudB) return;

      // Particle visibility: faint subtle shimmer at rest, full vibrant 3D swarm during morph
      const swarmAlpha = reduce ? 0 : clamp(0.12 + midBurst * 0.95, 0, 1);
      if (swarmAlpha <= 0.02) return;

      // 3D rotation angle peaks during transformation + pointer parallax
      const rotY = mx * 0.25 + (k * Math.PI * 0.55) * (seg === 0 ? 1 : -1) * midBurst;
      const rotX = -my * 0.18 + midBurst * 0.22;
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const fov = 3.2;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const a = cloudA[i];
        const b = cloudB[i];

        // Vortex arc displacement in 3D space mid-transition
        const ang = a.seed * Math.PI * 2 + k * 2.6;
        const swirl = midBurst * (0.24 + a.seed * 0.28);
        let x = lerp(a.x, b.x, k) + Math.cos(ang) * swirl;
        let y = lerp(a.y, b.y, k) + Math.sin(ang) * swirl * 0.6;
        let z = lerp(a.z, b.z, k) + Math.sin(ang + 1.2) * swirl;

        // 3D rotate
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;

        const s = fov / (fov + z2);
        const px = cxp + x1 * scale * s;
        const py = cyp + y2 * scale * s;
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;

        const r = Math.round(lerp(a.r, b.r, k));
        const g = Math.round(lerp(a.g, b.g, k));
        const bCol = Math.round(lerp(a.b, b.b, k));
        const rad = (1.35 + midBurst * 1.1) * s;

        ctx.fillStyle = `rgba(${r}, ${g}, ${bCol}, ${swarmAlpha.toFixed(3)})`;
        ctx.fillRect(px - rad * 0.5, py - rad * 0.5, rad, rad);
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
      {/* Background-free drifting chapter numeral */}
      <span
        className="wm-ghost"
        aria-hidden="true"
        style={{ transform: `translate3d(0, ${(scrollProgress * -36).toFixed(1)}px, 0)` }}
      >
        {activeNum}
      </span>

      {/* Background-free 3D Image-to-Image Particle Morph Stage */}
      <div className="wm-stage">
        <canvas
          ref={canvasRef}
          className="wm-canvas"
          aria-label={`3D transforming visual: ${MODULES[activeIdx].label}`}
          role="img"
        />
      </div>

      {/* Minimal switcher + sound toggle */}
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
