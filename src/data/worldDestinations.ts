export type ContinentId = 'mena_africa' | 'europe' | 'asia' | 'americas' | 'oceania';

export type StampShape = 'circle' | 'hex' | 'ticket' | 'diamond';

export interface WorldDestination {
  id: string;
  continent: ContinentId;
  countryAr: string;
  countryEn: string;
  cityAr: string;
  cityEn: string;
  flag: string;
  code: string;
  /** Map SVG coordinates on viewBox="0 0 1000 500" */
  x: number;
  y: number;
  /** Approximate distance from Cairo hub in miles */
  miles: number;
  /** Realistic study flight duration preset in minutes */
  suggestedMinutes: number;
  rewardEmoji: string;
  stampColor: string;
  stampShape: StampShape;
  souvenirAr: string;
  souvenirEn: string;
  isVip?: boolean;
  sparkCost?: number;
}

export const CONTINENT_META: Record<
  ContinentId | 'all' | 'vip',
  {labelAr: string; labelEn: string; emoji: string}
> = {
  all: {labelAr: 'الكل', labelEn: 'All', emoji: '🌍'},
  mena_africa: {labelAr: 'الشرق الأوسط وأفريقيا', labelEn: 'MENA & Africa', emoji: '🐪'},
  europe: {labelAr: 'أوروبا', labelEn: 'Europe', emoji: '🏰'},
  asia: {labelAr: 'آسيا', labelEn: 'Asia', emoji: '🏯'},
  americas: {labelAr: 'الأمريكتان', labelEn: 'Americas', emoji: '🗽'},
  oceania: {labelAr: 'أوقيانوسيا', labelEn: 'Oceania', emoji: '🦘'},
  vip: {labelAr: 'VIP ✨', labelEn: 'VIP ✨', emoji: '👑'},
};

/** Departure Hub: Cairo, Egypt (approx 30.0°N, 31.2°E mapped on 1000x500 equirectangular) */
export const DEPARTURE_HUB = {
  x: 587,
  y: 167,
  labelAr: 'القاهرة',
  labelEn: 'Cairo',
};

/** Helper: project real lat/lon onto viewBox="0 0 1000 500" */
export function projectLatLon(lat: number, lon: number): {x: number; y: number} {
  return {
    x: Math.round(((lon + 180) / 360) * 1000),
    y: Math.round(((90 - lat) / 180) * 500),
  };
}

/**
 * 44 Global Destinations across all continents (including 5 VIP spark-unlockable routes)
 */
