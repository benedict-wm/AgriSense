import React, { useEffect, useRef } from 'react';

/**
 * Razor-sharp high-DPI vector/serif "AGRISENSE" wordmark (#0A0D0B) on a 100% transparent canvas.
 * - Clears the FULL backing pixel buffer every frame (zero subpixel edge lines at 125%/150% DPR).
 * - Renders crisp, smooth vector typography with NO pixel-grid blocks at rest or away from the cursor.
 * - Dissolves only the particles near the pointer into scattering dust on hover, then smoothly reforms.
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

      // Sample logical pixels for smooth cursor dust scatter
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
      const step = 3;
      const next = [];
      for (let y = 0; y < height - 2; y += step) {
        for (let x = 0; x < width - 2; x += step) {
          const idx = (y * width + x) * 4;
          if (img[idx + 3] > 140) {
            next.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              r: 1.15 + ((x * 7 + y * 3) % 5) * 0.18,
              spring: 0.08 + ((x * 7 + y * 13) % 10) * 0.005,
              friction: 0.82 + ((x * 3 + y * 17) % 10) * 0.005,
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
      clearFullBuffer();

      if (!dissolveActive) {
        drawVectorWordmark();
        raf = requestAnimationFrame(tick);
        return;
      }

      // Draw crisp vector wordmark everywhere first, then punch soft holes only where particles scatter
      drawVectorWordmark();
      const brushR = Math.max(66, Math.min(118, width * 0.082));
      const brushR2 = brushR * brushR;
      let anyDisplaced = false;

      // Punch clean holes where particles are displaced so settled letters remain 100% razor-sharp
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (isPointerActive) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < brushR2 && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const force = (1 - dist / brushR) * 7.8;
            p.vx += (dx / dist) * force + pointer.vx * 0.16 + (Math.random() - 0.5) * 1.8;
            p.vy += (dy / dist) * force + pointer.vy * 0.16 + (Math.random() - 0.5) * 1.8;
          }
        }

        p.vx += (p.hx - p.x) * p.spring;
        p.vy += (p.hy - p.y) * p.spring;
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.x += p.vx;
        p.y += p.vy;

        const homeDist = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
        if (homeDist > 1.2) {
          anyDisplaced = true;
          ctx.beginPath();
          ctx.arc(p.hx, p.hy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Draw ONLY displaced scattering dust dots on top
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const homeDist = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
        if (homeDist > 1.2) {
          const alpha = Math.max(0.2, 1 - Math.min(0.72, homeDist / 150));
          ctx.fillStyle = `rgba(10, 13, 11, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!isPointerActive && !anyDisplaced) {
        dissolveActive = false;
        clearFullBuffer();
        drawVectorWordmark();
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
      className="relative w-full h-[120px] sm:h-[175px] lg:h-[215px] flex items-center justify-center select-none pointer-events-none border-0 outline-0"
      aria-label={text}
    >
      <canvas ref={canvasRef} className="block w-full h-full bg-transparent border-0 outline-0" />
      <span className="sr-only">{text}</span>
    </div>
  );
}
