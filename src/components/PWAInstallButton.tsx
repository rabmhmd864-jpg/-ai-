import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-3xl border border-[#B5E89B] bg-[#EBF9E5] p-5 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white text-[#169C16] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-[#175B17]">التطبيق مثبت على جهازك</div>
            <p className="text-xs text-[#2B6E2B]">تستمتع الآن بنسخة التطبيق السريعة من Rafiq AI.</p>
          </div>
        </div>
      );
    }
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          aria-label="تثبيت تطبيق Rafiq AI على جهازك"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E3F0FF] border border-[#B8D7FF] text-[#0F47B8] hover:bg-[#D4E7FF] text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>تثبيت التطبيق</span>
        </button>
      ) : (
        <section className="rafiq-card rounded-3xl p-5 border border-[#CFE2FF] bg-gradient-to-l from-[#EFF6FF] to-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#1D63F2] text-white flex items-center justify-center shadow-sm shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0c235a]">
                ثبّت تطبيق Rafiq AI على هاتفك
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5E86]">
                افتحه مباشرة كـ App على الشاشة الرئيسية بدون متصفح ومع دعم العمل بدون إنترنت.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1D63F2] text-white hover:bg-[#1552d0] font-bold text-sm shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isInstallable ? 'تثبيت الآن' : 'طريقة التثبيت'}</span>
          </button>
        </section>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0c235a]/45 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 id="pwa-guide-title" className="text-lg font-extrabold text-[#0c235a]">
                {isIOS ? 'تثبيت التطبيق على iPhone / iPad' : 'تثبيت Rafiq AI كتطبيق'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="إغلاق الدليل"
                className="w-9 h-9 rounded-full bg-[#F1F5FC] text-[#405480] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#32466F] leading-relaxed list-decimal list-inside">
                <li>
                  اضغط على زر <strong>المشاركة</strong>{' '}
                  <Share className="inline w-4 h-4 text-[#1D63F2] mx-0.5" /> أسفل متصفح Safari.
                </li>
                <li>
                  مرر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong>.
                </li>
                <li>اضغط <strong>إضافة (Add)</strong> ليظهر Rafiq AI كأيقونة تطبيق على جهازك.</li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-[#32466F] leading-relaxed list-decimal list-inside">
                <li>افتح قائمة المتصفح (النقاط الثلاث أعلى الشاشة في Chrome أو Edge).</li>
                <li>
                  اختر <strong>«تثبيت التطبيق» (Install app)</strong> أو{' '}
                  <strong>«إضافة إلى الشاشة الرئيسية»</strong>.
                </li>
                <li>سيعمل Rafiq AI في نافذة مستقلة بأيقونته الخاصة كنسخة App كاملة.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-3 rounded-2xl bg-[#1D63F2] text-white font-bold text-sm hover:bg-[#1552d0] transition-colors cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
