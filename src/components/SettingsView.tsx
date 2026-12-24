import React, { useRef, useState } from 'react';
import {
  Store,
  Palette,
  MousePointerClick,
  LayoutDashboard,
  SlidersHorizontal,
  FileSpreadsheet,
  Image as ImageIcon,
  MessageSquareHeart,
  Save,
  RotateCcw,
  Undo2,
  Sun,
  Moon,
  Upload,
  Trash2,
  Download,
  History,
  Maximize2,
} from 'lucide-react';
import {
  BackupEntry,
  ButtonColorSet,
  ButtonCustomization,
  ErpDatabase,
  FontWeightMode,
  InvoiceTemplateId,
  MenuHomeSettings,
  PosCustomization,
  StoreSettings,
} from '../types/erp';
import {
  ARABIC_FONTS,
  BUTTON_ANIMATIONS,
  BUTTON_PRESETS,
  DEFAULT_APPEARANCE,
  DEFAULT_BUTTONS,
  DEFAULT_INVOICE_TEMPLATE,
  DEFAULT_MENU_HOME,
  DEFAULT_POS_CONFIG,
  DEFAULT_WELCOME_MESSAGE,
  ERP_THEMES,
  MENU_ANIMATIONS,
  MENU_COLOR_PRESETS,
  hexToRgba,
} from '../utils/themes';
import { loadAutoBackups } from '../data/erpStore';
import { CustomActionBtn } from './CustomActionBtn';
import { InvoiceTemplateEditorModal } from './InvoiceTemplateEditorModal';

