import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {apiFetch} from '../utils/apiKeys';
import {
  Archive,
  Check,
  Dices,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  ScrollText,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppState,
  ChallengeCategory,
  ChallengeTimeframe,
  HabitTrial,
  MiniChallenge,
  ThemeWorld,
} from '../types';
import {addDaysISO, defaultWellbeingBattery, diffDaysISO, getCycleInfo} from '../store/useAppStore';
import {getReadableAccent} from '../themes';

interface TryNewCardProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onAddChallenge: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed'>) => void;
  onCompleteChallenge: (id: string, rating: number, note: string) => void;
  onRemoveChallenge: (id: string) => void;
  onDeleteExperience: (id: string) => void;
  onAddTrial: (trial: Omit<HabitTrial, 'id' | 'checkInDates' | 'status'>) => void;
  onToggleTrialDay: (id: string, dateISO: string) => void;
  onAdoptTrial: (id: string) => void;
  onArchiveTrial: (id: string) => void;
  onDeleteTrial: (id: string) => void;
  onAddCustomJar?: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed' | 'isCustom'>) => void;
  onDeleteCustomJar?: (id: string) => void;
}

const BUILTIN_JAR_SEEDS: Array<{
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  emoji: string;
  category: ChallengeCategory;
}> = [
  {
    titleAr: 'تمشية 15 دقيقة بدون موبايل',
    titleEn: '15-min phone-free walk',
    descAr: 'لاحظ 3 تفاصيل حلوة في الشارع أو السماء ماكنتش واخد بالك منها.',
    descEn: 'Notice 3 small details outdoors you usually rush past.',
    emoji: '🚶',
    category: 'calm',
  },
  {
    titleAr: 'اكتب 3 حاجات فخور بيها الشهر ده',
    titleEn: 'Write 3 quiet wins from this month',
    descAr: 'حتى الحاجات الصغيرة جداً تستاهل احتفال حقيقي.',
    descEn: 'Even the tiniest moments count as real progress.',
    emoji: '📝',
    category: 'creativity',
  },
  {
    titleAr: 'جرّب مشروب جديد أو وصفة سهلة',
    titleEn: 'Try a new drink or simple snack',
    descAr: 'حوّل استراحتك لموعد لطيف مع نفسك.',
    descEn: 'Turn your break into a cozy micro-date with yourself.',
    emoji: '🍵',
    category: 'surprise',
  },
  {
    titleAr: 'اتعلم كلمة أو فكرة جديدة النهاردة',
    titleEn: 'Learn one fascinating new fact',
    descAr: 'اقرأ مقالة قصيرة عن موضوع عمرك ما دورت فيه.',
    descEn: 'Read a 5-minute article on a topic you never explored.',
    emoji: '🧠',
    category: 'learning',
  },
  {
    titleAr: '5 دقائق تمدد وموسيقى هادئة',
    titleEn: '5-minute stretch & calm music',
    descAr: 'فكّ توتر الكتفين والرقبة وخد 5 أنفاس عميقة.',
    descEn: 'Unclench your shoulders and take 5 deep slow breaths.',
    emoji: '🧘',
    category: 'movement',
  },
  {
    titleAr: 'صوّر لحظة جميلة النهاردة',
    titleEn: 'Capture one photo that sparks joy',
    descAr: 'ضوء الشمس، فنجان قهوة، أو أي زاوية تحبها.',
    descEn: 'Morning light, a cozy corner, or anything that makes you smile.',
    emoji: '📸',
    category: 'creativity',
  },
];

const CATEGORIES: Array<{
  id: ChallengeCategory;
  emoji: string;
  labelAr: string;
  labelEn: string;
}> = [
  {id: 'surprise', emoji: '🎲', labelAr: 'مفاجأة عشوائية', labelEn: 'Surprise'},
  {id: 'creativity', emoji: '🎨', labelAr: 'إبداع', labelEn: 'Creativity'},
  {id: 'movement', emoji: '🏃', labelAr: 'حركة', labelEn: 'Movement'},
  {id: 'calm', emoji: '🍃', labelAr: 'هدوء', labelEn: 'Calm'},
  {id: 'learning', emoji: '📚', labelAr: 'تعلم', labelEn: 'Learning'},
];

const TRIAL_EMOJIS = ['🌱', '📖', '🧘', '🍵', '🎨', '🚶', '✍️', '🎵', '💤', '📵'];

