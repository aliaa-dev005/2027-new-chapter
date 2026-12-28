import React, {useState} from 'react';
import {motion} from 'framer-motion';
import {Download, MoreVertical, PlusSquare, Share, Smartphone, X} from 'lucide-react';
import type {Language, ThemeWorld} from '../types';
import {usePWAInstall} from '../hooks/usePWA';
import {MODAL_BACKDROP_CLASS, MODAL_PANEL_CLASS, ModalPortal, modalEventBlocker} from './ModalPortal';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  theme: ThemeWorld;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  onClose,
  language,
  theme,
}) => {
  const isAr = language === 'ar';
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const {isInstallable, isInstalled, install} = usePWAInstall();
  const labelAccent = !theme.isDark && theme.id === 'sunny-yellow' ? '#B37400' : theme.primary;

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
          initial={{scale: 0.94, opacity: 0, y: 12}}
          animate={{scale: 1, opacity: 1, y: 0}}
          exit={{scale: 0.94, opacity: 0, y: 12}}
          transition={{type: 'spring', stiffness: 360, damping: 28}}
          {...modalEventBlocker}
          className={`${MODAL_PANEL_CLASS} w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-5`}
        >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/app-logo.svg"
                  alt="App icon"
                  className="w-12 h-12 rounded-2xl shadow-md shrink-0"
                />
                <div>
                  <h2 className="font-display text-xl font-bold">
                    {isAr ? 'تثبيت كتطبيق على هاتفك 📲' : 'Install as an App 📲'}
                  </h2>
                  <p className="text-xs" style={{color: 'var(--theme-muted)'}}>
                    {isAr
                      ? 'شاشة كاملة، عمل بدون إنترنت، وتنبيهات أسرع!'
                      : 'Full-screen mode, offline access & native reminders!'}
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

            {isInstalled ? (
              <div
                className="rounded-2xl p-4 text-center text-sm font-semibold"
                style={{backgroundColor: 'var(--theme-soft)', color: labelAccent}}
              >
                {isAr ? 'التطبيق مثبّت بالفعل على جهازك! ✨' : 'Already installed on your device! ✨'}
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={async () => {
                  await install();
                }}
                className="w-full min-h-[46px] rounded-2xl text-sm font-bold theme-btn-primary flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isAr ? 'تثبيت التطبيق الآن بضغطة واحدة' : 'Install App Now (One Tap)'}</span>
              </button>
            ) : null}

            {/* Platform Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
              <button
                type="button"
                onClick={() => setPlatform('ios')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: platform === 'ios' ? theme.primary : 'transparent',
                  color: platform === 'ios' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                🍎 {isAr ? 'آيفون (Safari)' : 'iPhone (Safari)'}
              </button>
              <button
                type="button"
                onClick={() => setPlatform('android')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: platform === 'android' ? theme.primary : 'transparent',
                  color: platform === 'android' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                🤖 {isAr ? 'أندرويد (Chrome)' : 'Android (Chrome)'}
              </button>
            </div>

            {platform === 'ios' ? (
              <ol className="space-y-3">
                {[
                  {
                    icon: Smartphone,
                    title: isAr ? '1. افتح التطبيق في متصفح Safari' : '1. Open this app in Safari',
                    desc: isAr
                      ? 'تأكد إنك فاتح الرابط من متصفح Safari الرسمي على آيفون.'
                      : 'Make sure you opened the link inside Safari on iPhone.',
                  },
                  {
                    icon: Share,
                    title: isAr ? '2. اضغط زر المشاركة (Share)' : '2. Tap the Share button',
                    desc: isAr
                      ? 'الأيقونة التي بها مربع وسهم لأعلى في أسفل الشاشة.'
                      : 'The square with an upward arrow at the bottom bar.',
                  },
                  {
                    icon: PlusSquare,
                    title: isAr ? '3. اختر «إضافة إلى الشاشة الرئيسية»' : '3. Choose "Add to Home Screen"',
                    desc: isAr
                      ? 'ثم اضغط «إضافة» وسيظهر بأيقونته المميزة مثل أي تطبيق!'
                      : 'Tap "Add" and launch it right from your Home Screen!',
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <li
                      key={step.title}
                      className="rounded-2xl p-3.5 flex items-start gap-3"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold">{step.title}</div>
                        <div className="text-xs" style={{color: 'var(--theme-muted)'}}>
                          {step.desc}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <ol className="space-y-3">
                {[
                  {
                    icon: Smartphone,
                    title: isAr ? '1. افتح التطبيق في متصفح Chrome' : '1. Open this app in Chrome',
                    desc: isAr
                      ? 'تصفح الرابط عبر Google Chrome على أندرويد.'
                      : 'Visit the link using Google Chrome on Android.',
                  },
                  {
                    icon: MoreVertical,
                    title: isAr ? '2. اضغط القائمة (⋮) بالأعلى' : '2. Tap the menu icon (⋮)',
                    desc: isAr
                      ? 'في الزاوية العلوية من شاشة المتصفح.'
                      : 'Located at the top corner of Chrome.',
                  },
                  {
                    icon: Download,
                    title: isAr ? '3. اختر «تثبيت التطبيق»' : '3. Tap "Install App"',
                    desc: isAr
                      ? 'أو «إضافة إلى الشاشة الرئيسية» وسيعمل بوضع الشاشة الكاملة وأوفلاين!'
                      : 'Or "Add to Home Screen" for full-screen & offline mode!',
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <li
                      key={step.title}
                      className="rounded-2xl p-3.5 flex items-start gap-3"
                      style={{backgroundColor: 'var(--theme-soft)'}}
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{backgroundColor: theme.primary, color: theme.onPrimary}}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-sm font-bold">{step.title}</div>
                        <div className="text-xs" style={{color: 'var(--theme-muted)'}}>
                          {step.desc}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[42px] rounded-2xl text-xs font-bold cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              {isAr ? 'تمام، فهمت ✨' : 'Got it ✨'}
            </button>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
};