interface SettingsViewProps {
  db: ErpDatabase;
  onLiveSettingsChange: (settings: StoreSettings) => void;
  onSaveSettings: (settings: StoreSettings) => void;
  onRestoreDatabase: (next: ErpDatabase) => void;
  onRunAutoBackupNow: () => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

type SettingsTab =
  | 'appearance'
  | 'buttons'
  | 'menuHome'
  | 'store'
  | 'invoice'
  | 'media'
  | 'pos'
  | 'welcome';

export function SettingsView({
  db,
  onLiveSettingsChange,
  onSaveSettings,
  onRestoreDatabase,
  onRunAutoBackupNow,
  notify,
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [savedSnapshot, setSavedSnapshot] = useState<StoreSettings>(() => structuredClone(db.settings));
  const [historyStack, setHistoryStack] = useState<StoreSettings[]>([]);
  const [backups, setBackups] = useState<BackupEntry[]>(() => loadAutoBackups());
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const homeBgRef = useRef<HTMLInputElement>(null);
  const loginBgRef = useRef<HTMLInputElement>(null);
  const lockBgRef = useRef<HTMLInputElement>(null);

  const s = db.settings;

  const commitLive = (next: StoreSettings) => {
    setHistoryStack((h) => [structuredClone(s), ...h].slice(0, 15));
    onLiveSettingsChange(next);
  };

  const update = (patch: Partial<StoreSettings>) => commitLive({ ...s, ...patch });
  const updateAppearance = (patch: Partial<StoreSettings['appearance']>) =>
    commitLive({ ...s, appearance: { ...s.appearance, ...patch } });
  const updateButtons = (patch: Partial<ButtonCustomization>) =>
    commitLive({ ...s, buttons: { ...s.buttons, ...patch } });
  const updateMenuHome = (patch: Partial<MenuHomeSettings>) =>
    commitLive({ ...s, menuHome: { ...s.menuHome, ...patch } });
  const updateInvoiceTemplate = (patch: Partial<StoreSettings['invoiceTemplate']>) =>
    commitLive({ ...s, invoiceTemplate: { ...s.invoiceTemplate, ...patch } });
  const updateWelcome = (patch: Partial<StoreSettings['welcomeMessage']>) =>
    commitLive({ ...s, welcomeMessage: { ...s.welcomeMessage, ...patch } });

  const updateBtnColor = (role: 'unified' | 'save' | 'print' | 'danger' | 'hold' | 'secondary', key: keyof ButtonColorSet, val: string) => {
    commitLive({
      ...s,
      buttons: {
        ...s.buttons,
        [role]: { ...s.buttons[role], [key]: val },
      },
    });
  };

  const updatePosColor = (key: keyof PosCustomization['colors'], field: 'bg' | 'text', val: string) => {
    commitLive({
      ...s,
      posConfig: {
        ...s.posConfig,
        colors: { ...s.posConfig.colors, [key]: { ...s.posConfig.colors[key], [field]: val } },
      },
    });
  };

  const updatePosVisibility = (key: keyof PosCustomization['visibility'], val: boolean) => {
    commitLive({
      ...s,
      posConfig: {
        ...s.posConfig,
        visibility: { ...s.posConfig.visibility, [key]: val },
      },
    });
  };

  const readImageFile = (e: React.ChangeEvent<HTMLInputElement>, onDone: (dataUrl: string) => void, label: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onDone(String(reader.result));
      notify(`تم تحميل ${label} ومعاينته فوراً`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    setSavedSnapshot(structuredClone(s));
    setHistoryStack([]);
    onSaveSettings(s);
    notify('تم تطبيق وحفظ جميع الإعدادات بنجاح', 'success');
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return notify('لا توجد تغييرات سابقة للتراجع عنها', 'info');
    const [prev, ...rest] = historyStack;
    setHistoryStack(rest);
    onLiveSettingsChange(prev);
    notify('تم التراجع عن آخر تعديل', 'info');
  };

  const handleReload = () => {
    onLiveSettingsChange(structuredClone(savedSnapshot));
    setHistoryStack([]);
    notify('تمت إعادة تحميل آخر إعدادات محفوظة', 'info');
  };

  const handleRestoreDefaults = () => {
    commitLive({
      ...s,
      appearance: structuredClone(DEFAULT_APPEARANCE),
      buttons: structuredClone(DEFAULT_BUTTONS),
      menuHome: structuredClone(DEFAULT_MENU_HOME),
      posConfig: structuredClone(DEFAULT_POS_CONFIG),
      invoiceTemplate: structuredClone(DEFAULT_INVOICE_TEMPLATE),
      welcomeMessage: structuredClone(DEFAULT_WELCOME_MESSAGE),
    });
    notify('تمت استعادة الإعدادات الافتراضية للمعاينة — اضغط تطبيق وحفظ للتثبيت', 'info');
  };

  const downloadBackup = (b: BackupEntry) => {
    const blob = new Blob([JSON.stringify(b.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = b.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'appearance', label: 'المظهر والثيمات', icon: Palette },
    { id: 'buttons', label: 'الأزرار الفرعية', icon: MousePointerClick },
    { id: 'menuHome', label: 'القائمة والرئيسية', icon: LayoutDashboard },
    { id: 'store', label: 'بيانات المحل', icon: Store },
    { id: 'invoice', label: 'قوالب الفواتير', icon: FileSpreadsheet },
    { id: 'media', label: 'الشعار والخلفية', icon: ImageIcon },
    { id: 'pos', label: 'شاشة المبيعات', icon: SlidersHorizontal },
    { id: 'welcome', label: 'رسالة الترحيب', icon: MessageSquareHeart },
  ];

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden p-2.5">
      {/* Top Action Bar */}
      <div className="erp-surface flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2">
        <div className="text-sm font-bold text-[var(--erp-accent)]">الإعدادات والتخصيص الشامل (معاينة حية)</div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <CustomActionBtn buttons={s.buttons} roleVariant="save" onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            <span>تطبيق وحفظ</span>
          </CustomActionBtn>
          <button onClick={handleUndo} disabled={historyStack.length === 0} className="erp-btn">
            <Undo2 className="h-3.5 w-3.5" />
            <span>تراجع</span>
          </button>
          <button onClick={handleReload} className="erp-btn">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة تحميل</span>
          </button>
          <button onClick={handleRestoreDefaults} className="erp-btn text-amber-700">
            <span>الافتراضي</span>
          </button>
        </div>
      </div>

      {/* 8 Tabs Navigation */}
      <div className="erp-surface flex flex-wrap items-center justify-center gap-1 rounded border p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`erp-btn min-h-[30px] px-2.5 text-xs ${active ? 'erp-btn-primary' : ''}`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="erp-surface flex-1 overflow-auto rounded border p-4">
        {/* ==================== 1. APPEARANCE & THEMES ==================== */}
        {activeTab === 'appearance' && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="font-bold">وضع الإضاءة العام للنظام:</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateAppearance({ isDarkMode: false, themeId: s.appearance.themeId === 'midnight' || s.appearance.themeId === 'emeraldDark' ? 'default' : s.appearance.themeId })}
                  className={`erp-btn ${!s.appearance.isDarkMode ? 'erp-btn-primary' : ''}`}
                >
                  <Sun className="h-4 w-4" />
                  <span>الوضع النهاري</span>
                </button>
                <button
                  onClick={() => updateAppearance({ isDarkMode: true })}
                  className={`erp-btn ${s.appearance.isDarkMode ? 'erp-btn-primary' : ''}`}
                >
                  <Moon className="h-4 w-4" />
                  <span>الوضع الليلي</span>
                </button>
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-bold">9 ثيمات لونية احترافية (معاينة فورية):</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {ERP_THEMES.map((t) => {
                  const selected = s.appearance.themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => updateAppearance({ themeId: t.id, isDarkMode: t.isDark, tableHeaderBg: '', rowActiveBg: '' })}
                      className={`flex flex-col items-center gap-2 rounded border-2 p-2.5 transition-transform ${
                        selected ? 'scale-[1.03] shadow-md' : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{ borderColor: selected ? t.accent : 'var(--erp-border)', backgroundColor: t.surface, color: t.text }}
                    >
                      <div className="flex h-9 w-full overflow-hidden rounded border border-slate-400/20">
                        <div className="w-2/3" style={{ background: t.accentGradient ?? t.accent }} />
                        <div className="w-1/3" style={{ backgroundColor: t.rowActive }} />
                      </div>
                      <span className="text-xs font-bold">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-bold">مكتبة الخطوط (11 خط عربي وعالمي):</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {ARABIC_FONTS.map((f) => {
                  const active = s.appearance.fontFamily === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => updateAppearance({ fontFamily: f.id })}
                      style={{ fontFamily: `"${f.id}", sans-serif` }}
                      className={`rounded border-2 px-3 py-2.5 text-center transition-colors ${
                        active ? 'erp-btn-primary border-[var(--erp-accent-dark)]' : 'erp-surface border-[var(--erp-border)] hover:border-[var(--erp-accent)]'
                      }`}
                    >
                      <div className="text-sm font-bold">{f.label}</div>
                      <div className="mt-0.5 text-[11px] opacity-80">التاجر برو · 1234.50</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded border p-3.5 text-center" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-2 text-sm font-bold">
                  حجم الخط: <span className="font-mono text-[var(--erp-accent)]">{s.appearance.fontScale}%</span>
                </div>
                <input
                  type="range"
                  min={70}
                  max={130}
                  step={5}
                  value={s.appearance.fontScale}
                  onChange={(e) => updateAppearance({ fontScale: Number(e.target.value) })}
                  className="w-full cursor-pointer accent-[var(--erp-accent)]"
                />
                <div className="mt-1 flex justify-between font-mono text-xs opacity-70">
                  <span>70%</span><span>100%</span><span>130%</span>
                </div>
              </div>

              <div className="rounded border p-3.5 text-center" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-2.5 text-sm font-bold">وزن الخط:</div>
                <div className="flex items-center justify-center gap-2">
                  {(
                    [
                      { id: 'medium', label: 'عادي', fw: 500 },
                      { id: 'bold', label: 'عريض', fw: 700 },
                      { id: 'extrabold', label: 'عريض جداً', fw: 800 },
                    ] as Array<{ id: FontWeightMode; label: string; fw: number }>
                  ).map((w) => (
                    <button
                      key={w.id}
                      onClick={() => updateAppearance({ fontWeight: w.id })}
                      style={{ fontWeight: w.fw }}
                      className={`erp-btn flex-1 ${s.appearance.fontWeight === w.id ? 'erp-btn-primary' : ''}`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون ترويسة الجداول</span>
                <input type="color" value={s.appearance.tableHeaderBg || '#1A6B8A'} onChange={(e) => updateAppearance({ tableHeaderBg: e.target.value })} className="h-7 w-10 cursor-pointer" />
              </label>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون نص الترويسة</span>
                <input type="color" value={s.appearance.tableHeaderText || '#FFFFFF'} onChange={(e) => updateAppearance({ tableHeaderText: e.target.value })} className="h-7 w-10 cursor-pointer" />
              </label>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>لون تحديد الصف</span>
                <input type="color" value={s.appearance.rowActiveBg || '#B2EBF2'} onChange={(e) => updateAppearance({ rowActiveBg: e.target.value })} className="h-7 w-10 cursor-pointer" />
              </label>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>نص الصف المحدد</span>
                <input type="color" value={s.appearance.rowActiveText || '#0F172A'} onChange={(e) => updateAppearance({ rowActiveText: e.target.value })} className="h-7 w-10 cursor-pointer" />
              </label>
            </div>
          </div>
        )}

        {/* ==================== 2. BUTTONS CUSTOMIZATION ==================== */}
        {activeTab === 'buttons' && (
          <div className="mx-auto max-w-5xl space-y-5">
            {/* Live Buttons Preview */}
            <div className="rounded border p-4 text-center" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
              <div className="mb-3 text-xs font-bold opacity-80">معاينة تفاعلية حية — مرّر الماوس على الأزرار لتجربة الحركة:</div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <CustomActionBtn buttons={s.buttons} roleVariant="save">حفظ الفاتورة</CustomActionBtn>
                <CustomActionBtn buttons={s.buttons} roleVariant="print">طباعة الفاتورة</CustomActionBtn>
                <CustomActionBtn buttons={s.buttons} roleVariant="danger">حذف / إلغاء</CustomActionBtn>
                <CustomActionBtn buttons={s.buttons} roleVariant="hold">تعليق الفاتورة</CustomActionBtn>
                <CustomActionBtn buttons={s.buttons} roleVariant="secondary">زر فرعي</CustomActionBtn>
              </div>
            </div>

            {/* 5 Presets */}
            <div>
              <h3 className="mb-2 text-sm font-bold">5 قوالب أزرار جاهزة:</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {BUTTON_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => updateButtons({ ...p.config, presetId: p.id })}
                    className={`erp-btn ${s.buttons.presetId === p.id ? 'erp-btn-primary' : ''}`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="flex flex-wrap items-center justify-center gap-2 rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
              <span className="text-xs font-bold">نمط التلوين:</span>
              <button onClick={() => updateButtons({ mode: 'individual' })} className={`erp-btn ${s.buttons.mode === 'individual' ? 'erp-btn-primary' : ''}`}>
                تخصيص كل زر على حدة
              </button>
              <button onClick={() => updateButtons({ mode: 'unified' })} className={`erp-btn ${s.buttons.mode === 'unified' ? 'erp-btn-primary' : ''}`}>
                لون موحّد لكل الأزرار
              </button>
            </div>

            {/* Color Pickers */}
            {s.buttons.mode === 'unified' ? (
              <div className="mx-auto max-w-md rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-2 text-center text-xs font-bold">ألوان الأزرار الموحّدة</div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <label className="flex flex-col items-center gap-1"><span>لون الزر</span><input type="color" value={s.buttons.unified.bg} onChange={(e) => updateBtnColor('unified', 'bg', e.target.value)} className="h-8 w-full cursor-pointer" /></label>
                  <label className="flex flex-col items-center gap-1"><span>لون المرور</span><input type="color" value={s.buttons.unified.hoverBg} onChange={(e) => updateBtnColor('unified', 'hoverBg', e.target.value)} className="h-8 w-full cursor-pointer" /></label>
                  <label className="flex flex-col items-center gap-1"><span>لون الكلام</span><input type="color" value={s.buttons.unified.text} onChange={(e) => updateBtnColor('unified', 'text', e.target.value)} className="h-8 w-full cursor-pointer" /></label>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    { key: 'save', label: 'حفظ الفاتورة' },
                    { key: 'print', label: 'طباعة' },
                    { key: 'danger', label: 'حذف / إلغاء' },
                    { key: 'hold', label: 'تعليق' },
                    { key: 'secondary', label: 'فرعي' },
                  ] as const
                ).map((item) => {
                  const cs = s.buttons[item.key];
                  return (
                    <div key={item.key} className="space-y-2 rounded border p-2.5 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                      <div className="text-center font-bold">{item.label}</div>
                      <label className="flex items-center justify-between"><span>الزر</span><input type="color" value={cs.bg} onChange={(e) => updateBtnColor(item.key, 'bg', e.target.value)} className="h-6 w-10 cursor-pointer" /></label>
                      <label className="flex items-center justify-between"><span>المرور</span><input type="color" value={cs.hoverBg} onChange={(e) => updateBtnColor(item.key, 'hoverBg', e.target.value)} className="h-6 w-10 cursor-pointer" /></label>
                      <label className="flex items-center justify-between"><span>الكلام</span><input type="color" value={cs.text} onChange={(e) => updateBtnColor(item.key, 'text', e.target.value)} className="h-6 w-10 cursor-pointer" /></label>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 8 Hover Animations */}
            <div>
              <h3 className="mb-2 text-sm font-bold">حركة التفاعل عند مرور الماوس (8 حركات):</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BUTTON_ANIMATIONS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => updateButtons({ animation: a.id })}
                    className={`erp-btn ${s.buttons.animation === a.id ? 'erp-btn-primary' : ''}`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Geometry Controls */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded border p-3 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-1 flex justify-between font-bold"><span>استدارة الحواف</span><span className="font-mono">{s.buttons.radius}px</span></div>
                <input type="range" min={0} max={20} value={s.buttons.radius} onChange={(e) => updateButtons({ radius: Number(e.target.value) })} className="w-full accent-[var(--erp-accent)]" />
              </div>
              <div className="rounded border p-3 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-1 flex justify-between font-bold"><span>سُمك الإطار</span><span className="font-mono">{s.buttons.borderWidth}px</span></div>
                <input type="range" min={0} max={4} value={s.buttons.borderWidth} onChange={(e) => updateButtons({ borderWidth: Number(e.target.value) })} className="w-full accent-[var(--erp-accent)]" />
              </div>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                <span>ظل الأزرار</span>
                <input type="checkbox" checked={s.buttons.shadow} onChange={(e) => updateButtons({ shadow: e.target.checked })} className="h-4 w-4 accent-[var(--erp-accent)]" />
              </label>
              <div className="rounded border p-2 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-1 text-center font-bold">عُرض خط الزر</div>
                <select value={s.buttons.fontWeight} onChange={(e) => updateButtons({ fontWeight: e.target.value as FontWeightMode })} className="erp-input w-full">
                  <option value="medium">عادي</option>
                  <option value="bold">عريض</option>
                  <option value="extrabold">عريض جداً</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 3. MENU & HOME (WIN 11) ==================== */}
        {activeTab === 'menuHome' && (
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-[1fr_290px]">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded border p-3 text-center" style={{ borderColor: 'var(--erp-border)' }}>
                  <div className="mb-2 text-xs font-bold">نمط كروت الشاشة الرئيسية:</div>
                  <div className="flex gap-2">
                    <button onClick={() => updateMenuHome({ homeCardStyle: 'solid' })} className={`erp-btn flex-1 ${s.menuHome.homeCardStyle === 'solid' ? 'erp-btn-primary' : ''}`}>ملونة بالكامل</button>
                    <button onClick={() => updateMenuHome({ homeCardStyle: 'glass' })} className={`erp-btn flex-1 ${s.menuHome.homeCardStyle === 'glass' ? 'erp-btn-primary' : ''}`}>زجاجية بأيقونات</button>
                  </div>
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded border px-3 py-3 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}>
                  <span>إظهار البانر العلوي في الرئيسية</span>
                  <input type="checkbox" checked={s.menuHome.showWelcomeBanner} onChange={(e) => updateMenuHome({ showWelcomeBanner: e.target.checked })} className="h-4 w-4 accent-[var(--erp-accent)]" />
                </label>
              </div>

              {s.menuHome.showWelcomeBanner && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input value={s.menuHome.bannerTitle} onChange={(e) => updateMenuHome({ bannerTitle: e.target.value })} placeholder="عنوان البانر" className="erp-input" />
                  <input value={s.menuHome.bannerSubtitle} onChange={(e) => updateMenuHome({ bannerSubtitle: e.target.value })} placeholder="نص فرعي للبانر" className="erp-input" />
                </div>
              )}

              <div>
                <div className="mb-2 text-center text-xs font-bold">حركة ظهور القائمة الجانبية العائمة (5 حركات):</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {MENU_ANIMATIONS.map((a) => (
                    <button key={a.id} onClick={() => updateMenuHome({ menuAnimation: a.id })} className={`erp-btn text-xs ${s.menuHome.menuAnimation === a.id ? 'erp-btn-primary' : ''}`}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-center text-xs font-bold">5 قوالب ألوان جاهزة للقائمة:</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {MENU_COLOR_PRESETS.map((p) => (
                    <button key={p.id} onClick={() => updateMenuHome({ ...p.colors, menuPresetId: p.id })} className={`erp-btn text-xs ${s.menuHome.menuPresetId === p.id ? 'erp-btn-primary' : ''}`}>
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>خلفية القائمة</span><input type="color" value={s.menuHome.menuBg} onChange={(e) => updateMenuHome({ menuBg: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>لون الكلام</span><input type="color" value={s.menuHome.menuText} onChange={(e) => updateMenuHome({ menuText: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>لون الأزرار</span><input type="color" value={s.menuHome.menuBtnBg} onChange={(e) => updateMenuHome({ menuBtnBg: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>كلام الأزرار</span><input type="color" value={s.menuHome.menuBtnText} onChange={(e) => updateMenuHome({ menuBtnText: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>عند المرور</span><input type="color" value={s.menuHome.menuBtnHoverBg} onChange={(e) => updateMenuHome({ menuBtnHoverBg: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
                <label className="flex items-center justify-between rounded border px-2.5 py-2" style={{ borderColor: 'var(--erp-border)' }}><span>الزر النشط</span><input type="color" value={s.menuHome.menuBtnActiveBg} onChange={(e) => updateMenuHome({ menuBtnActiveBg: e.target.value })} className="h-6 w-9 cursor-pointer" /></label>
              </div>

              <div className="rounded border p-3 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                <div className="mb-1 flex justify-between font-bold"><span>شفافية الخلفية الزجاجية</span><span className="font-mono">{s.menuHome.menuOpacity}%</span></div>
                <input type="range" min={45} max={100} value={s.menuHome.menuOpacity} onChange={(e) => updateMenuHome({ menuOpacity: Number(e.target.value) })} className="w-full accent-[var(--erp-accent)]" />
              </div>
            </div>

            {/* Live Floating Menu Preview */}
            <div className="rounded-lg bg-gradient-to-br from-sky-600/20 via-slate-300/30 to-teal-600/20 p-3">
              <div className="mb-2 text-center text-xs font-bold">معاينة حية للقائمة</div>
              <div
                className="space-y-1.5 rounded-lg border border-white/40 p-3 shadow-lg backdrop-blur-md"
                style={{
                  backgroundColor: hexToRgba(s.menuHome.menuBg, s.menuHome.menuOpacity / 100),
                  color: s.menuHome.menuText,
                }}
              >
                <div className="mb-2 text-center text-xs font-bold">القائمة السريعة</div>
                <div className="rounded px-3 py-2 text-center text-xs font-bold text-white" style={{ backgroundColor: s.menuHome.menuBtnActiveBg }}>
                  فاتورة مبيعات (نشط)
                </div>
                <div className="rounded px-3 py-2 text-center text-xs font-semibold" style={{ backgroundColor: s.menuHome.menuBtnBg, color: s.menuHome.menuBtnText }}>
                  دليل الأصناف والمخزون
                </div>
                <div className="rounded px-3 py-2 text-center text-xs font-semibold" style={{ backgroundColor: s.menuHome.menuBtnHoverBg, color: s.menuHome.menuBtnText }}>
                  الأقساط (عند المرور)
                </div>
                <div className="rounded px-3 py-2 text-center text-xs font-semibold" style={{ backgroundColor: s.menuHome.menuBtnBg, color: s.menuHome.menuBtnText }}>
                  التقارير المالية
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4. STORE INFO ==================== */}
        {activeTab === 'store' && (
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              <div><label className="mb-1 block text-center text-xs font-bold">اسم المحل / النشاط</label><input value={s.storeName} onChange={(e) => update({ storeName: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">الهاتف الأساسي</label><input value={s.phone} onChange={(e) => update({ phone: e.target.value })} className="erp-input w-full font-mono" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">الهاتف الإضافي (يختفي لو فارغ)</label><input value={s.phoneSecondary} onChange={(e) => update({ phoneSecondary: e.target.value })} className="erp-input w-full font-mono" /></div>
              <div className="md:col-span-2"><label className="mb-1 block text-center text-xs font-bold">العنوان التجاري</label><input value={s.address} onChange={(e) => update({ address: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">اسم الفرع</label><input value={s.branchName} onChange={(e) => update({ branchName: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">اسم الكاشير</label><input value={s.activeUser} onChange={(e) => update({ activeUser: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">اسم المندوب</label><input value={s.salespersonName} onChange={(e) => update({ salespersonName: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">العملة</label><input value={s.currencyName} onChange={(e) => update({ currencyName: e.target.value })} className="erp-input w-full" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">ضريبة القيمة المضافة %</label><input type="number" min={0} max={100} value={s.vatPercent} onChange={(e) => update({ vatPercent: Number(e.target.value) || 0 })} className="erp-input w-full font-mono" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">الرقم الضريبي</label><input value={s.taxNumber} onChange={(e) => update({ taxNumber: e.target.value })} className="erp-input w-full font-mono" /></div>
              <div><label className="mb-1 block text-center text-xs font-bold">السجل التجاري</label><input value={s.commercialReg} onChange={(e) => update({ commercialReg: e.target.value })} className="erp-input w-full font-mono" /></div>
              <div className="md:col-span-3"><label className="mb-1 block text-center text-xs font-bold">رسالة تذييل الفاتورة</label><input value={s.footerNote} onChange={(e) => update({ footerNote: e.target.value })} className="erp-input w-full" /></div>
            </div>

            <p className="text-center text-xs opacity-75">
              ملاحظة: أي خانة تُترك فارغة هنا تختفي تلقائياً من شكل الفاتورة عند الطباعة.
            </p>

            {/* Rolling 30 Auto-Backups */}
            <div className="rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <History className="h-4 w-4 text-[var(--erp-accent)]" />
                  <span>سجل النسخ الاحتياطي التلقائي (آخر 30 نسخة)</span>
                </div>
                <button
                  onClick={() => {
                    onRunAutoBackupNow();
                    setBackups(loadAutoBackups());
                  }}
                  className="erp-btn erp-btn-primary"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>أخذ نسخة الآن</span>
                </button>
              </div>
              {backups.length === 0 ? (
                <p className="py-3 text-center text-xs opacity-70">لا توجد نسخ بعد — يتم الحفظ تلقائياً عند الإغلاق.</p>
              ) : (
                <div className="max-h-44 overflow-auto">
                  <table className="erp-grid">
                    <thead><tr><th>اسم الملف</th><th>التاريخ</th><th>الحجم</th><th>إجراء</th></tr></thead>
                    <tbody>
                      {backups.map((b) => (
                        <tr key={b.id}>
                          <td className="font-mono text-xs" dir="ltr">{b.fileName}</td>
                          <td className="text-xs">{b.timestamp}</td>
                          <td className="font-mono text-xs">{Math.round(b.sizeBytes / 1024)} KB</td>
                          <td>
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => downloadBackup(b)} className="erp-btn min-h-[26px] px-2 text-xs">تحميل</button>
                              <button onClick={() => { onRestoreDatabase(b.data); notify(`تمت استعادة ${b.fileName}`, 'success'); }} className="erp-btn erp-btn-primary min-h-[26px] px-2 text-xs">استعادة</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 5. INVOICE TEMPLATES ==================== */}
        {activeTab === 'invoice' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border p-3" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="text-sm font-bold">قوالب طباعة الفواتير والإيصالات</div>
              <button onClick={() => setShowTemplateEditor(true)} className="erp-btn erp-btn-primary">
                <Maximize2 className="h-4 w-4" />
                <span>فتح محرّر القوالب بشاشة كاملة</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(
                [
                  { id: 'A4', label: 'A4 كاملة' },
                  { id: 'A5', label: 'A5 عصرية' },
                  { id: 'A5-classic', label: 'A5 كلاسيك' },
                  { id: '80mm', label: 'ريسيت حراري 80مم' },
                  { id: 'modern', label: 'قالب مودرن' },
                  { id: 'classic', label: 'قالب كلاسيك' },
                ] as Array<{ id: InvoiceTemplateId; label: string }>
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => updateInvoiceTemplate({ defaultTemplate: tpl.id })}
                  className={`erp-btn h-11 ${s.invoiceTemplate.defaultTemplate === tpl.id ? 'erp-btn-primary' : ''}`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}><span>لون الرأس</span><input type="color" value={s.invoiceTemplate.headerBgColor} onChange={(e) => updateInvoiceTemplate({ headerBgColor: e.target.value })} className="h-7 w-10" /></label>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}><span>لون النص</span><input type="color" value={s.invoiceTemplate.headerTextColor} onChange={(e) => updateInvoiceTemplate({ headerTextColor: e.target.value })} className="h-7 w-10" /></label>
              <label className="flex items-center justify-between rounded border px-3 py-2 text-xs font-bold" style={{ borderColor: 'var(--erp-border)' }}><span>لون الصف التبادلي</span><input type="color" value={s.invoiceTemplate.tableStripeColor} onChange={(e) => updateInvoiceTemplate({ tableStripeColor: e.target.value })} className="h-7 w-10" /></label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {(
                [
                  { key: 'showLogo', label: 'إظهار الشعار' },
                  { key: 'showQrCode', label: 'رمز QR للفاتورة' },
                  { key: 'showWatermark', label: 'علامة مائية' },
                  { key: 'showTaxNumber', label: 'الرقم الضريبي' },
                  { key: 'showCommercialReg', label: 'السجل التجاري' },
                  { key: 'showFooterNote', label: 'رسالة التذييل' },
                ] as const
              ).map((tg) => (
                <label key={tg.key} className="flex cursor-pointer items-center justify-between rounded border px-3 py-2 font-semibold" style={{ borderColor: 'var(--erp-border)' }}>
                  <span>{tg.label}</span>
                  <input type="checkbox" checked={s.invoiceTemplate[tg.key]} onChange={(e) => updateInvoiceTemplate({ [tg.key]: e.target.checked })} className="h-4 w-4 accent-[var(--erp-accent)]" />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ==================== 6. LOGO & BACKGROUNDS ==================== */}
        {activeTab === 'media' && (
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">
            {/* Store Logo */}
            <div className="space-y-3 rounded border p-4 text-center" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="erp-section-header rounded py-1.5 text-xs font-bold">شعار المحل (PNG شفاف)</div>
              <div className="flex h-36 items-center justify-center rounded border-2 border-dashed p-3" style={{ borderColor: 'var(--erp-border-strong)' }}>
                {s.logoDataUrl ? <img src={s.logoDataUrl} alt="logo" className="max-h-full max-w-full object-contain" /> : <span className="text-xs opacity-60">لا يوجد شعار</span>}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button onClick={() => logoInputRef.current?.click()} className="erp-btn erp-btn-primary"><Upload className="h-3.5 w-3.5" /><span>رفع شعار</span></button>
                {s.logoDataUrl && <button onClick={() => update({ logoDataUrl: '' })} className="erp-btn text-red-600"><Trash2 className="h-3.5 w-3.5" /><span>حذف</span></button>}
              </div>
              <label className="flex items-center justify-between text-xs font-bold"><span>إظهار الشعار بالشريط العلوي</span><input type="checkbox" checked={s.showLogoInHeader} onChange={(e) => update({ showLogoInHeader: e.target.checked })} className="h-4 w-4 accent-[var(--erp-accent)]" /></label>
              <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => readImageFile(e, (d) => update({ logoDataUrl: d }), 'شعار المحل')} />
            </div>

            {/* Home Background */}
            <div className="space-y-3 rounded border p-4 text-center" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="erp-section-header rounded py-1.5 text-xs font-bold">خلفية الشاشة الرئيسية</div>
              <div className="flex h-36 items-center justify-center overflow-hidden rounded border-2 border-dashed" style={{ borderColor: 'var(--erp-border-strong)' }}>
                {s.homeBgDataUrl ? <img src={s.homeBgDataUrl} alt="home bg" className="h-full w-full object-cover" /> : <span className="text-xs opacity-60">الافتراضية</span>}
              </div>
              <div className="flex justify-center gap-2">
                <button onClick={() => homeBgRef.current?.click()} className="erp-btn erp-btn-primary"><Upload className="h-3.5 w-3.5" /><span>رفع خلفية</span></button>
                {s.homeBgDataUrl && <button onClick={() => update({ homeBgDataUrl: '' })} className="erp-btn text-red-600"><Trash2 className="h-3.5 w-3.5" /><span>حذف</span></button>}
              </div>
              <input ref={homeBgRef} type="file" accept="image/*" className="hidden" onChange={(e) => readImageFile(e, (d) => update({ homeBgDataUrl: d }), 'خلفية الرئيسية')} />
            </div>

            {/* Login Background */}
            <div className="space-y-3 rounded border p-4 text-center" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="erp-section-header rounded py-1.5 text-xs font-bold">خلفية شاشة تسجيل الدخول</div>
              <div className="flex h-36 items-center justify-center overflow-hidden rounded border-2 border-dashed" style={{ borderColor: 'var(--erp-border-strong)' }}>
                {s.loginBgDataUrl ? <img src={s.loginBgDataUrl} alt="login bg" className="h-full w-full object-cover" /> : <span className="text-xs opacity-60">الافتراضية</span>}
              </div>
              <div className="flex justify-center gap-2">
                <button onClick={() => loginBgRef.current?.click()} className="erp-btn erp-btn-primary"><Upload className="h-3.5 w-3.5" /><span>رفع خلفية</span></button>
                {s.loginBgDataUrl && <button onClick={() => update({ loginBgDataUrl: '' })} className="erp-btn text-red-600"><Trash2 className="h-3.5 w-3.5" /><span>حذف</span></button>}
              </div>
              <input ref={loginBgRef} type="file" accept="image/*" className="hidden" onChange={(e) => readImageFile(e, (d) => update({ loginBgDataUrl: d }), 'خلفية الدخول')} />
            </div>

            {/* Lock Screen Background */}
            <div className="space-y-3 rounded border p-4 text-center" style={{ borderColor: 'var(--erp-border)' }}>
              <div className="erp-section-header rounded py-1.5 text-xs font-bold">خلفية شاشة القفل</div>
              <div className="flex h-36 items-center justify-center overflow-hidden rounded border-2 border-dashed" style={{ borderColor: 'var(--erp-border-strong)' }}>
                {s.lockBgDataUrl ? <img src={s.lockBgDataUrl} alt="lock bg" className="h-full w-full object-cover" /> : <span className="text-xs opacity-60">الافتراضية</span>}
              </div>
              <div className="flex justify-center gap-2">
                <button onClick={() => lockBgRef.current?.click()} className="erp-btn erp-btn-primary"><Upload className="h-3.5 w-3.5" /><span>رفع خلفية</span></button>
                {s.lockBgDataUrl && <button onClick={() => update({ lockBgDataUrl: '' })} className="erp-btn text-red-600"><Trash2 className="h-3.5 w-3.5" /><span>حذف</span></button>}
              </div>
              <input ref={lockBgRef} type="file" accept="image/*" className="hidden" onChange={(e) => readImageFile(e, (d) => update({ lockBgDataUrl: d }), 'خلفية القفل')} />
            </div>
          </div>
        )}

        {/* ==================== 7. SALES SCREEN CUSTOMIZATION ==================== */}
        {activeTab === 'pos' && (
          <div className="mx-auto max-w-5xl space-y-5">
            <div>
              <h3 className="mb-2.5 text-sm font-bold">إظهار أو إخفاء عناصر وأزرار شاشة المبيعات:</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    { key: 'showPrevBalance', label: 'الرصيد السابق للعميل' },
                    { key: 'showQuickGrid', label: 'لوحة الأصناف السريعة الجانبية' },
                    { key: 'showCameraBtn', label: 'زر كاميرا الموبايل (باركود)' },
                    { key: 'showWhatsappBtn', label: 'زر إرسال الفاتورة واتساب' },
                    { key: 'showPdfBtn', label: 'زر تصدير PDF' },
                    { key: 'showPriceCheckBtn', label: 'زر استعلام سعر (F1)' },
                    { key: 'showQuickAddItemBtn', label: 'زر إضافة صنف جديد (F8)' },
                    { key: 'showHoldBtn', label: 'أزرار التعليق والمعلقة' },
                    { key: 'showUndoBtn', label: 'زر التراجع عن آخر تعديل' },
                    { key: 'showTimeClock', label: 'عرض الوقت الحي بالفاتورة' },
                    { key: 'showTax', label: 'قسم الضريبة والإضافات' },
                    { key: 'showDiscount', label: 'أعمدة الخصم بالجدول' },
                    { key: 'showNotes', label: 'خانة ملاحظات الفاتورة' },
                    { key: 'showShortcuts', label: 'شريط الاختصارات السفلي' },
                  ] as Array<{ key: keyof PosCustomization['visibility']; label: string }>
                ).map((tg) => (
                  <label key={tg.key} className="flex cursor-pointer items-center justify-between rounded border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--erp-border)', backgroundColor: 'var(--erp-surface-alt)' }}>
                    <span>{tg.label}</span>
                    <input type="checkbox" checked={s.posConfig.visibility[tg.key]} onChange={(e) => updatePosVisibility(tg.key, e.target.checked)} className="h-4 w-4 accent-[var(--erp-accent)]" />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-sm font-bold">ألوان خانات المبالغ الرقمية:</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    { key: 'total', label: 'المجموع' },
                    { key: 'net', label: 'الصافي' },
                    { key: 'paid', label: 'المدفوع' },
                    { key: 'remaining', label: 'المتبقي' },
                    { key: 'prevBalance', label: 'السابق' },
                  ] as Array<{ key: keyof PosCustomization['colors']; label: string }>
                ).map((item) => {
                  const c = s.posConfig.colors[item.key];
                  return (
                    <div key={item.key} className="space-y-2 rounded border p-2.5 text-xs" style={{ borderColor: 'var(--erp-border)' }}>
                      <div style={{ backgroundColor: c.bg, color: c.text }} className="rounded py-1.5 text-center font-mono font-bold">
                        {item.label}
                      </div>
                      <label className="flex items-center justify-between"><span>خلفية</span><input type="color" value={c.bg} onChange={(e) => updatePosColor(item.key, 'bg', e.target.value)} className="h-6 w-9 cursor-pointer" /></label>
                      <label className="flex items-center justify-between"><span>نص</span><input type="color" value={c.text} onChange={(e) => updatePosColor(item.key, 'text', e.target.value)} className="h-6 w-9 cursor-pointer" /></label>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 8. WELCOME MESSAGE ==================== */}
        {activeTab === 'welcome' && (
          <div className="mx-auto max-w-2xl space-y-4">
            <label className="flex cursor-pointer items-center justify-between rounded border px-4 py-3 text-sm font-bold" style={{ borderColor: 'var(--erp-border)' }}>
              <span>تفعيل رسالة الترحيب وكود الخصم بعد أول فاتورة للعميل</span>
              <input type="checkbox" checked={s.welcomeMessage.enabled} onChange={(e) => updateWelcome({ enabled: e.target.checked })} className="h-5 w-5 accent-[var(--erp-accent)]" />
            </label>

            <div>
              <label className="mb-1 block text-center text-xs font-bold">نص رسالة الشكر والترحيب:</label>
              <textarea
                rows={4}
                value={s.welcomeMessage.message}
                onChange={(e) => updateWelcome({ message: e.target.value })}
                className="erp-input h-auto w-full py-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-center text-xs font-bold">كود الخصم الاختياري:</label>
              <input
                value={s.welcomeMessage.discountCode}
                onChange={(e) => updateWelcome({ discountCode: e.target.value })}
                className="erp-input w-full font-mono text-base font-bold"
                dir="ltr"
              />
            </div>

            {s.welcomeMessage.enabled && (
              <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 p-5 text-center text-emerald-950">
                <div className="text-sm font-bold">معاينة ما سيراه العميل بعد أول فاتورة</div>
                <p className="mt-2 text-sm">{s.welcomeMessage.message}</p>
                {s.welcomeMessage.discountCode && (
                  <div className="mt-3 inline-block rounded border border-dashed border-emerald-600 bg-white px-4 py-1.5 font-mono text-base font-extrabold text-emerald-700">
                    {s.welcomeMessage.discountCode}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {showTemplateEditor && (
        <InvoiceTemplateEditorModal
          settings={s}
          onChange={(tpl) => commitLive({ ...s, invoiceTemplate: tpl })}
          onClose={() => setShowTemplateEditor(false)}
        />
      )}
    </div>
  );
}
