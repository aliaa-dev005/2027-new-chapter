import React, {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Check, HeartHandshake, Sparkles} from 'lucide-react';
import type {ArabicTone, Gender, Language, MoodKey, ThemeWorld} from '../types';
import {getReadableAccent} from '../themes';

interface EmotionQuadrantPickerProps {
  currentMood: MoodKey;
  language: Language;
  arabicTone?: ArabicTone;
  gender: Gender;
  theme: ThemeWorld;
  onSelectMood: (mood: MoodKey) => void;
  onSaveSafeSentence: (entry: {text: string; mood: MoodKey; moodEmoji: string}) => void;
}

interface NaturalEmotion {
  id: string;
  labelArF: string;
  labelArM: string;
  labelEn: string;
  emoji: string;
  mood: MoodKey;
  accent: string;
  challenging?: boolean;
}

const NATURAL_EMOTIONS: NaturalEmotion[] = [
  {id: 'happy', labelArF: 'مبسوطة', labelArM: 'مبسوط', labelEn: 'Happy', emoji: '😊', mood: 'joyful', accent: '#10B981'},
  {id: 'calm', labelArF: 'هادية', labelArM: 'هادي', labelEn: 'Calm', emoji: '😌', mood: 'calm', accent: '#0EA5E9'},
  {id: 'excited', labelArF: 'متحمسة', labelArM: 'متحمس', labelEn: 'Excited', emoji: '🤩', mood: 'joyful', accent: '#F59E0B'},
  {id: 'proud', labelArF: 'فخورة', labelArM: 'فخور', labelEn: 'Proud', emoji: '🥳', mood: 'proud', accent: '#8B5CF6'},
  {id: 'anxious', labelArF: 'متوترة', labelArM: 'متوتر', labelEn: 'Anxious', emoji: '😰', mood: 'stressed', accent: '#F97316', challenging: true},
  {id: 'sad', labelArF: 'زعلانة', labelArM: 'زعلان', labelEn: 'Sad', emoji: '😢', mood: 'sad', accent: '#64748B', challenging: true},
  {id: 'tired', labelArF: 'مرهقة', labelArM: 'مرهق', labelEn: 'Tired', emoji: '😴', mood: 'tired', accent: '#6366F1', challenging: true},
  {id: 'distracted', labelArF: 'مشتتة', labelArM: 'مشتت', labelEn: 'Scattered', emoji: '🤯', mood: 'stressed', accent: '#EC4899', challenging: true},
];

const NEED_CHIPS_AR = ['راحة', 'هدوء', 'دعم وتشجيع', 'وضوح', 'وقت لنفسي', 'نوم كويس'];
const NEED_CHIPS_EN = ['Rest', 'Calm', 'Support', 'Clarity', 'Me time', 'Good sleep'];

