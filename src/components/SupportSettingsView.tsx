import React, { useRef, useState } from 'react';
import { Save, Download, Upload, MessageCircle, ShieldCheck, KeyRound, Copy, Check } from 'lucide-react';
import { ErpDatabase, StoreSettings } from '../types/erp';
import { evaluateLicenseSync, generateActivationKey, SECRET_SALT } from '../utils/licensing';

interface SupportSettingsViewProps {
  db: ErpDatabase;
  onSaveSettings: (s: StoreSettings) => void;
  onRestoreDatabase: (next: ErpDatabase) => void;
  onOpenActivation: () => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function SupportSettingsView({
  db,
  onSaveSettings,
  onRestoreDatabase,
  onOpenActivation,
  notify,
}: SupportSettingsViewProps) {
  const [settings, setSettings] = useState<StoreSettings>(db.settings);
  const fileRef = useRef<HTMLInputElement>(null);
  const licStatus = evaluateLicenseSync(db.license);

  const handleBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AlTajerPro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('تم تنزيل النسخة الاحتياطية بنجاح', 'success');
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ErpDatabase;
        if (!parsed.settings || !Array.isArray(parsed.items)) throw new Error('bad format');
        onRestoreDatabase(parsed);
        notify('تمت استعادة النسخة الاحتياطية بنجاح', 'success');
      } catch {
        notify('ملف النسخة الاحتياطية غير صالح', 'warn');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid h-full grid-cols-1 gap-3 overflow-auto bg-[#F4F6F8] p-3 lg:grid-cols-2">
      <div className="border border-[#CBD5E1] bg-white p-4">
        <div className="mb-3 bg-[#1A6B8A] px-3 py-1.5 text-sm font-bold text-white">إعدادات المتجر والنسخ الاحتياطي</div>
        <div className="space-y-2 text-xs">
          <div>
            <label className="mb-0.5 block font-semibold">اسم المتجر:</label>
            <input
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="erp-input w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-0.5 block font-semibold">رقم الهاتف:</label>
              <input
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="erp-input w-full font-mono"
              />
            </div>
            <div>
              <label className="mb-0.5 block font-semibold">السنة المالية:</label>
              <input
                value={settings.fiscalYear}
                onChange={(e) => setSettings({ ...settings, fiscalYear: e.target.value })}
                className="erp-input w-full font-mono"
              />
            </div>
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">العنوان:</label>
            <input
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="erp-input w-full"
            />
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">تذييل الفاتورة:</label>
            <input
              value={settings.footerNote}
              onChange={(e) => setSettings({ ...settings, footerNote: e.target.value })}
              className="erp-input w-full"
            />
          </div>
          <button
            onClick={() => {
              onSaveSettings(settings);
              notify('تم حفظ إعدادات المتجر بنجاح', 'success');
            }}
            className="erp-btn erp-btn-primary mt-2"
          >
            <Save className="h-3.5 w-3.5" />
            <span>حفظ إعدادات المتجر</span>
          </button>

          <div className="mt-4 border-t border-slate-200 pt-3">
            <div className="mb-2 font-bold text-slate-800">إدارة قاعدة البيانات والنسخ الاحتياطي:</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleBackup} className="erp-btn">
                <Download className="h-3.5 w-3.5" />
                <span>تنزيل نسخة احتياطية</span>
              </button>
              <button onClick={() => fileRef.current?.click()} className="erp-btn">
                <Upload className="h-3.5 w-3.5" />
                <span>استعادة نسخة احتياطية</span>
              </button>
              <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleRestore} />
            </div>
          </div>
        </div>
      </div>

      <div className="border border-[#CBD5E1] bg-white p-4">
        <div className="mb-3 bg-[#1A6B8A] px-3 py-1.5 text-sm font-bold text-white">الدعم الفني وتفعيل البرنامج</div>
        <div className="space-y-3 text-sm">
          <div>
            <div className="text-lg font-bold text-[#1A6B8A]">التاجر برو (AL-TAJER PRO)</div>
            <div className="mt-1 font-bold text-slate-800">تصميم وتنفيذ: م/ وائل الجمال</div>
            <div className="text-slate-700">الدعم الفني والمبيعات (اتصال / واتساب): <span className="font-mono font-bold">01222355769</span></div>
          </div>

