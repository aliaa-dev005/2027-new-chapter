import React, {useEffect, useState} from 'react';
import {motion} from 'framer-motion';
import type {FlipClockSkinId, ThemeWorld} from '../types';

export interface FlipClockSkinDef {
  id: FlipClockSkinId;
  labelAr: string;
  labelEn: string;
  emoji: string;
  cost: number;
  swatch: string;
}

export const FLIP_CLOCK_SKINS: FlipClockSkinDef[] = [
  {id: 'classic', labelAr: 'كلاسيكي', labelEn: 'Classic', emoji: '🕒', cost: 0, swatch: '#334155'},
  {id: 'wood', labelAr: 'خشب كلاسيكي', labelEn: 'Classic Wood', emoji: '🪵', cost: 40, swatch: '#7C4A22'},
  {id: 'marble', labelAr: 'رخام هادي', labelEn: 'Minimal Marble', emoji: '🤍', cost: 80, swatch: '#CBD5E1'},
  {id: 'neon', labelAr: 'نيون سايبر', labelEn: 'Neon Cyber', emoji: '💠', cost: 120, swatch: '#06B6D4'},
  {id: 'gold', labelAr: 'ذهبي ملكي', labelEn: 'Royal Gold', emoji: '👑', cost: 180, swatch: '#D97706'},
];

interface FlipDigitProps {
  digit: string;
  theme: ThemeWorld;
  fullscreen: boolean;
  animate?: boolean;
  skin?: FlipClockSkinId;
}

