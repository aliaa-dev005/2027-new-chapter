import type {MoodKey, ThemeId, ThemeWorld} from './types';
import wallSplashBlue1 from './assets/images/wall_splash_blue_1797969569104.jpg';
import wallSplashBlue2 from './assets/images/wall_splash_blue_2_1797970429273.jpg';
import wallHotPink1 from './assets/images/wall_hot_pink_1797969569430.jpg';
import wallHotPink2 from './assets/images/wall_hot_pink_2_1797970427356.jpg';
import wallEmerald1 from './assets/images/wall_emerald_garden_1797969571468.jpg';
import wallEmerald2 from './assets/images/wall_emerald_garden_2_1797970427903.jpg';
import wallCosmic1 from './assets/images/wall_cosmic_space_1797969571841.jpg';
import wallCosmic2 from './assets/images/wall_cosmic_space_2_1797970429083.jpg';
import wallSunny1 from './assets/images/wall_sunny_yellow_1797969571145.jpg';
import wallSunny2 from './assets/images/wall_sunny_yellow_2_1797970429099.jpg';
import wallSunset1 from './assets/images/wall_sunset_orange_1797969570422.jpg';
import wallSunset2 from './assets/images/wall_sunset_orange_2_1797970428294.jpg';
import wallBlackGold1 from './assets/images/wall_black_gold_marble_1798218904841.jpg';
import wallBlackGold2 from './assets/images/wall_black_gold_bokeh_1798218903976.jpg';
import wallWhiteNavy1 from './assets/images/white_navy_ocean_clouds_1798221330819.jpg';
import wallWhiteNavy2 from './assets/images/white_navy_snow_peaks_1798221331132.jpg';
import wallWarmMocha1 from './assets/images/wall_warm_mocha_coffee_1798220486809.jpg';
import wallWarmMocha2 from './assets/images/wall_warm_mocha_autumn_1798220488853.jpg';
import wallBoldBlue from './assets/images/wall_bold_blue_1798273039636.jpg';
import wallBoldRed from './assets/images/wall_bold_red_1798273040467.jpg';
import wallRichBurgundy from './assets/images/wall_rich_burgundy_1798273040700.jpg';
import wallEarthyOlive from './assets/images/wall_earthy_olive_1798273042121.jpg';

export const MOOD_META: Record<MoodKey, {emoji: string; labelAr: string; labelEn: string}> = {
  joyful: {emoji: '😄', labelAr: 'سعادة', labelEn: 'Joyful'},
  proud: {emoji: '🌟', labelAr: 'فخر', labelEn: 'Proud'},
  focused: {emoji: '🎯', labelAr: 'تركيز', labelEn: 'Focused'},
  calm: {emoji: '😌', labelAr: 'روقان', labelEn: 'Calm'},
  tired: {emoji: '😴', labelAr: 'تعب', labelEn: 'Tired'},
  stressed: {emoji: '😵', labelAr: 'ضغط', labelEn: 'Stressed'},
  sad: {emoji: '🌧️', labelAr: 'هدوء حزين', labelEn: 'Low'},
};

