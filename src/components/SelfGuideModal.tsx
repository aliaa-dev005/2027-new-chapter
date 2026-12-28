import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ChevronLeft, ChevronRight, Lightbulb, Sparkles, X} from 'lucide-react';
import type {ArabicTone, Gender, ThemeWorld} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface SelfGuideModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeWorld;
  language: 'ar' | 'en';
  arabicTone: ArabicTone;
  gender: Gender;
}

interface GuideStep {
  emoji: string;
  badge: string;
  title: string;
  summary: string;
  exampleLabel: string;
  example: string;
  tip: string;
  accent: string;
}

export const SelfGuideModal: React.FC<SelfGuideModalProps> = ({
  open,
  onClose,
  theme,
  language,
  arabicTone,
  gender,
}) => {
  const isAr = language === 'ar';
  const isEg = isAr && arabicTone !== 'msa';
  const isF = gender === 'female';
  const accent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const swipeStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const steps: GuideStep[] = isAr
    ? isEg
      ? [
          {
            emoji: '🔋',
            badge: 'الأداة 1 من 5',
            title: 'بطارية طاقتك (مؤشر البنزين)',
            summary: isF
              ? 'تخيلي إنك قاعدة على قهوة بتشتكي إنك تعبانة رغم إنك نايمة 8 ساعات. السبب؟ إن جسمك شبعان نوم بس دماغك فاصلة من كتر السكرول! البطارية دي زي مؤشر البنزين: بتعرفك أنهي خزان فيهم فاضي قبل ما تتحرقي.'
              : 'تخيّل إنك قاعد على قهوة بتشتكي إنك تعبان رغم إنك نايم 8 ساعات. السبب؟ إن جسمك شبعان نوم بس دماغك فاصلة من كتر السكرول! البطارية دي زي مؤشر البنزين: بتعرفك أنهي خزان فيهم فاضي قبل ما تتحرق.',
            exampleLabel: 'دليل التقييم السريع (1 – 6)',
            example:
              '🔴 1–2 (واطي): مرهق، معزول، أو دماغك سخنت من الشاشات.\n🟡 3–4 (متوسط): ماشي الحال ومستقر بس مش في قمة نشاطك.\n🟢 5–6 (عالي): نايم كويس، رايق، ومشحون طاقة حلوة.',
            tip: isF
              ? 'اضغطي على الرقم اللي حاسة بيه بصراحة — كل لون بيفكّرك تاخدي بريك مظبوط في مكانه.'
              : 'اضغط على الرقم اللي حاسس بيه بصراحة — كل لون بيفكّرك تاخد بريك مظبوط في مكانه.',
            accent: '#3B82F6',
          },
          {
            emoji: '🧭',
            badge: 'الأداة 2 من 5',
            title: 'بوصلة الذات (خريطة بسيطة على منديل)',
            summary: isF
              ? 'بدل ما تكتبي خطة حياة من 50 صفحة وتزهقي منها بعد يومين، البوصلة دي زي رسمة خفيفة على منديل بتقولك: «إنتي عايزة يومك يبقى عامل إزاي؟» وتختاري خطوة صغيرة أوي تجربيها أسبوع بس.'
              : 'بدل ما تكتب خطة حياة من 50 صفحة وتزهق منها بعد يومين، البوصلة دي زي رسمة خفيفة على منديل بتقولك: «إنت عايز يومك يبقى عامل إزاي؟» وتختار خطوة صغيرة أوي تجربها أسبوع بس.',
            exampleLabel: 'مثال بسيط',
            example:
              'عايز هدوء أكتر؟ ← خطوتك: 3 أنفاس عميقة قبل ما تمسك الموبايل الصبح لمدة 7 أيام.',
            tip: isF
              ? 'لو الخطوة ريحتك كمّلي عليها… ولو مش مناسباكي غيّريها في ثانية.'
              : 'لو الخطوة ريحتك كمّل عليها… ولو مش مناسباك غيّرها في ثانية.',
            accent: '#8B5CF6',
          },
          {
            emoji: '🏛️',
            badge: 'الأداة 3 من 5',
            title: 'متحف القوى (برطمان المكاسب الحقيقية)',
            summary: isF
              ? 'لما يجيلك يوم وحش وتقولي لنفسك «أنا مش بعمل حاجة»، دماغك بتصدق بسرعة! المتحف ده زي برطمان بتجمّعي فيه ورق بمواقف حقيقية عدّيتي بيها فعلاً، عشان لما تضعفي تفتحيه وتشوفي بعينك إنك قدّها.'
              : 'لما يجيلك يوم وحش وتقول لنفسك «أنا مش بعمل حاجة»، دماغك بتصدق بسرعة! المتحف ده زي برطمان بتجمّع فيه ورق بمواقف حقيقية عدّيت بيها فعلاً، عشان لما تضعف تفتحه وتشوف بعينك إنك قدّها.',
            exampleLabel: 'مثال من الواقع',
            example:
              'بدل ما تكتب «أنا صبور» (كلام عام)، اكتب: «النهاردة الزحمة عطلتني بس مسكت أعصابي وحلّيت المشوار بهدوء».',
            tip: isF
              ? 'كل ما تحسي بشك في نفسك، افتحي برطمان مكاسبك واقري موقف واحد.'
              : 'كل ما تحس بشك في نفسك، افتح برطمان مكاسبك واقرا موقف واحد.',
            accent: '#EAB308',
          },
          {
            emoji: '💛',
            badge: 'الأداة 4 من 5',
            title: 'سمّي شعورك + جملة الأمان',
            summary: isF
              ? 'لما بتبقي متضايقة ومش فاهمة مالك، بتقولي اللي محتاجاه في جملة هادية من غير خناق ولا لوم.'
              : 'لما بتبقى متضايق ومش فاهم مالك، بتقول اللي محتاجه في جملة هادية من غير خناق ولا لوم.',
            exampleLabel: 'مثال بسيط',
            example:
              '«أنا مضغوط عشان الشغل اتجمع، ومحتاج نص ساعة هدوء أرتب أفكاري».',
            tip: isF
              ? 'استخدميها وقت ما تحسي إن الكلام متلخبط جواكي.'
              : 'استخدمها وقت ما تحس إن الكلام متلخبط جواك.',
            accent: '#EC4899',
          },
          {
            emoji: '🌿',
            badge: 'الأداة 5 من 5',
            title: 'التخلص من عادة سيئة',
            summary: isF
              ? 'من غير جلد ذات! الفكرة إنك تشوفي إيه السبب اللي بيخليكي تعملي العادة دي وتبدّليها بحاجة أهدى.'
              : 'من غير جلد ذات! الفكرة إنك تشوف إيه السبب اللي بيخليك تعمل العادة دي وتبدّله بحاجة أهدى.',
            exampleLabel: 'مثال بسيط',
            example:
              'بتسرح في السكرول بالليل من الزهق؟ ← سيبي الموبايل بره الأوضة وحطي كتاب جنب السرير.',
            tip: 'لو حصلت زلّة عادي — خدها كمعلومة وحاول تاني.',
            accent: '#10B981',
          },
        ]
      : [
          {
            emoji: '🔋',
            badge: 'الأداة 1 من 5',
            title: 'بطارية طاقتك (مؤشر الوقود)',
            summary:
              'تماماً كمؤشر الوقود في السيارة: قد تكون نائماً جيداً جسدياً لكن ذهنك مرهق من الشاشات. فحص الخلايا الست يمنع الاحتراق ويخبرك أي جانب يحتاج إلى استراحة اليوم.',
            exampleLabel: 'دليل التقييم (1 – 6)',
            example:
              '🔴 1–2 (منخفض): مرهق، منعزل، أو مثقل بالشاشات.\n🟡 3–4 (متوسط): مستقر وأداؤك عادي دون ضغط.\n🟢 5–6 (مرتفع): مرتاح ونشيط ومستعد ليومك.',
            tip: 'قيّم كل خلية بصدق واضغط مباشرة على الرقم المناسب لحالتك.',
            accent: '#3B82F6',
          },
          {
            emoji: '🧭',
            badge: 'الأداة 2 من 5',
            title: 'بوصلة الذات (خريطة مبسّطة)',
            summary:
              'بدل خطة طويلة مرهقة، تخيّلها كملاحظة سريعة تربط قيمة تحبها بعادة صغيرة تجرّبها 7 أيام فقط.',
            exampleLabel: 'مثال عملي',
            example: 'قيمة «الهدوء» ← 3 أنفاس عميقة قبل الهاتف صباحاً لمدة أسبوع.',
            tip: 'إن ناسبتك بعد 7 أيام ثبّتها، وإن لم تناسبك بدّلها بكل سهولة.',
            accent: '#8B5CF6',
          },
          {
            emoji: '🏛️',
            badge: 'الأداة 3 من 5',
            title: 'متحف القوى (جرّة الإنجازات الحقيقية)',
            summary:
              'تخيّله كجرّة تحفظ فيها مواقف حقيقية أنجزتها فعلاً، لتعود إليها في الأيام الصعبة وتتذكر قدراتك بالدليل.',
            exampleLabel: 'مثال عملي',
            example: 'بدلاً من «أنا صبور»، اكتب: «حافظت على هدوئي اليوم عند التأخير وتعاملت بلطف».',
            tip: 'اقرأ موقفاً واحداً منها كلما تسلل إليك الشك في نفسك.',
            accent: '#EAB308',
          },
          {
            emoji: '💛',
            badge: 'الأداة 4 من 5',
            title: 'تسمية الشعور + جملة الأمان',
            summary: 'تساعدك على تسمية شعورك بوضوح وطلب احتياجك بهدوء دون انفعال أو لوم.',
            exampleLabel: 'مثال عملي',
            example: '«أشعر بالضغط عندما تتراكم المهام، وأحتاج إلى نصف ساعة هادئة».',
            tip: 'استخدمها كلما شعرت بتشتت أو ضيق مفاجئ.',
            accent: '#EC4899',
          },
          {
            emoji: '🌿',
            badge: 'الأداة 5 من 5',
            title: 'التخلص من عادة سيئة',
            summary: 'تركّز على فهم السبب واستبدال العادة بهدوء دون قسوة على النفس.',
            exampleLabel: 'مثال عملي',
            example: 'تصفح متأخر بسبب الملل ← وضع الهاتف بعيداً وقراءة صفحتين.',
            tip: 'أي تعثر هو معلومة تساعدك في المرة القادمة وليس فشلاً.',
            accent: '#10B981',
          },
        ]
    : [
        {
          emoji: '🔋',
          badge: 'Tool 1 of 5',
          title: 'Wellbeing Battery (Your Fuel Gauge)',
          summary:
            'Think of chatting with a friend at a café: you can sleep 8 hours and still feel wiped out because your screen time drained your brain. Checking 6 fuel tanks stops burnout before it hits.',
          exampleLabel: '1-to-6 Rating Guide',
          example:
            '🔴 1–2 (Low): Exhausted, isolated, stressed, or screen-overloaded.\n🟡 3–4 (Medium): Doing okay, holding steady, normal pace.\n🟢 5–6 (High): Well-rested, clear-headed, and energized.',
          tip: 'Tap any level 1–6 honestly — each color shows where a small break helps most.',
          accent: '#3B82F6',
        },
        {
          emoji: '🧭',
          badge: 'Tool 2 of 5',
          title: 'Personal Compass (A Napkin Map)',
          summary:
            'Instead of a heavy 50-page life plan you abandon next week, this is a quick sketch on a café napkin: pick what matters to you and try one tiny habit for just 7 days.',
          exampleLabel: 'Simple example',
          example: 'Care about calm? → Try 3 slow breaths before grabbing your phone each morning.',
          tip: 'Keep it if it feels good after 7 days; swap it out if not.',
          accent: '#8B5CF6',
        },
        {
          emoji: '🏛️',
          badge: 'Tool 3 of 5',
          title: 'Museum of Strengths (A Jar of Real Wins)',
          summary:
            'Think of it like keeping a glass jar filled with real moments you actually handled well. On rough days when your brain forgets your effort, pull out one real proof instead of empty pep talks.',
          exampleLabel: 'Real-life proof',
          example: 'Skip "I’m patient." Write: "Stayed calm when the bus ran late and sorted my schedule."',
          tip: 'Open your jar whenever self-doubt sneaks in.',
          accent: '#EAB308',
        },
        {
          emoji: '💛',
          badge: 'Tool 4 of 5',
          title: 'Name Your Feeling + Safe Sentence',
          summary: 'Helps you put words to a messy mood and ask clearly for what you need without snapping.',
          exampleLabel: 'Simple example',
          example: '"I feel overwhelmed when everything piles up, and I need 30 quiet minutes to reset."',
          tip: 'Use it whenever emotions feel tangled.',
          accent: '#EC4899',
        },
        {
          emoji: '🌿',
          badge: 'Tool 5 of 5',
          title: 'Bad Habit Breaker',
          summary: 'No guilt trips — just spot what triggers the habit and swap in something calmer.',
          exampleLabel: 'Simple example',
          example: 'Late-night doomscrolling from boredom → charge your phone outside and read 2 pages.',
          tip: 'A slip-up is just useful info for next time, never failure.',
          accent: '#10B981',
        },
      ];

  const current = steps[step];
  const isFirst = step === 0;
  const isLast = step === steps.length - 1;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, next));
    if (clamped === step) return;
    setDir(clamped > step ? 1 : -1);
    setStep(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = e.clientX;
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartRef.current === null) return;
    const dx = e.clientX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (Math.abs(dx) < 50) return;
    if (isAr) {
      if (dx > 0) goTo(step + 1);
      else goTo(step - 1);
    } else {
      if (dx < 0) goTo(step + 1);
      else goTo(step - 1);
    }
  };

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className={MODAL_BACKDROP_CLASS}
        onClick={onClose}
      >
        <motion.div
          initial={{opacity: 0, scale: 0.94, y: 16}}
          animate={{opacity: 1, scale: 1, y: 0}}
          exit={{opacity: 0, scale: 0.94, y: 16}}
          transition={{type: 'spring', stiffness: 360, damping: 28}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} w-full max-w-lg rounded-3xl flex flex-col`}
        >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-3 px-5 py-4 border-b"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: accent}}
                >
                  <Lightbulb className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold truncate">
                    {isAr
                      ? isEg
                        ? 'دليل رحلتك مع ذاتك 💡'
                        : 'دليل رحلتك مع ذاتك 💡'
                      : 'Your Self-Discovery Guide 💡'}
                  </h2>
                  <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isEg
                        ? 'اسحبي يمين أو شمال أو استخدمي الأسهم للتنقل'
                        : 'اسحب أو استخدم الأسهم للتنقل بين الخطوات'
                      : 'Swipe or use arrows to explore each tool'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Pills */}
            <div className="flex items-center justify-center gap-1.5 px-5 pt-4">
              {steps.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`${idx + 1}: ${s.title}`}
                  className="h-2 rounded-full transition-all cursor-pointer"
                  style={{
                    width: idx === step ? 28 : 10,
                    backgroundColor: idx === step ? current.accent : 'rgba(148,163,184,0.35)',
                  }}
                />
              ))}
            </div>

            {/* Swipeable Slide Content */}
            <div
              className="px-5 py-5 min-h-[290px] sm:min-h-[275px] flex flex-col justify-center overflow-hidden"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
            >
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={step}
                  custom={dir}
                  initial={{opacity: 0, x: dir * (isAr ? -36 : 36)}}
                  animate={{opacity: 1, x: 0}}
                  exit={{opacity: 0, x: dir * (isAr ? 36 : -36)}}
                  transition={{duration: 0.22}}
                  className="space-y-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-sm"
                      style={{
                        backgroundColor: `${current.accent}20`,
                        border: `1.5px solid ${current.accent}45`,
                      }}
                    >
                      {current.emoji}
                    </div>
                    <div className="min-w-0">
                      <div
                        className="text-[11px] font-bold"
                        style={{color: current.accent}}
                      >
                        {current.badge}
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                        {current.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed">{current.summary}</p>

                  <div
                    className="rounded-2xl p-3.5 space-y-1"
                    style={{
                      backgroundColor: `${current.accent}12`,
                      borderInlineStart: `3.5px solid ${current.accent}`,
                    }}
                  >
                    <div
                      className="text-[11px] font-bold flex items-center gap-1"
                      style={{color: current.accent}}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{current.exampleLabel}</span>
                    </div>
                    <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line">{current.example}</p>
                  </div>

                  <p className="text-xs leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    💡 {current.tip}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Navigation */}
            <div
              className="flex items-center justify-between gap-2 px-5 py-4 border-t"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <button
                type="button"
                disabled={isFirst}
                onClick={() => goTo(step - 1)}
                className="min-h-[42px] px-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                <span>{isAr ? 'اللي قبله' : 'Back'}</span>
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-6 rounded-2xl text-xs sm:text-sm font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr
                    ? isEg
                      ? 'يلا نبدأ! ✨'
                      : 'ابدأ الآن ✨'
                    : 'Got it, let’s explore! ✨'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goTo(step + 1)}
                  className="min-h-[42px] px-5 rounded-2xl text-xs sm:text-sm font-bold theme-btn-primary flex items-center gap-1 cursor-pointer"
                >
                  <span>{isAr ? 'اللي بعده' : 'Next'}</span>
                  {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              )}
            </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