export const EmotionQuadrantPicker: React.FC<EmotionQuadrantPickerProps> = ({
  currentMood,
  language,
  arabicTone = 'eg',
  gender,
  theme,
  onSelectMood,
  onSaveSafeSentence,
}) => {
  const isAr = language === 'ar';
  const isMsa = arabicTone === 'msa';
  const isF = gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const match = NATURAL_EMOTIONS.find((e) => e.mood === currentMood);
    return match ? match.id : null;
  });
  const [safeOpenManual, setSafeOpenManual] = useState(false);
  const [situation, setSituation] = useState('');
  const [need, setNeed] = useState('');
  const [selfTalk, setSelfTalk] = useState('');
  const [reframed, setReframed] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const selectedEmotion =
    NATURAL_EMOTIONS.find((e) => e.id === selectedId) ??
    NATURAL_EMOTIONS.find((e) => e.mood === currentMood) ??
    NATURAL_EMOTIONS[0];

  const getEmotionLabel = (em: NaturalEmotion) =>
    isAr ? (isF ? em.labelArF : em.labelArM) : em.labelEn;

  const showSafeBuilder = safeOpenManual || Boolean(selectedEmotion.challenging && selectedId);

  const handlePickEmotion = (em: NaturalEmotion) => {
    setSelectedId(em.id);
    setSavedToast(false);
    onSelectMood(em.mood);
    if (em.challenging) {
      setSafeOpenManual(true);
    }
  };

  const handleReframe = () => {
    const raw = selfTalk.trim().replace(/[.!…]+$/g, '');
    if (!raw) return;
    setReframed(isAr ? `${raw}... لسّه! 🌱` : `${raw}... yet! 🌱`);
  };

  const handleSaveSentence = (e: React.FormEvent) => {
    e.preventDefault();
    const feelingWord = getEmotionLabel(selectedEmotion);
    const sit = situation.trim() || (isAr ? 'موقف النهاردة' : "today's situation");
    const nd = need.trim() || (isAr ? (isF ? 'أهدى وأكون لطيفة مع نفسي' : 'أهدى وأكون لطيف مع نفسي') : 'calm and kindness');

    const safeLine = isAr
      ? isMsa
        ? `أشعر بـ ${feelingWord} عندما ${sit} وأحتاج ${nd}.`
        : isF
          ? `أنا حاسة بـ ${feelingWord} لما ${sit} ومحتاجة ${nd}.`
          : `أنا حاسس بـ ${feelingWord} لما ${sit} ومحتاج ${nd}.`
      : `I feel ${feelingWord} when ${sit}, and I need ${nd}.`;
    const fullText = reframed ? `${safeLine}\n${reframed}` : safeLine;

    onSaveSafeSentence({
      text: fullText,
      mood: selectedEmotion.mood,
      moodEmoji: selectedEmotion.emoji,
    });
    setSituation('');
    setNeed('');
    setSelfTalk('');
    setReframed('');
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold">
            {isAr
              ? isMsa
                ? isF
                  ? 'كيف تشعرين الآن؟'
                  : 'كيف تشعر الآن؟'
                : isF
                  ? 'حاسة بإيه النهاردة؟'
                  : 'حاسس بإيه النهاردة؟'
              : 'How are you feeling right now?'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setSafeOpenManual((v) => !v)}
          className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          style={{
            backgroundColor: showSafeBuilder ? `rgba(${theme.primaryRgb}, 0.16)` : 'var(--theme-soft)',
            color: showSafeBuilder ? labelAccent : 'var(--theme-muted)',
          }}
        >
          <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'جملة الأمان' : 'Safe Sentence'}</span>
        </button>
      </div>

      {/* Simple, Natural 8-Emotion Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {NATURAL_EMOTIONS.map((em) => {
          const isActive = selectedId === em.id || (!selectedId && currentMood === em.mood && NATURAL_EMOTIONS.find((x) => x.mood === currentMood)?.id === em.id);
          return (
            <motion.button
              key={em.id}
              type="button"
              whileTap={{scale: 0.94}}
              onClick={() => handlePickEmotion(em)}
              className="min-h-[60px] px-1.5 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all"
              style={{
                backgroundColor: isActive ? em.accent : 'var(--theme-soft)',
                color: isActive ? '#FFFFFF' : 'var(--theme-ink)',
                boxShadow: isActive ? `0 6px 16px ${em.accent}44` : 'none',
              }}
            >
              <span className="text-xl leading-none" aria-hidden="true">{em.emoji}</span>
              <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                {getEmotionLabel(em)}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Optional Safe Sentence Builder ("أنا حاسة بـ ... لما ... ومحتاجة ...") + "...لسّه" Reframer */}
      <AnimatePresence>
        {showSafeBuilder && (
          <motion.form
            onSubmit={handleSaveSentence}
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            className="overflow-hidden"
          >
            <div
              className="rounded-2xl p-3.5 sm:p-4 space-y-3 mt-1"
              style={{
                backgroundColor: 'var(--theme-glass-strong)',
                border: `1.5px solid ${selectedEmotion.accent}55`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{color: selectedEmotion.accent}}>
                  <HeartHandshake className="w-4 h-4" />
                  <span>{isAr ? 'جملة الأمان (اختياري)' : 'Safe Sentence Builder (Optional)'}</span>
                </div>
                {savedToast && (
                  <span className="text-[11px] font-semibold flex items-center gap-1" style={{color: '#10B981'}}>
                    <Check className="w-3.5 h-3.5" />
                    {isAr ? 'اتحفظت في يومياتك!' : 'Saved to journal!'}
                  </span>
                )}
              </div>

              <div className="text-xs sm:text-sm leading-relaxed flex flex-wrap items-center gap-1.5">
                <span className="font-medium">
                  {isAr ? (isMsa ? 'أشعر بـ' : isF ? 'أنا حاسة بـ' : 'أنا حاسس بـ') : 'I feel'}
                </span>
                <span
                  className="px-2.5 py-1 rounded-lg font-bold text-xs"
                  style={{backgroundColor: `${selectedEmotion.accent}22`, color: selectedEmotion.accent}}
                >
                  {selectedEmotion.emoji} {getEmotionLabel(selectedEmotion)}
                </span>
                <span className="font-medium">{isAr ? (isMsa ? 'عندما' : 'لما') : 'when'}</span>
                <input
                  type="text"
                  value={situation}
                  onChange={(e) => setSituation(e.target.value)}
                  placeholder={isAr ? (isMsa ? 'الموقف...' : 'حصل إيه...') : 'situation...'}
                  className="flex-1 min-w-[120px] rounded-lg px-2.5 py-1 text-xs outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                <span className="font-medium">
                  {isAr ? (isMsa ? 'وأحتاج' : isF ? 'ومحتاجة' : 'ومحتاج') : 'and I need'}
                </span>
                <input
                  type="text"
                  value={need}
                  onChange={(e) => setNeed(e.target.value)}
                  placeholder={isAr ? (isMsa ? 'الاحتياج...' : 'إيه اللي هيريحك...') : 'need...'}
                  className="flex-1 min-w-[110px] rounded-lg px-2.5 py-1 text-xs outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(isAr ? NEED_CHIPS_AR : NEED_CHIPS_EN).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setNeed(chip)}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-medium cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* "...لسّه" Reframer */}
              <div className="pt-2 border-t space-y-2" style={{borderColor: 'var(--theme-hairline)'}}>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={selfTalk}
                    onChange={(e) => setSelfTalk(e.target.value)}
                    placeholder={
                      isAr
                        ? 'فكرة مضايقاك؟ اكتبها وهنضيف «...لسّه»'
                        : 'Reframe self-talk by adding "...yet"'
                    }
                    className="flex-1 min-h-[36px] rounded-xl px-3 text-xs outline-none"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  />
                  <button
                    type="button"
                    onClick={handleReframe}
                    className="min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? '+ ...لسّه' : '+ ...yet'}</span>
                  </button>
                </div>
                {reframed && (
                  <div
                    className="rounded-xl px-3 py-2 text-xs font-bold"
                    style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                  >
                    {reframed}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full min-h-[38px] rounded-xl text-xs font-semibold theme-btn-primary cursor-pointer"
              >
                {isAr
                  ? isMsa
                    ? 'حفظ جملة الأمان في يومياتي'
                    : 'احفظ الجملة دي في يومياتي 💛'
                  : 'Save Safe Sentence to Journal'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
};
