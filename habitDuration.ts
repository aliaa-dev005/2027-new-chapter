import type {CustomHabit} from '../types';

/** Estimate minutes for built-in starter habits so they participate in "10-Min Quick ⚡" filtering. */
export function estimateStarterHabitMinutes(
  key: 'water' | 'quran' | 'steps',
  target: number
): number {
  const safeTarget = Math.max(1, Number(target) || 1);
  if (key === 'water') return 1;
  if (key === 'quran') return Math.min(30, Math.max(2, Math.round(safeTarget * 2)));
  // steps ~ 100 steps per minute of brisk walking
  return Math.max(5, Math.round(safeTarget / 100));
}

/** Smartly estimate duration (in minutes) for a custom habit using explicit setting or name/unit heuristics. */
export function estimateCustomHabitMinutes(
  habit: Pick<CustomHabit, 'nameAr' | 'nameEn' | 'target' | 'unitAr' | 'unitEn' | 'estimatedMinutes'>
): number {
  if (typeof habit.estimatedMinutes === 'number' && Number.isFinite(habit.estimatedMinutes) && habit.estimatedMinutes > 0) {
    return Math.max(1, Math.min(240, Math.round(habit.estimatedMinutes)));
  }

  const target = Math.max(1, Number(habit.target) || 1);
  const text = `${habit.nameAr || ''} ${habit.nameEn || ''} ${habit.unitAr || ''} ${habit.unitEn || ''}`.toLowerCase();

  // Explicit minute units
  if (/(دقيق|دقيقة|دقائق|دقايق|\bmin\b|\bmins\b|minute)/.test(text)) {
    return Math.max(1, Math.min(180, Math.round(target)));
  }
  // Explicit hour units
  if (/(ساع|\bhr\b|\bhrs\b|hour)/.test(text)) {
    return Math.max(15, Math.round(target * 60));
  }
  // Quick hydration / supplements / pills
  if (/(ماء|مية|مياه|شرب|فيتامين|مكمل|دواء|حبة|كبسول|water|drink|supplement|vitamin|pill|med)/.test(text)) {
    return 1;
  }
  // Dhikr / gratitude / micro-journaling / affirmations
  if (/(أذكار|اذكار|ذكر|استغفار|تسبيح|دعاء|امتنان|شكر|تدوين|يوميات|تأكيد|dhikr|gratitude|journal|affirmation)/.test(text)) {
    return Math.min(10, Math.max(2, target > 10 ? 5 : 3));
  }
  // Prayer
  if (/(صلاة|صلاه|فرض|ركع|وتر|ضحى|فجر|prayer|salah)/.test(text)) {
    return 5;
  }
  // Quran / pages
  if (/(قرآن|قران|ورد|صفحة|صفحه|آية|ايه|quran|page)/.test(text)) {
    return Math.min(30, Math.max(2, Math.round(target * 2)));
  }
  // Reading / books
  if (/(قراءة|قراءه|كتاب|رواية|مقال|read|book|article)/.test(text)) {
    return Math.min(45, Math.max(5, Math.round(target * 2)));
  }
  // Stretch / breathing / meditation / short walk
  if (/(إطالة|اطاله|تمدد|تنفس|تأمل|يوجا|استرخاء|stretch|breath|meditat|yoga|posture)/.test(text)) {
    return Math.min(15, Math.max(3, target <= 10 ? target : 10));
  }
  if (/(مشي|تمشية|walk)/.test(text)) {
    return Math.min(45, Math.max(5, target <= 10 ? 10 : Math.round(target / 100) || 10));
  }
  // Skincare / tidy / quick chores
  if (/(بشرة|بشره|غسول|ترتيب|سرير|تنظيف|أسنان|اسنان|skincare|tidy|clean|brush|floss|bed)/.test(text)) {
    return 3;
  }
  // Workouts / study / deep focus
  if (/(تمرين|رياضة|رياضه|جيم|جري|مذاكرة|مذاكره|دراسة|كورس|برمجة|workout|exercise|gym|run|study|code|practice)/.test(text)) {
    return target <= 3 ? 20 : target <= 10 ? 15 : Math.min(90, target);
  }

  // Fallback by target magnitude
  if (target <= 3) return 5;
  if (target <= 10) return 8;
  return 15;
}

export function isQuick10Min(minutes: number): boolean {
  return Number.isFinite(minutes) && minutes > 0 && minutes <= 10;
}
