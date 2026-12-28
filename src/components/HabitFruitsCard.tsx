import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Plus, Trash2} from 'lucide-react';
import type {HabitFruit, Language, ThemeWorld} from '../types';
import {getCurrentWeekKey} from '../store/useAppStore';

interface HabitOption {
  key: string;
  label: string;
  emoji: string;
}

interface HabitFruitsCardProps {
  fruits: HabitFruit[];
  habitOptions: HabitOption[];
  selectedHabitKey?: string;
  language: Language;
  theme: ThemeWorld;
  onAddFruit: (fruit: Omit<HabitFruit, 'id' | 'createdAt'>) => void;
  onDeleteFruit: (id: string) => void;
}

export const HabitFruitsCard: React.FC<HabitFruitsCardProps> = ({
  fruits,
  habitOptions,
  selectedHabitKey,
  language,
  theme,
  onAddFruit,
  onDeleteFruit,
}) => {
  const isAr = language === 'ar';
  const weekKey = getCurrentWeekKey();
  const [chosenKey, setChosenKey] = useState(
    selectedHabitKey || habitOptions[0]?.key || 'general'
  );
  const [text, setText] = useState('');

  const activeKey = selectedHabitKey || chosenKey;
  const activeOption =
    habitOptions.find((o) => o.key === activeKey) ?? {
      key: activeKey,
      label: isAr ? 'عادة يومية' : 'Daily Habit',
      emoji: '🍎',
    };

  const visibleFruits = selectedHabitKey
    ? fruits.filter((f) => f.habitKey === selectedHabitKey)
    : fruits;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddFruit({
      habitKey: activeOption.key,
      habitLabel: `${activeOption.emoji} ${activeOption.label}`,
      weekKey,
      text: text.trim(),
    });
    setText('');
  };

  return (
    <motion.section
      initial={{opacity: 0, y: 10}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <span>🍎</span>
            <span>{isAr ? 'ثمار العادة الأسبوعية' : 'Weekly Habit Fruits'}</span>
          </h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'اكتب التغييرات الإيجابية أو الفوائد أو المشاعر الحلوة التي لاحظتها هذا الأسبوع (اختياري)'
              : 'Optional note on positive changes, benefits, or feelings you noticed this week'}
          </p>
        </div>
        <span
          className="text-[11px] font-semibold px-3 py-1 rounded-xl tabular-nums"
          style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
        >
          {isAr ? `أسبوع ${weekKey}` : `Week ${weekKey}`}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        {!selectedHabitKey && habitOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {habitOptions.map((opt) => {
              const active = chosenKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setChosenKey(opt.key)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                    color: active ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {opt.emoji} {opt.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              isAr
                ? `إيه الثمرة الحلوة اللي حسيت بيها من «${activeOption.label}» الأسبوع ده؟`
                : `What positive benefit did you notice from "${activeOption.label}" this week?`
            }
            className="flex-1 min-h-[44px] rounded-2xl px-4 text-sm outline-none"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="min-h-[44px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'حفظ الثمرة' : 'Save Fruit'}</span>
          </button>
        </div>
      </form>

      {visibleFruits.length === 0 ? (
        <p className="text-xs text-center py-3" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? 'لسّه مفيش ثمار مسجلة — حتى ملاحظة صغيرة بتفرق في تقرير نهاية الشهر ✨'
            : 'No reflections yet — even one small win feeds your monthly AI wrap-up ✨'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {visibleFruits.slice(0, 6).map((f) => (
            <div
              key={f.id}
              className="rounded-2xl p-3.5 flex items-start justify-between gap-2"
              style={{
                backgroundColor: 'var(--theme-soft)',
                borderInlineStart: `3px solid ${theme.primary}`,
              }}
            >
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] font-bold flex items-center gap-2" style={{color: theme.primary}}>
                  <span>{f.habitLabel}</span>
                  <span className="opacity-60 font-normal tabular-nums">{f.weekKey}</span>
                </div>
                <p className="text-xs leading-relaxed">{f.text}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteFruit(f.id)}
                className="p-1.5 opacity-45 hover:opacity-100 hover:text-rose-500 shrink-0 cursor-pointer"
                aria-label="Delete reflection"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
};
