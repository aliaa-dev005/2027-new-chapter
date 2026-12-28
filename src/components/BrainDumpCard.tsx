import {useEffect, useRef, useState} from 'react';
import {CheckCircle2, Loader2, Mic, MicOff, Plus, Sparkles, Trash2, X} from 'lucide-react';
import type {Gender, Language, ThemeWorld} from '../types';
import {apiFetch} from '../utils/apiKeys';
import {getReadableAccent} from '../themes';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, modalEventBlocker, useBodyScrollLock} from './ModalPortal';

export interface BrainDumpApplyPayload {
  todayISO: string;
  doToday: string[];
  nextWeek: string[];
  journalThoughts: string;
}

interface SortedResult {
  doToday: string[];
  nextWeek: string[];
  journalThoughts: string;
}

interface BrainDumpModalProps {
  open: boolean;
  initialText?: string;
  autoSortOnOpen?: boolean;
  language: Language;
  gender: Gender;
  todayISO: string;
  theme: ThemeWorld;
  onClose: () => void;
  onApply: (payload: BrainDumpApplyPayload) => void;
  onClearSourceText?: () => void;
  onOpenAiSettings?: () => void;
}

export function BrainDumpModal({
  open,
  initialText = '',
  autoSortOnOpen = false,
  language,
  gender,
  todayISO,
  theme,
  onClose,
  onApply,
  onClearSourceText,
  onOpenAiSettings,
}: BrainDumpModalProps) {
  const isAr = language === 'ar';
  const isFemale = gender === 'female';
  const isDark = theme.isDark;
  const isPastel = theme.category === 'pastel';
  const accent = getReadableAccent(theme);

  const [text, setText] = useState(initialText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<SortedResult | null>(null);
  const [newTodayItem, setNewTodayItem] = useState('');
  const [newNextWeekItem, setNewNextWeekItem] = useState('');
  const recognitionRef = useRef<{stop: () => void} | null>(null);
  const autoTriggeredRef = useRef(false);

  useBodyScrollLock(open);

  const runSort = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError(
        isAr
          ? 'أنت أوفلاين حالياً 📴 — الفرز بالذكاء الاصطناعي محتاج نت، لكن تقدر تحفظ كلامك مباشرة في دفترك!'
          : 'You are offline 📴 — AI sorting needs internet, but direct journal saving works offline!'
      );
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/brain-dump/sort', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({text: clean, language, gender}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 402 || res.status === 401) {
          setError(
            data?.error ||
              (isAr
                ? 'محتاج تضيف مفتاح Gemini المجاني من الإعدادات عشان نفرز الكلام بالذكاء الاصطناعي.'
                : 'Add your free Gemini API key in Settings to sort with AI.')
          );
        } else {
          setError(
            data?.error || (isAr ? 'حصلت مشكلة أثناء الفرز، جرّب تاني.' : 'Sorting failed, try again.')
          );
        }
        return;
      }
      setResult({
        doToday: Array.isArray(data.doToday) ? data.doToday.filter(Boolean) : [],
        nextWeek: Array.isArray(data.nextWeek) ? data.nextWeek.filter(Boolean) : [],
        journalThoughts: typeof data.journalThoughts === 'string' ? data.journalThoughts : '',
      });
    } catch {
      setError(isAr ? 'تعذر الاتصال بالسيرفر، جرّب تاني.' : 'Network error, please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      autoTriggeredRef.current = false;
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setText(initialText);
    setError('');
    setResult(null);
    setNewTodayItem('');
    setNewNextWeekItem('');
    if (autoSortOnOpen && initialText.trim() && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void runSort(initialText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        isAr
          ? 'المتصفح مش بيدعم الكتابة بالصوت هنا، تقدر تكتب مباشرة.'
          : 'Voice dictation is not supported in this browser — type freely instead.'
      );
      return;
    }
    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        onresult: (ev: {results: ArrayLike<{0: {transcript: string}; isFinal: boolean}>}) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      })();
      rec.lang = isAr ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      rec.continuous = true;
      rec.onresult = (ev) => {
        let added = '';
        for (let i = 0; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) {
            added += ' ' + ev.results[i][0].transcript;
          }
        }
        if (added.trim()) {
          setText((prev) => (prev ? `${prev.trim()} ${added.trim()}` : added.trim()));
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
      setError('');
    } catch {
      setListening(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    onApply({
      todayISO,
      doToday: result.doToday,
      nextWeek: result.nextWeek,
      journalThoughts: result.journalThoughts,
    });
    onClearSourceText?.();
    onClose();
  };

  const inputBg = isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF';
  const inputInk = isDark ? '#F8FAFC' : '#0F172A';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(15,23,42,0.18)';

  return (
    <div className={MODAL_BACKDROP_CLASS} onClick={onClose}>
      <div
        {...modalEventBlocker}
        className={`${MODAL_PANEL_CLASS} w-full max-w-lg rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto`}
        style={{border: `1.5px solid ${accent}44`}}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold flex items-center gap-1.5">
              <span aria-hidden="true">🧠</span>
              <span>{isAr ? 'رتبلي دماغي' : 'Sort My Mind'}</span>
            </h3>
            <p className="text-xs" style={{color: isDark ? '#CBD5E1' : '#475569'}}>
              {isAr
                ? isFemale
                  ? 'اكتبي أو سجلي كل اللي في دماغك وهنفرزه لمهام النهاردة، الأسبوع الجاي، وخواطر دفترك.'
                  : 'اكتب أو سجل كل اللي في دماغك وهنفرزه لمهام النهاردة، الأسبوع الجاي، وخواطر دفترك.'
                : 'Dump everything on your mind to sort into Today, Next Week, and Journal thoughts.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-xl opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!result ? (
          <div className="space-y-3">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              disabled={loading}
              placeholder={
                isAr
                  ? 'اكتب كل اللي شاغلك بلا ترتيب... مهام، مشاوير، أفكار، فضفضة (مثال: محتاج أذاكر شابتر 3 النهاردة، وأكلم الدكتور الأسبوع الجاي، وحاسس بتعب شوية من الضغط)...'
                  : 'Write everything on your mind without order...'
              }
              className={`w-full rounded-2xl p-3 text-sm leading-relaxed outline-none resize-none ${
                isDark ? 'placeholder:text-slate-400' : 'placeholder:text-slate-500'
              }`}
              style={{
                backgroundColor: inputBg,
                color: inputInk,
                border: inputBorder,
              }}
            />

            {loading && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : `rgba(${theme.primaryRgb}, 0.14)`,
                  color: isDark ? '#F8FAFC' : '#0F172A',
                }}
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" style={{color: accent}} />
                <span>{isAr ? 'جاري فرز أفكارك وترتيبها في ثواني...' : 'Sorting your thoughts...'}</span>
              </div>
            )}

            {error && (
              <div className="text-xs text-rose-600 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <span>{error}</span>
                {onOpenAiSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAiSettings();
                    }}
                    className="underline font-bold shrink-0 cursor-pointer"
                  >
                    {isAr ? 'الإعدادات' : 'Settings'}
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleVoice}
                disabled={loading}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  listening
                    ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
                    : isDark
                      ? 'bg-white/10 text-white border-white/15'
                      : 'bg-slate-100 text-slate-900 border-slate-300'
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>
                  {listening
                    ? isAr
                      ? 'إيقاف التسجيل'
                      : 'Stop'
                    : isAr
                      ? 'سجّل بالصوت'
                      : 'Voice'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void runSort(text)}
                disabled={loading || !text.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.primary,
                  color: isPastel ? '#0F172A' : theme.onPrimary,
                  border: isPastel ? `1px solid ${accent}55` : 'none',
                }}
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{isAr ? 'فرز وتنظيم ✨' : 'Sort ✨'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Bucket 1: Today */}
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/8 p-3 space-y-2">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {isAr ? '✅ حاجات تتعمل النهاردة' : '✅ Do Today'}
              </div>
              <div className="space-y-1.5">
                {result.doToday.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <input
                      value={item}
                      onChange={(e) => {
                        const next = [...result.doToday];
                        next[idx] = e.target.value;
                        setResult({...result, doToday: next});
                      }}
                      className="flex-1 rounded-lg px-2.5 py-1.5 outline-none"
                      style={{backgroundColor: inputBg, color: inputInk, border: inputBorder}}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResult({...result, doToday: result.doToday.filter((_, i) => i !== idx)})
                      }
                      className="p-1 opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-1.5">
                  <input
                    value={newTodayItem}
                    onChange={(e) => setNewTodayItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newTodayItem.trim()) {
                        setResult({...result, doToday: [...result.doToday, newTodayItem.trim()]});
                        setNewTodayItem('');
                      }
                    }}
                    placeholder={isAr ? '+ أضف مهمة للنهاردة...' : '+ Add task for today...'}
                    className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] outline-none ${
                      isDark ? 'placeholder:text-slate-400' : 'placeholder:text-slate-500'
                    }`}
                    style={{backgroundColor: inputBg, color: inputInk, border: inputBorder}}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTodayItem.trim()) return;
                      setResult({...result, doToday: [...result.doToday, newTodayItem.trim()]});
                      setNewTodayItem('');
                    }}
                    className="p-1 text-emerald-600 hover:bg-emerald-500/10 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bucket 2: Next Week */}
            <div className="rounded-2xl border border-sky-500/35 bg-sky-500/8 p-3 space-y-2">
              <div className="text-xs font-bold text-sky-700 dark:text-sky-300">
                {isAr ? '📅 تتأجل للأسبوع الجاي' : '📅 Defer to Next Week'}
              </div>
              <div className="space-y-1.5">
                {result.nextWeek.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <input
                      value={item}
                      onChange={(e) => {
                        const next = [...result.nextWeek];
                        next[idx] = e.target.value;
                        setResult({...result, nextWeek: next});
                      }}
                      className="flex-1 rounded-lg px-2.5 py-1.5 outline-none"
                      style={{backgroundColor: inputBg, color: inputInk, border: inputBorder}}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResult({...result, nextWeek: result.nextWeek.filter((_, i) => i !== idx)})
                      }
                      className="p-1 opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-1.5">
                  <input
                    value={newNextWeekItem}
                    onChange={(e) => setNewNextWeekItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newNextWeekItem.trim()) {
                        setResult({...result, nextWeek: [...result.nextWeek, newNextWeekItem.trim()]});
                        setNewNextWeekItem('');
                      }
                    }}
                    placeholder={isAr ? '+ أضف بند للأسبوع الجاي...' : '+ Add for next week...'}
                    className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] outline-none ${
                      isDark ? 'placeholder:text-slate-400' : 'placeholder:text-slate-500'
                    }`}
                    style={{backgroundColor: inputBg, color: inputInk, border: inputBorder}}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newNextWeekItem.trim()) return;
                      setResult({...result, nextWeek: [...result.nextWeek, newNextWeekItem.trim()]});
                      setNewNextWeekItem('');
                    }}
                    className="p-1 text-sky-600 hover:bg-sky-500/10 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bucket 3: Journal thoughts */}
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/8 p-3 space-y-1.5">
              <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                {isAr ? '📔 خواطر وفضفضة (في صفحة اليوم)' : '📔 Journal Thoughts (Today’s Page)'}
              </div>
              <textarea
                value={result.journalThoughts}
                onChange={(e) => setResult({...result, journalThoughts: e.target.value})}
                rows={2}
                placeholder={isAr ? 'تقدر تعدل الخاطرة أو تسيبها فاضية...' : 'Edit or leave empty...'}
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs resize-none outline-none ${
                  isDark ? 'placeholder:text-slate-400' : 'placeholder:text-slate-500'
                }`}
                style={{backgroundColor: inputBg, color: inputInk, border: inputBorder}}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
                  color: inputInk,
                }}
              >
                {isAr ? 'رجوع وتعديل' : 'Back'}
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.primary,
                  color: isPastel ? '#0F172A' : theme.onPrimary,
                  border: isPastel ? `1px solid ${accent}55` : 'none',
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تطبيق وتوزيع كل ده' : 'Apply All'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
