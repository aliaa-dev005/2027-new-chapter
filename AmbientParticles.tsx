import React from 'react';
import {motion} from 'framer-motion';
import type {ThemeId} from '../types';

interface AmbientParticlesProps {
  themeId: ThemeId;
}

const PARTICLES = [
  {x: 8, y: 18, size: 14, dur: 14, delay: 0},
  {x: 22, y: 74, size: 10, dur: 18, delay: 1.5},
  {x: 36, y: 28, size: 16, dur: 16, delay: 0.8},
  {x: 54, y: 80, size: 12, dur: 20, delay: 2.2},
  {x: 68, y: 22, size: 18, dur: 15, delay: 1.1},
  {x: 82, y: 62, size: 12, dur: 17, delay: 0.4},
  {x: 91, y: 34, size: 15, dur: 19, delay: 2.8},
  {x: 14, y: 48, size: 11, dur: 13, delay: 3.1},
  {x: 47, y: 14, size: 9, dur: 15, delay: 1.9},
  {x: 76, y: 86, size: 13, dur: 16, delay: 0.6},
];

export const AmbientParticles: React.FC<AmbientParticlesProps> = ({themeId}) => {
  return (
    <div
      className="fixed inset-0 z-[1] pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {PARTICLES.map((p, idx) => {
        if (themeId === 'splash-blue') {
          // Soft rising light bubbles
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full border border-white/60 bg-white/25 backdrop-blur-[1px]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 1.4,
                height: p.size * 1.4,
              }}
              animate={{
                y: [0, -42, 0],
                x: [0, idx % 2 === 0 ? 12 : -12, 0],
                opacity: [0.22, 0.55, 0.22],
              }}
              transition={{duration: p.dur, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (themeId === 'emerald-garden') {
          // Gentle floating botanical petals
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-tl-full rounded-br-full bg-white/45"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 1.15,
                height: p.size * 0.72,
              }}
              animate={{
                y: [0, 36, 0],
                x: [0, idx % 2 === 0 ? 22 : -18, 0],
                rotate: [0, idx % 2 === 0 ? 45 : -45, 0],
                opacity: [0.25, 0.6, 0.25],
              }}
              transition={{duration: p.dur, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (themeId === 'cosmic-space' || themeId === 'hot-pink') {
          // Soft drifting sparkles / starlight
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 0.62,
                height: p.size * 0.62,
                backgroundColor: themeId === 'cosmic-space' ? '#F5E8FF' : '#FFFFFF',
                boxShadow:
                  themeId === 'cosmic-space'
                    ? '0 0 12px 3px rgba(210, 175, 255, 0.65)'
                    : '0 0 10px 2px rgba(255, 255, 255, 0.7)',
              }}
              animate={{
                scale: [0.7, 1.35, 0.7],
                y: [0, -24, 0],
                opacity: [0.28, 0.82, 0.28],
              }}
              transition={{duration: p.dur * 0.75, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (themeId === 'black-gold') {
          // Luxury drifting metallic gold shimmer motes
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 0.56,
                height: p.size * 0.56,
                backgroundColor: idx % 2 === 0 ? '#F5D061' : '#D4AF37',
                boxShadow: '0 0 14px 3px rgba(212, 175, 55, 0.58)',
              }}
              animate={{
                scale: [0.65, 1.3, 0.65],
                y: [0, -30, 0],
                opacity: [0.22, 0.78, 0.22],
              }}
              transition={{duration: p.dur * 0.85, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (themeId === 'white-cream') {
          // Crisp minimalist white & subtle royal navy shimmer
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 0.72,
                height: p.size * 0.72,
                backgroundColor: idx % 2 === 0 ? 'rgba(30, 58, 138, 0.20)' : 'rgba(255, 255, 255, 0.75)',
                boxShadow: idx % 2 === 0 ? '0 0 10px rgba(30,58,138,0.18)' : '0 0 10px rgba(255,255,255,0.65)',
              }}
              animate={{
                y: [0, -22, 0],
                x: [0, idx % 2 === 0 ? 10 : -10, 0],
                opacity: [0.22, 0.55, 0.22],
              }}
              transition={{duration: p.dur * 1.1, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (themeId === 'warm-mocha') {
          // Cozy drifting coffee-gold amber specks
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full blur-[0.8px]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 1.1,
                height: p.size * 1.1,
                backgroundColor: idx % 2 === 0 ? 'rgba(200, 169, 142, 0.42)' : 'rgba(111, 78, 55, 0.22)',
              }}
              animate={{
                y: [0, -24, 0],
                x: [0, idx % 2 === 0 ? 12 : -12, 0],
                opacity: [0.22, 0.54, 0.22],
              }}
              transition={{duration: p.dur * 1.15, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        if (
          themeId === 'pastel-lavender' ||
          themeId === 'baby-pink' ||
          themeId === 'pastel-mint' ||
          themeId === 'sky-pastel'
        ) {
          const tint =
            themeId === 'pastel-lavender'
              ? 'rgba(196, 181, 253, 0.48)'
              : themeId === 'baby-pink'
                ? 'rgba(251, 207, 232, 0.55)'
                : themeId === 'pastel-mint'
                  ? 'rgba(167, 243, 208, 0.50)'
                  : 'rgba(186, 230, 253, 0.52)';
          return (
            <motion.div
              key={`${themeId}-${idx}`}
              className="absolute rounded-full border border-white/60 backdrop-blur-[1px]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.size * 1.4,
                height: p.size * 1.4,
                backgroundColor: tint,
              }}
              animate={{
                y: [0, -32, 0],
                x: [0, idx % 2 === 0 ? 14 : -14, 0],
                opacity: [0.25, 0.62, 0.25],
              }}
              transition={{duration: p.dur * 1.05, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
            />
          );
        }

        // Sunny Yellow & Sunset Orange: warm golden bokeh motes
        return (
          <motion.div
            key={`${themeId}-${idx}`}
            className="absolute rounded-full bg-white/40 blur-[1px]"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size * 1.5,
              height: p.size * 1.5,
            }}
            animate={{
              y: [0, -28, 0],
              x: [0, idx % 2 === 0 ? -14 : 14, 0],
              opacity: [0.2, 0.52, 0.2],
            }}
            transition={{duration: p.dur, repeat: Infinity, delay: p.delay, ease: 'easeInOut'}}
          />
        );
      })}
    </div>
  );
};
