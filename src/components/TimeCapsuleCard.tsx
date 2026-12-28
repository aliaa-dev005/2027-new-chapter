import React, {useEffect, useRef, useState} from 'react';
import {motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {Lock, LockOpen, Mic, Plus, Square, Trash2, X} from 'lucide-react';
import type {Gender, Language, ThemeWorld, TimeCapsule} from '../types';
import {getReadableAccent} from '../themes';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface TimeCapsuleCardProps {
  capsules: TimeCapsule[];
  language: Language;
  gender: Gender;
  theme: ThemeWorld;
  onAddCapsule: (capsule: Omit<TimeCapsule, 'id' | 'createdAt' | 'opened'>) => void;
  onOpenCapsule: (id: string) => void;
  onDeleteCapsule: (id: string) => void;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
}

const CAPSULE_EMOJIS = ['⏳', '💌', '🌟', '🦋', '🌱', '🎁'];

function getUnlockTimestamp(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0).getTime();
}

function formatCountdown(msLeft: number, isAr: boolean): string {
  if (msLeft <= 0) return isAr ? 'جاهزة للفتح الآن!' : 'Ready to open!';
  const totalSec = Math.floor(msLeft / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (isAr) {
    return `${days} يوم · ${String(hours).padStart(2, '0')}س · ${String(minutes).padStart(2, '0')}د · ${String(seconds).padStart(2, '0')}ث`;
  }
  return `${days}d · ${String(hours).padStart(2, '0')}h · ${String(minutes).padStart(2, '0')}m · ${String(seconds).padStart(2, '0')}s`;
}

export const TimeCapsuleCard: React.FC<TimeCapsuleCardProps> = ({
  capsules,
  language,
  gender,
  theme,
  onAddCapsule,
  onOpenCapsule,
  onDeleteCapsule,
  onTranscribeAudio,
}) => {
  const isAr = language === 'ar';
  const isF = gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [unlockDate, setUnlockDate] = useState('2027-06-30');
  const [emoji, setEmoji] = useState('💌');
  const [source, setSource] = useState<'text' | 'voice'>('text');

  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleMic = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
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
        setTranscribing(true);
        try {
          const text = await onTranscribeAudio(blob);
          if (text) {
            setMessage((prev) => (prev ? `${prev} ${text}` : text));
            setSource('voice');
          }
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      // Mic permission declined
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !unlockDate) return;
    onAddCapsule({
      title:
        title.trim() ||
        (isAr
          ? isF
            ? 'رسالة لنفسي المستقبلية'
            : 'رسالة لنفسي المستقبلي'
          : 'Letter to My Future Self'),
      message: message.trim(),
      unlockDate,
      emoji,
      source,
    });
    setTitle('');
    setMessage('');
    setSource('text');
    setShowModal(false);
    confetti({
      particleCount: 45,
      spread: 60,
      origin: {y: 0.7},
      colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
    });
  };

  const handleOpen = (id: string) => {
    onOpenCapsule(id);
    confetti({
      particleCount: 70,
      spread: 80,
      origin: {y: 0.65},
      colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
    });
  };

  const presets = [
    {labelAr: 'منتصف 2027', labelEn: 'Mid-2027', date: '2027-06-30'},
    {labelAr: 'خريف 2027', labelEn: 'Autumn 2027', date: '2027-10-01'},
    {labelAr: 'ليلة رأس السنة 2028', labelEn: "New Year's Eve 2028", date: '2027-12-31'},
  ];

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      className="glass-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold flex items-center gap-2">
            <span>⏳</span>
            <span>{isAr ? 'كبسولة الزمن — رسالة للمستقبل' : 'Future-Self Time Capsule'}</span>
          </h2>
          <p className="text-xs mt-0.5" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? isF
                ? 'اكتبي أو سجّلي رسالة صوتية لنفسك واختاري يوم فتحها'
                : 'اكتب أو سجّل رسالة صوتية لنفسك واختار يوم فتحها'
              : 'Seal a written or voice letter to your future self until your chosen date'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="min-h-[42px] px-4 rounded-2xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'رسالة جديدة للمستقبل' : 'New Capsule'}</span>
        </button>
      </div>

      {capsules.length === 0 ? (
        <p className="text-sm text-center py-5" style={{color: 'var(--theme-muted)'}}>
          {isAr
            ? 'لسّه مفيش كبسولات مقفلة — سيب لنفسك رسالة دافية تفتحها في منتصف 2027 أو ليلة 2028 ✨'
            : 'No sealed capsules yet — leave a warm note for your future self to unlock ✨'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {capsules.map((cap) => {
            const msLeft = getUnlockTimestamp(cap.unlockDate) - nowMs;
            const isUnlocked = msLeft <= 0;
            const showBody = isUnlocked && cap.opened;

            return (
              <div
                key={cap.id}
                className="rounded-2xl p-4 space-y-3 relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  border: isUnlocked
                    ? `1.5px solid ${theme.primary}`
                    : '1px solid var(--theme-hairline)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-xl"
                      style={{backgroundColor: 'var(--theme-glass-strong)'}}
                    >
                      {showBody ? cap.emoji : isUnlocked ? '🎁' : '🔒'}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{cap.title}</div>
                      <div className="text-[11px] tabular-nums" style={{color: 'var(--theme-muted)'}}>
                        {isAr ? 'تاريخ الفتح:' : 'Unlocks:'} {cap.unlockDate}
                        {cap.source === 'voice' ? ' · 🎙️' : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCapsule(cap.id)}
                    className="p-1.5 opacity-45 hover:opacity-100 cursor-pointer shrink-0"
                    aria-label={isAr ? 'حذف' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {showBody ? (
                  <p className="text-sm leading-relaxed rounded-xl p-3" style={{backgroundColor: 'var(--theme-glass-strong)'}}>
                    {cap.message}
                  </p>
                ) : isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => handleOpen(cap.id)}
                    className="w-full min-h-[42px] rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LockOpen className="w-4 h-4" />
                    <span>{isAr ? 'افتح رسالتك الآن! 🎉' : 'Unlock & Read Your Letter! 🎉'}</span>
                  </button>
                ) : (
                  <div
                    className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold tabular-nums"
                    style={{backgroundColor: 'var(--theme-glass-strong)', color: labelAccent}}
                  >
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'مغلقة حتى:' : 'Sealed:'}</span>
                    </span>
                    <span dir="ltr">{formatCountdown(msLeft, isAr)}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create Time Capsule */}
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
            initial={{scale: 0.93, y: 14}}
            animate={{scale: 1, y: 0}}
            exit={{scale: 0.95, y: 10}}
            {...modalEventBlocker}
            className={`${MODAL_PANEL_CLASS} rounded-3xl p-6 w-full max-w-md space-y-4`}
          >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">
                  {isAr ? '⏳ رسالة للمستقبل' : '⏳ Seal a Time Capsule'}
                </h3>
                <button type="button" onClick={() => setShowModal(false)} className="p-2 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {CAPSULE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className="w-9 h-9 rounded-xl text-lg cursor-pointer"
                    style={{backgroundColor: emoji === em ? theme.primary : 'var(--theme-soft)'}}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الرسالة (اختياري)' : 'Capsule title (optional)'}
                className="w-full min-h-[42px] rounded-2xl px-3.5 text-sm outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isAr
                    ? isF
                      ? 'اكتبي أو سجّلي ما تتمنينه لنفسكِ عند فتح هذه الرسالة...'
                      : 'اكتب أو سجّل ما تتمناه لنفسك عند فتح هذه الرسالة...'
                    : 'Write or record a voice letter to your future self...'
                }
                className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />

              <button
                type="button"
                onClick={toggleMic}
                className="w-full min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: recording ? '#E63946' : 'var(--theme-soft)',
                  color: recording ? '#FFFFFF' : 'var(--theme-ink)',
                }}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>
                  {transcribing
                    ? isAr
                      ? 'جاري تحويل الصوت لنص...'
                      : 'Transcribing voice...'
                    : recording
                      ? isAr
                        ? 'إيقاف التسجيل'
                        : 'Stop recording'
                      : isAr
                        ? 'سجّل الرسالة بصوتك 🎙️'
                        : 'Record voice note 🎙️'}
                </span>
              </button>

              <div className="space-y-2">
                <div className="text-xs font-bold" style={{color: labelAccent}}>
                  {isAr ? (isF ? 'اختاري تاريخ الفتح:' : 'اختار تاريخ الفتح:') : 'Choose unlock date:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((p) => (
                    <button
                      key={p.date}
                      type="button"
                      onClick={() => setUnlockDate(p.date)}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: unlockDate === p.date ? theme.primary : 'var(--theme-soft)',
                        color: unlockDate === p.date ? theme.onPrimary : 'var(--theme-ink)',
                      }}
                    >
                      {isAr ? p.labelAr : p.labelEn}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  required
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-2xl px-3.5 text-sm tabular-nums outline-none"
                  style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
                />
              </div>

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
                  className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary cursor-pointer"
                >
                  {isAr ? 'إغلاق وحفظ الكبسولة 🔒' : 'Seal Time Capsule 🔒'}
                </button>
              </div>
          </motion.form>
        </motion.div>
      </ModalPortal>
    </motion.section>
  );
};
