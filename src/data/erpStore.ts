import {
  ActivityLogEntry,
  BackupEntry,
  DeletedInvoiceLog,
  ErpDatabase,
  InstallmentContract,
  InstallmentSchedule,
  Invoice,
  Item,
  StockAdjustment,
  StoreSettings,
  Voucher,
} from '../types/erp';
import { generateUniqueEan13 } from '../utils/barcode';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_BUTTONS,
  DEFAULT_INVOICE_TEMPLATE,
  DEFAULT_MENU_HOME,
  DEFAULT_POS_CONFIG,
  DEFAULT_WELCOME_MESSAGE,
} from '../utils/themes';

const STORAGE_KEY = 'ALTAJER_PRO_DB_V2';
const BACKUP_ARCHIVE_KEY = 'ALTAJER_PRO_AUTO_BACKUPS';
const AUTOSAVE_DRAFT_PREFIX = 'ALTAJER_PRO_AUTOSAVE_';
const MAX_BACKUPS = 30;

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function timestampForBackup(): string {
  const d = new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${da}_${h}-${mi}`;
}

export function addMonthsIso(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + months, d || 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatMoney(n: number): string {
  return (Number.isFinite(n) ? n : 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function generateNonDuplicateBarcode(existingItems: Item[], seedHint?: number): string {
  const taken = new Set(existingItems.map((i) => i.barcode));
  const attempt = seedHint ?? existingItems.length + 1001;
  for (let i = 0; i < 500; i++) {
    const candidate = generateUniqueEan13(attempt + i);
    if (!taken.has(candidate)) return candidate;
  }
  return generateUniqueEan13(Date.now() % 999999999);
}

/**
 * Parses an electronic scale EAN-13 barcode (prefix 21-29).
 * Format: PP CCCCC WWWWW X -> PP: prefix, CCCCC: 5-digit item code, WWWWW: grams or piasters.
 */
export function parseScaleBarcode(barcode: string): { itemCode: string; weightKg?: number; priceValue?: number } | null {
  const clean = barcode.trim();
  if (!/^\d{13}$/.test(clean)) return null;
  const prefix = Number(clean.slice(0, 2));
  if (prefix < 21 || prefix > 29) return null;
  const itemCode = clean.slice(2, 7).replace(/^0+/, '') || clean.slice(2, 7);
  const rawVal = Number(clean.slice(7, 12));
  if (prefix >= 21 && prefix <= 24) {
    return { itemCode, weightKg: Number((rawVal / 1000).toFixed(3)) };
  }
  return { itemCode, priceValue: Number((rawVal / 100).toFixed(2)) };
}

/** Auto-save unsaved invoice draft every 20 seconds against power outages */
export function saveAutoDraft(invoiceType: Invoice['invoiceType'], draft: Invoice): void {
  try {
    localStorage.setItem(`${AUTOSAVE_DRAFT_PREFIX}${invoiceType}`, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAutoDraft(invoiceType: Invoice['invoiceType']): Invoice | null {
  try {
    const raw = localStorage.getItem(`${AUTOSAVE_DRAFT_PREFIX}${invoiceType}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Invoice;
    return parsed?.lines?.some((l) => l.itemId > 0) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearAutoDraft(invoiceType: Invoice['invoiceType']): void {
  try {
    localStorage.removeItem(`${AUTOSAVE_DRAFT_PREFIX}${invoiceType}`);
  } catch {
    // ignore
  }
}

/** 50 Real Seed Items across 4 Commercial Categories */
export function build50SeedItems(): Item[] {
  const raw: Array<[string, string, number, number, number, number, number, number, boolean]> = [
    // 1. الأدوات المدرسية (18 items)
    ['كراسة 28 ورقة مسطرة', 'الأدوات المدرسية', 3.5, 5, 55, 12, 120, 24, false],
    ['كراسة 40 ورقة مسطرة', 'الأدوات المدرسية', 5, 7, 78, 12, 95, 24, false],
    ['كراسة 60 ورقة مسطرة', 'الأدوات المدرسية', 7.5, 10, 112, 12, 80, 20, false],
    ['كراسة 80 ورقة مسطرة', 'الأدوات المدرسية', 10, 14, 156, 12, 60, 15, false],
    ['كشكول سلك 100 ورقة', 'الأدوات المدرسية', 24, 32, 360, 12, 45, 12, false],
    ['كشكول سلك 140 ورقة', 'الأدوات المدرسية', 32, 42, 480, 12, 30, 10, false],
    ['قلم جاف أزرق فرنسى', 'الأدوات المدرسية', 3.5, 5, 54, 12, 200, 36, true],
    ['قلم جاف أسود ناعم', 'الأدوات المدرسية', 3.5, 5, 54, 12, 140, 30, true],
    ['قلم جاف أحمر تصحيح', 'الأدوات المدرسية', 3.5, 5, 54, 12, 90, 24, true],
    ['قلم رصاص HB بالمساحة', 'الأدوات المدرسية', 2.5, 4, 42, 12, 180, 36, true],
    ['براية معدن فتحتين', 'الأدوات المدرسية', 2, 3.5, 36, 12, 150, 30, true],
    ['أستيكة بيضاء سوفت كبيرة', 'الأدوات المدرسية', 2, 3.5, 36, 12, 14, 24, true],
    ['مسطرة بلاستيك شفافة 30 سم', 'الأدوات المدرسية', 4, 6, 65, 12, 70, 15, true],
    ['علبة ألوان خشب 12 لون', 'الأدوات المدرسية', 28, 38, 420, 12, 25, 8, false],
    ['علبة ألوان فلوماستر 12 لون', 'الأدوات المدرسية', 32, 45, 500, 12, 18, 6, false],
    ['لانش بوكس مدرسي مقسم', 'الأدوات المدرسية', 45, 65, 720, 12, 16, 6, false],
    ['زمزمية مياه صحية 600 مل', 'الأدوات المدرسية', 38, 55, 600, 12, 20, 6, false],
    ['حقيبة مدرسية مبطنة وسط', 'الأدوات المدرسية', 210, 285, 3200, 12, 5, 6, false],

    // 2. الأدوات المكتبية (12 items)
    ['ورق تصوير A4 - 80 جرام (رزمة)', 'الأدوات المكتبية', 185, 220, 2520, 12, 40, 10, false],
    ['دباسة مكتب معدن وسط', 'الأدوات المكتبية', 45, 65, 720, 12, 22, 6, false],
    ['علبة دبابيس دباسة رقم 24/6', 'الأدوات المكتبية', 8, 12, 132, 12, 65, 15, false],
    ['خرامة ورق معدن فتحتين', 'الأدوات المكتبية', 55, 75, 840, 12, 14, 5, false],
    ['فايل بلاستيك بكبسولة A4', 'الأدوات المكتبية', 4.5, 7, 75, 12, 110, 24, true],
    ['دوسيه كارتون بحافظ', 'الأدوات المكتبية', 8, 12, 130, 12, 75, 20, false],
    ['قلم هايلايتر فسفوري', 'الأدوات المكتبية', 9, 14, 150, 12, 48, 12, true],
    ['بلوك نوت ستيكي ألوان 7.5×7.5', 'الأدوات المكتبية', 11, 16, 175, 12, 35, 12, false],
    ['صمغ أبيض ستيك 21 جرام', 'الأدوات المكتبية', 12, 18, 195, 12, 30, 10, false],
    ['بكرة سولوتيب شفاف عريض', 'الأدوات المكتبية', 14, 20, 215, 12, 40, 12, false],
    ['حبر أختام أزرق 30 مل', 'الأدوات المكتبية', 18, 26, 285, 12, 8, 10, false],
    ['جلاد كراسات شفاف + تيكيت أسماء', 'الأدوات المكتبية', 5, 8, 86, 12, 60, 15, false],

    // 3. الخردوات (10 items)
    ['بكرة خيط خياطة ألوان متنوعة', 'الخردوات', 4, 7, 75, 12, 160, 30, true],
    ['طقم إبر خياطة يدوية 12 إبرة', 'الخردوات', 6, 10, 108, 12, 50, 12, true],
    ['كارت أزرار ملابس أبيض/أسود', 'الخردوات', 5, 9, 96, 12, 70, 15, true],
    ['سوستة ملابس نايلون 50 سم', 'الخردوات', 6, 10, 110, 12, 80, 20, true],
    ['علبة دبابيس طرح ستانلس', 'الخردوات', 10, 16, 175, 12, 45, 12, true],
    ['كارت مشابك شعر ألوان', 'الخردوات', 8, 14, 150, 12, 55, 15, true],
    ['مقص خياطة ستانلس 8 بوصة', 'الخردوات', 35, 50, 560, 12, 18, 6, false],
    ['بكرة شريط ستان 2 سم', 'الخردوات', 15, 22, 240, 12, 32, 10, false],
    ['كيس خرز زينة وتطريز 100 جرام', 'الخردوات', 12, 20, 220, 12, 26, 8, false],
    ['طقم إكسسوارات شعر أطفال (توك)', 'الخردوات', 18, 28, 300, 12, 9, 10, true],

    // 4. لعب الأطفال (10 items)
    ['سيارة بلاستيك سبورت حجم وسط', 'لعب الأطفال', 32, 48, 520, 12, 24, 6, false],
    ['عروسة ألعاب بفستان ملون', 'لعب الأطفال', 55, 80, 880, 12, 18, 5, false],
    ['علبة مكعبات تركيب 60 قطعة', 'لعب الأطفال', 68, 95, 1050, 12, 15, 5, false],
    ['كرة قدم جلد خفيفة مقاس 5', 'لعب الأطفال', 75, 110, 1200, 12, 12, 4, false],
    ['بازل تعليمي حروف وأرقام خشب', 'لعب الأطفال', 38, 55, 600, 12, 20, 6, false],
    ['علبة صلصال ألوان 6 عبوات', 'لعب الأطفال', 18, 28, 300, 12, 42, 12, false],
    ['مسدس مياه صيفي ضغط عالي', 'لعب الأطفال', 40, 60, 660, 12, 16, 6, false],
    ['طائرة ورقية ملونة بالخيط', 'لعب الأطفال', 14, 22, 240, 12, 30, 10, true],
    ['كيس بالونات ألوان (25 بالونة)', 'لعب الأطفال', 10, 16, 175, 12, 8, 15, true],
    ['عروسة قماش ناعمة للأطفال', 'لعب الأطفال', 48, 70, 760, 12, 14, 5, false],
  ];

  return raw.map(([name, category, buy, retail, dozen, dozenCount, stock, minAlert, isQuick], idx) => {
    const code = String(1001 + idx);
    return {
      id: idx + 1,
      code,
      barcode: generateUniqueEan13(1001 + idx),
      name,
      category,
      baseUnit: 'قطعة',
      subUnit: 'دستة',
      subUnitFactor: dozenCount,
      purchasePrice: buy,
      retailPrice: retail,
      dozenPrice: dozen,
      halfWholesalePrice: Number(((retail + dozen / dozenCount) / 2).toFixed(2)),
      wholesalePrice: Number((dozen / dozenCount).toFixed(2)),
      stockQty: stock,
      minStockAlert: minAlert,
      expiryDate: '',
      isQuickItem: isQuick,
      isActive: true,
    };
  });
}

export function createDefaultSettings(): StoreSettings {
  return {
    storeName: 'متجر التاجر برو التجاري',
    managerName: 'م/ وائل الجمال',
    branchName: 'الفرع الرئيسي',
    phone: '01222355769',
    phoneSecondary: '',
    address: 'القاهرة - جمهورية مصر العربية',
    vatPercent: 0,
    taxNumber: '310-445-892',
    commercialReg: '124578',
    logoDataUrl: '',
    showLogoInHeader: true,
    logoSizePx: 56,
    homeBgDataUrl: '',
    loginBgDataUrl: '',
    lockBgDataUrl: '',
    currencyName: 'جنيه مصري',
    fiscalYear: String(new Date().getFullYear()),
    defaultPrinterType: 'A4',
    footerNote: 'شكراً لتعاملكم معنا - البضاعة المباعة ترد وتستبدل خلال 14 يوماً بالفاتورة',
    activeUser: 'المدير العام',
    salespersonName: 'كاشير 1',
    backupFolderPath: 'Backups\\AlTajerPro',
    windowMode: 'fullscreen',
    appearance: structuredClone(DEFAULT_APPEARANCE),
    buttons: structuredClone(DEFAULT_BUTTONS),
    menuHome: structuredClone(DEFAULT_MENU_HOME),
    posConfig: structuredClone(DEFAULT_POS_CONFIG),
    invoiceTemplate: structuredClone(DEFAULT_INVOICE_TEMPLATE),
    welcomeMessage: structuredClone(DEFAULT_WELCOME_MESSAGE),
  };
}

export function createSeedDatabase(): ErpDatabase {
  const today = todayIso();
  const pastDate = addMonthsIso(today, -1);
  const nextMonth = addMonthsIso(today, 1);
  const items = build50SeedItems();

  return {
    settings: createDefaultSettings(),
    accounts: [
      { id: 1, code: '131', name: 'الصندوق', accountType: 'Cash', balance: 48500 },
      { id: 2, code: '132', name: 'البنك / الشبكة', accountType: 'Bank', balance: 92000 },
    ],
    warehouses: [
      { id: 1, name: 'المخزن الرئيسي', location: 'الدور الأرضي' },
      { id: 2, name: 'مخزن المعرض', location: 'صالة العرض' },
    ],
    partners: [
      {
        id: 1,
        code: 'C-001',
        name: 'عميل نقدي',
        partnerType: 'Customer',
        phone: '',
        address: '',
        openingBalance: 0,
        currentBalance: 0,
        creditLimit: 0,
        notes: 'عميل البيع النقدي المباشر',
        createdAt: today,
      },
      {
        id: 2,
        code: 'C-002',
        name: 'أحمد محمود عبد الرحمن',
        partnerType: 'Customer',
        phone: '01012345678',
        address: 'مدينة نصر - القاهرة',
        openingBalance: 0,
        currentBalance: 2400,
        creditLimit: 25000,
        notes: 'عميل تقسيط منتظم',
        createdAt: pastDate,
      },
      {
        id: 3,
        code: 'C-003',
        name: 'مكتبة النور للتوريدات',
        partnerType: 'Customer',
        phone: '01198765432',
        address: 'الدقي - الجيزة',
        openingBalance: 1500,
        currentBalance: 3800,
        creditLimit: 50000,
        notes: 'مشتريات جملة شهرية',
        createdAt: pastDate,
      },
      {
        id: 4,
        code: 'C-004',
        name: 'سارة علي حسن (رصيد دائن)',
        partnerType: 'Customer',
        phone: '01099887766',
        address: 'مصر الجديدة - القاهرة',
        openingBalance: -350,
        currentBalance: -350,
        creditLimit: 10000,
        notes: 'لها رصيد دائن مقدم',
        createdAt: pastDate,
      },
      {
        id: 5,
        code: 'S-001',
        name: 'مورد نقدي',
        partnerType: 'Supplier',
        phone: '',
        address: '',
        openingBalance: 0,
        currentBalance: 0,
        creditLimit: 0,
        notes: 'مورد الشراء النقدي المباشر',
        createdAt: today,
      },
      {
        id: 6,
        code: 'S-002',
        name: 'الشركة المتحدة للأدوات المكتبية',
        partnerType: 'Supplier',
        phone: '01234567890',
        address: 'الفجالة - القاهرة',
        openingBalance: 0,
        currentBalance: -18000,
        creditLimit: 100000,
        notes: 'مورد رئيسي للمكتبة والخردوات',
        createdAt: pastDate,
      },
    ],
    items,
    invoices: [
      {
        id: 1,
        invoiceNumber: `INV-${today.slice(2, 4)}00001`,
        invoiceType: 'Sales',
        invoiceDate: pastDate,
        partnerId: 2,
        partnerName: 'أحمد محمود عبد الرحمن',
        priceTier: 'قطاعي',
        currency: 'جنيه مصري',
        paymentMethod: 'تقسيط',
        salesperson: 'المدير العام',
        cashAccountId: 1,
        warehouseId: 1,
        subtotal: 2850,
        itemsDiscountTotal: 0,
        itemsAdditionTotal: 0,
        extraDiscountsTotal: 0,
        extraAdditionsTotal: 0,
        grandTotal: 2850,
        paidAmount: 450,
        remainingAmount: 2400,
        status: 'Posted',
        notes: 'حقائب مدرسية وأدوات بالتقسيط',
        attachmentName: '',
        createdAt: `${pastDate} 13:15:00`,
        lines: [
          {
            lineNumber: 1,
            itemId: 18,
            itemName: items[17].name,
            barcode: items[17].barcode,
            unitName: 'قطعة',
            unitFactor: 1,
            qty: 10,
            unitPrice: 285,
            discountPercent: 0,
            discountValue: 0,
            additionValue: 0,
            availableStock: items[17].stockQty,
            costPriceAtSale: items[17].purchasePrice,
          },
        ],
        extras: [],
      },
    ],
    deletedInvoicesLog: [],
    activityLog: [
      {
        id: 'init-1',
        action: 'تأسيس قاعدة البيانات',
        details: 'تم تحميل 50 صنفاً افتراضياً وتجهيز النظام بنجاح',
        user: 'المدير العام',
        timestamp: new Date().toLocaleString('ar-EG'),
      },
    ],
    installmentContracts: [
      {
        id: 1,
        contractNumber: `INST-${today.slice(2, 4)}0001`,
        invoiceId: 1,
        invoiceNumber: `INV-${today.slice(2, 4)}00001`,
        partnerId: 2,
        customerName: 'أحمد محمود عبد الرحمن',
        customerPhone: '01012345678',
        totalInvoiceAmount: 2850,
        downPayment: 450,
        financedPrincipal: 2400,
        interestPercent: 10,
        interestAmount: 240,
        totalPayable: 2640,
        monthsCount: 6,
        monthlyAmount: 440,
        startDate: pastDate,
        guarantorName: 'محمود سعيد علي',
        guarantorNationalId: '29005121401234',
        guarantorPhone: '01055566677',
        status: 'Active',
        createdAt: `${pastDate} 13:20:00`,
      },
    ],
    installmentSchedules: [
      {
        id: 1, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 1, dueDate: pastDate, dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
      {
        id: 2, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 2, dueDate: today, dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
      {
        id: 3, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 3, dueDate: nextMonth, dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
      {
        id: 4, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 4, dueDate: addMonthsIso(today, 2), dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
      {
        id: 5, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 5, dueDate: addMonthsIso(today, 3), dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
      {
        id: 6, contractId: 1, contractNumber: `INST-${today.slice(2, 4)}0001`,
        customerName: 'أحمد محمود عبد الرحمن', customerPhone: '01012345678',
        installmentNumber: 6, dueDate: addMonthsIso(today, 4), dueAmount: 440, paidAmount: 0, paidDate: '', status: 'Pending', notes: '',
      },
    ],
    vouchers: [
      {
        id: 1,
        voucherNumber: `EXP-${today.slice(2, 4)}0001`,
        voucherType: 'Expense',
        voucherDate: today,
        partnerId: null,
        partnerName: 'مصروفات المحل',
        accountId: 1,
        amount: 450,
        category: 'كهرباء ومرافق',
        notes: 'فاتورة كهرباء المعرض',
        createdAt: `${today} 09:30:00`,
      },
    ],
    stockAdjustments: [],
    license: {
      machineCode: '7A3F-91C2-E4B8-05D1',
      firstRunIso: new Date().toISOString(),
      lastRunIso: new Date().toISOString(),
      licenseKey: '',
      licenseType: 'Trial',
      expiryIso: new Date(Date.now() + 15 * 86_400_000).toISOString(),
    },
  };
}

function hydrateSettings(partial?: Partial<StoreSettings>): StoreSettings {
  const def = createDefaultSettings();
  return {
    ...def,
    ...partial,
    appearance: {
      ...def.appearance,
      ...(partial?.appearance ?? {}),
      fontScale: partial?.appearance?.fontScale ?? Math.round(((partial?.appearance?.fontSize ?? 13) / 13) * 100),
    },
    buttons: {
      ...def.buttons,
      ...(partial?.buttons ?? {}),
      unified: { ...def.buttons.unified, ...(partial?.buttons?.unified ?? {}) },
      save: { ...def.buttons.save, ...(partial?.buttons?.save ?? {}) },
      print: { ...def.buttons.print, ...(partial?.buttons?.print ?? {}) },
      danger: { ...def.buttons.danger, ...(partial?.buttons?.danger ?? {}) },
      hold: { ...def.buttons.hold, ...(partial?.buttons?.hold ?? {}) },
      secondary: { ...def.buttons.secondary, ...(partial?.buttons?.secondary ?? {}) },
    },
    menuHome: { ...def.menuHome, ...(partial?.menuHome ?? {}) },
    posConfig: {
      colors: { ...def.posConfig.colors, ...(partial?.posConfig?.colors ?? {}) },
      visibility: { ...def.posConfig.visibility, ...(partial?.posConfig?.visibility ?? {}) },
    },
    invoiceTemplate: { ...def.invoiceTemplate, ...(partial?.invoiceTemplate ?? {}) },
    welcomeMessage: { ...def.welcomeMessage, ...(partial?.welcomeMessage ?? {}) },
  };
}

export function loadDatabase(): ErpDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedDatabase();
    const parsed = JSON.parse(raw) as ErpDatabase;
    parsed.settings = hydrateSettings(parsed.settings);
    if (!Array.isArray(parsed.deletedInvoicesLog)) parsed.deletedInvoicesLog = [];
    if (!Array.isArray(parsed.activityLog)) parsed.activityLog = [];
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
      parsed.items = build50SeedItems();
    } else {
      parsed.items = parsed.items.map((it) => ({
        ...it,
        subUnit: it.subUnit || 'دستة',
        subUnitFactor: it.subUnitFactor > 0 ? it.subUnitFactor : 12,
        dozenPrice: it.dozenPrice ?? Number((it.wholesalePrice * (it.subUnitFactor || 12)).toFixed(2)),
        isQuickItem: Boolean(it.isQuickItem),
      }));
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: ErpDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function appendActivity(db: ErpDatabase, action: string, details: string): ActivityLogEntry[] {
  const entry: ActivityLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    details,
    user: db.settings.activeUser,
    timestamp: new Date().toLocaleString('ar-EG'),
  };
  return [entry, ...(db.activityLog || [])].slice(0, 200);
}

/* ==================== AUTO-BACKUP ARCHIVE (LAST 30) ==================== */
export function loadAutoBackups(): BackupEntry[] {
  try {
    const raw = localStorage.getItem(BACKUP_ARCHIVE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as BackupEntry[];
  } catch {
    return [];
  }
}

export function createAutoBackupSnapshot(db: ErpDatabase): BackupEntry {
  const ts = timestampForBackup();
  const fileName = `Backup_${ts}.db.json`;
  const serialized = JSON.stringify(db);
  const entry: BackupEntry = {
    id: `${Date.now()}`,
    fileName,
    timestamp: new Date().toLocaleString('ar-EG'),
    sizeBytes: serialized.length,
    data: db,
  };
  const existing = loadAutoBackups();
  const updated = [entry, ...existing].slice(0, MAX_BACKUPS);
  try {
    localStorage.setItem(BACKUP_ARCHIVE_KEY, JSON.stringify(updated));
  } catch {
    try {
      localStorage.setItem(BACKUP_ARCHIVE_KEY, JSON.stringify(updated.slice(0, 5)));
    } catch {
      // ignore
    }
  }
  return entry;
}

export function getNextInvoiceNumber(db: ErpDatabase, invoiceType: Invoice['invoiceType']): string {
  const prefix =
    invoiceType === 'Sales'
      ? 'INV'
      : invoiceType === 'SalesReturn'
        ? 'SRN'
        : invoiceType === 'Purchase'
          ? 'PUR'
          : 'PRN';
  const count = db.invoices.filter((i) => i.invoiceType === invoiceType).length + 1;
  return `${prefix}-${todayIso().slice(2, 4)}${String(count).padStart(5, '0')}`;
}

export function getScheduleDisplayStatus(s: InstallmentSchedule): 'مدفوع' | 'متأخر' | 'سداد جزئي' | 'مستحق' {
  if (s.status === 'Paid' || s.paidAmount >= s.dueAmount) return 'مدفوع';
  if (s.dueDate < todayIso()) return 'متأخر';
  if (s.status === 'Partial' || s.paidAmount > 0) return 'سداد جزئي';
  return 'مستحق';
}

export function applyInvoiceSave(db: ErpDatabase, incoming: Invoice): { db: ErpDatabase; saved: Invoice; isCustomerFirstInvoice: boolean } {
  const next: ErpDatabase = structuredClone(db);
  const existingIdx = next.invoices.findIndex((i) => i.id === incoming.id);
  const isFirst =
    incoming.invoiceType === 'Sales' &&
    incoming.status === 'Posted' &&
    incoming.partnerId !== 1 &&
    !next.invoices.some((i) => i.invoiceType === 'Sales' && i.status === 'Posted' && i.partnerId === incoming.partnerId && i.id !== incoming.id);

  if (existingIdx >= 0) {
    const old = next.invoices[existingIdx];
    if (old.status === 'Posted') {
      reverseImpact(next, old);
    }
  }

  let saved: Invoice;
  if (existingIdx >= 0) {
    saved = { ...incoming };
    next.invoices[existingIdx] = saved;
  } else {
    const maxId = next.invoices.reduce((m, i) => Math.max(m, i.id), 0);
    saved = {
      ...incoming,
      id: maxId + 1,
      invoiceNumber: incoming.invoiceNumber || getNextInvoiceNumber(next, incoming.invoiceType),
      createdAt: `${todayIso()} ${new Date().toTimeString().slice(0, 8)}`,
    };
    next.invoices.push(saved);
  }

  if (saved.status === 'Posted') {
    applyImpact(next, saved);
    next.activityLog = appendActivity(
      next,
      existingIdx >= 0 ? 'تعديل فاتورة' : 'حفظ فاتورة',
      `فاتورة رقم ${saved.invoiceNumber} — ${saved.partnerName} — إجمالي ${formatMoney(saved.grandTotal)}`
    );
  } else {
    next.activityLog = appendActivity(next, 'تعليق فاتورة', `تم تعليق المسودة ${saved.invoiceNumber} (${saved.lines.length} أصناف)`);
  }

  return { db: next, saved, isCustomerFirstInvoice: isFirst };
}

function applyImpact(db: ErpDatabase, inv: Invoice) {
  const stockSign = inv.invoiceType === 'Sales' || inv.invoiceType === 'PurchaseReturn' ? -1 : 1;
  for (const line of inv.lines) {
    const item = db.items.find((i) => i.id === line.itemId);
    if (!item) continue;
    item.stockQty = Number((item.stockQty + line.qty * line.unitFactor * stockSign).toFixed(2));
    if (inv.invoiceType === 'Purchase' && line.unitFactor > 0) {
      item.purchasePrice = Number((line.unitPrice / line.unitFactor).toFixed(2));
    }
  }

  const acc = db.accounts.find((a) => a.id === inv.cashAccountId);
  const partner = db.partners.find((p) => p.id === inv.partnerId);

  if (inv.invoiceType === 'Sales') {
    const over = inv.overpaymentAmount ?? Math.max(0, inv.paidAmount - inv.grandTotal);
    if (over > 0 && inv.overpaymentAction === 'cashChange') {
      if (acc) acc.balance += inv.grandTotal;
    } else if (over > 0 && (inv.overpaymentAction === 'deductPrevious' || inv.overpaymentAction === 'addCredit')) {
      if (acc) acc.balance += inv.paidAmount;
      if (partner) partner.currentBalance = Number((partner.currentBalance - over).toFixed(2));
    } else {
      if (acc) acc.balance += inv.paidAmount;
      if (partner) partner.currentBalance = Number((partner.currentBalance + inv.remainingAmount).toFixed(2));
    }
  } else if (inv.invoiceType === 'SalesReturn') {
    if (acc) acc.balance -= inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance - inv.remainingAmount).toFixed(2));
  } else if (inv.invoiceType === 'Purchase') {
    if (acc) acc.balance -= inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance - inv.remainingAmount).toFixed(2));
  } else if (inv.invoiceType === 'PurchaseReturn') {
    if (acc) acc.balance += inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance + inv.remainingAmount).toFixed(2));
  }
}

