import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Check,
  MessageCircle,
  Printer,
  X,
  ShieldCheck,
  AlertTriangle,
  Search,
  Plus,
  Pencil,
  Save,
  Banknote,
  ArrowDownCircle,
  Wallet,
} from 'lucide-react';
import { InstallmentSchedule, Invoice, InvoiceTemplateId, Item, StoreSettings } from '../types/erp';
import { addMonthsIso, formatMoney, todayIso } from '../data/erpStore';
import { evaluateLicenseSync, validateActivationKey } from '../utils/licensing';

/* ==================== UNIT CHOICE MODAL (قطعة أم دستة؟) ==================== */
interface UnitChoiceModalProps {
  item: Item;
  onSelect: (unit: 'قطعة' | 'دستة') => void;
  onCancel: () => void;
}

export function UnitChoiceModal({ item, onSelect, onCancel }: UnitChoiceModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === 'Enter') {
        e.preventDefault();
        onSelect('قطعة');
      } else if (e.key === '2' || e.key === ' ') {
        e.preventDefault();
        onSelect('دستة');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelect, onCancel]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface w-full max-w-md rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="flex-1 text-center text-sm font-bold">اختر وحدة البيع</h3>
          <button onClick={onCancel} className="text-white hover:text-cyan-200" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-center">
          <div>
            <div className="text-base font-bold">{item.name}</div>
            <div className="mt-1 text-xs opacity-75">
              الرصيد المتاح: <strong className="font-mono">{item.stockQty}</strong> قطعة · تحتوي الدستة على{' '}
              <strong className="font-mono">{item.subUnitFactor}</strong> قطعة
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onSelect('قطعة')}
              className="flex flex-col items-center gap-1.5 rounded-md border-2 border-sky-500 bg-sky-50 p-4 text-sky-950 transition-colors hover:bg-sky-100"
            >
              <span className="text-sm font-bold">بيع بالقطعة</span>
              <span className="font-mono text-lg font-extrabold tabular-nums">{formatMoney(item.retailPrice)} ج.م</span>
              <span className="text-[11px] opacity-75">اختصار: 1 أو Enter</span>
            </button>

            <button
              onClick={() => onSelect('دستة')}
              className="flex flex-col items-center gap-1.5 rounded-md border-2 border-emerald-600 bg-emerald-50 p-4 text-emerald-950 transition-colors hover:bg-emerald-100"
            >
              <span className="text-sm font-bold">بيع بالدستة ({item.subUnitFactor})</span>
              <span className="font-mono text-lg font-extrabold tabular-nums">{formatMoney(item.dozenPrice)} ج.م</span>
              <span className="text-[11px] opacity-75">اختصار: 2 أو Space</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== FLOATING QUICK ITEMS WINDOW (F2) ==================== */
interface QuickItemsFloatingModalProps {
  items: Item[];
  onAddItem: (item: Item) => void;
  onUpdateItem: (item: Item) => void;
  onClose: () => void;
}

