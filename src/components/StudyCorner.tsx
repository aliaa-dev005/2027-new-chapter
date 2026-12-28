import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {BookOpen, Check, ChevronLeft, ChevronRight, Globe2, Lock, Maximize2, Minimize2, Minus, Pause, PenLine, Play, Plus, RotateCcw, RotateCw, Share2, Sparkles, Trash2, Volume2, VolumeX, Zap} from 'lucide-react';
import type {AgendaEvent, AppState, FlipClockSkinId, PassportCoverColor, PassportStamp, PlacedSticker, StudyLogEntry, StudySubject, StudyTask, SyllabusPlan, ThemeWorld} from '../types';
import type {StoryCardData} from './StoryCardModal';
import {ScrapTransformItem} from './ScrapTransformItem';
import {FLIP_CLOCK_SKINS, FlipClockDisplay} from './FlipClockDisplay';
import {ModalPortal} from './ModalPortal';
import {PassportStampSvg} from './PassportStampSvg';
import {SubjectBreakdownCard} from './SubjectBreakdownCard';
import {SyllabusSplitter} from './SyllabusSplitter';
import {UnifiedStickerDrawer} from './UnifiedStickerDrawer';
import {getCopy} from '../i18n';
import {
  CONTINENT_META,
  CONTINENT_POLYGONS,
  DEPARTURE_HUB,
  WORLD_DESTINATIONS,
  type ContinentId,
  type WorldDestination,
} from '../data/worldDestinations';
import {getTotalFocusMiles, getVisitedCountryIds} from '../data/gamification';
import {getUserProfessions, isStudentUser} from '../utils/dreamEmojis';

interface StudyCornerProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onUpdateChecklist: (tasks: StudyTask[]) => void;
  onAddStamp: (stamp: Omit<PassportStamp, 'id'>) => void;
  onClearPassportStamps?: () => void;
  onAddStudyLog: (log: Omit<StudyLogEntry, 'id'>) => void;
  onPurchaseShopItem?: (itemId: string, cost: number) => boolean;
  onOpenStory: (card: StoryCardData) => void;
  unlockedStickers?: string[];
  onAddPassportSticker?: (emoji: string, imageDataUrl?: string) => void;
  onAddCustomStickers?: (dataUrls: string[]) => string[];
  onRemoveCustomSticker?: (id: string) => void;
  onUpdatePassportStickerTransform?: (
    stickerId: string,
    patch: Partial<Pick<PlacedSticker, 'x' | 'y' | 'size' | 'rotate' | 'zIndex'>>
  ) => void;
  onRemovePassportSticker?: (stickerId: string) => void;
  onAddStudyCounter?: (label: string, startDate: string) => void;
  onUpdateStudyCounter?: (id: string, patch: {label?: string; startDate?: string}) => void;
  onDeleteStudyCounter?: (id: string) => void;
  onSetPassportCoverColor?: (color: PassportCoverColor) => void;
  onSetFlipClockCalm?: (calm: boolean) => void;
  sharedTimer?: {
    running: boolean;
    durationMin: number;
    secondsLeft: number;
    active: boolean;
  };
  onSyncTimerState?: (patch: {
    running: boolean;
    durationMin: number;
    secondsLeft: number;
    label: string;
    emoji: string;
    phase?: 'focus' | 'break';
  }) => void;
  onToggleExamCrunchMode?: () => void;
  onAddSyllabusPlan?: (plan: SyllabusPlan) => void;
  onUpdateSyllabusPlan?: (planId: string, updater: (p: SyllabusPlan) => SyllabusPlan) => void;
  onDeleteSyllabusPlan?: (planId: string) => void;
  onAddStudySubject?: (name: string, color: string) => StudySubject;
  onUpdateStudySubject?: (id: string, patch: Partial<Omit<StudySubject, 'id'>>) => void;
  onDeleteStudySubject?: (id: string) => void;
  onAddEvent?: (ev: Omit<AgendaEvent, 'id'>) => void;
  onSelectFlipSkin?: (skinId: FlipClockSkinId) => void;
  onUnlockFlipSkin?: (skinId: FlipClockSkinId, cost: number) => boolean;
  onAwardFocusFlame?: (bonusSparks?: number) => void;
}

const DESK_BLOOMS = [
  {minScore: 1, emoji: '🌱', labelAr: 'نبتة البداية', labelEn: 'First Sprout'},
  {minScore: 2, emoji: '🪴', labelAr: 'صبارة لطيفة', labelEn: 'Cozy Potted Plant'},
  {minScore: 4, emoji: '🌷', labelAr: 'زهرة التوليب', labelEn: 'Tulip Bloom'},
  {minScore: 6, emoji: '🕯️', labelAr: 'شمعة التركيز', labelEn: 'Focus Candle'},
  {minScore: 9, emoji: '🌻', labelAr: 'دوار الشمس', labelEn: 'Sunny Blossom'},
  {minScore: 12, emoji: '🪷', labelAr: 'زهرة اللوتس', labelEn: 'Calm Lotus'},
  {minScore: 16, emoji: '🔮', labelAr: 'بلورة الإلهام', labelEn: 'Spark Crystal'},
];

const VIP_DEST_SHOP_ID: Record<string, string> = {
  santorini: 'vip-santorini',
  maldives: 'vip-maldives',
  iceland: 'vip-iceland',
  'bora-bora': 'vip-bora-bora',
  antarctica: 'vip-antarctica',
};

function playGentleChime(kind: 'focusDone' | 'breakDone') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = kind === 'focusDone' ? [523.25, 659.25, 783.99] : [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.18);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.18 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.18);
      osc.stop(now + idx * 0.18 + 0.9);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 1800);
  } catch {
    // Audio playback blocked or unavailable; ignore gracefully.
  }
}