function reverseImpact(db: ErpDatabase, inv: Invoice) {
  const reverseSign = inv.invoiceType === 'Sales' || inv.invoiceType === 'PurchaseReturn' ? 1 : -1;
  for (const line of inv.lines) {
    const item = db.items.find((i) => i.id === line.itemId);
    if (item) {
      item.stockQty = Number((item.stockQty + line.qty * line.unitFactor * reverseSign).toFixed(2));
    }
  }

  const acc = db.accounts.find((a) => a.id === inv.cashAccountId);
  const partner = db.partners.find((p) => p.id === inv.partnerId);

  if (inv.invoiceType === 'Sales') {
    const over = inv.overpaymentAmount ?? Math.max(0, inv.paidAmount - inv.grandTotal);
    if (over > 0 && inv.overpaymentAction === 'cashChange') {
      if (acc) acc.balance -= inv.grandTotal;
    } else if (over > 0 && (inv.overpaymentAction === 'deductPrevious' || inv.overpaymentAction === 'addCredit')) {
      if (acc) acc.balance -= inv.paidAmount;
      if (partner) partner.currentBalance = Number((partner.currentBalance + over).toFixed(2));
    } else {
      if (acc) acc.balance -= inv.paidAmount;
      if (partner) partner.currentBalance = Number((partner.currentBalance - inv.remainingAmount).toFixed(2));
    }
  } else if (inv.invoiceType === 'SalesReturn') {
    if (acc) acc.balance += inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance + inv.remainingAmount).toFixed(2));
  } else if (inv.invoiceType === 'Purchase') {
    if (acc) acc.balance += inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance + inv.remainingAmount).toFixed(2));
  } else if (inv.invoiceType === 'PurchaseReturn') {
    if (acc) acc.balance -= inv.paidAmount;
    if (partner) partner.currentBalance = Number((partner.currentBalance - inv.remainingAmount).toFixed(2));
  }
}

