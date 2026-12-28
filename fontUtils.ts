import type {ArabicFontId} from '../types';

export interface ArabicFontOption {
  id: ArabicFontId;
  nameAr: string;
  nameEn: string;
  vibeAr: string;
  vibeEn: string;
  displayStack: string;
  bodyStack: string;
  sampleAr: string;
}

export const ARABIC_FONTS: ArabicFontOption[] = [
  {
    id: 'alexandria',
    nameAr: 'Alexandria',
    nameEn: 'Alexandria',
    vibeAr: 'ناعم وعصري',
    vibeEn: 'Soft & Modern',
    displayStack: '"Alexandria", "Readex Pro", system-ui, sans-serif',
    bodyStack: '"Alexandria", "Readex Pro", system-ui, sans-serif',
    sampleAr: '2027: بداية جديدة وجميلة ✨',
  },
  {
    id: 'amiri',
    nameAr: 'Amiri',
    nameEn: 'Amiri',
    vibeAr: 'عربي أصيل',
    vibeEn: 'Authentic Naskh',
    displayStack: '"Amiri", Georgia, serif',
    bodyStack: '"Readex Pro", "Amiri", system-ui, sans-serif',
    sampleAr: '2027: بداية جديدة وجميلة ✨',
  },
  {
    id: 'readex',
    nameAr: 'Readex Pro',
    nameEn: 'Readex Pro',
    vibeAr: 'انسيابي ومريح',
    vibeEn: 'Smooth & Flowing',
    displayStack: '"Readex Pro", "Plus Jakarta Sans", system-ui, sans-serif',
    bodyStack: '"Readex Pro", "Plus Jakarta Sans", system-ui, sans-serif',
    sampleAr: '2027: بداية جديدة وجميلة ✨',
  },
  {
    id: 'cairo',
    nameAr: 'Cairo',
    nameEn: 'Cairo',
    vibeAr: 'واضح وهندسي',
    vibeEn: 'Crisp & Clean',
    displayStack: '"Cairo", "Readex Pro", system-ui, sans-serif',
    bodyStack: '"Cairo", "Readex Pro", system-ui, sans-serif',
    sampleAr: '2027: بداية جديدة وجميلة ✨',
  },
  {
    id: 'marhey',
    nameAr: 'Marhey',
    nameEn: 'Marhey',
    vibeAr: 'مبهج ومرح',
    vibeEn: 'Playful & Joyful',
    displayStack: '"Marhey", "Readex Pro", system-ui, sans-serif',
    bodyStack: '"Readex Pro", "Marhey", system-ui, sans-serif',
    sampleAr: '2027: بداية جديدة وجميلة ✨',
  },
];

export function getArabicFontOption(id?: ArabicFontId): ArabicFontOption {
  return ARABIC_FONTS.find((f) => f.id === id) ?? ARABIC_FONTS[2]; // default Readex Pro
}
