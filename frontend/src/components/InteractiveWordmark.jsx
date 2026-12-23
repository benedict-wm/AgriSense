import React, { useEffect, useRef } from 'react';

/**
 * Razor-sharp high-DPI vector "AGRISENSE" wordmark (#0A0D0B) on a 100% transparent canvas.
 * Fixes leftover ghost/hairline streaks during cursor hover by:
 *  1. Scanning full 3x3 cells (max alpha > 8) so ultra-thin Playfair serif crossbars &
 *     anti-aliased edge pixels are ALWAYS captured as particles (never left frozen).
 *  2. Erasing displaced cells in one batched `destination-out` pass with overlapping
 *     squares (step + 1.4px) so zero diagonal slivers or 1px seams survive.
 *  3. Interpolating fast cursor sweeps between frames so swipes never leave stripes.
 *  4. Clearing the full raw pixel buffer at identity transform every frame.
 */
export default function InteractiveWordmark({ text = 'AGRISENSE' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });

    let raf;
    let width = 0;
    let height = 0;
    let fontSize = 140;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let isPointerActive = false;
    let dissolveActive = false;
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, lastX: -9999, lastY: -9999 };
    const textCanvas = document.createElement('canvas');
    const textCtx = textCanvas.getContext('2d');
    const step = 3;

    function buildWordmark() {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(110, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      textCanvas.width = canvas.width;
      textCanvas.height = canvas.height;
      fontSize = Math.min(width * 0.148, height * 0.86, 210);

      // Pre-render razor-sharp full-DPI vector wordmark offscreen
      textCtx.setTransform(1, 0, 0, 1, 0, 0);
      textCtx.clearRect(0, 0, textCanvas.width, textCanvas.height);
      textCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      textCtx.fillStyle = '#0A0D0B';
      textCtx.textAlign = 'center';
      textCtx.textBaseline = 'middle';
      textCtx.font = `700 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
      textCtx.fillText(text, width / 2, height * 0.52);

      // Sample logical pixels at FULL coverage (3x3 max-alpha check captures every thin serif)
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const oCtx = off.getContext('2d');
      oCtx.fillStyle = '#0A0D0B';
      oCtx.textAlign = 'center';
      oCtx.textBaseline = 'middle';
      oCtx.font = `700 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
      oCtx.fillText(text, width / 2, height * 0.52);

      const img = oCtx.getImageData(0, 0, width, height).data;
      const next = [];

      for (let y = 0; y < height; y += step) {
        const yEnd = Math.min(height, y + step);
        for (let x = 0; x < width; x += step) {
          const xEnd = Math.min(width, x + step);
          let maxA = 0;
          let sumA = 0;
          let count = 0;
          for (let py = y; py < yEnd; py++) {
            const row = py * width;
            for (let px = x; px < xEnd; px++) {
              const a = img[(row + px) * 4 + 3];
              if (a > maxA) maxA = a;
              sumA += a;
              count++;
            }
          }
          // Capture even 1px thin serifs/anti-aliased edges so nothing stays behind as a ghost line
          if (maxA > 8) {
            const density = Math.min(1, sumA / (count * 255));
            const cx = x + (xEnd - x) * 0.5;
            const cy = y + (yEnd - y) * 0.5;
            next.push({
              hx: cx,
              hy: cy,
              x: cx,
              y: cy,
              vx: 0,
              vy: 0,
              r: 0.9 + density * 0.95,
              baseAlpha: Math.max(0.35, Math.min(1, 0.35 + density * 0.65)),
              spring: 0.085 + ((x * 7 + y * 13) % 10) * 0.0045,
              friction: 0.81 + ((x * 3 + y * 17) % 10) * 0.0045,
              displaced: false,
            });
          }
        }
      }
      particles = next;
    }

    function clearFullBuffer() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function drawVectorWordmark() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(textCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Apply brush repulsion smoothly along the full segment from (x0,y0) -> (x1,y1)
    // so fast cursor sweeps never leave untouched stripes behind.
    function pushAlongSegment(x0, y0, x1, y1, vx, vy) {
      const brushR = Math.max(64, Math.min(116, width * 0.08));
      const brushR2 = brushR * brushR;
      const dxSeg = x1 - x0;
      const dySeg = y1 - y0;
      const segLen = Math.hypot(dxSeg, dySeg);
      const samples = Math.max(1, Math.min(8, Math.ceil(segLen / 18)));

      for (let s = 1; s <= samples; s++) {
        const t = s / samples;
        const bx = x0 + dxSeg * t;
        const by = y0 + dySeg * t;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.x - bx;
          const dy = p.y - by;
          const d2 = dx * dx + dy * dy;
          if (d2 < brushR2 && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const force = ((1 - dist / brushR) * 7.6) / samples;
            p.vx += (dx / dist) * force + (vx * 0.14) / samples + (Math.random() - 0.5) * (1.6 / samples);
            p.vy += (dy / dist) * force + (vy * 0.14) / samples + (Math.random() - 0.5) * (1.6 / samples);
          }
        }
      }
    }

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (nx < -60 || nx > width + 60 || ny < -35 || ny > height + 35) {
        isPointerActive = false;
        pointer.lastX = -9999;
        pointer.lastY = -9999;
        return;
      }
      const prevX = pointer.lastX > -5000 ? pointer.lastX : nx;
      const prevY = pointer.lastY > -5000 ? pointer.lastY : ny;
      const vx = nx - prevX;
      const vy = ny - prevY;
      pointer.vx = vx;
      pointer.vy = vy;
      pointer.x = nx;
      pointer.y = ny;
      pointer.lastX = nx;
      pointer.lastY = ny;
      isPointerActive = true;
      dissolveActive = true;

      pushAlongSegment(prevX, prevY, nx, ny, vx, vy);
    }

    function onTouchMove(e) {
      if (!e.touches?.[0]) return;
      onMove(e.touches[0]);
    }

    function onLeave() {
      isPointerActive = false;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.lastX = -9999;
      pointer.lastY = -9999;
    }

    buildWordmark();
    document.fonts?.ready?.then(() => buildWordmark());

    const ro = new ResizeObserver(() => buildWordmark());
    ro.observe(container);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onLeave);

    const holeSize = step + 1.8;
    const halfHole = holeSize * 0.5;

    function tick() {
      clearFullBuffer();

      if (!dissolveActive) {
        drawVectorWordmark();
        raf = requestAnimationFrame(tick);
        return;
      }

      // 1. Update physics & apply slight ambient push while pointer lingers inside
      const brushR = Math.max(64, Math.min(116, width * 0.08));
      const brushR2 = brushR * brushR;
      let anyDisplaced = false;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (isPointerActive) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < brushR2 && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const force = (1 - dist / brushR) * 2.2;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        p.vx += (p.hx - p.x) * p.spring;
        p.vy += (p.hy - p.y) * p.spring;
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.x += p.vx;
        p.y += p.vy;

        const homeDist = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
        p.displaced = homeDist > 0.75;
        if (p.displaced) anyDisplaced = true;
      }

      // 2. Draw crisp full-DPI vector text everywhere
      drawVectorWordmark();

      // 3. Batch-erase every displaced cell with overlapping squares so ZERO hairline/serif lines survive
      if (anyDisplaced) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.displaced) {
            ctx.rect(p.hx - halfHole, p.hy - halfHole, holeSize, holeSize);
          }
        }
        ctx.fill();
        ctx.restore();

        // 4. Draw scattered dust particles cleanly on top
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (!p.displaced) continue;
          const homeDist = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
          const alpha = Math.max(0.16, p.baseAlpha * (1 - Math.min(0.68, homeDist / 155)));
          ctx.fillStyle = `rgba(10, 13, 11, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (!isPointerActive) {
        dissolveActive = false;
      }

      pointer.vx *= 0.76;
      pointer.vy *= 0.76;
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onLeave);
    };
  }, [text]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[120px] sm:h-[175px] lg:h-[215px] flex items-center justify-center select-none pointer-events-none border-0 outline-0"
      aria-label={text}
    >
      <canvas ref={canvasRef} className="block w-full h-full bg-transparent border-0 outline-0" />
      <span className="sr-only">{text}</span>
    </div>
  );
}