export function deleteInvoiceById(db: ErpDatabase, invoiceId: number, reason = 'حذف من شاشة الفاتورة'): ErpDatabase {
  const next = structuredClone(db);
  const inv = next.invoices.find((i) => i.id === invoiceId);
  if (!inv) return next;
  if (inv.status === 'Posted') reverseImpact(next, inv);

  const deletedEntry: DeletedInvoiceLog = {
    id: `${Date.now()}`,
    invoiceNumber: inv.invoiceNumber,
    invoiceType: inv.invoiceType,
    partnerName: inv.partnerName,
    grandTotal: inv.grandTotal,
    deletedBy: next.settings.activeUser,
    reason: reason.trim() || 'بدون سبب محدد',
    deletedAt: new Date().toLocaleString('ar-EG'),
    linesCount: inv.lines.length,
  };
  next.deletedInvoicesLog = [deletedEntry, ...(next.deletedInvoicesLog || [])];
  next.activityLog = appendActivity(
    next,
    'حذف آمن لفاتورة',
    `حذف ${inv.invoiceNumber} (${inv.partnerName}) بقيمة ${formatMoney(inv.grandTotal)} — السبب: ${deletedEntry.reason}`
  );

  next.invoices = next.invoices.filter((i) => i.id !== invoiceId);
  return next;
}

