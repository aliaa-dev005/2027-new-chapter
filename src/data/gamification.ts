import type {AppState} from '../types';
import {addDaysISO, diffDaysISO, getTodayISO} from '../store/useAppStore';

export type BadgeTier = 0 | 1 | 2 | 3 | 4; // 0 locked, 1 bronze, 2 silver, 3 gold, 4 diamond

export const TIER_META: Record<
  BadgeTier,
  {
    labelAr: string;
    labelEn: string;
    emoji: string;
    color: string;
    bg: string;
    sparkBonus: number;
  }
> = {
  0: {labelAr: 'مقفل', labelEn: 'Locked', emoji: '🔒', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)', sparkBonus: 0},
  1: {labelAr: 'برونزي', labelEn: 'Bronze', emoji: '🥉', color: '#B45309', bg: 'rgba(217,119,6,0.18)', sparkBonus: 30},
  2: {labelAr: 'فضي', labelEn: 'Silver', emoji: '🥈', color: '#64748B', bg: 'rgba(148,163,184,0.28)', sparkBonus: 60},
  3: {labelAr: 'ذهبي', labelEn: 'Gold', emoji: '🥇', color: '#CA8A04', bg: 'rgba(234,179,8,0.22)', sparkBonus: 100},
  4: {labelAr: 'ماسي', labelEn: 'Diamond', emoji: '💎', color: '#06B6D4', bg: 'rgba(6,182,212,0.20)', sparkBonus: 160},
};

export interface BadgeDefinition {
  id: string;
  emoji: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  thresholds: [number, number, number, number];
  getValue: (state: AppState) => number;
  unitAr: string;
  unitEn: string;
}

export interface ComputedBadge extends BadgeDefinition {
  value: number;
  tier: BadgeTier;
  nextThreshold: number | null;
  prevThreshold: number;
  pctToNext: number;
}

export interface SecretBadgeDef {
  id: string;
  emoji: string;
  nameAr: string;
  nameEn: string;
  hintAr: string;
  hintEn: string;
  unlockedDescAr: string;
  unlockedDescEn: string;
  check: (state: AppState) => boolean;
}

export type ShopItemCategory = 'sticker' | 'frame' | 'vip_dest';

export interface ShopItem {
  id: string;
  category: ShopItemCategory;
  emoji: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  destId?: string;
  frameId?: string;
  stickers?: string[];
  gradient?: string;
}

export const STRENGTH_FRAMES: Array<{
  id: string;
  nameAr: string;
  nameEn: string;
  emoji: string;
  borderBg: string;
  shadow: string;
  accentTextDark: string;
  accentTextLight: string;
  shopId?: string;
}> = [
  {
    id: 'gold',
    nameAr: 'ذهبي كلاسيكي',
    nameEn: 'Classic Gold',
    emoji: '🏆',
    borderBg: 'linear-gradient(135deg, #F6DC7B 0%, #C79A2B 50%, #F0D06B 100%)',
    shadow: '0 10px 26px rgba(184, 134, 11, 0.22)',
    accentTextDark: '#F6DC7B',
    accentTextLight: '#7A5400',
  },
  {
    id: 'emerald',
    nameAr: 'إطار الزمرد النباتي',
    nameEn: 'Emerald Botanical',
    emoji: '🌿',
    borderBg: 'linear-gradient(135deg, #6EE7B7 0%, #059669 45%, #34D399 100%)',
    shadow: '0 10px 26px rgba(5, 150, 105, 0.24)',
    accentTextDark: '#6EE7B7',
    accentTextLight: '#065F46',
    shopId: 'frame-emerald',
  },
  {
    id: 'rose',
    nameAr: 'كوارتز وردي هولوغرافي',
    nameEn: 'Rose Quartz Glow',
    emoji: '🌸',
    borderBg: 'linear-gradient(135deg, #FBCFE8 0%, #EC4899 50%, #A855F7 100%)',
    shadow: '0 10px 26px rgba(236, 72, 153, 0.24)',
    accentTextDark: '#F9A8D4',
    accentTextLight: '#9D174D',
    shopId: 'frame-rose',
  },
  {
    id: 'cosmic',
    nameAr: 'الياقوت الكوني',
    nameEn: 'Cosmic Sapphire',
    emoji: '🌌',
    borderBg: 'linear-gradient(135deg, #93C5FD 0%, #4F46E5 50%, #06B6D4 100%)',
    shadow: '0 10px 26px rgba(79, 70, 229, 0.26)',
    accentTextDark: '#93C5FD',
    accentTextLight: '#3730A3',
    shopId: 'frame-cosmic',
  },
  {
    id: 'diamond',
    nameAr: 'الماسي الملكي',
    nameEn: 'Royal Diamond',
    emoji: '💎',
    borderBg: 'linear-gradient(135deg, #E0F2FE 0%, #38BDF8 35%, #C084FC 70%, #FDE68A 100%)',
    shadow: '0 12px 30px rgba(56, 189, 248, 0.30)',
    accentTextDark: '#BAE6FD',
    accentTextLight: '#0369A1',
    shopId: 'frame-diamond',
  },
];

