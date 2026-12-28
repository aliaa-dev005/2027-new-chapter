import React, {useMemo, useState} from 'react';
import {motion} from 'framer-motion';
import {BarChart3, Loader2, Sparkles, TrendingUp} from 'lucide-react';
import type {AppState, ExcuseCategory, MoodKey, SmartInsightReport, ThemeWorld} from '../types';
import {apiFetch} from '../utils/apiKeys';
import {getReadableAccent} from '../themes';

interface SmartInsightsCardProps {
  state: AppState;
  theme: ThemeWorld;
  onSaveInsights: (report: SmartInsightReport) => void;
}

const MOOD_SCORE: Record<MoodKey, number> = {
  joyful: 5,
  proud: 5,
  focused: 4.5,
  calm: 4,
  tired: 2.5,
  stressed: 2,
  sad: 1.5,
};

const EXCUSE_LABEL: Record<ExcuseCategory, {ar: string; en: string; emoji: string}> = {
  study: {ar: 'ضغط الدراسة', en: 'Study Load', emoji: '📚'},
  health: {ar: 'تعب أو صحة', en: 'Health / Fatigue', emoji: '🤒'},
  work: {ar: 'شغل ومهام', en: 'Work', emoji: '💼'},
  sleep: {ar: 'قلة نوم', en: 'Low Sleep', emoji: '😴'},
  travel: {ar: 'سفر / مشوار', en: 'Travel', emoji: '✈️'},
  mood: {ar: 'مزاج أو طاقة', en: 'Mood / Energy', emoji: '🫶'},
  other: {ar: 'أسباب عامة', en: 'Other', emoji: '📝'},
};

const DAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface ComputedStatMetric {
  id: string;
  emoji: string;
  title: string;
  value: string;
  detail: string;
  tone: 'positive' | 'neutral' | 'alert';
}

