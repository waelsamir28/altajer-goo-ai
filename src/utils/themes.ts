import {
  AppearanceSettings,
  ButtonAnimId,
  ButtonCustomization,
  FontWeightMode,
  InvoiceTemplateSettings,
  MenuAnimId,
  MenuHomeSettings,
  PosCustomization,
  StoreSettings,
  ThemeId,
  WelcomeMessageSettings,
} from '../types/erp';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  isDark: boolean;
  accent: string;
  accentDark: string;
  accentSoft: string;
  accentGradient?: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  sidebar: string;
  toolbar: string;
  tabs: string;
  text: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  rowActive: string;
  rowActiveText: string;
}

export const ERP_THEMES: ThemePalette[] = [
  {
    id: 'default',
    name: 'بترولي التاجر برو',
    isDark: false,
    accent: '#1A6B8A',
    accentDark: '#135068',
    accentSoft: '#E0F2FE',
    bg: '#F4F6F8',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#E9EEF2',
    toolbar: '#F8FAFC',
    tabs: '#E2E8F0',
    text: '#1E293B',
    textMuted: '#64748B',
    border: '#CBD5E1',
    borderStrong: '#94A3B8',
    rowActive: '#B2EBF2',
    rowActiveText: '#0F172A',
  },
  {
    id: 'classicBlue',
    name: 'أزرق كلاسيك ERP',
    isDark: false,
    accent: '#1D4ED8',
    accentDark: '#1E3A8A',
    accentSoft: '#DBEAFE',
    bg: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#E2E8F0',
    toolbar: '#F8FAFC',
    tabs: '#CBD5E1',
    text: '#0F172A',
    textMuted: '#475569',
    border: '#CBD5E1',
    borderStrong: '#94A3B8',
    rowActive: '#BFDBFE',
    rowActiveText: '#1E3A8A',
  },
  {
    id: 'skyCyan',
    name: 'سماوي مشرق',
    isDark: false,
    accent: '#0284C7',
    accentDark: '#0369A1',
    accentSoft: '#E0F2FE',
    bg: '#F0F9FF',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#E0F2FE',
    toolbar: '#FFFFFF',
    tabs: '#BAE6FD',
    text: '#0C4A6E',
    textMuted: '#475569',
    border: '#BAE6FD',
    borderStrong: '#7DD3FC',
    rowActive: '#7DD3FC',
    rowActiveText: '#082F49',
  },
  {
    id: 'win8Indigo',
    name: 'ويندوز 8 أزرق ملكي',
    isDark: false,
    accent: '#3730A3',
    accentDark: '#312E81',
    accentSoft: '#E0E7FF',
    bg: '#EEF2FF',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#E0E7FF',
    toolbar: '#FFFFFF',
    tabs: '#C7D2FE',
    text: '#1E1B4B',
    textMuted: '#475569',
    border: '#C7D2FE',
    borderStrong: '#A5B4FC',
    rowActive: '#C7D2FE',
    rowActiveText: '#1E1B4B',
  },
  {
    id: 'win8Emerald',
    name: 'ويندوز 8 أخضر زمردي',
    isDark: false,
    accent: '#047857',
    accentDark: '#065F46',
    accentSoft: '#D1FAE5',
    bg: '#ECFDF5',
    surface: '#FFFFFF',
    surfaceAlt: '#F0FDF4',
    sidebar: '#D1FAE5',
    toolbar: '#FFFFFF',
    tabs: '#A7F3D0',
    text: '#064E3B',
    textMuted: '#475569',
    border: '#A7F3D0',
    borderStrong: '#6EE7B7',
    rowActive: '#A7F3D0',
    rowActiveText: '#064E3B',
  },
  {
    id: 'oceanGradient',
    name: 'جريديانت المحيط العصري',
    isDark: false,
    accent: '#0F766E',
    accentDark: '#115E59',
    accentSoft: '#CCFBF1',
    accentGradient: 'linear-gradient(135deg, #0F766E 0%, #1D4ED8 100%)',
    bg: '#F0FDFA',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#E6F7F5',
    toolbar: '#FFFFFF',
    tabs: '#CCFBF1',
    text: '#0F172A',
    textMuted: '#475569',
    border: '#99F6E4',
    borderStrong: '#5EEAD4',
    rowActive: '#99F6E4',
    rowActiveText: '#134E4A',
  },
  {
    id: 'sunsetAmber',
    name: 'جريديانت كهرماني دافئ',
    isDark: false,
    accent: '#B45309',
    accentDark: '#92400E',
    accentSoft: '#FEF3C7',
    accentGradient: 'linear-gradient(135deg, #B45309 0%, #DC2626 100%)',
    bg: '#FFFBEB',
    surface: '#FFFFFF',
    surfaceAlt: '#FFFDF5',
    sidebar: '#FEF3C7',
    toolbar: '#FFFFFF',
    tabs: '#FDE68A',
    text: '#1C1917',
    textMuted: '#57534E',
    border: '#FDE68A',
    borderStrong: '#FCD34D',
    rowActive: '#FDE68A',
    rowActiveText: '#78350F',
  },
  {
    id: 'midnight',
    name: 'ليلي أزرق (Midnight)',
    isDark: true,
    accent: '#2563EB',
    accentDark: '#1E3A8A',
    accentSoft: '#1E293B',
    bg: '#0B1220',
    surface: '#111827',
    surfaceAlt: '#162033',
    sidebar: '#0F172A',
    toolbar: '#0F172A',
    tabs: '#1E293B',
    text: '#F1F5F9',
    textMuted: '#94A3B8',
    border: '#334155',
    borderStrong: '#475569',
    rowActive: '#1D4ED8',
    rowActiveText: '#FFFFFF',
  },
  {
    id: 'emeraldDark',
    name: 'ليلي زمردي (Emerald Dark)',
    isDark: true,
    accent: '#059669',
    accentDark: '#065F46',
    accentSoft: '#112E26',
    bg: '#071915',
    surface: '#0D2620',
    surfaceAlt: '#12322A',
    sidebar: '#0A1F1A',
    toolbar: '#0A1F1A',
    tabs: '#163D33',
    text: '#ECFDF5',
    textMuted: '#6EE7B7',
    border: '#1F5143',
    borderStrong: '#2D6A58',
    rowActive: '#047857',
    rowActiveText: '#FFFFFF',
  },
];

