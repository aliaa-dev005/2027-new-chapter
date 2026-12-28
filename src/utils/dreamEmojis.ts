import type {ProfessionType} from '../types';

export interface ProfessionOption {
  id: ProfessionType;
  emoji: string;
  labelAr: string;
  labelEn: string;
  category: 'study' | 'work';
  isStudent?: boolean;
  scheduleIcon: string;
  habitSuggestionsAr: string[];
  habitSuggestionsEn: string[];
  aiToneHint: string;
}

export const PROFESSION_CATEGORIES = [
  {id: 'study' as const, emoji: '🎓', labelAr: 'دراسة / طالب', labelEn: 'Study / Student'},
  {id: 'work' as const, emoji: '💼', labelAr: 'مهن وتخصصات / عمل حر', labelEn: 'Work & Specialties'},
];

export const PROFESSION_OPTIONS: ProfessionOption[] = [
  // Study / Student
  {
    id: 'school',
    emoji: '🎒',
    labelAr: 'طالب مدرسة',
    labelEn: 'School Student',
    category: 'study',
    isStudent: true,
    scheduleIcon: '📘',
    habitSuggestionsAr: ['مذاكرة 25 دقيقة', 'حل واجبات اليوم', 'مراجعة سريعة قبل النوم'],
    habitSuggestionsEn: ['25m study sprint', 'Complete daily homework', 'Quick evening review'],
    aiToneHint: 'encourage school study consistency, short focused sprints, and balanced rest',
  },
  {
    id: 'university',
    emoji: '🎓',
    labelAr: 'طالب جامعي',
    labelEn: 'University Student',
    category: 'study',
    isStudent: true,
    scheduleIcon: '📚',
    habitSuggestionsAr: ['تلخيص محاضرة اليوم', 'جلسة بومودورو عميقة', 'تنظيم السلايدات والمشاريع'],
    habitSuggestionsEn: ['Summarize today’s lecture', 'Deep Pomodoro session', 'Organize slides & projects'],
    aiToneHint: 'support university lectures, exam prep, deep work, and burnout prevention',
  },
  {
    id: 'postgrad',
    emoji: '🔬',
    labelAr: 'باحث / دراسات عليا',
    labelEn: 'Researcher / Postgrad',
    category: 'study',
    isStudent: true,
    scheduleIcon: '📑',
    habitSuggestionsAr: ['قراءة ورقة بحثية', 'كتابة 300 كلمة في الرسالة', 'توثيق المراجع'],
    habitSuggestionsEn: ['Read 1 research paper', 'Write 300 thesis words', 'Organize citations'],
    aiToneHint: 'support academic writing, literature reviews, steady thesis progress, and mental clarity',
  },

  // Work & Specialties
  {
    id: 'doctor',
    emoji: '🩺',
    labelAr: 'طبيب',
    labelEn: 'Doctor',
    category: 'work',
    scheduleIcon: '🏥',
    habitSuggestionsAr: ['مراجعة حالة طبية / جايدلاين', 'شرب مياه أثناء الشيفت', 'فصل الذهن 15 دقيقة بعد العمل'],
    habitSuggestionsEn: ['Review 1 clinical case', 'Hydrate during shift', '15m post-shift decompression'],
    aiToneHint: 'tailor advice for clinical focus, shift recovery, medical study, and compassionate energy management',
  },
  {
    id: 'engineer',
    emoji: '⚙️',
    labelAr: 'مهندس',
    labelEn: 'Engineer',
    category: 'work',
    scheduleIcon: '📐',
    habitSuggestionsAr: ['ساعة تركيز عميق على التصميم', 'توثيق خطوات المشروع', 'راحة للعين والظهر'],
    habitSuggestionsEn: ['1h deep engineering focus', 'Document project specs', 'Posture & eye break'],
    aiToneHint: 'use structured problem-solving, deep technical focus blocks, and systematic habit tracking',
  },
  {
    id: 'developer',
    emoji: '💻',
    labelAr: 'مبرمج / تقني',
    labelEn: 'Developer / Tech',
    category: 'work',
    scheduleIcon: '⌨️',
    habitSuggestionsAr: ['بلوك كود بدون مشتتات', 'تعلم ميزة أو أداة جديدة', 'قاعدة 20-20-20 للعين'],
    habitSuggestionsEn: ['Distraction-free coding block', 'Learn 1 new tech concept', '20-20-20 eye break'],
    aiToneHint: 'focus on deep coding blocks, shipping small wins, avoiding burnout, and ergonomic breaks',
  },
  {
    id: 'accountant',
    emoji: '📊',
    labelAr: 'محاسب / مالية',
    labelEn: 'Accountant / Finance',
    category: 'work',
    scheduleIcon: '💹',
    habitSuggestionsAr: ['مراجعة الأرقام والملفات بتركيز', 'تحديث خطة المصاريف الشخصية', 'قراءة خبر مالي سريع'],
    habitSuggestionsEn: ['Focused reconciliation block', 'Update personal budget', 'Quick finance read'],
    aiToneHint: 'emphasize precision, calm financial focus blocks, clarity during closing seasons, and organization',
  },
  {
    id: 'pharmacist',
    emoji: '💊',
    labelAr: 'صيدلي',
    labelEn: 'Pharmacist',
    category: 'work',
    scheduleIcon: '🧪',
    habitSuggestionsAr: ['قراءة تحديث دوائي سريع', 'شرب مياه منتظم بالصيدلية', 'مشي 15 دقيقة بعد الشيفت'],
    habitSuggestionsEn: ['Quick drug update read', 'Hydrate through shift', '15m post-shift walk'],
    aiToneHint: 'support clinical accuracy, shift stamina, hydration, and steady medical learning',
  },
  {
    id: 'lawyer',
    emoji: '⚖️',
    labelAr: 'محامي',
    labelEn: 'Lawyer',
    category: 'work',
    scheduleIcon: '📜',
    habitSuggestionsAr: ['مراجعة قضية أو عقد بهدوء', 'تدوين الملاحظات القانونية', 'تنفس عميق بعد الجلسات'],
    habitSuggestionsEn: ['Focused case/contract review', 'Log legal research notes', 'Evening unwind breathing'],
    aiToneHint: 'emphasize sharp analytical focus, calm articulation, preparation blocks, and stress recovery',
  },
  {
    id: 'teacher',
    emoji: '📖',
    labelAr: 'معلم / أكاديمي',
    labelEn: 'Teacher / Academic',
    category: 'work',
    scheduleIcon: '📝',
    habitSuggestionsAr: ['تحضير درس الغد', 'تصحيح سريع لجزء من الواجبات', 'حماية صوتك وشرب ماء دافي'],
    habitSuggestionsEn: ['Prep tomorrow’s lesson', 'Grade a focused batch', 'Hydrate & rest voice'],
    aiToneHint: 'support lesson prep efficiency, emotional patience, energy pacing, and joyful teaching',
  },
  {
    id: 'designer',
    emoji: '🎨',
    labelAr: 'مصمم / فنان',
    labelEn: 'Designer / Artist',
    category: 'work',
    scheduleIcon: '🖌️',
    habitSuggestionsAr: ['سكتش أو تجربة بصرية سريعة', 'جمع إلهام جديد (Moodboard)', 'راحة لليد والعين'],
    habitSuggestionsEn: ['15m quick sketch/study', 'Collect visual inspiration', 'Wrist & eye break'],
    aiToneHint: 'spark creativity, protect maker flow, celebrate visual experiments, and avoid perfectionism',
  },
  {
    id: 'creator',
    emoji: '🎬',
    labelAr: 'صانع محتوى',
    labelEn: 'Content Creator',
    category: 'work',
    scheduleIcon: '🎥',
    habitSuggestionsAr: ['تدوين 3 أفكار محتوى', 'كتابة سكريبت أو تصوير مشهد', 'فصل عن السوشيال قبل النوم'],
    habitSuggestionsEn: ['Brainstorm 3 content ideas', 'Script or film 1 clip', 'Off-screen hour before bed'],
    aiToneHint: 'encourage creative consistency, idea capture, batch filming, and healthy social media boundaries',
  },
  {
    id: 'entrepreneur',
    emoji: '🚀',
    labelAr: 'رائد أعمال',
    labelEn: 'Entrepreneur',
    category: 'work',
    scheduleIcon: '📈',
    habitSuggestionsAr: ['أهم أولوية واحدة للشغل اليوم', 'مراجعة مؤشرات النمو', 'وقت خاص بعيد عن العمل'],
    habitSuggestionsEn: ['1 highest-leverage task', 'Check key growth metrics', 'Protected non-work time'],
    aiToneHint: 'prioritize high-leverage execution, founder energy management, calm strategic thinking, and focus',
  },
  {
    id: 'freelancer',
    emoji: '🧑‍💻',
    labelAr: 'عمل حر (فريلانس)',
    labelEn: 'Freelancer',
    category: 'work',
    scheduleIcon: '⏱️',
    habitSuggestionsAr: ['بدء العمل في موعد ثابت', 'متابعة عميل أو عرض جديد', 'قفل الشغل بميعاد محدد'],
    habitSuggestionsEn: ['Consistent start time', 'Follow up with 1 client', 'Hard stop closing ritual'],
    aiToneHint: 'support self-directed schedules, client boundaries, steady income habits, and work-life separation',
  },
  {
    id: 'employee',
    emoji: '💼',
    labelAr: 'موظف إداري',
    labelEn: 'Employee',
    category: 'work',
    scheduleIcon: '🗂️',
    habitSuggestionsAr: ['إنجاز أصعب مهمة أول الصبح', 'ترتيب الإيميلات في وقت محدد', 'مشي خفيف بعد الدوام'],
    habitSuggestionsEn: ['Finish top task first', 'Batch email check', 'Short walk after work'],
    aiToneHint: 'focus on clean workday boundaries, energy-aware task batching, and evening personal time',
  },
  {
    id: 'other',
    emoji: '✨',
    labelAr: 'أخرى',
    labelEn: 'Other',
    category: 'work',
    scheduleIcon: '📅',
    habitSuggestionsAr: ['ساعة تركيز يومية', 'تنظيم أولويات اليوم', 'قراءة أو تطوير مهارة'],
    habitSuggestionsEn: ['Daily focus hour', 'Organize top priorities', 'Learn or read daily'],
    aiToneHint: 'adapt gently to the user custom field and daily rhythm',
  },
];

