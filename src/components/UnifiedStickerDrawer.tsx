import React, {useRef, useState} from 'react';
import {ImagePlus, Loader2, Scissors, Sticker, Trash2, X} from 'lucide-react';
import type {CustomStickerItem, ThemeWorld} from '../types';
import {extractStickersFromSheet} from '../utils/stickerCutter';

interface UnifiedStickerDrawerProps {
  unlockedStickers: string[];
  customStickers?: CustomStickerItem[];
  theme: ThemeWorld;
  isAr: boolean;
  onSelectEmoji: (emoji: string) => void;
  onSelectCustomSticker: (item: CustomStickerItem) => void;
  onAddCustomStickers?: (dataUrls: string[]) => string[];
  onRemoveCustomSticker?: (id: string) => void;
  onClose?: () => void;
  compact?: boolean;
  titleAr?: string;
  titleEn?: string;
}

/**
 * Shared Sticker Library used identically inside Flipbook Journal,
 * Study Passport Cover, and Vision Board so unlocked Spark Shop stickers,
 * uploaded ready-made stickers, and cut-out sheet items are available everywhere.
 */
export const UnifiedStickerDrawer: React.FC<UnifiedStickerDrawerProps> = ({
  unlockedStickers,
  customStickers = [],
  theme,
  isAr,
  onSelectEmoji,
  onSelectCustomSticker,
  onAddCustomStickers,
  onRemoveCustomSticker,
  onClose,
  compact = false,
  titleAr = 'مكتبة الملصقات الموحدة',
  titleEn = 'Unified Sticker Library',
}) => {
  const directInputRef = useRef<HTMLInputElement | null>(null);
  const sheetInputRef = useRef<HTMLInputElement | null>(null);
  const [cutting, setCutting] = useState(false);
  const [msg, setMsg] = useState('');

  const handleDirectUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onAddCustomStickers) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 420;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onAddCustomStickers([canvas.toDataURL('image/png')]);
        } else {
          onAddCustomStickers([dataUrl]);
        }
        setMsg(isAr ? 'تمت إضافة الستيكر ومشاركته في كل الأقسام ✨' : 'Sticker added & shared everywhere ✨');
      };
      img.onerror = () => {
        onAddCustomStickers([dataUrl]);
        setMsg(isAr ? 'تمت إضافة الستيكر ومشاركته في كل الأقسام ✨' : 'Sticker added & shared everywhere ✨');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onAddCustomStickers) return;
    setCutting(true);
    setMsg('');
    try {
      const extracted = await extractStickersFromSheet(file, {threshold: 44});
      if (extracted.length === 0) {
        setMsg(
          isAr
            ? 'استخدم صورة بخلفية سادة أفتح عشان نفصل الستيكرات بوضوح ✂️'
            : 'Try a sheet with a lighter solid background for cleaner cuts ✂️'
        );
        return;
      }
      onAddCustomStickers(extracted.map((x) => x.dataUrl));
      setMsg(
        isAr
          ? `تم قص ${extracted.length} ملصق وحفظهم لكل الأقسام ✨`
          : `Cut ${extracted.length} stickers and shared them everywhere ✨`
      );
    } catch {
      setMsg(isAr ? 'حصلت مشكلة في قراءة الصورة.' : 'Could not read that sticker sheet.');
    } finally {
      setCutting(false);
    }
  };

  return (
    <div
      className={`rounded-2xl ${compact ? 'p-3' : 'p-3.5'} space-y-3`}
      style={{
        backgroundColor: 'var(--theme-glass-strong)',
        border: `1.5px solid rgba(${theme.primaryRgb}, 0.28)`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold min-w-0">
          <Sticker className="w-4 h-4 shrink-0" style={{color: theme.primary}} />
          <span className="truncate">{isAr ? titleAr : titleEn}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onAddCustomStickers && (
            <>
              <input
                ref={directInputRef}
                type="file"
                accept="image/*"
                onChange={handleDirectUpload}
                className="hidden"
              />
              <input
                ref={sheetInputRef}
                type="file"
                accept="image/*"
                onChange={handleSheetUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => directInputRef.current?.click()}
                className="min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`, color: theme.primary}}
                title={isAr ? 'رفع ستيكر جاهز' : 'Upload sticker'}
              >
                <ImagePlus className="w-3 h-3" />
                <span>{isAr ? '+ ستيكر' : '+ Sticker'}</span>
              </button>
              <button
                type="button"
                disabled={cutting}
                onClick={() => sheetInputRef.current?.click()}
                className="min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-55"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                title={isAr ? 'قص ورقة ستيكرات' : 'Cut sticker sheet'}
              >
                {cutting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Scissors className="w-3 h-3" />}
                <span>{isAr ? 'قص شيت' : 'Cut Sheet'}</span>
              </button>
            </>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {msg && (
        <p className="text-[11px] font-semibold" style={{color: theme.primary}}>
          {msg}
        </p>
      )}

      {/* Custom Uploaded & Cut-Out Stickers */}
      {customStickers.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? `ملصقاتي الخاصة والمقصوصة (${customStickers.length})`
              : `My Custom & Cut-Out Stickers (${customStickers.length})`}
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto no-scrollbar">
            {customStickers.map((item) => (
              <div key={item.id} className="relative group">
                <button
                  type="button"
                  onClick={() => onSelectCustomSticker(item)}
                  className="w-12 h-12 rounded-xl p-1 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: 'var(--theme-soft)',
                    border: '1px solid var(--theme-hairline)',
                  }}
                >
                  <img
                    src={item.dataUrl}
                    alt=""
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />
                </button>
                {onRemoveCustomSticker && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveCustomSticker(item.id);
                    }}
                    aria-label={isAr ? 'حذف الملصق' : 'Delete sticker'}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute -top-1 -end-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unlocked Spark Shop & Default Emoji Stickers */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? `ملصقات المتجر المفتوحة (${unlockedStickers.length})`
            : `Unlocked Shop Stickers (${unlockedStickers.length})`}
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto no-scrollbar">
          {unlockedStickers.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelectEmoji(emoji)}
              className="w-9 h-9 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