export const ARABIC_FONTS = [
  { id: 'Cairo', label: 'Cairo — كايرو (الافتراضي)' },
  { id: 'Tajawal', label: 'Tajawal — تجوال' },
  { id: 'Almarai', label: 'Almarai — المراعي' },
  { id: 'Rubik', label: 'Rubik — روبيك عصري' },
  { id: 'IBM Plex Sans Arabic', label: 'IBM Plex Sans Arabic' },
  { id: 'Changa', label: 'Changa — تشانجا' },
  { id: 'Noto Kufi Arabic', label: 'Noto Kufi Arabic — كوفي' },
  { id: 'Readex Pro', label: 'Readex Pro — ريدكس برو' },
  { id: 'Amiri', label: 'Amiri — أميري كلاسيك' },
  { id: 'Tahoma', label: 'Tahoma — تاهوما' },
  { id: 'Segoe UI', label: 'Segoe UI — ويندوز 11' },
];

export const BUTTON_ANIMATIONS: Array<{ id: ButtonAnimId; label: string }> = [
  { id: 'lift', label: 'رفع ناعم' },
  { id: 'scale', label: 'تكبير انسيابي' },
  { id: 'bounce', label: 'ارتداد مرن' },
  { id: 'shine', label: 'لمعة ضوئية عابرة' },
  { id: 'glow', label: 'توهج مضيء' },
  { id: 'pulse', label: 'نبض هادئ' },
  { id: 'press', label: 'ضغطة كاشير لمسية' },
  { id: 'none', label: 'بدون حركة' },
];

export const MENU_ANIMATIONS: Array<{ id: MenuAnimId; label: string }> = [
  { id: 'win11Glass', label: 'ويندوز 11 زجاجي' },
  { id: 'slideRight', label: 'انزلاق من اليمين' },
  { id: 'spring', label: 'حركة مرنة نابضة' },
  { id: 'fade', label: 'تلاشي هادئ' },
  { id: 'instant', label: 'فوري' },
];

