import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Check, Copy, Mail, MessageSquareHeart, Send, X} from 'lucide-react';
import type {Language, ThemeWorld} from '../types';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  chapterTitle: string;
  userName?: string;
  theme: ThemeWorld;
}

const CREATOR_EMAIL = 'aliaa01091037980@gmail.com';

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  onClose,
  language,
  chapterTitle,
  userName,
  theme,
}) => {
  const isAr = language === 'ar';
  const [kind, setKind] = useState<'idea' | 'bug' | 'love'>('idea');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);

  const kindLabels = {
    idea: isAr ? '💡 اقتراح ميزة' : '💡 Feature idea',
    bug: isAr ? '🐞 مشكلة تقنية' : '🐞 Bug report',
    love: isAr ? '💌 رسالة لطيفة' : '💌 Kind note',
  };

  const buildBody = () => {
    const sender = userName?.trim() ? `\nFrom: ${userName.trim()}` : '';
    return `[${kindLabels[kind]}] — ${chapterTitle}\n\n${message.trim()}${sender}`;
  };

  const handleCopy = async () => {
    if (!message.trim()) return;
    try {
      await navigator.clipboard.writeText(buildBody());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleMailto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const subject = encodeURIComponent(`${chapterTitle} — ${kindLabels[kind]}`);
    const body = encodeURIComponent(buildBody());
    const link = document.createElement('a');
    link.href = `mailto:${CREATOR_EMAIL}?subject=${subject}&body=${body}`;
    link.click();
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 4000);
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
        <motion.form
          initial={{scale: 0.94, opacity: 0, y: 12}}
          animate={{scale: 1, opacity: 1, y: 0}}
          exit={{scale: 0.94, opacity: 0, y: 12}}
          transition={{type: 'spring', stiffness: 360, damping: 28}}
          {...modalEventBlocker}
          onSubmit={handleMailto}
          className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-4`}
        >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                >
                  <MessageSquareHeart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold">
                    {isAr ? 'ابعتلي اقتراح أو فيدباك 💌' : 'Share Feedback & Ideas 💌'}
                  </h2>
                  <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                    {isAr ? 'رأيك بيساعدني أطور التطبيق للأفضل دائماً' : 'Your ideas help make this app better every day'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                style={{backgroundColor: 'var(--theme-soft)'}}
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['idea', 'bug', 'love'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className="min-h-[38px] px-2 rounded-xl text-[11px] font-bold cursor-pointer transition-all"
                  style={{
                    backgroundColor: kind === k ? theme.primary : 'var(--theme-soft)',
                    color: kind === k ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {kindLabels[k]}
                </button>
              ))}
            </div>

            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isAr
                  ? 'اكتب اقتراحك، فكرة جديدة تتمنى تضاف، أو أي ملاحظة لطيفة...'
                  : 'Write an idea, a feature wish, or a note for the creator...'
              }
              className="w-full rounded-2xl p-3 text-sm outline-none resize-none"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            />

            {sentNotice && (
              <div className="rounded-xl p-2.5 text-xs font-medium text-center bg-emerald-500/15 text-emerald-700 dark:text-emerald-200">
                {isAr
                  ? 'تم فتح تطبيق الإيميل برسالتك جاهزة للإرسال! شكراً لمشاركتك 💛'
                  : 'Opened your email app with your message ready to send! Thank you 💛'}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!message.trim()}
                className="min-h-[44px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
              </button>
              <button
                type="submit"
                disabled={!message.trim()}
                className="flex-1 min-h-[44px] rounded-2xl text-sm font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isAr ? 'إرسال عبر الإيميل' : 'Send via Email'}</span>
              </button>
            </div>

            <div className="text-[11px] flex items-center justify-center gap-1.5" style={{color: 'var(--theme-muted)'}}>
              <Mail className="w-3.5 h-3.5" />
              <span dir="ltr">{CREATOR_EMAIL}</span>
            </div>
        </motion.form>
      </motion.div>
    </ModalPortal>
  );
};
