import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  X,
  Search,
  Trash2,
  Plus,
  PauseCircle,
  RotateCcw,
  History,
  MessageSquareHeart,
  Printer,
  CheckCircle2,
  Tag,
} from 'lucide-react';
import {
  ActivityLogEntry,
  DeletedInvoiceLog,
  Invoice,
  Item,
  Partner,
  WelcomeMessageSettings,
} from '../types/erp';
import { formatMoney, generateNonDuplicateBarcode } from '../data/erpStore';

/* ==================== 1. CAMERA BARCODE SCANNER MODAL ==================== */
interface CameraBarcodeModalProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

export function CameraBarcodeModal({ onScan, onClose }: CameraBarcodeModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState('');
  const [status, setStatus] = useState<string>('جاري تشغيل الكاميرا...');
  const [streamError, setStreamError] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let active = true;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStreamError(true);
        setStatus('المتصفح لا يدعم تشغيل الكاميرا هنا — يمكنك إدخال الباركود يدوياً أدناه');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('وجّه الكاميرا نحو الباركود لإضافته تلقائياً');

        const BD = (window as unknown as { BarcodeDetector?: new (opts?: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        if (BD) {
          const detector = new BD({ formats: ['ean_13', 'ean_8', 'code_128', 'qr_code'] });
          const tick = async () => {
            if (!active || !videoRef.current) return;
            try {
              const found = await detector.detect(videoRef.current);
              if (found.length > 0 && found[0].rawValue) {
                onScan(found[0].rawValue);
                return;
              }
            } catch {
              // keep scanning
            }
            raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        } else {
          setStatus('الكاميرا تعمل — متصفحك يحتاج لإدخال الرقم أو استخدام قارئ USB لإضافة الصنف');
        }
      } catch {
        setStreamError(true);
        setStatus('تعذر الوصول إلى الكاميرا (تحقق من الأذونات) — يمكنك إدخال الباركود يدوياً أدناه');
      }
    }

    start();
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4">
      <div className="erp-surface w-full max-w-md overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 font-bold">
            <Camera className="h-4 w-4" />
            <span>مسح الباركود بالكاميرا / الهاتف</span>
          </div>
          <button onClick={onClose} className="text-white hover:text-cyan-200"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-3 p-4 text-center">
          <div className="relative flex h-52 items-center justify-center overflow-hidden rounded border bg-slate-900">
            {!streamError ? (
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
            ) : (
              <Camera className="h-14 w-14 text-slate-500" />
            )}
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
          </div>
          <div className="text-xs opacity-80">{status}</div>
          <div className="flex gap-2">
            <input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manual.trim()) {
                  onScan(manual.trim());
                }
              }}
              placeholder="أو اكتب / الصق الباركود هنا..."
              className="erp-input flex-1 font-mono"
            />
            <button
              onClick={() => manual.trim() && onScan(manual.trim())}
              className="erp-btn erp-btn-primary"
            >
              إضافة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. SAFE DELETE INVOICE MODAL ==================== */
