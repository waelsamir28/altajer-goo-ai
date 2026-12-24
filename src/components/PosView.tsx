import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Trash2, Search, ArrowLeftRight, LayoutGrid } from 'lucide-react';
import { ErpDatabase, Invoice, InvoiceLine, Item } from '../types/erp';
import { formatMoney, getNextInvoiceNumber, todayIso } from '../data/erpStore';
import { OverpaymentModal, PrintPreviewModal, QuickItemsFloatingModal, UnitChoiceModal } from './Modals';

interface PosViewProps {
  db: ErpDatabase;
  onCheckout: (invoice: Invoice) => void;
  onSaveItem: (item: Item) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function PosView({ db, onCheckout, onSaveItem, notify }: PosViewProps) {
  const [scan, setScan] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [cart, setCart] = useState<InvoiceLine[]>([]);
  const [partnerId, setPartnerId] = useState<number>(1);
  const [cashGiven, setCashGiven] = useState<string>('');
  const [unitModalItem, setUnitModalItem] = useState<Item | null>(null);
  const [showFloatingItems, setShowFloatingItems] = useState(false);
  const [overpaymentPending, setOverpaymentPending] = useState<Invoice | null>(null);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  const customers = useMemo(() => db.partners.filter((p) => p.partnerType === 'Customer' || p.partnerType === 'Both'), [db.partners]);
  const activeCustomer = customers.find((c) => c.id === partnerId) ?? customers[0];
  const prevBalance = activeCustomer?.currentBalance ?? 0;

  const col = db.settings.posConfig.colors;
  const vis = db.settings.posConfig.visibility;

  const total = cart.reduce((s, c) => s + c.qty * c.unitPrice, 0);
  const paidNum = cashGiven.trim() === '' ? total : Math.max(0, Number(cashGiven) || 0);
  const excess = Math.max(0, Number((paidNum - total).toFixed(2)));

  const autocompleteMatches = useMemo(() => {
    const q = scan.trim().toLowerCase();
    if (!q) return [];
    const starts = db.items.filter((i) => i.isActive && i.name.toLowerCase().startsWith(q));
    const rest = db.items.filter(
      (i) => i.isActive && !i.name.toLowerCase().startsWith(q) && (i.name.toLowerCase().includes(q) || i.barcode.includes(q))
    );
    return [...starts, ...rest].slice(0, 10);
  }, [db.items, scan]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setShowFloatingItems(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const addItemWithUnit = (item: Item, unit: 'قطعة' | 'دستة') => {
    const factor = unit === 'دستة' ? Math.max(1, item.subUnitFactor || 12) : 1;
    const price = unit === 'دستة' ? item.dozenPrice : item.retailPrice;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id && c.unitName === unit);
      if (idx >= 0) return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      return [
        ...prev,
        {
          lineNumber: prev.length + 1,
          itemId: item.id,
          itemName: item.name,
          barcode: item.barcode,
          unitName: unit,
          unitFactor: factor,
          qty: 1,
          unitPrice: price,
          discountPercent: 0,
          discountValue: 0,
          additionValue: 0,
          availableStock: item.stockQty,
          costPriceAtSale: item.purchasePrice,
        },
      ];
    });
    setUnitModalItem(null);
    setScan('');
    setShowDropdown(false);
  };

