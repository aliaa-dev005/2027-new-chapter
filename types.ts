export type ThemeId =
  | 'splash-blue'
  | 'hot-pink'
  | 'emerald-garden'
  | 'cosmic-space'
  | 'sunny-yellow'
  | 'sunset-orange'
  | 'bold-blue'
  | 'bold-red'
  | 'black-gold'
  | 'white-cream'
  | 'warm-mocha'
  | 'rich-burgundy'
  | 'earthy-olive'
  | 'pastel-lavender'
  | 'baby-pink'
  | 'pastel-mint'
  | 'sky-pastel';

export type PassportCoverColor = 'navy' | 'burgundy' | 'olive';

export type Language = 'ar' | 'en';
export type ArabicTone = 'msa' | 'eg';
export type ArabicFontId = 'alexandria' | 'amiri' | 'readex' | 'cairo' | 'marhey';
export type Gender = 'female' | 'male';

export type AppView = 'today' | 'habits' | 'journal' | 'vision' | 'weekly' | 'monthly' | 'year' | 'self' | 'growth' | 'squad' | 'study' | 'coacher';

export type ProfessionType =
  | 'school'
  | 'university'
  | 'postgrad'
  | 'doctor'
  | 'engineer'
  | 'developer'
  | 'accountant'
  | 'pharmacist'
  | 'lawyer'
  | 'teacher'
  | 'designer'
  | 'creator'
  | 'entrepreneur'
  | 'freelancer'
  | 'employee'
  | 'other';

export type HabitPace = 'calm' | 'medium' | 'high';

export interface StudyCounter {
  id: string;
  label: string;
  startDate: string; // YYYY-MM-DD
}

export type QuranUnit = 'page' | 'rub' | 'hizb' | 'juz';

export interface WaterProfileConfig {
  age?: number;
  weightKg?: number;
  heightCm?: number;
  targetMl: number;
  targetCups: number;
}

export interface MovementConfig {
  typeLabel: string;
  targetAmount: number;
  unit: 'steps' | 'min' | 'session';
}

export type ExcuseCategory = 'study' | 'health' | 'work' | 'sleep' | 'travel' | 'mood' | 'other';

export type MoodKey = 'joyful' | 'calm' | 'focused' | 'tired' | 'stressed' | 'proud' | 'sad';

export type HabitProgressStyle = 'ring' | 'fill' | 'glow' | 'chart';

export interface WallpaperOption {
  id: string;
  labelAr: string;
  labelEn: string;
  type: 'image' | 'gradient';
  imageUrl?: string;
  backgroundCss: string;
  overlayCss: string;
}

export interface ThemeWorld {
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  category?: 'vibrant' | 'luxury' | 'pastel';
  primary: string;
  secondary: string;
  onPrimary: string;
  primaryRgb: string;
  canvas: string;
  ink: string;
  muted: string;
  glass: string;
  glassStrong: string;
  border: string;
  hairline: string;
  soft: string;
  isDark: boolean;
  emojis: string[];
  moodPalette: Record<MoodKey, string>;
  wallpapers: WallpaperOption[];
}

export interface TinyHabitRecipe {
  anchor: string;
  microStep: string;
  celebration: string;
}

export type ReminderVibe = 'motivational' | 'playful' | 'gentle';

export interface CustomHabit {
  id: string;
  nameAr: string;
  nameEn: string;
  emoji: string;
  target: number;
  /** Optional smaller target used automatically on Low-Energy / Rest days */
  lowEnergyTarget?: number;
  unitAr: string;
  unitEn: string;
  progressStyle?: HabitProgressStyle;
  color?: string;
  frequency?: 'daily' | 'weekly';
  recipe?: TinyHabitRecipe;
  reminderEnabled?: boolean;
  reminderTime?: string; // "HH:MM"
  reminderMessage?: string;
  reminderMessageAlt?: string;
  reminderVibe?: ReminderVibe;
  /** Optional parent group name for nested/grouped sub-habits */
  groupName?: string;
  /** Optional estimated duration in minutes for quick 10-min habit filtering */
  estimatedMinutes?: number;
  /** Expected cumulative results over time */
  impactForecast?: HabitImpactForecast;
}

export interface HabitImpactForecast {
  week1: string;
  week2: string;
  month1: string;
  year1: string;
}

export interface SupplementItem {
  id: string;
  labelAr: string;
  labelEn: string;
  dose: string;
  color: string;
  emoji: string;
}