export const WORLD_DESTINATIONS: WorldDestination[] = [
  // ── Middle East & Africa (10) ──
  {
    id: 'egypt', continent: 'mena_africa',
    countryAr: 'مصر (الأقصر)', countryEn: 'Egypt', cityAr: 'الأقصر', cityEn: 'Luxor',
    flag: '🇪🇬', code: 'EGY-LXR', ...projectLatLon(25.7, 32.6),
    miles: 320, suggestedMinutes: 15, rewardEmoji: '🏺', stampColor: '#D97706', stampShape: 'diamond',
    souvenirAr: 'بطاقة غروب النيل', souvenirEn: 'Nile Sunset Postcard',
  },
  {
    id: 'saudi', continent: 'mena_africa',
    countryAr: 'السعودية', countryEn: 'Saudi Arabia', cityAr: 'العُلا', cityEn: 'AlUla',
    flag: '🇸🇦', code: 'SAU-ULH', ...projectLatLon(26.6, 37.9),
    miles: 840, suggestedMinutes: 20, rewardEmoji: '🏜️', stampColor: '#047857', stampShape: 'hex',
    souvenirAr: 'تذكار صخور العلا', souvenirEn: 'AlUla Canyon Stamp',
  },
  {
    id: 'uae', continent: 'mena_africa',
    countryAr: 'الإمارات', countryEn: 'UAE', cityAr: 'دبي', cityEn: 'Dubai',
    flag: '🇦🇪', code: 'UAE-DXB', ...projectLatLon(25.2, 55.3),
    miles: 1500, suggestedMinutes: 25, rewardEmoji: '🌆', stampColor: '#0284C7', stampShape: 'ticket',
    souvenirAr: 'بطاقة أفق دبي', souvenirEn: 'Dubai Skyline Pass',
  },
  {
    id: 'jordan', continent: 'mena_africa',
    countryAr: 'الأردن', countryEn: 'Jordan', cityAr: 'البتراء', cityEn: 'Petra',
    flag: '🇯🇴', code: 'JOR-AMM', ...projectLatLon(30.3, 35.4),
    miles: 390, suggestedMinutes: 15, rewardEmoji: '🏛️', stampColor: '#BE123C', stampShape: 'circle',
    souvenirAr: 'تذكار المدينة الوردية', souvenirEn: 'Rose City Postcard',
  },
  {
    id: 'qatar', continent: 'mena_africa',
    countryAr: 'قطر', countryEn: 'Qatar', cityAr: 'الدوحة', cityEn: 'Doha',
    flag: '🇶🇦', code: 'QAT-DOH', ...projectLatLon(25.3, 51.5),
    miles: 1280, suggestedMinutes: 25, rewardEmoji: '🕌', stampColor: '#9D174D', stampShape: 'hex',
    souvenirAr: 'لؤلؤة الخليج', souvenirEn: 'Pearl of Doha Stamp',
  },
  {
    id: 'morocco', continent: 'mena_africa',
    countryAr: 'المغرب', countryEn: 'Morocco', cityAr: 'مراكش', cityEn: 'Marrakech',
    flag: '🇲🇦', code: 'MAR-RAK', ...projectLatLon(31.6, -8.0),
    miles: 2350, suggestedMinutes: 35, rewardEmoji: '🫖', stampColor: '#C2410C', stampShape: 'diamond',
    souvenirAr: 'تذكار الشاي بالنعناع', souvenirEn: 'Marrakech Mint Tea',
  },
  {
    id: 'tunisia', continent: 'mena_africa',
    countryAr: 'تونس', countryEn: 'Tunisia', cityAr: 'سيدي بو سعيد', cityEn: 'Sidi Bou Said',
    flag: '🇹🇳', code: 'TUN-TUN', ...projectLatLon(36.8, 10.2),
    miles: 1300, suggestedMinutes: 25, rewardEmoji: '🧿', stampColor: '#1D4ED8', stampShape: 'circle',
    souvenirAr: 'أبواب تونس الزرقاء', souvenirEn: 'Blue Door Postcard',
  },
  {
    id: 'kenya', continent: 'mena_africa',
    countryAr: 'كينيا', countryEn: 'Kenya', cityAr: 'نيروبي', cityEn: 'Nairobi',
    flag: '🇰🇪', code: 'KEN-NBO', ...projectLatLon(-1.3, 36.8),
    miles: 2210, suggestedMinutes: 35, rewardEmoji: '🦒', stampColor: '#15803D', stampShape: 'ticket',
    souvenirAr: 'بطاقة سفاري كينيا', souvenirEn: 'Savannah Safari Card',
  },
  {
    id: 'south-africa', continent: 'mena_africa',
    countryAr: 'جنوب أفريقيا', countryEn: 'South Africa', cityAr: 'كيب تاون', cityEn: 'Cape Town',
    flag: '🇿🇦', code: 'ZAF-CPT', ...projectLatLon(-33.9, 18.4),
    miles: 4510, suggestedMinutes: 55, rewardEmoji: '🐧', stampColor: '#0F766E', stampShape: 'hex',
    souvenirAr: 'قمة جبل الطاولة', souvenirEn: 'Table Mountain View',
  },
  {
    id: 'tanzania', continent: 'mena_africa',
    countryAr: 'تنزانيا', countryEn: 'Tanzania', cityAr: 'زنجبار', cityEn: 'Zanzibar',
    flag: '🇹🇿', code: 'TZA-ZNZ', ...projectLatLon(-6.2, 39.2),
    miles: 2540, suggestedMinutes: 40, rewardEmoji: '🏝️', stampColor: '#0891B2', stampShape: 'circle',
    souvenirAr: 'شاطئ التوابل الفيروزي', souvenirEn: 'Zanzibar Breeze Card',
  },

  // ── Europe (12) ──
  {
    id: 'turkey', continent: 'europe',
    countryAr: 'تركيا', countryEn: 'Turkey', cityAr: 'كبادوكيا', cityEn: 'Cappadocia',
    flag: '🇹🇷', code: 'TUR-NAV', ...projectLatLon(38.6, 34.8),
    miles: 720, suggestedMinutes: 20, rewardEmoji: '🎈', stampColor: '#DC2626', stampShape: 'circle',
    souvenirAr: 'بطاقة منطاد كبادوكيا', souvenirEn: 'Hot Air Balloon Card',
  },
  {
    id: 'greece', continent: 'europe',
    countryAr: 'اليونان', countryEn: 'Greece', cityAr: 'أثينا', cityEn: 'Athens',
    flag: '🇬🇷', code: 'GRC-ATH', ...projectLatLon(37.9, 23.7),
    miles: 690, suggestedMinutes: 20, rewardEmoji: '🫒', stampColor: '#2563EB', stampShape: 'hex',
    souvenirAr: 'غصن زيتون أثينا', souvenirEn: 'Aegean Olive Stamp',
  },
  {
    id: 'santorini', continent: 'europe',
    countryAr: 'سانتوريني (VIP)', countryEn: 'Santorini', cityAr: 'أويا', cityEn: 'Oia',
    flag: '🇬🇷', code: 'VIP-JTR', ...projectLatLon(36.4, 25.4),
    miles: 760, suggestedMinutes: 25, rewardEmoji: '🌅', stampColor: '#0EA5E9', stampShape: 'diamond',
    souvenirAr: 'غروب القباب الزرقاء', souvenirEn: 'VIP Blue Dome Sunset',
    isVip: true, sparkCost: 90,
  },
  {
    id: 'italy', continent: 'europe',
    countryAr: 'إيطاليا', countryEn: 'Italy', cityAr: 'روما', cityEn: 'Rome',
    flag: '🇮🇹', code: 'ITA-FCO', ...projectLatLon(41.9, 12.5),
    miles: 1320, suggestedMinutes: 25, rewardEmoji: '🍨', stampColor: '#16A34A', stampShape: 'ticket',
    souvenirAr: 'تذكار روما الدافئ', souvenirEn: 'Roman Gelato Postcard',
  },
  {
    id: 'switzerland', continent: 'europe',
    countryAr: 'سويسرا', countryEn: 'Switzerland', cityAr: 'إنترلاكن', cityEn: 'Interlaken',
    flag: '🇨🇭', code: 'CHE-ZRH', ...projectLatLon(46.7, 7.8),
    miles: 1710, suggestedMinutes: 30, rewardEmoji: '🏔️', stampColor: '#E11D48', stampShape: 'diamond',
    souvenirAr: 'بطاقة جبال الألب', souvenirEn: 'Alpine Peak Postcard',
  },
  {
    id: 'austria', continent: 'europe',
    countryAr: 'النمسا', countryEn: 'Austria', cityAr: 'فيينا', cityEn: 'Vienna',
    flag: '🇦🇹', code: 'AUT-VIE', ...projectLatLon(48.2, 16.4),
    miles: 1470, suggestedMinutes: 25, rewardEmoji: '🎻', stampColor: '#B91C1C', stampShape: 'hex',
    souvenirAr: 'تذكار مقهى فيينا', souvenirEn: 'Vienna Waltz Card',
  },
  {
    id: 'france', continent: 'europe',
    countryAr: 'فرنسا', countryEn: 'France', cityAr: 'باريس', cityEn: 'Paris',
    flag: '🇫🇷', code: 'FRA-CDG', ...projectLatLon(48.8, 2.3),
    miles: 1995, suggestedMinutes: 30, rewardEmoji: '🥐', stampColor: '#1E40AF', stampShape: 'circle',
    souvenirAr: 'تذكار مقهى باريس', souvenirEn: 'Paris Café Postcard',
  },
  {
    id: 'spain', continent: 'europe',
    countryAr: 'إسبانيا', countryEn: 'Spain', cityAr: 'برشلونة', cityEn: 'Barcelona',
    flag: '🇪🇸', code: 'ESP-BCN', ...projectLatLon(41.4, 2.2),
    miles: 1810, suggestedMinutes: 30, rewardEmoji: '🍊', stampColor: '#EA580C', stampShape: 'ticket',
    souvenirAr: 'فسيفساء برشلونة', souvenirEn: 'Barcelona Mosaic Card',
  },
  {
    id: 'portugal', continent: 'europe',
    countryAr: 'البرتغال', countryEn: 'Portugal', cityAr: 'لشبونة', cityEn: 'Lisbon',
    flag: '🇵🇹', code: 'PRT-LIS', ...projectLatLon(38.7, -9.1),
    miles: 2360, suggestedMinutes: 35, rewardEmoji: '🚋', stampColor: '#059669', stampShape: 'hex',
    souvenirAr: 'ترام لشبونة الأصفر', souvenirEn: 'Lisbon Tram Stamp',
  },
  {
    id: 'netherlands', continent: 'europe',
    countryAr: 'هولندا', countryEn: 'Netherlands', cityAr: 'أمستردام', cityEn: 'Amsterdam',
    flag: '🇳🇱', code: 'NLD-AMS', ...projectLatLon(52.4, 4.9),
    miles: 2040, suggestedMinutes: 35, rewardEmoji: '🌷', stampColor: '#F97316', stampShape: 'circle',
    souvenirAr: 'باقة توليب هولندا', souvenirEn: 'Canal Tulip Postcard',
  },
  {
    id: 'uk', continent: 'europe',
    countryAr: 'بريطانيا', countryEn: 'United Kingdom', cityAr: 'لندن', cityEn: 'London',
    flag: '🇬🇧', code: 'GBR-LHR', ...projectLatLon(51.5, -0.1),
    miles: 2180, suggestedMinutes: 35, rewardEmoji: '☕', stampColor: '#4338CA', stampShape: 'ticket',
    souvenirAr: 'شاي الضباب اللندني', souvenirEn: 'London Tea Stamp',
  },
  {
    id: 'norway', continent: 'europe',
    countryAr: 'النرويج', countryEn: 'Norway', cityAr: 'ترومسو', cityEn: 'Tromsø',
    flag: '🇳🇴', code: 'NOR-TOS', ...projectLatLon(69.6, 18.9),
    miles: 2810, suggestedMinutes: 45, rewardEmoji: '❄️', stampColor: '#0369A1', stampShape: 'diamond',
    souvenirAr: 'مضيق النرويج الهادئ', souvenirEn: 'Fjord Horizon Card',
  },
  {
    id: 'iceland', continent: 'europe',
    countryAr: 'آيسلندا (VIP)', countryEn: 'Iceland', cityAr: 'ريكيافيك', cityEn: 'Reykjavik',
    flag: '🇮🇸', code: 'VIP-KEF', ...projectLatLon(64.1, -21.9),
    miles: 3320, suggestedMinutes: 50, rewardEmoji: '🌌', stampColor: '#7C3AED', stampShape: 'diamond',
    souvenirAr: 'بطاقة الشفق القطبي', souvenirEn: 'VIP Northern Lights',
    isVip: true, sparkCost: 140,
  },

  // ── Asia (10) ──
  {
    id: 'india', continent: 'asia',
    countryAr: 'الهند', countryEn: 'India', cityAr: 'أغرا', cityEn: 'Agra',
    flag: '🇮🇳', code: 'IND-DEL', ...projectLatLon(27.2, 78.0),
    miles: 2740, suggestedMinutes: 40, rewardEmoji: '🪷', stampColor: '#F59E0B', stampShape: 'hex',
    souvenirAr: 'تذكار تاج محل', souvenirEn: 'Taj Mahal Morning',
  },
  {
    id: 'maldives', continent: 'asia',
    countryAr: 'المالديف (VIP)', countryEn: 'Maldives', cityAr: 'ماليه', cityEn: 'Malé',
    flag: '🇲🇻', code: 'VIP-MLE', ...projectLatLon(4.2, 73.5),
    miles: 3240, suggestedMinutes: 45, rewardEmoji: '🐚', stampColor: '#06B6D4', stampShape: 'circle',
    souvenirAr: 'كوخ فوق الماء الفيروزي', souvenirEn: 'VIP Lagoon Villa',
    isVip: true, sparkCost: 120,
  },
  {
    id: 'thailand', continent: 'asia',
    countryAr: 'تايلاند', countryEn: 'Thailand', cityAr: 'تشيانغ ماي', cityEn: 'Chiang Mai',
    flag: '🇹🇭', code: 'THA-CNX', ...projectLatLon(18.8, 99.0),
    miles: 4320, suggestedMinutes: 55, rewardEmoji: '🏮', stampColor: '#B45309', stampShape: 'ticket',
    souvenirAr: 'فانوس السماء الذهبي', souvenirEn: 'Sky Lantern Stamp',
  },
  {
    id: 'vietnam', continent: 'asia',
    countryAr: 'فيتنام', countryEn: 'Vietnam', cityAr: 'خليج هالونج', cityEn: 'Ha Long',
    flag: '🇻🇳', code: 'VNM-HAN', ...projectLatLon(20.9, 107.1),
    miles: 4720, suggestedMinutes: 60, rewardEmoji: '⛵', stampColor: '#10B981', stampShape: 'circle',
    souvenirAr: 'ضباب خليج هالونج', souvenirEn: 'Emerald Bay Sail',
  },
  {
    id: 'malaysia', continent: 'asia',
    countryAr: 'ماليزيا', countryEn: 'Malaysia', cityAr: 'كوالالمبور', cityEn: 'Kuala Lumpur',
    flag: '🇲🇾', code: 'MYS-KUL', ...projectLatLon(3.1, 101.7),
    miles: 4930, suggestedMinutes: 60, rewardEmoji: '🌴', stampColor: '#3B82F6', stampShape: 'hex',
    souvenirAr: 'برجي بتروناس', souvenirEn: 'Petronas Twilight',
  },
  {
    id: 'singapore', continent: 'asia',
    countryAr: 'سنغافورة', countryEn: 'Singapore', cityAr: 'سنغافورة', cityEn: 'Singapore',
    flag: '🇸🇬', code: 'SGP-SIN', ...projectLatLon(1.3, 103.8),
    miles: 5110, suggestedMinutes: 60, rewardEmoji: '🌿', stampColor: '#0D9488', stampShape: 'diamond',
    souvenirAr: 'حدائق الخليج المضيئة', souvenirEn: 'Supertree Garden Card',
  },
  {
    id: 'bali', continent: 'asia',
    countryAr: 'إندونيسيا (بالي)', countryEn: 'Indonesia (Bali)', cityAr: 'أوبود', cityEn: 'Ubud',
    flag: '🇮🇩', code: 'IDN-DPS', ...projectLatLon(-8.5, 115.2),
    miles: 6030, suggestedMinutes: 70, rewardEmoji: '🌺', stampColor: '#65A30D', stampShape: 'circle',
    souvenirAr: 'مدرجات أرز بالي', souvenirEn: 'Bali Rice Terrace',
  },
  {
    id: 'china', continent: 'asia',
    countryAr: 'الصين', countryEn: 'China', cityAr: 'بكين', cityEn: 'Beijing',
    flag: '🇨🇳', code: 'CHN-PEK', ...projectLatLon(39.9, 116.4),
    miles: 4690, suggestedMinutes: 60, rewardEmoji: '🐼', stampColor: '#991B1B', stampShape: 'ticket',
    souvenirAr: 'شاي الياسمين والسور', souvenirEn: 'Great Wall Postcard',
  },
  {
    id: 'south-korea', continent: 'asia',
    countryAr: 'كوريا الجنوبية', countryEn: 'South Korea', cityAr: 'سيول', cityEn: 'Seoul',
    flag: '🇰🇷', code: 'KOR-ICN', ...projectLatLon(37.6, 127.0),
    miles: 5250, suggestedMinutes: 65, rewardEmoji: '🍵', stampColor: '#DB2777', stampShape: 'hex',
    souvenirAr: 'أزهار سيول الهادئة', souvenirEn: 'Seoul Hanok Tea',
  },
  {
    id: 'japan', continent: 'asia',
    countryAr: 'اليابان', countryEn: 'Japan', cityAr: 'كيوتو', cityEn: 'Kyoto',
    flag: '🇯🇵', code: 'JPN-KIX', ...projectLatLon(35.0, 135.7),
    miles: 5930, suggestedMinutes: 75, rewardEmoji: '🌸', stampColor: '#EC4899', stampShape: 'circle',
    souvenirAr: 'بطاقة ساكورا كيوتو', souvenirEn: 'Kyoto Sakura Postcard',
  },

  // ── Americas (7) ──
  {
    id: 'usa', continent: 'americas',
    countryAr: 'أمريكا', countryEn: 'United States', cityAr: 'نيويورك', cityEn: 'New York',
    flag: '🇺🇸', code: 'USA-JFK', ...projectLatLon(40.7, -74.0),
    miles: 5600, suggestedMinutes: 65, rewardEmoji: '🗽', stampColor: '#4F46E5', stampShape: 'ticket',
    souvenirAr: 'أضواء سنترال بارك', souvenirEn: 'NYC Autumn Card',
  },
  {
    id: 'canada', continent: 'americas',
    countryAr: 'كندا', countryEn: 'Canada', cityAr: 'بانف', cityEn: 'Banff',
    flag: '🇨🇦', code: 'CAN-YYC', ...projectLatLon(51.2, -115.6),
    miles: 6320, suggestedMinutes: 75, rewardEmoji: '🍁', stampColor: '#F43F5E', stampShape: 'diamond',
    souvenirAr: 'بحيرة بانف الزمردية', souvenirEn: 'Lake Louise Card',
  },
  {
    id: 'mexico', continent: 'americas',
    countryAr: 'المكسيك', countryEn: 'Mexico', cityAr: 'أواكساكا', cityEn: 'Oaxaca',
    flag: '🇲🇽', code: 'MEX-MEX', ...projectLatLon(19.4, -99.1),
    miles: 7690, suggestedMinutes: 85, rewardEmoji: '🌵', stampColor: '#22C55E', stampShape: 'hex',
    souvenirAr: 'ألوان المكسيك الدافئة', souvenirEn: 'Oaxaca Folk Stamp',
  },
  {
    id: 'colombia', continent: 'americas',
    countryAr: 'كولومبيا', countryEn: 'Colombia', cityAr: 'قرطاجنة', cityEn: 'Cartagena',
    flag: '🇨🇴', code: 'COL-CTG', ...projectLatLon(10.4, -75.5),
    miles: 6840, suggestedMinutes: 80, rewardEmoji: '☕', stampColor: '#CA8A04', stampShape: 'circle',
    souvenirAr: 'بن جبال الأنديز', souvenirEn: 'Andean Coffee Card',
  },
  {
    id: 'peru', continent: 'americas',
    countryAr: 'بيرو', countryEn: 'Peru', cityAr: 'ماتشو بيتشو', cityEn: 'Machu Picchu',
    flag: '🇵🇪', code: 'PER-CUZ', ...projectLatLon(-13.2, -72.5),
    miles: 7590, suggestedMinutes: 85, rewardEmoji: '🦙', stampColor: '#9F1239', stampShape: 'diamond',
    souvenirAr: 'قمم الأنديز الساحرة', souvenirEn: 'Cloud Citadel Stamp',
  },
  {
    id: 'brazil', continent: 'americas',
    countryAr: 'البرازيل', countryEn: 'Brazil', cityAr: 'ريو دي جانيرو', cityEn: 'Rio',
    flag: '🇧🇷', code: 'BRA-GIG', ...projectLatLon(-22.9, -43.2),
    miles: 6140, suggestedMinutes: 70, rewardEmoji: '🦜', stampColor: '#84CC16', stampShape: 'ticket',
    souvenirAr: 'ريشة ألوان ريو', souvenirEn: 'Rio Sunset Postcard',
  },
  {
    id: 'argentina', continent: 'americas',
    countryAr: 'الأرجنتين', countryEn: 'Argentina', cityAr: 'باتاغونيا', cityEn: 'Patagonia',
    flag: '🇦🇷', code: 'ARG-EZE', ...projectLatLon(-34.6, -58.4),
    miles: 7310, suggestedMinutes: 85, rewardEmoji: '🧉', stampColor: '#6366F1', stampShape: 'hex',
    souvenirAr: 'نسيم بوينس آيرس', souvenirEn: 'Patagonia Glacier Card',
  },

  // ── Oceania & Polar (5) ──
  {
    id: 'australia', continent: 'oceania',
    countryAr: 'أستراليا', countryEn: 'Australia', cityAr: 'سيدني', cityEn: 'Sydney',
    flag: '🇦🇺', code: 'AUS-SYD', ...projectLatLon(-33.9, 151.2),
    miles: 8950, suggestedMinutes: 90, rewardEmoji: '🐨', stampColor: '#1E3A8A', stampShape: 'circle',
    souvenirAr: 'ميناء سيدني المشرق', souvenirEn: 'Sydney Opera Card',
  },
  {
    id: 'new-zealand', continent: 'oceania',
    countryAr: 'نيوزيلندا', countryEn: 'New Zealand', cityAr: 'كوينزتاون', cityEn: 'Queenstown',
    flag: '🇳🇿', code: 'NZL-ZQN', ...projectLatLon(-45.0, 168.7),
    miles: 9890, suggestedMinutes: 90, rewardEmoji: '🥝', stampColor: '#115E59', stampShape: 'diamond',
    souvenirAr: 'مراعي نيوزيلندا الخضراء', souvenirEn: 'Southern Alps Card',
  },
  {
    id: 'fiji', continent: 'oceania',
    countryAr: 'فيجي', countryEn: 'Fiji', cityAr: 'نادي', cityEn: 'Nadi',
    flag: '🇫🇯', code: 'FJI-NAN', ...projectLatLon(-17.8, 177.4),
    miles: 10200, suggestedMinutes: 90, rewardEmoji: '🌺', stampColor: '#2DD4BF', stampShape: 'ticket',
    souvenirAr: 'شاطئ فيجي الهادئ', souvenirEn: 'Pacific Coral Card',
  },
  {
    id: 'bora-bora', continent: 'oceania',
    countryAr: 'بورا بورا (VIP)', countryEn: 'Bora Bora', cityAr: 'بولينيزيا', cityEn: 'Tahiti',
    flag: '🇵🇫', code: 'VIP-BOB', ...projectLatLon(-16.5, -151.7),
    miles: 10850, suggestedMinutes: 90, rewardEmoji: '🐬', stampColor: '#14B8A6', stampShape: 'circle',
    souvenirAr: 'لؤلؤة المحيط الهادئ', souvenirEn: 'VIP Turquoise Atoll',
    isVip: true, sparkCost: 160,
  },
  {
    id: 'antarctica', continent: 'oceania',
    countryAr: 'القارة القطبية (VIP)', countryEn: 'Antarctica', cityAr: 'محطة الأبحاث', cityEn: 'Polar Base',
    flag: '🇦🇶', code: 'VIP-ANT', ...projectLatLon(-77.8, 166.7),
    miles: 9600, suggestedMinutes: 90, rewardEmoji: '🧊', stampColor: '#38BDF8', stampShape: 'hex',
    souvenirAr: 'وسام نهاية الأرض', souvenirEn: 'VIP Polar Explorer',
    isVip: true, sparkCost: 200,
  },
];

