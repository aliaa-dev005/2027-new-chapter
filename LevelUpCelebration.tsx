import React, {useEffect} from 'react';
import {motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {Sparkles, X} from 'lucide-react';
import type {Language, ThemeWorld} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

export interface CelebrationEvent {
  id: string;
  emoji: string;
  kickerAr: string;
  kickerEn: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  accentColor: string;
  bonusSparks?: number;
}

interface LevelUpCelebrationProps {
  event: CelebrationEvent | null;
  language: Language;
  theme: ThemeWorld;
  onDismiss: () => void;
}

export const LevelUpCelebration: React.FC<LevelUpCelebrationProps> = ({
  event,
  language,
  theme,
  onDismiss,
}) => {
  const isAr = language === 'ar';

  useEffect(() => {
    if (!event) return;
    confetti({
      particleCount: 95,
      spread: 88,
      origin: {y: 0.55},
      colors: [event.accentColor, theme.primary, '#FDE047', '#FFFFFF'],
    });
  }, [event, theme.primary]);

  return (
    <ModalPortal open={Boolean(event)}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        onClick={onDismiss}
        className={MODAL_BACKDROP_CLASS}
      >
        <motion.div
          initial={{scale: 0.72, y: 24, opacity: 0}}
          animate={{scale: 1, y: 0, opacity: 1}}
          exit={{scale: 0.9, y: 12, opacity: 0}}
          transition={{type: 'spring', stiffness: 360, damping: 24}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 sm:p-7 w-full max-w-sm text-center space-y-4 relative`}
          style={{
            border: `2px solid ${event?.accentColor ?? theme.primary}88`,
            boxShadow: `0 20px 60px ${event?.accentColor ?? theme.primary}40`,
          }}
        >
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close"
              className="absolute top-3.5 end-3.5 p-1.5 rounded-xl opacity-60 hover:opacity-100 cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              <X className="w-4 h-4" />
            </button>

            <motion.div
              animate={{scale: [1, 1.18, 1], rotate: [0, -6, 6, 0]}}
              transition={{duration: 0.8, ease: 'easeInOut'}}
              className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-5xl shadow-lg"
              style={{backgroundColor: `${event?.accentColor ?? theme.primary}22`}}
            >
              {event?.emoji}
            </motion.div>

            <div className="space-y-1">
              <div className="text-[11px] font-bold tracking-wide" style={{color: event?.accentColor ?? theme.primary}}>
                {isAr ? event?.kickerAr : event?.kickerEn}
              </div>
              <h3 className="font-display text-2xl font-bold">
                {isAr ? event?.titleAr : event?.titleEn}
              </h3>
              <p className="text-sm leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                {isAr ? event?.subtitleAr : event?.subtitleEn}
              </p>
            </div>

            {event?.bonusSparks && event.bonusSparks > 0 && (
              <div
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-2xl text-xs font-bold tabular-nums mx-auto"
                style={{backgroundColor: `${event.accentColor}22`, color: event.accentColor}}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+{event.bonusSparks} {isAr ? 'شرارة هدية!' : 'bonus Sparks!'}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="w-full min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer"
            >
              {isAr ? 'يا سلام! متابعة الرحلة ✨' : 'Yay! Keep going ✨'}
            </button>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
