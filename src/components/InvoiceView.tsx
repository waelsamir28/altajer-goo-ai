import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  FilePlus2,
  PauseCircle,
  Trash2,
  Eye,
  Printer,
  X,
  Plus,
  Search,
  Undo2,
  ArrowLeftRight,
  LayoutGrid,
  Camera,
  FileDown,
  MessageCircle,
  History,
  Tag,
  List,
  Grid2x2,
  Ban,
  FolderOpen,
  ScanBarcode,
} from 'lucide-react';
import {
  ErpDatabase,
  Invoice,
  InvoiceExtraEntry,
  InvoiceLine,
  InvoiceTemplateId,
  InvoiceType,
  Item,
  PaymentMethod,
  PriceTier,
} from '../types/erp';
import {
  clearAutoDraft,
  formatMoney,
  getNextInvoiceNumber,
  loadAutoDraft,
  parseScaleBarcode,
  saveAutoDraft,
  todayIso,
} from '../data/erpStore';
import {
  InstallmentSetupModal,
  OverpaymentModal,
  PrintPreviewModal,
  QuickItemsFloatingModal,
  UnitChoiceModal,
} from './Modals';
import {
  CameraBarcodeModal,
  CustomerSearchModal,
  HeldInvoicesModal,
  PriceCheckModal,
  QuickAddItemModal,
  SafeDeleteInvoiceModal,
  SalesLogModal,
  WelcomeCustomerModal,
} from './InvoiceExtraModals';
import { CustomActionBtn } from './CustomActionBtn';