interface SafeDeleteInvoiceModalProps {
  invoiceNumber: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function SafeDeleteInvoiceModal({ invoiceNumber, onConfirm, onCancel }: SafeDeleteInvoiceModalProps) {
  const [reason, setReason] = useState('');

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4">
      <div className="erp-surface w-full max-w-md rounded-md border-2 border-red-600 shadow-2xl">
        <div className="flex items-center justify-between bg-red-600 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Trash2 className="h-4 w-4" />
            <span>حذف آمن للفاتورة ({invoiceNumber})</span>
          </div>
          <button onClick={onCancel}><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-4 text-center text-xs">
          <p className="font-semibold text-red-700 dark:text-red-400">
            سيتم عكس أثر الفاتورة على المخزون والخزينة وحساب العميل وتسجيل العملية في سجل المحذوفات وسجل النشاط.
          </p>
          <div>
            <label className="mb-1 block font-bold">سبب الحذف (إلزامي للتوثيق):</label>
            <input
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: إدخال مكرر / طلب العميل إلغاء الفاتورة..."
              className="erp-input w-full"
            />
          </div>
          <div className="flex justify-center gap-2 pt-2">
            <button onClick={onCancel} className="erp-btn">تراجع</button>
            <button
              onClick={() => onConfirm(reason.trim() || 'حذف إداري')}
              className="erp-btn border-red-700 bg-red-600 text-white hover:bg-red-700 hover:text-white"
            >
              تأكيد الحذف الآمن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 3. CUSTOMER ADVANCED SEARCH MODAL (F4) ==================== */
interface CustomerSearchModalProps {
  partners: Partner[];
  onSelect: (partnerId: number) => void;
  onClose: () => void;
}

export function CustomerSearchModal({ partners, onSelect, onClose }: CustomerSearchModalProps) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return partners.filter(
      (p) => !s || p.name.toLowerCase().includes(s) || p.code.toLowerCase().includes(s) || p.phone.includes(s)
    );
  }, [partners, q]);

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <h3 className="flex-1 text-center text-sm font-bold">بحث متقدم في العملاء والموردين (F4)</h3>
          <button onClick={onClose} className="text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="border-b p-3" style={{ borderColor: 'var(--erp-border)' }}>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute right-3 h-4 w-4 opacity-60" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو الكود أو رقم الهاتف..." className="erp-input w-full pr-9" />
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3">
          <table className="erp-grid">
            <thead>
              <tr><th>الكود</th><th>الاسم</th><th>الهاتف</th><th>الرصيد</th><th>اختيار</th></tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="font-mono text-xs">{p.code}</td>
                  <td className="font-bold">{p.name}</td>
                  <td className="font-mono text-xs">{p.phone || '—'}</td>
                  <td className={`font-mono font-bold ${p.currentBalance > 0 ? 'text-red-600' : p.currentBalance < 0 ? 'text-emerald-700' : ''}`}>
                    {formatMoney(p.currentBalance)}
                  </td>
                  <td>
                    <button onClick={() => { onSelect(p.id); onClose(); }} className="erp-btn erp-btn-primary min-h-[26px] px-3 text-xs">
                      اختيار
                    </button>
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

/* ==================== 4. PRICE CHECK MODAL (F1) ==================== */
interface PriceCheckModalProps {
  items: Item[];
  onAddToInvoice: (item: Item) => void;
  onClose: () => void;
}

