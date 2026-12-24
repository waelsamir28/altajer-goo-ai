export type InvoiceType = 'Sales' | 'SalesReturn' | 'Purchase' | 'PurchaseReturn';
export type PartnerType = 'Customer' | 'Supplier' | 'Both';
export type VoucherType = 'Receipt' | 'Payment' | 'Expense';
export type PriceTier = 'قطاعي' | 'نصف جملة' | 'جملة';
export type PaymentMethod =
  | 'نقدي'
  | 'آجل'
  | 'أقساط'
  | 'تقسيط'
  | 'محفظة إلكترونية'
  | 'بطاقة بنكية'
  | 'تحويل بنكي'
  | 'شيك'
  | 'تحويل-شبكة';

export type ThemeId =
  | 'default'
  | 'classicBlue'
  | 'skyCyan'
  | 'win8Indigo'
  | 'win8Emerald'
  | 'oceanGradient'
  | 'sunsetAmber'
  | 'midnight'
  | 'emeraldDark'
  | 'cleanLight'
  | 'slateModern';

export type FontWeightMode = 'light' | 'medium' | 'bold' | 'extrabold';
export type InvoiceTemplateId = '80mm' | 'A5' | 'A5-classic' | 'A4' | 'modern' | 'classic';

export type ButtonAnimId =
  | 'none'
  | 'lift'
  | 'scale'
  | 'bounce'
  | 'shine'
  | 'glow'
  | 'pulse'
  | 'press';

export type MenuAnimId = 'win11Glass' | 'slideRight' | 'spring' | 'fade' | 'instant';
export type HomeCardStyle = 'solid' | 'glass';

export interface PosAmountBoxColors {
  bg: string;
  text: string;
}

export interface PosCustomization {
  colors: {
    total: PosAmountBoxColors;
    net: PosAmountBoxColors;
    paid: PosAmountBoxColors;
    remaining: PosAmountBoxColors;
    prevBalance: PosAmountBoxColors;
  };
  visibility: {
    showPrevBalance: boolean;
    showQuickGrid: boolean;
    showTax: boolean;
    showDiscount: boolean;
    showNotes: boolean;
    showShortcuts: boolean;
    showCameraBtn: boolean;
    showWhatsappBtn: boolean;
    showPdfBtn: boolean;
    showPriceCheckBtn: boolean;
    showQuickAddItemBtn: boolean;
    showHoldBtn: boolean;
    showUndoBtn: boolean;
    showTimeClock: boolean;
  };
}

export interface ButtonColorSet {
  bg: string;
  hoverBg: string;
  text: string;
}

export interface ButtonCustomization {
  presetId: string;
  mode: 'individual' | 'unified';
  unified: ButtonColorSet;
  save: ButtonColorSet;
  print: ButtonColorSet;
  danger: ButtonColorSet;
  hold: ButtonColorSet;
  secondary: ButtonColorSet;
  animation: ButtonAnimId;
  radius: number; // 0..20
  borderWidth: number; // 0..4
  borderColor: string;
  shadow: boolean;
  fontWeight: FontWeightMode;
}

export interface MenuHomeSettings {
  homeCardStyle: HomeCardStyle;
  showWelcomeBanner: boolean;
  bannerTitle: string;
  bannerSubtitle: string;
  menuAnimation: MenuAnimId;
  menuPresetId: string;
  menuBg: string;
  menuOpacity: number; // 40..100
  menuText: string;
  menuBtnBg: string;
  menuBtnText: string;
  menuBtnHoverBg: string;
  menuBtnActiveBg: string;
}

export interface InvoiceTemplateSettings {
  defaultTemplate: InvoiceTemplateId;
  headerBgColor: string;
  headerTextColor: string;
  tableStripeColor: string;
  accentColor: string;
  paperMarginMm: number;
  fontScalePercent: number;
  showLogo: boolean;
  showStoreAddress: boolean;
  showStorePhone: boolean;
  showCashier: boolean;
  showBranch: boolean;
  showSalesperson: boolean;
  showVat: boolean;
  showTaxNumber: boolean;
  showCommercialReg: boolean;
  showQrCode: boolean;
  showWatermark: boolean;
  watermarkText: string;
  showFooterNote: boolean;
}

export interface WelcomeMessageSettings {
  enabled: boolean;
  message: string;
  discountCode: string;
}

export interface AppearanceSettings {
  isDarkMode: boolean;
  themeId: ThemeId;
  fontFamily: string;
  fontSize: number; // 12 to 20 (legacy compat)
  fontScale: number; // 70 to 130 (%)
  fontWeight: FontWeightMode;
  tableHeaderBg: string;
  tableHeaderText: string;
  rowActiveBg: string;
  rowActiveText: string;
}

export interface StoreSettings {
  storeName: string;
  managerName: string;
  branchName: string;
  phone: string;
  phoneSecondary: string;
  address: string;
  vatPercent: number;
  taxNumber: string;
  commercialReg: string;
  logoDataUrl: string;
  showLogoInHeader: boolean;
  logoSizePx: number;
  homeBgDataUrl: string;
  loginBgDataUrl: string;
  lockBgDataUrl: string;
  currencyName: string;
  fiscalYear: string;
  defaultPrinterType: 'A4' | 'A5' | '80mm';
  footerNote: string;
  activeUser: string;
  salespersonName: string;
  backupFolderPath: string;
  windowMode: 'fullscreen' | 'centered';
  appearance: AppearanceSettings;
  buttons: ButtonCustomization;
  menuHome: MenuHomeSettings;
  posConfig: PosCustomization;
  invoiceTemplate: InvoiceTemplateSettings;
  welcomeMessage: WelcomeMessageSettings;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  accountType: 'Cash' | 'Bank';
  balance: number;
}

