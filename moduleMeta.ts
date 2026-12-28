import type {EnabledModules} from '../types';

export interface ModuleDefinition {
  key: keyof EnabledModules;
  emoji: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    key: 'wellbeingBattery',
    emoji: '🔋',
    labelAr: 'بطارية طاقتك (6 خلايا)',
    labelEn: '6-Cell Wellbeing Battery',
    descAr: 'شوف طاقتك عاملة إيه في جسمك وعقلك ونفسيتك والناس حولك',
    descEn: 'Track physical, mental, emotional, social & digital charge',
  },
  {
    key: 'supplements',
    emoji: '💊',
    labelAr: 'الأدوية والفيتامينات',
    labelEn: 'Supplements & Medications',
    descAr: 'قائمة سريعة تفتكر بيها فيتاميناتك وأدويتك اليومية',
    descEn: 'Custom daily vitamins and medication checklist',
  },
  {
    key: 'badHabits',
    emoji: '🚫',
    labelAr: 'أبطّل عادة بتضايقني',
    labelEn: 'Break a Bad Habit',
    descAr: 'عداد أيام لطيف ببديل أحسن ومن غير جلد ذات',
    descEn: 'Clean streak counter with positive replacements',
  },
  {
    key: 'strengthsMuseum',
    emoji: '🏛️',
    labelAr: 'متحف القوى',
    labelEn: 'Strengths Museum',
    descAr: 'مواقف حقيقية بدليل بتثبت إنك قدها (يتفتح تلقائياً الأسبوع التاني من الشهر التاني)',
    descEn: 'Evidence-backed strengths gallery (auto-unlocks Month 2, Week 2)',
  },
  {
    key: 'personalCompass',
    emoji: '🧭',
    labelAr: 'بوصلة الذات',
    labelEn: 'Personal Compass',
    descAr: 'قيمك وعاداتك الصغيرة المرنة (يتفتح تلقائياً الأسبوع التالت من الشهر التاني)',
    descEn: 'Personal values & tiny flexible habits (auto-unlocks Month 2, Week 3)',
  },
  {
    key: 'cycleTracker',
    emoji: '🌸',
    labelAr: 'متابعة الدورة الشهرية',
    labelEn: 'Cycle Tracker',
    descAr: 'تابعي طاقتك وأيامك مع وضع الراحة اللطيف',
    descEn: 'Cycle energy tracking with gentle Rest Mode',
  },
  {
    key: 'moodAndSafeSentence',
    emoji: '💬',
    labelAr: 'إحساسك وجملة الأمان',
    labelEn: 'Detailed Mood & Safe Sentence',
    descAr: 'سمّي إحساسك واحتياجك بجملة واضحة وسريعة',
    descEn: 'Simple natural emotion picker and Safe Sentence builder',
  },
  {
    key: 'smartInsights',
    emoji: '✨',
    labelAr: 'اكتشافات ذكية عنك',
    labelEn: 'Smart Pattern Insights',
    descAr: 'روابط لطيفة بتوضحلك إيه اللي بيرفع مودك وطاقتك',
    descEn: 'AI correlations across habits, mood, and wellbeing battery',
  },
  {
    key: 'timeCapsules',
    emoji: '⏳',
    labelAr: 'رسالة لنفسي في المستقبل',
    labelEn: 'Future-Self Time Capsule',
    descAr: 'اكتب أو سجل رسالة صوتية لنفسك تتفتح في معاد تختاره',
    descEn: 'Sealed text or voice letters with a live unlock countdown',
  },
  {
    key: 'tryNewChallenges',
    emoji: '🎲',
    labelAr: 'جرّب حاجة جديدة وتحديات خفيفة',
    labelEn: 'Try Something New & Challenges',
    descAr: 'تحديات خفيفة وبرطمان تحديات وتجربة عادة لـ 7 أيام وسجل تجاربك',
    descEn: 'AI daily/weekly challenges, 7-day habit trials & experience log',
  },
  {
    key: 'studyCorner',
    emoji: '📚',
    labelAr: 'ركن المذاكرة',
    labelEn: 'Study Corner',
    descAr: 'جواز السفر، خريطة الرحلات، ساعة التركيز، تقسيم المنهج والمواد',
    descEn: 'Study Passport, Flight Map, Flip Clock, Syllabus & Subjects',
  },
];
