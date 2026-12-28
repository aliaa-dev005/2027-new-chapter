import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {HeartHandshake, Plus, ShieldCheck, Trash2, X} from 'lucide-react';
import type {BadHabit, Gender, Language, ThemeWorld} from '../types';
import {diffDaysISO} from '../store/useAppStore';
import {getReadableAccent} from '../themes';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface BadHabitsTrackerProps {
  habits: BadHabit[];
  todayISO: string;
  language: Language;
  gender: Gender;
  theme: ThemeWorld;
  onAddBadHabit: (habit: Omit<BadHabit, 'id' | 'slipUps'>) => void;
  onDeleteBadHabit: (id: string) => void;
  onLogSlipUp: (id: string, dateISO: string, trigger: string) => void;
}

const BAD_HABIT_PRESETS: Array<{titleAr: string; titleEn: string; emoji: string; repAr: string; repEn: string}> = [
  {titleAr: 'السهر', titleEn: 'Late-night scrolling', emoji: '🌙', repAr: 'قراءة صفحتين أو شاي دافي', repEn: 'Read 2 pages or warm tea'},
  {titleAr: 'السكر الزائد', titleEn: 'Excess sugar', emoji: '🍬', repAr: 'ثمرة فاكهة + كوباية مية', repEn: 'Fresh fruit + water'},
  {titleAr: 'تصفح الهاتف بلا هدف', titleEn: 'Doomscrolling', emoji: '📱', repAr: '5 أنفاس عميقة أو تمشية دقيقتين', repEn: '5 deep breaths or 2-min walk'},
];

const TRIGGER_CHIPS_AR = ['ملل', 'ضغط وتوتر', 'سهر وتعب', 'وحدة', 'إشعارات الموبايل', 'تأجيل'];
const TRIGGER_CHIPS_EN = ['Boredom', 'Stress', 'Tiredness', 'Loneliness', 'Notifications', 'Procrastination'];

