import React, {useState} from 'react';
import {motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {Check, Copy, Sparkles, Wand2, X} from 'lucide-react';
import type {Gender, Language, ThemeWorld} from '../types';
import {getReadableAccent} from '../themes';
import type {ExternalAIImportPayload} from '../store/useAppStore';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface ImportFromAIModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  gender: Gender;
  theme: ThemeWorld;
  onImport: (payload: ExternalAIImportPayload) => {
    goalsCount: number;
    habitsCount: number;
    strengthsCount: number;
    compassUpdated: boolean;
  };
}

function buildPromptText(language: Language): string {
  if (language === 'ar') {
    return `بناءً على محادثاتنا السابقة عن أهدافي وعاداتي ونقاط قوتي، اخرج لي كائن JSON نظيف فقط (بدون أي شرح إضافي قبله أو بعده) يطابق هذا الهيكل بالضبط لاستيراده في تطبيقي "2027: A New Chapter":

{
  "goals": [
    {
      "title": "عنوان الهدف",
      "encouragement": "رسالة تشجيعية قصيرة",
      "suggestedHabits": [
        {
          "nameAr": "اسم عادة صغيرة للهدف",
          "nameEn": "Habit name",
          "emoji": "🎯",
          "target": 1,
          "unitAr": "مرة",
          "unitEn": "time",
          "frequency": "daily",
          "progressStyle": "ring"
        }
      ]
    }
  ],
  "habits": [
    {
      "nameAr": "اسم العادة",
      "nameEn": "Habit name",
      "emoji": "🌱",
      "target": 1,
      "unitAr": "مرة",
      "unitEn": "time",
      "frequency": "daily",
      "progressStyle": "ring"
    }
  ],
  "strengths": [
    {
      "strength": "اسم نقطة القوة",
      "emoji": "🏆",
      "evidence": "موقف أو دليل حقيقي من كلامي يثبت هذه القوة"
    }
  ],
  "compass": {
    "coreValue": "قيمة أساسية أتمسك بها",
    "strengthUsed": "قوة أستخدمها",
    "interestToExplore": "اهتمام أريد استكشافه",
    "skillToLearn": "مهارة أريد تعلمها",
    "tinyHabit7d": "عادة صغيرة أجربها 7 أيام"
  }
}`;
  }

  return `Based on our previous conversations about my goals, habits, and strengths, output ONLY a clean JSON object (no extra text before or after) matching this exact schema so I can import it into "2027: A New Chapter":

{
  "goals": [
    {
      "title": "Goal title",
      "encouragement": "Short encouraging note",
      "suggestedHabits": [
        {
          "nameAr": "Habit name",
          "nameEn": "Habit name",
          "emoji": "🎯",
          "target": 1,
          "unitAr": "time",
          "unitEn": "time",
          "frequency": "daily",
          "progressStyle": "ring"
        }
      ]
    }
  ],
  "habits": [
    {
      "nameAr": "Habit name",
      "nameEn": "Habit name",
      "emoji": "🌱",
      "target": 1,
      "unitAr": "time",
      "unitEn": "time",
      "frequency": "daily",
      "progressStyle": "ring"
    }
  ],
  "strengths": [
    {
      "strength": "Personal strength",
      "emoji": "🏆",
      "evidence": "Real situation or proof from our chats"
    }
  ],
  "compass": {
    "coreValue": "Core value I stand by",
    "strengthUsed": "Strength I use",
    "interestToExplore": "Interest to explore",
    "skillToLearn": "Skill to learn",
    "tinyHabit7d": "Tiny 7-day habit experiment"
  }
}`;
}

function sanitizeExternalJsonText(raw: string): string {
  let text = raw
    // Normalize BOM & zero-width characters
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .trim();

  // Strip fenced markdown blocks (```json ... ```) even if closing fence is missing
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
  } else {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  // Convert curly/smart quotes & Arabic quotation variants to standard straight quotes
  text = text
    .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'");

  // Extract outermost JSON object
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('NO_JSON');
  }
  text = text.slice(firstBrace, lastBrace + 1);

  // Strip common trailing commas before } or ] produced by chat AIs
  text = text.replace(/,\s*([}\]])/g, '$1');

  return text;
}

function parseExternalJSON(raw: string): ExternalAIImportPayload {
  const sanitized = sanitizeExternalJsonText(raw);
  const parsed = JSON.parse(sanitized);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_SHAPE');
  }
  return parsed as ExternalAIImportPayload;
}

