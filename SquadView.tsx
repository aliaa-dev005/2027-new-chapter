import React, {useMemo, useState} from 'react';
import {motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Flame,
  Link2,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {AppState, SquadChallenge, SquadMember, SquadMetric, ThemeWorld} from '../types';
import {
  buildProgressShareText,
  buildSquadInviteLink,
  decodeProgressCode,
  decodeSquadInvite,
  encodeProgressCode,
  encodeSquadInvite,
} from '../utils/squadCodes';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface SquadViewProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO: string;
  onCreateChallenge: (payload: {
    title: string;
    emoji: string;
    metric: SquadMetric;
    target: number;
    durationDays: number;
    startDate: string;
    selfEmoji?: string;
  }) => string;
  onImportChallenge: (challenge: SquadChallenge, selfEmoji?: string) => void;
  onDeleteChallenge: (id: string) => void;
  onUpdateSelfProgress: (
    challengeId: string,
    progress: number,
    streak?: number,
    selfName?: string,
    selfEmoji?: string
  ) => void;
  onUpsertFriendProgress: (
    challengeId: string,
    friend: Omit<SquadMember, 'cheers' | 'isSelf'> & {cheers?: number}
  ) => void;
  onRemoveMember: (challengeId: string, memberId: string) => void;
  onSendCheer: (challengeId: string, memberId: string, emoji: string) => void;
  onClaimReward?: (challengeId: string) => boolean;
  onToggleFriendshipFrame?: () => void;
}

const CHALLENGE_EMOJIS = ['🏆', '📚', '💧', '👟', '🔥', '✍️', '🧘', '🎯', '🌟', '☕'];
const AVATAR_EMOJIS = ['🌟', '🦋', '🦁', '🌸', '🚀', '🐼', '🦊', '🍀', '💎', '🎨', '⚡', '🐝'];
const CHEER_STICKERS = ['👏', '🔥', '💪', '🎉', '⭐'];

const METRIC_META: Record<
  SquadMetric,
  {labelAr: string; unitAr: string; labelEn: string; unitEn: string; step: number; defaultTarget: number}
> = {
  study_hours: {
    labelAr: 'ساعات مذاكرة',
    unitAr: 'ساعة',
    labelEn: 'Study Hours',
    unitEn: 'hrs',
    step: 0.5,
    defaultTarget: 14,
  },
  water_cups: {
    labelAr: 'كوبايات مياه',
    unitAr: 'كوب',
    labelEn: 'Water Cups',
    unitEn: 'cups',
    step: 1,
    defaultTarget: 56,
  },
  sparks: {
    labelAr: 'نقاط / شرارات',
    unitAr: 'نقطة',
    labelEn: 'Points / Sparks',
    unitEn: 'pts',
    step: 10,
    defaultTarget: 300,
  },
  days_active: {
    labelAr: 'أيام التزام',
    unitAr: 'يوم',
    labelEn: 'Active Days',
    unitEn: 'days',
    step: 1,
    defaultTarget: 7,
  },
};

const QUICK_PRESETS: Array<{
  titleAr: string;
  titleEn: string;
  emoji: string;
  metric: SquadMetric;
  target: number;
  days: number;
}> = [
  {
    titleAr: 'أكتر حد يذاكر ساعات الأسبوع ده',
    titleEn: 'Most Study Hours This Week',
    emoji: '📚',
    metric: 'study_hours',
    target: 14,
    days: 7,
  },
  {
    titleAr: 'تحدي الالتزام بالمياه 7 أيام',
    titleEn: '7-Day Hydration Challenge',
    emoji: '💧',
    metric: 'water_cups',
    target: 56,
    days: 7,
  },
  {
    titleAr: 'سباق الشرارات والإنجازات',
    titleEn: 'Sparks & Wins Race',
    emoji: '🔥',
    metric: 'sparks',
    target: 350,
    days: 14,
  },
  {
    titleAr: 'أسبوع التزام يومي بدون انقطاع',
    titleEn: '7-Day Unbroken Streak',
    emoji: '🎯',
    metric: 'days_active',
    target: 7,
    days: 7,
  },
];

