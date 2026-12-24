import { useState } from 'react';
import { Save } from 'lucide-react';
import { ErpDatabase, Voucher, VoucherType } from '../types/erp';
import { formatMoney, todayIso } from '../data/erpStore';

interface VouchersViewProps {
  db: ErpDatabase;
  onAddVoucher: (v: Omit<Voucher, 'id' | 'voucherNumber' | 'createdAt'>) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function VouchersView({ db, onAddVoucher, notify }: VouchersViewProps) {
  const [voucherType, setVoucherType] = useState<VoucherType>('Receipt');
  const [voucherDate, setVoucherDate] = useState(todayIso());
  const [partnerId, setPartnerId] = useState<number>(db.partners[1]?.id ?? db.partners[0]?.id ?? 1);
  const [accountId, setAccountId] = useState<number>(db.accounts[0]?.id ?? 1);
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState('عام');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (amount <= 0) {
      notify('يرجى إدخال مبلغ صحيح', 'warn');
      return;
    }
    const partner = voucherType === 'Expense' ? null : db.partners.find((p) => p.id === partnerId) ?? null;
    onAddVoucher({
      voucherType,
      voucherDate,
      partnerId: partner?.id ?? null,
      partnerName: partner?.name ?? category,
      accountId,
      amount,
      category: category.trim() || 'عام',
      notes: notes.trim(),
    });
    setAmount(0);
    setNotes('');
    notify('تم تسجيل السند وتحديث رصيد الصندوق', 'success');
  };

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden bg-[#F4F6F8] p-2.5">
      <div className="bg-[#1A6B8A] px-3 py-1.5 text-sm font-bold text-white">السندات المالية ومصروفات المحل</div>

      <div className="flex flex-wrap items-end gap-2.5 border border-[#CBD5E1] bg-white p-3 text-xs">
        <div>
          <label className="mb-0.5 block font-semibold">نوع السند:</label>
          <select value={voucherType} onChange={(e) => setVoucherType(e.target.value as VoucherType)} className="erp-input w-36">
            <option value="Receipt">سند قبض</option>
            <option value="Payment">سند صرف</option>
            <option value="Expense">مصروفات المحل</option>
          </select>
        </div>
        <div>
          <label className="mb-0.5 block font-semibold">التاريخ:</label>
          <input type="date" value={voucherDate} onChange={(e) => setVoucherDate(e.target.value)} className="erp-input font-mono" />
        </div>
        {voucherType !== 'Expense' && (
          <div>
            <label className="mb-0.5 block font-semibold">العميل / المورد:</label>
            <select value={partnerId} onChange={(e) => setPartnerId(Number(e.target.value))} className="erp-input w-48">
              {db.partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="mb-0.5 block font-semibold">الحساب:</label>
          <select value={accountId} onChange={(e) => setAccountId(Number(e.target.value))} className="erp-input w-36">
            {db.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code}-{a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-0.5 block font-semibold">المبلغ:</label>
          <input
            type="number"
            value={amount || ''}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="erp-input w-28 font-mono font-bold tabular-nums"
          />
        </div>
        <div>
          <label className="mb-0.5 block font-semibold">البند / التصنيف:</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} className="erp-input w-32" />
        </div>
        <div className="flex-1">
          <label className="mb-0.5 block font-semibold">البيان / ملاحظات:</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="erp-input w-full" />
        </div>
        <button onClick={handleSave} className="erp-btn erp-btn-primary">
          <Save className="h-3.5 w-3.5" />
          <span>حفظ السند</span>
        </button>
      </div>

      <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
        <table className="erp-grid">
          <thead>
            <tr>
              <th>رقم السند</th>
              <th>النوع</th>
              <th>التاريخ</th>
              <th>الطرف / البند</th>
              <th>المبلغ</th>
              <th>التصنيف</th>
              <th>البيان</th>
            </tr>
          </thead>
          <tbody>
            {db.vouchers.map((v) => (
              <tr key={v.id}>
                <td className="text-center font-mono font-semibold">{v.voucherNumber}</td>
                <td className="text-center">
                  {v.voucherType === 'Receipt' ? 'سند قبض' : v.voucherType === 'Payment' ? 'سند صرف' : 'مصروفات'}
                </td>
                <td className="text-center font-mono">{v.voucherDate}</td>
                <td className="font-semibold">{v.partnerName}</td>
                <td className="text-center font-mono font-bold tabular-nums">{formatMoney(v.amount)}</td>
                <td className="text-center">{v.category}</td>
                <td>{v.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