export function PriceCheckModal({ items, onAddToInvoice, onClose }: PriceCheckModalProps) {
  const [q, setQ] = useState('');
  const match = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return null;
    return (
      items.find((i) => i.barcode === s || i.code.toLowerCase() === s) ||
      items.find((i) => i.name.toLowerCase().includes(s)) ||
      null
    );
  }, [items, q]);

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface w-full max-w-md overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-bold"><Tag className="h-4 w-4" /><span>استعلام سعر سريع (F1)</span></div>
          <button onClick={onClose} className="text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-4 p-4 text-center">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="امسح الباركود أو اكتب اسم الصنف..." className="erp-input h-10 w-full text-sm font-bold" />
          {match ? (
            <div className="space-y-2 rounded border p-4" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
              <div className="text-base font-extrabold">{match.name}</div>
              <div className="font-mono text-xs opacity-70">{match.barcode} · {match.category}</div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="rounded bg-sky-100 p-2 text-sky-900">
                  <div className="text-[10.5px]">قطعة</div>
                  <div className="font-mono text-base font-extrabold">{formatMoney(match.retailPrice)}</div>
                </div>
                <div className="rounded bg-emerald-100 p-2 text-emerald-900">
                  <div className="text-[10.5px]">دستة</div>
                  <div className="font-mono text-base font-extrabold">{formatMoney(match.dozenPrice)}</div>
                </div>
                <div className="rounded bg-amber-100 p-2 text-amber-900">
                  <div className="text-[10.5px]">الرصيد</div>
                  <div className="font-mono text-base font-extrabold">{match.stockQty}</div>
                </div>
              </div>
              <button onClick={() => { onAddToInvoice(match); onClose(); }} className="erp-btn erp-btn-primary mt-2 w-full">
                إضافة للفاتورة
              </button>
            </div>
          ) : q.trim() ? (
            <div className="py-4 text-xs text-red-600">لم يتم العثور على صنف مطابق</div>
          ) : (
            <div className="py-4 text-xs opacity-70">ابدأ بمسح الباركود أو كتابة جزء من الاسم</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 5. QUICK ADD NEW ITEM MODAL (F8) ==================== */
interface QuickAddItemModalProps {
  existingItems: Item[];
  onSave: (item: Item) => void;
  onClose: () => void;
}

export function QuickAddItemModal({ existingItems, onSave, onClose }: QuickAddItemModalProps) {
  const categories = useMemo(() => {
    const set = new Set(existingItems.map((i) => i.category).filter(Boolean));
    return Array.from(set);
  }, [existingItems]);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0] || 'الأدوات المدرسية');
  const [barcode, setBarcode] = useState(() => generateNonDuplicateBarcode(existingItems));
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [retailPrice, setRetailPrice] = useState(0);
  const [dozenPrice, setDozenPrice] = useState(0);
  const [stockQty, setStockQty] = useState(10);
  const [isQuickItem, setIsQuickItem] = useState(false);

  const handleSubmit = () => {
    if (!name.trim()) return;
    const item: Item = {
      id: 0,
      code: String(existingItems.length + 1001),
      barcode: barcode.trim() || generateNonDuplicateBarcode(existingItems),
      name: name.trim(),
      category: category.trim() || 'عام',
      baseUnit: 'قطعة',
      subUnit: 'دستة',
      subUnitFactor: 12,
      purchasePrice,
      retailPrice,
      dozenPrice: dozenPrice || retailPrice * 12,
      halfWholesalePrice: retailPrice,
      wholesalePrice: retailPrice,
      stockQty,
      minStockAlert: 5,
      expiryDate: '',
      isQuickItem,
      isActive: true,
    };
    onSave(item);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface w-full max-w-md rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-bold"><Plus className="h-4 w-4" /><span>إضافة صنف جديد سريع (F8)</span></div>
          <button onClick={onClose} className="text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 p-4 text-xs">
          <div className="col-span-2">
            <label className="mb-1 block text-center font-bold">اسم الصنف</label>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="erp-input w-full" />
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">الباركود (تلقائي)</label>
            <input value={barcode} onChange={(e) => setBarcode(e.target.value)} className="erp-input w-full font-mono" />
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">المجموعة</label>
            <input list="quick-cats" value={category} onChange={(e) => setCategory(e.target.value)} className="erp-input w-full" />
            <datalist id="quick-cats">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">سعر الشراء</label>
            <input type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono" />
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">سعر القطعة</label>
            <input type="number" value={retailPrice} onChange={(e) => setRetailPrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono" />
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">سعر الدستة</label>
            <input type="number" value={dozenPrice} onChange={(e) => setDozenPrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono" />
          </div>
          <div>
            <label className="mb-1 block text-center font-bold">الكمية الافتتاحية</label>
            <input type="number" value={stockQty} onChange={(e) => setStockQty(Number(e.target.value) || 0)} className="erp-input w-full font-mono" />
          </div>
          <label className="col-span-2 flex cursor-pointer items-center justify-center gap-2 font-bold">
            <input type="checkbox" checked={isQuickItem} onChange={(e) => setIsQuickItem(e.target.checked)} className="h-4 w-4 accent-[var(--erp-accent)]" />
            <span>إظهار في لوحة الأصناف السريعة</span>
          </label>
          <div className="col-span-2 flex justify-center gap-2 pt-2">
            <button onClick={onClose} className="erp-btn">إلغاء</button>
            <button onClick={handleSubmit} className="erp-btn erp-btn-primary">حفظ الصنف</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. HELD INVOICES & AUTO-SAVE DRAFTS MODAL ==================== */
interface HeldInvoicesModalProps {
  heldInvoices: Invoice[];
  autoDraft: Invoice | null;
  onResume: (inv: Invoice, isAutoDraft?: boolean) => void;
  onDiscardAutoDraft: () => void;
  onClose: () => void;
}

export function HeldInvoicesModal({
  heldInvoices,
  autoDraft,
  onResume,
  onDiscardAutoDraft,
  onClose,
}: HeldInvoicesModalProps) {
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-bold"><PauseCircle className="h-4 w-4" /><span>الفواتير المعلقة ومسودات الطوارئ</span></div>
          <button onClick={onClose} className="text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 space-y-3 overflow-auto p-4">
          {autoDraft && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border-2 border-amber-500 bg-amber-50 p-3 text-xs text-amber-950">
              <div>
                <div className="font-bold">مسودة حفظ تلقائي (حماية ضد انقطاع الكهرباء)</div>
                <div>{autoDraft.partnerName} · {autoDraft.lines.length} أصناف · {formatMoney(autoDraft.grandTotal)}</div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => { onResume(autoDraft, true); onClose(); }} className="erp-btn erp-btn-primary">
                  <RotateCcw className="h-3.5 w-3.5" /><span>استكمال</span>
                </button>
                <button onClick={onDiscardAutoDraft} className="erp-btn text-red-700">تجاهل</button>
              </div>
            </div>
          )}

          {heldInvoices.length === 0 ? (
            <div className="py-6 text-center text-xs opacity-70">لا توجد فواتير معلقة حالياً</div>
          ) : (
            <table className="erp-grid">
              <thead><tr><th>رقم الفاتورة</th><th>العميل</th><th>الأصناف</th><th>الإجمالي</th><th>استكمال</th></tr></thead>
              <tbody>
                {heldInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="font-mono font-bold">{inv.invoiceNumber}</td>
                    <td>{inv.partnerName}</td>
                    <td className="font-mono">{inv.lines.length}</td>
                    <td className="font-mono font-bold">{formatMoney(inv.grandTotal)}</td>
                    <td>
                      <button onClick={() => { onResume(inv, false); onClose(); }} className="erp-btn erp-btn-primary min-h-[26px] px-3 text-xs">
                        فتح
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 7. SALES LOG / DELETED / ACTIVITY MODAL ==================== */
interface SalesLogModalProps {
  invoices: Invoice[];
  deletedLog: DeletedInvoiceLog[];
  activityLog: ActivityLogEntry[];
  onLoadInvoice: (inv: Invoice) => void;
  onPrintInvoice: (inv: Invoice) => void;
  onClose: () => void;
}

export function SalesLogModal({
  invoices,
  deletedLog,
  activityLog,
  onLoadInvoice,
  onPrintInvoice,
  onClose,
}: SalesLogModalProps) {
  const [tab, setTab] = useState<'posted' | 'deleted' | 'activity'>('posted');
  const [q, setQ] = useState('');

  const posted = useMemo(
    () =>
      invoices
        .filter((i) => i.status === 'Posted')
        .filter((i) => !q.trim() || i.invoiceNumber.toLowerCase().includes(q.toLowerCase()) || i.partnerName.toLowerCase().includes(q.toLowerCase()))
        .slice()
        .reverse(),
    [invoices, q]
  );

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border-2 shadow-2xl" style={{ borderColor: 'var(--erp-accent)' }}>
        <div className="erp-section-header flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm font-bold"><History className="h-4 w-4" /><span>سجل الفواتير والمحذوفات والنشاط</span></div>
          <button onClick={onClose} className="text-white"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2.5" style={{ borderColor: 'var(--erp-border)' }}>
          <div className="flex gap-1.5">
            <button onClick={() => setTab('posted')} className={`erp-btn ${tab === 'posted' ? 'erp-btn-primary' : ''}`}>الفواتير ({posted.length})</button>
            <button onClick={() => setTab('deleted')} className={`erp-btn ${tab === 'deleted' ? 'erp-btn-primary' : ''}`}>سجل المحذوفات ({deletedLog.length})</button>
            <button onClick={() => setTab('activity')} className={`erp-btn ${tab === 'activity' ? 'erp-btn-primary' : ''}`}>سجل النشاط ({activityLog.length})</button>
          </div>
          {tab === 'posted' && (
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث برقم الفاتورة أو العميل..." className="erp-input w-56" />
          )}
        </div>

        <div className="flex-1 overflow-auto p-3">
          {tab === 'posted' && (
            <table className="erp-grid">
              <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الدفع</th><th>الإجمالي</th><th>إجراء</th></tr></thead>
              <tbody>
                {posted.map((inv) => (
                  <tr key={inv.id}>
                    <td className="font-mono font-bold">{inv.invoiceNumber}</td>
                    <td className="font-mono text-xs">{inv.invoiceDate}</td>
                    <td>{inv.partnerName}</td>
                    <td>{inv.paymentMethod}</td>
                    <td className="font-mono font-bold">{formatMoney(inv.grandTotal)}</td>
                    <td>
                      <div className="flex justify-center gap-1">
                        <button onClick={() => { onLoadInvoice(inv); onClose(); }} className="erp-btn erp-btn-primary min-h-[26px] px-2 text-xs">فتح</button>
                        <button onClick={() => onPrintInvoice(inv)} className="erp-btn min-h-[26px] px-2 text-xs"><Printer className="h-3 w-3" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'deleted' && (
            deletedLog.length === 0 ? (
              <div className="py-8 text-center text-xs opacity-70">لا توجد فواتير محذوفة</div>
            ) : (
              <table className="erp-grid">
                <thead><tr><th>رقم الفاتورة</th><th>العميل</th><th>الإجمالي</th><th>السبب</th><th>المستخدم</th><th>الوقت</th></tr></thead>
                <tbody>
                  {deletedLog.map((d) => (
                    <tr key={d.id} className="erp-row-late">
                      <td className="font-mono font-bold">{d.invoiceNumber}</td>
                      <td>{d.partnerName}</td>
                      <td className="font-mono font-bold">{formatMoney(d.grandTotal)}</td>
                      <td className="font-semibold">{d.reason}</td>
                      <td>{d.deletedBy}</td>
                      <td className="text-xs">{d.deletedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {tab === 'activity' && (
            <table className="erp-grid">
              <thead><tr><th>العملية</th><th>التفاصيل</th><th>المستخدم</th><th>الوقت</th></tr></thead>
              <tbody>
                {activityLog.map((a) => (
                  <tr key={a.id}>
                    <td className="font-bold">{a.action}</td>
                    <td className="text-xs">{a.details}</td>
                    <td>{a.user}</td>
                    <td className="text-xs">{a.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 8. FIRST INVOICE WELCOME MESSAGE MODAL ==================== */
interface WelcomeCustomerModalProps {
  customerName: string;
  config: WelcomeMessageSettings;
  onClose: () => void;
}

export function WelcomeCustomerModal({ customerName, config, onClose }: WelcomeCustomerModalProps) {
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 p-4">
      <div className="erp-surface w-full max-w-md overflow-hidden rounded-lg border-2 border-emerald-500 shadow-2xl">
        <div className="flex items-center justify-between bg-emerald-600 px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 font-bold"><MessageSquareHeart className="h-4 w-4" /><span>رسالة ترحيب للعميل الجديد</span></div>
          <button onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-5 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <div className="text-base font-bold">أهلاً بك يا {customerName}</div>
          <p className="text-sm opacity-90">{config.message}</p>
          {config.discountCode && (
            <div className="inline-block rounded border-2 border-dashed border-emerald-600 bg-emerald-50 px-5 py-2 font-mono text-lg font-extrabold text-emerald-800">
              {config.discountCode}
            </div>
          )}
          <div className="pt-2">
            <button onClick={onClose} className="erp-btn erp-btn-primary px-6">إغلاق</button>
          </div>
        </div>
      </div>
    </div>
  );
}