export const THEME_WORLDS: Record<ThemeId, ThemeWorld> = {
  'splash-blue': {
    id: 'splash-blue',
    nameAr: 'أكوا سبلاش',
    nameEn: 'Aqua Splash',
    category: 'vibrant',
    primary: '#00C9B7',
    secondary: '#009688',
    onPrimary: '#FFFFFF',
    primaryRgb: '0, 201, 183',
    canvas: '#E6FBF8',
    ink: '#072B27',
    muted: '#295751',
    glass: 'rgba(255, 255, 255, 0.65)',
    glassStrong: 'rgba(255, 255, 255, 0.78)',
    border: 'rgba(0, 201, 183, 0.35)',
    hairline: 'rgba(7, 43, 39, 0.10)',
    soft: 'rgba(255, 255, 255, 0.48)',
    isDark: false,
    emojis: ['🌊', '🐬', '🐚', '☀️', '🧊'],
    moodPalette: {
      joyful: '#00C9B7',
      proud: '#009688',
      focused: '#00695C',
      calm: '#26D7C7',
      tired: '#80E4DC',
      stressed: '#FF6B35',
      sad: '#547F7A',
    },
    wallpapers: [
      {
        id: 'splash-ocean-photo',
        labelAr: 'أمواج الشاطئ',
        labelEn: 'Ocean Shoreline',
        type: 'image',
        imageUrl: wallSplashBlue1,
        backgroundCss:
          'radial-gradient(circle at 15% 15%, #00C9B7 0%, transparent 48%), radial-gradient(circle at 85% 22%, #009688aa 0%, transparent 46%), radial-gradient(circle at 65% 85%, #26D7C7 0%, transparent 52%), linear-gradient(160deg, #99F6E4 0%, #2DD4BF 55%, #CCFBF1 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(0,201,183,0.10) 0%, rgba(0,150,136,0.12) 100%)',
      },
      {
        id: 'splash-sunbeams-photo',
        labelAr: 'أشعة تحت الماء',
        labelEn: 'Water Sunbeams',
        type: 'image',
        imageUrl: wallSplashBlue2,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #38BDF8 0%, transparent 48%), radial-gradient(circle at 82% 78%, #009688bb 0%, transparent 52%), linear-gradient(160deg, #0EA5E9 0%, #00C9B7 60%, #99F6E4 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(0,201,183,0.08) 0%, rgba(0,150,136,0.12) 100%)',
      },
      {
        id: 'splash-sea-glass',
        labelAr: 'زجاج البحر',
        labelEn: 'Sea Glass',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 15% 15%, #00C9B7 0%, transparent 48%), radial-gradient(circle at 85% 22%, #00968888 0%, transparent 46%), radial-gradient(circle at 65% 85%, #26D7C7 0%, transparent 52%), linear-gradient(160deg, #B2F5EA 0%, #68E1D4 55%, #CCFBF1 100%)',
        overlayCss: 'rgba(0,150,136,0.10)',
      },
    ],
  },
  'hot-pink': {
    id: 'hot-pink',
    nameAr: 'فوشيا',
    nameEn: 'Fuchsia',
    category: 'vibrant',
    primary: '#E0118C',
    secondary: '#D90479',
    onPrimary: '#FFFFFF',
    primaryRgb: '224, 17, 140',
    canvas: '#FDEAF6',
    ink: '#2D041E',
    muted: '#6E2450',
    glass: 'rgba(255, 255, 255, 0.65)',
    glassStrong: 'rgba(255, 255, 255, 0.78)',
    border: 'rgba(224, 17, 140, 0.34)',
    hairline: 'rgba(45, 4, 30, 0.10)',
    soft: 'rgba(255, 255, 255, 0.48)',
    isDark: false,
    emojis: ['💖', '🎀', '✨', '🦩', '🪩'],
    moodPalette: {
      joyful: '#E0118C',
      proud: '#D90479',
      focused: '#A30861',
      calm: '#F056B0',
      tired: '#F6A5D4',
      stressed: '#FF6B35',
      sad: '#9E6184',
    },
    wallpapers: [
      {
        id: 'pink-clouds-photo',
        labelAr: 'غيوم وردية',
        labelEn: 'Cotton Clouds',
        type: 'image',
        imageUrl: wallHotPink1,
        backgroundCss:
          'radial-gradient(circle at 14% 20%, #E0118C99 0%, transparent 48%), radial-gradient(circle at 86% 76%, #D9047988 0%, transparent 50%), radial-gradient(circle at 75% 15%, #F5B8DC 0%, transparent 42%), linear-gradient(155deg, #FBD5EC 0%, #EC72B8 60%, #FDEAF6 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(224,17,140,0.08) 0%, rgba(217,4,121,0.12) 100%)',
      },
      {
        id: 'pink-sakura-photo',
        labelAr: 'أزهار الكرز',
        labelEn: 'Pink Sakura',
        type: 'image',
        imageUrl: wallHotPink2,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #EC4899 0%, transparent 48%), radial-gradient(circle at 82% 82%, #E0118C88 0%, transparent 52%), linear-gradient(155deg, #FCE7F3 0%, #F472B6 55%, #FBCFE8 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(224,17,140,0.08) 0%, rgba(217,4,121,0.10) 100%)',
      },
      {
        id: 'pink-peony-silk',
        labelAr: 'حرير الفوشيا',
        labelEn: 'Fuchsia Silk',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 14% 20%, #E0118C88 0%, transparent 48%), radial-gradient(circle at 86% 76%, #D9047966 0%, transparent 50%), radial-gradient(circle at 75% 15%, #F5B8DC 0%, transparent 42%), linear-gradient(155deg, #FBD5EC 0%, #ED80BE 60%, #FDEAF6 100%)',
        overlayCss: 'rgba(224,17,140,0.10)',
      },
    ],
  },
  'emerald-garden': {
    id: 'emerald-garden',
    nameAr: 'زمردي',
    nameEn: 'Emerald Garden',
    category: 'vibrant',
    primary: '#006B3C',
    secondary: '#047857',
    onPrimary: '#FFFFFF',
    primaryRgb: '0, 107, 60',
    canvas: '#E6F4ED',
    ink: '#042617',
    muted: '#1F523B',
    glass: 'rgba(255, 255, 255, 0.68)',
    glassStrong: 'rgba(255, 255, 255, 0.82)',
    border: 'rgba(0, 107, 60, 0.36)',
    hairline: 'rgba(4, 38, 23, 0.11)',
    soft: 'rgba(0, 107, 60, 0.08)',
    isDark: false,
    emojis: ['🌿', '💎', '🦋', '🪴', '🌲'],
    moodPalette: {
      joyful: '#059669',
      proud: '#006B3C',
      focused: '#064E3B',
      calm: '#10B981',
      tired: '#6EE7B7',
      stressed: '#EA580C',
      sad: '#4E7363',
    },
    wallpapers: [
      {
        id: 'emerald-leaves-photo',
        labelAr: 'أوراق ندية',
        labelEn: 'Botanical Dew',
        type: 'image',
        imageUrl: wallEmerald1,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #006B3Caa 0%, transparent 48%), radial-gradient(circle at 82% 82%, #04785799 0%, transparent 52%), radial-gradient(circle at 80% 15%, #D1FAE588 0%, transparent 40%), linear-gradient(155deg, #6EE7B7 0%, #047857 65%, #A7F3D0 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(0,107,60,0.12) 0%, rgba(4,78,59,0.14) 100%)',
      },
      {
        id: 'emerald-forest-photo',
        labelAr: 'غابة الزمرد',
        labelEn: 'Emerald Forest',
        type: 'image',
        imageUrl: wallEmerald2,
        backgroundCss:
          'radial-gradient(circle at 20% 18%, #047857 0%, transparent 48%), radial-gradient(circle at 80% 78%, #006B3Cbb 0%, transparent 52%), linear-gradient(155deg, #34D399 0%, #006B3C 65%, #A7F3D0 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(0,107,60,0.12) 0%, rgba(4,78,59,0.16) 100%)',
      },
      {
        id: 'emerald-matcha-morning',
        labelAr: 'مخمل زمردي',
        labelEn: 'Deep Emerald',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #006B3C77 0%, transparent 48%), radial-gradient(circle at 82% 82%, #04785766 0%, transparent 52%), radial-gradient(circle at 80% 15%, #ECFDF588 0%, transparent 40%), linear-gradient(155deg, #B5E6CE 0%, #63C499 60%, #D9F2E5 100%)',
        overlayCss: 'rgba(0,107,60,0.10)',
      },
    ],
  },
  'cosmic-space': {
    id: 'cosmic-space',
    nameAr: 'مجرة الفضاء',
    nameEn: 'Cosmic Space',
    category: 'vibrant',
    primary: '#8A2BE2',
    secondary: '#5E17EB',
    onPrimary: '#FFFFFF',
    primaryRgb: '138, 43, 226',
    canvas: '#12002F',
    ink: '#FFFFFF',
    muted: '#E9D5FF',
    glass: 'rgba(15, 10, 30, 0.85)',
    glassStrong: 'rgba(15, 10, 30, 0.92)',
    border: 'rgba(192, 132, 252, 0.48)',
    hairline: 'rgba(233, 213, 255, 0.18)',
    soft: 'rgba(192, 132, 252, 0.14)',
    isDark: true,
    emojis: ['🚀', '🪐', '🌙', '⭐', '🛸'],
    moodPalette: {
      joyful: '#B366FF',
      proud: '#8A2BE2',
      focused: '#5E17EB',
      calm: '#7B3FF2',
      tired: '#6D689B',
      stressed: '#FF6B35',
      sad: '#463E70',
    },
    wallpapers: [
      {
        id: 'cosmic-galaxy-photo',
        labelAr: 'سديم المجرة',
        labelEn: 'Nebula Horizon',
        type: 'image',
        imageUrl: wallCosmic1,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #8A2BE2aa 0%, transparent 48%), radial-gradient(circle at 80% 78%, #5E17EB99 0%, transparent 52%), radial-gradient(circle at 75% 15%, #3B0086 0%, transparent 40%), linear-gradient(160deg, #12002F 0%, #240059 55%, #12002E 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(18,0,47,0.10) 0%, rgba(94,23,235,0.12) 100%)',
      },
      {
        id: 'cosmic-moon-photo',
        labelAr: 'هلال النجوم',
        labelEn: 'Starlight Moon',
        type: 'image',
        imageUrl: wallCosmic2,
        backgroundCss:
          'radial-gradient(circle at 22% 18%, #6D28D9aa 0%, transparent 48%), radial-gradient(circle at 78% 80%, #4C1D95aa 0%, transparent 52%), linear-gradient(160deg, #0F0529 0%, #2E1065 60%, #1E1B4B 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(18,0,47,0.10) 0%, rgba(94,23,235,0.10) 100%)',
      },
      {
        id: 'cosmic-eclipse-velvet',
        labelAr: 'كسوف مخملي',
        labelEn: 'Velvet Eclipse',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #8A2BE299 0%, transparent 48%), radial-gradient(circle at 80% 78%, #5E17EB88 0%, transparent 52%), radial-gradient(circle at 75% 15%, #3B0086 0%, transparent 40%), linear-gradient(160deg, #12002F 0%, #240059 55%, #12002E 100%)',
        overlayCss: 'rgba(18,0,47,0.14)',
      },
    ],
  },
  'sunny-yellow': {
    id: 'sunny-yellow',
    nameAr: 'أصفر شمسي',
    nameEn: 'Sunny Yellow',
    category: 'vibrant',
    primary: '#FFC300',
    secondary: '#FF9E00',
    onPrimary: '#1A1A1A',
    primaryRgb: '255, 195, 0',
    canvas: '#FFF8DE',
    ink: '#1A1A1A',
    muted: '#574615',
    glass: 'rgba(255, 255, 255, 0.65)',
    glassStrong: 'rgba(255, 255, 255, 0.78)',
    border: 'rgba(255, 195, 0, 0.45)',
    hairline: 'rgba(26, 26, 26, 0.11)',
    soft: 'rgba(255, 255, 255, 0.50)',
    isDark: false,
    emojis: ['☀️', '🍋', '🌻', '🐝', '🌼'],
    moodPalette: {
      joyful: '#FFC300',
      proud: '#FF9E00',
      focused: '#D98200',
      calm: '#FFD84D',
      tired: '#FFE88A',
      stressed: '#FF5400',
      sad: '#9E9070',
    },
    wallpapers: [
      {
        id: 'sunny-lemons-photo',
        labelAr: 'بستان الليمون',
        labelEn: 'Amalfi Lemons',
        type: 'image',
        imageUrl: wallSunny1,
        backgroundCss:
          'radial-gradient(circle at 14% 18%, #FFC300 0%, transparent 48%), radial-gradient(circle at 86% 80%, #FF9E00aa 0%, transparent 52%), radial-gradient(circle at 80% 16%, #FFE88A 0%, transparent 42%), linear-gradient(160deg, #FFF5C2 0%, #FFE066 60%, #FFD24C 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,195,0,0.08) 0%, rgba(255,158,0,0.10) 100%)',
      },
      {
        id: 'sunny-sunflowers-photo',
        labelAr: 'حقل عباد الشمس',
        labelEn: 'Sunflower Field',
        type: 'image',
        imageUrl: wallSunny2,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #FACC15 0%, transparent 48%), radial-gradient(circle at 82% 80%, #F59E0Baa 0%, transparent 52%), linear-gradient(160deg, #FEF08A 0%, #FCD34D 60%, #FDE68A 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,195,0,0.06) 0%, rgba(255,158,0,0.10) 100%)',
      },
      {
        id: 'sunny-honey-cream',
        labelAr: 'عسل الصيف',
        labelEn: 'Summer Honey',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 14% 18%, #FFC300 0%, transparent 48%), radial-gradient(circle at 86% 80%, #FF9E0088 0%, transparent 52%), radial-gradient(circle at 80% 16%, #FFE88A 0%, transparent 42%), linear-gradient(160deg, #FFF5C2 0%, #FFE066 60%, #FFD24C 100%)',
        overlayCss: 'rgba(255,195,0,0.08)',
      },
    ],
  },
  'sunset-orange': {
    id: 'sunset-orange',
    nameAr: 'برتقالي غروب',
    nameEn: 'Sunset Orange',
    category: 'vibrant',
    primary: '#FF5400',
    secondary: '#FF2A00',
    onPrimary: '#FFFFFF',
    primaryRgb: '255, 84, 0',
    canvas: '#FFF0E8',
    ink: '#2D0E02',
    muted: '#6E3620',
    glass: 'rgba(255, 255, 255, 0.65)',
    glassStrong: 'rgba(255, 255, 255, 0.78)',
    border: 'rgba(255, 84, 0, 0.34)',
    hairline: 'rgba(45, 14, 2, 0.10)',
    soft: 'rgba(255, 255, 255, 0.48)',
    isDark: false,
    emojis: ['🌅', '🍊', '🔥', '🧡', '🏖️'],
    moodPalette: {
      joyful: '#FF5400',
      proud: '#FF2A00',
      focused: '#CC2200',
      calm: '#FF7E33',
      tired: '#FFBA8F',
      stressed: '#B80000',
      sad: '#9E7466',
    },
    wallpapers: [
      {
        id: 'sunset-dunes-photo',
        labelAr: 'كثبان الغروب',
        labelEn: 'Golden Dunes',
        type: 'image',
        imageUrl: wallSunset1,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #FF5400aa 0%, transparent 48%), radial-gradient(circle at 82% 80%, #FF2A0088 0%, transparent 52%), radial-gradient(circle at 78% 16%, #FFD0B3 0%, transparent 42%), linear-gradient(155deg, #FED7AA 0%, #FB923C 60%, #FFEDD5 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,84,0,0.08) 0%, rgba(255,42,0,0.10) 100%)',
      },
      {
        id: 'sunset-water-photo',
        labelAr: 'غروب على البحر',
        labelEn: 'Ocean Sunset',
        type: 'image',
        imageUrl: wallSunset2,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #F97316aa 0%, transparent 48%), radial-gradient(circle at 82% 82%, #EA580C99 0%, transparent 52%), linear-gradient(155deg, #FDBA74 0%, #F97316 58%, #FFE4D1 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,84,0,0.08) 0%, rgba(255,42,0,0.10) 100%)',
      },
      {
        id: 'sunset-apricot-sky',
        labelAr: 'سماء المشمش',
        labelEn: 'Apricot Horizon',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #FF540088 0%, transparent 48%), radial-gradient(circle at 82% 80%, #FF2A0066 0%, transparent 52%), radial-gradient(circle at 78% 16%, #FFD0B3 0%, transparent 42%), linear-gradient(155deg, #FFDCC2 0%, #FFB380 60%, #FFE4D1 100%)',
        overlayCss: 'rgba(255,84,0,0.08)',
      },
    ],
  },
  'black-gold': {
    id: 'black-gold',
    nameAr: 'أسود وذهبي',
    nameEn: 'Black & Gold',
    category: 'luxury',
    primary: '#D4AF37',
    secondary: '#F59E0B',
    onPrimary: '#0F0F13',
    primaryRgb: '212, 175, 55',
    canvas: '#0A0A0E',
    ink: '#FDFBF7',
    muted: '#D8C79B',
    glass: 'rgba(15, 15, 19, 0.78)',
    glassStrong: 'rgba(15, 15, 19, 0.90)',
    border: 'rgba(212, 175, 55, 0.45)',
    hairline: 'rgba(212, 175, 55, 0.20)',
    soft: 'rgba(212, 175, 55, 0.11)',
    isDark: true,
    emojis: ['🖤', '✨', '👑', '🕰️', '🕯️', '✒️'],
    moodPalette: {
      joyful: '#F59E0B',
      proud: '#D4AF37',
      focused: '#B8891E',
      calm: '#E5C76B',
      tired: '#8C7A4D',
      stressed: '#C94C4C',
      sad: '#5C5852',
    },
    wallpapers: [
      {
        id: 'black-gold-marble-photo',
        labelAr: 'رخام أسود وذهبي',
        labelEn: 'Obsidian Gold Marble',
        type: 'image',
        imageUrl: wallBlackGold1,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, rgba(212,175,55,0.22) 0%, transparent 48%), radial-gradient(circle at 82% 80%, rgba(245,158,11,0.16) 0%, transparent 52%), linear-gradient(160deg, #0A0A0E 0%, #15141A 55%, #0B0B0F 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(10,10,14,0.18) 0%, rgba(15,15,19,0.28) 100%)',
      },
      {
        id: 'black-gold-bokeh-photo',
        labelAr: 'أضواء شامبانيا',
        labelEn: 'Golden Champagne Bokeh',
        type: 'image',
        imageUrl: wallBlackGold2,
        backgroundCss:
          'radial-gradient(circle at 25% 20%, rgba(245,158,11,0.24) 0%, transparent 46%), radial-gradient(circle at 75% 78%, rgba(212,175,55,0.18) 0%, transparent 52%), linear-gradient(160deg, #0B0B0F 0%, #171412 60%, #09090C 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(10,10,14,0.16) 0%, rgba(15,15,19,0.26) 100%)',
      },
      {
        id: 'black-gold-velvet',
        labelAr: 'مخمل ملكي',
        labelEn: 'Royal Obsidian',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 20% 15%, rgba(212,175,55,0.26) 0%, transparent 44%), radial-gradient(circle at 82% 85%, rgba(245,158,11,0.16) 0%, transparent 50%), linear-gradient(160deg, #09090C 0%, #141319 52%, #0B0A0E 100%)',
        overlayCss: 'rgba(10,10,14,0.22)',
      },
    ],
  },
  'white-cream': {
    id: 'white-cream',
    nameAr: 'أبيض وكحلي',
    nameEn: 'White & Royal Navy',
    category: 'luxury',
    primary: '#1E3A8A',
    secondary: '#1D4ED8',
    onPrimary: '#FFFFFF',
    primaryRgb: '30, 58, 138',
    canvas: '#F8FAFC',
    ink: '#0F172A',
    muted: '#334155',
    glass: 'rgba(255, 255, 255, 0.84)',
    glassStrong: 'rgba(248, 250, 252, 0.94)',
    border: 'rgba(30, 58, 138, 0.28)',
    hairline: 'rgba(15, 23, 42, 0.12)',
    soft: 'rgba(30, 58, 138, 0.09)',
    isDark: false,
    emojis: ['🤍', '⚓', '💎', '🕊️', '✨'],
    moodPalette: {
      joyful: '#2563EB',
      proud: '#1E3A8A',
      focused: '#1E40AF',
      calm: '#60A5FA',
      tired: '#94A3B8',
      stressed: '#DC2626',
      sad: '#64748B',
    },
    wallpapers: [
      {
        id: 'white-navy-ocean-clouds',
        labelAr: 'سحاب أبيض ومحيط كحلي',
        labelEn: 'White Clouds & Navy Sea',
        type: 'image',
        imageUrl: wallWhiteNavy1,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #FFFFFF 0%, transparent 50%), radial-gradient(circle at 82% 80%, #DBEAFE 0%, transparent 52%), linear-gradient(155deg, #FFFFFF 0%, #EFF6FF 55%, #1E3A8A 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(15,23,42,0.10) 100%)',
      },
      {
        id: 'white-navy-snow-peaks',
        labelAr: 'قمم ثلجية وسماء كحلي',
        labelEn: 'Snow Peaks & Navy Sky',
        type: 'image',
        imageUrl: wallWhiteNavy2,
        backgroundCss:
          'radial-gradient(circle at 20% 18%, #FFFFFF 0%, transparent 50%), radial-gradient(circle at 80% 82%, #BFDBFE 0%, transparent 52%), linear-gradient(155deg, #0F172A 0%, #1E3A8A 48%, #F8FAFC 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(30,58,138,0.10) 100%)',
      },
      {
        id: 'white-navy-silk',
        labelAr: 'كلاسيكي أبيض وكحلي',
        labelEn: 'Classic Navy Silk',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 14% 16%, #FFFFFF 0%, transparent 48%), radial-gradient(circle at 86% 84%, rgba(30,58,138,0.16) 0%, transparent 52%), linear-gradient(160deg, #FFFFFF 0%, #F1F5F9 58%, #E2E8F0 100%)',
        overlayCss: 'rgba(30,58,138,0.04)',
      },
    ],
  },
  'warm-mocha': {
    id: 'warm-mocha',
    nameAr: 'بني موكا',
    nameEn: 'Warm Mocha',
    category: 'luxury',
    primary: '#6F4E37',
    secondary: '#C8A98E',
    onPrimary: '#FFFDF9',
    primaryRgb: '111, 78, 55',
    canvas: '#F5EDE4',
    ink: '#2E1E14',
    muted: '#6B503E',
    glass: 'rgba(255, 250, 243, 0.78)',
    glassStrong: 'rgba(252, 245, 236, 0.90)',
    border: 'rgba(111, 78, 55, 0.34)',
    hairline: 'rgba(46, 30, 20, 0.12)',
    soft: 'rgba(200, 169, 142, 0.22)',
    isDark: false,
    emojis: ['🤎', '☕', '🍂', '🧸', '📖'],
    moodPalette: {
      joyful: '#C88D55',
      proud: '#6F4E37',
      focused: '#4A3222',
      calm: '#C8A98E',
      tired: '#B59E8C',
      stressed: '#9C4221',
      sad: '#7B685B',
    },
    wallpapers: [
      {
        id: 'warm-mocha-coffee-photo',
        labelAr: 'قهوة ومفكرة',
        labelEn: 'Cozy Iced Latte',
        type: 'image',
        imageUrl: wallWarmMocha1,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #E6D3BF 0%, transparent 48%), radial-gradient(circle at 82% 80%, #8B654B88 0%, transparent 52%), linear-gradient(155deg, #F5EDE4 0%, #DFC8B2 60%, #FBF6F0 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(245,237,228,0.18) 0%, rgba(111,78,55,0.14) 100%)',
      },
      {
        id: 'warm-mocha-autumn-photo',
        labelAr: 'خريف دافي',
        labelEn: 'Autumn Mocha',
        type: 'image',
        imageUrl: wallWarmMocha2,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #D9B99B 0%, transparent 48%), radial-gradient(circle at 80% 80%, #6F4E3788 0%, transparent 52%), linear-gradient(155deg, #EFE2D3 0%, #C8A98E 60%, #F9F2EA 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(245,237,228,0.16) 0%, rgba(111,78,55,0.16) 100%)',
      },
      {
        id: 'warm-mocha-velvet',
        labelAr: 'لاتيه كريمي',
        labelEn: 'Creamy Mocha',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 16% 18%, #FFF7ED 0%, transparent 46%), radial-gradient(circle at 84% 78%, rgba(111,78,55,0.28) 0%, transparent 52%), linear-gradient(160deg, #F7EFE7 0%, #E4D0BC 58%, #C8A98E 100%)',
        overlayCss: 'rgba(111,78,55,0.06)',
      },
    ],
  },
  'pastel-lavender': {
    id: 'pastel-lavender',
    nameAr: 'لافندر',
    nameEn: 'Pastel Lavender',
    category: 'pastel',
    primary: '#C4B5FD',
    secondary: '#A78BFA',
    onPrimary: '#1E293B',
    primaryRgb: '167, 139, 250',
    canvas: '#F5F3FF',
    ink: '#1E293B',
    muted: '#475569',
    glass: 'rgba(255, 255, 255, 0.78)',
    glassStrong: 'rgba(255, 255, 255, 0.90)',
    border: 'rgba(167, 139, 250, 0.42)',
    hairline: 'rgba(30, 41, 59, 0.10)',
    soft: 'rgba(196, 181, 253, 0.24)',
    isDark: false,
    emojis: ['💜', '🪻', '☁️', '🦋', '✨'],
    moodPalette: {
      joyful: '#A78BFA',
      proud: '#8B5CF6',
      focused: '#6D28D9',
      calm: '#C4B5FD',
      tired: '#CBD5E1',
      stressed: '#FB7185',
      sad: '#94A3B8',
    },
    wallpapers: [
      {
        id: 'pastel-lavender-clouds',
        labelAr: 'سحب لافندر',
        labelEn: 'Lavender Clouds',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #DDD6FE 0%, transparent 50%), radial-gradient(circle at 82% 82%, #C4B5FD 0%, transparent 54%), radial-gradient(circle at 75% 18%, #FCE7F3 0%, transparent 45%), linear-gradient(155deg, #F5F3FF 0%, #EDE9FE 55%, #FAF5FF 100%)',
        overlayCss: 'rgba(196,181,253,0.08)',
      },
      {
        id: 'pastel-lavender-mist',
        labelAr: 'ضباب بنفسجي هادي',
        labelEn: 'Soft Lilac Mist',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 25% 15%, #C4B5FDaa 0%, transparent 46%), radial-gradient(circle at 75% 85%, #A78BFA66 0%, transparent 50%), linear-gradient(160deg, #FFFFFF 0%, #F3E8FF 58%, #E9D5FF 100%)',
        overlayCss: 'rgba(255,255,255,0.12)',
      },
    ],
  },
  'baby-pink': {
    id: 'baby-pink',
    nameAr: 'بيبي بينك',
    nameEn: 'Baby Pink',
    category: 'pastel',
    primary: '#FBCFE8',
    secondary: '#F9A8D4',
    onPrimary: '#1E293B',
    primaryRgb: '244, 114, 182',
    canvas: '#FDF2F8',
    ink: '#1E293B',
    muted: '#475569',
    glass: 'rgba(255, 255, 255, 0.80)',
    glassStrong: 'rgba(255, 255, 255, 0.91)',
    border: 'rgba(249, 168, 212, 0.48)',
    hairline: 'rgba(30, 41, 59, 0.10)',
    soft: 'rgba(251, 207, 232, 0.30)',
    isDark: false,
    emojis: ['🌸', '🩰', '🎀', '🤍', '🫧'],
    moodPalette: {
      joyful: '#F472B6',
      proud: '#EC4899',
      focused: '#DB2777',
      calm: '#FBCFE8',
      tired: '#E2E8F0',
      stressed: '#FB7185',
      sad: '#94A3B8',
    },
    wallpapers: [
      {
        id: 'baby-pink-blush',
        labelAr: 'غيمة وردية',
        labelEn: 'Blush Silk',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 16% 18%, #FBCFE8 0%, transparent 50%), radial-gradient(circle at 82% 82%, #F9A8D4aa 0%, transparent 54%), radial-gradient(circle at 78% 15%, #FFF1F2 0%, transparent 44%), linear-gradient(155deg, #FFF5F9 0%, #FCE7F3 58%, #FDF2F8 100%)',
        overlayCss: 'rgba(251,207,232,0.08)',
      },
      {
        id: 'baby-pink-pearl',
        labelAr: 'لؤلؤ ناعم',
        labelEn: 'Pearl Rose',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 22% 20%, #FFE4E6 0%, transparent 48%), radial-gradient(circle at 80% 78%, #FBCFE8 0%, transparent 52%), linear-gradient(160deg, #FFFFFF 0%, #FCE7F3 58%, #FBCFE8 100%)',
        overlayCss: 'rgba(255,255,255,0.14)',
      },
    ],
  },
  'pastel-mint': {
    id: 'pastel-mint',
    nameAr: 'مِنت باستيل',
    nameEn: 'Pastel Mint',
    category: 'pastel',
    primary: '#A7F3D0',
    secondary: '#6EE7B7',
    onPrimary: '#1E293B',
    primaryRgb: '52, 211, 153',
    canvas: '#ECFDF5',
    ink: '#1E293B',
    muted: '#475569',
    glass: 'rgba(255, 255, 255, 0.80)',
    glassStrong: 'rgba(255, 255, 255, 0.91)',
    border: 'rgba(110, 231, 183, 0.50)',
    hairline: 'rgba(30, 41, 59, 0.10)',
    soft: 'rgba(167, 243, 208, 0.30)',
    isDark: false,
    emojis: ['🍃', '🍵', '🌿', '🤍', '🫧'],
    moodPalette: {
      joyful: '#34D399',
      proud: '#10B981',
      focused: '#059669',
      calm: '#A7F3D0',
      tired: '#CBD5E1',
      stressed: '#FB923C',
      sad: '#94A3B8',
    },
    wallpapers: [
      {
        id: 'pastel-mint-breeze',
        labelAr: 'نسيم النعناع',
        labelEn: 'Mint Breeze',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #A7F3D0 0%, transparent 50%), radial-gradient(circle at 82% 82%, #6EE7B788 0%, transparent 54%), radial-gradient(circle at 75% 18%, #ECFDF5 0%, transparent 44%), linear-gradient(155deg, #F0FDF9 0%, #D1FAE5 58%, #ECFDF5 100%)',
        overlayCss: 'rgba(167,243,208,0.08)',
      },
      {
        id: 'pastel-mint-dew',
        labelAr: 'ندى الصباح',
        labelEn: 'Sage Dew',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 20% 15%, #CCFBF1 0%, transparent 48%), radial-gradient(circle at 80% 80%, #A7F3D0 0%, transparent 52%), linear-gradient(160deg, #FFFFFF 0%, #D1FAE5 60%, #A7F3D0aa 100%)',
        overlayCss: 'rgba(255,255,255,0.14)',
      },
    ],
  },
  'sky-pastel': {
    id: 'sky-pastel',
    nameAr: 'سماوي باستيل',
    nameEn: 'Sky Pastel',
    category: 'pastel',
    primary: '#BAE6FD',
    secondary: '#7DD3FC',
    onPrimary: '#1E293B',
    primaryRgb: '56, 189, 248',
    canvas: '#F0F9FF',
    ink: '#1E293B',
    muted: '#475569',
    glass: 'rgba(255, 255, 255, 0.80)',
    glassStrong: 'rgba(255, 255, 255, 0.91)',
    border: 'rgba(125, 211, 252, 0.50)',
    hairline: 'rgba(30, 41, 59, 0.10)',
    soft: 'rgba(186, 230, 253, 0.30)',
    isDark: false,
    emojis: ['☁️', '🩵', '🫧', '🕊️', '✨'],
    moodPalette: {
      joyful: '#38BDF8',
      proud: '#0EA5E9',
      focused: '#0284C7',
      calm: '#BAE6FD',
      tired: '#CBD5E1',
      stressed: '#FB7185',
      sad: '#94A3B8',
    },
    wallpapers: [
      {
        id: 'sky-pastel-morning',
        labelAr: 'سماء صافية',
        labelEn: 'Cloudy Sky',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #BAE6FD 0%, transparent 50%), radial-gradient(circle at 82% 82%, #7DD3FC88 0%, transparent 54%), radial-gradient(circle at 75% 18%, #FFFFFF 0%, transparent 45%), linear-gradient(155deg, #F0F9FF 0%, #E0F2FE 58%, #F8FAFC 100%)',
        overlayCss: 'rgba(186,230,253,0.08)',
      },
      {
        id: 'sky-pastel-horizon',
        labelAr: 'أفق أزرق ناعم',
        labelEn: 'Soft Horizon',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 22% 16%, #E0F2FE 0%, transparent 48%), radial-gradient(circle at 80% 84%, #BAE6FD 0%, transparent 52%), linear-gradient(160deg, #FFFFFF 0%, #E0F2FE 58%, #BAE6FDbb 100%)',
        overlayCss: 'rgba(255,255,255,0.14)',
      },
    ],
  },
  'bold-blue': {
    id: 'bold-blue',
    nameAr: 'أزرق ملكي',
    nameEn: 'Royal Blue',
    category: 'vibrant',
    primary: '#0055FF',
    secondary: '#003FCC',
    onPrimary: '#FFFFFF',
    primaryRgb: '0, 85, 255',
    canvas: '#EAF1FF',
    ink: '#071B44',
    muted: '#2C4A82',
    glass: 'rgba(255, 255, 255, 0.72)',
    glassStrong: 'rgba(255, 255, 255, 0.86)',
    border: 'rgba(0, 85, 255, 0.34)',
    hairline: 'rgba(7, 27, 68, 0.11)',
    soft: 'rgba(0, 85, 255, 0.09)',
    isDark: false,
    emojis: ['💙', '💎', '🌊', '⚡', '✨'],
    moodPalette: {
      joyful: '#0055FF',
      proud: '#003FCC',
      focused: '#002C8A',
      calm: '#4A88FF',
      tired: '#9DBBFF',
      stressed: '#FF5400',
      sad: '#5570A1',
    },
    wallpapers: [
      {
        id: 'bold-blue-silk',
        labelAr: 'حرير أزرق ملكي',
        labelEn: 'Royal Blue Silk',
        type: 'image',
        imageUrl: wallBoldBlue,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #0055FFbb 0%, transparent 50%), radial-gradient(circle at 82% 82%, #003FCC99 0%, transparent 54%), linear-gradient(155deg, #DBEAFE 0%, #3B82F6 60%, #93C5FD 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(0,85,255,0.12) 0%, rgba(0,40,140,0.14) 100%)',
      },
      {
        id: 'bold-blue-gradient',
        labelAr: 'صفاء أزرق صريح',
        labelEn: 'Pure Cobalt',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, rgba(0,85,255,0.34) 0%, transparent 48%), radial-gradient(circle at 82% 82%, rgba(0,63,204,0.22) 0%, transparent 52%), linear-gradient(160deg, #EFF6FF 0%, #BFDBFE 58%, #DBEAFE 100%)',
        overlayCss: 'rgba(0,85,255,0.06)',
      },
    ],
  },
  'bold-red': {
    id: 'bold-red',
    nameAr: 'أحمر ياقوتي',
    nameEn: 'Ruby Red',
    category: 'vibrant',
    primary: '#E60026',
    secondary: '#B8001E',
    onPrimary: '#FFFFFF',
    primaryRgb: '230, 0, 38',
    canvas: '#FFF0F2',
    ink: '#30050B',
    muted: '#732632',
    glass: 'rgba(255, 255, 255, 0.72)',
    glassStrong: 'rgba(255, 255, 255, 0.86)',
    border: 'rgba(230, 0, 38, 0.34)',
    hairline: 'rgba(48, 5, 11, 0.11)',
    soft: 'rgba(230, 0, 38, 0.08)',
    isDark: false,
    emojis: ['❤️', '🌹', '🔥', '🍓', '✨'],
    moodPalette: {
      joyful: '#E60026',
      proud: '#B8001E',
      focused: '#8C0017',
      calm: '#F25C74',
      tired: '#F6A8B5',
      stressed: '#FF6B35',
      sad: '#9E5863',
    },
    wallpapers: [
      {
        id: 'bold-red-rose',
        labelAr: 'وردة حمراء',
        labelEn: 'Crimson Rose',
        type: 'image',
        imageUrl: wallBoldRed,
        backgroundCss:
          'radial-gradient(circle at 20% 20%, #E60026aa 0%, transparent 48%), radial-gradient(circle at 80% 80%, #B8001E88 0%, transparent 52%), linear-gradient(155deg, #FECDD3 0%, #FB7185 55%, #FFE4E6 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(230,0,38,0.12) 0%, rgba(120,0,20,0.16) 100%)',
      },
      {
        id: 'bold-red-gradient',
        labelAr: 'حرير قرمزي',
        labelEn: 'Crimson Silk',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 18%, rgba(230,0,38,0.30) 0%, transparent 48%), radial-gradient(circle at 82% 82%, rgba(184,0,30,0.22) 0%, transparent 52%), linear-gradient(160deg, #FFF1F2 0%, #FECDD3 58%, #FFE4E6 100%)',
        overlayCss: 'rgba(230,0,38,0.06)',
      },
    ],
  },
  'rich-burgundy': {
    id: 'rich-burgundy',
    nameAr: 'نبيتي',
    nameEn: 'Rich Burgundy',
    category: 'luxury',
    primary: '#9D174D',
    secondary: '#720E28',
    onPrimary: '#FFFFFF',
    primaryRgb: '157, 23, 77',
    canvas: '#1D060D',
    ink: '#FDF4F7',
    muted: '#E8C6D0',
    glass: 'rgba(42, 8, 19, 0.80)',
    glassStrong: 'rgba(42, 8, 19, 0.92)',
    border: 'rgba(244, 180, 198, 0.36)',
    hairline: 'rgba(253, 244, 247, 0.16)',
    soft: 'rgba(244, 180, 198, 0.14)',
    isDark: true,
    emojis: ['🌹', '🍒', '🧣', '📖', '🕯️', '🍂'],
    moodPalette: {
      joyful: '#E11D48',
      proud: '#BE123C',
      focused: '#720E28',
      calm: '#F472B6',
      tired: '#9F6A7B',
      stressed: '#FB923C',
      sad: '#6E4753',
    },
    wallpapers: [
      {
        id: 'rich-burgundy-velvet',
        labelAr: 'مخمل برغاندي',
        labelEn: 'Burgundy Velvet',
        type: 'image',
        imageUrl: wallRichBurgundy,
        backgroundCss:
          'radial-gradient(circle at 20% 18%, rgba(114,14,40,0.65) 0%, transparent 50%), radial-gradient(circle at 80% 82%, rgba(157,23,77,0.38) 0%, transparent 52%), linear-gradient(160deg, #1D060D 0%, #3F0A1B 55%, #16040A 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(29,6,13,0.18) 0%, rgba(22,4,10,0.30) 100%)',
      },
      {
        id: 'rich-burgundy-gradient',
        labelAr: 'نبيتي كلاسيكي',
        labelEn: 'Classic Wine',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 15%, rgba(157,23,77,0.40) 0%, transparent 46%), radial-gradient(circle at 82% 85%, rgba(114,14,40,0.45) 0%, transparent 52%), linear-gradient(160deg, #1A050B 0%, #3B0818 55%, #140408 100%)',
        overlayCss: 'rgba(20,4,8,0.22)',
      },
    ],
  },
  'earthy-olive': {
    id: 'earthy-olive',
    nameAr: 'زيتوني',
    nameEn: 'Earthy Olive',
    category: 'luxury',
    primary: '#556B2F',
    secondary: '#3F4E2C',
    onPrimary: '#FFFFFF',
    primaryRgb: '85, 107, 47',
    canvas: '#F2F4EC',
    ink: '#212A13',
    muted: '#4A5733',
    glass: 'rgba(252, 253, 248, 0.78)',
    glassStrong: 'rgba(250, 251, 245, 0.90)',
    border: 'rgba(85, 107, 47, 0.34)',
    hairline: 'rgba(33, 42, 19, 0.12)',
    soft: 'rgba(85, 107, 47, 0.11)',
    isDark: false,
    emojis: ['🫒', '🌿', '🍃', '☕', '📜'],
    moodPalette: {
      joyful: '#6B8E23',
      proud: '#556B2F',
      focused: '#3F4E2C',
      calm: '#8F9F6D',
      tired: '#B5BC9E',
      stressed: '#C2592B',
      sad: '#6E755C',
    },
    wallpapers: [
      {
        id: 'earthy-olive-grove',
        labelAr: 'بستان زيتون',
        labelEn: 'Olive Grove',
        type: 'image',
        imageUrl: wallEarthyOlive,
        backgroundCss:
          'radial-gradient(circle at 18% 18%, #D9E2C4 0%, transparent 50%), radial-gradient(circle at 82% 82%, rgba(85,107,47,0.34) 0%, transparent 54%), linear-gradient(155deg, #F4F6EE 0%, #D9E0C8 60%, #EEF1E6 100%)',
        overlayCss: 'linear-gradient(180deg, rgba(242,244,236,0.22) 0%, rgba(63,78,44,0.12) 100%)',
      },
      {
        id: 'earthy-olive-sage',
        labelAr: 'زيتوني هادي',
        labelEn: 'Sage Linen',
        type: 'gradient',
        backgroundCss:
          'radial-gradient(circle at 18% 16%, rgba(85,107,47,0.22) 0%, transparent 48%), radial-gradient(circle at 82% 84%, rgba(63,78,44,0.18) 0%, transparent 52%), linear-gradient(160deg, #F8F9F4 0%, #E2E7D5 60%, #F1F3EB 100%)',
        overlayCss: 'rgba(85,107,47,0.06)',
      },
    ],
  },
};

