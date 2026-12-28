import React, {useCallback, useEffect, useRef, useState} from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {Camera, Check, Download, ImagePlus, QrCode, X} from 'lucide-react';
import type {AppState, ThemeWorld} from '../types';

interface QrSyncPanelProps {
  state: AppState;
  theme: ThemeWorld;
  isAr: boolean;
  labelAccent: string;
  onImportSyncCode: (code: string) => boolean;
}

/** Encodes essential lightweight profile, theme, habits & settings into a compact QR payload */
export function buildCompactQrSyncPayload(state: AppState): string {
  const compact = {
    v: 1,
    lang: state.language,
    tone: state.arabicTone,
    font: state.arabicFont,
    gender: state.gender,
    name: state.userName,
    title: state.chapterTitle,
    theme: state.themeId,
    wall: state.wallpaperId === 'custom-upload' ? undefined : state.wallpaperId,
    night: state.nightMode ? 1 : 0,
    cc: state.customThemeColor,
    ws: state.weekStartDay ?? 6,
    prof: state.profession,
    profs: state.professions,
    dream: state.userDream,
    starter: state.enabledStarterHabits,
    mods: state.enabledModules,
    pinned: state.pinnedHabits,
    hw: state.homeWidgets,
    pColor: state.passportCoverColor,
    // Keep up to 12 custom habits with compact keys so QR remains easily scannable
    ch: (state.customHabits || []).slice(0, 12).map((h) => ({
      id: h.id,
      a: h.nameAr,
      e: h.nameEn,
      em: h.emoji,
      t: h.target,
      ua: h.unitAr,
      ue: h.unitEn,
      ps: h.progressStyle,
      f: h.frequency,
      c: h.color,
    })),
    sup: (state.supplementsList || []).slice(0, 10).map((s) => ({
      id: s.id,
      a: s.labelAr,
      e: s.labelEn,
      d: s.dose,
      c: s.color,
      em: s.emoji,
    })),
  };

  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `CH27Q:${btoa(binary)}`;
}

