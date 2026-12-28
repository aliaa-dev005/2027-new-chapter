import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Award, Plus, Sparkles, Trash2, X} from 'lucide-react';
import type {Language, StrengthCard, ThemeWorld} from '../types';
import {STRENGTH_FRAMES} from '../data/gamification';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface StrengthsMuseumProps {
  cards: StrengthCard[];
  language: Language;
  todayISO: string;
  theme: ThemeWorld;
  compact?: boolean;
  activeFrameId?: string;
  unlockedShopIds?: string[];
  onEquipFrame?: (frameId: string) => void;
  onAddCard: (card: Omit<StrengthCard, 'id'>) => void;
  onDeleteCard: (id: string) => void;
}

const STRENGTH_PRESETS: Array<{labelAr: string; labelEn: string; emoji: string}> = [
  {labelAr: 'المثابرة', labelEn: 'Perseverance', emoji: '🏔️'},
  {labelAr: 'الفضول', labelEn: 'Curiosity', emoji: '🧭'},
  {labelAr: 'اللطف', labelEn: 'Kindness', emoji: '🤍'},
  {labelAr: 'الإبداع', labelEn: 'Creativity', emoji: '🎨'},
  {labelAr: 'الشجاعة', labelEn: 'Courage', emoji: '🦁'},
  {labelAr: 'الصبر', labelEn: 'Patience', emoji: '🌿'},
  {labelAr: 'الانضباط', labelEn: 'Discipline', emoji: '🎯'},
  {labelAr: 'التعاطف', labelEn: 'Empathy', emoji: '💗'},
];