export const THEME_LIST: ThemeWorld[] = [
  THEME_WORLDS['splash-blue'],
  THEME_WORLDS['hot-pink'],
  THEME_WORLDS['emerald-garden'],
  THEME_WORLDS['cosmic-space'],
  THEME_WORLDS['sunny-yellow'],
  THEME_WORLDS['sunset-orange'],
  THEME_WORLDS['bold-blue'],
  THEME_WORLDS['bold-red'],
  THEME_WORLDS['rich-burgundy'],
  THEME_WORLDS['earthy-olive'],
  THEME_WORLDS['baby-pink'],
  THEME_WORLDS['pastel-lavender'],
  THEME_WORLDS['pastel-mint'],
  THEME_WORLDS['sky-pastel'],
  THEME_WORLDS['black-gold'],
  THEME_WORLDS['white-cream'],
  THEME_WORLDS['warm-mocha'],
];

export const VIBRANT_THEMES: ThemeWorld[] = [
  THEME_WORLDS['splash-blue'],
  THEME_WORLDS['hot-pink'],
  THEME_WORLDS['emerald-garden'],
  THEME_WORLDS['cosmic-space'],
  THEME_WORLDS['sunny-yellow'],
  THEME_WORLDS['sunset-orange'],
  THEME_WORLDS['bold-blue'],
  THEME_WORLDS['bold-red'],
];