export const REWARD_SHOP_ITEMS: ShopItem[] = [
  // Journal Stickers
  {
    id: 'sticker-botanical',
    category: 'sticker',
    emoji: '🌿',
    nameAr: 'ملصقات الطبيعة الدافئة',
    nameEn: 'Cozy Botanical Stickers',
    descAr: 'أوراق وزهور تضيف دفء ليومياتك.',
    descEn: 'Leaves and blossoms for your journal notes.',
    cost: 40,
    stickers: ['🌿', '🌷', '🍃', '🌻', '🪴'],
  },
  {
    id: 'sticker-cosmic',
    category: 'sticker',
    emoji: '🪐',
    nameAr: 'ملصقات الفضاء والحلم',
    nameEn: 'Cosmic Dreamer Pack',
    descAr: 'نجوم وكواكب وشهب لليالي التأمل.',
    descEn: 'Stars, moons & planets for quiet reflections.',
    cost: 55,
    stickers: ['🪐', '🌙', '✨', '☄️', '🌟'],
  },
  {
    id: 'sticker-travel',
    category: 'sticker',
    emoji: '🧳',
    nameAr: 'ملصقات الرحالة الكلاسيكية',
    nameEn: 'Vintage Travel Pack',
    descAr: 'تذاكر وخرائط وذكريات من حول العالم.',
    descEn: 'Stamps, compasses & wanderlust charms.',
    cost: 70,
    stickers: ['🧳', '🗺️', '✈️', '📮', '🧭'],
  },
  // Strength Museum Borders
  {
    id: 'frame-emerald',
    category: 'frame',
    emoji: '🌿',
    nameAr: 'إطار الزمرد النباتي',
    nameEn: 'Emerald Botanical Frame',
    descAr: 'إطار أخضر شيك لبطاقات متحف قواك.',
    descEn: 'Lush emerald border for Strength Museum cards.',
    cost: 65,
    frameId: 'emerald',
    gradient: 'linear-gradient(135deg, #6EE7B7, #059669)',
  },
  {
    id: 'frame-rose',
    category: 'frame',
    emoji: '🌸',
    nameAr: 'إطار الكوارتز الوردي',
    nameEn: 'Rose Quartz Frame',
    descAr: 'تدرج وردي وبنفسجي يبرز لحظاتك الفخورة.',
    descEn: 'Shimmering rose-violet frame for proud moments.',
    cost: 80,
    frameId: 'rose',
    gradient: 'linear-gradient(135deg, #FBCFE8, #EC4899, #A855F7)',
  },
  {
    id: 'frame-cosmic',
    category: 'frame',
    emoji: '🌌',
    nameAr: 'إطار الياقوت الكوني',
    nameEn: 'Cosmic Sapphire Frame',
    descAr: 'إطار سماوي عميق بإضاءة هادئة.',
    descEn: 'Deep starry sapphire frame with soft glow.',
    cost: 110,
    frameId: 'cosmic',
    gradient: 'linear-gradient(135deg, #93C5FD, #4F46E5, #06B6D4)',
  },
  {
    id: 'frame-diamond',
    category: 'frame',
    emoji: '💎',
    nameAr: 'الإطار الماسي الملكي',
    nameEn: 'Royal Diamond Frame',
    descAr: 'أفخم إطار مضيء لقواك الاستثنائية.',
    descEn: 'Iridescent diamond border for top strengths.',
    cost: 180,
    frameId: 'diamond',
    gradient: 'linear-gradient(135deg, #E0F2FE, #38BDF8, #C084FC, #FDE68A)',
  },
  // VIP Country Destinations
  {
    id: 'vip-santorini',
    category: 'vip_dest',
    emoji: '🇬🇷',
    nameAr: 'وجهة سانتوريني VIP',
    nameEn: 'VIP Santorini Route',
    descAr: 'رحلة بحر إيجه وختم القباب الزرقاء.',
    descEn: 'Unlock the Aegean Blue Dome sunset stamp.',
    cost: 90,
    destId: 'santorini',
  },
  {
    id: 'vip-maldives',
    category: 'vip_dest',
    emoji: '🇲🇻',
    nameAr: 'وجهة المالديف VIP',
    nameEn: 'VIP Maldives Route',
    descAr: 'استرخاء فوق المياه الفيروزية أثناء المذاكرة.',
    descEn: 'Study above turquoise waters with a VIP stamp.',
    cost: 120,
    destId: 'maldives',
  },
  {
    id: 'vip-iceland',
    category: 'vip_dest',
    emoji: '🇮🇸',
    nameAr: 'وجهة آيسلندا VIP',
    nameEn: 'VIP Iceland Aurora',
    descAr: 'رحلة تحت أضواء الشفق القطبي الساحر.',
    descEn: 'Fly beneath the glowing Northern Lights.',
    cost: 140,
    destId: 'iceland',
  },
  {
    id: 'vip-bora-bora',
    category: 'vip_dest',
    emoji: '🇵🇫',
    nameAr: 'وجهة بورا بورا VIP',
    nameEn: 'VIP Bora Bora Atoll',
    descAr: 'رحلة طويلة لأجمل جزر المحيط الهادئ.',
    descEn: 'Long-haul focus flight to the South Pacific.',
    cost: 160,
    destId: 'bora-bora',
  },
  {
    id: 'vip-antarctica',
    category: 'vip_dest',
    emoji: '🇦🇶',
    nameAr: 'القارة القطبية VIP',
    nameEn: 'VIP Antarctica Base',
    descAr: 'أندر ختم في جواز السفر لمحبي التحدي.',
    descEn: 'The rarest polar explorer passport stamp.',
    cost: 200,
    destId: 'antarctica',
  },
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'knowledge-traveler',
    emoji: '✈️',
    nameAr: 'رحّالة المعرفة',
    nameEn: 'Knowledge Traveler',
    descAr: 'إكمال رحلات وجلسات ركن المذاكرة البصري',
    descEn: 'Complete focus sessions in the Visual Study Corner',
    thresholds: [2, 5, 12, 25],
    unitAr: 'رحلة',
    unitEn: 'flights',
    getValue: (s) => s.passportStamps.length,
  },
  {
    id: 'self-friend',
    emoji: '🫂',
    nameAr: 'صديق النفس',
    nameEn: 'Kind to Yourself',
    descAr: 'استخدام وضع الطاقة المنخفضة أو التجميد أو الإجازة بوعي',
    descEn: 'Mindfully use Low-Energy Mode, Freeze or Rest days',
    thresholds: [1, 4, 10, 20],
    unitAr: 'يوم',
    unitEn: 'days',
    getValue: (s) =>
      new Set([...s.lowEnergyDates, ...s.frozenDates, ...s.freezeExcuses.map((e) => e.date)]).size +
      (s.vacationPeriods?.length || 0),
  },
  {
    id: 'bold-explorer',
    emoji: '🎲',
    nameAr: 'المستكشف الجريء',
    nameEn: 'Bold Explorer',
    descAr: 'إنجاز تحديات «جرّب حاجة جديدة» وبرطمان التحديات',
    descEn: 'Complete mini-challenges & Challenge Jar draws',
    thresholds: [1, 3, 8, 16],
    unitAr: 'تحدي',
    unitEn: 'challenges',
    getValue: (s) => s.completedExperiences.length,
  },
  {
    id: 'strength-hunter',
    emoji: '🏛️',
    nameAr: 'صائد القوى',
    nameEn: 'Strength Hunter',
    descAr: 'توثيق بطاقات قوة حقيقية بأدلتها في متحف قواي',
    descEn: 'Frame real-life evidence cards in Strengths Museum',
    thresholds: [2, 5, 12, 25],
    unitAr: 'لوحة',
    unitEn: 'cards',
    getValue: (s) => s.strengthCards.length,
  },
  {
    id: 'focus-captain',
    emoji: '🧭',
    nameAr: 'كابتن الأميال',
    nameEn: 'Miles Captain',
    descAr: 'قطع أميال تركيز عبر العالم في جولاتك الدراسية',
    descEn: 'Accumulate Focus Miles flying across continents',
    thresholds: [2000, 8000, 20000, 50000],
    unitAr: 'ميل',
    unitEn: 'miles',
    getValue: (s) => getTotalFocusMiles(s),
  },
  {
    id: 'garden-keeper',
    emoji: '🌷',
    nameAr: 'حارس الحديقة',
    nameEn: 'Garden Keeper',
    descAr: 'أيامك النشطة وثمار العادات التي أزهرت حديقتك',
    descEn: 'Active days & Habit Fruits blooming your garden',
    thresholds: [5, 15, 35, 70],
    unitAr: 'نقطة',
    unitEn: 'blooms',
    getValue: (s) => getUniqueActiveDays(s) + s.habitFruits.length * 2,
  },
];

