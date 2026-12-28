import React, {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {apiFetch} from '../utils/apiKeys';
import {
  Bell,
  CalendarHeart,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FolderKanban,
  Footprints,
  Loader2,
  Mic,
  Pencil,
  Pin,
  Plus,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {downloadEventAsIcs} from '../utils/calendarIcs';
import {HABIT_COLOR_PRESETS, getContrastingTextColor, hexToRgbTuple} from '../utils/colorUtils';
import {estimateCustomHabitMinutes} from '../utils/habitDuration';
import {getReadableAccent} from '../themes';
import {getUserProfessions, isStudentUser} from '../utils/dreamEmojis';
import type {
  AgendaEvent,
  AppState,
  CustomHabit,
  DailyHabits,
  ExcuseCategory,
  GoalPlanHabit,
  HabitImpactForecast,
  HabitPace,
  HabitProgressStyle,
  MoodKey,
  MovementConfig,
  QuranUnit,
  ReminderVibe,
  StarterHabitKey,
  SupplementItem,
  ThemeWorld,
  UserGoal,
  VacationPeriod,
  WaterProfileConfig,
} from '../types';
import {
  CYCLE_SYMPTOMS,
  HABIT_EMOJI_CATEGORIES,
  PILL_COLORS,
  PILL_EMOJIS,
  getCopy,
} from '../i18n';
import {addDaysISO, getCycleInfo, isEventCompletedOnDate, isEventScheduledOnDate} from '../store/useAppStore';
import {triggerLocalNotification} from '../hooks/usePWA';

interface TodayViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  habits: DailyHabits;
  onUpdateHabits: (dateISO: string, patch: Partial<DailyHabits>) => void;
  onIncrementCustom: (dateISO: string, id: string, max: number, delta?: number) => void;
  onAddCustomHabit: (habit: Omit<CustomHabit, 'id'>) => void;
  onUpdateCustomHabit: (id: string, patch: Partial<Omit<CustomHabit, 'id'>>) => void;
  onDeleteCustomHabit: (id: string) => void;
  onAddSupplement: (item: Omit<SupplementItem, 'id'>) => void;
  onDeleteSupplement: (id: string) => void;
  onAddGoal: (goal: Omit<UserGoal, 'id' | 'createdAt'>) => void;
  onDeleteGoal: (id: string) => void;
  onAdoptGoalHabit: (goalId: string, habitIdx: number, habit: GoalPlanHabit, groupName?: string) => void;
  onAddAllGoalHabits: (goalId: string) => void;
  onTogglePinHabit: (habitKey: string) => boolean;
  onSetMood: (dateISO: string, mood: MoodKey) => void;
  onSaveJournalEntry: (entry: {text: string; mood: MoodKey; moodEmoji: string}) => void;
  onActivateFreeze: (dateISO: string, reason: string, category?: ExcuseCategory) => boolean;
  onFreezeSingleHabit: (
    dateISO: string,
    habitKey: string,
    habitLabel: string,
    habitEmoji: string,
    reason: string,
    category?: ExcuseCategory
  ) => boolean;
  onDeleteExcuse?: (id: string) => void;
  onSetStarterPrefs?: (patch: {
    quranUnit?: QuranUnit;
    quranTarget?: number;
    waterTargetCups?: number;
    waterProfile?: WaterProfileConfig;
    movementConfig?: MovementConfig;
    toggleStarterHabit?: StarterHabitKey;
  }) => void;
  onToggleLowEnergyDay: (dateISO: string) => void;
  onAddVacation: (period: Omit<VacationPeriod, 'id'>) => void;
  onDeleteVacation: (id: string) => void;
  onAddEvent: (ev: Omit<AgendaEvent, 'id' | 'completed'>) => void;
  onToggleEvent: (id: string, dateISO?: string) => void;
  onUpdateEventTitle: (id: string, title: string) => void;
  onDeleteEvent: (id: string) => void;
  onUpdateCycle: (patch: Partial<AppState['cycle']>) => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
  onSetHabitImpactForecast?: (habitKey: string, forecast: HabitImpactForecast) => void;
  onOpenTryNew?: () => void;
  unlockedStickers?: string[];
  onSetCalendarSticker?: (dateISO: string, emoji?: string) => void;
  onToggleExamCrunchMode?: () => void;
  controlledSubTab?: string;
  onSelectSubTab?: (id: string) => void;
  onSetHabitGroupThreshold?: (groupName: string, threshold: number) => void;
  onDismissGroupingHint?: () => void;
  onSetStarterHabitGroup?: (key: string, groupName: string) => void;
  onSetStarterHabitLowTarget?: (key: string, target: number | undefined) => void;
}

const QURAN_UNIT_LABELS: Record<QuranUnit, {ar: string; en: string}> = {
  page: {ar: 'صفحة', en: 'page(s)'},
  rub: {ar: 'ربع', en: "rub'"},
  hizb: {ar: 'حزب', en: 'hizb'},
  juz: {ar: 'جزء', en: "juz'"},
};

const QURAN_PAGES_PER_UNIT: Record<QuranUnit, number> = {
  page: 1,
  rub: 5,
  hizb: 10,
  juz: 20,
};

const MOVEMENT_PRESETS = [
  {ar: 'مشي', en: 'Walking', emoji: '🚶'},
  {ar: 'جري', en: 'Running', emoji: '🏃'},
  {ar: 'رقص', en: 'Dancing', emoji: '💃'},
  {ar: 'جيم', en: 'Gym', emoji: '🏋️'},
  {ar: 'سباحة', en: 'Swimming', emoji: '🏊'},
];

const MOVEMENT_UNIT_LABELS: Record<MovementConfig['unit'], {ar: string; en: string}> = {
  steps: {ar: 'خطوة', en: 'steps'},
  min: {ar: 'دقيقة', en: 'min'},
  session: {ar: 'جلسة', en: 'session'},
};

const EXCUSE_CATEGORIES: Array<{id: ExcuseCategory; emoji: string; ar: string; en: string}> = [
  {id: 'study', emoji: '📚', ar: 'ضغط الدراسة', en: 'Study Load'},
  {id: 'health', emoji: '🤒', ar: 'تعب أو صحة', en: 'Health'},
  {id: 'work', emoji: '💼', ar: 'شغل ومهام', en: 'Work'},
  {id: 'sleep', emoji: '😴', ar: 'قلة نوم', en: 'Low Sleep'},
  {id: 'travel', emoji: '✈️', ar: 'سفر / مشوار', en: 'Travel'},
  {id: 'mood', emoji: '🫶', ar: 'مزاج أو طاقة', en: 'Mood'},
  {id: 'other', emoji: '📝', ar: 'سبب تاني', en: 'Other'},
];

const CATEGORY_LABEL = {
  workout: {ar: 'تمرين', en: 'Workout', icon: '🏋️', color: '#00A878'},
  study: {ar: 'مذاكرة', en: 'Study', icon: '📚', color: '#7B2CBF'},
  appointment: {ar: 'موعد', en: 'Appointment', icon: '📅', color: '#0077FF'},
  exam: {ar: 'امتحان', en: 'Exam', icon: '📝', color: '#E63946'},
  personal: {ar: 'شخصي', en: 'Personal', icon: '✨', color: '#FB8500'},
};

const WEEKDAY_CHIPS = [
  {jsDay: 6, ar: 'السبت', shortAr: 'س', en: 'Sat'},
  {jsDay: 0, ar: 'الأحد', shortAr: 'ح', en: 'Sun'},
  {jsDay: 1, ar: 'الإثنين', shortAr: 'ن', en: 'Mon'},
  {jsDay: 2, ar: 'الثلاثاء', shortAr: 'ث', en: 'Tue'},
  {jsDay: 3, ar: 'الأربعاء', shortAr: 'ر', en: 'Wed'},
  {jsDay: 4, ar: 'الخميس', shortAr: 'خ', en: 'Thu'},
  {jsDay: 5, ar: 'الجمعة', shortAr: 'ج', en: 'Fri'},
];

const REMINDER_VIBES: Array<{id: ReminderVibe; emoji: string; labelAr: string; labelEn: string}> = [
  {id: 'motivational', emoji: '💪', labelAr: 'حماسي', labelEn: 'Motivational'},
  {id: 'playful', emoji: '😂', labelAr: 'مرح', labelEn: 'Playful'},
  {id: 'gentle', emoji: '✨', labelAr: 'هادئ', labelEn: 'Gentle'},
];

function buildReminderPresetMessage(
  vibe: ReminderVibe,
  habitTitle: string,
  isAr: boolean,
  isF: boolean
): string {
  const cleanTitle = habitTitle.trim() || (isAr ? 'عادتك' : 'your habit');
  if (isAr) {
    if (vibe === 'playful') {
      return isF
        ? `إنتِ هتسيبي ${cleanTitle} ولا إيه؟ قومي يلا 😂`
        : `إنت هتسيب ${cleanTitle} ولا إيه؟ قوم يلا 😂`;
    }
    if (vibe === 'gentle') {
      return isF
        ? `لحظة لطيفة لنفسكِ: وقت ${cleanTitle} ✨`
        : `لحظة لطيفة لنفسك: وقت ${cleanTitle} ✨`;
    }
    return isF
      ? `يلا يا بطلة! وقت ${cleanTitle} 💪`
      : `يلا يا بطل! وقت ${cleanTitle} 💪`;
  }
  if (vibe === 'playful') return `Hey! Don't ghost "${cleanTitle}" today 😂`;
  if (vibe === 'gentle') return `A gentle moment for yourself: time for "${cleanTitle}" ✨`;
  return `Let's go champ! Time for "${cleanTitle}" 💪`;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  theme,
  todayISO,
  habits,
  onUpdateHabits,
  onIncrementCustom,
  onAddCustomHabit,
  onUpdateCustomHabit,
  onDeleteCustomHabit,
  onAddSupplement,
  onDeleteSupplement,
  onAddGoal,
  onDeleteGoal,
  onAdoptGoalHabit,
  onAddAllGoalHabits,
  onTogglePinHabit,
  onSetMood,
  onSaveJournalEntry,
  onActivateFreeze,
  onFreezeSingleHabit,
  onDeleteExcuse,
  onSetStarterPrefs,
  onToggleLowEnergyDay,
  onAddVacation,
  onDeleteVacation,
  onAddEvent,
  onToggleEvent,
  onUpdateEventTitle,
  onDeleteEvent,
  onUpdateCycle,
  onTranscribeAudio,
  onOpenTryNew,
  unlockedStickers,
  onSetCalendarSticker,
  onToggleExamCrunchMode,
  onSetHabitImpactForecast,
  controlledSubTab,
  onSelectSubTab,
  onSetHabitGroupThreshold,
  onDismissGroupingHint,
  onSetStarterHabitGroup,
  onSetStarterHabitLowTarget,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const labelAccent = getReadableAccent(theme);
  const isStudent = isStudentUser(getUserProfessions(state));
  const isCrunchActive = Boolean(state.examCrunchMode) && isStudent;
  const cycleInfo = getCycleInfo(state, todayISO);
  const [showTodayStickerPicker, setShowTodayStickerPicker] = useState(false);
  const [editingSuggestedHabit, setEditingSuggestedHabit] = useState<{
    goalId: string;
    idx: number;
    draft: GoalPlanHabit;
  } | null>(null);
  const [localHabitsSubTab, setLocalHabitsSubTab] = useState<string>('all');
  const activeHabitsSubTab = controlledSubTab ?? localHabitsSubTab;
  const setActiveHabitsSubTab = (id: string) => {
    setLocalHabitsSubTab(id);
    onSelectSubTab?.(id);
  };
  const [impactBusyKey, setImpactBusyKey] = useState<string | null>(null);
  const [habitImpact1w, setHabitImpact1w] = useState('');
  const [habitImpact2w, setHabitImpact2w] = useState('');
  const [habitImpact1m, setHabitImpact1m] = useState('');
  const [habitImpact1y, setHabitImpact1y] = useState('');
  const [modalImpactBusy, setModalImpactBusy] = useState(false);
  const [dismissedAutoDate, setDismissedAutoDate] = useState<string | null>(null);
  const isAutoSuggested = cycleInfo.isRestSuggested && dismissedAutoDate !== todayISO;
  const isScheduledRest = cycleInfo.isScheduledRest;
  const isLowEnergy = cycleInfo.isLowEnergyManual || isAutoSuggested || isScheduledRest;

  const quranUnit: QuranUnit = state.quranUnit ?? 'page';
  const quranUnitLabel = isAr ? QURAN_UNIT_LABELS[quranUnit].ar : QURAN_UNIT_LABELS[quranUnit].en;
  const baseWaterTarget = Math.max(1, state.waterTargetCups ?? 8);
  const baseQuranTarget = Math.max(1, state.quranTarget ?? 4);
  const moveConfig: MovementConfig = state.movementConfig ?? {
    typeLabel: isAr ? 'مشي' : 'Walking',
    targetAmount: 8000,
    unit: 'steps',
  };
  const moveUnitLabel = isAr ? MOVEMENT_UNIT_LABELS[moveConfig.unit].ar : MOVEMENT_UNIT_LABELS[moveConfig.unit].en;
  const moveTitle = moveConfig.typeLabel?.trim() || c.movement;
  const moveStepDelta = moveConfig.unit === 'steps' ? 1000 : moveConfig.unit === 'min' ? 10 : 1;

  const customWaterLow = state.starterHabitLowTargets?.water;
  const customQuranLow = state.starterHabitLowTargets?.quran;
  const waterTarget = isLowEnergy
    ? Math.max(1, customWaterLow ?? Math.min(2, Math.ceil(baseWaterTarget / 4)))
    : baseWaterTarget;
  const quranTarget = isLowEnergy ? Math.max(1, customQuranLow ?? 1) : baseQuranTarget;
  const quranPagesFactor = QURAN_PAGES_PER_UNIT[quranUnit] ?? 1;
  const stepsTarget = isLowEnergy
    ? Math.max(1, moveConfig.unit === 'steps' ? 500 : Math.ceil(moveConfig.targetAmount / 3))
    : Math.max(1, moveConfig.targetAmount);

  // Starter Habits Customization Modal (Quran, Water Calc, Movement)
  const [showStarterModal, setShowStarterModal] = useState(false);
  const [calcAge, setCalcAge] = useState<string>(state.waterProfile?.age ? String(state.waterProfile.age) : '');
  const [calcWeight, setCalcWeight] = useState<string>(state.waterProfile?.weightKg ? String(state.waterProfile.weightKg) : '');
  const [calcHeight, setCalcHeight] = useState<string>(state.waterProfile?.heightCm ? String(state.waterProfile.heightCm) : '');
  const [draftWaterCups, setDraftWaterCups] = useState<number>(baseWaterTarget);
  const [draftWaterLow, setDraftWaterLow] = useState<string>(customWaterLow ? String(customWaterLow) : '');
  const [draftWaterGroup, setDraftWaterGroup] = useState<string>(state.starterHabitGroups?.water || '');
  const [draftQuranUnit, setDraftQuranUnit] = useState<QuranUnit>(quranUnit);
  const [draftQuranTarget, setDraftQuranTarget] = useState<number>(baseQuranTarget);
  const [draftQuranLow, setDraftQuranLow] = useState<string>(customQuranLow ? String(customQuranLow) : '');
  const [draftQuranGroup, setDraftQuranGroup] = useState<string>(state.starterHabitGroups?.quran || '');
  const [draftMoveType, setDraftMoveType] = useState<string>(moveConfig.typeLabel);
  const [draftMoveTarget, setDraftMoveTarget] = useState<number>(moveConfig.targetAmount);
  const [draftMoveUnit, setDraftMoveUnit] = useState<MovementConfig['unit']>(moveConfig.unit);
  const [excuseFilter, setExcuseFilter] = useState<ExcuseCategory | 'all'>('all');

  const openStarterCustomizer = () => {
    setCalcAge(state.waterProfile?.age ? String(state.waterProfile.age) : '');
    setCalcWeight(state.waterProfile?.weightKg ? String(state.waterProfile.weightKg) : '');
    setCalcHeight(state.waterProfile?.heightCm ? String(state.waterProfile.heightCm) : '');
    setDraftWaterCups(Math.max(1, state.waterTargetCups ?? 8));
    setDraftWaterLow(state.starterHabitLowTargets?.water ? String(state.starterHabitLowTargets.water) : '');
    setDraftWaterGroup(state.starterHabitGroups?.water || '');
    setDraftQuranUnit(state.quranUnit ?? 'page');
    setDraftQuranTarget(Math.max(1, state.quranTarget ?? 4));
    setDraftQuranLow(state.starterHabitLowTargets?.quran ? String(state.starterHabitLowTargets.quran) : '');
    setDraftQuranGroup(state.starterHabitGroups?.quran || '');
    setDraftMoveType(state.movementConfig?.typeLabel || (isAr ? 'مشي' : 'Walking'));
    setDraftMoveTarget(Math.max(1, state.movementConfig?.targetAmount ?? 8000));
    setDraftMoveUnit(state.movementConfig?.unit ?? 'steps');
    setShowStarterModal(true);
  };

  const computedWaterMl = (() => {
    const w = Number(calcWeight);
    const a = Number(calcAge) || 25;
    const h = Number(calcHeight) || 170;
    if (!Number.isFinite(w) || w < 25 || w > 250) return null;
    const ageFactor = a < 30 ? 1.05 : a <= 55 ? 1.0 : 0.92;
    const heightAdj = h > 175 ? 150 : h < 155 ? -100 : 0;
    const ml = Math.max(1200, Math.round(w * 35 * ageFactor + heightAdj));
    const cups = Math.max(4, Math.min(20, Math.round(ml / 250)));
    return {ml, cups};
  })();

  // Scheduled Rest / Vacation Modal
  const [showVacationModal, setShowVacationModal] = useState(false);
  const [vacLabel, setVacLabel] = useState(isAr ? 'إجازة / سفر' : 'Vacation / Rest');
  const [vacStart, setVacStart] = useState(todayISO);
  const [vacEnd, setVacEnd] = useState(todayISO);

  const handleToggleUnifiedLowEnergy = () => {
    if (isLowEnergy) {
      if (cycleInfo.isLowEnergyManual) {
        onToggleLowEnergyDay(todayISO);
      }
      if (state.cycle.manualRestMode) {
        onUpdateCycle({manualRestMode: false});
      }
      if (cycleInfo.isRestSuggested) {
        setDismissedAutoDate(todayISO);
      }
    } else {
      setDismissedAutoDate(null);
      if (!state.lowEnergyDates.includes(todayISO)) {
        onToggleLowEnergyDay(todayISO);
      }
    }
  };

  // Streak Freeze modal (supports both single-habit freeze and full-day freeze)
  const [showFreezeModal, setShowFreezeModal] = useState(false);
  const [freezeTarget, setFreezeTarget] = useState<{
    key: string;
    label: string;
    emoji: string;
  } | null>(null);
  const [freezeReason, setFreezeReason] = useState('');
  const [freezeCategory, setFreezeCategory] = useState<ExcuseCategory>('other');
  const [isRecordingFreeze, setIsRecordingFreeze] = useState(false);
  const [isTranscribingFreeze, setIsTranscribingFreeze] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const frozenHabitsToday = state.frozenHabitsByDate?.[todayISO] || [];
  const isHabitFrozenToday = (key: string) =>
    state.frozenDates.includes(todayISO) || frozenHabitsToday.includes(key);

  const openSingleHabitFreeze = (key: string, label: string, emoji: string) => {
    setFreezeTarget({key, label, emoji});
    setFreezeReason('');
    setFreezeCategory('other');
    setShowFreezeModal(true);
  };

  const computeSingleHabitStreak = (key: string, customTarget?: number): number => {
    let count = 0;
    const checkDoneOn = (iso: string): boolean => {
      if (state.frozenDates.includes(iso)) return true;
      if ((state.frozenHabitsByDate?.[iso] || []).includes(key)) return true;
      if ((state.vacationPeriods || []).some((vp) => iso >= vp.startDate && iso <= vp.endDate)) return true;
      const dh = state.dailyHabits[iso];
      if (!dh) return false;
      if (key === 'water') return dh.water >= 1;
      if (key === 'quran') return dh.quranPages >= 1;
      if (key === 'steps') return dh.steps >= 500;
      if (key === 'supplements') return state.supplementsList.length > 0 && (dh.supplements?.length ?? 0) >= state.supplementsList.length;
      return (dh.custom?.[key] ?? 0) >= Math.max(1, customTarget ?? 1);
    };
    const startOffset = checkDoneOn(todayISO) ? 0 : 1;
    for (let i = startOffset; i < 365; i += 1) {
      const iso = addDaysISO(todayISO, -i);
      if (checkDoneOn(iso)) count += 1;
      else break;
    }
    return count;
  };

  // Custom Habit Create / Edit modal
  const [showHabitModal, setShowHabitModal] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitName, setHabitName] = useState('');
  const [habitEmoji, setHabitEmoji] = useState('🏃');
  const [emojiCatId, setEmojiCatId] = useState(HABIT_EMOJI_CATEGORIES[0].id);
  const [habitTarget, setHabitTarget] = useState(1);
  const [habitLowTarget, setHabitLowTarget] = useState(1);
  const [habitUnit, setHabitUnit] = useState(isAr ? 'مرة' : 'time');
  const [habitEstMinutes, setHabitEstMinutes] = useState<string>('');
  const [habitStyle, setHabitStyle] = useState<HabitProgressStyle>('ring');
  const [habitColor, setHabitColor] = useState<string>('');
  const [habitGroup, setHabitGroup] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [pinNotice, setPinNotice] = useState('');
  const [useTinyRecipe, setUseTinyRecipe] = useState(false);
  const [recipeAnchor, setRecipeAnchor] = useState('');
  const [recipeMicro, setRecipeMicro] = useState('');
  const [recipeCelebration, setRecipeCelebration] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('20:00');
  const [reminderVibe, setReminderVibe] = useState<ReminderVibe>('motivational');
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderMessageAlt, setReminderMessageAlt] = useState('');
  const [reminderTestMsg, setReminderTestMsg] = useState('');

  // Dynamic Supplement Manager modal
  const [showSuppModal, setShowSuppModal] = useState(false);
  const [suppName, setSuppName] = useState('');
  const [suppDose, setSuppDose] = useState('');
  const [suppColor, setSuppColor] = useState(PILL_COLORS[0]);
  const [suppEmoji, setSuppEmoji] = useState(PILL_EMOJIS[0]);

  // AI Goal-to-Habits Generator state
  const [goalInput, setGoalInput] = useState('');
  const [goalPace, setGoalPace] = useState<HabitPace>('medium');
  const [goalBusy, setGoalBusy] = useState(false);
  const [goalError, setGoalError] = useState('');

  // Agenda Event modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvTime, setNewEvTime] = useState('16:00');
  const [newEvCat, setNewEvCat] = useState<AgendaEvent['category']>('workout');
  const [newEvRecurring, setNewEvRecurring] = useState(false);
  const [newEvDays, setNewEvDays] = useState<number[]>([]);

  const todayEvents = state.agendaEvents
    .filter((e) => isEventScheduledOnDate(e, todayISO))
    .sort((a, b) => a.time.localeCompare(b.time));
  const todayJournal = state.journalEntries.filter((j) => j.date === todayISO);
  const isFrozenToday = state.frozenDates.includes(todayISO);
  const currentMood = state.moodByDate[todayISO] ?? 'joyful';

  const burst = () => {
    confetti({
      particleCount: 40,
      spread: 62,
      origin: {y: 0.72},
      colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
    });
  };

  const getRecoveryBonus = (habitKey: string): number => {
    const plan = (state.habitRecoveryPlans || []).find(
      (p) => p.habitKey === habitKey && p.startDate <= todayISO && todayISO <= p.endDate
    );
    return plan ? plan.dailyBonus : 0;
  };

  const getCreditBalance = (habitKey: string): number => {
    return Math.max(0, state.habitCreditBank?.[habitKey] || 0);
  };

  /** Smart 3-Tap Increment Rule for large habits (target > 10): 1/3 -> 2/3 -> 100% rounded */
  const getSmartThreeTapDelta = (current: number, target: number): number => {
    if (target <= 10) return 1;
    const t1 = Math.max(1, Math.round(target / 3));
    const t2 = Math.max(t1 + 1, Math.round((target * 2) / 3));
    if (current < t1) return t1 - current;
    if (current < t2) return t2 - current;
    if (current < target) return target - current;
    return 1;
  };

  const handleWaterTap = (forceOne = false) => {
    const step = forceOne ? 1 : getSmartThreeTapDelta(habits.water, waterTarget);
    const next = habits.water + step;
    onUpdateHabits(todayISO, {water: next});
    if ((habits.water < waterTarget && next >= waterTarget) || (habits.water < baseWaterTarget && next >= baseWaterTarget)) {
      burst();
    }
  };

  const handleQuranTap = (forceOne = false) => {
    const step = forceOne ? 1 : getSmartThreeTapDelta(habits.quranPages, quranTarget);
    const next = habits.quranPages + step;
    onUpdateHabits(todayISO, {quranPages: next});
    if ((habits.quranPages < quranTarget && next >= quranTarget) || (habits.quranPages < baseQuranTarget && next >= baseQuranTarget)) {
      burst();
    }
  };

  const toggleSupplement = (id: string) => {
    const exists = habits.supplements.includes(id);
    const next = exists ? habits.supplements.filter((s) => s !== id) : [...habits.supplements, id];
    onUpdateHabits(todayISO, {supplements: next});
    if (!exists && state.supplementsList.length > 0 && state.supplementsList.every((s) => next.includes(s.id))) {
      burst();
    }
  };

  const handleStepsAdd = (delta: number) => {
    const next = Math.max(0, Math.min(20000, habits.steps + delta));
    onUpdateHabits(todayISO, {steps: next});
    if (habits.steps < stepsTarget && next >= stepsTarget) burst();
  };

  const openCreateHabit = () => {
    setEditingHabitId(null);
    setHabitName('');
    setHabitEmoji('🏃');
    setHabitTarget(1);
    setHabitLowTarget(1);
    setHabitUnit(isAr ? 'مرة' : 'time');
    setHabitEstMinutes('');
    setHabitStyle('ring');
    setHabitColor('');
    setHabitGroup('');
    setUseTinyRecipe(false);
    setRecipeAnchor('');
    setRecipeMicro('');
    setRecipeCelebration('');
    setReminderEnabled(false);
    setReminderTime('20:00');
    setReminderVibe('motivational');
    setReminderMessage('');
    setReminderMessageAlt('');
    setReminderTestMsg('');
    setHabitImpact1w('');
    setHabitImpact2w('');
    setHabitImpact1m('');
    setHabitImpact1y('');
    setShowHabitModal(true);
  };

  const openEditHabit = (h: CustomHabit) => {
    setEditingHabitId(h.id);
    setHabitName(isAr ? h.nameAr : h.nameEn);
    setHabitEmoji(h.emoji);
    setHabitTarget(h.target);
    setHabitLowTarget(h.lowEnergyTarget ?? Math.max(1, Math.ceil(h.target / 2)));
    setHabitUnit(isAr ? h.unitAr : h.unitEn);
    setHabitEstMinutes(h.estimatedMinutes ? String(h.estimatedMinutes) : '');
    setHabitStyle(h.progressStyle || 'ring');
    setHabitColor(h.color || '');
    setHabitGroup(h.groupName || '');
    setUseTinyRecipe(Boolean(h.recipe));
    setRecipeAnchor(h.recipe?.anchor || '');
    setRecipeMicro(h.recipe?.microStep || '');
    setRecipeCelebration(h.recipe?.celebration || '');
    setReminderEnabled(Boolean(h.reminderEnabled));
    setReminderTime(h.reminderTime || '20:00');
    setReminderVibe(h.reminderVibe || 'motivational');
    setReminderMessage(h.reminderMessage || '');
    setReminderMessageAlt(h.reminderMessageAlt || '');
    setReminderTestMsg('');
    const fc = h.impactForecast || state.habitImpactForecasts?.[h.id];
    setHabitImpact1w(fc?.week1 || '');
    setHabitImpact2w(fc?.week2 || '');
    setHabitImpact1m(fc?.month1 || '');
    setHabitImpact1y(fc?.year1 || '');
    setShowHabitModal(true);
  };

  const handleSelectReminderVibe = (vibe: ReminderVibe) => {
    setReminderVibe(vibe);
    const title = habitName.trim() || recipeMicro.trim();
    setReminderMessage(buildReminderPresetMessage(vibe, title, isAr, isF));
  };

  const handleTestHabitReminder = async () => {
    const title = habitName.trim() || recipeMicro.trim() || (isAr ? 'عادتي الجديدة' : 'My Habit');
    const candidates = [reminderMessage.trim(), reminderMessageAlt.trim()].filter(Boolean);
    const body =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : buildReminderPresetMessage(reminderVibe, title, isAr, isF);
    const ok = await triggerLocalNotification(`${habitEmoji} ${title}`, body);
    setReminderTestMsg(
      ok
        ? isAr
          ? 'تم إرسال إشعار تجريبي!'
          : 'Test notification sent!'
        : isAr
          ? 'اسمح بالإشعارات من المتصفح أولاً.'
          : 'Allow browser notifications first.'
    );
    window.setTimeout(() => setReminderTestMsg(''), 3500);
  };

  const submitCustomHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = habitName.trim() || recipeMicro.trim();
    if (!resolvedName) return;
    const recipe =
      useTinyRecipe && (recipeAnchor.trim() || recipeMicro.trim() || recipeCelebration.trim())
        ? {
            anchor: recipeAnchor.trim(),
            microStep: recipeMicro.trim() || resolvedName,
            celebration: recipeCelebration.trim() || (isAr ? 'ابتسامة ونفس عميق' : 'a proud smile'),
          }
        : undefined;
    const payload = {
      nameAr: resolvedName,
      nameEn: resolvedName,
      emoji: habitEmoji,
      target: Math.max(1, habitTarget),
      lowEnergyTarget: Math.max(1, Math.min(Math.max(1, habitTarget), habitLowTarget || 1)),
      unitAr: habitUnit.trim() || 'مرة',
      unitEn: habitUnit.trim() || 'time',
      estimatedMinutes:
        habitEstMinutes.trim() && Number(habitEstMinutes) > 0
          ? Math.max(1, Math.min(240, Math.round(Number(habitEstMinutes))))
          : undefined,
      progressStyle: habitStyle,
      color: habitColor || undefined,
      groupName: habitGroup.trim() || undefined,
      frequency: 'daily' as const,
      recipe,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
      reminderVibe: reminderEnabled ? reminderVibe : undefined,
      reminderMessage:
        reminderEnabled
          ? reminderMessage.trim() ||
            buildReminderPresetMessage(reminderVibe, resolvedName, isAr, isF)
          : undefined,
      reminderMessageAlt:
        reminderEnabled && reminderMessageAlt.trim() ? reminderMessageAlt.trim() : undefined,
      impactForecast:
        habitImpact1w.trim() || habitImpact2w.trim() || habitImpact1m.trim() || habitImpact1y.trim()
          ? {
              week1: habitImpact1w.trim(),
              week2: habitImpact2w.trim(),
              month1: habitImpact1m.trim(),
              year1: habitImpact1y.trim(),
            }
          : undefined,
    };
    if (editingHabitId) {
      onUpdateCustomHabit(editingHabitId, payload);
      if (payload.impactForecast && onSetHabitImpactForecast) {
        onSetHabitImpactForecast(editingHabitId, payload.impactForecast);
      }
    } else {
      onAddCustomHabit(payload);
    }
    setShowHabitModal(false);
  };

  const requestHabitImpactAi = async (
    habitNameStr: string,
    targetNum: number,
    unitStr: string
  ): Promise<HabitImpactForecast | null> => {
    try {
      const res = await apiFetch('/api/habits/predict-impact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          habitName: habitNameStr,
          target: targetNum,
          unit: unitStr,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.week1) {
        return {
          week1: String(data.week1 || ''),
          week2: String(data.week2 || ''),
          month1: String(data.month1 || ''),
          year1: String(data.year1 || ''),
        };
      }
    } catch {
      // Fallback below
    }
    const w = Math.max(1, targetNum) * 7;
    const m = Math.max(1, targetNum) * 30;
    const y = Math.max(1, targetNum) * 365;
    return isAr
      ? {
          week1: `${w.toLocaleString()} ${unitStr} — بداية قوية وبناء الزخم ✨`,
          week2: `${(w * 2).toLocaleString()} ${unitStr} — العادة بدأت تثبت وتبقى أسهل`,
          month1: `${m.toLocaleString()} ${unitStr} — فرق ملموس في يومك وثقتك بنفسك`,
          year1: `${y.toLocaleString()} ${unitStr} — تحوّل حقيقي في أسلوب حياتك 🌟`,
        }
      : {
          week1: `${w.toLocaleString()} ${unitStr} — strong start & momentum ✨`,
          week2: `${(w * 2).toLocaleString()} ${unitStr} — rhythm starts clicking naturally`,
          month1: `${m.toLocaleString()} ${unitStr} — noticeable shift in energy & confidence`,
          year1: `${y.toLocaleString()} ${unitStr} — transformative compound result 🌟`,
        };
  };

  const submitSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suppName.trim()) return;
    onAddSupplement({
      labelAr: suppName.trim(),
      labelEn: suppName.trim(),
      dose: suppDose.trim() || (isAr ? '1 جرعة' : '1 dose'),
      color: suppColor,
      emoji: suppEmoji,
    });
    setSuppName('');
    setSuppDose('');
    setShowSuppModal(false);
  };

  const handleGenerateGoalHabits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim() || goalBusy) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setGoalError(
        isAr
          ? 'أنت حالياً أوفلاين 📴 — ميزة توليد العادات بالذكاء الاصطناعي محتاجة نت، لكن كل عاداتك وتدوينك شغالين عادي بدون نت!'
          : 'You are currently offline 📴 — AI habit generation needs internet, while all your tracking & journaling keep working offline!'
      );
      return;
    }
    setGoalBusy(true);
    setGoalError('');
    try {
      const res = await apiFetch('/api/goals/generate-habits', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          goal: goalInput.trim(),
          pace: goalPace,
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate habits.');
      onAddGoal({
        title: goalInput.trim(),
        encouragement: data.encouragement || '',
        suggestedHabits: Array.isArray(data.habits) ? data.habits : [],
      });
      setGoalInput('');
      burst();
    } catch (err) {
      setGoalError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setGoalBusy(false);
    }
  };

  const toggleFreezeMic = async () => {
    if (isRecordingFreeze) {
      mediaRecorderRef.current?.stop();
      setIsRecordingFreeze(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, {type: rec.mimeType || 'audio/webm'});
        setIsTranscribingFreeze(true);
        try {
          const text = await onTranscribeAudio(blob);
          if (text) setFreezeReason((prev) => (prev ? `${prev} ${text}` : text));
        } finally {
          setIsTranscribingFreeze(false);
        }
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsRecordingFreeze(true);
    } catch {
      // Mic declined
    }
  };

  const submitFreeze = () => {
    if (!freezeReason.trim()) return;
    const ok = freezeTarget
      ? onFreezeSingleHabit(
          todayISO,
          freezeTarget.key,
          freezeTarget.label,
          freezeTarget.emoji,
          freezeReason,
          freezeCategory
        )
      : onActivateFreeze(todayISO, freezeReason, freezeCategory);
    if (ok) {
      setFreezeReason('');
      setFreezeCategory('other');
      setFreezeTarget(null);
      setShowFreezeModal(false);
    }
  };

  const toggleEventDay = (jsDay: number) => {
    setNewEvDays((prev) =>
      prev.includes(jsDay) ? prev.filter((d) => d !== jsDay) : [...prev, jsDay]
    );
  };

  const submitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvTitle.trim()) return;
    const isRecurring = newEvRecurring && newEvDays.length > 0;
    onAddEvent({
      title: newEvTitle.trim(),
      date: todayISO,
      time: newEvTime,
      category: newEvCat,
      isRecurring,
      daysOfWeek: isRecurring ? newEvDays : undefined,
      completedDates: isRecurring ? [] : undefined,
    });
    setNewEvTitle('');
    setNewEvRecurring(false);
    setNewEvDays([]);
    setShowEventModal(false);
  };

  const waterPct = Math.min(100, Math.round((habits.water / waterTarget) * 100));
  const quranPct = Math.min(100, Math.round((habits.quranPages / quranTarget) * 100));
  const stepsPct = Math.min(100, Math.round((habits.steps / stepsTarget) * 100));
  const ringCircumference = 2 * Math.PI * 38;
  const ringOffset = ringCircumference * (1 - stepsPct / 100);
  const takenCount = state.supplementsList.filter((s) => habits.supplements.includes(s.id)).length;

  const formattedDate = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const activeEmojiCategory =
    HABIT_EMOJI_CATEGORIES.find((cat) => cat.id === emojiCatId) ?? HABIT_EMOJI_CATEGORIES[0];

  const pinnedHabitsList = state.pinnedHabits || [];
  const pinnedSet = new Set(pinnedHabitsList);
  const existingGroupNames = Array.from(
    new Set(
      state.customHabits
        .map((h) => h.groupName?.trim())
        .filter((g): g is string => Boolean(g))
    )
  );
  const handleTogglePin = (key: string) => {
    const ok = onTogglePinHabit(key);
    if (!ok) {
      setPinNotice(
        isAr
          ? 'تقدر تثبّت لحد 5 عادات مميزة بس 📌'
          : 'You can pin up to 5 featured habits 📌'
      );
      window.setTimeout(() => setPinNotice(''), 3000);
    }
  };
  const toggleGroupCollapsed = (group: string) => {
    setCollapsedGroups((prev) => ({...prev, [group]: !prev[group]}));
  };

  type UnifiedHabitKey = 'water' | 'quran' | 'supplements' | 'steps';
  const enabledBuiltIns: UnifiedHabitKey[] = [];
  if (state.enabledStarterHabits.includes('water')) enabledBuiltIns.push('water');
  if (state.enabledStarterHabits.includes('quran')) enabledBuiltIns.push('quran');
  if (state.enabledModules.supplements) enabledBuiltIns.push('supplements');
  if (state.enabledStarterHabits.includes('steps')) enabledBuiltIns.push('steps');

  const ungroupedCustomHabits = state.customHabits.filter((h) => !h.groupName?.trim());
  const groupedCustomMap = new Map<string, CustomHabit[]>();
  for (const h of state.customHabits) {
    const g = h.groupName?.trim();
    if (!g) continue;
    const arr = groupedCustomMap.get(g) || [];
    arr.push(h);
    groupedCustomMap.set(g, arr);
  }
  const groupedEntries = Array.from(groupedCustomMap.entries());

  const pinnedBuiltIns = enabledBuiltIns.filter((k) => pinnedSet.has(k));
  const unpinnedBuiltIns = enabledBuiltIns.filter((k) => !pinnedSet.has(k));
  const pinnedCustomHabits = state.customHabits.filter((h) => pinnedSet.has(h.id));
  const unpinnedUngroupedCustom = ungroupedCustomHabits.filter((h) => !pinnedSet.has(h.id));
  const totalPinnedCount = pinnedBuiltIns.length + pinnedCustomHabits.length;

  const renderBuiltInFeatured = (key: UnifiedHabitKey) => {
    if (key === 'water') {
      const waterFrozen = isHabitFrozenToday('water');
      const waterStreak = computeSingleHabitStreak('water');
      return (
        <motion.div
          key="feat-water"
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 text-start flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{border: waterFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <button type="button" onClick={() => handleWaterTap()} aria-label={c.water} className="absolute inset-0 z-0 cursor-pointer" />
          <div className="flex items-start justify-between w-full relative z-10 pointer-events-none">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold">{c.water}</h2>
              <p className="text-xs mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap" style={{color: 'var(--theme-muted)'}}>
                <span>
                  {habits.water} / {waterTarget} {c.glasses}
                </span>
                {getCreditBalance('water') > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    🏦 +{getCreditBalance('water')}
                  </span>
                )}
                {getRecoveryBonus('water') > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    +{getRecoveryBonus('water')} {isAr ? 'استرداد' : 'rec'}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleTogglePin('water'); }}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                aria-label={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              {waterFrozen ? (
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sky-400" style={{backgroundColor: 'rgba(56,189,248,0.18)'}}>
                  <Snowflake className="w-3.5 h-3.5" />
                </span>
              ) : (
                <button
                  type="button"
                  disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                  onClick={(e) => { e.stopPropagation(); openSingleHabitFreeze('water', c.water, '💧'); }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-xl" aria-hidden="true">💧</span>
            </div>
          </div>
          <div className="relative mx-auto my-3 h-28 w-24 rounded-3xl overflow-hidden border-2 border-white/75 bg-white/30 shadow-inner pointer-events-none">
            <motion.div
              className="absolute inset-x-0 bottom-0"
              initial={false}
              animate={{height: `${waterPct}%`}}
              transition={{type: 'spring', stiffness: 120, damping: 18}}
              style={{background: 'linear-gradient(180deg, #00C2FF 0%, #0077FF 100%)'}}
            >
              <svg className="animate-wave absolute -top-3 left-0 w-[200%] h-4 opacity-80" viewBox="0 0 240 20" preserveAspectRatio="none">
                <path d="M0 10 Q30 0 60 10 T120 10 T180 10 T240 10 L240 20 L0 20 Z" fill="#00C2FF" />
              </svg>
              <svg className="animate-wave-slow absolute -top-2.5 left-0 w-[200%] h-3.5 opacity-60" viewBox="0 0 240 20" preserveAspectRatio="none">
                <path d="M0 10 Q30 20 60 10 T120 10 T180 10 T240 10 L240 20 L0 20 Z" fill="#90E0EF" />
              </svg>
            </motion.div>
            <div className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-white drop-shadow">{waterPct}%</div>
          </div>
          <div className="flex items-center justify-between gap-2 relative z-10 pointer-events-none">
            <p className="text-[11px] font-medium truncate" style={{color: waterFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {waterFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : habits.water >= waterTarget ? c.waterDone : c.waterTap}
            </p>
            <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
              {waterTarget > 10 && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleWaterTap(true); }}
                  title={isAr ? 'زيادة +1 فقط' : 'Fine-tune +1'}
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                >
                  +1
                </button>
              )}
              {waterStreak > 0 && (
                <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: waterFrozen ? '#0EA5E9' : theme.primary}}>
                  {waterFrozen ? '❄️' : '🔥'} {waterStreak}
                </span>
              )}
            </div>
          </div>
        </motion.div>
      );
    }

    if (key === 'quran') {
      const quranFrozen = isHabitFrozenToday('quran');
      const quranStreak = computeSingleHabitStreak('quran');
      return (
        <motion.div
          key="feat-quran"
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 text-start flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{border: quranFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <button type="button" onClick={() => handleQuranTap()} aria-label={c.quran} className="absolute inset-0 z-0 cursor-pointer" />
          <div className="flex items-start justify-between w-full relative z-10 pointer-events-none">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold">{c.quran}</h2>
              <p className="text-xs mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap" style={{color: 'var(--theme-muted)'}}>
                <span>
                  {habits.quranPages} / {quranTarget} {quranUnitLabel}
                  {quranUnit !== 'page' && (
                    <span className="opacity-80">
                      {' '}
                      ({habits.quranPages * quranPagesFactor}/{quranTarget * quranPagesFactor}{' '}
                      {isAr ? 'صفحة' : 'pg'})
                    </span>
                  )}
                </span>
                {getCreditBalance('quran') > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    🏦 +{getCreditBalance('quran')}
                  </span>
                )}
                {getRecoveryBonus('quran') > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    +{getRecoveryBonus('quran')} {isAr ? 'استرداد' : 'rec'}
                  </span>
                )}
              </p>
              {state.starterHabitGroups?.quran && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`, color: theme.primary}}>
                  📁 {state.starterHabitGroups.quran}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleTogglePin('quran'); }}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              {quranFrozen ? (
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sky-400" style={{backgroundColor: 'rgba(56,189,248,0.18)'}}>
                  <Snowflake className="w-3.5 h-3.5" />
                </span>
              ) : (
                <button
                  type="button"
                  disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                  onClick={(e) => { e.stopPropagation(); openSingleHabitFreeze('quran', c.quran, '📖'); }}
                  className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="text-xl" aria-hidden="true">🌙</span>
            </div>
          </div>
          <div className="relative mx-auto my-3 flex items-center justify-center h-28 w-28 pointer-events-none">
            <motion.div
              animate={{opacity: 0.16 + (quranPct / 100) * 0.52, scale: 0.85 + (quranPct / 100) * 0.32}}
              transition={{type: 'spring', stiffness: 100, damping: 16}}
              className="absolute inset-0 rounded-full blur-2xl"
              style={{background: `radial-gradient(circle, #FFD166 0%, ${theme.primary} 70%)`}}
            />
            <motion.div
              animate={{scale: habits.quranPages > 0 ? 1.06 : 0.98}}
              className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl"
              style={{
                backgroundColor: `rgba(255, 209, 102, ${0.18 + (quranPct / 100) * 0.30})`,
                boxShadow: quranPct > 0 ? `0 0 ${12 + quranPct * 0.28}px rgba(255, 209, 102, ${0.25 + quranPct * 0.005})` : 'none',
              }}
            >
              📖
            </motion.div>
          </div>
          <div className="flex items-center justify-between gap-2 relative z-10 pointer-events-none">
            <p className="text-[11px] font-medium truncate" style={{color: quranFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {quranFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : quranPct === 100 ? c.quranDone : c.quranTap}
            </p>
            {quranStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: quranFrozen ? '#0EA5E9' : theme.primary}}>
                {quranFrozen ? '❄️' : '🔥'} {quranStreak}
              </span>
            )}
          </div>
        </motion.div>
      );
    }

    if (key === 'supplements') {
      const suppFrozen = isHabitFrozenToday('supplements');
      const suppStreak = computeSingleHabitStreak('supplements');
      return (
        <div
          key="feat-supplements"
          className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px] gap-2"
          style={{border: suppFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold leading-snug">{c.supplements}</h2>
              <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                {takenCount} / {state.supplementsList.length}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin('supplements')}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowSuppModal(true)}
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                title={c.addSupplement}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-[120px] overflow-y-auto pe-0.5">
            {state.supplementsList.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'اضغط + لإضافة أول مكمل' : 'Tap + to add supplement'}
              </p>
            ) : (
              state.supplementsList.map((sup) => {
                const checked = habits.supplements.includes(sup.id);
                return (
                  <div key={sup.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSupplement(sup.id)}
                      className="flex-1 min-h-[36px] rounded-xl px-2.5 flex items-center justify-between gap-2 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: checked ? sup.color : 'var(--theme-soft)',
                        color: checked ? getContrastingTextColor(sup.color) : 'var(--theme-ink)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span>{sup.emoji}</span>
                        <span className="truncate">{isAr ? sup.labelAr : sup.labelEn}</span>
                      </span>
                      <span className="text-[10px] opacity-85 shrink-0 tabular-nums">{sup.dose}</span>
                    </button>
                    <button type="button" onClick={() => onDeleteSupplement(sup.id)} className="min-w-[26px] min-h-[32px] rounded-lg flex items-center justify-center opacity-45 hover:opacity-100 cursor-pointer">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium truncate" style={{color: suppFrozen ? '#0284C7' : 'var(--theme-muted)'}}>
              {suppFrozen ? (isAr ? '❄️ مجمّدة النهاردة' : '❄️ Frozen today') : state.supplementsList.length > 0 && takenCount === state.supplementsList.length ? c.supplementsDone : c.supplementsTap}
            </p>
            {suppStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: suppFrozen ? '#0EA5E9' : theme.primary}}>
                {suppFrozen ? '❄️' : '🔥'} {suppStreak}
              </span>
            )}
          </div>
        </div>
      );
    }

    const stepsFrozen = isHabitFrozenToday('steps');
    const stepsStreak = computeSingleHabitStreak('steps');
    return (
      <div
        key="feat-steps"
        className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px]"
        style={{border: stepsFrozen ? '1.5px solid rgba(56, 189, 248, 0.7)' : `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold truncate">{moveTitle}</h2>
            <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
              {habits.steps.toLocaleString()} / {stepsTarget.toLocaleString()} {moveUnitLabel}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin('steps')}
              title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
              style={{backgroundColor: theme.primary, color: theme.onPrimary}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <Footprints className="w-5 h-5" style={{color: theme.primary}} />
          </div>
        </div>
        <div className="relative mx-auto my-2 h-24 w-24 flex items-center justify-center">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="38" fill="none" stroke="var(--theme-hairline)" strokeWidth="9" />
            <motion.circle
              cx="48" cy="48" r="38" fill="none"
              stroke={stepsFrozen ? '#38BDF8' : theme.primary}
              strokeWidth="9" strokeLinecap="round"
              strokeDasharray={ringCircumference}
              initial={false}
              animate={{strokeDashoffset: ringOffset}}
              transition={{type: 'spring', stiffness: 90, damping: 16}}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg leading-none" aria-hidden="true">👟</span>
            <span className="text-xs font-bold tabular-nums mt-0.5">{stepsPct}%</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => handleStepsAdd(moveStepDelta)} className="flex-1 min-h-[38px] rounded-xl text-xs font-semibold theme-btn-primary cursor-pointer">+{moveStepDelta.toLocaleString()}</button>
          <button type="button" onClick={() => handleStepsAdd(-moveStepDelta)} className="min-h-[38px] px-3 rounded-xl text-xs font-medium cursor-pointer" style={{backgroundColor: 'var(--theme-soft)'}}>-{moveStepDelta.toLocaleString()}</button>
          {stepsStreak > 0 && (
            <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: stepsFrozen ? '#0EA5E9' : theme.primary}}>
              {stepsFrozen ? '❄️' : '🔥'} {stepsStreak}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderBuiltInUniform = (key: UnifiedHabitKey) => {
    const isWater = key === 'water';
    const isQuran = key === 'quran';
    const isSupp = key === 'supplements';
    const accent = state.habitColors?.[key] || (isWater ? '#0EA5E9' : isQuran ? '#10B981' : isSupp ? '#8B5CF6' : '#F59E0B');
    const accentRgb = hexToRgbTuple(accent);
    const frozen = isHabitFrozenToday(key);
    const streak = computeSingleHabitStreak(key);
    const pct = isWater
      ? waterPct
      : isQuran
        ? quranPct
        : isSupp
          ? state.supplementsList.length > 0 ? Math.round((takenCount / state.supplementsList.length) * 100) : 0
          : stepsPct;
    const title = isWater ? c.water : isQuran ? c.quran : isSupp ? c.supplements : moveTitle;
    const emoji = isWater ? '💧' : isQuran ? '📖' : isSupp ? '💊' : '👟';
    const subtitle = isWater
      ? `${habits.water} / ${waterTarget} ${c.glasses}`
      : isQuran
        ? `${habits.quranPages} / ${quranTarget} ${quranUnitLabel}`
        : isSupp
          ? `${takenCount} / ${state.supplementsList.length}`
          : `${habits.steps.toLocaleString()} / ${stepsTarget.toLocaleString()} ${moveUnitLabel}`;
    const done = pct >= 100 && (!isSupp || state.supplementsList.length > 0);
    const onCardTap = () => {
      if (isWater) handleWaterTap();
      else if (isQuran) handleQuranTap();
      else if (isSupp) setShowSuppModal(true);
      else handleStepsAdd(moveStepDelta);
    };

    return (
      <div
        key={`uni-${key}`}
        className="glass-card rounded-2xl p-3.5 flex flex-col justify-between min-h-[126px] gap-2.5 transition-all"
        style={{
          border: frozen
            ? '1.5px solid rgba(56, 189, 248, 0.7)'
            : `1px solid rgba(${accentRgb}, 0.35)`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onCardTap}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 font-bold"
              style={{
                backgroundColor: done ? accent : `rgba(${accentRgb}, 0.16)`,
                color: done ? getContrastingTextColor(accent) : accent,
              }}
            >
              {emoji}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{title}</div>
              <div className="text-[11px] tabular-nums flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                <span className="truncate">{subtitle}</span>
                {streak > 0 && (
                  <span className="text-[10px] font-bold shrink-0" style={{color: frozen ? '#0EA5E9' : accent}}>
                    {frozen ? '❄️' : '🔥'}{streak}
                  </span>
                )}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin(key)}
              title={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              aria-label={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer transition-opacity"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            {isSupp && (
              <button
                type="button"
                onClick={() => setShowSuppModal(true)}
                title={c.addSupplement}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: accent}}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
            {!frozen && (
              <button
                type="button"
                disabled={state.streakFreezesLeft <= 0 || isScheduledRest}
                onClick={() => openSingleHabitFreeze(key, title, emoji)}
                className="w-7 h-7 rounded-lg flex items-center justify-center opacity-50 hover:opacity-100 hover:text-sky-500 cursor-pointer disabled:opacity-25"
                title={isAr ? 'تجميد ستريك هذه العادة' : 'Freeze habit'}
              >
                <Snowflake className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Supplements quick pill toggles inside uniform card when present */}
        {isSupp && state.supplementsList.length > 0 ? (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {state.supplementsList.map((sup) => {
              const checked = habits.supplements.includes(sup.id);
              return (
                <button
                  key={sup.id}
                  type="button"
                  onClick={() => toggleSupplement(sup.id)}
                  className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-all"
                  style={{
                    backgroundColor: checked ? sup.color : 'var(--theme-soft)',
                    color: checked ? getContrastingTextColor(sup.color) : 'var(--theme-ink)',
                  }}
                >
                  {sup.emoji} {isAr ? sup.labelAr : sup.labelEn}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="space-y-1">
          <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
            <motion.div
              initial={false}
              animate={{width: `${pct}%`}}
              transition={{type: 'spring', stiffness: 140, damping: 20}}
              className="h-full rounded-full"
              style={{backgroundColor: frozen ? '#38BDF8' : accent}}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums" style={{color: 'var(--theme-muted)'}}>
            <span>{done ? (isAr ? 'مكتملة اليوم ✓' : 'Done ✓') : (isAr ? (isSupp ? 'اضغط + للإضافة' : 'اضغط للتسجيل') : 'Tap to log')}</span>
            <span style={{color: accent}}>{pct}%</span>
          </div>
        </div>
      </div>
    );
  };

  const renderCustomHabitCard = (h: CustomHabit, variant: 'featured' | 'uniform' | 'sub') => {
    const val = habits.custom?.[h.id] ?? 0;
    const effectiveTarget = isLowEnergy
      ? Math.max(1, h.lowEnergyTarget ?? Math.ceil(h.target / 2))
      : Math.max(1, h.target);
    const pct = Math.min(100, Math.round((val / effectiveTarget) * 100));
    const done = val >= effectiveTarget;
    const habitAccent = h.color || theme.primary;
    const habitRgb = hexToRgbTuple(habitAccent);
    const habitOnAccent = getContrastingTextColor(habitAccent);
    const customFrozen = isHabitFrozenToday(h.id);
    const customStreak = computeSingleHabitStreak(h.id, effectiveTarget);
    const isPinned = pinnedSet.has(h.id);

    const fullTarget = Math.max(effectiveTarget, Math.max(1, h.target));
    const isLargeHabit = effectiveTarget > 10;
    const smartDelta = getSmartThreeTapDelta(val, effectiveTarget);
    const creditBal = getCreditBalance(h.id);
    const onIncrement = () => {
      onIncrementCustom(todayISO, h.id, fullTarget, smartDelta);
      if ((val < effectiveTarget && val + smartDelta >= effectiveTarget) || (val < fullTarget && val + smartDelta >= fullTarget)) {
        burst();
      }
    };
    const onIncrementOne = (e: React.MouseEvent) => {
      e.stopPropagation();
      onIncrementCustom(todayISO, h.id, fullTarget, 1);
      if (val + 1 === effectiveTarget || val + 1 === fullTarget) burst();
    };

    if (variant === 'featured') {
      return (
        <motion.div
          key={`feat-${h.id}`}
          whileHover={{y: -3}}
          className="glass-card rounded-3xl p-5 flex flex-col justify-between min-h-[224px] relative overflow-hidden"
          style={{
            border: customFrozen
              ? '1.5px solid rgba(56, 189, 248, 0.7)'
              : `1.5px solid rgba(${habitRgb}, 0.45)`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">{isAr ? h.nameAr : h.nameEn}</h2>
              <p className="text-xs mt-0.5 tabular-nums flex items-center gap-1 flex-wrap" style={{color: 'var(--theme-muted)'}}>
                <span>{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn}</span>
                {val > effectiveTarget && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">+{val - effectiveTarget} ⚡</span>
                )}
                {creditBal > 0 && (
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    title={isAr ? 'رصيد إضافي محفوظ ليوم التجميد أو الطاقة المنخفضة' : 'Surplus credit banked for freeze/low-energy days'}
                  >
                    🏦 +{creditBal}
                  </span>
                )}
                {getRecoveryBonus(h.id) > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    +{getRecoveryBonus(h.id)} {isAr ? 'استرداد' : 'rec'}
                  </span>
                )}
                {isLowEnergy && <span className="text-[10px]">🌙</span>}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePin(h.id)}
                title={isAr ? 'إلغاء التثبيت' : 'Unpin featured'}
                className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                style={{backgroundColor: habitAccent, color: habitOnAccent}}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openEditHabit(h)}
                className="w-7 h-7 rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onIncrement}
            className="relative mx-auto my-2 h-24 w-24 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r="38" fill="none" stroke="var(--theme-hairline)" strokeWidth="9" />
              <motion.circle
                cx="48" cy="48" r="38" fill="none"
                stroke={customFrozen ? '#38BDF8' : habitAccent}
                strokeWidth="9" strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={false}
                animate={{strokeDashoffset: ringCircumference * (1 - pct / 100)}}
                transition={{type: 'spring', stiffness: 90, damping: 16}}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl leading-none">{h.emoji}</span>
              <span className="text-xs font-bold tabular-nums mt-1">{pct}%</span>
            </div>
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onIncrement}
              className="flex-1 min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: done ? habitAccent : `rgba(${habitRgb}, 0.16)`,
                color: done ? habitOnAccent : habitAccent,
              }}
            >
              {done
                ? isAr ? (state.arabicTone === 'msa' ? 'تمت اليوم ✓' : 'خلّصت ✓') : 'Completed ✓'
                : isLargeHabit
                  ? `+${smartDelta} ${isAr ? h.unitAr : h.unitEn}`
                  : isAr ? '+ تسجيل' : '+ Log'}
            </button>
            {isLargeHabit && (
              <button
                type="button"
                onClick={onIncrementOne}
                title={isAr ? 'زيادة +1 فقط' : 'Fine-tune +1'}
                className="min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold tabular-nums cursor-pointer shrink-0 transition-transform active:scale-95"
                style={{backgroundColor: 'var(--theme-soft)', color: habitAccent}}
              >
                +1
              </button>
            )}
            {customStreak > 0 && (
              <span className="text-[10px] font-bold tabular-nums shrink-0" style={{color: customFrozen ? '#0EA5E9' : habitAccent}}>
                {customFrozen ? '❄️' : '🔥'} {customStreak}
              </span>
            )}
          </div>
        </motion.div>
      );
    }

    if (variant === 'sub') {
      return (
        <div
          key={`sub-${h.id}`}
          className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 transition-all"
          style={{
            backgroundColor: done ? `rgba(${habitRgb}, 0.12)` : 'var(--theme-soft)',
            border: `1px solid ${done ? `rgba(${habitRgb}, 0.45)` : 'var(--theme-hairline)'}`,
          }}
        >
          <button
            type="button"
            onClick={onIncrement}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all"
              style={{
                backgroundColor: done ? habitAccent : 'transparent',
                borderColor: done ? habitAccent : 'var(--theme-muted)',
                color: done ? habitOnAccent : 'transparent',
              }}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </span>
            <span className="text-base shrink-0">{h.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className={`text-xs sm:text-sm font-semibold truncate ${done ? 'line-through opacity-70' : ''}`}>
                {isAr ? h.nameAr : h.nameEn}
              </div>
              <div className="text-[10px] tabular-nums flex items-center gap-1.5 flex-wrap" style={{color: 'var(--theme-muted)'}}>
                <span>{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn} · {pct}% {isLowEnergy ? '🌙' : ''}</span>
                {creditBal > 0 && (
                  <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    🏦+{creditBal}
                  </span>
                )}
                {customStreak > 0 && (
                  <span style={{color: habitAccent}}>{customFrozen ? '❄️' : '🔥'}{customStreak}</span>
                )}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-0.5 shrink-0">
            {isLargeHabit && (
              <button
                type="button"
                onClick={onIncrementOne}
                title={isAr ? 'زيادة +1 فقط' : 'Fine-tune +1'}
                className="h-7 px-1.5 rounded-lg text-[10px] font-bold tabular-nums cursor-pointer"
                style={{backgroundColor: `rgba(${habitRgb}, 0.14)`, color: habitAccent}}
              >
                +1
              </button>
            )}
            <button
              type="button"
              onClick={() => handleTogglePin(h.id)}
              title={isPinned ? (isAr ? 'إلغاء التثبيت' : 'Unpin') : (isAr ? 'تثبيت كمميزة' : 'Pin featured')}
              className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-opacity"
              style={{
                backgroundColor: isPinned ? habitAccent : 'transparent',
                color: isPinned ? habitOnAccent : 'var(--theme-muted)',
                opacity: isPinned ? 1 : 0.55,
              }}
            >
              <Pin className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => openEditHabit(h)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer">
              <Pencil className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => onDeleteCustomHabit(h.id)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      );
    }

    // Uniform card (identical balanced height & layout as built-in uniform cards)
    return (
      <div
        key={`uni-${h.id}`}
        className="glass-card rounded-2xl p-3.5 flex flex-col justify-between min-h-[126px] gap-2.5 transition-all"
        style={{
          border: customFrozen
            ? '1.5px solid rgba(56, 189, 248, 0.7)'
            : `1px solid ${h.color ? `rgba(${habitRgb}, 0.42)` : 'var(--theme-hairline)'}`,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onIncrement}
            className="flex-1 flex items-center gap-2.5 text-start min-w-0 cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
              style={{
                backgroundColor: done ? habitAccent : `rgba(${habitRgb}, 0.16)`,
                color: done ? habitOnAccent : habitAccent,
              }}
            >
              {h.emoji}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{isAr ? h.nameAr : h.nameEn}</div>
              <div className="text-[11px] tabular-nums flex items-center gap-1.5 flex-wrap" style={{color: 'var(--theme-muted)'}}>
                <span className="truncate">{val} / {effectiveTarget} {isAr ? h.unitAr : h.unitEn} {isLowEnergy ? '🌙' : ''}</span>
                {creditBal > 0 && (
                  <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    🏦+{creditBal}
                  </span>
                )}
                {customStreak > 0 && (
                  <span className="text-[10px] font-bold shrink-0" style={{color: customFrozen ? '#0EA5E9' : habitAccent}}>
                    {customFrozen ? '❄️' : '🔥'}{customStreak}
                  </span>
                )}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePin(h.id)}
              title={isAr ? 'تثبيت كعادة مميزة' : 'Pin as featured'}
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => openEditHabit(h)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer" aria-label={c.edit}>
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => onDeleteCustomHabit(h.id)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-55 hover:opacity-100 cursor-pointer" aria-label={c.delete}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
            <motion.div
              initial={false}
              animate={{width: `${pct}%`}}
              transition={{type: 'spring', stiffness: 140, damping: 20}}
              className="h-full rounded-full"
              style={{backgroundColor: customFrozen ? '#38BDF8' : habitAccent}}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tabular-nums" style={{color: 'var(--theme-muted)'}}>
            <span className="truncate">
              {h.recipe?.anchor
                ? isAr ? `بعد: ${h.recipe.anchor}` : `After: ${h.recipe.anchor}`
                : done
                  ? isAr ? 'مكتملة اليوم ✓' : 'Done ✓'
                  : isLargeHabit
                    ? isAr ? `اضغط: +${smartDelta}` : `Tap: +${smartDelta}`
                    : isAr ? 'اضغط للتسجيل' : 'Tap to log'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {isLargeHabit && (
                <button
                  type="button"
                  onClick={onIncrementOne}
                  title={isAr ? 'زيادة +1 فقط' : 'Fine-tune +1'}
                  className="px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer"
                  style={{backgroundColor: `rgba(${habitRgb}, 0.16)`, color: habitAccent}}
                >
                  +1
                </button>
              )}
              <span style={{color: habitAccent}}>{pct}%</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-32">
      {/* Top Greeting & Smart Streak Hero */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
        className="glass-card rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
              <span>{formattedDate}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{theme.emojis[0]} {isAr ? theme.nameAr : theme.nameEn}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {c.nav.habits} {theme.emojis[1]}
            </h1>
            {isLowEnergy && (
              <p className="text-xs sm:text-sm font-medium" style={{color: theme.primary}}>
                {isScheduledRest
                  ? isAr
                    ? isF
                      ? `🏖️ أنتِ في راحة مجدولة (${cycleInfo.scheduledRest?.label || 'إجازة'}) — سلسلتكِ محمية تلقائياً وأهدافكِ اليومية متوقفة بلطف.`
                      : `🏖️ أنت في راحة مجدولة (${cycleInfo.scheduledRest?.label || 'إجازة'}) — سلسلتك محمية تلقائياً وأهدافك اليومية متوقفة بلطف.`
                    : `🏖️ Scheduled rest active (${cycleInfo.scheduledRest?.label || 'Vacation'}) — your streak is protected and daily targets pause gently.`
                  : 'أحب الأعمال إلى الله أدومها وإن قل'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex items-center gap-3 rounded-2xl px-4 py-2.5"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              <motion.span
                animate={{scale: isFrozenToday || isScheduledRest ? 1 : [1, 1.12, 1]}}
                transition={{duration: 2.2, repeat: Infinity, ease: 'easeInOut'}}
                className="text-2xl leading-none"
                aria-hidden="true"
              >
                {isScheduledRest ? '🏖️' : isFrozenToday ? '🧊' : isLowEnergy ? '🫂' : '🔥'}
              </motion.span>
              <div className="leading-tight">
                <div className="text-xl font-bold tabular-nums">
                  {state.streakCount} {c.days}
                </div>
                <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                  {isScheduledRest
                    ? isAr ? 'السلسلة محمية بإجازة' : 'Streak protected'
                    : `${c.streakLabel} · ${state.streakFreezesLeft} 🧊 ${c.freezesLeft}`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleUnifiedLowEnergy}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: isLowEnergy && !isScheduledRest ? theme.primary : 'var(--theme-soft)',
                color: isLowEnergy && !isScheduledRest ? theme.onPrimary : 'var(--theme-ink)',
                border: isLowEnergy && !isScheduledRest ? 'none' : '1px solid var(--theme-hairline)',
              }}
            >
              {isLowEnergy && !isScheduledRest
                ? isAr
                  ? 'طاقة منخفضة: مفعّل 🫂'
                  : 'Low-Energy: ON 🫂'
                : isAr
                  ? 'وضع الطاقة المنخفضة 🫂'
                  : 'Low-Energy Mode 🫂'}
            </button>

            <button
              type="button"
              onClick={() => setShowVacationModal(true)}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: isScheduledRest ? theme.primary : 'var(--theme-glass-strong)',
                color: isScheduledRest ? theme.onPrimary : 'var(--theme-ink)',
                border: isScheduledRest ? 'none' : '1px solid var(--theme-hairline)',
              }}
            >
              <CalendarHeart className="w-4 h-4" />
              <span>{isAr ? 'إجازة / راحة مجدولة' : 'Schedule Rest'}</span>
            </button>

            <button
              type="button"
              disabled={isFrozenToday || state.streakFreezesLeft <= 0 || isScheduledRest}
              onClick={() => {
                setFreezeTarget(null);
                setFreezeReason('');
                setShowFreezeModal(true);
              }}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-transform active:scale-95 disabled:opacity-50"
              style={{
                backgroundColor: isFrozenToday ? 'var(--theme-soft)' : 'var(--theme-glass-strong)',
                border: '1px solid var(--theme-hairline)',
                color: 'var(--theme-ink)',
              }}
            >
              {isFrozenToday
                ? (isAr ? '🧊 اليوم مجمّد' : '🧊 Frozen today')
                : `🧊 ${c.useFreeze}`}
            </button>

            {onToggleExamCrunchMode && isStudent && (
              <button
                type="button"
                onClick={onToggleExamCrunchMode}
                className="min-h-[44px] whitespace-nowrap shrink-0 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-bold transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5"
                style={{
                  backgroundColor: isCrunchActive ? '#E11D48' : 'rgba(225, 29, 72, 0.12)',
                  color: isCrunchActive ? '#FFFFFF' : '#BE123C',
                  border: isCrunchActive
                    ? '1.5px solid #FB7185'
                    : '1.5px solid rgba(225, 29, 72, 0.35)',
                  boxShadow: isCrunchActive ? '0 8px 20px rgba(225, 29, 72, 0.32)' : 'none',
                }}
              >
                <span>🚨</span>
                <span>
                  {isCrunchActive
                    ? isAr
                      ? 'وضع زنقة الكلاب: شغّال'
                      : 'Exam Crunch: ON'
                    : isAr
                      ? 'وضع زنقة الكلاب'
                      : 'Exam Crunch Mode'}
                </span>
              </button>
            )}
          </div>
        </div>
      </motion.section>

      {/* Exam Crunch Mode Active Alert Banner */}
      {isCrunchActive && (
        <motion.div
          initial={{opacity: 0, y: -6}}
          animate={{opacity: 1, y: 0}}
          className="rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
          style={{
            background: 'linear-gradient(135deg, rgba(225, 29, 72, 0.14), rgba(245, 158, 11, 0.12))',
            border: '1.5px solid rgba(225, 29, 72, 0.38)',
          }}
        >
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="text-sm font-extrabold flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
              <span>🚨</span>
              <span>{isAr ? 'وضع زنقة الكلاب مفعّل — ركّز في المهم!' : 'Exam Crunch Mode Active — Focus on essentials!'}</span>
            </div>
            <p className="text-xs leading-relaxed" style={{color: 'var(--theme-ink)'}}>
              {isAr
                ? 'عاداتك المميزة المثبّتة شغّالة ومحميّة عشان تفضل مركز، وباقي العادات الثانوية اتوقفت مؤقتاً بدون ما يضيع أي سجل أو ستريك.'
                : 'Your pinned featured habits stay active and unfrozen, while non-pinned secondary habits are paused gently with zero lost streaks.'}
            </p>
          </div>
          {onToggleExamCrunchMode && (
            <button
              type="button"
              onClick={onToggleExamCrunchMode}
              className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
              style={{backgroundColor: '#E11D48', color: '#FFFFFF'}}
            >
              {isAr ? 'إنهاء الوضع ✨' : 'Turn Off ✨'}
            </button>
          )}
        </motion.div>
      )}

      {/* Pin Limit Hint */}
      {pinNotice && (
        <div
          className="rounded-2xl px-4 py-2.5 text-xs font-bold text-center shadow-sm"
          style={{
            backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
            color: 'var(--theme-ink)',
            border: `1px solid rgba(${theme.primaryRgb}, 0.4)`,
          }}
        >
          {pinNotice}
        </div>
      )}

      {/* Smart Grouping Suggestion Banner when active habits >= 6 */}
      {activeHabitsSubTab === 'all' &&
        !state.dismissedGroupingHint &&
        enabledBuiltIns.length + state.customHabits.length >= 6 && (
          <motion.div
            initial={{opacity: 0, y: -6}}
            animate={{opacity: 1, y: 0}}
            className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: `rgba(${theme.primaryRgb}, 0.12)`,
              border: `1.5px solid rgba(${theme.primaryRgb}, 0.32)`,
            }}
          >
            <p className="text-xs sm:text-sm font-semibold flex-1 min-w-[200px]">
              {isAr
                ? 'عدد عاداتك كبر — جمّع العادات المتشابهة في مجموعات لتبقى شاشتك منظمة.'
                : 'You have several habits — group similar ones together to keep your view organized.'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openCreateHabit}
                className="min-h-[34px] px-3.5 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
              >
                {isAr ? 'تجميع العادات' : 'Group Habits'}
              </button>
              {onDismissGroupingHint && (
                <button
                  type="button"
                  onClick={onDismissGroupingHint}
                  aria-label={isAr ? 'إخفاء الاقتراح' : 'Dismiss suggestion'}
                  className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}

      {/* Cumulative Impact View (الأثر التراكمي لعاداتي) */}
      {activeHabitsSubTab === 'impact' && (() => {
        const allImpactItems: Array<{
          key: string;
          label: string;
          emoji: string;
          target: number;
          unit: string;
          customHabit?: CustomHabit;
        }> = [
          ...enabledBuiltIns.map((k) => {
            if (k === 'water') {
              return {key: 'water', label: c.water, emoji: '💧', target: baseWaterTarget, unit: c.glasses};
            }
            if (k === 'quran') {
              return {key: 'quran', label: c.quran, emoji: '📖', target: baseQuranTarget, unit: quranUnitLabel};
            }
            if (k === 'supplements') {
              return {
                key: 'supplements',
                label: c.supplements,
                emoji: '💊',
                target: Math.max(1, state.supplementsList.length),
                unit: isAr ? 'مكمل' : 'item',
              };
            }
            return {
              key: 'steps',
              label: moveTitle,
              emoji: '🚶',
              target: moveConfig.targetAmount,
              unit: moveUnitLabel,
            };
          }),
          ...state.customHabits.map((h) => ({
            key: h.id,
            label: isAr ? h.nameAr : h.nameEn,
            emoji: h.emoji,
            target: h.target,
            unit: isAr ? h.unitAr : h.unitEn,
            customHabit: h,
          })),
        ];

        const updateField = (
          item: (typeof allImpactItems)[number],
          field: keyof HabitImpactForecast,
          value: string
        ) => {
          const existing =
            item.customHabit?.impactForecast ||
            state.habitImpactForecasts?.[item.key] || {
              week1: '',
              week2: '',
              month1: '',
              year1: '',
            };
          const next: HabitImpactForecast = {...existing, [field]: value};
          if (onSetHabitImpactForecast) onSetHabitImpactForecast(item.key, next);
          if (item.customHabit) {
            onUpdateCustomHabit(item.customHabit.id, {impactForecast: next});
          }
        };

        return (
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <span>📈</span>
                <span>{isAr ? 'الأثر التراكمي لعاداتي' : 'Cumulative Impact of My Habits'}</span>
              </h2>
              <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'اكتب النتيجة المتوقعة بعد أسبوع، أسبوعين، شهر، وسنة — أو اضغط «توقع بالـ AI ✨».'
                  : 'Write your expected outcome for 1 week, 2 weeks, 1 month, and 1 year — or tap Predict with AI ✨.'}
              </p>
            </div>

            {allImpactItems.length === 0 ? (
              <p className="text-xs text-center py-6" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'أضف عادات أولاً لعرض أثرها التراكمي.' : 'Add habits first to see their cumulative impact.'}
              </p>
            ) : (
              <div className="space-y-3">
                {allImpactItems.map((item) => {
                  const fc =
                    item.customHabit?.impactForecast ||
                    state.habitImpactForecasts?.[item.key] || {
                      week1: '',
                      week2: '',
                      month1: '',
                      year1: '',
                    };
                  const busy = impactBusyKey === item.key;
                  return (
                    <div
                      key={`imp-${item.key}`}
                      className="rounded-2xl p-4 space-y-3"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xl">{item.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{item.label}</div>
                            <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                              {item.target.toLocaleString()} {item.unit} / {isAr ? 'يوم' : 'day'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setImpactBusyKey(item.key);
                            const pred = await requestHabitImpactAi(item.label, item.target, item.unit);
                            if (pred) {
                              if (onSetHabitImpactForecast) onSetHabitImpactForecast(item.key, pred);
                              if (item.customHabit) {
                                onUpdateCustomHabit(item.customHabit.id, {impactForecast: pred});
                              }
                            }
                            setImpactBusyKey(null);
                          }}
                          className="min-h-[34px] px-3 rounded-xl text-[11px] font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          <span>{isAr ? 'توقع بالـ AI ✨' : 'Predict with AI ✨'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        {(
                          [
                            ['week1', isAr ? 'بعد أسبوع' : '1 Week'],
                            ['week2', isAr ? 'بعد أسبوعين' : '2 Weeks'],
                            ['month1', isAr ? 'بعد شهر' : '1 Month'],
                            ['year1', isAr ? 'بعد سنة' : '1 Year'],
                          ] as Array<[keyof HabitImpactForecast, string]>
                        ).map(([field, lbl]) => (
                          <label key={field} className="space-y-1">
                            <span className="text-[10px] font-bold block" style={{color: theme.primary}}>
                              {lbl}
                            </span>
                            <input
                              type="text"
                              value={fc[field]}
                              onChange={(e) => updateField(item, field, e.target.value)}
                              placeholder={isAr ? 'اكتب النتيجة المتوقعة...' : 'Expected outcome...'}
                              className="w-full min-h-[36px] rounded-xl px-2.5 text-[11px] outline-none"
                              style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {/* 1. Featured / Pinned Priority Habits (up to 5) */}
      {activeHabitsSubTab === 'all' && totalPinnedCount > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Pin className="w-4 h-4" style={{color: theme.primary}} />
              <span>{isAr ? `العادات المميزة المثبّتة (${totalPinnedCount}/5)` : `Featured Pinned Habits (${totalPinnedCount}/5)`}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pinnedBuiltIns.map((k) => renderBuiltInFeatured(k))}
            {pinnedCustomHabits.map((h) => renderCustomHabitCard(h, 'featured'))}
          </div>
        </section>
      )}

      {/* 2. Fair Uniform Habits Grid (All Built-in + Custom habits equal size by default) */}
      {activeHabitsSubTab === 'all' && (
      <section className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold">{isAr ? 'عاداتي اليومية' : 'My Daily Habits'}</h2>
              {isCrunchActive && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                  style={{backgroundColor: 'rgba(225, 29, 72, 0.14)', color: '#E11D48'}}
                >
                  {isAr ? 'مؤجلة مؤقتاً (زنقة الكلاب) 🚨' : 'Paused (Exam Crunch) 🚨'}
                </span>
              )}
            </div>
            <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
              {isCrunchActive
                ? isAr
                  ? 'العادات غير المثبّتة موقوفة مؤقتاً أثناء زنقة الكلاب — تقدر تكمّل أي واحدة عادي لو حبيت.'
                  : 'Non-pinned habits are paused during Exam Crunch Mode — still tappable anytime.'
                : isAr
                  ? 'كل العادات بنفس الحجم العادل — اضغط 📌 لتثبيت لحد 5 عادات مميزة فوق'
                  : 'Equal uniform cards — tap 📌 to pin up to 5 featured habits at the top'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onSetStarterPrefs && (
              <button
                type="button"
                onClick={openStarterCustomizer}
                className="min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isAr ? 'تخصيص القرآن والمياه والحركة' : 'Customize Basics'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateHabit}
              className="min-h-[42px] px-4 py-1.5 rounded-xl text-xs font-semibold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {c.addHabit}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {unpinnedBuiltIns.map((k) => renderBuiltInUniform(k))}
          {unpinnedUngroupedCustom.map((h) => renderCustomHabitCard(h, 'uniform'))}
          {/* Unified Parent Habit Group Cards (each counts as 1 single habit card with flexible daily threshold) */}
          {groupedEntries.map(([groupTitle, items]) => {
            const doneCount = items.filter((it) => (habits.custom?.[it.id] ?? 0) >= it.target).length;
            const threshold = Math.max(
              1,
              Math.min(items.length, state.habitGroupThresholds?.[groupTitle] ?? items.length)
            );
            const isGroupComplete = doneCount >= threshold;
            const groupPct = Math.min(100, Math.round((doneCount / threshold) * 100));
            const groupColor = items.find((i) => i.color)?.color || theme.primary;
            return (
              <div
                key={`unified-grp-${groupTitle}`}
                className="rounded-2xl p-4 space-y-3 transition-shadow"
                style={{
                  backgroundColor: 'var(--theme-glass-strong)',
                  border: `1.5px solid ${isGroupComplete ? '#10B981' : `${groupColor}44`}`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveHabitsSubTab(`group:${groupTitle}`)}
                    className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer flex-1"
                  >
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                      style={{backgroundColor: `${groupColor}22`}}
                    >
                      📁
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm sm:text-base font-bold leading-snug break-words">
                        {groupTitle}
                      </div>
                      <div className="text-[11px] font-medium tabular-nums" style={{color: 'var(--theme-muted)'}}>
                        {isGroupComplete
                          ? isAr
                            ? `مكتملة اليوم 100% ✅ (${doneCount}/${items.length})`
                            : `100% Complete ✅ (${doneCount}/${items.length})`
                          : isAr
                            ? `الهدف اليومي: ${doneCount} من ${threshold} (إجمالي ${items.length})`
                            : `Daily goal: ${doneCount}/${threshold} (of ${items.length})`}
                      </div>
                    </div>
                  </button>
                  <span
                    className="text-xs font-extrabold px-2 py-0.5 rounded-lg tabular-nums shrink-0"
                    style={{
                      backgroundColor: isGroupComplete ? 'rgba(16,185,129,0.16)' : `${groupColor}20`,
                      color: isGroupComplete ? '#059669' : groupColor,
                    }}
                  >
                    {groupPct}%
                  </span>
                </div>

                <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{width: `${groupPct}%`, backgroundColor: isGroupComplete ? '#10B981' : groupColor}}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    <span>{isAr ? 'تُحسب 100% عند:' : 'Complete at:'}</span>
                    <select
                      value={threshold}
                      onChange={(e) => onSetHabitGroupThreshold?.(groupTitle, Number(e.target.value))}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold outline-none cursor-pointer"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    >
                      {Array.from({length: items.length}, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {isAr ? `${n} من ${items.length}` : `${n} of ${items.length}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveHabitsSubTab(`group:${groupTitle}`)}
                    className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer"
                    style={{backgroundColor: `${groupColor}1A`, color: groupColor}}
                  >
                    {isAr ? 'افتح المجموعة ←' : 'Open Group →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {unpinnedBuiltIns.length === 0 && unpinnedUngroupedCustom.length === 0 && groupedEntries.length === 0 && (
          <p className="text-xs text-center py-4" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'كل عاداتك مثبّتة في الأعلى ✨'
              : 'All habits are currently pinned above ✨'}
          </p>
        )}
      </section>
      )}

      {/* 3. Grouped / Nested Sub-Habits (Parent Habit Group Detail View) */}
      {activeHabitsSubTab.startsWith('group:') && groupedEntries.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1 flex-wrap">
            <FolderKanban className="w-4 h-4" style={{color: theme.primary}} />
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'تفاصيل مجموعة العادات' : 'Habit Group Details'}
            </h2>
            {isCrunchActive && (
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                style={{backgroundColor: 'rgba(225, 29, 72, 0.14)', color: '#E11D48'}}
              >
                {isAr ? 'مؤجلة مؤقتاً 🚨' : 'Paused 🚨'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {groupedEntries
              .filter(([groupTitle]) => `group:${groupTitle}` === activeHabitsSubTab)
              .map(([groupTitle, items]) => {
              const isCollapsed = Boolean(collapsedGroups[groupTitle]);
              const doneCount = items.filter((it) => (habits.custom?.[it.id] ?? 0) >= it.target).length;
              const threshold = Math.max(
                1,
                Math.min(items.length, state.habitGroupThresholds?.[groupTitle] ?? items.length)
              );
              const groupPct = Math.min(100, Math.round((doneCount / threshold) * 100));
              const groupColor = items.find((i) => i.color)?.color || theme.primary;

              return (
                <div
                  key={groupTitle}
                  className="glass-card rounded-3xl p-4 sm:p-5 space-y-3"
                  style={{border: `1.5px solid ${groupColor}44`}}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroupCollapsed(groupTitle)}
                    className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">📁</span>
                        <h3 className="font-display text-base sm:text-lg font-bold truncate">{groupTitle}</h3>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0"
                          style={{backgroundColor: `${groupColor}22`, color: groupColor}}
                        >
                          {doneCount} / {items.length}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                        <motion.div
                          initial={false}
                          animate={{width: `${groupPct}%`}}
                          transition={{type: 'spring', stiffness: 130, damping: 20}}
                          className="h-full rounded-full"
                          style={{backgroundColor: groupColor}}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span className="text-xs font-bold tabular-nums" style={{color: groupColor}}>{groupPct}%</span>
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" style={{color: 'var(--theme-muted)'}} />
                      ) : (
                        <ChevronUp className="w-4 h-4" style={{color: 'var(--theme-muted)'}} />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{opacity: 0, height: 0}}
                        animate={{opacity: 1, height: 'auto'}}
                        exit={{opacity: 0, height: 0}}
                        className="overflow-hidden space-y-2 pt-1"
                      >
                        {items.map((sub) => renderCustomHabitCard(sub, 'sub'))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* AI Goal-to-Habits Generator ("أهدافي") — hidden during Low-Energy Day */}
      {!isLowEnergy && (
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5" style={{color: theme.primary}} />
            {c.goalsTitle}
          </h2>
          <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
            {c.goalsSubtitle}
          </p>
        </div>

        {/* Pace Level Selector (مستوى الهمة) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
            {isAr ? 'مستوى الهمة:' : 'Pace Level:'}
          </span>
          {(
            [
              {id: 'calm' as const, emoji: '🌿', labelAr: 'هادية', labelEn: 'Calm'},
              {id: 'medium' as const, emoji: '⚖️', labelAr: 'متوسطة', labelEn: 'Balanced'},
              {id: 'high' as const, emoji: '🔥', labelAr: 'عالية', labelEn: 'Ambitious'},
            ]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setGoalPace(p.id)}
              className="min-h-[32px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              style={{
                backgroundColor: goalPace === p.id ? theme.primary : 'var(--theme-soft)',
                color: goalPace === p.id ? theme.onPrimary : 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              <span>{p.emoji}</span>
              <span>{isAr ? p.labelAr : p.labelEn}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerateGoalHabits} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder={c.goalPlaceholder}
            className="flex-1 min-h-[46px] rounded-2xl px-4 text-sm outline-none"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          />
          <button
            type="submit"
            disabled={!goalInput.trim() || goalBusy}
            className="min-h-[46px] px-5 rounded-2xl text-sm font-semibold theme-btn-primary flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-55"
          >
            {goalBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{goalBusy ? c.generatingHabits : c.generateHabitsBtn}</span>
          </button>
        </form>

        {goalError && <p className="text-xs text-rose-600 dark:text-rose-300">{goalError}</p>}

        {state.goals.length > 0 && (
          <div className="space-y-3">
            {state.goals.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl p-4 space-y-3"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold">{g.title}</div>
                    {g.encouragement && (
                      <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
                        {g.encouragement}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {g.suggestedHabits.some((sh) => !sh.added) && (
                      <button
                        type="button"
                        onClick={() => {
                          onAddAllGoalHabits(g.id);
                          burst();
                        }}
                        className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-bold theme-btn-primary flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <FolderKanban className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة الكل كمجموعة' : 'Add all as group'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      className="p-1.5 opacity-55 hover:opacity-100 cursor-pointer"
                      aria-label={c.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {g.suggestedHabits.map((sh, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl p-2.5 flex items-center justify-between gap-2 transition-all"
                      style={{
                        backgroundColor: sh.added ? theme.primary : 'var(--theme-glass-strong)',
                        color: sh.added ? theme.onPrimary : 'var(--theme-ink)',
                        opacity: sh.added ? 0.72 : 1,
                      }}
                    >
                      <button
                        type="button"
                        disabled={sh.added}
                        onClick={() => {
                          onAdoptGoalHabit(g.id, idx, sh);
                          burst();
                        }}
                        className="flex-1 min-w-0 flex items-center gap-2 text-start cursor-pointer disabled:cursor-default"
                      >
                        <span className="text-lg shrink-0">{sh.emoji}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {isAr ? sh.nameAr : sh.nameEn}
                          </div>
                          <div className="text-[10px] opacity-80 tabular-nums">
                            ⚡ {sh.target} · 🌙 {sh.lowEnergyTarget ?? Math.max(1, Math.ceil(sh.target / 2))} {isAr ? sh.unitAr : sh.unitEn} ·{' '}
                            {sh.frequency === 'weekly'
                              ? (isAr ? 'أسبوعي' : 'weekly')
                              : (isAr ? 'يومي' : 'daily')}
                            {sh.estimatedMinutes ? ` · ⏱️ ${sh.estimatedMinutes}د` : ''}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {!sh.added && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSuggestedHabit({
                                goalId: g.id,
                                idx,
                                draft: {
                                  ...sh,
                                  lowEnergyTarget:
                                    sh.lowEnergyTarget ?? Math.max(1, Math.ceil((sh.target || 1) / 2)),
                                },
                              })
                            }
                            aria-label={isAr ? 'تعديل قبل الإضافة' : 'Edit before adding'}
                            title={isAr ? 'تعديل التفاصيل قبل الإضافة' : 'Edit before adding'}
                            className="w-7 h-7 rounded-lg flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer transition-opacity"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={sh.added}
                          onClick={() => {
                            onAdoptGoalHabit(g.id, idx, sh);
                            burst();
                          }}
                          aria-label={sh.added ? (isAr ? 'تمت الإضافة' : 'Added') : (isAr ? 'إضافة العادة' : 'Add habit')}
                          className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer disabled:cursor-default"
                        >
                          {sh.added ? <Check className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Main 2-Column Split: Daily Agenda & Today's Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="glass-card rounded-3xl p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{c.agenda}</h2>
            <button
              type="button"
              onClick={() => setShowEventModal(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
            >
              <Plus className="w-4 h-4" />
              {c.addEvent}
            </button>
          </div>

          {todayEvents.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? state.arabicTone === 'msa'
                  ? isF
                    ? 'يومكِ فارغ وجاهز لإنجازاتكِ.. أضيفي أول مهمة أو تحدثي معي ✨'
                    : 'يومك فارغ وجاهز لإنجازاتك.. أضف أول مهمة أو تحدث معي ✨'
                  : isF
                    ? 'لسه مفيش حاجة هنا النهاردة.. ضيفي أول مهمة أو قوليلي اللي في بالك ✨'
                    : 'لسه مفيش حاجة هنا النهاردة.. ضيف أول مهمة أو قولي اللي في بالك ✨'
                : 'Your day is wide open and ready for wins — add your first task or tap the mic ✨'}
            </p>
          ) : (
            <ul className="divide-y" style={{borderColor: 'var(--theme-hairline)'}}>
              {todayEvents.map((ev) => {
                const cat = CATEGORY_LABEL[ev.category] || CATEGORY_LABEL.personal;
                const doneToday = isEventCompletedOnDate(ev, todayISO);
                return (
                  <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleEvent(ev.id, todayISO)}
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: doneToday ? theme.primary : 'var(--theme-soft)',
                        color: doneToday ? theme.onPrimary : theme.primary,
                      }}
                    >
                      {doneToday ? <Check className="w-4 h-4" /> : <span className="text-base">{cat.icon}</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <input
                          type="text"
                          value={ev.title}
                          onChange={(e) => onUpdateEventTitle(ev.id, e.target.value)}
                          aria-label={isAr ? 'تعديل عنوان الموعد' : 'Edit event title'}
                          className={`flex-1 min-w-0 bg-transparent text-sm font-semibold outline-none rounded-lg px-1 py-0.5 focus:bg-black/5 dark:focus:bg-white/10 ${
                            doneToday ? 'line-through opacity-55' : ''
                          }`}
                        />
                        {ev.isRecurring && (
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-md shrink-0 font-medium"
                            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
                            title={isAr ? 'موعد أسبوعي متكرر' : 'Recurring weekly'}
                          >
                            🔄
                          </span>
                        )}
                      </div>
                      <div className="text-xs tabular-nums flex items-center flex-wrap gap-1" style={{color: 'var(--theme-muted)'}}>
                        <Clock className="w-3 h-3 opacity-70" />
                        <span>{ev.time}</span>
                        <span aria-hidden="true">·</span>
                        <span style={{color: cat.color}}>{isAr ? cat.ar : cat.en}</span>
                        {ev.isRecurring && ev.daysOfWeek && ev.daysOfWeek.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[11px] opacity-80">
                              {ev.daysOfWeek
                                .map((d) => {
                                  const chip = WEEKDAY_CHIPS.find((w) => w.jsDay === d);
                                  return chip ? (isAr ? chip.ar : chip.en) : '';
                                })
                                .filter(Boolean)
                                .join('، ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadEventAsIcs(ev, todayISO)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                      title={isAr ? 'أضف لتقويم الهاتف (.ics)' : 'Add to phone calendar (.ics)'}
                      aria-label={isAr ? 'أضف لتقويم الهاتف' : 'Add to phone calendar'}
                    >
                      <CalendarPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={c.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="lg:col-span-6 space-y-5">
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold">{c.journal}</h2>
                {state.calendarStickers?.[todayISO] && (
                  <span className="text-xl leading-none" title={isAr ? 'ستيكر النهاردة' : "Today's sticker"}>
                    {state.calendarStickers[todayISO]}
                  </span>
                )}
              </div>
              {onSetCalendarSticker && (
                <button
                  type="button"
                  onClick={() => setShowTodayStickerPicker((v) => !v)}
                  className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
                >
                  {showTodayStickerPicker
                    ? isAr ? 'إغلاق' : 'Done'
                    : isAr ? 'ستيكر اليوم ✨' : 'Stamp Day ✨'}
                </button>
              )}
            </div>
            {showTodayStickerPicker && onSetCalendarSticker && (
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
                {(unlockedStickers || ['✨', '💛', '🌸', '☀️', '🍀']).map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onSetCalendarSticker(todayISO, emoji);
                      setShowTodayStickerPicker(false);
                    }}
                    className="w-8 h-8 rounded-xl text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-90"
                    style={{
                      backgroundColor:
                        state.calendarStickers?.[todayISO] === emoji
                          ? theme.primary
                          : 'var(--theme-glass-strong)',
                    }}
                  >
                    {emoji}
                  </button>
                ))}
                {state.calendarStickers?.[todayISO] && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetCalendarSticker(todayISO, undefined);
                      setShowTodayStickerPicker(false);
                    }}
                    className="px-2 h-8 rounded-xl text-[10px] font-semibold text-rose-500 cursor-pointer"
                    style={{backgroundColor: 'var(--theme-glass-strong)'}}
                  >
                    {isAr ? 'مسح' : 'Clear'}
                  </button>
                )}
              </div>
            )}
            {todayJournal.length === 0 ? (
              <p className="text-sm py-5 text-center" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? isF
                    ? 'يومياتك مستنية أول كلمة.. احكيلي يومك بالمايك أو جربي جملة الأمان ✨'
                    : 'يومياتك مستنية أول كلمة.. احكيلي يومك بالمايك أو جرب جملة الأمان ✨'
                  : 'Your journal is ready for its first note — tap the mic or try a Safe Sentence ✨'}
              </p>
            ) : (
              <div className="space-y-3">
                {todayJournal.map((j) => (
                  <div key={j.id} className="rounded-2xl p-3.5 text-sm leading-relaxed" style={{backgroundColor: 'var(--theme-soft)'}}>
                    <div className="flex items-center gap-2 text-xs mb-1.5" style={{color: 'var(--theme-muted)'}}>
                      <span>{j.moodEmoji}</span>
                      <span>
                        {j.isExcuse
                          ? (isAr ? 'عذر تجميد السلسلة' : 'Streak Freeze Note')
                          : j.source === 'voice'
                            ? (isAr ? 'ملاحظة صوتية' : 'Voice Note')
                            : (isAr ? 'يوميات' : 'Journal')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(j.createdAt).toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p>{j.text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {isF && state.enabledModules.cycleTracker && state.cycle.enabled && (
            <section className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold">{c.cycleTracker}</h2>
                  <p className="text-xs mt-0.5 tabular-nums" style={{color: 'var(--theme-muted)'}}>
                    {c.cycleDay} {cycleInfo.cycleDay} / {state.cycle.cycleLength}
                  </p>
                </div>
                <span className="text-[11px] font-medium" style={{color: cycleInfo.isRestSuggested ? theme.primary : 'var(--theme-muted)'}}>
                  {cycleInfo.isRestSuggested
                    ? isAr
                      ? '🌸 تم اقتراح وضع الطاقة المنخفضة بالأعلى'
                      : '🌸 Low-Energy Mode suggested above'
                    : isAr
                      ? 'مرتبط بوضع الطاقة المنخفضة'
                      : 'Synced with Low-Energy Mode'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateCycle({energyLevel: {...state.cycle.energyLevel, [todayISO]: lvl}})}
                    className="flex-1 min-h-[40px] rounded-xl text-xs font-bold tabular-nums"
                    style={{
                      backgroundColor: (state.cycle.energyLevel[todayISO] ?? 4) === lvl ? theme.primary : 'var(--theme-soft)',
                      color: (state.cycle.energyLevel[todayISO] ?? 4) === lvl ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {CYCLE_SYMPTOMS.map((sym) => {
                  const list = state.cycle.symptoms[todayISO] ?? [];
                  const active = list.includes(sym.id);
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => {
                        const next = active ? list.filter((s) => s !== sym.id) : [...list, sym.id];
                        onUpdateCycle({symptoms: {...state.cycle.symptoms, [todayISO]: next}});
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium"
                      style={{
                        backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                        color: active ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? sym.labelAr : sym.labelEn}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Dedicated Excuses Log (kept completely separate from Journal!) */}
      {(activeHabitsSubTab === 'excuses' || (state.freezeExcuses || []).length > 0) && (
        <section
          className="glass-card rounded-3xl p-5 space-y-3.5"
          style={
            activeHabitsSubTab === 'excuses'
              ? {border: `1.5px solid rgba(${theme.primaryRgb}, 0.38)`}
              : undefined
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <span>❄️</span>
                <span>{isAr ? 'سجل الأعذار وتجميد الستريك' : 'Excuses & Freeze Log'}</span>
              </h2>
              <p className="text-[11px] mt-0.5" style={{color: 'var(--theme-muted)'}}>
                {isAr
                  ? 'محفوظ هنا منفصل عن الجورنال عشان يومياتك تفضل نظيفة، وتظهر إحصائياته في التحليلات 📊'
                  : 'Kept separate from your Journal so diary pages stay clean and power real stats 📊'}
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-xl text-xs font-bold tabular-nums"
              style={{backgroundColor: 'var(--theme-soft)', color: theme.primary}}
            >
              {state.freezeExcuses.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setExcuseFilter('all')}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer"
              style={{
                backgroundColor: excuseFilter === 'all' ? theme.primary : 'var(--theme-soft)',
                color: excuseFilter === 'all' ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            {EXCUSE_CATEGORIES.map((cat) => {
              const active = excuseFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setExcuseFilter(cat.id)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold shrink-0 cursor-pointer flex items-center gap-1"
                  style={{
                    backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                    color: active ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span>{cat.emoji}</span>
                  <span>{isAr ? cat.ar : cat.en}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 max-h-[260px] overflow-y-auto pe-1">
            {state.freezeExcuses
              .filter((ex) => excuseFilter === 'all' || (ex.category || 'other') === excuseFilter)
              .slice()
              .reverse()
              .map((ex) => {
                const catMeta = EXCUSE_CATEGORIES.find((cItem) => cItem.id === (ex.category || 'other')) || EXCUSE_CATEGORIES[EXCUSE_CATEGORIES.length - 1];
                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2.5"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className="px-2 py-0.5 rounded-lg font-bold"
                          style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`, color: theme.primary}}
                        >
                          {catMeta.emoji} {isAr ? catMeta.ar : catMeta.en}
                        </span>
                        {ex.habitLabel && (
                          <span className="px-2 py-0.5 rounded-lg font-semibold bg-white/60 dark:bg-black/25">
                            {ex.habitEmoji || '❄️'} {ex.habitLabel}
                          </span>
                        )}
                        <span className="tabular-nums opacity-65">{ex.date}</span>
                      </div>
                      <p className="text-xs leading-relaxed">{ex.reason}</p>
                    </div>
                    {onDeleteExcuse && (
                      <button
                        type="button"
                        onClick={() => onDeleteExcuse(ex.id)}
                        className="p-1.5 opacity-55 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0"
                        aria-label={c.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            {(state.freezeExcuses || []).length === 0 && (
              <div
                className="rounded-2xl px-4 py-6 text-center text-xs space-y-1"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}
              >
                <div className="text-2xl">❄️</div>
                <div className="font-bold" style={{color: 'var(--theme-ink)'}}>
                  {isAr ? 'مفيش أعذار مسجلة لحد دلوقتي!' : 'No excuses logged yet!'}
                </div>
                <p>
                  {isAr
                    ? 'لما تجمّد عادة بعذر، هيتسجل هنا تلقائي ويظهر في التحليلات 📊'
                    : 'Whenever you freeze a habit with a reason, it appears here automatically 📊'}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Subtle Optional Shortcut to Try Something New (in Self tab) */}
      {state.enabledModules.tryNewChallenges && onOpenTryNew && (
        <button
          type="button"
          onClick={onOpenTryNew}
          className="w-full glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-start cursor-pointer transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg shrink-0" aria-hidden="true">🎲</span>
            <span className="text-xs sm:text-sm font-semibold truncate">
              {isAr ? 'نفسك في تحدي خفيف أو تجربة عادة جديدة؟' : 'Up for a mini-challenge or 7-day habit trial?'}
            </span>
          </div>
          <span
            className="text-xs font-bold whitespace-nowrap shrink-0 px-3 py-1 rounded-xl"
            style={{backgroundColor: theme.primary, color: theme.onPrimary}}
          >
            {isAr
              ? state.activeChallenges.length > 0
                ? `جرّب (${state.activeChallenges.length})`
                : 'جرّب ✨'
              : state.activeChallenges.length > 0
                ? `Try (${state.activeChallenges.length})`
                : 'Try ✨'}
          </span>
        </button>
      )}

      {/* Modal: Scheduled Rest / Vacation Mode */}
      <ModalPortal open={showVacationModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowVacationModal(false)}
        >
          <motion.div
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold flex items-center gap-2">
                    <span>🏖️</span>
                    <span>{isAr ? 'وضع الراحة والإجازات المجدولة' : 'Scheduled Rest & Vacation'}</span>
                  </h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? 'خلال أيام الإجازة المجدولة تظل سلسلتك محمية تلقائياً وتُخفّف أهدافك اليومية بلطف.'
                      : 'During scheduled rest dates, your streak is automatically protected and daily goals pause gently.'}
                  </p>
                </div>
                <button type="button" onClick={() => setShowVacationModal(false)} className="p-2 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddVacation({
                    label: vacLabel.trim() || (isAr ? 'إجازة / سفر' : 'Vacation'),
                    startDate: vacStart,
                    endDate: vacEnd,
                  });
                  setVacLabel(isAr ? 'إجازة / سفر' : 'Vacation / Rest');
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={vacLabel}
                  onChange={(e) => setVacLabel(e.target.value)}
                  placeholder={isAr ? 'مثلاً: إجازة / سفر / راحة بعد امتحانات' : 'e.g., Trip, Holiday, Recovery'}
                  className="w-full min-h-[42px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'من تاريخ' : 'Start date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={vacStart}
                      onChange={(e) => {
                        setVacStart(e.target.value);
                        if (e.target.value > vacEnd) setVacEnd(e.target.value);
                      }}
                      className="w-full min-h-[40px] rounded-xl px-2.5 text-xs tabular-nums outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'إلى تاريخ' : 'End date'}
                    </label>
                    <input
                      type="date"
                      required
                      value={vacEnd}
                      min={vacStart}
                      onChange={(e) => setVacEnd(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl px-2.5 text-xs tabular-nums outline-none"
                      style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'حفظ فترة الراحة 🏖️' : 'Save Rest Period 🏖️'}
                </button>
              </form>

              {(state.vacationPeriods || []).length > 0 && (
                <div className="space-y-2 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
                  <div className="text-xs font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الإجازات المجدولة:' : 'Scheduled periods:'}
                  </div>
                  {(state.vacationPeriods || []).map((vp) => (
                    <div
                      key={vp.id}
                      className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">🏖️ {vp.label}</div>
                        <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                          {vp.startDate} → {vp.endDate}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteVacation(vp.id)}
                        className="p-1.5 opacity-60 hover:opacity-100 cursor-pointer"
                        aria-label={c.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Modal: Categorized Custom Habit Creator / Editor */}
      <ModalPortal open={showHabitModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowHabitModal(false)}
        >
          <motion.form
            onSubmit={submitCustomHabit}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">
                  {editingHabitId ? c.editHabit : c.addHabit}
                </h3>
                <button type="button" onClick={() => setShowHabitModal(false)} className="p-2">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Live Habit Preview Card */}
              {(() => {
                const prevAccent = habitColor || theme.primary;
                const prevRgb = hexToRgbTuple(prevAccent);
                const prevPct = 65;
                return (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'معاينة مباشرة لشكل عادتك ✨' : 'Live Preview ✨'}
                    </span>
                    <div
                      className="relative overflow-hidden rounded-2xl p-3.5"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        border: `1.5px solid rgba(${prevRgb}, 0.45)`,
                        boxShadow: habitStyle === 'glow' ? `0 0 18px rgba(${prevRgb}, 0.38)` : 'none',
                      }}
                    >
                      {habitStyle === 'fill' && (
                        <div
                          className="absolute inset-y-0 start-0 opacity-25 pointer-events-none transition-all duration-300"
                          style={{width: `${prevPct}%`, backgroundColor: prevAccent}}
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3">
                        {habitStyle === 'ring' ? (
                          <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
                              <circle cx="22" cy="22" r="18" fill="none" stroke="var(--theme-hairline)" strokeWidth="4" />
                              <circle
                                cx="22"
                                cy="22"
                                r="18"
                                fill="none"
                                stroke={prevAccent}
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 18}
                                strokeDashoffset={2 * Math.PI * 18 * (1 - prevPct / 100)}
                              />
                            </svg>
                            <span className="absolute text-lg">{habitEmoji}</span>
                          </div>
                        ) : habitStyle === 'chart' ? (
                          <div className="w-11 h-11 rounded-xl flex flex-col items-center justify-end gap-0.5 p-1.5 shrink-0" style={{backgroundColor: 'var(--theme-glass-strong)'}}>
                            <div className="flex items-end gap-0.5 w-full h-5 justify-center">
                              {[0.25, 0.5, 0.75, 1].map((step, bi) => (
                                <span
                                  key={bi}
                                  className="w-1.5 rounded-t-sm"
                                  style={{
                                    height: `${35 + bi * 22}%`,
                                    backgroundColor: bi < 3 ? prevAccent : 'var(--theme-hairline)',
                                  }}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] leading-none">{habitEmoji}</span>
                          </div>
                        ) : (
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                            style={{
                              backgroundColor: prevAccent,
                              color: getContrastingTextColor(prevAccent),
                              boxShadow: `0 0 16px rgba(${prevRgb}, 0.55)`,
                            }}
                          >
                            {habitEmoji}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {habitName.trim() || (isAr ? 'اسم عادتك الجديدة' : 'Your new habit')}
                          </div>
                          <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                            {Math.max(1, Math.round(habitTarget * 0.65))} / {Math.max(1, habitTarget)} {habitUnit || (isAr ? 'مرة' : 'time')} · {prevPct}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-1">
                <input
                  type="text"
                  required
                  value={habitName}
                  onChange={(e) => setHabitName(e.target.value)}
                  placeholder={isAr ? 'اسم مختصر (1–2 كلمة، مثل: قراءة، إطالة)' : 'Short title (1–2 words, e.g., Stretch, Read)'}
                  className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                <p className="text-[10px] px-1" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'نصيحة: اكتب اسم قصير (كلمة أو كلمتين) مع الأيقونة عشان البطاقة تبقى واضحة ومقروءة دائماً ✨'
                    : 'Tip: Use a concise 1–2 word keyword with an icon so cards stay crisp and never truncate ✨'}
                </p>
              </div>

              {/* Optional Parent Habit Group */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <FolderKanban className="w-3.5 h-3.5" style={{color: theme.primary}} />
                  <span>{isAr ? 'مجموعة العادة (اختياري — مثل: عادات الصيني 🇨🇳)' : 'Parent Habit Group (optional)'}</span>
                </label>
                <input
                  type="text"
                  value={habitGroup}
                  onChange={(e) => setHabitGroup(e.target.value)}
                  placeholder={isAr ? 'اكتب اسم مجموعة لتجميع العادات المرتبطة...' : 'e.g., Chinese Study 🇨🇳'}
                  className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
                {existingGroupNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {existingGroupNames.map((gn) => (
                      <button
                        key={gn}
                        type="button"
                        onClick={() => setHabitGroup(habitGroup === gn ? '' : gn)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: habitGroup === gn ? theme.primary : 'var(--theme-soft)',
                          color: habitGroup === gn ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        📁 {gn}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Categorized Icon Picker */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {HABIT_EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEmojiCatId(cat.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: emojiCatId === cat.id ? theme.primary : 'var(--theme-soft)',
                        color: emojiCatId === cat.id ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? cat.labelAr : cat.labelEn}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {activeEmojiCategory.emojis.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setHabitEmoji(em)}
                      className="h-10 rounded-xl text-xl flex items-center justify-center"
                      style={{
                        backgroundColor: habitEmoji === em ? theme.primary : 'var(--theme-soft)',
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dream Emojis quick strip (if user set a dream in Onboarding/Settings) */}
              {Array.isArray(state.dreamEmojis) && state.dreamEmojis.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'إيموجي حلمك:' : 'Dream emojis:'}
                  </span>
                  {state.dreamEmojis.map((em) => (
                    <button
                      key={`dr-${em}`}
                      type="button"
                      onClick={() => setHabitEmoji(em)}
                      className="h-8 w-8 rounded-lg text-base flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: habitEmoji === em ? theme.primary : 'var(--theme-soft)',
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {/* Dual Targets (Normal Day vs Low-Energy Day) & Unit */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? '⚡ الهمة العادية' : '⚡ Normal day'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={habitTarget}
                    onChange={(e) => {
                      const next = Math.max(1, Number(e.target.value) || 1);
                      setHabitTarget(next);
                      setHabitLowTarget((prev) => Math.min(prev, next));
                    }}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? '🌙 اليوم الصعب' : '🌙 Low-energy'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, habitTarget)}
                    value={habitLowTarget}
                    onChange={(e) => setHabitLowTarget(Math.max(1, Math.min(Math.max(1, habitTarget), Number(e.target.value) || 1)))}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الوحدة' : 'Unit'}
                  </label>
                  <input
                    type="text"
                    value={habitUnit}
                    onChange={(e) => setHabitUnit(e.target.value)}
                    placeholder={isAr ? 'مرة / د' : 'times'}
                    className="w-full min-h-[42px] rounded-xl px-2.5 text-sm outline-none"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  />
                </div>
              </div>

              {/* Estimated Duration in Minutes (for "10-Min Quick ⚡" filter) */}
              {(() => {
                const autoEst = estimateCustomHabitMinutes({
                  nameAr: habitName,
                  nameEn: habitName,
                  target: habitTarget,
                  unitAr: habitUnit,
                  unitEn: habitUnit,
                });
                return (
                  <div className="flex items-center justify-between gap-3 rounded-xl px-3 py-2" style={{backgroundColor: 'var(--theme-soft)'}}>
                    <div className="min-w-0">
                      <label className="text-[11px] font-semibold block" style={{color: 'var(--theme-ink)'}}>
                        {isAr ? '⏱️ المدة المتوقعة (دقائق)' : '⏱️ Est. duration (min)'}
                      </label>
                      <p className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                        {isAr
                          ? `تقدير تلقائي: ~${autoEst} دقيقة (تظهر في «معايا 10 دقايق ⚡» لو ≤ 10 د)`
                          : `Auto estimate: ~${autoEst} min (shown in 10-Min Quick ⚡ if ≤10m)`}
                      </p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={habitEstMinutes}
                      onChange={(e) => setHabitEstMinutes(e.target.value)}
                      placeholder={String(autoEst)}
                      className="w-20 min-h-[38px] rounded-xl px-2.5 text-sm text-center tabular-nums outline-none shrink-0"
                      style={{
                        backgroundColor: 'var(--theme-glass-strong)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                  </div>
                );
              })()}

              {/* Custom Habit Color Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'لون العادة (يظهر في الأسبوعي وسنتي)' : 'Habit color (Weekly & Year views)'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHabitColor('')}
                    className="h-8 px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: !habitColor ? theme.primary : 'var(--theme-soft)',
                      color: !habitColor ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {isAr ? 'تلقائي' : 'Auto'}
                  </button>
                  {HABIT_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setHabitColor(hex)}
                      className="w-8 h-8 rounded-xl cursor-pointer transition-transform hover:scale-110"
                      style={{
                        backgroundColor: hex,
                        outline: habitColor === hex ? '2.5px solid var(--theme-ink)' : 'none',
                        outlineOffset: '2px',
                      }}
                      aria-label={hex}
                    />
                  ))}
                  <label
                    className="w-8 h-8 rounded-xl overflow-hidden cursor-pointer flex items-center justify-center"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                    title={isAr ? 'لون مخصص' : 'Custom color'}
                  >
                    <input
                      type="color"
                      value={habitColor || theme.primary}
                      onChange={(e) => setHabitColor(e.target.value)}
                      className="w-10 h-10 -m-1 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Progress Style Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'شكل التقدم البصري' : 'Progress visual style'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['ring', 'fill', 'chart', 'glow'] as HabitProgressStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setHabitStyle(st)}
                      className="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: habitStyle === st ? (habitColor || theme.primary) : 'var(--theme-soft)',
                        color: habitStyle === st ? getContrastingTextColor(habitColor || theme.primary) : 'var(--theme-ink)',
                      }}
                    >
                      {st === 'ring'
                        ? (isAr ? 'دائرة' : 'Ring')
                        : st === 'fill'
                          ? (isAr ? 'مدرج' : 'Fill')
                          : st === 'chart'
                            ? (isAr ? 'مخطط' : 'Chart')
                            : (isAr ? 'توهج' : 'Glow')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tiny Habit Recipe Builder Wizard (وصفة العادة الصغيرة) */}
              <div
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: useTinyRecipe ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setUseTinyRecipe((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" style={{color: theme.primary}} />
                      <span>{isAr ? 'وصفة العادة الصغيرة (اختياري)' : 'Tiny Habit Recipe Builder (optional)'}</span>
                    </div>
                    <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr
                        ? 'بعد أن [عادة] ← سأقوم بـ [خطوة < دقيقتين] ← أحتفل بـ [مكافأة]'
                        : 'After [anchor] → I will [2-min step] → celebrate with [reward]'}
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: useTinyRecipe ? theme.primary : 'var(--theme-glass-strong)',
                      color: useTinyRecipe ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {useTinyRecipe ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'فتح' : 'Open')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {useTinyRecipe && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden space-y-2 pt-1"
                    >
                      <input
                        type="text"
                        value={recipeAnchor}
                        onChange={(e) => setRecipeAnchor(e.target.value)}
                        placeholder={isAr ? 'بعد أن... (مثلاً: أشرب قهوتي)' : 'After I... (e.g., drink my coffee)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />
                      <div className="flex flex-wrap gap-1">
                        {(isAr
                          ? ['أصحى من النوم', 'أشرب قهوتي', 'أخلص صلاة', 'أقفل اللابتوب']
                          : ['wake up', 'brew coffee', 'finish lunch', 'close laptop']
                        ).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setRecipeAnchor(chip)}
                            className="px-2 py-0.5 rounded-lg text-[10px] cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-muted)'}}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        value={recipeMicro}
                        onChange={(e) => {
                          setRecipeMicro(e.target.value);
                          if (!habitName.trim()) setHabitName(e.target.value);
                        }}
                        placeholder={isAr ? 'سأقوم بـ... (خطوة أقل من دقيقتين)' : 'I will... (under 2-minute micro-step)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />

                      <input
                        type="text"
                        value={recipeCelebration}
                        onChange={(e) => setRecipeCelebration(e.target.value)}
                        placeholder={isAr ? 'ثم أحتفل بـ... (مكافأة لحظية)' : 'Then celebrate with... (instant reward)'}
                        className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                        style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                      />
                      <div className="flex flex-wrap gap-1">
                        {(isAr
                          ? ['ابتسامة + نفس عميق', 'أقول لنفسي عاش!', 'أرسم نجمة']
                          : ['big smile + breath', 'quiet "yes!"', 'tiny stretch']
                        ).map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setRecipeCelebration(chip)}
                            className="px-2 py-0.5 rounded-lg text-[10px] cursor-pointer"
                            style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-muted)'}}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      {(recipeAnchor || recipeMicro || recipeCelebration) && (
                        <div
                          className="rounded-xl p-2.5 text-[11px] font-medium leading-relaxed"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        >
                          {isAr
                            ? `«بعد أن ${recipeAnchor || '...'}، سأقوم بـ ${recipeMicro || '...'}، ثم أحتفل بـ ${recipeCelebration || '...'}»`
                            : `“After I ${recipeAnchor || '...'}, I will ${recipeMicro || '...'}, then celebrate with ${recipeCelebration || '...'}”`}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Optional Cumulative Impact Forecast (1w / 2w / 1m / 1y) */}
              <div
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <span>📈</span>
                    <span>{isAr ? 'الأثر التراكمي للعادة (اختياري)' : 'Cumulative Impact Forecast (optional)'}</span>
                  </span>
                  <button
                    type="button"
                    disabled={modalImpactBusy || !habitName.trim()}
                    onClick={async () => {
                      setModalImpactBusy(true);
                      const pred = await requestHabitImpactAi(
                        habitName.trim(),
                        Math.max(1, habitTarget),
                        habitUnit.trim() || (isAr ? 'مرة' : 'time')
                      );
                      if (pred) {
                        setHabitImpact1w(pred.week1);
                        setHabitImpact2w(pred.week2);
                        setHabitImpact1m(pred.month1);
                        setHabitImpact1y(pred.year1);
                      }
                      setModalImpactBusy(false);
                    }}
                    className="min-h-[28px] px-2.5 rounded-xl text-[10px] font-bold theme-btn-primary flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {modalImpactBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    <span>{isAr ? 'توقع بالـ AI ✨' : 'Predict AI ✨'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={habitImpact1w}
                    onChange={(e) => setHabitImpact1w(e.target.value)}
                    placeholder={isAr ? 'بعد أسبوع...' : 'After 1 week...'}
                    className="min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                  <input
                    type="text"
                    value={habitImpact2w}
                    onChange={(e) => setHabitImpact2w(e.target.value)}
                    placeholder={isAr ? 'بعد أسبوعين...' : 'After 2 weeks...'}
                    className="min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                  <input
                    type="text"
                    value={habitImpact1m}
                    onChange={(e) => setHabitImpact1m(e.target.value)}
                    placeholder={isAr ? 'بعد شهر...' : 'After 1 month...'}
                    className="min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                  <input
                    type="text"
                    value={habitImpact1y}
                    onChange={(e) => setHabitImpact1y(e.target.value)}
                    placeholder={isAr ? 'بعد سنة...' : 'After 1 year...'}
                    className="min-h-[34px] rounded-xl px-2.5 text-[11px] outline-none"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                  />
                </div>
              </div>

              {/* Custom Reminder Section (تخصيص الإشعار) */}
              <div
                className="rounded-2xl p-3.5 space-y-2.5"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: reminderEnabled ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setReminderEnabled((prev) => {
                      const next = !prev;
                      if (next && !reminderMessage.trim()) {
                        const title = habitName.trim() || recipeMicro.trim();
                        setReminderMessage(buildReminderPresetMessage(reminderVibe, title, isAr, isF));
                      }
                      return next;
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" style={{color: theme.primary}} />
                      <span>{isAr ? 'تخصيص الإشعار (Custom Reminder)' : 'Custom Reminder'}</span>
                    </div>
                    <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      {isAr
                        ? state.arabicTone === 'msa'
                          ? 'اختر الوقت واكتب رسالتك أو اختر أسلوب التنبيه'
                          : isF
                            ? 'اختاري الوقت واكتبي رسالتك أو اختاري أسلوب التنبيه'
                            : 'اختار الوقت واكتب رسالتك أو اختار أسلوب التنبيه'
                        : 'Set a time and pick your reminder message & vibe'}
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: reminderEnabled ? theme.primary : 'var(--theme-glass-strong)',
                      color: reminderEnabled ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {reminderEnabled ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'إيقاف' : 'Off')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {reminderEnabled && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden space-y-2.5 pt-1"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <label className="text-[11px] font-medium shrink-0" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'وقت التذكير' : 'Reminder time'}
                        </label>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="min-h-[38px] rounded-xl px-3 text-xs tabular-nums outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'نبرة الرسالة (اختيار سريع)' : 'Quick tone presets'}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {REMINDER_VIBES.map((v) => {
                            const active = reminderVibe === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectReminderVibe(v.id)}
                                className="min-h-[36px] rounded-xl px-2 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                                style={{
                                  backgroundColor: active ? theme.primary : 'var(--theme-glass-strong)',
                                  color: active ? theme.onPrimary : 'var(--theme-ink)',
                                }}
                              >
                                <span>{v.emoji}</span>
                                <span>{isAr ? v.labelAr : v.labelEn}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium block" style={{color: 'var(--theme-muted)'}}>
                          {isAr ? 'رسالة الإشعار الأساسية' : 'Primary notification message'}
                        </label>
                        <input
                          type="text"
                          value={reminderMessage}
                          onChange={(e) => setReminderMessage(e.target.value)}
                          placeholder={
                            isAr
                              ? 'اكتب رسالتك الأساسية (مثلاً: يلا يا بطل 💪 أو وقت وردك ✨)'
                              : 'Primary message (e.g., You got this 💪)'
                          }
                          className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-medium block" style={{color: 'var(--theme-muted)'}}>
                          {isAr
                            ? 'رسالة إشعار بديلة (اختياري لكسر الملل)'
                            : 'Alternative message (optional — rotates randomly)'}
                        </label>
                        <input
                          type="text"
                          value={reminderMessageAlt}
                          onChange={(e) => setReminderMessageAlt(e.target.value)}
                          placeholder={
                            isAr
                              ? 'رسالة ثانية مختلفة عشان الإشعار يبدّل بينهم عشوائياً 🎲'
                              : 'Optional 2nd message so reminders alternate randomly 🎲'
                          }
                          className="w-full min-h-[40px] rounded-xl px-3 text-xs outline-none"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleTestHabitReminder}
                          className="min-h-[32px] px-3 rounded-lg text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                          style={{backgroundColor: 'var(--theme-glass-strong)', color: theme.primary}}
                        >
                          <Bell className="w-3 h-3" />
                          <span>{isAr ? 'تجربة الإشعار' : 'Test notification'}</span>
                        </button>
                        {reminderTestMsg && (
                          <span className="text-[10px] font-medium" style={{color: theme.primary}}>
                            {reminderTestMsg}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHabitModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary">
                  {editingHabitId ? c.save : c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal: Add Dynamic Supplement / Medication */}
      <ModalPortal open={showSuppModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowSuppModal(false)}
        >
          <motion.form
            onSubmit={submitSupplement}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-sm space-y-4`}
          >
              <h3 className="font-display text-xl font-bold">{c.addSupplement}</h3>
              <input
                type="text"
                required
                value={suppName}
                onChange={(e) => setSuppName(e.target.value)}
                placeholder={isAr ? 'اسم الدواء أو الفيتامين' : 'Supplement or medication name'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <input
                type="text"
                value={suppDose}
                onChange={(e) => setSuppDose(e.target.value)}
                placeholder={isAr ? 'الجرعة (مثلاً: 1 قرص / 500mg)' : 'Dose (e.g., 1 pill / 500mg)'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {PILL_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setSuppEmoji(em)}
                    className="w-9 h-9 rounded-xl text-lg flex items-center justify-center"
                    style={{backgroundColor: suppEmoji === em ? theme.primary : 'var(--theme-soft)'}}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {PILL_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSuppColor(col)}
                    className="w-8 h-8 rounded-full transition-transform active:scale-90"
                    style={{
                      backgroundColor: col,
                      outline: suppColor === col ? '3px solid var(--theme-ink)' : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setShowSuppModal(false)} className="min-h-[44px] px-4 rounded-2xl text-sm" style={{backgroundColor: 'var(--theme-soft)'}}>
                  {c.cancel}
                </button>
                <button type="submit" className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary">
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal: Conditional Streak Freeze */}
      <ModalPortal open={showFreezeModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowFreezeModal(false)}
        >
          <motion.div
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold">
                    {freezeTarget
                      ? isAr
                        ? `❄️ تجميد ستريك «${freezeTarget.emoji} ${freezeTarget.label}»`
                        : `❄️ Freeze "${freezeTarget.emoji} ${freezeTarget.label}"`
                      : `🧊 ${c.freezeTitle}`}
                  </h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                    {freezeTarget
                      ? isAr
                        ? 'اكتب أو سجّل عذرك اللطيف — العادة دي بس هي اللي هتتجمد النهاردة، وباقي عاداتك هتكمل عدّ طبيعي جداً في الستريك!'
                        : 'Write or record your gentle reason — only this habit will pause today while all your other habits keep counting normally!'
                      : c.freezeSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowFreezeModal(false);
                    setFreezeTarget(null);
                  }}
                  className="p-2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'سبب التجميد (لإحصائياتك):' : 'Excuse Category (for insights):'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXCUSE_CATEGORIES.map((cat) => {
                    const active = freezeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFreezeCategory(cat.id)}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer flex items-center gap-1 transition-all"
                        style={{
                          backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                          color: active ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        <span>{cat.emoji}</span>
                        <span>{isAr ? cat.ar : cat.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <textarea
                rows={3}
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder={
                  freezeTarget
                    ? isAr
                      ? 'مثلاً: كنت تعبان شوية أو وقتي اتزحم، وهكملها بكرة بإذن الله...'
                      : 'e.g., Needed a breather on this one habit today, back tomorrow...'
                    : c.freezePlaceholder
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleFreezeMic}
                  className="min-h-[44px] px-4 rounded-2xl text-xs font-medium flex items-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: isRecordingFreeze ? '#E63946' : 'var(--theme-soft)',
                    color: isRecordingFreeze ? '#FFFFFF' : 'var(--theme-ink)',
                  }}
                >
                  {isRecordingFreeze ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isTranscribingFreeze ? (isAr ? 'جاري التحويل...' : 'Transcribing...') : isRecordingFreeze ? (isAr ? 'إيقاف' : 'Stop') : (isAr ? 'سجّل صوت' : 'Record')}
                </button>
                <button
                  type="button"
                  disabled={!freezeReason.trim()}
                  onClick={submitFreeze}
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary disabled:opacity-50 cursor-pointer"
                >
                  {freezeTarget
                    ? isAr ? 'تجميد العادة دي ❄️' : 'Freeze This Habit ❄️'
                    : c.activateFreeze}
                </button>
              </div>
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Modal: Add Single or Recurring Weekly Event */}
      <ModalPortal open={showEventModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowEventModal(false)}
        >
          <motion.form
            onSubmit={submitEvent}
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">{c.addEvent}</h3>
                <button type="button" onClick={() => setShowEventModal(false)} className="p-2 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                required
                value={newEvTitle}
                onChange={(e) => setNewEvTitle(e.target.value)}
                placeholder={isAr ? 'مثلاً: تمرين سباحة أو محاضرة' : 'e.g., Swimming workout or Lecture'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {/* Time picker */}
              <div className="space-y-1">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'الساعة' : 'Time'}
                </label>
                <input
                  type="time"
                  value={newEvTime}
                  onChange={(e) => setNewEvTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm tabular-nums outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

              {/* Category icon chips */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'النوع' : 'Category'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(CATEGORY_LABEL) as AgendaEvent['category'][]).map((k) => {
                    const active = newEvCat === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setNewEvCat(k)}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                          color: active ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        <span>{CATEGORY_LABEL[k].icon}</span>
                        <span>{isAr ? CATEGORY_LABEL[k].ar : CATEGORY_LABEL[k].en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Recurring Toggle & Day Selector */}
              <div
                className="rounded-2xl p-3.5 space-y-3"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: newEvRecurring ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNewEvRecurring((prev) => {
                      const next = !prev;
                      if (next && newEvDays.length === 0) {
                        const [y, m, d] = todayISO.split('-').map(Number);
                        setNewEvDays([new Date(y, m - 1, d).getDay()]);
                      }
                      return next;
                    });
                  }}
                  className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>🔄</span>
                    <span>{isAr ? 'موعد متكرر أسبوعياً' : 'Repeat weekly'}</span>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
                    style={{
                      backgroundColor: newEvRecurring ? theme.primary : 'var(--theme-glass-strong)',
                      color: newEvRecurring ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {newEvRecurring ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'مرة واحدة' : 'Once')}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {newEvRecurring && (
                    <motion.div
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {WEEKDAY_CHIPS.map((day) => {
                          const selected = newEvDays.includes(day.jsDay);
                          return (
                            <button
                              key={day.jsDay}
                              type="button"
                              onClick={() => toggleEventDay(day.jsDay)}
                              className="min-h-[36px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                              style={{
                                backgroundColor: selected ? theme.primary : 'var(--theme-glass-strong)',
                                color: selected ? theme.onPrimary : 'var(--theme-ink)',
                              }}
                            >
                              {isAr ? day.ar : day.en}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] mt-2" style={{color: 'var(--theme-muted)'}}>
                        {isAr
                          ? 'سيظهر الموعد تلقائياً في صفحتي «اليوم» و«الأسبوعي» ويمكنكِ إنهاؤه يومياً دون حذف التكرار.'
                          : 'Appears automatically in Today & Weekly views so you can check it off daily without removing future repeats.'}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {c.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer"
                >
                  {c.add}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>
      {/* Modal: Customize Quran Wird, Smart Water Calculator & Movement */}
      <ModalPortal open={showStarterModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowStarterModal(false)}
        >
          <motion.div
            initial={{scale: 0.92, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.94, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-5 max-h-[90vh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" style={{color: theme.primary}} />
                <span>{isAr ? 'تخصيص القرآن والمياه والحركة' : 'Customize Basics'}</span>
              </h3>
              <button type="button" onClick={() => setShowStarterModal(false)} className="p-2 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Flexible Quran Wird */}
            <div className="rounded-2xl p-4 space-y-3" style={{backgroundColor: 'var(--theme-soft)'}}>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>📖</span>
                <span>{isAr ? 'ورد القرآن اليومي' : 'Daily Quran Wird'}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['page', 'rub', 'hizb', 'juz'] as QuranUnit[]).map((u) => {
                  const active = draftQuranUnit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setDraftQuranUnit(u)}
                      className="min-h-[36px] rounded-xl text-[11px] font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.primary : 'var(--theme-glass-strong)',
                        color: active ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? QURAN_UNIT_LABELS[u].ar : QURAN_UNIT_LABELS[u].en}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'الهدف اليومي:' : 'Daily target:'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={draftQuranTarget}
                  onChange={(e) => setDraftQuranTarget(Math.max(1, Number(e.target.value) || 1))}
                  className="w-24 min-h-[36px] rounded-xl px-3 text-sm font-bold text-center tabular-nums outline-none bg-white/75 dark:bg-black/25"
                />
              </div>
              {draftQuranUnit !== 'page' && (
                <p className="text-[11px] font-semibold tabular-nums" style={{color: theme.primary}}>
                  {isAr
                    ? `يعادل ${draftQuranTarget * QURAN_PAGES_PER_UNIT[draftQuranUnit]} صفحة (1 جزء = 20 · 1 حزب = 10 · 1 ربع = 5)`
                    : `= ${draftQuranTarget * QURAN_PAGES_PER_UNIT[draftQuranUnit]} pages (1 juz = 20 · 1 hizb = 10 · 1 rub = 5)`}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'هدف يوم الطاقة المنخفضة' : 'Low-energy target'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={draftQuranLow}
                    onChange={(e) => setDraftQuranLow(e.target.value)}
                    placeholder="1"
                    className="w-full min-h-[34px] rounded-xl px-2.5 text-xs tabular-nums outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'المجموعة الأم (اختياري)' : 'Parent group (opt)'}
                  </label>
                  <input
                    type="text"
                    value={draftQuranGroup}
                    onChange={(e) => setDraftQuranGroup(e.target.value)}
                    placeholder={isAr ? 'مثال: الروحانيات' : 'e.g. Spiritual'}
                    className="w-full min-h-[34px] rounded-xl px-2.5 text-xs outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
              </div>
            </div>

            {/* 2. Smart Water Calculator */}
            <div className="rounded-2xl p-4 space-y-3" style={{backgroundColor: 'var(--theme-soft)'}}>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>💧</span>
                <span>{isAr ? 'حاسبة شرب المياه الذكية (اختياري)' : 'Smart Water Calculator (optional)'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'العمر' : 'Age'}
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={110}
                    value={calcAge}
                    onChange={(e) => setCalcAge(e.target.value)}
                    placeholder="22"
                    className="w-full min-h-[36px] rounded-xl px-2.5 text-xs tabular-nums outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الوزن (كجم)' : 'Weight (kg)'}
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={250}
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    placeholder="65"
                    className="w-full min-h-[36px] rounded-xl px-2.5 text-xs tabular-nums outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'الطول (سم)' : 'Height (cm)'}
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={230}
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    placeholder="168"
                    className="w-full min-h-[36px] rounded-xl px-2.5 text-xs tabular-nums outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
              </div>
              {computedWaterMl && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/10 text-xs">
                  <span className="font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                    {isAr
                      ? `المقترح: ${(computedWaterMl.ml / 1000).toFixed(2)} لتر (${computedWaterMl.cups} كوب)`
                      : `Suggested: ${(computedWaterMl.ml / 1000).toFixed(2)} L (${computedWaterMl.cups} cups)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraftWaterCups(computedWaterMl.cups)}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-500 text-white cursor-pointer"
                  >
                    {isAr ? 'تطبيق' : 'Apply'}
                  </button>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'الهدف اليومي (كوب 250 مل):' : 'Daily goal (250ml cups):'}
                </span>
                <input
                  type="number"
                  min={2}
                  max={24}
                  value={draftWaterCups}
                  onChange={(e) => setDraftWaterCups(Math.max(1, Number(e.target.value) || 8))}
                  className="w-24 min-h-[36px] rounded-xl px-3 text-sm font-bold text-center tabular-nums outline-none bg-white/75 dark:bg-black/25"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'هدف يوم الطاقة المنخفضة' : 'Low-energy cups'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={draftWaterLow}
                    onChange={(e) => setDraftWaterLow(e.target.value)}
                    placeholder={String(Math.max(1, Math.min(2, Math.ceil(draftWaterCups / 4))))}
                    className="w-full min-h-[34px] rounded-xl px-2.5 text-xs tabular-nums outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'المجموعة الأم (اختياري)' : 'Parent group (opt)'}
                  </label>
                  <input
                    type="text"
                    value={draftWaterGroup}
                    onChange={(e) => setDraftWaterGroup(e.target.value)}
                    placeholder={isAr ? 'مثال: الصحة' : 'e.g. Health'}
                    className="w-full min-h-[34px] rounded-xl px-2.5 text-xs outline-none bg-white/75 dark:bg-black/25"
                  />
                </div>
              </div>
            </div>

            {/* 3. Optional & Customizable Movement */}
            <div className="rounded-2xl p-4 space-y-3" style={{backgroundColor: 'var(--theme-soft)'}}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-bold flex items-center gap-2">
                  <span>👟</span>
                  <span>{isAr ? 'الحركة والنشاط (اختياري)' : 'Movement (optional)'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSetStarterPrefs?.({toggleStarterHabit: 'steps'})}
                  className="px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer"
                  style={{
                    backgroundColor: state.enabledStarterHabits.includes('steps')
                      ? theme.primary
                      : 'var(--theme-glass-strong)',
                    color: state.enabledStarterHabits.includes('steps') ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {state.enabledStarterHabits.includes('steps')
                    ? isAr ? 'مفعّلة' : 'ON'
                    : isAr ? 'مخفية' : 'OFF'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MOVEMENT_PRESETS.map((p) => {
                  const lbl = isAr ? p.ar : p.en;
                  const active = draftMoveType === lbl;
                  return (
                    <button
                      key={p.en}
                      type="button"
                      onClick={() => setDraftMoveType(lbl)}
                      className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                      style={{
                        backgroundColor: active ? theme.primary : 'var(--theme-glass-strong)',
                        color: active ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      <span>{p.emoji}</span>
                      <span>{lbl}</span>
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={draftMoveType}
                onChange={(e) => setDraftMoveType(e.target.value)}
                placeholder={isAr ? 'أو اكتب نوع نشاطك (مثلاً: يوجا، بيلاتس)...' : 'Or type custom activity...'}
                className="w-full min-h-[36px] rounded-xl px-3 text-xs outline-none bg-white/75 dark:bg-black/25"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={50000}
                  value={draftMoveTarget}
                  onChange={(e) => setDraftMoveTarget(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[36px] rounded-xl px-3 text-xs font-bold tabular-nums outline-none bg-white/75 dark:bg-black/25"
                />
                <div className="grid grid-cols-3 gap-1">
                  {(['steps', 'min', 'session'] as MovementConfig['unit'][]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setDraftMoveUnit(u)}
                      className="rounded-xl text-[10px] font-bold cursor-pointer"
                      style={{
                        backgroundColor: draftMoveUnit === u ? theme.primary : 'var(--theme-glass-strong)',
                        color: draftMoveUnit === u ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? MOVEMENT_UNIT_LABELS[u].ar : MOVEMENT_UNIT_LABELS[u].en}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowStarterModal(false)}
                className="min-h-[44px] px-4 rounded-2xl text-sm cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {c.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const waterProfile: WaterProfileConfig | undefined =
                    calcAge || calcWeight || calcHeight
                      ? {
                          age: Number(calcAge) || undefined,
                          weightKg: Number(calcWeight) || undefined,
                          heightCm: Number(calcHeight) || undefined,
                          targetMl: computedWaterMl?.ml ?? draftWaterCups * 250,
                          targetCups: draftWaterCups,
                        }
                      : undefined;
                  onSetStarterPrefs?.({
                    quranUnit: draftQuranUnit,
                    quranTarget: draftQuranTarget,
                    waterTargetCups: draftWaterCups,
                    waterProfile,
                    movementConfig: {
                      typeLabel: draftMoveType.trim() || (isAr ? 'مشي' : 'Walking'),
                      targetAmount: draftMoveTarget,
                      unit: draftMoveUnit,
                    },
                  });
                  onSetStarterHabitGroup?.('quran', draftQuranGroup);
                  onSetStarterHabitGroup?.('water', draftWaterGroup);
                  onSetStarterHabitLowTarget?.(
                    'quran',
                    draftQuranLow.trim() ? Math.max(1, Number(draftQuranLow) || 1) : undefined
                  );
                  onSetStarterHabitLowTarget?.(
                    'water',
                    draftWaterLow.trim() ? Math.max(1, Number(draftWaterLow) || 1) : undefined
                  );
                  setShowStarterModal(false);
                }}
                className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer"
              >
                {isAr ? 'حفظ التعديلات ✨' : 'Save Preferences ✨'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Pre-Adoption Editor for AI-Suggested Goal Habits */}
      <ModalPortal open={Boolean(editingSuggestedHabit)}>
        {editingSuggestedHabit && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className={MODAL_BACKDROP_CLASS}
            onClick={() => setEditingSuggestedHabit(null)}
          >
            <motion.form
              initial={{scale: 0.94, opacity: 0}}
              animate={{scale: 1, opacity: 1}}
              exit={{scale: 0.94, opacity: 0}}
              {...modalEventBlocker}
              onSubmit={(e) => {
                e.preventDefault();
                const d = editingSuggestedHabit.draft;
                const cleanTitle = (isAr ? d.nameAr : d.nameEn).trim();
                if (!cleanTitle) return;
                onAdoptGoalHabit(editingSuggestedHabit.goalId, editingSuggestedHabit.idx, {
                  ...d,
                  nameAr: isAr ? cleanTitle : d.nameAr || cleanTitle,
                  nameEn: isAr ? d.nameEn || cleanTitle : cleanTitle,
                  target: Math.max(1, Number(d.target) || 1),
                  lowEnergyTarget: Math.max(1, Number(d.lowEnergyTarget) || 1),
                  estimatedMinutes:
                    typeof d.estimatedMinutes === 'number' && d.estimatedMinutes > 0
                      ? Math.round(d.estimatedMinutes)
                      : undefined,
                });
                setEditingSuggestedHabit(null);
                burst();
              }}
              className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
              style={{
                backgroundColor: 'var(--theme-glass-strong)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold flex items-center gap-2">
                  <span>{editingSuggestedHabit.draft.emoji}</span>
                  <span>{isAr ? 'تعديل العادة المقترحة قبل إضافتها' : 'Edit Suggested Habit'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSuggestedHabit(null)}
                  className="p-1.5 rounded-xl cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                  aria-label={c.cancel}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'اسم العادة' : 'Habit title'}
                  </span>
                  <input
                    type="text"
                    required
                    value={isAr ? editingSuggestedHabit.draft.nameAr : editingSuggestedHabit.draft.nameEn}
                    onChange={(e) =>
                      setEditingSuggestedHabit((prev) =>
                        prev
                          ? {
                              ...prev,
                              draft: {
                                ...prev.draft,
                                nameAr: isAr ? e.target.value : prev.draft.nameAr,
                                nameEn: isAr ? prev.draft.nameEn : e.target.value,
                              },
                            }
                          : null
                      )
                    }
                    className="w-full min-h-[42px] rounded-xl px-3 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: 'var(--theme-ink)',
                      border: '1px solid var(--theme-border)',
                    }}
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? '⚡ الهدف اليومي' : '⚡ Daily target'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={editingSuggestedHabit.draft.target}
                      onChange={(e) =>
                        setEditingSuggestedHabit((prev) =>
                          prev
                            ? {...prev, draft: {...prev.draft, target: Math.max(1, Number(e.target.value) || 1)}}
                            : null
                        )
                      }
                      className="w-full min-h-[40px] rounded-xl px-3 text-sm outline-none tabular-nums"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-border)',
                      }}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? '🌙 هدف اليوم الصعب' : '🌙 Low-energy target'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={editingSuggestedHabit.draft.lowEnergyTarget ?? 1}
                      onChange={(e) =>
                        setEditingSuggestedHabit((prev) =>
                          prev
                            ? {
                                ...prev,
                                draft: {
                                  ...prev.draft,
                                  lowEnergyTarget: Math.max(1, Number(e.target.value) || 1),
                                },
                              }
                            : null
                        )
                      }
                      className="w-full min-h-[40px] rounded-xl px-3 text-sm outline-none tabular-nums"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-border)',
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? 'الوحدة' : 'Unit'}
                    </span>
                    <input
                      type="text"
                      value={isAr ? editingSuggestedHabit.draft.unitAr : editingSuggestedHabit.draft.unitEn}
                      onChange={(e) =>
                        setEditingSuggestedHabit((prev) =>
                          prev
                            ? {
                                ...prev,
                                draft: {
                                  ...prev.draft,
                                  unitAr: isAr ? e.target.value : prev.draft.unitAr,
                                  unitEn: isAr ? prev.draft.unitEn : e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className="w-full min-h-[40px] rounded-xl px-3 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-border)',
                      }}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold" style={{color: 'var(--theme-muted)'}}>
                      {isAr ? '⏱️ المدة المتوقعة (د)' : '⏱️ Duration (min)'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      placeholder="10"
                      value={editingSuggestedHabit.draft.estimatedMinutes ?? ''}
                      onChange={(e) =>
                        setEditingSuggestedHabit((prev) =>
                          prev
                            ? {
                                ...prev,
                                draft: {
                                  ...prev.draft,
                                  estimatedMinutes: e.target.value ? Math.max(1, Number(e.target.value) || 1) : undefined,
                                },
                              }
                            : null
                        )
                      }
                      className="w-full min-h-[40px] rounded-xl px-3 text-sm outline-none tabular-nums"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-border)',
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingSuggestedHabit(null)}
                  className="min-h-[42px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                >
                  {c.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'حفظ وإضافة العادة ✨' : 'Save & Add Habit ✨'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </ModalPortal>
    </div>
  );
};
