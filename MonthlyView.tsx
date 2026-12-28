import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {CalendarHeart, CalendarRange, ChevronDown, ChevronUp, Loader2, Lock, Pencil, Share2, Sparkles, Trash2, X} from 'lucide-react';
import type {AppState, MonthlyPlannerBox, MonthlyReport, SmartInsightReport, ThemeWorld, VacationPeriod, WeekStartDay} from '../types';
import type {StoryCardData} from './StoryCardModal';
import {getCopy} from '../i18n';
import {MOOD_META, getReadableAccent} from '../themes';
import {getScheduledRestForDate, isEventCompletedOnDate, isEventScheduledOnDate} from '../store/useAppStore';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {SmartInsightsCard} from './SmartInsightsCard';
import {SubjectBreakdownCard} from './SubjectBreakdownCard';
import {computeProgression} from '../data/gamification';
import {apiFetch} from '../utils/apiKeys';

interface MonthlyViewProps {
  state: AppState;
  theme: ThemeWorld;
  restMode: boolean;
  unlockedStickers?: string[];
  onSetCalendarSticker?: (dateISO: string, emoji?: string) => void;
  onSaveReport: (report: MonthlyReport) => void;
  onSaveInsights: (report: SmartInsightReport) => void;
  onUpdateMonthlyBox: (monthKey: string, patch: Partial<MonthlyPlannerBox>) => void;
  onAddVacation: (period: Omit<VacationPeriod, 'id'>) => void;
  onDeleteVacation: (id: string) => void;
  onOpenStory: (card: StoryCardData) => void;
  onUnlockInsightsEarly?: () => void;
  onOpenJournalDate?: (dateISO: string) => void;
}

const WEEKDAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  state,
  theme,
  restMode,
  unlockedStickers = ['✨', '💛', '🌸', '☀️', '🍀'],
  onSetCalendarSticker,
  onSaveReport,
  onSaveInsights,
  onUpdateMonthlyBox,
  onAddVacation,
  onDeleteVacation,
  onOpenStory,
  onUnlockInsightsEarly,
  onOpenJournalDate,
}) => {
  const c = getCopy(state.language, state.gender, state.userName);
  const isAr = state.language === 'ar';
  const isDarkUI = theme.isDark || state.nightMode;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthLabel = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(now);
  const todayDayLabel = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(now);

  const weekStartDay: WeekStartDay =
    state.weekStartDay === 0 || state.weekStartDay === 1 || state.weekStartDay === 6
      ? state.weekStartDay
      : 6;
  const orderedWeekdayIndices = Array.from({length: 7}, (_, i) => (weekStartDay + i) % 7);
  const rawFirstDay = new Date(year, month, 1).getDay();
  const leadingEmptyCount = (rawFirstDay - weekStartDay + 7) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDayISO, setSelectedDayISO] = useState<string | null>(null);
  const [editingDayNote, setEditingDayNote] = useState(false);
  const [dayNoteDraft, setDayNoteDraft] = useState('');
  const [vacLabel, setVacLabel] = useState(isAr ? 'إجازة / سفر' : 'Vacation');
  const [vacStart, setVacStart] = useState(`${monthKey}-01`);
  const [vacEnd, setVacEnd] = useState(`${monthKey}-03`);

  const report = state.monthlyReports[monthKey];
  const monthBox: MonthlyPlannerBox = state.monthlyPlannerBoxes?.[monthKey] || {
    achievements: '',
    notes: '',
    goal: '',
    reminder: '',
    dayNotes: {},
  };
  const isFirstOfMonth = now.getDate() === 1;
  const isUnconfigured =
    !monthBox.achievements.trim() &&
    !monthBox.notes.trim() &&
    !monthBox.goal.trim() &&
    !monthBox.reminder.trim();
  const [showFullPlanner, setShowFullPlanner] = useState<boolean>(true);
  const isPastel = theme.category === 'pastel';

  const openDayPopup = (iso: string) => {
    setSelectedDayISO(iso);
    setDayNoteDraft(monthBox.dayNotes?.[iso] || '');
    setEditingDayNote(false);
  };

  const saveDayNote = () => {
    if (!selectedDayISO) return;
    const nextNotes = {...(monthBox.dayNotes || {})};
    if (dayNoteDraft.trim()) {
      nextNotes[selectedDayISO] = dayNoteDraft.trim();
    } else {
      delete nextNotes[selectedDayISO];
    }
    onUpdateMonthlyBox(monthKey, {dayNotes: nextNotes});
    setEditingDayNote(false);
  };
  const monthStudyHours = state.studyLogs
    .filter((s) => s.date.startsWith(monthKey))
    .reduce((sum, s) => sum + s.hours, 0);
  const monthLoggedDays = Object.keys(state.dailyHabits).filter((d) => d.startsWith(monthKey)).length;
  const monthProgressPct = Math.round((now.getDate() / daysInMonth) * 100);
  const labelAccent = getReadableAccent(theme);

  const generateReport = async () => {
    setLoading(true);
    setError('');
    try {
      const monthEntries = state.journalEntries
        .filter((e) => e.date.startsWith(monthKey) && !e.aiExcluded)
        .map((e) => ({date: e.date, mood: e.mood, source: e.source, text: e.text}));
      const excuses = state.freezeExcuses
        .filter((f) => f.date.startsWith(monthKey))
        .map((f) => ({date: f.date, reason: f.reason}));
      const studyHours = state.studyLogs
        .filter((s) => s.date.startsWith(monthKey))
        .reduce((sum, s) => sum + s.hours, 0);
      const activeDates = Object.keys(state.dailyHabits).filter((d) => d.startsWith(monthKey));
      const habitStats = {
        trackedDays: activeDates.length,
        avgWater:
          activeDates.length > 0
            ? (activeDates.reduce((s, d) => s + (state.dailyHabits[d]?.water ?? 0), 0) / activeDates.length).toFixed(1)
            : 0,
        totalQuranPages: activeDates.reduce((s, d) => s + (state.dailyHabits[d]?.quranPages ?? 0), 0),
        totalSteps: activeDates.reduce((s, d) => s + (state.dailyHabits[d]?.steps ?? 0), 0),
      };

      const habitFruits = state.habitFruits
        .filter((f) => f.createdAt.startsWith(monthKey) || f.weekKey.startsWith(monthKey))
        .map((f) => ({habit: f.habitLabel, reflection: f.text}));
      const badHabitSlips = state.badHabits.flatMap((b) =>
        b.slipUps
          .filter((s) => s.date.startsWith(monthKey))
          .map((s) => ({habit: b.title, date: s.date, trigger: s.trigger, replacement: b.replacement}))
      );
      const completedExperiences = state.completedExperiences
        .filter((e) => (e.completedAt || e.createdAt).startsWith(monthKey))
        .map((e) => ({
          title: e.title,
          category: e.category,
          timeframe: e.timeframe,
          rating: e.rating ?? 5,
          note: e.note || '',
        }));
      const habitTrials = state.habitTrials
        .filter((t) => t.startDate.startsWith(monthKey) || (t.decidedAt || '').startsWith(monthKey))
        .map((t) => ({
          name: t.name,
          status: t.status,
          completedDays: t.checkInDates.length,
        }));

      const res = await apiFetch('/api/reports/monthly', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          monthLabel,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
          entries: monthEntries,
          freezeExcuses: excuses,
          habitFruits,
          badHabitSlips,
          completedExperiences,
          habitTrials,
          habitStats,
          studyHours,
          restMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate monthly report.');

      onSaveReport({
        monthKey,
        generatedAt: new Date().toISOString(),
        ...data,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
      >
        {/* Clean Monthly Header + Toggle Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold">{monthLabel}</h1>
              {(isFirstOfMonth || isUnconfigured) && showFullPlanner && (
                <span
                  className="px-2.5 py-0.5 rounded-xl text-[11px] font-bold"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.18)`, color: labelAccent}}
                >
                  {isFirstOfMonth
                    ? isAr ? 'بداية شهر جديد ✨' : 'New Month Setup ✨'
                    : isAr ? 'خطط لشهرك الأول ✨' : 'Plan Your Month ✨'}
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
              {todayDayLabel} · {isAr ? `${monthLoggedDays} يوم مسجّل · ${monthStudyHours.toFixed(1)} ساعة مذاكرة` : `${monthLoggedDays} days logged · ${monthStudyHours.toFixed(1)}h study`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowFullPlanner((v) => !v)}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: showFullPlanner ? 'var(--theme-soft)' : theme.primary,
              color: showFullPlanner ? 'var(--theme-ink)' : isPastel ? '#0F172A' : theme.onPrimary,
              border: showFullPlanner
                ? '1.5px solid var(--theme-border)'
                : isPastel
                  ? `1.5px solid ${labelAccent}55`
                  : 'none',
            }}
          >
            <CalendarRange className="w-3.5 h-3.5 shrink-0" />
            <span>
              {showFullPlanner
                ? isAr ? 'عرض ملخص الشهر' : 'Monthly Summary'
                : isAr ? 'مراجعة مخطط الشهر الكامل 🗓️' : 'View/Edit Full Monthly Planner 🗓️'}
            </span>
            {showFullPlanner ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!showFullPlanner ? (
            <motion.div
              key="monthly-focused-summary"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.2}}
              className="space-y-4"
            >
              {/* Compact Progress Overview */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl p-3.5 text-center" style={{backgroundColor: isDarkUI ? 'rgba(255,255,255,0.05)' : 'var(--theme-soft)'}}>
                  <div className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'أيام مسجّلة' : 'Days Logged'}
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5" style={{color: labelAccent}}>
                    {monthLoggedDays}
                  </div>
                </div>
                <div className="rounded-2xl p-3.5 text-center" style={{backgroundColor: isDarkUI ? 'rgba(255,255,255,0.05)' : 'var(--theme-soft)'}}>
                  <div className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'ساعات مذاكرة' : 'Study Hours'}
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5">
                    {monthStudyHours.toFixed(1)}h
                  </div>
                </div>
                <div className="rounded-2xl p-3.5 text-center" style={{backgroundColor: isDarkUI ? 'rgba(255,255,255,0.05)' : 'var(--theme-soft)'}}>
                  <div className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'السلسلة الآن' : 'Streak'}
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5">
                    {state.streakCount} 🔥
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                  <span>{isAr ? `تقدم الشهر (يوم ${now.getDate()} من ${daysInMonth})` : `Month Progress (Day ${now.getDate()} of ${daysInMonth})`}</span>
                  <span className="tabular-nums" style={{color: labelAccent}}>{monthProgressPct}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
                  <motion.div
                    initial={{width: 0}}
                    animate={{width: `${monthProgressPct}%`}}
                    transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                    className="h-full rounded-full"
                    style={{background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`}}
                  />
                </div>
              </div>

              {/* Key Configured Goals & Wins */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {monthBox.goal.trim() && (
                  <div
                    className="rounded-2xl p-4 space-y-1.5"
                    style={{
                      backgroundColor: isDarkUI ? `rgba(${theme.primaryRgb}, 0.16)` : `rgba(${theme.primaryRgb}, 0.1)`,
                      border: `1.5px solid rgba(${theme.primaryRgb}, 0.36)`,
                    }}
                  >
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <span aria-hidden="true">🎯</span>
                      <span>{isAr ? 'هدف هذا الشهر' : "This Month's Goal"}</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap" style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}>
                      {monthBox.goal}
                    </p>
                  </div>
                )}

                {monthBox.achievements.trim() && (
                  <div
                    className="rounded-2xl p-4 space-y-1.5"
                    style={{
                      background: isDarkUI
                        ? `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.22), rgba(15, 23, 42, 0.7))`
                        : `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.12), rgba(${theme.primaryRgb}, 0.04))`,
                      border: `1.5px solid rgba(${theme.primaryRgb}, 0.38)`,
                    }}
                  >
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <span aria-hidden="true">🏆</span>
                      <span>{isAr ? 'إنجازات الشهر' : 'Monthly Achievements'}</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap" style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}>
                      {monthBox.achievements}
                    </p>
                  </div>
                )}

                {monthBox.reminder.trim() && (
                  <div
                    className="rounded-2xl p-4 space-y-1.5"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                      border: '1.5px solid var(--theme-hairline)',
                    }}
                  >
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <span aria-hidden="true">🔔</span>
                      <span>{isAr ? 'تذكير مهم' : 'Key Reminders'}</span>
                    </div>
                    <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}>
                      {monthBox.reminder}
                    </p>
                  </div>
                )}

                {monthBox.notes.trim() && (
                  <div
                    className="rounded-2xl p-4 space-y-1.5"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                      border: '1.5px solid var(--theme-hairline)',
                    }}
                  >
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <span aria-hidden="true">📝</span>
                      <span>{isAr ? 'ملحوظات' : 'Notes'}</span>
                    </div>
                    <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}>
                      {monthBox.notes}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="monthly-full-planner"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.22}}
              className="space-y-5"
            >
              {/* Top Header: Date Box (التاريخ) + Theme-Colored Monthly Achievements Box (إنجازات الشهر) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                <div
                  className="md:col-span-4 rounded-2xl p-4 flex flex-col justify-between gap-2"
                  style={{
                    backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                    border: '1.5px solid var(--theme-hairline)',
                  }}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{color: labelAccent}}>
                    {isAr ? 'التاريخ' : 'DATE'}
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold">{monthLabel}</h2>
                    <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                      {todayDayLabel} · {monthStudyHours.toFixed(1)}h {isAr ? 'مذاكرة' : 'study'}
                    </p>
                  </div>
                </div>

                <div
                  className="md:col-span-8 rounded-2xl p-4 flex flex-col gap-2"
                  style={{
                    background: isDarkUI
                      ? `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.28), rgba(15, 23, 42, 0.7))`
                      : `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.16), rgba(${theme.primaryRgb}, 0.06))`,
                    border: `1.5px solid rgba(${theme.primaryRgb}, 0.45)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="monthly-achievements-box"
                      className="text-xs font-extrabold flex items-center gap-1.5"
                      style={{color: labelAccent}}
                    >
                      <span aria-hidden="true">🏆</span>
                      <span>{isAr ? 'إنجازات الشهر' : 'Monthly Achievements'}</span>
                    </label>
                    <span className="text-[10px] font-semibold opacity-75">
                      {isAr ? `${monthLoggedDays} يوم مسجّل` : `${monthLoggedDays} days logged`}
                    </span>
                  </div>
                  <textarea
                    id="monthly-achievements-box"
                    rows={2}
                    value={monthBox.achievements}
                    onChange={(e) => onUpdateMonthlyBox(monthKey, {achievements: e.target.value})}
                    placeholder={
                      isAr
                        ? 'سجّل أهم حاجات فخور بيها الشهر ده...'
                        : 'Write your proudest wins this month...'
                    }
                    className="w-full bg-transparent text-xs sm:text-sm leading-relaxed outline-none resize-none"
                    style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                  />
                </div>
              </div>

              {/* Center 7-Column Calendar Grid Aligned to User's Week Start Day */}
              <div className="space-y-2">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-2">
            {orderedWeekdayIndices.map((dayIdx) => (
              <div
                key={`hdr-${dayIdx}`}
                className="text-center text-[10px] sm:text-xs font-extrabold py-1 rounded-xl"
                style={{
                  backgroundColor: `rgba(${theme.primaryRgb}, 0.12)`,
                  color: labelAccent,
                }}
              >
                {isAr ? WEEKDAY_NAMES_AR[dayIdx] : WEEKDAY_NAMES_EN[dayIdx]}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({length: leadingEmptyCount}).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({length: daysInMonth}, (_, i) => {
              const day = i + 1;
              const iso = `${monthKey}-${String(day).padStart(2, '0')}`;
              const mood = state.moodByDate[iso];
              const isFrozen = state.frozenDates.includes(iso);
              const vac = getScheduledRestForDate(state, iso);
              const color = vac
                ? '#CCFBF1'
                : isFrozen
                  ? '#72EFDD'
                  : mood
                    ? theme.moodPalette[mood]
                    : isDarkUI
                      ? 'rgba(255,255,255,0.06)'
                      : 'var(--theme-soft)';

              const daySticker = state.calendarStickers?.[iso];
              const isDaySelected = selectedDayISO === iso;
              const hasDayNote = Boolean(monthBox.dayNotes?.[iso]?.trim());

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => openDayPopup(iso)}
                  onDoubleClick={() => onOpenJournalDate?.(iso)}
                  title={
                    vac
                      ? `🏖️ ${vac.label}`
                      : isAr
                        ? `${iso} — اضغط لعرض خطة اليوم أو تعديلها`
                        : `${iso} — tap to view or edit day plan`
                  }
                  className="relative aspect-square rounded-2xl p-1.5 flex flex-col items-center justify-center gap-0.5 transition-transform hover:scale-105 cursor-pointer"
                  style={{
                    backgroundColor: color,
                    border: '1px solid var(--theme-hairline)',
                    outline: isDaySelected ? `2.5px solid ${labelAccent}` : 'none',
                    outlineOffset: '1px',
                    color:
                      vac || isFrozen || (mood && theme.id === 'sunny-yellow' && ['joyful', 'calm', 'tired'].includes(mood))
                        ? '#0F5132'
                        : mood
                          ? '#FFFFFF'
                          : 'var(--theme-ink)',
                  }}
                >
                  {/* Small dot indicator in corner of day cell (brighter if day note/mood/habits exist) */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 start-1.5 w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: hasDayNote
                        ? '#F59E0B'
                        : mood && !vac && !isFrozen
                          ? 'rgba(255,255,255,0.85)'
                          : labelAccent,
                      opacity: hasDayNote || mood || state.dailyHabits[iso] ? 1 : 0.4,
                    }}
                  />
                  {daySticker && (
                    <span
                      className="absolute -top-1.5 -end-1 text-sm leading-none drop-shadow-sm"
                      aria-hidden="true"
                    >
                      {daySticker}
                    </span>
                  )}
                  <span className="text-xs font-bold tabular-nums">{day}</span>
                  <span className="text-xs leading-none">
                    {vac ? '🏖️' : isFrozen ? '🧊' : mood ? MOOD_META[mood].emoji : hasDayNote ? '📝' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Section: 3 Dedicated Editable Boxes (ملحوظات · هدف هذا الشهر · تذكير) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          <div
            className="rounded-2xl p-3.5 space-y-1.5"
            style={{
              backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
              border: '1.5px solid var(--theme-hairline)',
            }}
          >
            <label className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
              <span aria-hidden="true">📝</span>
              <span>{isAr ? 'ملحوظات' : 'Notes'}</span>
            </label>
            <textarea
              rows={3}
              value={monthBox.notes}
              onChange={(e) => onUpdateMonthlyBox(monthKey, {notes: e.target.value})}
              placeholder={isAr ? 'مساحتك لأي ملاحظات الشهر...' : 'Jot down monthly notes...'}
              className="w-full bg-transparent text-xs leading-relaxed outline-none resize-none"
              style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
            />
          </div>

          <div
            className="rounded-2xl p-3.5 space-y-1.5"
            style={{
              backgroundColor: isDarkUI ? `rgba(${theme.primaryRgb}, 0.16)` : `rgba(${theme.primaryRgb}, 0.1)`,
              border: `1.5px solid rgba(${theme.primaryRgb}, 0.36)`,
            }}
          >
            <label className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
              <span aria-hidden="true">🎯</span>
              <span>{isAr ? 'هدف هذا الشهر' : "This Month's Goal"}</span>
            </label>
            <textarea
              rows={3}
              value={monthBox.goal}
              onChange={(e) => onUpdateMonthlyBox(monthKey, {goal: e.target.value})}
              placeholder={isAr ? 'إيه أهم هدف نفسك توصله الشهر ده؟' : 'Your main focus goal this month...'}
              className="w-full bg-transparent text-xs leading-relaxed outline-none resize-none"
              style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
            />
          </div>

          <div
            className="rounded-2xl p-3.5 space-y-1.5"
            style={{
              backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
              border: '1.5px solid var(--theme-hairline)',
            }}
          >
            <label className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
              <span aria-hidden="true">🔔</span>
              <span>{isAr ? 'تذكير' : 'Reminders'}</span>
            </label>
            <textarea
              rows={3}
              value={monthBox.reminder}
              onChange={(e) => onUpdateMonthlyBox(monthKey, {reminder: e.target.value})}
              placeholder={isAr ? 'مواعيد مهمة أو حاجات لازم تفتكرها...' : 'Important dates or reminders...'}
              className="w-full bg-transparent text-xs leading-relaxed outline-none resize-none"
              style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
            />
          </div>
        </div>

        {/* Compact Scheduled Rest / Vacation Planner */}
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="text-xs font-bold flex items-center gap-1.5" style={{color: labelAccent}}>
            <CalendarHeart className="w-4 h-4" />
            <span>{isAr ? 'جدولة أيام راحة / إجازة (تحمي سلسلتك تلقائياً)' : 'Scheduled Rest / Vacation (protects your streak)'}</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAddVacation({label: vacLabel, startDate: vacStart, endDate: vacEnd});
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2"
          >
            <input
              type="text"
              value={vacLabel}
              onChange={(e) => setVacLabel(e.target.value)}
              placeholder={isAr ? 'إجازة / سفر' : 'Trip / Rest'}
              className="sm:col-span-4 min-h-[38px] rounded-xl px-3 text-xs outline-none"
              style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
            />
            <input
              type="date"
              value={vacStart}
              onChange={(e) => {
                setVacStart(e.target.value);
                if (e.target.value > vacEnd) setVacEnd(e.target.value);
              }}
              className="sm:col-span-3 min-h-[38px] rounded-xl px-2 text-xs tabular-nums outline-none"
              style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
            />
            <input
              type="date"
              value={vacEnd}
              min={vacStart}
              onChange={(e) => setVacEnd(e.target.value)}
              className="sm:col-span-3 min-h-[38px] rounded-xl px-2 text-xs tabular-nums outline-none"
              style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
            />
            <button
              type="submit"
              className="sm:col-span-2 min-h-[38px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
            >
              {c.add}
            </button>
          </form>
          {(state.vacationPeriods || []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {(state.vacationPeriods || []).map((vp) => (
                <div
                  key={vp.id}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] font-medium"
                  style={{backgroundColor: 'var(--theme-glass-strong)'}}
                >
                  <span>🏖️ {vp.label}</span>
                  <span className="tabular-nums opacity-75">
                    {vp.startDate.slice(5)} → {vp.endDate.slice(5)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteVacation(vp.id)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label={c.delete}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Automated End-of-Month AI Report */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          disabled={loading}
          onClick={generateReport}
          className="min-h-[44px] px-5 rounded-2xl text-sm font-semibold theme-btn-primary flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? c.regenerating : c.generateReport}
        </button>
      </div>

      {error && (
        <div className="glass-card rounded-2xl p-4 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {report ? (
        <motion.section
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          className="glass-card rounded-3xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold">{report.title}</h2>
              <p className="text-sm leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                {report.celebration}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenStory({
                  kind: 'monthly',
                  badge: monthLabel,
                  heroEmoji: theme.emojis[0] || '✨',
                  title: report.title,
                  subtitle: report.celebration.slice(0, 90),
                  stats: [
                    {label: isAr ? 'أيام مسجلة' : 'Days Logged', value: String(monthLoggedDays), emoji: '📅'},
                    {label: isAr ? 'ساعات مذاكرة' : 'Study Hours', value: `${monthStudyHours.toFixed(1)}h`, emoji: '📚'},
                    {label: isAr ? 'سلسلة الآن' : 'Streak', value: `${state.streakCount}d`, emoji: '🔥'},
                  ],
                  highlights: report.keyExperiences.slice(0, 3),
                  footerNote: report.nextMonthTip,
                })
              }
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'مشاركة كـ ستوري ✨' : 'Share Story ✨'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl p-4 space-y-2" style={{backgroundColor: 'var(--theme-soft)'}}>
              <h3 className="font-display text-sm font-bold">{c.keyExperiences}</h3>
              <ul className="space-y-1.5 text-sm leading-relaxed list-disc list-inside">
                {report.keyExperiences.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl p-4 space-y-2" style={{backgroundColor: 'var(--theme-soft)'}}>
              <h3 className="font-display text-sm font-bold">{c.skillsLearned}</h3>
              <ul className="space-y-1.5 text-sm leading-relaxed list-disc list-inside">
                {report.skillsLearned.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
            <div>
              <h3 className="font-display text-sm font-bold mb-1">{c.overallProgress}</h3>
              <p className="text-sm leading-relaxed">{report.overallProgress}</p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold mb-1">{c.excusesNote}</h3>
              <p className="text-sm leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                {report.gentleTakeawayFromExcuses}
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold mb-1">{c.nextTip}</h3>
              <p className="text-sm font-medium" style={{color: labelAccent}}>
                {report.nextMonthTip}
              </p>
            </div>
          </div>
        </motion.section>
      ) : (
        <section className="glass-card rounded-3xl p-6 text-center space-y-2">
          <div className="text-3xl" aria-hidden="true">{theme.emojis[0]}</div>
          <p className="text-sm" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'اضغط "توليد تقرير الشهر" علشان يجمع يومياتك وملاحظاتك الصوتية وأعذار التجميد في ملخص مبهج.'
              : 'Tap "Generate AI Monthly Report" to synthesize your journals, voice notes, and streak freeze excuses into a joyful summary.'}
          </p>
        </section>
      )}

      {/* Smart Pattern Insights */}
      {state.enabledModules.smartInsights && (() => {
        const prog = computeProgression(state);
        if (prog.smartInsightsUnlocked) {
          return (
            <SmartInsightsCard
              state={state}
              theme={theme}
              onSaveInsights={onSaveInsights}
            />
          );
        }
        return (
          <section className="glass-card rounded-3xl p-5 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{backgroundColor: 'var(--theme-soft)'}}>
                <Lock className="w-4 h-4 opacity-70" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold">
                  {isAr ? 'رادار الأنماط الذكية (مفاجأة قادمة ✨)' : 'Smart Pattern Insights (Coming Surprise ✨)'}
                </h3>
                <p className="text-xs tabular-nums" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? `يُفتح تلقائياً بعد 14 يوماً نشطاً (${prog.activeDays} / 14)`
                    : `Unlocks automatically at 14 active days (${prog.activeDays} / 14)`}
                </p>
              </div>
            </div>
            {onUnlockInsightsEarly && (
              <button
                type="button"
                onClick={onUnlockInsightsEarly}
                className="min-h-[36px] px-3.5 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                {isAr ? 'افتح مبكراً' : 'Unlock early'}
              </button>
            )}
          </section>
        );
      })()}
      <SubjectBreakdownCard
        language={state.language}
        studyLogs={state.studyLogs.filter((l) => l.date.startsWith(monthKey))}
        studySubjects={state.studySubjects || []}
        periodLabel={monthLabel}
      />

      {/* Compact Day Plan & Notes Popup Modal */}
      <ModalPortal open={Boolean(selectedDayISO)}>
        <AnimatePresence>
          {selectedDayISO && (() => {
            const [dy, dm, dd] = selectedDayISO.split('-').map(Number);
            const dt = new Date(dy, dm - 1, dd);
            const dayHeading = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(dt);
            const mood = state.moodByDate[selectedDayISO];
            const vac = getScheduledRestForDate(state, selectedDayISO);
            const isFrozen = state.frozenDates.includes(selectedDayISO);
            const dayEvents = state.agendaEvents.filter((ev) => isEventScheduledOnDate(ev, selectedDayISO));
            const dayHabits = state.dailyHabits[selectedDayISO];
            const savedNote = monthBox.dayNotes?.[selectedDayISO] || '';

            return (
              <motion.div
                key="monthly-day-popup-backdrop"
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                className={MODAL_BACKDROP_CLASS}
                onClick={() => setSelectedDayISO(null)}
              >
                <motion.div
                  initial={{opacity: 0, scale: 0.94, y: 12}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.94, y: 10}}
                  transition={{duration: 0.18}}
                  {...modalEventBlocker}
                  className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-5 space-y-4`}
                  style={{border: `1.5px solid ${labelAccent}44`}}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-bold truncate flex items-center gap-2">
                        <span>{dayHeading}</span>
                        <span className="text-lg leading-none">
                          {vac ? '🏖️' : isFrozen ? '🧊' : mood ? MOOD_META[mood].emoji : ''}
                        </span>
                      </h3>
                      {(vac || isFrozen || dayHabits) && (
                        <p className="text-[11px] mt-0.5 tabular-nums" style={{color: isDarkUI ? '#CBD5E1' : '#475569'}}>
                          {vac
                            ? `🏖️ ${vac.label}`
                            : isFrozen
                              ? (isAr ? '🧊 يوم مجمّد' : '🧊 Streak Freeze')
                              : `💧 ${dayHabits?.water ?? 0} · 🌙 ${dayHabits?.quranPages ?? 0} · 👟 ${dayHabits?.steps ?? 0}`}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDayISO(null)}
                      aria-label={isAr ? 'إغلاق' : 'Close'}
                      className="p-1.5 rounded-xl opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Day Plan / Notes with Quick Edit */}
                  <div
                    className="rounded-2xl p-3.5 space-y-2"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
                      border: isDarkUI ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.12)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{color: labelAccent}}>
                        {isAr ? '📝 خطة وملاحظات اليوم' : '📝 Day Plan & Notes'}
                      </span>
                      {!editingDayNote && (
                        <button
                          type="button"
                          onClick={() => {
                            setDayNoteDraft(savedNote);
                            setEditingDayNote(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                          style={{color: labelAccent}}
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{savedNote ? (isAr ? 'تعديل' : 'Edit') : (isAr ? 'إضافة' : 'Add')}</span>
                        </button>
                      )}
                    </div>

                    {editingDayNote ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          autoFocus
                          value={dayNoteDraft}
                          onChange={(e) => setDayNoteDraft(e.target.value)}
                          placeholder={isAr ? 'اكتب خطتك أو ملاحظة سريعة لهذا اليوم...' : 'Write a quick plan or note for this day...'}
                          className={`w-full rounded-xl p-2.5 text-xs outline-none resize-none ${
                            isDarkUI ? 'placeholder:text-slate-400' : 'placeholder:text-slate-500'
                          }`}
                          style={{
                            backgroundColor: isDarkUI ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                            color: isDarkUI ? '#F8FAFC' : '#0F172A',
                            border: isDarkUI ? '1px solid rgba(255,255,255,0.18)' : '1px solid rgba(15,23,42,0.18)',
                          }}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDayNote(false)}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                            style={{color: isDarkUI ? '#CBD5E1' : '#475569'}}
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={saveDayNote}
                            className="px-3.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
                            style={{
                              backgroundColor: theme.primary,
                              color: isPastel ? '#0F172A' : theme.onPrimary,
                              border: isPastel ? `1px solid ${labelAccent}55` : 'none',
                            }}
                          >
                            {isAr ? 'حفظ' : 'Save'}
                          </button>
                        </div>
                      </div>
                    ) : savedNote ? (
                      <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{color: isDarkUI ? '#F1F5F9' : '#0F172A'}}>
                        {savedNote}
                      </p>
                    ) : (
                      <p className="text-xs opacity-70" style={{color: isDarkUI ? '#CBD5E1' : '#475569'}}>
                        {isAr ? 'لا توجد ملاحظة لهذا اليوم بعد — اضغط «إضافة».' : 'No note for this day yet — tap Add.'}
                      </p>
                    )}
                  </div>

                  {/* Scheduled Tasks for this day */}
                  {dayEvents.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold" style={{color: labelAccent}}>
                        {isAr ? `📅 مهام اليوم (${dayEvents.length})` : `📅 Tasks (${dayEvents.length})`}
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {dayEvents.slice(0, 5).map((ev) => {
                          const done = isEventCompletedOnDate(ev, selectedDayISO);
                          return (
                            <div
                              key={ev.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px]"
                              style={{
                                backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
                                color: isDarkUI ? '#F1F5F9' : '#0F172A',
                              }}
                            >
                              <span className={`truncate ${done ? 'line-through opacity-60' : 'font-medium'}`}>
                                {done ? '✓ ' : '• '}{ev.title}
                              </span>
                              {ev.time && (
                                <span className="font-mono tabular-nums opacity-70 shrink-0" dir="ltr">
                                  {ev.time}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quick Sticker Stamper */}
                  {onSetCalendarSticker && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {unlockedStickers.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onSetCalendarSticker(selectedDayISO, emoji)}
                          className="w-8 h-8 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
                          style={{
                            backgroundColor:
                              state.calendarStickers?.[selectedDayISO] === emoji
                                ? theme.primary
                                : isDarkUI
                                  ? 'rgba(255,255,255,0.08)'
                                  : 'rgba(15,23,42,0.06)',
                          }}
                        >
                          {emoji}
                        </button>
                      ))}
                      {state.calendarStickers?.[selectedDayISO] && (
                        <button
                          type="button"
                          onClick={() => onSetCalendarSticker(selectedDayISO, undefined)}
                          className="px-2 h-8 rounded-xl text-[10px] font-semibold text-rose-500 cursor-pointer"
                          style={{
                            backgroundColor: isDarkUI ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
                          }}
                        >
                          {isAr ? 'إزالة' : 'Clear'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Open Journal Page Button */}
                  {onOpenJournalDate && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedDayISO;
                        setSelectedDayISO(null);
                        onOpenJournalDate(target);
                      }}
                      className="w-full min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
                      style={{
                        backgroundColor: theme.primary,
                        color: isPastel ? '#0F172A' : theme.onPrimary,
                        border: isPastel ? `1.5px solid ${labelAccent}55` : 'none',
                      }}
                    >
                      <span>{isAr ? 'افتح صفحة اليوم في الدفتر 📔' : 'Open Day Page in Journal 📔'}</span>
                    </button>
                  )}
                </motion.div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </ModalPortal>
    </div>
  );
};