interface InvoiceViewProps {
  db: ErpDatabase;
  invoiceType: InvoiceType;
  onSaveInvoice: (
    invoice: Invoice,
    installmentData?: {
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
    }
  ) => boolean | void;
  onDeleteInvoice: (invoiceId: number, reason: string) => void;
  onSaveItem: (item: Item) => void;
  onQuickAddPartner: (name: string, type: 'Customer' | 'Supplier') => number;
  onCloseTab: () => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

const createBlankLine = (n: number): InvoiceLine => ({
  lineNumber: n,
  itemId: 0,
  itemName: '',
  barcode: '',
  unitName: 'قطعة',
  unitFactor: 1,
  qty: 1,
  unitPrice: 0,
  discountPercent: 0,
  discountValue: 0,
  additionValue: 0,
  availableStock: 0,
  costPriceAtSale: 0,
});

export function InvoiceView({
  db,
  invoiceType,
  onSaveInvoice,
  onDeleteInvoice,
  onSaveItem,
  onQuickAddPartner,
  onCloseTab,
  notify,
}: InvoiceViewProps) {
  const isPurchase = invoiceType === 'Purchase' || invoiceType === 'PurchaseReturn';
  const isReturn = invoiceType === 'SalesReturn' || invoiceType === 'PurchaseReturn';
  const posCfg = db.settings.posConfig;
  const vis = posCfg.visibility;
  const col = posCfg.colors;
  const btns = db.settings.buttons;

  const partners = useMemo(
    () =>
      db.partners.filter((p) =>
        isPurchase
          ? p.partnerType === 'Supplier' || p.partnerType === 'Both'
          : p.partnerType === 'Customer' || p.partnerType === 'Both'
      ),
    [db.partners, isPurchase]
  );

  const categories = useMemo(() => {
    const s = new Set(db.items.filter((i) => i.isActive).map((i) => i.category).filter(Boolean));
    return ['الكل', ...Array.from(s)];
  }, [db.items]);

  const navList = useMemo(() => db.invoices.filter((i) => i.invoiceType === invoiceType), [db.invoices, invoiceType]);
  const heldInvoices = useMemo(() => db.invoices.filter((i) => i.status === 'Held'), [db.invoices]);

  const [currentId, setCurrentId] = useState<number>(0);
  const [invoiceNumber, setInvoiceNumber] = useState(() => getNextInvoiceNumber(db, invoiceType));
  const [searchInvNumber, setSearchInvNumber] = useState('');
  const [originalScan, setOriginalScan] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(todayIso());
  const [liveTime, setLiveTime] = useState(() => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }));
  const [partnerId, setPartnerId] = useState<number>(partners[0]?.id ?? 1);
  const [priceTier, setPriceTier] = useState<PriceTier>('قطاعي');
  const [currency, setCurrency] = useState(db.settings.currencyName);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('نقدي');
  const [notes, setNotes] = useState('');
  const [salesperson, setSalesperson] = useState(db.settings.salespersonName || db.settings.activeUser);
  const [cashAccountId, setCashAccountId] = useState(db.accounts[0]?.id ?? 1);
  const [warehouseId, setWarehouseId] = useState(db.warehouses[0]?.id ?? 1);
  const [paidInput, setPaidInput] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState('');
  const [selectedRow, setSelectedRow] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [printFormat, setPrintFormat] = useState<InvoiceTemplateId>(db.settings.invoiceTemplate.defaultTemplate);
  const [quickCat, setQuickCat] = useState('الكل');
  const [quickViewMode, setQuickViewMode] = useState<'cards' | 'table'>('cards');
  const [undoStack, setUndoStack] = useState<InvoiceLine[][]>([]);
  const [lastAutosaveLabel, setLastAutosaveLabel] = useState('');
  const [autoDraft, setAutoDraft] = useState<Invoice | null>(() => loadAutoDraft(invoiceType));

  // Modals
  const [showPreview, setShowPreview] = useState(false);
  const [previewInvoiceObj, setPreviewInvoiceObj] = useState<Invoice | null>(null);
  const [showInstallmentModal, setShowInstallmentModal] = useState(false);
  const [showFloatingItems, setShowFloatingItems] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [showPriceCheck, setShowPriceCheck] = useState(false);
  const [showQuickAddItem, setShowQuickAddItem] = useState(false);
  const [showHeldModal, setShowHeldModal] = useState(false);
  const [showSalesLog, setShowSalesLog] = useState(false);
  const [welcomeCustomerName, setWelcomeCustomerName] = useState<string | null>(null);

  const [unitModalItem, setUnitModalItem] = useState<Item | null>(null);
  const [overpaymentPending, setOverpaymentPending] = useState<Invoice | null>(null);
  const [pendingInvoice, setPendingInvoice] = useState<Invoice | null>(null);
  const [showPartnerAdd, setShowPartnerAdd] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');

  const [lines, setLines] = useState<InvoiceLine[]>([
    createBlankLine(1),
    createBlankLine(2),
    createBlankLine(3),
  ]);

  const [extras, setExtras] = useState<InvoiceExtraEntry[]>([
    { lineNumber: 1, accountName: 'مصاريف توصيل / ضريبة', additionValue: 0, discountValue: 0, additionPercent: 0, discountPercent: 0, notes: '' },
  ]);

  // Live clock tick inside invoice
  useEffect(() => {
    const id = setInterval(() => {
      setLiveTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const activePartner = partners.find((p) => p.id === partnerId) ?? partners[0];
  const prevBalance = activePartner?.currentBalance ?? 0;

  const sideQuickItems = useMemo(() => {
    const active = db.items.filter((i) => i.isActive);
    const byCat = quickCat === 'الكل' ? active.filter((i) => i.isQuickItem) : active.filter((i) => i.category === quickCat);
    return byCat.length > 0 ? byCat : active.slice(0, 16);
  }, [db.items, quickCat]);

  const autocompleteMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const starts = db.items.filter((i) => i.isActive && i.name.toLowerCase().startsWith(q));
    const contains = db.items.filter(
      (i) =>
        i.isActive &&
        !i.name.toLowerCase().startsWith(q) &&
        (i.name.toLowerCase().includes(q) || i.barcode.includes(q) || i.code.toLowerCase().includes(q))
    );
    return [...starts, ...contains].slice(0, 10);
  }, [db.items, searchQuery]);

  const screenTitle =
    invoiceType === 'Sales'
      ? 'فاتورة مبيعات'
      : invoiceType === 'SalesReturn'
        ? 'فاتورة مرتجع مبيعات'
        : invoiceType === 'Purchase'
          ? 'فاتورة مشتريات'
          : 'فاتورة مرتجع مشتريات';

  const getPriceForUnit = useCallback(
    (item: Item, unit: 'قطعة' | 'دستة'): number => {
      if (isPurchase) return unit === 'دستة' ? item.purchasePrice * (item.subUnitFactor || 12) : item.purchasePrice;
      if (unit === 'دستة') return item.dozenPrice || item.retailPrice * (item.subUnitFactor || 12);
      if (priceTier === 'جملة') return item.wholesalePrice || item.retailPrice;
      if (priceTier === 'نصف جملة') return item.halfWholesalePrice || item.retailPrice;
      return item.retailPrice;
    },
    [isPurchase, priceTier]
  );

  const totals = useMemo(() => {
    const active = lines.filter((l) => l.itemId > 0);
    const subtotal = active.reduce((s, l) => s + l.qty * l.unitPrice, 0);
    const itemsDiscount = active.reduce((s, l) => s + l.discountValue, 0);
    const itemsAdd = active.reduce((s, l) => s + l.additionValue, 0);
    const extraAdd = extras.reduce(
      (s, x) => s + (x.additionValue > 0 ? x.additionValue : subtotal * (x.additionPercent / 100)),
      0
    );
    const extraDisc = extras.reduce(
      (s, x) => s + (x.discountValue > 0 ? x.discountValue : subtotal * (x.discountPercent / 100)),
      0
    );
    const vatValue =
      db.settings.vatPercent > 0 && vis.showTax ? ((subtotal - itemsDiscount - extraDisc) * db.settings.vatPercent) / 100 : 0;
    const totalDiscounts = itemsDiscount + extraDisc;
    const totalAdditions = itemsAdd + extraAdd + vatValue;
    const grandTotal = Math.max(0, subtotal - totalDiscounts + totalAdditions);
    const qtyTotal = active.reduce((s, l) => s + l.qty, 0);
    return {
      subtotal: Number(subtotal.toFixed(2)),
      itemsDiscount: Number(itemsDiscount.toFixed(2)),
      itemsAdd: Number(itemsAdd.toFixed(2)),
      extraDisc: Number(extraDisc.toFixed(2)),
      extraAdd: Number((extraAdd + vatValue).toFixed(2)),
      vatValue: Number(vatValue.toFixed(2)),
      totalDiscounts: Number(totalDiscounts.toFixed(2)),
      totalAdditions: Number(totalAdditions.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
      qtyTotal: Number(qtyTotal.toFixed(3)),
    };
  }, [lines, extras, db.settings.vatPercent, vis.showTax]);

  const parsedPaid =
    paidInput.trim() === ''
      ? paymentMethod === 'آجل'
        ? 0
        : totals.grandTotal
      : Math.max(0, Number(paidInput) || 0);
  const remaining = Math.max(0, Number((totals.grandTotal - parsedPaid).toFixed(2)));
  const excess = Math.max(0, Number((parsedPaid - totals.grandTotal).toFixed(2)));
  const projectedBalance = Number((prevBalance + (isPurchase ? -remaining : remaining)).toFixed(2));

  const pushUndo = useCallback((snapshot: InvoiceLine[]) => {
    setUndoStack((s) => [snapshot.map((x) => ({ ...x })), ...s].slice(0, 20));
  }, []);

  const handleUndoEdit = () => {
    if (undoStack.length === 0) return notify('لا يوجد تعديل سابق للتراجع عنه', 'info');
    const [prev, ...rest] = undoStack;
    setUndoStack(rest);
    setLines(prev);
    notify('تم التراجع عن آخر تعديل في الفاتورة', 'info');
  };

  const resetForm = useCallback(() => {
    setCurrentId(0);
    setInvoiceNumber(getNextInvoiceNumber(db, invoiceType));
    setInvoiceDate(todayIso());
    setPartnerId(partners[0]?.id ?? 1);
    setPaymentMethod('نقدي');
    setNotes('');
    setPaidInput('');
    setAttachmentName('');
    setOriginalScan('');
    setLines([createBlankLine(1), createBlankLine(2), createBlankLine(3)]);
    setExtras([{ lineNumber: 1, accountName: 'مصاريف توصيل / ضريبة', additionValue: 0, discountValue: 0, additionPercent: 0, discountPercent: 0, notes: '' }]);
    setUndoStack([]);
    setSelectedRow(0);
    clearAutoDraft(invoiceType);
    setAutoDraft(null);
  }, [db, invoiceType, partners]);

  const loadInvoice = useCallback((inv: Invoice) => {
    setCurrentId(inv.id);
    setInvoiceNumber(inv.invoiceNumber);
    setInvoiceDate(inv.invoiceDate);
    setPartnerId(inv.partnerId);
    setPriceTier(inv.priceTier);
    setCurrency(inv.currency);
    setPaymentMethod(inv.paymentMethod);
    setNotes(inv.notes);
    setSalesperson(inv.salesperson);
    setCashAccountId(inv.cashAccountId);
    setWarehouseId(inv.warehouseId);
    setPaidInput(String(inv.paidAmount));
    setAttachmentName(inv.attachmentName);
    setLines(inv.lines.length > 0 ? inv.lines.map((l, i) => ({ ...l, lineNumber: i + 1 })) : [createBlankLine(1)]);
    setExtras(inv.extras.length > 0 ? inv.extras : [{ lineNumber: 1, accountName: 'مصاريف توصيل / ضريبة', additionValue: 0, discountValue: 0, additionPercent: 0, discountPercent: 0, notes: '' }]);
    setUndoStack([]);
  }, []);

  const addItemWithUnit = useCallback(
    (item: Item, unit: 'قطعة' | 'دستة', customQty = 1, customPrice?: number) => {
      const factor = unit === 'دستة' ? Math.max(1, item.subUnitFactor || 12) : 1;
      const price = customPrice ?? getPriceForUnit(item, unit);
      setLines((prev) => {
        pushUndo(prev);
        const copy = [...prev];
        const existing = customQty === 1 && customPrice === undefined
          ? copy.findIndex((l) => l.itemId === item.id && l.unitName === unit)
          : -1;
        if (existing >= 0) {
          copy[existing] = { ...copy[existing], qty: Number((copy[existing].qty + customQty).toFixed(3)) };
          setSelectedRow(existing);
        } else {
          const emptyIdx = copy.findIndex((l) => l.itemId === 0);
          const targetIdx = emptyIdx >= 0 ? emptyIdx : copy.length;
          const filled: InvoiceLine = {
            lineNumber: targetIdx + 1,
            itemId: item.id,
            itemName: item.name,
            barcode: item.barcode,
            unitName: unit,
            unitFactor: factor,
            qty: customQty,
            unitPrice: price,
            discountPercent: 0,
            discountValue: 0,
            additionValue: 0,
            availableStock: item.stockQty,
            costPriceAtSale: item.purchasePrice,
          };
          if (emptyIdx >= 0) copy[emptyIdx] = filled;
          else copy.push(filled);
          setSelectedRow(targetIdx);
        }
        return copy;
      });
      setUnitModalItem(null);
      setSearchQuery('');
      setShowDropdown(false);
    },
    [getPriceForUnit, pushUndo]
  );

  /** Handles both standard barcode & electronic scale barcode (21-29 prefix) */
  const handleBarcodeScanned = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      // 1) Check electronic scale barcode first
      const scale = parseScaleBarcode(code);
      if (scale) {
        const match = db.items.find((i) => i.isActive && (i.code === scale.itemCode || i.code.endsWith(scale.itemCode)));
        if (match) {
          const qty = scale.weightKg ?? 1;
          const price = scale.priceValue && !scale.weightKg ? scale.priceValue : getPriceForUnit(match, 'قطعة');
          addItemWithUnit(match, 'قطعة', qty, price);
          notify(`باركود ميزان: ${match.name} (${qty}${scale.weightKg ? ' كجم' : ' قيمة'})`, 'success');
          return;
        }
      }

      // 2) Exact barcode or code match
      const exact = db.items.find((i) => i.isActive && (i.barcode === code || i.code.toLowerCase() === code.toLowerCase()));
      if (exact) {
        addItemWithUnit(exact, 'قطعة', 1);
        notify(`تمت إضافة: ${exact.name}`, 'success');
        return;
      }

      notify(`الباركود (${code}) غير مسجل في الأصناف`, 'warn');
    },
    [db.items, addItemWithUnit, getPriceForUnit, notify]
  );

  // Global USB Scanner Listener (detects fast burst ending with Enter outside text inputs)
  const scanBufferRef = useRef<{ text: string; lastTs: number }>({ text: '', lastTs: 0 });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      const isTypingField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'F1') { e.preventDefault(); setShowPriceCheck(true); return; }
      if (e.key === 'F2') { e.preventDefault(); resetForm(); return; }
      if (e.key === 'F3') { e.preventDefault(); setShowFloatingItems(true); return; }
      if (e.key === 'F4') { e.preventDefault(); setShowCustomerSearch(true); return; }
      if (e.key === 'F7') { e.preventDefault(); setPreviewInvoiceObj(null); setShowPreview(true); return; }
      if (e.key === 'F8') { e.preventDefault(); setShowQuickAddItem(true); return; }
      if (e.key === 'F9') { e.preventDefault(); handleSaveRef.current('Posted'); return; }
      if (e.key === 'F10') { e.preventDefault(); setPreviewInvoiceObj(null); setShowPreview(true); return; }
      if (e.ctrlKey && e.key.toLowerCase() === 'd') { e.preventDefault(); handleSaveRef.current('Held'); return; }
      if (e.key === ' ' && !isTypingField) {
        const line = lines[selectedRow];
        if (line && line.itemId > 0) {
          e.preventDefault();
          toggleRowUnit(selectedRow);
        }
        return;
      }

      // Global USB Barcode Scanner burst detection
      if (!isTypingField) {
        const nowTs = Date.now();
        if (nowTs - scanBufferRef.current.lastTs > 90) scanBufferRef.current.text = '';
        scanBufferRef.current.lastTs = nowTs;
        if (e.key === 'Enter' && scanBufferRef.current.text.length >= 4) {
          e.preventDefault();
          const scanned = scanBufferRef.current.text;
          scanBufferRef.current.text = '';
          handleBarcodeScanned(scanned);
        } else if (/^[a-zA-Z0-9]$/.test(e.key)) {
          scanBufferRef.current.text += e.key;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const updateLine = (idx: number, patch: Partial<InvoiceLine>) => {
    setLines((prev) => {
      pushUndo(prev);
      return prev.map((l, i) => {
        if (i !== idx) return l;
        const next = { ...l, ...patch };
        const sub = next.qty * next.unitPrice;
        if ('discountPercent' in patch) {
          next.discountValue = Number(((sub * next.discountPercent) / 100).toFixed(2));
        } else if ('discountValue' in patch) {
          next.discountPercent = sub > 0 ? Number(((next.discountValue / sub) * 100).toFixed(2)) : 0;
        } else if (next.discountPercent > 0) {
          next.discountValue = Number(((sub * next.discountPercent) / 100).toFixed(2));
        }
        return next;
      });
    });
  };

  const toggleRowUnit = (idx: number) => {
    const line = lines[idx];
    if (!line || line.itemId === 0) return;
    const item = db.items.find((x) => x.id === line.itemId);
    if (!item) return;
    const nextUnit: 'قطعة' | 'دستة' = line.unitName === 'دستة' ? 'قطعة' : 'دستة';
    const nextFactor = nextUnit === 'دستة' ? Math.max(1, item.subUnitFactor || 12) : 1;
    const nextPrice = getPriceForUnit(item, nextUnit);
    updateLine(idx, { unitName: nextUnit, unitFactor: nextFactor, unitPrice: nextPrice });
    notify(`تم تحويل (${item.name}) إلى البيع بالـ ${nextUnit}`, 'info');
  };

  const buildInvoiceObject = useCallback(
    (status: 'Posted' | 'Held', overpaymentAction?: Invoice['overpaymentAction']): Invoice => ({
      id: currentId,
      invoiceNumber,
      invoiceType,
      invoiceDate,
      partnerId: activePartner?.id ?? 1,
      partnerName: activePartner?.name ?? 'عميل نقدي',
      priceTier,
      currency,
      paymentMethod,
      salesperson,
      cashAccountId,
      warehouseId,
      subtotal: totals.subtotal,
      itemsDiscountTotal: totals.itemsDiscount,
      itemsAdditionTotal: totals.itemsAdd,
      extraDiscountsTotal: totals.extraDisc,
      extraAdditionsTotal: totals.extraAdd,
      grandTotal: totals.grandTotal,
      paidAmount: parsedPaid,
      remainingAmount: remaining,
      overpaymentAction,
      overpaymentAmount: excess > 0 ? excess : undefined,
      status,
      notes,
      attachmentName,
      originalInvoiceNumber: originalScan || undefined,
      createdAt: `${invoiceDate} ${new Date().toTimeString().slice(0, 8)}`,
      lines: lines.filter((l) => l.itemId > 0 && l.qty > 0).map((l, i) => ({ ...l, lineNumber: i + 1 })),
      extras: extras.filter((x) => x.additionValue > 0 || x.discountValue > 0 || x.additionPercent > 0 || x.discountPercent > 0 || x.notes.trim()),
    }),
    [
      currentId, invoiceNumber, invoiceType, invoiceDate, activePartner, priceTier, currency,
      paymentMethod, salesperson, cashAccountId, warehouseId, totals, parsedPaid, remaining, excess,
      notes, attachmentName, originalScan, lines, extras,
    ]
  );

  // 20-Second Auto-Save Draft against power outage
  const buildRef = useRef(buildInvoiceObject);
  buildRef.current = buildInvoiceObject;
  useEffect(() => {
    const id = setInterval(() => {
      const snap = buildRef.current('Held');
      if (snap.lines.length > 0) {
        saveAutoDraft(invoiceType, snap);
        setAutoDraft(snap);
        setLastAutosaveLabel(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      }
    }, 20000);
    return () => clearInterval(id);
  }, [invoiceType]);

  const handleSave = (status: 'Posted' | 'Held' = 'Posted') => {
    const active = lines.filter((l) => l.itemId > 0 && l.qty > 0);
    if (active.length === 0) {
      notify('يرجى إضافة صنف واحد على الأقل قبل الحفظ', 'warn');
      return;
    }

    const inv = buildInvoiceObject(status);
    if (status === 'Posted' && (paymentMethod === 'تقسيط' || paymentMethod === 'أقساط') && invoiceType === 'Sales') {
      setPendingInvoice(inv);
      setShowInstallmentModal(true);
      return;
    }

    if (status === 'Posted' && invoiceType === 'Sales' && excess > 0) {
      setOverpaymentPending(inv);
      return;
    }

    const isFirst = onSaveInvoice(inv);
    notify(status === 'Held' ? `تم تعليق الفاتورة ${inv.invoiceNumber}` : `تم حفظ الفاتورة ${inv.invoiceNumber} بنجاح`, 'success');
    if (status === 'Posted' && isFirst && db.settings.welcomeMessage.enabled) {
      setWelcomeCustomerName(inv.partnerName);
    }
    resetForm();
  };

  const handleSaveRef = useRef(handleSave);
  handleSaveRef.current = handleSave;

  const handleSearchInvoiceNumber = () => {
    const q = searchInvNumber.trim().toLowerCase();
    if (!q) return;
    const found = db.invoices.find((i) => i.invoiceNumber.toLowerCase() === q || i.invoiceNumber.toLowerCase().endsWith(q));
    if (!found) return notify(`لم يتم العثور على فاتورة برقم ${searchInvNumber}`, 'warn');
    loadInvoice(found);
    notify(`تم فتح الفاتورة ${found.invoiceNumber}`, 'success');
  };

  const handleScanOriginalInvoice = () => {
    const q = originalScan.trim().toLowerCase();
    if (!q) return;
    const found = db.invoices.find((i) => i.invoiceNumber.toLowerCase() === q || i.invoiceNumber.toLowerCase().endsWith(q));
    if (!found) return notify('لم يتم العثور على الفاتورة الأصلية', 'warn');
    setPartnerId(found.partnerId);
    setPriceTier(found.priceTier);
    setLines(found.lines.map((l, i) => ({ ...l, lineNumber: i + 1 })));
    setNotes(`مرتجع عن الفاتورة الأصلية رقم ${found.invoiceNumber}`);
    notify(`تم تحميل ${found.lines.length} أصناف من الفاتورة ${found.invoiceNumber}`, 'success');
  };

  const handleSendWhatsApp = () => {
    const active = lines.filter((l) => l.itemId > 0);
    if (active.length === 0) return notify('الفاتورة فارغة', 'warn');
    const cleanPhone = (activePartner?.phone || '').replace(/\D/g, '');
    const intlPhone = cleanPhone.startsWith('01') ? `2${cleanPhone}` : cleanPhone;
    const summary = [
      `*${db.settings.storeName}*`,
      `${screenTitle} رقم: ${invoiceNumber}`,
      `التاريخ: ${invoiceDate}`,
      `العميل: ${activePartner?.name}`,
      '----------------',
      ...active.map((l) => `• ${l.itemName} (${l.qty} ${l.unitName}) = ${formatMoney(l.qty * l.unitPrice - l.discountValue)}`),
      '----------------',
      `*الإجمالي النهائي: ${formatMoney(totals.grandTotal)} ${currency}*`,
      `المدفوع: ${formatMoney(parsedPaid)} | المتبقي: ${formatMoney(remaining)}`,
      db.settings.footerNote,
    ].join('\n');
    const url = intlPhone
      ? `https://wa.me/${intlPhone}?text=${encodeURIComponent(summary)}`
      : `https://wa.me/?text=${encodeURIComponent(summary)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleExportPdf = () => {
    setPreviewInvoiceObj(buildInvoiceObject('Posted'));
    setShowPreview(true);
    notify('اضغط (طباعة / حفظ PDF) ثم اختر Save as PDF لحفظ الفاتورة', 'info');
  };

  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden p-2">
      {/* ===== 1. TOP ACTION STRIP ===== */}
      <div className="erp-surface flex flex-wrap items-center justify-between gap-1.5 rounded border px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-[var(--erp-accent)] px-2.5 py-1 text-xs font-bold text-white">
            {screenTitle}: {invoiceNumber}
          </span>

          {vis.showUndoBtn && (
            <button onClick={handleUndoEdit} disabled={undoStack.length === 0} className="erp-btn h-8 px-2 text-xs">
              <Undo2 className="h-3.5 w-3.5" />
              <span>تراجع</span>
            </button>
          )}

          {/* Invoice Number Search */}
          <div className="flex items-center gap-1">
            <input
              value={searchInvNumber}
              onChange={(e) => setSearchInvNumber(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchInvoiceNumber()}
              placeholder="رقم فاتورة سابقة..."
              className="erp-input h-8 w-32 font-mono text-xs"
            />
            <button onClick={handleSearchInvoiceNumber} className="erp-btn h-8 w-8 px-0" title="بحث وفتح فاتورة سابقة">
              <Search className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Scan Original Invoice (Returns only) */}
          {isReturn && (
            <div className="flex items-center gap-1 rounded border border-amber-400 bg-amber-50 px-1.5 py-0.5 text-amber-950">
              <ScanBarcode className="h-3.5 w-3.5" />
              <input
                value={originalScan}
                onChange={(e) => setOriginalScan(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScanOriginalInvoice()}
                placeholder="مسح الأصل..."
                className="h-6 w-24 bg-transparent text-center font-mono text-xs outline-none"
              />
              <button onClick={handleScanOriginalInvoice} className="erp-btn min-h-[24px] px-2 text-[11px]">تحميل</button>
            </div>
          )}

          <button
            onClick={() => currentId > 0 && setShowDeleteModal(true)}
            disabled={currentId <= 0}
            className="erp-btn h-8 px-2 text-xs text-red-700 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>حذف</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {vis.showTimeClock && (
            <div className="flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
              <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="h-6 bg-transparent font-mono text-xs outline-none" />
              <span className="font-mono opacity-75">{liveTime}</span>
            </div>
          )}

          {vis.showCameraBtn && (
            <button onClick={() => setShowCameraModal(true)} className="erp-btn h-8 px-2 text-xs" title="مسح بالكاميرا / الموبايل">
              <Camera className="h-3.5 w-3.5 text-sky-700" />
              <span>كاميرا</span>
            </button>
          )}

          <CustomActionBtn buttons={btns} roleVariant="print" onClick={() => { setPreviewInvoiceObj(null); setShowPreview(true); }} className="min-h-[30px] px-2.5 text-xs">
            <Printer className="h-3.5 w-3.5" />
            <span>طباعة (F10)</span>
          </CustomActionBtn>

          {vis.showPdfBtn && (
            <button onClick={handleExportPdf} className="erp-btn h-8 px-2 text-xs" title="تصدير PDF">
              <FileDown className="h-3.5 w-3.5 text-red-600" />
              <span>PDF</span>
            </button>
          )}

          {vis.showWhatsappBtn && (
            <button onClick={handleSendWhatsApp} className="erp-btn h-8 border-emerald-600 bg-emerald-50 px-2 text-xs text-emerald-800 hover:bg-emerald-100">
              <MessageCircle className="h-3.5 w-3.5" />
              <span>واتساب</span>
            </button>
          )}
        </div>
      </div>

      {/* ===== 2. THREE INVOICE DATA CARDS ===== */}
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
        {/* Card 1: Customer / Supplier */}
        <div className="erp-surface flex flex-col justify-between gap-2 rounded border p-2.5 text-xs">
          <div className="flex items-center justify-between font-bold text-[var(--erp-accent)]">
            <span>{isPurchase ? 'بيانات المورد' : 'بيانات العميل'}</span>
            <span className="font-mono text-[11px] opacity-80">{activePartner?.code}</span>
          </div>
          <div className="flex items-center gap-1">
            <select value={partnerId} onChange={(e) => setPartnerId(Number(e.target.value))} className="erp-input flex-1 font-bold">
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button onClick={() => setShowCustomerSearch(true)} className="erp-btn h-8 w-8 px-0" title="بحث متقدم (F4)">
              <Search className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setShowPartnerAdd((v) => !v)} className="erp-btn h-8 w-8 px-0" title="إضافة سريعة">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          {showPartnerAdd && (
            <div className="flex gap-1">
              <input value={newPartnerName} onChange={(e) => setNewPartnerName(e.target.value)} placeholder="اسم العميل الجديد..." className="erp-input flex-1" />
              <button
                onClick={() => {
                  if (!newPartnerName.trim()) return;
                  const id = onQuickAddPartner(newPartnerName.trim(), isPurchase ? 'Supplier' : 'Customer');
                  setPartnerId(id);
                  setNewPartnerName('');
                  setShowPartnerAdd(false);
                }}
                className="erp-btn erp-btn-primary h-8"
              >
                حفظ
              </button>
            </div>
          )}
          {vis.showPrevBalance && (
            <div
              style={{ backgroundColor: prevBalance > 0 ? '#FEE2E2' : prevBalance < 0 ? '#DCFCE7' : col.prevBalance.bg, color: prevBalance > 0 ? '#991B1B' : prevBalance < 0 ? '#14532D' : col.prevBalance.text }}
              className="grid grid-cols-2 rounded border border-current/25 px-2 py-1 text-center font-bold"
            >
              <div>السابق: <span className="font-mono tabular-nums">{formatMoney(prevBalance)}</span></div>
              <div>الحالي: <span className="font-mono tabular-nums">{formatMoney(projectedBalance)}</span></div>
            </div>
          )}
        </div>

        {/* Card 2: Payment Type & Price Tier */}
        <div className="erp-surface flex flex-col justify-between gap-2 rounded border p-2.5 text-xs">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setPaymentMethod('نقدي')}
              className={`erp-btn min-h-[28px] ${paymentMethod !== 'آجل' ? 'erp-btn-primary' : ''}`}
            >
              نقدي
            </button>
            <button
              onClick={() => setPaymentMethod('آجل')}
              className={`erp-btn min-h-[28px] ${paymentMethod === 'آجل' ? 'border-amber-600 bg-amber-600 text-white' : ''}`}
            >
              آجل
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="erp-input font-bold">
              <option value="نقدي">نقدي</option>
              <option value="آجل">آجل</option>
              <option value="أقساط">أقساط</option>
              <option value="محفظة إلكترونية">محفظة إلكترونية</option>
              <option value="بطاقة بنكية">بطاقة بنكية</option>
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="شيك">شيك</option>
            </select>
            <select value={priceTier} onChange={(e) => setPriceTier(e.target.value as PriceTier)} className="erp-input font-bold">
              <option value="قطاعي">قطاعي</option>
              <option value="نصف جملة">نصف جملة</option>
              <option value="جملة">جملة</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select value={cashAccountId} onChange={(e) => setCashAccountId(Number(e.target.value))} className="erp-input">
              {db.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={warehouseId} onChange={(e) => setWarehouseId(Number(e.target.value))} className="erp-input">
              {db.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
        </div>

        {/* Card 3: Digital Total, Paid & Remaining */}
        <div className="erp-surface grid grid-cols-3 gap-1.5 rounded border p-2 text-center">
          <div style={{ backgroundColor: col.net.bg, color: col.net.text }} className="flex flex-col justify-center rounded px-2 py-1">
            <span className="text-[10.5px] font-bold opacity-90">الإجمالي</span>
            <span className="font-mono text-lg font-extrabold leading-tight tabular-nums">{formatMoney(totals.grandTotal)}</span>
          </div>
          <div style={{ backgroundColor: col.paid.bg, color: col.paid.text }} className="flex flex-col justify-center rounded px-2 py-1">
            <span className="text-[10.5px] font-bold">المدفوع</span>
            <input
              type="number"
              value={paidInput}
              placeholder={formatMoney(paymentMethod === 'آجل' ? 0 : totals.grandTotal)}
              onChange={(e) => setPaidInput(e.target.value)}
              style={{ color: col.paid.text }}
              className="mx-auto mt-0.5 h-7 w-full border-b border-current/40 bg-transparent text-center font-mono text-base font-extrabold tabular-nums outline-none"
            />
          </div>
          <div style={{ backgroundColor: col.remaining.bg, color: col.remaining.text }} className="flex flex-col justify-center rounded px-2 py-1">
            <span className="text-[10.5px] font-bold">{excess > 0 ? 'الفكة/الزائد' : 'المتبقي'}</span>
            <span className="font-mono text-lg font-extrabold leading-tight tabular-nums">
              {formatMoney(excess > 0 ? excess : remaining)}
            </span>
          </div>
        </div>
      </div>

      {/* ===== 3. ITEM SEARCH BAR & QUICK TOOLS ===== */}
      <div className="erp-surface flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5">
        <div className="relative z-20 min-w-[240px] flex-1 max-w-lg">
          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" />
          <input
            value={searchQuery}
            onFocus={() => searchQuery.trim() && setShowDropdown(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowDropdown(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (autocompleteMatches.length === 1) {
                  setUnitModalItem(autocompleteMatches[0]);
                  setShowDropdown(false);
                } else if (/^\d{4,}$/.test(searchQuery.trim())) {
                  handleBarcodeScanned(searchQuery.trim());
                  setSearchQuery('');
                  setShowDropdown(false);
                } else if (autocompleteMatches.length > 0) {
                  setUnitModalItem(autocompleteMatches[0]);
                  setShowDropdown(false);
                }
              } else if (e.key === 'Escape') {
                setShowDropdown(false);
              }
            }}
            placeholder="امسح الباركود (USB / ميزان إلكتروني) أو اكتب اسم الصنف..."
            className="erp-input h-8 w-full pr-8"
          />
          {showDropdown && searchQuery.trim().length > 0 && (
            <div className="erp-surface absolute right-0 top-full z-40 mt-1 max-h-72 w-full overflow-auto rounded border-2 shadow-xl" style={{ borderColor: 'var(--erp-accent)' }}>
              {autocompleteMatches.length === 0 ? (
                <div className="p-3 text-center text-xs opacity-70">لا توجد أصناف مطابقة</div>
              ) : (
                autocompleteMatches.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => { setUnitModalItem(it); setShowDropdown(false); }}
                    className="flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-xs hover:bg-[var(--erp-row-active)] hover:text-[var(--erp-row-active-text)]"
                    style={{ borderColor: 'var(--erp-border)' }}
                  >
                    <span className="font-bold">{it.name}</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      قطعة {formatMoney(it.retailPrice)} · دستة {formatMoney(it.dozenPrice)} · ({it.stockQty})
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {vis.showQuickAddItemBtn && (
            <button onClick={() => setShowQuickAddItem(true)} className="erp-btn h-8 text-xs">
              <Plus className="h-3.5 w-3.5" /><span>صنف جديد (F8)</span>
            </button>
          )}
          <button onClick={() => setShowFloatingItems(true)} className="erp-btn h-8 text-xs">
            <LayoutGrid className="h-3.5 w-3.5" /><span>بحث أصناف (F3)</span>
          </button>
          {vis.showPriceCheckBtn && (
            <button onClick={() => setShowPriceCheck(true)} className="erp-btn h-8 text-xs">
              <Tag className="h-3.5 w-3.5" /><span>استعلام سعر (F1)</span>
            </button>
          )}
          <button onClick={() => { setPreviewInvoiceObj(null); setShowPreview(true); }} className="erp-btn h-8 text-xs">
            <Eye className="h-3.5 w-3.5" /><span>معاينة (F7)</span>
          </button>
          {lastAutosaveLabel && (
            <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
              حفظ تلقائي {lastAutosaveLabel}
            </span>
          )}
        </div>
      </div>

      {/* ===== 4. MAIN GRID + QUICK ITEMS PANEL ===== */}
      <div className="flex min-h-0 flex-1 gap-2 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-hidden">
          <div className="erp-surface min-h-[150px] flex-1 overflow-auto rounded border">
            <table className="erp-grid">
              <thead>
                <tr>
                  <th className="w-9">م</th>
                  <th className="min-w-[190px]">الصنف</th>
                  <th className="w-20">الكمية</th>
                  <th className="w-28">الوحدة</th>
                  <th className="w-24">السعر</th>
                  <th className="w-24">الإجمالي</th>
                  {vis.showDiscount && <th className="w-16">خصم%</th>}
                  {vis.showDiscount && <th className="w-20">خصم</th>}
                  <th className="w-24">الصافي</th>
                  <th className="w-16">الرصيد</th>
                  <th className="w-9">×</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => {
                  const sub = line.qty * line.unitPrice;
                  const net = Math.max(0, sub - line.discountValue + line.additionValue);
                  const item = db.items.find((x) => x.id === line.itemId);
                  return (
                    <tr key={idx} onClick={() => setSelectedRow(idx)} className={selectedRow === idx ? 'erp-row-selected' : ''}>
                      <td className="font-mono">{idx + 1}</td>
                      <td>
                        <select
                          value={line.itemId}
                          onChange={(e) => {
                            const chosen = db.items.find((x) => x.id === Number(e.target.value));
                            if (chosen) setUnitModalItem(chosen);
                          }}
                          className="h-7 w-full border-0 bg-transparent outline-none"
                        >
                          <option value={0}>— اختر صنفاً —</option>
                          {db.items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={line.itemId ? line.qty : ''}
                          onChange={(e) => updateLine(idx, { qty: Math.max(0, Number(e.target.value) || 0) })}
                          className="h-7 w-full border-0 bg-transparent font-mono font-bold tabular-nums outline-none"
                        />
                      </td>
                      <td>
                        {line.itemId > 0 ? (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleRowUnit(idx); }}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-bold ${
                              line.unitName === 'دستة' ? 'border-emerald-600 bg-emerald-100 text-emerald-900' : 'border-sky-500 bg-sky-100 text-sky-900'
                            }`}
                          >
                            <ArrowLeftRight className="h-3 w-3" /><span>{line.unitName}</span>
                          </button>
                        ) : '—'}
                      </td>
                      <td>
                        <input
                          type="number"
                          value={line.itemId ? line.unitPrice : ''}
                          onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) || 0 })}
                          className="h-7 w-full border-0 bg-transparent font-mono tabular-nums outline-none"
                        />
                      </td>
                      <td className="font-mono tabular-nums">{line.itemId ? formatMoney(sub) : ''}</td>
                      {vis.showDiscount && (
                        <td>
                          <input
                            type="number"
                            value={line.itemId ? line.discountPercent : ''}
                            onChange={(e) => updateLine(idx, { discountPercent: Number(e.target.value) || 0 })}
                            className="h-7 w-full border-0 bg-transparent font-mono tabular-nums outline-none"
                          />
                        </td>
                      )}
                      {vis.showDiscount && (
                        <td>
                          <input
                            type="number"
                            value={line.itemId ? line.discountValue : ''}
                            onChange={(e) => updateLine(idx, { discountValue: Number(e.target.value) || 0 })}
                            className="h-7 w-full border-0 bg-transparent font-mono tabular-nums outline-none"
                          />
                        </td>
                      )}
                      <td className="font-mono font-bold tabular-nums">{line.itemId ? formatMoney(net) : ''}</td>
                      <td className="font-mono tabular-nums">{line.itemId ? (item?.stockQty ?? line.availableStock) : ''}</td>
                      <td>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setLines((prev) => {
                              pushUndo(prev);
                              return prev.length === 1 ? [createBlankLine(1)] : prev.filter((_, i) => i !== idx).map((l, i) => ({ ...l, lineNumber: i + 1 }));
                            });
                          }}
                          className="font-bold text-red-600"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {vis.showNotes && (
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setLines((p) => [...p, createBlankLine(p.length + 1)])} className="erp-btn h-8 text-xs">+ سطر جديد</button>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظات الفاتورة..." className="erp-input h-8 flex-1" />
              <div style={{ backgroundColor: col.total.bg, color: col.total.text }} className="rounded border px-3 py-1 font-mono text-xs font-bold">
                المجموع: {formatMoney(totals.subtotal)} · الكمية: {totals.qtyTotal}
              </div>
              {totals.vatValue > 0 && (
                <div className="rounded bg-amber-100 px-2.5 py-1 font-mono text-xs font-bold text-amber-900">
                  ضريبة {db.settings.vatPercent}%: {formatMoney(totals.vatValue)}
                </div>
              )}
              <select value={printFormat} onChange={(e) => setPrintFormat(e.target.value as InvoiceTemplateId)} className="erp-input h-8 w-24 text-xs">
                <option value="80mm">80mm</option>
                <option value="A5">A5</option>
                <option value="A4">A4</option>
                <option value="modern">مودرن</option>
                <option value="classic">كلاسيك</option>
              </select>
            </div>
          )}
        </div>

        {/* Left/Side Quick Items Panel (Categories + Cards/Table toggle) */}
        {vis.showQuickGrid && (
          <div className="erp-surface hidden w-[260px] shrink-0 flex-col overflow-hidden rounded border xl:flex">
            <div className="erp-section-header flex items-center justify-between px-2 py-1.5 text-xs font-bold">
              <span>الأصناف السريعة</span>
              <div className="flex gap-1">
                <button onClick={() => setQuickViewMode('cards')} className={`rounded p-0.5 ${quickViewMode === 'cards' ? 'bg-white/25' : ''}`} title="كروت"><Grid2x2 className="h-3.5 w-3.5" /></button>
                <button onClick={() => setQuickViewMode('table')} className={`rounded p-0.5 ${quickViewMode === 'table' ? 'bg-white/25' : ''}`} title="جدول"><List className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-1 border-b p-1.5" style={{ borderColor: 'var(--erp-border)' }}>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setQuickCat(c)}
                  className={`rounded px-2 py-0.5 text-[10.5px] font-bold ${quickCat === c ? 'bg-[var(--erp-accent)] text-white' : 'bg-[var(--erp-surface-alt)] opacity-80 hover:opacity-100'}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-auto p-1.5">
              {quickViewMode === 'cards' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {sideQuickItems.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => setUnitModalItem(it)}
                      className="flex flex-col items-center justify-center rounded border p-2 text-center text-[11px] font-bold transition-colors hover:border-[var(--erp-accent)] hover:bg-[var(--erp-accent-soft)]"
                      style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}
                    >
                      <span className="line-clamp-2 leading-tight">{it.name}</span>
                      <span className="mt-1 font-mono text-[10.5px] text-[var(--erp-accent)] tabular-nums">{formatMoney(it.retailPrice)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <table className="erp-grid text-[11px]">
                  <thead><tr><th>الصنف</th><th>السعر</th></tr></thead>
                  <tbody>
                    {sideQuickItems.map((it) => (
                      <tr key={it.id} onClick={() => setUnitModalItem(it)} className="cursor-pointer hover:bg-[var(--erp-row-active)]">
                        <td className="font-semibold">{it.name}</td>
                        <td className="font-mono font-bold">{formatMoney(it.retailPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ===== 5. SIX MAIN BOTTOM ACTION BUTTONS ===== */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
        <CustomActionBtn buttons={btns} roleVariant="secondary" onClick={resetForm}>
          <FilePlus2 className="h-4 w-4" />
          <span>فاتورة جديدة (F2)</span>
        </CustomActionBtn>
        <CustomActionBtn buttons={btns} roleVariant="save" onClick={() => handleSave('Posted')}>
          <Save className="h-4 w-4" />
          <span>حفظ الفاتورة (F9)</span>
        </CustomActionBtn>
        <CustomActionBtn buttons={btns} roleVariant="print" onClick={() => setShowSalesLog(true)}>
          <History className="h-4 w-4" />
          <span>سجل المبيعات</span>
        </CustomActionBtn>
        <CustomActionBtn buttons={btns} roleVariant="danger" onClick={resetForm}>
          <Ban className="h-4 w-4" />
          <span>إلغاء الفاتورة</span>
        </CustomActionBtn>
        {vis.showHoldBtn && (
          <>
            <CustomActionBtn buttons={btns} roleVariant="hold" onClick={() => handleSave('Held')}>
              <PauseCircle className="h-4 w-4" />
              <span>تعليق (Ctrl+D)</span>
            </CustomActionBtn>
            <CustomActionBtn buttons={btns} roleVariant="secondary" onClick={() => setShowHeldModal(true)}>
              <FolderOpen className="h-4 w-4" />
              <span>المعلقة ({heldInvoices.length + (autoDraft ? 1 : 0)})</span>
            </CustomActionBtn>
          </>
        )}
        <button onClick={onCloseTab} className="erp-btn min-h-[34px]">
          <X className="h-3.5 w-3.5" />
          <span>إغلاق</span>
        </button>
      </div>

      {/* ===== MODALS ===== */}
      {unitModalItem && (
        <UnitChoiceModal item={unitModalItem} onSelect={(u) => addItemWithUnit(unitModalItem, u)} onCancel={() => setUnitModalItem(null)} />
      )}
      {showFloatingItems && (
        <QuickItemsFloatingModal
          items={db.items}
          onAddItem={(it) => setUnitModalItem(it)}
          onUpdateItem={(it) => { onSaveItem(it); notify(`تم تحديث الصنف (${it.name})`, 'success'); }}
          onClose={() => setShowFloatingItems(false)}
        />
      )}
      {showCameraModal && (
        <CameraBarcodeModal onScan={(code) => { handleBarcodeScanned(code); setShowCameraModal(false); }} onClose={() => setShowCameraModal(false)} />
      )}
      {showDeleteModal && (
        <SafeDeleteInvoiceModal
          invoiceNumber={invoiceNumber}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={(reason) => {
            onDeleteInvoice(currentId, reason);
            setShowDeleteModal(false);
            notify(`تم الحذف الآمن للفاتورة ${invoiceNumber} وتسجيل السبب`, 'info');
            resetForm();
          }}
        />
      )}
      {showCustomerSearch && (
        <CustomerSearchModal partners={partners} onSelect={(id) => setPartnerId(id)} onClose={() => setShowCustomerSearch(false)} />
      )}
      {showPriceCheck && (
        <PriceCheckModal items={db.items} onAddToInvoice={(it) => setUnitModalItem(it)} onClose={() => setShowPriceCheck(false)} />
      )}
      {showQuickAddItem && (
        <QuickAddItemModal
          existingItems={db.items}
          onSave={(it) => { onSaveItem(it); notify(`تمت إضافة الصنف الجديد: ${it.name}`, 'success'); }}
          onClose={() => setShowQuickAddItem(false)}
        />
      )}
      {showHeldModal && (
        <HeldInvoicesModal
          heldInvoices={heldInvoices}
          autoDraft={autoDraft}
          onResume={(inv, isAuto) => {
            loadInvoice(inv);
            if (isAuto) {
              clearAutoDraft(invoiceType);
              setAutoDraft(null);
            }
            notify(`تم استكمال المسودة ${inv.invoiceNumber}`, 'success');
          }}
          onDiscardAutoDraft={() => {
            clearAutoDraft(invoiceType);
            setAutoDraft(null);
          }}
          onClose={() => setShowHeldModal(false)}
        />
      )}
      {showSalesLog && (
        <SalesLogModal
          invoices={db.invoices}
          deletedLog={db.deletedInvoicesLog || []}
          activityLog={db.activityLog || []}
          onLoadInvoice={(inv) => loadInvoice(inv)}
          onPrintInvoice={(inv) => { setPreviewInvoiceObj(inv); setShowPreview(true); }}
          onClose={() => setShowSalesLog(false)}
        />
      )}
      {welcomeCustomerName && (
        <WelcomeCustomerModal customerName={welcomeCustomerName} config={db.settings.welcomeMessage} onClose={() => setWelcomeCustomerName(null)} />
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
            const isFirst = onSaveInvoice({ ...overpaymentPending, overpaymentAction: action });
            notify(
              action === 'cashChange'
                ? 'تم الحفظ وتسليم الباقي نقداً للعميل'
                : action === 'deductPrevious'
                  ? 'تم الحفظ وتنزيل الباقي من حساب العميل السابق'
                  : 'تم الحفظ وإضافة الباقي كرصيد دائن للعميل',
              'success'
            );
            if (isFirst && db.settings.welcomeMessage.enabled) setWelcomeCustomerName(overpaymentPending.partnerName);
            setOverpaymentPending(null);
            resetForm();
          }}
        />
      )}
      {showPreview && (
        <PrintPreviewModal
          settings={db.settings}
          invoice={previewInvoiceObj ?? buildInvoiceObject('Posted')}
          format={printFormat}
          onClose={() => { setShowPreview(false); setPreviewInvoiceObj(null); }}
        />
      )}
      {showInstallmentModal && pendingInvoice && (
        <InstallmentSetupModal
          invoiceTotal={pendingInvoice.grandTotal}
          initialPaid={parsedPaid}
          customerName={pendingInvoice.partnerName}
          onCancel={() => { setShowInstallmentModal(false); setPendingInvoice(null); }}
          onConfirm={(instData) => {
            onSaveInvoice(
              {
                ...pendingInvoice,
                paidAmount: instData.downPayment,
                remainingAmount: Math.max(0, pendingInvoice.grandTotal - instData.downPayment),
              },
              instData
            );
            setShowInstallmentModal(false);
            setPendingInvoice(null);
            notify(`تم حفظ الفاتورة وإنشاء عقد التقسيط (${instData.monthsCount} قسط)`, 'success');
            resetForm();
          }}
        />
      )}
    </div>
  );
}
