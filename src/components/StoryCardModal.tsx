import React, {useRef, useState} from 'react';
import {motion} from 'framer-motion';
import html2canvas from 'html2canvas';
import {Download, Loader2, Share2, X} from 'lucide-react';
import type {Language, ThemeWorld, WallpaperOption} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

export interface StoryCardData {
  kind: 'monthly' | 'year' | 'passport';
  badge: string;
  heroEmoji: string;
  title: string;
  subtitle: string;
  stats: Array<{label: string; value: string; emoji?: string}>;
  highlights?: string[];
  footerNote?: string;
}

interface StoryCardModalProps {
  open: boolean;
  onClose: () => void;
  card: StoryCardData | null;
  theme: ThemeWorld;
  wallpaper: WallpaperOption;
  customWallpaperDataUrl?: string;
  language: Language;
  userName?: string;
  unlockedStickers?: string[];
}

export const StoryCardModal: React.FC<StoryCardModalProps> = ({
  open,
  onClose,
  card,
  theme,
  wallpaper,
  customWallpaperDataUrl,
  language,
  userName,
  unlockedStickers = ['✨', '💛', '🌸', '☀️', '🍀'],
}) => {
  const isAr = language === 'ar';
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [placedStickers, setPlacedStickers] = useState<
    Array<{id: string; emoji: string; x: number; y: number; rotate: number}>
  >([]);

  const handleStampSticker = (emoji: string) => {
    setPlacedStickers((prev) => [
      ...prev.slice(-11),
      {
        id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        emoji,
        x: 12 + Math.floor(Math.random() * 76),
        y: 12 + Math.floor(Math.random() * 74),
        rotate: Math.floor(Math.random() * 30) - 15,
      },
    ]);
  };

  const bgImageSrc = customWallpaperDataUrl || (wallpaper.type === 'image' ? wallpaper.imageUrl : undefined);
  const isDarkTheme = theme.isDark;
  const surfaceBg = isDarkTheme ? 'rgba(20, 8, 48, 0.72)' : 'rgba(255, 255, 255, 0.80)';
  const surfaceSoft = isDarkTheme ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)';
  const textColor = isDarkTheme ? '#F8F4FF' : '#16161A';
  const mutedColor = isDarkTheme ? '#D6C9F5' : '#4B5563';
  const accentColor = !isDarkTheme && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const handleDownload = async () => {
    if (!cardRef.current || !card || downloading) return;
    setDownloading(true);
    setStatusMsg('');
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: theme.canvas,
        logging: false,
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `2027-new-chapter-${card.kind}-story.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setStatusMsg(isAr ? 'تم حفظ الصورة بجودة عالية ✨' : 'Story PNG saved ✨');
      window.setTimeout(() => setStatusMsg(''), 3500);
    } catch {
      setStatusMsg(
        isAr
          ? 'تعذّر تصدير الصورة حالياً — حاول مرة أخرى.'
          : 'Could not export image — please try again.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ModalPortal open={Boolean(open && card)}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className={MODAL_BACKDROP_CLASS}
        onClick={onClose}
      >
        <motion.div
          initial={{scale: 0.93, y: 16, opacity: 0}}
          animate={{scale: 1, y: 0, opacity: 1}}
          exit={{scale: 0.95, y: 10, opacity: 0}}
          transition={{type: 'spring', stiffness: 320, damping: 28}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} rounded-3xl p-4 sm:p-5 w-full max-w-sm space-y-4`}
        >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <Share2 className="w-4 h-4" style={{color: accentColor}} />
                <span>{isAr ? 'بطاقة ستوري 9:16 ✨' : '9:16 Story Card ✨'}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 9:16 Vertical Aesthetic Card (Explicit safe colors for html2canvas) */}
            {card && (
            <>
            <div className="flex justify-center">
              <div
                ref={cardRef}
                dir={isAr ? 'rtl' : 'ltr'}
                style={{
                  position: 'relative',
                  width: 315,
                  height: 560,
                  borderRadius: 28,
                  overflow: 'hidden',
                  background: wallpaper.backgroundCss,
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.28)',
                  fontFamily: isAr ? '"Readex Pro", "Plus Jakarta Sans", sans-serif' : '"Plus Jakarta Sans", sans-serif',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 20,
                  boxSizing: 'border-box',
                }}
              >
                {/* Background Wallpaper Image */}
                {bgImageSrc && (
                  <img
                    src={bgImageSrc}
                    alt=""
                    crossOrigin="anonymous"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                )}

                {/* Subtle Gradient Scrim */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `linear-gradient(180deg, ${isDarkTheme ? 'rgba(18,0,47,0.34)' : 'rgba(255,255,255,0.18)'} 0%, ${isDarkTheme ? 'rgba(18,0,47,0.58)' : 'rgba(0,0,0,0.22)'} 100%)`,
                  }}
                />

                {/* Top Branding Header */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      backgroundColor: surfaceBg,
                      color: accentColor,
                      borderRadius: 999,
                      padding: '6px 12px',
                      fontSize: 11,
                      fontWeight: 700,
                      border: `1px solid ${theme.primary}`,
                    }}
                  >
                    {card.badge}
                  </div>
                  <div
                    style={{
                      backgroundColor: surfaceBg,
                      color: textColor,
                      borderRadius: 999,
                      padding: '6px 10px',
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                    dir="ltr"
                  >
                    {theme.emojis[0]} 2027
                  </div>
                </div>

                {/* Main Frosted Glass Centerpiece */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    backgroundColor: surfaceBg,
                    borderRadius: 24,
                    padding: '22px 18px',
                    border: `1.5px solid rgba(255, 255, 255, ${isDarkTheme ? '0.24' : '0.8'})`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    textAlign: 'center',
                  }}
                >
                  <div style={{fontSize: 42, lineHeight: 1}}>{card.heroEmoji}</div>

                  <div style={{display: 'flex', flexDirection: 'column', gap: 4}}>
                    <div
                      style={{
                        fontFamily: isAr ? '"Amiri", "Readex Pro", serif' : '"Playfair Display", serif',
                        fontSize: 23,
                        fontWeight: 700,
                        lineHeight: 1.35,
                        color: textColor,
                      }}
                    >
                      {card.title}
                    </div>
                    <div style={{fontSize: 12, color: mutedColor, lineHeight: 1.4}}>
                      {card.subtitle}
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: card.stats.length === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
                      gap: 8,
                    }}
                  >
                    {card.stats.map((st, idx) => (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: surfaceSoft,
                          borderRadius: 14,
                          padding: '10px 6px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 2,
                          border: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.06)'}`,
                        }}
                      >
                        {st.emoji && <span style={{fontSize: 16, lineHeight: 1.1}}>{st.emoji}</span>}
                        <span
                          style={{
                            fontSize: 16,
                            fontWeight: 800,
                            color: accentColor,
                            lineHeight: 1.2,
                          }}
                        >
                          {st.value}
                        </span>
                        <span style={{fontSize: 10, color: mutedColor, lineHeight: 1.25}}>
                          {st.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Optional Highlights */}
                  {card.highlights && card.highlights.length > 0 && (
                    <div
                      style={{
                        backgroundColor: surfaceSoft,
                        borderRadius: 14,
                        padding: '10px 12px',
                        textAlign: isAr ? 'right' : 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      {card.highlights.slice(0, 3).map((hl, idx) => (
                        <div
                          key={idx}
                          style={{
                            fontSize: 11,
                            color: textColor,
                            lineHeight: 1.35,
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 6,
                          }}
                        >
                          <span style={{color: accentColor}}>✦</span>
                          <span>{hl}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {card.footerNote && (
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: accentColor,
                        lineHeight: 1.45,
                      }}
                    >
                      {card.footerNote}
                    </div>
                  )}
                </div>

                {/* Bottom Signature Branding */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    backgroundColor: surfaceBg,
                    borderRadius: 18,
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    border: `1px solid ${isDarkTheme ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.75)'}`,
                  }}
                >
                  <div
                    style={{
                      fontFamily: '"Playfair Display", Georgia, serif',
                      fontSize: 13,
                      fontWeight: 700,
                      color: textColor,
                    }}
                    dir="ltr"
                  >
                    2027: A New Chapter
                  </div>
                  <div style={{fontSize: 11, fontWeight: 600, color: accentColor}}>
                    {userName?.trim() ? userName.trim() : theme.emojis[1]}
                  </div>
                </div>
                {/* Stamped Stickers rendered inside cardRef so html2canvas exports them */}
                {placedStickers.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => setPlacedStickers((prev) => prev.filter((p) => p.id !== stk.id))}
                    title={isAr ? 'دوس لحذف الستيكر' : 'Tap to remove'}
                    style={{
                      position: 'absolute',
                      left: `${stk.x}%`,
                      top: `${stk.y}%`,
                      fontSize: 30,
                      lineHeight: 1,
                      transform: `translate(-50%, -50%) rotate(${stk.rotate}deg)`,
                      zIndex: 6,
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {stk.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Unlocked Sticker Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                <span>{isAr ? 'زيّن الستوري بستيكراتك ✨' : 'Decorate with unlocked stickers ✨'}</span>
                {placedStickers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPlacedStickers([])}
                    className="text-rose-500 cursor-pointer hover:underline"
                  >
                    {isAr ? 'مسح الكل' : 'Clear'}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unlockedStickers.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleStampSticker(emoji)}
                    className="w-9 h-9 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            </>
            )}

            {statusMsg && (
              <p className="text-center text-xs font-medium" style={{color: accentColor}}>
                {statusMsg}
              </p>
            )}

            {/* Download PNG Button */}
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="w-full min-h-[46px] rounded-2xl text-sm font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>
                {downloading
                  ? isAr
                    ? 'جاري تجهيز الصورة...'
                    : 'Generating PNG...'
                  : isAr
                    ? 'حفظ الصورة (Download PNG)'
                    : 'Download PNG'}
              </span>
            </button>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
