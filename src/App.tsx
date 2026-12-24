import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Barcode,
  Users,
  CalendarClock,
  Wallet,
  ShoppingCart,
  BarChart3,
  ShieldCheck,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Headphones,
  Package,
  ClipboardCheck,
  Settings,
  AlertTriangle,
  LogOut,
  Download,
  Home,
  Maximize2,
  Minimize2,
  Lock,
  Menu,
} from 'lucide-react';
import { ErpDatabase, Invoice, Item, Partner, StockAdjustment, StoreSettings, Voucher, WorkspaceTab } from './types/erp';
import {
  addStockAdjustment,
  addVoucher,
  applyInvoiceSave,
  createAutoBackupSnapshot,
  createInstallmentContract,
  deleteInvoiceById,
  loadDatabase,
  payInstallmentSchedule,
  saveDatabase,
  todayIso,
} from './data/erpStore';
import { applySettingsToDocument, getMenuAnimClass, hexToRgba } from './utils/themes';
import { evaluateLicenseSync, generateBrowserMachineCode } from './utils/licensing';
import { PROJECT_ARTIFACT_FILES } from './data/projectArtifacts';
import { SplashScreen } from './components/SplashScreen';
import { HomeDashboardView } from './components/HomeDashboardView';
import { SettingsView } from './components/SettingsView';
import { InvoiceView } from './components/InvoiceView';
import { BarcodePrinterView, ItemsView, ShortageReportView, StocktakingView } from './components/ItemsView';
import { InstallmentsView } from './components/InstallmentsView';
import { PartnersView } from './components/PartnersView';
import { VouchersView } from './components/VouchersView';
import { PosView } from './components/PosView';
import { ReportsView } from './components/ReportsView';
import { KeygenAndFilesView, SupportSettingsView } from './components/SupportSettingsView';
import { ActivationModal } from './components/Modals';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [db, setDb] = useState<ErpDatabase>(() => loadDatabase());
  const [tabs, setTabs] = useState<WorkspaceTab[]>([
    { id: 'home', title: 'الرئيسية', kind: 'home' },
    { id: 'sales-1', title: 'مبيعات 1', kind: 'sales' },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('sales-1');
  const [salesCounter, setSalesCounter] = useState(2);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showActivation, setShowActivation] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'success' | 'warn' } | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // دالة ثابتة لإغلاق شاشة الترحيب (مرجعها لا يتغيّر بين مرات الرسم)
  const finishSplash = useCallback(() => setShowSplash(false), []);

  // ضمانة نهائية: لو شاشة الترحيب تأخرت لأي سبب، البرنامج يفتح تلقائياً بعد 2.5 ثانية
  useEffect(() => {
    const guard = setTimeout(finishSplash, 2500);
    return () => clearTimeout(guard);
  }, [finishSplash]);

  // Apply live theme, dark mode, Arabic font, size, weight & button styles instantly
  useEffect(() => {
    applySettingsToDocument(db.settings);
  }, [db.settings]);

  // Persist DB to localStorage
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Auto-backup on browser close / unload into rolling 30-backup archive
  useEffect(() => {
    const onUnload = () => {
      createAutoBackupSnapshot(db);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [db]);

  // Compute machine code once on boot
  useEffect(() => {
    let active = true;
    generateBrowserMachineCode().then((code) => {
      if (!active) return;
      setDb((prev) =>
        prev.license.machineCode === code ? prev : { ...prev, license: { ...prev.license, machineCode: code } }
      );
    });
    return () => { active = false; };
  }, []);

  // Live digital clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const notify = useCallback((msg: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3400);
  }, []);

  const licStatus = useMemo(() => evaluateLicenseSync(db.license), [db.license]);

  const alerts = useMemo(() => {
    const today = todayIso();
    return {
      lowStock: db.items.filter((i) => i.isActive && i.stockQty <= i.minStockAlert).length,
      dueToday: db.installmentSchedules.filter((s) => s.status !== 'Paid' && s.dueDate === today).length,
      overdue: db.installmentSchedules.filter((s) => s.status !== 'Paid' && s.dueDate < today).length,
    };
  }, [db.items, db.installmentSchedules]);

  const clockStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const gregorianStr = now.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const hijriStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch {
      return '';
    }
  }, [now]);

  const openTab = (kind: WorkspaceTab['kind'], title: string, allowDuplicate = false) => {
    setOpenMenu(null);
    setDrawerOpen(false);
    if (!allowDuplicate) {
      const existing = tabs.find((t) => t.kind === kind);
      if (existing) {
        setActiveTabId(existing.id);
        return;
      }
    }
    const id = allowDuplicate ? `${kind}-${salesCounter}` : kind;
    if (allowDuplicate) setSalesCounter((n) => n + 1);
    setTabs((prev) => [...prev, { id, title, kind }]);
    setActiveTabId(id);
  };

  const closeTab = (id: string) => {
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (activeTabId === id) setActiveTabId(next[next.length - 1]?.id ?? '');
      return next;
    });
  };

  const toggleWindowMode = () => {
    const nextMode = db.settings.windowMode === 'fullscreen' ? 'centered' : 'fullscreen';
    setDb((prev) => ({ ...prev, settings: { ...prev.settings, windowMode: nextMode } }));
    if (nextMode === 'fullscreen' && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (nextMode === 'centered' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    notify(nextMode === 'fullscreen' ? 'وضع ملء الشاشة مفعّل' : 'وضع النافذة المتمركزة المقفولة مفعّل', 'info');
  };

  const runAutoBackup = (downloadFile = false) => {
    const snap = createAutoBackupSnapshot(db);
    if (downloadFile) {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = snap.fileName;
      a.click();
      URL.revokeObjectURL(url);
    }
    notify(`تم حفظ النسخة الاحتياطية التلقائية (${snap.fileName})`, 'success');
  };

  const handleSaveInvoice = (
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
  ): boolean => {
    const isFirst =
      invoice.invoiceType === 'Sales' &&
      invoice.status === 'Posted' &&
      invoice.partnerId !== 1 &&
      !db.invoices.some((i) => i.invoiceType === 'Sales' && i.status === 'Posted' && i.partnerId === invoice.partnerId && i.id !== invoice.id);

    setDb((prev) => {
      const { db: afterInv, saved } = applyInvoiceSave(prev, invoice);
      if (!installmentData) return afterInv;
      const partner = afterInv.partners.find((p) => p.id === saved.partnerId);
      return createInstallmentContract(afterInv, {
        invoiceId: saved.id,
        invoiceNumber: saved.invoiceNumber,
        partnerId: saved.partnerId,
        customerName: partner?.name ?? saved.partnerName,
        customerPhone: partner?.phone ?? '',
        totalInvoiceAmount: saved.grandTotal,
        ...installmentData,
      });
    });

    return isFirst;
  };

  const handleSaveItem = (item: Item) => {
    setDb((prev) => {
      if (item.id > 0) {
        return { ...prev, items: prev.items.map((x) => (x.id === item.id ? item : x)) };
      }
      const nextId = prev.items.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      return { ...prev, items: [{ ...item, id: nextId }, ...prev.items] };
    });
  };

  const handleSavePartner = (partner: Partner) => {
    setDb((prev) => {
      if (partner.id > 0) {
        return { ...prev, partners: prev.partners.map((x) => (x.id === partner.id ? partner : x)) };
      }
      const nextId = prev.partners.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      return { ...prev, partners: [...prev.partners, { ...partner, id: nextId }] };
    });
  };

  const handleQuickAddPartner = (name: string, type: 'Customer' | 'Supplier'): number => {
    const nextId = db.partners.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    const prefix = type === 'Supplier' ? 'S' : 'C';
    const created: Partner = {
      id: nextId,
      code: `${prefix}-${String(nextId).padStart(3, '0')}`,
      name,
      partnerType: type,
      phone: '',
      address: '',
      openingBalance: 0,
      currentBalance: 0,
      creditLimit: 0,
      notes: '',
      createdAt: todayIso(),
    };
    setDb((prev) => ({ ...prev, partners: [...prev.partners, created] }));
    return nextId;
  };

  const handleDownloadFile = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    notify(`تم تنزيل ${fileName}`, 'success');
  };

  const menuDefs: Array<{ label: string; items?: Array<{ label: string; onClick: () => void }>; onClick?: () => void }> = [
    {
      label: 'ملف',
      items: [
        { label: 'الشاشة الرئيسية (Windows 11)', onClick: () => openTab('home', 'الرئيسية') },
        { label: 'الإعدادات والمظهر (8 تبويبات)', onClick: () => openTab('settings', 'الإعدادات والمظهر') },
        { label: 'قفل الشاشة الآن', onClick: () => { setOpenMenu(null); setIsLocked(true); } },
        { label: 'نسخ احتياطي الآن', onClick: () => { setOpenMenu(null); runAutoBackup(true); } },
        { label: 'ملفات .NET / Keygen', onClick: () => openTab('projectFiles', 'ملفات المشروع وKeygen') },
      ],
    },
    {
      label: 'بطاقات',
      items: [
        { label: 'بطاقة صنف (قطعة / دستة)', onClick: () => openTab('items', 'بطاقة صنف') },
        { label: 'بطاقة عميل / مورد', onClick: () => openTab('partners', 'كشف حساب') },
      ],
    },
    {
      label: 'فواتير',
      items: [
        { label: 'فاتورة مبيعات (F2)', onClick: () => openTab('sales', `مبيعات ${salesCounter}`, true) },
        { label: 'مرتجع مبيعات', onClick: () => openTab('salesReturn', 'مرتجع مبيعات', true) },
        { label: 'فاتورة مشتريات', onClick: () => openTab('purchase', 'مشتريات', true) },
        { label: 'مرتجع مشتريات', onClick: () => openTab('purchaseReturn', 'مرتجع مشتريات', true) },
      ],
    },
    { label: 'سندات', onClick: () => openTab('vouchers', 'السندات والمصروفات') },
    {
      label: 'أصناف',
      items: [
        { label: 'دليل الأصناف', onClick: () => openTab('items', 'بطاقة صنف') },
        { label: 'كشف النواقص وحد الطلب', onClick: () => openTab('shortages', 'كشف النواقص') },
        { label: 'مولد وطباعة الباركود', onClick: () => openTab('barcode', 'مولد الباركود') },
        { label: 'جرد المخزن والتوالف', onClick: () => openTab('stocktaking', 'جرد المخزن') },
      ],
    },
    { label: 'عملاء وموردين', onClick: () => openTab('partners', 'كشف حساب') },
    { label: 'تقسيط', onClick: () => openTab('installments', 'الأقساط المستحقة') },
    { label: 'كاشير POS', onClick: () => openTab('pos', 'كاشير POS') },
    { label: 'تقارير', onClick: () => openTab('reports', 'التقارير') },
    { label: 'الإعدادات', onClick: () => openTab('settings', 'الإعدادات والمظهر') },
    {
      label: 'الدعم والتفعيل',
      items: [
        { label: 'تفعيل البرنامج (Activation)', onClick: () => { setOpenMenu(null); setShowActivation(true); } },
        { label: 'الدعم الفني والنسخ الاحتياطي', onClick: () => openTab('support', 'الدعم الفني') },
      ],
    },
  ];

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;
  const mh = db.settings.menuHome;
  const isCentered = db.settings.windowMode === 'centered';

  return (
    <div
      className={`flex h-screen items-center justify-center overflow-hidden ${isCentered ? 'bg-slate-900/90 p-3' : ''}`}
      onClick={() => openMenu && setOpenMenu(null)}
    >
      <div
        className={`flex h-full w-full flex-col overflow-hidden ${
          isCentered ? 'max-h-[96vh] max-w-[1360px] rounded-xl border-2 border-slate-500/60 shadow-2xl' : ''
        }`}
        style={{ backgroundColor: 'var(--erp-bg)', color: 'var(--erp-text)' }}
      >
        {/* شاشة البداية السريعة (تغلق تلقائياً بعد ~1.2 ثانية أو بالضغط عليها) */}
        {showSplash && (
          <SplashScreen
            storeName={db.settings.storeName}
            logoDataUrl={db.settings.logoDataUrl}
            onFinish={finishSplash}
          />
        )}

        {/* Lock Screen Overlay */}
        {isLocked && (
          <div
            className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-4 bg-slate-950/90 p-6 text-white backdrop-blur-md"
            style={
              db.settings.lockBgDataUrl
                ? {
                    backgroundImage: `linear-gradient(rgba(15,23,42,0.58), rgba(15,23,42,0.58)), url(${db.settings.lockBgDataUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : undefined
            }
          >
            <Lock className="h-14 w-14 text-cyan-300" />
            <div className="font-mono text-4xl font-bold tracking-wider">{clockStr}</div>
            <div className="text-base opacity-90">{db.settings.storeName} — الشاشة مقفولة</div>
            <button onClick={() => setIsLocked(false)} className="erp-btn erp-btn-primary h-11 px-8 text-sm">
              فتح القفل والمتابعة
            </button>
          </div>
        )}

        {/* Floating Windows 11 Style Quick Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] flex bg-slate-950/35" onClick={() => setDrawerOpen(false)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex h-full w-72 flex-col gap-2 overflow-y-auto border-l border-white/25 p-4 shadow-2xl backdrop-blur-xl ${getMenuAnimClass(mh.menuAnimation)}`}
              style={{
                backgroundColor: hexToRgba(mh.menuBg, mh.menuOpacity / 100),
                color: mh.menuText,
              }}
            >
              <div className="mb-2 flex items-center justify-between border-b border-current/15 pb-2">
                <span className="font-extrabold">{db.settings.storeName}</span>
                <button onClick={() => setDrawerOpen(false)}><X className="h-4 w-4" /></button>
              </div>
              {[
                { label: 'الرئيسية', kind: 'home' as const, icon: Home },
                { label: 'فاتورة مبيعات', kind: 'sales' as const, icon: FileText, dup: true },
                { label: 'كاشير POS', kind: 'pos' as const, icon: ShoppingCart },
                { label: 'الأصناف والمخزون', kind: 'items' as const, icon: Package },
                { label: 'كشف النواقص', kind: 'shortages' as const, icon: AlertTriangle },
                { label: 'الباركود', kind: 'barcode' as const, icon: Barcode },
                { label: 'العملاء والموردين', kind: 'partners' as const, icon: Users },
                { label: 'الأقساط', kind: 'installments' as const, icon: CalendarClock },
                { label: 'السندات والصندوق', kind: 'vouchers' as const, icon: Wallet },
                { label: 'التقارير', kind: 'reports' as const, icon: BarChart3 },
                { label: 'الإعدادات والمظهر', kind: 'settings' as const, icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab?.kind === item.kind;
                return (
                  <button
                    key={item.label}
                    onClick={() => openTab(item.kind, item.label, item.dup)}
                    style={{
                      backgroundColor: active ? mh.menuBtnActiveBg : mh.menuBtnBg,
                      color: active ? '#FFFFFF' : mh.menuBtnText,
                    }}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-bold transition-transform hover:scale-[1.02]"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1. Top Title Bar */}
        <header className="no-print erp-header-bar flex items-center justify-between gap-3 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <button onClick={() => setDrawerOpen(true)} className="rounded border border-white/25 bg-white/10 p-1 text-white hover:bg-white/20" title="القائمة العائمة">
              <Menu className="h-4 w-4" />
            </button>
            {db.settings.showLogoInHeader && db.settings.logoDataUrl && (
              <img src={db.settings.logoDataUrl} alt="logo" className="h-7 w-7 rounded bg-white object-contain p-0.5" />
            )}
            <span className="shrink-0 whitespace-nowrap text-sm font-bold">{db.settings.storeName || 'التاجر برو - AL-TAJER PRO'}</span>
            <span className="hidden text-cyan-200 sm:inline">|</span>
            <span className="hidden whitespace-nowrap text-cyan-100 md:inline">السنة المالية: {db.settings.fiscalYear}</span>
            <span className="hidden text-cyan-200 lg:inline">|</span>
            <span className="hidden whitespace-nowrap text-cyan-100 lg:inline">{db.settings.activeUser}</span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => openTab('shortages', 'كشف النواقص')}
              className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-bold text-white ${
                alerts.lowStock > 0 ? 'bg-red-600' : 'bg-emerald-700'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>النواقص: {alerts.lowStock}</span>
            </button>

            <button onClick={toggleWindowMode} className="inline-flex h-6 items-center gap-1 rounded border border-white/30 bg-white/10 px-2 text-[11px] text-white hover:bg-white/20" title={isCentered ? 'ملء الشاشة' : 'نافذة متمركزة مقفولة'}>
              {isCentered ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
              <span className="hidden sm:inline">{isCentered ? 'ملء الشاشة' : 'مقفل متمركز'}</span>
            </button>

            <button onClick={() => setIsLocked(true)} className="inline-flex h-6 items-center gap-1 rounded border border-white/30 bg-white/10 px-2 text-[11px] text-white hover:bg-white/20" title="قفل الشاشة">
              <Lock className="h-3 w-3" />
            </button>

            <button
              onClick={() => setShowActivation(true)}
              style={{ backgroundColor: licStatus.badgeColor }}
              className="whitespace-nowrap rounded px-2.5 py-0.5 text-[11px] font-bold text-white"
            >
              {licStatus.badgeText}
            </button>

            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded border border-white/30 bg-white/10 px-2 text-[11px] text-white hover:bg-white/20"
            >
              {sidebarOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>

        {/* 2. Classic Horizontal Menu Strip */}
        <nav
          className="no-print erp-surface relative z-30 flex flex-wrap items-center justify-center gap-0.5 border-b px-2 py-0.5 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {menuDefs.map((m) => (
            <div key={m.label} className="relative">
              <button
                onClick={() => (m.items ? setOpenMenu((cur) => (cur === m.label ? null : m.label)) : m.onClick?.())}
                className={`whitespace-nowrap rounded-[2px] px-2.5 py-1 font-semibold transition-colors ${
                  openMenu === m.label ? 'bg-[var(--erp-row-active)] text-[var(--erp-row-active-text)]' : 'hover:bg-[var(--erp-accent-soft)]'
                }`}
              >
                {m.label}
              </button>
              {m.items && openMenu === m.label && (
                <div className="erp-surface absolute right-0 top-full z-40 mt-0.5 min-w-[230px] rounded border py-1 shadow-xl">
                  {m.items.map((sub) => (
                    <button
                      key={sub.label}
                      onClick={sub.onClick}
                      className="block w-full px-3 py-2 text-center text-xs hover:bg-[var(--erp-row-active)] hover:text-[var(--erp-row-active-text)]"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* 3. Quick-Access Toolbar */}
        <div className="no-print erp-toolbar-bg flex flex-wrap items-center justify-center gap-1 border-b px-2 py-1">
          {[
            { label: 'الرئيسية', icon: Home, onClick: () => openTab('home', 'الرئيسية') },
            { label: 'فاتورة مبيعات', icon: FileText, onClick: () => openTab('sales', `مبيعات ${salesCounter}`, true) },
            { label: 'الأصناف', icon: Package, onClick: () => openTab('items', 'بطاقة صنف') },
            { label: 'النواقص', icon: AlertTriangle, badge: alerts.lowStock, onClick: () => openTab('shortages', 'كشف النواقص') },
            { label: 'الباركود', icon: Barcode, onClick: () => openTab('barcode', 'مولد الباركود') },
            { label: 'العملاء', icon: Users, onClick: () => openTab('partners', 'كشف حساب') },
            { label: 'التقسيط', icon: CalendarClock, onClick: () => openTab('installments', 'الأقساط المستحقة') },
            { label: 'الصندوق', icon: Wallet, onClick: () => openTab('vouchers', 'السندات والمصروفات') },
            { label: 'كاشير POS', icon: ShoppingCart, onClick: () => openTab('pos', 'كاشير POS') },
            { label: 'الجرد', icon: ClipboardCheck, onClick: () => openTab('stocktaking', 'جرد المخزن') },
            { label: 'التقارير', icon: BarChart3, onClick: () => openTab('reports', 'التقارير') },
            { label: 'الإعدادات', icon: Settings, onClick: () => openTab('settings', 'الإعدادات والمظهر') },
            { label: 'الدعم', icon: Headphones, onClick: () => openTab('support', 'الدعم الفني') },
            { label: 'Keygen', icon: KeyRound, onClick: () => openTab('projectFiles', 'ملفات المشروع وKeygen') },
            { label: 'حفظ نسخة', icon: LogOut, onClick: () => runAutoBackup(true) },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                onClick={btn.onClick}
                className="relative flex min-w-[60px] flex-col items-center gap-0.5 rounded border border-transparent px-1.5 py-1 text-[10.5px] font-semibold transition-colors hover:border-[var(--erp-accent)] hover:bg-[var(--erp-accent-soft)] hover:text-[var(--erp-row-active-text)]"
              >
                <Icon className="h-4 w-4 text-[var(--erp-accent)]" />
                <span className="whitespace-nowrap">{btn.label}</span>
                {typeof btn.badge === 'number' && btn.badge > 0 && (
                  <span className="absolute left-0.5 top-0.5 rounded-full bg-red-600 px-1.5 font-mono text-[9.5px] font-bold text-white">
                    {btn.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 4. Main Workspace + Collapsible Left Sidebar */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Tabs Bar */}
            <div className="no-print erp-tabs-bg flex items-center gap-0.5 overflow-x-auto border-b px-1 pt-1">
              {tabs.map((t) => {
                const isActive = t.id === activeTabId;
                return (
                  <div
                    key={t.id}
                    onClick={() => setActiveTabId(t.id)}
                    style={isActive ? { backgroundColor: 'var(--erp-bg)', borderColor: 'var(--erp-border-strong)', color: 'var(--erp-accent)' } : undefined}
                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-t border border-b-0 px-3 py-1.5 text-xs font-bold transition-colors ${
                      isActive ? '' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <span className="whitespace-nowrap">{t.title}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}
                      className="rounded p-0.5 hover:bg-red-100 hover:text-red-700"
                      aria-label="إغلاق"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              {!activeTab || activeTab.kind === 'home' ? (
                <HomeDashboardView
                  db={db}
                  lowStockCount={alerts.lowStock}
                  overdueCount={alerts.overdue}
                  onOpenTab={openTab}
                />
              ) : activeTab.kind === 'sales' ? (
                <InvoiceView
                  key={activeTab.id}
                  db={db}
                  invoiceType="Sales"
                  onSaveInvoice={handleSaveInvoice}
                  onDeleteInvoice={(id, reason) => setDb((prev) => deleteInvoiceById(prev, id, reason))}
                  onSaveItem={handleSaveItem}
                  onQuickAddPartner={handleQuickAddPartner}
                  onCloseTab={() => closeTab(activeTab.id)}
                  notify={notify}
                />
              ) : activeTab.kind === 'salesReturn' ? (
                <InvoiceView
                  key={activeTab.id}
                  db={db}
                  invoiceType="SalesReturn"
                  onSaveInvoice={handleSaveInvoice}
                  onDeleteInvoice={(id, reason) => setDb((prev) => deleteInvoiceById(prev, id, reason))}
                  onSaveItem={handleSaveItem}
                  onQuickAddPartner={handleQuickAddPartner}
                  onCloseTab={() => closeTab(activeTab.id)}
                  notify={notify}
                />
              ) : activeTab.kind === 'purchase' ? (
                <InvoiceView
                  key={activeTab.id}
                  db={db}
                  invoiceType="Purchase"
                  onSaveInvoice={handleSaveInvoice}
                  onDeleteInvoice={(id, reason) => setDb((prev) => deleteInvoiceById(prev, id, reason))}
                  onSaveItem={handleSaveItem}
                  onQuickAddPartner={handleQuickAddPartner}
                  onCloseTab={() => closeTab(activeTab.id)}
                  notify={notify}
                />
              ) : activeTab.kind === 'purchaseReturn' ? (
                <InvoiceView
                  key={activeTab.id}
                  db={db}
                  invoiceType="PurchaseReturn"
                  onSaveInvoice={handleSaveInvoice}
                  onDeleteInvoice={(id, reason) => setDb((prev) => deleteInvoiceById(prev, id, reason))}
                  onSaveItem={handleSaveItem}
                  onQuickAddPartner={handleQuickAddPartner}
                  onCloseTab={() => closeTab(activeTab.id)}
                  notify={notify}
                />
              ) : activeTab.kind === 'items' ? (
                <ItemsView
                  db={db}
                  onSaveItem={handleSaveItem}
                  onDeleteItem={(id) => setDb((prev) => ({ ...prev, items: prev.items.map((x) => (x.id === id ? { ...x, isActive: false } : x)) }))}
                  notify={notify}
                />
              ) : activeTab.kind === 'shortages' ? (
                <ShortageReportView db={db} />
              ) : activeTab.kind === 'stocktaking' ? (
                <StocktakingView
                  db={db}
                  onAddAdjustment={(adj: Omit<StockAdjustment, 'id'>) => setDb((prev) => addStockAdjustment(prev, adj))}
                  notify={notify}
                />
              ) : activeTab.kind === 'barcode' ? (
                <BarcodePrinterView db={db} />
              ) : activeTab.kind === 'installments' ? (
                <InstallmentsView
                  db={db}
                  onPayInstallment={(id, amt, notes) => setDb((prev) => payInstallmentSchedule(prev, id, amt, notes))}
                  notify={notify}
                />
              ) : activeTab.kind === 'partners' ? (
                <PartnersView db={db} onSavePartner={handleSavePartner} notify={notify} />
              ) : activeTab.kind === 'vouchers' ? (
                <VouchersView
                  db={db}
                  onAddVoucher={(v: Omit<Voucher, 'id' | 'voucherNumber' | 'createdAt'>) => setDb((prev) => addVoucher(prev, v))}
                  notify={notify}
                />
              ) : activeTab.kind === 'pos' ? (
                <PosView db={db} onCheckout={(inv) => handleSaveInvoice(inv)} onSaveItem={handleSaveItem} notify={notify} />
              ) : activeTab.kind === 'reports' ? (
                <ReportsView db={db} />
              ) : activeTab.kind === 'settings' ? (
                <SettingsView
                  db={db}
                  onLiveSettingsChange={(settings: StoreSettings) => setDb((prev) => ({ ...prev, settings }))}
                  onSaveSettings={(settings: StoreSettings) => setDb((prev) => ({ ...prev, settings }))}
                  onRestoreDatabase={(next) => setDb(next)}
                  onRunAutoBackupNow={() => runAutoBackup(true)}
                  notify={notify}
                />
              ) : activeTab.kind === 'support' ? (
                <SupportSettingsView
                  db={db}
                  onSaveSettings={(settings: StoreSettings) => setDb((prev) => ({ ...prev, settings }))}
                  onRestoreDatabase={(next) => setDb(next)}
                  onOpenActivation={() => setShowActivation(true)}
                  notify={notify}
                />
              ) : (
                <KeygenAndFilesView
                  defaultMachineCode={db.license.machineCode}
                  filesMap={PROJECT_ARTIFACT_FILES}
                  onDownloadFile={handleDownloadFile}
                />
              )}
            </div>
          </main>

          {/* Collapsible Info Sidebar */}
          {sidebarOpen && (
            <aside className="no-print erp-sidebar-bg hidden w-[225px] shrink-0 flex-col justify-between gap-2.5 overflow-y-auto border-r p-2.5 lg:flex">
              <div className="space-y-2.5">
                <div className="erp-section-header rounded p-3 text-center">
                  <div dir="ltr" className="font-mono text-xl font-bold tracking-wider tabular-nums">{clockStr}</div>
                  <div className="mt-1 text-xs opacity-95">{gregorianStr}</div>
                  {hijriStr && <div className="mt-0.5 text-[11px] opacity-85">{hijriStr}</div>}
                </div>

                <div className="erp-surface rounded border p-2.5 text-xs">
                  <div className="mb-2 border-b pb-1 text-center font-bold text-[var(--erp-accent)]" style={{ borderColor: 'var(--erp-border)' }}>
                    تنبيهات المتجر
                  </div>
                  <div className="space-y-1.5">
                    <button
                      onClick={() => openTab('shortages', 'كشف النواقص')}
                      className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 font-semibold ${
                        alerts.lowStock > 0 ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span>أصناف ناقصة</span>
                      <span className="rounded-full bg-red-600 px-2 font-mono text-[11px] font-bold text-white tabular-nums">{alerts.lowStock}</span>
                    </button>
                    <button onClick={() => openTab('installments', 'الأقساط المستحقة')} className="erp-surface-alt flex w-full items-center justify-between rounded border px-2.5 py-1.5 hover:border-[var(--erp-accent)]">
                      <span>أقساط اليوم</span>
                      <strong className="font-mono tabular-nums">{alerts.dueToday}</strong>
                    </button>
                    <button onClick={() => openTab('installments', 'الأقساط المستحقة')} className="flex w-full items-center justify-between rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-900">
                      <span>أقساط متأخرة</span>
                      <strong className="font-mono text-red-700 tabular-nums">{alerts.overdue}</strong>
                    </button>
                  </div>
                </div>

                <div className="erp-surface rounded border p-2.5 text-xs">
                  <div className="mb-1.5 border-b pb-1 text-center font-bold text-[var(--erp-accent)]" style={{ borderColor: 'var(--erp-border)' }}>
                    أرصدة النقدية
                  </div>
                  {db.accounts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between py-0.5">
                      <span className="opacity-80">{a.name}</span>
                      <strong className="font-mono tabular-nums">{a.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="erp-surface rounded border p-2.5 text-center text-xs">
                <div className="mb-1 border-b pb-1 font-bold text-[var(--erp-accent)]" style={{ borderColor: 'var(--erp-border)' }}>معلومات النظام</div>
                <div className="space-y-0.5 text-[11px] opacity-85">
                  <div>الأصناف: <strong className="font-mono">{db.items.filter((i) => i.isActive).length}</strong></div>
                  <div>سجل المحذوفات: <strong className="font-mono">{db.deletedInvoicesLog?.length ?? 0}</strong></div>
                  <div>الإصدار: <span className="font-mono">3.0.0</span></div>
                </div>
                <div className="mt-2 border-t pt-2" style={{ borderColor: 'var(--erp-border)' }}>
                  <div className="text-[11.5px] font-bold">تصميم وتنفيذ: م/ وائل الجمال</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[var(--erp-accent)]">الدعم الفني: 01222355769</div>
                </div>
                <button onClick={() => openTab('projectFiles', 'ملفات المشروع وKeygen')} className="erp-btn mt-2 w-full min-h-[26px] text-[10.5px]">
                  <Download className="h-3 w-3" /><span>ملفات المشروع</span>
                </button>
              </div>
            </aside>
          )}
        </div>

        {/* 5. Bottom Status Bar */}
        <footer className="no-print erp-tabs-bg flex flex-wrap items-center justify-between gap-2 border-t px-3 py-1 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            {db.settings.posConfig.visibility.showShortcuts && (
              <>
                <span>F1: سعر · F2: جديد · F3: أصناف · F4: عميل · F8: صنف جديد · F9: حفظ · F10: طباعة · Ctrl+D: تعليق</span>
                <span className="opacity-40">|</span>
              </>
            )}
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">AlTajerPro.db: متصل</span>
            <span className="opacity-40">|</span>
            <span className="font-bold text-[var(--erp-accent)]">الدعم الفني: 01222355769</span>
          </div>
          <div className="flex items-center gap-2 font-mono font-bold">
            <button onClick={() => runAutoBackup(true)} className="text-[var(--erp-accent)] underline">نسخ احتياطي سريع</button>
            <span className="rounded border px-1.5 py-0 text-[10px]" style={{ borderColor: 'var(--erp-border-strong)' }}>NUM</span>
          </div>
        </footer>

        {/* Toast */}
        {toast && (
          <div
            className={`fixed bottom-11 left-4 z-[95] flex items-center gap-2 rounded border px-4 py-2 text-xs font-bold text-white shadow-xl ${
              toast.tone === 'success'
                ? 'border-emerald-600 bg-emerald-700'
                : toast.tone === 'warn'
                  ? 'border-amber-600 bg-amber-600'
                  : 'border-[var(--erp-accent-dark)] bg-[var(--erp-accent)]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{toast.msg}</span>
          </div>
        )}

        {showActivation && (
          <ActivationModal
            machineCode={db.license.machineCode}
            license={db.license}
            onClose={() => setShowActivation(false)}
            onOpenKeygen={() => { setShowActivation(false); openTab('projectFiles', 'ملفات المشروع وKeygen'); }}
            onActivate={(key, isLifetime, expiryDate) => {
              setDb((prev) => ({
                ...prev,
                license: {
                  ...prev.license,
                  licenseKey: key,
                  licenseType: isLifetime ? 'Lifetime' : 'Yearly',
                  expiryIso: expiryDate ? `${expiryDate}T23:59:59.000Z` : '9999-12-31T23:59:59.000Z',
                },
              }));
              notify('تم تفعيل النسخة بنجاح!', 'success');
            }}
          />
        )}
      </div>
    </div>
  );
}