export const BUTTON_PRESETS: Array<{ id: string; name: string; config: Partial<ButtonCustomization> }> = [
  {
    id: 'classic',
    name: 'كلاسيك ERP',
    config: {
      mode: 'individual',
      save: { bg: '#047857', hoverBg: '#065F46', text: '#FFFFFF' },
      print: { bg: '#1A6B8A', hoverBg: '#135068', text: '#FFFFFF' },
      danger: { bg: '#DC2626', hoverBg: '#B91C1C', text: '#FFFFFF' },
      hold: { bg: '#D97706', hoverBg: '#B45309', text: '#FFFFFF' },
      secondary: { bg: '#475569', hoverBg: '#334155', text: '#FFFFFF' },
      radius: 4,
      borderWidth: 1,
      shadow: false,
      animation: 'lift',
    },
  },
  {
    id: 'modern',
    name: 'مودرن ناعم',
    config: {
      mode: 'individual',
      save: { bg: '#10B981', hoverBg: '#059669', text: '#FFFFFF' },
      print: { bg: '#0EA5E9', hoverBg: '#0284C7', text: '#FFFFFF' },
      danger: { bg: '#F43F5E', hoverBg: '#E11D48', text: '#FFFFFF' },
      hold: { bg: '#F59E0B', hoverBg: '#D97706', text: '#111827' },
      secondary: { bg: '#64748B', hoverBg: '#475569', text: '#FFFFFF' },
      radius: 10,
      borderWidth: 0,
      shadow: true,
      animation: 'scale',
    },
  },
  {
    id: 'pill',
    name: 'دائري كاشير',
    config: {
      mode: 'individual',
      save: { bg: '#15803D', hoverBg: '#166534', text: '#FFFFFF' },
      print: { bg: '#1D4ED8', hoverBg: '#1E40AF', text: '#FFFFFF' },
      danger: { bg: '#B91C1C', hoverBg: '#991B1B', text: '#FFFFFF' },
      hold: { bg: '#C2410C', hoverBg: '#9A3412', text: '#FFFFFF' },
      secondary: { bg: '#334155', hoverBg: '#1E293B', text: '#FFFFFF' },
      radius: 20,
      borderWidth: 1,
      shadow: true,
      animation: 'press',
    },
  },
  {
    id: 'unifiedPetrol',
    name: 'موحّد بترولي',
    config: {
      mode: 'unified',
      unified: { bg: '#1A6B8A', hoverBg: '#135068', text: '#FFFFFF' },
      radius: 6,
      borderWidth: 1,
      shadow: false,
      animation: 'shine',
    },
  },
  {
    id: 'highContrast',
    name: 'تباين عالٍ',
    config: {
      mode: 'individual',
      save: { bg: '#064E3B', hoverBg: '#022C22', text: '#ECFDF5' },
      print: { bg: '#0C4A6E', hoverBg: '#082F49', text: '#F0F9FF' },
      danger: { bg: '#7F1D1D', hoverBg: '#450A0A', text: '#FEF2F2' },
      hold: { bg: '#78350F', hoverBg: '#451A03', text: '#FFFBEB' },
      secondary: { bg: '#1E293B', hoverBg: '#0F172A', text: '#F8FAFC' },
      radius: 4,
      borderWidth: 2,
      borderColor: '#0F172A',
      shadow: false,
      animation: 'glow',
    },
  },
];

export const MENU_COLOR_PRESETS: Array<{ id: string; name: string; colors: Partial<MenuHomeSettings> }> = [
  {
    id: 'win11Light',
    name: 'زجاجي فاتح',
    colors: {
      menuBg: '#FFFFFF',
      menuOpacity: 88,
      menuText: '#0F172A',
      menuBtnBg: '#F1F5F9',
      menuBtnText: '#1E293B',
      menuBtnHoverBg: '#E0F2FE',
      menuBtnActiveBg: '#1A6B8A',
    },
  },
  {
    id: 'win11Dark',
    name: 'زجاجي ليلي',
    colors: {
      menuBg: '#0F172A',
      menuOpacity: 88,
      menuText: '#F1F5F9',
      menuBtnBg: '#1E293B',
      menuBtnText: '#E2E8F0',
      menuBtnHoverBg: '#334155',
      menuBtnActiveBg: '#2563EB',
    },
  },
  {
    id: 'petrolGlass',
    name: 'بترولي أنيق',
    colors: {
      menuBg: '#135068',
      menuOpacity: 92,
      menuText: '#FFFFFF',
      menuBtnBg: '#1A6B8A',
      menuBtnText: '#FFFFFF',
      menuBtnHoverBg: '#0284C7',
      menuBtnActiveBg: '#0EA5E9',
    },
  },
  {
    id: 'emeraldGlass',
    name: 'زمردي هادئ',
    colors: {
      menuBg: '#064E3B',
      menuOpacity: 92,
      menuText: '#ECFDF5',
      menuBtnBg: '#047857',
      menuBtnText: '#FFFFFF',
      menuBtnHoverBg: '#059669',
      menuBtnActiveBg: '#10B981',
    },
  },
  {
    id: 'slateClean',
    name: 'رمادي عملي',
    colors: {
      menuBg: '#1E293B',
      menuOpacity: 94,
      menuText: '#F8FAFC',
      menuBtnBg: '#334155',
      menuBtnText: '#F1F5F9',
      menuBtnHoverBg: '#475569',
      menuBtnActiveBg: '#0284C7',
    },
  },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  isDarkMode: false,
  themeId: 'default',
  fontFamily: 'Cairo',
  fontSize: 13,
  fontScale: 100,
  fontWeight: 'medium',
  tableHeaderBg: '',
  tableHeaderText: '#FFFFFF',
  rowActiveBg: '',
  rowActiveText: '',
};

