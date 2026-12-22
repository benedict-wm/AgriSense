import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

/**
 * Page 1 overlay — 100% transparent over the single shared pinned plant cutout.
 * High-contrast dark ink (#111412 / #1F2622), zero helper text or unwanted badges.
 */
export default function HeroSection({ onStart, onScrollDown }) {
  return (
    <section
      id="section-plant"
      className="relative min-h-screen w-full flex flex-col justify-end bg-transparent px-5 sm:px-8 lg:px-12 pb-7 sm:pb-9"
    >
      <div className="relative z-10 w-full max-w-[1440px] mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        {/* Bottom-left crisp dark-ink intro copy */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.14 }}
          className="max-w-sm rounded-2xl border border-black/12 bg-white/86 backdrop-blur-md p-4 shadow-[0_10px_30px_rgba(17,20,18,0.10)]"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#111412] mb-1">
            Crop &amp; Yield Intelligence
          </p>
          <p className="text-xs sm:text-[13px] font-medium leading-relaxed text-[#1F2622]">
            Grow smarter for your exact soil, sky &amp; season. Live local weather, honest yield
            ranges, and practical farming guidance across India.
          </p>
        </motion.div>

        {/* Bottom-right frosted preview card + high-contrast scroll cue */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22 }}
          className="flex flex-col items-start md:items-end gap-2.5"
        >
          <div className="flex items-center gap-3.5 rounded-2xl border border-black/12 bg-white/86 backdrop-blur-[14px] p-2.5 pr-4 shadow-[0_14px_38px_rgba(17,20,18,0.14)]">
            <img
              src="/plant-cross-section.jpg"
              alt="Soil and root intelligence preview"
              className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#111412]"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#288f61]" />
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#111412]">
                  Live Analysis
                </span>
              </div>
              <p className="text-xs font-bold text-[#111412] leading-tight">
                Start Soil &amp; Weather Check
              </p>
              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center gap-1 rounded-full bg-[#111412] px-3 py-1 text-[10px] font-semibold text-white hover:bg-[#1F2622] transition"
              >
                <span>Start Now</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onScrollDown}
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-[#111412] hover:text-[#1e6a48] transition pr-1"
          >
            <ArrowDown className="h-3 w-3" />
            <span>Scroll to Discover</span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
