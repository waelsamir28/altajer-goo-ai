import { useMemo, useState } from 'react';
import { Save, Plus, MessageCircle } from 'lucide-react';
import { ErpDatabase, Partner, PartnerType } from '../types/erp';
import { formatMoney, todayIso } from '../data/erpStore';

interface PartnersViewProps {
  db: ErpDatabase;
  onSavePartner: (partner: Partner) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function PartnersView({ db, onSavePartner, notify }: PartnersViewProps) {
  const [selectedId, setSelectedId] = useState<number>(db.partners[1]?.id ?? db.partners[0]?.id ?? 0);
  const [partnerType, setPartnerType] = useState<PartnerType>('Customer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [openingBalance, setOpeningBalance] = useState(0);
  const [creditLimit, setCreditLimit] = useState(0);
  const [editingId, setEditingId] = useState(0);

  const activePartner = db.partners.find((p) => p.id === selectedId) ?? null;

  const statement = useMemo(() => {
    if (!activePartner) return [];
    const events: Array<{ date: string; ref: string; desc: string; debit: number; credit: number }> = [];

    for (const inv of db.invoices) {
      if (inv.partnerId !== activePartner.id || inv.status !== 'Posted') continue;
      if (inv.invoiceType === 'Sales')
        events.push({ date: inv.invoiceDate, ref: inv.invoiceNumber, desc: `فاتورة مبيعات (${inv.paymentMethod})`, debit: inv.grandTotal, credit: inv.paidAmount });
      else if (inv.invoiceType === 'SalesReturn')
        events.push({ date: inv.invoiceDate, ref: inv.invoiceNumber, desc: 'مرتجع مبيعات', debit: inv.paidAmount, credit: inv.grandTotal });
      else if (inv.invoiceType === 'Purchase')
        events.push({ date: inv.invoiceDate, ref: inv.invoiceNumber, desc: `فاتورة مشتريات (${inv.paymentMethod})`, debit: inv.paidAmount, credit: inv.grandTotal });
      else
        events.push({ date: inv.invoiceDate, ref: inv.invoiceNumber, desc: 'مرتجع مشتريات', debit: inv.grandTotal, credit: inv.paidAmount });
    }

    for (const v of db.vouchers) {
      if (v.partnerId !== activePartner.id) continue;
      if (v.voucherType === 'Receipt')
        events.push({ date: v.voucherDate, ref: v.voucherNumber, desc: `سند قبض: ${v.notes || v.category}`, debit: 0, credit: v.amount });
      else if (v.voucherType === 'Payment')
        events.push({ date: v.voucherDate, ref: v.voucherNumber, desc: `سند صرف: ${v.notes || v.category}`, debit: v.amount, credit: 0 });
    }

    for (const s of db.installmentSchedules) {
      const c = db.installmentContracts.find((x) => x.id === s.contractId);
      if (!c || c.partnerId !== activePartner.id || s.paidAmount <= 0) continue;
      events.push({
        date: s.paidDate || s.dueDate,
        ref: c.contractNumber,
        desc: `سداد قسط #${s.installmentNumber}`,
        debit: 0,
        credit: s.paidAmount,
      });
    }

    events.sort((a, b) => a.date.localeCompare(b.date));
    let running = activePartner.openingBalance;
    const rows = [
      {
        date: activePartner.createdAt,
        ref: 'OPEN',
        desc: 'رصيد افتتاحي',
        debit: activePartner.openingBalance > 0 ? activePartner.openingBalance : 0,
        credit: activePartner.openingBalance < 0 ? Math.abs(activePartner.openingBalance) : 0,
        balance: running,
      },
    ];
    for (const ev of events) {
      running += ev.debit - ev.credit;
      rows.push({ ...ev, balance: running });
    }
    return rows;
  }, [activePartner, db.invoices, db.vouchers, db.installmentContracts, db.installmentSchedules]);

  const handleSelect = (p: Partner) => {
    setSelectedId(p.id);
    setEditingId(p.id);
    setPartnerType(p.partnerType);
    setName(p.name);
    setPhone(p.phone);
    setAddress(p.address);
    setOpeningBalance(p.openingBalance);
    setCreditLimit(p.creditLimit);
  };

  const handleNew = () => {
    setEditingId(0);
    setPartnerType('Customer');
    setName('');
    setPhone('');
    setAddress('');
    setOpeningBalance(0);
    setCreditLimit(0);
  };

  const handleSave = () => {
    if (!name.trim()) {
      notify('يرجى إدخال اسم العميل أو المورد', 'warn');
      return;
    }
    const prefix = partnerType === 'Supplier' ? 'S' : 'C';
    onSavePartner({
      id: editingId,
      code: editingId ? activePartner?.code || `${prefix}-001` : `${prefix}-${String(db.partners.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      partnerType,
      phone: phone.trim(),
      address: address.trim(),
      openingBalance,
      currentBalance: editingId ? activePartner?.currentBalance ?? openingBalance : openingBalance,
      creditLimit,
      notes: '',
      createdAt: todayIso(),
    });
    notify('تم حفظ بيانات البطاقة بنجاح', 'success');
    handleNew();
  };

  const waLink = activePartner
    ? `https://wa.me/${activePartner.phone.replace(/\D/g, '').replace(/^0/, '20')}?text=${encodeURIComponent(
        `مرحباً ${activePartner.name}، رصيد حسابكم الحالي لدينا هو: ${formatMoney(activePartner.currentBalance)} ${db.settings.currencyName}.`
      )}`
    : '#';

  return (
    <div className="grid h-full grid-cols-1 gap-2.5 overflow-hidden bg-[#F4F6F8] p-2.5 lg:grid-cols-[330px_1fr]">
      <div className="border border-[#CBD5E1] bg-white p-3">
        <div className="mb-3 bg-[#1A6B8A] px-3 py-1.5 text-sm font-bold text-white">بطاقة العميل / المورد</div>
        <div className="space-y-2 text-xs">
          <div>
            <label className="mb-0.5 block font-semibold">النوع:</label>
            <select value={partnerType} onChange={(e) => setPartnerType(e.target.value as PartnerType)} className="erp-input w-full">
              <option value="Customer">عميل</option>
              <option value="Supplier">مورد</option>
              <option value="Both">عميل ومورد</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">الاسم:</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="erp-input w-full" />
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">الهاتف (واتساب):</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="erp-input w-full font-mono" />
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">العنوان:</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="erp-input w-full" />
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">الرصيد الافتتاحي:</label>
            <input
              type="number"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(Number(e.target.value) || 0)}
              className="erp-input w-full font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="mb-0.5 block font-semibold">حد الائتمان:</label>
            <input
              type="number"
              value={creditLimit}
              onChange={(e) => setCreditLimit(Number(e.target.value) || 0)}
              className="erp-input w-full font-mono tabular-nums"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-2">
            <button onClick={handleSave} className="erp-btn erp-btn-primary">
              <Save className="h-3.5 w-3.5" />
              <span>حفظ</span>
            </button>
            <button onClick={handleNew} className="erp-btn">
              <Plus className="h-3.5 w-3.5" />
              <span>جديد</span>
            </button>
            {activePartner && activePartner.phone && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="erp-btn border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>واتساب</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 overflow-hidden">
        <div className="h-[210px] overflow-auto border border-[#94A3B8] bg-white">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>الكود</th>
                <th>الاسم</th>
                <th>النوع</th>
                <th>الهاتف</th>
                <th>الرصيد الحالي</th>
                <th>حد الائتمان</th>
              </tr>
            </thead>
            <tbody>
              {db.partners.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => handleSelect(p)}
                  className={`cursor-pointer ${selectedId === p.id ? 'erp-row-selected' : ''}`}
                >
                  <td className="text-center font-mono">{p.code}</td>
                  <td className="font-semibold">{p.name}</td>
                  <td className="text-center">{p.partnerType === 'Customer' ? 'عميل' : p.partnerType === 'Supplier' ? 'مورد' : 'مزدوج'}</td>
                  <td className="text-center font-mono">{p.phone || '—'}</td>
                  <td className={`text-center font-mono font-bold tabular-nums ${p.currentBalance < 0 ? 'text-red-700' : 'text-[#135068]'}`}>
                    {formatMoney(p.currentBalance)}
                  </td>
                  <td className="text-center font-mono tabular-nums">{formatMoney(p.creditLimit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-[#CBD5E1] bg-[#E2E8F0] px-3 py-1.5 text-xs font-bold text-[#1A6B8A]">
          كشف حساب تفصيلي: {activePartner?.name || '—'} (الرصيد الحالي: {formatMoney(activePartner?.currentBalance ?? 0)}{' '}
          {db.settings.currencyName})
        </div>

        <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>المرجع</th>
                <th>البيان</th>
                <th>مدين (عليه)</th>
                <th>دائن (له)</th>
                <th>الرصيد التراكمي</th>
              </tr>
            </thead>
            <tbody>
              {statement.map((r, i) => (
                <tr key={i}>
                  <td className="text-center font-mono">{r.date}</td>
                  <td className="text-center font-mono">{r.ref}</td>
                  <td>{r.desc}</td>
                  <td className="text-center font-mono tabular-nums">{r.debit > 0 ? formatMoney(r.debit) : '—'}</td>
                  <td className="text-center font-mono tabular-nums">{r.credit > 0 ? formatMoney(r.credit) : '—'}</td>
                  <td className="text-center font-mono font-bold tabular-nums">{formatMoney(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