function hasSevenDayWaterStreak(state: AppState): boolean {
  const dates = Object.keys(state.dailyHabits)
    .filter((d) => (state.dailyHabits[d]?.water ?? 0) >= 8)
    .sort();
  if (dates.length < 7) return false;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    if (addDaysISO(dates[i - 1], 1) === dates[i]) {
      run += 1;
      if (run >= 7) return true;
    } else {
      run = 1;
    }
  }
  return false;
}

export const SECRET_BADGES: SecretBadgeDef[] = [
  {
    id: 'night-owl',
    emoji: '🦉',
    nameAr: 'بومة الليل',
    nameEn: 'Night Owl',
    hintAr: 'سِر ليلي... للقلوب التي تكتب بعد منتصف الليل',
    hintEn: 'A midnight secret for quiet late-night writers',
    unlockedDescAr: 'سجّلت تدوينة بعد منتصف الليل! هدوءك إلهام ✨',
    unlockedDescEn: 'You journaled past midnight — serene focus!',
    check: (s) =>
      s.journalEntries.some((e) => {
        const dt = new Date(e.createdAt);
        const h = dt.getHours();
        return h >= 0 && h < 5;
      }),
  },
  {
    id: 'hydration-hero',
    emoji: '💧',
    nameAr: 'بطل الارتواء',
    nameEn: 'Hydration Hero',
    hintAr: 'سر ينتظر أسبوعاً كاملاً من الانتعاش المتواصل',
    hintEn: 'Hidden until 7 straight refreshing days',
    unlockedDescAr: 'أكملت هدف المياه (8 أكواب) لمدة 7 أيام متتالية!',
    unlockedDescEn: 'Hit your water goal for 7 consecutive days!',
    check: (s) => hasSevenDayWaterStreak(s),
  },
  {
    id: 'early-bird',
    emoji: '🌅',
    nameAr: 'طائر الفجر',
    nameEn: 'Early Bird',
    hintAr: 'سر يظهر لمن يستقبل الشروق بكلمة أو خطوة',
    hintEn: 'Reveals itself to dawn journal writers',
    unlockedDescAr: 'بدأت يومك مبكراً وكتبت بين 5 و 8 صباحاً!',
    unlockedDescEn: 'Greeted the sunrise with a morning note!',
    check: (s) =>
      s.journalEntries.some((e) => {
        const dt = new Date(e.createdAt);
        const h = dt.getHours();
        return h >= 5 && h < 8;
      }),
  },
  {
    id: 'time-traveler',
    emoji: '⏳',
    nameAr: 'مسافر عبر الزمن',
    nameEn: 'Time Traveler',
    hintAr: 'سر مخبأ داخل رسالة موجهة للمستقبل البعيد',
    hintEn: 'Sealed inside a message to your distant future',
    unlockedDescAr: 'أغلقت كبسولة زمنية تفتح بعد 90 يوماً أو أكثر!',
    unlockedDescEn: 'Sealed a Time Capsule unlocking 90+ days ahead!',
    check: (s) =>
      s.timeCapsules.some((cap) => {
        const createdISO = (cap.createdAt || '').slice(0, 10) || getTodayISO();
        return diffDaysISO(createdISO, cap.unlockDate) >= 90;
      }),
  },
];