export const DEFAULT_BUTTONS: ButtonCustomization = {
  presetId: 'classic',
  mode: 'individual',
  unified: { bg: '#1A6B8A', hoverBg: '#135068', text: '#FFFFFF' },
  save: { bg: '#047857', hoverBg: '#065F46', text: '#FFFFFF' },
  print: { bg: '#1A6B8A', hoverBg: '#135068', text: '#FFFFFF' },
  danger: { bg: '#DC2626', hoverBg: '#B91C1C', text: '#FFFFFF' },
  hold: { bg: '#D97706', hoverBg: '#B45309', text: '#FFFFFF' },
  secondary: { bg: '#475569', hoverBg: '#334155', text: '#FFFFFF' },
  animation: 'lift',
  radius: 5,
  borderWidth: 1,
  borderColor: 'rgba(15, 23, 42, 0.2)',
  shadow: false,
  fontWeight: 'bold',
};

export const DEFAULT_MENU_HOME: MenuHomeSettings = {
  homeCardStyle: 'glass',
  showWelcomeBanner: true,
  bannerTitle: 'مرحباً بك في التاجر برو',
  bannerSubtitle: 'إدارة المبيعات والمخزون والتقسيط ونقطة البيع بسرعة فائقة',
  menuAnimation: 'win11Glass',
  menuPresetId: 'win11Light',
  menuBg: '#FFFFFF',
  menuOpacity: 88,
  menuText: '#0F172A',
  menuBtnBg: '#F1F5F9',
  menuBtnText: '#1E293B',
  menuBtnHoverBg: '#E0F2FE',
  menuBtnActiveBg: '#1A6B8A',
};

export const DEFAULT_POS_CONFIG: PosCustomization = {
  colors: {
    total: { bg: '#E0F2FE', text: '#0F172A' },
    net: { bg: '#1A6B8A', text: '#FFFFFF' },
    paid: { bg: '#DCFCE7', text: '#14532D' },
    remaining: { bg: '#FEE2E2', text: '#991B1B' },
    prevBalance: { bg: '#FEF3C7', text: '#92400E' },
  },
  visibility: {
    showPrevBalance: true,
    showQuickGrid: true,
    showTax: true,
    showDiscount: true,
    showNotes: true,
    showShortcuts: true,
    showCameraBtn: true,
    showWhatsappBtn: true,
    showPdfBtn: true,
    showPriceCheckBtn: true,
    showQuickAddItemBtn: true,
    showHoldBtn: true,
    showUndoBtn: true,
    showTimeClock: true,
  },
};

export const DEFAULT_INVOICE_TEMPLATE: InvoiceTemplateSettings = {
  defaultTemplate: 'A4',
  headerBgColor: '#1A6B8A',
  headerTextColor: '#FFFFFF',
  tableStripeColor: '#F8FAFC',
  accentColor: '#1A6B8A',
  paperMarginMm: 10,
  fontScalePercent: 100,
  showLogo: true,
  showStoreAddress: true,
  showStorePhone: true,
  showCashier: true,
  showBranch: true,
  showSalesperson: true,
  showVat: true,
  showTaxNumber: true,
  showCommercialReg: true,
  showQrCode: true,
  showWatermark: false,
  watermarkText: 'نسخة أصلية',
  showFooterNote: true,
};

export const DEFAULT_WELCOME_MESSAGE: WelcomeMessageSettings = {
  enabled: true,
  message: 'شكراً لزيارتك الأولى! نتشرف بخدمتك دائماً ونسعد بثقتك بنا.',
  discountCode: 'WELCOME10',
};

