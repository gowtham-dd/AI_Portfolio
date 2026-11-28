'use client';
import { useEffect, useRef } from 'react';
import morphShapes from '@/data/morph_shapes.json';

/**
 * Light-theme, background-free 3D Neural Network Morph for the Work (/projects) page.
 * Everything is rendered as a unified 3D Neural Network (exact same colors & style as NeuralSphere):
 *   01 Vision : Exact 3D VR Glasses silhouette as a neural network (rotates slowly on scroll)
 *   02 Voice  : Morphs through swirling neural dots into live animated 3D Audio Waves
 *   03 Brain  : Morphs through swirling neural dots into the exact 3D Brain silhouette
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision' },
  { id: 'voice', num: '02', label: 'Voice' },
  { id: 'brain', num: '03', label: 'Brain' },
];

const N = morphShapes.vr.length; // 210 nodes
const RIBBONS = 5;
const SEGS = N / RIBBONS; // 42 nodes per wave ribbon

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function buildEdges(pts, maxD = 0.28) {
  const edges = [];
  const adj = pts.map(() => []);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i][0] - pts[j][0];
      const dy = pts[i][1] - pts[j][1];
      const dz = pts[i][2] - pts[j][2];
      if (dx * dx + dy * dy + dz * dz < maxD * maxD) {
        adj[i].push(edges.length);
        adj[j].push(edges.length);
        edges.push([i, j]);
      }
    }
  }
  return { edges, adj };
}

function buildWaveEdges() {
  const edges = [];
  const adj = Array.from({ length: N }, () => []);
  for (let r = 0; r < RIBBONS; r++) {
    for (let s = 0; s < SEGS; s++) {
      const idx = r * SEGS + s;
      if (s > 0) {
        const prev = idx - 1;
        adj[prev].push(edges.length);
        adj[idx].push(edges.length);
        edges.push([prev, idx]);
      }
      // Subtle cross-ribbon harmonic bridges every 6 nodes
      if (r > 0 && s % 6 === 0) {
        const up = (r - 1) * SEGS + s;
        adj[up].push(edges.length);
        adj[idx].push(edges.length);
        edges.push([up, idx]);
      }
    }
  }
  return { edges, adj };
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

    const vrPts = morphShapes.vr;
    const brainPts = morphShapes.brain;
    const seeds = Array.from({ length: N }, (_, i) => ((i * 2654435761) % 1000) / 1000);
    const hubs = Array.from({ length: N }, (_, i) => i % 13 === 0);

    const vrGraph = buildEdges(vrPts, 0.28);
    const waveGraph = buildWaveEdges();
    const brainGraph = buildEdges(brainPts, 0.30);

    // Signal pulses that hop along whichever graph is currently active
    const pulses = Array.from({ length: 14 }, (_, i) => ({
      e: i * 3,
      t: Math.random(),
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: 0.015 + Math.random() * 0.018,
      hops: 3 + Math.floor(Math.random() * 5),
    }));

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
      const scale = Math.min(w, h) * 0.43;

      // Weights for each neural state
      const wVR = clamp(1 - morph * 1.35, 0, 1);
      const wWave = clamp(1 - Math.abs(morph - 1) * 1.45, 0, 1);
      const wBrain = clamp((morph - 1.25) * 1.35, 0, 1);

      const inFirstHalf = morph <= 1;
      const tHalf = smoothstep(inFirstHalf ? morph : morph - 1);
      const burst = Math.sin(tHalf * Math.PI);

      // Slow 3D rotation as you scroll + pointer parallax + gentle idle life
      const rx = 0.14 + my * 0.22 + burst * 0.18;
      const ry = -0.24 + morph * 1.15 + mx * 0.34 + (reduce ? 0 : Math.sin(t * 0.45) * 0.12);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const fov = 3.2;

      // Soft core glow matching NeuralSphere
      const g = ctx.createRadialGradient(cxp, cyp, scale * 0.1, cxp, cyp, scale * 1.15);
      g.addColorStop(0, 'rgba(129,140,248,0.16)');
      g.addColorStop(0.6, 'rgba(168,85,247,0.05)');
      g.addColorStop(1, 'rgba(247,247,244,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cxp, cyp, scale * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Compute morphed 3D neural nodes
      const proj = new Array(N);
      for (let i = 0; i < N; i++) {
        const rIdx = Math.floor(i / SEGS);
        const sIdx = i % SEGS;
        const u = (sIdx / (SEGS - 1)) * 2 - 1;
        const env = Math.cos(u * Math.PI * 0.48);
        const phase = reduce ? 0 : t * (3.1 + rIdx * 0.22);
        const wx = u * 0.94;
        const wy = (Math.sin(u * 5.0 - phase + rIdx * 0.85) * 0.26 + Math.cos(u * 8.5 + phase * 0.7 - rIdx) * 0.08) * env;
        const wz = ((rIdx / (RIBBONS - 1)) - 0.5) * 0.72;

        const vp = vrPts[i];
        const bp = brainPts[i];

        let x, y, z;
        if (inFirstHalf) {
          x = lerp(vp[0], wx, tHalf);
          y = lerp(vp[1], wy, tHalf);
          z = lerp(vp[2], wz, tHalf);
        } else {
          x = lerp(wx, bp[0], tHalf);
          y = lerp(wy, bp[1], tHalf);
          z = lerp(wz, bp[2], tHalf);
        }

        // Dot dispersion swirl mid-transition (VR -> dots -> waves -> dots -> brain)
        const ang = seeds[i] * Math.PI * 2 + morph * 2.8;
        const swirl = burst * (0.18 + seeds[i] * 0.25);
        x += Math.cos(ang) * swirl;
        y += Math.sin(ang) * swirl * 0.65;
        z += Math.sin(ang + 1.3) * swirl;

        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        const s = fov / (fov + z2);
        proj[i] = { x: cxp + x1 * scale * s, y: cyp + y2 * scale * s, z: z2, s };
      }

      // Draw edges for active neural topology (same indigo palette as NeuralSphere)
      const drawEdges = (graph, weight) => {
        if (weight <= 0.03) return;
        ctx.lineWidth = 1;
        for (let k = 0; k < graph.edges.length; k++) {
          const [a, b] = graph.edges[k];
          const pa = proj[a], pb = proj[b];
          const depth = clamp(1 - ((pa.z + pb.z) / 2 + 1) / 2, 0, 1);
          const alpha = (0.04 + depth * 0.24) * weight;
          ctx.strokeStyle = `rgba(79,70,229,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
      };

      drawEdges(vrGraph, wVR);
      drawEdges(waveGraph, wWave);
      drawEdges(brainGraph, wBrain);

      // Draw neural nodes & violet hubs (same colors as NeuralSphere)
      for (let i = 0; i < N; i++) {
        const p = proj[i];
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        const front = clamp(1 - (p.z + 1) / 2, 0, 1);
        const r = (hubs[i] ? 2.7 : 1.55) * p.s + front * 0.55;
        ctx.fillStyle = hubs[i]
          ? `rgba(124,58,237,${(0.38 + front * 0.6).toFixed(3)})`
          : `rgba(30,27,75,${(0.18 + front * 0.58).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (hubs[i] && front > 0.48) {
          ctx.strokeStyle = `rgba(168,85,247,${((front - 0.48) * 0.62).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Draw traveling neural signal pulses along whichever graph is dominant
      const activeGraph = wVR >= wWave && wVR >= wBrain ? vrGraph : wWave >= wBrain ? waveGraph : brainGraph;
      const pulseVis = Math.max(wVR, wWave, wBrain);
      if (activeGraph.edges.length && pulseVis > 0.1) {
        for (let k = pulses.length - 1; k >= 0; k--) {
          const pu = pulses[k];
          pu.t += reduce ? 0 : pu.speed;
          const eIdx = pu.e % activeGraph.edges.length;
          const [a, b] = activeGraph.edges[eIdx];
          const from = pu.dir === 1 ? proj[a] : proj[b];
          const to = pu.dir === 1 ? proj[b] : proj[a];
          if (!from || !to) continue;

          const x = lerp(from.x, to.x, pu.t);
          const y = lerp(from.y, to.y, pu.t);
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

          const front = clamp(1 - ((from.z + to.z) / 2 + 1) / 2, 0, 1);
          const grad = ctx.createRadialGradient(x, y, 0, x, y, 7);
          grad.addColorStop(0, `rgba(99,102,241,${((0.4 + front * 0.6) * pulseVis).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(99,102,241,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255,255,255,${((0.5 + front * 0.5) * pulseVis).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, Math.PI * 2);
          ctx.fill();

          if (pu.t >= 1) {
            const endNode = pu.dir === 1 ? b : a;
            pu.hops--;
            const nextEdges = activeGraph.adj[endNode];
            if (pu.hops <= 0 || !nextEdges || !nextEdges.length) {
              pu.e = Math.floor(Math.random() * activeGraph.edges.length);
              pu.t = 0;
              pu.dir = Math.random() < 0.5 ? 1 : -1;
              pu.hops = 3 + Math.floor(Math.random() * 5);
            } else {
              const ne = nextEdges[Math.floor(Math.random() * nextEdges.length)];
              pu.e = ne;
              pu.dir = activeGraph.edges[ne][0] === endNode ? 1 : -1;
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
          aria-label={`3D neural network: ${MODULES[activeIdx].label}`}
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