const FlipDigit: React.FC<FlipDigitProps> = ({digit, theme, fullscreen, animate = true, skin = 'classic'}) => {
  const [prevDigit, setPrevDigit] = useState(digit);
  const [displayDigit, setDisplayDigit] = useState(digit);
  const [flipKey, setFlipKey] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (digit === displayDigit) return;
    if (!animate) {
      setPrevDigit(digit);
      setDisplayDigit(digit);
      setIsFlipping(false);
      return;
    }
    setPrevDigit(displayDigit);
    setDisplayDigit(digit);
    setFlipKey((k) => k + 1);
    setIsFlipping(true);
    const timer = window.setTimeout(() => {
      setPrevDigit(digit);
      setIsFlipping(false);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [digit, displayDigit, animate]);

  const skinStyles = {
    classic: {
      topBg: theme.isDark
        ? 'linear-gradient(180deg, #172136 0%, #0F172A 100%)'
        : 'linear-gradient(180deg, #FFFFFF 0%, #EEF2F7 100%)',
      bottomBg: theme.isDark
        ? 'linear-gradient(180deg, #090E1C 0%, #111827 100%)'
        : 'linear-gradient(180deg, #E2E8F0 0%, #FFFFFF 100%)',
      digitColor: theme.isDark ? '#FFFFFF' : '#0F172A',
      seamColor: theme.isDark ? 'rgba(0, 0, 0, 0.85)' : `rgba(${theme.primaryRgb}, 0.28)`,
      borderColor: `rgba(${theme.primaryRgb}, ${theme.isDark ? '0.45' : '0.32'})`,
      pinColor: theme.primary,
    },
    wood: {
      topBg: 'linear-gradient(180deg, #6B4226 0%, #4E2D16 100%)',
      bottomBg: 'linear-gradient(180deg, #3D220F 0%, #5C371E 100%)',
      digitColor: '#FEF3C7',
      seamColor: 'rgba(28, 15, 6, 0.88)',
      borderColor: 'rgba(217, 159, 98, 0.55)',
      pinColor: '#D99F62',
    },
    marble: {
      topBg: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 60%, #E2E8F0 100%)',
      bottomBg: 'linear-gradient(180deg, #E2E8F0 0%, #F8FAFC 55%, #FFFFFF 100%)',
      digitColor: '#334155',
      seamColor: 'rgba(148, 163, 184, 0.45)',
      borderColor: 'rgba(148, 163, 184, 0.55)',
      pinColor: '#64748B',
    },
    neon: {
      topBg: 'linear-gradient(180deg, #071324 0%, #091E3A 100%)',
      bottomBg: 'linear-gradient(180deg, #050C18 0%, #0A2540 100%)',
      digitColor: '#22D3EE',
      seamColor: 'rgba(34, 211, 238, 0.48)',
      borderColor: 'rgba(34, 211, 238, 0.72)',
      pinColor: '#22D3EE',
    },
    gold: {
      topBg: 'linear-gradient(180deg, #272013 0%, #1C160C 100%)',
      bottomBg: 'linear-gradient(180deg, #141008 0%, #2C2312 100%)',
      digitColor: '#FDE68A',
      seamColor: 'rgba(245, 158, 11, 0.55)',
      borderColor: 'rgba(251, 191, 36, 0.75)',
      pinColor: '#F59E0B',
    },
  }[skin];

  const {topBg, bottomBg, digitColor, seamColor, borderColor, pinColor} = skinStyles;

  const sizeClass = fullscreen
    ? 'w-[68px] h-[108px] sm:w-[112px] sm:h-[172px] lg:w-[148px] lg:h-[218px]'
    : 'w-[50px] h-[78px] sm:w-[68px] sm:h-[104px]';
  const fontClass = fullscreen
    ? 'text-6xl sm:text-8xl lg:text-[9.5rem]'
    : 'text-4xl sm:text-6xl';

  const renderGlyph = (val: string, align: 'top' | 'bottom') => (
    <span
      className={`absolute inset-x-0 flex items-center justify-center font-display font-bold tabular-nums leading-none h-[200%] ${fontClass} ${
        align === 'top' ? 'top-0' : 'bottom-0'
      }`}
      style={{color: digitColor}}
    >
      {val}
    </span>
  );

  return (
    <div
      className={`relative rounded-2xl sm:rounded-3xl select-none shrink-0 ${sizeClass}`}
      style={{
        perspective: fullscreen ? 900 : 620,
        boxShadow: theme.isDark
          ? `0 18px 40px rgba(0,0,0,0.52), 0 0 28px rgba(${theme.primaryRgb}, 0.16)`
          : `0 14px 32px rgba(${theme.primaryRgb}, 0.16), 0 4px 10px rgba(15,23,42,0.08)`,
      }}
    >
      {/* Static Outer Card Frame */}
      <div
        className="relative w-full h-full rounded-2xl sm:rounded-3xl overflow-hidden"
        style={{
          border: `1.5px solid ${borderColor}`,
          backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Static Top Half (shows new digit) */}
        <div
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"
          style={{background: topBg}}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{background: `linear-gradient(180deg, ${theme.primary}, transparent)`}}
          />
          {renderGlyph(displayDigit, 'top')}
        </div>

        {/* Static Bottom Half (shows previous digit during flip, then new digit) */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"
          style={{background: bottomBg}}
        >
          {renderGlyph(isFlipping ? prevDigit : displayDigit, 'bottom')}
        </div>

        {/* 3D Mechanical Hinged Top Flap (prevDigit folds downward 0 -> -90deg) */}
        {animate && isFlipping && (
          <motion.div
            key={`top-${flipKey}`}
            initial={{rotateX: 0}}
            animate={{rotateX: -90}}
            transition={{duration: 0.23, ease: [0.55, 0.05, 0.75, 0.25]}}
            className="absolute inset-x-0 top-0 h-1/2 overflow-hidden z-20"
            style={{
              background: topBg,
              transformOrigin: '50% 100%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{background: `linear-gradient(180deg, ${theme.primary}, transparent)`}}
            />
            {renderGlyph(prevDigit, 'top')}
            <motion.div
              aria-hidden="true"
              initial={{opacity: 0}}
              animate={{opacity: theme.isDark ? 0.6 : 0.34}}
              transition={{duration: 0.23, ease: 'easeIn'}}
              className="pointer-events-none absolute inset-0"
              style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.08), rgba(0,0,0,0.85))'}}
            />
          </motion.div>
        )}

        {/* 3D Mechanical Hinged Bottom Flap (displayDigit unfolds 90 -> 0deg) */}
        {animate && isFlipping && (
          <motion.div
            key={`bot-${flipKey}`}
            initial={{rotateX: 90}}
            animate={{rotateX: 0}}
            transition={{duration: 0.26, delay: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden z-30"
            style={{
              background: bottomBg,
              transformOrigin: '50% 0%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {renderGlyph(displayDigit, 'bottom')}
            <motion.div
              aria-hidden="true"
              initial={{opacity: theme.isDark ? 0.55 : 0.32}}
              animate={{opacity: 0}}
              transition={{duration: 0.26, delay: 0.22, ease: 'easeOut'}}
              className="pointer-events-none absolute inset-0"
              style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.75), rgba(0,0,0,0.05))'}}
            />
          </motion.div>
        )}

        {/* Center Mechanical Hinge Seam */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] z-40"
          style={{
            backgroundColor: seamColor,
            boxShadow: theme.isDark ? '0 1px 3px rgba(0,0,0,0.75)' : '0 1px 2px rgba(15,23,42,0.16)',
          }}
        />

        {/* Left/Right Mechanical Hinge Pins */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-sm z-50 opacity-75"
          style={{backgroundColor: pinColor}}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute end-1 top-1/2 -translate-y-1/2 w-1.5 h-3.5 rounded-sm z-50 opacity-75"
          style={{backgroundColor: pinColor}}
        />
      </div>
    </div>
  );
};

interface FlipClockDisplayProps {
  mm: string;
  ss: string;
  theme: ThemeWorld;
  running: boolean;
  progress: number;
  fullscreen?: boolean;
  isAr: boolean;
  animate?: boolean;
  isStopwatch?: boolean;
  subtitle?: string;
  skin?: FlipClockSkinId;
}

export const FlipClockDisplay: React.FC<FlipClockDisplayProps> = ({
  mm,
  ss,
  theme,
  running,
  fullscreen = false,
  animate = true,
  skin = 'classic',
}) => {
  const m1 = mm[0] || '0';
  const m2 = mm[1] || '0';
  const s1 = ss[0] || '0';
  const s2 = ss[1] || '0';
  const dotColor =
    skin === 'neon' ? '#22D3EE' : skin === 'gold' ? '#F59E0B' : skin === 'wood' ? '#D99F62' : skin === 'marble' ? '#64748B' : theme.primary;

  return (
    <div className="flex flex-col items-center justify-center w-full h-full px-4">
      <div
        dir="ltr"
        className={`flex items-center justify-center ${fullscreen ? 'gap-2.5 sm:gap-4 lg:gap-5' : 'gap-1.5 sm:gap-2.5'}`}
      >
        <FlipDigit digit={m1} theme={theme} fullscreen={fullscreen} animate={animate} skin={skin} />
        <FlipDigit digit={m2} theme={theme} fullscreen={fullscreen} animate={animate} skin={skin} />

        {/* Pulsing Colon Separator */}
        <motion.div
          animate={{opacity: running && animate ? [1, 0.28, 1] : 0.85}}
          transition={{duration: 1, repeat: running && animate ? Infinity : 0, ease: 'easeInOut'}}
          className={`flex flex-col items-center justify-center ${fullscreen ? 'gap-4 sm:gap-6 px-1 sm:px-2' : 'gap-2.5 px-0.5'}`}
          aria-hidden="true"
        >
          <span
            className={`rounded-full block ${fullscreen ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-2 h-2 sm:w-2.5 sm:h-2.5'}`}
            style={{backgroundColor: dotColor}}
          />
          <span
            className={`rounded-full block ${fullscreen ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-2 h-2 sm:w-2.5 sm:h-2.5'}`}
            style={{backgroundColor: dotColor}}
          />
        </motion.div>

        <FlipDigit digit={s1} theme={theme} fullscreen={fullscreen} animate={animate} skin={skin} />
        <FlipDigit digit={s2} theme={theme} fullscreen={fullscreen} animate={animate} skin={skin} />
      </div>
    </div>
  );
};
