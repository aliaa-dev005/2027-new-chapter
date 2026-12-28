import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {apiFetch} from '../utils/apiKeys';
import {
  Check,
  Dices,
  ExternalLink,
  Headphones,
  HelpCircle,
  ListChecks,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppState,
  BucketCategory,
  ChallengeCategory,
  MiniChallenge,
  PodcastRecommendation,
  ThemeWorld,
} from '../types';

interface SelfGrowthHubProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onAddCustomJar: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed' | 'isCustom'>) => void;
  onDeleteCustomJar: (id: string) => void;
  onAcceptJarChallenge: (challenge: Omit<MiniChallenge, 'id' | 'createdAt' | 'completed'>) => void;
  onAddBucketItem: (title: string, category: BucketCategory) => void;
  onToggleBucketItem: (id: string) => void;
  onDeleteBucketItem: (id: string) => void;
  onAddCustomList?: (label: string, emoji?: string) => {id: string; label: string; emoji: string} | null | void;
  onDeleteCustomList?: (id: string) => void;
  onSavePodcasts: (items: PodcastRecommendation[]) => void;
  guideOpen?: boolean;
  onSetGuideOpen?: (open: boolean) => void;
  controlledTab?: 'podcasts' | 'bucket';
  hideBodyWhenUncontrolled?: boolean;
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

