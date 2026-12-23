import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sprout } from 'lucide-react';

export default function IntroLoader({ visible, progress, onSkip, label = 'Preparing soil & weather intelligence' }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.65, ease: 'easeOut' } }}
          onClick={onSkip}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 cursor-pointer bg-black/92 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-center max-w-xs w-full space-y-4"
          >
            <div className="flex items-center justify-center gap-2.5">
              <Sprout className="h-5 w-5 text-forest-300" />
              <span className="text-2xl font-semibold tracking-tight text-gradient-sage">
                AGRISENSE
              </span>
            </div>
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-forest-400 via-forest-200 to-mist-300 transition-all duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-mist-400/70">
              {label}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