export interface GoalPlanHabit {
  nameAr: string;
  nameEn: string;
  emoji: string;
  target: number;
  lowEnergyTarget?: number;
  unitAr: string;
  unitEn: string;
  frequency: 'daily' | 'weekly';
  progressStyle: HabitProgressStyle;
  estimatedMinutes?: number;
  added?: boolean;
  groupName?: string;
}

export interface UserGoal {
  id: string;
  title: string;
  encouragement: string;
  createdAt: string;
  suggestedHabits: GoalPlanHabit[];
}

export interface DailyHabits {
  water: number;
  quranPages: number;
  supplements: string[];
  steps: number;
  custom: Record<string, number>;
}

export type JournalPaperStyle = 'glass' | 'dotted' | 'lined' | 'tinted' | 'plain';

export type PhotoFrameStyle = 'polaroid' | 'washi' | 'rounded' | 'borderless' | 'friendship';

export interface PlacedSticker {
  id: string;
  emoji: string;
  /** Optional transparent PNG data URL for custom cut stickers */
  imageDataUrl?: string;
  /** Percentage 5..95 */
  x: number;
  /** Percentage 5..95 */
  y: number;
  size?: number;
  rotate?: number;
  zIndex?: number;
}

export interface CustomStickerItem {
  id: string;
  dataUrl: string;
  createdAt: string;
}

export interface JournalPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  /** Percentage 8..92 */
  x?: number;
  /** Percentage 10..90 */
  y?: number;
  /** Scale multiplier 0.45..2.0 */
  scale?: number;
  /** Rotation in degrees */
  rotate?: number;
  frameStyle?: PhotoFrameStyle;
  zIndex?: number;
}

export interface DoodlePoint {
  /** Normalized 0..100 coordinates relative to page canvas */
  x: number;
  y: number;
}

export interface DoodleStroke {
  id: string;
  points: DoodlePoint[];
  color: string;
  width: number;
  eraser?: boolean;
  kind?: 'freehand' | 'arrow';
}

export interface JournalLockConfig {
  enabled: boolean;
  pinHash?: string;
  securityQuestion?: string;
  securityAnswerHash?: string;
}

export interface JournalTextBlock {
  id: string;
  text: string;
  x: number;
  y: number;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  rotate?: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  createdAt: string;
  text: string;
  mood: MoodKey;
  moodEmoji: string;
  source: 'voice' | 'text' | 'freeze';
  isExcuse?: boolean;
  aiSummary?: string;
  paperStyle?: JournalPaperStyle;
  stickers?: PlacedSticker[];
  photos?: JournalPhoto[];
  doodles?: DoodleStroke[];
  textBlocks?: JournalTextBlock[];
  fontFamily?: string;
  /** Exclude this page from End-of-Month AI analysis & AI summaries */
  aiExcluded?: boolean;
}

export interface JournalCoverConfig {
  foilStyle?: 'gold' | 'silver';
  showElasticBand?: boolean;
  stickers: PlacedSticker[];
  photos: JournalPhoto[];
}

export interface AgendaEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'exam' | 'workout' | 'appointment' | 'study' | 'personal';
  completed: boolean;
  isRecurring?: boolean;
  daysOfWeek?: number[]; // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  completedDates?: string[];
  durationMin?: number;
  isMicroTask?: boolean;
}

export interface StudySubject {
  id: string;
  name: string;
  color: string;
  resources?: SyllabusResource[];
  notes?: string;
}

export interface StudyLogEntry {
  id: string;
  date: string;
  subject: string;
  subjectId?: string;
  hours: number;
  notes?: string;
  mode?: 'flight' | 'ice' | 'space' | 'manual';
  destination?: string;
}

export interface PassportStamp {
  id: string;
  countryAr: string;
  countryEn: string;
  cityAr?: string;
  cityEn?: string;
  flag: string;
  date: string;
  minutes: number;
  mode: 'flight' | 'ice' | 'space';
  rewardEmoji: string;
  destId?: string;
  miles?: number;
  code?: string;
  stampColor?: string;
  stampShape?: 'circle' | 'hex' | 'ticket' | 'diamond';
}