/**
 * Clean stylized world atlas continent polygons on viewBox="0 0 1000 500"
 */
export const CONTINENT_POLYGONS: Array<{id: string; continent: ContinentId | 'other'; d: string}> = [
  // Greenland
  {
    id: 'greenland', continent: 'europe',
    d: 'M340,28 L420,22 L455,48 L430,88 L372,102 L345,70 Z',
  },
  // North America
  {
    id: 'north-america', continent: 'americas',
    d: 'M48,72 L130,52 L215,58 L272,88 L295,126 L268,158 L242,175 L235,205 L212,218 L195,212 L162,190 L132,168 L98,142 L68,120 Z',
  },
  // Central America + Caribbean
  {
    id: 'central-america', continent: 'americas',
    d: 'M212,216 L246,232 L262,252 L248,256 L225,238 L205,222 Z',
  },
  {
    id: 'cuba', continent: 'americas',
    d: 'M262,198 L296,196 L300,204 L268,207 Z',
  },
  // South America
  {
    id: 'south-america', continent: 'americas',
    d: 'M256,254 L318,248 L368,284 L388,325 L356,374 L322,422 L300,456 L284,432 L278,376 L262,332 L244,292 Z',
  },
  // UK & Ireland
  {
    id: 'uk', continent: 'europe',
    d: 'M482,86 L500,82 L505,112 L486,115 Z',
  },
  // Iceland
  {
    id: 'iceland', continent: 'europe',
    d: 'M424,62 L456,58 L460,72 L428,74 Z',
  },
  // Europe + Scandinavia
  {
    id: 'europe-main', continent: 'europe',
    d: 'M476,138 L496,112 L528,96 L538,54 L568,46 L595,78 L588,118 L572,138 L545,146 L516,154 L478,154 Z',
  },
  // Africa
  {
    id: 'africa', continent: 'mena_africa',
    d: 'M462,172 L536,162 L584,166 L618,198 L636,232 L614,274 L592,326 L562,366 L538,342 L526,288 L508,246 L468,236 L448,208 Z',
  },
  // Madagascar
  {
    id: 'madagascar', continent: 'mena_africa',
    d: 'M628,288 L642,286 L638,328 L624,322 Z',
  },
  // Middle East / Arabian Peninsula
  {
    id: 'arabia', continent: 'mena_africa',
    d: 'M584,166 L628,158 L662,188 L646,216 L618,224 L596,204 Z',
  },
  // Asia Mainland
  {
    id: 'asia-main', continent: 'asia',
    d: 'M588,78 L658,52 L772,48 L882,70 L930,104 L890,148 L868,186 L822,222 L772,224 L742,212 L714,242 L688,216 L656,198 L622,162 L592,134 Z',
  },
  // Japan
  {
    id: 'japan', continent: 'asia',
    d: 'M868,128 L884,132 L890,162 L872,172 L862,152 Z',
  },
  // Indonesia / Maritime SE Asia
  {
    id: 'indonesia', continent: 'asia',
    d: 'M764,256 L826,262 L864,276 L856,288 L798,278 L758,270 Z',
  },
  // Australia
  {
    id: 'australia', continent: 'oceania',
    d: 'M822,318 L902,306 L948,334 L944,378 L898,402 L838,392 L814,360 Z',
  },
  // New Zealand
  {
    id: 'nz', continent: 'oceania',
    d: 'M958,390 L974,386 L976,418 L956,422 Z',
  },
  // Antarctica subtle ridge
  {
    id: 'antarctica', continent: 'oceania',
    d: 'M120,478 L280,468 L480,474 L680,466 L890,476 L940,496 L60,496 Z',
  },
];
