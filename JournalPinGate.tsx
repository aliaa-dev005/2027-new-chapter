import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Delete, Lock, ShieldCheck, Unlock, X} from 'lucide-react';
import type {JournalLockConfig, ThemeWorld} from '../types';
import {hashJournalPin, verifyJournalPin} from '../utils/pinLock';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface JournalPinPromptProps {
  theme: ThemeWorld;
  pinHash: string;
  securityQuestion?: string;
  securityAnswerHash?: string;
  isAr: boolean;
  isF: boolean;
  onUnlock: () => void;
  onResetLock?: () => void;
}

export const JournalPinPrompt: React.FC<JournalPinPromptProps> = ({
  theme,
  pinHash,
  securityQuestion,
  securityAnswerHash,
  isAr,
  isF,
  onUnlock,
  onResetLock,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [checking, setChecking] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [recoveryErr, setRecoveryErr] = useState('');

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryErr('');
    const normalized = recoveryAnswer.trim().toLowerCase();
    if (!normalized) {
      setRecoveryErr(isAr ? 'اكتب الإجابة الأول.' : 'Please enter your answer.');
      return;
    }
    const ok = await verifyJournalPin(normalized, securityAnswerHash);
    if (ok) {
      if (onResetLock) onResetLock();
      onUnlock();
    } else {
      setRecoveryErr(isAr ? 'الإجابة مش مطابقة، جرّب تاني.' : 'Answer does not match, please try again.');
    }
  };

  const handleDigit = async (d: string) => {
    if (checking || digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError('');
    if (next.length === 4) {
      setChecking(true);
      const ok = await verifyJournalPin(next, pinHash);
      setChecking(false);
      if (ok) {
        onUnlock();
      } else {
        setError(
          isAr
            ? isF
              ? 'الكود غلط، جرّبي تاني يا قمر 🔑'
              : 'الكود غلط، جرّب تاني يا بطل 🔑'
            : 'Wrong PIN — please try again 🔑'
        );
        setShakeKey((k) => k + 1);
        window.setTimeout(() => setDigits(''), 300);
      }
    }
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-3 py-8">
      <motion.div
        key={shakeKey}
        initial={{scale: 0.96, opacity: 0}}
        animate={error ? {x: [-10, 10, -7, 7, 0], scale: 1, opacity: 1} : {scale: 1, opacity: 1}}
        transition={{duration: 0.32}}
        className="glass-surface-strong w-full max-w-xs rounded-3xl p-6 text-center space-y-5 shadow-2xl"
        style={{border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
      >
        <div
          className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center shadow-md"
          style={{backgroundColor: theme.primary, color: theme.onPrimary}}
        >
          <Lock className="w-6 h-6" />
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold">
            {isAr ? 'دفتر ذكرياتك مقفول 🔒' : 'Journal Locked 🔒'}
          </h2>
          <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
            {isAr
              ? isF
                ? 'اكتبي الباس كود (4 أرقام) عشان تفتحي يومياتك'
                : 'اكتب الباس كود (4 أرقام) عشان تفتح يومياتك'
              : 'Enter your 4-digit PIN to open your journal'}
          </p>
        </div>

        {/* PIN dots */}
        <div className="flex items-center justify-center gap-3.5" dir="ltr">
          {[0, 1, 2, 3].map((i) => {
            const filled = i < digits.length;
            return (
              <motion.span
                key={i}
                animate={{scale: filled ? 1.2 : 1}}
                className="w-3.5 h-3.5 rounded-full transition-colors"
                style={{
                  backgroundColor: filled ? theme.primary : 'transparent',
                  border: `2px solid ${filled ? theme.primary : 'var(--theme-muted)'}`,
                }}
              />
            );
          })}
        </div>

        {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2.5" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="h-12 rounded-2xl text-base font-bold cursor-pointer transition-transform active:scale-90"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            >
              {n}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl text-base font-bold cursor-pointer transition-transform active:scale-90"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setDigits((prev) => prev.slice(0, -1));
              setError('');
            }}
            aria-label={isAr ? 'مسح رقم' : 'Backspace'}
            className="h-12 rounded-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-90"
            style={{
              backgroundColor: 'var(--theme-soft)',
              color: 'var(--theme-ink)',
              border: '1px solid var(--theme-hairline)',
            }}
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
        {/* Forgot PIN / Security Question Recovery */}
        {!showRecovery ? (
          <button
            type="button"
            onClick={() => {
              setShowRecovery(true);
              setRecoveryErr('');
              setRecoveryAnswer('');
            }}
            className="text-xs font-semibold underline opacity-80 hover:opacity-100 cursor-pointer"
            style={{color: theme.primary}}
          >
            {isAr ? 'نسيت الباس كود؟' : 'Forgot PIN?'}
          </button>
        ) : securityQuestion && securityAnswerHash ? (
          <form onSubmit={handleRecoverySubmit} className="space-y-2.5 text-start pt-1 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
            <div className="text-[11px] font-bold" style={{color: 'var(--theme-muted)'}}>
              {isAr ? 'سؤال الأمان:' : 'Security Question:'}
            </div>
            <div className="text-xs font-semibold">{securityQuestion}</div>
            <input
              type="text"
              value={recoveryAnswer}
              onChange={(e) => setRecoveryAnswer(e.target.value)}
              placeholder={isAr ? 'اكتب إجابتك هنا...' : 'Your answer...'}
              className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
              style={{
                backgroundColor: 'var(--theme-soft)',
                color: 'var(--theme-ink)',
                border: '1px solid var(--theme-hairline)',
              }}
            />
            {recoveryErr && <p className="text-[11px] font-semibold text-rose-500">{recoveryErr}</p>}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[36px] rounded-xl text-xs font-bold theme-btn-primary cursor-pointer"
              >
                {isAr ? 'فتح وشيل القفل' : 'Unlock & Reset PIN'}
              </button>
              <button
                type="button"
                onClick={() => setShowRecovery(false)}
                className="min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                style={{backgroundColor: 'var(--theme-soft)'}}
              >
                {isAr ? 'رجوع' : 'Back'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2 pt-1 border-t text-xs" style={{borderColor: 'var(--theme-hairline)'}}>
            <p style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'مافيش سؤال أمان متسجل للباس كود القديم. تقدر تشيل القفل من الإعدادات أو من هنا.'
                : 'No security question was saved for this older PIN. You can disable it from Settings or below.'}
            </p>
            {onResetLock && (
              <button
                type="button"
                onClick={() => {
                  onResetLock();
                  onUnlock();
                }}
                className="w-full min-h-[36px] rounded-xl text-xs font-bold cursor-pointer"
                style={{backgroundColor: '#E11D48', color: '#FFFFFF'}}
              >
                {isAr ? 'شيل القفل وافتح الجورنال' : 'Remove Lock & Open'}
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

interface JournalPinModalProps {
  open: boolean;
  onClose: () => void;
  lockConfig?: JournalLockConfig;
  theme: ThemeWorld;
  isAr: boolean;
  isF: boolean;
  onSaveLock: (config: JournalLockConfig) => void;
  onLockNow: () => void;
}

export const JournalPinModal: React.FC<JournalPinModalProps> = ({
  open,
  onClose,
  lockConfig,
  theme,
  isAr,
  isF,
  onSaveLock,
  onLockNow,
}) => {
  const isEnabled = Boolean(lockConfig?.enabled && lockConfig.pinHash);
  const [mode, setMode] = useState<'set' | 'disable'>('set');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState(
    lockConfig?.securityQuestion || ''
  );
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const reset = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setSecurityAnswer('');
    setError('');
    setSavedMsg('');
    setMode('set');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const onlyDigits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    if (isEnabled) {
      const ok = await verifyJournalPin(currentPin, lockConfig?.pinHash);
      if (!ok) {
        setError(isAr ? 'الباس كود الحالي غير صحيح.' : 'Current PIN is incorrect.');
        return;
      }
    }

    if (mode === 'disable') {
      onSaveLock({enabled: false, pinHash: undefined, securityQuestion: undefined, securityAnswerHash: undefined});
      setSavedMsg(isAr ? 'تم إلغاء قفل الجورنال بنجاح.' : 'Journal passcode turned off.');
      window.setTimeout(handleClose, 700);
      return;
    }

    if (newPin.length !== 4) {
      setError(isAr ? 'اكتب 4 أرقام بالضبط لو سمحت.' : 'Please enter exactly 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setError(isAr ? 'الرقمين مش زي بعض.' : 'The two PINs do not match.');
      return;
    }
    if (!securityQuestion.trim() || !securityAnswer.trim()) {
      setError(
        isAr
          ? 'لازم تكتب سؤال أمان وإجابته عشان تقدر تسترجع الجورنال لو نسيت الباس كود.'
          : 'Please add a security question and answer so you can recover your journal if you forget your PIN.'
      );
      return;
    }

    const pinHash = await hashJournalPin(newPin);
    const securityAnswerHash = await hashJournalPin(securityAnswer.trim().toLowerCase());
    onSaveLock({
      enabled: true,
      pinHash,
      securityQuestion: securityQuestion.trim(),
      securityAnswerHash,
    });
    setSavedMsg(isAr ? 'اتفعّل قفل الجورنال مع سؤال الأمان 🔒' : 'Journal passcode & recovery saved 🔒');
    window.setTimeout(handleClose, 700);
  };

  return (
    <ModalPortal open={open}>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        onClick={handleClose}
        className={MODAL_BACKDROP_CLASS}
      >
        <motion.div
          initial={{scale: 0.94, opacity: 0, y: 12}}
          animate={{scale: 1, opacity: 1, y: 0}}
          exit={{scale: 0.95, opacity: 0, y: 8}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} w-full max-w-sm rounded-3xl p-5 space-y-4`}
          style={{border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`}}
        >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{backgroundColor: `rgba(${theme.primaryRgb}, 0.16)`, color: theme.primary}}
                >
                  {isEnabled ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold">
                    {isAr ? 'قفل الجورنال الاختياري 🔒' : 'Optional Journal PIN 🔒'}
                  </h3>
                  <p className="text-[11px]" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? isF
                        ? 'بيقفل تاب الجورنال بس — باقي التطبيق مفتوح عادي'
                        : 'بيقفل تاب الجورنال بس — باقي التطبيق مفتوح عادي'
                      : 'Locks only the Journal tab — rest of app stays open'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="p-1.5 rounded-xl opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isEnabled && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('set');
                    setError('');
                  }}
                  className="flex-1 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: mode === 'set' ? theme.primary : 'var(--theme-soft)',
                    color: mode === 'set' ? theme.onPrimary : 'var(--theme-ink)',
                  }}
                >
                  {isAr ? 'تغيير الكود' : 'Change PIN'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('disable');
                    setError('');
                  }}
                  className="flex-1 min-h-[36px] rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: mode === 'disable' ? '#E11D48' : 'var(--theme-soft)',
                    color: mode === 'disable' ? '#FFFFFF' : 'var(--theme-ink)',
                  }}
                >
                  {isAr ? 'إلغاء القفل' : 'Turn Off'}
                </button>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3">
              {isEnabled && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold block">
                    {isAr ? 'الباس كود الحالي' : 'Current PIN'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    dir="ltr"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(onlyDigits(e.target.value))}
                    placeholder="••••"
                    className="w-full min-h-[42px] rounded-xl px-3 text-center text-lg tracking-[0.6em] font-bold outline-none"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: 'var(--theme-ink)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  />
                </div>
              )}

              {mode === 'set' && (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold block">
                      {isAr ? (isEnabled ? 'الباس كود الجديد (4 أرقام)' : 'اختار باس كود (4 أرقام)') : 'New 4-Digit PIN'}
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      dir="ltr"
                      value={newPin}
                      onChange={(e) => setNewPin(onlyDigits(e.target.value))}
                      placeholder="••••"
                      className="w-full min-h-[42px] rounded-xl px-3 text-center text-lg tracking-[0.6em] font-bold outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold block">
                      {isAr ? 'تأكيد الباس كود' : 'Confirm PIN'}
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      dir="ltr"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(onlyDigits(e.target.value))}
                      placeholder="••••"
                      className="w-full min-h-[42px] rounded-xl px-3 text-center text-lg tracking-[0.6em] font-bold outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                  </div>
                  <div className="space-y-1.5 pt-1 border-t" style={{borderColor: 'var(--theme-hairline)'}}>
                    <label className="text-xs font-semibold block">
                      {isAr ? 'سؤال الأمان الشخصي (للاسترجاع)' : 'Security Question (for recovery)'}
                    </label>
                    <input
                      type="text"
                      value={securityQuestion}
                      onChange={(e) => setSecurityQuestion(e.target.value)}
                      placeholder={isAr ? 'مثلاً: اسم أول مدرسة ليك؟' : 'e.g. Your first school name?'}
                      className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                    <input
                      type="text"
                      value={securityAnswer}
                      onChange={(e) => setSecurityAnswer(e.target.value)}
                      placeholder={isAr ? 'إجابة سؤال الأمان...' : 'Answer to your security question...'}
                      className="w-full min-h-[38px] rounded-xl px-3 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--theme-soft)',
                        color: 'var(--theme-ink)',
                        border: '1px solid var(--theme-hairline)',
                      }}
                    />
                  </div>
                </>
              )}

              {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}
              {savedMsg && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{savedMsg}</p>}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] rounded-2xl text-xs font-bold theme-btn-primary cursor-pointer"
                >
                  {mode === 'disable'
                    ? isAr ? 'إلغاء القفل' : 'Disable Lock'
                    : isAr ? 'حفظ القفل 🔒' : 'Save PIN 🔒'}
                </button>
                {isEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onLockNow();
                    }}
                    className="min-h-[42px] px-3.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--theme-soft)',
                      color: 'var(--theme-ink)',
                      border: '1px solid var(--theme-hairline)',
                    }}
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>{isAr ? 'قفل الآن' : 'Lock Now'}</span>
                  </button>
                )}
              </div>
            </form>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