export interface MealEntry {
  id: string;
  date: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface CycleState {
  enabled: boolean;
  cycleStartDate: string;
  cycleLength: number;
  periodLength: number;
  symptoms: Record<string, string[]>;
  energyLevel: Record<string, number>;
  manualRestMode: boolean;
}

export interface FreezeExcuse {
  id: string;
  date: string;
  reason: string;
  createdAt: string;
  category?: ExcuseCategory;
  habitKey?: string;
  habitLabel?: string;
  habitEmoji?: string;
}

export interface VacationPeriod {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  label: string;
}

export interface MonthlyReport {
  monthKey: string;
  generatedAt: string;
  title: string;
  celebration: string;
  keyExperiences: string[];
  skillsLearned: string[];
  overallProgress: string;
  gentleTakeawayFromExcuses: string;
  nextMonthTip: string;
}

export interface SmartInsightItem {
  emoji: string;
  title: string;
  detail: string;
}

export interface SmartInsightReport {
  generatedAt: string;
  headline: string;
  insights: SmartInsightItem[];
}

export interface TimeCapsule {
  id: string;
  title: string;
  message: string;
  unlockDate: string; // YYYY-MM-DD
  createdAt: string;
  emoji: string;
  source: 'text' | 'voice';
  opened?: boolean;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mealsLogged?: MealEntry[];
}

export interface LinkedTool {
  id: string;
  name: string;
  url: string;
  emoji: string;
}

export interface NotebookLink {
  id: string;
  subject: string;
  title: string;
  url: string;
}

export interface NotebookSource {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface CoachNotebook {
  id: string;
  type: 'study' | 'nutrition' | 'language' | 'custom';
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  emoji: string;
  systemInstruction?: string;
  linkedTools?: LinkedTool[];
  messages: CoachMessage[];
}

export interface StudyTask {
  id: string;
  text: string;
  done: boolean;
  durationMin?: number;
  isMicroTask?: boolean;
}

export interface SyllabusUnitLog {
  id: string;
  label: string;
  done: boolean;
  parentLabel?: string;
  completedAt?: string;
  notes?: string;
  resourceUrl?: string;
  /** Automatically scheduled spaced repetition review dates (YYYY-MM-DD) */
  reviewDates?: string[];
  completedReviews?: string[];
}

export interface SyllabusResource {
  id: string;
  title: string;
  url?: string;
  notes?: string;
}

export interface SyllabusPlan {
  id: string;
  subject: string;
  examDate: string; // YYYY-MM-DD
  initialDays: number;
  subUnitType: string;
  subUnitCount: number;
  hasParentUnit: boolean;
  parentUnitType?: string;
  parentUnitCount?: number;
  divisionBy: 'sub' | 'parent';
  items: SyllabusUnitLog[];
  resources?: SyllabusResource[];
  revisionPlan?: string;
  createdAt: string;
}

export type VisionNodeKind = 'goal' | 'note' | 'sticker' | 'photo';

export interface VisionNode {
  id: string;
  kind: VisionNodeKind;
  x: number;
  y: number;
  width?: number;
  scale?: number;
  rotate?: number;
  text: string;
  metric?: string;
  milestones?: string[];
  imageUrl?: string;
  imageQuery?: string;
  emoji?: string;
  color?: string;
  isGoalPhoto?: boolean;
  isSticker?: boolean;
  friendshipFrame?: boolean;
}

export interface VisionArrow {
  id: string;
  fromId: string;
  toId: string;
  color?: string;
}

export interface RealityFrame {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}

export interface VisionBoardState {
  nodes: VisionNode[];
  arrows: VisionArrow[];
  /** Maps goal node.id or realityFrame.id -> uploaded real-life photo data URL for the Twin Reality Mirror Board */
  realityPhotos: Record<string, string>;
  /** Optional captions for achieved reality photos */
  realityNotes?: Record<string, string>;
  /** Optional imported Canva / pre-made vision board image data URL */
  canvaBoardUrl?: string;
  /** Optional empty achievement frames placed over an imported Canva board on the Reality twin */
  realityFrames?: RealityFrame[];
}

export interface ReminderSetting {
  id: string;
  titleArMale: string;
  titleArFemale: string;
  titleEn: string;
  bodyArMale: string;
  bodyArFemale: string;
  bodyEn: string;
  time: string;
  enabled: boolean;
  emoji: string;
}

export interface Milestone {
  id: string;
  titleAr: string;
  titleEn: string;
  date: string;
  emoji: string;
  done: boolean;
}

export type WellbeingCellKey =
  | 'physical'
  | 'mental'
  | 'emotional'
  | 'social'
  | 'values'
  | 'digital';

export type WellbeingBattery = Record<WellbeingCellKey, number>;

export interface PersonalCompass {
  coreValue: string;
  strengthUsed: string;
  interestToExplore: string;
  skillToLearn: string;
  tinyHabit7d: string;
}

export interface StrengthCard {
  id: string;
  strength: string;
  emoji: string;
  evidence: string;
  date: string;
  source: 'manual' | 'ai';
}

export type StarterHabitKey = 'water' | 'quran' | 'steps';

export interface HabitFruit {
  id: string;
  habitKey: string;
  habitLabel: string;
  weekKey: string;
  text: string;
  createdAt: string;
}

export interface SlipUpLog {
  id: string;
  date: string;
  trigger: string;
  createdAt: string;
}

export interface BadHabit {
  id: string;
  title: string;
  emoji: string;
  replacement: string;
  cleanStartDate: string;
  slipUps: SlipUpLog[];
}

export type ChallengeTimeframe = 'daily' | 'weekly' | 'monthly';
export type ChallengeCategory = 'creativity' | 'movement' | 'calm' | 'learning' | 'surprise';

export interface MiniChallenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  timeframe: ChallengeTimeframe;
  category: ChallengeCategory;
  durationHint: string;
  createdAt: string;
  completed: boolean;
  completedAt?: string;
  rating?: number; // 1..5
  note?: string;
  isCustom?: boolean;
}

export interface PodcastRecommendation {
  id: string;
  showTitle: string;
  episodeTitle: string;
  host?: string;
  language: 'ar' | 'en';
  reason: string;
  duration?: string;
  searchUrl: string;
}

export type BucketCategory = string;

export interface CustomListDef {
  id: string;
  label: string;
  emoji: string;
}

export interface HabitRecoveryPlan {
  habitKey: string;
  dailyBonus: number;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive)
  totalFrozen: number;
}