export const BadHabitsTracker: React.FC<BadHabitsTrackerProps> = ({
  habits,
  todayISO,
  language,
  gender,
  theme,
  onAddBadHabit,
  onDeleteBadHabit,
  onLogSlipUp,
}) => {
  const isAr = language === 'ar';
  const isF = gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('📱');
  const [replacement, setReplacement] = useState('');

  const [slipTarget, setSlipTarget] = useState<BadHabit | null>(null);
  const [trigger, setTrigger] = useState('');
  const [afterSlipMsg, setAfterSlipMsg] = useState<string>('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !replacement.trim()) return;
    onAddBadHabit({
      title: title.trim(),
      emoji: emoji.trim() || '🛡️',
      replacement: replacement.trim(),
      cleanStartDate: todayISO,
    });
    setTitle('');
    setReplacement('');
    setShowAdd(false);
  };

  const handleSlipSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slipTarget || !trigger.trim()) return;
    onLogSlipUp(slipTarget.id, todayISO, trigger.trim());
    setAfterSlipMsg(
      isAr
        ? `كلنا بنقع ونقوم 💚 سجلنا المحفز في يومياتك عشان نفهمه سوا. المرة الجاية جرّب البديل: «${slipTarget.replacement}».`
        : `No shame — progress isn't linear 💚 Logged the trigger to your journal. Next craving, try: "${slipTarget.replacement}".`
    );
    setTrigger('');
    setSlipTarget(null);
    window.setTimeout(() => setAfterSlipMsg(''), 6500);
  };

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'التخلص من عادة سيئة' : 'Break a Bad Habit'}
            </h2>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'ركّز على البديل الإيجابي وأيام الاستمرار.'
                : 'Focus on positive replacements and compassionate clean streaks'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="min-h-[40px] px-4 rounded-2xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة عادة' : 'Add Habit'}</span>
        </button>
      </div>

      {afterSlipMsg && (
        <div
          className="rounded-2xl p-3.5 text-xs leading-relaxed flex items-start justify-between gap-2"
          style={{
            backgroundColor: 'rgba(0, 179, 107, 0.14)',
            border: '1px solid rgba(0, 179, 107, 0.35)',
          }}
        >
          <span>{afterSlipMsg}</span>
          <button type="button" onClick={() => setAfterSlipMsg('')} className="opacity-60 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {habits.length === 0 ? (
        <p className="text-sm text-center py-5" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? isF
              ? 'مفيش عادات مضافة حالياً — أضيفي أي عادة حابة تستبدليها بخطوة إيجابية لطيفة 🌱'
              : 'مفيش عادات مضافة حالياً — أضف أي عادة حابب تستبدلها بخطوة إيجابية لطيفة 🌱'
            : 'No habits here yet — add any habit you want to gently replace with a positive action 🌱'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {habits.map((h) => {
            const cleanDays = diffDaysISO(h.cleanStartDate, todayISO);
            return (
              <div
                key={h.id}
                className="rounded-2xl p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: '1px solid var(--theme-hairline)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none">{h.emoji}</span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold truncate">{h.title}</h3>
                      <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                        {isAr ? `البديل الإيجابي: ${h.replacement}` : `Replacement: ${h.replacement}`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteBadHabit(h.id)}
                    className="p-1.5 opacity-45 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    aria-label="Delete habit"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div
                    className="px-3.5 py-2 rounded-xl flex items-baseline gap-1.5"
                    style={{backgroundColor: 'var(--theme-glass-strong)'}}
                  >
                    <span className="font-display text-xl font-bold tabular-nums" style={{color: labelAccent}}>
                      {cleanDays}
                    </span>
                    <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'أيام التحرر' : 'clean days'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSlipTarget(h);
                      setTrigger('');
                    }}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'rgba(255, 84, 0, 0.13)',
                      color: '#C94400',
                    }}
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>{isAr ? 'سجّل عثرة / لحظة ضعف' : 'Log a Slip-up'}</span>
                  </button>
                </div>

                {h.slipUps.length > 0 && (
                  <div className="text-[10px] pt-1 border-t" style={{borderColor: 'var(--theme-hairline)', color: 'var(--theme-muted)'}}>
                    {isAr
                      ? `آخر محفز مسجّل: ${h.slipUps[0].trigger} (${h.slipUps.length} لحظات تعلّم)`
                      : `Latest trigger: ${h.slipUps[0].trigger} (${h.slipUps.length} learning moment(s))`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Add Bad Habit to Quit */}
      <ModalPortal open={showAdd}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowAdd(false)}
        >
          <motion.form
            onSubmit={handleAdd}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'التخلص من عادة سيئة' : 'Break a Bad Habit'}
                </h3>
                <button type="button" onClick={() => setShowAdd(false)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BAD_HABIT_PRESETS.map((p) => (
                  <button
                    key={p.titleEn}
                    type="button"
                    onClick={() => {
                      setTitle(isAr ? p.titleAr : p.titleEn);
                      setEmoji(p.emoji);
                      setReplacement(isAr ? p.repAr : p.repEn);
                    }}
                    className="px-2.5 py-1 rounded-xl text-xs font-medium cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {p.emoji} {isAr ? p.titleAr : p.titleEn}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  className="w-14 min-h-[44px] rounded-2xl text-center text-xl outline-none"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  maxLength={2}
                />
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isAr ? 'العادة اللي عايز تسيبها (مثلاً: السهر)' : 'Habit to quit (e.g., Late scrolling)'}
                  className="flex-1 min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              <input
                type="text"
                required
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                placeholder={
                  isAr
                    ? 'البديل الإيجابي وقت الرغبة (مثلاً: كوباية مية + تنفس عميق)'
                    : 'Positive replacement action when cravings hit'
                }
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer">
                  {isAr ? 'ابدأ العد التنازلي للتحرر' : 'Start Clean Streak'}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal: Compassionate Slip-Up & Trigger Logger */}
      <ModalPortal open={Boolean(slipTarget)}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setSlipTarget(null)}
        >
          <motion.form
            onSubmit={handleSlipSubmit}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
            <h3 className="font-display text-lg font-bold">
              {isAr ? `لحظة تعلّم مع «${slipTarget?.title ?? ''}» 🫂` : `Learning moment on "${slipTarget?.title ?? ''}" 🫂`}
            </h3>
              <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'مفيش لوم ولا تأنيب! إيه المحفز اللي خلاك تحس بالرغبة دي؟ هنكتبه في يومياتك عشان نلاحظ الأنماط مع بعض.'
                  : 'Zero shame! What triggered this craving? We will log it to your journal so AI can spot helpful patterns.'}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {(isAr ? TRIGGER_CHIPS_AR : TRIGGER_CHIPS_EN).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setTrigger(chip)}
                    className="px-2.5 py-1 rounded-xl text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: trigger === chip ? theme.primary : 'var(--theme-soft)',
                      color: trigger === chip ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder={isAr ? 'اكتب المحفز (مثلاً: كنت مضغوط بعد الشغل)...' : 'What was the trigger?...'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlipTarget(null)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer">
                  {isAr ? 'تسجيل بلطف في يومياتي' : 'Log Gently to Journal'}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>
    </section>
  );
};