export function QuickItemsFloatingModal({ items, onAddItem, onUpdateItem, onClose }: QuickItemsFloatingModalProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Item | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        i.isActive &&
        (!q || i.name.toLowerCase().includes(q) || i.barcode.includes(q) || i.code.toLowerCase().includes(q) || i.category.toLowerCase().includes(q))
    );
  }, [items, search]);

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="flex-1 text-center text-sm font-bold">شاشة الأصناف العائمة السريعة (F2)</h3>
          <button onClick={onClose} className="text-white hover:text-cyan-200" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b p-3" style={{ borderColor: 'var(--erp-border)' }}>
          <div className="relative mx-auto flex max-w-xl items-center">
            <Search className="pointer-events-none absolute right-3 h-4 w-4 opacity-60" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الصنف أو الباركود أو القسم..."
              className="erp-input h-9 w-full pr-9"
            />
          </div>
        </div>

        {editing && (
          <div className="border-b bg-amber-50 p-3 text-slate-900" style={{ borderColor: 'var(--erp-border)' }}>
            <div className="mb-2 text-center text-xs font-bold">تعديل سريع للصنف: {editing.name}</div>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
              <div>
                <label className="block text-center font-semibold">سعر القطعة</label>
                <input
                  type="number"
                  value={editing.retailPrice}
                  onChange={(e) => setEditing({ ...editing, retailPrice: Number(e.target.value) || 0 })}
                  className="erp-input w-full"
                />
              </div>
              <div>
                <label className="block text-center font-semibold">سعر الدستة</label>
                <input
                  type="number"
                  value={editing.dozenPrice}
                  onChange={(e) => setEditing({ ...editing, dozenPrice: Number(e.target.value) || 0 })}
                  className="erp-input w-full"
                />
              </div>
              <div>
                <label className="block text-center font-semibold">عدد/دستة</label>
                <input
                  type="number"
                  value={editing.subUnitFactor}
                  onChange={(e) => setEditing({ ...editing, subUnitFactor: Math.max(1, Number(e.target.value) || 12) })}
                  className="erp-input w-full"
                />
              </div>
              <div>
                <label className="block text-center font-semibold">الرصيد</label>
                <input
                  type="number"
                  value={editing.stockQty}
                  onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) || 0 })}
                  className="erp-input w-full"
                />
              </div>
              <div className="flex items-end justify-center gap-1">
                <button
                  onClick={() => {
                    onUpdateItem(editing);
                    setEditing(null);
                  }}
                  className="erp-btn erp-btn-primary"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>حفظ</span>
                </button>
                <button onClick={() => setEditing(null)} className="erp-btn">إلغاء</button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-auto p-3">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>الباركود</th>
                <th>اسم الصنف</th>
                <th>القسم</th>
                <th>سعر القطعة</th>
                <th>سعر الدستة</th>
                <th>الرصيد</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((it) => (
                <tr key={it.id} className={it.stockQty <= it.minStockAlert ? 'erp-row-late' : ''}>
                  <td className="font-mono text-xs">{it.barcode}</td>
                  <td className="font-semibold">{it.name}</td>
                  <td className="text-xs">{it.category}</td>
                  <td className="font-mono font-semibold tabular-nums">{formatMoney(it.retailPrice)}</td>
                  <td className="font-mono tabular-nums">{formatMoney(it.dozenPrice)}</td>
                  <td className="font-mono font-bold tabular-nums">{it.stockQty}</td>
                  <td>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => {
                          onAddItem(it);
                          onClose();
                        }}
                        className="erp-btn erp-btn-primary min-h-[26px] px-2 text-xs"
                      >
                        <Plus className="h-3 w-3" />
                        <span>إضافة</span>
                      </button>
                      <button
                        onClick={() => setEditing({ ...it })}
                        className="erp-btn min-h-[26px] px-2 text-xs"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>تعديل</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==================== OVERPAYMENT DIALOG ==================== */
interface OverpaymentModalProps {
  invoiceTotal: number;
  paidAmount: number;
  customerName: string;
  customerBalance: number;
  isCashCustomer: boolean;
  onChoose: (action: 'cashChange' | 'deductPrevious' | 'addCredit') => void;
  onCancel: () => void;
}

export function OverpaymentModal({
  invoiceTotal,
  paidAmount,
  customerName,
  customerBalance,
  isCashCustomer,
  onChoose,
  onCancel,
}: OverpaymentModalProps) {
  const excess = Math.max(0, Number((paidAmount - invoiceTotal).toFixed(2)));

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-4">
      <div className="erp-surface w-full max-w-lg rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="flex-1 text-center text-sm font-bold">معالجة المبلغ المدفوع الزائد</h3>
          <button onClick={onCancel} className="text-white hover:text-cyan-200" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-center">
          <div className="grid grid-cols-3 gap-2 rounded border p-3 text-xs" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
            <div>
              <div className="opacity-70">صافي الفاتورة</div>
              <div className="font-mono text-sm font-bold tabular-nums">{formatMoney(invoiceTotal)}</div>
            </div>
            <div>
              <div className="opacity-70">المبلغ المدفوع</div>
              <div className="font-mono text-sm font-bold tabular-nums">{formatMoney(paidAmount)}</div>
            </div>
            <div>
              <div className="font-bold text-emerald-700">الباقي الزائد</div>
              <div className="font-mono text-base font-extrabold text-emerald-700 tabular-nums">{formatMoney(excess)}</div>
            </div>
          </div>

          <div className="text-xs opacity-80">
            العميل: <strong>{customerName}</strong> · الرصيد السابق:{' '}
            <strong className={`font-mono ${customerBalance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {formatMoney(customerBalance)}
            </strong>
          </div>

          <div className="space-y-2">
            <button onClick={() => onChoose('cashChange')} className="erp-btn erp-btn-primary h-11 w-full text-sm">
              <Banknote className="h-4 w-4" />
              <span>1. تسليم الباقي للعميل نقداً ({formatMoney(excess)} ج.م)</span>
            </button>
            <button
              disabled={isCashCustomer}
              onClick={() => onChoose('deductPrevious')}
              className="erp-btn h-11 w-full text-sm"
            >
              <ArrowDownCircle className="h-4 w-4 text-amber-600" />
              <span>2. تنزيل الباقي من حساب العميل السابق</span>
            </button>
            <button
              disabled={isCashCustomer}
              onClick={() => onChoose('addCredit')}
              className="erp-btn h-11 w-full text-sm"
            >
              <Wallet className="h-4 w-4 text-emerald-600" />
              <span>3. إضافة الباقي كرصيد للعميل (دائن)</span>
            </button>
          </div>
          {isCashCustomer && (
            <div className="text-[11px] text-amber-700">
              ملاحظة: خيارات الترحيل لحساب العميل تتفعل عند اختيار عميل مسجل غير "عميل نقدي".
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== PRINT PREVIEW MODAL ==================== */
interface PrintPreviewModalProps {
  settings: StoreSettings;
  invoice?: Invoice;
  format?: InvoiceTemplateId;
  installmentReceipt?: { schedule: InstallmentSchedule; paidNow: number };
  onClose: () => void;
}

export function PrintPreviewModal({
  settings,
  invoice,
  format,
  installmentReceipt,
  onClose,
}: PrintPreviewModalProps) {
  const tpl = settings.invoiceTemplate;
  const activeFormat = format ?? tpl.defaultTemplate;
  const isThermal = activeFormat === '80mm';
  const isA5 = activeFormat === 'A5' || activeFormat === 'A5-classic';
  const isModern = activeFormat === 'modern';

  const docTitle = invoice
    ? invoice.invoiceType === 'Sales'
      ? 'فاتورة مبيعات'
      : invoice.invoiceType === 'SalesReturn'
        ? 'إشعار مرتجع مبيعات'
        : invoice.invoiceType === 'Purchase'
          ? 'فاتورة مشتريات'
          : 'إشعار مرتجع مشتريات'
    : 'إيصال سداد قسط';

  const phones = [settings.phone, settings.phoneSecondary].filter(Boolean).join(' / ');

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/65 p-4">
      <div className="erp-surface flex max-h-[92vh] w-full max-w-4xl flex-col rounded border shadow-2xl">
        <div className="no-print erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="text-sm font-bold">معاينة قبل الطباعة — {docTitle} ({activeFormat})</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="erp-btn">
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button onClick={onClose} className="erp-btn">
              <X className="h-3.5 w-3.5" />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-200/60 p-6 dark:bg-slate-900">
          <div
            className={`relative mx-auto overflow-hidden border border-slate-300 bg-white text-slate-900 shadow-sm ${
              isThermal ? 'max-w-[300px]' : isA5 ? 'max-w-[560px]' : 'max-w-[780px]'
            } ${isModern ? 'rounded-xl border-0 shadow-lg' : ''}`}
            style={{
              padding: `${Math.max(6, (tpl.paperMarginMm || 10) * 1.8)}px`,
              fontSize: `${((tpl.fontScalePercent || 100) / 100) * (isThermal ? 11 : 12.5)}px`,
            }}
          >
            {tpl.showWatermark && tpl.watermarkText.trim() && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06]">
                <div className="-rotate-25 text-5xl font-extrabold tracking-widest text-slate-900">{tpl.watermarkText}</div>
              </div>
            )}

            <div
              className="relative rounded px-4 py-3 text-center"
              style={{
                backgroundColor: tpl.headerBgColor,
                color: tpl.headerTextColor,
              }}
            >
              {tpl.showLogo && settings.logoDataUrl && (
                <img
                  src={settings.logoDataUrl}
                  alt="شعار المحل"
                  className="mx-auto mb-2 h-14 w-14 rounded bg-white object-contain p-1"
                />
              )}
              <div className={`font-bold ${isThermal ? 'text-base' : 'text-xl'}`}>{settings.storeName}</div>
              {tpl.showBranch && settings.branchName && (
                <div className="mt-0.5 text-[0.9em] opacity-95">فرع: {settings.branchName}</div>
              )}
              {(tpl.showStoreAddress && settings.address) || (tpl.showStorePhone && phones) ? (
                <div className="mt-1 opacity-90">
                  {tpl.showStoreAddress && settings.address ? settings.address : ''}
                  {tpl.showStoreAddress && settings.address && tpl.showStorePhone && phones ? ' · ' : ''}
                  {tpl.showStorePhone && phones ? `هاتف: ${phones}` : ''}
                </div>
              ) : null}
              {(tpl.showTaxNumber && settings.taxNumber) || (tpl.showCommercialReg && settings.commercialReg) ? (
                <div className="mt-1 text-[0.85em] opacity-85">
                  {tpl.showTaxNumber && settings.taxNumber ? `الرقم الضريبي: ${settings.taxNumber}` : ''}
                  {tpl.showTaxNumber && settings.taxNumber && tpl.showCommercialReg && settings.commercialReg ? ' | ' : ''}
                  {tpl.showCommercialReg && settings.commercialReg ? `السجل التجاري: ${settings.commercialReg}` : ''}
                </div>
              ) : null}
              <div className="mt-2 text-sm font-bold">— {docTitle} —</div>
            </div>

            {invoice && (
              <>
                <div className="relative my-3 grid grid-cols-2 gap-1.5 text-center text-slate-800">
                  <div>رقم الفاتورة: <strong className="font-mono tabular-nums">{invoice.invoiceNumber}</strong></div>
                  <div>التاريخ: <strong className="font-mono tabular-nums">{invoice.invoiceDate}</strong></div>
                  <div>العميل/المورد: <strong>{invoice.partnerName}</strong></div>
                  <div>الدفع: <strong>{invoice.paymentMethod}</strong></div>
                  {tpl.showCashier && settings.activeUser && <div>الكاشير: <strong>{settings.activeUser}</strong></div>}
                  {tpl.showSalesperson && invoice.salesperson && <div>المندوب: <strong>{invoice.salesperson}</strong></div>}
                </div>

                <table className="relative w-full border-collapse text-center">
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
                    {invoice.lines.map((l, idx) => {
                      const net = Math.max(0, l.qty * l.unitPrice - l.discountValue + l.additionValue);
                      return (
                        <tr
                          key={l.lineNumber}
                          style={{ backgroundColor: idx % 2 === 1 ? tpl.tableStripeColor : '#FFFFFF' }}
                        >
                          <td className="border border-slate-300 p-1.5">{l.itemName}</td>
                          <td className="border border-slate-300 p-1.5">{l.unitName}</td>
                          <td className="border border-slate-300 p-1.5 font-mono tabular-nums">{l.qty}</td>
                          <td className="border border-slate-300 p-1.5 font-mono tabular-nums">{formatMoney(l.unitPrice)}</td>
                          <td className="border border-slate-300 p-1.5 font-mono font-bold tabular-nums">{formatMoney(net)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 pt-3">
                  {tpl.showQrCode ? (
                    <div className="flex flex-col items-center">
                      <svg viewBox="0 0 60 60" className="h-14 w-14 border border-slate-300 bg-white p-0.5" aria-label="QR Code">
                        <rect x="2" y="2" width="18" height="18" fill="#0F172A" />
                        <rect x="5" y="5" width="12" height="12" fill="#FFFFFF" />
                        <rect x="8" y="8" width="6" height="6" fill="#0F172A" />
                        <rect x="40" y="2" width="18" height="18" fill="#0F172A" />
                        <rect x="43" y="5" width="12" height="12" fill="#FFFFFF" />
                        <rect x="46" y="8" width="6" height="6" fill="#0F172A" />
                        <rect x="2" y="40" width="18" height="18" fill="#0F172A" />
                        <rect x="5" y="43" width="12" height="12" fill="#FFFFFF" />
                        <rect x="8" y="46" width="6" height="6" fill="#0F172A" />
                        <rect x="24" y="24" width="12" height="12" fill="#0F172A" />
                        <rect x="40" y="42" width="12" height="8" fill="#0F172A" />
                      </svg>
                      <span className="mt-0.5 text-[0.72em] text-slate-500">فاتورة إلكترونية</span>
                    </div>
                  ) : <div />}

                  <div className="flex flex-col items-center gap-1 text-center">
                    <div>المجموع: <strong className="font-mono tabular-nums">{formatMoney(invoice.subtotal)}</strong></div>
                    {invoice.itemsDiscountTotal + invoice.extraDiscountsTotal > 0 && (
                      <div className="text-red-700">
                        إجمالي الحسميات:{' '}
                        <strong className="font-mono tabular-nums">
                          {formatMoney(invoice.itemsDiscountTotal + invoice.extraDiscountsTotal)}
                        </strong>
                      </div>
                    )}
                    {tpl.showVat && settings.vatPercent > 0 && (
                      <div className="text-slate-700">ضريبة القيمة المضافة: {settings.vatPercent}%</div>
                    )}
                    <div className="mt-1 text-base font-bold" style={{ color: tpl.accentColor || tpl.headerBgColor }}>
                      الإجمالي النهائي: <span className="font-mono tabular-nums">{formatMoney(invoice.grandTotal)}</span> {invoice.currency}
                    </div>
                    <div className="text-xs text-slate-700">
                      المدفوع: <strong className="font-mono tabular-nums">{formatMoney(invoice.paidAmount)}</strong> · المتبقي:{' '}
                      <strong className="font-mono text-red-700 tabular-nums">{formatMoney(invoice.remainingAmount)}</strong>
                    </div>
                  </div>
                </div>
              </>
            )}

            {installmentReceipt && (
              <div className="relative my-4 space-y-2 text-[13px]">
                <div className="flex justify-between border-b border-dashed border-slate-300 pb-1.5">
                  <span>رقم العقد</span>
                  <strong className="font-mono">{installmentReceipt.schedule.contractNumber}</strong>
                </div>
                <div className="flex justify-between border-b border-dashed border-slate-300 pb-1.5">
                  <span>اسم العميل</span>
                  <strong>{installmentReceipt.schedule.customerName}</strong>
                </div>
                <div className="flex justify-between border-b border-dashed border-slate-300 pb-1.5">
                  <span>القسط / الاستحقاق</span>
                  <strong className="font-mono tabular-nums">
                    #{installmentReceipt.schedule.installmentNumber} · {installmentReceipt.schedule.dueDate}
                  </strong>
                </div>
                <div className="flex justify-between bg-[#E0F2FE] px-3 py-2 font-bold text-[#135068]">
                  <span>المبلغ المسدد الآن</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(installmentReceipt.paidNow)} {settings.currencyName}
                  </span>
                </div>
                <div className="pt-6 text-center text-xs text-slate-600">توقيع أمين الصندوق: ...............................</div>
              </div>
            )}

            {tpl.showFooterNote && settings.footerNote && (
              <div className="relative mt-5 border-t border-slate-300 pt-2.5 text-center text-[0.85em] text-slate-500">
                <div>{settings.footerNote}</div>
                <div className="mt-0.5">التاجر برو · تصميم وتنفيذ: م/ وائل الجمال · الدعم الفني: 01222355769</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== INSTALLMENT SETUP MODAL ==================== */
interface InstallmentSetupModalProps {
  invoiceTotal: number;
  initialPaid: number;
  customerName: string;
  onConfirm: (data: {
    downPayment: number;
    interestPercent: number;
    interestAmount: number;
    financedPrincipal: number;
    totalPayable: number;
    monthsCount: number;
    monthlyAmount: number;
    startDate: string;
    guarantorName: string;
    guarantorNationalId: string;
    guarantorPhone: string;
  }) => void;
  onCancel: () => void;
}

export function InstallmentSetupModal({
  invoiceTotal,
  initialPaid,
  customerName,
  onConfirm,
  onCancel,
}: InstallmentSetupModalProps) {
  const [downPayment, setDownPayment] = useState(initialPaid > 0 ? initialPaid : Math.round(invoiceTotal * 0.25));
  const [interestPercent, setInterestPercent] = useState(10);
  const [monthsCount, setMonthsCount] = useState(12);
  const [startDate, setStartDate] = useState(addMonthsIso(todayIso(), 1));
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorNationalId, setGuarantorNationalId] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');

  const calc = useMemo(() => {
    const safeMonths = Math.max(1, monthsCount);
    const financedPrincipal = Math.max(0, invoiceTotal - downPayment);
    const interestAmount = Number((financedPrincipal * (interestPercent / 100)).toFixed(2));
    const totalPayable = Number((financedPrincipal + interestAmount).toFixed(2));
    const monthlyAmount = Number((totalPayable / safeMonths).toFixed(2));
    return { financedPrincipal, interestAmount, totalPayable, monthlyAmount, safeMonths };
  }, [invoiceTotal, downPayment, interestPercent, monthsCount]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
      <div className="erp-surface w-full max-w-lg rounded border shadow-xl">
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="flex-1 text-center text-sm font-bold">حاسبة وجدولة عقد التقسيط — {customerName}</h3>
          <button onClick={onCancel} className="text-white hover:text-cyan-200" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 p-4 text-xs">
          <div className="grid grid-cols-[150px_1fr] items-center gap-2">
            <label className="text-center font-bold">إجمالي الفاتورة:</label>
            <input className="erp-input font-mono font-bold tabular-nums" readOnly value={formatMoney(invoiceTotal)} />
            <label className="text-center">المقدم المدفوع:</label>
            <input type="number" className="erp-input font-mono tabular-nums" value={downPayment} onChange={(e) => setDownPayment(Number(e.target.value) || 0)} />
            <label className="text-center">نسبة الفائدة %:</label>
            <input type="number" className="erp-input font-mono tabular-nums" value={interestPercent} onChange={(e) => setInterestPercent(Number(e.target.value) || 0)} />
            <label className="text-center">عدد الأقساط (شهور):</label>
            <input type="number" min={1} max={60} className="erp-input font-mono tabular-nums" value={monthsCount} onChange={(e) => setMonthsCount(Math.max(1, Number(e.target.value) || 1))} />
            <label className="text-center">تاريخ أول قسط:</label>
            <input type="date" className="erp-input font-mono" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <label className="text-center font-bold text-[var(--erp-accent)]">قيمة القسط الشهري:</label>
            <input className="erp-input font-mono text-sm font-bold tabular-nums" readOnly value={`${formatMoney(calc.monthlyAmount)} ج.م`} />
            <label className="text-center font-bold">الإجمالي شامل الفائدة:</label>
            <input className="erp-input font-mono font-bold tabular-nums" readOnly value={`${formatMoney(calc.totalPayable)} ج.م`} />
            <label className="text-center">اسم الضامن:</label>
            <input className="erp-input" value={guarantorName} onChange={(e) => setGuarantorName(e.target.value)} />
            <label className="text-center">الرقم القومي للضامن:</label>
            <input className="erp-input font-mono" value={guarantorNationalId} onChange={(e) => setGuarantorNationalId(e.target.value)} />
            <label className="text-center">هاتف الضامن:</label>
            <input className="erp-input font-mono" value={guarantorPhone} onChange={(e) => setGuarantorPhone(e.target.value)} />
          </div>

          <div className="flex items-center justify-center gap-2 border-t pt-3" style={{ borderColor: 'var(--erp-border)' }}>
            <button onClick={onCancel} className="erp-btn">إلغاء</button>
            <button
              onClick={() =>
                onConfirm({
                  downPayment,
                  interestPercent,
                  interestAmount: calc.interestAmount,
                  financedPrincipal: calc.financedPrincipal,
                  totalPayable: calc.totalPayable,
                  monthsCount: calc.safeMonths,
                  monthlyAmount: calc.monthlyAmount,
                  startDate,
                  guarantorName,
                  guarantorNationalId,
                  guarantorPhone,
                })
              }
              className="erp-btn erp-btn-primary"
            >
              اعتماد وإنشاء جدول الأقساط
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== ACTIVATION MODAL ==================== */
interface ActivationModalProps {
  machineCode: string;
  license: {
    firstRunIso: string;
    licenseKey: string;
    licenseType: 'Trial' | 'Yearly' | 'Lifetime';
    expiryIso: string;
  };
  onActivate: (key: string, isLifetime: boolean, expiryDate: string | null) => void;
  onClose: () => void;
  onOpenKeygen?: () => void;
}

export function ActivationModal({ machineCode, license, onActivate, onClose, onOpenKeygen }: ActivationModalProps) {
  const [keyInput, setKeyInput] = useState(license.licenseKey);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const status = evaluateLicenseSync(license);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(machineCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleActivate = async () => {
    const res = await validateActivationKey(machineCode, keyInput);
    setFeedback({ ok: res.valid, text: res.message });
    if (res.valid) {
      onActivate(keyInput.trim().toUpperCase(), res.isLifetime, res.expiryDate);
    }
  };

  const waUrl = `https://wa.me/201222355769?text=${encodeURIComponent(
    `السلام عليكم م/ وائل، أرجو تفعيل برنامج التاجر برو.\nكود الجهاز: ${machineCode}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="erp-surface w-full max-w-xl rounded border shadow-xl">
        <div className="erp-section-header flex items-center justify-between px-4 py-3">
          <div className="flex-1 text-center">
            <h3 className="text-base font-bold">التاجر برو — نظام التفعيل والترخيص</h3>
            <p className="text-xs opacity-90">{status.message}</p>
          </div>
          <button onClick={onClose} className="text-white hover:text-cyan-200" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
            <label className="mb-1.5 block text-center text-xs font-bold">كود الجهاز الخاص بك (Machine Code):</label>
            <div className="flex items-center gap-2">
              <input readOnly dir="ltr" value={machineCode} className="erp-input h-9 flex-1 font-mono text-sm font-bold tracking-wider" />
              <button onClick={handleCopy} className="erp-btn h-9">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="erp-btn h-9 border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100">
                <MessageCircle className="h-3.5 w-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          </div>

          <div className="rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
            <label className="mb-1.5 block text-center text-xs font-bold">أدخل كود التفعيل (Activation Key):</label>
            <input
              dir="ltr"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="erp-input h-10 w-full font-mono text-base font-bold tracking-wider"
            />
            <button onClick={handleActivate} className="erp-btn erp-btn-primary mt-2.5 h-9 w-full text-sm">
              <ShieldCheck className="h-4 w-4" />
              <span>تفعيل البرنامج الآن</span>
            </button>
            {feedback && (
              <div
                className={`mt-2 flex items-center justify-center gap-2 rounded border px-3 py-2 text-xs font-semibold ${
                  feedback.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800'
                }`}
              >
                {feedback.ok ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                <span>{feedback.text}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-slate-900">
            <div>
              <div className="font-bold text-[#1A6B8A]">تصميم وتنفيذ: م/ وائل الجمال</div>
              <div>الدعم الفني: 01222355769</div>
            </div>
            {onOpenKeygen && (
              <button onClick={onOpenKeygen} className="erp-btn">فتح Keygen وملفات المشروع</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
