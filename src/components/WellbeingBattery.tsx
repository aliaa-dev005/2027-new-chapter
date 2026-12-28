import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {BatteryCharging, HelpCircle, Sparkles, X} from 'lucide-react';
import type {Gender, Language, ThemeWorld, WellbeingBattery as BatteryState, WellbeingCellKey} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface WellbeingBatteryProps {
  battery: BatteryState;
  language: Language;
  gender: Gender;
  theme: ThemeWorld;
  onRateCell: (cell: WellbeingCellKey, score: number) => void;
}

interface BatteryCellDef {
  key: WellbeingCellKey;
  emoji: string;
  labelAr: string;
  labelEn: string;
  baseColor: string;
  fallbacks: string[];
  lowExampleAr: string;
  lowExampleEn: string;
  tipArMale: string;
  tipArFemale: string;
  tipEn: string;
}

const CELLS: BatteryCellDef[] = [
  {
    key: 'physical',
    emoji: '💪',
    labelAr: 'الجسدي',
    labelEn: 'Physical',
    baseColor: '#EF4444', // Red
    fallbacks: ['#F97316', '#EC4899', '#14B8A6'], // Coral/Orange if theme is Red
    lowExampleAr: 'نوم قليل، جسمك مكسر أو مرهق',
    lowExampleEn: 'Poor sleep, body aches, or drained',
    tipArMale: 'جسمك محتاج رعاية سريعة: اشرب كوباية مية واعمل تمدد خفيف دقيقتين.',
    tipArFemale: 'جسمك محتاج رعاية سريعة: اشربي كوباية مية واعملي تمدد خفيف دقيقتين.',
    tipEn: 'Your body needs a quick recharge: drink water and stretch for 2 minutes.',
  },
  {
    key: 'emotional',
    emoji: '💗',
    labelAr: 'النفسي والانفعالي',
    labelEn: 'Emotional',
    baseColor: '#3B82F6', // Blue
    fallbacks: ['#6366F1', '#0D9488', '#EC4899'], // Indigo/Teal if theme is Blue
    lowExampleAr: 'مضغوط، متوتر، أو قلبك تقيل',
    lowExampleEn: 'Stressed, anxious, or feeling heavy',
    tipArMale: 'نفسيتك محتاجة هدنة: خد 3 أنفاس عميقة واكتب سطر واحد عن اللي مضايقك.',
    tipArFemale: 'نفسيتك محتاجة هدنة: خدي 3 أنفاس عميقة واكتبي سطر واحد عن اللي مضايقك.',
    tipEn: 'Give your mind a soft pause: take 3 slow breaths and jot down one honest line.',
  },
  {
    key: 'social',
    emoji: '🤝',
    labelAr: 'الاجتماعي',
    labelEn: 'Social',
    baseColor: '#10B981', // Green
    fallbacks: ['#14B8A6', '#84CC16', '#F97316'],
    lowExampleAr: 'حاسس بوحدة أو قعدت كتير لوحدك',
    lowExampleEn: 'Feeling isolated or craving real company',
    tipArMale: 'ابعت رسالة خفيفة لصاحب أو حد من البيت بتستريحله في الكلام.',
    tipArFemale: 'ابعتي رسالة خفيفة لصاحبتك أو حد من البيت بتستريحيله في الكلام.',
    tipEn: 'Send a quick warm text to a friend or family member who feels like home.',
  },
  {
    key: 'mental',
    emoji: '🧠',
    labelAr: 'المعرفي',
    labelEn: 'Cognitive',
    baseColor: '#EAB308', // Yellow
    fallbacks: ['#F59E0B', '#D97706', '#65A30D'],
    lowExampleAr: 'دماغك مشوشة ومش قادر تركز',
    lowExampleEn: 'Brain fog, scattered, or hard to focus',
    tipArMale: 'اقفل كل التابات وريح عينيك ودماغك 5 دقايق من غير أي تفكير.',
    tipArFemale: 'اقفلي كل التابات وريحي عينيك ودماغك 5 دقايق من غير أي تفكير.',
    tipEn: 'Close the extra tabs and let your brain idle for 5 quiet minutes.',
  },
  {
    key: 'values',
    emoji: '🌿',
    labelAr: 'القيمي والمعنوي',
    labelEn: 'Spiritual',
    baseColor: '#8B5CF6', // Purple
    fallbacks: ['#D946EF', '#EC4899', '#6366F1'],
    lowExampleAr: 'فاقد الشغف أو حاسس إن اليوم مالوش معنى',
    lowExampleEn: 'Disconnected or running on autopilot',
    tipArMale: 'خد دقيقة هدوء وافتكر حاجة واحدة حلوة ممتن لها النهاردة.',
    tipArFemale: 'خدي دقيقة هدوء وافتكري حاجة واحدة حلوة ممتنة لها النهاردة.',
    tipEn: 'Pause for a quiet minute and recall one small thing you are grateful for today.',
  },
  {
    key: 'digital',
    emoji: '📵',
    labelAr: 'الرقمي',
    labelEn: 'Digital',
    baseColor: '#38BDF8', // Baby Blue
    fallbacks: ['#06B6D4', '#2DD4BF', '#818CF8'],
    lowExampleAr: 'دماغك سخنت من السكرول والشاشات',
    lowExampleEn: 'Screen-overloaded from endless scrolling',
    tipArMale: 'الشاشات سحبت طاقتك: سيب الموبايل في أوضة تانية 20 دقيقة.',
    tipArFemale: 'الشاشات سحبت طاقتك: سيبي الموبايل في أوضة تانية 20 دقيقة.',
    tipEn: 'Screens drained your focus: park your phone in another room for 20 minutes.',
  },
];

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/** Perceptual RGB distance (redmean formula) for accurate color-clash detection */
function colorDistance(hexA: string, hexB: string): number {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const rMean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
  );
}