export type FlipClockSkinId = 'classic' | 'wood' | 'marble' | 'neon' | 'gold';

export interface BucketListItem {
  id: string;
  title: string;
  category: BucketCategory;
  done: boolean;
  createdAt: string;
}

export interface HabitTrial {
  id: string;
  name: string;
  emoji: string;
  target: number;
  unit: string;
  startDate: string; // YYYY-MM-DD
  checkInDates: string[];
  status: 'active' | 'adopted' | 'archived';
  decidedAt?: string;
}

export interface EnabledModules {
  wellbeingBattery: boolean;
  supplements: boolean;
  badHabits: boolean;
  strengthsAndCompass: boolean;
  strengthsMuseum?: boolean;
  studyCorner?: boolean;
  personalCompass?: boolean;
  cycleTracker: boolean;
  moodAndSafeSentence: boolean;
  smartInsights: boolean;
  timeCapsules: boolean;
  tryNewChallenges: boolean;
}

export interface AppState {
  language: Language;
  arabicTone: ArabicTone;
  chapterTitle: string;
  nightMode: boolean;
  customThemeColor?: string;
  lastBackupAt?: string;
  backupPromptDismissedAt?: string;
  gender: Gender;
  profileSet: boolean;
  themeId: ThemeId;
  wallpaperId: string;
  customWallpaperDataUrl?: string;
  userName: string;
  streakCount: number;
  streakFreezesLeft: number;
  frozenDates: string[];
  frozenHabitsByDate: Record<string, string[]>;
  lowEnergyDates: string[];
  vacationPeriods: VacationPeriod[];
  freezeExcuses: FreezeExcuse[];
  enabledStarterHabits: StarterHabitKey[];
  enabledModules: EnabledModules;
  dailyHabits: Record<string, DailyHabits>;
  customHabits: CustomHabit[];
  supplementsList: SupplementItem[];
  goals: UserGoal[];
  journalEntries: JournalEntry[];
  moodByDate: Record<string, MoodKey>;
  wellbeingByDate: Record<string, WellbeingBattery>;
  compass: PersonalCompass;
  strengthCards: StrengthCard[];
  habitFruits: HabitFruit[];
  badHabits: BadHabit[];
  timeCapsules: TimeCapsule[];
  activeChallenges: MiniChallenge[];
  customJarChallenges: MiniChallenge[];
  completedExperiences: MiniChallenge[];
  habitTrials: HabitTrial[];
  bucketList: BucketListItem[];
  podcastRecommendations: PodcastRecommendation[];
  smartInsights?: SmartInsightReport;
  agendaEvents: AgendaEvent[];
  studyLogs: StudyLogEntry[];
  studyChecklist: StudyTask[];
  passportStamps: PassportStamp[];
  meals: MealEntry[];
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  notebookLinks: NotebookLink[];
  notebookSources: NotebookSource[];
  cycle: CycleState;
  monthlyReports: Record<string, MonthlyReport>;
  coaches: CoachNotebook[];
  reminders: ReminderSetting[];
  milestones: Milestone[];
  onboarded: boolean;
  hasCompletedOnboarding?: boolean;
  welcomeTipDismissed?: boolean;
  // Cozy Gamification & Progressive Unlocks
  sparks: number;
  totalSparksEarned: number;
  unlockedShopIds: string[];
  activeStrengthFrame: string;
  activeJournalSticker?: string;
  visitedCountries: string[];
  totalFocusMiles: number;
  chapterStartDate: string;
  arabicFont: ArabicFontId;
  calendarStickers: Record<string, string>;
  passportStickers: PlacedSticker[];
  claimedBadgeTiers: Record<string, number>;
  unlockedSecrets: string[];
  seenUnlocks: string[];
  journalCover: JournalCoverConfig;
  journalLock?: JournalLockConfig;
  habitColors: Record<string, string>;
  pinnedHabits?: string[];
  customStickers: CustomStickerItem[];
  squadChallenges?: SquadChallenge[];
  studyCounters?: StudyCounter[];
  profession?: ProfessionType;
  professions?: ProfessionType[];
  customProfessionLabel?: string;
  userDream?: string;
  dreamEmojis?: string[];
  passportCoverColor?: PassportCoverColor;
  flipClockCalm?: boolean;
  weekStartDay?: WeekStartDay;
  weeklyPlannerNotes?: Record<string, WeeklyPlannerNote>;
  monthlyPlannerBoxes?: Record<string, MonthlyPlannerBox>;
  homeWidgets?: HomeWidgetPrefs;
  quranUnit?: QuranUnit;
  quranTarget?: number;
  waterTargetCups?: number;
  waterProfile?: WaterProfileConfig;
  movementConfig?: MovementConfig;
  examCrunchMode?: boolean;
  syllabusPlans?: SyllabusPlan[];
  hasCompletedTour?: boolean;
  visionBoard?: VisionBoardState;
  habitImpactForecasts?: Record<string, HabitImpactForecast>;
  habitGroupThresholds?: Record<string, number>;
  dismissedGroupingHint?: boolean;
  streakPolicyMode?: StreakPolicyMode;
  streakPolicyLockedUntil?: string;
  studySubjects?: StudySubject[];
  morningPrioritiesByDate?: Record<string, string[]>;
  dismissedRolloverDate?: string;
  starterHabitGroups?: Record<string, string>;
  starterHabitLowTargets?: Record<string, number>;
  journalTagsByDate?: Record<string, string[]>;
  customLists?: CustomListDef[];
  habitRecoveryPlans?: HabitRecoveryPlan[];
  flipClockSkin?: FlipClockSkinId;
  unlockedFlipSkins?: FlipClockSkinId[];
  focusFlames?: number;
  unlockedFriendshipFrame?: boolean;
  squadFriendshipFrameEquipped?: boolean;
  completedSquadChallengesCount?: number;
  /** Per-habit surplus credit bank earned from exceeding daily targets */
  habitCreditBank?: Record<string, number>;
}

