import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Check, Flame, Palette, Plus, Share2, Trophy, X} from 'lucide-react';
import type {
  AppState,
  HabitFruit,
  Milestone,
  ThemeWorld,
} from '../types';
import type {StoryCardData} from './StoryCardModal';
import {t} from '../i18n';
import {MOOD_META} from '../themes';
import {HabitFruitsCard} from './HabitFruitsCard';
import {ChapterGarden} from './ChapterGarden';
import {HabitImpactTimeline} from './HabitImpactTimeline';
import {SubjectBreakdownCard} from './SubjectBreakdownCard';
import {
  HABIT_COLOR_PRESETS,
  darkenHex,
  getContrastingTextColor,
  hexToRgbTuple,
} from '../utils/colorUtils';
import {computeProgression, getTotalFocusMiles, getVisitedCountryIds} from '../data/gamification';

interface YearViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onAddMilestone: (m: Omit<Milestone, 'id' | 'done'>) => void;
  onToggleMilestone: (id: string) => void;
  onAddHabitFruit: (fruit: Omit<HabitFruit, 'id' | 'createdAt'>) => void;
  onDeleteHabitFruit: (id: string) => void;
  onOpenStory: (card: StoryCardData) => void;
  onSetHabitColor: (habitKey: string, color: string) => void;
  onOpenJournalDate?: (dateISO: string) => void;
}

interface YearTab {
  key: string;
  label: string;
  emoji: string;
  type: 'mood' | 'starter' | 'supplements' | 'custom';
  target?: number;
  unit?: string;
  color: string;
}

const DEFAULT_STARTER_COLORS: Record<string, string> = {
  water: '#0EA5E9',
  quran: '#10B981',
  steps: '#F59E0B',
  supplements: '#8B5CF6',
};

function readableAccent(hex: string, isDark: boolean): string {
  if (isDark) return hex;
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.72 ? darkenHex(hex, 0.72) : hex;
}