export const PASTEL_THEMES: ThemeWorld[] = [
  THEME_WORLDS['baby-pink'],
  THEME_WORLDS['pastel-lavender'],
  THEME_WORLDS['pastel-mint'],
  THEME_WORLDS['sky-pastel'],
];

export const FORMAL_THEMES: ThemeWorld[] = [
  THEME_WORLDS['rich-burgundy'],
  THEME_WORLDS['earthy-olive'],
  THEME_WORLDS['black-gold'],
  THEME_WORLDS['white-cream'],
  THEME_WORLDS['warm-mocha'],
];

export const SOFT_PASTEL_THEMES: ThemeWorld[] = PASTEL_THEMES;
export const CORE_THEMES: ThemeWorld[] = [...VIBRANT_THEMES, ...FORMAL_THEMES];

/** Returns a guaranteed high-contrast readable accent color for text & icons in both light & dark modes. */
export function getReadableAccent(theme: ThemeWorld): string {
  if (theme.isDark) {
    switch (theme.id) {
      case 'black-gold':
        return '#FDE68A';
      case 'white-cream':
        return '#FFFFFF';
      case 'rich-burgundy':
        return '#FBCFE8';
      case 'earthy-olive':
        return '#D9F99D';
      case 'warm-mocha':
        return '#FDE6C4';
      case 'emerald-garden':
        return '#6EE7B7';
      case 'bold-blue':
        return '#93C5FD';
      case 'bold-red':
        return '#FDA4AF';
      case 'cosmic-space':
        return '#E9D5FF';
      default:
        return theme.primary;
    }
  }
  switch (theme.id) {
    case 'sunny-yellow':
      return '#B37400';
    case 'splash-blue':
      return '#0F766E';
    case 'pastel-lavender':
      return '#5B21B6';
    case 'baby-pink':
      return '#BE185D';
    case 'pastel-mint':
      return '#047857';
    case 'sky-pastel':
      return '#0369A1';
    default:
      break;
  }
  // Luminance safety net for any light/pastel primary hex
  const hex = theme.primary.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (lum > 0.65) return '#0F172A';
  }
  return theme.primary;
}
