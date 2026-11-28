'use client';
import { useEffect, useRef } from 'react';

/**
 * Light-theme, background-free 3D Scroll Transformer for the Work (/projects) page.
 * Choreography on scroll (0 -> 1 -> 2):
 *   0.0 (Vision) : Crisp 3D VR Glasses (module_vr.png) that rotates slowly on scroll
 *   0.25 - 0.65  : VR Glasses dissolve into swirling 3D dots
 *   0.65 - 1.35  : Dots form LIVE animated 3D harmonic Audio Waves
 *   1.35 - 1.75  : Audio Waves dissolve back into swirling 3D dots
 *   1.75 - 2.0   : Dots assemble into a polished, live 3D Neural Network Brain (no image)
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision', src: '/static/assets/images/module_vr.png' },
  { id: 'voice', num: '02', label: 'Voice', src: null },
  { id: 'brain', num: '03', label: 'Brain', src: null },
];

const PARTICLE_COUNT = 1600;
const RIBBONS = 5;
const SEGS = PARTICLE_COUNT / RIBBONS; // 320
const BRAIN_NET_NODES = 190;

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

/**
 * Generate a polished anatomical dual-hemisphere 3D brain point cloud
 * + a structured neural network graph (nodes, edges, adjacency, pulses).
 */
