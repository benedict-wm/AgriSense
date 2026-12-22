import React, { useEffect, useRef } from 'react';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Matte, un-lit natural earth, quartz, humus & dissolved mineral salt tones
const MINERAL_PALETTE = [
  '198, 186, 166', // pale quartz / silt
  '148, 134, 114', // fine sand / feldspar
  '116, 100, 82',  // dry loam humus
  '146, 166, 152', // muted sage mineral trace
  '168, 158, 142', // calcite / salt speck
  '92, 82, 70',    // dark organic peat
];

function makePolygonVerts(sides, radius) {
  const verts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const r = radius * (0.58 + Math.random() * 0.58);
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return verts;
}

/**
 * Dark-field macro microscopy canvas:
 * ZERO glossy spheres, ZERO radial-gradient balls, ZERO neon glow.
 * Renders only authentic matte irregular crystalline mineral grains, fine suspended
 * humus dust specks, and ultra-soft out-of-focus macro bokeh flakes drifting in
 * realistic depth parallax as the lens enters deep soil (Page 3 → Page 4 → Page 5).
 */
export default function SoilToMoleculesCanvas({ smoothProgress }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // 1. Irregular matte angular mineral grains (quartz, clay platelets, salts)
    const grains = Array.from({ length: 130 }, (_, i) => {
      const size = 1.4 + Math.random() * 3.4;
      const sides = 4 + (i % 3); // 4–6 sided natural irregular shard
      return {
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: 0.004 + Math.random() * 0.011,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        depth: 0.4 + Math.random() * 0.9,
        alpha: 0.16 + Math.random() * 0.28,
        color: MINERAL_PALETTE[i % MINERAL_PALETTE.length],
        verts: makePolygonVerts(sides, size),
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 2. Crisp microscopic humus dust specks (1px–1.6px)
    const dust = Array.from({ length: 150 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.55 + Math.random() * 0.95,
      vy: 0.003 + Math.random() * 0.009,
      vx: (Math.random() - 0.5) * 0.006,
      depth: 0.35 + Math.random() * 0.85,
      alpha: 0.12 + Math.random() * 0.22,
      color: MINERAL_PALETTE[(i + 2) % MINERAL_PALETTE.length],
      phase: Math.random() * Math.PI * 2,
    }));

    // 3. Soft matte out-of-focus macro bokeh flakes (near lens plane, flat low opacity, no shiny highlight)
    const flakes = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 10 + Math.random() * 18,
      vy: 0.002 + Math.random() * 0.005,
      alpha: 0.025 + Math.random() * 0.032,
      color: i % 2 === 0 ? '194, 182, 162' : '152, 168, 156',
      phase: Math.random() * Math.PI * 2,
    }));

    let lastTime = performance.now();

    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      const t = now * 0.001;
      const p = smoothProgress ? smoothProgress.get() : 0;

      ctx.clearRect(0, 0, w, h);

      // Gentle ambient dust on Pages 1–2; fuller macro mineral suspension on Pages 3–4; calmer on Page 5
      const enterMacro = easeOutCubic(clamp01((p - 0.42) / 0.24));
      const forecastEase = 1 - clamp01((p - 0.86) / 0.14) * 0.38;
      const dustPresence = (0.28 + enterMacro * 0.72) * forecastEase;
      const grainPresence = enterMacro * forecastEase;

      // Microscopic Brownian soil-water dust specks
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.y += d.vy * dt * d.depth;
        d.x += (d.vx + Math.sin(t * 0.35 + d.phase) * 0.003) * dt;
        if (d.y > 1.03) {
          d.y = -0.03;
          d.x = Math.random();
        }
        if (d.x < -0.03) d.x = 1.03;
        if (d.x > 1.03) d.x = -0.03;

        const px = d.x * w;
        const py = d.y * h - (p * 42 * d.depth);
        const wrappedY = ((py % h) + h) % h;

        ctx.fillStyle = `rgba(${d.color}, ${(d.alpha * dustPresence).toFixed(3)})`;
        ctx.fillRect(px, wrappedY, d.r, d.r);
      }

      // Irregular matte crystalline mineral grains (polygons, zero spheres!)
      if (grainPresence > 0.02) {
        for (let i = 0; i < grains.length; i++) {
          const g = grains[i];
          g.y += g.vy * dt * g.depth;
          g.x += (g.vx + Math.sin(t * 0.28 + g.phase) * 0.004) * dt;
          g.rot += g.vRot * dt;
          if (g.y > 1.04) {
            g.y = -0.04;
            g.x = Math.random();
          }
          if (g.x < -0.04) g.x = 1.04;
          if (g.x > 1.04) g.x = -0.04;

          const px = g.x * w;
          const py = ((g.y * h - p * 85 * g.depth) % h + h) % h;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(g.rot);
          ctx.beginPath();
          for (let v = 0; v < g.verts.length; v++) {
            const [vx, vy] = g.verts[v];
            if (v === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.fillStyle = `rgba(${g.color}, ${(g.alpha * grainPresence).toFixed(3)})`;
          ctx.fill();
          // Faint crisp mineral facet edge
          ctx.strokeStyle = `rgba(220, 212, 198, ${(g.alpha * 0.32 * grainPresence).toFixed(3)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
          ctx.restore();
        }

        // Soft flat matte out-of-focus foreground flakes (shallow macro depth-of-field)
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.vy * dt;
          if (f.y > 1.08) {
            f.y = -0.08;
            f.x = Math.random();
          }
          const px = f.x * w + Math.sin(t * 0.18 + f.phase) * 14;
          const py = f.y * h;
          ctx.fillStyle = `rgba(${f.color}, ${(f.alpha * grainPresence).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [smoothProgress]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[2]"
    />
  );
}