const SMART_TRIAL_FALLBACKS: Array<{
  nameAr: string;
  nameEn: string;
  emoji: string;
  target: number;
  unitAr: string;
  unitEn: string;
}> = [
  {nameAr: '10 دقايق قراءة هادئة قبل النوم', nameEn: '10m calm reading before bed', emoji: '📖', target: 10, unitAr: 'دقيقة', unitEn: 'min'},
  {nameAr: '5 دقايق تمدد الصبح', nameEn: '5m morning stretch', emoji: '🧘', target: 5, unitAr: 'دقيقة', unitEn: 'min'},
  {nameAr: 'كتابة 3 سطور امتنان بالليل', nameEn: 'Write 3 gratitude lines', emoji: '✍️', target: 3, unitAr: 'سطور', unitEn: 'lines'},
  {nameAr: 'مشية خفيفة بدون موبايل', nameEn: 'Phone-free short walk', emoji: '🚶', target: 10, unitAr: 'دقيقة', unitEn: 'min'},
  {nameAr: 'نص ساعة بدون سوشيال بعد الاستيقاظ', nameEn: '30m screen-free morning', emoji: '📵', target: 1, unitAr: 'مرة', unitEn: 'time'},
  {nameAr: 'رسمة سريعة أو تلوين للتفريغ', nameEn: 'Quick mindful doodle', emoji: '🎨', target: 1, unitAr: 'رسمة', unitEn: 'sketch'},
];

