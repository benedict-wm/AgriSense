import React, { useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import InteractiveWordmark from './InteractiveWordmark';
import SoilToMoleculesCanvas from './SoilToMoleculesCanvas';
import NutrientMineralsScene from './NutrientMineralsScene';

/**
 * Single pinned 100vh stage tuned across the 7-page flow (0/6 .. 6/6):
 *  - 0.000 Page 1 (HOME):      Bright #F4F7F5 sky + stippled AGRISENSE wordmark + SINGLE plant cutout
 *  - 0.167 Page 2 (LOGIN):     Gentle dusk transition behind editorial Auth card
 *  - 0.333 Page 3 (LOCATION):  Enlarged upper roots of the SAME plant (shifted right)
 *  - 0.500 Page 4 (SOIL):      Deep enlarged roots & dark soil (shifted left)
 *  - 0.667 Page 5 (DRAINAGE):  Wide unobstructed deep soil & root tips beside compact left card
 *  - 0.833 Page 6 (NUTRIENTS): Pure #000000 void + 4 matte geological 3D mineral models
 *  - 1.000 Page 7 (REPORT):    Clean pure #000000 obsidian stage behind unified Weather/Forecast/Care
 */
export default function PlantParallaxStage() {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 26,
    restDelta: 0.001,
  });

  const [showMinerals, setShowMinerals] = useState(false);

  useMotionValueEvent(smooth, 'change', (v) => {
    const active = v >= 0.74 && v <= 0.92;
    if (active !== showMinerals) setShowMinerals(active);
  });

  const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;

  const darkBgOpacity = useTransform(smooth, [0, 0.13, 0.27, 1], [0, 0.1, 1, 1]);
  const wordmarkOpacity = useTransform(smooth, [0, 0.07, 0.14], [1, 0.4, 0]);
  const wordmarkY = useTransform(smooth, [0, 0.15], ['0%', '-18%']);

  const yPercent = useTransform(
    smooth,
    [0, 0.167, 0.333, 0.5, 0.667, 0.80, 1],
    ['-1%', '-6%', '-37%', '-48%', '-56%', '-112%', '-124%']
  );
  const xPercent = useTransform(
    smooth,
    [0, 0.167, 0.333, 0.5, 0.667, 0.80, 1],
    isDesktop ? ['0%', '0%', '15%', '-14%', '16%', '0%', '0%'] : ['0%', '0%', '0%', '0%', '0%', '0%', '0%']
  );
  const imgScale = useTransform(
    smooth,
    [0, 0.167, 0.333, 0.5, 0.667, 0.80, 1],
    [1.02, 1.0, 1.24, 1.56, 1.66, 1.82, 1.82]
  );
  const photoOpacity = useTransform(smooth, [0, 0.12, 0.20, 0.30, 0.68, 0.78, 1], [1, 0.45, 0.58, 0.96, 0.92, 0, 0]);
  const voidEdgeOpacity = useTransform(smooth, [0, 0.15, 0.32, 0.66, 0.78, 1], [0, 0.08, 0.28, 0.42, 0.96, 1]);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#F4F7F5] pointer-events-none">
      {/* z-[0]: Clean smooth #F4F7F5 sky + soft pastel mint radial glows */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 42% at 50% 34%, #D8F2E2 0%, rgba(216,242,226,0.48) 48%, transparent 76%), radial-gradient(ellipse 64% 52% at 62% 22%, #E6F7EC 0%, transparent 70%)',
          }}
        />
      </div>

      {/* z-[1]: Underground pure #000000 backdrop */}
      <motion.div style={{ opacity: darkBgOpacity }} className="absolute inset-0 z-[1] bg-black" />

      {/* z-[2]: Transparent AGRISENSE crisp vector wordmark canvas */}
      <motion.div
        style={{ opacity: wordmarkOpacity, y: wordmarkY }}
        className="absolute inset-x-0 top-0 z-[2] pt-20 sm:pt-24 px-4 sm:px-8 flex flex-col items-center pointer-events-none border-0 outline-0"
      >
        <div className="w-full max-w-[1400px] border-0 outline-0">
          <InteractiveWordmark text="AGRISENSE" />
        </div>
      </motion.div>

      {/* z-[3]: Single shared plant-cross-section-alpha.png across Pages 1–5 */}
      <motion.div
        style={{ y: yPercent, x: xPercent, scale: imgScale, opacity: photoOpacity }}
        className="absolute left-0 right-0 top-0 z-[3] h-[192vh] w-full flex flex-col items-center justify-start will-change-transform"
      >
        <div
          className="absolute -left-[40vw] -right-[40vw]"
          style={{
            top: '50.7%',
            height: '49.3%',
            background: 'linear-gradient(180deg, #0b0907 0%, #070605 18%, #000000 58%, #000000 100%)',
          }}
        />
        <div className="relative h-full w-full flex justify-center">
          <img
            src="/plant-cross-section-alpha.png"
            alt="AGRISENSE photorealistic plant and continuous underground root cross-section"
            className="h-full w-auto max-w-none object-contain object-top select-none"
            style={{
              WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 84%, transparent 100%)',
              maskImage: 'linear-gradient(180deg, #000 0%, #000 84%, transparent 100%)',
            }}
            draggable={false}
          />
        </div>
      </motion.div>

      <motion.div style={{ opacity: voidEdgeOpacity }} className="absolute inset-0 z-[3] pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.18) 32%, rgba(0,0,0,0.88) 78%, #000000 100%)',
          }}
        />
      </motion.div>

      <SoilToMoleculesCanvas smoothProgress={smooth} />
      <NutrientMineralsScene visible={showMinerals} />
    </div>
  );
}
