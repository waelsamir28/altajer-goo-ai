import { X, Printer, RotateCcw } from 'lucide-react';
import { InvoiceTemplateId, InvoiceTemplateSettings, StoreSettings } from '../types/erp';
import { DEFAULT_INVOICE_TEMPLATE } from '../utils/themes';
import { formatMoney } from '../data/erpStore';

interface InvoiceTemplateEditorModalProps {
  settings: StoreSettings;
  onChange: (tpl: InvoiceTemplateSettings) => void;
  onClose: () => void;
}

export function InvoiceTemplateEditorModal({ settings, onChange, onClose }: InvoiceTemplateEditorModalProps) {
  const tpl = settings.invoiceTemplate;
  const update = (patch: Partial<InvoiceTemplateSettings>) => onChange({ ...tpl, ...patch });

  const isThermal = tpl.defaultTemplate === '80mm';
  const isA5 = tpl.defaultTemplate === 'A5' || tpl.defaultTemplate === 'A5-classic';
  const isModern = tpl.defaultTemplate === 'modern';

  return (
    <div className="fixed inset-0 z-[85] flex flex-col bg-slate-950/75 p-2 sm:p-4">
      <div className="erp-surface flex h-full w-full flex-col overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between gap-2 px-4 py-2.5">
          <h3 className="text-sm font-bold">محرّر قوالب الفواتير بشاشة كاملة</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => onChange(structuredClone(DEFAULT_INVOICE_TEMPLATE))} className="erp-btn h-8">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>استعادة الافتراضي</span>
            </button>
            <button onClick={() => window.print()} className="erp-btn h-8">
              <Printer className="h-3.5 w-3.5" />
              <span>تجربة الطباعة</span>
            </button>
            <button onClick={onClose} className="erp-btn h-8">
              <X className="h-3.5 w-3.5" />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[360px_1fr]">
          {/* Controls Sidebar */}
          <div className="erp-surface-alt space-y-4 overflow-y-auto border-l p-4 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
            <div>
              <label className="mb-1.5 block text-center font-bold">مقاس الورقة / القالب:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'A4', label: 'A4 كاملة' },
                    { id: 'A5', label: 'A5 عصرية' },
                    { id: 'A5-classic', label: 'A5 كلاسيك' },
                    { id: '80mm', label: 'ريسيت 80مم' },
                    { id: 'modern', label: 'مودرن ملون' },
                    { id: 'classic', label: 'كلاسيك رسمي' },
                  ] as Array<{ id: InvoiceTemplateId; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => update({ defaultTemplate: item.id })}
                    className={`erp-btn ${tpl.defaultTemplate === item.id ? 'erp-btn-primary' : ''}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col items-center gap-1 rounded border p-2 font-semibold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون الرأس</span>
                <input type="color" value={tpl.headerBgColor} onChange={(e) => update({ headerBgColor: e.target.value })} className="h-8 w-full cursor-pointer rounded" />
              </label>
              <label className="flex flex-col items-center gap-1 rounded border p-2 font-semibold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون نص الرأس</span>
                <input type="color" value={tpl.headerTextColor} onChange={(e) => update({ headerTextColor: e.target.value })} className="h-8 w-full cursor-pointer rounded" />
              </label>
              <label className="flex flex-col items-center gap-1 rounded border p-2 font-semibold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون الصف التبادلي</span>
                <input type="color" value={tpl.tableStripeColor} onChange={(e) => update({ tableStripeColor: e.target.value })} className="h-8 w-full cursor-pointer rounded" />
              </label>
              <label className="flex flex-col items-center gap-1 rounded border p-2 font-semibold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون التمييز</span>
                <input type="color" value={tpl.accentColor} onChange={(e) => update({ accentColor: e.target.value })} className="h-8 w-full cursor-pointer rounded" />
              </label>
            </div>

            <div className="space-y-2 rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
              <div>
                <div className="mb-1 flex justify-between font-bold">
                  <span>الهوامش (مم)</span>
                  <span className="font-mono">{tpl.paperMarginMm} mm</span>
                </div>
                <input type="range" min={2} max={24} value={tpl.paperMarginMm} onChange={(e) => update({ paperMarginMm: Number(e.target.value) })} className="w-full accent-[var(--erp-accent)]" />
              </div>
              <div>
                <div className="mb-1 flex justify-between font-bold">
                  <span>حجم الخط داخل الفاتورة</span>
                  <span className="font-mono">{tpl.fontScalePercent}%</span>
                </div>
                <input type="range" min={75} max={130} value={tpl.fontScalePercent} onChange={(e) => update({ fontScalePercent: Number(e.target.value) })} className="w-full accent-[var(--erp-accent)]" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-center font-bold">إظهار / إخفاء العناصر:</div>
              {(
                [
                  { key: 'showLogo', label: 'شعار المحل' },
                  { key: 'showStoreAddress', label: 'عنوان المحل' },
                  { key: 'showStorePhone', label: 'أرقام الهواتف' },
                  { key: 'showBranch', label: 'اسم الفرع' },
                  { key: 'showCashier', label: 'اسم الكاشير' },
                  { key: 'showSalesperson', label: 'اسم المندوب' },
                  { key: 'showVat', label: 'ضريبة القيمة المضافة %' },
                  { key: 'showTaxNumber', label: 'الرقم الضريبي' },
                  { key: 'showCommercialReg', label: 'السجل التجاري' },
                  { key: 'showQrCode', label: 'رمز QR للفاتورة الإلكترونية' },
                  { key: 'showWatermark', label: 'علامة مائية خلفية' },
                  { key: 'showFooterNote', label: 'رسالة تذييل الفاتورة' },
                ] as const
              ).map((tg) => (
                <label key={tg.key} className="flex cursor-pointer items-center justify-between rounded border px-3 py-1.5" style={{ borderColor: 'var(--erp-border)' }}>
                  <span>{tg.label}</span>
                  <input type="checkbox" checked={tpl[tg.key]} onChange={(e) => update({ [tg.key]: e.target.checked })} className="h-4 w-4 accent-[var(--erp-accent)]" />
                </label>
              ))}
            </div>

            {tpl.showWatermark && (
              <div>
                <label className="mb-1 block text-center font-bold">نص العلامة المائية:</label>
                <input value={tpl.watermarkText} onChange={(e) => update({ watermarkText: e.target.value })} className="erp-input w-full" />
              </div>
            )}
          </div>

          {/* Full Live Preview Canvas */}
          <div className="overflow-auto bg-slate-200/80 p-6 dark:bg-slate-900">
            <div
              className={`relative mx-auto overflow-hidden border border-slate-300 bg-white text-slate-900 shadow-lg ${
                isThermal ? 'max-w-[305px]' : isA5 ? 'max-w-[560px]' : 'max-w-[790px]'
              } ${isModern ? 'rounded-xl' : ''}`}
              style={{
                padding: `${tpl.paperMarginMm * 2}px`,
                fontSize: `${(tpl.fontScalePercent / 100) * 12.5}px`,
              }}
            >
              {tpl.showWatermark && tpl.watermarkText.trim() && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.06]">
                  <div className="-rotate-25 text-5xl font-extrabold tracking-widest text-slate-900">{tpl.watermarkText}</div>
                </div>
              )}

              <div
                className="relative mb-3 rounded px-4 py-3 text-center"
                style={{ backgroundColor: tpl.headerBgColor, color: tpl.headerTextColor }}
              >
                {tpl.showLogo && settings.logoDataUrl && (
                  <img src={settings.logoDataUrl} alt="logo" className="mx-auto mb-1.5 h-14 w-14 rounded bg-white object-contain p-1" />
                )}
                <div className={`font-bold ${isThermal ? 'text-base' : 'text-xl'}`}>{settings.storeName}</div>
                {tpl.showBranch && settings.branchName && <div className="text-[0.9em] opacity-95">فرع: {settings.branchName}</div>}
                {tpl.showStoreAddress && settings.address && <div className="text-[0.88em] opacity-90">{settings.address}</div>}
                {tpl.showStorePhone && (settings.phone || settings.phoneSecondary) && (
                  <div className="font-mono text-[0.88em] opacity-90">
                    {[settings.phone, settings.phoneSecondary].filter(Boolean).join(' / ')}
                  </div>
                )}
                {(tpl.showTaxNumber && settings.taxNumber) || (tpl.showCommercialReg && settings.commercialReg) ? (
                  <div className="mt-1 text-[0.82em] opacity-85">
                    {tpl.showTaxNumber && settings.taxNumber ? `ض.ت: ${settings.taxNumber}` : ''}
                    {tpl.showTaxNumber && settings.taxNumber && tpl.showCommercialReg && settings.commercialReg ? ' | ' : ''}
                    {tpl.showCommercialReg && settings.commercialReg ? `س.ت: ${settings.commercialReg}` : ''}
                  </div>
                ) : null}
              </div>

              <div className="relative mb-3 grid grid-cols-2 gap-1.5 text-center text-[0.9em]">
                <div>رقم الفاتورة: <strong className="font-mono">INV-2600045</strong></div>
                <div>التاريخ: <strong className="font-mono">2026-12-23</strong></div>
                <div>العميل: <strong>مكتبة النور للتوريدات</strong></div>
                {tpl.showCashier && settings.activeUser && <div>الكاشير: <strong>{settings.activeUser}</strong></div>}
                {tpl.showSalesperson && settings.salespersonName && <div>المندوب: <strong>{settings.salespersonName}</strong></div>}
              </div>

              <table className="relative w-full border-collapse text-center text-[0.9em]">
                <thead>
                  <tr style={{ backgroundColor: tpl.headerBgColor, color: tpl.headerTextColor }}>
                    <th className="border border-slate-300 p-1.5">الصنف</th>
                    <th className="border border-slate-300 p-1.5">الوحدة</th>
                    <th className="border border-slate-300 p-1.5">الكمية</th>
                    <th className="border border-slate-300 p-1.5">السعر</th>
                    <th className="border border-slate-300 p-1.5">الصافي</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-1.5">ورق تصوير A4 - 80 جرام</td>
                    <td className="border border-slate-300 p-1.5">قطعة</td>
                    <td className="border border-slate-300 p-1.5 font-mono">2</td>
                    <td className="border border-slate-300 p-1.5 font-mono">220.00</td>
                    <td className="border border-slate-300 p-1.5 font-mono font-bold">440.00</td>
                  </tr>
                  <tr style={{ backgroundColor: tpl.tableStripeColor }}>
                    <td className="border border-slate-300 p-1.5">كراسة 60 ورقة مسطرة</td>
                    <td className="border border-slate-300 p-1.5">دستة</td>
                    <td className="border border-slate-300 p-1.5 font-mono">1</td>
                    <td className="border border-slate-300 p-1.5 font-mono">112.00</td>
                    <td className="border border-slate-300 p-1.5 font-mono font-bold">112.00</td>
                  </tr>
                </tbody>
              </table>

              <div className="relative mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 pt-3">
                {tpl.showQrCode ? (
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 60 60" className="h-16 w-16 border border-slate-300 bg-white p-1" aria-label="QR Code">
                      <rect x="2" y="2" width="18" height="18" fill="#0F172A" />
                      <rect x="5" y="5" width="12" height="12" fill="#FFFFFF" />
                      <rect x="8" y="8" width="6" height="6" fill="#0F172A" />
                      <rect x="40" y="2" width="18" height="18" fill="#0F172A" />
                      <rect x="43" y="5" width="12" height="12" fill="#FFFFFF" />
                      <rect x="46" y="8" width="6" height="6" fill="#0F172A" />
                      <rect x="2" y="40" width="18" height="18" fill="#0F172A" />
                      <rect x="5" y="43" width="12" height="12" fill="#FFFFFF" />
                      <rect x="8" y="46" width="6" height="6" fill="#0F172A" />
                      <rect x="25" y="8" width="6" height="6" fill="#0F172A" />
                      <rect x="24" y="24" width="10" height="10" fill="#0F172A" />
                      <rect x="38" y="28" width="6" height="6" fill="#0F172A" />
                      <rect x="26" y="42" width="6" height="12" fill="#0F172A" />
                      <rect x="40" y="44" width="12" height="6" fill="#0F172A" />
                    </svg>
                    <span className="mt-0.5 text-[0.72em] text-slate-500">فاتورة إلكترونية</span>
                  </div>
                ) : <div />}

                <div className="space-y-1 text-center">
                  <div>المجموع: <strong className="font-mono">{formatMoney(552)}</strong></div>
                  {tpl.showVat && settings.vatPercent > 0 && (
                    <div>ضريبة ({settings.vatPercent}%): <strong className="font-mono">{formatMoney(552 * (settings.vatPercent / 100))}</strong></div>
                  )}
                  <div className="text-[1.15em] font-extrabold" style={{ color: tpl.accentColor }}>
                    الصافي: <span className="font-mono">{formatMoney(552 * (1 + (tpl.showVat ? settings.vatPercent : 0) / 100))}</span> {settings.currencyName}
                  </div>
                </div>
              </div>

              {tpl.showFooterNote && settings.footerNote && (
                <div className="relative mt-4 border-t border-dashed border-slate-300 pt-2 text-center text-[0.82em] text-slate-600">
                  {settings.footerNote}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
