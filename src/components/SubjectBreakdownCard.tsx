import {useMemo} from 'react';
import {BarChart3} from 'lucide-react';
import type {Language, StudyLogEntry, StudySubject} from '../types';

interface Props {
  language: Language;
  studyLogs: StudyLogEntry[];
  studySubjects: StudySubject[];
  compact?: boolean;
  /** Optional filter: only logs whose date starts with this prefix (e.g. '2026-12') or matches a predicate */
  periodLabel?: string;
  filterDates?: Set<string>;
}

const FALLBACK_COLORS = [
  '#4F46E5',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#F97316',
];

export function SubjectBreakdownCard({
  language,
  studyLogs,
  studySubjects,
  compact = false,
  periodLabel,
  filterDates,
}: Props) {
  const isAr = language === 'ar';

  const breakdown = useMemo(() => {
    const filtered = filterDates
      ? studyLogs.filter((l) => filterDates.has(l.date))
      : studyLogs;

    const subjectMap = new Map<string, StudySubject>();
    for (const s of studySubjects) {
      subjectMap.set(s.id, s);
    }

    const totals = new Map<
      string,
      {key: string; name: string; color: string; minutes: number; sessions: number}
    >();

    for (const log of filtered) {
      const mins = Math.max(0, Math.round((Number(log.hours) || 0) * 60));
      if (mins === 0) continue;

      const byId = log.subjectId ? subjectMap.get(log.subjectId) : undefined;
      const byName =
        !byId && log.subject
          ? studySubjects.find(
              (s) => s.name.trim().toLowerCase() === log.subject.trim().toLowerCase()
            )
          : undefined;
      const matched = byId || byName;

      const rawName = matched?.name || log.subject?.trim() || (isAr ? 'عام / غير مصنّف' : 'General');
      const key = matched?.id || `name:${rawName.toLowerCase()}`;

      const prev = totals.get(key);
      if (prev) {
        prev.minutes += mins;
        prev.sessions += 1;
      } else {
        const fallbackIdx = totals.size % FALLBACK_COLORS.length;
        totals.set(key, {
          key,
          name: rawName,
          color: matched?.color || FALLBACK_COLORS[fallbackIdx],
          minutes: mins,
          sessions: 1,
        });
      }
    }

    const items = Array.from(totals.values()).sort((a, b) => b.minutes - a.minutes);
    const totalMinutes = items.reduce((acc, it) => acc + it.minutes, 0);
    return {items, totalMinutes};
  }, [studyLogs, studySubjects, filterDates, isAr]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    if (isAr) {
      if (h === 0) return `${m} د`;
      if (m === 0) return `${h} س`;
      return `${h} س ${m} د`;
    }
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  if (breakdown.items.length === 0) {
    return (
      <div className="paper-card p-4 border border-[var(--line)]">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {isAr ? 'توزيع ساعات المذاكرة حسب المادة' : 'Study Time by Subject'}
            </h3>
          </div>
          {periodLabel && (
            <span className="text-[11px] font-medium text-[var(--ink-soft)]">{periodLabel}</span>
          )}
        </div>
        <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
          {isAr
            ? 'لسه مفيش جلسات مذاكرة متسجلة في الفترة دي. ابدأ تايمر أو سجّل مذاكرة بدون تايمر من ركن المذاكرة.'
            : 'No study sessions logged yet for this period. Start a timer or log manually from Study Corner.'}
        </p>
      </div>
    );
  }

  return (
    <div className={`paper-card border border-[var(--line)] ${compact ? 'p-3.5' : 'p-4 md:p-5'}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <h3 className="text-sm font-bold text-[var(--ink)] truncate">
            {isAr ? 'توزيع ساعات المذاكرة حسب المادة' : 'Study Time by Subject'}
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {periodLabel && (
            <span className="text-[11px] text-[var(--ink-soft)] hidden sm:inline">
              {periodLabel}
            </span>
          )}
          <span className="text-xs font-extrabold tabular-nums text-[var(--accent)]">
            {formatDuration(breakdown.totalMinutes)}
          </span>
        </div>
      </div>

      {/* Stacked proportional overview bar */}
      <div className="w-full h-3 rounded-full overflow-hidden flex bg-[var(--paper-soft)] border border-[var(--line)] mb-3.5">
        {breakdown.items.map((item) => {
          const pct = Math.max(2, (item.minutes / breakdown.totalMinutes) * 100);
          return (
            <div
              key={item.key}
              style={{width: `${pct}%`, backgroundColor: item.color}}
              title={`${item.name}: ${formatDuration(item.minutes)}`}
              className="h-full transition-all duration-300"
            />
          );
        })}
      </div>

      {/* Per-subject breakdown bars */}
      <div className="space-y-2.5">
        {breakdown.items.map((item) => {
          const pct = Math.round((item.minutes / breakdown.totalMinutes) * 100);
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{backgroundColor: item.color}}
                  />
                  <span className="font-semibold text-[var(--ink)] truncate">{item.name}</span>
                  <span className="text-[10px] text-[var(--ink-soft)] shrink-0">
                    ({item.sessions} {isAr ? (item.sessions === 1 ? 'جلسة' : 'جلسات') : 'sess'})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                  <span className="font-bold text-[var(--ink)]">
                    {formatDuration(item.minutes)}
                  </span>
                  <span className="text-[11px] text-[var(--ink-soft)] w-8 text-end">
                    {pct}%
                  </span>
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--paper-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{width: `${Math.max(3, pct)}%`, backgroundColor: item.color}}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
