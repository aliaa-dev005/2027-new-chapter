import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import type {ThemeWorld} from '../types';

export interface TourStep {
  targetId: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  emoji: string;
}

const DEFAULT_TOUR_STEPS: TourStep[] = [
  {
    targetId: 'nav-today',
    emoji: '🏠',
    titleAr: 'الرئيسية — يومك في لمحة',
    titleEn: 'Home — Your Day at a Glance',
    bodyAr: 'من هنا تتابع مواعيدك القادمة وأهم عاداتك المثبّتة، وتسجّل أي ملاحظة بصوتك في ثواني.',
    bodyEn: 'See your next upcoming event, pinned featured habits, and record voice notes in seconds.',
  },
  {
    targetId: 'nav-habits',
    emoji: '✅',
    titleAr: 'عاداتي ويومي',
    titleEn: 'My Habits & Day',
    bodyAr: 'مكان عاداتك كلها + «وضع زنقة الكلاب 🚨» وقت الامتحانات + سجل الأعذار المنفصل عن الجورنال.',
    bodyEn: 'Manage all your habits, turn on Exam Crunch Mode during exams, and view your separate Excuses Log.',
  },
  {
    targetId: 'nav-journal',
    emoji: '📔',
    titleAr: 'جورنال تفاعلي وفهرس',
    titleEn: 'Interactive Journal & Index',
    bodyAr: 'افتح دفترك وتنقل بالفهرس التفاعلي مباشرة، وارسم وأضف صورك مع حماية باس كود مخصص.',
    bodyEn: 'Flip through your notebook, jump straight to any entry via the Index, draw, and keep it locked privately.',
  },
  {
    targetId: 'nav-study',
    emoji: '✈️',
    titleAr: 'ركن المذاكرة والرحلات',
    titleEn: 'Study Corner & Flight Map',
    bodyAr: 'اختر بين خريطة الطيران أو فليب كلوك، مع 3 أوضاع تايمر وبومودورو مخصص ومقسّم المنهج الهرمي!',
    bodyEn: 'Switch between Flight Map & Flip Clock with 3 timer modes, custom Pomodoro, transit breaks & Syllabus Splitter!',
  },
  {
    targetId: 'nav-settings',
    emoji: '⚙️',
    titleAr: 'الإعدادات ومفتاح Gemini',
    titleEn: 'Settings & AI Setup',
    bodyAr: 'تقدر تغيّر الثيم، الخط، بداية الأسبوع، جدول محاضراتك، أو تضيف مفتاح Gemini المجاني من هنا في أي وقت.',
    bodyEn: 'Customize themes, fonts, week start day, class schedule, or add your free Gemini key anytime.',
  },
];

interface SpotlightTourProps {
  open: boolean;
  theme: ThemeWorld;
  isAr: boolean;
  onComplete: () => void;
}

export const SpotlightTour: React.FC<SpotlightTourProps> = ({
  open,
  theme,
  isAr,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<{top: number; left: number; width: number; height: number} | null>(null);

  const step = DEFAULT_TOUR_STEPS[stepIdx] ?? DEFAULT_TOUR_STEPS[0];

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const el =
        (document.querySelector(`[data-tour-id="${step.targetId}"]`) as HTMLElement | null);
      const mobileId = step.targetId.replace(/^nav-/, 'mobile-nav-');
      const mobileEl = document.querySelector(`[data-tour-id="${mobileId}"]`) as HTMLElement | null;
      for (const candidate of [el, mobileEl]) {
        if (!candidate) continue;
        const r = candidate.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setRect({top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12});
          return;
        }
      }
      setRect(null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, step.targetId]);

  if (!open) return null;

  const isLast = stepIdx >= DEFAULT_TOUR_STEPS.length - 1;

  return (
    <AnimatePresence>
      <motion.div
        key="spotlight-tour-backdrop"
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className="fixed inset-0 z-[10000] pointer-events-auto"
      >
        {/* Dimmed backdrop with glowing spotlight cutout */}
        {rect ? (
          <motion.div
            layout
            transition={{type: 'spring', stiffness: 320, damping: 30}}
            className="fixed rounded-2xl pointer-events-none"
            style={{
              top: Math.max(4, rect.top),
              left: Math.max(4, rect.left),
              width: rect.width,
              height: rect.height,
              boxShadow: '0 0 0 9999px rgba(9, 12, 24, 0.72), 0 0 28px rgba(255,255,255,0.45)',
              border: `2.5px solid ${theme.primary}`,
            }}
          />
        ) : (
          <div className="fixed inset-0 bg-slate-950/75" />
        )}

        {/* Friendly Floating Tooltip Card */}
        <motion.div
          key={step.targetId}
          initial={{opacity: 0, y: 12, scale: 0.96}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 8}}
          transition={{duration: 0.2}}
          className="fixed bottom-6 inset-x-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-[10001] w-auto sm:w-[400px] rounded-3xl p-5 shadow-2xl space-y-3.5"
          style={{
            backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
            color: theme.isDark ? '#F8FAFC' : '#0F172A',
            border: `2px solid ${theme.primary}`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{step.emoji}</span>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-65 tabular-nums">
                  {isAr
                    ? `جولة سريعة · ${stepIdx + 1} من ${DEFAULT_TOUR_STEPS.length}`
                    : `Quick Tour · ${stepIdx + 1} of ${DEFAULT_TOUR_STEPS.length}`}
                </div>
                <h3 className="font-display text-base font-bold leading-snug">
                  {isAr ? step.titleAr : step.titleEn}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onComplete}
              className="text-[11px] font-semibold opacity-65 hover:opacity-100 cursor-pointer shrink-0 px-2 py-1"
            >
              {isAr ? 'تخطي' : 'Skip'}
            </button>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed opacity-85">
            {isAr ? step.bodyAr : step.bodyEn}
          </p>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1">
              {DEFAULT_TOUR_STEPS.map((s, i) => (
                <span
                  key={s.targetId}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: i === stepIdx ? 18 : 6,
                    backgroundColor: i === stepIdx ? theme.primary : 'rgba(148,163,184,0.45)',
                  }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {stepIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[36px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9'}}
                >
                  {isAr ? 'السابق' : 'Back'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isLast) onComplete();
                  else setStepIdx((i) => i + 1);
                }}
                className="min-h-[36px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
              >
                {isLast ? (isAr ? 'ابدأ رحلتك ✨' : 'Start ✨') : isAr ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