export type StreakPolicyMode = 'strict' | 'balanced' | 'flexible';

/** 6 = Saturday, 0 = Sunday, 1 = Monday */
export type WeekStartDay = 6 | 0 | 1;

export interface WeeklyPlannerNote {
  priorities: Record<string, [string, string]>;
  notes: string;
}

export interface MonthlyPlannerBox {
  achievements: string;
  notes: string;
  goal: string;
  reminder: string;
  /** Optional per-day plan/note keyed by YYYY-MM-DD */
  dayNotes?: Record<string, string>;
}

export interface HomeWidgetPrefs {
  quickHabits: boolean;
  nextEvent: boolean;
  miniTimer: boolean;
}

export type SquadMetric = 'study_hours' | 'water_cups' | 'sparks' | 'days_active';

export interface SquadMember {
  id: string;
  name: string;
  emoji: string;
  progress: number;
  streak: number;
  cheers: number;
  lastCheerEmoji?: string;
  updatedAt: string;
  isSelf?: boolean;
}

export interface SquadChallenge {
  id: string;
  title: string;
  emoji: string;
  metric: SquadMetric;
  target: number;
  durationDays: number;
  startDate: string;
  createdAt: string;
  members: SquadMember[];
  rewardClaimed?: boolean;
  rewardedAt?: string;
}
