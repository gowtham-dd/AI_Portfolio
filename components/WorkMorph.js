'use client';
import { useEffect, useRef } from 'react';

/**
 * Light-theme, background-free 3D Neural Network Morph for the Work (/projects) page.
 * All three stages share the exact NeuralSphere palette (#1e1b4b, #7c3aed, #4f46e5, #6366f1):
 *   01 Vision : Crisp 3D VR Glasses neural topology (rotates slowly on scroll)
 *   02 Voice  : Morphs through swirling neural dots into live animated 3D Audio Waves
 *   03 Brain  : Morphs through swirling neural dots into a crisp dual-hemisphere 3D Brain
 */

const MODULES = [
  { id: 'vision', num: '01', label: 'Vision' },
  { id: 'voice', num: '02', label: 'Voice' },
  { id: 'brain', num: '03', label: 'Brain' },
];

const N = 210;
const RIBBONS = 5;
const SEGS = N / RIBBONS; // 42 nodes per wave ribbon

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function makeGraph() {
  const edges = [];
  const adj = Array.from({ length: N }, () => []);
  const link = (a, b) => {
    if (a === b || a < 0 || b < 0 || a >= N || b >= N) return;
    adj[a].push(edges.length);
    adj[b].push(edges.length);
    edges.push([a, b]);
  };
  return { edges, adj, link };
}

/** 1. Crisp 3D VR Glasses Neural Topology (exact 210 nodes) */
function buildVR() {
  const pts = [];
  const g = makeGraph();

  const visorPt = (u, v, zOff = 0) => {
    const x = u * 0.84;
    const bridge = v > 0 ? Math.exp(-u * u * 16) * 0.14 : 0;
    const y = v * 0.30 - bridge;
    const z = 0.34 - u * u * 0.32 + zOff;
    return [x, y, z];
  };

  // Outer visor perimeter (56 nodes: 0..55)
  const oStart = pts.length;
  const oCount = 56;
  for (let i = 0; i < oCount; i++) {
    const a = (i / oCount) * Math.PI * 2;
    const cu = Math.cos(a), su = Math.sin(a);
    const u = Math.sign(cu) * Math.pow(Math.abs(cu), 0.55);
    const v = Math.sign(su) * Math.pow(Math.abs(su), 0.65);
    pts.push(visorPt(u, v, 0));
    g.link(oStart + i, oStart + ((i + 1) % oCount));
  }

  // Inner visor rim (40 nodes: 56..95)
  const iStart = pts.length;
  const iCount = 40;
  for (let i = 0; i < iCount; i++) {
    const a = (i / iCount) * Math.PI * 2;
    const cu = Math.cos(a), su = Math.sin(a);
    const u = Math.sign(cu) * Math.pow(Math.abs(cu), 0.55) * 0.84;
    const v = Math.sign(su) * Math.pow(Math.abs(su), 0.65) * 0.72;
    pts.push(visorPt(u, v, 0.05));
    g.link(iStart + i, iStart + ((i + 1) % iCount));
    if (i % 4 === 0) {
      const oMatch = Math.round((i / iCount) * oCount) % oCount;
      g.link(iStart + i, oStart + oMatch);
    }
  }

  // Twin optical lenses (2 x 20 = 40 nodes: 96..135)
  [-0.36, 0.36].forEach((lx) => {
    const lStart = pts.length;
    const lCount = 20;
    for (let i = 0; i < lCount; i++) {
      const a = (i / lCount) * Math.PI * 2;
      const x = lx + Math.cos(a) * 0.20;
      const y = -0.02 + Math.sin(a) * 0.15;
      const z = 0.34 - x * x * 0.32 + 0.09;
      pts.push([x, y, z]);
      g.link(lStart + i, lStart + ((i + 1) % lCount));
    }
    // Connect lens top/bottom/sides to inner rim
    g.link(lStart + 5, iStart + (lx < 0 ? 13 : 7));
    g.link(lStart + 15, iStart + (lx < 0 ? 27 : 33));
  });

  // Brow bar & nose bridge neural nodes (14 nodes: 136..149)
  const bStart = pts.length;
  for (let i = 0; i < 14; i++) {
    const u = ((i / 13) * 2 - 1) * 0.72;
    pts.push(visorPt(u, -0.35, 0.06));
    if (i > 0) g.link(bStart + i - 1, bStart + i);
  }
  g.link(bStart, iStart + 22);
  g.link(bStart + 13, iStart + 38);

  // Left & Right Temple Arms (2 x 30 = 60 nodes: 150..209)
  [-1, 1].forEach((side) => {
    const armStart = pts.length;
    for (let rail = 0; rail < 2; rail++) {
      const yOff = rail === 0 ? -0.14 : 0.08;
      for (let k = 0; k < 15; k++) {
        const t = k / 14;
        const x = side * (0.84 + Math.sin(t * Math.PI * 0.5) * 0.06 - t * 0.10);
        const y = yOff + (t > 0.7 ? (t - 0.7) * 0.35 : 0);
        const z = 0.02 - t * 0.94;
        pts.push([x, y, z]);
        if (k > 0) g.link(armStart + rail * 15 + k - 1, armStart + rail * 15 + k);
        if (rail === 1 && k % 3 === 0) g.link(armStart + k, armStart + 15 + k);
      }
    }
    // Connect front of temple arm to outer visor edge
    g.link(armStart, oStart + (side < 0 ? 28 : 0));
    g.link(armStart + 15, oStart + (side < 0 ? 26 : 2));
  });

  return { pts, graph: g };
}

