import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {ScrapTransformItem} from './ScrapTransformItem';
import {apiFetch} from '../utils/apiKeys';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Eraser,
  HelpCircle,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  Minus,
  Move,
  PenLine,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import {extractStickersFromSheet} from '../utils/stickerCutter';
import {JournalDoodleLayer} from './JournalDoodleLayer';
import {JournalPinModal, JournalPinPrompt} from './JournalPinGate';
import type {
  AppState,
  DoodleStroke,
  JournalEntry,
  JournalLockConfig,
  JournalPaperStyle,
  JournalPhoto,
  JournalTextBlock,
  MoodKey,
  PhotoFrameStyle,
  PlacedSticker,
  ThemeWorld,
} from '../types';
import {MOOD_META, getReadableAccent} from '../themes';

const JOURNAL_FONT_GROUPS: Array<{
  id: 'playful' | 'aesthetic';
  titleAr: string;
  titleEn: string;
  fonts: Array<{label: string; family: string; lang: 'ar' | 'en'}>;
}> = [
  {
    id: 'playful',
    titleAr: 'خطوط مبهجة (Crazy / Playful) 🎉',
    titleEn: 'Playful / Crazy Fonts 🎉',
    fonts: [
      {label: 'Marhey · مرحى', family: "'Marhey', cursive", lang: 'ar'},
      {label: 'Lalezar · لاليزار', family: "'Lalezar', cursive", lang: 'ar'},
      {label: 'Rakkas · رقّاص', family: "'Rakkas', cursive", lang: 'ar'},
      {label: 'Rubik Bubbles', family: "'Rubik Bubbles', cursive", lang: 'en'},
      {label: 'Permanent Marker', family: "'Permanent Marker', cursive", lang: 'en'},
      {label: 'Fredoka', family: "'Fredoka', sans-serif", lang: 'en'},
    ],
  },
  {
    id: 'aesthetic',
    titleAr: 'خطوط كتابة يدوية (Aesthetic / Handwritten) ✒️',
    titleEn: 'Aesthetic / Handwritten Fonts ✒️',
    fonts: [
      {label: 'Aref Ruqaa · رقعة', family: "'Aref Ruqaa', serif", lang: 'ar'},
      {label: 'Reem Kufi · كوفي', family: "'Reem Kufi', sans-serif", lang: 'ar'},
      {label: 'Amiri · أميري', family: "'Amiri', serif", lang: 'ar'},
      {label: 'Caveat', family: "'Caveat', cursive", lang: 'en'},
      {label: 'Dancing Script', family: "'Dancing Script', cursive", lang: 'en'},
      {label: 'Cormorant Garamond', family: "'Cormorant Garamond', serif", lang: 'en'},
    ],
  },
];

type JournalHistorySnapshot = Pick<
  JournalEntry,
  'text' | 'textBlocks' | 'doodles' | 'stickers' | 'fontFamily'
>;

interface JournalViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  unlockedStickers: string[];
  onAddEntry: (entry: {
    date?: string;
    text: string;
    mood: MoodKey;
    moodEmoji: string;
    source: 'text';
    paperStyle?: JournalPaperStyle;
  }) => string;
  onUpdateEntryText: (id: string, text: string, mood?: MoodKey, moodEmoji?: string) => void;
  onDeleteEntry: (id: string) => void;
  onSetPaperStyle: (id: string, style: JournalPaperStyle) => void;
  onAddPhotos: (id: string, dataUrls: string[]) => string[];
  onUpdatePhotoTransform: (
    entryId: string,
    photoId: string,
    patch: Partial<Pick<JournalPhoto, 'x' | 'y' | 'scale' | 'rotate' | 'frameStyle' | 'zIndex'>>
  ) => void;
  onRemovePhoto: (id: string, photoId: string) => void;
  onUpdatePhotoCaption: (id: string, photoId: string, caption: string) => void;
  onAddSticker: (id: string, emoji: string, imageDataUrl?: string) => string;
  onUpdateStickerTransform: (
    entryId: string,
    stickerId: string,
    patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
  ) => void;
  onRemoveSticker: (id: string, stickerId: string) => void;
  onUpdateCoverStyle: (patch: {foilStyle?: 'gold' | 'silver'; showElasticBand?: boolean}) => void;
  onAddCoverPhotos: (dataUrls: string[]) => string[];
  onUpdateCoverPhotoTransform: (
    photoId: string,
    patch: Partial<Pick<JournalPhoto, 'x' | 'y' | 'scale' | 'rotate' | 'frameStyle' | 'zIndex'>>
  ) => void;
  onRemoveCoverPhoto: (photoId: string) => void;
  onUpdateCoverPhotoCaption: (photoId: string, caption: string) => void;
  onAddCoverSticker: (emoji: string, imageDataUrl?: string) => string;
  onUpdateCoverStickerTransform: (
    stickerId: string,
    patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
  ) => void;
  onRemoveCoverSticker: (stickerId: string) => void;
  onAddCustomStickers: (dataUrls: string[]) => string[];
  onRemoveCustomSticker: (id: string) => void;
  onSetEntrySummary: (id: string, summary?: string) => void;
  onSetDoodles: (id: string, doodles: DoodleStroke[]) => void;
  onSetJournalLock: (lock: JournalLockConfig) => void;
  onSetAiExcluded?: (id: string, aiExcluded: boolean) => void;
  onSetTextBlocks?: (id: string, blocks: JournalTextBlock[]) => void;
  onSetFontFamily?: (id: string, fontFamily: string) => void;
  onRestoreSnapshot?: (id: string, snapshot: JournalHistorySnapshot) => void;
  focusDateISO?: string;
  onClearFocusDate?: () => void;
}

type SelectedItem =
  | {kind: 'photo'; id: string}
  | {kind: 'sticker'; id: string}
  | null;

const PAPER_OPTIONS: Array<{
  id: JournalPaperStyle;
  labelAr: string;
  labelEn: string;
  swatch: string;
}> = [
  {id: 'lined', labelAr: 'مسطّر', labelEn: 'Lined', swatch: '#FDFBF4'},
  {id: 'dotted', labelAr: 'منقّط', labelEn: 'Dotted', swatch: '#FFFDF8'},
  {id: 'plain', labelAr: 'سادة', labelEn: 'Plain', swatch: '#FAF5EA'},
  {id: 'tinted', labelAr: 'دافي', labelEn: 'Tinted', swatch: '#F7E7D3'},
];

const FRAME_OPTIONS: Array<{
  id: PhotoFrameStyle;
  labelAr: string;
  labelEn: string;
  emoji: string;
  requiresFriendship?: boolean;
}> = [
  {id: 'polaroid', labelAr: 'بولارويد', labelEn: 'Polaroid', emoji: '🖼️'},
  {id: 'washi', labelAr: 'لصق ملون', labelEn: 'Washi Tape', emoji: '🎀'},
  {id: 'rounded', labelAr: 'مدوّر', labelEn: 'Rounded', emoji: '⬜'},
  {id: 'borderless', labelAr: 'بدون إطار', labelEn: 'Clean', emoji: '✨'},
  {id: 'friendship', labelAr: 'فريم الصداقة', labelEn: 'Friendship', emoji: '🫶', requiresFriendship: true},
];

const MOOD_KEYS: MoodKey[] = ['joyful', 'proud', 'calm', 'focused', 'tired', 'stressed', 'sad'];

function normalizePaper(style?: JournalPaperStyle): JournalPaperStyle {
  if (style === 'dotted' || style === 'lined' || style === 'tinted' || style === 'plain') {
    return style;
  }
  return 'lined';
}

function paperClassName(style?: JournalPaperStyle): string {
  const s = normalizePaper(style);
  if (s === 'dotted') return 'paper-dotted';
  if (s === 'tinted') return 'paper-tinted';
  if (s === 'plain') return 'paper-plain';
  return 'paper-lined';
}