  const toggleCartUnit = (idx: number) => {
    const line = cart[idx];
    const item = db.items.find((x) => x.id === line.itemId);
    if (!item) return;
    const nextUnit: 'قطعة' | 'دستة' = line.unitName === 'دستة' ? 'قطعة' : 'دستة';
    const nextFactor = nextUnit === 'دستة' ? Math.max(1, item.subUnitFactor || 12) : 1;
    const nextPrice = nextUnit === 'دستة' ? item.dozenPrice : item.retailPrice;
    setCart((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, unitName: nextUnit, unitFactor: nextFactor, unitPrice: nextPrice } : c))
    );
  };

  const handleComplete = () => {
    if (cart.length === 0) return;
    const inv: Invoice = {
      id: 0,
      invoiceNumber: getNextInvoiceNumber(db, 'Sales'),
      invoiceType: 'Sales',
      invoiceDate: todayIso(),
      partnerId: activeCustomer?.id ?? 1,
      partnerName: activeCustomer?.name ?? 'عميل نقدي',
      priceTier: 'قطاعي',
      currency: db.settings.currencyName,
      paymentMethod: 'نقدي',
      salesperson: db.settings.activeUser,
      cashAccountId: 1,
      warehouseId: 1,
      subtotal: total,
      itemsDiscountTotal: 0,
      itemsAdditionTotal: 0,
      extraDiscountsTotal: 0,
      extraAdditionsTotal: 0,
      grandTotal: total,
      paidAmount: paidNum,
      remainingAmount: Math.max(0, total - paidNum),
      overpaymentAmount: excess > 0 ? excess : undefined,
      status: 'Posted',
      notes: 'بيع مباشر - كاشير سريع',
      attachmentName: '',
      createdAt: `${todayIso()} ${new Date().toTimeString().slice(0, 8)}`,
      lines: cart,
      extras: [],
    };

    if (excess > 0) {
      setOverpaymentPending(inv);
      return;
    }

    onCheckout(inv);
    setReceiptInvoice(inv);
    setCart([]);
    setCashGiven('');
    notify(`تم إتمام البيع بنجاح (${inv.invoiceNumber})`, 'success');
  };

  const quickList = useMemo(() => db.items.filter((i) => i.isActive && i.isQuickItem), [db.items]);

  return (
    <div className="grid h-full grid-cols-1 gap-2.5 overflow-hidden p-2.5 lg:grid-cols-[1fr_410px]">
      <div className="flex flex-col gap-2 overflow-hidden">
        <div className="erp-section-header flex flex-wrap items-center gap-2 rounded px-3 py-2">
          <span className="shrink-0 text-sm font-bold">كاشير POS السريع</span>
          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-500" />
            <input
              value={scan}
              onFocus={() => scan.trim() && setShowDropdown(true)}
              onChange={(e) => {
                setScan(e.target.value);
                setShowDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && autocompleteMatches.length > 0) {
                  setUnitModalItem(autocompleteMatches[0]);
                  setShowDropdown(false);
                }
              }}
              placeholder="اكتب أول حرف من الصنف أو امسح الباركود..."
              className="erp-input h-9 w-full pr-8 text-sm text-slate-900"
            />
            {showDropdown && scan.trim().length > 0 && (
              <div className="erp-surface absolute right-0 top-full z-40 mt-1 max-h-64 w-full overflow-auto rounded border-2 shadow-xl" style={{ borderColor: 'var(--erp-accent)' }}>
                {autocompleteMatches.map((it) => (
                  <button
                    key={it.id}
                    onClick={() => {
                      setUnitModalItem(it);
                      setShowDropdown(false);
                    }}
                    className="flex w-full items-center justify-between border-b px-3 py-2 text-xs hover:bg-[var(--erp-row-active)]"
                    style={{ borderColor: 'var(--erp-border)' }}
                  >
                    <span className="font-bold">{it.name}</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      قطعة: {formatMoney(it.retailPrice)} · دستة: {formatMoney(it.dozenPrice)} · رصيد: {it.stockQty}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => setShowFloatingItems(true)} className="erp-btn h-9">
            <LayoutGrid className="h-4 w-4" />
            <span>الأصناف (F2)</span>
          </button>
        </div>

        {/* Quick Items Without Barcode */}
        <div className="erp-surface flex-1 overflow-auto rounded border p-3">
          <div className="mb-2 text-center text-xs font-bold opacity-80">أزرار البيع السريع (بدون باركود) — اضغط لاختيار قطعة / دستة</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {(quickList.length > 0 ? quickList : db.items.slice(0, 12)).map((it) => (
              <button
                key={it.id}
                onClick={() => setUnitModalItem(it)}
                className="flex flex-col items-center justify-center rounded border p-3 text-center transition-colors hover:border-[var(--erp-accent)] hover:bg-[var(--erp-accent-soft)]"
                style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}
              >
                <div className="line-clamp-2 text-xs font-bold">{it.name}</div>
                <div className="mt-1.5 font-mono text-xs font-bold text-[var(--erp-accent)] tabular-nums">
                  {formatMoney(it.retailPrice)} / {formatMoney(it.dozenPrice)}
                </div>
                <div className="text-[10.5px] opacity-70">المتاح: {it.stockQty}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cart & Checkout */}
      <div className="erp-surface flex flex-col overflow-hidden rounded border">
        <div className="border-b p-2" style={{ borderColor: 'var(--erp-border)' }}>
          <div className="flex items-center gap-2 text-xs">
            <label className="font-bold">العميل:</label>
            <select value={partnerId} onChange={(e) => setPartnerId(Number(e.target.value))} className="erp-input flex-1">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {vis.showPrevBalance && (
            <div
              className="mt-1.5 rounded px-2 py-1 text-center text-xs font-bold"
              style={{
                backgroundColor: prevBalance > 0 ? '#FEE2E2' : prevBalance < 0 ? '#DCFCE7' : col.prevBalance.bg,
                color: prevBalance > 0 ? '#991B1B' : prevBalance < 0 ? '#14532D' : col.prevBalance.text,
              }}
            >
              الرصيد السابق: <span className="font-mono tabular-nums">{formatMoney(prevBalance)}</span>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>الصنف</th>
                <th className="w-20">الوحدة</th>
                <th className="w-12">ك</th>
                <th className="w-20">الصافي</th>
                <th className="w-8">×</th>
              </tr>
            </thead>
            <tbody>
              {cart.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-xs opacity-60">السلة فارغة — اختر صنفاً للبدء</td>
                </tr>
              ) : (
                cart.map((c, idx) => (
                  <tr key={`${c.itemId}-${c.unitName}`}>
                    <td className="text-xs font-semibold">{c.itemName}</td>
                    <td>
                      <button
                        onClick={() => toggleCartUnit(idx)}
                        className="inline-flex items-center gap-0.5 rounded border border-sky-400 bg-sky-50 px-1.5 py-0.5 text-[10.5px] font-bold text-sky-900"
                      >
                        <ArrowLeftRight className="h-2.5 w-2.5" />
                        <span>{c.unitName}</span>
                      </button>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        value={c.qty}
                        onChange={(e) => setCart((p) => p.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))}
                        className="h-6 w-full border-0 bg-transparent font-mono tabular-nums outline-none"
                      />
                    </td>
                    <td className="font-mono text-xs font-bold tabular-nums">{formatMoney(c.qty * c.unitPrice)}</td>
                    <td>
                      <button onClick={() => setCart((p) => p.filter((_, i) => i !== idx))} className="text-red-600">×</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 border-t p-3" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
          <div style={{ backgroundColor: col.net.bg, color: col.net.text }} className="flex items-center justify-between rounded px-3 py-2">
            <span className="text-xs font-bold">المطلوب:</span>
            <span className="font-mono text-xl font-extrabold tabular-nums">{formatMoney(total)} ج.م</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div style={{ backgroundColor: col.paid.bg, color: col.paid.text }} className="rounded border p-1.5 text-center">
              <div className="text-[10.5px] font-bold">المدفوع</div>
              <input
                type="number"
                value={cashGiven}
                placeholder={String(total)}
                onChange={(e) => setCashGiven(e.target.value)}
                style={{ color: col.paid.text }}
                className="h-6 w-full bg-transparent text-center font-mono text-sm font-bold outline-none"
              />
            </div>
            <div style={{ backgroundColor: col.remaining.bg, color: col.remaining.text }} className="rounded border p-1.5 text-center">
              <div className="text-[10.5px] font-bold">{excess > 0 ? 'الباقي الزائد' : 'المتبقي'}</div>
              <div className="font-mono text-sm font-extrabold tabular-nums">
                {formatMoney(excess > 0 ? excess : Math.max(0, total - paidNum))}
              </div>
            </div>
          </div>
          <button onClick={handleComplete} disabled={cart.length === 0} className="erp-btn erp-btn-primary h-10 w-full text-sm">
            <Printer className="h-4 w-4" />
            <span>إتمام البيع وطباعة بون</span>
          </button>
          <button onClick={() => setCart([])} className="erp-btn w-full">
            <Trash2 className="h-3.5 w-3.5" />
            <span>إفراغ السلة</span>
          </button>
        </div>
      </div>

      {unitModalItem && (
        <UnitChoiceModal item={unitModalItem} onSelect={(u) => addItemWithUnit(unitModalItem, u)} onCancel={() => setUnitModalItem(null)} />
      )}

      {showFloatingItems && (
        <QuickItemsFloatingModal
          items={db.items}
          onAddItem={(it) => setUnitModalItem(it)}
          onUpdateItem={(it) => onSaveItem(it)}
          onClose={() => setShowFloatingItems(false)}
        />
      )}

      {overpaymentPending && (
        <OverpaymentModal
          invoiceTotal={overpaymentPending.grandTotal}
          paidAmount={overpaymentPending.paidAmount}
          customerName={overpaymentPending.partnerName}
          customerBalance={prevBalance}
          isCashCustomer={overpaymentPending.partnerId === 1}
          onCancel={() => setOverpaymentPending(null)}
          onChoose={(action) => {
            const finalized = { ...overpaymentPending, overpaymentAction: action };
            onCheckout(finalized);
            setReceiptInvoice(finalized);
            setOverpaymentPending(null);
            setCart([]);
            setCashGiven('');
            notify('تم إتمام البيع ومعالجة المبلغ الزائد بنجاح', 'success');
          }}
        />
      )}

      {receiptInvoice && (
        <PrintPreviewModal settings={db.settings} invoice={receiptInvoice} format="80mm" onClose={() => setReceiptInvoice(null)} />
      )}
    </div>
  );
}