/** 2. Crisp Dual-Hemisphere 3D Brain Neural Topology (exact 210 nodes) */
function buildBrain() {
  const pts = [];
  const g = makeGraph();

  // Helper: map lobe parameter to 3D hemisphere coordinate
  // side: -1 (left) | +1 (right)
  const lobePt = (side, theta, radial = 1.0, yShift = 0) => {
    // Bean/brain profile in YZ plane: elongated Z (front +z, back -z), rounded top (-y), tucked base (+y)
    const cz = Math.cos(theta);
    const sy = Math.sin(theta);
    const z = cz * 0.86 * radial;
    const tuck = sy > 0 ? Math.exp(-cz * cz * 3.5) * 0.16 : 0;
    const y = (sy * 0.56 - tuck) * radial + yShift - 0.04;
    // Lateral bulge away from central fissure
    const xBase = 0.11 + (1 - sy * sy * 0.35) * 0.54 * Math.sqrt(Math.max(0.08, 1 - cz * cz * 0.55));
    const x = side * xBase * radial;
    return [x, y, z];
  };

  // A) Left & Right Outer Hemisphere Loops (2 x 36 = 72 nodes: 0..71)
  const hemiStarts = [];
  [-1, 1].forEach((side) => {
    const start = pts.length;
    hemiStarts.push(start);
    const count = 36;
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      pts.push(lobePt(side, th, 1.0));
      g.link(start + i, start + ((i + 1) % count));
    }
  });

  // B) Inner Cortical Fold Ribbons / Gyri (2 sides x 3 ribbons x 18 nodes = 108 nodes: 72..179)
  [-1, 1].forEach((side, sIdx) => {
    const outerStart = hemiStarts[sIdx];
    [
      { r: 0.78, yOff: -0.06, phase: 0.4 },
      { r: 0.56, yOff: -0.02, phase: 1.7 },
      { r: 0.36, yOff: 0.04, phase: 3.1 },
    ].forEach((fold) => {
      const fStart = pts.length;
      const fCount = 18;
      for (let i = 0; i < fCount; i++) {
        const th = (i / fCount) * Math.PI * 1.85 - Math.PI * 0.92;
        const wiggle = Math.sin(i * 1.3 + fold.phase) * 0.055;
        const p = lobePt(side, th, fold.r + wiggle, fold.yOff);
        // Keep central fissure cleanly separated
        p[0] = side * Math.max(0.11, Math.abs(p[0]) * (fold.r * 0.95 + 0.12));
        pts.push(p);
        if (i > 0) g.link(fStart + i - 1, fStart + i);
        if (i % 3 === 0) {
          const oIdx = Math.round(((th + Math.PI) / (Math.PI * 2)) * 36) % 36;
          g.link(fStart + i, outerStart + oIdx);
        }
      }
    });
  });

  // C) Corpus Callosum Bridge + Cerebellum / Stem Base (30 nodes: 180..209)
  // Bridges left and right hemispheres cleanly along the center core
  const cStart = pts.length;
  for (let i = 0; i < 16; i++) {
    const u = (i / 15) * 2 - 1;
    const z = u * 0.52;
    const y = -0.06 + u * u * 0.14;
    const x = (i % 2 === 0 ? -1 : 1) * 0.11;
    pts.push([x, y, z]);
    if (i > 0) g.link(cStart + i - 1, cStart + i);
    if (i % 3 === 0) {
      g.link(cStart + i, (i % 2 === 0 ? hemiStarts[0] : hemiStarts[1]) + (i % 36));
    }
  }
  // Cerebellum tuck at lower back
  const cbStart = pts.length;
  for (let i = 0; i < 14; i++) {
    const u = (i / 13) * 2 - 1;
    const x = u * 0.44;
    const y = 0.34 + Math.cos(u * 1.4) * 0.11;
    const z = -0.36 - (1 - u * u) * 0.22;
    pts.push([x, y, z]);
    if (i > 0) g.link(cbStart + i - 1, cbStart + i);
  }
  g.link(cbStart, hemiStarts[0] + 14);
  g.link(cbStart + 13, hemiStarts[1] + 14);

  return { pts, graph: g };
}

