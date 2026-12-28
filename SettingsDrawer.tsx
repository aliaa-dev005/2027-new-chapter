import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';
import {
  Bell,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  KeyRound,
  Lock,
  MessageSquareHeart,
  Palette,
  RefreshCw,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type {AgendaEvent, AppState, ArabicFontId, ArabicTone, EnabledModules, Gender, Language, ProfessionType, StreakPolicyMode, ThemeId, ThemeWorld, WeekStartDay} from '../types';
import {FORMAL_THEMES, PASTEL_THEMES, VIBRANT_THEMES, getReadableAccent} from '../themes';
import {getCopy} from '../i18n';
import {triggerLocalNotification, usePWAInstall} from '../hooks/usePWA';
import {ARABIC_FONTS} from '../utils/fontUtils';
import {generateDreamEmojis, getUserProfessions} from '../utils/dreamEmojis';
import {apiFetch, clearUserApiKeys, loadUserApiKeys, saveUserApiKeys} from '../utils/apiKeys';
import {ProfessionPicker} from './ProfessionPicker';
import {QrSyncPanel} from './QrSyncPanel';
import {MODULE_DEFINITIONS} from './moduleMeta';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  theme: ThemeWorld;
  onSelectTheme: (themeId: ThemeId) => void;
  onSetCustomThemeColor: (hex?: string) => void;
  onSelectWallpaper: (wallpaperId: string) => void;
  onUploadWallpaper: (dataUrl: string) => void;
  onSetLanguageTone: (lang: Language, tone?: ArabicTone) => void;
  onSetArabicFont: (font: ArabicFontId) => void;
  onSetChapterTitle: (title: string) => void;
  onSetGender: (gender: Gender) => void;
  onToggleCycle: () => void;
  onToggleModule: (key: keyof EnabledModules) => void;
  onToggleReminder: (id: string) => void;
  onUpdateReminderTime: (id: string, time: string) => void;
  onSetUserName: (name: string) => void;
  onExport: () => void;
  onImport: (file: File) => Promise<boolean>;
  onExportSyncCode: () => string;
  onImportSyncCode: (code: string) => boolean;
  onRerunSetup: () => void;
  onResetWorkspace: () => void;
  onOpenAIImport: () => void;
  onOpenInstallGuide: () => void;
  onOpenFeedback: () => void;
  onSetProfession?: (profession: ProfessionType | undefined) => void;
  onSetProfessions?: (professions: ProfessionType[]) => void;
  onSetCustomProfessionLabel?: (label: string) => void;
  onSetUserDream?: (dream: string) => void;
  onSetWeekStartDay?: (day: WeekStartDay) => void;
  onDisableJournalLock?: () => void;
  onAddEvent?: (ev: Omit<AgendaEvent, 'id' | 'completed'>) => void;
  onDeleteEvent?: (id: string) => void;
  onSetStreakPolicyMode?: (mode: StreakPolicyMode) => boolean;
  openAISettingsSignal?: number;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1280;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.80));
      };
      img.onerror = () => reject(new Error('Could not read image.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  state,
  theme,
  onSelectTheme,
  onSetCustomThemeColor,
  onSelectWallpaper,
  onUploadWallpaper,
  onSetLanguageTone,
  onSetArabicFont,
  onSetChapterTitle,
  onSetGender,
  onToggleCycle,
  onToggleModule,
  onToggleReminder,
  onUpdateReminderTime,
  onSetUserName,
  onExport,
  onImport,
  onExportSyncCode,
  onImportSyncCode,
  onRerunSetup,
  onResetWorkspace,
  onOpenAIImport,
  onOpenInstallGuide,
  onOpenFeedback,
  onSetProfession,
  onSetProfessions,
  onSetCustomProfessionLabel,
  onSetUserDream,
  onSetWeekStartDay,
  onDisableJournalLock,
  onAddEvent,
  onDeleteEvent,
  onSetStreakPolicyMode,
  openAISettingsSignal,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isF = state.gender === 'female';
  const labelAccent = getReadableAccent(theme);
  const isDarkUI = theme.isDark || state.nightMode;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const [drawerTab, setDrawerTab] = useState<'general' | 'widgets'>('general');
  const [notifFeedback, setNotifFeedback] = useState('');
  const [showAISettings, setShowAISettings] = useState(false);
  const [showSyncCodeBox, setShowSyncCodeBox] = useState(false);
  const [syncInput, setSyncInput] = useState('');
  const [syncCopied, setSyncCopied] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [whisperEngine, setWhisperEngine] = useState<'groq-whisper' | 'gemini-transcribe' | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number>(10);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const [hasUserGeminiKey, setHasUserGeminiKey] = useState(false);
  const [geminiInput, setGeminiInput] = useState('');
  const [groqInput, setGroqInput] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [keyStatusMsg, setKeyStatusMsg] = useState('');
  const [savedGeminiExists, setSavedGeminiExists] = useState(false);
  const [savedGroqExists, setSavedGroqExists] = useState(false);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedTime, setSchedTime] = useState('09:00');
  const [schedDays, setSchedDays] = useState<number[]>([0, 2]);
  const [isDesktopLg, setIsDesktopLg] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopLg(e.matches);
    setIsDesktopLg(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const {isInstallable, isInstalled, install} = usePWAInstall();

  const refreshAiHealth = () => {
    apiFetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (d.whisperEngine === 'groq-whisper' || d.whisperEngine === 'gemini-transcribe') {
          setWhisperEngine(d.whisperEngine);
        }
        if (typeof d.dailyLimit === 'number') setDailyLimit(d.dailyLimit);
        if (typeof d.remainingToday === 'number') setRemainingToday(d.remainingToday);
        setHasUserGeminiKey(Boolean(d.hasUserGeminiKey));
      })
      .catch(() => {
        // Ignore offline check error
      });
  };

  useEffect(() => {
    if (!showAISettings) return;
    const stored = loadUserApiKeys();
    setGeminiInput(stored.geminiKey || '');
    setGroqInput(stored.groqKey || '');
    setSavedGeminiExists(Boolean(stored.geminiKey));
    setSavedGroqExists(Boolean(stored.groqKey));
    setKeyStatusMsg('');
    refreshAiHealth();
  }, [showAISettings]);

  useEffect(() => {
    if (openAISettingsSignal && openAISettingsSignal > 0) {
      setShowAISettings(true);
    }
  }, [openAISettingsSignal]);

  const handleSaveApiKeys = () => {
    saveUserApiKeys({
      geminiKey: geminiInput.trim(),
      groqKey: groqInput.trim(),
    });
    const nextGemini = Boolean(geminiInput.trim());
    const nextGroq = Boolean(groqInput.trim());
    setSavedGeminiExists(nextGemini);
    setSavedGroqExists(nextGroq);
    setHasUserGeminiKey(nextGemini);
    setKeyStatusMsg(
      isAr
        ? nextGemini || nextGroq
          ? 'تم حفظ مفاتيحك على متصفحك بأمان ✅'
          : 'تم تحديث الإعدادات.'
        : nextGemini || nextGroq
          ? 'Keys saved safely in your browser ✅'
          : 'Settings updated.'
    );
    window.setTimeout(() => refreshAiHealth(), 80);
  };

  const handleClearApiKeys = () => {
    clearUserApiKeys();
    setGeminiInput('');
    setGroqInput('');
    setSavedGeminiExists(false);
    setSavedGroqExists(false);
    setHasUserGeminiKey(false);
    setKeyStatusMsg(isAr ? 'تم مسح المفاتيح من هذا المتصفح.' : 'Keys cleared from this browser.');
    window.setTimeout(() => refreshAiHealth(), 80);
  };

  const handleTestReminder = async (title: string, body: string) => {
    const ok = await triggerLocalNotification(title, body);
    setNotifFeedback(
      ok
        ? isAr ? 'تم إرسال إشعار تجريبي!' : 'Preview notification sent!'
        : isAr ? 'فعّل إذن الإشعارات من المتصفح أولاً.' : 'Please allow notifications in your browser.'
    );
    window.setTimeout(() => setNotifFeedback(''), 3500);
  };

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md pointer-events-auto"
        onClick={onClose}
      >
        <motion.aside
          initial={{x: isDesktopLg ? -380 : 380, opacity: 0.92}}
          animate={{x: 0, opacity: 1}}
          exit={{x: isDesktopLg ? -380 : 380, opacity: 0.92}}
          transition={{type: 'spring', stiffness: 320, damping: 32}}
          {...modalEventBlocker}
          className="fixed inset-y-0 right-0 lg:right-auto lg:left-0 bg-white/95 dark:bg-slate-950/95 modal-surface pointer-events-auto w-full max-w-md h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
        >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">{c.settingsTitle}</h2>
              <button
                type="button"
                onClick={onClose}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
                aria-label={c.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Settings / Manage Widgets Tab Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
              <button
                type="button"
                onClick={() => setDrawerTab('general')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: drawerTab === 'general' ? theme.primary : 'transparent',
                  color: drawerTab === 'general' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {isAr ? 'تخصيص والمظهر' : 'General & Theme'}
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('widgets')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: drawerTab === 'widgets' ? theme.primary : 'transparent',
                  color: drawerTab === 'widgets' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {isAr ? 'إدارة الأقسام' : 'Manage Widgets'}
              </button>
            </div>

            {drawerTab === 'widgets' ? (
              <div className="space-y-4">
                <div className="rounded-2xl p-3.5 text-xs leading-relaxed" style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'اخفِ أي قسم لا تحتاجه الآن لتبقى صفحتك هادئة ومريحة. كل بياناتك السابقة محفوظة بأمان وتعود فوراً عند إعادة التفعيل ✨'
                    : 'Turn off any module you don’t need right now for a calm, minimal workspace. Your saved data stays safe and reappears anytime you turn it back ON ✨'}
                </div>

                {/* Streak Freeze Policy Modes */}
                {onSetStreakPolicyMode && (() => {
                  const currentPolicy: StreakPolicyMode = state.streakPolicyMode || 'balanced';
                  const nowDate = new Date();
                  const todayISO = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
                  const lockedUntil = state.streakPolicyLockedUntil;
                  const isLockActive = Boolean(lockedUntil && todayISO < lockedUntil);
                  const severity = (m: StreakPolicyMode) => (m === 'strict' ? 3 : m === 'balanced' ? 2 : 1);
                  const options: Array<{
                    mode: StreakPolicyMode;
                    emoji: string;
                    titleAr: string;
                    titleEn: string;
                    descAr: string;
                    descEn: string;
                  }> = [
                    {
                      mode: 'strict',
                      emoji: '🛡️',
                      titleAr: 'التزام صارم',
                      titleEn: 'Strict',
                      descAr: '3 تجميدات في الشهر فقط',
                      descEn: '3 streak freezes per month',
                    },
                    {
                      mode: 'balanced',
                      emoji: '⚖️',
                      titleAr: 'متوازن',
                      titleEn: 'Balanced',
                      descAr: '6 تجميدات في الشهر',
                      descEn: '6 streak freezes per month',
                    },
                    {
                      mode: 'flexible',
                      emoji: '🌿',
                      titleAr: 'مرن بعذر',
                      titleEn: 'Flexible',
                      descAr: 'غير محدود بشرط تسجيل عذر واضح',
                      descEn: 'Unlimited with a logged excuse',
                    },
                  ];
                  return (
                    <div
                      className="rounded-2xl p-3.5 space-y-2.5"
                      style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold">
                          {isAr ? 'نظام التجميد ومحاسبة النفس 🧊' : 'Streak Freeze Policy 🧊'}
                        </div>
                        {isLockActive && lockedUntil && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            <Lock className="w-2.5 h-2.5" />
                            {isAr ? `التخفيف مقفول حتى ${lockedUntil}` : `Locked until ${lockedUntil}`}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {options.map((opt) => {
                          const active = currentPolicy === opt.mode;
                          const isDowngrade = severity(opt.mode) < severity(currentPolicy);
                          const blocked = isDowngrade && isLockActive;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              disabled={blocked}
                              onClick={() => onSetStreakPolicyMode(opt.mode)}
                              className={`w-full rounded-xl p-2.5 flex items-center justify-between gap-2.5 text-start transition-all ${
                                blocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                              }`}
                              style={{
                                backgroundColor: active ? `rgba(${theme.primaryRgb}, 0.14)` : 'var(--theme-paper)',
                                border: active ? `1.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                              }}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-lg shrink-0">{opt.emoji}</span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold truncate">
                                    {isAr ? opt.titleAr : opt.titleEn}
                                  </div>
                                  <div className="text-[11px] opacity-75">
                                    {isAr ? opt.descAr : opt.descEn}
                                  </div>
                                </div>
                              </div>
                              {blocked ? (
                                <Lock className="w-3.5 h-3.5 opacity-60 shrink-0" />
                              ) : active ? (
                                <Check className="w-4 h-4 shrink-0" style={{color: labelAccent}} />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2.5">
                  {MODULE_DEFINITIONS.filter((mod) => mod.key !== 'cycleTracker' || isF).map((mod) => {
                    const isStudent = getUserProfessions(state).some(
                      (p) => p === 'school' || p === 'university' || p === 'postgrad'
                    );
                    const enabled =
                      mod.key === 'studyCorner'
                        ? (state.enabledModules.studyCorner ?? isStudent)
                        : Boolean(state.enabledModules[mod.key]);
                    const labelAr =
                      mod.key === 'studyCorner' && !isStudent ? 'ركن التركيز' : mod.labelAr;
                    const labelEn =
                      mod.key === 'studyCorner' && !isStudent ? 'Focus Corner' : mod.labelEn;
                    return (
                      <button
                        key={mod.key}
                        type="button"
                        onClick={() => onToggleModule(mod.key)}
                        className="w-full rounded-2xl p-3.5 flex items-center justify-between gap-3 text-start cursor-pointer transition-all"
                        style={{
                          backgroundColor: 'var(--theme-soft)',
                          border: enabled
                            ? `1.5px solid ${theme.primary}66`
                            : '1px solid var(--theme-hairline)',
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-2xl shrink-0">{mod.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {isAr ? labelAr : labelEn}
                            </div>
                            <div className="text-[11px] leading-snug opacity-80">
                              {isAr ? mod.descAr : mod.descEn}
                            </div>
                          </div>
                        </div>
                        <span
                          className="w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 transition-colors"
                          style={{
                            backgroundColor: enabled ? theme.primary : 'rgba(128,128,128,0.28)',
                            justifyContent: enabled ? (isAr ? 'flex-start' : 'flex-end') : isAr ? 'flex-end' : 'flex-start',
                          }}
                        >
                          <motion.span
                            layout
                            transition={{type: 'spring', stiffness: 500, damping: 32}}
                            className="w-5 h-5 rounded-full bg-white shadow-sm block"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-6">

            {/* PWA Install Guide & Feedback CTAs */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isInstallable && !isInstalled) {
                    install();
                  } else {
                    onOpenInstallGuide();
                  }
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>{isAr ? 'تثبيت كتطبيق على هاتفك 📲' : 'Install as Mobile App 📲'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenFeedback}
                className="w-full min-h-[40px] px-4 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                <MessageSquareHeart className="w-4 h-4" />
                <span>{isAr ? 'ابعتلي اقتراح أو فيدباك 💌' : 'Send Feedback & Ideas 💌'}</span>
              </button>
            </div>

            {/* User Profile & Gender-Aware Arabic Grammar */}
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold flex items-center gap-2">
                <User className="w-4 h-4" />
                {c.profileLabel}
              </h3>
              <input
                type="text"
                value={state.userName}
                onChange={(e) => onSetUserName(e.target.value)}
                placeholder={isAr ? 'اسمكِ أو اسمك (مثلاً: سارة / عمر)' : 'Your name (e.g., Sara / Omar)'}
                className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <input
                type="text"
                value={state.chapterTitle}
                onChange={(e) => onSetChapterTitle(e.target.value)}
                placeholder="2027: A New Chapter"
                className="w-full min-h-[42px] rounded-2xl px-3.5 text-sm font-medium outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              {/* Categorized Multi-Select Profession Picker */}
              {(onSetProfessions || onSetProfession) && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold" style={{color: isDarkUI ? '#CBD5E1' : 'var(--theme-muted)'}}>
                    {isAr ? 'دراستك أو مجالات عملك (تقدر تختار أكتر من دور)' : 'Study / Work Roles (multi-select)'}
                  </div>
                  <ProfessionPicker
                    selected={getUserProfessions(state)}
                    onChange={(next) => {
                      onSetProfessions?.(next);
                      onSetProfession?.(next[0]);
                    }}
                    customLabel={state.customProfessionLabel || ''}
                    onChangeCustomLabel={onSetCustomProfessionLabel}
                    theme={theme}
                    isAr={isAr}
                    accentColor={labelAccent}
                    compact
                    defaultOpen={false}
                  />
                </div>
              )}

              {/* Weekly Class / Lecture / Work Schedule Editor */}
              {onAddEvent && onDeleteEvent && (
                <div
                  className="rounded-2xl p-3.5 space-y-2.5"
                  style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
                >
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>📚</span>
                    <span>{isAr ? 'جدول محاضراتك وحصصك الأسبوعي' : 'Weekly Class / Lecture Schedule'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={schedTitle}
                      onChange={(e) => setSchedTitle(e.target.value)}
                      placeholder={isAr ? 'اسم المحاضرة أو الحصة...' : 'Class / shift name...'}
                      className="flex-1 min-w-0 min-h-[36px] rounded-xl px-3 text-xs outline-none bg-white/70 dark:bg-black/25"
                      style={{color: 'var(--theme-ink)'}}
                    />
                    <input
                      type="time"
                      value={schedTime}
                      onChange={(e) => setSchedTime(e.target.value)}
                      className="min-h-[36px] rounded-xl px-2 text-xs tabular-nums outline-none bg-white/70 dark:bg-black/25"
                      style={{color: 'var(--theme-ink)'}}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        {js: 6, ar: 'س', en: 'Sat'},
                        {js: 0, ar: 'ح', en: 'Sun'},
                        {js: 1, ar: 'ن', en: 'Mon'},
                        {js: 2, ar: 'ث', en: 'Tue'},
                        {js: 3, ar: 'ر', en: 'Wed'},
                        {js: 4, ar: 'خ', en: 'Thu'},
                        {js: 5, ar: 'ج', en: 'Fri'},
                      ]
                    ).map((d) => {
                      const active = schedDays.includes(d.js);
                      return (
                        <button
                          key={d.js}
                          type="button"
                          onClick={() =>
                            setSchedDays((prev) =>
                              prev.includes(d.js) ? prev.filter((x) => x !== d.js) : [...prev, d.js]
                            )
                          }
                          className="min-w-[30px] h-7 px-2 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                          style={{
                            backgroundColor: active ? theme.primary : 'var(--theme-glass-strong)',
                            color: active ? theme.onPrimary : 'var(--theme-ink)',
                          }}
                        >
                          {isAr ? d.ar : d.en}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={!schedTitle.trim() || schedDays.length === 0}
                      onClick={() => {
                        if (!schedTitle.trim() || schedDays.length === 0) return;
                        onAddEvent({
                          title: schedTitle.trim(),
                          date: new Date().toISOString().slice(0, 10),
                          time: schedTime,
                          category: 'study',
                          isRecurring: true,
                          daysOfWeek: schedDays,
                          completedDates: [],
                        });
                        setSchedTitle('');
                      }}
                      className="ms-auto min-h-[28px] px-3 rounded-lg text-[10px] font-bold theme-btn-primary disabled:opacity-40 cursor-pointer"
                    >
                      {isAr ? '+ إضافة' : '+ Add'}
                    </button>
                  </div>
                  {state.agendaEvents.filter((e) => e.isRecurring).length > 0 && (
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pt-1">
                      {state.agendaEvents
                        .filter((e) => e.isRecurring)
                        .map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/60 dark:bg-black/20 text-[11px]"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-semibold">{ev.title}</span>
                              <span className="mx-1 opacity-60 tabular-nums">· {ev.time}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteEvent(ev.id)}
                              className="p-1 opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer shrink-0"
                              aria-label={c.delete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* Big Dream + live dreamEmojis */}
              {onSetUserDream && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'حلمك الكبير ✨' : 'Your Big Dream ✨'}
                  </div>
                  <input
                    type="text"
                    value={state.userDream || ''}
                    onChange={(e) => onSetUserDream(e.target.value)}
                    placeholder={isAr ? 'مثلاً: أسافر اليابان، أبقى دكتورة...' : 'e.g. Travel to Japan, launch a brand...'}
                    className="w-full min-h-[40px] rounded-2xl px-3.5 text-xs outline-none"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  />
                  {state.userDream && (
                    <div className="flex flex-wrap gap-1">
                      {(state.dreamEmojis?.length ? state.dreamEmojis : generateDreamEmojis(state.userDream)).map((em) => (
                        <span key={em} className="px-1.5 py-0.5 rounded-lg text-sm" style={{backgroundColor: 'var(--theme-soft)'}}>
                          {em}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Clear Disable Journal Passcode Toggle */}
              {state.journalLock?.enabled && onDisableJournalLock && (
                <div
                  className="rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'rgba(225, 29, 72, 0.08)',
                    border: '1px solid rgba(225, 29, 72, 0.35)',
                  }}
                >
                  <div className="text-xs font-bold">
                    {isAr ? '🔒 قفل الجورنال مفعّل حالياً' : '🔒 Journal Passcode is ON'}
                  </div>
                  <button
                    type="button"
                    onClick={onDisableJournalLock}
                    className="min-h-[34px] px-3 rounded-xl text-[11px] font-bold cursor-pointer"
                    style={{backgroundColor: '#E11D48', color: '#FFFFFF'}}
                  >
                    {isAr ? 'إلغاء باس كود الجورنال' : 'Remove Passcode'}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onSetGender('female')}
                  className="min-h-[44px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  style={{
                    backgroundColor: state.gender === 'female' ? theme.primary : 'var(--theme-soft)',
                    color: state.gender === 'female' ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span>👩</span>
                  <span>{isAr ? 'أنثى (بنت)' : 'Female'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetGender('male')}
                  className="min-h-[44px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  style={{
                    backgroundColor: state.gender === 'male' ? theme.primary : 'var(--theme-soft)',
                    color: state.gender === 'male' ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span>👨</span>
                  <span>{isAr ? 'ذكر (ولد)' : 'Male'}</span>
                </button>
              </div>

              {/* 3-Mode Language & Tone Switcher */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isAr ? 'اللغة والأسلوب' : 'Language & Tone'}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {id: 'eg', label: 'عامي مصري', lang: 'ar' as Language, tone: 'eg' as ArabicTone},
                      {id: 'msa', label: 'فصحى', lang: 'ar' as Language, tone: 'msa' as ArabicTone},
                      {id: 'en', label: 'English', lang: 'en' as Language, tone: undefined},
                    ]
                  ).map((opt) => {
                    const active = opt.lang === 'en' ? state.language === 'en' : state.language === 'ar' && state.arabicTone === opt.tone;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetLanguageTone(opt.lang, opt.tone)}
                        className="min-h-[40px] px-2 rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                          color: active ? theme.onPrimary : 'var(--theme-ink)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Week Starts On Setting */}
              {onSetWeekStartDay && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold flex items-center gap-1.5" style={{color: isDarkUI ? '#CBD5E1' : 'var(--theme-muted)'}}>
                    <span>📅</span>
                    <span>{isAr ? 'أسبوعك بيبدأ يوم إيه؟' : 'Week Starts On'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {day: 6 as WeekStartDay, ar: 'السبت', en: 'Saturday'},
                        {day: 0 as WeekStartDay, ar: 'الأحد', en: 'Sunday'},
                        {day: 1 as WeekStartDay, ar: 'الإثنين', en: 'Monday'},
                      ]
                    ).map((opt) => {
                      const active = (state.weekStartDay ?? 6) === opt.day;
                      return (
                        <button
                          key={opt.day}
                          type="button"
                          onClick={() => onSetWeekStartDay(opt.day)}
                          className="min-h-[38px] px-2 rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                          style={{
                            backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                            color: active ? theme.onPrimary : 'var(--theme-ink)',
                          }}
                        >
                          {isAr ? opt.ar : opt.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live Arabic Font Switcher */}
              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-semibold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <span>✍️</span>
                  <span>{isAr ? 'اختيار الخط المفضل' : 'Preferred Arabic Font'}</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {ARABIC_FONTS.map((font) => {
                    const active = state.arabicFont === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onSetArabicFont(font.id)}
                        className="w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-start cursor-pointer transition-all"
                        style={{
                          backgroundColor: active ? `rgba(${theme.primaryRgb}, 0.18)` : 'var(--theme-soft)',
                          border: active ? `1.5px solid ${theme.primary}` : '1.5px solid transparent',
                          fontFamily: font.displayStack,
                        }}
                      >
                        <span className="text-sm font-bold">{isAr ? font.nameAr : font.nameEn}</span>
                        <span className="text-[11px] opacity-80 truncate">
                          {isAr ? `${font.sampleAr} · ${font.vibeAr}` : font.vibeEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isF && (
                <button
                  type="button"
                  onClick={onToggleCycle}
                  className="w-full min-h-[40px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: state.cycle.enabled ? theme.primary : 'var(--theme-soft)',
                    color: state.cycle.enabled ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  <span>🌸</span>
                  <span>{isAr ? 'تتبع الدورة الشهرية' : 'Cycle Tracker'}</span>
                </button>
              )}
            </div>

            {/* Categorized Theme Worlds (3 Clear Visual Groups) */}
            <div className="space-y-4">
              <h3 className="font-display text-base font-bold">{c.themesLabel}</h3>

              {/* 1. Vibrant & Joyful */}
              <div className="space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <span>🌈</span>
                  <span>{isAr ? 'ألوان مبهجة' : 'Vibrant & Joyful'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {VIBRANT_THEMES.map((tw) => {
                    const active = tw.id === state.themeId;
                    return (
                      <button
                        key={tw.id}
                        type="button"
                        onClick={() => onSelectTheme(tw.id)}
                        className="min-h-[60px] rounded-2xl p-3 text-start flex flex-col justify-between transition-transform active:scale-95 cursor-pointer"
                        style={{
                          background: `linear-gradient(135deg, ${tw.primary}, ${tw.secondary})`,
                          color: tw.onPrimary,
                          border: '1px solid transparent',
                          outline: active ? '3px solid var(--theme-ink)' : 'none',
                          outlineOffset: '2px',
                        }}
                      >
                        <span className="text-sm font-bold">{isAr ? tw.nameAr : tw.nameEn}</span>
                        <span className="text-xs opacity-95">{tw.emojis.slice(0, 4).join(' ')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Calm Pastels */}
              <div className="space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <span>🫧</span>
                  <span>{isAr ? 'ألوان هادية' : 'Calm Pastels'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {PASTEL_THEMES.map((tw) => {
                    const active = tw.id === state.themeId;
                    return (
                      <button
                        key={tw.id}
                        type="button"
                        onClick={() => onSelectTheme(tw.id)}
                        className="min-h-[60px] rounded-2xl p-3 text-start flex flex-col justify-between transition-transform active:scale-95 cursor-pointer"
                        style={{
                          background: `linear-gradient(135deg, ${tw.primary}, ${tw.secondary})`,
                          color: '#1E293B',
                          border: '1.5px solid rgba(30, 41, 59, 0.14)',
                          outline: active ? '3px solid #1E293B' : 'none',
                          outlineOffset: '2px',
                        }}
                      >
                        <span className="text-sm font-bold">{isAr ? tw.nameAr : tw.nameEn}</span>
                        <span className="text-xs">{tw.emojis.slice(0, 4).join(' ')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Formal & Classic */}
              <div className="space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
                  <span>👑</span>
                  <span>{isAr ? 'ألوان رسمية' : 'Formal & Classic'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {FORMAL_THEMES.map((tw) => {
                    const active = tw.id === state.themeId;
                    const isBlackGold = tw.id === 'black-gold';
                    const isWhiteNavy = tw.id === 'white-cream';
                    const isMocha = tw.id === 'warm-mocha';
                    const isBurgundy = tw.id === 'rich-burgundy';
                    const isOlive = tw.id === 'earthy-olive';
                    return (
                      <button
                        key={tw.id}
                        type="button"
                        onClick={() => onSelectTheme(tw.id)}
                        className="min-h-[62px] rounded-2xl p-3 text-start flex flex-col justify-between transition-transform active:scale-95 cursor-pointer"
                        style={{
                          background: isBlackGold
                            ? 'linear-gradient(135deg, #0F0F13 0%, #1C1A15 65%, #2B2312 100%)'
                            : isWhiteNavy
                              ? 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 60%, #DBEAFE 100%)'
                              : isMocha
                                ? 'linear-gradient(135deg, #6F4E37 0%, #9E7558 65%, #C8A98E 100%)'
                                : isBurgundy
                                  ? 'linear-gradient(135deg, #720E28 0%, #9D174D 100%)'
                                  : isOlive
                                    ? 'linear-gradient(135deg, #556B2F 0%, #3F4E2C 100%)'
                                    : `linear-gradient(135deg, ${tw.primary}, ${tw.secondary})`,
                          color: isBlackGold ? '#F5D061' : isWhiteNavy ? '#1E3A8A' : tw.onPrimary,
                          border: isBlackGold
                            ? '1.5px solid rgba(212, 175, 55, 0.7)'
                            : isWhiteNavy
                              ? '1.5px solid rgba(30, 58, 138, 0.48)'
                              : '1px solid transparent',
                          outline: active ? '3px solid var(--theme-ink)' : 'none',
                          outlineOffset: '2px',
                        }}
                      >
                        <span className="text-sm font-bold">{isAr ? tw.nameAr : tw.nameEn}</span>
                        <span className="text-xs opacity-95">{tw.emojis.slice(0, 4).join(' ')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Color Theme Creator */}
              <div
                className="rounded-2xl p-3 space-y-2"
                style={{backgroundColor: 'var(--theme-soft)', border: '1px solid var(--theme-hairline)'}}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    {isAr ? 'صمّم لون ثيمك الخاص 🎨' : 'Create Your Own Theme Color 🎨'}
                  </span>
                  {state.customThemeColor && (
                    <button
                      type="button"
                      onClick={() => onSetCustomThemeColor(undefined)}
                      className="text-[11px] font-semibold underline cursor-pointer"
                      style={{color: 'var(--theme-muted)'}}
                    >
                      {isAr ? 'إعادة للافتراضي' : 'Reset'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {['#E11D48', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#14B8A6', '#6366F1'].map(
                    (hex) => {
                      const active = state.customThemeColor?.toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onSetCustomThemeColor(hex)}
                          aria-label={hex}
                          className="w-7 h-7 rounded-full cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: hex,
                            outline: active ? '2.5px solid var(--theme-ink)' : 'none',
                            outlineOffset: '2px',
                          }}
                        />
                      );
                    }
                  )}
                  <label
                    className="min-h-[30px] px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    style={{backgroundColor: 'var(--theme-glass-strong)', border: '1px solid var(--theme-hairline)'}}
                  >
                    <input
                      type="color"
                      value={state.customThemeColor || theme.primary}
                      onChange={(e) => onSetCustomThemeColor(e.target.value)}
                      className="w-4 h-4 rounded-full border-0 bg-transparent cursor-pointer p-0"
                    />
                    <span>{isAr ? 'لون مخصص' : 'Custom'}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* High-Res Wallpaper Picker + Upload Custom Image */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold">{c.wallpapersLabel}</h3>
                <button
                  type="button"
                  onClick={() => wallpaperInputRef.current?.click()}
                  className="min-h-[36px] px-3 rounded-xl text-[11px] font-semibold flex items-center gap-1.5"
                  style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{c.uploadWallpaper}</span>
                </button>
                <input
                  ref={wallpaperInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const dataUrl = await compressImageToDataUrl(file);
                      onUploadWallpaper(dataUrl);
                    }
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {theme.wallpapers.map((wp) => {
                  const active = wp.id === state.wallpaperId;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onSelectWallpaper(wp.id)}
                      className="rounded-2xl overflow-hidden text-center transition-transform active:scale-95"
                      style={{
                        outline: active ? `2.5px solid ${theme.primary}` : '1px solid var(--theme-hairline)',
                        outlineOffset: '2px',
                      }}
                    >
                      <div
                        className="h-16 w-full bg-cover bg-center"
                        style={{
                          backgroundImage: wp.type === 'image' && wp.imageUrl ? `url(${wp.imageUrl})` : wp.backgroundCss,
                        }}
                      />
                      <div className="py-1.5 text-[10px] font-medium truncate px-1">
                        {isAr ? wp.labelAr : wp.labelEn}
                      </div>
                    </button>
                  );
                })}
              </div>

              {state.customWallpaperDataUrl && (
                <button
                  type="button"
                  onClick={() => onSelectWallpaper('custom-upload')}
                  className="w-full rounded-2xl overflow-hidden flex items-center gap-3 p-2"
                  style={{
                    backgroundColor: 'var(--theme-soft)',
                    outline: state.wallpaperId === 'custom-upload' ? `2.5px solid ${theme.primary}` : 'none',
                  }}
                >
                  <img
                    src={state.customWallpaperDataUrl}
                    alt="Custom wallpaper"
                    className="h-12 w-20 rounded-xl object-cover shrink-0"
                  />
                  <span className="text-xs font-semibold">
                    {isAr ? 'صورتكِ/صورتك المخصصة' : 'Your custom image'}
                  </span>
                </button>
              )}
            </div>

            {/* Gender-Aware Egyptian-Flavored Notifications */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold flex items-center gap-1.5">
                  <Bell className="w-4 h-4" />
                  {c.remindersLabel}
                </h3>
                {notifFeedback && (
                  <span className="text-[11px]" style={{color: labelAccent}}>{notifFeedback}</span>
                )}
              </div>
              <div className="space-y-2.5">
                {state.reminders.map((rem) => {
                  const title = isAr ? (isF ? rem.titleArFemale : rem.titleArMale) : rem.titleEn;
                  const body = isAr ? (isF ? rem.bodyArFemale : rem.bodyArMale) : rem.bodyEn;
                  return (
                    <div key={rem.id} className="rounded-2xl p-3 space-y-2" style={{backgroundColor: 'var(--theme-soft)'}}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold">{title}</div>
                          <div className="text-[11px] opacity-80">{body}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleReminder(rem.id)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                          style={{
                            backgroundColor: rem.enabled ? theme.primary : 'rgba(128,128,128,0.2)',
                            color: rem.enabled ? theme.onPrimary : 'var(--theme-ink)',
                          }}
                        >
                          {rem.enabled ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'مقفول' : 'Off')}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="time"
                          value={rem.time}
                          onChange={(e) => onUpdateReminderTime(rem.id, e.target.value)}
                          className="rounded-lg px-2 py-1 text-xs tabular-nums outline-none bg-white/60 dark:bg-black/25"
                        />
                        <button
                          type="button"
                          onClick={() => handleTestReminder(title, body)}
                          className="text-[11px] font-semibold underline"
                          style={{color: labelAccent}}
                        >
                          {c.testNotification}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Settings & External AI Import */}
            <div className="space-y-2.5 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
              <h3 className="font-display text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{color: labelAccent}} />
                <span>{isAr ? 'الذكاء الاصطناعي والاستيراد' : 'AI & Smart Import'}</span>
              </h3>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAIImport();
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95"
              >
                <Wand2 className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'استيراد أهدافي من ChatGPT أو أي AI 🪄'
                    : 'Import Goals from ChatGPT or Any AI 🪄'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowAISettings(true)}
                className="w-full min-h-[42px] px-4 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isAr ? 'إعدادات الذكاء الاصطناعي (AI Settings)' : 'AI Settings & Voice Engine'}
                </span>
              </button>
            </div>

            {/* Backup & Optional Sync */}
            <div className="space-y-2.5 pt-2" style={{borderTop: '1px solid var(--theme-hairline)'}}>
              <h3 className="font-display text-base font-bold">{c.syncLabel}</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExport}
                  className="min-h-[42px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Download className="w-4 h-4" />
                  {c.exportData}
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="min-h-[42px] px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  <Upload className="w-4 h-4" />
                  {c.importData}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const ok = await onImport(file);
                      setSyncStatus(
                        ok
                          ? isAr
                            ? 'تم استيراد النسخة الاحتياطية بنجاح ✨'
                            : 'Backup imported successfully ✨'
                          : isAr
                            ? 'ملف النسخة غير صالح أو تالف — تأكد من اختيار ملف JSON صحيح.'
                            : 'Invalid or corrupted backup file — please choose a valid JSON export.'
                      );
                    }
                    e.target.value = '';
                  }}
                />
              </div>

              {/* Instant QR Code Sync Across Devices */}
              <QrSyncPanel
                state={state}
                theme={theme}
                isAr={isAr}
                labelAccent={labelAccent}
                onImportSyncCode={onImportSyncCode}
              />

              {/* Quick Cross-Device Sync Code (Fallback for large journals) */}
              <div className="rounded-2xl overflow-hidden" style={{backgroundColor: 'var(--theme-soft)'}}>
                <button
                  type="button"
                  onClick={() => setShowSyncCodeBox((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold cursor-pointer"
                  style={{color: labelAccent}}
                >
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5" />
                    {isAr ? 'مزامنة سريعة بكود بين الأجهزة' : 'Quick Cross-Device Sync Code'}
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showSyncCodeBox ? 'rotate-180' : ''}`} />
                </button>
                {showSyncCodeBox && (
                  <div className="px-3.5 pb-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const code = onExportSyncCode();
                        try {
                          await navigator.clipboard.writeText(code);
                          setSyncCopied(true);
                          window.setTimeout(() => setSyncCopied(false), 2200);
                        } catch {
                          setSyncInput(code);
                        }
                      }}
                      className="w-full min-h-[38px] rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {syncCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{syncCopied ? (isAr ? 'تم نسخ كود المزامنة!' : 'Sync code copied!') : isAr ? 'نسخ كود بياناتي' : 'Copy My Sync Code'}</span>
                    </button>
                    <textarea
                      rows={2}
                      value={syncInput}
                      onChange={(e) => setSyncInput(e.target.value)}
                      placeholder={isAr ? 'الصق كود المزامنة (CH27:...) لاستعادة بياناتك' : 'Paste sync code (CH27:...) to restore'}
                      className="w-full rounded-xl p-2 text-[11px] outline-none resize-none"
                      style={{backgroundColor: 'var(--theme-glass-strong)', color: 'var(--theme-ink)'}}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const ok = onImportSyncCode(syncInput);
                        setSyncStatus(
                          ok
                            ? isAr ? 'تمت المزامنة بنجاح! ✨' : 'Synced successfully! ✨'
                            : isAr ? 'الكود غير صحيح، تأكد من نسخه كاملاً.' : 'Invalid sync code.'
                        );
                        if (ok) setSyncInput('');
                      }}
                      className="w-full min-h-[36px] rounded-xl text-xs font-semibold cursor-pointer"
                      style={{backgroundColor: 'var(--theme-glass-strong)'}}
                    >
                      {isAr ? 'استيراد الكود' : 'Restore from Code'}
                    </button>
                  </div>
                )}
                {syncStatus && <p className="text-[11px] text-center font-medium">{syncStatus}</p>}
              </div>

              {/* Reset / Re-run Onboarding Setup */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRerunSetup();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-2xl text-xs font-semibold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
                >
                  {isAr ? '🔄 إعادة تشغيل معالج الإعداد (مع حفظ بياناتي)' : '🔄 Re-run Setup Wizard (keep my data)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onResetWorkspace();
                  }}
                  className="w-full min-h-[40px] px-3 rounded-2xl text-[11px] font-semibold cursor-pointer text-rose-600 dark:text-rose-300"
                  style={{backgroundColor: 'rgba(230, 57, 70, 0.10)'}}
                >
                  {isAr ? 'مسح الكل والبدء من جديد' : 'Reset & Start Fresh'}
                </button>
              </div>
            </div>
            <div
              className="pt-4 pb-1 text-center text-[11px] opacity-60 select-none"
              style={{color: 'var(--theme-muted)', borderTop: '1px solid var(--theme-hairline)'}}
            >
              Developed by Aliaa Amr | تطوير: علياء عمرو
            </div>
              </div>
            )}
          </motion.aside>

          {/* AI Settings Modal with Optional Groq Whisper 3-Step Guide */}
          <ModalPortal open={showAISettings}>
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              className={MODAL_BACKDROP_CLASS}
              onClick={(e) => {
                e.stopPropagation();
                setShowAISettings(false);
              }}
            >
              <motion.div
                initial={{scale: 0.93, y: 14, opacity: 0}}
                animate={{scale: 1, y: 0, opacity: 1}}
                exit={{scale: 0.95, y: 10, opacity: 0}}
                transition={{type: 'spring', stiffness: 320, damping: 28}}
                {...modalEventBlocker}
                className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
                style={{border: `2px solid ${theme.primary}40`}}
              >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3
                        className="font-display text-xl font-bold flex items-center gap-2"
                        style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                      >
                        <KeyRound className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
                        <span>
                          {isAr ? 'إعدادات الذكاء الاصطناعي' : 'AI Settings'}
                        </span>
                      </h3>
                      <p
                        className="text-xs mt-1 leading-relaxed"
                        style={{color: isDarkUI ? '#E2E8F0' : '#475569'}}
                      >
                        {isAr
                          ? 'تقدر تضيف مفتاحك المجاني مباشرة هنا عشان تستخدم الذكاء الاصطناعي والصوت بلا حدود. المفاتيح بتتحفظ على متصفحك فقط.'
                          : 'Add your own free key right here for unlimited AI & voice use. Keys are saved strictly in your browser.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAISettings(false)}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                      style={{
                        backgroundColor: isDarkUI ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
                        color: isDarkUI ? '#FFFFFF' : '#0F172A',
                      }}
                      aria-label={c.close}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Direct In-App API Key Inputs (Saved Locally in Browser) */}
                  <div
                    className="rounded-2xl p-4 space-y-3.5"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.07)' : 'var(--theme-soft)',
                      border: `1.5px solid ${isDarkUI ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.1)'}`,
                    }}
                  >
                    {/* Gemini API Key (Required for AI features) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="user-gemini-key"
                          className="text-xs font-bold flex items-center gap-1.5"
                          style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                        >
                          <span>Gemini API Key</span>
                          <span className="text-[10px] font-semibold" style={{color: labelAccent}}>
                            {isAr ? '(مطلوب)' : '(Required)'}
                          </span>
                        </label>
                        {savedGeminiExists && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: isDarkUI ? 'rgba(52,211,153,0.22)' : 'rgba(16,185,129,0.16)',
                              color: isDarkUI ? '#6EE7B7' : '#047857',
                            }}
                          >
                            {isAr ? 'مُفعّل ✅' : 'Active ✅'}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          id="user-gemini-key"
                          type={showGeminiKey ? 'text' : 'password'}
                          dir="ltr"
                          value={geminiInput}
                          onChange={(e) => setGeminiInput(e.target.value)}
                          placeholder="AIza..."
                          autoComplete="off"
                          spellCheck={false}
                          className="w-full min-h-[42px] rounded-xl ps-3 pe-10 text-xs font-mono outline-none"
                          style={{
                            backgroundColor: isDarkUI ? '#0F172A' : '#FFFFFF',
                            color: isDarkUI ? '#FFFFFF' : '#0F172A',
                            border: `1.5px solid ${isDarkUI ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)'}`,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey((v) => !v)}
                          className="absolute end-2.5 p-1 rounded-lg cursor-pointer"
                          style={{color: isDarkUI ? '#CBD5E1' : '#475569'}}
                          aria-label={showGeminiKey ? 'Hide key' : 'Show key'}
                        >
                          {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Groq API Key (Optional for ultra-fast voice transcription) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="user-groq-key"
                          className="text-xs font-bold flex items-center gap-1.5"
                          style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}
                        >
                          <span>Groq API Key</span>
                          <span className="text-[10px] font-semibold" style={{color: isDarkUI ? '#CBD5E1' : '#64748B'}}>
                            {isAr ? '(اختياري للصوت السريع)' : '(Optional turbo voice)'}
                          </span>
                        </label>
                        {savedGroqExists && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: isDarkUI ? 'rgba(52,211,153,0.22)' : 'rgba(16,185,129,0.16)',
                              color: isDarkUI ? '#6EE7B7' : '#047857',
                            }}
                          >
                            {isAr ? 'مُفعّل ✅' : 'Active ✅'}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          id="user-groq-key"
                          type={showGroqKey ? 'text' : 'password'}
                          dir="ltr"
                          value={groqInput}
                          onChange={(e) => setGroqInput(e.target.value)}
                          placeholder="gsk_..."
                          autoComplete="off"
                          spellCheck={false}
                          className="w-full min-h-[42px] rounded-xl ps-3 pe-10 text-xs font-mono outline-none"
                          style={{
                            backgroundColor: isDarkUI ? '#0F172A' : '#FFFFFF',
                            color: isDarkUI ? '#FFFFFF' : '#0F172A',
                            border: `1.5px solid ${isDarkUI ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)'}`,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowGroqKey((v) => !v)}
                          className="absolute end-2.5 p-1 rounded-lg cursor-pointer"
                          style={{color: isDarkUI ? '#CBD5E1' : '#475569'}}
                          aria-label={showGroqKey ? 'Hide key' : 'Show key'}
                        >
                          {showGroqKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveApiKeys}
                        className="flex-1 min-h-[40px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                      >
                        {isAr ? 'حفظ المفاتيح ✅' : 'Save Keys ✅'}
                      </button>
                      {(savedGeminiExists || savedGroqExists || geminiInput || groqInput) && (
                        <button
                          type="button"
                          onClick={handleClearApiKeys}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: isDarkUI ? 'rgba(244,63,94,0.2)' : 'rgba(244,63,94,0.12)',
                            color: isDarkUI ? '#FDA4AF' : '#BE123C',
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'مسح' : 'Clear'}</span>
                        </button>
                      )}
                    </div>

                    {keyStatusMsg && (
                      <p
                        className="text-xs font-semibold text-center"
                        style={{color: isDarkUI ? '#6EE7B7' : '#047857'}}
                      >
                        {keyStatusMsg}
                      </p>
                    )}
                  </div>

                  {/* Simple 2-Step Guide + Direct Button */}
                  <div
                    className="rounded-2xl p-4 space-y-2.5"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                      border: `1px solid ${isDarkUI ? 'rgba(255,255,255,0.14)' : 'var(--theme-hairline)'}`,
                    }}
                  >
                    <div className="text-xs font-bold" style={{color: labelAccent}}>
                      {isAr ? '🔑 إزاي تجيب مفتاح مجاني في دقيقة واحدة:' : '🔑 Get a free key in 2 easy steps:'}
                    </div>
                    <ol
                      className="space-y-1.5 text-xs leading-relaxed list-decimal list-inside"
                      style={{color: isDarkUI ? '#E2E8F0' : '#334155'}}
                    >
                      <li>
                        {isAr
                          ? 'اضغط الزر تحت وسجّل بحساب Google ثم اضغط Create API Key.'
                          : 'Tap the button below, sign in with Google, and click Create API Key.'}
                      </li>
                      <li>
                        {isAr
                          ? 'انسخ المفتاح وحطه في الخانة فوق واضغط حفظ.'
                          : 'Copy the key, paste it above, and tap Save.'}
                      </li>
                    </ol>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[40px] rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-2"
                    >
                      <span>{isAr ? 'احصل على مفتاح مجاني من Google AI Studio' : 'Get Free Key from Google AI Studio'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[36px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5"
                      style={{
                        backgroundColor: isDarkUI ? 'rgba(255,255,255,0.1)' : 'var(--theme-glass-strong)',
                        color: isDarkUI ? '#FFFFFF' : labelAccent,
                        border: `1px solid ${isDarkUI ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.12)'}`,
                      }}
                    >
                      <span>{isAr ? 'احصل على مفتاح Groq للصوت السريع (اختياري)' : 'Get Optional Groq Key for Faster Voice'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Engine & Quota Summary */}
                  <div
                    className="rounded-2xl p-3.5 space-y-2"
                    style={{
                      backgroundColor: isDarkUI ? 'rgba(255,255,255,0.06)' : 'var(--theme-soft)',
                      border: `1px solid ${isDarkUI ? 'rgba(255,255,255,0.12)' : 'var(--theme-hairline)'}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{color: isDarkUI ? '#FFFFFF' : '#0F172A'}}>
                        {isAr ? 'محرك الصوت الحالي:' : 'Voice Engine:'}
                      </span>
                      <span
                        className="font-bold px-2 py-0.5 rounded-full text-[11px]"
                        style={{
                          backgroundColor:
                            whisperEngine === 'groq-whisper'
                              ? isDarkUI ? 'rgba(52,211,153,0.22)' : 'rgba(16,185,129,0.16)'
                              : `rgba(${theme.primaryRgb}, 0.2)`,
                          color: whisperEngine === 'groq-whisper' ? (isDarkUI ? '#6EE7B7' : '#047857') : labelAccent,
                        }}
                      >
                        {whisperEngine === 'groq-whisper' ? 'Groq Whisper ⚡' : 'Gemini Audio'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{color: isDarkUI ? '#E2E8F0' : '#334155'}}>
                        {isAr ? 'الاستخدام اليومي المتاح:' : 'Daily Requests Left:'}
                      </span>
                      <span
                        className="text-xs font-bold tabular-nums"
                        style={{color: hasUserGeminiKey ? (isDarkUI ? '#6EE7B7' : '#047857') : isDarkUI ? '#FFFFFF' : '#0F172A'}}
                      >
                        {hasUserGeminiKey || savedGeminiExists
                          ? isAr ? 'بلا حدود ♾️' : 'Unlimited ♾️'
                          : `${remainingToday !== null ? remainingToday : dailyLimit} / ${dailyLimit}`}
                      </span>
                    </div>

                    {!(hasUserGeminiKey || savedGeminiExists) && (
                      <div className="h-2 w-full rounded-full overflow-hidden bg-black/15 dark:bg-white/15">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(0, Math.min(100, (((remainingToday !== null ? remainingToday : dailyLimit) / Math.max(1, dailyLimit)) * 100)))}%`,
                            background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                          }}
                        />
                      </div>
                    )}
                    <p
                      className="text-[11px] leading-relaxed"
                      style={{color: isDarkUI ? '#CBD5E1' : '#64748B'}}
                    >
                      {hasUserGeminiKey || savedGeminiExists
                        ? isAr
                          ? 'مفتاحك الشخصي مفعّل على هذا المتصفح، واستخدامك للذكاء الاصطناعي والصوت مفتوح بدون أي حد يومي 💛'
                          : 'Your personal key is active in this browser — AI & voice usage has no daily cap 💛'
                        : isAr
                          ? isF
                            ? `بدون مفتاح خاص، متاح لكِ ${dailyLimit} طلبات يومياً. أضيفي مفتاحكِ المجاني بالأعلى للاستخدام بلا حدود 💛`
                            : `بدون مفتاح خاص، متاح لك ${dailyLimit} طلبات يومياً. أضف مفتاحك المجاني بالأعلى للاستخدام بلا حدود 💛`
                          : `Without a personal key, you have ${dailyLimit} free requests per day. Add your free key above for unlimited use 💛`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAISettings(false)}
                    className="w-full min-h-[42px] rounded-2xl text-sm font-semibold theme-btn-primary cursor-pointer"
                  >
                    {isAr ? 'تم' : 'Done'}
                  </button>
              </motion.div>
            </motion.div>
          </ModalPortal>
      </motion.div>
    </ModalPortal>
  );
};