export function fontWeightNumeric(mode: FontWeightMode): number {
  if (mode === 'extrabold') return 800;
  if (mode === 'bold') return 700;
  if (mode === 'light') return 300;
  return 500;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(2)})`;
}

export function applySettingsToDocument(settings: StoreSettings): void {
  const { appearance, buttons } = settings;
  const theme = ERP_THEMES.find((t) => t.id === appearance.themeId) ?? ERP_THEMES[0];
  const darkActive = appearance.isDarkMode || theme.isDark;
  const root = document.documentElement;
  root.classList.toggle('dark', darkActive);

  const bg = darkActive && !theme.isDark ? '#0B1220' : theme.bg;
  const surface = darkActive && !theme.isDark ? '#111827' : theme.surface;
  const surfaceAlt = darkActive && !theme.isDark ? '#162033' : theme.surfaceAlt;
  const sidebar = darkActive && !theme.isDark ? '#0F172A' : theme.sidebar;
  const toolbar = darkActive && !theme.isDark ? '#0F172A' : theme.toolbar;
  const tabs = darkActive && !theme.isDark ? '#1E293B' : theme.tabs;
  const text = darkActive && !theme.isDark ? '#F1F5F9' : theme.text;
  const textMuted = darkActive && !theme.isDark ? '#94A3B8' : theme.textMuted;
  const border = darkActive && !theme.isDark ? '#334155' : theme.border;
  const borderStrong = darkActive && !theme.isDark ? '#475569' : theme.borderStrong;

  const computedFontPx = Math.round(((appearance.fontScale || 100) / 100) * 13 * 10) / 10;

  root.style.setProperty('--erp-accent', theme.accent);
  root.style.setProperty('--erp-accent-dark', theme.accentDark);
  root.style.setProperty('--erp-accent-soft', darkActive ? '#1E293B' : theme.accentSoft);
  root.style.setProperty('--erp-header-bg', theme.accentGradient ?? theme.accentDark);
  root.style.setProperty('--erp-bg', bg);
  root.style.setProperty('--erp-surface', surface);
  root.style.setProperty('--erp-surface-alt', surfaceAlt);
  root.style.setProperty('--erp-sidebar', sidebar);
  root.style.setProperty('--erp-toolbar', toolbar);
  root.style.setProperty('--erp-tabs', tabs);
  root.style.setProperty('--erp-text', text);
  root.style.setProperty('--erp-text-muted', textMuted);
  root.style.setProperty('--erp-border', border);
  root.style.setProperty('--erp-border-strong', borderStrong);
  root.style.setProperty('--erp-th-bg', appearance.tableHeaderBg || theme.accent);
  root.style.setProperty('--erp-th-text', appearance.tableHeaderText || '#FFFFFF');
  root.style.setProperty('--erp-row-active', appearance.rowActiveBg || (darkActive ? '#1D4ED8' : theme.rowActive));
  root.style.setProperty('--erp-row-active-text', appearance.rowActiveText || (darkActive ? '#FFFFFF' : theme.rowActiveText));
  root.style.setProperty('--erp-font-family', `"${appearance.fontFamily}", "Cairo", "Segoe UI", Tahoma, sans-serif`);
  root.style.setProperty('--erp-font-size', `${Math.max(9.5, Math.min(18, computedFontPx))}px`);
  root.style.setProperty('--erp-font-weight', String(fontWeightNumeric(appearance.fontWeight)));

  // Button design tokens
  root.style.setProperty('--erp-btn-radius', `${buttons.radius}px`);
  root.style.setProperty('--erp-btn-bw', `${buttons.borderWidth}px`);
  root.style.setProperty('--erp-btn-bc', buttons.borderColor);
  root.style.setProperty('--erp-btn-fw', String(fontWeightNumeric(buttons.fontWeight)));
  root.style.setProperty('--erp-btn-shadow', buttons.shadow ? '0 3px 10px rgba(15,23,42,0.18)' : 'none');
}

export function getButtonColors(buttons: ButtonCustomization, role: 'save' | 'print' | 'danger' | 'hold' | 'secondary') {
  return buttons.mode === 'unified' ? buttons.unified : buttons[role];
}

export function getButtonAnimClass(anim: ButtonAnimId): string {
  switch (anim) {
    case 'lift':
      return 'erp-anim-lift';
    case 'scale':
      return 'erp-anim-scale';
    case 'bounce':
      return 'erp-anim-bounce';
    case 'shine':
      return 'erp-anim-shine';
    case 'glow':
      return 'erp-anim-glow';
    case 'pulse':
      return 'erp-anim-pulse';
    case 'press':
      return 'erp-anim-press';
    default:
      return '';
  }
}

export function getMenuAnimClass(anim: MenuAnimId): string {
  switch (anim) {
    case 'win11Glass':
      return 'erp-menu-win11';
    case 'slideRight':
      return 'erp-menu-slide';
    case 'spring':
      return 'erp-menu-spring';
    case 'fade':
      return 'erp-menu-fade';
    default:
      return '';
  }
}
