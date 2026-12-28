import React, {useMemo, useState} from 'react';
import {
  CalendarClock,
  Check,
  ExternalLink,
  Layers,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type {SyllabusPlan, SyllabusResource, SyllabusUnitLog, ThemeWorld} from '../types';
import {addDaysISO} from '../store/useAppStore';
import {apiFetch} from '../utils/apiKeys';

interface SyllabusSplitterProps {
  plans: SyllabusPlan[];
  todayISO: string;
  theme: ThemeWorld;
  isAr: boolean;
  defaultSubject?: string;
  onSyncTodayLessons?: (plan: SyllabusPlan, lessons: string[]) => void;
  onAddPlan: (plan: SyllabusPlan) => void;
  onUpdatePlan: (planId: string, updater: (p: SyllabusPlan) => SyllabusPlan) => void;
  onDeletePlan: (planId: string) => void;
}

const REVIEW_INTERVALS = [1, 3, 7, 14, 30];

const SUB_PRESETS = ['محاضرة', 'درس', 'شابتر', 'فصل'];
const PARENT_PRESETS = ['وحدة', 'باب', 'موديول'];

function daysBetweenISO(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T12:00:00`).getTime();
  const b = new Date(`${toISO}T12:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 1;
  return Math.max(1, Math.ceil((b - a) / 86400000));
}

function buildLocalRevisionPlan(plan: SyllabusPlan, daysLeft: number, isAr: boolean): string {
  const withNotes = plan.items.filter((i) => i.notes?.trim() || i.resourceUrl?.trim());
  const resLines = (plan.resources || []).map(
    (r, idx) => `${idx + 1}. ${r.title}${r.url ? ` — ${r.url}` : ''}${r.notes ? ` (${r.notes})` : ''}`
  );
  if (isAr) {
    const lines = [
      `خطة المراجعة النهائية لمادة ${plan.subject} (${daysLeft} يوم متبقي حتى ${plan.examDate})`,
      '',
      `1. المراجعة السريعة (${Math.max(1, Math.ceil(daysLeft * 0.4))} يوم):`,
      `• مرّ على كل الـ ${plan.items.length} ${plan.subUnitType} وعلّم النقاط الصعبة.`,
      ...(withNotes.length > 0
        ? [`• راجع ملاحظاتك المحفوظة في: ${withNotes.map((w) => w.label).join('، ')}.`]
        : []),
      '',
      `2. التثبيت وحل الأسئلة (${Math.max(1, Math.ceil(daysLeft * 0.4))} يوم):`,
      '• حل امتحانات سنوات سابقة أو تمارين شاملة بتوقيت حقيقي.',
      '• خصّص وقتاً أطول للأجزاء التي أخطأت فيها.',
      '',
      `3. اللمسات الأخيرة (${Math.max(1, Math.floor(daysLeft * 0.2))} يوم):`,
      '• مراجعة خفيفة للملخصات والقوانين فقط + نوم جيد قبل الامتحان.',
    ];
    if (resLines.length > 0) {
      lines.push('', 'المصادر والملخصات المحفوظة:', ...resLines);
    }
    return lines.join('\n');
  }
  const lines = [
    `Final Revision Plan for ${plan.subject} (${daysLeft} day(s) until ${plan.examDate})`,
    '',
    `1. Rapid Sweep (${Math.max(1, Math.ceil(daysLeft * 0.4))}d):`,
    `• Skim all ${plan.items.length} ${plan.subUnitType}(s) and flag weak spots.`,
    ...(withNotes.length > 0
      ? [`• Prioritize your saved notes in: ${withNotes.map((w) => w.label).join(', ')}.`]
      : []),
    '',
    `2. Active Recall & Past Papers (${Math.max(1, Math.ceil(daysLeft * 0.4))}d):`,
    '• Run timed practice sets and review every mistake.',
    '',
    `3. Light Recap (${Math.max(1, Math.floor(daysLeft * 0.2))}d):`,
    '• Review summary sheets only and get solid sleep before exam day.',
  ];
  if (resLines.length > 0) {
    lines.push('', 'Saved Resources:', ...resLines);
  }
  return lines.join('\n');
}

export const SyllabusSplitter: React.FC<SyllabusSplitterProps> = ({
  plans,
  todayISO,
  theme,
  isAr,
  defaultSubject,
  onSyncTodayLessons,
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
}) => {
  const [showForm, setShowForm] = useState(plans.length === 0);
  const [subject, setSubject] = useState(defaultSubject || '');
  const [daysLeft, setDaysLeft] = useState(14);
  const [subType, setSubType] = useState(isAr ? 'محاضرة' : 'Lecture');
  const [subCount, setSubCount] = useState(12);
  const [hasParent, setHasParent] = useState(false);
  const [parentType, setParentType] = useState(isAr ? 'وحدة' : 'Unit');
  const [parentCount, setParentCount] = useState(4);
  const [divisionBy, setDivisionBy] = useState<'sub' | 'parent'>('sub');
  const [expandedId, setExpandedId] = useState<string | null>(plans[0]?.id ?? null);
  const [editingItemKey, setEditingItemKey] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState<Record<string, string>>({});
  const [newLessonParent, setNewLessonParent] = useState<Record<string, string>>({});
  const [newResTitle, setNewResTitle] = useState<Record<string, string>>({});
  const [newResUrl, setNewResUrl] = useState<Record<string, string>>({});
  const [revLoadingId, setRevLoadingId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubj = subject.trim();
    const safeDays = Math.max(1, Math.min(365, Number(daysLeft) || 1));
    const safeSubCount = Math.max(1, Math.min(200, Number(subCount) || 1));
    const safeParentCount = hasParent ? Math.max(1, Math.min(50, Number(parentCount) || 1)) : 0;
    if (!cleanSubj) return;

    const cleanSubType = subType.trim() || (isAr ? 'درس' : 'Lesson');
    const cleanParentType = parentType.trim() || (isAr ? 'وحدة' : 'Unit');

    const items: SyllabusUnitLog[] = [];
    if (hasParent && safeParentCount > 0) {
      const basePerParent = Math.floor(safeSubCount / safeParentCount);
      const extra = safeSubCount % safeParentCount;
      let cursor = 1;
      for (let p = 1; p <= safeParentCount; p += 1) {
        const groupSize = basePerParent + (p <= extra ? 1 : 0);
        const parentLabel = `${cleanParentType} ${p}`;
        for (let k = 0; k < groupSize; k += 1) {
          items.push({
            id: `syl-${Date.now()}-${cursor}`,
            label: `${cleanSubType} ${cursor}`,
            done: false,
            parentLabel,
          });
          cursor += 1;
        }
      }
    } else {
      for (let i = 1; i <= safeSubCount; i += 1) {
        items.push({
          id: `syl-${Date.now()}-${i}`,
          label: `${cleanSubType} ${i}`,
          done: false,
        });
      }
    }

    const plan: SyllabusPlan = {
      id: `plan-${Date.now()}`,
      subject: cleanSubj,
      examDate: addDaysISO(todayISO, safeDays),
      initialDays: safeDays,
      subUnitType: cleanSubType,
      subUnitCount: safeSubCount,
      hasParentUnit: hasParent && safeParentCount > 0,
      parentUnitType: hasParent ? cleanParentType : undefined,
      parentUnitCount: hasParent ? safeParentCount : undefined,
      divisionBy: hasParent ? divisionBy : 'sub',
      items,
      createdAt: todayISO,
    };
    onAddPlan(plan);
    setExpandedId(plan.id);
    setSubject(defaultSubject || '');
    setShowForm(false);
  };

  const previewQuota = useMemo(() => {
    const d = Math.max(1, Number(daysLeft) || 1);
    const total = divisionBy === 'parent' && hasParent ? Math.max(1, Number(parentCount) || 1) : Math.max(1, Number(subCount) || 1);
    const unitName = divisionBy === 'parent' && hasParent ? parentType || (isAr ? 'وحدة' : 'unit') : subType || (isAr ? 'درس' : 'item');
    return {
      quota: Math.ceil(total / d),
      unitName,
    };
  }, [daysLeft, divisionBy, hasParent, parentCount, subCount, parentType, subType, isAr]);

  return (
    <section className="glass-card rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
            <Layers className="w-4 h-4 shrink-0" style={{color: theme.primary}} />
            <span>{isAr ? 'مقسّم المنهج الهرمي' : 'Hierarchical Syllabus Splitter'}</span>
          </h3>
          <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'قسّم المادة بالوحدة الصغيرة أو الكبيرة مع إعادة توزيع تلقائي لو يوم فاتك 🔄'
              : 'Split by sub-unit or parent unit with automatic rebalancing if you miss a day 🔄'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[36px] px-3 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? (isAr ? 'إغلاق' : 'Close') : isAr ? 'مادة جديدة' : 'New Plan'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl p-4 space-y-3"
          style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isAr ? 'اسم المادة (مثلاً: بايو / رياضة)...' : 'Subject name...'}
              className="sm:col-span-2 min-h-[38px] rounded-xl px-3 text-xs outline-none bg-white/75 dark:bg-black/25"
            />
            <div className="flex items-center gap-1.5 rounded-xl px-3 bg-white/75 dark:bg-black/25">
              <span className="text-[11px] opacity-70 shrink-0">{isAr ? 'الأيام:' : 'Days:'}</span>
              <input
                type="number"
                min={1}
                max={365}
                value={daysLeft}
                onChange={(e) => setDaysLeft(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[38px] bg-transparent text-xs font-bold tabular-nums outline-none"
              />
            </div>
          </div>

          {/* Sub-unit Type & Count */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
              {isAr ? 'نوع الوحدة الصغيرة:' : 'Sub-unit type:'}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {SUB_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSubType(p)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: subType === p ? theme.primary : 'var(--theme-glass-strong)',
                    color: subType === p ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {p}
                </button>
              ))}
              <input
                type="text"
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
                placeholder={isAr ? 'اسم مخصص...' : 'Custom...'}
                className="w-24 min-h-[28px] rounded-lg px-2 text-[11px] outline-none bg-white/75 dark:bg-black/25"
              />
              <div className="ms-auto flex items-center gap-1.5">
                <span className="text-[11px] opacity-75">{isAr ? 'العدد:' : 'Count:'}</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={subCount}
                  onChange={(e) => setSubCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 min-h-[30px] rounded-lg px-2 text-xs font-bold text-center tabular-nums outline-none bg-white/75 dark:bg-black/25"
                />
              </div>
            </div>
          </div>

          {/* Optional Parent / Macro Unit */}
          <div className="space-y-2 pt-1 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
            <button
              type="button"
              onClick={() => setHasParent((v) => !v)}
              className="flex items-center justify-between w-full text-start cursor-pointer"
            >
              <span className="text-[11px] font-bold">
                {isAr ? 'إضافة وحدة أكبر / أبواب تحتوي على الدروس (اختياري)' : 'Add optional parent/macro units (e.g., Units / Chapters)'}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold"
                style={{
                  backgroundColor: hasParent ? theme.primary : 'var(--theme-glass-strong)',
                  color: hasParent ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {hasParent ? (isAr ? 'مفعّل' : 'ON') : isAr ? 'اختياري' : 'OFF'}
              </span>
            </button>

            {hasParent && (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PARENT_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setParentType(p)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: parentType === p ? theme.primary : 'var(--theme-glass-strong)',
                        color: parentType === p ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {p}
                    </button>
                  ))}
                  <input
                    type="text"
                    value={parentType}
                    onChange={(e) => setParentType(e.target.value)}
                    placeholder={isAr ? 'مخصص...' : 'Custom...'}
                    className="w-24 min-h-[28px] rounded-lg px-2 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                  />
                  <div className="ms-auto flex items-center gap-1.5">
                    <span className="text-[11px] opacity-75">{isAr ? 'العدد:' : 'Count:'}</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={parentCount}
                      onChange={(e) => setParentCount(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 min-h-[30px] rounded-lg px-2 text-xs font-bold text-center tabular-nums outline-none bg-white/75 dark:bg-black/25"
                    />
                  </div>
                </div>

                {/* Division Preference */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDivisionBy('sub')}
                    className="min-h-[34px] rounded-xl text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: divisionBy === 'sub' ? theme.primary : 'var(--theme-glass-strong)',
                      color: divisionBy === 'sub' ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? `تقسيم يومي بالـ ${subType || 'صغيرة'}` : 'Split by Sub-Unit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDivisionBy('parent')}
                    className="min-h-[34px] rounded-xl text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: divisionBy === 'parent' ? theme.primary : 'var(--theme-glass-strong)',
                      color: divisionBy === 'parent' ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? `تقسيم يومي بالـ ${parentType || 'كبيرة'}` : 'Split by Macro Unit'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-bold tabular-nums" style={{color: theme.primary}}>
              {isAr
                ? `الهدف اليومي: ${previewQuota.quota} ${previewQuota.unitName} / يوم ✨`
                : `Daily quota: ${previewQuota.quota} ${previewQuota.unitName}/day ✨`}
            </span>
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
            >
              {isAr ? 'إنشاء الخطة 📅' : 'Create Plan 📅'}
            </button>
          </div>
        </form>
      )}

      {/* Active Syllabus Plans */}
      {plans.length === 0 ? (
        !showForm && (
          <p className="text-xs text-center py-4" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'اضغط «مادة جديدة» لتقسيم منهجك بذكاء.' : 'Tap “New Plan” to split your syllabus.'}
          </p>
        )
      ) : (
        <div className="space-y-3">
          {plans.map((plan) => {
            const doneItems = plan.items.filter((i) => i.done).length;
            const totalItems = plan.items.length || 1;
            const remainingItems = Math.max(0, totalItems - doneItems);
            const daysLeftNow = daysBetweenISO(todayISO, plan.examDate);

            // Auto-rebalance calculation based on actual remaining units and days left!
            const remainingParents = plan.hasParentUnit
              ? new Set(plan.items.filter((i) => !i.done && i.parentLabel).map((i) => i.parentLabel)).size
              : 0;
            const effectiveRemaining =
              plan.divisionBy === 'parent' && plan.hasParentUnit ? remainingParents : remainingItems;
            const dailyQuota = remainingItems === 0 ? 0 : Math.ceil(effectiveRemaining / daysLeftNow);
            const originalQuota = Math.ceil(
              (plan.divisionBy === 'parent' && plan.hasParentUnit
                ? plan.parentUnitCount || 1
                : plan.subUnitCount) / Math.max(1, plan.initialDays)
            );
            const needsRebalance = remainingItems > 0 && dailyQuota > originalQuota;
            const pct = Math.round((doneItems / totalItems) * 100);
            const expanded = expandedId === plan.id;

            const groupedParents = new Map<string, SyllabusUnitLog[]>();
            if (plan.hasParentUnit) {
              plan.items.forEach((it) => {
                const key = it.parentLabel || (isAr ? 'عام' : 'General');
                const arr = groupedParents.get(key) || [];
                arr.push(it);
                groupedParents.set(key, arr);
              });
            }

            return (
              <div
                key={plan.id}
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : plan.id)}
                    className="flex-1 text-start min-w-0 cursor-pointer space-y-0.5"
                  >
                    <div className="text-sm font-bold flex items-center gap-2 flex-wrap">
                      <span className="truncate">{plan.subject}</span>
                      <span
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold tabular-nums"
                        style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: theme.primary}}
                      >
                        {daysLeftNow} {isAr ? 'يوم متبقي' : 'd left'}
                      </span>
                    </div>
                    <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                      {doneItems}/{totalItems} {plan.subUnitType} ·{' '}
                      {remainingItems === 0
                        ? isAr ? 'خلصت المادة كلها 🎉' : 'Completed 🎉'
                        : isAr
                          ? `مطلوب اليوم: ${dailyQuota} ${plan.divisionBy === 'parent' && plan.hasParentUnit ? plan.parentUnitType : plan.subUnitType}`
                          : `Today: ${dailyQuota} ${plan.divisionBy === 'parent' && plan.hasParentUnit ? plan.parentUnitType : plan.subUnitType}`}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlan(plan.id)}
                    className="p-1.5 opacity-55 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0"
                    aria-label={isAr ? 'حذف الخطة' : 'Delete plan'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{width: `${pct}%`, backgroundColor: theme.primary}}
                  />
                </div>

                {/* Missed Day Auto-Rebalance Banner */}
                {needsRebalance && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/12 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                    <span className="flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 shrink-0" />
                      {isAr
                        ? `تم إعادة التوزيع تلقائياً: هدفك الجديد ${dailyQuota} يومياً عشان تلحق قبل ${plan.examDate}`
                        : `Auto-rebalanced: new target is ${dailyQuota}/day to finish by ${plan.examDate}`}
                    </span>
                  </div>
                )}

                {onSyncTodayLessons && remainingItems > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const pending = plan.items.filter((i) => !i.done);
                      const count = Math.max(1, dailyQuota);
                      const todayLessons =
                        plan.divisionBy === 'parent' && plan.hasParentUnit
                          ? (() => {
                              const parentOrder: string[] = [];
                              pending.forEach((it) => {
                                const key = it.parentLabel || it.label;
                                if (!parentOrder.includes(key)) parentOrder.push(key);
                              });
                              const picked = new Set(parentOrder.slice(0, count));
                              return pending
                                .filter((it) => picked.has(it.parentLabel || it.label))
                                .map((it) => it.label);
                            })()
                          : pending.slice(0, count).map((it) => it.label);
                      if (todayLessons.length > 0) {
                        onSyncTodayLessons(plan, todayLessons);
                      }
                    }}
                    className="w-full min-h-[32px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                      color: theme.primary,
                      border: `1px solid rgba(${theme.primaryRgb}, 0.25)`,
                    }}
                  >
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? `مزامنة دروس اليوم مع مهامي 📅`
                        : `Sync Today's Lessons to Tasks 📅`}
                    </span>
                  </button>
                )}

                {expanded && (() => {
                  const toggleLessonDone = (itemId: string) => {
                    onUpdatePlan(plan.id, (prev) => ({
                      ...prev,
                      items: prev.items.map((x) => {
                        if (x.id !== itemId) return x;
                        const nextDone = !x.done;
                        return {
                          ...x,
                          done: nextDone,
                          completedAt: nextDone ? todayISO : undefined,
                          reviewDates: nextDone
                            ? REVIEW_INTERVALS.map((d) => addDaysISO(todayISO, d))
                            : undefined,
                          completedReviews: nextDone ? x.completedReviews || [] : [],
                        };
                      }),
                    }));
                  };

                  const toggleReviewCheck = (itemId: string, reviewDate: string) => {
                    onUpdatePlan(plan.id, (prev) => ({
                      ...prev,
                      items: prev.items.map((x) => {
                        if (x.id !== itemId) return x;
                        const cur = x.completedReviews || [];
                        const next = cur.includes(reviewDate)
                          ? cur.filter((d) => d !== reviewDate)
                          : [...cur, reviewDate];
                        return {...x, completedReviews: next};
                      }),
                    }));
                  };

                  const dueReviews: Array<{item: SyllabusUnitLog; reviewDate: string}> = [];
                  plan.items.forEach((it) => {
                    if (!it.done || !it.reviewDates) return;
                    it.reviewDates.forEach((rd) => {
                      if (rd <= todayISO && !(it.completedReviews || []).includes(rd)) {
                        dueReviews.push({item: it, reviewDate: rd});
                      }
                    });
                  });

                  const handleAddCustomLesson = () => {
                    const title = (newLessonTitle[plan.id] || '').trim();
                    if (!title) return;
                    const pLabel = plan.hasParentUnit
                      ? (newLessonParent[plan.id] || '').trim() || `${plan.parentUnitType || (isAr ? 'وحدة' : 'Unit')} 1`
                      : undefined;
                    onUpdatePlan(plan.id, (prev) => ({
                      ...prev,
                      subUnitCount: prev.subUnitCount + 1,
                      items: [
                        ...prev.items,
                        {
                          id: `syl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                          label: title,
                          done: false,
                          parentLabel: pLabel,
                        },
                      ],
                    }));
                    setNewLessonTitle((m) => ({...m, [plan.id]: ''}));
                  };

                  const handleAddResource = () => {
                    const title = (newResTitle[plan.id] || '').trim();
                    if (!title) return;
                    const url = (newResUrl[plan.id] || '').trim();
                    const res: SyllabusResource = {
                      id: `res-${Date.now()}`,
                      title,
                      url: url || undefined,
                    };
                    onUpdatePlan(plan.id, (prev) => ({
                      ...prev,
                      resources: [...(prev.resources || []), res],
                    }));
                    setNewResTitle((m) => ({...m, [plan.id]: ''}));
                    setNewResUrl((m) => ({...m, [plan.id]: ''}));
                  };

                  const handleGenerateRevisionPlan = async () => {
                    setRevLoadingId(plan.id);
                    try {
                      const res = await apiFetch('/api/syllabus/revision-plan', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({
                          subject: plan.subject,
                          examDate: plan.examDate,
                          daysLeft: daysLeftNow,
                          language: isAr ? 'ar' : 'en',
                          lessons: plan.items.map((it) => ({
                            label: it.label,
                            parentLabel: it.parentLabel,
                            notes: it.notes,
                            resourceUrl: it.resourceUrl,
                          })),
                          resources: plan.resources || [],
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      const planText =
                        res.ok && typeof data.plan === 'string' && data.plan.trim()
                          ? data.plan.trim()
                          : buildLocalRevisionPlan(plan, daysLeftNow, isAr);
                      onUpdatePlan(plan.id, (prev) => ({...prev, revisionPlan: planText}));
                    } catch {
                      onUpdatePlan(plan.id, (prev) => ({
                        ...prev,
                        revisionPlan: buildLocalRevisionPlan(plan, daysLeftNow, isAr),
                      }));
                    } finally {
                      setRevLoadingId(null);
                    }
                  };

                  const renderLessonChip = (item: SyllabusUnitLog) => {
                    const noteKey = `${plan.id}:${item.id}`;
                    const isEditing = editingItemKey === noteKey;
                    const hasMeta = Boolean(item.notes?.trim() || item.resourceUrl?.trim());
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="inline-flex items-center gap-1 rounded-xl p-0.5" style={{backgroundColor: 'var(--theme-glass-strong)'}}>
                          <button
                            type="button"
                            onClick={() => toggleLessonDone(item.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all"
                            style={{
                              backgroundColor: item.done ? theme.primary : 'transparent',
                              color: item.done ? theme.onPrimary : 'var(--theme-ink)',
                              opacity: item.done ? 0.9 : 1,
                            }}
                          >
                            {item.done && <Check className="w-3 h-3" />}
                            <span className={item.done ? 'line-through' : ''}>{item.label}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItemKey(isEditing ? null : noteKey)}
                            title={isAr ? 'ملاحظات ورابط الدرس' : 'Lesson notes & link'}
                            className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer relative"
                          >
                            <StickyNote className="w-3 h-3" style={{color: hasMeta ? theme.primary : undefined}} />
                            {hasMeta && (
                              <span
                                className="absolute top-0.5 end-0.5 w-1.5 h-1.5 rounded-full"
                                style={{backgroundColor: theme.primary}}
                              />
                            )}
                          </button>
                        </div>

                        {isEditing && (
                          <div
                            className="rounded-xl p-2 space-y-1.5 w-full sm:w-64"
                            style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
                          >
                            <textarea
                              rows={2}
                              value={item.notes || ''}
                              onChange={(e) =>
                                onUpdatePlan(plan.id, (prev) => ({
                                  ...prev,
                                  items: prev.items.map((x) =>
                                    x.id === item.id ? {...x, notes: e.target.value} : x
                                  ),
                                }))
                              }
                              placeholder={isAr ? 'ملخص أو نقاط صعبة في الدرس...' : 'Key points or tricky notes...'}
                              className="w-full rounded-lg px-2 py-1 text-[11px] outline-none bg-white/75 dark:bg-black/25 resize-none"
                            />
                            <input
                              type="url"
                              value={item.resourceUrl || ''}
                              onChange={(e) =>
                                onUpdatePlan(plan.id, (prev) => ({
                                  ...prev,
                                  items: prev.items.map((x) =>
                                    x.id === item.id ? {...x, resourceUrl: e.target.value} : x
                                  ),
                                }))
                              }
                              placeholder={isAr ? 'رابط فيديو أو ملخص (اختياري)...' : 'Resource URL (optional)...'}
                              className="w-full rounded-lg px-2 py-1 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                            />
                          </div>
                        )}
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-3 pt-1">
                      {/* Spaced Repetition Due Reviews */}
                      {dueReviews.length > 0 && (
                        <div
                          className="rounded-xl p-2.5 space-y-1.5"
                          style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.12)`, border: `1px solid rgba(${theme.primaryRgb}, 0.28)`}}
                        >
                          <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: theme.primary}}>
                            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isAr
                                ? `مراجعات التكرار المتباعد المستحقة (${dueReviews.length})`
                                : `Due Spaced-Repetition Reviews (${dueReviews.length})`}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {dueReviews.slice(0, 8).map(({item, reviewDate}) => (
                              <button
                                key={`${item.id}-${reviewDate}`}
                                type="button"
                                onClick={() => toggleReviewCheck(item.id, reviewDate)}
                                className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white/80 dark:bg-black/30 hover:opacity-80 flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" style={{color: theme.primary}} />
                                <span>{item.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Syllabus Index */}
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pe-1">
                        {plan.hasParentUnit
                          ? Array.from(groupedParents.entries()).map(([pLabel, children]) => {
                              const pDone = children.every((c) => c.done);
                              return (
                                <div key={pLabel} className="space-y-1">
                                  <div
                                    className="text-[11px] font-bold flex items-center justify-between px-1"
                                    style={{color: pDone ? '#10B981' : theme.primary}}
                                  >
                                    <span>{pLabel}</span>
                                    <span className="tabular-nums opacity-75">
                                      {children.filter((c) => c.done).length}/{children.length}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {children.map((item) => renderLessonChip(item))}
                                  </div>
                                </div>
                              );
                            })
                          : (
                            <div className="flex flex-wrap gap-1.5">
                              {plan.items.map((item) => renderLessonChip(item))}
                            </div>
                          )}
                      </div>

                      {/* Add Custom Lesson to Index */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
                        <input
                          type="text"
                          value={newLessonTitle[plan.id] || ''}
                          onChange={(e) => setNewLessonTitle((m) => ({...m, [plan.id]: e.target.value}))}
                          placeholder={isAr ? 'أضف درساً مخصصاً للفهرس...' : 'Add lesson to index...'}
                          className="flex-1 min-w-[140px] min-h-[32px] rounded-lg px-2.5 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                        />
                        {plan.hasParentUnit && (
                          <input
                            type="text"
                            value={newLessonParent[plan.id] || ''}
                            onChange={(e) => setNewLessonParent((m) => ({...m, [plan.id]: e.target.value}))}
                            placeholder={plan.parentUnitType || (isAr ? 'الوحدة' : 'Unit')}
                            className="w-24 min-h-[32px] rounded-lg px-2 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                          />
                        )}
                        <button
                          type="button"
                          onClick={handleAddCustomLesson}
                          className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold theme-btn-primary cursor-pointer flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{isAr ? 'إضافة' : 'Add'}</span>
                        </button>
                      </div>

                      {/* Subject Resources & Summaries */}
                      <div className="space-y-1.5 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
                        <div className="text-[11px] font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                          <Link2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'مصادر وملخصات المادة' : 'Subject Resources & Summaries'}</span>
                        </div>
                        {(plan.resources || []).length > 0 && (
                          <div className="space-y-1">
                            {(plan.resources || []).map((r) => (
                              <div
                                key={r.id}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] bg-white/60 dark:bg-black/20"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-semibold truncate">{r.title}</span>
                                  {r.url && (
                                    <a
                                      href={r.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 underline shrink-0"
                                      style={{color: theme.primary}}
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdatePlan(plan.id, (prev) => ({
                                      ...prev,
                                      resources: (prev.resources || []).filter((x) => x.id !== r.id),
                                    }))
                                  }
                                  className="opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={newResTitle[plan.id] || ''}
                            onChange={(e) => setNewResTitle((m) => ({...m, [plan.id]: e.target.value}))}
                            placeholder={isAr ? 'عنوان ملخص / مرجع...' : 'Summary / resource title...'}
                            className="flex-1 min-w-[120px] min-h-[30px] rounded-lg px-2 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                          />
                          <input
                            type="url"
                            value={newResUrl[plan.id] || ''}
                            onChange={(e) => setNewResUrl((m) => ({...m, [plan.id]: e.target.value}))}
                            placeholder={isAr ? 'الرابط (اختياري)' : 'URL (optional)'}
                            className="w-36 min-h-[30px] rounded-lg px-2 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                          />
                          <button
                            type="button"
                            onClick={handleAddResource}
                            className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer"
                            style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: theme.primary}}
                          >
                            + {isAr ? 'حفظ' : 'Save'}
                          </button>
                        </div>
                      </div>

                      {/* 100% Complete — Comprehensive Final Revision Plan */}
                      {remainingItems === 0 && (
                        <div
                          className="rounded-2xl p-3 space-y-2"
                          style={{
                            backgroundColor: `rgba(${theme.primaryRgb}, 0.12)`,
                            border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold flex items-center gap-1.5" style={{color: theme.primary}}>
                              <Sparkles className="w-3.5 h-3.5" />
                              {isAr ? 'مبروك! خلّصت المنهج — خطة المراجعة الشاملة جاهزة 🎉' : 'Syllabus complete! Final Revision Plan ready 🎉'}
                            </span>
                            <button
                              type="button"
                              disabled={revLoadingId === plan.id}
                              onClick={handleGenerateRevisionPlan}
                              className="min-h-[32px] px-3 rounded-xl text-[11px] font-bold theme-btn-primary cursor-pointer disabled:opacity-60"
                            >
                              {revLoadingId === plan.id
                                ? isAr ? 'جاري التوليد...' : 'Generating...'
                                : isAr ? 'توليد خطة المراجعة بالـ AI ✨' : 'Generate AI Revision Plan ✨'}
                            </button>
                          </div>
                          {plan.revisionPlan && (
                            <pre
                              className="whitespace-pre-wrap text-[11px] leading-relaxed font-sans rounded-xl p-2.5 bg-white/75 dark:bg-black/25 max-h-56 overflow-y-auto"
                            >
                              {plan.revisionPlan}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
