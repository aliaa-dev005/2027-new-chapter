import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {CalendarPlus, Check, ChevronDown, ChevronUp, ClipboardList, Lock, Star} from 'lucide-react';
import type {AppState, HabitFruit, SmartInsightReport, ThemeWorld, WeekStartDay} from '../types';
import {t} from '../i18n';
import {MOOD_META, getReadableAccent} from '../themes';
import {addDaysISO, getScheduledRestForDate, isEventCompletedOnDate, isEventScheduledOnDate} from '../store/useAppStore';
import {downloadEventAsIcs} from '../utils/calendarIcs';
import {HabitFruitsCard} from './HabitFruitsCard';
import {SmartInsightsCard} from './SmartInsightsCard';
import {SubjectBreakdownCard} from './SubjectBreakdownCard';
import {computeProgression} from '../data/gamification';

interface WeeklyViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onToggleEvent: (id: string, dateISO?: string) => void;
  onAddHabitFruit: (fruit: Omit<HabitFruit, 'id' | 'createdAt'>) => void;
  onDeleteHabitFruit: (id: string) => void;
  onSaveInsights: (report: SmartInsightReport) => void;
  onUpdateWeeklyNote: (
    weekKey: string,
    patch: {notes?: string; dayISO?: string; priorityIndex?: 0 | 1; value?: string}
  ) => void;
  onOpenTryNew?: () => void;
  onUnlockInsightsEarly?: () => void;
}

function getWeekStartISO(todayISO: string, weekStartDay: WeekStartDay): string {
  const [y, m, d] = todayISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const diff = (dt.getDay() - weekStartDay + 7) % 7;
  return addDaysISO(todayISO, -diff);
}

const WEEK_START_LABELS: Record<WeekStartDay, {ar: string; en: string}> = {
  6: {ar: 'السبت', en: 'Saturday'},
  0: {ar: 'الأحد', en: 'Sunday'},
  1: {ar: 'الإثنين', en: 'Monday'},
};