function buildBrainModel(particleCount = PARTICLE_COUNT, netCount = BRAIN_NET_NODES) {
  const golden = Math.PI * (3 - Math.sqrt(5));

  const brainPoint = (i, total) => {
    const y0 = 1 - (i / (total - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y0 * y0));
    const t = golden * i;
    const cx = Math.cos(t) * rad;
    const cz = Math.sin(t) * rad;

    // Anatomical brain proportions:
    // - longitudinal fissure cleft between left & right hemispheres
    const fissure = 1 - 0.26 * Math.exp(-cx * cx * 14) * (y0 < 0.3 ? 1 : 0.35);
    // - slightly narrower frontal lobe (z > 0), fuller parietal, tucked lower base
    const lobeTaper = 1 - (cz > 0 ? cz * 0.12 : 0) + (y0 > 0.35 ? -0.14 : 0);
    const x = cx * 0.72 * lobeTaper;
    const y = y0 * 0.56 * fissure - 0.03;
    const z = cz * 0.88;
    return { x, y, z };
  };

  // Full 1,600 target points for the morphing dot cloud
  const cloud = [];
  for (let i = 0; i < particleCount; i++) {
    const { x, y, z } = brainPoint(i, particleCount);
    const isHub = i % 19 === 0;
    cloud.push({
      x,
      y,
      z,
      r: isHub ? 5 : 79,
      g: isHub ? 150 : 70,
      b: isHub ? 105 : 229,
      seed: ((i * 2654435761) % 1000) / 1000,
    });
  }

  // Polished 190-node neural network graph on the brain cortex & interior
  const netNodes = [];
  for (let i = 0; i < netCount; i++) {
    const shell = i < netCount * 0.78 ? 1.0 : 0.62; // outer cortex + inner deep nuclei
    const { x, y, z } = brainPoint(i, netCount);
    netNodes.push({
      x: x * shell,
      y: y * shell,
      z: z * shell,
      hub: i % 10 === 0,
    });
  }

  const edges = [];
  const adj = netNodes.map(() => []);
  const maxD = 0.32;
  for (let i = 0; i < netCount; i++) {
    for (let j = i + 1; j < netCount; j++) {
      const dx = netNodes[i].x - netNodes[j].x;
      const dy = netNodes[i].y - netNodes[j].y;
      const dz = netNodes[i].z - netNodes[j].z;
      if (dx * dx + dy * dy + dz * dz < maxD * maxD) {
        adj[i].push(edges.length);
        adj[j].push(edges.length);
        edges.push([i, j]);
      }
    }
  }

  return { cloud, netNodes, edges, adj };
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
    let vrCloud = null;
    const img0 = new Image();
    img0.crossOrigin = 'anonymous';
    img0.onload = () => {
      vrImg = img0;
      vrCloud = sampleImageParticles(img0, PARTICLE_COUNT);
    };
    img0.src = MODULES[0].src;

    const brain = buildBrainModel(PARTICLE_COUNT, BRAIN_NET_NODES);
    const pulses = [];
    const spawnPulse = () => {
      if (!brain.edges.length) return;
      const e = Math.floor(Math.random() * brain.edges.length);
      pulses.push({
        e,
        t: 0,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 0.016 + Math.random() * 0.02,
        hops: 3 + Math.floor(Math.random() * 5),
      });
    };
    for (let i = 0; i < 16; i++) spawnPulse();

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
        const vrSpin = smoothstep(morph / 0.5) * 0.55;
        const scaleX = Math.max(0.25, Math.cos(vrSpin));
        ctx.save();
        ctx.globalAlpha = vrFade;
        ctx.translate(cxp + mx * 10, cyp + my * 8);
        ctx.rotate(-vrSpin * 0.14);
        ctx.scale(scaleX, 1 - vrSpin * 0.08);
        ctx.drawImage(vrImg, -imgSize * 0.5, -imgSize * 0.5, imgSize, imgSize);
        ctx.restore();
      }

      // ── 2. DOTS <-> LIVE AUDIO WAVES <-> DOTS <-> BRAIN CLOUD ──
      const wavePhase = clamp(1 - Math.abs(morph - 1) / 0.65, 0, 1);
      const waveLock = smoothstep(wavePhase);
      const brainLock = smoothstep((morph - 1.48) / 0.42);

      const visEnter = smoothstep((morph - 0.08) / 0.28);
      const visExit = 1 - brainLock * 0.85; // fade dense morph cloud down as polished neural net locks in
      const sysAlpha = visEnter * visExit;

      const inFirstHalf = morph <= 1;
      const tHalf = inFirstHalf
        ? smoothstep((morph - 0.12) / 0.78)
        : smoothstep((morph - 1.1) / 0.78);

      const burst = inFirstHalf
        ? Math.sin(clamp((morph - 0.12) / 0.78, 0, 1) * Math.PI)
        : Math.sin(clamp((morph - 1.1) / 0.78, 0, 1) * Math.PI);

      // Shared 3D orientation (gentle continuous orbit when Brain is active)
      const brainSpin = reduce ? 0 : t * 0.24 * brainLock;
      const rotY = mx * 0.26 + burst * 0.55 * (inFirstHalf ? 1 : -1) + brainSpin - 0.32 * brainLock;
      const rotX = -my * 0.18 + burst * 0.18 + 0.14 * brainLock;
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const fov = 3.2;

      if (sysAlpha > 0.01) {
        const ribbonPts = waveLock > 0.05 ? Array.from({ length: RIBBONS }, () => []) : null;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const rIdx = Math.floor(i / SEGS);
          const sIdx = i % SEGS;
          const u = (sIdx / (SEGS - 1)) * 2 - 1;
          const zWave = ((rIdx / (RIBBONS - 1)) - 0.5) * 0.75;

          const env = Math.cos(u * Math.PI * 0.48);
          const phase = reduce ? 0 : t * (3.2 + rIdx * 0.25);
          const yWave =
            (Math.sin(u * 5.2 - phase + rIdx * 0.85) * 0.26 +
              Math.cos(u * 9.0 + phase * 0.7 - rIdx) * 0.09) *
            env;
          const xWave = u * 0.92;

          const vrP = vrCloud ? vrCloud[i] : { x: xWave, y: 0, z: 0, r: 79, g: 70, b: 229, seed: i / PARTICLE_COUNT };
          const brP = brain.cloud[i];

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

          const seed = vrP.seed ?? (i / PARTICLE_COUNT);
          const ang = seed * Math.PI * 2 + (inFirstHalf ? tHalf : tHalf + 1) * 3.0;
          const swirl = burst * (0.2 + seed * 0.28);
          x += Math.cos(ang) * swirl;
          y += Math.sin(ang) * swirl * 0.65;
          z += Math.sin(ang + 1.4) * swirl;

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

          const dotAlpha = sysAlpha * (0.35 + burst * 0.65);
          if (waveLock < 0.75 || sIdx % 3 === 0) {
            const rad = (1.15 + burst * 0.95) * s;
            ctx.fillStyle = `rgba(${Math.round(cr)}, ${Math.round(cg)}, ${Math.round(cb)}, ${dotAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Animated audio wave ribbons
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
            for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].px, pts[j].py);
            ctx.stroke();
          }
        }
      }

      // ── 3. POLISHED 3D NEURAL NETWORK BRAIN (1.45 -> 2.0) ──
      if (brainLock > 0.02) {
        const bAlpha = brainLock;

        // Soft ambient core aura behind brain
        const bg = ctx.createRadialGradient(cxp, cyp, scale * 0.06, cxp, cyp, scale * 0.95);
        bg.addColorStop(0, `rgba(129, 140, 248, ${(0.16 * bAlpha).toFixed(3)})`);
        bg.addColorStop(0.55, `rgba(16, 185, 129, ${(0.06 * bAlpha).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(247, 247, 244, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cxp, cyp, scale * 0.95, 0, Math.PI * 2);
        ctx.fill();

        const pNodes = brain.netNodes.map((n) => {
          const x1 = n.x * cy - n.z * sy;
          const z1 = n.x * sy + n.z * cy;
          const y2 = n.y * cx - z1 * sx;
          const z2 = n.y * sx + z1 * cx;
          const s = fov / (fov + z2);
          return { x: cxp + x1 * scale * s, y: cyp + y2 * scale * s, z: z2, s, hub: n.hub };
        });

        // Synaptic edges
        ctx.lineWidth = 1;
        for (let k = 0; k < brain.edges.length; k++) {
          const [a, b] = brain.edges[k];
          const pa = pNodes[a], pb = pNodes[b];
          const depth = clamp(1 - ((pa.z + pb.z) / 2 + 1) / 2, 0, 1);
          const alpha = (0.06 + depth * 0.28) * bAlpha;
          ctx.strokeStyle = `rgba(79, 70, 229, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }

        // Cortical & hub neurons
        for (let i = 0; i < pNodes.length; i++) {
          const p = pNodes[i];
          const front = clamp(1 - (p.z + 1) / 2, 0, 1);
          const rad = (p.hub ? 2.9 : 1.55) * p.s + front * 0.5;
          ctx.fillStyle = p.hub
            ? `rgba(124, 58, 237, ${((0.4 + front * 0.55) * bAlpha).toFixed(3)})`
            : `rgba(30, 27, 75, ${((0.18 + front * 0.58) * bAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();

          if (p.hub && front > 0.45) {
            ctx.strokeStyle = `rgba(168, 85, 247, ${((front - 0.45) * 0.65 * bAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad + 4, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Live synaptic signal pulses racing between neurons
        for (let k = pulses.length - 1; k >= 0; k--) {
          const pu = pulses[k];
          pu.t += reduce ? 0 : pu.speed;
          const edge = brain.edges[pu.e];
          if (!edge) continue;
          const [a, b] = edge;
          const from = pu.dir === 1 ? pNodes[a] : pNodes[b];
          const to = pu.dir === 1 ? pNodes[b] : pNodes[a];
          const x = lerp(from.x, to.x, pu.t);
          const y = lerp(from.y, to.y, pu.t);
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

          const front = clamp(1 - ((from.z + to.z) / 2 + 1) / 2, 0, 1);
          const grad = ctx.createRadialGradient(x, y, 0, x, y, 7.5);
          grad.addColorStop(0, `rgba(16, 185, 129, ${((0.45 + front * 0.5) * bAlpha).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, 7.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 255, 255, ${((0.55 + front * 0.45) * bAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();

          if (pu.t >= 1) {
            const endNode = pu.dir === 1 ? b : a;
            pu.hops--;
            const nextEdges = brain.adj[endNode];
            if (pu.hops <= 0 || !nextEdges.length) {
              pulses.splice(k, 1);
              spawnPulse();
            } else {
              const ne = nextEdges[Math.floor(Math.random() * nextEdges.length)];
              pu.e = ne;
              pu.dir = brain.edges[ne][0] === endNode ? 1 : -1;
              pu.t = 0;
            }
          }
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
