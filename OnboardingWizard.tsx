import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {ChevronLeft, ChevronRight, KeyRound, Sparkles} from 'lucide-react';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, modalEventBlocker, useBodyScrollLock} from './ModalPortal';
import type {
  ArabicFontId,
  ArabicTone,
  EnabledModules,
  Gender,
  Language,
  ProfessionType,
  StarterHabitKey,
  ThemeId,
  ThemeWorld,
  WeekStartDay,
} from '../types';
import {FORMAL_THEMES, PASTEL_THEMES, THEME_WORLDS, VIBRANT_THEMES, getReadableAccent} from '../themes';
import {ProfessionPicker} from './ProfessionPicker';
import {generateDreamEmojis, isStudentUser} from '../utils/dreamEmojis';
import type {OnboardingPayload} from '../store/useAppStore';

interface OnboardingWizardProps {
  open: boolean;
  initialName: string;
  initialChapterTitle: string;
  initialArabicTone: ArabicTone;
  initialArabicFont: ArabicFontId;
  initialGender: Gender;
  initialThemeId: ThemeId;
  initialWallpaperId: string;
  initialStarterHabits: StarterHabitKey[];
  initialModules: EnabledModules;
  initialCoreValue: string;
  language: Language;
  onSetLanguageTone: (lang: Language, tone?: ArabicTone) => void;
  onSetArabicFont: (font: ArabicFontId) => void;
  onPreviewTheme: (themeId: ThemeId, wallpaperId: string) => void;
  onComplete: (payload: OnboardingPayload) => void;
  onOpenAIImport: () => void;
  onOpenAiSettings?: () => void;
}