export const YearView: React.FC<YearViewProps> = ({
  state,
  theme,
  todayISO,
  onAddMilestone,
  onToggleMilestone,
  onAddHabitFruit,
  onDeleteHabitFruit,
  onOpenStory,
  onSetHabitColor,
  onOpenJournalDate,
}) => {
  const c = t(state.language);
  const isAr = state.language === 'ar';
  const year = new Date().getFullYear();
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [activeTab, setActiveTab] = useState<string>('mood');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [newMilestone, setNewMilestone] = useState('');
  const [showColorPopover, setShowColorPopover] = useState(false);
  const colorPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showColorPopover) return;
    const onOutside = (e: PointerEvent) => {
      if (colorPopoverRef.current && !colorPopoverRef.current.contains(e.target as Node)) {
        setShowColorPopover(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowColorPopover(false);
    };
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [showColorPopover]);

  const savedColors = state.habitColors || {};

  const tabs: YearTab[] = useMemo(() => {
    const list: YearTab[] = [];
    if (state.enabledModules.moodAndSafeSentence) {
      list.push({
        key: 'mood',
        label: isAr ? 'المود العام' : 'Overall Mood',
        emoji: '🎨',
        type: 'mood',
        color: theme.primary,
      });
    }
    if (state.enabledStarterHabits.includes('water')) {
      list.push({
        key: 'water',
        label: c.water,
        emoji: '💧',
        type: 'starter',
        target: 8,
        unit: isAr ? 'كوب' : 'cups',
        color: savedColors.water || DEFAULT_STARTER_COLORS.water,
      });
    }
    if (state.enabledStarterHabits.includes('quran')) {
      list.push({
        key: 'quran',
        label: c.quran,
        emoji: '🌙',
        type: 'starter',
        target: 4,
        unit: isAr ? 'صفحة' : 'pages',
        color: savedColors.quran || DEFAULT_STARTER_COLORS.quran,
      });
    }
    if (state.enabledStarterHabits.includes('steps')) {
      list.push({
        key: 'steps',
        label: c.movement,
        emoji: '👟',
        type: 'starter',
        target: 8000,
        unit: isAr ? 'خطوة' : 'steps',
        color: savedColors.steps || DEFAULT_STARTER_COLORS.steps,
      });
    }
    if (state.enabledModules.supplements && state.supplementsList.length > 0) {
      list.push({
        key: 'supplements',
        label: c.supplements,
        emoji: '💊',
        type: 'supplements',
        target: state.supplementsList.length,
        unit: isAr ? 'جرعة' : 'doses',
        color: savedColors.supplements || DEFAULT_STARTER_COLORS.supplements,
      });
    }
    state.customHabits.forEach((h, idx) => {
      list.push({
        key: `custom:${h.id}`,
        label: isAr ? h.nameAr : h.nameEn,
        emoji: h.emoji,
        type: 'custom',
        target: Math.max(1, h.target),
        unit: isAr ? h.unitAr : h.unitEn,
        color: h.color || HABIT_COLOR_PRESETS[idx % HABIT_COLOR_PRESETS.length],
      });
    });
    if (list.length === 0) {
      list.push({
        key: 'mood',
        label: isAr ? 'نظرة عامة' : 'Overview',
        emoji: '✨',
        type: 'mood',
        color: theme.primary,
      });
    }
    return list;
  }, [
    state.enabledModules.moodAndSafeSentence,
    state.enabledModules.supplements,
    state.enabledStarterHabits,
    state.supplementsList.length,
    state.customHabits,
    savedColors,
    theme.primary,
    isAr,
    c,
  ]);

  const currentTab = tabs.find((tb) => tb.key === activeTab) ?? tabs[0];
  const isHabitTab = currentTab.type !== 'mood';
  const activeHex = isHabitTab ? currentTab.color : theme.primary;
  const activeRgb = isHabitTab ? hexToRgbTuple(activeHex) : theme.primaryRgb;
  const activeTextAccent = isHabitTab ? readableAccent(activeHex, Boolean(theme.isDark)) : labelAccent;

  const getValueForDay = (iso: string, tab: YearTab): {val: number; ratio: number} => {
    const h = state.dailyHabits[iso];
    if (!h) return {val: 0, ratio: 0};
    if (tab.key === 'water') return {val: h.water, ratio: Math.min(1, h.water / 8)};
    if (tab.key === 'quran') return {val: h.quranPages, ratio: Math.min(1, h.quranPages / 4)};
    if (tab.key === 'steps') return {val: h.steps, ratio: Math.min(1, h.steps / 8000)};
    if (tab.key === 'supplements') {
      const target = Math.max(1, state.supplementsList.length);
      const count = h.supplements?.length ?? 0;
      return {val: count, ratio: Math.min(1, count / target)};
    }
    if (tab.type === 'custom') {
      const id = tab.key.replace('custom:', '');
      const val = h.custom?.[id] ?? 0;
      const target = Math.max(1, tab.target || 1);
      return {val, ratio: Math.min(1, val / target)};
    }
    return {val: 0, ratio: 0};
  };

  const getHabitColor = (ratio: number, habitColor: string): string => {
    const baseRgb = hexToRgbTuple(habitColor);
    if (ratio <= 0) return 'var(--theme-soft)';
    if (ratio < 0.35) return `rgba(${baseRgb}, 0.28)`;
    if (ratio < 0.7) return `rgba(${baseRgb}, 0.54)`;
    if (ratio < 1) return `rgba(${baseRgb}, 0.78)`;
    return habitColor;
  };

  // Full 12 months × up to 31 days "Year in Pixels" grid
  const months = Array.from({length: 12}, (_, m) => {
    const label = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {month: 'short'}).format(
      new Date(year, m, 1)
    );
    const days = new Date(year, m + 1, 0).getDate();
    return {m, label, days};
  });

  // Compute yearly stats for the active habit tab
  const habitYearlyStats = useMemo(() => {
    if (currentTab.type === 'mood') return null;
    let totalCompleted = 0;
    let activeDays = 0;
    let currentRun = 0;
    let longestRun = 0;

    for (let m = 0; m < 12; m++) {
      const days = new Date(year, m + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const iso = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const {ratio} = getValueForDay(iso, currentTab);
        if (ratio > 0) activeDays += 1;
        if (ratio >= 1) {
          totalCompleted += 1;
          currentRun += 1;
          if (currentRun > longestRun) longestRun = currentRun;
        } else {
          currentRun = 0;
        }
      }
    }
    return {totalCompleted, activeDays, longestRun};
  }, [currentTab, state.dailyHabits, state.supplementsList.length, year]);

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestone.trim()) return;
    onAddMilestone({
      titleAr: newMilestone.trim(),
      titleEn: newMilestone.trim(),
      date: todayISO,
      emoji: theme.emojis[0] || '🎯',
    });
    setNewMilestone('');
  };

  const loggedDaysCount = Object.keys(state.moodByDate).filter((d) => d.startsWith(`${year}-`)).length;

  const habitFruitOptions = tabs
    .filter((tb) => tb.type !== 'mood')
    .map((tb) => ({key: tb.key, label: tb.label, emoji: tb.emoji}));

  return (
    <div className="space-y-6 pb-28">
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
        style={
          isHabitTab
            ? {borderColor: `rgba(${activeRgb}, 0.36)`}
            : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">
              {c.yearTitle} — {year}
            </h1>
            <p className="text-xs mt-0.5 tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              {currentTab.type === 'mood' ? (
                <span>
                  {loggedDaysCount} {isAr ? 'يوم مسجّل بمشاعره' : 'days painted'} · {state.passportStamps.length}{' '}
                  {isAr ? 'أختام سفر' : 'passport stamps'}
                </span>
              ) : (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                    style={{backgroundColor: activeHex}}
                  />
                  <span className="font-semibold" style={{color: activeTextAccent}}>
                    {currentTab.emoji} {currentTab.label}
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedDay && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-xs font-semibold tabular-nums" style={{color: activeTextAccent}}>
                  {selectedDay} ·{' '}
                  {currentTab.type === 'mood'
                    ? state.moodByDate[selectedDay]
                      ? `${MOOD_META[state.moodByDate[selectedDay]].emoji} ${
                          isAr
                            ? MOOD_META[state.moodByDate[selectedDay]].labelAr
                            : MOOD_META[state.moodByDate[selectedDay]].labelEn
                        }`
                      : isAr
                        ? 'غير مسجل'
                        : 'Unlogged'
                    : (() => {
                        const {val} = getValueForDay(selectedDay, currentTab);
                        return `${val} / ${currentTab.target || 1} ${currentTab.unit || ''}`;
                      })()}
                </div>
                {onOpenJournalDate && (
                  <button
                    type="button"
                    onClick={() => onOpenJournalDate(selectedDay)}
                    className="min-h-[28px] px-2.5 rounded-xl text-[11px] font-bold theme-btn-primary cursor-pointer"
                  >
                    {isAr ? 'افتح صفحة اليوم 📔' : 'Open Day Page 📔'}
                  </button>
                )}
              </div>
            )}

            {/* Direct Color Swatch Button for Active Habit */}
            {isHabitTab && (
              <div ref={colorPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => setShowColorPopover((v) => !v)}
                  aria-label={isAr ? 'تغيير لون العادة' : 'Change habit color'}
                  title={isAr ? 'تغيير لون العادة' : 'Change habit color'}
                  className="min-h-[38px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: `rgba(${activeRgb}, 0.14)`,
                    color: activeTextAccent,
                    border: `1.5px solid rgba(${activeRgb}, 0.42)`,
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/80 shadow-sm shrink-0"
                    style={{backgroundColor: activeHex}}
                  />
                  <Palette className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{isAr ? 'اللون' : 'Color'}</span>
                </button>

                <AnimatePresence>
                  {showColorPopover && (
                    <motion.div
                      initial={{opacity: 0, y: -6, scale: 0.96}}
                      animate={{opacity: 1, y: 0, scale: 1}}
                      exit={{opacity: 0, y: -4, scale: 0.96}}
                      transition={{duration: 0.15}}
                      className="glass-surface-strong absolute top-full end-0 mt-2 z-30 w-56 rounded-2xl p-3 shadow-2xl space-y-2.5"
                      style={{border: `1.5px solid rgba(${activeRgb}, 0.35)`}}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold">
                          {isAr ? `لون «${currentTab.label}»` : `${currentTab.label} Color`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowColorPopover(false)}
                          className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                          aria-label="Close"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {HABIT_COLOR_PRESETS.map((hex) => {
                          const isCurrent = activeHex.toLowerCase() === hex.toLowerCase();
                          return (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => {
                                onSetHabitColor(currentTab.key, hex);
                                setShowColorPopover(false);
                              }}
                              aria-label={hex}
                              className="h-8 rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95"
                              style={{
                                backgroundColor: hex,
                                outline: isCurrent ? '2.5px solid var(--theme-ink)' : 'none',
                                outlineOffset: 1,
                              }}
                            >
                              {isCurrent && (
                                <Check
                                  className="w-3.5 h-3.5"
                                  style={{color: getContrastingTextColor(hex)}}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <label className="flex items-center justify-between gap-2 pt-1 border-t border-black/10 dark:border-white/10 text-[11px] font-semibold cursor-pointer">
                        <span>{isAr ? 'أو اختار لون تاني:' : 'Custom color:'}</span>
                        <input
                          type="color"
                          value={activeHex}
                          onChange={(e) => onSetHabitColor(currentTab.key, e.target.value)}
                          className="w-8 h-6 rounded cursor-pointer border-0 bg-transparent"
                        />
                      </label>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                onOpenStory({
                  kind: 'year',
                  badge: isAr ? `ملخص ${year}` : `${year} Wrapped`,
                  heroEmoji: currentTab.emoji,
                  title:
                    currentTab.type === 'mood'
                      ? isAr
                        ? `رحلتي في ${year}`
                        : `My ${year} in Pixels`
                      : `${currentTab.label}`,
                  subtitle: isAr
                    ? 'كل خطوة صغيرة بتبني سنة أجمل ✨'
                    : 'Every small step paints a brighter year ✨',
                  stats:
                    habitYearlyStats !== null
                      ? [
                          {label: isAr ? 'أيام مكتملة' : 'Full Days', value: String(habitYearlyStats.totalCompleted), emoji: '🏆'},
                          {label: isAr ? 'أطول سلسلة' : 'Best Streak', value: `${habitYearlyStats.longestRun}d`, emoji: '🔥'},
                          {label: isAr ? 'أيام المحاولة' : 'Active', value: String(habitYearlyStats.activeDays), emoji: '✨'},
                        ]
                      : [
                          {label: isAr ? 'أيام مسجلة' : 'Days Logged', value: String(loggedDaysCount), emoji: '🎨'},
                          {label: isAr ? 'سلسلة الآن' : 'Streak', value: `${state.streakCount}d`, emoji: '🔥'},
                          {label: isAr ? 'أختام سفر' : 'Stamps', value: String(state.passportStamps.length), emoji: '✈️'},
                        ],
                  highlights: state.milestones
                    .filter((m) => m.done)
                    .slice(0, 3)
                    .map((m) => `${m.emoji} ${isAr ? m.titleAr : m.titleEn}`),
                  footerNote: isAr ? 'فخور بكل يوم حاولت فيه 💛' : 'Proud of every single day you showed up 💛',
                })
              }
              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: isHabitTab ? `rgba(${activeRgb}, 0.14)` : 'var(--theme-soft)',
                color: activeTextAccent,
              }}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'مشاركة كـ ستوري ✨' : 'Share Story ✨'}</span>
            </button>
          </div>
        </div>

        {/* Multi-Tab Filter Bar (المود العام + Every Tracked Habit with strict per-habit color badge) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((tab) => {
            const active = currentTab.key === tab.key;
            const tabHex = tab.type === 'mood' ? theme.primary : tab.color;
            const tabRgb = tab.type === 'mood' ? theme.primaryRgb : hexToRgbTuple(tabHex);
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSelectedDay(null);
                  setShowColorPopover(false);
                }}
                className="min-h-[40px] px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                style={{
                  backgroundColor: active ? tabHex : 'var(--theme-soft)',
                  color: active ? getContrastingTextColor(tabHex) : 'var(--theme-ink)',
                  border: active
                    ? `1.5px solid ${tabHex}`
                    : tab.type !== 'mood'
                      ? `1.5px solid rgba(${tabRgb}, 0.35)`
                      : '1.5px solid transparent',
                  boxShadow: active ? `0 6px 16px rgba(${tabRgb}, 0.34)` : 'none',
                }}
              >
                {tab.type !== 'mood' && !active && (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{backgroundColor: tabHex}}
                  />
                )}
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Yearly Habit Stats Strip strictly tinted with that habit's custom color */}
        {habitYearlyStats && (
          <div className="grid grid-cols-3 gap-3">
            <div
              className="rounded-2xl p-3 text-center"
              style={{
                backgroundColor: `rgba(${activeRgb}, 0.11)`,
                border: `1px solid rgba(${activeRgb}, 0.25)`,
              }}
            >
              <div
                className="flex items-center justify-center gap-1 text-lg font-bold tabular-nums"
                style={{color: activeTextAccent}}
              >
                <Trophy className="w-4 h-4" />
                <span>{habitYearlyStats.totalCompleted}</span>
              </div>
              <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'أيام مكتملة 100%' : 'Full Days'}
              </div>
            </div>
            <div
              className="rounded-2xl p-3 text-center"
              style={{
                backgroundColor: `rgba(${activeRgb}, 0.11)`,
                border: `1px solid rgba(${activeRgb}, 0.25)`,
              }}
            >
              <div
                className="flex items-center justify-center gap-1 text-lg font-bold tabular-nums"
                style={{color: activeTextAccent}}
              >
                <Flame className="w-4 h-4" />
                <span>{habitYearlyStats.longestRun}</span>
              </div>
              <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'أطول سلسلة (أيام)' : 'Longest Streak'}
              </div>
            </div>
            <div
              className="rounded-2xl p-3 text-center"
              style={{
                backgroundColor: `rgba(${activeRgb}, 0.11)`,
                border: `1px solid rgba(${activeRgb}, 0.25)`,
              }}
            >
              <div className="text-lg font-bold tabular-nums" style={{color: activeTextAccent}}>
                {habitYearlyStats.activeDays}
              </div>
              <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'إجمالي أيام المحاولة' : 'Active Days'}
              </div>
            </div>
          </div>
        )}

        {/* Scrollable 365-Day Year in Pixels */}
        <div className="overflow-x-auto no-scrollbar pb-2">
          <div className="grid grid-cols-12 gap-1.5 min-w-[560px]">
            {months.map(({m, label, days}) => (
              <div key={m} className="space-y-1.5">
                <div className="text-[11px] font-semibold text-center" style={{color: 'var(--theme-muted)'}}>
                  {label}
                </div>
                <div className="flex flex-col gap-1">
                  {Array.from({length: days}, (_, i) => {
                    const day = i + 1;
                    const iso = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const color =
                      currentTab.type === 'mood'
                        ? state.frozenDates.includes(iso)
                          ? '#72EFDD'
                          : state.moodByDate[iso]
                            ? theme.moodPalette[state.moodByDate[iso]]
                            : 'var(--theme-soft)'
                        : getHabitColor(getValueForDay(iso, currentTab).ratio, activeHex);

                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDay(iso)}
                        onDoubleClick={() => onOpenJournalDate?.(iso)}
                        title={
                          isAr
                            ? `${iso} — دبل كليك لفتح صفحة اليوم 📔`
                            : `${iso} — double-click to open journal page 📔`
                        }
                        className="h-4 w-full rounded-[5px] transition-transform hover:scale-125 cursor-pointer"
                        style={{
                          backgroundColor: color,
                          outline:
                            selectedDay === iso
                              ? `2px solid ${isHabitTab ? activeHex : 'var(--theme-ink)'}`
                              : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Intensity legend strictly matching the selected habit's custom color */}
        {isHabitTab && (
          <div className="flex items-center justify-end gap-1.5 text-[10px]" style={{color: 'var(--theme-muted)'}}>
            <span>{isAr ? 'أقل' : 'Less'}</span>
            {[0, 0.25, 0.55, 0.85, 1].map((r) => (
              <span
                key={r}
                className="w-3.5 h-3.5 rounded-[4px]"
                style={{backgroundColor: getHabitColor(r, activeHex)}}
              />
            ))}
            <span>{isAr ? 'مكتمل' : '100%'}</span>
          </div>
        )}
      </motion.section>

      {/* Habit Impact Timeline & Future Projection + Weekly Habit Fruits inside each Habit's Year tab */}
      {currentTab.type !== 'mood' && (
        <div className="space-y-4">
          <HabitImpactTimeline
            state={state}
            theme={theme}
            habitKey={currentTab.type === 'custom' ? currentTab.key.replace('custom:', '') : currentTab.key}
            label={currentTab.label}
            emoji={currentTab.emoji}
            unitAr={currentTab.unit || 'مرة'}
            unitEn={currentTab.unit || 'times'}
            target={currentTab.target || 1}
            customHabit={
              currentTab.type === 'custom'
                ? state.customHabits.find((h) => `custom:${h.id}` === currentTab.key)
                : undefined
            }
            todayISO={todayISO}
            accentColor={activeHex}
          />
          <HabitFruitsCard
            fruits={state.habitFruits}
            habitOptions={habitFruitOptions}
            selectedHabitKey={currentTab.key}
            language={state.language}
            theme={theme}
            onAddFruit={onAddHabitFruit}
            onDeleteFruit={onDeleteHabitFruit}
          />
        </div>
      )}

      {/* 2027 Chapter Garden (حديقة الشابتر) */}
      <ChapterGarden state={state} theme={theme} />

      {/* Month 6 Milestone Surprise: Mid-Chapter Review Card */}
      {(() => {
        const prog = computeProgression(state);
        if (!prog.month6Unlocked) return null;
        const miles = getTotalFocusMiles(state);
        const countries = getVisitedCountryIds(state).size;
        return (
          <section
            className="glass-card rounded-3xl p-5 sm:p-6 space-y-3"
            style={{border: `1.5px solid rgba(${theme.primaryRgb}, 0.42)`}}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">
                {isAr ? 'مراجعة منتصف الشابتر 📖✨' : 'Mid-Chapter Review 📖✨'}
              </h2>
              <span className="text-xs font-semibold" style={{color: theme.primary}}>
                {isAr ? 'مفاجأة الشهر 6' : 'Month 6 Milestone'}
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? `وصلت لخط منتصف الرحلة بـ ${prog.activeDays} يوماً نشطاً، ${state.strengthCards.length} لوحة قوة، ${countries} دولة ملونة، و${miles.toLocaleString()} ميل تركيز!`
                : `You reached the mid-chapter milestone with ${prog.activeDays} active days, ${state.strengthCards.length} strength cards, ${countries} countries colored, and ${miles.toLocaleString()} Focus Miles!`}
            </p>
          </section>
        );
      })()}

      {/* Yearly Milestones */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold">{c.milestones}</h2>
        <form onSubmit={handleAddMilestone} className="flex items-center gap-2">
          <input
            type="text"
            value={newMilestone}
            onChange={(e) => setNewMilestone(e.target.value)}
            placeholder={isAr ? 'اكتب هدف أو محطة مهمة في سنتك...' : 'Add a milestone for this year...'}
            className="flex-1 min-h-[44px] rounded-2xl px-4 text-sm outline-none"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-2xl text-sm font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {c.addMilestone}
          </button>
        </form>

        {state.milestones.length === 0 ? (
          <p className="text-sm text-center py-4" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'لسّه مفيش محطات سنوية — اكتب أول إنجاز تحلم تحققه في 2027 ✨'
              : 'No yearly milestones yet — write your first dream goal for 2027 ✨'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {state.milestones.map((ms) => (
              <button
                key={ms.id}
                type="button"
                onClick={() => onToggleMilestone(ms.id)}
                className="w-full min-h-[54px] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-start transition-all cursor-pointer"
                style={{
                  backgroundColor: ms.done ? theme.primary : 'var(--theme-soft)',
                  color: ms.done ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl shrink-0">{ms.emoji}</span>
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold truncate ${ms.done ? 'line-through opacity-90' : ''}`}>
                      {isAr ? ms.titleAr : ms.titleEn}
                    </div>
                    <div className="text-[11px] tabular-nums opacity-75">{ms.date}</div>
                  </div>
                </div>
                {ms.done && <Check className="w-5 h-5 shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </section>

      <SubjectBreakdownCard
        language={state.language}
        studyLogs={state.studyLogs}
        studySubjects={state.studySubjects || []}
        periodLabel={isAr ? 'إجمالي السنة' : 'Full Year'}
      />
    </div>
  );
};