async function compressImageToDataUrl(file: File, maxWidth = 820): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Could not load image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function formatReadableDate(iso: string, isAr: boolean): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const JournalView: React.FC<JournalViewProps> = ({
  state,
  theme,
  todayISO,
  unlockedStickers,
  onAddEntry,
  onUpdateEntryText,
  onDeleteEntry,
  onSetPaperStyle,
  onAddPhotos,
  onUpdatePhotoTransform,
  onRemovePhoto,
  onUpdatePhotoCaption,
  onAddSticker,
  onUpdateStickerTransform,
  onRemoveSticker,
  onUpdateCoverStyle,
  onAddCoverPhotos,
  onUpdateCoverPhotoTransform,
  onRemoveCoverPhoto,
  onUpdateCoverPhotoCaption,
  onAddCoverSticker,
  onUpdateCoverStickerTransform,
  onRemoveCoverSticker,
  onAddCustomStickers,
  onRemoveCustomSticker,
  onSetEntrySummary,
  onSetDoodles,
  onSetJournalLock,
  onSetAiExcluded,
  onSetTextBlocks,
  onSetFontFamily,
  onRestoreSnapshot,
  focusDateISO,
  onClearFocusDate,
}) => {
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const isDarkUI = theme.isDark || state.nightMode;
  const accent = getReadableAccent(theme);

  const lockEnabled = Boolean(state.journalLock?.enabled && state.journalLock.pinHash);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);

  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodKey | 'all'>('all');
  const [pageIndex, setPageIndex] = useState(0);
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  const [selectedItem, setSelectedItem] = useState<SelectedItem>(null);
  const [showStickerTray, setShowStickerTray] = useState(false);
  const [showPaperTray, setShowPaperTray] = useState(false);
  const [showDoodleTray, setShowDoodleTray] = useState(false);
  const [showFontTray, setShowFontTray] = useState(false);
  const [activeTextBlockId, setActiveTextBlockId] = useState<string | null>(null);
  const [undoStacks, setUndoStacks] = useState<Record<string, JournalHistorySnapshot[]>>({});
  const [redoStacks, setRedoStacks] = useState<Record<string, JournalHistorySnapshot[]>>({});
  const textDragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const [drawColor, setDrawColor] = useState(theme.primary);
  const [drawWidth, setDrawWidth] = useState(4);
  const [drawEraser, setDrawEraser] = useState(false);
  const [drawArrowMode, setDrawArrowMode] = useState(false);
  const [paperExtraHeight, setPaperExtraHeight] = useState(0);
  const [expandedEditor, setExpandedEditor] = useState(true);
  const [summarizingId, setSummarizingId] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState('');
  const [editingText, setEditingText] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploading, setUploading] = useState(false);

  const snapshotEntry = (entry: JournalEntry): JournalHistorySnapshot => ({
    text: entry.text,
    textBlocks: entry.textBlocks ? entry.textBlocks.map((b) => ({...b})) : [],
    doodles: entry.doodles ? [...entry.doodles] : [],
    stickers: entry.stickers ? [...entry.stickers] : [],
    fontFamily: entry.fontFamily,
  });

  const pushUndo = (entry: JournalEntry) => {
    const snap = snapshotEntry(entry);
    setUndoStacks((prev) => ({
      ...prev,
      [entry.id]: [...(prev[entry.id] || []).slice(-29), snap],
    }));
    setRedoStacks((prev) => ({...prev, [entry.id]: []}));
  };

  const handleUndoEntry = (entry: JournalEntry) => {
    if (!onRestoreSnapshot) return;
    const stack = undoStacks[entry.id] || [];
    if (stack.length === 0) return;
    const prevSnap = stack[stack.length - 1];
    const currentSnap = snapshotEntry(entry);
    setUndoStacks((m) => ({...m, [entry.id]: stack.slice(0, -1)}));
    setRedoStacks((m) => ({...m, [entry.id]: [...(m[entry.id] || []), currentSnap]}));
    onRestoreSnapshot(entry.id, prevSnap);
  };

  const handleRedoEntry = (entry: JournalEntry) => {
    if (!onRestoreSnapshot) return;
    const stack = redoStacks[entry.id] || [];
    if (stack.length === 0) return;
    const nextSnap = stack[stack.length - 1];
    const currentSnap = snapshotEntry(entry);
    setRedoStacks((m) => ({...m, [entry.id]: stack.slice(0, -1)}));
    setUndoStacks((m) => ({...m, [entry.id]: [...(m[entry.id] || []), currentSnap]}));
    onRestoreSnapshot(entry.id, nextSnap);
  };
  const [cuttingSheet, setCuttingSheet] = useState(false);
  const [cutThreshold, setCutThreshold] = useState(44);
  const [cutMessage, setCutMessage] = useState('');
  const [lastSheetUrl, setLastSheetUrl] = useState<string | null>(null);
  const [lastBatchIds, setLastBatchIds] = useState<string[]>([]);
  const [showCutHelp, setShowCutHelp] = useState(false);
  const [canvasSize, setCanvasSize] = useState({w: 600, h: 520});
  const [isDraggingItem, setIsDraggingItem] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stickerSheetInputRef = useRef<HTMLInputElement | null>(null);
  const directStickerInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{x: number; y: number} | null>(null);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.journalEntries.filter((je) => {
      if (moodFilter !== 'all' && je.mood !== moodFilter) return false;
      if (!q) return true;
      const inText = je.text.toLowerCase().includes(q);
      const inDate = je.date.includes(q);
      const inSummary = (je.aiSummary || '').toLowerCase().includes(q);
      const inCaptions = (je.photos || []).some((p) => (p.caption || '').toLowerCase().includes(q));
      return inText || inDate || inSummary || inCaptions;
    });
  }, [state.journalEntries, query, moodFilter]);

  // Page 0 = Cover, Page 1 = Interactive Table of Contents, Pages 2..N+1 = filteredEntries[pageIndex - 2]
  const totalBookPages = filteredEntries.length + 2;
  const safeIndex = Math.min(Math.max(0, pageIndex), totalBookPages - 1);
  const isCover = safeIndex === 0;
  const isToc = safeIndex === 1;
  const currentEntry: JournalEntry | undefined =
    isCover || isToc ? undefined : filteredEntries[safeIndex - 2];
  const coverConfig = state.journalCover || {
    foilStyle: 'gold' as const,
    showElasticBand: true,
    stickers: [] as PlacedSticker[],
    photos: [] as JournalPhoto[],
  };
  const foilStyle: 'gold' | 'silver' = coverConfig.foilStyle === 'silver' ? 'silver' : 'gold';
  const showElasticBand = coverConfig.showElasticBand !== false;

  const activePhotos: JournalPhoto[] = isCover
    ? coverConfig.photos || []
    : currentEntry?.photos || [];
  const activeStickers: PlacedSticker[] = isCover
    ? coverConfig.stickers || []
    : currentEntry?.stickers || [];
  const hasActiveSurface = isCover || Boolean(currentEntry);

  const foilGradient =
    foilStyle === 'silver'
      ? 'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 28%, #F8FAFC 52%, #94A3B8 78%, #E2E8F0 100%)'
      : 'linear-gradient(135deg, #FFF3B0 0%, #E6B422 28%, #FFF8D6 52%, #C99316 78%, #FDE68A 100%)';
  const foilBorder = foilStyle === 'silver' ? 'rgba(226, 232, 240, 0.72)' : 'rgba(253, 224, 71, 0.72)';

  // Observe active canvas dimensions for pixel-accurate drag persistence
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setCanvasSize({w: r.width, h: r.height});
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isCover, currentEntry?.id]);

  // Reset transient selection/drawers when switching pages
  useEffect(() => {
    setSelectedItem(null);
    setConfirmDelete(false);
    setEditingText(false);
  }, [safeIndex, currentEntry?.id]);

  // Direct Calendar-to-Journal jump: open or create the requested date's single consolidated page
  const pendingJumpDateRef = useRef<string | null>(null);
  useEffect(() => {
    if (!focusDateISO) return;
    setQuery('');
    setMoodFilter('all');
    const existingIdx = state.journalEntries.findIndex((e) => e.date === focusDateISO);
    if (existingIdx !== -1) {
      setFlipDirection(1);
      setPageIndex(existingIdx + 2);
      pendingJumpDateRef.current = null;
      onClearFocusDate?.();
    } else if (pendingJumpDateRef.current !== focusDateISO) {
      pendingJumpDateRef.current = focusDateISO;
      const dayMood = state.moodByDate[focusDateISO] || 'calm';
      onAddEntry({
        date: focusDateISO,
        text: '',
        mood: dayMood,
        moodEmoji: MOOD_META[dayMood]?.emoji || '😌',
        source: 'text',
        paperStyle: 'lined',
      });
    }
  }, [focusDateISO, state.journalEntries, state.moodByDate, onAddEntry, onClearFocusDate]);

  const flipPage = useCallback(
    (dir: 1 | -1) => {
      const next = safeIndex + dir;
      if (next < 0 || next >= totalBookPages) return;
      setFlipDirection(dir);
      setPageIndex(next);
    },
    [safeIndex, totalBookPages]
  );

  const handleCreateNewPage = () => {
    onAddEntry({
      text: '',
      mood: 'calm',
      moodEmoji: MOOD_META.calm.emoji,
      source: 'text',
      paperStyle: 'lined',
    });
    setQuery('');
    setMoodFilter('all');
    setFlipDirection(1);
    setPageIndex(2);
    setShowStickerTray(false);
    setShowPaperTray(false);
    setTimeout(() => setEditingText(true), 160);
  };

  const handleOpenNotebook = () => {
    if (filteredEntries.length > 0) {
      setFlipDirection(1);
      setPageIndex(1);
    } else if (state.journalEntries.length > 0) {
      setQuery('');
      setMoodFilter('all');
      setFlipDirection(1);
      setPageIndex(1);
    } else {
      handleCreateNewPage();
    }
  };

  const updateActivePhoto = (
    photoId: string,
    patch: Partial<Pick<JournalPhoto, 'x' | 'y' | 'scale' | 'rotate' | 'frameStyle' | 'zIndex'>>
  ) => {
    if (isCover) {
      onUpdateCoverPhotoTransform(photoId, patch);
    } else if (currentEntry) {
      onUpdatePhotoTransform(currentEntry.id, photoId, patch);
    }
  };

  const removeActivePhoto = (photoId: string) => {
    if (isCover) {
      onRemoveCoverPhoto(photoId);
    } else if (currentEntry) {
      onRemovePhoto(currentEntry.id, photoId);
    }
  };

  const updateActivePhotoCaption = (photoId: string, caption: string) => {
    if (isCover) {
      onUpdateCoverPhotoCaption(photoId, caption);
    } else if (currentEntry) {
      onUpdatePhotoCaption(currentEntry.id, photoId, caption);
    }
  };

  const updateActiveSticker = (
    stickerId: string,
    patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
  ) => {
    if (isCover) {
      onUpdateCoverStickerTransform(stickerId, patch);
    } else if (currentEntry) {
      pushUndo(currentEntry);
      onUpdateStickerTransform(currentEntry.id, stickerId, patch);
    }
  };

  const removeActiveSticker = (stickerId: string) => {
    if (isCover) {
      onRemoveCoverSticker(stickerId);
    } else if (currentEntry) {
      pushUndo(currentEntry);
      onRemoveSticker(currentEntry.id, stickerId);
    }
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setUploading(true);
    try {
      const compressed = await Promise.all(
        files.slice(0, 6).map((f) => compressImageToDataUrl(f, 820))
      );
      if (isCover) {
        const ids = onAddCoverPhotos(compressed);
        if (ids.length > 0) {
          setSelectedItem({kind: 'photo', id: ids[ids.length - 1]});
          setShowStickerTray(false);
          setShowPaperTray(false);
        }
        return;
      }
      let targetEntryId = currentEntry?.id;
      if (!targetEntryId) {
        targetEntryId = onAddEntry({
          text: '',
          mood: 'calm',
          moodEmoji: MOOD_META.calm.emoji,
          source: 'text',
          paperStyle: 'dotted',
        });
        setPageIndex(2);
      }
      const ids = onAddPhotos(targetEntryId, compressed);
      if (ids.length > 0) {
        setSelectedItem({kind: 'photo', id: ids[ids.length - 1]});
        setShowStickerTray(false);
        setShowPaperTray(false);
      }
    } catch {
      // Ignore unreadable file gracefully
    } finally {
      setUploading(false);
    }
  };

  const handleStampSticker = (emoji: string, imageDataUrl?: string) => {
    if (isCover) {
      const id = onAddCoverSticker(emoji, imageDataUrl);
      setSelectedItem({kind: 'sticker', id});
      return;
    }
    let targetEntryId = currentEntry?.id;
    if (!targetEntryId) {
      targetEntryId = onAddEntry({
        text: '',
        mood: 'joyful',
        moodEmoji: MOOD_META.joyful.emoji,
        source: 'text',
        paperStyle: 'dotted',
      });
      setPageIndex(2);
    }
    if (currentEntry) {
      pushUndo(currentEntry);
    }
    const id = onAddSticker(targetEntryId, emoji, imageDataUrl);
    setSelectedItem({kind: 'sticker', id});
  };

  const runStickerCut = async (src: File | string, thresholdVal: number, replaceBatchIds: string[] = []) => {
    setCuttingSheet(true);
    setCutMessage('');
    try {
      const extracted = await extractStickersFromSheet(src, {threshold: thresholdVal});
      if (extracted.length === 0) {
        setCutMessage(
          isAr
            ? 'ما قدرناش نفصل ملصقات واضحة — جرّب تعدّل حساسية القص أو تستخدم صورة بخلفية سادة أفتح ✂️'
            : 'Couldn’t separate clear stickers — try adjusting cut sensitivity or using a cleaner solid background ✂️'
        );
        return;
      }
      if (replaceBatchIds.length > 0) {
        replaceBatchIds.forEach((id) => onRemoveCustomSticker(id));
      }
      const createdIds = onAddCustomStickers(extracted.map((x) => x.dataUrl));
      setLastBatchIds(createdIds);
      setShowStickerTray(true);
      setCutMessage(
        isAr
          ? `تم قص ${extracted.length} ملصق وحفظهم في «ملصقاتي الخاصة» ✨`
          : `Extracted ${extracted.length} sticker${extracted.length === 1 ? '' : 's'} into My Custom Stickers ✨`
      );
    } catch {
      setCutMessage(
        isAr
          ? 'حصلت مشكلة في قراءة الصورة، جرّب صورة تانية.'
          : 'Could not read that image. Please try another sticker sheet.'
      );
    } finally {
      setCuttingSheet(false);
    }
  };

  const handleStickerSheetSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      setLastSheetUrl(dataUrl);
      await runStickerCut(dataUrl, cutThreshold);
    };
    reader.readAsDataURL(file);
  };

  const handleDirectStickerSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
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
          const output = canvas.toDataURL('image/png');
          onAddCustomStickers([output]);
        } else {
          onAddCustomStickers([dataUrl]);
        }
        setShowStickerTray(true);
        setCutMessage(
          isAr
            ? 'تمت إضافة الستيكر الجاهز إلى «ملصقاتي الخاصة» ✨'
            : 'Added your ready-made sticker to My Custom Stickers ✨'
        );
      };
      img.onerror = () => {
        onAddCustomStickers([dataUrl]);
        setShowStickerTray(true);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Drag/pinch/twist transforms are committed directly by ScrapTransformItem

  const handleSummarizeEntry = async (entry: JournalEntry) => {
    if (!entry.text.trim() || summarizingId) return;
    setSummarizingId(entry.id);
    setSummaryError('');
    try {
      const res = await apiFetch('/api/journal/summarize', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          text: entry.text,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || (isAr ? (state.arabicTone === 'msa' ? 'تعذر التلخيص الآن.' : 'حصلت مشكلة في التلخيص دلوقتي، جرّب تاني.') : 'Could not summarize right now.'));
      if (data.summary) onSetEntrySummary(entry.id, String(data.summary));
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : isAr ? 'حصلت مشكلة بسيطة، جرّب تاني.' : 'Something went wrong.');
    } finally {
      setSummarizingId(null);
    }
  };

  // Swipe gestures on empty page canvas background to flip pages like a physical book
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingItem || editingText || showDoodleTray) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-scrap-item]') || target.closest('input, textarea, button, canvas')) return;
    swipeStartRef.current = {x: e.clientX, y: e.clientY};
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || isDraggingItem || editingText || showDoodleTray) {
      swipeStartRef.current = null;
      return;
    }
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (isAr) {
        if (dx > 0) flipPage(1);
        else flipPage(-1);
      } else {
        if (dx < 0) flipPage(1);
        else flipPage(-1);
      }
    }
  };

  const selectedPhoto =
    selectedItem?.kind === 'photo'
      ? activePhotos.find((p) => p.id === selectedItem.id)
      : undefined;
  const selectedSticker =
    selectedItem?.kind === 'sticker'
      ? activeStickers.find((s) => s.id === selectedItem.id)
      : undefined;

  const currentMaxZ = useMemo(() => {
    return Math.max(
      15,
      ...activePhotos.map((p) => p.zIndex || 10),
      ...activeStickers.map((s) => s.zIndex || 15)
    );
  }, [activePhotos, activeStickers]);

  const currentMinZ = useMemo(() => {
    const all = [
      ...activePhotos.map((p) => p.zIndex || 10),
      ...activeStickers.map((s) => s.zIndex || 15),
    ];
    return all.length ? Math.min(...all) : 10;
  }, [activePhotos, activeStickers]);

  const activePaper = normalizePaper(currentEntry?.paperStyle);
  const paperInkColor = isDarkUI ? '#FFFFFF' : '#1F2937';
  const paperMutedColor = isDarkUI ? '#E2E8F0' : '#4B5563';

  const canGoPrev = safeIndex > 0;
  const canGoNext = safeIndex < totalBookPages - 1;

  const pageFlipVariants = {
    enter: (dir: number) => ({
      rotateY: (isAr ? -dir : dir) * 34,
      x: (isAr ? -dir : dir) * 48,
      opacity: 0,
      scale: 0.95,
    }),
    center: {
      rotateY: 0,
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {duration: 0.42, ease: [0.22, 1, 0.36, 1] as const},
    },
    exit: (dir: number) => ({
      rotateY: (isAr ? dir : -dir) * 28,
      x: (isAr ? dir : -dir) * 44,
      opacity: 0,
      scale: 0.96,
      transition: {duration: 0.28, ease: [0.4, 0, 1, 1] as const},
    }),
  };

  if (lockEnabled && state.journalLock?.pinHash && !pinUnlocked) {
    return (
      <JournalPinPrompt
        theme={theme}
        pinHash={state.journalLock.pinHash}
        securityQuestion={state.journalLock.securityQuestion}
        securityAnswerHash={state.journalLock.securityAnswerHash}
        isAr={isAr}
        isF={isF}
        onUnlock={() => setPinUnlocked(true)}
        onResetLock={() => onSetJournalLock({enabled: false, pinHash: undefined, securityQuestion: undefined, securityAnswerHash: undefined})}
      />
    );
  }

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Hidden Multi-Photo File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleMultiPhotoUpload}
        className="hidden"
      />

      {/* Compact Top Header: Title + New Page + Search + Mood Filter */}
      <section className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{backgroundColor: theme.primary, color: theme.onPrimary}}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold leading-tight">
                {isAr ? 'دفتر ذكرياتي 📔' : 'Flipbook Journal 📔'}
              </h1>
              <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? isF
                    ? 'اقلبي الصفحات واسحبي صورك وستيكراتك براحتك في أي مكان'
                    : 'اقلب الصفحات واسحب صورك وستيكراتك براحتك في أي مكان'
                  : 'Flip pages and freely drag, resize & rotate photos and stickers'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              title={isAr ? 'قفل الجورنال الاختياري 🔒' : 'Journal PIN lock'}
              aria-label={isAr ? 'قفل الجورنال الاختياري' : 'Journal PIN lock'}
              className="min-h-[38px] min-w-[38px] rounded-2xl flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              style={{
                backgroundColor: lockEnabled ? `rgba(${theme.primaryRgb}, 0.22)` : 'var(--theme-soft)',
                color: lockEnabled ? theme.primary : 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              {lockEnabled ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
            {!isCover && (
              <button
                type="button"
                onClick={() => {
                  setFlipDirection(-1);
                  setPageIndex(0);
                }}
                className="min-h-[38px] px-3 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  color: 'var(--theme-ink)',
                  border: '1px solid var(--theme-hairline)',
                }}
              >
                <span>📕</span>
                <span>{isAr ? 'الغلاف' : 'Cover'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateNewPage}
              className="min-h-[38px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'صفحة جديدة' : 'New Page'}</span>
            </button>
          </div>
        </div>

        {/* Search + Mood Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              style={{color: 'var(--theme-muted)'}}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPageIndex(e.target.value.trim() ? 1 : 0);
              }}
              placeholder={isAr ? 'دوّر في الصفحات أو التاريخ...' : 'Search pages or dates...'}
              className="w-full min-h-[38px] rounded-xl ps-9 pe-8 text-xs outline-none"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => {
                setMoodFilter('all');
                setPageIndex(0);
              }}
              className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer shrink-0"
              style={{
                backgroundColor: moodFilter === 'all' ? theme.primary : 'var(--theme-soft)',
                color: moodFilter === 'all' ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            {MOOD_KEYS.map((mk) => {
              const active = moodFilter === mk;
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    setMoodFilter(active ? 'all' : mk);
                    setPageIndex(active ? 0 : 1);
                  }}
                  title={isAr ? MOOD_META[mk].labelAr : MOOD_META[mk].labelEn}
                  className="w-9 h-[34px] rounded-xl text-base flex items-center justify-center cursor-pointer shrink-0"
                  style={{
                    backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                    border: active ? `1.5px solid ${theme.primary}` : '1.5px solid transparent',
                  }}
                >
                  {MOOD_META[mk].emoji}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Realistic 3D Hardcover Notebook Stage */}
      <div className={`book-perspective mx-auto transition-all duration-300 ${expandedEditor ? 'max-w-5xl' : 'max-w-3xl'}`}>
        {/* Leather / Linen Outer Cover Frame */}
        <div
          className="relative rounded-[28px] p-2 sm:p-3.5 shadow-2xl"
          style={{
            background: state.nightMode
              ? 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)'
              : `linear-gradient(145deg, rgba(${theme.primaryRgb}, 0.85) 0%, ${theme.secondary} 100%)`,
            border: state.nightMode
              ? '1.5px solid rgba(255,255,255,0.12)'
              : '1.5px solid rgba(255,255,255,0.35)',
          }}
        >
          {/* Bookmark Ribbon peeking from the top */}
          <div
            className="absolute -top-2 end-10 sm:end-14 w-6 h-11 rounded-b-md shadow-md pointer-events-none z-20"
            style={{
              background: `linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
            }}
          />

          {/* Notebook Binding Spine + Page Sheet */}
          <div className="relative flex items-stretch rounded-[20px] book-stack-shadow overflow-hidden">
            {/* Stitched Binding Spine Edge */}
            <div
              className="w-6 sm:w-8 shrink-0 flex flex-col justify-evenly items-center py-5 relative z-20"
              style={{
                background: state.nightMode
                  ? 'linear-gradient(90deg, #090E1A 0%, #1E293B 60%, #0F172A 100%)'
                  : 'linear-gradient(90deg, #D5C8B2 0%, #ECE4D4 55%, #C8B89E 100%)',
                boxShadow: isAr
                  ? 'inset -3px 0 6px rgba(0,0,0,0.18)'
                  : 'inset 3px 0 6px rgba(0,0,0,0.18)',
              }}
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4, 5, 6].map((ring) => (
                <div
                  key={ring}
                  className="w-4 sm:w-5 h-2.5 rounded-full"
                  style={{
                    background: state.nightMode
                      ? 'linear-gradient(180deg, #64748B, #334155)'
                      : 'linear-gradient(180deg, #E2E8F0, #94A3B8)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.35)',
                  }}
                />
              ))}
            </div>

            {/* Interactive Flipping Paper Sheet */}
            <div className="flex-1 min-w-0 relative overflow-hidden">
              <AnimatePresence mode="wait" custom={flipDirection}>
                {isCover ? (
                  <motion.div
                    key="notebook-cover"
                    custom={flipDirection}
                    variants={pageFlipVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    style={{
                      transformStyle: 'preserve-3d',
                      transformOrigin: isAr ? 'right center' : 'left center',
                      background: `linear-gradient(148deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
                    }}
                    className="relative min-h-[500px] sm:min-h-[560px] flex flex-col justify-between overflow-hidden"
                  >
                    {/* Woven Linen / Leather Subtle Texture */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 7px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 7px)',
                      }}
                    />

                    {/* Inner Spine Hinge Shadow */}
                    <div
                      className="pointer-events-none absolute inset-y-0 start-0 w-9 z-10"
                      style={{
                        background: isAr
                          ? 'linear-gradient(270deg, rgba(0,0,0,0.28), transparent)'
                          : 'linear-gradient(90deg, rgba(0,0,0,0.28), transparent)',
                      }}
                    />

                    {/* Embossed Stitched Cover Border */}
                    <div
                      className="pointer-events-none absolute inset-3.5 sm:inset-5 rounded-[18px] z-10"
                      style={{
                        border: `1.5px dashed ${foilBorder}`,
                        boxShadow: 'inset 0 0 24px rgba(0,0,0,0.16)',
                      }}
                    />

                    {/* Elastic Closure Band Detail */}
                    {showElasticBand && (
                      <div
                        className="pointer-events-none absolute inset-y-0 end-7 sm:end-10 w-3.5 sm:w-4 z-15 shadow-lg"
                        style={{
                          background: `linear-gradient(90deg, rgba(0,0,0,0.34), rgba(255,255,255,0.18) 38%, rgba(0,0,0,0.42))`,
                          borderInline: '1px solid rgba(255,255,255,0.18)',
                        }}
                      />
                    )}

                    {/* Free-Form Cover Decoration Canvas */}
                    <div
                      ref={canvasRef}
                      onPointerDown={handleCanvasPointerDown}
                      onPointerUp={handleCanvasPointerUp}
                      onClick={(e) => {
                        if (!(e.target as HTMLElement).closest('[data-scrap-item]')) {
                          setSelectedItem(null);
                        }
                      }}
                      className="relative flex-1 flex flex-col items-center justify-center p-7 sm:p-10 select-none overflow-hidden"
                      style={{minHeight: 460}}
                    >
                      {/* Centerpiece Embossed Foil Title Plate */}
                      <div className="relative z-10 text-center max-w-md px-5 py-7 rounded-3xl pointer-events-none"
                        style={{
                          background: 'rgba(0,0,0,0.16)',
                          border: `1.5px solid ${foilBorder}`,
                          boxShadow: '0 10px 30px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.22)',
                          backdropFilter: 'blur(4px)',
                        }}
                      >
                        <div
                          className="text-xs font-bold tracking-[0.26em] uppercase mb-3 opacity-90"
                          style={{color: foilStyle === 'silver' ? '#E2E8F0' : '#FEF08A'}}
                        >
                          ✦ {isAr ? 'مذكرات خاصة' : 'PERSONAL DIARY'} ✦
                        </div>
                        <h2
                          className="font-brand-en text-3xl sm:text-4xl font-extrabold leading-tight drop-shadow"
                          dir="auto"
                          style={{
                            backgroundImage: foilGradient,
                            WebkitBackgroundClip: 'text',
                            backgroundClip: 'text',
                            color: 'transparent',
                            filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.38))',
                          }}
                        >
                          {state.chapterTitle || '2027: A New Chapter'}
                        </h2>
                        <div
                          className="w-16 h-0.5 mx-auto my-3.5 rounded-full opacity-80"
                          style={{backgroundImage: foilGradient}}
                        />
                        <p
                          className="font-display text-base sm:text-lg font-bold"
                          style={{color: foilStyle === 'silver' ? '#F1F5F9' : '#FFF8DC'}}
                        >
                          {state.userName
                            ? isAr
                              ? `دفتر ${state.userName}`
                              : `${state.userName}’s Journal`
                            : isAr
                              ? isF
                                ? 'رحلتكِ الجميلة تبدأ من هنا'
                                : 'رحلتك الجميلة تبدأ من هنا'
                              : 'Your cozy story begins here'}
                        </p>
                        <p className="text-[11px] mt-2 text-white/75">
                          {isAr
                            ? 'زيّني غلافك بالصور والستيكرات من تحت ✨'
                            : 'Personalize this cover with photos & stickers below ✨'}
                        </p>
                      </div>

                      {/* DRAGGABLE, PINCH-ZOOMABLE & ROTATABLE COVER PHOTOS */}
                      {activePhotos.map((photo) => {
                        const isSelected =
                          selectedItem?.kind === 'photo' && selectedItem.id === photo.id;
                        const scale = clamp(photo.scale ?? 0.85, 0.45, 2.0);
                        const rotate = photo.rotate ?? 0;
                        const frame: PhotoFrameStyle = photo.frameStyle || 'polaroid';
                        const baseW = canvasSize.w < 460 ? 120 : 150;

                        return (
                          <ScrapTransformItem
                            key={photo.id}
                            kind="photo"
                            xPercent={photo.x ?? 50}
                            yPercent={photo.y ?? 68}
                            scaleValue={scale}
                            rotateDeg={rotate}
                            baseWidth={baseW}
                            zIndex={isSelected ? currentMaxZ + 5 : photo.zIndex || 18}
                            canvasSize={canvasSize}
                            canvasRef={canvasRef}
                            isSelected={isSelected}
                            ringClassName="ring-2 ring-offset-2 ring-amber-300 rounded-md"
                            handleAccent="#F59E0B"
                            onSelect={() => setSelectedItem({kind: 'photo', id: photo.id})}
                            onDragStateChange={setIsDraggingItem}
                            onCommit={(patch) => updateActivePhoto(photo.id, patch)}
                          >
                            {frame === 'washi' && (
                              <>
                                <span
                                  className="pointer-events-none absolute -top-2.5 start-3 w-10 h-3.5 -rotate-12 z-20 opacity-90"
                                  style={{background: 'linear-gradient(90deg, rgba(255,255,255,0.65), rgba(254,240,138,0.8))', borderRadius: 2}}
                                />
                                <span
                                  className="pointer-events-none absolute -top-2.5 end-3 w-10 h-3.5 rotate-12 z-20 opacity-90"
                                  style={{background: 'linear-gradient(90deg, rgba(255,240,200,0.8), rgba(255,255,255,0.65))', borderRadius: 2}}
                                />
                              </>
                            )}
                            <div
                              className={
                                frame === 'friendship'
                                  ? 'p-[3px] pb-2 rounded-2xl shadow-2xl relative'
                                  : frame === 'polaroid'
                                    ? 'bg-white p-1.5 pb-2 rounded-[4px] shadow-2xl border border-black/10'
                                    : frame === 'washi'
                                      ? 'bg-white p-1 rounded-[3px] shadow-xl'
                                      : frame === 'rounded'
                                        ? 'rounded-2xl overflow-hidden shadow-2xl ring-2 ring-white/85'
                                        : 'rounded-sm overflow-hidden shadow-lg'
                              }
                              style={
                                frame === 'friendship'
                                  ? {background: 'linear-gradient(135deg, #EC4899 0%, #F59E0B 50%, #FB7185 100%)'}
                                  : undefined
                              }
                            >
                              {frame === 'friendship' && (
                                <span
                                  className="pointer-events-none absolute -top-2.5 -end-2 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-xs z-20"
                                  aria-hidden="true"
                                >
                                  🫶
                                </span>
                              )}
                              <div className={frame === 'friendship' ? 'bg-white p-1 rounded-[13px]' : ''}>
                                <img
                                  src={photo.dataUrl}
                                  alt={photo.caption || ''}
                                  draggable={false}
                                  className={`w-full object-cover pointer-events-none select-none ${
                                    frame === 'polaroid'
                                      ? 'h-28 sm:h-32 rounded-[2px]'
                                      : frame === 'friendship'
                                        ? 'h-28 sm:h-32 rounded-[10px]'
                                        : 'h-32 sm:h-36'
                                  }`}
                                />
                                {(frame === 'polaroid' || frame === 'friendship') && (
                                  <input
                                    type="text"
                                    value={photo.caption || ''}
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onChange={(e) => updateActivePhotoCaption(photo.id, e.target.value)}
                                    placeholder={
                                      frame === 'friendship'
                                        ? isAr ? 'لحظة صداقة حلوة 🫶' : 'Friendship memory 🫶'
                                        : isAr ? 'عنوان...' : 'Caption...'
                                    }
                                    className={`w-full mt-1 bg-transparent text-center text-[10px] font-semibold outline-none select-text ${
                                      frame === 'friendship'
                                        ? 'text-pink-700 placeholder:text-pink-400'
                                        : 'text-slate-700 placeholder:text-slate-400'
                                    }`}
                                  />
                                )}
                              </div>
                            </div>
                          </ScrapTransformItem>
                        );
                      })}

                      {/* DRAGGABLE, PINCH-ZOOMABLE & ROTATABLE COVER STICKERS */}
                      {activeStickers.map((stk) => {
                        const isSelected =
                          selectedItem?.kind === 'sticker' && selectedItem.id === stk.id;
                        const size = clamp(stk.size ?? (stk.imageDataUrl ? 86 : 46), 24, 150);
                        const rotate = stk.rotate ?? 0;

                        return (
                          <ScrapTransformItem
                            key={stk.id}
                            kind="sticker"
                            xPercent={stk.x}
                            yPercent={stk.y}
                            sizePx={size}
                            rotateDeg={rotate}
                            baseWidth={size + 10}
                            baseHeight={size + 10}
                            zIndex={isSelected ? currentMaxZ + 6 : stk.zIndex || 22}
                            canvasSize={canvasSize}
                            canvasRef={canvasRef}
                            isSelected={isSelected}
                            ringClassName={
                              stk.imageDataUrl
                                ? 'ring-2 ring-amber-300 rounded-xl bg-white/10'
                                : 'ring-2 ring-amber-300 rounded-full bg-white/15'
                            }
                            handleAccent="#F59E0B"
                            filterCss="drop-shadow(0 5px 10px rgba(0,0,0,0.32))"
                            onSelect={() => setSelectedItem({kind: 'sticker', id: stk.id})}
                            onDragStateChange={setIsDraggingItem}
                            onCommit={(patch) => updateActiveSticker(stk.id, patch)}
                          >
                            {stk.imageDataUrl ? (
                              <img
                                src={stk.imageDataUrl}
                                alt=""
                                draggable={false}
                                className="w-full h-full object-contain pointer-events-none select-none"
                              />
                            ) : (
                              <span className="pointer-events-none select-none">{stk.emoji}</span>
                            )}
                          </ScrapTransformItem>
                        );
                      })}
                    </div>

                    {/* Prominent "Open Notebook" Trigger Footer */}
                    <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-6 sm:px-9 pb-6 sm:pb-7">
                      <span className="text-[11px] font-semibold text-white/80 tabular-nums">
                        {isAr
                          ? `${state.journalEntries.length} صفحة جوّه الدفتر`
                          : `${state.journalEntries.length} page${state.journalEntries.length === 1 ? '' : 's'} inside`}
                      </span>
                      <button
                        type="button"
                        onClick={handleOpenNotebook}
                        className="min-h-[42px] px-5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-xl cursor-pointer transition-transform hover:scale-[1.03] active:scale-95"
                        style={{
                          background: foilGradient,
                          color: '#1E293B',
                          border: '1px solid rgba(255,255,255,0.65)',
                        }}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>{isAr ? 'افتح الدفتر ✨' : 'Open Notebook ✨'}</span>
                      </button>
                    </div>
                  </motion.div>
                ) : isToc ? (
                  <motion.div
                    key="toc-page"
                    custom={flipDirection}
                    variants={pageFlipVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    style={{
                      transformStyle: 'preserve-3d',
                      transformOrigin: isAr ? 'right center' : 'left center',
                      color: paperInkColor,
                    }}
                    className={`relative min-h-[490px] sm:min-h-[550px] flex flex-col justify-between p-5 sm:p-7 ${paperClassName('lined')}`}
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10 dark:border-white/15">
                        <div>
                          <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                            <span>📑</span>
                            <span>{isAr ? 'فهرس الجورنال' : 'Journal Index'}</span>
                          </h2>
                          <p className="text-xs mt-0.5" style={{color: paperMutedColor}}>
                            {isAr
                              ? 'اضغط على أي صفحة عشان تقلب ليها فوراً'
                              : 'Tap any entry to flip straight to that page'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateNewPage}
                          className="min-h-[36px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isAr ? 'صفحة جديدة' : 'New Page'}</span>
                        </button>
                      </div>

                      {filteredEntries.length === 0 ? (
                        <div className="py-12 text-center space-y-3">
                          <div className="text-4xl">📖</div>
                          <p className="text-sm font-medium" style={{color: paperMutedColor}}>
                            {query || moodFilter !== 'all'
                              ? isAr
                                ? 'مفيش صفحات مطابقة للبحث'
                                : 'No matching entries found'
                              : isAr
                                ? 'لسه الفهرس فاضي — ابدأ أول صفحة ليك ✨'
                                : 'Your index is empty — start your first page ✨'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[360px] overflow-y-auto pe-1">
                          {filteredEntries.map((entry, idx) => {
                            const entryPageNumber = idx + 1;
                            const targetBookIdx = idx + 2;
                            const snippet =
                              (entry.text || '').trim().split('\n')[0]?.slice(0, 56) ||
                              (entry.photos?.length
                                ? isAr
                                  ? `📷 ${entry.photos.length} صورة`
                                  : `📷 ${entry.photos.length} photo(s)`
                                : isAr
                                  ? 'صفحة بدون نص'
                                  : 'Untitled page');
                            return (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={() => {
                                  setFlipDirection(1);
                                  setPageIndex(targetBookIdx);
                                }}
                                className="w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-start cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99]"
                                style={{
                                  backgroundColor: isDarkUI
                                    ? 'rgba(255,255,255,0.08)'
                                    : 'rgba(255,255,255,0.65)',
                                  border: `1px solid ${isDarkUI ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)'}`,
                                }}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="text-xl shrink-0">
                                    {entry.moodEmoji || MOOD_META[entry.mood]?.emoji || '😌'}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-bold truncate">
                                      {snippet}
                                    </div>
                                    <div className="text-[11px] tabular-nums" style={{color: paperMutedColor}}>
                                      {formatReadableDate(entry.date, isAr)}
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums shrink-0"
                                  style={{
                                    backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`,
                                    color: accent,
                                  }}
                                >
                                  {isAr ? `ص ${entryPageNumber}` : `p.${entryPageNumber}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div
                      className="flex items-center justify-between pt-3 text-[11px] font-medium border-t border-black/10 dark:border-white/10"
                      style={{color: paperMutedColor}}
                    >
                      <span>
                        {isAr ? 'الفهرس التفاعلي' : 'Interactive Index'}
                      </span>
                      <span className="tabular-nums font-bold">
                        {isAr
                          ? `${filteredEntries.length} صفحة`
                          : `${filteredEntries.length} page${filteredEntries.length === 1 ? '' : 's'}`}
                      </span>
                    </div>
                  </motion.div>
                ) : !currentEntry ? (
                  <motion.div
                    key="empty-page"
                    custom={flipDirection}
                    variants={pageFlipVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className={`min-h-[470px] sm:min-h-[530px] p-7 flex flex-col items-center justify-center text-center gap-4 ${paperClassName('lined')}`}
                    style={{color: paperInkColor}}
                  >
                    <div className="text-5xl">📖</div>
                    <h2 className="font-display text-xl font-bold">
                      {query || moodFilter !== 'all'
                        ? isAr
                          ? 'مفيش صفحات مطابقة للبحث'
                          : 'No matching pages found'
                        : isAr
                          ? 'أول صفحة في دفترك مستنياك ✨'
                          : 'Your first notebook page is waiting ✨'}
                    </h2>
                    <p className="text-sm max-w-sm leading-relaxed" style={{color: paperMutedColor}}>
                      {query || moodFilter !== 'all'
                        ? isAr
                          ? 'جرّب تمسح البحث أو تختار مود تاني.'
                          : 'Try clearing your filter or picking another mood.'
                        : isAr
                          ? 'افتح صفحة جديدة، اكتب يومك، ضيف صور وحرّكها وكبّرها ولفّها براحتك مع ستيكراتك!'
                          : 'Start a fresh page, write your day, upload multiple photos, and freely drag & style them!'}
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateNewPage}
                      className="min-h-[44px] px-6 rounded-2xl text-sm font-bold theme-btn-primary flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isAr ? 'ابدأ أول صفحة' : 'Create First Page'}</span>
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key={currentEntry.id}
                    custom={flipDirection}
                    variants={pageFlipVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    style={{
                      transformStyle: 'preserve-3d',
                      transformOrigin: isAr ? 'right center' : 'left center',
                      color: paperInkColor,
                    }}
                    className={`relative min-h-[490px] sm:min-h-[550px] flex flex-col justify-between ${paperClassName(activePaper)}`}
                  >
                    {/* Subtle Inner Gutter Shadow next to spine */}
                    <div
                      className="pointer-events-none absolute inset-y-0 start-0 w-7 z-10"
                      style={{
                        background: isAr
                          ? 'linear-gradient(270deg, rgba(0,0,0,0.10), transparent)'
                          : 'linear-gradient(90deg, rgba(0,0,0,0.10), transparent)',
                      }}
                    />

                    {/* FREE-FORM SCRAPBOOK PAGE CANVAS */}
                    <div
                      ref={canvasRef}
                      onPointerDown={handleCanvasPointerDown}
                      onPointerMove={(e) => {
                        if (!textDragRef.current || !currentEntry || !onSetTextBlocks) return;
                        const {id, startX, startY, origX, origY, rectW, rectH} = textDragRef.current;
                        const dxPct = ((e.clientX - startX) / Math.max(1, rectW)) * 100;
                        const dyPct = ((e.clientY - startY) / Math.max(1, rectH)) * 100;
                        const nx = Math.max(4, Math.min(82, Math.round((origX + dxPct) * 10) / 10));
                        const ny = Math.max(12, Math.min(92, Math.round((origY + dyPct) * 10) / 10));
                        const next = (currentEntry.textBlocks || []).map((b) =>
                          b.id === id ? {...b, x: nx, y: ny} : b
                        );
                        onSetTextBlocks(currentEntry.id, next);
                      }}
                      onPointerUp={(e) => {
                        if (textDragRef.current) {
                          textDragRef.current = null;
                          return;
                        }
                        handleCanvasPointerUp(e);
                      }}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('[data-scrap-item],[data-text-block],button,textarea,input')) {
                          return;
                        }
                        setSelectedItem(null);
                        setActiveTextBlockId(null);
                        if (showDoodleTray || !currentEntry || !onSetTextBlocks) return;
                        // Tap-to-type: place a new movable text block right where the user tapped!
                        const rect = e.currentTarget.getBoundingClientRect();
                        const xPct = Math.max(6, Math.min(72, Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * 1000) / 10));
                        const yPct = Math.max(18, Math.min(85, Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * 1000) / 10));
                        pushUndo(currentEntry);
                        const newBlock: JournalTextBlock = {
                          id: `tb-${Date.now()}`,
                          text: '',
                          x: xPct,
                          y: yPct,
                          fontFamily: currentEntry.fontFamily,
                          color: paperInkColor,
                          fontSize: 16,
                        };
                        onSetTextBlocks(currentEntry.id, [...(currentEntry.textBlocks || []), newBlock]);
                        setActiveTextBlockId(newBlock.id);
                      }}
                      className="relative flex-1 p-5 sm:p-7 pb-14 select-none overflow-hidden transition-all"
                      style={{
                        minHeight: 540 + paperExtraHeight,
                        fontFamily: currentEntry.fontFamily || undefined,
                      }}
                    >
                      {/* Page Date Header */}
                      <div className="relative z-10 flex items-start justify-between gap-2 pb-2.5 mb-3 border-b border-black/10 dark:border-white/15">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl leading-none shrink-0">
                            {currentEntry.moodEmoji || MOOD_META[currentEntry.mood]?.emoji || '😌'}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm sm:text-base font-bold truncate">
                              {formatReadableDate(currentEntry.date, isAr)}
                            </div>
                            <div className="text-[11px] flex items-center gap-1.5" style={{color: paperMutedColor}}>
                              <span>
                                {isAr
                                  ? MOOD_META[currentEntry.mood]?.labelAr
                                  : MOOD_META[currentEntry.mood]?.labelEn}
                              </span>
                              <span>·</span>
                              <span>
                                {currentEntry.source === 'voice'
                                  ? isAr ? '🎙️ صوت' : '🎙️ Voice'
                                  : currentEntry.source === 'freeze'
                                    ? isAr ? '🧊 تجميد' : '🧊 Freeze'
                                    : isAr ? '✍️ كتابة' : '✍️ Diary'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          {/* Undo / Redo for Drawing, Text & Stickers */}
                          {onRestoreSnapshot && (
                            <>
                              <button
                                type="button"
                                disabled={(undoStacks[currentEntry.id] || []).length === 0}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={() => handleUndoEntry(currentEntry)}
                                title={isAr ? 'تراجع ↩️' : 'Undo ↩️'}
                                className="min-h-[32px] px-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35"
                                style={{
                                  backgroundColor: isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                                  color: paperInkColor,
                                }}
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span className="hidden lg:inline">{isAr ? 'تراجع' : 'Undo'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={(redoStacks[currentEntry.id] || []).length === 0}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={() => handleRedoEntry(currentEntry)}
                                title={isAr ? 'إعادة ↪️' : 'Redo ↪️'}
                                className="min-h-[32px] px-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35"
                                style={{
                                  backgroundColor: isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                                  color: paperInkColor,
                                }}
                              >
                                <Redo2 className="w-3.5 h-3.5" />
                                <span className="hidden lg:inline">{isAr ? 'إعادة' : 'Redo'}</span>
                              </button>
                            </>
                          )}

                          {/* Font Picker (Aa) */}
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => {
                              setShowFontTray((v) => !v);
                              setShowDoodleTray(false);
                              setShowStickerTray(false);
                              setShowPaperTray(false);
                            }}
                            title={isAr ? 'خطوط مبهجة وكتابة يدوية' : 'Crazy & Aesthetic Fonts'}
                            className="min-h-[32px] px-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                            style={{
                              backgroundColor: showFontTray
                                ? theme.primary
                                : isDarkUI
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.06)',
                              color: showFontTray ? theme.onPrimary : paperInkColor,
                            }}
                          >
                            <span>Aa</span>
                          </button>

                          {/* Quick Add Movable Text Block */}
                          {onSetTextBlocks && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => {
                                pushUndo(currentEntry);
                                const nb: JournalTextBlock = {
                                  id: `tb-${Date.now()}`,
                                  text: '',
                                  x: 24,
                                  y: 44,
                                  fontFamily: currentEntry.fontFamily,
                                  color: paperInkColor,
                                  fontSize: 16,
                                };
                                onSetTextBlocks(currentEntry.id, [...(currentEntry.textBlocks || []), nb]);
                                setActiveTextBlockId(nb.id);
                              }}
                              title={isAr ? 'إضافة نص متحرك' : 'Add movable text'}
                              className="min-h-[32px] px-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              style={{
                                backgroundColor: isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                                color: paperInkColor,
                              }}
                            >
                              <Type className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {onSetAiExcluded && (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => onSetAiExcluded(currentEntry.id, !currentEntry.aiExcluded)}
                              title={
                                isAr
                                  ? 'صفحة خاصة لا يقرأها الـ AI في الملخصات أو التقارير الشهرية'
                                  : 'Keep this page excluded from AI summaries & monthly reports'
                              }
                              className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                              style={{
                                backgroundColor: currentEntry.aiExcluded
                                  ? '#7C3AED'
                                  : isDarkUI
                                    ? 'rgba(255,255,255,0.12)'
                                    : 'rgba(0,0,0,0.06)',
                                color: currentEntry.aiExcluded ? '#FFFFFF' : paperInkColor,
                              }}
                            >
                              <Lock className="w-3 h-3" />
                              <span className="hidden md:inline">
                                {currentEntry.aiExcluded
                                  ? isAr ? 'خاصة لا يقرأها AI 🔒' : 'AI Excluded 🔒'
                                  : isAr ? 'مسموح للـ AI' : 'AI Allowed'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => setExpandedEditor((v) => !v)}
                            title={isAr ? 'توسيع أو تصغير الصفحة' : 'Expand or compact page'}
                            className="min-h-[32px] px-2 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            style={{
                              backgroundColor: isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                              color: paperInkColor,
                            }}
                          >
                            {expandedEditor ? (isAr ? 'تصغير' : 'Compact') : (isAr ? 'توسيع' : 'Expand')}
                          </button>

                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => {
                              setShowDoodleTray((v) => !v);
                              setShowStickerTray(false);
                              setShowPaperTray(false);
                              setShowFontTray(false);
                              setSelectedItem(null);
                            }}
                            title={isAr ? 'أداة الرسم الحر ✏️' : 'Freehand Drawing ✏️'}
                            className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                            style={{
                              backgroundColor: showDoodleTray
                                ? theme.primary
                                : isDarkUI
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.06)',
                              color: showDoodleTray ? theme.onPrimary : paperInkColor,
                              border: showDoodleTray ? `1.5px solid ${theme.primary}` : '1.5px solid transparent',
                            }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{isAr ? 'رسم ✏️' : 'Draw ✏️'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingText((v) => !v)}
                            className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                            style={{
                              backgroundColor: editingText ? theme.primary : isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                              color: editingText ? theme.onPrimary : paperInkColor,
                            }}
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {editingText ? (isAr ? 'تم' : 'Done') : (isAr ? 'تعديل' : 'Edit')}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Grouped Google Fonts Picker Tray (Aa) */}
                      <AnimatePresence>
                        {showFontTray && (
                          <motion.div
                            initial={{opacity: 0, height: 0}}
                            animate={{opacity: 1, height: 'auto'}}
                            exit={{opacity: 0, height: 0}}
                            onClick={(e) => e.stopPropagation()}
                            className="overflow-hidden relative z-30 mb-3"
                          >
                            <div
                              className="rounded-2xl p-3 space-y-2.5 shadow-lg"
                              style={{
                                backgroundColor: isDarkUI ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
                                color: isDarkUI ? '#FFFFFF' : '#0F172A',
                                border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
                              }}
                            >
                              {JOURNAL_FONT_GROUPS.map((grp) => (
                                <div key={grp.id} className="space-y-1.5">
                                  <div className="text-[11px] font-extrabold opacity-80">
                                    {isAr ? grp.titleAr : grp.titleEn}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {grp.fonts.map((f) => {
                                      const activeFont =
                                        (activeTextBlockId
                                          ? currentEntry.textBlocks?.find((b) => b.id === activeTextBlockId)?.fontFamily
                                          : currentEntry.fontFamily) === f.family;
                                      return (
                                        <button
                                          key={f.family}
                                          type="button"
                                          onClick={() => {
                                            pushUndo(currentEntry);
                                            if (activeTextBlockId && onSetTextBlocks) {
                                              onSetTextBlocks(
                                                currentEntry.id,
                                                (currentEntry.textBlocks || []).map((b) =>
                                                  b.id === activeTextBlockId ? {...b, fontFamily: f.family} : b
                                                )
                                              );
                                            }
                                            if (onSetFontFamily) {
                                              onSetFontFamily(currentEntry.id, f.family);
                                            }
                                          }}
                                          className="min-h-[34px] px-3 rounded-xl text-sm cursor-pointer transition-transform active:scale-95"
                                          style={{
                                            fontFamily: f.family,
                                            backgroundColor: activeFont
                                              ? theme.primary
                                              : isDarkUI
                                                ? 'rgba(255,255,255,0.08)'
                                                : 'rgba(15,23,42,0.06)',
                                            color: activeFont
                                              ? theme.onPrimary
                                              : isDarkUI
                                                ? '#FFFFFF'
                                                : '#0F172A',
                                          }}
                                        >
                                          {f.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Compact Daily Summary Strip (Habits, Tasks, Study Hours & Tags for this date) */}
                      {(() => {
                        const dISO = currentEntry.date;
                        const dh = state.dailyHabits[dISO];
                        const chips: string[] = [];
                        if (dh?.water) chips.push(`💧 ${dh.water}`);
                        if (dh?.quranPages) chips.push(`📖 ${dh.quranPages}`);
                        if (dh?.steps) chips.push(`👟 ${dh.steps}`);
                        if (dh?.supplements?.length) chips.push(`💊 ${dh.supplements.length}`);
                        if (dh?.custom) {
                          for (const ch of state.customHabits) {
                            const val = dh.custom[ch.id] || 0;
                            if (val >= Math.max(1, ch.target)) {
                              chips.push(`${ch.emoji} ${isAr ? ch.nameAr : ch.nameEn}`);
                            }
                          }
                        }
                        const completedTasks = state.agendaEvents.filter((ev) =>
                          ev.isRecurring
                            ? (ev.completedDates || []).includes(dISO)
                            : ev.date === dISO && ev.completed
                        );
                        const dayStudyHours = state.studyLogs
                          .filter((l) => l.date === dISO)
                          .reduce((s, l) => s + (l.hours || 0), 0);
                        const dayTags = state.journalTagsByDate?.[dISO] || [];
                        if (chips.length === 0 && completedTasks.length === 0 && dayStudyHours === 0 && dayTags.length === 0) {
                          return null;
                        }
                        return (
                          <div
                            className="relative z-10 mb-3 rounded-xl px-2.5 py-2 flex flex-wrap items-center gap-1.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.035)',
                              color: paperInkColor,
                              border: `1px solid ${isDarkUI ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)'}`,
                            }}
                          >
                            <span className="opacity-70">{isAr ? 'ملخص اليوم:' : 'Day Summary:'}</span>
                            {chips.map((c, idx) => (
                              <span
                                key={`h-${idx}`}
                                className="px-2 py-0.5 rounded-full"
                                style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`}}
                              >
                                {c}
                              </span>
                            ))}
                            {completedTasks.length > 0 && (
                              <span
                                className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                title={completedTasks.map((t) => t.title).join(', ')}
                              >
                                ✅ {completedTasks.length} {isAr ? (completedTasks.length === 1 ? 'مهمة' : 'مهام') : 'tasks'}
                              </span>
                            )}
                            {dayStudyHours > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                                📚 {dayStudyHours.toFixed(1)}h
                              </span>
                            )}
                            {dayTags.map((tag, idx) => (
                              <span
                                key={`tg-${idx}`}
                                className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Diary Body Text (Always-Ready Direct Cursor Editing!) */}
                      <div className="relative z-10 max-w-prose">
                        {editingText && (
                          <div className="flex items-center gap-1 flex-wrap mb-2">
                            {MOOD_KEYS.map((mk) => {
                              const active = currentEntry.mood === mk;
                              return (
                                <button
                                  key={mk}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() =>
                                    onUpdateEntryText(
                                      currentEntry.id,
                                      currentEntry.text,
                                      mk,
                                      MOOD_META[mk].emoji
                                    )
                                  }
                                  className="w-8 h-8 rounded-xl text-base flex items-center justify-center cursor-pointer"
                                  style={{
                                    backgroundColor: active
                                      ? `rgba(${theme.primaryRgb}, 0.25)`
                                      : state.nightMode
                                        ? 'rgba(255,255,255,0.08)'
                                        : 'rgba(0,0,0,0.05)',
                                    border: active ? `1.5px solid ${theme.primary}` : '1.5px solid transparent',
                                  }}
                                >
                                  {MOOD_META[mk].emoji}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <textarea
                          rows={Math.max(4, Math.min(18, (currentEntry.text.match(/\n/g)?.length ?? 0) + 3))}
                          value={currentEntry.text}
                          onPointerDown={(e) => e.stopPropagation()}
                          onFocus={(e) => {
                            setEditingText(true);
                            pushUndo(currentEntry);
                            e.currentTarget.style.height = 'auto';
                            e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                          }}
                          onBlur={() => setEditingText(false)}
                          onChange={(e) => {
                            e.target.style.height = 'auto';
                            e.target.style.height = `${e.target.scrollHeight}px`;
                            onUpdateEntryText(currentEntry.id, e.target.value);
                          }}
                          placeholder={
                            isAr
                              ? 'اضغط في أي مكان واكتب كل اللي في بالك على الصفحة دي... ✨'
                              : 'Click anywhere on the page and start writing freely... ✨'
                          }
                          className="w-full rounded-xl px-2 py-1.5 text-sm sm:text-[15px] leading-[30px] font-medium outline-none resize-none select-text bg-transparent transition-colors focus:bg-white/40 dark:focus:bg-slate-900/35"
                          style={{
                            color: paperInkColor,
                            border: editingText ? `1.5px solid ${theme.primary}55` : '1.5px solid transparent',
                            minHeight: 110,
                          }}
                        />

                        {/* On-Demand Optional AI Summary + Infinite Expand */}
                        <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                          {currentEntry.aiExcluded ? (
                            <span
                              className="min-h-[28px] px-2.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"
                              style={{backgroundColor: 'rgba(124,58,237,0.14)', color: '#6D28D9'}}
                            >
                              <Lock className="w-3 h-3" />
                              {isAr ? 'صفحة خاصة — مستثناة من قراءة الـ AI' : 'Private page — excluded from AI'}
                            </span>
                          ) : (
                            currentEntry.text.trim().length > 0 && !currentEntry.aiSummary && (
                              <button
                                type="button"
                                disabled={summarizingId === currentEntry.id}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={() => handleSummarizeEntry(currentEntry)}
                                className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-100 opacity-85 disabled:opacity-60"
                                style={{
                                  backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                                  color: accent,
                                  border: `1px solid rgba(${theme.primaryRgb}, 0.28)`,
                                }}
                              >
                                {summarizingId === currentEntry.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3" />
                                )}
                                <span>
                                  {summarizingId === currentEntry.id
                                    ? isAr ? 'جاري التلخيص...' : 'Summarizing...'
                                    : isAr ? 'لخّص بالـ AI ✨' : 'AI Summary ✨'}
                                </span>
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => setPaperExtraHeight((h) => h + 280)}
                            className="min-h-[28px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer opacity-80 hover:opacity-100"
                            style={{
                              backgroundColor: isDarkUI ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)',
                              color: paperInkColor,
                            }}
                          >
                            <ArrowDown className="w-3 h-3" />
                            <span>{isAr ? '+ مد الورقة' : '+ Extend Page'}</span>
                          </button>
                          {summaryError && summarizingId === null && (
                            <span className="text-[11px] text-rose-500 font-medium">{summaryError}</span>
                          )}
                        </div>

                        {currentEntry.aiSummary && (
                          <div
                            className="mt-2.5 rounded-xl px-3 py-2 text-xs leading-relaxed flex items-start justify-between gap-2"
                            style={{
                              backgroundColor: state.nightMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
                              borderInlineStart: `3px solid ${theme.primary}`,
                            }}
                          >
                            <div>
                              <strong className="me-1">{isAr ? 'ملخص لطيف:' : 'Gentle note:'}</strong>
                              {currentEntry.aiSummary}
                            </div>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => onSetEntrySummary(currentEntry.id, undefined)}
                              aria-label={isAr ? 'مسح الملخص' : 'Remove summary'}
                              className="p-0.5 opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* FREEHAND DRAWING / DOODLE LAYER */}
                      <JournalDoodleLayer
                        strokes={currentEntry.doodles || []}
                        active={showDoodleTray}
                        color={drawColor}
                        width={drawWidth}
                        eraser={drawEraser}
                        arrowMode={drawArrowMode}
                        canvasSize={canvasSize}
                        onCommitStroke={(stroke) => {
                          pushUndo(currentEntry);
                          onSetDoodles(currentEntry.id, [...(currentEntry.doodles || []), stroke]);
                        }}
                      />

                      {/* FREELY DRAGGABLE TAP-TO-TYPE TEXT BLOCKS */}
                      {(currentEntry.textBlocks || []).map((tb) => {
                        const isTbActive = activeTextBlockId === tb.id;
                        return (
                          <div
                            key={tb.id}
                            data-text-block="true"
                            style={{
                              left: `${tb.x}%`,
                              top: `${tb.y}%`,
                              zIndex: isTbActive ? 35 : 22,
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTextBlockId(tb.id);
                            }}
                            className={`absolute min-w-[120px] max-w-[75%] rounded-xl p-1.5 transition-shadow ${
                              isTbActive
                                ? 'ring-2 ring-sky-400 bg-white/75 dark:bg-slate-900/75 shadow-lg'
                                : 'hover:ring-1 hover:ring-black/20'
                            }`}
                          >
                            {isTbActive && (
                              <div className="flex items-center justify-between gap-2 pb-1 text-[10px]">
                                <button
                                  type="button"
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    const rect = canvasRef.current?.getBoundingClientRect();
                                    if (!rect) return;
                                    textDragRef.current = {
                                      id: tb.id,
                                      startX: e.clientX,
                                      startY: e.clientY,
                                      origX: tb.x,
                                      origY: tb.y,
                                      rectW: rect.width,
                                      rectH: rect.height,
                                    };
                                  }}
                                  className="cursor-move px-1.5 py-0.5 rounded bg-slate-900/10 dark:bg-white/15 flex items-center gap-1"
                                  title={isAr ? 'اسحب النص لأي مكان' : 'Drag text anywhere'}
                                >
                                  <Move className="w-3 h-3" />
                                  <span>{isAr ? 'اسحب' : 'Move'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!onSetTextBlocks) return;
                                    pushUndo(currentEntry);
                                    onSetTextBlocks(
                                      currentEntry.id,
                                      (currentEntry.textBlocks || []).filter((x) => x.id !== tb.id)
                                    );
                                    setActiveTextBlockId(null);
                                  }}
                                  className="text-rose-500 p-0.5 cursor-pointer"
                                  aria-label={isAr ? 'حذف النص' : 'Delete text'}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                            <textarea
                              autoFocus={isTbActive && !tb.text}
                              rows={Math.max(1, (tb.text.match(/\n/g)?.length ?? 0) + 1)}
                              value={tb.text}
                              placeholder={isAr ? 'اكتب هنا...' : 'Type here...'}
                              onPointerDown={(e) => e.stopPropagation()}
                              onFocus={() => {
                                setActiveTextBlockId(tb.id);
                                pushUndo(currentEntry);
                              }}
                              onChange={(e) => {
                                if (!onSetTextBlocks) return;
                                onSetTextBlocks(
                                  currentEntry.id,
                                  (currentEntry.textBlocks || []).map((x) =>
                                    x.id === tb.id ? {...x, text: e.target.value} : x
                                  )
                                );
                              }}
                              className="w-full bg-transparent outline-none resize-none leading-snug font-semibold select-text"
                              style={{
                                fontFamily: tb.fontFamily || currentEntry.fontFamily || undefined,
                                fontSize: tb.fontSize || 16,
                                color: tb.color || paperInkColor,
                              }}
                            />
                          </div>
                        );
                      })}

                      {/* FREELY DRAGGABLE, PINCH-ZOOMABLE & ROTATABLE PHOTOS */}
                      {(currentEntry.photos || []).map((photo) => {
                        const isSelected =
                          selectedItem?.kind === 'photo' && selectedItem.id === photo.id;
                        const scale = clamp(photo.scale ?? 1, 0.45, 2.0);
                        const rotate = photo.rotate ?? 0;
                        const frame: PhotoFrameStyle = photo.frameStyle || 'polaroid';
                        const baseW = canvasSize.w < 460 ? 132 : 164;

                        return (
                          <ScrapTransformItem
                            key={photo.id}
                            kind="photo"
                            xPercent={photo.x ?? 50}
                            yPercent={photo.y ?? 58}
                            scaleValue={scale}
                            rotateDeg={rotate}
                            baseWidth={baseW}
                            zIndex={isSelected ? currentMaxZ + 5 : photo.zIndex || 12}
                            canvasSize={canvasSize}
                            canvasRef={canvasRef}
                            isSelected={isSelected}
                            ringClassName="ring-2 ring-offset-2 ring-sky-400 rounded-md"
                            handleAccent={theme.primary}
                            onSelect={() => setSelectedItem({kind: 'photo', id: photo.id})}
                            onDragStateChange={setIsDraggingItem}
                            onCommit={(patch) => updateActivePhoto(photo.id, patch)}
                          >
                            {/* Washi Tape Strips Frame */}
                            {frame === 'washi' && (
                              <>
                                <span
                                  className="pointer-events-none absolute -top-2.5 start-3 w-11 h-4 -rotate-12 z-20 opacity-85"
                                  style={{
                                    background: `linear-gradient(90deg, rgba(${theme.primaryRgb},0.55), rgba(255,255,255,0.65))`,
                                    borderRadius: 2,
                                  }}
                                />
                                <span
                                  className="pointer-events-none absolute -top-2.5 end-3 w-11 h-4 rotate-12 z-20 opacity-85"
                                  style={{
                                    background: 'linear-gradient(90deg, rgba(251,191,36,0.55), rgba(255,240,200,0.75))',
                                    borderRadius: 2,
                                  }}
                                />
                              </>
                            )}

                            <div
                              className={
                                frame === 'friendship'
                                  ? 'p-[3px] rounded-2xl shadow-xl relative'
                                  : frame === 'polaroid'
                                    ? 'bg-white p-2 pb-2.5 rounded-[4px] shadow-xl border border-black/10'
                                    : frame === 'washi'
                                      ? 'bg-white p-1 rounded-[3px] shadow-lg'
                                      : frame === 'rounded'
                                        ? 'rounded-2xl overflow-hidden shadow-xl ring-2 ring-white/80'
                                        : 'rounded-sm overflow-hidden shadow-md'
                              }
                              style={
                                frame === 'friendship'
                                  ? {background: 'linear-gradient(135deg, #EC4899 0%, #F59E0B 50%, #FB7185 100%)'}
                                  : undefined
                              }
                            >
                              {frame === 'friendship' && (
                                <span
                                  className="pointer-events-none absolute -top-2.5 -end-2 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-xs z-20"
                                  aria-hidden="true"
                                >
                                  🫶
                                </span>
                              )}
                              <div className={frame === 'friendship' ? 'bg-white p-1.5 pb-2 rounded-[13px]' : ''}>
                                <img
                                  src={photo.dataUrl}
                                  alt={photo.caption || ''}
                                  draggable={false}
                                  className={`w-full object-cover pointer-events-none select-none ${
                                    frame === 'polaroid'
                                      ? 'h-32 sm:h-36 rounded-[2px]'
                                      : frame === 'friendship'
                                        ? 'h-32 sm:h-36 rounded-[10px]'
                                        : frame === 'rounded'
                                          ? 'h-36 sm:h-40 rounded-2xl'
                                          : 'h-36 sm:h-40'
                                  }`}
                                />
                                {(frame === 'polaroid' || frame === 'friendship') && (
                                  <input
                                    type="text"
                                    value={photo.caption || ''}
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onChange={(e) =>
                                      onUpdatePhotoCaption(currentEntry.id, photo.id, e.target.value)
                                    }
                                    placeholder={
                                      frame === 'friendship'
                                        ? isAr ? 'لحظة صداقة حلوة 🫶' : 'Friendship memory 🫶'
                                        : isAr ? 'تعليق صغير...' : 'Caption...'
                                    }
                                    className={`w-full mt-1.5 bg-transparent text-center text-[10px] font-semibold outline-none select-text ${
                                      frame === 'friendship'
                                        ? 'text-pink-700 placeholder:text-pink-400'
                                        : 'text-slate-700 placeholder:text-slate-400'
                                    }`}
                                  />
                                )}
                              </div>
                            </div>
                          </ScrapTransformItem>
                        );
                      })}

                      {/* FREELY DRAGGABLE, PINCH-ZOOMABLE & ROTATABLE STICKERS */}
                      {(currentEntry.stickers || []).map((stk) => {
                        const isSelected =
                          selectedItem?.kind === 'sticker' && selectedItem.id === stk.id;
                        const size = clamp(stk.size ?? (stk.imageDataUrl ? 84 : 44), 24, 150);
                        const rotate = stk.rotate ?? 0;

                        return (
                          <ScrapTransformItem
                            key={stk.id}
                            kind="sticker"
                            xPercent={stk.x}
                            yPercent={stk.y}
                            sizePx={size}
                            rotateDeg={rotate}
                            baseWidth={size + 10}
                            baseHeight={size + 10}
                            zIndex={isSelected ? currentMaxZ + 6 : stk.zIndex || 20}
                            canvasSize={canvasSize}
                            canvasRef={canvasRef}
                            isSelected={isSelected}
                            ringClassName={
                              stk.imageDataUrl
                                ? 'ring-2 ring-sky-400 rounded-xl bg-sky-400/10'
                                : 'ring-2 ring-sky-400 rounded-full bg-sky-400/10'
                            }
                            handleAccent={theme.primary}
                            filterCss="drop-shadow(0 4px 8px rgba(0,0,0,0.18))"
                            onSelect={() => setSelectedItem({kind: 'sticker', id: stk.id})}
                            onDragStateChange={setIsDraggingItem}
                            onCommit={(patch) => updateActiveSticker(stk.id, patch)}
                          >
                            {stk.imageDataUrl ? (
                              <img
                                src={stk.imageDataUrl}
                                alt=""
                                draggable={false}
                                className="w-full h-full object-contain pointer-events-none select-none"
                              />
                            ) : (
                              <span className="pointer-events-none select-none">{stk.emoji}</span>
                            )}
                          </ScrapTransformItem>
                        );
                      })}
                    </div>

                    {/* Bottom Page Footer with Page Number & Swipe Hint */}
                    <div
                      className="relative z-10 flex items-center justify-between px-5 sm:px-7 py-2.5 text-[11px] font-medium border-t border-black/10 dark:border-white/10"
                      style={{color: paperMutedColor}}
                    >
                      <span className="truncate">
                        <span className="lg:hidden">
                          {isAr ? 'اسحب يمين أو شمال للتقليب · اضغط في أي مكان للكتابة' : 'Swipe to turn pages · Tap anywhere to type'}
                        </span>
                        <span className="hidden lg:inline">
                          {isAr ? 'اضغط في أي مكان للكتابة أو اسحب لتقليب الصفحة' : 'Tap anywhere to type · Swipe or use arrows to turn pages'}
                        </span>
                      </span>
                      <span className="tabular-nums font-bold shrink-0">
                        {isAr
                          ? `صفحة ${Math.max(1, safeIndex - 1)} من ${filteredEntries.length}`
                          : `Page ${Math.max(1, safeIndex - 1)} of ${filteredEntries.length}`}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Sleek Floating Mini-Toolbar for Selected Photo or Sticker */}
        <AnimatePresence>
          {hasActiveSurface && selectedPhoto && (
            <motion.div
              key={`tb-photo-${selectedPhoto.id}`}
              initial={{opacity: 0, y: 8, scale: 0.97}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 6, scale: 0.97}}
              className="mt-3 glass-surface-strong rounded-2xl p-3.5 shadow-xl space-y-3"
              style={{border: `1.5px solid ${theme.primary}55`}}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold flex items-center gap-1.5" style={{color: accent}}>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل الصورة المحددة' : 'Edit Selected Photo'}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={isAr ? 'للأمام' : 'Bring forward'}
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        zIndex: currentMaxZ + 1,
                      })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={isAr ? 'للخلف' : 'Send backward'}
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        zIndex: Math.max(1, currentMinZ - 1),
                      })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={isAr ? 'حذف الصورة' : 'Delete photo'}
                    onClick={() => {
                      removeActivePhoto(selectedPhoto.id);
                      setSelectedItem(null);
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 cursor-pointer"
                    style={{backgroundColor: 'rgba(244,63,94,0.12)'}}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Resize & Rotate Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold w-12 shrink-0" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الحجم' : 'Size'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        scale: Number(clamp((selectedPhoto.scale ?? 1) - 0.1, 0.45, 2.0).toFixed(2)),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.45}
                    max={2.0}
                    step={0.05}
                    value={selectedPhoto.scale ?? 1}
                    onChange={(e) =>
                      updateActivePhoto(selectedPhoto.id, {
                        scale: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-sky-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        scale: Number(clamp((selectedPhoto.scale ?? 1) + 0.1, 0.45, 2.0).toFixed(2)),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold w-12 shrink-0" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'تدوير' : 'Rotate'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        rotate: clamp((selectedPhoto.rotate ?? 0) - 8, -45, 45),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={selectedPhoto.rotate ?? 0}
                    onChange={(e) =>
                      updateActivePhoto(selectedPhoto.id, {
                        rotate: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-sky-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActivePhoto(selectedPhoto.id, {
                        rotate: clamp((selectedPhoto.rotate ?? 0) + 8, -45, 45),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Frame Style Switcher */}
              <div className="flex flex-wrap items-center gap-1.5">
                {FRAME_OPTIONS.map((opt) => {
                  const locked = Boolean(opt.requiresFriendship && !state.unlockedFriendshipFrame);
                  const active = (selectedPhoto.frameStyle || 'polaroid') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      title={
                        locked
                          ? isAr
                            ? 'يتفتح لما تكمل تحدي 7 أيام مع صديق!'
                            : 'Unlock by completing a 7-day Friend Challenge!'
                          : undefined
                      }
                      onClick={() => {
                        if (locked) return;
                        updateActivePhoto(selectedPhoto.id, {
                          frameStyle: opt.id,
                        });
                      }}
                      className={`min-h-[32px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all ${
                        locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      style={{
                        background: active
                          ? opt.id === 'friendship'
                            ? 'linear-gradient(135deg, #EC4899, #F59E0B)'
                            : theme.primary
                          : 'var(--theme-soft)',
                        color: active ? (opt.id === 'friendship' ? '#FFFFFF' : theme.onPrimary) : 'var(--theme-ink)',
                      }}
                    >
                      <span>{locked ? '🔒' : opt.emoji}</span>
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {hasActiveSurface && selectedSticker && (
            <motion.div
              key={`tb-stk-${selectedSticker.id}`}
              initial={{opacity: 0, y: 8, scale: 0.97}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 6, scale: 0.97}}
              className="mt-3 glass-surface-strong rounded-2xl p-3.5 shadow-xl space-y-2.5"
              style={{border: `1.5px solid ${theme.primary}55`}}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold flex items-center gap-1.5" style={{color: accent}}>
                  {selectedSticker.imageDataUrl ? (
                    <img
                      src={selectedSticker.imageDataUrl}
                      alt=""
                      className="w-6 h-6 object-contain rounded"
                    />
                  ) : (
                    <span className="text-base">{selectedSticker.emoji}</span>
                  )}
                  <span>{isAr ? 'تعديل الستيكر المحدد' : 'Edit Selected Sticker'}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={isAr ? 'للأمام' : 'Bring forward'}
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        zIndex: currentMaxZ + 1,
                      })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={isAr ? 'للخلف' : 'Send backward'}
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        zIndex: Math.max(1, currentMinZ - 1),
                      })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={isAr ? 'حذف الستيكر' : 'Delete sticker'}
                    onClick={() => {
                      removeActiveSticker(selectedSticker.id);
                      setSelectedItem(null);
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 cursor-pointer"
                    style={{backgroundColor: 'rgba(244,63,94,0.12)'}}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold w-12 shrink-0" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الحجم' : 'Size'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        size: clamp((selectedSticker.size ?? 44) - 6, 24, 150),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={24}
                    max={150}
                    step={2}
                    value={selectedSticker.size ?? 44}
                    onChange={(e) =>
                      updateActiveSticker(selectedSticker.id, {
                        size: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-sky-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        size: clamp((selectedSticker.size ?? 44) + 6, 24, 150),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold w-12 shrink-0" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'تدوير' : 'Rotate'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        rotate: clamp((selectedSticker.rotate ?? 0) - 10, -60, 60),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    step={1}
                    value={selectedSticker.rotate ?? 0}
                    onChange={(e) =>
                      updateActiveSticker(selectedSticker.id, {
                        rotate: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-sky-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSticker(selectedSticker.id, {
                        rotate: clamp((selectedSticker.rotate ?? 0) + 10, -60, 60),
                      })
                    }
                    className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notebook Navigation & Creative Bottom Toolbar */}
        <div className="mt-3 glass-card rounded-3xl p-3 sm:p-4 space-y-3">
          {/* Page Flip Controls Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => flipPage(-1)}
              className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 transition-transform active:scale-95"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isAr ? 'الصفحة السابقة' : 'Previous Page'}</span>
            </button>

            <div className="flex items-center gap-2">
              {!isCover && !isToc && (
                <button
                  type="button"
                  onClick={() => {
                    setFlipDirection(-1);
                    setPageIndex(1);
                  }}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`, color: accent}}
                  title={isAr ? 'ارجع للفهرس' : 'Back to Index'}
                >
                  📑 {isAr ? 'الفهرس' : 'Index'}
                </button>
              )}
              <span className="text-xs font-bold tabular-nums" style={{color: accent}}>
                {isCover
                  ? isAr
                    ? 'الغلاف 📕'
                    : 'Cover 📕'
                  : isToc
                    ? isAr
                      ? 'الفهرس 📑'
                      : 'Index 📑'
                    : `${Math.max(1, safeIndex - 1)} / ${filteredEntries.length}`}
              </span>
            </div>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => flipPage(1)}
              className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 transition-transform active:scale-95"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              <span>
                {isCover
                  ? isAr
                    ? 'افتح الفهرس'
                    : 'Open Index'
                  : isAr
                    ? 'الصفحة التالية'
                    : 'Next Page'}
              </span>
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Creative Scrapbook Action Dock */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-black/10 dark:border-white/10">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-95 transition-transform"
            >
              <ImagePlus className="w-4 h-4" />
              <span>
                {uploading
                  ? isAr ? 'جاري الرفع...' : 'Adding...'
                  : isCover
                    ? isAr ? 'صورة للغلاف 📸' : 'Cover Photo 📸'
                    : isAr ? 'إضافة صورة 📸' : 'Add Photo 📸'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowStickerTray((v) => !v);
                setShowPaperTray(false);
              }}
              className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: showStickerTray ? theme.primary : 'var(--theme-soft)',
                color: showStickerTray ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              <Sticker className="w-4 h-4" />
              <span>{isAr ? 'ستيكرات ✨' : 'Stickers ✨'}</span>
            </button>

            {isCover && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCoverStyle({foilStyle: foilStyle === 'gold' ? 'silver' : 'gold'})
                  }
                  className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: 'var(--theme-soft)',
                    color: 'var(--theme-ink)',
                    border: `1.5px solid ${foilStyle === 'gold' ? '#EAB308' : '#94A3B8'}`,
                  }}
                >
                  <span>{foilStyle === 'gold' ? '✨' : '🤍'}</span>
                  <span>
                    {foilStyle === 'gold'
                      ? isAr ? 'عنوان ذهبي' : 'Gold Foil'
                      : isAr ? 'عنوان فضي' : 'Silver Foil'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCoverStyle({showElasticBand: !showElasticBand})}
                  className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: showElasticBand ? theme.primary : 'var(--theme-soft)',
                    color: showElasticBand ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span>🎗️</span>
                  <span>{isAr ? 'رباط الدفتر' : 'Elastic Band'}</span>
                </button>
              </>
            )}

            {currentEntry && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowDoodleTray((v) => !v);
                    setShowStickerTray(false);
                    setShowPaperTray(false);
                    setSelectedItem(null);
                  }}
                  className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: showDoodleTray ? theme.primary : 'var(--theme-soft)',
                    color: showDoodleTray ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <Pencil className="w-4 h-4" />
                  <span>{isAr ? 'خربشة / رسم حر ✏️' : 'Doodle ✏️'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPaperTray((v) => !v);
                    setShowStickerTray(false);
                    setShowDoodleTray(false);
                  }}
                  className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: showPaperTray ? theme.primary : 'var(--theme-soft)',
                    color: showPaperTray ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <Layers className="w-4 h-4" />
                  <span>{isAr ? 'شكل الورقة' : 'Paper'}</span>
                </button>
              </>
            )}

            {currentEntry && (
              confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteEntry(currentEntry.id);
                      setConfirmDelete(false);
                      setPageIndex((prev) => Math.max(0, prev - 1));
                    }}
                    className="min-h-[40px] px-3 rounded-2xl text-xs font-bold bg-rose-500 text-white cursor-pointer"
                  >
                    {isAr ? 'تأكيد الحذف' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[40px] px-2.5 rounded-2xl text-xs font-semibold cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] min-w-[40px] rounded-2xl flex items-center justify-center opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  aria-label={isAr ? 'حذف الصفحة' : 'Delete page'}
                  title={isAr ? 'حذف الصفحة' : 'Delete page'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )
            )}
          </div>

          {/* Expandable Unlocked Stickers Tray + Automatic Sticker Sheet Cutter */}
          <AnimatePresence>
            {showStickerTray && (
              <motion.div
                initial={{opacity: 0, height: 0}}
                animate={{opacity: 1, height: 'auto'}}
                exit={{opacity: 0, height: 0}}
                className="overflow-hidden"
              >
                <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-3">
                  {/* Hidden file inputs for Sticker Sheet Cutter & Direct Single Sticker Upload */}
                  <input
                    ref={stickerSheetInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleStickerSheetSelected}
                    className="hidden"
                  />
                  <input
                    ref={directStickerInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleDirectStickerSelected}
                    className="hidden"
                  />

                  {/* Automatic Sticker Sheet Cutter & Direct Upload Bar */}
                  <div
                    className="rounded-2xl p-3 space-y-2.5"
                    style={{
                      backgroundColor: `rgba(${theme.primaryRgb}, 0.08)`,
                      border: `1px dashed rgba(${theme.primaryRgb}, 0.4)`,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold flex items-center gap-1.5" style={{color: accent}}>
                          <Scissors className="w-3.5 h-3.5 shrink-0" />
                          <span>{isAr ? 'قص ملصقات من صورة ✂️✨' : 'Auto Sticker Sheet Cutter ✂️✨'}</span>
                        </div>
                        <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                          {isAr
                            ? 'ارفع شيت ملصقات بخلفية بيضاء أو سادة وهنقصلك كل ملصق لوحده بخلفية شفافة، أو ضيف ستيكر جاهز من جهازك!'
                            : 'Upload a sticker sheet on a solid/white background to auto-cut transparent PNGs, or add a ready sticker directly.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => directStickerInputRef.current?.click()}
                          className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
                          style={{
                            backgroundColor: 'var(--theme-glass-strong)',
                            color: 'var(--theme-ink)',
                            border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
                          }}
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{isAr ? 'إضافة ستيكر جاهز من جهازي' : 'Add Ready Sticker'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={cuttingSheet}
                          onClick={() => stickerSheetInputRef.current?.click()}
                          className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60 active:scale-95 transition-transform"
                        >
                          {cuttingSheet ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Scissors className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {cuttingSheet
                              ? isAr ? 'جاري القص...' : 'Cutting...'
                              : isAr ? 'استخراج ملصقات من صورة' : 'Upload Sticker Sheet'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Clear Helper Note below upload area */}
                    <p
                      className="text-[11px] font-medium px-2.5 py-1.5 rounded-xl"
                      style={{
                        backgroundColor: state.nightMode ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.65)',
                        color: 'var(--theme-muted)',
                      }}
                    >
                      💡{' '}
                      {isAr
                        ? 'لأحسن دقة: اختار صورة فيها ملصقات كبيرة وواضحة على خلفية بيضاء أو سادة'
                        : 'For best results: pick an image with large, clear stickers on a white or plain solid background'}
                    </p>

                    {lastSheetUrl && (
                      <div className="space-y-1.5 pt-1 border-t border-black/10 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold shrink-0 inline-flex items-center gap-1" style={{color: 'var(--theme-muted)'}}>
                            <span>{isAr ? 'حساسية القص:' : 'Cut sensitivity:'}</span>
                            <button
                              type="button"
                              onClick={() => setShowCutHelp((v) => !v)}
                              onMouseEnter={() => setShowCutHelp(true)}
                              onMouseLeave={() => setShowCutHelp(false)}
                              aria-label={isAr ? 'شرح حساسية القص' : 'Cut sensitivity help'}
                              className="w-4 h-4 rounded-full inline-flex items-center justify-center cursor-pointer hover:opacity-100 opacity-80"
                              style={{color: accent}}
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                            </button>
                          </span>
                          <input
                            type="range"
                            min={18}
                            max={96}
                            step={2}
                            value={cutThreshold}
                            onChange={(e) => setCutThreshold(Number(e.target.value))}
                            className="flex-1 min-w-[110px] accent-sky-500 cursor-pointer"
                          />
                          <span className="text-[10px] font-bold tabular-nums w-7 text-center">
                            {cutThreshold}
                          </span>
                          <button
                            type="button"
                            disabled={cuttingSheet}
                            onClick={() => runStickerCut(lastSheetUrl, cutThreshold, lastBatchIds)}
                            className="min-h-[28px] px-2.5 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                          >
                            {isAr ? 'إعادة القص' : 'Re-cut'}
                          </button>
                        </div>

                        {showCutHelp && (
                          <div
                            className="rounded-xl px-2.5 py-2 text-[11px] leading-relaxed font-medium"
                            style={{
                              backgroundColor: isDarkUI ? '#0F172A' : '#FFFFFF',
                              color: isDarkUI ? '#FFFFFF' : '#1E293B',
                              border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
                            }}
                          >
                            {isAr
                              ? 'بتتحكم في درجة مسح الخلفية: لو لقيت أجزاء من الخلفية لسه باينة زوّدها، ولو القص أكل جزء من الستيكر قلّلها'
                              : 'Controls how aggressively the background is removed: raise it if background scraps remain, or lower it if parts of the sticker get clipped.'}
                          </div>
                        )}
                      </div>
                    )}

                    {cutMessage && (
                      <p className="text-[11px] font-semibold" style={{color: accent}}>
                        {cutMessage}
                      </p>
                    )}
                  </div>

                  {/* My Custom Cut Stickers Library */}
                  {(state.customStickers || []).length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold flex items-center justify-between gap-2" style={{color: 'var(--theme-ink)'}}>
                        <span>
                          {isAr
                            ? `ملصقاتي الخاصة (${state.customStickers.length})`
                            : `My Custom Stickers (${state.customStickers.length})`}
                        </span>
                        <span className="text-[10px] font-normal" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'دوس لإضافتها على الغلاف أو الصفحة' : 'Tap to drop on cover or page'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {state.customStickers.map((item) => (
                          <div key={item.id} className="relative group">
                            <button
                              type="button"
                              onClick={() => handleStampSticker('✨', item.dataUrl)}
                              className="w-14 h-14 p-1 rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 overflow-hidden"
                              style={{
                                backgroundImage: state.nightMode
                                  ? 'linear-gradient(45deg, rgba(255,255,255,0.08) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.08) 75%), linear-gradient(45deg, rgba(255,255,255,0.08) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.08) 75%)'
                                  : 'linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.06) 75%), linear-gradient(45deg, rgba(0,0,0,0.06) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.06) 75%)',
                                backgroundSize: '12px 12px',
                                backgroundPosition: '0 0, 6px 6px',
                                border: '1px solid var(--theme-hairline)',
                              }}
                              title={isAr ? 'اضغط لإضافة الملصق' : 'Tap to place sticker'}
                            >
                              <img
                                src={item.dataUrl}
                                alt=""
                                draggable={false}
                                className="w-full h-full object-contain pointer-events-none select-none"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveCustomSticker(item.id)}
                              aria-label={isAr ? 'حذف الملصق' : 'Delete sticker'}
                              className="absolute -top-1.5 -end-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Built-in Unlocked Emoji Stickers */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {isAr
                          ? 'دوس على أي ستيكر يظهر فوق الصفحة، وبعدها اسحبه وكبّره ولفّه براحتك:'
                          : 'Tap any sticker to drop it on the page, then drag, resize & rotate:'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {unlockedStickers.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleStampSticker(emoji)}
                          className="w-10 h-10 rounded-xl text-2xl flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
                          style={{
                            backgroundColor: 'var(--theme-soft)',
                            border: '1px solid var(--theme-hairline)',
                          }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expandable Doodle / Freehand Drawing Toolbar */}
          <AnimatePresence>
            {showDoodleTray && currentEntry && (
              <motion.div
                initial={{opacity: 0, height: 0}}
                animate={{opacity: 1, height: 'auto'}}
                exit={{opacity: 0, height: 0}}
                className="overflow-hidden"
              >
                <div className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-center gap-2.5">
                  {/* Pen colors */}
                  <div className="flex items-center gap-1.5">
                    {[
                      theme.primary,
                      '#1E293B',
                      '#E11D48',
                      '#D97706',
                      '#059669',
                      '#2563EB',
                      '#9333EA',
                      '#FFFFFF',
                    ].map((col) => {
                      const active = !drawEraser && drawColor === col;
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => {
                            setDrawEraser(false);
                            setDrawColor(col);
                          }}
                          aria-label={col}
                          className="w-7 h-7 rounded-full cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: col,
                            border: '1.5px solid rgba(15,23,42,0.22)',
                            outline: active ? `2.5px solid ${theme.primary}` : 'none',
                            outlineOffset: '2px',
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Smooth Brush Size Slider */}
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <span className="text-[10px] font-bold shrink-0" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'السمك:' : 'Size:'}
                    </span>
                    <input
                      type="range"
                      min={1.5}
                      max={18}
                      step={0.5}
                      value={drawWidth}
                      onChange={(e) => setDrawWidth(Number(e.target.value))}
                      aria-label={isAr ? 'حجم الفرشاة' : 'Brush size'}
                      className="w-24 sm:w-28 cursor-pointer"
                      style={{accentColor: theme.primary}}
                    />
                    <span
                      className="rounded-full shrink-0 border border-black/15"
                      style={{
                        width: Math.max(6, Math.min(18, drawWidth)),
                        height: Math.max(6, Math.min(18, drawWidth)),
                        backgroundColor: drawEraser
                          ? 'var(--theme-muted)'
                          : drawColor === '#FFFFFF'
                            ? '#94A3B8'
                            : drawColor,
                      }}
                    />
                    <span className="text-[10px] font-bold tabular-nums w-6 text-center" style={{color: 'var(--theme-muted)'}}>
                      {Math.round(drawWidth)}
                    </span>
                  </div>

                  {/* Arrow Tool */}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawArrowMode((v) => !v);
                      setDrawEraser(false);
                    }}
                    className="min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: drawArrowMode && !drawEraser ? theme.primary : 'var(--theme-soft)',
                      color: drawArrowMode && !drawEraser ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    <ArrowUp className="w-3.5 h-3.5 rotate-45" />
                    <span>{isAr ? 'سهم ↗' : 'Arrow ↗'}</span>
                  </button>

                  {/* Eraser */}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawEraser((v) => !v);
                      setDrawArrowMode(false);
                    }}
                    className="min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: drawEraser ? theme.primary : 'var(--theme-soft)',
                      color: drawEraser ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{isAr ? 'ممحاة' : 'Eraser'}</span>
                  </button>

                  {/* Undo */}
                  <button
                    type="button"
                    disabled={(currentEntry.doodles || []).length === 0}
                    onClick={() => {
                      pushUndo(currentEntry);
                      onSetDoodles(currentEntry.id, (currentEntry.doodles || []).slice(0, -1));
                    }}
                    className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    title={isAr ? 'تراجع' : 'Undo'}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Clear doodles */}
                  <button
                    type="button"
                    disabled={(currentEntry.doodles || []).length === 0}
                    onClick={() => {
                      pushUndo(currentEntry);
                      onSetDoodles(currentEntry.id, []);
                    }}
                    className="min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 text-rose-600 dark:text-rose-400"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مسح الرسم' : 'Clear'}</span>
                  </button>
                </div>
                <p className="text-center text-[11px] pt-2" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'ارسمي أو خططي فوق الصفحة براحتك — دوسي تاني على «خربشة» لما تخلصي عشان تقلبي الصفحات ✨'
                    : 'Draw directly on the page — tap Doodle again when finished to flip or edit text ✨'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expandable Paper Texture Selector */}
          <AnimatePresence>
            {showPaperTray && currentEntry && (
              <motion.div
                initial={{opacity: 0, height: 0}}
                animate={{opacity: 1, height: 'auto'}}
                exit={{opacity: 0, height: 0}}
                className="overflow-hidden"
              >
                <div className="pt-2.5 border-t border-black/10 dark:border-white/10 flex flex-wrap justify-center gap-2">
                  {PAPER_OPTIONS.map((opt) => {
                    const active = activePaper === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetPaperStyle(currentEntry.id, opt.id)}
                        className="min-h-[36px] px-4 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                        style={{
                          backgroundColor: opt.swatch,
                          color: '#1F2937',
                          border: active ? `2.5px solid ${theme.primary}` : '1.5px solid rgba(0,0,0,0.14)',
                        }}
                      >
                        <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Optional 4-Digit Journal PIN Lock Modal */}
      <JournalPinModal
        open={showPinModal}
        onClose={() => setShowPinModal(false)}
        lockConfig={state.journalLock}
        theme={theme}
        isAr={isAr}
        isF={isF}
        onSaveLock={(cfg) => {
          onSetJournalLock(cfg);
          setPinUnlocked(true);
        }}
        onLockNow={() => setPinUnlocked(false)}
      />
    </div>
  );
};