export function getUniqueActiveDays(state: AppState): number {
  const set = new Set<string>();
  Object.keys(state.dailyHabits || {}).forEach((d) => {
    const h = state.dailyHabits[d];
    if (h && (h.water > 0 || h.quranPages > 0 || h.steps > 0 || h.supplements.length > 0 || Object.values(h.custom).some((v) => v > 0))) {
      set.add(d);
    }
  });
  Object.keys(state.moodByDate || {}).forEach((d) => set.add(d));
  (state.journalEntries || []).forEach((e) => set.add(e.date));
  (state.studyLogs || []).forEach((e) => set.add(e.date));
  (state.passportStamps || []).forEach((e) => set.add(e.date));
  return set.size;
}

export function getTotalFocusMiles(state: AppState): number {
  const stampMiles = (state.passportStamps || []).reduce((sum, st) => sum + (st.miles || 0), 0);
  return Math.max(state.totalFocusMiles || 0, stampMiles);
}

export function getVisitedCountryIds(state: AppState): Set<string> {
  const set = new Set<string>(state.visitedCountries || []);
  (state.passportStamps || []).forEach((st) => {
    if (st.destId) set.add(st.destId);
    else if (st.countryEn) {
      const normalized = st.countryEn.toLowerCase();
      if (normalized.includes('japan')) set.add('japan');
      if (normalized.includes('france')) set.add('france');
      if (normalized.includes('egypt')) set.add('egypt');
      if (normalized.includes('italy')) set.add('italy');
      if (normalized.includes('brazil')) set.add('brazil');
    }
  });
  return set;
}