export interface Warehouse {
  id: number;
  name: string;
  location: string;
}

export interface Partner {
  id: number;
  code: string;
  name: string;
  partnerType: PartnerType;
  phone: string;
  address: string;
  openingBalance: number;
  currentBalance: number;
  creditLimit: number;
  notes: string;
  createdAt: string;
}

export interface Item {
  id: number;
  code: string;
  barcode: string;
  name: string;
  category: string;
  baseUnit: string; // قطعة
  subUnit: string; // دستة
  subUnitFactor: number; // default 12
  purchasePrice: number;
  retailPrice: number; // سعر بيع القطعة
  dozenPrice: number; // سعر بيع الدستة
  wholesalePrice: number;
  halfWholesalePrice: number;
  stockQty: number;
  minStockAlert: number; // حد الطلب
  expiryDate: string;
  isQuickItem: boolean; // صنف سريع بدون باركود
  isActive: boolean;
}

export interface InvoiceLine {
  lineNumber: number;
  itemId: number;
  itemName: string;
  barcode: string;
  unitName: string; // 'قطعة' | 'دستة'
  unitFactor: number;
  qty: number;
  unitPrice: number;
  discountPercent: number;
  discountValue: number;
  additionValue: number;
  availableStock: number;
  costPriceAtSale: number;
}

export interface InvoiceExtraEntry {
  lineNumber: number;
  accountName: string;
  additionValue: number;
  discountValue: number;
  additionPercent: number;
  discountPercent: number;
  notes: string;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  invoiceType: InvoiceType;
  invoiceDate: string;
  partnerId: number;
  partnerName: string;
  priceTier: PriceTier;
  currency: string;
  paymentMethod: PaymentMethod;
  salesperson: string;
  cashAccountId: number;
  warehouseId: number;
  subtotal: number;
  itemsDiscountTotal: number;
  itemsAdditionTotal: number;
  extraDiscountsTotal: number;
  extraAdditionsTotal: number;
  grandTotal: number;
  paidAmount: number;
  remainingAmount: number;
  overpaymentAction?: 'cashChange' | 'deductPrevious' | 'addCredit';
  overpaymentAmount?: number;
  status: 'Posted' | 'Held';
  notes: string;
  attachmentName: string;
  createdAt: string;
  originalInvoiceNumber?: string;
  lines: InvoiceLine[];
  extras: InvoiceExtraEntry[];
}

export interface DeletedInvoiceLog {
  id: string;
  invoiceNumber: string;
  invoiceType: InvoiceType;
  partnerName: string;
  grandTotal: number;
  deletedBy: string;
  reason: string;
  deletedAt: string;
  linesCount: number;
}

export interface ActivityLogEntry {
  id: string;
  action: string;
  details: string;
  user: string;
  timestamp: string;
}

export interface InstallmentContract {
  id: number;
  contractNumber: string;
  invoiceId: number;
  invoiceNumber: string;
  partnerId: number;
  customerName: string;
  customerPhone: string;
  totalInvoiceAmount: number;
  downPayment: number;
  financedPrincipal: number;
  interestPercent: number;
  interestAmount: number;
  totalPayable: number;
  monthsCount: number;
  monthlyAmount: number;
  startDate: string;
  guarantorName: string;
  guarantorNationalId: string;
  guarantorPhone: string;
  status: 'Active' | 'Completed';
  createdAt: string;
}

export interface InstallmentSchedule {
  id: number;
  contractId: number;
  contractNumber: string;
  customerName: string;
  customerPhone: string;
  installmentNumber: number;
  dueDate: string;
  dueAmount: number;
  paidAmount: number;
  paidDate: string;
  status: 'Pending' | 'Partial' | 'Paid';
  notes: string;
}

export interface Voucher {
  id: number;
  voucherNumber: string;
  voucherType: VoucherType;
  voucherDate: string;
  partnerId: number | null;
  partnerName: string;
  accountId: number;
  amount: number;
  category: string;
  notes: string;
  createdAt: string;
}

export interface StockAdjustment {
  id: number;
  adjustmentDate: string;
  adjustmentType: 'Stocktaking' | 'Damaged';
  itemId: number;
  itemName: string;
  systemQty: number;
  actualQty: number;
  diffQty: number;
  unitCost: number;
  notes: string;
}

export interface LicenseState {
  machineCode: string;
  firstRunIso: string;
  lastRunIso: string;
  licenseKey: string;
  licenseType: 'Trial' | 'Yearly' | 'Lifetime';
  expiryIso: string;
}

export interface BackupEntry {
  id: string;
  fileName: string;
  timestamp: string;
  sizeBytes: number;
  data: ErpDatabase;
}

export interface ErpDatabase {
  settings: StoreSettings;
  accounts: Account[];
  warehouses: Warehouse[];
  partners: Partner[];
  items: Item[];
  invoices: Invoice[];
  deletedInvoicesLog: DeletedInvoiceLog[];
  activityLog: ActivityLogEntry[];
  installmentContracts: InstallmentContract[];
  installmentSchedules: InstallmentSchedule[];
  vouchers: Voucher[];
  stockAdjustments: StockAdjustment[];
  license: LicenseState;
}

export interface WorkspaceTab {
  id: string;
  title: string;
  kind:
    | 'home'
    | 'sales'
    | 'salesReturn'
    | 'purchase'
    | 'purchaseReturn'
    | 'items'
    | 'stocktaking'
    | 'barcode'
    | 'shortages'
    | 'installments'
    | 'partners'
    | 'vouchers'
    | 'pos'
    | 'reports'
    | 'settings'
    | 'support'
    | 'projectFiles';
  isMaximized?: boolean;
}