const TOTAL_STEPS = 7;

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  open,
  initialName,
  initialChapterTitle,
  initialArabicTone,
  initialGender,
  initialThemeId,
  initialWallpaperId,
  initialStarterHabits,
  initialModules,
  initialCoreValue,
  language,
  onSetLanguageTone,
  onPreviewTheme,
  onComplete,
  onOpenAiSettings,
}) => {
  const isAr = language === 'ar';
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [chapterTitle, setChapterTitle] = useState(initialChapterTitle || '2027: A New Chapter');
  const [arabicTone, setArabicTone] = useState<ArabicTone>(initialArabicTone || 'eg');
  const [gender, setGender] = useState<Gender>(initialGender);
  const [themeId, setThemeId] = useState<ThemeId>(initialThemeId);
  const [wallpaperId, setWallpaperId] = useState(initialWallpaperId);
  const [professions, setProfessions] = useState<ProfessionType[]>([]);
  const [customProfessionLabel, setCustomProfessionLabel] = useState('');
  const [userDream, setUserDream] = useState('');
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay>(6);
  const [streakPolicyMode, setStreakPolicyMode] = useState<'strict' | 'balanced' | 'flexible'>('balanced');
  const [showScheduleBuilder, setShowScheduleBuilder] = useState(false);
  const [scheduleSlots, setScheduleSlots] = useState<Array<{title: string; time: string; daysOfWeek: number[]}>>([]);
  const [newSlotTitle, setNewSlotTitle] = useState('');
  const [newSlotTime, setNewSlotTime] = useState('09:00');
  const [newSlotDays, setNewSlotDays] = useState<number[]>([0, 2, 4]);

  useBodyScrollLock(open);

  const dreamEmojis = userDream.trim() ? generateDreamEmojis(userDream) : [];
  const isStudent = isStudentUser(professions);
  const dayLabels = isAr ? ['أح', 'إث', 'ث', 'أر', 'خم', 'جم', 'سب'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const addScheduleSlot = () => {
    if (!newSlotTitle.trim() || newSlotDays.length === 0) return;
    setScheduleSlots((prev) => [
      ...prev,
      {title: newSlotTitle.trim(), time: newSlotTime || '09:00', daysOfWeek: newSlotDays},
    ]);
    setNewSlotTitle('');
  };

  if (!open) return null;

  const isF = gender === 'female';
  const activeTheme: ThemeWorld = THEME_WORLDS[themeId] ?? THEME_WORLDS['splash-blue'];
  const labelAccent = getReadableAccent(activeTheme);
  const isDark = activeTheme.isDark;
  const isPastelActive = activeTheme.category === 'pastel';
  const inputBg = isDark ? 'rgba(255,255,255,0.10)' : '#FFFFFF';
  const inputInk = isDark ? '#F8FAFC' : '#0F172A';
  const inputBorder = isDark ? '1.5px solid rgba(255,255,255,0.18)' : '1.5px solid rgba(15,23,42,0.20)';
  const inputPlaceholderClass = isDark ? 'placeholder:text-slate-300/65' : 'placeholder:text-slate-500';
  const softCardBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.04)';
  const softCardBorder = isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(15,23,42,0.14)';

  const selectTheme = (nextId: ThemeId) => {
    const nextTheme = THEME_WORLDS[nextId];
    const wpId = nextTheme.wallpapers[0].id;
    setThemeId(nextId);
    setWallpaperId(wpId);
    onPreviewTheme(nextId, wpId);
  };

  const FEMALE_RECOMMENDED = new Set<ThemeId>([
    'cosmic-space',
    'pastel-lavender',
    'baby-pink',
    'pastel-mint',
    'sky-pastel',
    'warm-mocha',
  ]);
  const MALE_RECOMMENDED = new Set<ThemeId>(['splash-blue', 'black-gold', 'white-cream']);

  const renderSwatch = (tw: ThemeWorld) => {
    const active = tw.id === themeId;
    const isRecommended = isF ? FEMALE_RECOMMENDED.has(tw.id) : MALE_RECOMMENDED.has(tw.id);
    const isBlackGold = tw.id === 'black-gold';
    const isWhiteNavy = tw.id === 'white-cream';
    const isMocha = tw.id === 'warm-mocha';
    const isBurgundy = tw.id === 'rich-burgundy';
    const isOlive = tw.id === 'earthy-olive';
    const isPastel = tw.category === 'pastel';
    return (
      <button
        key={tw.id}
        type="button"
        onClick={() => selectTheme(tw.id)}
        className="relative rounded-2xl p-2.5 text-start cursor-pointer transition-transform active:scale-95"
        style={{
          background: isBlackGold
            ? 'linear-gradient(135deg, #0F0F13 0%, #1C1A15 65%, #2B2312 100%)'
            : isWhiteNavy
              ? 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 60%, #DBEAFE 100%)'
              : isMocha
                ? 'linear-gradient(135deg, #6F4E37 0%, #9E7558 65%, #C8A98E 100%)'
                : isBurgundy
                  ? 'linear-gradient(135deg, #720E28 0%, #9D174D 100%)'
                  : isOlive
                    ? 'linear-gradient(135deg, #556B2F 0%, #3F4E2C 100%)'
                    : `linear-gradient(135deg, ${tw.primary}, ${tw.secondary})`,
          color: isBlackGold
            ? '#F5D061'
            : isWhiteNavy
              ? '#1E3A8A'
              : isPastel
                ? '#1E293B'
                : tw.onPrimary,
          border: isBlackGold
            ? '1.5px solid rgba(212, 175, 55, 0.7)'
            : isWhiteNavy
              ? '1.5px solid rgba(30, 58, 138, 0.45)'
              : isPastel
                ? '1px solid rgba(30, 41, 59, 0.14)'
                : isRecommended
                  ? '1.5px solid rgba(255, 255, 255, 0.6)'
                  : '1px solid transparent',
          outline: active ? '2.5px solid var(--theme-ink)' : 'none',
          outlineOffset: '2px',
        }}
      >
        {isRecommended && (
          <span
            className="inline-block mb-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none"
            style={{
              backgroundColor: isPastel || isWhiteNavy ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.24)',
              color: isBlackGold ? '#FDE68A' : isWhiteNavy ? '#1E3A8A' : isPastel ? '#1E293B' : '#FFFFFF',
            }}
          >
            {isAr ? (isF ? 'مقترح لكِ ✨' : 'مقترح لك ✨') : 'Recommended ✨'}
          </span>
        )}
        <div className="text-xs font-bold truncate">{isAr ? tw.nameAr : tw.nameEn}</div>
        <div className="text-[11px]">{tw.emojis.slice(0, 3).join(' ')}</div>
      </button>
    );
  };

  const finish = (openAiAfter = false) => {
    confetti({
      particleCount: 65,
      spread: 75,
      origin: {y: 0.65},
      colors: [activeTheme.primary, activeTheme.secondary, '#FFD166', '#FFFFFF'],
    });
    onComplete({
      userName: name.trim(),
      chapterTitle: chapterTitle.trim() || '2027: A New Chapter',
      arabicTone,
      gender,
      themeId,
      wallpaperId,
      enabledStarterHabits: initialStarterHabits,
      enabledModules: initialModules,
      customHabits: [],
      supplements: [],
      coreValue: initialCoreValue,
      firstGoal: '',
      profession: professions[0],
      professions,
      customProfessionLabel: customProfessionLabel.trim() || undefined,
      userDream: userDream.trim() || undefined,
      dreamEmojis: dreamEmojis.length > 0 ? dreamEmojis : undefined,
      weekStartDay,
      streakPolicyMode,
      scheduleEvents: scheduleSlots.map((s) => ({
        title: s.title,
        time: s.time,
        category: 'study' as const,
        daysOfWeek: s.daysOfWeek,
      })),
    });
    if (openAiAfter && onOpenAiSettings) {
      window.setTimeout(() => onOpenAiSettings(), 120);
    }
  };

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);
  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      className={MODAL_BACKDROP_CLASS}
    >
      <motion.div
        initial={{scale: 0.94, y: 18, opacity: 0}}
        animate={{scale: 1, y: 0, opacity: 1}}
        transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
        {...modalEventBlocker}
        className={`${MODAL_PANEL_CLASS} rounded-[32px] p-6 sm:p-7 w-full max-w-lg my-auto space-y-5`}
        style={{border: `2px solid ${activeTheme.primary}55`}}
      >
        {/* Header: Brand + Step Counter + Language toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <img src="/app-logo.svg" alt="" className="w-9 h-9 rounded-xl shrink-0 shadow-sm" />
              <div>
                <div className="text-[11px] font-bold" style={{color: labelAccent}}>
                  {isAr ? `خطوة ${step + 1} من ${TOTAL_STEPS}` : `Step ${step + 1} of ${TOTAL_STEPS}`}
                </div>
                <div className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                  {chapterTitle || '2027: A New Chapter'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-xl" style={{backgroundColor: 'var(--theme-soft)'}}>
              {(
                [
                  {id: 'eg', label: 'مصري', lang: 'ar' as Language, tone: 'eg' as ArabicTone},
                  {id: 'msa', label: 'فصحى', lang: 'ar' as Language, tone: 'msa' as ArabicTone},
                  {id: 'en', label: 'EN', lang: 'en' as Language, tone: undefined},
                ]
              ).map((opt) => {
                const active = opt.lang === 'en' ? language === 'en' : language === 'ar' && arabicTone === opt.tone;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.tone) setArabicTone(opt.tone);
                      onSetLanguageTone(opt.lang, opt.tone);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                    style={{
                      backgroundColor: active ? activeTheme.primary : 'transparent',
                      color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Smooth progress bar */}
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
            <motion.div
              className="h-full rounded-full"
              animate={{width: `${progressPct}%`}}
              transition={{duration: 0.25}}
              style={{backgroundColor: activeTheme.primary}}
            />
          </div>
        </div>

        {/* One Clean Card Per Step */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`ob-step-${step}`}
            initial={{opacity: 0, x: isAr ? -16 : 16}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: 0, x: isAr ? 16 : -16}}
            transition={{duration: 0.2}}
            className="min-h-[210px] flex flex-col justify-center space-y-4 py-1"
          >
            {step === 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug">
                  {isAr
                    ? arabicTone === 'msa'
                      ? isF
                        ? 'أهلاً بكِ! ما اسمكِ وعنوان فصلكِ؟ ✨'
                        : 'أهلاً بك! ما اسمك وعنوان فصلك؟ ✨'
                      : isF
                        ? 'أهلاً بيكي! اسمك إيه؟ ✨'
                        : 'أهلاً بيك! اسمك إيه؟ ✨'
                    : 'Welcome! What should we call you? ✨'}
                </h2>
                <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'ممكن كمان تختار عنوان خاص لسنتك الجديدة.' : 'You can also give your new chapter a custom title.'}
                </p>
                <input
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isAr ? (isF ? 'مثلاً: علياء / سارة' : 'مثلاً: عمر / أحمد') : 'e.g., Sara / Omar'}
                  className={`w-full min-h-[48px] rounded-2xl px-4 text-sm font-medium outline-none ${inputPlaceholderClass}`}
                  style={{
                    backgroundColor: inputBg,
                    color: inputInk,
                    border: inputBorder,
                  }}
                />
                <input
                  type="text"
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder="2027: A New Chapter"
                  className={`w-full min-h-[42px] rounded-2xl px-4 text-xs font-medium outline-none ${inputPlaceholderClass}`}
                  style={{
                    backgroundColor: inputBg,
                    color: inputInk,
                    border: inputBorder,
                  }}
                />
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug">
                  {isAr ? 'عشان أكلمك بالأسلوب الصح:' : 'Choose how we address you:'}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {(['female', 'male'] as Gender[]).map((g) => {
                    const active = gender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className="min-h-[82px] rounded-2xl text-base font-bold flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                        style={{
                          backgroundColor: active ? activeTheme.primary : 'var(--theme-soft)',
                          color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                          border: active ? '2px solid transparent' : '1px solid var(--theme-hairline)',
                        }}
                      >
                        <span className="text-2xl">{g === 'female' ? '👩' : '👨'}</span>
                        <span>{g === 'female' ? (isAr ? 'بنت' : 'Female') : (isAr ? 'ولد' : 'Male')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold">
                  {isAr
                    ? arabicTone === 'msa'
                      ? 'اختر عالم ألوانك المفضل 🎨'
                      : isF
                        ? 'اختاري لونك المفضل 🎨'
                        : 'اختار لونك المفضل 🎨'
                    : 'Pick your favorite theme world 🎨'}
                </h2>
                <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pe-1">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                      🌈 {isAr ? 'ألوان مبهجة' : 'Vibrant & Joyful'}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{VIBRANT_THEMES.map(renderSwatch)}</div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                      🫧 {isAr ? 'ألوان هادية' : 'Calm Pastels'}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{PASTEL_THEMES.map(renderSwatch)}</div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                      👑 {isAr ? 'ألوان رسمية' : 'Formal & Classic'}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{FORMAL_THEMES.map(renderSwatch)}</div>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold">
                  {isAr
                    ? arabicTone === 'msa'
                      ? 'ما طبيعة يومك حالياً؟ (اختياري)'
                      : isF
                        ? 'بتعملي إيه في يومك دلوقتي؟ (اختياري)'
                        : 'بتعمل إيه في يومك دلوقتي؟ (اختياري)'
                    : 'What best describes your day? (Optional)'}
                </h2>
                <ProfessionPicker
                  selected={professions}
                  onChange={setProfessions}
                  theme={activeTheme}
                  isAr={isAr}
                  accentColor={labelAccent}
                  customLabel={customProfessionLabel}
                  onChangeCustomLabel={setCustomProfessionLabel}
                />

                {/* Optional Class / Lecture Schedule Editor */}
                <div
                  className="rounded-2xl p-3 space-y-2.5"
                  style={{backgroundColor: softCardBg, border: softCardBorder}}
                >
                  <button
                    type="button"
                    onClick={() => setShowScheduleBuilder((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-bold cursor-pointer"
                    style={{color: labelAccent}}
                  >
                    <span>
                      {isAr
                        ? isStudent
                          ? '📅 ضيف جدول محاضراتك / حصصك الأسبوعي'
                          : '📅 ضيف جدولك الأسبوعي الثابت (اختياري)'
                        : '📅 Add weekly class / routine schedule (optional)'}
                    </span>
                    <span>{showScheduleBuilder ? '−' : '+'}</span>
                  </button>

                  {showScheduleBuilder && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={newSlotTitle}
                          onChange={(e) => setNewSlotTitle(e.target.value)}
                          placeholder={isAr ? 'مثلاً: محاضرة رياضيات / تمرين' : 'e.g. Math Lecture / Workout'}
                          className={`flex-1 min-w-[140px] min-h-[36px] rounded-xl px-2.5 text-xs font-medium outline-none ${inputPlaceholderClass}`}
                          style={{
                            backgroundColor: inputBg,
                            color: inputInk,
                            border: inputBorder,
                          }}
                        />
                        <input
                          type="time"
                          value={newSlotTime}
                          onChange={(e) => setNewSlotTime(e.target.value)}
                          className="min-h-[36px] rounded-xl px-2 text-xs font-medium outline-none"
                          style={{
                            backgroundColor: inputBg,
                            color: inputInk,
                            border: inputBorder,
                          }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {dayLabels.map((lbl, idx) => {
                          const on = newSlotDays.includes(idx);
                          return (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() =>
                                setNewSlotDays((prev) =>
                                  on ? prev.filter((d) => d !== idx) : [...prev, idx]
                                )
                              }
                              className="h-7 min-w-[30px] px-1.5 rounded-lg text-[10px] font-bold cursor-pointer"
                              style={{
                                backgroundColor: on ? activeTheme.primary : 'var(--theme-glass-strong)',
                                color: on ? activeTheme.onPrimary : 'var(--theme-ink)',
                              }}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={addScheduleSlot}
                          className="ms-auto min-h-[30px] px-3 rounded-lg text-[11px] font-bold cursor-pointer"
                          style={{backgroundColor: activeTheme.primary, color: activeTheme.onPrimary}}
                        >
                          {isAr ? '+ إضافة' : '+ Add'}
                        </button>
                      </div>

                      {scheduleSlots.length > 0 && (
                        <div className="space-y-1">
                          {scheduleSlots.map((slot, i) => (
                            <div
                              key={`${slot.title}-${i}`}
                              className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px]"
                              style={{backgroundColor: 'var(--theme-glass-strong)'}}
                            >
                              <span className="truncate font-semibold">
                                {slot.time} · {slot.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => setScheduleSlots((prev) => prev.filter((_, idx) => idx !== i))}
                                className="opacity-65 hover:opacity-100 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug">
                  {isAr ? 'حلمك الكبير السنة دي إيه؟ ✨' : 'What is your big dream this chapter? ✨'}
                </h2>
                <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'اختياري — بنطلع لك منه رموز تزيّن صفحتك الرئيسية.' : 'Optional — we turn it into inspiring emojis for your Home screen.'}
                </p>
                <input
                  type="text"
                  value={userDream}
                  onChange={(e) => setUserDream(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثلاً: أسافر اليابان، أبقى دكتورة، أفتح براند خاص...'
                      : 'e.g. Travel to Japan, become a doctor, launch my brand...'
                  }
                  className={`w-full min-h-[48px] rounded-2xl px-4 text-sm font-medium outline-none ${inputPlaceholderClass}`}
                  style={{
                    backgroundColor: inputBg,
                    color: inputInk,
                    border: inputBorder,
                  }}
                />
                {dreamEmojis.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
                    <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'رموز حلمك:' : 'Your dream vibes:'}
                    </span>
                    {dreamEmojis.map((em) => (
                      <span
                        key={em}
                        className="px-2.5 py-1 rounded-xl text-lg"
                        style={{backgroundColor: 'var(--theme-soft)'}}
                      >
                        {em}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  {isAr ? 'أسبوعك بيبدأ يوم إيه؟ 📅' : 'Which day does your week start? 📅'}
                </h2>
                <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'هنظبّط المخطط الأسبوعي والشهري تلقائياً يبدأ من اليوم ده.'
                    : 'Both your Weekly and Monthly planners will align to start on this day.'}
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {day: 6 as WeekStartDay, ar: 'السبت', en: 'Saturday'},
                      {day: 0 as WeekStartDay, ar: 'الأحد', en: 'Sunday'},
                      {day: 1 as WeekStartDay, ar: 'الإثنين', en: 'Monday'},
                    ]
                  ).map((opt) => {
                    const active = weekStartDay === opt.day;
                    return (
                      <button
                        key={opt.day}
                        type="button"
                        onClick={() => setWeekStartDay(opt.day)}
                        className="min-h-[58px] rounded-2xl text-sm font-bold cursor-pointer transition-all active:scale-95"
                        style={{
                          backgroundColor: active ? activeTheme.primary : 'var(--theme-soft)',
                          color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                          border: active ? '2px solid transparent' : '1px solid var(--theme-hairline)',
                        }}
                      >
                        {isAr ? opt.ar : opt.en}
                      </button>
                    );
                  })}
                </div>

                {/* Streak Freeze Policy Mode */}
                <div className="pt-3 border-t space-y-2.5" style={{borderColor: 'var(--theme-hairline)'}}>
                  <div className="text-sm font-bold">
                    {isAr ? 'نظام التجميد ومحاسبة النفس 🧊' : 'Streak Freeze Policy 🧊'}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          mode: 'strict' as const,
                          emoji: '🛡️',
                          ar: 'صارم',
                          en: 'Strict',
                          subAr: '3/شهر',
                          subEn: '3/mo',
                        },
                        {
                          mode: 'balanced' as const,
                          emoji: '⚖️',
                          ar: 'متوازن',
                          en: 'Balanced',
                          subAr: '6/شهر',
                          subEn: '6/mo',
                        },
                        {
                          mode: 'flexible' as const,
                          emoji: '🌿',
                          ar: 'مرن بعذر',
                          en: 'Flexible',
                          subAr: 'بعذر فقط',
                          subEn: 'With excuse',
                        },
                      ]
                    ).map((opt) => {
                      const active = streakPolicyMode === opt.mode;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => setStreakPolicyMode(opt.mode)}
                          className="min-h-[66px] px-2 rounded-2xl text-xs font-bold cursor-pointer transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5"
                          style={{
                            backgroundColor: active ? activeTheme.primary : 'var(--theme-soft)',
                            color: active ? activeTheme.onPrimary : 'var(--theme-ink)',
                            border: active ? '2px solid transparent' : '1px solid var(--theme-hairline)',
                          }}
                        >
                          <span className="text-base">{opt.emoji}</span>
                          <span>{isAr ? opt.ar : opt.en}</span>
                          <span className="text-[10px] opacity-80">{isAr ? opt.subAr : opt.subEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4 text-center">
                <div
                  className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: `rgba(${activeTheme.primaryRgb}, 0.16)`,
                    color: labelAccent,
                    border: `1.5px solid rgba(${activeTheme.primaryRgb}, 0.35)`,
                  }}
                >
                  <KeyRound className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-bold">
                    {isAr ? 'جاهز تبدأ فصلك الجديد! 🎉' : 'You’re ready to begin! 🎉'}
                  </h2>
                  <div
                    className="rounded-2xl p-4 text-xs sm:text-sm leading-relaxed font-medium"
                    style={{
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `rgba(${activeTheme.primaryRgb}, 0.14)`,
                      color: isDark ? '#F1F5F9' : '#0F172A',
                      border: isDark ? `1px solid rgba(${activeTheme.primaryRgb}, 0.30)` : `1.5px solid ${labelAccent}55`,
                    }}
                  >
                    {isAr
                      ? 'عشان الـ AI يشتغل معاك بلا حدود، وصّل مفتاح Gemini API المجاني من الإعدادات ⚙️ — وبدون مفتاح متاح ليك محاولتين تجريبيتين بس'
                      : 'For unlimited AI coaching and smart voice ✨, connect your free Gemini API key in Settings ⚙️ — without a key you get 2 free trial uses.'}
                  </div>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => finish(false)}
                    className="w-full min-h-[48px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-transform active:scale-[0.98]"
                    style={{
                      background: `linear-gradient(135deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
                      color: isPastelActive ? '#0F172A' : activeTheme.onPrimary,
                      border: isPastelActive ? `1.5px solid ${labelAccent}55` : 'none',
                    }}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isAr ? 'يلا نبدأ دلوقتي ✨' : 'Enter My New Chapter ✨'}</span>
                  </button>
                  {onOpenAiSettings && (
                    <button
                      type="button"
                      onClick={() => finish(true)}
                      className="w-full min-h-[40px] rounded-2xl text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: softCardBg,
                        color: labelAccent,
                        border: isDark ? `1px solid rgba(${activeTheme.primaryRgb}, 0.30)` : `1.5px solid ${labelAccent}44`,
                      }}
                    >
                      {isAr ? 'دخول وإضافة مفتاح Gemini دلوقتي 🔑' : 'Enter & Add Gemini Key Now 🔑'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Navigation Footer (Back / Next) */}
        {step < TOTAL_STEPS - 1 && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[42px] px-4 rounded-2xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
              }}
            >
              <PrevIcon className="w-4 h-4" />
              <span>{isAr ? 'السابق' : 'Back'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({length: TOTAL_STEPS}).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Step ${idx + 1}`}
                  onClick={() => setStep(idx)}
                  className="h-2 rounded-full transition-all cursor-pointer"
                  style={{
                    width: idx === step ? '18px' : '6px',
                    backgroundColor: idx === step ? labelAccent : isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)',
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
              className="min-h-[42px] px-5 rounded-2xl text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm"
              style={{
                backgroundColor: activeTheme.primary,
                color: isPastelActive ? '#0F172A' : activeTheme.onPrimary,
                border: isPastelActive ? `1.5px solid ${labelAccent}55` : 'none',
              }}
            >
              <span>{isAr ? 'التالي' : 'Next'}</span>
              <NextIcon className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