export function getUserProfessions(state: {
  professions?: ProfessionType[];
  profession?: ProfessionType;
}): ProfessionType[] {
  if (Array.isArray(state.professions) && state.professions.length > 0) {
    return state.professions;
  }
  return state.profession ? [state.profession] : [];
}

export function getProfessionOption(id: ProfessionType): ProfessionOption | undefined {
  return PROFESSION_OPTIONS.find((p) => p.id === id);
}

export function isStudentUser(professions: ProfessionType[]): boolean {
  return professions.some((p) => p === 'school' || p === 'university' || p === 'postgrad');
}

export function getProfessionScheduleIcon(professions: ProfessionType[], fallback = '📅'): string {
  for (const id of professions) {
    const opt = getProfessionOption(id);
    if (opt) return opt.scheduleIcon;
  }
  return fallback;
}

export function getProfessionHabitSuggestions(
  professions: ProfessionType[],
  isAr: boolean
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of professions) {
    const opt = getProfessionOption(id);
    if (!opt) continue;
    const list = isAr ? opt.habitSuggestionsAr : opt.habitSuggestionsEn;
    for (const item of list) {
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    }
  }
  return out.slice(0, 6);
}

export function buildProfessionAiContext(professions: ProfessionType[]): string {
  const hints = professions
    .map((id) => getProfessionOption(id))
    .filter((o): o is ProfessionOption => Boolean(o))
    .map((o) => `${o.labelEn} (${o.aiToneHint})`);
  if (hints.length === 0) return '';
  return `USER ROLE/PROFESSION CONTEXT: ${hints.join('; ')}. Gently personalize tips, examples, and schedule framing to fit this role naturally.`;
}