export const StrengthsMuseum: React.FC<StrengthsMuseumProps> = ({
  cards,
  language,
  todayISO,
  theme,
  compact = false,
  activeFrameId = 'gold',
  unlockedShopIds = [],
  onEquipFrame,
  onAddCard,
  onDeleteCard,
}) => {
  const isAr = language === 'ar';
  const [showModal, setShowModal] = useState(false);
  const [strength, setStrength] = useState('المثابرة');
  const [emoji, setEmoji] = useState('🏔️');
  const [evidence, setEvidence] = useState('');
  const [error, setError] = useState('');

  const displayedCards = compact ? cards.slice(0, 3) : cards;
  const availableFrames = STRENGTH_FRAMES.filter(
    (f) => !f.shopId || unlockedShopIds.includes(f.shopId)
  );
  const activeFrame =
    availableFrames.find((f) => f.id === activeFrameId) ?? STRENGTH_FRAMES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.trim()) {
      setError(isAr ? 'اكتب اسم القوة أولاً.' : 'Enter the strength name first.');
      return;
    }
    if (!evidence.trim() || evidence.trim().length < 6) {
      setError(
        isAr
          ? 'لا قوة بلا دليل! اكتب موقفاً حقيقياً من يومك يثبتها.'
          : 'No strength without evidence! Attach a real-life moment.'
      );
      return;
    }
    onAddCard({
      strength: strength.trim(),
      emoji: emoji.trim() || '🏆',
      evidence: evidence.trim(),
      date: todayISO,
      source: 'manual',
    });
    setEvidence('');
    setError('');
    setShowModal(false);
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
            style={{
              background: 'linear-gradient(135deg, #D4AF37, #B8860B)',
              color: '#FFFFFF',
              boxShadow: '0 6px 16px rgba(212, 175, 55, 0.35)',
            }}
          >
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'متحف الحاجات الحلوة فيك' : 'Museum of Strengths'}
            </h2>
            <p className="text-[11px] font-medium" style={{color: '#9A6F00'}}>
              {isAr ? '«كل لوحة بموقف حقيقي» — عشان تفتكر إنك قدها' : '“No strength without evidence” — every frame holds proof'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setShowModal(true);
          }}
          className="min-h-[40px] px-4 rounded-2xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            background: 'linear-gradient(135deg, #E5BE4E, #B8860B)',
            color: '#1A1A1A',
            boxShadow: '0 6px 18px rgba(212, 175, 55, 0.32)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة قوة بدليلها' : 'Add Strength Card'}</span>
        </button>
      </div>

      {availableFrames.length > 1 && onEquipFrame && (
        <div className="flex flex-wrap items-center gap-1.5">
          {availableFrames.map((fr) => {
            const active = fr.id === activeFrame.id;
            return (
              <button
                key={fr.id}
                type="button"
                onClick={() => onEquipFrame(fr.id)}
                className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                style={{
                  background: active ? fr.borderBg : 'var(--theme-soft)',
                  color: active ? '#0F172A' : 'var(--theme-ink)',
                }}
              >
                <span>{fr.emoji}</span>
                <span>{isAr ? fr.nameAr : fr.nameEn}</span>
              </button>
            );
          })}
        </div>
      )}

      {displayedCards.length === 0 ? (
        <div
          className="rounded-2xl p-6 text-center text-sm"
          style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
        >
          {isAr
            ? 'المتحف فاضي وجاهز لأول لوحة! ضيف موقف حقيقي فخور بيه أو احكي يومك بالصوت.'
            : 'Ready for your first exhibit! Add a strength with real-life evidence or record a journal note.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedCards.map((card, idx) => (
            <motion.article
              key={card.id}
              initial={{opacity: 0, scale: 0.96}}
              animate={{opacity: 1, scale: 1}}
              transition={{delay: idx * 0.04, duration: 0.25}}
              className="group relative rounded-2xl p-[3px]"
              style={{
                background: activeFrame.borderBg,
                boxShadow: activeFrame.shadow,
              }}
            >
              <div
                className="rounded-[13px] h-full p-4 flex flex-col justify-between gap-3 relative"
                style={{backgroundColor: 'var(--theme-glass-strong)'}}
              >
                {/* Decorative corner filigree dots */}
                <span className="absolute top-2 start-2 w-1.5 h-1.5 rounded-full bg-[#C79A2B]/60" />
                <span className="absolute top-2 end-2 w-1.5 h-1.5 rounded-full bg-[#C79A2B]/60" />

                <div className="flex items-start justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-2xl leading-none shrink-0">{card.emoji}</span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold truncate" style={{color: theme.isDark ? activeFrame.accentTextDark : activeFrame.accentTextLight}}>
                        {card.strength}
                      </h3>
                      <div className="text-[10px] tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                        <span>{card.date}</span>
                        {card.source === 'ai' && (
                          <span className="inline-flex items-center gap-0.5 text-[#9A6F00] font-semibold">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card.id)}
                    className="p-1.5 opacity-35 hover:opacity-100 hover:text-rose-500 transition-opacity cursor-pointer"
                    aria-label="Delete strength card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Evidence plaque */}
                <blockquote
                  className="rounded-xl p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'rgba(212, 175, 55, 0.11)',
                    borderInlineStart: '3px solid #C79A2B',
                  }}
                >
                  <div className="text-[10px] font-bold mb-1" style={{color: theme.isDark ? '#F6DC7B' : '#9A6F00'}}>
                    {isAr ? 'الدليل من الواقع:' : 'Real-life evidence:'}
                  </div>
                  {card.evidence}
                </blockquote>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Modal: Add Strength Card with Required Evidence */}
      <ModalPortal open={showModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowModal(false)}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'لوحة جديدة في متحف قواي' : 'New Strength Exhibit'}
                </h3>
                <button type="button" onClick={() => setShowModal(false)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {STRENGTH_PRESETS.map((p) => {
                  const lbl = isAr ? p.labelAr : p.labelEn;
                  const active = strength === lbl;
                  return (
                    <button
                      key={p.labelEn}
                      type="button"
                      onClick={() => {
                        setStrength(lbl);
                        setEmoji(p.emoji);
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: active ? '#D4AF37' : 'var(--theme-soft)',
                        color: active ? '#1A1A1A' : 'var(--theme-ink)',
                      }}
                    >
                      {p.emoji} {lbl}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={emoji}
                  onChange={(e) => setEmoji(e.target.value)}
                  className="w-14 min-h-[44px] rounded-2xl text-center text-xl outline-none"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  maxLength={2}
                />
                <input
                  type="text"
                  required
                  value={strength}
                  onChange={(e) => setStrength(e.target.value)}
                  placeholder={isAr ? 'اسم القوة...' : 'Strength name...'}
                  className="flex-1 min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold block" style={{color: '#9A6F00'}}>
                  {isAr ? 'الدليل من يومك (إلزامي — لا قوة بلا دليل) *' : 'Real-life evidence (required) *'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder={
                    isAr
                      ? 'احكي الموقف الحقيقي اللي ظهرت فيه الميزة دي النهاردة...'
                      : 'Describe the real moment today where you showed this strength...'
                  }
                  className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              {error && <p className="text-xs text-rose-500">{error}</p>}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, #E5BE4E, #B8860B)',
                    color: '#1A1A1A',
                  }}
                >
                  {isAr ? 'تعليق في المتحف' : 'Frame in Museum'}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>
    </motion.section>
  );
};