export const StudyCorner: React.FC<StudyCornerProps> = ({
  state,
  theme,
  todayISO,
  onUpdateChecklist,
  onAddStamp,
  onClearPassportStamps,
  onAddStudyLog,
  onPurchaseShopItem,
  onOpenStory,
  unlockedStickers = ['✨', '💛', '🌸', '☀️', '🍀'],
  onAddPassportSticker,
  onAddCustomStickers,
  onRemoveCustomSticker,
  onUpdatePassportStickerTransform,
  onRemovePassportSticker,
  onAddStudyCounter,
  onUpdateStudyCounter,
  onDeleteStudyCounter,
  onSetPassportCoverColor,
  onSetFlipClockCalm,
  sharedTimer,
  onSyncTimerState,
  onToggleExamCrunchMode,
  onAddSyllabusPlan,
  onUpdateSyllabusPlan,
  onDeleteSyllabusPlan,
  onAddStudySubject,
  onUpdateStudySubject,
  onDeleteStudySubject,
  onAddEvent,
  onSelectFlipSkin,
  onUnlockFlipSkin,
  onAwardFocusFlame,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isEg = isAr && state.arabicTone !== 'msa';
  const isF = state.gender === 'female';

  const [mode, setMode] = useState<'flight' | 'flip'>('flight');
  const [timerKind, setTimerKind] = useState<'countdown' | 'pomodoro' | 'stopwatch'>('countdown');
  const [pomoFocusMin, setPomoFocusMin] = useState<number>(25);
  const [pomoBreakMin, setPomoBreakMin] = useState<number>(5);
  const [pomoPhase, setPomoPhase] = useState<'focus' | 'break'>('focus');
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('25');
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const pomodoroEnabled = timerKind === 'pomodoro';
  const isStopwatch = timerKind === 'stopwatch';
  const pomoPreset = pomoFocusMin;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localFlipCalm, setLocalFlipCalm] = useState<boolean>(() => Boolean(state.flipClockCalm));
  const [localCoverColor, setLocalCoverColor] = useState<PassportCoverColor>(
    state.passportCoverColor || 'navy'
  );
  const SUBJECT_SWATCHES = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'];
  const studySubjects = state.studySubjects || [];
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [showSubjectManager, setShowSubjectManager] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(SUBJECT_SWATCHES[0]);
  const [showManualLogModal, setShowManualLogModal] = useState(false);
  const [manualSubjectId, setManualSubjectId] = useState<string>('');
  const [manualHours, setManualHours] = useState<string>('1');
  const [manualMinutes, setManualMinutes] = useState<string>('0');
  const [manualDate, setManualDate] = useState<string>(todayISO);
  const [manualNotes, setManualNotes] = useState<string>('');
  const [microOnly, setMicroOnly] = useState(false);
  const [newTaskMicro, setNewTaskMicro] = useState(false);
  const [workspaceSubjectId, setWorkspaceSubjectId] = useState<string>('all');
  const [subjResTitle, setSubjResTitle] = useState<string>('');
  const [subjResUrl, setSubjResUrl] = useState<string>('');
  const [syncNotice, setSyncNotice] = useState<string>('');
  const [continuousRunSec, setContinuousRunSec] = useState<number>(0);
  const [awakePromptSecLeft, setAwakePromptSecLeft] = useState<number | null>(null);
  const [eyeRestBanner, setEyeRestBanner] = useState<boolean>(false);
  const activeFlipSkin: FlipClockSkinId = state.flipClockSkin || 'classic';
  const unlockedFlipSkins: FlipClockSkinId[] = state.unlockedFlipSkins || ['classic'];
  const selectedSubject = studySubjects.find((s) => s.id === selectedSubjectId);
  const flipCalm = onSetFlipClockCalm ? Boolean(state.flipClockCalm) : localFlipCalm;
  const passportCoverColor: PassportCoverColor = onSetPassportCoverColor
    ? state.passportCoverColor || 'navy'
    : localCoverColor;

  const toggleFlipCalm = () => {
    const next = !flipCalm;
    setLocalFlipCalm(next);
    onSetFlipClockCalm?.(next);
  };

  const selectPassportCoverColor = (color: PassportCoverColor) => {
    setLocalCoverColor(color);
    onSetPassportCoverColor?.(color);
  };

  const PASSPORT_COVERS: Record<
    PassportCoverColor,
    {labelAr: string; labelEn: string; swatch: string; bg: string; border: string; accentText: string}
  > = {
    navy: {
      labelAr: 'كحلي',
      labelEn: 'Navy',
      swatch: '#1E293B',
      bg: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
      border: 'rgba(250, 204, 21, 0.52)',
      accentText: '#FDE68A',
    },
    burgundy: {
      labelAr: 'نبيتي',
      labelEn: 'Burgundy',
      swatch: '#6B1226',
      bg: 'linear-gradient(135deg, #6B1226 0%, #3B0713 100%)',
      border: 'rgba(250, 204, 21, 0.58)',
      accentText: '#FDE68A',
    },
    olive: {
      labelAr: 'زيتوني',
      labelEn: 'Olive',
      swatch: '#3F4E2C',
      bg: 'linear-gradient(135deg, #3F4E2C 0%, #232D17 100%)',
      border: 'rgba(250, 204, 21, 0.52)',
      accentText: '#FDE68A',
    },
  };
  const activePassportCover = PASSPORT_COVERS[passportCoverColor];

  const [continentFilter, setContinentFilter] = useState<ContinentId | 'all' | 'vip'>('all');
  const [durationMin, setDurationMin] = useState(() =>
    sharedTimer?.active ? sharedTimer.durationMin : 25
  );
  const [secondsLeft, setSecondsLeft] = useState(() =>
    sharedTimer?.active ? sharedTimer.secondsLeft : 25 * 60
  );
  const [running, setRunning] = useState(() => Boolean(sharedTimer?.active && sharedTimer.running));
  const [destId, setDestId] = useState('japan');
  const [newTask, setNewTask] = useState('');
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [showAllStamps, setShowAllStamps] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [passportPage, setPassportPage] = useState(0);
  const [passportFlipDir, setPassportFlipDir] = useState<1 | -1>(1);
  const [stampAnim, setStampAnim] = useState<{
    destId?: string;
    code: string;
    countryEn: string;
    date: string;
    inkColor: string;
  } | null>(null);
  const STAMPS_PER_SPREAD = 4;

  const triggerInkStampAnim = (info: {
    destId?: string;
    code: string;
    countryEn: string;
    date: string;
    inkColor: string;
  }) => {
    const nextSpread = Math.floor(state.passportStamps.length / STAMPS_PER_SPREAD);
    setPassportFlipDir(1);
    setPassportPage(nextSpread);
    setPassportOpen(true);
    setStampAnim(info);
    window.setTimeout(() => setStampAnim(null), 1900);
  };

  const todayPomodoros = useMemo(
    () =>
      state.passportStamps.filter(
        (s) => s.date === todayISO && (s.code?.startsWith('POMO-') ?? false)
      ).length,
    [state.passportStamps, todayISO]
  );

  const [showAddCounter, setShowAddCounter] = useState(false);
  const [newCounterLabel, setNewCounterLabel] = useState('');
  const [newCounterDate, setNewCounterDate] = useState(todayISO);

  // Build daily max study hours map across studyLogs & passportStamps (prevents double-counting)
  const studyHoursByDate = useMemo(() => {
    const byDate: Record<string, {logs: number; stamps: number}> = {};
    for (const log of state.studyLogs) {
      if (!log.date) continue;
      const key = log.date.slice(0, 10);
      byDate[key] = byDate[key] || {logs: 0, stamps: 0};
      byDate[key].logs += Math.max(0, Number(log.hours) || 0);
    }
    for (const stamp of state.passportStamps) {
      if (!stamp.date) continue;
      const key = stamp.date.slice(0, 10);
      byDate[key] = byDate[key] || {logs: 0, stamps: 0};
      byDate[key].stamps += Math.max(0, (Number(stamp.minutes) || 0) / 60);
    }
    const merged: Record<string, number> = {};
    for (const [k, v] of Object.entries(byDate)) {
      merged[k] = Math.max(v.logs, v.stamps);
    }
    return merged;
  }, [state.studyLogs, state.passportStamps]);

  const activeCounters = useMemo(() => {
    if (Array.isArray(state.studyCounters) && state.studyCounters.length > 0) {
      return state.studyCounters;
    }
    return [
      {
        id: 'sc-year',
        label: isAr ? 'من بداية السنة' : 'Since Start of Year',
        startDate: `${todayISO.slice(0, 4)}-01-01`,
      },
      {
        id: 'sc-all',
        label: isAr ? 'إجمالي الكل' : 'All Time Total',
        startDate: '2020-01-01',
      },
    ];
  }, [state.studyCounters, todayISO, isAr]);

  const getHoursSince = (startDateISO: string) => {
    const cutoff = (startDateISO || '2020-01-01').slice(0, 10);
    let sum = 0;
    for (const [dateKey, hours] of Object.entries(studyHoursByDate)) {
      if (dateKey >= cutoff) sum += hours;
    }
    return Math.round(sum * 10) / 10;
  };

  const handleAddCounter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCounterLabel.trim() || !onAddStudyCounter) return;
    onAddStudyCounter(newCounterLabel.trim(), newCounterDate || todayISO);
    setNewCounterLabel('');
    setNewCounterDate(todayISO);
    setShowAddCounter(false);
  };

  const switchTimerMode = (next: 'flight' | 'flip') => {
    setMode(next);
    setCelebrationMsg('');
  };

  const selectTimerKind = (next: 'countdown' | 'pomodoro' | 'stopwatch') => {
    setRunning(false);
    setCelebrationMsg('');
    setTimerKind(next);
    if (next === 'pomodoro') {
      setPomoPhase('focus');
      setDurationMin(pomoFocusMin);
      setSecondsLeft(pomoFocusMin * 60);
    } else if (next === 'countdown') {
      const m = Math.max(1, Math.min(240, Number(customMinutesInput) || durationMin || 25));
      setDurationMin(m);
      setSecondsLeft(m * 60);
    } else {
      setStopwatchSeconds(0);
    }
  };

  const applyPomoPreset = (focusM: number, breakM: number) => {
    const cleanFocus = Math.max(1, Math.min(180, Math.round(focusM) || 25));
    const cleanBreak = Math.max(1, Math.min(60, Math.round(breakM) || 5));
    setRunning(false);
    setCelebrationMsg('');
    setTimerKind('pomodoro');
    setPomoFocusMin(cleanFocus);
    setPomoBreakMin(cleanBreak);
    setPomoPhase('focus');
    setDurationMin(cleanFocus);
    setSecondsLeft(cleanFocus * 60);
  };

  const switchPomoPhase = (nextPhase: 'focus' | 'break', autoStart = false) => {
    const nextMin = nextPhase === 'focus' ? pomoFocusMin : pomoBreakMin;
    setPomoPhase(nextPhase);
    setDurationMin(nextMin);
    setSecondsLeft(nextMin * 60);
    setRunning(autoStart);
  };

  // Interactive Study Passport Cover Sticker Canvas
  const passportCoverRef = useRef<HTMLDivElement | null>(null);
  const [passportCanvasSize, setPassportCanvasSize] = useState({w: 320, h: 160});
  const [selectedPassportStickerId, setSelectedPassportStickerId] = useState<string | null>(null);
  const [, setDraggingPassportSticker] = useState(false);

  useEffect(() => {
    const el = passportCoverRef.current;
    if (!el) return;
    const updateSize = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setPassportCanvasSize({w: r.width, h: r.height});
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visitedIds = useMemo(() => getVisitedCountryIds(state), [state]);
  const totalMiles = useMemo(() => getTotalFocusMiles(state), [state]);

  const isDestUnlocked = (d: WorldDestination) => {
    if (!d.isVip) return true;
    const shopId = VIP_DEST_SHOP_ID[d.id];
    return Boolean(shopId && state.unlockedShopIds.includes(shopId));
  };

  const filteredDestinations = useMemo(() => {
    if (continentFilter === 'all') return WORLD_DESTINATIONS;
    if (continentFilter === 'vip') return WORLD_DESTINATIONS.filter((d) => d.isVip);
    return WORLD_DESTINATIONS.filter((d) => d.continent === continentFilter);
  }, [continentFilter]);

  const destination = useMemo(
    () => WORLD_DESTINATIONS.find((d) => d.id === destId) ?? WORLD_DESTINATIONS[0],
    [destId]
  );

  // Close fullscreen cleanly with Escape key
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const totalSeconds = durationMin * 60;
  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds)) : 0;

  const selectDestination = (d: WorldDestination) => {
    setDestId(d.id);
    setCelebrationMsg('');
    if (!running) {
      setDurationMin(d.suggestedMinutes);
      setSecondsLeft(d.suggestedMinutes * 60);
    }
  };

  const unlockVipDestination = (d: WorldDestination) => {
    const shopId = VIP_DEST_SHOP_ID[d.id];
    if (!shopId || !d.sparkCost || !onPurchaseShopItem) return;
    const ok = onPurchaseShopItem(shopId, d.sparkCost);
    if (ok) {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: {y: 0.6},
        colors: [d.stampColor, '#FFD166', theme.primary],
      });
      setCelebrationMsg(
        isAr
          ? `تم فتح وجهة ${d.countryAr} ${d.flag}! جاهز للإقلاع.`
          : `Unlocked ${d.countryEn} ${d.flag}! Ready for takeoff.`
      );
    } else {
      setCelebrationMsg(
        isAr
          ? `تحتاج ${d.sparkCost} شرارة لفتح هذه الوجهة (لديك ${state.sparks}).`
          : `Need ${d.sparkCost} Sparks to unlock (you have ${state.sparks}).`
      );
    }
  };

  const claimReward = () => {
    if (mode === 'flight' && !isDestUnlocked(destination)) {
      unlockVipDestination(destination);
      return;
    }
    if (isStopwatch) {
      const elapsedMin = Math.max(1, Math.round(stopwatchSeconds / 60));
      setRunning(false);
      confetti({
        particleCount: 65,
        spread: 70,
        origin: {y: 0.65},
        colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
      });
      const earnedSparks = Math.max(10, Math.round(elapsedMin * 0.7));
      if (mode === 'flight') {
        onAddStamp({
          countryAr: destination.countryAr,
          countryEn: destination.countryEn,
          cityAr: destination.cityAr,
          cityEn: destination.cityEn,
          flag: destination.flag,
          date: todayISO,
          minutes: elapsedMin,
          mode: 'flight',
          rewardEmoji: destination.rewardEmoji,
          destId: destination.id,
          miles: elapsedMin * 14,
          code: destination.code,
          stampColor: destination.stampColor,
          stampShape: 'circle',
        });
        triggerInkStampAnim({
          destId: destination.id,
          code: destination.code,
          countryEn: destination.countryEn,
          date: todayISO,
          inkColor: destination.stampColor,
        });
      }
      onAddStudyLog({
        date: todayISO,
        subject: selectedSubject
          ? selectedSubject.name
          : mode === 'flight'
            ? `Stopwatch · ${destination.countryEn}`
            : 'Open Stopwatch Session',
        subjectId: selectedSubject?.id,
        hours: Number((elapsedMin / 60).toFixed(2)),
        mode: mode === 'flight' ? 'flight' : 'manual',
        destination: mode === 'flight' ? destination.countryEn : undefined,
      });
      setCelebrationMsg(
        isAr
          ? `عاش! سجّلت جلسة مفتوحة لمدة ${elapsedMin} دقيقة (+${earnedSparks} شرارة ✨)`
          : `Awesome! Logged a ${elapsedMin}m open stopwatch session (+${earnedSparks} Sparks ✨)`
      );
      setStopwatchSeconds(0);
      return;
    }
    if (pomodoroEnabled) {
      if (pomoPhase === 'focus') {
        if (chimeEnabled) playGentleChime('focusDone');
        confetti({
          particleCount: 70,
          spread: 75,
          origin: {y: 0.65},
          colors: ['#EF4444', '#F59E0B', theme.primary, '#FFFFFF'],
        });
        const earned = pomoPreset === 50 ? 40 : 22;
        if (mode === 'flight') {
          onAddStamp({
            countryAr: destination.countryAr,
            countryEn: destination.countryEn,
            cityAr: destination.cityAr,
            cityEn: destination.cityEn,
            flag: destination.flag,
            date: todayISO,
            minutes: pomoPreset,
            mode: 'flight',
            rewardEmoji: destination.rewardEmoji,
            destId: destination.id,
            miles: destination.miles,
            code: `POMO-${pomoFocusMin}`,
            stampColor: destination.stampColor,
            stampShape: destination.stampShape,
          });
          triggerInkStampAnim({
            destId: destination.id,
            code: `POMO-${pomoFocusMin}`,
            countryEn: destination.countryEn,
            date: todayISO,
            inkColor: destination.stampColor,
          });
        }
        onAddStudyLog({
          date: todayISO,
          subject: selectedSubject
            ? selectedSubject.name
            : mode === 'flight'
              ? `Pomodoro ${pomoPreset}/${pomoBreakMin} · ${destination.countryEn}`
              : `Pomodoro ${pomoPreset}/${pomoBreakMin}`,
          subjectId: selectedSubject?.id,
          hours: Number((pomoPreset / 60).toFixed(2)),
          mode: mode === 'flight' ? 'flight' : 'manual',
          destination: mode === 'flight' ? destination.countryEn : undefined,
        });
        const nextCount = todayPomodoros + 1;
        setCelebrationMsg(
          isAr
            ? isEg
              ? `عاش! خلصت دورة بومودورو 🍅 x${nextCount}${mode === 'flight' ? ` (${destination.flag} ${destination.countryAr.replace(' (VIP)', '')})` : ''} (+${earned} شرارة) — خد بريك ${pomoBreakMin} دقايق ☕`
              : `أحسنت! أتممت دورة بومودورو 🍅 x${nextCount}${mode === 'flight' ? ` (${destination.flag} ${destination.countryAr.replace(' (VIP)', '')})` : ''} (+${earned} شرارة) — وقت الاستراحة ${pomoBreakMin} دقائق ☕`
            : `Awesome! Pomodoro 🍅 x${nextCount} done (+${earned} Sparks) — enjoy a ${pomoBreakMin}m break ☕`
        );
        switchPomoPhase('break', true);
      } else {
        if (chimeEnabled) playGentleChime('breakDone');
        setCelebrationMsg(
          isAr
            ? isEg
              ? `خلص البريك ☕! يلا نبدأ دورة تركيز جديدة (${pomoPreset} دقيقة) 🍅`
              : `انتهت الاستراحة ☕! لنبدأ جولة تركيز جديدة (${pomoPreset} دقيقة) 🍅`
            : `Break finished ☕! Starting your next ${pomoPreset}m focus round 🍅`
        );
        switchPomoPhase('focus', true);
      }
      return;
    }

    setRunning(false);
    setSecondsLeft(0);
    confetti({
      particleCount: 75,
      spread: 80,
      origin: {y: 0.65},
      colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
    });

    const earnedSparks = Math.max(15, Math.round(durationMin * 0.8));

    if (mode === 'flight') {
      onAddStamp({
        countryAr: destination.countryAr,
        countryEn: destination.countryEn,
        cityAr: destination.cityAr,
        cityEn: destination.cityEn,
        flag: destination.flag,
        date: todayISO,
        minutes: durationMin,
        mode: 'flight',
        rewardEmoji: destination.rewardEmoji,
        destId: destination.id,
        miles: destination.miles,
        code: destination.code,
        stampColor: destination.stampColor,
        stampShape: destination.stampShape,
      });
      triggerInkStampAnim({
        destId: destination.id,
        code: destination.code,
        countryEn: destination.countryEn,
        date: todayISO,
        inkColor: destination.stampColor,
      });
      setCelebrationMsg(
        isAr
          ? isEg
            ? `عاش! وصلت ${destination.countryAr} ${destination.flag} (+${destination.miles.toLocaleString()} ميل · +${earnedSparks} شرارة ✨)`
            : `وصلت إلى ${destination.countryAr} ${destination.flag} (+${destination.miles.toLocaleString()} ميل · +${earnedSparks} شرارة ✨)`
          : `Landed in ${destination.countryEn} ${destination.flag} (+${destination.miles.toLocaleString()} mi · +${earnedSparks} Sparks ✨)`
      );
    } else {
      onAwardFocusFlame?.(10);
      setCelebrationMsg(
        isAr
          ? isEg
            ? isF
              ? `عاش عليكي! خلصتي جلسة تركيز ${durationMin} دقيقة (+${earnedSparks + 10} شرارة ⚡ · 🔥)`
              : `عاش عليك! خلصت جلسة تركيز ${durationMin} دقيقة (+${earnedSparks + 10} شرارة ⚡ · 🔥)`
            : `أحسنت! أنهيت جلسة تركيز ${durationMin} دقيقة (+${earnedSparks + 10} شرارة ⚡ · 🔥)`
          : `Awesome! Completed a ${durationMin}m focus session (+${earnedSparks + 10} Sparks ⚡ · 🔥)`
      );
    }

    onAddStudyLog({
      date: todayISO,
      subject: selectedSubject
        ? selectedSubject.name
        : mode === 'flight'
          ? `Flight to ${destination.countryEn}`
          : 'Flip Clock Focus Session',
      subjectId: selectedSubject?.id,
      hours: Number((durationMin / 60).toFixed(2)),
      mode: mode === 'flight' ? 'flight' : 'manual',
      destination: mode === 'flight' ? destination.countryEn : undefined,
    });
  };

  // Anti-Sleep Awake Check (every 60m) & Eye-Rest Alert (every 90m)
  useEffect(() => {
    if (!running) {
      setContinuousRunSec(0);
      setAwakePromptSecLeft(null);
      return;
    }
    const id = window.setInterval(() => {
      setContinuousRunSec((prev) => {
        const next = prev + 1;
        if (next > 0 && next % 3600 === 0) {
          setAwakePromptSecLeft(120);
        }
        if (next > 0 && next % 5400 === 0) {
          setEyeRestBanner(true);
          window.setTimeout(() => setEyeRestBanner(false), 18000);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (awakePromptSecLeft === null) return;
    if (awakePromptSecLeft <= 0) {
      setRunning(false);
      setAwakePromptSecLeft(null);
      setCelebrationMsg(
        isAr
          ? 'تم إيقاف المؤقت مؤقتاً لعدم تأكيد الانتباه.'
          : 'Timer auto-paused because the awake check was not confirmed.'
      );
      return;
    }
    const id = window.setInterval(() => {
      setAwakePromptSecLeft((s) => (s === null ? null : Math.max(0, s - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [awakePromptSecLeft, isAr]);

  useEffect(() => {
    if (!running) return;
    if (isStopwatch) {
      const id = window.setInterval(() => {
        setStopwatchSeconds((prev) => prev + 1);
      }, 1000);
      return () => window.clearInterval(id);
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, isStopwatch]);

  useEffect(() => {
    if (running && !isStopwatch && secondsLeft === 0) {
      claimReward();
    }
  }, [secondsLeft, running, isStopwatch]);

  useEffect(() => {
    if (isStopwatch) {
      onSyncTimerState?.({
        running,
        durationMin: Math.max(1, Math.round(stopwatchSeconds / 60)),
        secondsLeft: stopwatchSeconds,
        label: isAr ? 'ستوب واتش' : 'Stopwatch',
        emoji: '⏱️',
        phase: 'focus',
      });
      return;
    }
    onSyncTimerState?.({
      running,
      durationMin,
      secondsLeft,
      label: mode === 'flight' ? (isAr ? destination.countryAr : destination.countryEn) : isAr ? 'تركيز' : 'Focus',
      emoji: mode === 'flight' ? destination.flag : pomodoroEnabled ? '🍅' : '⏱️',
      phase: pomodoroEnabled ? pomoPhase : 'focus',
    });
  }, [running, isStopwatch, stopwatchSeconds, durationMin, secondsLeft, mode, destination.countryAr, destination.countryEn, destination.flag, pomodoroEnabled, pomoPhase, isAr, onSyncTimerState]);

  const setTimerMinutes = (m: number) => {
    const clean = Math.max(1, Math.min(240, Math.round(m) || 25));
    setRunning(false);
    setDurationMin(clean);
    setSecondsLeft(clean * 60);
    setCustomMinutesInput(String(clean));
    setCelebrationMsg('');
  };

  const resetTimer = () => {
    setRunning(false);
    if (isStopwatch) {
      setStopwatchSeconds(0);
    } else {
      setSecondsLeft(durationMin * 60);
    }
    setCelebrationMsg('');
  };

  const displaySeconds = isStopwatch ? stopwatchSeconds : secondsLeft;
  const mm = String(Math.floor(displaySeconds / 60)).padStart(2, '0');
  const ss = String(displaySeconds % 60).padStart(2, '0');

  // Great-circle-inspired smooth quadratic curve on viewBox="0 0 1000 500"
  const startX = DEPARTURE_HUB.x;
  const startY = DEPARTURE_HUB.y;
  const dx = destination.x - startX;
  const dy = destination.y - startY;
  const dist = Math.hypot(dx, dy);
  const arcLift = Math.min(130, Math.max(28, dist * 0.28));
  const ctrlX = (startX + destination.x) / 2;
  const ctrlY = Math.max(22, (startY + destination.y) / 2 - arcLift);
  const isTransitBreak = timerKind === 'pomodoro' && pomoPhase === 'break';
  const transitAirport = useMemo(() => {
    const midX = (DEPARTURE_HUB.x + destination.x) / 2;
    const midY = (DEPARTURE_HUB.y + destination.y) / 2;
    const candidates = WORLD_DESTINATIONS.filter(
      (d) => d.id !== destination.id && d.id !== 'egypt'
    );
    let best = candidates[0] || destination;
    let bestDist = Infinity;
    for (const cItem of candidates) {
      const dVal = Math.hypot(cItem.x - midX, cItem.y - midY);
      if (dVal < bestDist) {
        bestDist = dVal;
        best = cItem;
      }
    }
    return best;
  }, [destination.id, destination.x, destination.y]);

  const tVal = isStopwatch
    ? (stopwatchSeconds % 3600) / 3600
    : isTransitBreak
      ? 0.5
      : progress;
  const routePlaneX = (1 - tVal) * (1 - tVal) * startX + 2 * (1 - tVal) * tVal * ctrlX + tVal * tVal * destination.x;
  const routePlaneY = (1 - tVal) * (1 - tVal) * startY + 2 * (1 - tVal) * tVal * ctrlY + tVal * tVal * destination.y;
  const planeX = isTransitBreak ? transitAirport.x : routePlaneX;
  const planeY = isTransitBreak ? transitAirport.y : routePlaneY;
  const dX = 2 * (1 - tVal) * (ctrlX - startX) + 2 * tVal * (destination.x - ctrlX);
  const dY = 2 * (1 - tVal) * (ctrlY - startY) + 2 * tVal * (destination.y - ctrlY);
  const planeAngle = isTransitBreak ? 0 : (Math.atan2(dY, dX) * 180) / Math.PI;
  const flightPathD = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${destination.x} ${destination.y}`;

  const visitedRoutes = useMemo(() => {
    return WORLD_DESTINATIONS.filter((d) => visitedIds.has(d.id) && d.id !== destination.id);
  }, [visitedIds, destination.id]);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    onUpdateChecklist([
      ...state.studyChecklist,
      {
        id: `st-${Date.now()}`,
        text: newTask.trim(),
        done: false,
        durationMin: newTaskMicro ? 10 : undefined,
        isMicroTask: newTaskMicro || undefined,
      },
    ]);
    setNewTask('');
    setNewTaskMicro(false);
  };

  const handleSaveManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(0, Number(manualHours) || 0);
    const m = Math.max(0, Number(manualMinutes) || 0);
    const totalHours = Number((h + m / 60).toFixed(2));
    if (totalHours <= 0) return;
    const matched = studySubjects.find((s) => s.id === manualSubjectId);
    onAddStudyLog({
      date: manualDate || todayISO,
      subject: matched ? matched.name : isAr ? 'مذاكرة يدوية' : 'Manual Study',
      subjectId: matched?.id,
      hours: totalHours,
      notes: manualNotes.trim() || undefined,
      mode: 'manual',
    });
    setCelebrationMsg(
      isAr
        ? `تم تسجيل ${h > 0 ? `${h} س ` : ''}${m > 0 ? `${m} د` : ''}${matched ? ` في مادة ${matched.name}` : ''} ✍️`
        : `Logged ${totalHours}h${matched ? ` for ${matched.name}` : ''} ✍️`
    );
    setManualNotes('');
    setManualHours('1');
    setManualMinutes('0');
    setManualDate(todayISO);
    setShowManualLogModal(false);
  };

  const destUnlocked = isDestUnlocked(destination);

  const stampShapeClass = (shape?: PassportStamp['stampShape']) => {
    if (shape === 'diamond') return 'rounded-lg border-2 border-dotted';
    if (shape === 'hex') return 'rounded-2xl border-2 border-double';
    if (shape === 'ticket') return 'rounded-md border border-dashed';
    return 'rounded-full border-2 border-dashed';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Animated Visual Timer & Live World Atlas Canvas */}
      <div className="glass-card rounded-3xl p-5 lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">{c.studyCorner}</h2>
            <p className="text-[11px] tabular-nums flex items-center gap-2" style={{color: 'var(--theme-muted)'}}>
              <span>{visitedIds.size} / {WORLD_DESTINATIONS.length} {isAr ? 'دولة ملونة' : 'countries'}</span>
              <span aria-hidden="true">·</span>
              <span>{totalMiles.toLocaleString()} {isAr ? 'ميل تركيز' : 'Focus Miles'}</span>
              <span aria-hidden="true">·</span>
              <span>✨ {state.sparks}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-xl flex-wrap" style={{backgroundColor: 'var(--theme-soft)'}}>
              {(['flight', 'flip'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchTimerMode(m)}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                  style={{
                    backgroundColor: mode === m ? theme.primary : 'transparent',
                    color: mode === m ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {m === 'flight'
                    ? `✈️ ${isAr ? 'وضع الطيران' : 'Flight'}`
                    : `🕒 ${isAr ? 'فليب كلوك' : 'Flip Clock'}`}
                </button>
              ))}
            </div>

            {onToggleExamCrunchMode && isStudentUser(getUserProfessions(state)) && (
              <button
                type="button"
                onClick={onToggleExamCrunchMode}
                className="min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: state.examCrunchMode ? '#E11D48' : 'rgba(225, 29, 72, 0.12)',
                  color: state.examCrunchMode ? '#FFFFFF' : '#BE123C',
                  border: `1.5px solid ${state.examCrunchMode ? '#FB7185' : 'rgba(225, 29, 72, 0.35)'}`,
                }}
              >
                <span>🚨</span>
                <span>{state.examCrunchMode ? (isAr ? 'زنقة الكلاب: شغّال' : 'Crunch ON') : (isAr ? 'زنقة الكلاب' : 'Crunch')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              aria-label={isAr ? 'ملء الشاشة' : 'Fullscreen Timer'}
              title={isAr ? 'ملء الشاشة (بدون أي تشتيت)' : 'Fullscreen distraction-free timer'}
              className="min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                color: theme.primary,
                border: `1.5px solid rgba(${theme.primaryRgb}, 0.32)`,
              }}
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'ملء الشاشة' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        {/* Continent Filters + 44-Country Picker */}
        {mode === 'flight' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(Object.keys(CONTINENT_META) as Array<ContinentId | 'all' | 'vip'>).map((key) => {
                const active = continentFilter === key;
                const meta = CONTINENT_META[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setContinentFilter(key)}
                    className="min-h-[34px] px-3 rounded-xl text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                    style={{
                      backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                      color: active ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    <span>{meta.emoji}</span>
                    <span>{isAr ? meta.labelAr : meta.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {filteredDestinations.map((d) => {
                const selected = d.id === destId;
                const visited = visitedIds.has(d.id);
                const unlocked = isDestUnlocked(d);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => selectDestination(d)}
                    className="min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                    style={{
                      backgroundColor: selected
                        ? d.stampColor
                        : visited
                          ? `${d.stampColor}22`
                          : 'var(--theme-soft)',
                      color: selected ? '#FFFFFF' : 'var(--theme-ink)',
                      outline: visited && !selected ? `1.5px solid ${d.stampColor}88` : 'none',
                    }}
                    title={`${isAr ? d.cityAr : d.cityEn} · ${d.miles.toLocaleString()} mi · ${d.suggestedMinutes}m`}
                  >
                    <span>{d.flag}</span>
                    <span>{isAr ? d.countryAr.replace(' (VIP)', '') : d.countryEn}</span>
                    {!unlocked ? (
                      <Lock className="w-3 h-3 opacity-80" />
                    ) : visited ? (
                      <Check className="w-3 h-3" style={{color: selected ? '#FFFFFF' : d.stampColor}} />
                    ) : (
                      <span className="text-[10px] opacity-70 tabular-nums">{d.suggestedMinutes}m</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Triple Timer Mode Bar (Custom Pomodoro / Countdown / Open Stopwatch) — available inside Flight Map & Flip Clock */}
        <div
          className="space-y-2.5 px-3 py-2.5 rounded-2xl"
          style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {id: 'pomodoro', labelAr: '🍅 بومودورو مخصص', labelEn: '🍅 Custom Pomodoro'},
                  {id: 'countdown', labelAr: '⏳ تايمر تنازلي', labelEn: '⏳ Countdown'},
                  {id: 'stopwatch', labelAr: '⏱️ ستوب واتش', labelEn: '⏱️ Stopwatch'},
                ] as const
              ).map((opt) => {
                const active = timerKind === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectTimerKind(opt.id)}
                    className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all whitespace-nowrap"
                    style={{
                      backgroundColor: active
                        ? opt.id === 'pomodoro'
                          ? '#EF4444'
                          : theme.primary
                        : 'var(--theme-glass-strong)',
                      color: active ? (opt.id === 'pomodoro' ? '#FFFFFF' : theme.onPrimary) : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? opt.labelAr : opt.labelEn}
                  </button>
                );
              })}
            </div>

            {pomodoroEnabled && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => switchPomoPhase(pomoPhase === 'focus' ? 'break' : 'focus', false)}
                  className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor: pomoPhase === 'focus' ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.18)',
                    color: pomoPhase === 'focus' ? '#EF4444' : '#059669',
                  }}
                >
                  {pomoPhase === 'focus' ? (isAr ? '🍅 تركيز' : '🍅 Focus') : (isAr ? '🛬 بريك ترانزيت' : '🛬 Transit Break')}
                </button>
                <button
                  type="button"
                  onClick={() => setChimeEnabled((v) => !v)}
                  aria-label={chimeEnabled ? (isAr ? 'كتم الجرس' : 'Mute chime') : (isAr ? 'تشغيل الجرس' : 'Enable chime')}
                  className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center cursor-pointer"
                  style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                >
                  {chimeEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-55" />}
                </button>
                <span
                  className="px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums"
                  style={{backgroundColor: 'rgba(239,68,68,0.14)', color: '#EF4444'}}
                >
                  🍅 x{todayPomodoros}
                </span>
              </div>
            )}
          </div>

          {pomodoroEnabled && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => applyPomoPreset(25, 5)}
                className="min-h-[28px] px-2.5 rounded-lg font-bold tabular-nums cursor-pointer"
                style={{
                  backgroundColor: pomoFocusMin === 25 && pomoBreakMin === 5 ? '#EF4444' : 'var(--theme-glass-strong)',
                  color: pomoFocusMin === 25 && pomoBreakMin === 5 ? '#FFFFFF' : 'var(--theme-ink)',
                }}
              >
                25/5
              </button>
              <button
                type="button"
                onClick={() => applyPomoPreset(50, 10)}
                className="min-h-[28px] px-2.5 rounded-lg font-bold tabular-nums cursor-pointer"
                style={{
                  backgroundColor: pomoFocusMin === 50 && pomoBreakMin === 10 ? '#EF4444' : 'var(--theme-glass-strong)',
                  color: pomoFocusMin === 50 && pomoBreakMin === 10 ? '#FFFFFF' : 'var(--theme-ink)',
                }}
              >
                50/10
              </button>
              <button
                type="button"
                onClick={() => applyPomoPreset(90, 20)}
                className="min-h-[28px] px-2.5 rounded-lg font-bold tabular-nums cursor-pointer"
                style={{
                  backgroundColor: pomoFocusMin === 90 && pomoBreakMin === 20 ? '#EF4444' : 'var(--theme-glass-strong)',
                  color: pomoFocusMin === 90 && pomoBreakMin === 20 ? '#FFFFFF' : 'var(--theme-ink)',
                }}
              >
                90/20
              </button>
              <div className="flex items-center gap-1.5 flex-wrap">
                <label className="flex items-center gap-1 font-semibold" style={{color: 'var(--theme-muted)'}}>
                  <span>{isAr ? 'تركيز:' : 'Focus:'}</span>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={pomoFocusMin}
                    onChange={(e) => applyPomoPreset(Number(e.target.value), pomoBreakMin)}
                    className="w-14 min-h-[28px] rounded-lg px-2 text-center font-bold tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                </label>
                <label className="flex items-center gap-1 font-semibold" style={{color: 'var(--theme-muted)'}}>
                  <span>{isAr ? 'بريك:' : 'Break:'}</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={pomoBreakMin}
                    onChange={(e) => applyPomoPreset(pomoFocusMin, Number(e.target.value))}
                    className="w-12 min-h-[28px] rounded-lg px-2 text-center font-bold tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                </label>
                <span className="opacity-65">{isAr ? 'دقيقة' : 'min'}</span>
              </div>
            </div>
          )}

          {timerKind === 'countdown' && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'مدة مخصصة:' : 'Custom minutes:'}
              </span>
              <input
                type="number"
                min={1}
                max={240}
                value={customMinutesInput}
                onChange={(e) => setCustomMinutesInput(e.target.value)}
                className="w-16 min-h-[28px] rounded-lg px-2 text-center font-bold tabular-nums outline-none"
                style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
              />
              <button
                type="button"
                onClick={() => setTimerMinutes(Number(customMinutesInput) || 25)}
                className="min-h-[28px] px-3 rounded-lg font-bold theme-btn-primary cursor-pointer"
              >
                {isAr ? 'تطبيق' : 'Set'}
              </button>
            </div>
          )}
        </div>

        {/* Interactive Visual Stage (Flight Map OR Aesthetic Split-Flap Flip Clock) */}
        <div
          className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden flex items-center justify-center"
          style={{
            background:
              mode === 'flip'
                ? theme.isDark
                  ? '#090E1C'
                  : '#F1F5F9'
                : theme.isDark
                  ? 'linear-gradient(180deg, #0C2440 0%, #103152 60%, #163E5E 100%)'
                  : 'linear-gradient(180deg, #BAE6FD 0%, #7DD3FC 55%, #93C5FD 100%)',
            border: mode === 'flip' ? `1px solid rgba(${theme.primaryRgb}, 0.24)` : 'none',
          }}
        >
          {mode === 'flight' && (
            <div className="relative w-full h-full">
              {/* Top Route HUD */}
              <div
                className="absolute top-2.5 start-2.5 z-10 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-2 shadow-md max-w-[70%]"
                style={{backgroundColor: 'rgba(15,23,42,0.82)', color: '#FFFFFF', backdropFilter: 'blur(8px)'}}
              >
                <span className="shrink-0">{destination.flag}</span>
                <span className="truncate">
                  {isAr ? `${destination.cityAr}، ${destination.countryAr.replace(' (VIP)', '')}` : `${destination.cityEn}, ${destination.countryEn}`}
                </span>
                <span className="opacity-50 hidden sm:inline">·</span>
                <span className="tabular-nums text-sky-300 hidden sm:inline">{destination.miles.toLocaleString()} mi</span>
              </div>

              <div
                className="absolute top-2.5 end-2.5 z-10 px-2.5 py-1.5 rounded-xl text-[10px] font-bold tabular-nums"
                style={{backgroundColor: 'rgba(255,255,255,0.92)', color: '#0F172A'}}
              >
                {Math.round(progress * 100)}%
              </div>

              {/* Full Interactive World Map */}
              <svg viewBox="0 0 1000 500" className="w-full h-full select-none" preserveAspectRatio="xMidYMid meet">
                {/* Atlas Graticule Grid */}
                {[83, 166, 250, 333, 416].map((y) => (
                  <line
                    key={`lat-${y}`}
                    x1="0" y1={y} x2="1000" y2={y}
                    stroke="#FFFFFF"
                    strokeOpacity={y === 250 ? 0.35 : 0.16}
                    strokeWidth={y === 250 ? 1.2 : 0.7}
                    strokeDasharray={y === 250 ? '6 6' : undefined}
                  />
                ))}
                {[125, 250, 375, 500, 625, 750, 875].map((x) => (
                  <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="0.7" />
                ))}

                {/* Stylized World Continents */}
                {CONTINENT_POLYGONS.map((poly) => {
                  const visitedCountInContinent = WORLD_DESTINATIONS.filter(
                    (d) => d.continent === poly.continent && visitedIds.has(d.id)
                  ).length;
                  const fillColor = theme.isDark
                    ? visitedCountInContinent > 0
                      ? '#1E5F74'
                      : '#1B3B5A'
                    : visitedCountInContinent > 0
                      ? '#86EFAC'
                      : '#D9F9E6';
                  return (
                    <path
                      key={poly.id}
                      d={poly.d}
                      fill={fillColor}
                      stroke={theme.isDark ? 'rgba(186,230,253,0.32)' : 'rgba(255,255,255,0.85)'}
                      strokeWidth="1.4"
                    />
                  );
                })}

                {/* Faint arcs of previously completed journeys */}
                {visitedRoutes.map((vd) => {
                  const midX = (startX + vd.x) / 2;
                  const dDist = Math.hypot(vd.x - startX, vd.y - startY);
                  const midY = Math.max(22, (startY + vd.y) / 2 - Math.min(110, dDist * 0.25));
                  return (
                    <path
                      key={`arc-${vd.id}`}
                      d={`M ${startX} ${startY} Q ${midX} ${midY} ${vd.x} ${vd.y}`}
                      fill="none"
                      stroke={vd.stampColor}
                      strokeWidth="1.3"
                      strokeOpacity="0.38"
                    />
                  );
                })}

                {/* Permanently Colored Territory Halos for Visited Countries */}
                {WORLD_DESTINATIONS.map((d) => {
                  const visited = visitedIds.has(d.id);
                  const selected = d.id === destId;
                  const unlocked = isDestUnlocked(d);
                  return (
                    <g
                      key={d.id}
                      className="cursor-pointer"
                      onClick={() => selectDestination(d)}
                    >
                      <title>
                        {`${d.flag} ${isAr ? d.countryAr : d.countryEn} (${d.miles.toLocaleString()} mi)`}
                      </title>
                      {visited && (
                        <>
                          <circle
                            cx={d.x}
                            cy={d.y}
                            r={selected ? 26 : 19}
                            fill={d.stampColor}
                            fillOpacity="0.42"
                            stroke={d.stampColor}
                            strokeWidth="1.6"
                            strokeOpacity="0.92"
                          />
                          <circle
                            cx={d.x}
                            cy={d.y}
                            r={selected ? 31 : 24}
                            fill="none"
                            stroke={d.stampColor}
                            strokeWidth="0.9"
                            strokeDasharray="3 3"
                            strokeOpacity="0.65"
                          />
                        </>
                      )}
                      <circle
                        cx={d.x}
                        cy={d.y}
                        r={selected ? 7.5 : visited ? 6.2 : d.isVip ? 5 : 3.8}
                        fill={
                          visited
                            ? d.stampColor
                            : selected
                              ? theme.primary
                              : !unlocked
                                ? '#F59E0B'
                                : theme.isDark
                                  ? '#E2E8F0'
                                  : '#334155'
                        }
                        stroke="#FFFFFF"
                        strokeWidth={selected || visited ? 2 : 1.1}
                        opacity={visited || selected || !unlocked ? 1 : 0.72}
                      />
                      {visited && (
                        <g pointerEvents="none">
                          <rect
                            x={d.x - 24}
                            y={d.y + 9}
                            width={48}
                            height={12}
                            rx={4}
                            fill={d.stampColor}
                            fillOpacity="0.94"
                            stroke="#FFFFFF"
                            strokeWidth="0.8"
                          />
                          <text
                            x={d.x}
                            y={d.y + 18}
                            textAnchor="middle"
                            fontSize="7.2"
                            fontWeight="800"
                            fill="#FFFFFF"
                          >
                            {d.countryEn.slice(0, 9)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Planned dashed route */}
                <path
                  d={flightPathD}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeDasharray="7 7"
                  opacity="0.8"
                />
                {/* Completed glowing navigation route */}
                <path
                  d={flightPathD}
                  fill="none"
                  stroke={destination.stampColor}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - progress}
                />

                {/* Cairo Departure Hub */}
                <circle cx={startX} cy={startY} r="7" fill="#FB5607" stroke="#FFFFFF" strokeWidth="2" />
                <text
                  x={startX}
                  y={startY + 19}
                  textAnchor="middle"
                  fontSize="11"
                  fill={theme.isDark ? '#F8FAFC' : '#0F172A'}
                  fontWeight="700"
                >
                  {isAr ? DEPARTURE_HUB.labelAr : 'CAI'}
                </text>

                {/* Active Destination Pulsing Beacon */}
                <circle cx={destination.x} cy={destination.y} r="14" fill={destination.stampColor} opacity="0.3">
                  <animate attributeName="r" values="8;24;8" dur="2.1s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.55;0.05;0.55" dur="2.1s" repeatCount="indefinite" />
                </circle>
                <text x={destination.x} y={destination.y - 12} textAnchor="middle" fontSize="18">
                  {destination.flag}
                </text>

                {/* Transit Airport Landing Beacon during Pomodoro Break */}
                {isTransitBreak && (
                  <g>
                    <circle cx={transitAirport.x} cy={transitAirport.y} r="18" fill="#10B981" opacity="0.28">
                      <animate attributeName="r" values="10;26;10" dur="1.8s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.65;0.1;0.65" dur="1.8s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={transitAirport.x} cy={transitAirport.y} r="8" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
                    <text x={transitAirport.x} y={transitAirport.y - 16} textAnchor="middle" fontSize="15">
                      🛬
                    </text>
                  </g>
                )}

                {/* Live Rotating Airplane */}
                <g
                  transform={`translate(${planeX}, ${planeY}) rotate(${planeAngle})`}
                  style={{transition: 'transform 0.7s ease-in-out'}}
                >
                  <circle r="13" fill="#FFFFFF" opacity="0.95" />
                  <path
                    d="M9,0 L-6,-7 L-2.8,0 L-6,7 Z"
                    fill={isTransitBreak ? '#10B981' : destination.stampColor}
                  />
                </g>
              </svg>

              {/* Transit Airport Landing HUD Badge */}
              {isTransitBreak && (
                <div
                  className="absolute top-12 inset-x-3 z-20 flex justify-center pointer-events-none"
                >
                  <div
                    className="px-3.5 py-1.5 rounded-2xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg"
                    style={{
                      backgroundColor: 'rgba(6, 78, 59, 0.92)',
                      color: '#ECFDF5',
                      border: '1px solid rgba(52, 211, 153, 0.5)',
                    }}
                  >
                    <span>🛬</span>
                    <span>
                      {isAr
                        ? `استراحة ترانزيت في مطار ${transitAirport.cityAr} ${transitAirport.flag}`
                        : `Transit stopover at ${transitAirport.cityEn} Airport ${transitAirport.flag}`}
                    </span>
                  </div>
                </div>
              )}

              {/* VIP Lock Banner directly on map if locked */}
              {!destUnlocked && (
                <div className="absolute inset-x-3 bottom-12 z-20 flex justify-center">
                  <button
                    type="button"
                    onClick={() => unlockVipDestination(destination)}
                    className="px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xl cursor-pointer transition-transform active:scale-95"
                    style={{backgroundColor: '#0F172A', color: '#FDE68A', border: '1px solid rgba(253,230,138,0.45)'}}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? `افتح وجهة ${destination.countryAr.replace(' (VIP)', '')} بـ ${destination.sparkCost} شرارة ✨`
                        : `Unlock ${destination.countryEn} for ${destination.sparkCost} Sparks ✨`}
                    </span>
                  </button>
                </div>
              )}

              {/* Subtle legend */}
              <div
                className="absolute bottom-2.5 end-2.5 px-2.5 py-1 rounded-xl text-[10px] font-medium flex items-center gap-2"
                style={{backgroundColor: 'rgba(15,23,42,0.68)', color: '#F8FAFC', backdropFilter: 'blur(6px)'}}
              >
                <Globe2 className="w-3 h-3 text-emerald-300" />
                <span>{isAr ? `${visitedIds.size} دولة مُلوّنة` : `${visitedIds.size} colored`}</span>
              </div>
            </div>
          )}

          {mode === 'flip' && (
            <div className="w-full h-full flex flex-col items-center justify-center relative">
              <button
                type="button"
                onClick={toggleFlipCalm}
                className="absolute top-2.5 end-2.5 z-20 min-h-[30px] px-2.5 rounded-xl text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.isDark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.88)',
                  color: theme.isDark ? '#F8FAFC' : '#0F172A',
                  border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
                }}
              >
                <span>{flipCalm ? '🫧' : '⚙️'}</span>
                <span>
                  {isAr
                    ? flipCalm
                      ? 'حركة التقليب: هادية'
                      : 'حركة التقليب: شغالة'
                    : flipCalm
                      ? 'Flip: Calm'
                      : 'Flip: On'}
                </span>
              </button>
              <FlipClockDisplay
                mm={mm}
                ss={ss}
                theme={theme}
                running={running}
                progress={progress}
                fullscreen={false}
                isAr={isAr}
                animate={!flipCalm}
                isStopwatch={isStopwatch}
                skin={activeFlipSkin}
                subtitle={
                  isTransitBreak
                    ? isAr
                      ? `🛬 استراحة ترانزيت (${pomoBreakMin} د)`
                      : `🛬 Transit Break (${pomoBreakMin}m)`
                    : undefined
                }
              />
              {/* Compact Flip Clock Skins Bar */}
              <div
                className="absolute bottom-2 inset-x-2 z-20 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-2xl backdrop-blur-md"
                style={{
                  backgroundColor: theme.isDark ? 'rgba(15,23,42,0.82)' : 'rgba(255,255,255,0.88)',
                  border: `1px solid rgba(${theme.primaryRgb}, 0.25)`,
                }}
              >
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {FLIP_CLOCK_SKINS.map((sk) => {
                    const unlocked = unlockedFlipSkins.includes(sk.id);
                    const active = activeFlipSkin === sk.id;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            onSelectFlipSkin?.(sk.id);
                          } else {
                            onUnlockFlipSkin?.(sk.id, sk.cost);
                          }
                        }}
                        className="min-h-[26px] px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                          color: active ? theme.onPrimary : 'var(--theme-ink)',
                          opacity: !unlocked && state.sparks < sk.cost ? 0.55 : 1,
                        }}
                        title={unlocked ? (isAr ? sk.labelAr : sk.labelEn) : `${sk.cost} ⚡`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/50" style={{backgroundColor: sk.swatch}} />
                        <span>{isAr ? sk.labelAr : sk.labelEn}</span>
                        {!unlocked && <span className="text-[9px] tabular-nums">{sk.cost}⚡</span>}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10px] font-bold tabular-nums shrink-0 opacity-85" style={{color: theme.isDark ? '#FDE68A' : '#B45309'}}>
                  🔥{state.focusFlames || 0} ⚡{state.sparks}
                </span>
              </div>
            </div>
          )}

          {/* 90-Minute Eye-Rest Alert */}
          {eyeRestBanner && (
            <div
              className="absolute top-3 inset-x-3 z-40 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold shadow-lg"
              style={{backgroundColor: '#0284C7', color: '#FFFFFF'}}
            >
              <span>{isAr ? 'عدّى ساعة ونص! خد بريك عشان عينيك 👁️✨' : '90 minutes passed! Take a quick eye break 👁️✨'}</span>
              <button
                type="button"
                onClick={() => setEyeRestBanner(false)}
                className="px-2 py-0.5 rounded-lg bg-white/20 text-[11px] cursor-pointer"
              >
                {isAr ? 'حسناً' : 'OK'}
              </button>
            </div>
          )}

          {/* 60-Minute Anti-Sleep Awake Check Modal */}
          <ModalPortal open={awakePromptSecLeft !== null}>
            <div className="fixed inset-0 z-[10000] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
              <div
                className="w-full max-w-sm rounded-3xl p-5 space-y-3 text-center shadow-2xl"
                style={{
                  backgroundColor: theme.isDark ? '#18112B' : '#FFFFFF',
                  color: theme.isDark ? '#FFFFFF' : '#0F172A',
                  border: `2px solid ${theme.primary}`,
                }}
              >
                <div className="text-3xl">👀</div>
                <h3 className="font-display text-lg font-bold">
                  {isAr ? 'لسه صاحي ومركز؟' : 'Still awake and focused?'}
                </h3>
                <p className="text-xs opacity-75 tabular-nums">
                  {isAr
                    ? `عدّت 60 دقيقة متواصلة — سيتم إيقاف المؤقت خلال ${awakePromptSecLeft ?? 0} ثانية لو مفيش تأكيد.`
                    : `60 minutes passed — timer will auto-pause in ${awakePromptSecLeft ?? 0}s if not confirmed.`}
                </p>
                <button
                  type="button"
                  onClick={() => setAwakePromptSecLeft(null)}
                  className="w-full min-h-[42px] rounded-2xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'أيوه، لسه مركز ✓' : 'Yes, still focused ✓'}
                </button>
              </div>
            </div>
          </ModalPortal>

          {/* Single crisp timer badge (Flight Map only — Flip Clock displays large digits) */}
          {mode === 'flight' && (
            <div
              className="absolute bottom-2.5 start-2.5 px-3 py-1 rounded-xl text-xs font-mono font-bold tabular-nums"
              style={{backgroundColor: 'rgba(15,23,42,0.82)', color: '#FFFFFF'}}
            >
              {mm}:{ss}
            </div>
          )}
        </div>

        {/* Distraction-Free Fullscreen Timer Overlay (100% Solid Opaque Background) */}
        <ModalPortal open={isFullscreen}>
          <motion.div
            initial={{opacity: 1, scale: 0.99}}
            animate={{opacity: 1, scale: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            className="fixed inset-0 z-[9999] flex flex-col justify-between gap-4 p-4 sm:p-6 pointer-events-auto overflow-y-auto bg-slate-50 dark:bg-[#0B0616]"
            style={{
              backgroundColor: theme.isDark ? '#0B0616' : '#F8FAFC',
              color: theme.isDark ? '#FFFFFF' : '#0F172A',
            }}
          >
            {/* Fullscreen Header (no duplicate countdown digits here) */}
            <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-xl shrink-0" aria-hidden="true">
                  {mode === 'flight' ? destination.flag : '🕒'}
                </span>
                <div className="leading-tight min-w-0">
                  <div className="font-display text-sm sm:text-base font-bold truncate">
                    {mode === 'flight'
                      ? isAr
                        ? `رحلتك إلى ${destination.cityAr}، ${destination.countryAr.replace(' (VIP)', '')}`
                        : `Flight to ${destination.cityEn}, ${destination.countryEn}`
                      : isAr
                        ? 'وضع التركيز · فليب كلوك'
                        : 'Focus Mode · Flip Clock'}
                  </div>
                  <div className="text-[11px] opacity-75 tabular-nums flex items-center gap-2">
                    <span>{Math.round(progress * 100)}%</span>
                    {pomodoroEnabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {pomoPhase === 'focus'
                            ? isAr ? `🍅 تركيز (${pomoPreset}/${pomoBreakMin})` : `🍅 Focus (${pomoPreset}/${pomoBreakMin})`
                            : isAr ? `☕ بريك (${pomoBreakMin} د)` : `☕ Break (${pomoBreakMin}m)`}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div
                  className="flex items-center gap-1 p-1 rounded-xl"
                  style={{
                    backgroundColor: theme.isDark ? '#18112B' : '#E2E8F0',
                    border: theme.isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.08)',
                  }}
                >
                  {(['flight', 'flip'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => switchTimerMode(m)}
                      className="min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: mode === m ? theme.primary : 'transparent',
                        color: mode === m ? theme.onPrimary : theme.isDark ? '#FFFFFF' : '#0F172A',
                      }}
                    >
                      {m === 'flight' ? (isAr ? '✈️ الطيران' : '✈️ Flight') : (isAr ? '🕒 فليب كلوك' : '🕒 Flip')}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: theme.isDark ? '#18112B' : '#FFFFFF',
                    color: theme.isDark ? '#FFFFFF' : '#0F172A',
                    border: theme.isDark ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(15,23,42,0.14)',
                  }}
                >
                  <Minimize2 className="w-4 h-4" />
                  <span>{isAr ? 'خروج' : 'Exit'}</span>
                </button>
              </div>
            </div>

            {/* Fullscreen Main Canvas */}
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 py-2">
              {mode === 'flip' ? (
                <div className="w-full flex flex-col items-center gap-4">
                  <FlipClockDisplay
                    mm={mm}
                    ss={ss}
                    theme={theme}
                    running={running}
                    progress={progress}
                    fullscreen
                    isAr={isAr}
                    animate={!flipCalm}
                    isStopwatch={isStopwatch}
                    skin={activeFlipSkin}
                    subtitle={
                      isTransitBreak
                        ? isAr
                          ? `🛬 استراحة ترانزيت (${pomoBreakMin} د)`
                          : `🛬 Transit Break (${pomoBreakMin}m)`
                        : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={toggleFlipCalm}
                    className="min-h-[34px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor: theme.isDark ? '#18112B' : '#FFFFFF',
                      color: theme.isDark ? '#FFFFFF' : '#0F172A',
                      border: `1px solid rgba(${theme.primaryRgb}, 0.4)`,
                    }}
                  >
                    <span>{flipCalm ? '🫧' : '⚙️'}</span>
                    <span>
                      {isAr
                        ? flipCalm
                          ? 'حركة التقليب: هادية'
                          : 'حركة التقليب: شغالة'
                        : flipCalm
                          ? 'Flip Motion: Calm'
                          : 'Flip Motion: On'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="w-full max-w-5xl flex flex-col items-center gap-3">
                  <div
                    className="w-full rounded-3xl overflow-hidden shadow-xl border"
                    style={{
                      background: theme.isDark
                        ? 'linear-gradient(180deg, #081C33 0%, #0C2744 60%, #103152 100%)'
                        : 'linear-gradient(180deg, #BAE6FD 0%, #7DD3FC 55%, #93C5FD 100%)',
                      borderColor: theme.isDark ? 'rgba(186,230,253,0.2)' : 'rgba(15,23,42,0.1)',
                      maxHeight: '52vh',
                    }}
                  >
                    <svg viewBox="0 0 1000 500" className="w-full h-full max-h-[52vh] select-none" preserveAspectRatio="xMidYMid meet">
                      {[83, 166, 250, 333, 416].map((y) => (
                        <line key={`fslat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="#FFFFFF" strokeOpacity={y === 250 ? 0.35 : 0.16} strokeWidth={y === 250 ? 1.2 : 0.7} strokeDasharray={y === 250 ? '6 6' : undefined} />
                      ))}
                      {[125, 250, 375, 500, 625, 750, 875].map((x) => (
                        <line key={`fslon-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="0.7" />
                      ))}
                      {CONTINENT_POLYGONS.map((poly) => {
                        const visitedCount = WORLD_DESTINATIONS.filter((d) => d.continent === poly.continent && visitedIds.has(d.id)).length;
                        const fillColor = theme.isDark
                          ? visitedCount > 0 ? '#1E5F74' : '#1B3B5A'
                          : visitedCount > 0 ? '#86EFAC' : '#D9F9E6';
                        return (
                          <path key={`fs-${poly.id}`} d={poly.d} fill={fillColor} stroke={theme.isDark ? 'rgba(186,230,253,0.32)' : 'rgba(255,255,255,0.85)'} strokeWidth="1.4" />
                        );
                      })}
                      <path d={flightPathD} fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeDasharray="8 8" opacity="0.8" />
                      <path d={flightPathD} fill="none" stroke={destination.stampColor} strokeWidth="4.4" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - progress} />
                      <circle cx={startX} cy={startY} r="8" fill="#FB5607" stroke="#FFFFFF" strokeWidth="2.5" />
                      <circle cx={destination.x} cy={destination.y} r="14" fill={destination.stampColor} opacity="0.35">
                        <animate attributeName="r" values="8;26;8" dur="2.1s" repeatCount="indefinite" />
                      </circle>
                      <text x={destination.x} y={destination.y - 14} textAnchor="middle" fontSize="22">{destination.flag}</text>
                      <g transform={`translate(${planeX}, ${planeY}) rotate(${planeAngle})`}>
                        <circle r="16" fill="#FFFFFF" opacity="0.96" />
                        <path d="M11,0 L-7,-8 L-3.2,0 L-7,8 Z" fill={destination.stampColor} />
                      </g>
                    </svg>
                  </div>

                  {/* Single crisp countdown readout for Flight Map Fullscreen */}
                  <div
                    dir="ltr"
                    className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums tracking-wider"
                    style={{color: theme.isDark ? '#FFFFFF' : '#0F172A'}}
                  >
                    {mm}:{ss}
                  </div>
                </div>
              )}
            </div>

            {/* Fullscreen Bottom Controls + Optional Pomodoro Toggle */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              {celebrationMsg && (
                <div
                  className="rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold text-center max-w-xl"
                  style={{
                    backgroundColor: theme.isDark ? '#18112B' : '#FFFFFF',
                    color: theme.primary,
                    border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
                  }}
                >
                  {celebrationMsg}
                </div>
              )}

              {/* Triple Timer Mode Switcher inside Fullscreen */}
              <div
                className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-2xl"
                style={{
                  backgroundColor: theme.isDark ? '#18112B' : '#FFFFFF',
                  border: theme.isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.1)',
                }}
              >
                {(
                  [
                    {id: 'pomodoro', labelAr: '🍅 بومودورو', labelEn: '🍅 Pomodoro'},
                    {id: 'countdown', labelAr: '⏳ تنازلي', labelEn: '⏳ Countdown'},
                    {id: 'stopwatch', labelAr: '⏱️ ستوب واتش', labelEn: '⏱️ Stopwatch'},
                  ] as const
                ).map((opt) => {
                  const active = timerKind === opt.id;
                  return (
                    <button
                      key={`fs-tk-${opt.id}`}
                      type="button"
                      onClick={() => selectTimerKind(opt.id)}
                      className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? opt.id === 'pomodoro'
                            ? '#EF4444'
                            : theme.primary
                          : 'transparent',
                        color: active
                          ? opt.id === 'pomodoro'
                            ? '#FFFFFF'
                            : theme.onPrimary
                          : theme.isDark
                            ? '#FFFFFF'
                            : '#0F172A',
                      }}
                    >
                      {isAr ? opt.labelAr : opt.labelEn}
                    </button>
                  );
                })}
                {pomodoroEnabled && (
                  <>
                    <button
                      type="button"
                      onClick={() => applyPomoPreset(25, 5)}
                      className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer"
                      style={{
                        backgroundColor: pomoFocusMin === 25 && pomoBreakMin === 5 ? '#EF4444' : 'transparent',
                        color: pomoFocusMin === 25 && pomoBreakMin === 5 ? '#FFFFFF' : theme.isDark ? '#FFFFFF' : '#0F172A',
                      }}
                    >
                      25/5
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPomoPreset(50, 10)}
                      className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer"
                      style={{
                        backgroundColor: pomoFocusMin === 50 && pomoBreakMin === 10 ? '#EF4444' : 'transparent',
                        color: pomoFocusMin === 50 && pomoBreakMin === 10 ? '#FFFFFF' : theme.isDark ? '#FFFFFF' : '#0F172A',
                      }}
                    >
                      50/10
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={pomoFocusMin}
                      onChange={(e) => applyPomoPreset(Number(e.target.value), pomoBreakMin)}
                      aria-label={isAr ? 'دقائق التركيز' : 'Focus minutes'}
                      className="w-12 min-h-[28px] rounded-lg px-1.5 text-center text-[11px] font-bold tabular-nums outline-none"
                      style={{
                        backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
                        color: theme.isDark ? '#FFFFFF' : '#0F172A',
                      }}
                    />
                    <span className="text-[11px] opacity-60">/</span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={pomoBreakMin}
                      onChange={(e) => applyPomoPreset(pomoFocusMin, Number(e.target.value))}
                      aria-label={isAr ? 'دقائق البريك' : 'Break minutes'}
                      className="w-10 min-h-[28px] rounded-lg px-1 text-center text-[11px] font-bold tabular-nums outline-none"
                      style={{
                        backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
                        color: theme.isDark ? '#FFFFFF' : '#0F172A',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => switchPomoPhase(pomoPhase === 'focus' ? 'break' : 'focus', false)}
                      className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{
                        backgroundColor: pomoPhase === 'focus' ? 'rgba(239,68,68,0.18)' : 'rgba(16,185,129,0.2)',
                        color: pomoPhase === 'focus' ? '#F87171' : '#10B981',
                      }}
                    >
                      {pomoPhase === 'focus' ? (isAr ? '🛬 لبريك' : '🛬 Break') : (isAr ? '🍅 لتركيز' : '🍅 Focus')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChimeEnabled((v) => !v)}
                      aria-label={chimeEnabled ? (isAr ? 'كتم الجرس' : 'Mute chime') : (isAr ? 'تشغيل الجرس' : 'Enable chime')}
                      className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center cursor-pointer"
                      style={{color: theme.isDark ? '#FFFFFF' : '#0F172A'}}
                    >
                      {chimeEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-55" />}
                    </button>
                    <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums" style={{backgroundColor: 'rgba(239,68,68,0.18)', color: '#F87171'}}>
                      🍅 x{todayPomodoros}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {timerKind === 'countdown' && (
                  <div className="flex items-center gap-1.5">
                    {[15, 25, 45, 60].map((m) => (
                      <button
                        key={`fs-dur-${m}`}
                        type="button"
                        onClick={() => setTimerMinutes(m)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer"
                        style={{
                          backgroundColor: durationMin === m ? theme.primary : theme.isDark ? '#18112B' : '#E2E8F0',
                          color: durationMin === m ? theme.onPrimary : theme.isDark ? '#FFFFFF' : '#0F172A',
                        }}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="min-h-[46px] px-6 rounded-2xl text-sm font-bold theme-btn-primary flex items-center gap-2 cursor-pointer"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{running ? c.pauseSession : c.startSession}</span>
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label={c.resetSession}
                  className="min-h-[46px] min-w-[46px] rounded-2xl flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: theme.isDark ? '#18112B' : '#E2E8F0',
                    color: theme.isDark ? '#FFFFFF' : '#0F172A',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={claimReward}
                  className="min-h-[46px] px-4 rounded-2xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: theme.isDark ? '#18112B' : '#E2E8F0',
                    color: theme.isDark ? '#FDE68A' : theme.primary,
                  }}
                >
                  {c.completeNow}
                </button>
              </div>
            </div>
          </motion.div>
        </ModalPortal>

        {celebrationMsg && (
          <div
            className="rounded-2xl p-3 text-xs sm:text-sm font-medium text-center"
            style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
          >
            {celebrationMsg}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {timerKind === 'countdown' ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTimerMinutes(m)}
                  className="min-h-[38px] px-3 rounded-xl text-xs font-semibold tabular-nums cursor-pointer"
                  style={{
                    backgroundColor: durationMin === m ? theme.primary : 'var(--theme-soft)',
                    color: durationMin === m ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {m}m
                </button>
              ))}
            </div>
          ) : isStopwatch ? (
            <div className="text-xs font-semibold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <span>⏱️</span>
              <span>{isAr ? 'ستوب واتش مفتوح — اضغط إنهاء لتسجيل جلستك' : 'Open stopwatch — tap Complete to log session'}</span>
            </div>
          ) : (
            <div className="text-xs font-semibold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <span>{pomoPhase === 'focus' ? '🍅' : '🛬'}</span>
              <span>
                {pomoPhase === 'focus'
                  ? isAr ? `جولة تركيز (${pomoFocusMin} د)` : `Focus round (${pomoFocusMin}m)`
                  : isAr ? `استراحة ترانزيت (${pomoBreakMin} د)` : `Transit break (${pomoBreakMin}m)`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (mode === 'flight' && !destUnlocked) {
                  unlockVipDestination(destination);
                  return;
                }
                setRunning((r) => !r);
              }}
              className="min-h-[44px] px-5 rounded-2xl text-sm font-semibold theme-btn-primary flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {mode === 'flight' && !destUnlocked ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{isAr ? 'فتح بالـ Sparks' : 'Unlock VIP'}</span>
                </>
              ) : (
                <>
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {running ? c.pauseSession : c.startSession}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
              aria-label={c.resetSession}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={claimReward}
              className="min-h-[44px] px-3.5 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
            >
              {c.completeNow}
            </button>
          </div>

          {/* Active Subject Selector + Manual Study Log Entry */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
            <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[180px]">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label={isAr ? 'اختر المادة' : 'Select Subject'}
                className="min-h-[38px] rounded-xl px-3 text-xs font-semibold outline-none flex-1 min-w-[130px] max-w-[220px]"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
              >
                <option value="">{isAr ? '📚 بدون مادة محددة' : '📚 General / Unassigned'}</option>
                {studySubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {onAddStudySubject && (
                <button
                  type="button"
                  onClick={() => setShowSubjectManager((v) => !v)}
                  className="min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: theme.primary, border: '1px solid var(--theme-hairline)'}}
                >
                  {isAr ? '+ إدارة المواد' : '+ Subjects'}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setManualSubjectId(selectedSubjectId);
                setManualDate(todayISO);
                setShowManualLogModal(true);
              }}
              className="min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
                color: theme.primary,
                border: `1.5px solid rgba(${theme.primaryRgb}, 0.30)`,
              }}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>{isAr ? 'سجّل مذاكرة بدون تايمر ✍️' : 'Log Offline Study ✍️'}</span>
            </button>
          </div>

          {showSubjectManager && onAddStudySubject && (
            <div className="rounded-2xl p-3 space-y-2.5" style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}>
              <div className="text-xs font-bold">{isAr ? 'موادك الدراسية 🎨' : 'Your Subjects 🎨'}</div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder={isAr ? 'اسم المادة (مثلاً: تشريح / رياضيات)...' : 'Subject name...'}
                  className="flex-1 min-w-[140px] min-h-[36px] rounded-xl px-3 text-xs outline-none"
                  style={{backgroundColor: 'var(--theme-paper)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                />
                <div className="flex items-center gap-1">
                  {SUBJECT_SWATCHES.slice(0, 6).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewSubjectColor(hex)}
                      className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                        newSubjectColor === hex ? 'scale-125 ring-2 ring-white' : 'opacity-75'
                      }`}
                      style={{backgroundColor: hex}}
                      aria-label={hex}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubjectName.trim()) return;
                    const created = onAddStudySubject(newSubjectName.trim(), newSubjectColor);
                    setSelectedSubjectId(created.id);
                    setNewSubjectName('');
                  }}
                  className="min-h-[36px] px-3 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'إضافة' : 'Add'}
                </button>
              </div>
              {studySubjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {studySubjects.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold text-white"
                      style={{backgroundColor: s.color}}
                    >
                      <span>{s.name}</span>
                      {onDeleteStudySubject && (
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedSubjectId === s.id) setSelectedSubjectId('');
                            onDeleteStudySubject(s.id);
                          }}
                          className="opacity-80 hover:opacity-100 cursor-pointer"
                          aria-label="Remove subject"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Customizable Multi-Period Study Hours Counters */}
        <div
          className="rounded-2xl p-3.5 space-y-2.5"
          style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <span aria-hidden="true">📚</span>
              <span>
                {isAr
                  ? isEg
                    ? 'عدادات ساعات مذاكرتك (تقدري تغيّري التواريخ براحتك)'
                    : 'عدادات ساعات المذاكرة'
                  : 'Study Hours Counters'}
              </span>
            </span>
            {onAddStudyCounter && (
              <button
                type="button"
                onClick={() => setShowAddCounter((v) => !v)}
                className="min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'عداد جديد' : 'Add Counter'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeCounters.map((counter) => {
              const hours = getHoursSince(counter.startDate);
              return (
                <div
                  key={counter.id}
                  className="rounded-xl p-2.5 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--theme-glass-strong)',
                    border: '1px solid var(--theme-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    {onUpdateStudyCounter ? (
                      <input
                        type="text"
                        value={counter.label}
                        onChange={(e) => onUpdateStudyCounter(counter.id, {label: e.target.value})}
                        className="flex-1 min-w-0 bg-transparent text-xs font-bold outline-none truncate"
                        aria-label={isAr ? 'اسم العداد' : 'Counter label'}
                      />
                    ) : (
                      <span className="text-xs font-bold truncate">{counter.label}</span>
                    )}
                    {onDeleteStudyCounter && activeCounters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteStudyCounter(counter.id)}
                        className="p-1 rounded-md opacity-60 hover:opacity-100 cursor-pointer"
                        aria-label={isAr ? 'حذف العداد' : 'Delete counter'}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-lg font-extrabold tabular-nums" style={{color: theme.primary}}>
                      {hours} <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>{isAr ? 'ساعة' : 'hrs'}</span>
                    </span>
                    <label className="flex items-center gap-1 text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      <span>{isAr ? 'من:' : 'From:'}</span>
                      <input
                        type="date"
                        value={counter.startDate}
                        onChange={(e) => {
                          if (e.target.value && onUpdateStudyCounter) {
                            onUpdateStudyCounter(counter.id, {startDate: e.target.value});
                          }
                        }}
                        disabled={!onUpdateStudyCounter}
                        className="rounded-lg px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer tabular-nums"
                        style={{
                          backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                          color: theme.isDark ? '#FFFFFF' : '#0F172A',
                          border: '1px solid var(--theme-hairline)',
                        }}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {showAddCounter && onAddStudyCounter && (
            <form onSubmit={handleAddCounter} className="flex flex-wrap items-end gap-2 pt-1">
              <input
                type="text"
                value={newCounterLabel}
                onChange={(e) => setNewCounterLabel(e.target.value)}
                placeholder={isAr ? 'مثلاً: من بداية الترم الثاني' : 'e.g. Since Semester 2'}
                className="flex-1 min-w-[140px] min-h-[34px] px-2.5 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                  color: theme.isDark ? '#FFFFFF' : '#0F172A',
                  border: '1px solid var(--theme-hairline)',
                }}
              />
              <input
                type="date"
                value={newCounterDate}
                onChange={(e) => setNewCounterDate(e.target.value)}
                className="min-h-[34px] px-2 rounded-lg text-xs outline-none tabular-nums"
                style={{
                  backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                  color: theme.isDark ? '#FFFFFF' : '#0F172A',
                  border: '1px solid var(--theme-hairline)',
                }}
              />
              <button
                type="submit"
                className="min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                {isAr ? 'إضافة' : 'Add'}
              </button>
            </form>
          )}
        </div>

        {/* Gentle Blooming Study Desk Garden */}
        {(() => {
          const totalScore =
            state.passportStamps.length +
            state.streakCount +
            state.milestones.filter((m) => m.done).length +
            Object.keys(state.dailyHabits).length;
          const unlockedBlooms = DESK_BLOOMS.filter((b) => totalScore >= b.minScore);
          const nextBloom = DESK_BLOOMS.find((b) => totalScore < b.minScore);
          return (
            <div
              className="rounded-2xl p-3.5 space-y-2"
              style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold flex items-center gap-1.5">
                  <span>🎁</span>
                  <span>{isAr ? 'حديقة مكتبك المتفتحة' : 'Your Blooming Study Desk'}</span>
                </span>
                <span className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                  {unlockedBlooms.length} / {DESK_BLOOMS.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {DESK_BLOOMS.map((b) => {
                  const earned = totalScore >= b.minScore;
                  return (
                    <motion.div
                      key={b.emoji}
                      initial={false}
                      animate={{scale: earned ? 1 : 0.88, opacity: earned ? 1 : 0.32}}
                      title={isAr ? `${b.labelAr} (${b.minScore} إنجاز)` : `${b.labelEn} (${b.minScore} pts)`}
                      className="h-10 px-2.5 rounded-xl flex items-center gap-1.5 text-xs"
                      style={{backgroundColor: 'var(--theme-glass-strong)'}}
                    >
                      <span className="text-lg">{earned ? b.emoji : '·'}</span>
                      <span className="text-[10px] font-medium hidden sm:inline">
                        {isAr ? b.labelAr : b.labelEn}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
              {nextBloom && (
                <p className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? `خطوتك القادمة تفتح «${nextBloom.labelAr}» ${nextBloom.emoji}`
                    : `Next step unlocks ${nextBloom.labelEn} ${nextBloom.emoji}`}
                </p>
              )}
            </div>
          );
        })()}
      </div>

      {/* Checklist + Hierarchical Syllabus Splitter + Collectible Passport Stamps */}
      <div className="lg:col-span-5 space-y-5">
        {/* Per-Subject Workspaces + Hierarchical Syllabus Splitter */}
        {(() => {
          const activeWsSubject =
            workspaceSubjectId === 'all'
              ? undefined
              : studySubjects.find((s) => s.id === workspaceSubjectId);
          const allPlans = state.syllabusPlans || [];
          const filteredPlans = activeWsSubject
            ? allPlans.filter(
                (p) => p.subject.trim().toLowerCase() === activeWsSubject.name.trim().toLowerCase()
              )
            : allPlans;
          const handleSyncTodayLessons = (plan: SyllabusPlan, lessons: string[]) => {
            if (!onAddEvent) return;
            const existingTitles = new Set(
              state.agendaEvents
                .filter((e) => e.date === todayISO)
                .map((e) => e.title.trim().toLowerCase())
            );
            let added = 0;
            lessons.forEach((lesson) => {
              const title = `${plan.subject}: ${lesson}`;
              if (!existingTitles.has(title.trim().toLowerCase())) {
                onAddEvent({
                  title,
                  date: todayISO,
                  time: '16:00',
                  category: 'study',
                  completed: false,
                });
                existingTitles.add(title.trim().toLowerCase());
                added += 1;
              }
            });
            setSyncNotice(
              added > 0
                ? isAr
                  ? `تمت مزامنة ${added} درس مع مهام اليوم! 📅`
                  : `Synced ${added} lesson(s) to Today's Tasks! 📅`
                : isAr
                  ? 'دروس اليوم موجودة بالفعل في مهامك ✓'
                  : 'Today’s lessons are already in your tasks ✓'
            );
            window.setTimeout(() => setSyncNotice(''), 3200);
          };
          return (
            <div className="space-y-3">
              {studySubjects.length > 0 && (
                <div className="glass-card rounded-2xl p-2.5 space-y-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => setWorkspaceSubjectId('all')}
                      className="min-h-[32px] px-3 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: workspaceSubjectId === 'all' ? theme.primary : 'var(--theme-soft)',
                        color: workspaceSubjectId === 'all' ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? '📚 كل المواد' : '📚 All Subjects'}
                    </button>
                    {studySubjects.map((subj) => {
                      const active = workspaceSubjectId === subj.id;
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => {
                            setWorkspaceSubjectId(subj.id);
                            setSelectedSubjectId(subj.id);
                          }}
                          className="min-h-[32px] px-3 rounded-xl text-[11px] font-bold shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                          style={{
                            backgroundColor: active ? subj.color : 'var(--theme-soft)',
                            color: active ? '#FFFFFF' : 'var(--theme-ink)',
                          }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/50"
                            style={{backgroundColor: subj.color}}
                          />
                          <span className="truncate max-w-[110px]">{subj.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {syncNotice && (
                    <div
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold"
                      style={{backgroundColor: 'rgba(16,185,129,0.14)', color: '#059669'}}
                    >
                      {syncNotice}
                    </div>
                  )}
                </div>
              )}

              {activeWsSubject && onUpdateStudySubject && (
                <div
                  className="glass-card rounded-3xl p-4 space-y-3"
                  style={{border: `1.5px solid ${activeWsSubject.color}44`}}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{backgroundColor: activeWsSubject.color}}
                      />
                      <span>
                        {isAr ? `مصادر وملحوظات ${activeWsSubject.name}` : `${activeWsSubject.name} Resources & Notes`}
                      </span>
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <input
                      type="text"
                      value={subjResTitle}
                      onChange={(e) => setSubjResTitle(e.target.value)}
                      placeholder={isAr ? 'عنوان المصدر / الملخص...' : 'Resource title...'}
                      className="flex-1 min-w-[120px] min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                    />
                    <input
                      type="url"
                      value={subjResUrl}
                      onChange={(e) => setSubjResUrl(e.target.value)}
                      placeholder={isAr ? 'رابط اختياري...' : 'Optional URL...'}
                      className="flex-1 min-w-[120px] min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none bg-white/75 dark:bg-black/25"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const title = subjResTitle.trim();
                        if (!title) return;
                        const nextRes = [
                          ...(activeWsSubject.resources || []),
                          {
                            id: `sres-${Date.now()}`,
                            title,
                            url: subjResUrl.trim() || undefined,
                          },
                        ];
                        onUpdateStudySubject(activeWsSubject.id, {resources: nextRes});
                        setSubjResTitle('');
                        setSubjResUrl('');
                      }}
                      className="min-h-[34px] px-3 rounded-xl text-[11px] font-bold text-white cursor-pointer"
                      style={{backgroundColor: activeWsSubject.color}}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {(activeWsSubject.resources || []).length > 0 && (
                    <div className="space-y-1.5">
                      {(activeWsSubject.resources || []).map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px]"
                          style={{backgroundColor: 'var(--theme-soft)'}}
                        >
                          {r.url ? (
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold underline truncate"
                              style={{color: activeWsSubject.color}}
                            >
                              {r.title}
                            </a>
                          ) : (
                            <span className="font-semibold truncate">{r.title}</span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateStudySubject(activeWsSubject.id, {
                                resources: (activeWsSubject.resources || []).filter((x) => x.id !== r.id),
                              });
                            }}
                            className="opacity-55 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0"
                            aria-label="Delete resource"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={2}
                    value={activeWsSubject.notes || ''}
                    onChange={(e) =>
                      onUpdateStudySubject(activeWsSubject.id, {notes: e.target.value})
                    }
                    placeholder={
                      isAr
                        ? `اكتب ملاحظاتك أو نقاطك المهمة في ${activeWsSubject.name}...`
                        : `Quick notes for ${activeWsSubject.name}...`
                    }
                    className="w-full rounded-xl p-2.5 text-[11px] outline-none bg-white/75 dark:bg-black/25 resize-none"
                  />
                </div>
              )}

              {onAddSyllabusPlan && onUpdateSyllabusPlan && onDeleteSyllabusPlan && (
                <SyllabusSplitter
                  key={workspaceSubjectId}
                  plans={filteredPlans}
                  todayISO={todayISO}
                  theme={theme}
                  isAr={isAr}
                  defaultSubject={activeWsSubject?.name}
                  onSyncTodayLessons={onAddEvent ? handleSyncTodayLessons : undefined}
                  onAddPlan={onAddSyllabusPlan}
                  onUpdatePlan={onUpdateSyllabusPlan}
                  onDeletePlan={onDeleteSyllabusPlan}
                />
              )}
            </div>
          );
        })()}
        {/* Per-Subject Study Hours Breakdown */}
        <SubjectBreakdownCard
          language={state.language}
          studyLogs={state.studyLogs}
          studySubjects={studySubjects}
          compact
        />

        <section className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold">{c.studyChecklist}</h3>
            <button
              type="button"
              onClick={() => setMicroOnly((v) => !v)}
              className="min-h-[30px] px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all"
              style={{
                backgroundColor: microOnly ? '#F59E0B' : 'var(--theme-soft)',
                color: microOnly ? '#FFFFFF' : 'var(--theme-ink)',
                border: microOnly ? 'none' : '1px solid var(--theme-hairline)',
              }}
            >
              <Zap className="w-3 h-3" />
              <span>{isAr ? 'معايا 10 دقايق فاضية ⚡' : '10-Min Quick ⚡'}</span>
            </button>
          </div>
          <form onSubmit={addTask} className="flex items-center gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder={isAr ? 'اكتب هدف الجلسة...' : 'Add a study goal...'}
              className="flex-1 min-h-[42px] rounded-xl px-3 text-sm outline-none"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            />
            <button
              type="button"
              onClick={() => setNewTaskMicro((v) => !v)}
              title={isAr ? 'مهمة سريعة (10 دقايق)' : 'Mark as 10-min micro-task'}
              className="min-h-[42px] px-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer flex items-center gap-0.5"
              style={{
                backgroundColor: newTaskMicro ? 'rgba(245,158,11,0.22)' : 'var(--theme-soft)',
                color: newTaskMicro ? '#B45309' : 'var(--theme-muted)',
                border: newTaskMicro ? '1px solid #F59E0B' : '1px solid var(--theme-hairline)',
              }}
            >
              <Zap className="w-3.5 h-3.5" />
            </button>
            <button
              type="submit"
              className="min-h-[42px] min-w-[42px] rounded-xl theme-btn-primary flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={c.add}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <ul className="space-y-2">
            {state.studyChecklist
              .filter((t) => !microOnly || t.isMicroTask || (t.durationMin !== undefined && t.durationMin <= 15))
              .map((task) => {
                const isMicro = Boolean(task.isMicroTask || (task.durationMin !== undefined && task.durationMin <= 15));
                return (
              <li
                key={task.id}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <button
                  type="button"
                  onClick={() =>
                    onUpdateChecklist(
                      state.studyChecklist.map((x) => (x.id === task.id ? {...x, done: !x.done} : x))
                    )
                  }
                  className="min-w-[28px] min-h-[28px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: task.done ? theme.primary : 'rgba(255,255,255,0.65)',
                    color: task.done ? theme.onPrimary : 'transparent',
                  }}
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  value={task.text}
                  onChange={(e) =>
                    onUpdateChecklist(
                      state.studyChecklist.map((x) =>
                        x.id === task.id ? {...x, text: e.target.value} : x
                      )
                    )
                  }
                  aria-label={isAr ? 'تعديل هدف الجلسة' : 'Edit study task'}
                  className={`flex-1 min-w-0 bg-transparent text-sm outline-none rounded-lg px-1.5 py-0.5 focus:bg-white/45 dark:focus:bg-slate-900/40 ${
                    task.done ? 'line-through opacity-55' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateChecklist(
                      state.studyChecklist.map((x) =>
                        x.id === task.id
                          ? {...x, isMicroTask: !isMicro, durationMin: !isMicro ? 10 : undefined}
                          : x
                      )
                    )
                  }
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 cursor-pointer ${
                    isMicro ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'opacity-40 hover:opacity-80'
                  }`}
                  title={isAr ? 'تبديل كمهمة 10 دقايق' : 'Toggle 10-min task'}
                >
                  {isMicro ? (isAr ? '⚡ 10 دقايق' : '⚡ 10m') : '⚡'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateChecklist(state.studyChecklist.filter((x) => x.id !== task.id))}
                  className="opacity-50 hover:opacity-100 p-1 cursor-pointer"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
                );
              })}
          </ul>
          {microOnly &&
            state.studyChecklist.filter((t) => t.isMicroTask || (t.durationMin !== undefined && t.durationMin <= 15))
              .length === 0 && (
              <p className="text-xs text-center opacity-70 py-2">
                {isAr ? 'مفيش مهام 10 دقايق حالياً — اضغط ⚡ جنب أي مهمة عشان تعلمها.' : 'No 10-min tasks yet — tap ⚡ on any task to tag it.'}
              </p>
            )}
        </section>

        {/* Manual Offline Study Log Modal */}
        <ModalPortal open={showManualLogModal}>
            <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowManualLogModal(false)}>
              <form
                onSubmit={handleSaveManualLog}
                onClick={(e) => e.stopPropagation()}
                className="glass-card rounded-3xl p-5 w-full max-w-md space-y-4 shadow-2xl"
                style={{backgroundColor: 'var(--theme-paper)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold">
                    {isAr ? 'سجّل مذاكرة بدون تايمر ✍️' : 'Log Offline Study Session ✍️'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowManualLogModal(false)}
                    className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold">{isAr ? 'المادة' : 'Subject'}</label>
                    <select
                      value={manualSubjectId}
                      onChange={(e) => setManualSubjectId(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <option value="">{isAr ? 'عام / بدون مادة' : 'General'}</option>
                      {studySubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold">{isAr ? 'الساعات' : 'Hours'}</label>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        value={manualHours}
                        onChange={(e) => setManualHours(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none tabular-nums"
                        style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold">{isAr ? 'الدقائق' : 'Minutes'}</label>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={manualMinutes}
                        onChange={(e) => setManualMinutes(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none tabular-nums"
                        style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold">{isAr ? 'التاريخ' : 'Date'}</label>
                    <input
                      type="date"
                      value={manualDate}
                      onChange={(e) => setManualDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold">{isAr ? 'ملاحظة (اختياري)' : 'Note (optional)'}</label>
                    <textarea
                      rows={2}
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      placeholder={isAr ? 'ذاكرت إيه في الجلسة دي؟' : 'What did you cover?'}
                      className="w-full rounded-xl px-3 py-2 text-sm outline-none resize-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)', border: '1px solid var(--theme-hairline)'}}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowManualLogModal(false)}
                    className="min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] px-5 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                  >
                    {isAr ? 'حفظ الجلسة ✅' : 'Save Session ✅'}
                  </button>
                </div>
              </form>
            </div>
          </ModalPortal>

        <section className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold flex items-center gap-1.5">
              <span>🛂</span>
              <span>{isAr ? 'جواز السفر والأختام' : 'Study Passport Stamps'}</span>
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tabular-nums" style={{color: theme.primary}}>
                {state.passportStamps.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  const totalMinutes = state.passportStamps.reduce((s, st) => s + (st.minutes || 0), 0);
                  const totalHours = state.studyLogs.reduce((s, l) => s + (l.hours || 0), 0);
                  onOpenStory({
                    kind: 'passport',
                    badge: isAr ? 'جواز سفر المذاكرة' : 'Study Passport',
                    heroEmoji: '✈️',
                    title: isAr ? 'رحلات تركيزي' : 'My Focus Journeys',
                    subtitle: isAr
                      ? `${visitedIds.size} دولة ملونة · ${totalMiles.toLocaleString()} ميل تركيز`
                      : `${visitedIds.size} colored countries · ${totalMiles.toLocaleString()} Focus Miles`,
                    stats: [
                      {label: isAr ? 'الأختام' : 'Stamps', value: String(state.passportStamps.length), emoji: '🎫'},
                      {label: isAr ? 'أميال التركيز' : 'Focus Miles', value: totalMiles.toLocaleString(), emoji: '🌍'},
                      {label: isAr ? 'إجمالي المذاكرة' : 'Total Study', value: `${totalHours.toFixed(1)}h`, emoji: '📚'},
                    ],
                    highlights: state.passportStamps
                      .slice(0, 3)
                      .map((st) => `${st.flag} ${isAr ? st.countryAr : st.countryEn} · ${st.minutes}m`),
                    footerNote: isAr ? `إجمالي ${totalMinutes} دقيقة رحلة تركيز 🚀` : `${totalMinutes} mins of focus flights 🚀`,
                  });
                }}
                className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
              >
                <Share2 className="w-3 h-3" />
                <span>{isAr ? 'ستوري ✨' : 'Story ✨'}</span>
              </button>
            </div>
          </div>

          {/* Passport Cover Color Picker (Classic Navy, Burgundy, Olive) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
              {isAr ? 'لون غلاف الجواز:' : 'Passport cover color:'}
            </span>
            <div className="flex items-center gap-1.5">
              {(['navy', 'burgundy', 'olive'] as PassportCoverColor[]).map((colorKey) => {
                const cfg = PASSPORT_COVERS[colorKey];
                const active = passportCoverColor === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => selectPassportCoverColor(colorKey)}
                    className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor: active ? cfg.swatch : 'var(--theme-soft)',
                      color: active ? '#FDE68A' : 'var(--theme-ink)',
                      border: active ? '1.5px solid rgba(250, 204, 21, 0.72)' : '1px solid var(--theme-hairline)',
                    }}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-amber-300/60"
                      style={{backgroundColor: cfg.swatch}}
                    />
                    <span>{isAr ? cfg.labelAr : cfg.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Realistic 3D Openable Study Passport Booklet */}
          <div style={{perspective: 1400}}>
            <AnimatePresence mode="wait" initial={false}>
              {!passportOpen ? (
                <motion.div
                  key="passport-closed"
                  initial={{rotateY: 18, opacity: 0, scale: 0.98}}
                  animate={{rotateY: 0, opacity: 1, scale: 1}}
                  exit={{rotateY: -22, opacity: 0, scale: 0.97}}
                  transition={{duration: 0.36, ease: [0.22, 1, 0.36, 1]}}
                  style={{transformStyle: 'preserve-3d', transformOrigin: isAr ? 'right center' : 'left center'}}
                  className="space-y-3"
                >
                  {/* Tactile Decoratable Study Passport Cover (Drag, 2-Finger Pinch-Zoom & Rotate) */}
                  <div
                    ref={passportCoverRef}
                    onClick={() => setSelectedPassportStickerId(null)}
                    className="relative rounded-2xl p-4 overflow-hidden text-white shadow-lg select-none transition-all"
                    style={{
                      background: activePassportCover.bg,
                      border: `1.5px solid ${activePassportCover.border}`,
                      boxShadow: '0 14px 30px rgba(0,0,0,0.3), inset 0 0 0 1px rgba(253,230,138,0.16), inset 8px 0 18px rgba(0,0,0,0.22)',
                      minHeight: 190,
                    }}
                  >
                    {/* Subtle leather spine crease */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 bottom-0 w-3 ${isAr ? 'right-0' : 'left-0'}`}
                      style={{
                        background: isAr
                          ? 'linear-gradient(270deg, rgba(0,0,0,0.45), rgba(255,255,255,0.06), transparent)'
                          : 'linear-gradient(90deg, rgba(0,0,0,0.45), rgba(255,255,255,0.06), transparent)',
                      }}
                    />
                    {/* Gold Embossed Inner Frame */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2.5 rounded-xl border border-amber-300/30"
                    />
                    {(state.passportStickers || []).map((stk, idx) => {
                      const isSelected = selectedPassportStickerId === stk.id;
                      return (
                        <ScrapTransformItem
                          key={stk.id}
                          kind="sticker"
                          xPercent={stk.x}
                          yPercent={stk.y}
                          rotateDeg={stk.rotate || 0}
                          sizePx={stk.size || 32}
                          baseWidth={(stk.size || 32) + 10}
                          baseHeight={(stk.size || 32) + 10}
                          zIndex={isSelected ? 30 : stk.zIndex || 6 + idx}
                          canvasSize={passportCanvasSize}
                          canvasRef={passportCoverRef}
                          isSelected={isSelected}
                          ringClassName="ring-2 ring-amber-300/85 rounded-xl bg-white/10"
                          handleAccent="#F59E0B"
                          filterCss="drop-shadow(0 3px 6px rgba(0,0,0,0.4))"
                          onSelect={() => setSelectedPassportStickerId(stk.id)}
                          onDragStateChange={setDraggingPassportSticker}
                          onCommit={(patch) => {
                            onUpdatePassportStickerTransform?.(stk.id, patch);
                          }}
                        >
                          {stk.imageDataUrl ? (
                            <img
                              src={stk.imageDataUrl}
                              alt=""
                              className="w-full h-full object-contain pointer-events-none select-none"
                            />
                          ) : (
                            <span>{stk.emoji}</span>
                          )}
                        </ScrapTransformItem>
                      );
                    })}
                    <div className="relative z-[2] flex flex-col items-center justify-center text-center gap-1.5 py-6 pointer-events-none">
                      <span className="text-[10px] tracking-[0.25em] uppercase font-semibold" style={{color: 'rgba(253, 230, 138, 0.9)'}}>
                        {isAr ? 'جواز سفر التركيز' : 'FOCUS PASSPORT'}
                      </span>
                      <span className="text-2xl opacity-90" aria-hidden="true">🛂</span>
                      <span
                        className="font-brand-en text-lg font-bold"
                        dir="ltr"
                        style={{color: '#FACC15', textShadow: '0 1px 2px rgba(0,0,0,0.45)'}}
                      >
                        {state.chapterTitle || '2027: A New Chapter'}
                      </span>
                      <span className="text-[10px] tracking-[0.18em] uppercase text-amber-200/75 font-medium">
                        ✦ {isAr ? 'نسخة فاخرة' : 'GOLD EDITION'} ✦
                      </span>
                      <span className="text-[11px] text-white/85 tabular-nums mt-0.5">
                        {visitedIds.size} {isAr ? 'دولة' : 'countries'} · {state.passportStamps.length} {isAr ? 'ختم' : 'stamps'} · {totalMiles.toLocaleString()} mi
                      </span>
                    </div>
                  </div>

                  {/* Prominent Button to Open Passport */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPassportStickerId(null);
                      setPassportPage(0);
                      setPassportOpen(true);
                    }}
                    className="w-full min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 shadow-sm"
                    style={{
                      background: activePassportCover.bg,
                      color: '#FDE68A',
                      border: `1.5px solid ${activePassportCover.border}`,
                    }}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>
                      {isAr
                        ? `افتح جواز السفر (${state.passportStamps.length} أختام) 📖`
                        : `Open Passport (${state.passportStamps.length} stamps) 📖`}
                    </span>
                  </button>

                  {/* Floating Mini Toolbar when a passport sticker is selected */}
                  {selectedPassportStickerId && (() => {
                    const activeStk = (state.passportStickers || []).find((s) => s.id === selectedPassportStickerId);
                    if (!activeStk) return null;
                    return (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                        style={{backgroundColor: 'var(--theme-soft)', border: '1px solid rgba(245,158,11,0.45)'}}
                      >
                        <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                          {activeStk.emoji} {isAr ? 'اسحب أو كبّر ولف بإصبعين:' : 'Drag or pinch & twist:'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Smaller"
                            onClick={() =>
                              onUpdatePassportStickerTransform?.(activeStk.id, {
                                size: Math.max(20, (activeStk.size || 32) - 6),
                              })
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)'}}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Larger"
                            onClick={() =>
                              onUpdatePassportStickerTransform?.(activeStk.id, {
                                size: Math.min(110, (activeStk.size || 32) + 6),
                              })
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)'}}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Rotate left"
                            onClick={() =>
                              onUpdatePassportStickerTransform?.(activeStk.id, {
                                rotate: (activeStk.rotate || 0) - 15,
                              })
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)'}}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Rotate right"
                            onClick={() =>
                              onUpdatePassportStickerTransform?.(activeStk.id, {
                                rotate: (activeStk.rotate || 0) + 15,
                              })
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)'}}
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Remove"
                            onClick={() => {
                              onRemovePassportSticker?.(activeStk.id);
                              setSelectedPassportStickerId(null);
                            }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer text-rose-500"
                            style={{backgroundColor: 'rgba(244,63,94,0.12)'}}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {onAddPassportSticker && (
                    <UnifiedStickerDrawer
                      unlockedStickers={unlockedStickers}
                      customStickers={state.customStickers}
                      theme={theme}
                      isAr={isAr}
                      compact
                      titleAr="ستيكرات الجواز (الموحدة مع الجورنال وفيجن بورد)"
                      titleEn="Passport Stickers (Shared Library)"
                      onSelectEmoji={(emoji) => onAddPassportSticker(emoji)}
                      onSelectCustomSticker={(item) => onAddPassportSticker('✨', item.dataUrl)}
                      onAddCustomStickers={onAddCustomStickers}
                      onRemoveCustomSticker={onRemoveCustomSticker}
                    />
                  )}
                </motion.div>
              ) : (() => {
                const totalPages = Math.max(1, Math.ceil(state.passportStamps.length / STAMPS_PER_SPREAD));
                const safePage = Math.min(passportPage, totalPages - 1);
                const pageStamps = state.passportStamps.slice(
                  safePage * STAMPS_PER_SPREAD,
                  safePage * STAMPS_PER_SPREAD + STAMPS_PER_SPREAD
                );
                const leftPageStamps = pageStamps.slice(0, 2);
                const rightPageStamps = pageStamps.slice(2, 4);
                const stampRotations = [-7, 5, -4, 8];

                const renderVisaStamp = (stamp: PassportStamp, idx: number) => {
                  const destMatch = stamp.destId
                    ? WORLD_DESTINATIONS.find((d) => d.id === stamp.destId)
                    : WORLD_DESTINATIONS.find((d) => d.countryEn === stamp.countryEn);
                  const ink = stamp.stampColor || destMatch?.stampColor || '#1D4ED8';
                  const rot = stampRotations[(safePage * 4 + idx) % stampRotations.length];
                  return (
                    <motion.div
                      key={stamp.id}
                      initial={{scale: 1.18, opacity: 0.2}}
                      animate={{scale: 1, opacity: 1}}
                      transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}
                      className="flex items-center justify-center p-1"
                    >
                      <PassportStampSvg
                        destId={stamp.destId || destMatch?.id}
                        countryCode={stamp.code || destMatch?.code || '2027'}
                        countryName={stamp.countryEn}
                        date={stamp.date}
                        inkColor={ink}
                        rotation={rot}
                        size={108}
                      />
                    </motion.div>
                  );
                };

                return (
                  <motion.div
                    key={`passport-open-${safePage}`}
                    initial={{rotateY: passportFlipDir * 68, opacity: 0.15, scale: 0.96}}
                    animate={{rotateY: 0, opacity: 1, scale: 1}}
                    exit={{rotateY: passportFlipDir * -68, opacity: 0.15, scale: 0.96}}
                    transition={{duration: 0.42, ease: [0.22, 1, 0.36, 1]}}
                    style={{
                      transformStyle: 'preserve-3d',
                      transformPerspective: 1200,
                      transformOrigin: 'center center',
                    }}
                    className="space-y-3"
                  >
                    {/* Open Leather Outer Frame */}
                    <div
                      className="relative rounded-2xl p-2 shadow-xl"
                      style={{
                        background: activePassportCover.bg,
                        border: `1.5px solid ${activePassportCover.border}`,
                      }}
                    >
                      {/* Realistic Wooden-Handle Ink Stamper Animation */}
                      <AnimatePresence>
                        {stampAnim && (
                          <motion.div
                            key="ink-stamper-overlay"
                            initial={{opacity: 0}}
                            animate={{opacity: 1}}
                            exit={{opacity: 0}}
                            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-2xl"
                            style={{backgroundColor: 'rgba(15,23,42,0.16)'}}
                          >
                            {/* Ink seal expanding beneath the stamper */}
                            <motion.div
                              initial={{scale: 1.25, opacity: 0}}
                              animate={{scale: [1.25, 0.96, 1], opacity: [0, 0, 1, 1]}}
                              transition={{duration: 1.6, times: [0, 0.42, 0.52, 1]}}
                              className="absolute"
                            >
                              <PassportStampSvg
                                destId={stampAnim.destId}
                                countryCode={stampAnim.code}
                                countryName={stampAnim.countryEn}
                                date={stampAnim.date}
                                inkColor={stampAnim.inkColor}
                                rotation={-6}
                                size={126}
                              />
                            </motion.div>

                            {/* Wooden-Handle Rubber Stamp Descending & Pressing */}
                            <motion.div
                              initial={{y: -115, scale: 1.08, rotate: -6, opacity: 0}}
                              animate={{
                                y: [-115, 0, 4, 0, -90],
                                scale: [1.08, 1, 0.96, 1, 1.04],
                                rotate: [-6, -2, 0, -1, 4],
                                opacity: [0, 1, 1, 1, 0],
                              }}
                              transition={{duration: 1.65, times: [0, 0.36, 0.48, 0.58, 1], ease: [0.22, 1, 0.36, 1]}}
                              className="relative flex flex-col items-center drop-shadow-2xl"
                            >
                              {/* Wooden Knob */}
                              <div
                                className="w-10 h-9 rounded-full"
                                style={{
                                  background: 'radial-gradient(circle at 35% 30%, #C68B59, #7C4A22 72%, #4E2D12)',
                                  boxShadow: 'inset 0 -3px 6px rgba(0,0,0,0.35)',
                                }}
                              />
                              {/* Wooden Neck */}
                              <div
                                className="w-5 h-7 -mt-1.5"
                                style={{background: 'linear-gradient(90deg, #6E3F1C, #B67A48 50%, #5B3314)'}}
                              />
                              {/* Brass Collar */}
                              <div
                                className="w-14 h-2.5 rounded-sm"
                                style={{background: 'linear-gradient(90deg, #92400E, #FDE68A 48%, #78350F)'}}
                              />
                              {/* Stamp Base Block */}
                              <div
                                className="w-28 h-6 rounded-md border border-amber-950/40"
                                style={{background: 'linear-gradient(180deg, #A16236, #6B3D1B)'}}
                              />
                              {/* Rubber Ink Pad Lip */}
                              <div
                                className="w-26 h-2 rounded-b-sm"
                                style={{backgroundColor: stampAnim.inkColor, opacity: 0.9}}
                              />
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Clean Blank Cream Double-Page Passport Spread */}
                      <div
                        className="relative rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2"
                        style={{
                          background: 'linear-gradient(135deg, #FBF6EC 0%, #F5ECD7 50%, #FBF6EC 100%)',
                          color: '#1E293B',
                          minHeight: 270,
                          boxShadow: 'inset 0 2px 12px rgba(120, 88, 36, 0.14)',
                        }}
                      >
                        {/* Subtle center book spine shadow */}
                        <div
                          aria-hidden="true"
                          className="hidden sm:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-6 z-[2]"
                          style={{
                            background: 'linear-gradient(90deg, rgba(120,88,36,0) 0%, rgba(120,88,36,0.20) 50%, rgba(120,88,36,0) 100%)',
                          }}
                        />

                        {/* Left Blank Cream Page */}
                        <div className="relative p-4 min-h-[250px] flex flex-col justify-between border-b sm:border-b-0 border-amber-900/10">
                          <div className="flex-1 flex flex-wrap items-center justify-around gap-2">
                            {leftPageStamps.map((s, i) => renderVisaStamp(s, i))}
                          </div>
                          <div className="text-[10px] font-mono opacity-40 text-start">
                            {safePage * 2 + 1}
                          </div>
                        </div>

                        {/* Right Blank Cream Page */}
                        <div className="relative p-4 min-h-[250px] flex flex-col justify-between">
                          <div className="flex-1 flex flex-wrap items-center justify-around gap-2">
                            {rightPageStamps.map((s, i) => renderVisaStamp(s, i + 2))}
                          </div>
                          <div className="text-[10px] font-mono opacity-40 text-end">
                            {safePage * 2 + 2}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Always-Visible Travel Ink Stamper Dock right beside the open passport */}
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!visitedIds.has(destination.id)) {
                            onAddStamp({
                              countryAr: destination.countryAr,
                              countryEn: destination.countryEn,
                              cityAr: destination.cityAr,
                              cityEn: destination.cityEn,
                              flag: destination.flag,
                              date: todayISO,
                              minutes: durationMin,
                              mode: 'flight',
                              rewardEmoji: destination.rewardEmoji,
                              destId: destination.id,
                              miles: destination.miles,
                              code: destination.code,
                              stampColor: destination.stampColor,
                              stampShape: destination.stampShape,
                            });
                          }
                          triggerInkStampAnim({
                            destId: destination.id,
                            code: destination.code,
                            countryEn: destination.countryEn,
                            date: todayISO,
                            inkColor: destination.stampColor,
                          });
                        }}
                        className="flex items-center gap-3 min-w-0 text-start cursor-pointer group active:scale-[0.98] transition-transform"
                        title={isAr ? 'اضغط على الختامة للختم 🖋️' : 'Click stamper to stamp passport 🖋️'}
                      >
                        <motion.div
                          animate={
                            stampAnim
                              ? {y: [0, -18, 6, 0], rotate: [0, -12, 4, 0], scale: [1, 1.12, 0.94, 1]}
                              : {y: 0, rotate: 0, scale: 1}
                          }
                          whileHover={{y: -4, rotate: -4}}
                          whileTap={{y: 6, scale: 0.92}}
                          transition={{duration: 0.85, ease: [0.22, 1, 0.36, 1]}}
                          className="relative flex flex-col items-center shrink-0 select-none"
                        >
                          <div
                            className="w-6 h-5 rounded-full"
                            style={{
                              background: 'radial-gradient(circle at 35% 30%, #C68B59, #7C4A22 72%, #4E2D12)',
                              boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.3)',
                            }}
                          />
                          <div
                            className="w-3 h-3 -mt-1"
                            style={{background: 'linear-gradient(90deg, #6E3F1C, #B67A48 50%, #5B3314)'}}
                          />
                          <div
                            className="w-9 h-1.5 rounded-sm"
                            style={{background: 'linear-gradient(90deg, #92400E, #FDE68A 48%, #78350F)'}}
                          />
                          <div
                            className="w-11 h-2.5 rounded-sm border border-amber-950/30"
                            style={{background: 'linear-gradient(180deg, #A16236, #6B3D1B)'}}
                          />
                          <div
                            className="w-10 h-1 rounded-b-sm"
                            style={{backgroundColor: stampAnim?.inkColor || destination.stampColor || '#1D4ED8'}}
                          />
                        </motion.div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                            <span>{isAr ? 'ختامة السفر 🖋️' : 'Travel Ink Stamper 🖋️'}</span>
                            <span
                              className="text-[10px] font-bold underline decoration-dotted"
                              style={{color: destination.stampColor}}
                            >
                              {isAr ? `اضغط للختم: ${destination.countryEn}` : `Tap to stamp: ${destination.countryEn}`}
                            </span>
                          </div>
                          <p className="text-[11px] leading-snug" style={{color: 'var(--theme-muted)'}}>
                            {isAr
                              ? 'اضغط على الختامة أو خلّص رحلة مذاكرة عشان تختم اسم الدولة بالإنجليزي ومعلمها.'
                              : 'Press the stamper or finish a Flight Map session to stamp the English country name & landmark.'}
                          </p>
                        </div>
                      </button>
                      {onClearPassportStamps && visitedIds.size >= WORLD_DESTINATIONS.length && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearPassportStamps();
                            setPassportPage(0);
                          }}
                          className="min-h-[34px] px-3 rounded-xl text-[11px] font-bold theme-btn-primary shrink-0 cursor-pointer"
                        >
                          {isAr ? 'تجديد الجواز / إعادة من الأول 🔄' : 'Renew Passport / Start Fresh 🔄'}
                        </button>
                      )}
                    </div>

                    {/* Pagination & Close Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage === 0}
                          onClick={() => {
                            setPassportFlipDir(-1);
                            setPassportPage((p) => Math.max(0, p - 1));
                          }}
                          className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                          style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                        >
                          {isAr ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
                          <span>{isAr ? 'السابقة' : 'Prev'}</span>
                        </button>
                        <span className="text-[11px] font-bold tabular-nums px-1.5" style={{color: 'var(--theme-muted)'}}>
                          {safePage + 1} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages - 1}
                          onClick={() => {
                            setPassportFlipDir(1);
                            setPassportPage((p) => Math.min(totalPages - 1, p + 1));
                          }}
                          className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                          style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                        >
                          <span>{isAr ? 'التالية' : 'Next'}</span>
                          {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPassportOpen(false)}
                        className="min-h-[34px] px-3.5 rounded-xl text-[11px] font-bold cursor-pointer transition-transform active:scale-95"
                        style={{
                          background: activePassportCover.bg,
                          color: '#FDE68A',
                          border: `1px solid ${activePassportCover.border}`,
                        }}
                      >
                        {isAr ? 'أغلق الجواز 📕' : 'Close Passport 📕'}
                      </button>
                    </div>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </div>
  );
};