export const SelfGrowthHub: React.FC<SelfGrowthHubProps> = ({
  state,
  theme,
  todayISO,
  onAddCustomJar,
  onDeleteCustomJar,
  onAcceptJarChallenge,
  onAddBucketItem,
  onToggleBucketItem,
  onDeleteBucketItem,
  onAddCustomList,
  onDeleteCustomList,
  onSavePodcasts,
  guideOpen,
  onSetGuideOpen,
  controlledTab,
  hideBodyWhenUncontrolled = false,
}) => {
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const isMsa = state.arabicTone === 'msa';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [internalTab, setTab] = useState<'podcasts' | 'bucket'>('podcasts');
  const tab = controlledTab ?? internalTab;
  const [internalShowGuide, setInternalShowGuide] = useState(false);
  const showGuide = guideOpen !== undefined ? guideOpen : internalShowGuide;
  const setShowGuide = (next: boolean | ((prev: boolean) => boolean)) => {
    const val = typeof next === 'function' ? next(showGuide) : next;
    if (onSetGuideOpen) onSetGuideOpen(val);
    else setInternalShowGuide(val);
  };

  // Challenge Jar state
  const [drawnCard, setDrawnCard] = useState<{
    title: string;
    description: string;
    emoji: string;
    category: ChallengeCategory;
    isCustom?: boolean;
  } | null>(null);
  const [flipKey, setFlipKey] = useState(0);
  const [jarTitle, setJarTitle] = useState('');
  const [jarEmoji, setJarEmoji] = useState('✨');

  // Podcasts state
  const [podLang, setPodLang] = useState<'both' | 'ar' | 'en'>('both');
  const [podInterests, setPodInterests] = useState('');
  const [podLoading, setPodLoading] = useState(false);
  const [podError, setPodError] = useState('');

  // Bucket List state (supports unlimited custom lists!)
  const [bucketCat, setBucketCat] = useState<BucketCategory>('books');
  const [bucketTitle, setBucketTitle] = useState('');
  const [showNewListForm, setShowNewListForm] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListEmoji, setNewListEmoji] = useState('🎯');

  const handleDrawFromJar = () => {
    const pool = [
      ...state.customJarChallenges.map((c) => ({
        title: c.title,
        description: c.description || (isAr ? 'تحدي أضفته أنت إلى برطمانك الخاص ✨' : 'A custom challenge from your jar ✨'),
        emoji: c.emoji,
        category: c.category,
        isCustom: true,
      })),
      ...BUILTIN_JAR_SEEDS.map((s) => ({
        title: isAr ? s.titleAr : s.titleEn,
        description: isAr ? s.descAr : s.descEn,
        emoji: s.emoji,
        category: s.category,
        isCustom: false,
      })),
    ];
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setDrawnCard(pick);
    setFlipKey((k) => k + 1);
  };

  const handleAddJar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jarTitle.trim()) return;
    onAddCustomJar({
      title: jarTitle.trim(),
      description: isAr ? 'من برطمان تحدياتي الخاصة' : 'From my personal challenge jar',
      emoji: jarEmoji,
      timeframe: 'daily',
      category: 'surprise',
      durationHint: isAr ? 'مرن' : 'Flexible',
    });
    setJarTitle('');
  };

  const handleFetchPodcasts = async () => {
    setPodLoading(true);
    setPodError('');
    try {
      const res = await apiFetch('/api/podcasts/recommend', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          interests: podInterests.trim() || state.compass.interestToExplore || state.compass.skillToLearn,
          mood: state.moodByDate[todayISO] || '',
          podcastLang: podLang,
          compass: state.compass,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (isAr ? (state.arabicTone === 'msa' ? 'تعذر جلب الاقتراحات الآن.' : 'مش قادر أجيب اقتراحات دلوقتي، جرّب تاني.') : 'Could not fetch podcasts.'));
      if (Array.isArray(data.items)) {
        onSavePodcasts(data.items);
      }
    } catch (err) {
      setPodError(err instanceof Error ? err.message : isAr ? (state.arabicTone === 'msa' ? 'حدث خطأ غير متوقع.' : 'حصلت مشكلة بسيطة، جرّب تاني.') : 'Something went wrong.');
    } finally {
      setPodLoading(false);
    }
  };

  const handleAddBucket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    onAddBucketItem(bucketTitle.trim(), bucketCat);
    setBucketTitle('');
  };

  const bucketItems = state.bucketList.filter((b) => b.category === bucketCat);
  const totalBucketDone = state.bucketList.filter((b) => b.done).length;

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      className={hideBodyWhenUncontrolled ? '' : 'glass-card rounded-3xl p-5 sm:p-6 space-y-5'}
    >
      {/* Header (hidden when parent GrowthView controls tabs) */}
      {!hideBodyWhenUncontrolled && !controlledTab && (
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
            <span>{isAr ? (isMsa ? 'مساحة النمو والتطور' : 'عايز أتطور') : 'Self-Growth Hub'}</span>
            <span aria-hidden="true">🚀</span>
          </h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            aria-expanded={showGuide}
            aria-label={isAr ? 'دليل قسم أتطور' : 'Self-Growth Guide'}
            title={isAr ? 'إزاي أستفيد من القسم ده؟' : 'How to use this section'}
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: showGuide ? theme.primary : `rgba(${theme.primaryRgb}, 0.14)`,
              color: showGuide ? theme.onPrimary : labelAccent,
              border: `1.5px solid rgba(${theme.primaryRgb}, 0.32)`,
            }}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
          </button>
          <span
            className="px-2.5 py-1 rounded-xl text-xs font-semibold tabular-nums"
            style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
          >
            {isAr ? `✨ ${totalBucketDone}/${state.bucketList.length} بقائمة العام` : `✨ ${totalBucketDone}/${state.bucketList.length} done`}
          </span>
        </div>
      </div>
      )}

      {/* Centered High-Opacity Guide Modal: Overall Purpose & Step-by-Step Tips */}
      <ModalPortal open={showGuide}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowGuide(false)}
        >
          <motion.div
            initial={{opacity: 0, scale: 0.94, y: 16}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.94, y: 16}}
            transition={{type: 'spring', stiffness: 360, damping: 28}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-2xl rounded-3xl p-5 sm:p-6 space-y-4`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <h3 className="font-display text-sm sm:text-base font-bold flex items-center gap-1.5">
                    <span>🌱</span>
                    <span>
                      {isAr ? 'دليل قسم أتطور — فكرة القسم وإزاي تستخدمه' : 'Self-Growth Guide — Purpose & How to Use'}
                    </span>
                  </h3>
                  <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isMsa
                        ? 'أدوات لتجربة أشياء جديدة وتنظيم قوائمك وأهدافك.'
                        : 'أدوات لتجربة حاجات جديدة وتنظيم قوائمك وأهدافك.'
                      : 'Tools to try new things and organize your personal lists and goals.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={isAr ? 'إغلاق الدليل' : 'Close guide'}
                  className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {/* Tool 1: Challenge Jar */}
                <div
                  className="rounded-xl p-3.5 space-y-2"
                  style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>🎲</span>
                    <span>{isAr ? 'تحدي وتجربة جديدة' : 'Challenge & New Experience'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isMsa
                        ? 'يكسر الروتين اليومي بتحديات قصيرة (5–15 دقيقة) تنعش مزاجك.'
                        : isF
                          ? 'بيكسر الزهق فوراً بتحديات خفيفة (5–15 دقيقة) تغيّر مودك.'
                          : 'بيكسر الزهق فوراً بتحديات خفيفة (5–15 دقيقة) تغيّر مودك.'
                      : 'Breaks routine fast with playful 5–15 minute challenges.'}
                  </p>
                  <ol className="text-[11px] space-y-1 list-decimal list-inside leading-relaxed" style={{color: 'var(--theme-ink)'}}>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'اضغط على "اسحب تحدي" عند الملل.'
                          : isF
                            ? 'اضغطي "اسحب تحدي" لما تحسي بملل.'
                            : 'اضغط "اسحب تحدي" لما تحس بملل.'
                        : 'Tap draw to flip a random challenge card.'}
                    </li>
                    <li>
                      {isAr
                        ? isF
                          ? 'اقبلي التحدي وابدئي تنفيذه.'
                          : 'اقبل التحدي وابدأ تنفيذه.'
                        : 'Accept the challenge and give it a try.'}
                    </li>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'أضف تحدياتك الخاصة واحتفل بكل تجربة تكتمل.'
                          : isF
                            ? 'ضيفي تحدياتك الخاصة وعلمي "تم" عشان تاخدي شراراتك ✨'
                            : 'ضيف تحدياتك الخاصة وعلم "تم" عشان تاخد شراراتك ✨'
                        : 'Add your own custom cards and mark done for sparks.'}
                    </li>
                  </ol>
                </div>

                {/* Tool 2: AI Podcast Recommender */}
                <div
                  className="rounded-xl p-3.5 space-y-2"
                  style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>🎧</span>
                    <span>{isAr ? 'ترشيح البودكاست الذكي' : 'AI Podcast Recommender'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isMsa
                        ? 'يوسّع مداركك بترشيحات حقيقية تناسب مزاجك واهتماماتك.'
                        : isF
                          ? 'بيوسّع تفكيرك بحلقات حقيقية على مقاس مودك وإنتِ في الطريق.'
                          : 'بيوسّع تفكيرك بحلقات حقيقية على مقاس مودك وإنت في الطريق.'
                      : 'Expands your mindset with episodes tailored to your mood.'}
                  </p>
                  <ol className="text-[11px] space-y-1 list-decimal list-inside leading-relaxed" style={{color: 'var(--theme-ink)'}}>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'اكتب الموضوع أو المزاج الذي ترغب به.'
                          : isF
                            ? 'اكتبي الموضوع أو المود اللي نفسك تسمعيه.'
                            : 'اكتب الموضوع أو المود اللي نفسك تسمعه.'
                        : 'Pick your topic, language, or current mood.'}
                    </li>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'اطلب ترشيحاً ليقترح لك حلقات حقيقية مناسبة.'
                          : isF
                            ? 'اضغطي زر الترشيح عشان يطلعلك حلقات مناسبة ليكي.'
                            : 'اضغط زر الترشيح عشان يطلعلك حلقات مناسبة ليك.'
                        : 'Generate tailored real podcast episode suggestions.'}
                    </li>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'افتح الحلقة في المواصلات أو وقت الراحة.'
                          : isF
                            ? 'افتحي الحلقة واسمعيها في المواصلات أو وقت المشي.'
                            : 'افتح الحلقة واسمعها في المواصلات أو وقت المشي.'
                        : 'Open an episode while commuting, walking, or resting.'}
                    </li>
                  </ol>
                </div>

                {/* Tool 3: 2027 Bucket List */}
                <div
                  className="rounded-xl p-3.5 space-y-2"
                  style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>✨</span>
                    <span>{isAr ? 'قائمة العام 2027' : '2027 Bucket List'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isMsa
                        ? 'تحوّل أمنياتك إلى إنجازات ملموسة تحتفل بها طوال العام.'
                        : isF
                          ? 'بتحوّل أحلامك (كتب، مهارات، تجارب) لخطوات حقيقية تفرحي بيها.'
                          : 'بتحوّل أحلامك (كتب، مهارات، تجارب) لخطوات حقيقية تفرح بيها.'
                      : 'Turns dreams into checked-off milestones all year.'}
                  </p>
                  <ol className="text-[11px] space-y-1 list-decimal list-inside leading-relaxed" style={{color: 'var(--theme-ink)'}}>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'اختر التصنيف: كتب، مهارات، أو تجارب.'
                          : isF
                            ? 'اختاري التصنيف: كتب، مهارات، أو تجارب.'
                            : 'اختار التصنيف: كتب، مهارات، أو تجارب.'
                        : 'Switch between Books, Skills, and Experiences.'}
                    </li>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'سجّل كل أمنية خطرت ببالك حتى لو كانت بسيطة.'
                          : isF
                            ? 'اكتبي أي أمنية في نفسك السنة دي، حتى لو صغيرة.'
                            : 'اكتب أي أمنية في نفسك السنة دي، حتى لو صغيرة.'
                        : 'Jot down any wish you want to experience in 2027.'}
                    </li>
                    <li>
                      {isAr
                        ? isMsa
                          ? 'أشر عليها عند الإنجاز وشاهد تقدمك يتراكم.'
                          : isF
                            ? 'علّمي عليها لما تحققيها وتابعي عداد إنجازاتك يكبر.'
                            : 'علّم عليها لما تحققها وتابع عداد إنجازاتك يكبر.'
                        : 'Check it off as you do it and watch progress grow.'}
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Sub-Tabs (Podcasts & Bucket List — Challenge Jar is unified in the card above) */}
      {!hideBodyWhenUncontrolled && !controlledTab && (
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
        {(
          [
            {id: 'podcasts', icon: Headphones, labelAr: 'ترشيح البودكاست', labelEn: 'Podcasts'},
            {id: 'bucket', icon: ListChecks, labelAr: 'قائمة العام 2027', labelEn: '2027 Bucket List'},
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
            </button>
          );
        })}
      </div>
      )}

      {!hideBodyWhenUncontrolled && (
      <AnimatePresence mode="wait">

        {/* TAB 2: Smart Podcast Recommender */}
        {tab === 'podcasts' && (
          <motion.div
            key="hub-podcasts"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              {(['both', 'ar', 'en'] as const).map((pl) => (
                <button
                  key={pl}
                  type="button"
                  onClick={() => setPodLang(pl)}
                  className="min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: podLang === pl ? theme.primary : 'var(--theme-soft)',
                    color: podLang === pl ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {pl === 'both'
                    ? isAr ? 'عربي + English' : 'Arabic & English'
                    : pl === 'ar'
                      ? isAr ? 'عربي فقط' : 'Arabic Only'
                      : 'English Only'}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={podInterests}
                onChange={(e) => setPodInterests(e.target.value)}
                placeholder={
                  isAr
                    ? 'اهتماماتك الآن (مثال: تنظيم الوقت، صحة نفسية، تطوير ذات...)'
                    : 'Interests right now (e.g., focus, psychology, creativity...)'
                }
                className="flex-1 min-h-[42px] rounded-xl px-3 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  color: 'var(--theme-ink)',
                  border: '1px solid var(--theme-hairline)',
                }}
              />
              <button
                type="button"
                disabled={podLoading}
                onClick={handleFetchPodcasts}
                className="min-h-[42px] px-4 rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {podLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Headphones className="w-4 h-4" />}
                <span>{isAr ? 'رشّح لي بودكاست ✨' : 'Recommend ✨'}</span>
              </button>
            </div>

            {podError && (
              <div className="rounded-2xl p-3 text-xs font-medium bg-rose-500/15 text-rose-700 dark:text-rose-200">
                {podError}
              </div>
            )}

            {state.podcastRecommendations.length === 0 ? (
              <div className="rounded-2xl p-5 text-center space-y-1.5" style={{backgroundColor: 'var(--theme-soft)'}}>
                <div className="text-2xl" aria-hidden="true">🎧</div>
                <p className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'اضغط «رشّح لي بودكاست ✨» وهنختارلك 3 حلقات حقيقية مناسبة لمزاجك واهتماماتك!'
                    : 'Tap Recommend ✨ to get 3 real podcast picks tuned to your mood & compass!'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {state.podcastRecommendations.map((pod) => (
                  <div
                    key={pod.id}
                    className="rounded-2xl p-4 space-y-2"
                    style={{
                      backgroundColor: 'var(--theme-glass-strong)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}>
                            {pod.showTitle}
                          </span>
                          <span className="text-[10px] font-medium" style={{color: 'var(--theme-muted)'}}>
                            {pod.language === 'ar' ? 'العربية' : 'EN'} {pod.duration ? `· ${pod.duration}` : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold">{pod.episodeTitle}</h3>
                        {pod.host && (
                          <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                            {pod.host}
                          </div>
                        )}
                      </div>
                      {(() => {
                        const safeHref = /^https?:\/\//i.test(pod.searchUrl || '')
                          ? pod.searchUrl
                          : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${pod.showTitle} ${pod.episodeTitle}`.trim())}`;
                        return (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0"
                            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{isAr ? 'استمع' : 'Listen'}</span>
                          </a>
                        );
                      })()}
                    </div>
                    <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                      {pod.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: 2027 Bucket List (قائمة العام) */}
        {tab === 'bucket' && (
          <motion.div
            key="hub-bucket"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-4"
          >
            {/* Dynamic Unlimited Lists Bar */}
            {(() => {
              const allLists = [
                {id: 'books', emoji: '📚', label: isAr ? 'كتب' : 'Books', builtIn: true},
                {id: 'skills', emoji: '🧠', label: isAr ? 'مهارات' : 'Skills', builtIn: true},
                {id: 'experiences', emoji: '✨', label: isAr ? 'تجارب' : 'Experiences', builtIn: true},
                ...(state.customLists || []).map((cl) => ({...cl, builtIn: false})),
              ];
              const activeList = allLists.find((l) => l.id === bucketCat) || allLists[0];
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {allLists.map((cat) => {
                      const active = activeList.id === cat.id;
                      return (
                        <div key={cat.id} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setBucketCat(cat.id)}
                            className="min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            style={{
                              backgroundColor: active ? `rgba(${theme.primaryRgb}, 0.22)` : 'var(--theme-soft)',
                              color: active ? labelAccent : 'var(--theme-ink)',
                              border: `1px solid ${active ? theme.primary : 'transparent'}`,
                            }}
                          >
                            <span>{cat.emoji}</span>
                            <span>{cat.label}</span>
                            {!cat.builtIn && onDeleteCustomList && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteCustomList(cat.id);
                                  if (bucketCat === cat.id) setBucketCat('books');
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.stopPropagation();
                                    onDeleteCustomList(cat.id);
                                    if (bucketCat === cat.id) setBucketCat('books');
                                  }
                                }}
                                className="opacity-55 hover:opacity-100 hover:text-rose-500 text-[11px] ms-0.5"
                                aria-label={isAr ? 'حذف القائمة' : 'Delete list'}
                              >
                                ×
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                    {onAddCustomList && (
                      <button
                        type="button"
                        onClick={() => setShowNewListForm((v) => !v)}
                        className="min-h-[36px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        style={{
                          backgroundColor: theme.primary,
                          color: theme.onPrimary,
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'قائمة جديدة' : 'New List'}</span>
                      </button>
                    )}
                  </div>

                  {showNewListForm && onAddCustomList && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const clean = newListName.trim();
                        if (!clean) return;
                        const created = onAddCustomList(clean, newListEmoji);
                        if (created && typeof created === 'object' && 'id' in created) {
                          setBucketCat(created.id);
                        }
                        setNewListName('');
                        setShowNewListForm(false);
                      }}
                      className="flex flex-wrap items-center gap-2 rounded-2xl p-2.5"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex items-center gap-1">
                        {['🎯', '🛒', '📚', '🎬', '✈️', '💡'].map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setNewListEmoji(em)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm cursor-pointer"
                            style={{
                              backgroundColor: newListEmoji === em ? `rgba(${theme.primaryRgb}, 0.2)` : 'transparent',
                            }}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={newListName}
                        onChange={(e) => setNewListName(e.target.value)}
                        placeholder={isAr ? 'اسم القائمة (مثلاً: أهدافي، مشتريات)...' : 'List name (e.g. Goals, Shopping)...'}
                        className="flex-1 min-w-[140px] min-h-[36px] rounded-xl px-3 text-xs outline-none bg-white/75 dark:bg-black/25"
                      />
                      <button
                        type="submit"
                        className="min-h-[36px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                      >
                        {isAr ? 'إنشاء' : 'Create'}
                      </button>
                    </form>
                  )}

                  <form onSubmit={handleAddBucket} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={bucketTitle}
                      onChange={(e) => setBucketTitle(e.target.value)}
                      placeholder={
                        isAr
                          ? `أضف عنصر في "${activeList.label}"...`
                          : `Add item to "${activeList.label}"...`
                      }
                      className="flex-1 min-h-[42px] rounded-xl px-3 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 rounded-xl text-xs font-bold theme-btn-primary shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isAr ? 'إضافة' : 'Add'}</span>
                    </button>
                  </form>
                </div>
              );
            })()}

            {bucketItems.length === 0 ? (
              <div className="rounded-2xl p-5 text-center text-xs" style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}>
                {isAr ? 'القائمة فارغة الآن — أضف أول عنصر في قائمة عامك ✨' : 'Empty for now — add your first bucket list item ✨'}
              </div>
            ) : (
              <ul className="space-y-2">
                {bucketItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl px-3.5 py-2.5 flex items-center gap-3"
                    style={{
                      backgroundColor: 'var(--theme-glass-strong)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onToggleBucketItem(item.id);
                        if (!item.done) confetti({particleCount: 30, spread: 45, origin: {y: 0.7}});
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: item.done ? theme.primary : 'var(--theme-soft)',
                        color: item.done ? theme.onPrimary : 'transparent',
                      }}
                      aria-label={item.title}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <span className={`flex-1 text-sm font-medium ${item.done ? 'line-through opacity-55' : ''}`}>
                      {item.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteBucketItem(item.id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      )}
    </motion.section>
  );
};
