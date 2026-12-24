import {
  FileText,
  ShoppingCart,
  Package,
  AlertTriangle,
  Barcode,
  Users,
  CalendarClock,
  Wallet,
  BarChart3,
  Settings,
  ClipboardCheck,
  Headphones,
} from 'lucide-react';
import { ErpDatabase, WorkspaceTab } from '../types/erp';
import { formatMoney } from '../data/erpStore';

interface HomeDashboardViewProps {
  db: ErpDatabase;
  lowStockCount: number;
  overdueCount: number;
  onOpenTab: (kind: WorkspaceTab['kind'], title: string, allowDuplicate?: boolean) => void;
}

export function HomeDashboardView({ db, lowStockCount, overdueCount, onOpenTab }: HomeDashboardViewProps) {
  const mh = db.settings.menuHome;
  const isSolid = mh.homeCardStyle === 'solid';
  const hasBg = Boolean(db.settings.homeBgDataUrl);

  const tiles: Array<{
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    badge?: number;
    onClick: () => void;
  }> = [
    { label: 'فاتورة مبيعات', desc: 'بيع سريع وباركود', icon: FileText, color: '#1A6B8A', onClick: () => onOpenTab('sales', 'مبيعات جديدة', true) },
    { label: 'كاشير POS', desc: 'نقطة البيع اللمسية', icon: ShoppingCart, color: '#0284C7', onClick: () => onOpenTab('pos', 'كاشير POS') },
    { label: 'الأصناف والمخزون', desc: `${db.items.filter((i) => i.isActive).length} صنف مسجل`, icon: Package, color: '#0F766E', onClick: () => onOpenTab('items', 'بطاقة صنف') },
    { label: 'كشف النواقص', desc: 'مراقبة حد الطلب', icon: AlertTriangle, color: '#DC2626', badge: lowStockCount, onClick: () => onOpenTab('shortages', 'كشف النواقص') },
    { label: 'مولد الباركود', desc: 'تصميم وطباعة ملصقات', icon: Barcode, color: '#3730A3', onClick: () => onOpenTab('barcode', 'مولد الباركود') },
    { label: 'العملاء والموردين', desc: 'كشوف الحسابات', icon: Users, color: '#047857', onClick: () => onOpenTab('partners', 'كشف حساب') },
    { label: 'الأقساط', desc: overdueCount > 0 ? `${overdueCount} متأخر` : 'عقود وجدولة السداد', icon: CalendarClock, color: '#B45309', badge: overdueCount, onClick: () => onOpenTab('installments', 'الأقساط المستحقة') },
    { label: 'الصندوق والسندات', desc: formatMoney(db.accounts[0]?.balance ?? 0), icon: Wallet, color: '#15803D', onClick: () => onOpenTab('vouchers', 'السندات والمصروفات') },
    { label: 'جرد المخزن', desc: 'التسويات والتوالف', icon: ClipboardCheck, color: '#475569', onClick: () => onOpenTab('stocktaking', 'جرد المخزن') },
    { label: 'التقارير المالية', desc: 'الأرباح والمبيعات', icon: BarChart3, color: '#1D4ED8', onClick: () => onOpenTab('reports', 'التقارير') },
    { label: 'الإعدادات والمظهر', desc: '8 تبويبات معاينة حية', icon: Settings, color: '#334155', onClick: () => onOpenTab('settings', 'إعدادات البرنامج') },
    { label: 'الدعم والتفعيل', desc: '01222355769', icon: Headphones, color: '#0E7490', onClick: () => onOpenTab('support', 'الدعم الفني') },
  ];

  return (
    <div
      className="relative flex h-full flex-col overflow-auto p-5"
      style={
        hasBg
          ? {
              backgroundImage: `linear-gradient(rgba(15,23,42,0.45), rgba(15,23,42,0.45)), url(${db.settings.homeBgDataUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {mh.showWelcomeBanner && (
          <div
            className="rounded-xl border border-white/25 p-5 text-center text-white shadow-lg backdrop-blur-md"
            style={{ background: 'var(--erp-header-bg)' }}
          >
            {db.settings.logoDataUrl && (
              <img src={db.settings.logoDataUrl} alt="logo" className="mx-auto mb-2 h-14 w-14 rounded-lg bg-white object-contain p-1 shadow" />
            )}
            <h2 className="text-2xl font-extrabold">{mh.bannerTitle || db.settings.storeName}</h2>
            <p className="mt-1 text-sm opacity-90">{mh.bannerSubtitle}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                onClick={t.onClick}
                style={
                  isSolid
                    ? { backgroundColor: t.color, color: '#FFFFFF' }
                    : undefined
                }
                className={`group relative flex flex-col items-center justify-center gap-2 rounded-xl border p-5 text-center transition-transform duration-150 hover:-translate-y-1 ${
                  isSolid
                    ? 'border-white/20 shadow-md'
                    : 'border-slate-300/60 bg-white/80 text-slate-900 shadow-sm backdrop-blur-md hover:border-[var(--erp-accent)] dark:border-slate-700/70 dark:bg-slate-900/75 dark:text-slate-100'
                }`}
              >
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span className="absolute left-3 top-3 rounded-full bg-red-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow">
                    {t.badge}
                  </span>
                )}
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110"
                  style={{
                    backgroundColor: isSolid ? 'rgba(255,255,255,0.2)' : `${t.color}20`,
                    color: isSolid ? '#FFFFFF' : t.color,
                  }}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="text-sm font-extrabold">{t.label}</div>
                <div className="text-[11px] opacity-80">{t.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