          <div className="space-y-1 border border-slate-200 bg-[#F8FAFC] p-3 text-xs">
            <div>كود الجهاز: <span className="font-mono font-bold">{db.license.machineCode}</span></div>
            <div>حالة الترخيص: <strong>{licStatus.badgeText}</strong></div>
            <div>عدد الأصناف: <span className="font-mono tabular-nums">{db.items.length}</span> · الفواتير: <span className="font-mono tabular-nums">{db.invoices.length}</span></div>
            <div>عقود التقسيط النشطة: <span className="font-mono tabular-nums">{db.installmentContracts.filter((c) => c.status === 'Active').length}</span></div>
            <div>قاعدة البيانات: <span className="font-mono">AlTajerPro.db</span> (متصلة محلياً)</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={onOpenActivation} className="erp-btn erp-btn-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>فتح نافذة التفعيل والترخيص</span>
            </button>
            <a
              href="https://wa.me/201222355769"
              target="_blank"
              rel="noopener noreferrer"
              className="erp-btn border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>تواصل واتساب للدعم</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== INTEGRATED KEYGEN & PROJECT EXPORT VIEW ==================== */
export function KeygenAndFilesView({
  defaultMachineCode,
  onDownloadFile,
  filesMap,
}: {
  defaultMachineCode: string;
  onDownloadFile: (fileName: string, content: string) => void;
  filesMap: Record<string, string>;
}) {
  const [machineCode, setMachineCode] = useState(defaultMachineCode);
  const [duration, setDuration] = useState<'lifetime' | 'yearly'>('lifetime');
  const [generated, setGenerated] = useState<{ key: string; expiryDate: string | null } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeFile, setActiveFile] = useState<string>(Object.keys(filesMap)[0] || '');

  const handleGenerate = async () => {
    try {
      const res = await generateActivationKey(machineCode, duration);
      setGenerated(res);
    } catch {
      setGenerated(null);
    }
  };

  return (
    <div className="grid h-full grid-cols-1 gap-2.5 overflow-hidden bg-[#F4F6F8] p-2.5 lg:grid-cols-[380px_1fr]">
      {/* Dark-mode Developer Keygen */}
      <div className="flex flex-col border border-slate-700 bg-[#0F172A] p-4 text-slate-100">
        <div className="mb-3 flex items-center gap-2 border-b border-slate-700 pb-2.5">
          <KeyRound className="h-5 w-5 text-cyan-400" />
          <div>
            <div className="text-sm font-bold text-white">مولد مفاتيح التفعيل (للمطور فقط)</div>
            <div className="text-[11px] text-slate-400">HMAC-SHA256 · {SECRET_SALT}</div>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-slate-300">كود الجهاز للعميل (Machine Code):</label>
            <input
              dir="ltr"
              value={machineCode}
              onChange={(e) => setMachineCode(e.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="h-9 w-full rounded-[2px] border border-slate-600 bg-slate-800 px-3 text-center font-mono text-sm font-bold text-cyan-300 outline-none focus:border-cyan-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-slate-300">نوع الترخيص:</label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value as 'lifetime' | 'yearly')}
              className="h-9 w-full rounded-[2px] border border-slate-600 bg-slate-800 px-3 text-xs text-white outline-none"
            >
              <option value="lifetime">تفعيل دائم (Lifetime)</option>
              <option value="yearly">اشتراك سنوي (1 Year)</option>
            </select>
          </div>
          <button
            onClick={handleGenerate}
            className="h-9 w-full rounded-[3px] bg-[#1A6B8A] text-sm font-bold text-white transition-colors hover:bg-[#1E82A8]"
          >
            توليد كود التفعيل الآن
          </button>

          {generated && (
            <div className="mt-3 rounded border border-emerald-500/40 bg-emerald-950/50 p-3">
              <div className="mb-1 text-[11px] text-emerald-300">
                {generated.expiryDate ? `صالح حتى: ${generated.expiryDate}` : 'ترخيص دائم مدى الحياة'}
              </div>
              <div
                dir="ltr"
                className="rounded border border-emerald-500/30 bg-slate-950 py-2 text-center font-mono text-base font-bold tracking-wider text-emerald-300"
              >
                {generated.key}
              </div>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(generated.key);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 1800);
                }}
                className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded bg-emerald-700 text-xs font-bold text-white hover:bg-emerald-600"
              >
                {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey ? 'تم نسخ المفتاح' : 'نسخ كود التفعيل'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Completed Truncated C#/.NET + Keygen + GitHub Actions Files */}
      <div className="flex flex-col overflow-hidden border border-[#94A3B8] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A6B8A] px-3 py-2 text-white">
          <span className="text-xs font-bold">الملفات المكملة للمشروع (.NET 8 WPF · HTML Keygen · GitHub Actions)</span>
          <button
            onClick={() => activeFile && onDownloadFile(activeFile.split('/').pop() || 'file.txt', filesMap[activeFile])}
            className="erp-btn h-7 text-slate-800"
          >
            <Download className="h-3 w-3" />
            <span>تحميل الملف</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-slate-300 bg-slate-100 p-1.5">
          {Object.keys(filesMap).map((path) => (
            <button
              key={path}
              onClick={() => setActiveFile(path)}
              className={`erp-btn h-7 font-mono text-[11px] ${activeFile === path ? 'erp-btn-primary' : ''}`}
            >
              {path}
            </button>
          ))}
        </div>

        <pre dir="ltr" className="flex-1 overflow-auto bg-[#0F172A] p-3 text-left font-mono text-[11.5px] leading-relaxed text-slate-200">
          {filesMap[activeFile]}
        </pre>
      </div>
    </div>
  );
}
