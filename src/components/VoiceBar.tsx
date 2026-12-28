import React, {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Loader2, Mic, Send, Sparkles, Square, X} from 'lucide-react';
import type {AppState, ThemeWorld} from '../types';
import {getCopy} from '../i18n';
import {getReadableAccent} from '../themes';
import {BrainDumpModal, type BrainDumpApplyPayload} from './BrainDumpCard';

interface VoiceBarProps {
  state: AppState;
  theme: ThemeWorld;
  todayISO?: string;
  compact?: boolean;
  sidebarCollapsed?: boolean;
  onTranscribeAudio: (blob: Blob) => Promise<string>;
  onProcessInput: (text: string, source: 'voice' | 'text') => Promise<{reply: string; badges: string[]}>;
  onSaveJournalDirect?: (text: string, source: 'voice' | 'text') => void;
  onApplyBrainDump?: (payload: BrainDumpApplyPayload) => void;
  onOpenAiSettings?: () => void;
}

export const VoiceBar: React.FC<VoiceBarProps> = ({
  state,
  theme,
  todayISO,
  compact = false,
  sidebarCollapsed = false,
  onTranscribeAudio,
  onProcessInput,
  onSaveJournalDirect,
  onApplyBrainDump,
  onOpenAiSettings,
}) => {
  const c = getCopy(state.language, state.gender, state.userName, state.arabicTone);
  const isAr = state.language === 'ar';
  const isMsa = state.arabicTone === 'msa';
  const isF = state.gender === 'female';
  const accent = getReadableAccent(theme);
  const isPastel = theme.category === 'pastel';

  const [text, setText] = useState('');
  const [draftSource, setDraftSource] = useState<'voice' | 'text'>('text');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{reply: string; badges: string[]} | null>(null);
  const [error, setError] = useState('');
  const [brainDumpOpen, setBrainDumpOpen] = useState(false);
  const [brainDumpAutoSort, setBrainDumpAutoSort] = useState(false);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const reviewInputRef = useRef<HTMLTextAreaElement | null>(null);

  const openBrainDump = (autoSort: boolean) => {
    setBrainDumpAutoSort(autoSort && Boolean(text.trim()));
    setBrainDumpOpen(true);
  };

  const handleDirectSave = (content: string, source: 'voice' | 'text') => {
    const trimmed = content.trim();
    if (!trimmed || busy) return;
    if (onSaveJournalDirect) {
      onSaveJournalDirect(trimmed, source);
      setText('');
      setDraftSource('text');
      setToast({
        reply: isAr
          ? isMsa
            ? 'تم حفظ تدوينتك في الدفتر بنجاح ✍️'
            : 'اتحفظت تدوينتك في دفترك ✍️'
          : 'Saved straight to your Journal ✍️',
        badges: [],
      });
      window.setTimeout(() => setToast(null), 4000);
      return;
    }
    void handleSend(trimmed, source);
  };

  const handleSend = async (content: string, source: 'voice' | 'text') => {
    const trimmed = content.trim();
    if (!trimmed || busy) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(
        isAr
          ? 'أنت أوفلاين حالياً 📴 — استخراج المهام محتاج نت، لكن تقدر تحفظ كلامك مباشرة في دفترك!'
          : 'You are offline 📴 — AI extraction needs internet, but direct journal saving works offline!'
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await onProcessInput(trimmed, source);
      setText('');
      setDraftSource('text');
      setToast(result);
      window.setTimeout(() => setToast(null), 6500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process note.');
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = async () => {
    if (recording) {
      mediaRef.current?.stop();
      setRecording(false);
      return;
    }
    setError('');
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
        setBusy(true);
        try {
          const transcript = await onTranscribeAudio(blob);
          const clean = transcript.trim();
          if (clean) {
            setText((prev) => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
            setDraftSource('voice');
            setToast(null);
            window.setTimeout(() => reviewInputRef.current?.focus(), 60);
          } else {
            setError(isAr ? 'مقدرتش أسمع صوت واضح، جرب تاني.' : 'No speech detected, try again.');
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Transcription error.');
        } finally {
          setBusy(false);
        }
      };
      mediaRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError(isAr ? 'اسمح بالمايك عشان تسجّل صوتك.' : 'Please allow microphone access.');
    }
  };

  const reviewCard = (
    <AnimatePresence>
      {text.trim().length > 0 && (draftSource === 'voice' || compact) && (
        <motion.form
          initial={{opacity: 0, y: 12, scale: 0.96}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 8}}
          onSubmit={(e) => {
            e.preventDefault();
            handleDirectSave(text, draftSource);
          }}
          className="bg-white/95 dark:bg-slate-950/95 modal-surface rounded-2xl p-3.5 space-y-2.5 w-[min(92vw,360px)] pointer-events-auto"
          style={{border: `1.5px solid ${theme.primary}66`}}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold" style={{color: theme.primary}}>
              {draftSource === 'voice'
                ? isAr
                  ? isMsa
                    ? 'النص المستخرج — راجعه قبل الحفظ 🎙️'
                    : isF
                      ? 'كلامك اهو — راجعيه قبل الحفظ 🎙️'
                      : 'كلامك اهو — راجعه قبل الحفظ 🎙️'
                  : 'Transcript — review before saving 🎙️'
                : isAr
                  ? 'مسودة سريعة للجورنال'
                  : 'Quick journal draft'}
            </span>
            <button
              type="button"
              onClick={() => {
                setText('');
                setDraftSource('text');
              }}
              aria-label={isAr ? 'إلغاء' : 'Cancel'}
              className="p-1 opacity-65 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <textarea
            ref={reviewInputRef}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={busy}
            className="w-full rounded-xl p-2.5 text-sm leading-relaxed outline-none resize-y max-h-44"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          />

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {onApplyBrainDump && (
              <button
                type="button"
                onClick={() => openBrainDump(true)}
                disabled={busy}
                className="min-h-[38px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
                style={{
                  backgroundColor: theme.isDark ? 'rgba(255,255,255,0.10)' : `rgba(${theme.primaryRgb}, 0.14)`,
                  color: accent,
                  border: `1px solid ${accent}44`,
                }}
              >
                <span>{isAr ? 'رتبلي دماغي 🧠' : 'Sort Mind 🧠'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSend(text, draftSource)}
              disabled={!text.trim() || busy}
              className="min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: accent,
                border: `1px solid rgba(${theme.primaryRgb}, 0.35)`,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'استخرج مهامي ✨' : 'Extract Tasks ✨'}</span>
            </button>
            <button
              type="submit"
              disabled={!text.trim() || busy}
              className="min-h-[38px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: theme.primary,
                color: isPastel ? '#0F172A' : theme.onPrimary,
              }}
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{isAr ? (isMsa ? 'احفظ في الدفتر' : 'احفظ في دفتري') : 'Save to Journal'}</span>
                </>
              )}
            </button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );

  const feedbackPopup = (
    <AnimatePresence>
      {(toast || error) && (
        <motion.div
          initial={{opacity: 0, y: 12, scale: 0.96}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 8}}
          className="bg-white/95 dark:bg-slate-950/95 modal-surface rounded-2xl p-3.5 text-sm shadow-lg flex items-start justify-between gap-3 max-w-xs sm:max-w-sm"
        >
          {error ? (
            <p className="text-rose-600 dark:text-rose-300 text-xs">{error}</p>
          ) : (
            <div className="space-y-1">
              <p className="font-medium leading-relaxed">{toast?.reply}</p>
              {toast && toast.badges.length > 0 && (
                <div className="text-[11px]" style={{color: theme.primary}}>
                  {toast.badges.join(' · ')}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setError('');
            }}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1 opacity-60 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const sidebarOffsetClass = sidebarCollapsed ? 'mr-14 md:mr-16' : 'mr-14 md:mr-56';

  if (compact) {
    return (
      <div
        className={`fixed bottom-4 lg:bottom-5 left-4 right-0 ${sidebarOffsetClass} pr-4 z-40 flex flex-col items-end gap-2 pointer-events-none transition-[margin] duration-200`}
      >
        {reviewCard}
        <div className="pointer-events-auto">{feedbackPopup}</div>
        <div className="pointer-events-auto flex items-center gap-2">
          {onApplyBrainDump && (
            <button
              type="button"
              onClick={() => openBrainDump(false)}
              aria-label={isAr ? 'رتبلي دماغي' : 'Sort My Mind'}
              title={isAr ? 'رتبلي دماغي 🧠' : 'Sort My Mind 🧠'}
              className="min-h-[40px] px-3 rounded-full text-xs font-bold shadow-lg cursor-pointer bg-white/95 dark:bg-slate-950/95 modal-surface flex items-center gap-1"
              style={{color: accent, border: `1.5px solid ${accent}44`}}
            >
              <span>🧠</span>
              <span className="hidden sm:inline">{isAr ? 'رتبلي دماغي' : 'Sort'}</span>
            </button>
          )}
          <motion.button
            type="button"
            onClick={toggleMic}
            disabled={busy && !recording}
            whileTap={{scale: 0.92}}
            aria-label={recording ? (isAr ? 'إيقاف التسجيل' : 'Stop recording') : isAr ? 'تسجيل صوتي سريع' : 'Quick voice note'}
            title={recording ? (isAr ? 'إيقاف التسجيل' : 'Stop recording') : isAr ? 'تسجيل صوتي سريع' : 'Quick voice note'}
            className="pointer-events-auto relative w-12 h-12 rounded-full flex items-center justify-center shadow-xl cursor-pointer transition-opacity opacity-95 hover:opacity-100"
            style={{
              background: recording
                ? '#E63946'
                : `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              color: recording ? '#FFFFFF' : isPastel ? '#0F172A' : theme.onPrimary,
              border: `1.5px solid rgba(${theme.primaryRgb}, 0.45)`,
            }}
          >
            {recording && (
              <span
                className="absolute inset-0 rounded-full animate-ping opacity-45"
                style={{backgroundColor: '#E63946'}}
              />
            )}
            {busy && !recording ? (
              <Loader2 className="relative z-10 w-5 h-5 animate-spin" />
            ) : recording ? (
              <Square className="relative z-10 w-4 h-4" />
            ) : (
              <Mic className="relative z-10 w-5 h-5" />
            )}
          </motion.button>
        </div>
        {onApplyBrainDump && (
          <BrainDumpModal
            open={brainDumpOpen}
            initialText={text}
            autoSortOnOpen={brainDumpAutoSort}
            language={state.language}
            gender={state.gender}
            todayISO={todayISO || new Date().toISOString().slice(0, 10)}
            theme={theme}
            onClose={() => setBrainDumpOpen(false)}
            onApply={(payload) => {
              onApplyBrainDump(payload);
              setToast({
                reply: isAr
                  ? 'تم توزيع أفكارك! مهام النهاردة، الأسبوع الجاي، والخواطر في الدفتر 📔'
                  : 'Sorted into today, next week, and your journal!',
                badges: [isAr ? 'رتبلي دماغي 🧠' : 'Brain Dump'],
              });
              window.setTimeout(() => setToast(null), 5000);
            }}
            onClearSourceText={() => {
              setText('');
              setDraftSource('text');
            }}
            onOpenAiSettings={onOpenAiSettings}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`fixed left-0 right-0 bottom-4 lg:bottom-5 ${sidebarOffsetClass} z-40 px-3 sm:px-4 pointer-events-none transition-[margin] duration-200`}
    >
      <div className="max-w-2xl mx-auto space-y-2 pointer-events-auto flex flex-col items-stretch">
        {reviewCard}
        {feedbackPopup}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleDirectSave(text, draftSource);
          }}
          className="bg-white/95 dark:bg-slate-950/95 modal-surface rounded-full p-1.5 flex items-center gap-2 shadow-xl"
        >
          <button
            type="button"
            onClick={toggleMic}
            disabled={busy && !recording}
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
            style={{
              background: recording
                ? '#E63946'
                : `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              color: recording ? '#FFFFFF' : theme.onPrimary,
            }}
            aria-label={recording ? 'Stop recording' : 'Voice capture'}
          >
            {busy && !recording ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : recording ? (
              <Square className="w-4 h-4" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              recording ? c.voiceListening : busy ? c.voiceProcessing : c.voicePlaceholder
            }
            className="flex-1 bg-transparent px-2 text-sm outline-none placeholder:opacity-70 min-w-0"
            style={{color: 'var(--theme-ink)'}}
          />

          {onApplyBrainDump && (
            <button
              type="button"
              onClick={() => openBrainDump(true)}
              disabled={busy}
              className="min-h-[38px] px-2.5 sm:px-3 rounded-full text-[11px] font-bold flex items-center justify-center gap-1 shrink-0 transition-transform active:scale-95 cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.10)' : `rgba(${theme.primaryRgb}, 0.14)`,
                color: accent,
                border: `1px solid ${accent}44`,
              }}
              aria-label={isAr ? 'رتبلي دماغي' : 'Sort My Mind'}
              title={isAr ? 'رتبلي دماغي 🧠' : 'Sort My Mind 🧠'}
            >
              <span className="hidden sm:inline">{isAr ? 'رتبلي دماغي' : 'Sort'}</span>
              <span aria-hidden="true">🧠</span>
            </button>
          )}

          <button
            type="submit"
            disabled={!text.trim() || busy}
            className="min-h-[40px] px-3.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-opacity disabled:opacity-35 cursor-pointer"
            style={{
              backgroundColor: text.trim() ? theme.primary : 'var(--theme-soft)',
              color: text.trim() ? (isPastel ? '#0F172A' : theme.onPrimary) : accent,
            }}
            aria-label={isAr ? 'احفظ في دفتري' : 'Save to Journal'}
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isAr ? (isMsa ? 'احفظ في الدفتر' : 'احفظ في دفتري') : 'Save to Journal'}</span>
          </button>
        </form>
      </div>

      {onApplyBrainDump && (
        <BrainDumpModal
          open={brainDumpOpen}
          initialText={text}
          autoSortOnOpen={brainDumpAutoSort}
          language={state.language}
          gender={state.gender}
          todayISO={todayISO || new Date().toISOString().slice(0, 10)}
          theme={theme}
          onClose={() => setBrainDumpOpen(false)}
          onApply={(payload) => {
            onApplyBrainDump(payload);
            setToast({
              reply: isAr
                ? 'تم توزيع أفكارك! مهام النهاردة، الأسبوع الجاي، والخواطر في الدفتر 📔'
                : 'Sorted into today, next week, and your journal!',
              badges: [isAr ? 'رتبلي دماغي 🧠' : 'Brain Dump'],
            });
            window.setTimeout(() => setToast(null), 5000);
          }}
          onClearSourceText={() => {
            setText('');
            setDraftSource('text');
          }}
          onOpenAiSettings={onOpenAiSettings}
        />
      )}
    </div>
  );
};
