import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Compass, Plus, Check} from 'lucide-react';
import type {Language, PersonalCompass, ThemeWorld} from '../types';
import {getReadableAccent} from '../themes';

interface PersonalCompassCardProps {
  compass: PersonalCompass;
  language: Language;
  theme: ThemeWorld;
  onUpdateCompass: (patch: Partial<PersonalCompass>) => void;
  onAdoptTinyHabit?: (title: string) => void;
}

const FIELDS: Array<{
  key: keyof PersonalCompass;
  emoji: string;
  angle: number;
  labelAr: string;
  labelEn: string;
  placeholderAr: string;
  placeholderEn: string;
}> = [
  {
    key: 'coreValue',
    emoji: '💎',
    angle: 0,
    labelAr: 'قيمة مهمة عندي',
    labelEn: 'Core Value',
    placeholderAr: 'مثلاً: الهدوء، الصدق، إني ماقفش...',
    placeholderEn: 'e.g., Calmness, honesty, consistency...',
  },
  {
    key: 'strengthUsed',
    emoji: '⚡',
    angle: 72,
    labelAr: 'حاجة حلوة فيّ بستخدمها',
    labelEn: 'Strength I Use',
    placeholderAr: 'مثلاً: صبري، ذوقي، إني بحاول تاني...',
    placeholderEn: 'e.g., Perseverance, empathy, organization...',
  },
  {
    key: 'interestToExplore',
    emoji: '🔭',
    angle: 144,
    labelAr: 'حاجة نفسي أجرّبها',
    labelEn: 'Interest to Explore',
    placeholderAr: 'مثلاً: التصوير، الطبخ، الرسم...',
    placeholderEn: 'e.g., Design, healthy cooking, photography...',
  },
  {
    key: 'skillToLearn',
    emoji: '📖',
    angle: 216,
    labelAr: 'مهارة عايز أتعلمها',
    labelEn: 'Skill / Knowledge to Learn',
    placeholderAr: 'مثلاً: إنجليزي، تنظيم وقت، مونتاج...',
    placeholderEn: 'e.g., Conversational English, time management...',
  },
  {
    key: 'tinyHabit7d',
    emoji: '🌱',
    angle: 288,
    labelAr: 'عادة صغننة أجربها 7 أيام',
    labelEn: '7-Day Tiny Habit',
    placeholderAr: 'مثلاً: أقرأ صفحتين قبل النوم...',
    placeholderEn: 'e.g., Read 2 pages before sleep...',
  },
];

export const PersonalCompassCard: React.FC<PersonalCompassCardProps> = ({
  compass,
  language,
  theme,
  onUpdateCompass,
  onAdoptTinyHabit,
}) => {
  const isAr = language === 'ar';
  const labelAccent = getReadableAccent(theme);
  const [needleAngle, setNeedleAngle] = useState(0);
  const [added, setAdded] = useState(false);

  const filledCount = FIELDS.filter((f) => Boolean(compass[f.key]?.trim())).length;

  const handleLaunchHabit = () => {
    const title = compass.tinyHabit7d.trim();
    if (!title || !onAdoptTinyHabit) return;
    onAdoptTinyHabit(title);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2600);
  };

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
          >
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'بوصلتك الشخصية' : 'My Personal Compass'}
            </h2>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? '5 اتجاهات بسيطة بتوضحلك إيه اللي يهمك فعلاً'
                : '5 connected directions guiding your habits & growth'}
            </p>
          </div>
        </div>
        <span
          className="text-xs font-bold tabular-nums px-3 py-1 rounded-xl"
          style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
        >
          {filledCount} / 5
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Animated SVG Compass Graphic */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center">
          <div className="relative w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
              {/* Outer soft ring */}
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="var(--theme-soft)"
                stroke={theme.primary}
                strokeWidth="2.5"
                strokeOpacity="0.65"
              />
              {/* Connecting pentagon lines linking the 5 fields */}
              <polygon
                points={FIELDS.map((f) => {
                  const rad = ((f.angle - 90) * Math.PI) / 180;
                  return `${110 + Math.cos(rad) * 68},${110 + Math.sin(rad) * 68}`;
                }).join(' ')}
                fill={`${theme.primary}18`}
                stroke={theme.primary}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {/* Inner ring */}
              <circle
                cx="110"
                cy="110"
                r="38"
                fill="var(--theme-glass-strong)"
                stroke="var(--theme-hairline)"
                strokeWidth="1.5"
              />
              {/* 5 Vertex emoji nodes */}
              {FIELDS.map((f) => {
                const rad = ((f.angle - 90) * Math.PI) / 180;
                const x = 110 + Math.cos(rad) * 76;
                const y = 110 + Math.sin(rad) * 76;
                const hasVal = Boolean(compass[f.key]?.trim());
                return (
                  <g
                    key={f.key}
                    onClick={() => setNeedleAngle(f.angle)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r="17"
                      fill={hasVal ? theme.primary : 'var(--theme-glass-strong)'}
                      stroke={theme.primary}
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y + 5}
                      textAnchor="middle"
                      fontSize="14"
                    >
                      {f.emoji}
                    </text>
                  </g>
                );
              })}

              {/* Animated Compass Needle */}
              <motion.g
                initial={false}
                animate={{rotate: needleAngle}}
                transition={{type: 'spring', stiffness: 180, damping: 18}}
                style={{transformOrigin: '110px 110px'}}
              >
                <polygon points="110,58 104,110 116,110" fill={theme.primary} />
                <polygon points="110,162 104,110 116,110" fill="var(--theme-muted)" opacity="0.45" />
                <circle cx="110" cy="110" r="6" fill="var(--theme-glass-strong)" stroke={theme.primary} strokeWidth="2.5" />
              </motion.g>
            </svg>
          </div>
          <p className="text-[11px] text-center mt-1" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'دوس على أي اتجاه عشان الإبرة تتحرك' : 'Focus any field to turn the needle'}
          </p>
        </div>

        {/* 5 Connected Editable Fields */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FIELDS.map((field, idx) => (
            <label
              key={field.key}
              className={`rounded-2xl p-3 space-y-1.5 block transition-all ${
                idx === 4 ? 'sm:col-span-2' : ''
              }`}
              style={{
                backgroundColor: 'var(--theme-soft)',
                border:
                  needleAngle === field.angle
                    ? `1.5px solid ${theme.primary}`
                    : '1.5px solid transparent',
              }}
            >
              <span className="text-xs font-bold flex items-center gap-1.5" style={{color: labelAccent}}>
                <span>{field.emoji}</span>
                <span>{isAr ? field.labelAr : field.labelEn}</span>
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={compass[field.key]}
                  onFocus={() => setNeedleAngle(field.angle)}
                  onChange={(e) => onUpdateCompass({[field.key]: e.target.value})}
                  placeholder={isAr ? field.placeholderAr : field.placeholderEn}
                  className="flex-1 min-h-[38px] rounded-xl px-3 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                />
                {field.key === 'tinyHabit7d' && onAdoptTinyHabit && compass.tinyHabit7d.trim() && (
                  <button
                    type="button"
                    onClick={handleLaunchHabit}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-semibold theme-btn-primary flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{added ? (isAr ? 'اتضافت!' : 'Added!') : isAr ? 'أضفها ليومي' : 'Add to Today'}</span>
                  </button>
                )}
              </div>
            </label>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