export const WeeklyView: React.FC<WeeklyViewProps> = ({
  state,
  theme,
  todayISO,
  onToggleEvent,
  onAddHabitFruit,
  onDeleteHabitFruit,
  onSaveInsights,
  onUpdateWeeklyNote,
  onOpenTryNew,
  onUnlockInsightsEarly,
}) => {
  const c = t(state.language);
  const isAr = state.language === 'ar';
  const isDarkUI = theme.isDark || state.nightMode;
  const labelAccent = getReadableAccent(theme);

  const weekStartDay: WeekStartDay =
    state.weekStartDay === 0 || state.weekStartDay === 1 || state.weekStartDay === 6
      ? state.weekStartDay
      : 6;
  const weekStartISO = getWeekStartISO(todayISO, weekStartDay);
  const weekDays = Array.from({length: 7}, (_, i) => addDaysISO(weekStartISO, i));
  const weekNoteData = state.weeklyPlannerNotes?.[weekStartISO] || {priorities: {}, notes: ''};

  const [ty, tm, td] = todayISO.split('-').map(Number);
  const todayDow = new Date(ty, tm - 1, td).getDay();
  const isWeekStartDay = todayDow === weekStartDay;
  const [showFullWeek, setShowFullWeek] = useState<boolean>(isWeekStartDay);

  const upcomingOccurrences = weekDays
    .flatMap((iso) =>
      state.agendaEvents
        .filter((e) => isEventScheduledOnDate(e, iso))
        .map((event) => ({
          key: `${event.id}-${iso}`,
          event,
          date: iso,
          completed: isEventCompletedOnDate(event, iso),
        }))
    )
    .sort((a, b) => `${a.date} ${a.event.time}`.localeCompare(`${b.date} ${b.event.time}`));

  // Weekly completion averages over the week
  const waterAvg = Math.round(
    (weekDays.reduce((acc, d) => acc + Math.min(1, (state.dailyHabits[d]?.water ?? 0) / 8), 0) / 7) * 100
  );
  const quranAvg = Math.round(
    (weekDays.reduce((acc, d) => acc + Math.min(1, (state.dailyHabits[d]?.quranPages ?? 0) / 4), 0) / 7) * 100
  );
  const suppAvg = Math.round(
    (weekDays.reduce((acc, d) => acc + Math.min(1, (state.dailyHabits[d]?.supplements?.length ?? 0) / 4), 0) / 7) * 100
  );
  const stepsAvg = Math.round(
    (weekDays.reduce((acc, d) => acc + Math.min(1, (state.dailyHabits[d]?.steps ?? 0) / 8000), 0) / 7) * 100
  );

  const weeklyStudyHours = state.studyLogs
    .filter((s) => s.date >= weekStartISO && s.date <= weekDays[6])
    .reduce((sum, s) => sum + s.hours, 0);

  const statRows: Array<{label: string; pct: number; emoji: string; color?: string}> = [
    ...(state.enabledStarterHabits.includes('water') ? [{label: c.water, pct: waterAvg, emoji: '💧', color: '#0096FF'}] : []),
    ...(state.enabledStarterHabits.includes('quran') ? [{label: c.quran, pct: quranAvg, emoji: '🌙', color: '#7B2CBF'}] : []),
    ...(state.enabledModules.supplements ? [{label: c.supplements, pct: suppAvg, emoji: '💊', color: '#FF4DA6'}] : []),
    ...(state.enabledStarterHabits.includes('steps') ? [{label: c.movement, pct: stepsAvg, emoji: '👟', color: '#00A878'}] : []),
    ...state.customHabits.map((h) => ({
      label: isAr ? h.nameAr : h.nameEn,
      pct: Math.round(
        (weekDays.reduce((acc, d) => acc + Math.min(1, (state.dailyHabits[d]?.custom?.[h.id] ?? 0) / Math.max(1, h.target)), 0) / 7) * 100
      ),
      emoji: h.emoji,
      color: h.color,
    })),
  ];

  const weekRangeLabel = `${weekDays[0].slice(5)} → ${weekDays[6].slice(5)}`;

  return (
    <div className="space-y-6 pb-28">
      {/* Focused Today's Plan & Priorities (default) OR Full 8-Slot Weekly Planner (on Week Start Day / toggled) */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold">{c.weeklyOverview}</h1>
              {isWeekStartDay && (
                <span
                  className="px-2.5 py-0.5 rounded-xl text-[11px] font-bold"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.18)`, color: labelAccent}}
                >
                  {isAr ? 'يوم التخطيط الأسبوعي ✨' : 'Planning Day ✨'}
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? `بداية الأسبوع: ${WEEK_START_LABELS[weekStartDay].ar} · ${weekRangeLabel}`
                : `Starts ${WEEK_START_LABELS[weekStartDay].en} · ${weekRangeLabel}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums"
              style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: labelAccent}}
            >
              {isAr ? `المذاكرة: ${weeklyStudyHours.toFixed(1)} ساعة` : `Study: ${weeklyStudyHours.toFixed(1)}h`}
            </div>
            <button
              type="button"
              onClick={() => setShowFullWeek((v) => !v)}
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: showFullWeek ? 'var(--theme-soft)' : theme.primary,
                color: showFullWeek ? 'var(--theme-ink)' : theme.category === 'pastel' ? '#0F172A' : theme.onPrimary,
                border: showFullWeek
                  ? '1.5px solid var(--theme-border)'
                  : theme.category === 'pastel'
                    ? `1.5px solid ${labelAccent}55`
                    : 'none',
              }}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>
                {showFullWeek
                  ? isAr ? 'التركيز على خطة اليوم فقط' : 'Focus on Today Only'
                  : isAr ? 'تعديل خطة الأسبوع 📋' : 'Edit Weekly Plan 📋'}
              </span>
              {showFullWeek ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {!showFullWeek ? (() => {
            const dt = new Date(ty, tm - 1, td);
            const mood = state.enabledModules.moodAndSafeSentence ? state.moodByDate[todayISO] : undefined;
            const scheduledRest = getScheduledRestForDate(state, todayISO);
            const todayTasks = state.agendaEvents
              .filter((e) => isEventScheduledOnDate(e, todayISO))
              .sort((a, b) => a.time.localeCompare(b.time));
            const h = state.dailyHabits[todayISO];
            const parts: number[] = [];
            if (h) {
              if (state.enabledStarterHabits.includes('water')) parts.push(Math.min(1, h.water / 8));
              if (state.enabledStarterHabits.includes('quran')) parts.push(Math.min(1, h.quranPages / 4));
              if (state.enabledModules.supplements && state.supplementsList.length > 0) {
                parts.push(Math.min(1, (h.supplements?.length ?? 0) / state.supplementsList.length));
              }
              if (state.enabledStarterHabits.includes('steps')) parts.push(Math.min(1, h.steps / 8000));
            }
            const score = parts.length > 0 ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : 0;
            const todayPriorities: [string, string] = weekNoteData.priorities?.[todayISO] || ['', ''];

            return (
              <motion.div
                key="weekly-today-focus"
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -6}}
                transition={{duration: 0.2}}
                className="rounded-2xl p-4 sm:p-5 space-y-4"
                style={{
                  backgroundColor: isDarkUI ? 'rgba(255,255,255,0.05)' : 'var(--theme-glass-strong)',
                  border: `2px solid ${theme.primary}`,
                  boxShadow: `0 10px 24px rgba(${theme.primaryRgb}, 0.16)`,
                }}
              >
                <div
                  className="flex items-center justify-between gap-3 pb-3"
                  style={{borderBottom: '1px solid var(--theme-hairline)'}}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg font-extrabold tabular-nums shrink-0"
                      style={{
                        backgroundColor: theme.primary,
                        color: theme.category === 'pastel' ? '#0F172A' : theme.onPrimary,
                        border: theme.category === 'pastel' ? `1px solid ${labelAccent}55` : 'none',
                      }}
                    >
                      {td}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                        {isAr ? `خطة وأولويات اليوم (${dt.toLocaleDateString('ar-EG', {weekday: 'long'})})` : `Today's Plan & Priorities (${dt.toLocaleDateString('en-US', {weekday: 'long'})})`}
                      </h2>
                      <p className="text-xs tabular-nums" style={{color: 'var(--theme-muted)'}}>
                        {isAr ? `إنجاز اليوم: ${score}% · ${todayTasks.length} مهمة` : `Today's progress: ${score}% · ${todayTasks.length} task(s)`}
                      </p>
                    </div>
                  </div>
                  <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                    {scheduledRest ? '🏖️' : mood ? MOOD_META[mood].emoji : '✨'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Top 2 Priorities for Today */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <span>{isAr ? 'أهم أولويتين النهاردة' : "Today's Top 2 Priorities"}</span>
                    </div>
                    {([0, 1] as const).map((idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5"
                        style={{
                          backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                          border: '1px solid var(--theme-hairline)',
                        }}
                      >
                        <Star className="w-4 h-4 shrink-0 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <input
                          type="text"
                          value={todayPriorities[idx]}
                          onChange={(e) =>
                            onUpdateWeeklyNote(weekStartISO, {
                              dayISO: todayISO,
                              priorityIndex: idx,
                              value: e.target.value,
                            })
                          }
                          placeholder={
                            idx === 0
                              ? isAr ? 'اكتب أهم أولوية لليوم...' : 'Write your #1 priority today...'
                              : isAr ? 'الأولوية التانية...' : 'Write your second priority...'
                          }
                          className="w-full bg-transparent text-xs sm:text-sm outline-none"
                          style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                        />
                      </div>
                    ))}

                    {weekNoteData.notes.trim() && (
                      <div
                        className="rounded-xl p-3 text-xs leading-relaxed"
                        style={{
                          backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                          border: `1px solid rgba(${theme.primaryRgb}, 0.28)`,
                          color: isDarkUI ? '#FFFFFF' : '#0F172A',
                        }}
                      >
                        <span className="font-bold me-1.5" style={{color: labelAccent}}>
                          {isAr ? '📝 نية/ملاحظة الأسبوع:' : '📝 Week Note:'}
                        </span>
                        <span className="whitespace-pre-wrap">{weekNoteData.notes}</span>
                      </div>
                    )}
                  </div>

                  {/* Today's Tasks */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                      <span aria-hidden="true">✅</span>
                      <span>{isAr ? 'مهام ومواعيد اليوم' : "Today's Tasks"}</span>
                    </div>
                    {todayTasks.length === 0 ? (
                      <div
                        className="text-xs py-6 text-center rounded-xl border border-dashed"
                        style={{color: 'var(--theme-muted)', borderColor: 'var(--theme-hairline)'}}
                      >
                        {isAr ? 'يومك فاضي ومريح — ركّز على أهم أولوياتك ✨' : 'Clear day ahead — focus on your top priorities ✨'}
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[210px] overflow-y-auto pe-1">
                        {todayTasks.map((ev) => {
                          const done = isEventCompletedOnDate(ev, todayISO);
                          return (
                            <button
                              key={`${ev.id}-${todayISO}`}
                              type="button"
                              onClick={() => onToggleEvent(ev.id, todayISO)}
                              className="w-full text-start px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs cursor-pointer transition-colors"
                              style={{
                                backgroundColor: done ? `rgba(${theme.primaryRgb}, 0.16)` : 'var(--theme-soft)',
                              }}
                            >
                              <span
                                className="w-4 h-4 rounded-md flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: done ? theme.primary : 'transparent',
                                  border: `1.5px solid ${done ? theme.primary : 'var(--theme-muted)'}`,
                                  color: theme.onPrimary,
                                }}
                              >
                                {done && <Check className="w-3 h-3" />}
                              </span>
                              <span className={`flex-1 truncate font-medium ${done ? 'line-through opacity-60' : ''}`}>
                                {ev.title}
                              </span>
                              <span className="text-[11px] tabular-nums shrink-0 opacity-75" dir="ltr">
                                {ev.time}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })() : (
            <motion.div
              key="weekly-full-grid"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.22}}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
            >
              {weekDays.map((iso) => {
                const [y, m, d] = iso.split('-').map(Number);
                const dt = new Date(y, m - 1, d);
                const isToday = iso === todayISO;
                const mood = state.enabledModules.moodAndSafeSentence ? state.moodByDate[iso] : undefined;
                const scheduledRest = getScheduledRestForDate(state, iso);
                const dayEvents = state.agendaEvents
                  .filter((e) => isEventScheduledOnDate(e, iso))
                  .sort((a, b) => a.time.localeCompare(b.time));
                const h = state.dailyHabits[iso];
                const parts: number[] = [];
                if (h) {
                  if (state.enabledStarterHabits.includes('water')) parts.push(Math.min(1, h.water / 8));
                  if (state.enabledStarterHabits.includes('quran')) parts.push(Math.min(1, h.quranPages / 4));
                  if (state.enabledModules.supplements && state.supplementsList.length > 0) {
                    parts.push(Math.min(1, (h.supplements?.length ?? 0) / state.supplementsList.length));
                  }
                  if (state.enabledStarterHabits.includes('steps')) parts.push(Math.min(1, h.steps / 8000));
                }
                const score = parts.length > 0 ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : 0;
                const priorities: [string, string] = weekNoteData.priorities?.[iso] || ['', ''];

                return (
                  <div
                    key={iso}
                    className="rounded-2xl p-3.5 flex flex-col gap-2.5 min-h-[218px]"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.05)' : 'var(--theme-glass-strong)',
                      border: isToday
                        ? `2px solid ${theme.primary}`
                        : `1.5px solid ${isDarkUI ? 'rgba(255,255,255,0.12)' : 'var(--theme-hairline)'}`,
                      boxShadow: isToday ? `0 8px 20px rgba(${theme.primaryRgb}, 0.2)` : undefined,
                    }}
                  >
                    {/* Day Header */}
                    <div
                      className="flex items-center justify-between gap-2 pb-2"
                      style={{borderBottom: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-extrabold tabular-nums shrink-0"
                          style={{
                            backgroundColor: isToday ? theme.primary : `rgba(${theme.primaryRgb}, 0.14)`,
                            color: isToday ? theme.onPrimary : labelAccent,
                          }}
                        >
                          {d}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">
                            {dt.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {weekday: 'long'})}
                          </div>
                          <div className="text-[10px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                            {score}% {isAr ? 'إنجاز' : 'done'}
                          </div>
                        </div>
                      </div>
                      <span className="text-base leading-none shrink-0" aria-hidden="true">
                        {scheduledRest ? '🏖️' : mood ? MOOD_META[mood].emoji : ''}
                      </span>
                    </div>

                    {/* Day Tasks Box */}
                    <div className="flex-1 space-y-1 min-h-[64px]">
                      {dayEvents.length === 0 ? (
                        <div
                          className="text-[11px] py-2 text-center rounded-xl border border-dashed"
                          style={{color: 'var(--theme-muted)', borderColor: 'var(--theme-hairline)'}}
                        >
                          {isAr ? 'لا توجد مهام مسجلة' : 'No tasks scheduled'}
                        </div>
                      ) : (
                        dayEvents.slice(0, 4).map((ev) => {
                          const done = isEventCompletedOnDate(ev, iso);
                          return (
                            <button
                              key={`${ev.id}-${iso}`}
                              type="button"
                              onClick={() => onToggleEvent(ev.id, iso)}
                              className="w-full text-start px-2 py-1 rounded-lg flex items-center gap-1.5 text-[11px] cursor-pointer transition-colors"
                              style={{
                                backgroundColor: done ? `rgba(${theme.primaryRgb}, 0.16)` : 'var(--theme-soft)',
                              }}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: done ? theme.primary : 'transparent',
                                  border: `1.5px solid ${done ? theme.primary : 'var(--theme-muted)'}`,
                                  color: theme.onPrimary,
                                }}
                              >
                                {done && <Check className="w-2.5 h-2.5" />}
                              </span>
                              <span className={`truncate flex-1 ${done ? 'line-through opacity-60' : ''}`}>
                                {ev.title}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* 2 Star-Marked Priority Lines (⭐) */}
                    <div className="pt-2 space-y-1.5" style={{borderTop: '1px dashed var(--theme-hairline)'}}>
                      {([0, 1] as const).map((idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <Star
                            className="w-3.5 h-3.5 shrink-0 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            value={priorities[idx]}
                            onChange={(e) =>
                              onUpdateWeeklyNote(weekStartISO, {
                                dayISO: iso,
                                priorityIndex: idx,
                                value: e.target.value,
                              })
                            }
                            placeholder={
                              idx === 0
                                ? isAr ? 'أهم أولوية...' : 'Top priority...'
                                : isAr ? 'أولوية تانية...' : 'Second priority...'
                            }
                            className="w-full bg-transparent text-[11px] outline-none pb-0.5 border-b"
                            style={{
                              color: isDarkUI ? '#FFFFFF' : '#0F172A',
                              borderColor: isDarkUI ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.16)',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* 8th Grid Slot: Large Theme-Tinted Weekly Notes Box */}
              <div
                className="rounded-2xl p-4 flex flex-col gap-2.5 min-h-[218px]"
                style={{
                  background: isDarkUI
                    ? `linear-gradient(145deg, rgba(${theme.primaryRgb}, 0.24), rgba(15, 23, 42, 0.7))`
                    : `linear-gradient(145deg, rgba(${theme.primaryRgb}, 0.14), rgba(${theme.primaryRgb}, 0.05))`,
                  border: `1.5px solid rgba(${theme.primaryRgb}, 0.42)`,
                }}
              >
                <div className="flex items-center justify-between gap-2 pb-1.5" style={{borderBottom: `1px solid rgba(${theme.primaryRgb}, 0.28)`}}>
                  <h2 className="font-display text-sm font-extrabold flex items-center gap-1.5" style={{color: labelAccent}}>
                    <span aria-hidden="true">📝</span>
                    <span>{isAr ? 'ملاحظات الأسبوع' : 'Week Notes'}</span>
                  </h2>
                  <span className="text-[10px] font-bold opacity-75">
                    {isAr ? 'حفظ تلقائي' : 'Auto-saved'}
                  </span>
                </div>
                <textarea
                  value={weekNoteData.notes}
                  onChange={(e) => onUpdateWeeklyNote(weekStartISO, {notes: e.target.value})}
                  placeholder={
                    isAr
                      ? 'اكتب أفكارك، نيتك للأسبوع، أو حاجات مهم تفتكرها...'
                      : 'Write your thoughts, intentions, or reminders for this week...'
                  }
                  className="flex-1 w-full bg-transparent text-xs leading-relaxed outline-none resize-none min-h-[140px]"
                  style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Habit Stats */}
        <section className="glass-card rounded-3xl p-5 lg:col-span-5 space-y-4">
          <h2 className="font-display text-base font-bold">{c.habitStats}</h2>
          <div className="space-y-4">
            {statRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <span>{row.emoji}</span>
                    <span>{row.label}</span>
                  </span>
                  <span className="font-bold tabular-nums">{row.pct}%</span>
                </div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
                  <motion.div
                    initial={{width: 0}}
                    animate={{width: `${row.pct}%`}}
                    transition={{duration: 0.6, ease: [0.16, 1, 0.3, 1]}}
                    className="h-full rounded-full"
                    style={{
                      background: row.color
                        ? row.color
                        : `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming Schedule (includes Recurring Weekly Events) */}
        <section className="glass-card rounded-3xl p-5 lg:col-span-7 space-y-4">
          <h2 className="font-display text-base font-bold">{c.upcomingEvents}</h2>
          {upcomingOccurrences.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{color: 'var(--theme-muted)'}}>
              {c.noEventsYet}
            </p>
          ) : (
            <ul className="divide-y max-h-[340px] overflow-y-auto pe-1" style={{borderColor: 'var(--theme-hairline)'}}>
              {upcomingOccurrences.map(({key, event: ev, date, completed}) => {
                const icon =
                  ev.category === 'exam'
                    ? '📝'
                    : ev.category === 'workout'
                      ? '🏋️'
                      : ev.category === 'study'
                        ? '📚'
                        : ev.category === 'personal'
                          ? '✨'
                          : '📅';
                return (
                  <li key={key} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleEvent(ev.id, date)}
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: completed ? theme.primary : 'var(--theme-soft)',
                        color: completed ? theme.onPrimary : labelAccent,
                      }}
                    >
                      {completed ? <Check className="w-4 h-4" /> : <span>{icon}</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-sm font-semibold truncate ${completed ? 'line-through opacity-55' : ''}`}>
                          {ev.title}
                        </span>
                        {ev.isRecurring && (
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-md shrink-0"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                            title={isAr ? 'موعد أسبوعي متكرر' : 'Recurring weekly'}
                          >
                            🔄
                          </span>
                        )}
                      </div>
                      <div className="text-xs tabular-nums" style={{color: 'var(--theme-muted)'}}>
                        <span>{date === todayISO ? (isAr ? 'اليوم' : 'Today') : date}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{ev.time}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadEventAsIcs(ev, date)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                      title={isAr ? 'أضف لتقويم الهاتف (.ics)' : 'Add to phone calendar (.ics)'}
                      aria-label={isAr ? 'أضف لتقويم الهاتف' : 'Add to phone calendar'}
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Weekly Habit Fruits Reflection (ثمار العادة الأسبوعية) */}
      <HabitFruitsCard
        fruits={state.habitFruits}
        habitOptions={[
          ...(state.enabledStarterHabits.includes('water')
            ? [{key: 'water', label: c.water, emoji: '💧'}]
            : []),
          ...(state.enabledStarterHabits.includes('quran')
            ? [{key: 'quran', label: c.quran, emoji: '🌙'}]
            : []),
          ...(state.enabledStarterHabits.includes('steps')
            ? [{key: 'steps', label: c.movement, emoji: '👟'}]
            : []),
          ...state.customHabits.map((h) => ({
            key: `custom:${h.id}`,
            label: isAr ? h.nameAr : h.nameEn,
            emoji: h.emoji,
          })),
        ]}
        language={state.language}
        theme={theme}
        onAddFruit={onAddHabitFruit}
        onDeleteFruit={onDeleteHabitFruit}
      />

      {/* Smart Pattern Insights (اكتشافات ذكية عنك) */}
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
        studyLogs={state.studyLogs}
        studySubjects={state.studySubjects || []}
        filterDates={new Set(weekDays)}
        periodLabel={weekRangeLabel}
      />

      {state.enabledModules.tryNewChallenges && onOpenTryNew && (
        <button
          type="button"
          onClick={onOpenTryNew}
          className="w-full glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-start cursor-pointer transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg shrink-0" aria-hidden="true">🎲</span>
            <span className="text-xs sm:text-sm font-semibold truncate">
              {isAr
                ? 'جرّب تحدي الأسبوع أو ابدأ تجربة عادة لـ 7 أيام'
                : 'Try a weekly mini-challenge or 7-day habit trial'}
            </span>
          </div>
          <span
            className="text-xs font-bold whitespace-nowrap shrink-0 px-3 py-1 rounded-xl"
            style={{
              backgroundColor: theme.primary,
              color: theme.category === 'pastel' ? '#0F172A' : theme.onPrimary,
              border: theme.category === 'pastel' ? `1px solid ${labelAccent}55` : 'none',
            }}
          >
            {isAr ? 'افتح ✨' : 'Open ✨'}
          </span>
        </button>
      )}
    </div>
  );
};
