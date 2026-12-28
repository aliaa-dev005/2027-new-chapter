import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {Award, Check, Gift, Lock, ShoppingBag, Sparkles} from 'lucide-react';
import type {AppState, ThemeWorld} from '../types';
import {
  REWARD_SHOP_ITEMS,
  SECRET_BADGES,
  TIER_META,
  computeBadges,
  computeProgression,
  computeUnlockedSecrets,
  type ShopItemCategory,
} from '../data/gamification';

interface BadgesAndShopCardProps {
  state: AppState;
  theme: ThemeWorld;
  onPurchaseShopItem: (itemId: string, cost: number) => boolean;
  onEquipStrengthFrame: (frameId: string) => void;
  onEquipJournalSticker: (sticker?: string) => void;
  onUnlockInsightsEarly: () => void;
}

export const BadgesAndShopCard: React.FC<BadgesAndShopCardProps> = ({
  state,
  theme,
  onPurchaseShopItem,
  onEquipStrengthFrame,
  onEquipJournalSticker,
  onUnlockInsightsEarly,
}) => {
  const isAr = state.language === 'ar';
  const [tab, setTab] = useState<'badges' | 'shop' | 'journey'>('badges');
  const [shopFilter, setShopFilter] = useState<'all' | ShopItemCategory>('all');
  const [feedback, setFeedback] = useState('');

  const badges = useMemo(() => computeBadges(state), [state]);
  const unlockedSecretDefs = useMemo(() => computeUnlockedSecrets(state), [state]);
  const unlockedSecretIds = useMemo(() => new Set(unlockedSecretDefs.map((s) => s.id)), [unlockedSecretDefs]);
  const progression = useMemo(() => computeProgression(state), [state]);

  const handleBuy = (itemId: string, cost: number, name: string, frameId?: string) => {
    const ok = onPurchaseShopItem(itemId, cost);
    if (ok) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: {y: 0.65},
        colors: [theme.primary, '#FBBF24', '#34D399', '#FFFFFF'],
      });
      if (frameId) onEquipStrengthFrame(frameId);
      setFeedback(isAr ? `تم فتح «${name}» بنجاح!` : `Unlocked "${name}"!`);
      window.setTimeout(() => setFeedback(''), 3200);
    } else {
      setFeedback(
        isAr
          ? `تحتاج ${cost} شرارة (رصيدك الحالي ${state.sparks} ✨)`
          : `You need ${cost} Sparks (current balance: ${state.sparks} ✨)`
      );
      window.setTimeout(() => setFeedback(''), 3200);
    }
  };

  const filteredShop =
    shopFilter === 'all' ? REWARD_SHOP_ITEMS : REWARD_SHOP_ITEMS.filter((i) => i.category === shopFilter);

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-5"
    >
      {/* Header + Spark Balance */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Award className="w-5 h-5" style={{color: theme.primary}} />
            <span>{isAr ? 'الأوسمة ومتجر المكافآت' : 'Badges & Cozy Shop'}</span>
          </h2>
          <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'اربح شرارات الإنجاز بلطف — بدون أي عقوبة أو خصم في أيام الراحة.'
              : 'Earn Sparks gently for showing up — zero point loss on rest days.'}
          </p>
        </div>

        <div
          className="px-4 py-2 rounded-2xl flex items-center gap-2 font-bold text-sm tabular-nums"
          style={{
            background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            color: theme.onPrimary,
            boxShadow: `0 6px 18px rgba(${theme.primaryRgb}, 0.28)`,
          }}
        >
          <Sparkles className="w-4 h-4" />
          <span>{state.sparks.toLocaleString()}</span>
          <span className="text-xs font-medium opacity-90">{isAr ? 'شرارة' : 'Sparks'}</span>
        </div>
      </div>

      {/* Main Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
        {(
          [
            {id: 'badges', labelAr: 'الأوسمة', labelEn: 'Badges', icon: Award},
            {id: 'shop', labelAr: 'المتجر', labelEn: 'Shop', icon: ShoppingBag},
            {id: 'journey', labelAr: 'الاكتشافات', labelEn: 'Unlocks', icon: Gift},
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              style={{
                backgroundColor: active ? theme.primary : 'transparent',
                color: active ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isAr ? item.labelAr : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-center"
          style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`, color: theme.primary}}
        >
          {feedback}
        </div>
      )}

      <AnimatePresence mode="wait">
        {tab === 'badges' && (
          <motion.div
            key="badges"
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-5"
          >
            {/* Multi-Tiered Progressive Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {badges.map((b) => {
                const tm = TIER_META[b.tier];
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl p-4 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      border: `1px solid ${b.tier > 0 ? tm.color + '55' : 'var(--theme-hairline)'}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                          style={{backgroundColor: tm.bg}}
                        >
                          {b.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {isAr ? b.nameAr : b.nameEn}
                          </div>
                          <div className="text-[11px] flex items-center gap-1.5" style={{color: tm.color}}>
                            <span>{tm.emoji}</span>
                            <span className="font-semibold">{isAr ? tm.labelAr : tm.labelEn}</span>
                            <span className="opacity-50">·</span>
                            <span className="tabular-nums" style={{color: 'var(--theme-muted)'}}>
                              {b.value.toLocaleString()}
                              {b.nextThreshold ? ` / ${b.nextThreshold.toLocaleString()}` : ''} {isAr ? b.unitAr : b.unitEn}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? b.descAr : b.descEn}
                    </p>

                    {/* Tier Progress Bar */}
                    <div className="space-y-1">
                      <div className="h-2 rounded-full overflow-hidden bg-black/10 dark:bg-white/10">
                        <motion.div
                          initial={{width: 0}}
                          animate={{width: `${b.pctToNext}%`}}
                          transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
                          className="h-full rounded-full"
                          style={{
                            background:
                              b.tier === 4
                                ? 'linear-gradient(90deg, #06B6D4, #A855F7)'
                                : `linear-gradient(90deg, ${tm.color === '#94A3B8' ? theme.primary : tm.color}, ${theme.primary})`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] opacity-75">
                        <span>🥉 {b.thresholds[0]} · 🥈 {b.thresholds[1]} · 🥇 {b.thresholds[2]} · 💎 {b.thresholds[3]}</span>
                        <span className="tabular-nums font-semibold">{b.pctToNext}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hidden Mystery Easter Egg Badges */}
            <div className="space-y-2.5 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
              <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
                <span>🥚</span>
                <span>
                  {isAr ? 'أوسمة سرّية مخفية' : 'Hidden Secret Badges'} ({unlockedSecretDefs.length} / {SECRET_BADGES.length})
                </span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SECRET_BADGES.map((sb) => {
                  const unlocked = unlockedSecretIds.has(sb.id);
                  return (
                    <div
                      key={sb.id}
                      className="rounded-2xl p-3 flex items-center gap-3"
                      style={{
                        backgroundColor: unlocked ? `rgba(${theme.primaryRgb}, 0.12)` : 'var(--theme-soft)',
                        border: unlocked ? `1px solid rgba(${theme.primaryRgb}, 0.35)` : '1px dashed var(--theme-hairline)',
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                        style={{
                          backgroundColor: unlocked ? 'var(--theme-glass-strong)' : 'rgba(15,23,42,0.12)',
                          filter: unlocked ? 'none' : 'grayscale(1)',
                          opacity: unlocked ? 1 : 0.6,
                        }}
                      >
                        {unlocked ? sb.emoji : '❓'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold">
                          {unlocked ? (isAr ? sb.nameAr : sb.nameEn) : '???'}
                        </div>
                        <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                          {unlocked
                            ? isAr ? sb.unlockedDescAr : sb.unlockedDescEn
                            : isAr ? sb.hintAr : sb.hintEn}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'shop' && (
          <motion.div
            key="shop"
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-4"
          >
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {id: 'all', ar: 'الكل', en: 'All'},
                  {id: 'sticker', ar: 'ملصقات اليوميات', en: 'Stickers'},
                  {id: 'frame', ar: 'إطارات القوى', en: 'Frames'},
                  {id: 'vip_dest', ar: 'وجهات VIP', en: 'VIP Routes'},
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setShopFilter(f.id)}
                  className="min-h-[34px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: shopFilter === f.id ? theme.primary : 'var(--theme-soft)',
                    color: shopFilter === f.id ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {isAr ? f.ar : f.en}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredShop.map((item) => {
                const owned = state.unlockedShopIds.includes(item.id);
                const equippedFrame = item.frameId && state.activeStrengthFrame === item.frameId;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl p-4 flex flex-col justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      border: owned ? `1px solid rgba(${theme.primaryRgb}, 0.4)` : '1px solid var(--theme-hairline)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                        style={{
                          background: item.gradient || 'var(--theme-glass-strong)',
                        }}
                      >
                        {item.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold">{isAr ? item.nameAr : item.nameEn}</div>
                        <p className="text-[11px] leading-snug" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? item.descAr : item.descEn}
                        </p>
                        {item.stickers && (
                          <div className="flex items-center gap-1 mt-1.5 text-base">
                            {item.stickers.map((st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={!owned}
                                onClick={() => onEquipJournalSticker(st)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-default"
                                style={{
                                  backgroundColor:
                                    owned && state.activeJournalSticker === st
                                      ? theme.primary
                                      : 'var(--theme-glass-strong)',
                                }}
                                title={owned ? (isAr ? 'اختر هذا الملصق ليومياتك' : 'Select sticker') : undefined}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end">
                      {owned ? (
                        item.frameId ? (
                          <button
                            type="button"
                            onClick={() => onEquipStrengthFrame(item.frameId!)}
                            className="min-h-[34px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            style={{
                              backgroundColor: equippedFrame ? theme.primary : 'var(--theme-glass-strong)',
                              color: equippedFrame ? theme.onPrimary : 'var(--theme-ink)',
                            }}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {equippedFrame
                                ? isAr ? 'مُفعّل الآن' : 'Equipped'
                                : isAr ? 'تفعيل الإطار' : 'Equip Frame'}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs font-bold flex items-center gap-1" style={{color: theme.primary}}>
                            <Check className="w-3.5 h-3.5" />
                            {isAr ? 'مملوك ✨' : 'Unlocked ✨'}
                          </span>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuy(item.id, item.cost, isAr ? item.nameAr : item.nameEn, item.frameId)}
                          className="min-h-[36px] px-4 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{item.cost}</span>
                          <span>{isAr ? 'شرارة' : 'Sparks'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {tab === 'journey' && (
          <motion.div
            key="journey"
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            className="space-y-3"
          >
            {[
              {
                id: 'smart-insights-radar',
                emoji: '🔮',
                titleAr: 'رادار الأنماط الذكية (اليوم 14 / الشهر 2)',
                titleEn: 'Smart Pattern Insights Radar (Day 14 / Month 2)',
                descAr: 'تحليل ذكي للعلاقات الخفية بين عاداتك ومزاجك وبطارية طاقتك.',
                descEn: 'AI discovers positive correlations across habits, mood & battery.',
                unlocked: progression.smartInsightsUnlocked,
                progressLabel: `${Math.min(14, progression.activeDays)} / 14 ${isAr ? 'يوم نشط' : 'active days'}`,
                canPeek: !progression.smartInsightsUnlocked,
              },
              {
                id: 'month-3-seasonal',
                emoji: '🌸',
                titleAr: 'مفاجأة الشهر الثالث: ملصقات وإطار موسمي',
                titleEn: 'Month 3 Milestone: Seasonal Stickers & Frame',
                descAr: 'ملصقات موسمية خاصة وإطار جواز سفر جديد بعد 30 يوماً نشطاً.',
                descEn: 'Special seasonal sticker & passport frame after 30 active days.',
                unlocked: progression.month3Unlocked,
                progressLabel: `${Math.min(30, progression.activeDays)} / 30 ${isAr ? 'يوم نشط' : 'active days'}`,
                canPeek: false,
              },
              {
                id: 'month-6-midchapter',
                emoji: '📖',
                titleAr: 'مفاجأة الشهر السادس: مراجعة منتصف الشابتر',
                titleEn: 'Month 6 Milestone: Mid-Chapter Review Card',
                descAr: 'بطاقة احتفال شاملة تلخّص رحلتك في أول 6 شهور داخل صفحة سنتك.',
                descEn: 'A celebratory Mid-Chapter Review card unlocked in My Year.',
                unlocked: progression.month6Unlocked,
                progressLabel: `${Math.min(60, progression.activeDays)} / 60 ${isAr ? 'يوم نشط' : 'active days'}`,
                canPeek: false,
              },
            ].map((m) => (
              <div
                key={m.id}
                className="rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap"
                style={{
                  backgroundColor: m.unlocked ? `rgba(${theme.primaryRgb}, 0.12)` : 'var(--theme-soft)',
                  border: `1px solid ${m.unlocked ? `rgba(${theme.primaryRgb}, 0.35)` : 'var(--theme-hairline)'}`,
                }}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{backgroundColor: 'var(--theme-glass-strong)'}}>
                    {m.unlocked ? m.emoji : <Lock className="w-4 h-4 opacity-55" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold">{isAr ? m.titleAr : m.titleEn}</div>
                    <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? m.descAr : m.descEn}
                    </p>
                    <div className="text-[10px] font-semibold mt-1 tabular-nums" style={{color: m.unlocked ? theme.primary : 'var(--theme-muted)'}}>
                      {m.unlocked ? (isAr ? 'تم الفتح ✨' : 'Unlocked ✨') : m.progressLabel}
                    </div>
                  </div>
                </div>
                {m.canPeek && (
                  <button
                    type="button"
                    onClick={onUnlockInsightsEarly}
                    className="min-h-[34px] px-3 rounded-xl text-[11px] font-bold cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: theme.primary}}
                  >
                    {isAr ? 'افتح مبكراً' : 'Unlock early'}
                  </button>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
};