export const QrSyncPanel: React.FC<QrSyncPanelProps> = ({
  state,
  theme,
  isAr,
  labelAccent,
  onImportSyncCode,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [status, setStatus] = useState<{ok: boolean; msg: string} | null>(null);
  const [scanning, setScanning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const generateQr = useCallback(async () => {
    setQrError('');
    setStatus(null);
    try {
      const payload = buildCompactQrSyncPayload(state);
      if (payload.length > 2600) {
        setQrError(
          isAr
            ? 'حجم الإعدادات كبير شوية على رمز QR — استخدم كود المزامنة النصي بالأسفل.'
            : 'Data is slightly too large for a QR code — please use the text Sync Code below.'
        );
        return;
      }
      const url = await QRCode.toDataURL(payload, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {dark: '#0F172A', light: '#FFFFFF'},
      });
      setQrDataUrl(url);
    } catch {
      setQrError(
        isAr
          ? 'تعذّر إنشاء رمز QR الآن، جرّب كود المزامنة النصي.'
          : 'Could not generate QR code right now. Try the text Sync Code below.'
      );
    }
  }, [state, isAr]);

  const handleDecoded = useCallback(
    (decodedText: string) => {
      const ok = onImportSyncCode(decodedText);
      if (ok) {
        stopCamera();
        setStatus({
          ok: true,
          msg: isAr ? 'تمت المزامنة بنجاح عبر QR! ✨' : 'Synced successfully via QR! ✨',
        });
      } else {
        setStatus({
          ok: false,
          msg: isAr
            ? 'رمز QR ده مش تابع لـ 2027: A New Chapter أو غير مكتمل.'
            : 'This QR code is not a valid 2027: A New Chapter sync code.',
        });
      }
    },
    [onImportSyncCode, stopCamera, isAr]
  );

  const startCameraScan = async () => {
    setStatus(null);
    setQrError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus({
        ok: false,
        msg: isAr
          ? 'المتصفح مش بيدعم الكاميرا هنا — ارفع صورة/سكرين شوت لرمز QR.'
          : 'Camera is unavailable here — upload a QR screenshot instead.',
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'environment'},
      });
      streamRef.current = stream;
      setScanning(true);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', {willReadFrequently: true});

      const scanFrame = () => {
        const video = videoRef.current;
        if (!video || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (code?.data) {
            handleDecoded(code.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      startTimerRef.current = window.setTimeout(() => {
        startTimerRef.current = null;
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => {});
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      }, 60);
    } catch {
      stopCamera();
      setStatus({
        ok: false,
        msg: isAr
          ? 'اسمح باستخدام الكاميرا الأول أو ارفع صورة للـ QR.'
          : 'Please allow camera access or upload a QR screenshot.',
      });
    }
  };

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatus(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setStatus({
        ok: false,
        msg: isAr ? 'تعذّر قراءة ملف الصورة.' : 'Could not read that image file.',
      });
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setStatus({
          ok: false,
          msg: isAr ? 'ملف الصورة غير صالح، جرّب صورة تانية.' : 'Invalid image file. Please try another screenshot.',
        });
      };
      img.onload = () => {
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          handleDecoded(code.data);
        } else {
          setStatus({
            ok: false,
            msg: isAr
              ? 'مش لاقي رمز QR واضح في الصورة — جرّب صورة أوضح.'
              : 'No readable QR code found in that image.',
          });
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const downloadQrImage = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = '2027-chapter-sync-qr.png';
    link.click();
  };

  return (
    <div
      className="rounded-2xl p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--theme-soft)',
        border: `1.5px solid rgba(${theme.primaryRgb}, 0.28)`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 shrink-0" style={{color: labelAccent}} />
          <div>
            <div className="text-xs font-extrabold">
              {isAr ? 'مزامنة فورية بـ QR Code 📱💻' : 'Instant QR Code Sync 📱💻'}
            </div>
            <p className="text-[10px] leading-snug" style={{color: 'var(--theme-muted)'}}>
              {isAr
                ? 'ينقل البروفايل والعادات والثيم والإعدادات فوراً بين أجهزتك بدون ما يمسح يومياتك.'
                : 'Transfers profile, habits, theme & settings instantly across devices.'}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => void generateQr()}
          className="min-h-[38px] px-3 rounded-xl text-[11px] font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <QrCode className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? (qrDataUrl ? 'تحديث QR' : 'إنشاء QR') : qrDataUrl ? 'Refresh QR' : 'Generate QR'}</span>
        </button>

        <button
          type="button"
          onClick={() => (scanning ? stopCamera() : void startCameraScan())}
          className="min-h-[38px] px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: scanning ? '#EF4444' : 'var(--theme-glass-strong)',
            color: scanning ? '#FFFFFF' : 'var(--theme-ink)',
            border: '1px solid var(--theme-hairline)',
          }}
        >
          {scanning ? <X className="w-3.5 h-3.5 shrink-0" /> : <Camera className="w-3.5 h-3.5 shrink-0" />}
          <span>{isAr ? (scanning ? 'إغلاق الكاميرا' : 'مسح بالكاميرا') : scanning ? 'Stop Camera' : 'Scan Camera'}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[38px] px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: 'var(--theme-glass-strong)',
            color: 'var(--theme-ink)',
            border: '1px solid var(--theme-hairline)',
          }}
        >
          <ImagePlus className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'ارفع صورة QR' : 'Upload QR'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUploadQrImage}
        />
      </div>

      {/* Live Camera Preview */}
      {scanning && (
        <div className="rounded-2xl overflow-hidden bg-black relative">
          <video ref={videoRef} playsInline muted className="w-full max-h-56 object-cover" />
          <div className="absolute inset-x-0 bottom-2 text-center">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-black/70 text-white">
              {isAr ? 'وجّه الكاميرا نحو رمز QR...' : 'Point camera at QR code...'}
            </span>
          </div>
        </div>
      )}

      {/* Rendered Scannable QR Code */}
      {qrDataUrl && (
        <div className="flex flex-col items-center gap-2.5 pt-1">
          <div className="p-2.5 rounded-2xl bg-white shadow-md">
            <img
              src={qrDataUrl}
              alt={isAr ? 'رمز QR لمزامنة بياناتك' : 'QR Code to sync your data'}
              className="w-44 h-44 block"
            />
          </div>
          <button
            type="button"
            onClick={downloadQrImage}
            className="min-h-[32px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--theme-glass-strong)',
              color: labelAccent,
              border: '1px solid var(--theme-hairline)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ صورة QR' : 'Save QR Image'}</span>
          </button>
        </div>
      )}

      {qrError && (
        <p className="text-[11px] text-center font-medium text-amber-600 dark:text-amber-300">
          {qrError}
        </p>
      )}

      {status && (
        <p
          className={`text-[11px] text-center font-bold flex items-center justify-center gap-1 ${
            status.ok ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'
          }`}
        >
          {status.ok && <Check className="w-3.5 h-3.5" />}
          <span>{status.msg}</span>
        </p>
      )}
    </div>
  );
};