export const SquadView: React.FC<SquadViewProps> = ({
  state,
  theme,
  todayISO,
  onCreateChallenge,
  onImportChallenge,
  onDeleteChallenge,
  onUpdateSelfProgress,
  onUpsertFriendProgress,
  onRemoveMember,
  onSendCheer,
  onClaimReward,
  onToggleFriendshipFrame,
}) => {
  const isAr = state.language === 'ar';
  const isEg = isAr && state.arabicTone !== 'msa';
  const isF = state.gender === 'female';
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

  const challenges = state.squadChallenges || [];
  const [activeId, setActiveId] = useState<string>(challenges[0]?.id || '');

  const activeChallenge = useMemo(
    () => challenges.find((c) => c.id === activeId) || challenges[0] || null,
    [challenges, activeId]
  );

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showSyncFriendModal, setShowSyncFriendModal] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newEmoji, setNewEmoji] = useState('🏆');
  const [newMetric, setNewMetric] = useState<SquadMetric>('study_hours');
  const [newTarget, setNewTarget] = useState(14);
  const [newDays, setNewDays] = useState(7);
  const [selfAvatar, setSelfAvatar] = useState('🌟');

  // Join / Import state
  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');

  // Friend Progress sync state
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [friendCodeError, setFriendCodeError] = useState('');
  const [manualFriendName, setManualFriendName] = useState('');
  const [manualFriendEmoji, setManualFriendEmoji] = useState('🌸');
  const [manualFriendProgress, setManualFriendProgress] = useState('0');
  const [manualFriendStreak, setManualFriendStreak] = useState('1');

  // Share tab inside Share modal
  const [shareTab, setShareTab] = useState<'invite' | 'progress'>('invite');
  const [copiedKey, setCopiedKey] = useState('');

  const copyText = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      showToast(isAr ? 'اتنسخ خلاص! ابعته لأصحابك ✨' : 'Copied! Share it with your friends ✨');
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      showToast(isAr ? 'حدد الكود وانسخه يدوياً.' : 'Select and copy the code manually.');
    }
  };

  const nativeShare = async (title: string, text: string, url?: string) => {
    if (navigator.share) {
      try {
        await navigator.share({title, text, url});
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy below
      }
    }
    await copyText(url ? `${text}\n${url}` : text, 'share');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const id = onCreateChallenge({
      title: newTitle.trim(),
      emoji: newEmoji,
      metric: newMetric,
      target: Math.max(1, Number(newTarget) || 7),
      durationDays: Math.max(1, Number(newDays) || 7),
      startDate: todayISO,
      selfEmoji: selfAvatar,
    });
    setActiveId(id);
    setNewTitle('');
    setShowCreateModal(false);
    confetti({particleCount: 55, spread: 70, origin: {y: 0.65}, colors: [theme.primary, '#FFD166', '#FFFFFF']});
    showToast(isAr ? 'التحدي اتعمل! ابعت كود الدعوة لأصحابك 🏆' : 'Challenge created! Share the invite code with friends 🏆');
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const decoded = decodeSquadInvite(joinInput);
    if (!decoded) {
      setJoinError(
        isAr
          ? 'الكود أو الرابط مش مظبوط — اتأكد إنك نسخته كامل.'
          : 'Invalid invite code or link — please check and try again.'
      );
      return;
    }
    onImportChallenge(decoded, selfAvatar);
    setActiveId(decoded.id);
    setJoinInput('');
    setJoinError('');
    setShowJoinModal(false);
    confetti({particleCount: 60, spread: 75, origin: {y: 0.6}, colors: [theme.primary, '#10B981', '#FFD166']});
    showToast(isAr ? `انضميت لتحدي «${decoded.title}» 🎉` : `Joined "${decoded.title}" 🎉`);
  };

  const computeAutoProgress = (challenge: SquadChallenge): number => {
    const start = challenge.startDate || todayISO;
    if (challenge.metric === 'study_hours') {
      const logHoursByDate: Record<string, number> = {};
      (state.studyLogs || []).forEach((l) => {
        if (!l.date || l.date >= start) {
          logHoursByDate[l.date] = (logHoursByDate[l.date] || 0) + (Number(l.hours) || 0);
        }
      });
      const stampHoursByDate: Record<string, number> = {};
      (state.passportStamps || []).forEach((st) => {
        if (!st.date || st.date >= start) {
          stampHoursByDate[st.date] = (stampHoursByDate[st.date] || 0) + (Number(st.minutes) || 0) / 60;
        }
      });
      const allDates = new Set([...Object.keys(logHoursByDate), ...Object.keys(stampHoursByDate)]);
      let totalHours = 0;
      allDates.forEach((d) => {
        totalHours += Math.max(logHoursByDate[d] || 0, stampHoursByDate[d] || 0);
      });
      return Number(totalHours.toFixed(1));
    }
    if (challenge.metric === 'water_cups') {
      let cups = 0;
      Object.entries(state.dailyHabits || {}).forEach(([date, h]) => {
        if (date >= start) {
          cups += Number(h?.water) || 0;
        }
      });
      return cups;
    }
    if (challenge.metric === 'sparks') {
      return Math.max(Number(state.sparks) || 0, Number(state.totalSparksEarned) || 0);
    }
    // days_active: count active days across habits, supplements, study logs, and journal entries
    const activeDates = new Set<string>();
    Object.entries(state.dailyHabits || {}).forEach(([date, h]) => {
      if (
        date >= start &&
        ((Number(h?.water) || 0) > 0 ||
          (Number(h?.quranPages) || 0) > 0 ||
          (Number(h?.steps) || 0) > 0 ||
          (h?.supplements?.length || 0) > 0 ||
          Object.values(h?.custom || {}).some((v) => (Number(v) || 0) > 0))
      ) {
        activeDates.add(date);
      }
    });
    (state.studyLogs || []).forEach((l) => {
      if (l.date >= start && (Number(l.hours) || 0) > 0) activeDates.add(l.date);
    });
    (state.journalEntries || []).forEach((j) => {
      if (j.date >= start) activeDates.add(j.date);
    });
    return Math.max(activeDates.size, Number(state.streakCount) || 0);
  };

  const handleImportFriendCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge) return;
    const decoded = decodeProgressCode(friendCodeInput);
    if (!decoded) {
      setFriendCodeError(
        isAr
          ? 'كود التقدم مش مظبوط — اطلب من صاحبك ينسخ كود الـ PRG كامل.'
          : 'Invalid progress code — ask your friend to copy the full PRG code.'
      );
      return;
    }
    onUpsertFriendProgress(activeChallenge.id, decoded.member);
    setFriendCodeInput('');
    setFriendCodeError('');
    setShowSyncFriendModal(false);
    confetti({particleCount: 40, spread: 60, origin: {y: 0.6}, colors: [theme.primary, '#FFD166']});
    showToast(
      isAr
        ? `اتحدث تقدم ${decoded.member.emoji} ${decoded.member.name} على اللوحة!`
        : `Updated ${decoded.member.emoji} ${decoded.member.name} on the leaderboard!`
    );
  };

  const handleManualFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge || !manualFriendName.trim()) return;
    onUpsertFriendProgress(activeChallenge.id, {
      id: `fr-${manualFriendName.trim().toLowerCase().replace(/\s+/g, '-')}`,
      name: manualFriendName.trim(),
      emoji: manualFriendEmoji,
      progress: Math.max(0, Number(manualFriendProgress) || 0),
      streak: Math.max(0, Math.round(Number(manualFriendStreak) || 0)),
      updatedAt: new Date().toISOString(),
    });
    setManualFriendName('');
    setManualFriendProgress('0');
    setShowSyncFriendModal(false);
    showToast(isAr ? 'اتضاف/اتحدث صاحبك في التحدي 🙌' : 'Friend card updated on the board 🙌');
  };

  const selfMember = activeChallenge?.members.find((m) => m.isSelf) || null;
  const sortedMembers = useMemo(() => {
    if (!activeChallenge) return [];
    return [...activeChallenge.members].sort((a, b) => {
      if (b.progress !== a.progress) return b.progress - a.progress;
      return b.streak - a.streak;
    });
  }, [activeChallenge]);

  const metricInfo = activeChallenge ? METRIC_META[activeChallenge.metric] : METRIC_META.study_hours;

  const daysLeft = useMemo(() => {
    if (!activeChallenge) return 0;
    const startMs = new Date(`${activeChallenge.startDate}T00:00:00`).getTime();
    const endMs = startMs + activeChallenge.durationDays * 86400000;
    const nowMs = new Date(`${todayISO}T00:00:00`).getTime();
    return Math.max(0, Math.ceil((endMs - nowMs) / 86400000));
  }, [activeChallenge, todayISO]);

  const triggerCheer = (member: SquadMember, emoji: string) => {
    if (!activeChallenge) return;
    onSendCheer(activeChallenge.id, member.id, emoji);
    confetti({
      particleCount: 24,
      spread: 50,
      origin: {y: 0.72},
      colors: [theme.primary, '#FFD166', '#F43F5E', '#10B981'],
    });
    showToast(
      isAr
        ? `بعتّ تشجيع ${emoji} لـ ${member.name}!`
        : `Sent ${emoji} cheer to ${member.name}!`
    );
  };

  return (
    <div className="space-y-5 pb-32">
      {/* Header Banner */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
              <Trophy className="w-6 h-6 shrink-0" style={{color: labelAccent}} />
              <span>{isAr ? (isEg ? 'مع أصحابي · تحديات الأصدقاء' : 'تحديات الأصدقاء والمنافسة اللطيفة') : 'Friendly Squad & Challenges'}</span>
              <span aria-hidden="true">🏆</span>
            </h1>
            <p className="text-xs sm:text-sm max-w-2xl" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? isEg
                  ? isF
                    ? 'اعملي تحدي مع صحابك، ابعتيلهم رابط الدعوة، وتبادلوا كود التقدم اليومي وشجّعوا بعض من غير سيرفر أو تسجيل حسابات ✨'
                    : 'اعمل تحدي مع صحابك، ابعتلهم رابط الدعوة، وتبادلوا كود التقدم اليومي وشجّعوا بعض من غير سيرفر أو تسجيل حسابات ✨'
                  : 'أنشئ تحدياً جماعياً، شارك رابط الدعوة، وتبادل رموز التقدم اليومي مع أصدقائك بسهولة وبدون خادم ✨'
                : 'Create group challenges, share an invite link, exchange quick daily progress codes, and cheer each other on — zero server setup ✨'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowJoinModal(true)}
              className="min-h-[42px] px-4 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              <Link2 className="w-4 h-4" />
              <span>{isAr ? 'انضم بكود / رابط' : 'Join with Code'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="min-h-[42px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'تحدي جديد' : 'New Challenge'}</span>
            </button>
          </div>
        </div>

        {/* Challenge Selector Tabs */}
        {challenges.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            {challenges.map((ch) => {
              const active = activeChallenge?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveId(ch.id)}
                  className="min-h-[40px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? theme.primary : 'var(--theme-soft)',
                    color: active ? theme.onPrimary : 'var(--theme-ink)',
                    border: active ? '1.5px solid transparent' : '1px solid var(--theme-hairline)',
                  }}
                >
                  <span>{ch.emoji}</span>
                  <span>{ch.title}</span>
                  <span className="opacity-75 tabular-nums">({ch.members.length})</span>
                </button>
              );
            })}
          </div>
        )}
      </motion.section>

      {toast && (
        <div
          className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-center shadow-md"
          style={{backgroundColor: theme.primary, color: theme.onPrimary}}
        >
          {toast}
        </div>
      )}

      {/* Empty State */}
      {!activeChallenge ? (
        <section className="glass-card rounded-3xl p-8 text-center space-y-4">
          <div className="text-5xl">🤝🏆</div>
          <h2 className="font-display text-xl font-bold">
            {isAr ? 'لسه مفيش تحدي مع صحابك!' : 'No Squad Challenges Yet!'}
          </h2>
          <p className="text-xs sm:text-sm max-w-md mx-auto" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? 'ابدأ بأحد التحديات الجاهزة أو اصنع تحديك الخاص وابعت الكود لأصحابك على واتساب!'
              : 'Start from a quick preset below or create your own challenge and share the code on WhatsApp!'}
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5 max-w-xl mx-auto pt-2">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.titleEn}
                type="button"
                onClick={() => {
                  const id = onCreateChallenge({
                    title: isAr ? p.titleAr : p.titleEn,
                    emoji: p.emoji,
                    metric: p.metric,
                    target: p.target,
                    durationDays: p.days,
                    startDate: todayISO,
                    selfEmoji: selfAvatar,
                  });
                  setActiveId(id);
                  showToast(isAr ? 'التحدي جاهز! شاركه مع أصحابك ✨' : 'Challenge ready! Share it with friends ✨');
                }}
                className="rounded-2xl p-3.5 text-start flex items-center gap-3 cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--theme-glass-strong)',
                  border: '1px solid var(--theme-hairline)',
                }}
              >
                <span className="text-2xl shrink-0">{p.emoji}</span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{isAr ? p.titleAr : p.titleEn}</div>
                  <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                    {p.target} {isAr ? METRIC_META[p.metric].unitAr : METRIC_META[p.metric].unitEn} · {p.days}{' '}
                    {isAr ? 'يوم' : 'days'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Challenge Info & My Daily Progress */}
          <div className="lg:col-span-5 space-y-4">
            <section className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-sm"
                    style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`}}
                  >
                    {activeChallenge.emoji}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold leading-snug">{activeChallenge.title}</h2>
                    <div className="text-[11px] font-medium flex flex-wrap items-center gap-2 mt-0.5" style={{color: 'var(--theme-muted)'}}>
                      <span>
                        🎯 {activeChallenge.target} {isAr ? metricInfo.unitAr : metricInfo.unitEn}
                      </span>
                      <span>·</span>
                      <span>
                        ⏳ {daysLeft} {isAr ? 'يوم متبقي' : 'days left'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteChallenge(activeChallenge.id);
                    setActiveId('');
                  }}
                  aria-label={isAr ? 'حذف التحدي' : 'Delete challenge'}
                  className="p-2 rounded-xl opacity-55 hover:opacity-100 text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShareTab('invite');
                    setShowShareModal(true);
                  }}
                  className="min-h-[42px] px-3 rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isAr ? 'دعوة أصحابي' : 'Invite Friends'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareTab('progress');
                    setShowShareModal(true);
                  }}
                  className="min-h-[42px] px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--theme-soft)',
                    color: 'var(--theme-ink)',
                    border: '1px solid var(--theme-hairline)',
                  }}
                >
                  <Copy className="w-4 h-4" />
                  <span>{isAr ? 'كود تقدمي' : 'My Sync Code'}</span>
                </button>
              </div>

              {/* 7-Day Friend Challenge Reward Banner (+100 Sparks + Friendship Frame) */}
              {activeChallenge.durationDays >= 7 && (() => {
                const selfDone = Boolean(selfMember && selfMember.progress >= activeChallenge.target);
                const friendDone = activeChallenge.members.some((m) => !m.isSelf && m.progress >= activeChallenge.target);
                const canClaim = !activeChallenge.rewardClaimed && selfDone && friendDone && Boolean(onClaimReward);
                return (
                  <div
                    className="rounded-2xl p-3.5 space-y-2.5"
                    style={{
                      background: activeChallenge.rewardClaimed
                        ? 'linear-gradient(135deg, rgba(244,114,182,0.16), rgba(251,191,36,0.16))'
                        : 'linear-gradient(135deg, rgba(251,191,36,0.14), rgba(244,114,182,0.12))',
                      border: '1.5px solid rgba(244,114,182,0.42)',
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl leading-none shrink-0">🫶</span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-extrabold">
                          {activeChallenge.rewardClaimed
                            ? isAr
                              ? 'استلمتوا مكافأة الصداقة! (+100 ⚡ + فريم الصداقة 🖼️)'
                              : 'Friendship Reward Claimed! (+100 ⚡ + Friendship Frame 🖼️)'
                            : isAr
                              ? 'مكافأة إكمال التحدي سوا: +100 ⚡ وفريم الصداقة 🖼️'
                              : 'Together Reward: +100 ⚡ Sparks & Friendship Frame 🖼️'}
                        </div>
                        <p className="text-[11px] leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                          {activeChallenge.rewardClaimed
                            ? isAr
                              ? 'الفريم مفتوح الآن لصور الجورنال والفيجن بورد وبروفايلات لوحة الأصدقاء.'
                              : 'Your Friendship Frame is unlocked for Leaderboard avatars, Journal photos & Vision Board frames.'
                            : isAr
                              ? 'لما إنت وصاحبك توصلوا للهدف في تحدي 7 أيام أو أكتر، الاتنين بتاخدوا 100 شرارة وفريم الصداقة!'
                              : 'When both you and a friend hit the goal in a 7+ day challenge, you both earn 100 Sparks and the Friendship Frame!'}
                        </p>
                      </div>
                    </div>
                    {canClaim && (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = onClaimReward?.(activeChallenge.id);
                          if (ok) {
                            confetti({
                              particleCount: 90,
                              spread: 85,
                              origin: {y: 0.6},
                              colors: ['#EC4899', '#F59E0B', '#FDE047', '#FFFFFF'],
                            });
                            showToast(
                              isAr
                                ? 'مبروك! +100 ⚡ شرارة واتفتح فريم الصداقة 🖼️ ليك ولصاحبك!'
                                : 'Congrats! +100 ⚡ Sparks & Friendship Frame 🖼️ unlocked!'
                            );
                          }
                        }}
                        className="w-full min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer shadow-sm transition-transform active:scale-[0.98]"
                        style={{
                          background: 'linear-gradient(135deg, #EC4899, #F59E0B)',
                          color: '#FFFFFF',
                        }}
                      >
                        {isAr ? 'استلم المكافأة الآن (+100 ⚡ + فريم الصداقة) 🎉' : 'Claim Reward (+100 ⚡ + Friendship Frame) 🎉'}
                      </button>
                    )}
                  </div>
                );
              })()}
            </section>

            {/* My Own Progress Quick Controls */}
            {selfMember && (
              <section className="glass-card rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{selfMember.emoji}</span>
                    <div>
                      <div className="text-xs font-bold">{selfMember.name} ({isAr ? 'أنت' : 'You'})</div>
                      <div className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                        🔥 {selfMember.streak} {isAr ? 'يوم ستريك' : 'day streak'}
                      </div>
                    </div>
                  </div>
                  <div className="text-end tabular-nums">
                    <div className="text-2xl font-extrabold" style={{color: labelAccent}}>
                      {selfMember.progress}
                    </div>
                    <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                      / {activeChallenge.target} {isAr ? metricInfo.unitAr : metricInfo.unitEn}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2.5 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.round((selfMember.progress / activeChallenge.target) * 100))}%`,
                      background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelfProgress(
                        activeChallenge.id,
                        Math.max(0, Number((selfMember.progress - metricInfo.step).toFixed(1))),
                        state.streakCount
                      )
                    }
                    className="min-h-[40px] px-3 rounded-xl text-xs font-bold cursor-pointer"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    −{metricInfo.step}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelfProgress(
                        activeChallenge.id,
                        Number((selfMember.progress + metricInfo.step).toFixed(1)),
                        state.streakCount
                      )
                    }
                    className="min-h-[40px] px-4 rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
                  >
                    +{metricInfo.step} {isAr ? metricInfo.unitAr : metricInfo.unitEn}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const autoVal = computeAutoProgress(activeChallenge);
                      const nextStreak = Math.max(selfMember.streak || 0, Number(state.streakCount) || 0);
                      if (autoVal > selfMember.progress) {
                        onUpdateSelfProgress(activeChallenge.id, autoVal, nextStreak);
                        confetti({particleCount: 30, spread: 55, origin: {y: 0.7}, colors: [theme.primary, '#FFD166']});
                        showToast(
                          isAr
                            ? `اتسحب تقدمك الفعلي: ${autoVal} ${metricInfo.unitAr} ✨`
                            : `Synced your real progress: ${autoVal} ${metricInfo.unitEn} ✨`
                        );
                      } else if (autoVal === 0) {
                        showToast(
                          isAr
                            ? `مفيش تسجيلات جديدة من يوم ${activeChallenge.startDate} لسه — تقدمك الحالي (${selfMember.progress}) محفوظ ✨`
                            : `No new tracker logs since ${activeChallenge.startDate} — keeping your current score (${selfMember.progress}) ✨`
                        );
                      } else {
                        onUpdateSelfProgress(activeChallenge.id, selfMember.progress, nextStreak);
                        showToast(
                          isAr
                            ? `تقدمك متزامن فعلاً (المسجّل: ${autoVal} ${metricInfo.unitAr} · الحالي: ${selfMember.progress}) ✅`
                            : `Already up to date (logged: ${autoVal} ${metricInfo.unitEn} · current: ${selfMember.progress}) ✅`
                        );
                      }
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ms-auto cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor: theme.isDark ? `rgba(${theme.primaryRgb}, 0.28)` : `rgba(${theme.primaryRgb}, 0.14)`,
                      border: `1.5px solid ${theme.isDark ? theme.primary : `rgba(${theme.primaryRgb}, 0.45)`}`,
                      color: theme.isDark ? '#FFFFFF' : labelAccent,
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مزامنة تلقائية' : 'Auto-Sync'}</span>
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Lively Squad Leaderboard */}
          <section className="lg:col-span-7 glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5" style={{color: labelAccent}} />
                <span>{isAr ? 'لوحة المتصدرين 🏆' : 'Squad Leaderboard 🏆'}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {state.unlockedFriendshipFrame && onToggleFriendshipFrame && (
                  <button
                    type="button"
                    onClick={onToggleFriendshipFrame}
                    className="min-h-[38px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                    style={{
                      background: state.squadFriendshipFrameEquipped
                        ? 'linear-gradient(135deg, #EC4899, #F59E0B)'
                        : 'var(--theme-soft)',
                      color: state.squadFriendshipFrameEquipped ? '#FFFFFF' : 'var(--theme-ink)',
                      border: '1px solid rgba(236,72,153,0.45)',
                    }}
                  >
                    <span>🫶</span>
                    <span>
                      {state.squadFriendshipFrameEquipped
                        ? isAr ? 'فريم الصداقة: مفعّل' : 'Friendship Frame: On'
                        : isAr ? 'تفعيل فريم الصداقة' : 'Wear Friendship Frame'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSyncFriendModal(true)}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 shadow-sm"
                  style={{
                    backgroundColor: theme.isDark ? `rgba(${theme.primaryRgb}, 0.30)` : `rgba(${theme.primaryRgb}, 0.14)`,
                    border: `1.5px solid ${theme.isDark ? '#E2E8F0' : `rgba(${theme.primaryRgb}, 0.50)`}`,
                    color: theme.isDark ? '#FFFFFF' : labelAccent,
                  }}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isAr ? 'تحديث / إضافة صديق' : 'Import Friend Code'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {sortedMembers.map((member, idx) => {
                const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                const pct = Math.min(100, Math.round((member.progress / Math.max(1, activeChallenge.target)) * 100));
                const showAvatarFrame = member.isSelf
                  ? Boolean(state.unlockedFriendshipFrame && state.squadFriendshipFrameEquipped)
                  : Boolean(activeChallenge.rewardClaimed && member.progress >= activeChallenge.target);
                return (
                  <motion.div
                    key={member.id}
                    layout
                    className="rounded-2xl p-3.5 sm:p-4 space-y-2.5"
                    style={{
                      backgroundColor: member.isSelf ? `rgba(${theme.primaryRgb}, 0.12)` : 'var(--theme-soft)',
                      border: `1.5px solid ${idx === 0 ? '#F59E0B88' : member.isSelf ? theme.primary + '66' : 'var(--theme-hairline)'}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg font-extrabold w-7 text-center shrink-0 tabular-nums">
                          {rankIcon}
                        </span>
                        <div
                          className={`relative shrink-0 flex items-center justify-center rounded-full ${showAvatarFrame ? 'p-[3px] shadow-md' : ''}`}
                          style={
                            showAvatarFrame
                              ? {
                                  background: 'linear-gradient(135deg, #EC4899 0%, #F59E0B 50%, #FB7185 100%)',
                                }
                              : undefined
                          }
                        >
                          <span
                            className={`text-2xl leading-none flex items-center justify-center ${showAvatarFrame ? 'w-10 h-10 rounded-full bg-white dark:bg-slate-900' : ''}`}
                          >
                            {member.emoji}
                          </span>
                          {showAvatarFrame && (
                            <span
                              className="absolute -bottom-1 -end-1 w-4 h-4 rounded-full bg-white dark:bg-slate-900 text-[10px] flex items-center justify-center shadow"
                              aria-hidden="true"
                            >
                              🫶
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate flex items-center gap-1.5">
                            <span>{member.name}</span>
                            {member.isSelf && (
                              <span
                                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                                style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                              >
                                {isAr ? 'أنت' : 'You'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] flex items-center gap-2" style={{color: 'var(--theme-muted)'}}>
                            <span className="inline-flex items-center gap-0.5">
                              <Flame className="w-3 h-3 text-amber-500" />
                              {member.streak}
                            </span>
                            {member.cheers > 0 && (
                              <span>
                                {member.lastCheerEmoji || '👏'} {member.cheers}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-end tabular-nums">
                          <div className="text-base font-extrabold" style={{color: idx === 0 ? '#D97706' : labelAccent}}>
                            {member.progress}
                          </div>
                          <div className="text-[10px]" style={{color: 'var(--theme-muted)'}}>
                            {pct}%
                          </div>
                        </div>
                        {!member.isSelf && (
                          <button
                            type="button"
                            onClick={() => onRemoveMember(activeChallenge.id, member.id)}
                            aria-label={isAr ? 'إزالة' : 'Remove'}
                            className="p-1.5 opacity-40 hover:opacity-100 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-2 rounded-full overflow-hidden" style={{backgroundColor: 'var(--theme-hairline)'}}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          background:
                            idx === 0
                              ? 'linear-gradient(90deg, #F59E0B, #EF4444)'
                              : `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                        }}
                      />
                    </div>

                    {/* One-tap Cheer Stickers */}
                    <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                      <span className="text-[10px] font-medium" style={{color: 'var(--theme-muted)'}}>
                        {isAr ? 'تشجيع سريع:' : 'Quick cheer:'}
                      </span>
                      <div className="flex items-center gap-1">
                        {CHEER_STICKERS.map((sticker) => (
                          <button
                            key={sticker}
                            type="button"
                            onClick={() => triggerCheer(member, sticker)}
                            className="w-8 h-8 rounded-xl text-sm flex items-center justify-center cursor-pointer transition-transform active:scale-125 hover:scale-110"
                            style={{backgroundColor: 'var(--theme-glass-strong)'}}
                            title={isAr ? `تشجيع بـ ${sticker}` : `Cheer with ${sticker}`}
                          >
                            {sticker}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Modal 1: Create Friend Challenge */}
      <ModalPortal open={showCreateModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowCreateModal(false)}
        >
          <motion.form
            onSubmit={handleCreateSubmit}
            initial={{scale: 0.94, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.95, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-6 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">{isAr ? 'تحدي أصدقاء جديد 🏆' : 'New Friend Challenge 🏆'}</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.titleEn}
                  type="button"
                  onClick={() => {
                    setNewTitle(isAr ? p.titleAr : p.titleEn);
                    setNewEmoji(p.emoji);
                    setNewMetric(p.metric);
                    setNewTarget(p.target);
                    setNewDays(p.days);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)'}}
                >
                  {p.emoji} {isAr ? p.titleAr : p.titleEn}
                </button>
              ))}
            </div>

            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={isAr ? 'اسم التحدي (مثلاً: أكتر حد يذاكر ساعات الأسبوع ده)' : 'Challenge name (e.g., Most Study Hours)'}
              className="w-full min-h-[44px] rounded-2xl px-3.5 text-sm outline-none"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            />

            <div className="flex flex-wrap gap-1.5">
              {CHALLENGE_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewEmoji(em)}
                  className="w-9 h-9 rounded-xl text-lg cursor-pointer"
                  style={{backgroundColor: newEmoji === em ? theme.primary : 'var(--theme-soft)'}}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? 'نوع التحدي' : 'Metric'}
                </label>
                <select
                  value={newMetric}
                  onChange={(e) => {
                    const m = e.target.value as SquadMetric;
                    setNewMetric(m);
                    setNewTarget(METRIC_META[m].defaultTarget);
                  }}
                  className="w-full min-h-[42px] rounded-xl px-2.5 text-xs font-semibold outline-none bg-white text-slate-900 dark:bg-slate-900 dark:text-white border border-slate-300 dark:border-slate-600"
                  style={{
                    backgroundColor: theme.isDark ? '#0f172a' : '#ffffff',
                    color: theme.isDark ? '#ffffff' : '#0f172a',
                    colorScheme: theme.isDark ? 'dark' : 'light',
                  }}
                >
                  {(Object.keys(METRIC_META) as SquadMetric[]).map((m) => (
                    <option
                      key={m}
                      value={m}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                      style={{
                        backgroundColor: theme.isDark ? '#0f172a' : '#ffffff',
                        color: theme.isDark ? '#ffffff' : '#0f172a',
                      }}
                    >
                      {isAr ? METRIC_META[m].labelAr : METRIC_META[m].labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                  {isAr ? `الهدف (${METRIC_META[newMetric].unitAr})` : `Goal (${METRIC_META[newMetric].unitEn})`}
                </label>
                <input
                  type="number"
                  min={1}
                  value={newTarget}
                  onChange={(e) => setNewTarget(Number(e.target.value) || 1)}
                  className="w-full min-h-[42px] rounded-xl px-3 text-sm font-bold outline-none tabular-nums"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'مدة التحدي' : 'Duration'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setNewDays(d)}
                    className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: newDays === d ? theme.primary : 'var(--theme-soft)',
                      color: newDays === d ? theme.onPrimary : 'var(--theme-ink)',
                    }}
                  >
                    {d} {isAr ? 'يوم' : 'days'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                {isAr ? 'أيقونتك في اللوحة:' : 'Your avatar emoji:'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setSelfAvatar(em)}
                    className="w-9 h-9 rounded-xl text-lg cursor-pointer"
                    style={{backgroundColor: selfAvatar === em ? theme.primary : 'var(--theme-soft)'}}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="w-full min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer">
              {isAr ? 'إنشاء التحدي وتوليد الكود ✨' : 'Create & Generate Code ✨'}
            </button>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal 2: Join Challenge via Invite Code / Link */}
      <ModalPortal open={showJoinModal}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowJoinModal(false)}
        >
          <motion.form
            onSubmit={handleJoinSubmit}
            initial={{scale: 0.94, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.95, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-6 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{isAr ? 'انضمام لتحدي أصدقاء 🔗' : 'Join a Friend Challenge 🔗'}</h3>
              <button type="button" onClick={() => setShowJoinModal(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'الصق رابط الدعوة أو كود التحدي (SQD-...) اللي صاحبك بعتهولك.'
                : 'Paste the invite link or challenge code (SQD-...) shared by your friend.'}
            </p>
            <textarea
              rows={3}
              required
              dir="ltr"
              value={joinInput}
              onChange={(e) => {
                setJoinInput(e.target.value);
                setJoinError('');
              }}
              placeholder="SQD-... or https://...?squad=..."
              className="w-full rounded-2xl p-3 text-xs font-mono outline-none"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            />
            {joinError && <p className="text-xs text-rose-500 font-medium">{joinError}</p>}
            <button type="submit" className="w-full min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer">
              {isAr ? 'دخول التحدي 🎉' : 'Join Challenge 🎉'}
            </button>
          </motion.form>
        </motion.div>
      </ModalPortal>

      {/* Modal 3: Share Invite Link / Code & My Daily Progress Code */}
      <ModalPortal open={Boolean(showShareModal && activeChallenge)}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowShareModal(false)}
        >
          <motion.div
            initial={{scale: 0.94, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.95, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-6 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{isAr ? 'مشاركة مع أصحابي 📤' : 'Share with Friends 📤'}</h3>
              <button type="button" onClick={() => setShowShareModal(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
              <button
                type="button"
                onClick={() => setShareTab('invite')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: shareTab === 'invite' ? theme.primary : 'transparent',
                  color: shareTab === 'invite' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {isAr ? 'رابط / كود الدعوة' : 'Invite Link & Code'}
              </button>
              <button
                type="button"
                onClick={() => setShareTab('progress')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: shareTab === 'progress' ? theme.primary : 'transparent',
                  color: shareTab === 'progress' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {isAr ? 'كود تقدمي اليومي' : 'Daily Progress Code'}
              </button>
            </div>

            {activeChallenge && shareTab === 'invite' && (() => {
              const inviteCode = encodeSquadInvite(activeChallenge, selfMember || undefined);
              const inviteLink = buildSquadInviteLink(activeChallenge, selfMember || undefined);
              return (
                <div className="space-y-3">
                  <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'كود الدعوة (SQD):' : 'Invite Code (SQD):'}
                  </div>
                  <div
                    dir="ltr"
                    className="rounded-2xl p-3 text-[11px] font-mono break-all select-all max-h-24 overflow-y-auto"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {inviteCode}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(inviteCode, 'inviteCode')}
                      className="min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      {copiedKey === 'inviteCode' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      <span>{isAr ? 'نسخ الكود' : 'Copy Code'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void nativeShare(
                          activeChallenge.title,
                          isAr
                            ? `تعالى نعمل تحدي «${activeChallenge.title}» سوا 🏆`
                            : `Join my "${activeChallenge.title}" challenge 🏆`,
                          inviteLink
                        )
                      }
                      className="min-h-[42px] rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{isAr ? 'مشاركة الرابط' : 'Share Link'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {activeChallenge && selfMember && shareTab === 'progress' && (() => {
              const prgCode = encodeProgressCode(activeChallenge.id, selfMember);
              const shareMsg = buildProgressShareText(
                activeChallenge,
                selfMember,
                isAr ? metricInfo.unitAr : metricInfo.unitEn,
                isAr
              );
              return (
                <div className="space-y-3">
                  <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'كود تقدمك اليوم (PRG):' : 'Your Daily Progress Code (PRG):'}
                  </div>
                  <div
                    dir="ltr"
                    className="rounded-2xl p-3 text-[11px] font-mono break-all select-all max-h-24 overflow-y-auto"
                    style={{backgroundColor: 'var(--theme-soft)'}}
                  >
                    {prgCode}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(prgCode, 'prgCode')}
                      className="min-h-[42px] rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      {copiedKey === 'prgCode' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      <span>{isAr ? 'نسخ الكود' : 'Copy Code'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void nativeShare(activeChallenge.title, shareMsg)}
                      className="min-h-[42px] rounded-2xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{isAr ? 'مشاركة البطاقة' : 'Share Card'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        </motion.div>
      </ModalPortal>

      {/* Modal 4: Import Friend's Daily Progress Code OR Add/Update Card */}
      <ModalPortal open={Boolean(showSyncFriendModal && activeChallenge)}>
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className={MODAL_BACKDROP_CLASS}
          onClick={() => setShowSyncFriendModal(false)}
        >
          <motion.div
            initial={{scale: 0.94, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.95, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-6 space-y-5`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{isAr ? 'تحديث / إضافة تقدم صديق 🤝' : 'Sync Friend Progress 🤝'}</h3>
              <button type="button" onClick={() => setShowSyncFriendModal(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportFriendCode} className="space-y-2.5">
              <label className="text-xs font-bold block">
                {isAr ? '1. الصق كود تقدم صاحبك (PRG-...)' : '1. Paste Friend Progress Code (PRG-...)'}
              </label>
              <textarea
                rows={2}
                dir="ltr"
                value={friendCodeInput}
                onChange={(e) => {
                  setFriendCodeInput(e.target.value);
                  setFriendCodeError('');
                }}
                placeholder="PRG-..."
                className="w-full rounded-2xl p-3 text-xs font-mono outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              {friendCodeError && <p className="text-xs text-rose-500">{friendCodeError}</p>}
              <button type="submit" disabled={!friendCodeInput.trim()} className="w-full min-h-[42px] rounded-2xl text-xs font-bold theme-btn-primary cursor-pointer disabled:opacity-45">
                {isAr ? 'استيراد وتحديث اللوحة ✨' : 'Import & Update Board ✨'}
              </button>
            </form>

            <div className="border-t pt-4 space-y-3" style={{borderColor: 'var(--theme-hairline)'}}>
              <div className="text-xs font-bold">
                {isAr ? '2. أو سجّل بطاقة صديق يدوياً:' : '2. Or update a friend card manually:'}
              </div>
              <form onSubmit={handleManualFriendSubmit} className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={manualFriendName}
                    onChange={(e) => setManualFriendName(e.target.value)}
                    placeholder={isAr ? 'اسم الصديق' : 'Friend name'}
                    className="flex-1 min-h-[42px] rounded-xl px-3 text-sm outline-none"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  />
                  <select
                    value={manualFriendEmoji}
                    onChange={(e) => setManualFriendEmoji(e.target.value)}
                    className="w-16 min-h-[42px] rounded-xl text-center text-lg outline-none bg-white text-slate-900 dark:bg-slate-900 dark:text-white border border-slate-300 dark:border-slate-600"
                    style={{
                      backgroundColor: theme.isDark ? '#0f172a' : '#ffffff',
                      color: theme.isDark ? '#ffffff' : '#0f172a',
                      colorScheme: theme.isDark ? 'dark' : 'light',
                    }}
                  >
                    {AVATAR_EMOJIS.map((em) => (
                      <option
                        key={em}
                        value={em}
                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                        style={{
                          backgroundColor: theme.isDark ? '#0f172a' : '#ffffff',
                          color: theme.isDark ? '#ffffff' : '#0f172a',
                        }}
                      >
                        {em}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={manualFriendProgress}
                    onChange={(e) => setManualFriendProgress(e.target.value)}
                    placeholder={isAr ? metricInfo.unitAr : metricInfo.unitEn}
                    className="min-h-[42px] rounded-xl px-3 text-sm font-bold tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  />
                  <input
                    type="number"
                    min={0}
                    value={manualFriendStreak}
                    onChange={(e) => setManualFriendStreak(e.target.value)}
                    placeholder={isAr ? 'أيام الستريك' : 'Streak days'}
                    className="min-h-[42px] rounded-xl px-3 text-sm font-bold tabular-nums outline-none"
                    style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-2xl text-xs font-bold cursor-pointer"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                >
                  {isAr ? 'حفظ على اللوحة' : 'Save to Leaderboard'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      </ModalPortal>
    </div>
  );
};