export const ImportFromAIModal: React.FC<ImportFromAIModalProps> = ({
  open,
  onClose,
  language,
  gender,
  theme,
  onImport,
}) => {
  const isAr = language === 'ar';
  const isF = gender === 'female';
  const labelAccent = getReadableAccent(theme);

  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [resultSummary, setResultSummary] = useState<string>('');

  const promptText = buildPromptText(language);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  const handleImportClick = () => {
    setError('');
    setResultSummary('');
    if (!pasted.trim()) {
      setError(
        isAr
          ? isF
            ? 'الصقي الرد JSON من ChatGPT أولاً.'
            : 'الصق الرد JSON من ChatGPT أولاً.'
          : 'Paste the JSON output from ChatGPT first.'
      );
      return;
    }

    try {
      const payload = parseExternalJSON(pasted);
      const res = onImport(payload);
      const totalItems = res.goalsCount + res.habitsCount + res.strengthsCount + (res.compassUpdated ? 1 : 0);
      if (totalItems === 0) {
        setError(
          isAr
            ? 'لم نجد أهدافاً أو عادات أو قوى داخل الـ JSON. تأكد من المفاتيح: goals, habits, strengths, compass.'
            : 'No goals, habits, strengths, or compass fields were found in the JSON.'
        );
        return;
      }

      confetti({
        particleCount: 60,
        spread: 72,
        origin: {y: 0.65},
        colors: [theme.primary, theme.secondary, '#FFD166', '#FFFFFF'],
      });

      const summary = isAr
        ? `تم الاستيراد بنجاح ✨ (${res.goalsCount} هدف · ${res.habitsCount} عادة · ${res.strengthsCount} قوة${res.compassUpdated ? ' · تحديث البوصلة' : ''})`
        : `Imported successfully ✨ (${res.goalsCount} goals · ${res.habitsCount} habits · ${res.strengthsCount} strengths${res.compassUpdated ? ' · Compass updated' : ''})`;
      setResultSummary(summary);
      setPasted('');
      window.setTimeout(() => {
        setResultSummary('');
        onClose();
      }, 2200);
    } catch {
      setError(
        isAr
          ? 'صيغة الـ JSON غير صحيحة — انسخ رد الـ AI كاملاً كما هو وجرب مرة أخرى.'
          : 'Invalid JSON format — please copy the full JSON object from your AI reply and try again.'
      );
    }
  };

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className={MODAL_BACKDROP_CLASS}
        onClick={onClose}
      >
        <motion.div
          initial={{scale: 0.94, y: 16, opacity: 0}}
          animate={{scale: 1, y: 0, opacity: 1}}
          exit={{scale: 0.95, y: 10, opacity: 0}}
          transition={{type: 'spring', stiffness: 320, damping: 28}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} rounded-[28px] p-6 w-full max-w-xl my-auto space-y-5`}
          style={{border: `2px solid ${theme.primary}45`}}
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <Wand2 className="w-5 h-5 shrink-0" style={{color: labelAccent}} />
                  <span>
                    {isAr
                      ? 'استيراد أهدافي من ChatGPT أو أي AI'
                      : 'Import Goals from ChatGPT or Any AI'}
                  </span>
                </h2>
                <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--theme-muted)'}}>
                  {isAr
                    ? 'انقل أهدافك وعاداتك وبوصلة ذاتك ونقاط قوتك من أي محادثة سابقة في ثواني.'
                    : 'Bring your goals, habits, compass, and strengths from any existing AI chat in seconds.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step A: Copy Prompt */}
            <div className="rounded-2xl p-4 space-y-3" style={{backgroundColor: 'var(--theme-soft)'}}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold" style={{color: labelAccent}}>
                  {isAr
                    ? 'الخطوة أ: انسخ هذا البرومبت والصقه في ChatGPT أو Claude'
                    : 'Step A: Copy this prompt into ChatGPT or Claude'}
                </div>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="min-h-[36px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: copied ? '#00B36B' : theme.primary,
                    color: copied ? '#FFFFFF' : theme.onPrimary,
                  }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copied
                      ? isAr
                        ? 'تم النسخ!'
                        : 'Copied!'
                      : isAr
                        ? 'نسخ البرومبت'
                        : 'Copy Prompt'}
                  </span>
                </button>
              </div>

              <pre
                dir={isAr ? 'rtl' : 'ltr'}
                className="text-[11px] leading-relaxed p-3 rounded-xl max-h-36 overflow-y-auto whitespace-pre-wrap font-sans select-all"
                style={{
                  backgroundColor: 'var(--theme-glass-strong)',
                  color: 'var(--theme-ink)',
                  border: '1px solid var(--theme-hairline)',
                }}
              >
                {promptText}
              </pre>
            </div>

            {/* Step B: Paste & Sync */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold" style={{color: labelAccent}}>
                {isAr
                  ? 'الخطوة ب: الصق رد الـ JSON هنا واضغط استيراد'
                  : 'Step B: Paste the JSON response below & import'}
              </label>
              <textarea
                rows={5}
                dir="ltr"
                value={pasted}
                onChange={(e) => {
                  setPasted(e.target.value);
                  setError('');
                }}
                placeholder={'{\n  "goals": [...],\n  "habits": [...],\n  "strengths": [...],\n  "compass": { ... }\n}'}
                className="w-full rounded-2xl p-3.5 text-xs font-mono outline-none resize-y"
                style={{
                  backgroundColor: 'var(--theme-soft)',
                  color: 'var(--theme-ink)',
                  border: '1px solid var(--theme-hairline)',
                }}
              />
            </div>

            {error && (
              <div className="rounded-xl px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300 bg-rose-500/10">
                {error}
              </div>
            )}

            {resultSummary && (
              <div className="rounded-xl px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15">
                {resultSummary}
              </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-2xl text-sm font-medium cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleImportClick}
                className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isAr ? 'استيراد لحسابي' : 'Import to My Account'}</span>
              </button>
            </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
