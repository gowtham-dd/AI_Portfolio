'use client';
import { useEffect, useRef } from 'react';

/**
 * Interactive 3D "neural globe" rendered on a 2D canvas (no WebGL deps).
 * Points on a Fibonacci sphere, edges between near neighbours, and
 * signal pulses that travel along edges — agents passing messages.
 */
export default function NeuralSphere({ points = 220, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // geometry
    const N = points;
    const nodes = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = golden * i;
      const jitter = 1 + (Math.random() - 0.5) * 0.06;
      nodes.push({ x: Math.cos(t) * r * jitter, y: y * jitter, z: Math.sin(t) * r * jitter, hub: Math.random() < 0.07 });
    }
    const edges = [];
    const adj = nodes.map(() => []);
    const maxD = 0.29;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y, dz = nodes[i].z - nodes[j].z;
        if (dx * dx + dy * dy + dz * dz < maxD * maxD) {
          adj[i].push(edges.length);
          adj[j].push(edges.length);
          edges.push([i, j]);
        }
      }
    }

    // pulses travel edge to edge
    const pulses = [];
    const spawnPulse = () => {
      if (!edges.length) return;
      const e = Math.floor(Math.random() * edges.length);
      pulses.push({ e, t: 0, dir: Math.random() < 0.5 ? 1 : -1, speed: 0.012 + Math.random() * 0.018, hops: 3 + Math.floor(Math.random() * 5) });
    };
    for (let i = 0; i < 14; i++) spawnPulse();

    let w = 0, h = 0, dpr = 1, R = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(w, h) * 0.36;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // interaction
    let targetRX = 0.35, targetRY = 0, rx = 0.35, ry = 0, auto = 0;
    let dragging = false, lastX = 0, lastY = 0, velY = 0.0022;
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      if (dragging) {
        targetRY += (e.clientX - lastX) * 0.006;
        targetRX += (e.clientY - lastY) * 0.006;
        lastX = e.clientX; lastY = e.clientY;
      } else {
        targetRX = 0.35 + py * 0.5;
        targetRY = px * 0.8;
      }
    };
    const onDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture?.(e.pointerId); };
    const onUp = () => { dragging = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    let visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(canvas);

    const proj = new Array(N);
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible || w <= 0 || h <= 0 || R <= 0 || !Number.isFinite(w) || !Number.isFinite(h)) return;
      if (!reduce) auto += velY;
      rx += (targetRX - rx) * 0.05;
      ry += (targetRY - ry) * 0.05;
      const cy = Math.cos(ry + auto), sy = Math.sin(ry + auto);
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cxp = w / 2, cyp = h / 2;
      const fov = 3.2;

      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        let x = n.x * cy - n.z * sy;
        let z = n.x * sy + n.z * cy;
        let y = n.y * cx - z * sx;
        z = n.y * sx + z * cx;
        const s = fov / (fov + z);
        proj[i] = { x: cxp + x * R * s, y: cyp + y * R * s, z, s };
      }

      ctx.clearRect(0, 0, w, h);

      // soft core glow
      const g = ctx.createRadialGradient(cxp, cyp, R * 0.1, cxp, cyp, R * 1.25);
      g.addColorStop(0, 'rgba(129,140,248,0.18)');
      g.addColorStop(0.6, 'rgba(168,85,247,0.06)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cxp, cyp, R * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // edges
      ctx.lineWidth = 1;
      for (let k = 0; k < edges.length; k++) {
        const [a, b] = edges[k];
        const pa = proj[a], pb = proj[b];
        const depth = (pa.z + pb.z) / 2; // -1 front .. 1 back
        const alpha = 0.04 + (1 - (depth + 1) / 2) * 0.22;
        ctx.strokeStyle = `rgba(79,70,229,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // nodes
      for (let i = 0; i < N; i++) {
        const p = proj[i];
        const front = 1 - (p.z + 1) / 2;
        const r = (nodes[i].hub ? 2.6 : 1.4) * p.s + front * 0.6;
        ctx.fillStyle = nodes[i].hub
          ? `rgba(124,58,237,${0.35 + front * 0.6})`
          : `rgba(30,27,75,${0.15 + front * 0.55})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (nodes[i].hub && front > 0.5) {
          ctx.strokeStyle = `rgba(168,85,247,${(front - 0.5) * 0.6})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // pulses
      for (let k = pulses.length - 1; k >= 0; k--) {
        const pu = pulses[k];
        pu.t += reduce ? 0 : pu.speed;
        const [a, b] = edges[pu.e];
        const from = pu.dir === 1 ? proj[a] : proj[b];
        const to = pu.dir === 1 ? proj[b] : proj[a];
        if (!from || !to) continue;
        const x = from.x + (to.x - from.x) * pu.t;
        const y = from.y + (to.y - from.y) * pu.t;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        const front = Math.max(0, Math.min(1, 1 - ((from.z + to.z) / 2 + 1) / 2));
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 7);
        grad.addColorStop(0, `rgba(99,102,241,${0.4 + front * 0.6})`);
        grad.addColorStop(1, 'rgba(99,102,241,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${0.5 + front * 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();

        if (pu.t >= 1) {
          const endNode = pu.dir === 1 ? b : a;
          pu.hops--;
          const nextEdges = adj[endNode];
          if (pu.hops <= 0 || !nextEdges.length) {
            pulses.splice(k, 1);
            spawnPulse();
          } else {
            const ne = nextEdges[Math.floor(Math.random() * nextEdges.length)];
            pu.e = ne;
            pu.dir = edges[ne][0] === endNode ? 1 : -1;
            pu.t = 0;
          }
        }
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [points]);

  return <canvas ref={ref} className={className} style={{ cursor: 'grab', touchAction: 'pan-y' }} aria-label="Interactive 3D neural network" role="img" />;
}