export const SmartInsightsCard: React.FC<SmartInsightsCardProps> = ({
  state,
  theme,
  onSaveInsights,
}) => {
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const {metrics, statsPayload, monthlyForecast} = useMemo(() => {
    const waterGoal = Math.max(1, state.waterTargetCups ?? 8);
    const moveGoal = Math.max(1, state.movementConfig?.targetAmount ?? 8000);
    const moveLabel = state.movementConfig?.typeLabel?.trim() || (isAr ? 'الحركة' : 'Movement');

    const studyHoursByDate: Record<string, number> = {};
    state.studyLogs.forEach((sl) => {
      studyHoursByDate[sl.date] = Number(((studyHoursByDate[sl.date] || 0) + sl.hours).toFixed(2));
    });

    const allDates = Array.from(
      new Set([
        ...Object.keys(state.dailyHabits),
        ...Object.keys(state.moodByDate),
        ...Object.keys(studyHoursByDate),
      ])
    ).sort();

    // 1. Hydration vs Study Hours
    const hydratedStudy: number[] = [];
    const lowHydratedStudy: number[] = [];
    allDates.forEach((d) => {
      const h = studyHoursByDate[d];
      if (typeof h !== 'number') return;
      const w = state.dailyHabits[d]?.water ?? 0;
      if (w >= waterGoal) hydratedStudy.push(h);
      else lowHydratedStudy.push(h);
    });

    const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
    const hydAvg = avg(hydratedStudy);
    const lowHydAvg = avg(lowHydratedStudy);
    const hydLiftPct = lowHydAvg > 0 ? Math.round(((hydAvg - lowHydAvg) / lowHydAvg) * 100) : null;

    // 2. Movement vs Mood Score
    const activeMood: number[] = [];
    const restMood: number[] = [];
    allDates.forEach((d) => {
      const m = state.moodByDate[d];
      if (!m) return;
      const score = MOOD_SCORE[m] ?? 3;
      const mv = state.dailyHabits[d]?.steps ?? 0;
      if (mv >= Math.max(1, moveGoal * 0.5)) activeMood.push(score);
      else restMood.push(score);
    });
    const activeMoodAvg = avg(activeMood);
    const restMoodAvg = avg(restMood);
    const moodLiftPct = restMoodAvg > 0 ? Math.round(((activeMoodAvg - restMoodAvg) / restMoodAvg) * 100) : null;

    // 3. Top Excuse Category Share
    const excuses = state.freezeExcuses || [];
    const catCounts: Record<string, number> = {};
    excuses.forEach((ex) => {
      const cat = ex.category || 'other';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });
    const topExcuseEntry = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];
    const topExcuseCat = (topExcuseEntry?.[0] as ExcuseCategory) || null;
    const topExcusePct = topExcuseEntry && excuses.length > 0
      ? Math.round((topExcuseEntry[1] / excuses.length) * 100)
      : 0;

    // 4. Best Day of Week by habit completion
    const weekdayScores: Record<number, number[]> = {};
    Object.entries(state.dailyHabits).forEach(([dateStr, dh]) => {
      const dt = new Date(`${dateStr}T12:00:00`);
      if (Number.isNaN(dt.getTime())) return;
      const day = dt.getDay();
      let ratio = 0;
      let count = 0;
      if (state.enabledStarterHabits.includes('water')) {
        ratio += Math.min(1, dh.water / waterGoal);
        count += 1;
      }
      if (state.enabledStarterHabits.includes('quran')) {
        ratio += Math.min(1, dh.quranPages / Math.max(1, state.quranTarget ?? 4));
        count += 1;
      }
      if (state.enabledStarterHabits.includes('steps')) {
        ratio += Math.min(1, dh.steps / moveGoal);
        count += 1;
      }
      if (count > 0) {
        weekdayScores[day] = weekdayScores[day] || [];
        weekdayScores[day].push(ratio / count);
      }
    });
    let bestDay: number | null = null;
    let bestDayPct = 0;
    Object.entries(weekdayScores).forEach(([dayStr, scores]) => {
      const pct = Math.round(avg(scores) * 100);
      if (pct > bestDayPct) {
        bestDayPct = pct;
        bestDay = Number(dayStr);
      }
    });

    const outMetrics: ComputedStatMetric[] = [];

    if (hydratedStudy.length > 0 && lowHydratedStudy.length > 0 && hydLiftPct !== null) {
      outMetrics.push({
        id: 'hydration-study',
        emoji: '💧',
        title: isAr ? 'تأثير المياه على المذاكرة' : 'Hydration vs. Study Hours',
        value: `${hydLiftPct >= 0 ? '+' : ''}${hydLiftPct}%`,
        detail: isAr
          ? `متوسط مذاكرتك ${hydAvg.toFixed(1)} ساعة في الأيام اللي وصلت فيها لـ ${waterGoal} أكواب، مقابل ${lowHydAvg.toFixed(1)} ساعة في غيرها.`
          : `You average ${hydAvg.toFixed(1)}h studying on days you hit ${waterGoal} cups vs ${lowHydAvg.toFixed(1)}h on lighter water days.`,
        tone: hydLiftPct >= 0 ? 'positive' : 'neutral',
      });
    } else if (hydratedStudy.length > 0) {
      outMetrics.push({
        id: 'hydration-study-single',
        emoji: '💧',
        title: isAr ? 'المذاكرة مع شرب المياه' : 'Study on Hydrated Days',
        value: `${hydAvg.toFixed(1)} ${isAr ? 'س' : 'h'}`,
        detail: isAr
          ? `أيام إكمالك للمياه سجّلت فيها متوسط ${hydAvg.toFixed(1)} ساعة مذاكرة (${hydratedStudy.length} أيام).`
          : `On fully hydrated days (${hydratedStudy.length} days), you averaged ${hydAvg.toFixed(1)}h of study.`,
        tone: 'positive',
      });
    }

    if (activeMood.length > 0 && restMood.length > 0 && moodLiftPct !== null) {
      outMetrics.push({
        id: 'movement-mood',
        emoji: '🏃',
        title: isAr ? `تأثير ${moveLabel} على المزاج` : `${moveLabel} vs. Mood`,
        value: `${moodLiftPct >= 0 ? '+' : ''}${moodLiftPct}%`,
        detail: isAr
          ? `تقييم مودك ${activeMoodAvg.toFixed(1)}/5 في أيام النشاط، مقابل ${restMoodAvg.toFixed(1)}/5 في أيام الراحة.`
          : `Mood averages ${activeMoodAvg.toFixed(1)}/5 on active days vs ${restMoodAvg.toFixed(1)}/5 on rest days.`,
        tone: moodLiftPct >= 0 ? 'positive' : 'neutral',
      });
    }

    if (topExcuseCat && excuses.length > 0) {
      const meta = EXCUSE_LABEL[topExcuseCat] || EXCUSE_LABEL.other;
      outMetrics.push({
        id: 'top-excuse',
        emoji: meta.emoji,
        title: isAr ? 'أكتر سبب عطّل عاداتك' : 'Top Habit Blocker',
        value: `${topExcusePct}%`,
        detail: isAr
          ? `«${meta.ar}» يشكّل ${topExcusePct}% من إجمالي الأعذار المسجلة (${topExcuseEntry[1]} من ${excuses.length}).`
          : `${meta.en} accounts for ${topExcusePct}% of logged streak freezes (${topExcuseEntry[1]} of ${excuses.length}).`,
        tone: 'alert',
      });
    }

    if (bestDay !== null && bestDayPct > 0) {
      outMetrics.push({
        id: 'best-day',
        emoji: '🏆',
        title: isAr ? 'أقوى يوم في أسبوعك' : 'Best Day of Your Week',
        value: `${bestDayPct}%`,
        detail: isAr
          ? `يوم ${DAY_NAMES_AR[bestDay]} هو أعلى أيامك التزاماً بمتوسط إنجاز ${bestDayPct}%.`
          : `${DAY_NAMES_EN[bestDay]} is your strongest day with ${bestDayPct}% average completion.`,
        tone: 'positive',
      });
    }

    const payload = {
      totalLoggedDays: allDates.length,
      hydrationVsStudy:
        hydratedStudy.length > 0 && lowHydratedStudy.length > 0
          ? {hydratedAvgHours: Number(hydAvg.toFixed(2)), lowWaterAvgHours: Number(lowHydAvg.toFixed(2)), diffPct: hydLiftPct}
          : null,
      movementVsMood:
        activeMood.length > 0 && restMood.length > 0
          ? {activeAvgMood: Number(activeMoodAvg.toFixed(2)), restAvgMood: Number(restMoodAvg.toFixed(2)), diffPct: moodLiftPct}
          : null,
      topExcuseCategory: topExcuseCat
        ? {category: topExcuseCat, labelAr: EXCUSE_LABEL[topExcuseCat].ar, sharePct: topExcusePct, count: topExcuseEntry[1], total: excuses.length}
        : null,
      bestDayOfWeek: bestDay !== null ? {dayAr: DAY_NAMES_AR[bestDay], dayEn: DAY_NAMES_EN[bestDay], avgPct: bestDayPct} : null,
      excuseCountsByCategory: catCounts,
    };

    // 5. Monthly Habit Impact Forecast (most consistent habit this month)
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const quranUnitLabel = (() => {
      const u = state.quranUnit || 'page';
      if (isAr) {
        if (u === 'rub') return 'ربع';
        if (u === 'hizb') return 'حزب';
        if (u === 'juz') return 'جزء';
        return 'صفحة';
      }
      if (u === 'rub') return 'rub';
      if (u === 'hizb') return 'hizb';
      if (u === 'juz') return 'juz';
      return 'pages';
    })();
    const moveUnitLabel = (() => {
      const u = state.movementConfig?.unit || 'steps';
      if (isAr) {
        if (u === 'min') return 'دقيقة';
        if (u === 'session') return 'جلسة';
        return 'خطوة';
      }
      if (u === 'min') return 'min';
      if (u === 'session') return 'sessions';
      return 'steps';
    })();

    const monthDates = Object.keys(state.dailyHabits).filter((d) => d.startsWith(monthPrefix));
    const candidates: Array<{
      name: string;
      emoji: string;
      activeDays: number;
      monthTotal: number;
      unit: string;
    }> = [];

    if (state.enabledStarterHabits.includes('quran')) {
      const vals = monthDates.map((d) => state.dailyHabits[d]?.quranPages ?? 0).filter((v) => v > 0);
      if (vals.length > 0) {
        candidates.push({
          name: isAr ? 'ورد القرآن' : 'Quran Wird',
          emoji: '📖',
          activeDays: vals.length,
          monthTotal: vals.reduce((a, b) => a + b, 0),
          unit: quranUnitLabel,
        });
      }
    }
    if (state.enabledStarterHabits.includes('water')) {
      const vals = monthDates.map((d) => state.dailyHabits[d]?.water ?? 0).filter((v) => v > 0);
      if (vals.length > 0) {
        candidates.push({
          name: isAr ? 'شرب المياه' : 'Water',
          emoji: '💧',
          activeDays: vals.length,
          monthTotal: vals.reduce((a, b) => a + b, 0),
          unit: isAr ? 'كوب' : 'cups',
        });
      }
    }
    if (state.enabledStarterHabits.includes('steps')) {
      const vals = monthDates.map((d) => state.dailyHabits[d]?.steps ?? 0).filter((v) => v > 0);
      if (vals.length > 0) {
        candidates.push({
          name: moveLabel,
          emoji: '🏃',
          activeDays: vals.length,
          monthTotal: vals.reduce((a, b) => a + b, 0),
          unit: moveUnitLabel,
        });
      }
    }

    (state.customHabits || []).forEach((ch) => {
      const vals = monthDates
        .map((d) => {
          const val = state.dailyHabits[d]?.custom?.[ch.id];
          return typeof val === 'number' ? val : 0;
        })
        .filter((v) => v > 0);
      if (vals.length > 0) {
        candidates.push({
          name: isAr ? ch.nameAr : ch.nameEn,
          emoji: ch.emoji || '✨',
          activeDays: vals.length,
          monthTotal: vals.reduce((a, b) => a + b, 0),
          unit: (isAr ? ch.unitAr : ch.unitEn) || (isAr ? 'مرة' : 'times'),
        });
      }
    });

    candidates.sort((a, b) => b.activeDays - a.activeDays || b.monthTotal - a.monthTotal);
    const bestHabit = candidates[0] || null;
    const forecast = bestHabit
      ? {
          ...bestHabit,
          projectedNextMonthTotal: Math.round(bestHabit.monthTotal + (bestHabit.monthTotal / Math.max(1, bestHabit.activeDays)) * Math.min(30, Math.max(bestHabit.activeDays, 20))),
          simpleDoubleTotal: Math.round(bestHabit.monthTotal * 2),
        }
      : null;

    return {metrics: outMetrics, statsPayload: payload, monthlyForecast: forecast};
  }, [state, isAr]);

  const analyze = async () => {
    setLoading(true);
    setError('');
    try {
      const dates = Array.from(
        new Set([
          ...Object.keys(state.dailyHabits),
          ...Object.keys(state.moodByDate),
          ...Object.keys(state.wellbeingByDate),
        ])
      )
        .sort()
        .slice(-45);

      const dailyRecords = dates.map((d) => ({
        date: d,
        mood: state.moodByDate[d] || null,
        water: state.dailyHabits[d]?.water ?? 0,
        quranPages: state.dailyHabits[d]?.quranPages ?? 0,
        steps: state.dailyHabits[d]?.steps ?? 0,
        supplementsTaken: state.dailyHabits[d]?.supplements?.length ?? 0,
        wellbeing: state.wellbeingByDate[d] || null,
      }));

      const studyHoursByDate: Record<string, number> = {};
      state.studyLogs.forEach((sl) => {
        studyHoursByDate[sl.date] = Number(((studyHoursByDate[sl.date] || 0) + sl.hours).toFixed(2));
      });

      const res = await apiFetch('/api/insights/patterns', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
          dailyRecords,
          studyHoursByDate,
          computedStats: statsPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze patterns.');
      onSaveInsights({
        generatedAt: new Date().toISOString(),
        headline: String(data.headline || ''),
        insights: Array.isArray(data.insights) ? data.insights : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const report = state.smartInsights;

  return (
    <motion.section
      initial={{opacity: 0, y: 10}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
            <span>
              {isAr
                ? isF
                  ? 'إحصائيات واكتشافات ذكية عنكِ ✨'
                  : 'إحصائيات واكتشافات ذكية عنك ✨'
                : 'Data-Driven Pattern Insights ✨'}
            </span>
          </h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'أرقام ونسب حقيقية محسوبة مباشرة من عاداتك ومذاكرتك وأعذارك المسجّلة'
              : 'Real percentages computed directly from your logged habits, study, mood & freezes'}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={analyze}
          className="min-h-[42px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>
            {loading
              ? isAr
                ? 'جاري التحليل...'
                : 'Analyzing...'
              : report
                ? isAr
                  ? 'تحديث التحليل بالذكاء'
                  : 'Refresh AI Analysis'
                : isAr
                  ? 'تحليل أعمق بـ AI'
                  : 'Deep AI Analysis'}
          </span>
        </button>
      </div>

      {/* Monthly Habit Impact Forecast */}
      {monthlyForecast && (
        <div
          className="rounded-2xl p-4 sm:p-5 flex items-start gap-3.5"
          style={{
            background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.14), rgba(${theme.primaryRgb}, 0.06))`,
            border: `1.5px solid rgba(${theme.primaryRgb}, 0.32)`,
          }}
        >
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-sm"
            style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.18)`}}
          >
            {monthlyForecast.emoji}
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{color: labelAccent}}>
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'توقّع أثر أكتر عادة ملتزم بيها' : 'Monthly Habit Impact Forecast'}</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold leading-relaxed" style={{color: 'var(--theme-ink)'}}>
              {isAr
                ? `التزامك بـ «${monthlyForecast.name}» حققلك ${monthlyForecast.monthTotal.toLocaleString()} ${monthlyForecast.unit} الشهر ده، وبنفس الرتم ده خلال شهر كمان هتوصل لـ ${monthlyForecast.simpleDoubleTotal.toLocaleString()} ${monthlyForecast.unit} 🚀`
                : `Your consistency with "${monthlyForecast.name}" achieved ${monthlyForecast.monthTotal.toLocaleString()} ${monthlyForecast.unit} this month — at this pace, in one more month you'll reach ${monthlyForecast.simpleDoubleTotal.toLocaleString()} ${monthlyForecast.unit} 🚀`}
            </p>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? `مبني على ${monthlyForecast.activeDays} ${monthlyForecast.activeDays === 1 ? 'يوم' : 'أيام'} نشاط فعلي الشهر ده.`
                : `Based on ${monthlyForecast.activeDays} active day${monthlyForecast.activeDays === 1 ? '' : 's'} logged this month.`}
            </p>
          </div>
        </div>
      )}

      {/* Live Local Statistical Correlations */}
      {metrics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {metrics.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl p-4 space-y-1.5"
              style={{
                backgroundColor: 'var(--theme-soft)',
                border:
                  m.tone === 'alert'
                    ? '1px solid rgba(244, 63, 94, 0.32)'
                    : '1px solid var(--theme-hairline)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold min-w-0">
                  <span className="text-lg shrink-0">{m.emoji}</span>
                  <span className="truncate">{m.title}</span>
                </div>
                <span
                  className="text-sm font-extrabold tabular-nums px-2 py-0.5 rounded-lg shrink-0"
                  style={{
                    backgroundColor:
                      m.tone === 'alert'
                        ? 'rgba(244, 63, 94, 0.14)'
                        : `rgba(${theme.primaryRgb}, 0.16)`,
                    color: m.tone === 'alert' ? '#E11D48' : labelAccent,
                  }}
                >
                  {m.value}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                {m.detail}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl p-4 text-xs text-center"
          style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
        >
          {isAr
            ? 'سجّل عاداتك ومذاكرتك ومودك ليومين أو أكتر وهتشوف فوراً روابط ونِسَب حقيقية عن إنتاجيتك هنا 📊'
            : 'Log a couple of days of habits, study, and mood to unlock real percentage correlations here 📊'}
        </div>
      )}

      {error && <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>}

      {report && (
        <div className="space-y-3 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
          {report.headline && (
            <p className="text-sm font-medium leading-relaxed" style={{color: labelAccent}}>
              ✨ {report.headline}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {report.insights.map((ins, i) => (
              <div
                key={i}
                className="rounded-2xl p-4 space-y-1.5"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-lg">{ins.emoji}</span>
                  <span>{ins.title}</span>
                </div>
                <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
};