export function computeBadges(state: AppState): ComputedBadge[] {
  return BADGE_DEFINITIONS.map((def) => {
    const value = def.getValue(state);
    let tier: BadgeTier = 0;
    if (value >= def.thresholds[3]) tier = 4;
    else if (value >= def.thresholds[2]) tier = 3;
    else if (value >= def.thresholds[1]) tier = 2;
    else if (value >= def.thresholds[0]) tier = 1;

    const prevThreshold = tier === 0 ? 0 : def.thresholds[tier - 1];
    const nextThreshold = tier === 4 ? null : def.thresholds[tier];
    const pctToNext =
      nextThreshold === null
        ? 100
        : Math.min(100, Math.max(0, Math.round(((value - prevThreshold) / (nextThreshold - prevThreshold)) * 100)));

    return {...def, value, tier, prevThreshold, nextThreshold, pctToNext};
  });
}

export function computeUnlockedSecrets(state: AppState): SecretBadgeDef[] {
  return SECRET_BADGES.filter((b) => {
    if ((state.unlockedSecrets || []).includes(b.id)) return true;
    try {
      return b.check(state);
    } catch {
      return false;
    }
  });
}

export interface ProgressionInfo {
  activeDays: number;
  chapterDays: number;
  smartInsightsUnlocked: boolean;
  smartInsightsRemainingDays: number;
  month2Week1Unlocked: boolean;
  month2Week2Unlocked: boolean;
  month2Week3Unlocked: boolean;
  month3Unlocked: boolean;
  month6Unlocked: boolean;
}

export function computeProgression(state: AppState): ProgressionInfo {
  const activeDays = getUniqueActiveDays(state);
  const start = state.chapterStartDate || getTodayISO();
  const chapterDays = Math.max(1, diffDaysISO(start, getTodayISO()) + 1);
  const seen = state.seenUnlocks || [];
  const alreadyHasInsights = Boolean(state.smartInsights);
  const seenInsightsUnlock = seen.includes('smart-insights-radar');
  const smartInsightsUnlocked = activeDays >= 14 || chapterDays >= 30 || alreadyHasInsights || seenInsightsUnlock;
  const month2Week1Unlocked = chapterDays >= 31 || activeDays >= 30 || seen.includes('unlock-wellbeing-battery');
  const month2Week2Unlocked = chapterDays >= 38 || activeDays >= 37 || seen.includes('unlock-strengths-museum');
  const month2Week3Unlocked = chapterDays >= 45 || activeDays >= 44 || seen.includes('unlock-personal-compass');
  const month3Unlocked = activeDays >= 30 || chapterDays >= 60 || seen.includes('month-3-seasonal');
  const month6Unlocked = activeDays >= 60 || chapterDays >= 150 || seen.includes('month-6-midchapter');
  return {
    activeDays,
    chapterDays,
    smartInsightsUnlocked,
    smartInsightsRemainingDays: Math.max(0, 14 - activeDays),
    month2Week1Unlocked,
    month2Week2Unlocked,
    month2Week3Unlocked,
    month3Unlocked,
    month6Unlocked,
  };
}

/** Returns starter cozy stickers plus every sticker pack unlocked in the Reward Shop (and Month 3 bonus). */
export function getAllUnlockedStickers(state: AppState): string[] {
  const base = ['✨', '💛', '🌸', '☀️', '🍀'];
  const unlocked = new Set<string>(base);
  REWARD_SHOP_ITEMS.forEach((item) => {
    if (item.category === 'sticker' && item.stickers && state.unlockedShopIds.includes(item.id)) {
      item.stickers.forEach((st) => unlocked.add(st));
    }
  });
  const prog = computeProgression(state);
  if (prog.month3Unlocked) {
    ['🦋', '🌈', '🎀'].forEach((st) => unlocked.add(st));
  }
  return Array.from(unlocked);
}
