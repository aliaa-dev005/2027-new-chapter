import React from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ExternalLink, Pause, Play, X} from 'lucide-react';
import type {ThemeWorld} from '../types';
import type {ActiveStudyTimerState} from '../hooks/useStudyTimer';

interface FloatingStudyTimerProps {
  timer: ActiveStudyTimerState;
  theme: ThemeWorld;
  isAr: boolean;
  hidden: boolean;
  sidebarCollapsed: boolean;
  onToggleRun: () => void;
  onOpenStudy: () => void;
  onDismiss: () => void;
}

export function formatTimerMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const FloatingStudyTimer: React.FC<FloatingStudyTimerProps> = ({
  timer,
  theme,
  isAr,
  hidden,
  onToggleRun,
  onOpenStudy,
  onDismiss,
}) => {
  const show = !hidden && timer.active && timer.secondsLeft >= 0;
  const pct =
    timer.durationMin > 0
      ? Math.min(100, Math.max(0, ((timer.durationMin * 60 - timer.secondsLeft) / (timer.durationMin * 60)) * 100))
      : 0;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{opacity: 0, y: 18, scale: 0.94}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 16, scale: 0.94}}
          transition={{type: 'spring', stiffness: 420, damping: 32}}
          className="fixed bottom-20 left-3 sm:left-5 z-40 rounded-2xl p-2.5 shadow-2xl flex items-center gap-2.5 max-w-[260px]"
          style={{
            backgroundColor: theme.isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.95)',
            border: `1.5px solid ${timer.running ? theme.primary : 'var(--theme-border)'}`,
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            color: theme.isDark ? '#FFFFFF' : '#0F172A',
          }}
        >
          <button
            type="button"
            onClick={onOpenStudy}
            className="flex items-center gap-2 min-w-0 cursor-pointer text-start"
            title={isAr ? 'فتح ركن المذاكرة' : 'Open Study Corner'}
          >
            <span className="text-lg shrink-0" aria-hidden="true">{timer.emoji || '⏱️'}</span>
            <div className="min-w-0">
              <div className="font-mono text-sm font-extrabold tabular-nums leading-none" dir="ltr">
                {formatTimerMMSS(timer.secondsLeft)}
              </div>
              <div
                className="text-[10px] font-semibold truncate mt-0.5 max-w-[96px]"
                style={{color: theme.isDark ? '#CBD5E1' : '#64748B'}}
              >
                {timer.phase === 'break'
                  ? isAr ? 'استراحة قصيرة' : 'Short break'
                  : timer.label || (isAr ? 'جلسة تركيز' : 'Focus session')}
              </div>
              <div className="h-1 w-20 rounded-full overflow-hidden mt-1 bg-black/10 dark:bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{width: `${pct}%`, backgroundColor: theme.primary}}
                />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            aria-label={timer.running ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'استئناف' : 'Resume')}
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90"
            style={{
              backgroundColor: theme.primary,
              color: theme.onPrimary,
            }}
          >
            {timer.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ms-0.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenStudy}
            aria-label={isAr ? 'افتح المذاكرة' : 'Open study'}
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer opacity-75 hover:opacity-100"
            style={{
              backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.06)',
            }}
          >
            <ExternalLink className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={isAr ? 'إخفاء المؤقت' : 'Dismiss timer'}
            className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 cursor-pointer opacity-60 hover:opacity-100"
          >
            <X className="w-3 h-3" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
