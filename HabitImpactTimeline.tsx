import React, {useMemo} from 'react';
import {Sparkles, TrendingUp} from 'lucide-react';
import type {AppState, CustomHabit, StarterHabitKey, ThemeWorld} from '../types';

interface HabitImpactTimelineProps {
  state: AppState;
  theme: ThemeWorld;
  habitKey: StarterHabitKey | string;
  label: string;
  emoji: string;
  unitAr: string;
  unitEn: string;
  target: number;
  customHabit?: CustomHabit;
  todayISO: string;
  accentColor: string;
}

const STARTER_UNITS: Record<string, {ar: string; en: string}> = {
  water: {ar: 'كوب مية', en: 'glasses'},
  quran: {ar: 'صفحة', en: 'pages'},
  steps: {ar: 'خطوة', en: 'steps'},
  supplements: {ar: 'يوم التزام', en: 'days'},
};

export const HabitImpactTimeline: React.FC<HabitImpactTimelineProps> = ({
  state,
  theme,
  habitKey,
  label,
  emoji,
  unitAr,
  unitEn,
  target,
  customHabit,
  todayISO,
  accentColor,
}) => {
  const isAr = state.language === 'ar';
  const isEg = isAr && state.arabicTone !== 'msa';
  const isF = state.gender === 'female';

  const resolvedUnit = useMemo(() => {
    if (customHabit) return isAr ? customHabit.unitAr || 'مرة' : customHabit.unitEn || 'times';
    const u = STARTER_UNITS[habitKey];
    if (u) return isAr ? u.ar : u.en;
    return isAr ? unitAr : unitEn;
  }, [customHabit, habitKey, isAr, unitAr, unitEn]);

  const stats = useMemo(() => {
    const entries: Array<{date: string; val: number}> = [];
    for (const [dateKey, day] of Object.entries(state.dailyHabits)) {
      let val = 0;
      if (habitKey === 'water') val = Number(day.water || 0);
      else if (habitKey === 'quran') val = Number(day.quranPages || 0);
      else if (habitKey === 'steps') val = Number(day.steps || 0);
      else if (habitKey === 'supplements') val = Array.isArray(day.supplements) ? day.supplements.length : 0;
      else val = Number(day.custom?.[habitKey] || 0);
      if (val > 0) entries.push({date: dateKey, val});
    }
    entries.sort((a, b) => a.date.localeCompare(b.date));

    const totalUnits = entries.reduce((s, e) => s + e.val, 0);
    const activeDays = entries.length;
    const firstDate = entries[0]?.date || state.chapterStartDate || todayISO;

    const startMs = new Date(`${firstDate}T12:00:00`).getTime();
    const todayMs = new Date(`${todayISO}T12:00:00`).getTime();
    const year = Number(todayISO.slice(0, 4));
    const endOfYearMs = new Date(`${year}-12-31T12:00:00`).getTime();

    const daysElapsed = Math.max(1, Math.floor((todayMs - startMs) / 86400000) + 1);
    const daysRemaining = Math.max(0, Math.floor((endOfYearMs - todayMs) / 86400000));

    const avgPerDay = activeDays > 0 ? totalUnits / daysElapsed : 0;
    const projectedAdditional = Math.round(avgPerDay * daysRemaining);
    const projectedYearTotal = Math.round(totalUnits + projectedAdditional);

    // Build 2-week (14-day) checkpoint nodes from firstDate up to today (+ next upcoming 14-day checkpoint)
    const checkpoints: Array<{
      index: number;
      dateISO: string;
      label: string;
      cumulative: number;
      upcoming?: boolean;
    }> = [];

    const maxNodes = 6;
    const elapsedFortnights = Math.max(1, Math.ceil(daysElapsed / 14));
    const startFortnight = Math.max(1, elapsedFortnights - (maxNodes - 2));

    for (let f = startFortnight; f <= elapsedFortnights; f += 1) {
      const nodeDate = new Date(startMs + f * 14 * 86400000);
      const iso = nodeDate.toISOString().slice(0, 10);
      const cum = entries
        .filter((e) => e.date <= iso)
        .reduce((s, e) => s + e.val, 0);
      checkpoints.push({
        index: f,
        dateISO: iso,
        label: isAr ? `أسبوع ${f * 2}` : `Wk ${f * 2}`,
        cumulative: Math.round(cum),
      });
    }

    // Add next upcoming 2-week milestone projection
    const nextF = elapsedFortnights + 1;
    const nextDate = new Date(startMs + nextF * 14 * 86400000);
    const nextProjected = Math.round(totalUnits + avgPerDay * Math.max(1, Math.floor((nextDate.getTime() - todayMs) / 86400000)));
    checkpoints.push({
      index: nextF,
      dateISO: nextDate.toISOString().slice(0, 10),
      label: isAr ? `القادم (+${nextF * 2} أس)` : `Next (Wk ${nextF * 2})`,
      cumulative: Math.max(Math.round(totalUnits), nextProjected),
      upcoming: true,
    });

    const pacePerWeek = Math.round(avgPerDay * 7);
    const dailyGoalHint = Math.max(1, target);

    return {
      totalUnits: Math.round(totalUnits),
      activeDays,
      daysRemaining,
      avgPerDay,
      pacePerWeek,
      projectedYearTotal,
      checkpoints,
      dailyGoalHint,
    };
  }, [state.dailyHabits, state.chapterStartDate, habitKey, todayISO, target, isAr]);

  const formatNum = (n: number) => n.toLocaleString(isAr ? 'ar-EG' : 'en-US');

  return (
    <div
      className="rounded-3xl p-4 sm:p-5 space-y-4"
      style={{
        backgroundColor: 'var(--theme-soft)',
        border: '1px solid var(--theme-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-sm sm:text-base font-bold flex items-center gap-2">
          <TrendingUp className="w-4 h-4" style={{color: accentColor}} />
          <span>
            {isAr
              ? isEg
                ? `تايم لاين أثر «${label}» وتوقع إنجازك 📈`
                : `مسار أثر «${label}» وتوقع الإنجاز 📈`
              : `${label} Impact Timeline & Projection 📈`}
          </span>
        </h4>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-xl" style={{backgroundColor: `${accentColor}1A`, color: accentColor}}>
          {emoji} {formatNum(stats.activeDays)} {isAr ? 'يوم نشط' : 'active days'}
        </span>
      </div>

      {/* Summary KPIs: Cumulative Milestone Achieved + End-of-Year Projection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className="rounded-2xl p-3.5 space-y-1"
          style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
            <Sparkles className="w-3.5 h-3.5" style={{color: accentColor}} />
            <span>{isAr ? 'الرصيد التراكمي لحد دلوقتي' : 'Cumulative Achieved'}</span>
          </div>
          <div className="font-display text-xl font-extrabold tabular-nums" style={{color: accentColor}}>
            {formatNum(stats.totalUnits)}{' '}
            <span className="text-xs font-bold" style={{color: 'var(--theme-ink)'}}>
              {resolvedUnit}
            </span>
          </div>
          <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? stats.totalUnits > 0
                ? isEg
                  ? isF
                    ? `أنجزتي ${formatNum(stats.totalUnits)} ${resolvedUnit} بمعدل ${formatNum(stats.pacePerWeek)} في الأسبوع — فخورين بيكي 💛`
                    : `أنجزت ${formatNum(stats.totalUnits)} ${resolvedUnit} بمعدل ${formatNum(stats.pacePerWeek)} في الأسبوع — عاش عليك 💛`
                  : `حققت ${formatNum(stats.totalUnits)} ${resolvedUnit} بمعدل ${formatNum(stats.pacePerWeek)} أسبوعياً.`
                : isEg
                  ? 'ابدئي أول تسجيل النهارده وهنشوف الأثر بيكبر سوا!'
                  : 'ابدأ أول تسجيل اليوم لتبدأ رحلة التراكم!'
              : stats.totalUnits > 0
                ? `That's ~${formatNum(stats.pacePerWeek)} ${resolvedUnit} every week.`
                : 'Log your first session today to start your timeline!'}
          </p>
        </div>

        <div
          className="rounded-2xl p-3.5 space-y-1"
          style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
            <span aria-hidden="true">🔮</span>
            <span>{isAr ? 'توقع نهاية السنة على نفس وتيرتك' : 'End-of-Year Pace Projection'}</span>
          </div>
          <div className="font-display text-xl font-extrabold tabular-nums" style={{color: theme.secondary}}>
            {formatNum(stats.totalUnits > 0 ? stats.projectedYearTotal : stats.dailyGoalHint * stats.daysRemaining)}{' '}
            <span className="text-xs font-bold" style={{color: 'var(--theme-ink)'}}>
              {resolvedUnit}
            </span>
          </div>
          <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? stats.totalUnits > 0
                ? isEg
                  ? isF
                    ? `لو كمّلتي بنفس الهمة، هتوصلي للرقم ده في ${formatNum(stats.daysRemaining)} يوم ✨`
                    : `لو كمّلت بنفس الهمة، هتوصل للرقم ده في ${formatNum(stats.daysRemaining)} يوم ✨`
                  : `عند الاستمرار بنفس الوتيرة خلال ${formatNum(stats.daysRemaining)} يوماً متبقياً.`
                : `لو بدأت بهدف ${formatNum(stats.dailyGoalHint)} يومياً هتوصل للرقم ده آخر السنة.`
              : stats.totalUnits > 0
                ? `At your current pace over the remaining ${formatNum(stats.daysRemaining)} days.`
                : `Based on ${formatNum(stats.dailyGoalHint)} ${resolvedUnit}/day remaining.`}
          </p>
        </div>
      </div>

      {/* 2-Week Checkpoints Visual Timeline */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
          {isAr ? 'محطات كل أسبوعين (14 يوم):' : '2-Week Checkpoints (Every 14 Days):'}
        </div>
        <div className="relative flex items-center gap-2 overflow-x-auto pb-2 pt-1">
          {stats.checkpoints.map((cp, idx) => (
            <div key={`${habitKey}-cp-${cp.index}`} className="flex items-center gap-2 shrink-0">
              <div
                className="rounded-2xl px-3 py-2 min-w-[92px] text-center space-y-0.5"
                style={{
                  backgroundColor: cp.upcoming ? 'transparent' : 'var(--theme-glass-strong)',
                  border: cp.upcoming
                    ? `1.5px dashed ${accentColor}`
                    : `1.5px solid ${accentColor}55`,
                }}
              >
                <div className="text-[10px] font-bold" style={{color: cp.upcoming ? accentColor : 'var(--theme-muted)'}}>
                  {cp.label}
                </div>
                <div className="font-display text-sm font-extrabold tabular-nums" style={{color: cp.upcoming ? accentColor : 'var(--theme-ink)'}}>
                  {cp.upcoming ? `~${formatNum(cp.cumulative)}` : formatNum(cp.cumulative)}
                </div>
                <div className="text-[9px] tabular-nums opacity-65">{cp.dateISO.slice(5)}</div>
              </div>
              {idx < stats.checkpoints.length - 1 && (
                <div className="w-5 h-0.5 shrink-0" style={{backgroundColor: `${accentColor}45`}} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