export const TryNewCard: React.FC<TryNewCardProps> = ({
  state,
  theme,
  todayISO,
  onAddChallenge,
  onCompleteChallenge,
  onRemoveChallenge,
  onDeleteExperience,
  onAddTrial,
  onToggleTrialDay,
  onAdoptTrial,
  onArchiveTrial,
  onDeleteTrial,
  onAddCustomJar,
  onDeleteCustomJar,
}) => {
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [tab, setTab] = useState<'challenge' | 'trial' | 'log'>('challenge');
  const [timeframe, setTimeframe] = useState<ChallengeTimeframe>('daily');
  const [category, setCategory] = useState<ChallengeCategory>('surprise');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Unified Jar Flip-Draw & Custom Challenge state
  const [drawnCard, setDrawnCard] = useState<{
    title: string;
    description: string;
    emoji: string;
    category: ChallengeCategory;
  } | null>(null);
  const [flipKey, setFlipKey] = useState(0);
  const [jarTitle, setJarTitle] = useState('');
  const [jarEmoji, setJarEmoji] = useState('✨');

  // Complete challenge inline rating/note state
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState('');

  // 7-day habit trial form state
  const [showTrialForm, setShowTrialForm] = useState(false);
  const [trialName, setTrialName] = useState('');
  const [trialEmoji, setTrialEmoji] = useState('🌱');
  const [trialTarget, setTrialTarget] = useState(1);
  const [trialUnit, setTrialUnit] = useState(isAr ? 'مرة' : 'time');
  const [decidingTrialId, setDecidingTrialId] = useState<string | null>(null);
  const [suggestingTrial, setSuggestingTrial] = useState(false);
  const [trialFallbackIdx, setTrialFallbackIdx] = useState(0);

  const cycleInfo = getCycleInfo(state, todayISO);
  const wellbeing = state.wellbeingByDate[todayISO] ?? defaultWellbeingBattery();
  const energyAvg = useMemo(() => {
    const vals = Object.values(wellbeing);
    return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 3;
  }, [wellbeing]);

  const activeTrials = state.habitTrials.filter((t) => t.status === 'active');
  const decidedTrials = state.habitTrials.filter((t) => t.status !== 'active');

  const categoryLabel = (cat: ChallengeCategory) => {
    const match = CATEGORIES.find((c) => c.id === cat);
    return match ? `${match.emoji} ${isAr ? match.labelAr : match.labelEn}` : '🎲';
  };

  const generateChallenge = async (replaceId?: string) => {
    setGenerating(true);
    setError('');
    try {
      const recentTitles = [
        ...state.activeChallenges.map((c) => c.title),
        ...state.completedExperiences.slice(0, 10).map((c) => c.title),
      ];
      const res = await apiFetch('/api/challenges/generate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          timeframe,
          category,
          mood: state.moodByDate[todayISO] || '',
          energyAvg,
          lowEnergy: cycleInfo.isRestMode,
          compass: state.compass,
          recentTitles,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (isAr ? (state.arabicTone === 'msa' ? 'تعذر توليد التحدي الآن.' : 'مش قادر أعملك تحدي دلوقتي، جرّب تاني.') : 'Could not generate a challenge.'));

      if (replaceId) onRemoveChallenge(replaceId);
      onAddChallenge({
        title: data.title,
        emoji: data.emoji || '🎲',
        description: data.description || '',
        durationHint: data.durationHint || (timeframe === 'weekly' ? (isAr ? (state.arabicTone === 'msa' ? 'هذا الأسبوع' : 'الأسبوع ده') : 'This week') : (isAr ? '15 دقيقة' : '15 mins')),
        category: data.category || category,
        timeframe: data.timeframe || timeframe,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? (state.arabicTone === 'msa' ? 'حدث خطأ غير متوقع.' : 'حصلت مشكلة بسيطة، جرّب تاني.') : 'Something went wrong.');
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmComplete = (id: string) => {
    onCompleteChallenge(id, rating, note);
    setCompletingId(null);
    setRating(5);
    setNote('');
    confetti({particleCount: 55, spread: 60, origin: {y: 0.7}});
    setTab('log');
  };

  const handleDrawFromJar = () => {
    const pool = [
      ...state.customJarChallenges.map((c) => ({
        title: c.title,
        description: c.description || (isAr ? 'تحدي أضفته أنت إلى برطمانك الخاص ✨' : 'A custom challenge from your jar ✨'),
        emoji: c.emoji,
        category: c.category,
      })),
      ...BUILTIN_JAR_SEEDS.map((s) => ({
        title: isAr ? s.titleAr : s.titleEn,
        description: isAr ? s.descAr : s.descEn,
        emoji: s.emoji,
        category: s.category,
      })),
    ];
    const filtered = category === 'surprise' ? pool : pool.filter((p) => p.category === category);
    const source = filtered.length > 0 ? filtered : pool;
    if (source.length === 0) return;
    setDrawnCard(source[Math.floor(Math.random() * source.length)]);
    setFlipKey((k) => k + 1);
  };

  const handleAddJar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jarTitle.trim() || !onAddCustomJar) return;
    onAddCustomJar({
      title: jarTitle.trim(),
      description: isAr ? 'من تحدياتي الخاصة في البرطمان' : 'From my personal challenge jar',
      emoji: jarEmoji,
      timeframe,
      category,
      durationHint:
        timeframe === 'monthly'
          ? isAr ? 'هذا الشهر' : 'This month'
          : timeframe === 'weekly'
            ? isAr ? 'هذا الأسبوع' : 'This week'
            : isAr ? 'اليوم' : 'Today',
    });
    setJarTitle('');
  };

  const handleCreateTrial = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trialName.trim();
    if (!clean) return;
    onAddTrial({
      name: clean,
      emoji: trialEmoji,
      target: Math.max(1, Number(trialTarget) || 1),
      unit: trialUnit.trim() || (isAr ? 'مرة' : 'time'),
      startDate: todayISO,
    });
    setTrialName('');
    setTrialTarget(1);
    setTrialUnit(isAr ? 'مرة' : 'time');
    setShowTrialForm(false);
  };

  const handleSuggestTrialWithAI = async () => {
    setSuggestingTrial(true);
    setShowTrialForm(true);
    try {
      const res = await apiFetch('/api/challenges/generate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          timeframe: 'weekly',
          category: 'surprise',
          mood: state.moodByDate[todayISO] || '',
          energyAvg,
          lowEnergy: cycleInfo.isRestMode,
          compass: state.compass,
          recentTitles: state.habitTrials.map((t) => t.name),
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      if (!res.ok) throw new Error('FALLBACK');
      const data = await res.json();
      if (!data?.title) throw new Error('FALLBACK');
      setTrialName(String(data.title));
      setTrialEmoji(typeof data.emoji === 'string' && data.emoji ? data.emoji : '🌱');
      setTrialTarget(1);
      setTrialUnit(isAr ? 'مرة' : 'time');
    } catch {
      const pick = SMART_TRIAL_FALLBACKS[trialFallbackIdx % SMART_TRIAL_FALLBACKS.length];
      setTrialFallbackIdx((i) => i + 1);
      setTrialName(isAr ? pick.nameAr : pick.nameEn);
      setTrialEmoji(pick.emoji);
      setTrialTarget(pick.target);
      setTrialUnit(isAr ? pick.unitAr : pick.unitEn);
    } finally {
      setSuggestingTrial(false);
    }
  };

  const handleAdopt = (id: string) => {
    onAdoptTrial(id);
    setDecidingTrialId(null);
    confetti({particleCount: 65, spread: 65, origin: {y: 0.65}});
  };

  return (
    <motion.section
      id="try-new-section"
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Dices className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
            <span>{isAr ? 'تحدي وتجربة جديدة' : 'Challenge & New Experience'}</span>
            <span aria-hidden="true">🎲</span>
          </h2>
          <p className="text-xs sm:text-sm" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? isF
                ? 'اسحبي تحدي يومي أو أسبوعي أو شهري من البرطمان، اطلبي فكرة بالذكاء الاصطناعي، أو جرّبي عادة جديدة لـ 7 أيام ✨'
                : 'اسحب تحدي يومي أو أسبوعي أو شهري من البرطمان، اطلب فكرة بالذكاء الاصطناعي، أو جرّب عادة جديدة لـ 7 أيام ✨'
              : 'Draw daily, weekly, or monthly challenges from your jar, generate AI picks, or run 7-day habit trials ✨'}
          </p>
        </div>

        {/* Summary Badges */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span
            className="px-2.5 py-1 rounded-xl tabular-nums"
            style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
          >
            {isAr ? `✨ ${state.completedExperiences.length} تجربة` : `✨ ${state.completedExperiences.length} logged`}
          </span>
          {activeTrials.length > 0 && (
            <span
              className="px-2.5 py-1 rounded-xl tabular-nums"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              {isAr ? `🧪 ${activeTrials.length} نشطة` : `🧪 ${activeTrials.length} trial`}
            </span>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl"
        style={{backgroundColor: 'var(--theme-soft)'}}
      >
        {(
          [
            {
              id: 'challenge',
              icon: Sparkles,
              labelAr: 'التحديات والبرطمان',
              labelEn: 'Challenges & Jar',
              count: state.activeChallenges.length,
            },
            {
              id: 'trial',
              icon: FlaskConical,
              labelAr: 'تجربة 7 أيام',
              labelEn: '7-Day Trials',
              count: activeTrials.length,
            },
            {
              id: 'log',
              icon: ScrollText,
              labelAr: 'سجل التجارب',
              labelEn: 'Experiences',
              count: state.completedExperiences.length,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="min-h-[40px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
              style={{
                backgroundColor: active ? theme.primary : 'transparent',
                color: active ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
              {item.count > 0 && (
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none"
                  style={{
                    backgroundColor: active ? 'rgba(0,0,0,0.14)' : 'var(--theme-glass-strong)',
                  }}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AI Challenge Generator */}
      <AnimatePresence mode="wait">
        {tab === 'challenge' && (
          <motion.div
            key="tab-challenge"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-4"
          >
            {/* Timeframe Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold me-1" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'المدة:' : 'Timeframe:'}
              </span>
              {(
                [
                  {id: 'daily', labelAr: 'تحدي اليوم', labelEn: 'Daily'},
                  {id: 'weekly', labelAr: 'تحدي الأسبوع', labelEn: 'Weekly'},
                  {id: 'monthly', labelAr: 'تحدي الشهر', labelEn: 'Monthly'},
                ] as const
              ).map((tf) => {
                const selected = timeframe === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setTimeframe(tf.id)}
                    className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
                    style={{
                      backgroundColor: selected ? theme.primary : 'var(--theme-soft)',
                      color: selected ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? tf.labelAr : tf.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Category / Vibe Chips */}
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                    style={{
                      backgroundColor: selected ? `rgba(${theme.primaryRgb}, 0.22)` : 'var(--theme-soft)',
                      color: selected ? labelAccent : 'var(--theme-ink)',
                      border: `1px solid ${selected ? theme.primary : 'transparent'}`,
                    }}
                  >
                    <span>{cat.emoji}</span>
                    <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Dual Draw CTAs: Instant Jar Flip Draw + AI Suggestion */}
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDrawFromJar}
                className="w-full min-h-[46px] rounded-2xl text-sm font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
              >
                <Dices className="w-4 h-4" />
                <span>{isAr ? 'اسحب تحدي عشوائي 🎲' : 'Draw from Jar 🎲'}</span>
              </button>

              <button
                type="button"
                disabled={generating}
                onClick={() => generateChallenge()}
                className="w-full min-h-[46px] rounded-2xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60"
                style={{
                  backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                  color: labelAccent,
                  border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
                }}
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>
                  {generating
                    ? isAr ? 'بيجهزلك فكرة لطيفة...' : 'Crafting challenge...'
                    : isAr ? 'اقترح لي بالذكاء الاصطناعي ✨' : 'AI Suggestion ✨'}
                </span>
              </button>
            </div>

            {/* 3D Flipped Random Jar Card */}
            <AnimatePresence mode="wait">
              {drawnCard && (
                <motion.div
                  key={flipKey}
                  initial={{rotateY: 90, opacity: 0, scale: 0.94}}
                  animate={{rotateY: 0, opacity: 1, scale: 1}}
                  exit={{rotateY: -90, opacity: 0}}
                  transition={{duration: 0.42, ease: [0.16, 1, 0.3, 1]}}
                  className="rounded-2xl p-5 text-center space-y-3"
                  style={{
                    backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                    border: `1.5px solid rgba(${theme.primaryRgb}, 0.4)`,
                    transformPerspective: 900,
                  }}
                >
                  <div className="text-4xl" aria-hidden="true">{drawnCard.emoji}</div>
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold">{drawnCard.title}</h3>
                    <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                      {drawnCard.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onAddChallenge({
                          title: drawnCard.title,
                          description: drawnCard.description,
                          emoji: drawnCard.emoji,
                          category: drawnCard.category,
                          timeframe,
                          durationHint:
                            timeframe === 'monthly'
                              ? isAr ? 'تحدي الشهر' : 'Monthly'
                              : timeframe === 'weekly'
                                ? isAr ? 'تحدي الأسبوع' : 'Weekly'
                                : isAr ? 'تحدي اليوم' : 'Daily',
                        });
                        confetti({particleCount: 45, spread: 55, origin: {y: 0.7}});
                        setDrawnCard(null);
                      }}
                      className="min-h-[38px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                    >
                      {isAr ? 'قبلت التحدي! ✨' : 'Accept Challenge! ✨'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDrawFromJar}
                      className="min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
                      style={{backgroundColor: 'var(--theme-glass-strong)'}}
                    >
                      {isAr ? 'سحب غيره 🎲' : 'Draw Again 🎲'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Add Custom Challenge into User's Jar */}
            {onAddCustomJar && (
              <div className="space-y-2 pt-1">
                <form onSubmit={handleAddJar} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const list = ['✨', '🎨', '📚', '🎵', '🏃', '☕', '🌿', '🎲'];
                      setJarEmoji(list[(list.indexOf(jarEmoji) + 1) % list.length]);
                    }}
                    className="w-10 h-10 rounded-xl text-lg flex items-center justify-center shrink-0 cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                    aria-label="Emoji"
                  >
                    {jarEmoji}
                  </button>
                  <input
                    type="text"
                    value={jarTitle}
                    onChange={(e) => setJarTitle(e.target.value)}
                    placeholder={isAr ? 'أضف تحدياً خاصاً للبرطمان...' : 'Add your own challenge to the jar...'}
                    className="flex-1 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: 'var(--theme-ink)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  />
                  <button
                    type="submit"
                    aria-label={isAr ? 'إضافة' : 'Add'}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>

                {state.customJarChallenges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {state.customJarChallenges.map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs"
                        style={{backgroundColor: 'var(--theme-soft)'}}
                      >
                        <span>{c.emoji}</span>
                        <span className="font-medium">{c.title}</span>
                        {onDeleteCustomJar && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomJar(c.id)}
                            className="opacity-60 hover:opacity-100 cursor-pointer"
                            aria-label={isAr ? 'حذف' : 'Delete'}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-2xl p-3 text-xs font-medium bg-rose-500/15 text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            {/* Active Challenges List */}
            {state.activeChallenges.length === 0 ? (
              <div
                className="rounded-2xl p-5 text-center space-y-1.5"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <div className="text-2xl" aria-hidden="true">🎲</div>
                <p className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? isF
                      ? 'اختاري المدة والمزاج واضغطي «اقترح لي تحدي ✨» عشان نبدأ تجربة جديدة خفيفة!'
                      : 'اختار المدة والمزاج واضغط «اقترح لي تحدي ✨» عشان نبدأ تجربة جديدة خفيفة!'
                    : 'Pick a timeframe & vibe, then tap "Suggest a Challenge ✨" for a fresh experiment!'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {state.activeChallenges.map((ch) => {
                  const isCompleting = completingId === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className="rounded-2xl p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        border: `1px solid rgba(${theme.primaryRgb}, 0.25)`,
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="text-2xl shrink-0" aria-hidden="true">{ch.emoji}</span>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-sm font-bold">{ch.title}</h3>
                              <span
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-lg"
                                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                              >
                                {ch.timeframe === 'monthly'
                                  ? isAr ? 'شهري' : 'Monthly'
                                  : ch.timeframe === 'weekly'
                                    ? isAr ? 'أسبوعي' : 'Weekly'
                                    : isAr ? 'يومي' : 'Daily'}
                              </span>
                              <span
                                className="text-[10px] font-medium px-2 py-0.5 rounded-lg"
                                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                              >
                                {categoryLabel(ch.category)} · {ch.durationHint}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                              {ch.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={generating}
                            onClick={() => generateChallenge(ch.id)}
                            title={isAr ? 'اقترح بديلاً' : 'Swap challenge'}
                            aria-label={isAr ? 'اقترح بديلاً' : 'Swap challenge'}
                            className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-50"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveChallenge(ch.id)}
                            title={isAr ? 'إزالة' : 'Remove'}
                            aria-label={isAr ? 'إزالة' : 'Remove'}
                            className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {!isCompleting ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCompletingId(ch.id);
                            setRating(5);
                            setNote('');
                          }}
                          className="w-full min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98]"
                          style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                        >
                          <Check className="w-4 h-4" />
                          <span>{isAr ? 'أنجزت التحدي! 🎉' : 'Completed It! 🎉'}</span>
                        </button>
                      ) : (
                        <div
                          className="rounded-xl p-3 space-y-3"
                          style={{backgroundColor: 'var(--theme-soft)'}}
                        >
                          <div className="space-y-1.5">
                            <span className="text-xs font-semibold block">
                              {isAr
                                ? isF
                                  ? 'إيه مدى استمتاعكِ بالتجربة؟'
                                  : 'إيه مدى استمتاعك بالتجربة؟'
                                : 'How much did you enjoy it?'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setRating(star)}
                                  className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                                  style={{
                                    backgroundColor:
                                      star <= rating
                                        ? theme.primary
                                        : 'var(--theme-glass-strong)',
                                    color: star <= rating ? theme.onPrimary : 'var(--theme-muted)',
                                  }}
                                  aria-label={`${star} / 5`}
                                >
                                  <Star
                                    className="w-4 h-4"
                                    fill={star <= rating ? 'currentColor' : 'none'}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>

                          <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            rows={2}
                            placeholder={
                              isAr
                                ? isF
                                  ? 'ملاحظة سريعة: إيه اللي عجبكِ أو حسيتي بيه؟ (اختياري)'
                                  : 'ملاحظة سريعة: إيه اللي عجبك أو حسيت بيه؟ (اختياري)'
                                : 'Quick note: what did you notice or love? (optional)'
                            }
                            className="w-full rounded-xl px-3 py-2 text-xs outline-none resize-none"
                            style={{
                              backgroundColor: 'var(--theme-glass-strong)',
                              color: 'var(--theme-ink)',
                              border: '1px solid var(--theme-hairline)',
                            }}
                          />

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCompletingId(null)}
                              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                              style={{backgroundColor: 'var(--theme-glass-strong)'}}
                            >
                              {isAr ? 'إلغاء' : 'Cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmComplete(ch.id)}
                              className="flex-1 min-h-[38px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                            >
                              {isAr ? 'حفظ في سجل التجارب ✨' : 'Save to Experiences ✨'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: 7-Day Habit Trial */}
        {tab === 'trial' && (
          <motion.div
            key="tab-trial"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs flex-1 min-w-[200px]" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? isF
                    ? 'جرّبي أي عادة جديدة لمدة 7 أيام بدون التزام دائم — اختاري اقتراح ذكي أو اكتبي عادتك بنفسك!'
                    : 'جرّب أي عادة جديدة لمدة 7 أيام بدون التزام دائم — اختار اقتراح ذكي أو اكتب عادتك بنفسك!'
                  : 'Test any new habit for 7 pressure-free days — pick an AI idea or create your own!'}
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={suggestingTrial}
                  onClick={handleSuggestTrialWithAI}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--theme-soft)',
                    color: labelAccent,
                    border: '1px solid var(--theme-border)',
                  }}
                >
                  {suggestingTrial ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? 'اقتراح ذكي ✨' : 'AI Suggest ✨'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTrialForm((v) => !v)}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تجربة يدوية' : 'Custom Trial'}</span>
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {showTrialForm && (
                <motion.form
                  initial={{opacity: 0, height: 0}}
                  animate={{opacity: 1, height: 'auto'}}
                  exit={{opacity: 0, height: 0}}
                  onSubmit={handleCreateTrial}
                  className="overflow-hidden"
                >
                  <div
                    className="rounded-2xl p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  >
                    <input
                      type="text"
                      required
                      value={trialName}
                      onChange={(e) => setTrialName(e.target.value)}
                      placeholder={
                        isAr
                          ? 'اسم العادة للتجربة (مثال: 10 دقائق تمدد، رسم خفيف...)'
                          : 'Habit to test (e.g., 10m stretch, evening sketching...)'
                      }
                      className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {TRIAL_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setTrialEmoji(em)}
                          className="w-9 h-9 rounded-xl text-base flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          style={{
                            backgroundColor:
                              trialEmoji === em ? theme.primary : 'var(--theme-glass-strong)',
                          }}
                        >
                          {em}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={trialTarget}
                        onChange={(e) => setTrialTarget(Math.max(1, Number(e.target.value) || 1))}
                        className="min-h-[40px] rounded-xl px-3 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--theme-glass-strong)',
                          color: 'var(--theme-ink)',
                          border: '1px solid var(--theme-hairline)',
                        }}
                        placeholder={isAr ? 'الهدف اليومي' : 'Daily target'}
                      />
                      <input
                        type="text"
                        value={trialUnit}
                        onChange={(e) => setTrialUnit(e.target.value)}
                        className="min-h-[40px] rounded-xl px-3 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--theme-glass-strong)',
                          color: 'var(--theme-ink)',
                          border: '1px solid var(--theme-hairline)',
                        }}
                        placeholder={isAr ? 'الوحدة (دقيقة / مرة)' : 'Unit (min / time)'}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTrialForm(false)}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                        style={{backgroundColor: 'var(--theme-glass-strong)'}}
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="flex-1 min-h-[38px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                      >
                        {isAr ? 'ابدأ تجربة الـ 7 أيام 🧪' : 'Start 7-Day Trial 🧪'}
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {activeTrials.length === 0 ? (
              <div
                className="rounded-2xl p-5 text-center space-y-1.5"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <div className="text-2xl" aria-hidden="true">🧪</div>
                <p className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? isF
                      ? 'مفيش تجربة عادة حالياً — اضغطي «تجربة جديدة» للبدء.'
                      : 'مفيش تجربة عادة حالياً — اضغط «تجربة جديدة» للبدء.'
                    : 'No active 7-day trials yet — start one above to experiment gently!'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTrials.map((tr) => {
                  const daysElapsed = diffDaysISO(tr.startDate, todayISO) + 1;
                  const completedCount = tr.checkInDates.length;
                  const pct = Math.min(100, Math.round((completedCount / 7) * 100));
                  const isReadyToDecide =
                    daysElapsed >= 7 || completedCount >= 7 || decidingTrialId === tr.id;

                  return (
                    <div
                      key={tr.id}
                      className="rounded-2xl p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{tr.emoji}</span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold truncate">{tr.name}</h3>
                            <p className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                              {isAr
                                ? `اليوم ${Math.min(7, daysElapsed)} من 7 · ${completedCount}/7 مكتمل`
                                : `Day ${Math.min(7, daysElapsed)} of 7 · ${completedCount}/7 done`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isReadyToDecide && (
                            <button
                              type="button"
                              onClick={() => setDecidingTrialId(tr.id)}
                              className="px-2.5 py-1 rounded-xl text-[11px] font-semibold cursor-pointer"
                              style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                            >
                              {isAr ? 'قررت!' : 'Decide'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteTrial(tr.id)}
                            className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                            aria-label={isAr ? 'حذف' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* 7-day progress bar */}
                      <div
                        className="h-2 rounded-full overflow-hidden"
                        style={{backgroundColor: 'var(--theme-soft)'}}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{width: `${pct}%`, backgroundColor: theme.primary}}
                        />
                      </div>

                      {/* Interactive Day 1..7 Check-in Pills */}
                      <div className="grid grid-cols-7 gap-1.5">
                        {Array.from({length: 7}, (_, idx) => {
                          const dayISO = addDaysISO(tr.startDate, idx);
                          const checked = tr.checkInDates.includes(dayISO);
                          const isToday = dayISO === todayISO;
                          return (
                            <button
                              key={dayISO}
                              type="button"
                              onClick={() => onToggleTrialDay(tr.id, dayISO)}
                              className="min-h-[42px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition-transform active:scale-95"
                              style={{
                                backgroundColor: checked ? theme.primary : 'var(--theme-soft)',
                                color: checked ? theme.onPrimary : 'var(--theme-ink)',
                                outline: isToday ? `2px solid ${theme.primary}` : 'none',
                                outlineOffset: '1px',
                              }}
                              title={dayISO}
                            >
                              <span>{isAr ? `ي${idx + 1}` : `D${idx + 1}`}</span>
                              <span>{checked ? '✓' : '·'}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* End-of-Trial Friendly Prompt */}
                      {isReadyToDecide && (
                        <div
                          className="rounded-xl p-3 space-y-2.5"
                          style={{
                            backgroundColor: `rgba(${theme.primaryRgb}, 0.12)`,
                            border: `1px solid rgba(${theme.primaryRgb}, 0.3)`,
                          }}
                        >
                          <p className="text-xs font-bold text-center">
                            {isAr ? 'هل أعجبتك العادة؟ ✨' : 'Did you enjoy this habit? ✨'}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleAdopt(tr.id)}
                              className="min-h-[38px] px-3 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                            >
                              {isAr ? 'تثبيت كعادة دائمة ✅' : 'Keep as Permanent Habit ✅'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onArchiveTrial(tr.id);
                                setDecidingTrialId(null);
                              }}
                              className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              style={{
                                backgroundColor: 'var(--theme-glass-strong)',
                                color: 'var(--theme-ink)',
                              }}
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>{isAr ? 'أرشفة التجربة 📦' : 'Archive Experiment 📦'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Past Decided Trials Summary */}
            {decidedTrials.length > 0 && (
              <div className="pt-2 space-y-2">
                <h3 className="text-xs font-bold" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'تجارب سابقة' : 'Past Experiments'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {decidedTrials.slice(0, 8).map((dt) => (
                    <span
                      key={dt.id}
                      className="text-xs px-2.5 py-1 rounded-xl flex items-center gap-1.5"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    >
                      <span>{dt.emoji}</span>
                      <span className="font-semibold">{dt.name}</span>
                      <span className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                        {dt.status === 'adopted'
                          ? isAr ? '✅ مثبتة' : '✅ Kept'
                          : isAr ? '📦 مؤرشفة' : '📦 Archived'}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: Completed Experiences Log */}
        {tab === 'log' && (
          <motion.div
            key="tab-log"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-3"
          >
            <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? isF
                  ? 'كل تجربة جديدة تنجزيها تتسجل هنا وتدخل تلقائياً في تقرير نهاية الشهر الذكي ✨'
                  : 'كل تجربة جديدة تنجزها تتسجل هنا وتدخل تلقائياً في تقرير نهاية الشهر الذكي ✨'
                : 'Every completed challenge is saved here and woven into your End-of-Month AI Report ✨'}
            </p>

            {state.completedExperiences.length === 0 ? (
              <div
                className="rounded-2xl p-5 text-center space-y-1.5"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <div className="text-2xl" aria-hidden="true">📘</div>
                <p className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? isF
                      ? 'سجل تجاربكِ فاضي لسه — أول تحدي تنجزيه هيظهر هنا مع تقييمكِ وملاحظتكِ!'
                      : 'سجل تجاربك فاضي لسه — أول تحدي تنجزه هيظهر هنا مع تقييمك وملاحظتك!'
                    : 'No completed experiences yet — finish your first challenge to log it here!'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {state.completedExperiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="rounded-2xl p-3.5 flex items-start justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--theme-glass-strong)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{exp.emoji}</span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold">{exp.title}</h3>
                          <span className="text-[11px] font-semibold" style={{color: labelAccent}}>
                            {'⭐'.repeat(exp.rating || 5)}
                          </span>
                        </div>
                        {exp.note && (
                          <p className="text-xs leading-relaxed" style={{color: 'var(--theme-ink)'}}>
                            “{exp.note}”
                          </p>
                        )}
                        <div className="text-[10px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                          {categoryLabel(exp.category)} · {(exp.completedAt || exp.createdAt).slice(0, 10)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteExperience(exp.id)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                      aria-label={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
