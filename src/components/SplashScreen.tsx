import { useEffect, useRef, useState } from 'react';
import { Store } from 'lucide-react';

interface SplashScreenProps {
  storeName: string;
  logoDataUrl: string;
  onFinish: () => void;
}

export function SplashScreen({ storeName, logoDataUrl, onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  // نحتفظ بالدالة في ref حتى لا يُعاد تشغيل المؤقّت عند كل إعادة رسم للبرنامج
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    // المؤقّت يشتغل مرة واحدة فقط عند فتح البرنامج
    const start = Date.now();
    const duration = 1200; // شاشة بداية سريعة
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      setFading(true);
      setTimeout(() => onFinishRef.current(), 250);
    };

    const timer = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(timer);
        finish();
      }
    }, 30);

    // ضمانة نهائية: الشاشة تُغلق مهما حدث
    const safety = setTimeout(finish, 2000);

    return () => {
      clearInterval(timer);
      clearTimeout(safety);
    };
  }, []);

  return (
    <div
      onClick={onFinish}
      title="اضغط للدخول إلى البرنامج"
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-gradient-to-br from-[#0D3342] via-[#135068] to-[#1A6B8A] text-white transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex w-full max-w-md flex-col items-center px-6 text-center">
        {/* Logo / Emblem */}
        <div className="mb-6 flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-2 border-cyan-200/50 bg-white/10 shadow-2xl backdrop-blur-sm">
          {logoDataUrl ? (
            <img src={logoDataUrl} alt="شعار المحل" className="h-full w-full object-contain p-2" />
          ) : (
            <Store className="h-14 w-14 text-cyan-100" />
          )}
        </div>

        {/* App Title */}
        <h1 className="text-4xl font-extrabold tracking-tight text-white">التاجر برو</h1>
        <p className="mt-1 font-mono text-sm tracking-[0.22em] text-cyan-200">AL-TAJER PRO</p>
        <p className="mt-3 text-sm text-cyan-100/90">{storeName || 'نظام إدارة المتاجر والمبيعات ونقاط البيع'}</p>

        {/* Smooth Progress Bar */}
        <div className="mt-10 w-full overflow-hidden rounded-full border border-cyan-200/30 bg-slate-950/35 p-1">
          <div
            style={{ width: `${progress}%` }}
            className="h-2.5 rounded-full bg-gradient-to-l from-cyan-200 via-sky-300 to-white transition-[width] duration-75 ease-linear"
          />
        </div>
        <div className="mt-2.5 flex w-full items-center justify-between px-1 text-xs text-cyan-100/85">
          <span>
            {progress < 35
              ? 'جاري تهيئة قاعدة البيانات المحلية...'
              : progress < 70
                ? 'جاري تحميل الأصناف والإعدادات...'
                : progress < 96
                  ? 'جاري تجهيز شاشة المبيعات...'
                  : 'مرحباً بك في التاجر برو'}
          </span>
          <span className="font-mono font-bold tabular-nums">{Math.round(progress)}%</span>
        </div>

        <div className="mt-10 text-[11.5px] text-cyan-100/75">
          تصميم وتنفيذ: م/ وائل الجمال · الدعم الفني: 01222355769
        </div>
      </div>
    </div>
  );
}