/** 3. 3D Harmonic Audio Waves Neural Topology (exact 210 nodes) */
function buildWaveGraph() {
  const g = makeGraph();
  for (let r = 0; r < RIBBONS; r++) {
    for (let s = 0; s < SEGS; s++) {
      const idx = r * SEGS + s;
      if (s > 0) g.link(idx - 1, idx);
      if (r > 0 && s % 6 === 0) g.link((r - 1) * SEGS + s, idx);
    }
  }
  return g;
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

    const { pts: vrPts, graph: vrGraph } = buildVR();
    const { pts: brainPts, graph: brainGraph } = buildBrain();
    const waveGraph = buildWaveGraph();

    const seeds = Array.from({ length: N }, (_, i) => ((i * 2654435761) % 1000) / 1000);
    const hubs = Array.from({ length: N }, (_, i) => i % 12 === 0);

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

      const wVR = clamp(1 - morph * 1.4, 0, 1);
      const wWave = clamp(1 - Math.abs(morph - 1) * 1.45, 0, 1);
      const wBrain = clamp((morph - 1.25) * 1.4, 0, 1);

      const inFirstHalf = morph <= 1;
      const tHalf = smoothstep(inFirstHalf ? morph : morph - 1);
      const burst = Math.sin(tHalf * Math.PI);

      // Slow 3/4 view for VR & Brain so contours are always clear and recognizable
      const rx = 0.22 + my * 0.20 + burst * 0.16;
      const ry = -0.34 + morph * 0.95 + mx * 0.30 + (reduce ? 0 : Math.sin(t * 0.45) * 0.10);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const fov = 3.4;

      // Soft core glow matching NeuralSphere
      const g = ctx.createRadialGradient(cxp, cyp, scale * 0.1, cxp, cyp, scale * 1.15);
      g.addColorStop(0, 'rgba(129,140,248,0.16)');
      g.addColorStop(0.6, 'rgba(168,85,247,0.05)');
      g.addColorStop(1, 'rgba(247,247,244,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cxp, cyp, scale * 1.15, 0, Math.PI * 2);
      ctx.fill();

      const proj = new Array(N);
      for (let i = 0; i < N; i++) {
        const rIdx = Math.floor(i / SEGS);
        const sIdx = i % SEGS;
        const u = (sIdx / (SEGS - 1)) * 2 - 1;
        const env = Math.cos(u * Math.PI * 0.48);
        const phase = reduce ? 0 : t * (3.1 + rIdx * 0.22);
        const wx = u * 0.92;
        const wy = (Math.sin(u * 5.0 - phase + rIdx * 0.85) * 0.26 + Math.cos(u * 8.5 + phase * 0.7 - rIdx) * 0.08) * env;
        const wz = ((rIdx / (RIBBONS - 1)) - 0.5) * 0.68;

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

      const drawEdges = (graph, weight) => {
        if (weight <= 0.03) return;
        ctx.lineWidth = 1.15;
        for (let k = 0; k < graph.edges.length; k++) {
          const [a, b] = graph.edges[k];
          const pa = proj[a], pb = proj[b];
          const depth = clamp(1 - ((pa.z + pb.z) / 2 + 1) / 2, 0, 1);
          const alpha = (0.08 + depth * 0.34) * weight;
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

      for (let i = 0; i < N; i++) {
        const p = proj[i];
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        const front = clamp(1 - (p.z + 1) / 2, 0, 1);
        const r = (hubs[i] ? 2.6 : 1.55) * p.s + front * 0.45;
        ctx.fillStyle = hubs[i]
          ? `rgba(124,58,237,${(0.4 + front * 0.58).toFixed(3)})`
          : `rgba(30,27,75,${(0.2 + front * 0.58).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (hubs[i] && front > 0.48) {
          ctx.strokeStyle = `rgba(168,85,247,${((front - 0.48) * 0.62).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 3.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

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
