import { useMemo, useState } from 'react';
import { RefreshCw, Receipt } from 'lucide-react';
import { ErpDatabase, InstallmentSchedule } from '../types/erp';
import { formatMoney, getScheduleDisplayStatus } from '../data/erpStore';
import { PrintPreviewModal } from './Modals';

interface InstallmentsViewProps {
  db: ErpDatabase;
  onPayInstallment: (scheduleId: number, amount: number, notes: string) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
}

export function InstallmentsView({ db, onPayInstallment, notify }: InstallmentsViewProps) {
  const [selectedContractId, setSelectedContractId] = useState<number | null>(null);
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);
  const [selectedScheduleId, setSelectedScheduleId] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNotes, setPayNotes] = useState('');
  const [receiptData, setReceiptData] = useState<{ schedule: InstallmentSchedule; paidNow: number } | null>(null);

  const schedules = useMemo(() => {
    return db.installmentSchedules
      .filter((s) => (selectedContractId ? s.contractId === selectedContractId : true))
      .filter((s) => (onlyUnpaid ? s.status !== 'Paid' : true))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.installmentNumber - b.installmentNumber);
  }, [db.installmentSchedules, selectedContractId, onlyUnpaid]);

  const selectedSchedule = schedules.find((s) => s.id === selectedScheduleId) ?? null;

  const handlePay = () => {
    if (!selectedSchedule) {
      notify('يرجى تحديد القسط المراد تحصيله من الجدول السفلي', 'warn');
      return;
    }
    if (payAmount <= 0) {
      notify('يرجى إدخال مبلغ سداد صحيح', 'warn');
      return;
    }
    const snapshot = { ...selectedSchedule };
    onPayInstallment(selectedSchedule.id, payAmount, payNotes);
    setReceiptData({ schedule: snapshot, paidNow: payAmount });
    setPayNotes('');
    notify('تم تحصيل القسط وتحديث الصندوق ورصيد العميل', 'success');
  };

  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden bg-[#F4F6F8] p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A6B8A] px-3 py-1.5 text-white">
        <span className="text-sm font-bold">إدارة عقود التقسيط وتحصيل الأقساط</span>
        <div className="flex items-center gap-3 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={onlyUnpaid} onChange={(e) => setOnlyUnpaid(e.target.checked)} />
            <span>عرض غير المسددة فقط</span>
          </label>
          <button
            onClick={() => {
              setSelectedContractId(null);
              setSelectedScheduleId(null);
            }}
            className="erp-btn h-7 text-slate-800"
          >
            <RefreshCw className="h-3 w-3" />
            <span>عرض الكل</span>
          </button>
        </div>
      </div>

      {/* Contracts Table */}
      <div className="h-[190px] overflow-auto border border-[#94A3B8] bg-white">
        <table className="erp-grid">
          <thead>
            <tr>
              <th>رقم العقد</th>
              <th>الفاتورة</th>
              <th>العميل</th>
              <th>الهاتف</th>
              <th>الإجمالي بالتقسيط</th>
              <th>المسدد</th>
              <th>المتبقي</th>
              <th>الضامن</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {db.installmentContracts.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-6 text-center text-slate-500">
                  لا توجد عقود تقسيط مسجلة حالياً. اختر طريقة دفع "تقسيط" من شاشة فاتورة المبيعات لإنشاء عقد جديد.
                </td>
              </tr>
            ) : (
              db.installmentContracts.map((c) => {
                const paid = db.installmentSchedules
                  .filter((s) => s.contractId === c.id)
                  .reduce((sum, s) => sum + s.paidAmount, 0);
                const rem = Math.max(0, c.totalPayable - paid);
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedContractId(c.id)}
                    className={`cursor-pointer ${selectedContractId === c.id ? 'erp-row-selected' : ''}`}
                  >
                    <td className="text-center font-mono font-semibold">{c.contractNumber}</td>
                    <td className="text-center font-mono">{c.invoiceNumber}</td>
                    <td className="font-semibold">{c.customerName}</td>
                    <td className="text-center font-mono">{c.customerPhone}</td>
                    <td className="text-center font-mono tabular-nums">{formatMoney(c.totalPayable)}</td>
                    <td className="text-center font-mono text-emerald-700 tabular-nums">{formatMoney(paid)}</td>
                    <td className="text-center font-mono font-bold text-red-700 tabular-nums">{formatMoney(rem)}</td>
                    <td>{c.guarantorName || '—'}</td>
                    <td className="text-center">{c.status === 'Completed' ? 'مكتمل' : 'نشط'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Action Bar */}
      <div className="flex flex-wrap items-center gap-2 border border-[#CBD5E1] bg-white px-3 py-2 text-xs">
        <span className="font-bold text-slate-800">
          {selectedSchedule
            ? `تحصيل القسط #${selectedSchedule.installmentNumber} (${selectedSchedule.customerName})`
            : 'حدد قسطاً من الجدول السفلي للتحصيل:'}
        </span>
        <input
          type="number"
          value={payAmount || ''}
          onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
          placeholder="المبلغ"
          className="erp-input w-28 font-mono font-bold tabular-nums"
        />
        <input
          value={payNotes}
          onChange={(e) => setPayNotes(e.target.value)}
          placeholder="ملاحظات الإيصال..."
          className="erp-input w-48"
        />
        <button onClick={handlePay} className="erp-btn erp-btn-primary">
          <Receipt className="h-3.5 w-3.5" />
          <span>تحصيل وطباعة إيصال قسط</span>
        </button>
      </div>

      {/* Schedules Grid */}
      <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
        <table className="erp-grid">
          <thead>
            <tr>
              <th>رقم العقد</th>
              <th>العميل</th>
              <th>قسط #</th>
              <th>تاريخ الاستحقاق</th>
              <th>قيمة القسط</th>
              <th>المدفوع</th>
              <th>المتبقي</th>
              <th>تاريخ السداد</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {schedules.map((s) => {
              const displayStatus = getScheduleDisplayStatus(s);
              const rem = Math.max(0, s.dueAmount - s.paidAmount);
              const rowClass =
                selectedScheduleId === s.id
                  ? 'erp-row-selected'
                  : displayStatus === 'متأخر'
                    ? 'erp-row-late'
                    : displayStatus === 'مدفوع'
                      ? 'erp-row-paid'
                      : '';
              return (
                <tr
                  key={s.id}
                  onClick={() => {
                    setSelectedScheduleId(s.id);
                    setPayAmount(rem);
                  }}
                  className={`cursor-pointer ${rowClass}`}
                >
                  <td className="text-center font-mono">{s.contractNumber}</td>
                  <td className="font-semibold">{s.customerName}</td>
                  <td className="text-center font-mono tabular-nums">{s.installmentNumber}</td>
                  <td className="text-center font-mono tabular-nums">{s.dueDate}</td>
                  <td className="text-center font-mono tabular-nums">{formatMoney(s.dueAmount)}</td>
                  <td className="text-center font-mono tabular-nums">{formatMoney(s.paidAmount)}</td>
                  <td className="text-center font-mono font-bold tabular-nums">{formatMoney(rem)}</td>
                  <td className="text-center font-mono tabular-nums">{s.paidDate || '—'}</td>
                  <td className="text-center font-bold">{displayStatus}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {receiptData && (
        <PrintPreviewModal
          settings={db.settings}
          format="A5"
          installmentReceipt={receiptData}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}