export function createInstallmentContract(
  db: ErpDatabase,
  contractData: Omit<InstallmentContract, 'id' | 'contractNumber' | 'status' | 'createdAt'>
): ErpDatabase {
  const next = structuredClone(db);
  const maxId = next.installmentContracts.reduce((m, c) => Math.max(m, c.id), 0);
  const contractId = maxId + 1;
  const contractNumber = `INST-${todayIso().slice(2, 4)}${String(contractId).padStart(4, '0')}`;

  const contract: InstallmentContract = {
    ...contractData,
    id: contractId,
    contractNumber,
    status: 'Active',
    createdAt: `${todayIso()} ${new Date().toTimeString().slice(0, 8)}`,
  };
  next.installmentContracts.unshift(contract);

  const partner = next.partners.find((p) => p.id === contract.partnerId);
  if (partner && contract.interestAmount > 0) {
    partner.currentBalance = Number((partner.currentBalance + contract.interestAmount).toFixed(2));
  }

  let maxSchId = next.installmentSchedules.reduce((m, s) => Math.max(m, s.id), 0);
  let allocated = 0;
  for (let i = 1; i <= contract.monthsCount; i++) {
    const dueAmount =
      i === contract.monthsCount
        ? Number((contract.totalPayable - allocated).toFixed(2))
        : contract.monthlyAmount;
    allocated += dueAmount;

    next.installmentSchedules.push({
      id: ++maxSchId,
      contractId,
      contractNumber,
      customerName: contract.customerName,
      customerPhone: contract.customerPhone,
      installmentNumber: i,
      dueDate: addMonthsIso(contract.startDate, i - 1),
      dueAmount,
      paidAmount: 0,
      paidDate: '',
      status: 'Pending',
      notes: '',
    });
  }

  return next;
}

