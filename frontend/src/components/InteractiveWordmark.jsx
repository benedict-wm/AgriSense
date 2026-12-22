import React, { useEffect, useRef } from 'react';

/**
 * Razor-sharp high-DPI vector/serif "AGRISENSE" wordmark (#0A0D0B) on a 100% transparent canvas.
 * - At rest: draws crisp, solid, full-resolution vector typography (zero dots, zero blur, zero pixelation).
 * - On cursor hover: dissolves strictly into scattering particles around the pointer, then
 *   smoothly reforms straight back into razor-sharp solid text once the cursor leaves.
 */
export default function InteractiveWordmark({ text = 'AGRISENSE' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');

    let raf;
    let width = 0;
    let height = 0;
    let fontSize = 140;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let isPointerActive = false;
    let dissolveActive = false;
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, lastX: -9999, lastY: -9999 };

    function buildWordmark() {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(110, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fontSize = Math.min(width * 0.148, height * 0.86, 210);

      // Sample letter alpha pixels for hover scatter particles (only drawn while moving)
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
      const step = width >= 1000 ? 3 : 3;
      const next = [];

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const idx = (y * width + x) * 4;
          if (img[idx + 3] > 140) {
            next.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              size: step * 0.92,
              spring: 0.08 + ((x * 7 + y * 13) % 10) * 0.005,
              friction: 0.82 + ((x * 3 + y * 17) % 10) * 0.005,
            });
          }
        }
      }
      particles = next;
    }

    function drawCrispText() {
      ctx.fillStyle = '#0A0D0B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(text, width / 2, height * 0.52);
    }

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (nx < -60 || nx > width + 60 || ny < -30 || ny > height + 30) {
        isPointerActive = false;
        return;
      }
      pointer.vx = nx - (pointer.lastX > -5000 ? pointer.lastX : nx);
      pointer.vy = ny - (pointer.lastY > -5000 ? pointer.lastY : ny);
      pointer.lastX = pointer.x = nx;
      pointer.lastY = pointer.y = ny;
      isPointerActive = true;
      dissolveActive = true;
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

    function tick() {
      // Always 100% transparent background
      ctx.clearRect(0, 0, width, height);

      if (!dissolveActive) {
        // Pure razor-sharp vector text at rest!
        drawCrispText();
        raf = requestAnimationFrame(tick);
        return;
      }

      const brushR = Math.max(70, Math.min(125, width * 0.088));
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
            const force = (1 - dist / brushR) * 8.0;
            p.vx += (dx / dist) * force + pointer.vx * 0.16 + (Math.random() - 0.5) * 1.9;
            p.vy += (dy / dist) * force + pointer.vy * 0.16 + (Math.random() - 0.5) * 1.9;
          }
        }

        p.vx += (p.hx - p.x) * p.spring;
        p.vy += (p.hy - p.y) * p.spring;
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.x += p.vx;
        p.y += p.vy;

        const homeDist = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
        if (homeDist > 0.8) anyDisplaced = true;

        if (homeDist > 1.8) {
          const alpha = Math.max(0.18, 1 - Math.min(0.7, homeDist / 160));
          ctx.fillStyle = `rgba(10, 13, 11, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#0A0D0B';
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size * 1.08, p.size * 1.08);
        }
      }

      if (!isPointerActive && !anyDisplaced) {
        // Snap seamlessly back to razor-sharp vector text once settled!
        dissolveActive = false;
        ctx.clearRect(0, 0, width, height);
        drawCrispText();
      }

      pointer.vx *= 0.78;
      pointer.vy *= 0.78;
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
      className="relative w-full h-[120px] sm:h-[175px] lg:h-[215px] flex items-center justify-center select-none pointer-events-none"
      aria-label={text}
    >
      <canvas ref={canvasRef} className="block w-full h-full bg-transparent" />
      <span className="sr-only">{text}</span>
    </div>
  );
}