function getReadableText(hex: string): string {
  const [r, g, b] = parseHex(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

const THEME_CLASH_THRESHOLD = 135;

export function resolveCellColors(themePrimary: string): Record<WellbeingCellKey, string> {
  const used: string[] = [themePrimary];
  const result = {} as Record<WellbeingCellKey, string>;

  for (const cell of CELLS) {
    const candidates = [cell.baseColor, ...cell.fallbacks];
    let picked = cell.baseColor;

    // Pick the first color that avoids clashing with the active theme AND already assigned cells
    const cleanPick = candidates.find(
      (c) =>
        colorDistance(c, themePrimary) >= THEME_CLASH_THRESHOLD &&
        used.every((u) => colorDistance(c, u) >= 75)
    );
    if (cleanPick) {
      picked = cleanPick;
    } else {
      const themeSafePick = candidates.find((c) => colorDistance(c, themePrimary) >= THEME_CLASH_THRESHOLD);
      picked = themeSafePick || cell.fallbacks[0] || cell.baseColor;
    }
    used.push(picked);
    result[cell.key] = picked;
  }

  return result;
}

export const WellbeingBattery: React.FC<WellbeingBatteryProps> = ({
  battery,
  language,
  gender,
  theme,
  onRateCell,
}) => {
  const isAr = language === 'ar';
  const isF = gender === 'female';
  const [showScoreGuide, setShowScoreGuide] = useState(false);

  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;
  const cellColors = useMemo(() => resolveCellColors(theme.primary), [theme.primary]);

  const totalScore = CELLS.reduce((sum, cell) => sum + Math.min(6, Math.max(1, battery[cell.key] ?? 3)), 0);
  const avgScore = totalScore / CELLS.length;
  const avgPct = Math.round((totalScore / (CELLS.length * 6)) * 100);
  const filledOverallSegments = Math.max(1, Math.min(6, Math.round(avgScore)));

  const lowCells = CELLS.filter((cell) => (battery[cell.key] ?? 3) <= 2);

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
    >
      {/* Header + Overall Mood Battery (colored with Active App Theme Color) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{backgroundColor: theme.primary, color: theme.onPrimary}}
            >
              <BatteryCharging className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold">
                  {isAr ? 'طاقتك عاملة إيه النهاردة؟' : '6-Cell Wellbeing Battery'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowScoreGuide(true)}
                  aria-label={isAr ? 'دليل تقييم البطارية من 1 إلى 6' : 'Battery 1-6 Rating Guide'}
                  title={isAr ? 'إزاي أقيّم كل خلية؟' : 'How do I rate each cell?'}
                  className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                    color: labelAccent,
                    border: `1px solid rgba(${theme.primaryRgb}, 0.32)`,
                  }}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'اضغط مباشرة على أي مستوى من 1 لـ 6 · كل لون مستقل عن لون الثيم'
                  : 'Tap any level from 1 to 6 · each cell keeps its own clear color'}
              </p>
            </div>
          </div>

          <div
            className="px-3.5 py-1.5 rounded-2xl text-sm font-bold tabular-nums flex items-center gap-1.5"
            style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
          >
            <span>⚡</span>
            <span>{avgPct}%</span>
          </div>
        </div>

        {/* Overall Mood Battery Bar — Uses Active Theme Primary Color */}
        <div
          className="rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
          style={{
            backgroundColor: `rgba(${theme.primaryRgb}, 0.10)`,
            border: `1.5px solid rgba(${theme.primaryRgb}, 0.32)`,
          }}
        >
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-lg">🔋</span>
            <div>
              <div className="text-xs font-bold" style={{color: labelAccent}}>
                {isAr ? 'المزاج والطاقة العامة' : 'Overall Mood Battery'}
              </div>
              <div className="text-[10px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                {avgScore.toFixed(1)} / 6 · {avgPct}%
              </div>
            </div>
          </div>
          <div className="flex-1 flex items-center gap-1">
            <div
              className="flex-1 h-7 rounded-xl p-1 flex items-center gap-1"
              style={{
                border: `2px solid ${theme.primary}`,
                backgroundColor: 'var(--theme-glass-strong)',
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((seg) => {
                const filled = seg <= filledOverallSegments;
                return (
                  <motion.div
                    key={seg}
                    initial={false}
                    animate={{opacity: filled ? 1 : 0.16, scaleY: filled ? 1 : 0.72}}
                    transition={{type: 'spring', stiffness: 360, damping: 28}}
                    className="flex-1 h-full rounded-md"
                    style={{backgroundColor: theme.primary}}
                  />
                );
              })}
            </div>
            <div
              className="w-1.5 h-3.5 rounded-e-sm shrink-0"
              style={{backgroundColor: theme.primary, opacity: 0.9}}
            />
          </div>
        </div>
      </div>

      {/* 6 Distinct Color-Coded Interactive Battery Cells */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CELLS.map((cell) => {
          const score = Math.max(1, Math.min(6, battery[cell.key] ?? 3));
          const cellColor = cellColors[cell.key];
          const activeBtnText = getReadableText(cellColor);
          const isLow = score <= 2;

          return (
            <motion.div
              key={cell.key}
              whileHover={{y: -2}}
              className="rounded-2xl p-3 flex flex-col justify-between gap-2.5 relative transition-all"
              style={{
                backgroundColor: 'var(--theme-soft)',
                border: isLow
                  ? `1.5px solid ${cellColor}`
                  : `1px solid ${cellColor}45`,
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xl leading-none">{cell.emoji}</span>
                <span
                  className="text-xs font-bold tabular-nums px-1.5 py-0.5 rounded-lg"
                  style={{
                    backgroundColor: `${cellColor}22`,
                    color: theme.isDark ? '#FFFFFF' : '#0F172A',
                    border: `1px solid ${cellColor}55`,
                  }}
                >
                  {score}/6
                </span>
              </div>

              {/* Battery housing with 6 direct-click segmented bars */}
              <div className="flex items-center gap-0.5">
                <div
                  className="flex-1 h-8 rounded-lg p-1 flex items-center gap-0.5"
                  style={{
                    border: `1.8px solid ${cellColor}`,
                    backgroundColor: 'var(--theme-glass-strong)',
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((seg) => {
                    const filled = seg <= score;
                    return (
                      <motion.button
                        key={seg}
                        type="button"
                        onClick={() => onRateCell(cell.key, seg)}
                        aria-label={`${isAr ? cell.labelAr : cell.labelEn}: ${seg}/6`}
                        initial={false}
                        animate={{
                          opacity: filled ? 1 : 0.16,
                          scaleY: filled ? 1 : 0.72,
                        }}
                        whileTap={{scale: 0.9}}
                        transition={{type: 'spring', stiffness: 420, damping: 28}}
                        className="flex-1 h-full rounded-[3px] cursor-pointer"
                        style={{backgroundColor: cellColor}}
                      />
                    );
                  })}
                </div>
                <div
                  className="w-1 h-3 rounded-e-sm shrink-0"
                  style={{backgroundColor: cellColor, opacity: 0.9}}
                />
              </div>

              <div className="text-[11px] font-bold truncate text-center flex items-center justify-center gap-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{backgroundColor: cellColor}}
                />
                <span className="truncate">{isAr ? cell.labelAr : cell.labelEn}</span>
              </div>

              {/* Direct 1-6 tap buttons */}
              <div className="flex items-center justify-between gap-0.5 pt-0.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onRateCell(cell.key, n)}
                    className="flex-1 h-5 rounded-md text-[9px] font-bold tabular-nums cursor-pointer transition-all"
                    style={{
                      backgroundColor: score === n ? cellColor : 'transparent',
                      color: score === n ? activeBtnText : 'var(--theme-muted)',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Gentle Recharge Suggestions when any cell is low (1 or 2) */}
      <AnimatePresence>
        {lowCells.length > 0 && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            className="overflow-hidden"
          >
            <div
              className="rounded-2xl p-3.5 space-y-2"
              style={{
                backgroundColor: 'rgba(251, 133, 0, 0.12)',
                border: '1px solid rgba(251, 133, 0, 0.32)',
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{color: '#C95F00'}}>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? 'اقتراحات شحن سريعة الآن' : 'Quick Recharge Ideas'}</span>
              </div>
              <div className="space-y-1.5">
                {lowCells.slice(0, 2).map((cell) => (
                  <p key={cell.key} className="text-xs leading-relaxed flex items-start gap-2">
                    <span className="shrink-0">{cell.emoji}</span>
                    <span>{isAr ? (isF ? cell.tipArFemale : cell.tipArMale) : cell.tipEn}</span>
                  </p>
                ))}
              </div>
              <p className="text-[11px] font-semibold pt-1 border-t" style={{color: '#C95F00', borderColor: 'rgba(251, 133, 0, 0.22)'}}>
                {isAr
                  ? '✓ اتضافت خطوة الشحن تلقائياً في مهام النهاردة'
                  : '✓ Recharge task auto-added to Today’s Tasks'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1-to-6 Rating Guide Modal */}
      <ModalPortal open={showScoreGuide}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowScoreGuide(false)}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.94, y: 16}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.94, y: 16}}
            transition={{type: 'spring', stiffness: 360, damping: 28}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <span>🔋</span>
                <span>{isAr ? 'إزاي أقيّم البطارية من 1 لـ 6؟' : 'How to Rate Each Battery (1–6)'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowScoreGuide(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'اعتبرها زي مؤشر البنزين في العربية: لو فضلت تدوس وإنت على الأحمر هتفصل وتتحرق. الفحص السريع ده بيقولك أنهي خزان محتاج شحن النهاردة.'
                : 'Think of it like a car fuel gauge: keeping your foot on the gas when the tank is empty leads to burnout. A quick check tells you which tank needs topping up today.'}
            </p>

            <div className="space-y-2.5 text-xs">
              <div
                className="rounded-2xl p-3 space-y-0.5"
                style={{backgroundColor: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)'}}
              >
                <div className="font-bold text-rose-600 dark:text-rose-400">
                  {isAr ? '1 – 2 · واطي (محتاج راحة)' : '1 – 2 · Low (Needs Care)'}
                </div>
                <p className="leading-relaxed">
                  {isAr
                    ? 'مرهق، فاصل، حاسس بوحدة، أو دماغك سخنت من الشاشات والسكرول. اختار خطوة راحة صغيرة النهاردة.'
                    : 'Exhausted, isolated, stressed, or screen-overloaded. Pick one small pause today.'}
                </p>
              </div>
              <div
                className="rounded-2xl p-3 space-y-0.5"
                style={{backgroundColor: 'rgba(234, 179, 8, 0.14)', border: '1px solid rgba(234, 179, 8, 0.38)'}}
              >
                <div className="font-bold text-amber-700 dark:text-amber-300">
                  {isAr ? '3 – 4 · متوسط (ماشي الحال)' : '3 – 4 · Medium (Holding Steady)'}
                </div>
                <p className="leading-relaxed">
                  {isAr
                    ? 'كويس وشغّال بس مش في أحسن حالاتك. حافظ على ريتمك الطبيعي من غير ما تضغط زيادة.'
                    : 'Doing okay and getting through the day. Keep a steady pace without forcing extra.'}
                </p>
              </div>
              <div
                className="rounded-2xl p-3 space-y-0.5"
                style={{backgroundColor: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)'}}
              >
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  {isAr ? '5 – 6 · عالي (مشحون تمام)' : '5 – 6 · High (Well-Charged)'}
                </div>
                <p className="leading-relaxed">
                  {isAr
                    ? 'نايم كويس، بالك رايق، وعندك طاقة حلوة تنجز وتستمتع بيومك.'
                    : 'Well-rested, clear-headed, and energized to enjoy your day and tackle goals.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowScoreGuide(false)}
              className="w-full min-h-[42px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer"
            >
              {isAr ? 'فهمت!' : 'Got it!'}
            </button>
          </motion.div>
        </motion.div>
      </ModalPortal>
    </motion.section>
  );
};