export function payInstallmentSchedule(
  db: ErpDatabase,
  scheduleId: number,
  amount: number,
  notes: string
): ErpDatabase {
  const next = structuredClone(db);
  const sch = next.installmentSchedules.find((s) => s.id === scheduleId);
  if (!sch || amount <= 0) return next;
  const contract = next.installmentContracts.find((c) => c.id === sch.contractId);

  const newPaid = Math.min(sch.dueAmount, sch.paidAmount + amount);
  const actualApplied = newPaid - sch.paidAmount;
  sch.paidAmount = Number(newPaid.toFixed(2));
  sch.paidDate = todayIso();
  sch.status = sch.paidAmount >= sch.dueAmount ? 'Paid' : 'Partial';
  sch.notes = notes;

  const cash = next.accounts.find((a) => a.id === 1);
  if (cash) cash.balance += actualApplied;

  if (contract) {
    const partner = next.partners.find((p) => p.id === contract.partnerId);
    if (partner) partner.currentBalance = Number((partner.currentBalance - actualApplied).toFixed(2));

    const remaining = next.installmentSchedules.filter((s) => s.contractId === contract.id && s.status !== 'Paid');
    if (remaining.length === 0) contract.status = 'Completed';
  }

  return next;
}

export function addVoucher(db: ErpDatabase, v: Omit<Voucher, 'id' | 'voucherNumber' | 'createdAt'>): ErpDatabase {
  const next = structuredClone(db);
  const maxId = next.vouchers.reduce((m, x) => Math.max(m, x.id), 0);
  const prefix = v.voucherType === 'Receipt' ? 'REC' : v.voucherType === 'Payment' ? 'PAY' : 'EXP';
  const count = next.vouchers.filter((x) => x.voucherType === v.voucherType).length + 1;

  next.vouchers.unshift({
    ...v,
    id: maxId + 1,
    voucherNumber: `${prefix}-${todayIso().slice(2, 4)}${String(count).padStart(4, '0')}`,
    createdAt: `${todayIso()} ${new Date().toTimeString().slice(0, 8)}`,
  });

  const acc = next.accounts.find((a) => a.id === v.accountId) ?? next.accounts[0];
  if (acc) {
    if (v.voucherType === 'Receipt') acc.balance += v.amount;
    else acc.balance -= v.amount;
  }

  if (v.partnerId) {
    const partner = next.partners.find((p) => p.id === v.partnerId);
    if (partner) {
      if (v.voucherType === 'Receipt') partner.currentBalance = Number((partner.currentBalance - v.amount).toFixed(2));
      else if (v.voucherType === 'Payment') partner.currentBalance = Number((partner.currentBalance + v.amount).toFixed(2));
    }
  }
  return next;
}

export function addStockAdjustment(db: ErpDatabase, adj: Omit<StockAdjustment, 'id'>): ErpDatabase {
  const next = structuredClone(db);
  const maxId = next.stockAdjustments.reduce((m, x) => Math.max(m, x.id), 0);
  next.stockAdjustments.unshift({ ...adj, id: maxId + 1 });
  const item = next.items.find((i) => i.id === adj.itemId);
  if (item) item.stockQty = adj.actualQty;
  return next;
}