const DREAM_KEYWORD_MAP: Array<{keywords: string[]; emojis: string[]}> = [
  {
    keywords: ['طب', 'دكتور', 'دكتورة', 'طبيب', 'طبيبة', 'جراح', 'صيدل', 'اسنان', 'أسنان', 'تمريض', 'doctor', 'med', 'medicine', 'surgeon', 'nurse', 'dentist', 'pharmacy', 'health', 'hospital'],
    emojis: ['🩺', '🧬', '💊', '🏥', '🤍', '✨'],
  },
  {
    keywords: ['برمج', 'تقني', 'هندس', 'تكنولوج', 'كمبيوتر', 'ذكاء', 'تطبيق', 'مطور', 'كود', 'software', 'tech', 'code', 'coding', 'engineer', 'ai', 'developer', 'startup', 'cyber'],
    emojis: ['💻', '🚀', '⚙️', '🤖', '🧠', '✨'],
  },
  {
    keywords: ['رسم', 'فن', 'فنان', 'تصميم', 'محتوى', 'يوتيوب', 'تيك توك', 'تصوير', 'سينما', 'موسيقى', 'ديكور', 'art', 'artist', 'design', 'creator', 'youtube', 'photo', 'music', 'film', 'paint', 'draw'],
    emojis: ['🎨', '📸', '🎬', '🖌️', '🌈', '✨'],
  },
  {
    keywords: ['سفر', 'طيار', 'سياح', 'لغة', 'صيني', 'إنجليزي', 'انجليزي', 'فرنسي', 'ألماني', 'ياباني', 'منحة', 'خارج', 'travel', 'language', 'chinese', 'english', 'japan', 'korea', 'scholarship', 'pilot', 'abroad', 'world'],
    emojis: ['✈️', '🌍', '🗺️', '📚', '🗣️', '✨'],
  },
  {
    keywords: ['بيزنس', 'بزنس', 'شرك', 'تجار', 'مال', 'فلوس', 'ثراء', 'استثمار', 'مشروع', 'تسويق', 'business', 'startup', 'money', 'finance', 'ceo', 'marketing', 'brand', 'shop', 'rich'],
    emojis: ['💼', '📈', '💰', '🚀', '🏆', '✨'],
  },
  {
    keywords: ['قرآن', 'قران', 'حفظ', 'دين', 'صلاة', 'جنة', 'عمر', 'حج', 'إسلام', 'quran', 'islam', 'hajj', 'umrah', 'peace', 'faith'],
    emojis: ['🌙', '📖', '🕌', '🤍', '🌿', '✨'],
  },
  {
    keywords: ['رياض', 'جيم', 'فتنس', 'لياق', 'صحة', 'وزن', 'جري', 'كرة', 'بطول', 'gym', 'fitness', 'workout', 'run', 'marathon', 'muscle', 'healthy', 'athlete', 'sport'],
    emojis: ['💪', '🏃', '🥗', '🏆', '🔥', '✨'],
  },
  {
    keywords: ['كتاب', 'كاتب', 'كاتبة', 'رواي', 'تأليف', 'قراء', 'أدب', 'صحف', 'write', 'writer', 'author', 'book', 'novel', 'read', 'journalist'],
    emojis: ['📚', '✍️', '🪶', '☕', '💡', '✨'],
  },
  {
    keywords: ['تعليم', 'معلم', 'مدرس', 'أستاذ', 'دكتوراه', 'ماجستير', 'باحث', 'تخرج', 'تفوق', 'أوائل', 'teacher', 'professor', 'phd', 'master', 'graduate', 'research', 'study'],
    emojis: ['🎓', '📚', '🏆', '🌟', '💡', '✨'],
  },
  {
    keywords: ['مطبخ', 'شيف', 'طبخ', 'حلويات', 'مطعم', 'قهو', 'كافيه', 'chef', 'cook', 'bake', 'bakery', 'cafe', 'coffee', 'food'],
    emojis: ['👩‍🍳', '☕', '🥐', '🍓', '🍽️', '✨'],
  },
  {
    keywords: ['محام', 'قانون', 'قاض', 'حقوق', 'law', 'lawyer', 'judge', 'justice'],
    emojis: ['⚖️', '📜', '🏛️', '💼', '✨'],
  },
  {
    keywords: ['زواج', 'أسرة', 'بيت', 'طفل', 'عائلة', 'اموم', 'family', 'home', 'peace', 'happy', 'love'],
    emojis: ['🏡', '💛', '🤍', '🌸', '🕊️', '✨'],
  },
];

/**
 * Generates a curated set of motivating emojis matching the user's written dream.
 */
export function generateDreamEmojis(dream: string): string[] {
  const normalized = dream.trim().toLowerCase();
  if (!normalized) return [];
  const collected: string[] = [];
  for (const group of DREAM_KEYWORD_MAP) {
    if (group.keywords.some((kw) => normalized.includes(kw))) {
      for (const em of group.emojis) {
        if (!collected.includes(em)) collected.push(em);
      }
    }
  }
  if (collected.length === 0) {
    return ['🌟', '🎯', '🚀', '💛', '✨'];
  }
  return collected.slice(0, 6);
}
