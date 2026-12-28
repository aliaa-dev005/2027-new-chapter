import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Bot,
  Camera,
  CheckCircle2,
  Lightbulb,
  Link2,
  Sparkles,
  X,
} from 'lucide-react';
import type {ArabicTone, Gender, Language, ThemeWorld} from '../types';

interface TrainersGuideModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeWorld;
  language: Language;
  arabicTone?: ArabicTone;
  gender: Gender;
  onOpenNotebookImport: () => void;
  onOpenNutritionSync: () => void;
  onOpenCustomBuilder: () => void;
}

export const TrainersGuideModal: React.FC<TrainersGuideModalProps> = ({
  open,
  onClose,
  theme,
  language,
  arabicTone = 'eg',
  gender,
  onOpenNotebookImport,
  onOpenNutritionSync,
  onOpenCustomBuilder,
}) => {
  const isAr = language === 'ar';
  const isEg = isAr && arabicTone === 'eg';
  const isF = gender === 'female';
  const accent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [activeStep, setActiveStep] = useState<0 | 1 | 2>(0);

  const steps = [
    {
      id: 0 as const,
      icon: Sparkles,
      emoji: '🤖',
      tabAr: '١. تشغيل الذكاء',
      tabEn: '1. Gemini AI',
      titleAr: 'إزاي كل المدربين بيردّوا بذكاء (Gemini)؟',
      titleEn: 'How All Trainers Connect to Gemini AI',
      accentColor: theme.primary,
    },
    {
      id: 1 as const,
      icon: BookMarked,
      emoji: '📓',
      tabAr: '٢. ربط NotebookLM',
      tabEn: '2. NotebookLM',
      titleAr: 'ربط ملخصات وروابط NotebookLM بمدرب الدراسة',
      titleEn: 'Link NotebookLM Notes to the Study Trainer',
      accentColor: '#7C3AED',
    },
    {
      id: 2 as const,
      icon: Camera,
      emoji: '🥗',
      tabAr: '٣. السعرات ومخصّص',
      tabEn: '3. Calories & Custom',
      titleAr: 'مزامنة الوجبات + بناء مدربك الخاص',
      titleEn: 'Sync Calorie Logs & Build a Custom Trainer',
      accentColor: '#059669',
    },
  ];

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        onClick={onClose}
        className={MODAL_BACKDROP_CLASS}
      >
        <motion.div
          initial={{opacity: 0, scale: 0.94, y: 16}}
          animate={{opacity: 1, scale: 1, y: 0}}
          exit={{opacity: 0, scale: 0.95, y: 10}}
          transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} rounded-3xl w-full max-w-2xl flex flex-col`}
          style={{border: `1.5px solid ${theme.primary}44`}}
        >
            {/* Modal Header */}
            <div
              className="p-5 sm:p-6 pb-4 border-b flex items-start justify-between gap-3"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                >
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg sm:text-xl font-bold leading-tight">
                    {isAr
                      ? isEg
                        ? 'إزاي أربط الـ AI والأدوات بالمدربين؟ 💡'
                        : 'دليل ربط الذكاء الاصطناعي والأدوات بالمدربين 💡'
                      : 'How to Connect AI & Tools to Trainers 💡'}
                  </h2>
                  <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isEg
                        ? isF
                          ? '3 خطوات مصورة وسهلة تخلي مدربينك يشتغلوا بأعلى كفاءة'
                          : '3 خطوات مصورة وسهلة تخلي مدربينك يشتغلوا بأعلى كفاءة'
                        : '3 خطوات واضحة للاستفادة الكاملة من جميع المدربين'
                      : '3 quick visual steps to unlock every trainer & tool'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer shrink-0 opacity-75 hover:opacity-100"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step Tabs */}
            <div className="px-5 sm:px-6 pt-4 pb-2">
              <div className="grid grid-cols-3 gap-2">
                {steps.map((s) => {
                  const active = activeStep === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveStep(s.id)}
                      className="min-h-[42px] px-2.5 rounded-2xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      style={{
                        backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                        color: active ? theme.onPrimary : 'var(--theme-ink)',
                        boxShadow: active ? `0 6px 16px rgba(${theme.primaryRgb}, 0.3)` : 'none',
                      }}
                    >
                      <span>{s.emoji}</span>
                      <span className="truncate">{isAr ? s.tabAr : s.tabEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-3 space-y-4">
              <AnimatePresence mode="wait">
                {activeStep === 0 && (
                  <motion.div
                    key="guide-step-0"
                    initial={{opacity: 0, x: isAr ? -12 : 12}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: isAr ? 12 : -12}}
                    transition={{duration: 0.2}}
                    className="space-y-4"
                  >
                    <h3 className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
                      <span>🤖</span>
                      <span>{isAr ? steps[0].titleAr : steps[0].titleEn}</span>
                    </h3>

                    {/* Visual Connection Diagram */}
                    <div
                      className="rounded-2xl p-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-bold"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <span className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-800 shadow-sm">
                        {isAr ? '🔑 مفتاح Gemini الشخصي' : '🔑 Your Gemini Key'}
                      </span>
                      <ArrowIcon className="w-4 h-4 opacity-50 shrink-0" />
                      <span className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-800 shadow-sm">
                        {isAr ? '🛡️ خادم التطبيق الآمن' : '🛡️ Secure App Server'}
                      </span>
                      <ArrowIcon className="w-4 h-4 opacity-50 shrink-0" />
                      <span
                        className="px-3 py-1.5 rounded-xl shadow-sm"
                        style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                      >
                        {isAr ? '📚🥗🗣️🤖 كل المدربين' : '📚🥗🗣️🤖 All Trainers'}
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                      <div
                        className="rounded-2xl p-3.5 flex items-start gap-3"
                        style={{backgroundColor: 'var(--theme-soft)'}}
                      >
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">
                            {isAr
                              ? 'المدربين شغّالين فوراً من غير أي إعداد!'
                              : 'All trainers work right out of the box!'}
                          </div>
                          <p className="text-xs mt-1" style={{color: 'var(--theme-muted)'}}>
                            {isAr
                              ? isEg
                                ? 'كل المدربين (الدراسة، السعرات، اللغات، وأي مدرب مخصص تعمله) متوصلين بـ Gemini جاهز للاستخدام اليومي علطول — مع حصة يومية لطيفة لكل زائر.'
                                : 'جميع المدربين متصلون بالفعل بنموذج Gemini وتستطيع الدردشة معهم فوراً مع حد استخدام يومي مناسب.'
                              : 'Study, Calories, Language, and Custom trainers are already connected to Gemini through the built-in server proxy with a friendly daily allowance.'}
                          </p>
                        </div>
                      </div>

                      <div
                        className="rounded-2xl p-3.5 flex items-start gap-3"
                        style={{backgroundColor: 'var(--theme-soft)'}}
                      >
                        <span className="text-lg shrink-0">🚀</span>
                        <div>
                          <div className="font-bold">
                            {isAr
                              ? 'عايز استخدام شخصي لا محدود بمفتاحك المجاني؟'
                              : 'Want unlimited personal usage with your own free key?'}
                          </div>
                          <ol className="text-xs mt-1.5 space-y-1.5 list-decimal list-inside" style={{color: 'var(--theme-muted)'}}>
                            <li>
                              {isAr
                                ? isEg
                                  ? 'افتح Google AI Studio وطلّع مفتاح Gemini مجاني في ثواني.'
                                  : 'افتح Google AI Studio واحصل على مفتاح Gemini المجاني في ثوانٍ.'
                                : 'Open Google AI Studio and grab a free Gemini API key in seconds.'}
                            </li>
                            <li>
                              {isAr
                                ? isEg
                                  ? 'ادخل على الإعدادات ← «إعدادات الذكاء الاصطناعي» والصق المفتاح مباشر.'
                                  : 'انتقل إلى الإعدادات ← «إعدادات الذكاء الاصطناعي» وألصق المفتاح مباشرة.'
                                : 'Go to Settings → AI Settings and paste your key directly.'}
                            </li>
                          </ol>
                        </div>
                      </div>

                      <div
                        className="rounded-2xl p-3 flex items-center gap-2.5 text-[11px]"
                        style={{
                          backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                          color: theme.isDark ? '#FFFFFF' : accent,
                          border: `1px solid rgba(${theme.primaryRgb}, 0.32)`,
                        }}
                      >
                        <span>🔒</span>
                        <span>
                          {isAr
                            ? 'المفتاح بيتحفظ على جهازك (في متصفحك) بس، ومحدش غيرك يقدر يشوفه أو يستخدمه.'
                            : 'Your key is stored locally inside your browser only — private to your device.'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeStep === 1 && (
                  <motion.div
                    key="guide-step-1"
                    initial={{opacity: 0, x: isAr ? -12 : 12}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: isAr ? 12 : -12}}
                    transition={{duration: 0.2}}
                    className="space-y-4"
                  >
                    <h3 className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
                      <span>📓</span>
                      <span>{isAr ? steps[1].titleAr : steps[1].titleEn}</span>
                    </h3>

                    {/* Visual Flow */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center text-xs">
                      {[
                        {
                          step: '1',
                          emoji: '🌐',
                          titleAr: 'افتح NotebookLM',
                          titleEn: 'Open NotebookLM',
                          descAr: isEg
                            ? 'ارفع ملازمك أو PDF وخلّي NotebookLM يلخصلك الفصل'
                            : 'Upload PDFs or notes and generate a summary',
                          descEn: 'Upload PDFs & copy your generated study guide',
                        },
                        {
                          step: '2',
                          emoji: '🔗',
                          titleAr: 'احفظ الرابط والملخص',
                          titleEn: 'Save Link & Notes',
                          descAr: isEg
                            ? 'ضيف رابط الدفتر + دوس «استيراد ملخص» والصقه هنا'
                            : 'Add the link + click "Import Summary" to paste notes',
                          descEn: 'Save the notebook link & paste notes via Import Summary',
                        },
                        {
                          step: '3',
                          emoji: '✨',
                          titleAr: 'اختبارات وأهداف جلسة',
                          titleEn: 'Quizzes & Goals',
                          descAr: isEg
                            ? 'دوس «اختبرني فيه» أو حوّل الملخص لأهداف مذاكرة'
                            : 'Tap "Quiz me" or turn notes into checklist goals',
                          descEn: 'Tap "Quiz me" or convert notes into study checklist tasks',
                        },
                      ].map((card) => (
                        <div
                          key={card.step}
                          className="rounded-2xl p-3.5 space-y-1.5"
                          style={{
                            backgroundColor: 'var(--theme-soft)',
                            border: '1px solid var(--theme-hairline)',
                          }}
                        >
                          <div
                            className="w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-extrabold"
                            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                          >
                            {card.step}
                          </div>
                          <div className="text-2xl">{card.emoji}</div>
                          <div className="font-bold text-xs">{isAr ? card.titleAr : card.titleEn}</div>
                          <p className="text-[11px] leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                            {isAr ? card.descAr : card.descEn}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div
                      className="rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                      style={{
                        backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                        border: `1.5px dashed ${theme.primary}`,
                      }}
                    >
                      <div className="text-xs font-medium flex items-center gap-2 min-w-0">
                        <BookMarked className="w-4 h-4 shrink-0" style={{color: accent}} />
                        <span>
                          {isAr
                            ? isEg
                              ? 'جاهز تربط أول ملخص من NotebookLM دلوقتي؟'
                              : 'هل ترغب في استيراد أول ملخص الآن؟'
                            : 'Ready to import your first NotebookLM summary?'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenNotebookImport();
                        }}
                        className="min-h-[36px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer shrink-0"
                      >
                        {isAr ? 'استيراد ملخص ←' : 'Import Notes →'}
                      </button>
                    </div>
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div
                    key="guide-step-2"
                    initial={{opacity: 0, x: isAr ? -12 : 12}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: isAr ? 12 : -12}}
                    transition={{duration: 0.2}}
                    className="space-y-3.5"
                  >
                    <h3 className="font-display text-base sm:text-lg font-bold flex items-center gap-2">
                      <span>🥗</span>
                      <span>{isAr ? steps[2].titleAr : steps[2].titleEn}</span>
                    </h3>

                    {/* Sub-card A: Calorie Trainer Sync */}
                    <div
                      className="rounded-2xl p-4 space-y-2.5"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <span>📸</span>
                        <span>{isAr ? 'مزامنة الوجبات مع مدرب السعرات' : 'Sync Meals to Calorie Trainer'}</span>
                      </div>
                      <ul className="text-xs space-y-1.5" style={{color: 'var(--theme-muted)'}}>
                        <li>
                          {isAr
                            ? isEg
                              ? '• خُد سكرين شوت من MyFitnessPal أو Yazio أو Lose It وارفعها من زر «مزامنة من التطبيق».'
                              : '• التقط لقطة شاشة من تطبيق السعرات وارفعها عبر «مزامنة من التطبيق».'
                            : '• Upload a screenshot from MyFitnessPal, Yazio, or Lose It via "Sync App / Screenshot".'}
                        </li>
                        <li>
                          {isAr
                            ? isEg
                              ? '• أو قولّي/اكتبلي وجبتك أو الملخص زي: "MyFitnessPal total: 1400 kcal, 90g protein" وهتتحسب فوراً!'
                              : '• أو اكتب/سجّل ملخص السعرات وسيتولى الذكاء الاصطناعي استخراجها.'
                            : '• Or speak/paste a summary like "MyFitnessPal total: 1400 kcal, 90g protein" to auto-fill your bars.'}
                        </li>
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenNutritionSync();
                        }}
                        className="min-h-[34px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                      >
                        {isAr ? 'افتح مزامنة السعرات ←' : 'Open Calorie Sync →'}
                      </button>
                    </div>

                    {/* Sub-card B: Custom Trainer */}
                    <div
                      className="rounded-2xl p-4 space-y-2.5"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <Bot className="w-4 h-4" style={{color: accent}} />
                        <span>{isAr ? 'اعمل مدرب مخصص بتعليماتك الخاصة' : 'Create Your Own Custom Trainer'}</span>
                      </div>
                      <ul className="text-xs space-y-1.5" style={{color: 'var(--theme-muted)'}}>
                        <li>
                          {isAr
                            ? isEg
                              ? '• دوس «مدرب جديد +»، اختار إيموجي واسم (زي: مدرب الكتابة أو البرمجة أو التمرين).'
                              : '• اضغط «مدرب جديد +» وحدد الاسم والأيقونة المناسبة.'
                            : '• Tap "New Coach +", pick an emoji & name (like Writing, Coding, or Fitness).'}
                        </li>
                        <li>
                          {isAr
                            ? isEg
                              ? '• اكتب تعليمات دقيقة لشخصيته وأسلوبه (مثلاً: "صلّحلي كلامي الإنجليزي بلطف وخلي الرد قصير").'
                              : '• اكتب تعليمات دقيقة تحدد أسلوب ودور المدرب.'
                            : '• Write clear custom instructions to shape its tone, role, and feedback style.'}
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5 shrink-0" style={{color: accent}} />
                          <span>
                            {isAr
                              ? isEg
                                ? 'ضيف روابط أدواتك المفضلة تحت «أدواتي المرتبطة» عشان توصلها بضغطة واحدة.'
                                : 'أضف روابط تطبيقاتك المفضلة داخل «أدواتي المرتبطة».'
                              : 'Pin favorite apps under "My Linked Apps" for one-tap access inside that trainer.'}
                          </span>
                        </li>
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCustomBuilder();
                        }}
                        className="min-h-[34px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`,
                          color: accent,
                        }}
                      >
                        <span>{isAr ? 'أنشئ مدرب مخصص ←' : 'Create Custom Trainer →'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Modal Footer Nav */}
            <div
              className="px-5 sm:px-6 py-3.5 border-t flex items-center justify-between gap-3"
              style={{borderColor: 'var(--theme-hairline)'}}
            >
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((s) => (Math.max(0, s - 1) as 0 | 1 | 2))}
                className="min-h-[38px] px-4 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-35"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              >
                {isAr ? 'السابق' : 'Back'}
              </button>

              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((dot) => (
                  <button
                    key={dot}
                    type="button"
                    aria-label={`Step ${dot + 1}`}
                    onClick={() => setActiveStep(dot as 0 | 1 | 2)}
                    className="h-2 rounded-full transition-all cursor-pointer"
                    style={{
                      width: activeStep === dot ? 22 : 8,
                      backgroundColor: activeStep === dot ? theme.primary : 'var(--theme-hairline)',
                    }}
                  />
                ))}
              </div>

              {activeStep < 2 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => (Math.min(2, s + 1) as 0 | 1 | 2))}
                  className="min-h-[38px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'التالي' : 'Next'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[38px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'تمام، فهمت ✨' : 'Got it ✨'}
                </button>
              )}
            </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
