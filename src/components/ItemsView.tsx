import { useMemo, useState } from 'react';
import { Barcode, Printer, Save, Plus, Trash2, Search, AlertTriangle } from 'lucide-react';
import { ErpDatabase, Item, StockAdjustment } from '../types/erp';
import { formatMoney, generateNonDuplicateBarcode, todayIso } from '../data/erpStore';
import { BarcodeSvg } from './BarcodeSvg';

/* ==================== ITEMS CARD VIEW ==================== */
interface ItemsViewProps {
  db: ErpDatabase;
  onSaveItem: (item: Item) => void;
  onDeleteItem: (id: number) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function ItemsView({ db, onSaveItem, onDeleteItem, notify }: ItemsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [selectedId, setSelectedId] = useState(0);
  const [code, setCode] = useState(() => String(1001 + db.items.length));
  const [barcode, setBarcode] = useState(() => generateNonDuplicateBarcode(db.items));
  const [name, setName] = useState('');
  const [category, setCategory] = useState('الأدوات المدرسية');
  const [baseUnit, setBaseUnit] = useState('قطعة');
  const [subUnit, setSubUnit] = useState('دستة');
  const [subUnitFactor, setSubUnitFactor] = useState(12);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [retailPrice, setRetailPrice] = useState(0);
  const [dozenPrice, setDozenPrice] = useState(0);
  const [stockQty, setStockQty] = useState(0);
  const [minStockAlert, setMinStockAlert] = useState(10);
  const [expiryDate, setExpiryDate] = useState('');
  const [isQuickItem, setIsQuickItem] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(db.items.map((i) => i.category).filter(Boolean));
    return ['الكل', ...Array.from(set)];
  }, [db.items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.items.filter(
      (i) =>
        i.isActive &&
        (categoryFilter === 'الكل' || i.category === categoryFilter) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.barcode.includes(q) ||
          i.code.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q))
    );
  }, [db.items, search, categoryFilter]);

  const clearFormForNew = () => {
    setSelectedId(0);
    setCode(String(1001 + db.items.length));
    setBarcode(generateNonDuplicateBarcode(db.items, Date.now() % 899999 + 10000));
    setName('');
    setCategory('الأدوات المدرسية');
    setBaseUnit('قطعة');
    setSubUnit('دستة');
    setSubUnitFactor(12);
    setPurchasePrice(0);
    setRetailPrice(0);
    setDozenPrice(0);
    setStockQty(0);
    setMinStockAlert(10);
    setExpiryDate('');
    setIsQuickItem(false);
  };

  const selectItem = (it: Item) => {
    setSelectedId(it.id);
    setCode(it.code);
    setBarcode(it.barcode);
    setName(it.name);
    setCategory(it.category);
    setBaseUnit(it.baseUnit || 'قطعة');
    setSubUnit(it.subUnit || 'دستة');
    setSubUnitFactor(it.subUnitFactor > 0 ? it.subUnitFactor : 12);
    setPurchasePrice(it.purchasePrice);
    setRetailPrice(it.retailPrice);
    setDozenPrice(it.dozenPrice ?? Number((it.retailPrice * (it.subUnitFactor || 12) * 0.92).toFixed(2)));
    setStockQty(it.stockQty);
    setMinStockAlert(it.minStockAlert);
    setExpiryDate(it.expiryDate || '');
    setIsQuickItem(Boolean(it.isQuickItem));
  };

  const handleGenerateBarcode = () => {
    const unique = generateNonDuplicateBarcode(
      db.items.filter((x) => x.id !== selectedId),
      Math.floor(Math.random() * 899999 + 10000)
    );
    setBarcode(unique);
    notify(`تم توليد باركود فريد: ${unique}`, 'info');
  };

  const handleSave = () => {
    try {
      const trimmedName = name.trim();
      if (!trimmedName) {
        notify('يرجى إدخال اسم الصنف أولاً قبل الحفظ', 'warn');
        return;
      }
      if (retailPrice <= 0 && dozenPrice <= 0) {
        notify('يرجى إدخال سعر بيع القطعة أو سعر بيع الدستة', 'warn');
        return;
      }

      const safeFactor = Math.max(1, Number(subUnitFactor) || 12);
      const finalBarcode =
        barcode.trim() || generateNonDuplicateBarcode(db.items.filter((x) => x.id !== selectedId));

      // Check duplicate barcode against other items
      const duplicate = db.items.find((i) => i.isActive && i.id !== selectedId && i.barcode === finalBarcode);
      if (duplicate) {
        notify(`الباركود ${finalBarcode} مستخدم بالفعل مع صنف (${duplicate.name})`, 'warn');
        return;
      }

      const finalDozen = dozenPrice > 0 ? dozenPrice : Number((retailPrice * safeFactor).toFixed(2));
      const finalRetail = retailPrice > 0 ? retailPrice : Number((finalDozen / safeFactor).toFixed(2));

      onSaveItem({
        id: selectedId,
        code: code.trim() || String(1001 + db.items.length),
        barcode: finalBarcode,
        name: trimmedName,
        category: category.trim() || 'عام',
        baseUnit: baseUnit.trim() || 'قطعة',
        subUnit: subUnit.trim() || 'دستة',
        subUnitFactor: safeFactor,
        purchasePrice: Math.max(0, Number(purchasePrice) || 0),
        retailPrice: Math.max(0, finalRetail),
        dozenPrice: Math.max(0, finalDozen),
        halfWholesalePrice: Number(((finalRetail + finalDozen / safeFactor) / 2).toFixed(2)),
        wholesalePrice: Number((finalDozen / safeFactor).toFixed(2)),
        stockQty: Number(stockQty) || 0,
        minStockAlert: Math.max(0, Number(minStockAlert) || 0),
        expiryDate,
        isQuickItem,
        isActive: true,
      });

      notify(selectedId > 0 ? `تم تحديث الصنف (${trimmedName}) بنجاح` : `تم حفظ الصنف (${trimmedName}) بنجاح`, 'success');
      clearFormForNew();
    } catch {
      notify('تعذر حفظ الصنف — يرجى مراجعة البيانات المدخلة', 'warn');
    }
  };

  return (
    <div className="grid h-full grid-cols-1 gap-3 overflow-hidden p-3 lg:grid-cols-[390px_1fr]">
      {/* Item Card Form */}
      <div className="erp-surface flex flex-col overflow-auto rounded border p-3.5">
        <div className="erp-section-header mb-3 rounded px-3 py-2 text-sm font-bold">
          {selectedId > 0 ? 'تعديل بطاقة الصنف' : 'إضافة صنف جديد'}
        </div>

        <div className="space-y-2.5 text-xs">
          {/* Barcode Live Preview + Auto-Generate */}
          <div className="flex flex-col items-center rounded border p-2.5" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
            <BarcodeSvg code={barcode || '2000000000000'} width={210} height={42} />
            <div className="mt-1 font-mono text-xs font-bold" dir="ltr">{barcode}</div>
            <div className="mt-2 flex gap-1.5">
              <button onClick={handleGenerateBarcode} className="erp-btn min-h-[28px] px-2.5 text-xs">
                <Barcode className="h-3.5 w-3.5" />
                <span>توليد باركود فريد</span>
              </button>
              <button onClick={() => window.print()} className="erp-btn min-h-[28px] px-2.5 text-xs">
                <Printer className="h-3.5 w-3.5" />
                <span>طباعة</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-center font-semibold">كود الصنف</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} className="erp-input w-full font-mono" />
            </div>
            <div>
              <label className="mb-1 block text-center font-semibold">رقم الباركود</label>
              <input value={barcode} onChange={(e) => setBarcode(e.target.value)} className="erp-input w-full font-mono" dir="ltr" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-center font-semibold">اسم الصنف *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: كراسة 40 ورقة مسطرة" className="erp-input w-full" />
          </div>

          <div>
            <label className="mb-1 block text-center font-semibold">القسم / التصنيف</label>
            <input
              list="erp-categories-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="erp-input w-full"
            />
            <datalist id="erp-categories-list">
              <option value="الأدوات المدرسية" />
              <option value="الأدوات المكتبية" />
              <option value="الخردوات" />
              <option value="لعب الأطفال" />
            </datalist>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-center font-semibold">سعر الشراء</label>
              <input type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-center font-bold text-[var(--erp-accent)]">بيع القطعة</label>
              <input type="number" value={retailPrice} onChange={(e) => setRetailPrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono font-bold tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-center font-bold text-emerald-700">بيع الدستة</label>
              <input type="number" value={dozenPrice} onChange={(e) => setDozenPrice(Number(e.target.value) || 0)} className="erp-input w-full font-mono font-bold tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-center font-semibold">القطع / الدستة</label>
              <input type="number" min={1} value={subUnitFactor} onChange={(e) => setSubUnitFactor(Math.max(1, Number(e.target.value) || 12))} className="erp-input w-full font-mono tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-center font-semibold">الرصيد (قطعة)</label>
              <input type="number" value={stockQty} onChange={(e) => setStockQty(Number(e.target.value) || 0)} className="erp-input w-full font-mono tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-center font-semibold text-red-700">حد الطلب</label>
              <input type="number" value={minStockAlert} onChange={(e) => setMinStockAlert(Number(e.target.value) || 0)} className="erp-input w-full font-mono tabular-nums" />
            </div>
          </div>

          <label
            className="flex cursor-pointer items-center justify-between rounded border px-3 py-2 font-semibold"
            style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}
          >
            <span>صنف سريع (بدون باركود) — يظهر بشبكة البيع</span>
            <input
              type="checkbox"
              checked={isQuickItem}
              onChange={(e) => setIsQuickItem(e.target.checked)}
              className="h-4 w-4 accent-[var(--erp-accent)]"
            />
          </label>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button onClick={handleSave} className="erp-btn erp-btn-primary flex-1">
              <Save className="h-4 w-4" />
              <span>حفظ الصنف</span>
            </button>
            <button onClick={clearFormForNew} className="erp-btn">
              <Plus className="h-4 w-4" />
              <span>صنف جديد</span>
            </button>
            <button
              disabled={!selectedId}
              onClick={() => {
                onDeleteItem(selectedId);
                notify('تم حذف الصنف بنجاح', 'info');
                clearFormForNew();
              }}
              className="erp-btn text-red-600"
            >
              <Trash2 className="h-4 w-4" />
              <span>حذف</span>
            </button>
          </div>
        </div>
      </div>

      {/* Items DataGrid */}
      <div className="flex flex-col gap-2.5 overflow-hidden">
        <div className="erp-surface flex flex-wrap items-center justify-between gap-2 rounded border p-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute right-2.5 h-4 w-4 opacity-60" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الكود أو الباركود..."
              className="erp-input w-72 pr-8"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`erp-btn min-h-[28px] px-2.5 text-xs ${categoryFilter === cat ? 'erp-btn-primary' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold opacity-75">العدد: {filtered.length} صنف</span>
        </div>

        <div className="erp-surface flex-1 overflow-auto rounded border">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>الباركود</th>
                <th>اسم الصنف</th>
                <th>القسم</th>
                <th>الشراء</th>
                <th>سعر القطعة</th>
                <th>سعر الدستة</th>
                <th>الرصيد</th>
                <th>حد الطلب</th>
                <th>سريع؟</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((it) => {
                const isLow = it.stockQty <= it.minStockAlert;
                return (
                  <tr
                    key={it.id}
                    onClick={() => selectItem(it)}
                    className={`cursor-pointer ${selectedId === it.id ? 'erp-row-selected' : isLow ? 'erp-row-late' : ''}`}
                  >
                    <td className="font-mono text-xs tabular-nums">{it.barcode}</td>
                    <td className="font-semibold">{it.name}</td>
                    <td className="text-xs">{it.category}</td>
                    <td className="font-mono tabular-nums">{formatMoney(it.purchasePrice)}</td>
                    <td className="font-mono font-bold tabular-nums">{formatMoney(it.retailPrice)}</td>
                    <td className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatMoney(it.dozenPrice)} <span className="text-[10px] opacity-70">({it.subUnitFactor})</span>
                    </td>
                    <td className="font-mono font-bold tabular-nums">{it.stockQty}</td>
                    <td className="font-mono tabular-nums">{it.minStockAlert}</td>
                    <td>{it.isQuickItem ? 'نعم' : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==================== PRINTABLE SHORTAGE REPORT (كشف النواقص) ==================== */
export function ShortageReportView({ db }: { db: ErpDatabase }) {
  const shortages = useMemo(
    () => db.items.filter((i) => i.isActive && i.stockQty <= i.minStockAlert).sort((a, b) => a.stockQty - b.stockQty),
    [db.items]
  );

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-3">
      <div className="no-print erp-surface flex flex-wrap items-center justify-between gap-2 rounded border p-3">
        <div className="flex items-center gap-2 font-bold text-red-700">
          <AlertTriangle className="h-5 w-5" />
          <span>كشف النواقص والأصناف التي وصلت لحد الطلب ({shortages.length} صنف)</span>
        </div>
        <button onClick={() => window.print()} className="erp-btn erp-btn-primary">
          <Printer className="h-4 w-4" />
          <span>طباعة كشف النواقص للموردين</span>
        </button>
      </div>

      <div className="erp-surface flex-1 overflow-auto rounded border p-4">
        <div className="mb-3 text-center">
          <h2 className="text-lg font-bold">{db.settings.storeName} — كشف طلب نواقص</h2>
          <p className="text-xs opacity-75">تاريخ الطباعة: {todayIso()} · هاتف: {db.settings.phone}</p>
        </div>
        <table className="erp-grid">
          <thead>
            <tr>
              <th>م</th>
              <th>الباركود</th>
              <th>اسم الصنف</th>
              <th>القسم</th>
              <th>الرصيد الحالي</th>
              <th>حد الطلب</th>
              <th>الكمية المقترحة للطلب</th>
              <th>سعر الشراء التقديري</th>
            </tr>
          </thead>
          <tbody>
            {shortages.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-emerald-700 font-bold">
                  ممتاز! جميع الأصناف متوفرة فوق حد الطلب حالياً.
                </td>
              </tr>
            ) : (
              shortages.map((it, idx) => {
                const suggested = Math.max(it.subUnitFactor, it.minStockAlert * 2 - it.stockQty);
                return (
                  <tr key={it.id} className="erp-row-late">
                    <td className="font-mono">{idx + 1}</td>
                    <td className="font-mono text-xs">{it.barcode}</td>
                    <td className="font-bold">{it.name}</td>
                    <td>{it.category}</td>
                    <td className="font-mono font-extrabold tabular-nums">{it.stockQty}</td>
                    <td className="font-mono tabular-nums">{it.minStockAlert}</td>
                    <td className="font-mono font-bold tabular-nums">{suggested} قطعة</td>
                    <td className="font-mono tabular-nums">{formatMoney(it.purchasePrice)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== STOCKTAKING & DAMAGED VIEW ==================== */
interface StocktakingViewProps {
  db: ErpDatabase;
  onAddAdjustment: (adj: Omit<StockAdjustment, 'id'>) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function StocktakingView({ db, onAddAdjustment, notify }: StocktakingViewProps) {
  const [adjType, setAdjType] = useState<'Stocktaking' | 'Damaged'>('Stocktaking');
  const [itemId, setItemId] = useState<number>(db.items[0]?.id ?? 0);
  const selectedItem = db.items.find((i) => i.id === itemId);
  const [actualQty, setActualQty] = useState<number>(selectedItem?.stockQty ?? 0);
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (!selectedItem) return;
    onAddAdjustment({
      adjustmentDate: todayIso(),
      adjustmentType: adjType,
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      systemQty: selectedItem.stockQty,
      actualQty,
      diffQty: actualQty - selectedItem.stockQty,
      unitCost: selectedItem.purchasePrice,
      notes,
    });
    setNotes('');
    notify('تم اعتماد تسوية المخزون وتحديث الرصيد الفعلي', 'success');
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-3">
      <div className="erp-section-header rounded px-3 py-2 text-sm font-bold">جرد المخزن وتسوية التوالف</div>
      <div className="erp-surface flex flex-wrap items-end justify-center gap-3 rounded border p-3 text-xs">
        <div>
          <label className="mb-1 block text-center font-semibold">نوع الحركة</label>
          <select value={adjType} onChange={(e) => setAdjType(e.target.value as 'Stocktaking' | 'Damaged')} className="erp-input w-36">
            <option value="Stocktaking">جرد فعلي</option>
            <option value="Damaged">توالف / هالك</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-center font-semibold">الصنف</label>
          <select
            value={itemId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setItemId(id);
              const it = db.items.find((x) => x.id === id);
              if (it) setActualQty(it.stockQty);
            }}
            className="erp-input w-64"
          >
            {db.items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.name} (الرصيد: {it.stockQty})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-center font-semibold">الرصيد الدفتري</label>
          <input readOnly value={selectedItem?.stockQty ?? 0} className="erp-input w-24 font-mono tabular-nums" />
        </div>
        <div>
          <label className="mb-1 block text-center font-semibold">الكمية الفعلية</label>
          <input type="number" value={actualQty} onChange={(e) => setActualQty(Number(e.target.value) || 0)} className="erp-input w-24 font-mono tabular-nums" />
        </div>
        <div className="min-w-[180px] flex-1">
          <label className="mb-1 block text-center font-semibold">السبب / ملاحظات</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="erp-input w-full" />
        </div>
        <button onClick={handleSave} className="erp-btn erp-btn-primary">اعتماد التسوية</button>
      </div>

      <div className="erp-surface flex-1 overflow-auto rounded border">
        <table className="erp-grid">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>النوع</th>
              <th>الصنف</th>
              <th>الرصيد الدفتري</th>
              <th>الكمية الفعلية</th>
              <th>الفرق</th>
              <th>تكلفة الوحدة</th>
              <th>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {db.stockAdjustments.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 opacity-65">لا توجد حركات جرد أو توالف مسجلة بعد.</td>
              </tr>
            ) : (
              db.stockAdjustments.map((a) => (
                <tr key={a.id}>
                  <td className="font-mono">{a.adjustmentDate}</td>
                  <td>{a.adjustmentType === 'Stocktaking' ? 'جرد فعلي' : 'توالف / هالك'}</td>
                  <td className="font-semibold">{a.itemName}</td>
                  <td className="font-mono tabular-nums">{a.systemQty}</td>
                  <td className="font-mono tabular-nums">{a.actualQty}</td>
                  <td className={`font-mono font-bold tabular-nums ${a.diffQty < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                    {a.diffQty > 0 ? `+${a.diffQty}` : a.diffQty}
                  </td>
                  <td className="font-mono tabular-nums">{formatMoney(a.unitCost)}</td>
                  <td>{a.notes}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== BARCODE LABEL PRINTER ==================== */
export function BarcodePrinterView({ db }: { db: ErpDatabase }) {
  const [itemId, setItemId] = useState<number>(db.items[0]?.id ?? 1);
  const [size, setSize] = useState<'38x25' | '50x25'>('38x25');
  const [qty, setQty] = useState(6);

  const item = db.items.find((i) => i.id === itemId) ?? db.items[0];
  const labelCode = item?.barcode || item?.code || '2000000000000';
  const labelW = size === '50x25' ? 235 : 185;

  return (
    <div className="grid h-full grid-cols-1 gap-3 overflow-hidden p-3 lg:grid-cols-[330px_1fr]">
      <div className="erp-surface rounded border p-3.5">
        <div className="erp-section-header mb-3 rounded px-3 py-2 text-sm font-bold">مولد وطباعة ملصقات الباركود</div>
        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-center font-semibold">اختر الصنف</label>
            <select value={itemId} onChange={(e) => setItemId(Number(e.target.value))} className="erp-input w-full">
              {db.items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} — {it.barcode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-center font-semibold">مقاس الملصق الحراري</label>
            <select value={size} onChange={(e) => setSize(e.target.value as '38x25' | '50x25')} className="erp-input w-full">
              <option value="38x25">38 × 25 mm (ملصق صغير)</option>
              <option value="50x25">50 × 25 mm (ملصق متوسط)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-center font-semibold">عدد الملصقات المطلوبة</label>
            <input type="number" min={1} max={60} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(60, Number(e.target.value) || 1)))} className="erp-input w-full font-mono tabular-nums" />
          </div>
          <button onClick={() => window.print()} className="erp-btn erp-btn-primary w-full">
            <Printer className="h-4 w-4" />
            <span>طباعة الملصقات</span>
          </button>
        </div>
      </div>

      <div className="erp-surface overflow-auto rounded border p-5">
        <div className="mb-3 text-center text-sm font-bold text-[var(--erp-accent)]">
          معاينة ملصقات الباركود ({size} mm) — {qty} ملصق
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {Array.from({ length: qty }).map((_, i) => (
            <div key={i} style={{ width: labelW }} className="flex flex-col items-center border border-slate-800 bg-white p-2 text-center text-slate-900">
              <div className="text-[10px] font-bold">{db.settings.storeName}</div>
              <div className="w-full truncate text-[10.5px]">{item?.name}</div>
              <BarcodeSvg code={labelCode} width={labelW - 22} height={42} className="my-1" />
              <div className="flex w-full items-center justify-between px-1 text-[10px]">
                <span className="font-mono tabular-nums" dir="ltr">{labelCode}</span>
                <span className="font-bold tabular-nums">{formatMoney(item?.retailPrice ?? 0)} ج.م</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
