import { useMemo, useState } from 'react';
import { ErpDatabase } from '../types/erp';
import { formatMoney, getScheduleDisplayStatus, todayIso } from '../data/erpStore';

export function ReportsView({ db }: { db: ErpDatabase }) {
  const [subTab, setSubTab] = useState<'profit' | 'cash' | 'lowstock' | 'installments'>('profit');
  const firstOfMonth = `${todayIso().slice(0, 7)}-01`;
  const [fromDate, setFromDate] = useState(firstOfMonth);
  const [toDate, setToDate] = useState(todayIso());
  const [cashDate, setCashDate] = useState(todayIso());

  const profit = useMemo(() => {
    const salesInvs = db.invoices.filter(
      (i) => i.status === 'Posted' && i.invoiceType === 'Sales' && i.invoiceDate >= fromDate && i.invoiceDate <= toDate
    );
    const returnInvs = db.invoices.filter(
      (i) => i.status === 'Posted' && i.invoiceType === 'SalesReturn' && i.invoiceDate >= fromDate && i.invoiceDate <= toDate
    );

    const totalSales = salesInvs.reduce((s, i) => s + i.grandTotal, 0);
    const totalReturns = returnInvs.reduce((s, i) => s + i.grandTotal, 0);
    const cogs = salesInvs.reduce(
      (s, i) => s + i.lines.reduce((ls, l) => ls + l.costPriceAtSale * l.unitFactor * l.qty, 0),
      0
    );
    const retCogs = returnInvs.reduce(
      (s, i) => s + i.lines.reduce((ls, l) => ls + l.costPriceAtSale * l.unitFactor * l.qty, 0),
      0
    );
    const expenses = db.vouchers
      .filter((v) => v.voucherType === 'Expense' && v.voucherDate >= fromDate && v.voucherDate <= toDate)
      .reduce((s, v) => s + v.amount, 0);

    const netSales = totalSales - totalReturns;
    const netCogs = cogs - retCogs;
    const grossProfit = netSales - netCogs;
    return {
      totalSales,
      totalReturns,
      netSales,
      netCogs,
      grossProfit,
      expenses,
      netProfit: grossProfit - expenses,
    };
  }, [db.invoices, db.vouchers, fromDate, toDate]);

  const cashMovements = useMemo(() => {
    const rows: Array<{ ref: string; type: string; party: string; inAmt: number; outAmt: number }> = [];
    for (const i of db.invoices) {
      if (i.status === 'Posted' && i.invoiceDate === cashDate && i.paidAmount > 0) {
        const isIn = i.invoiceType === 'Sales' || i.invoiceType === 'PurchaseReturn';
        rows.push({
          ref: i.invoiceNumber,
          type: i.invoiceType === 'Sales' ? 'تحصيل مبيعات' : 'حركة فاتورة',
          party: i.partnerName,
          inAmt: isIn ? i.paidAmount : 0,
          outAmt: isIn ? 0 : i.paidAmount,
        });
      }
    }
    for (const v of db.vouchers) {
      if (v.voucherDate === cashDate) {
        const isIn = v.voucherType === 'Receipt';
        rows.push({
          ref: v.voucherNumber,
          type: v.voucherType === 'Receipt' ? 'سند قبض' : v.voucherType === 'Payment' ? 'سند صرف' : 'مصروفات',
          party: v.partnerName,
          inAmt: isIn ? v.amount : 0,
          outAmt: isIn ? 0 : v.amount,
        });
      }
    }
    for (const s of db.installmentSchedules) {
      if (s.paidDate === cashDate && s.paidAmount > 0) {
        rows.push({
          ref: s.contractNumber,
          type: `تحصيل قسط #${s.installmentNumber}`,
          party: s.customerName,
          inAmt: s.paidAmount,
          outAmt: 0,
        });
      }
    }
    return rows;
  }, [db.invoices, db.vouchers, db.installmentSchedules, cashDate]);

  const lowStock = useMemo(() => db.items.filter((i) => i.isActive && i.stockQty <= i.minStockAlert), [db.items]);
  const dueInstallments = useMemo(
    () => db.installmentSchedules.filter((s) => s.status !== 'Paid' && s.dueDate <= todayIso()),
    [db.installmentSchedules]
  );

  return (
    <div className="flex h-full flex-col gap-2 overflow-hidden bg-[#F4F6F8] p-2.5">
      <div className="flex flex-wrap items-center gap-1 border border-[#CBD5E1] bg-white p-1.5">
        {[
          { id: 'profit', label: 'تقرير الأرباح الحقيقية' },
          { id: 'cash', label: 'حركة الصندوق اليومية' },
          { id: 'lowstock', label: `تقرير النواقص (${lowStock.length})` },
          { id: 'installments', label: `الأقساط المستحقة (${dueInstallments.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`erp-btn h-8 ${subTab === t.id ? 'erp-btn-primary' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'profit' && (
        <div className="flex-1 overflow-auto border border-[#CBD5E1] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
            <label className="font-semibold">من تاريخ:</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="erp-input font-mono" />
            <label className="font-semibold">إلى تاريخ:</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="erp-input font-mono" />
          </div>

          <div className="max-w-lg divide-y divide-slate-200 border border-slate-300 bg-[#F8FAFC] text-sm">
            <div className="flex justify-between px-4 py-2.5">
              <span>إجمالي المبيعات</span>
              <strong className="font-mono tabular-nums">{formatMoney(profit.totalSales)} ج.م</strong>
            </div>
            <div className="flex justify-between px-4 py-2.5 text-slate-600">
              <span>مرتجع المبيعات</span>
              <strong className="font-mono tabular-nums">{formatMoney(profit.totalReturns)} ج.م</strong>
            </div>
            <div className="flex justify-between bg-white px-4 py-2.5 font-bold">
              <span>صافي المبيعات</span>
              <span className="font-mono tabular-nums">{formatMoney(profit.netSales)} ج.م</span>
            </div>
            <div className="flex justify-between px-4 py-2.5 text-slate-700">
              <span>تكلفة البضاعة المباعة (COGS)</span>
              <strong className="font-mono tabular-nums">{formatMoney(profit.netCogs)} ج.م</strong>
            </div>
            <div className="flex justify-between bg-[#E0F2FE] px-4 py-2.5 font-bold text-[#135068]">
              <span>مجمل الربح التجاري</span>
              <span className="font-mono tabular-nums">{formatMoney(profit.grossProfit)} ج.م</span>
            </div>
            <div className="flex justify-between px-4 py-2.5 text-red-700">
              <span>مصروفات المحل</span>
              <strong className="font-mono tabular-nums">{formatMoney(profit.expenses)} ج.م</strong>
            </div>
            <div className="flex justify-between bg-[#1A6B8A] px-4 py-3 text-base font-bold text-white">
              <span>صافي الربح الحقيقي</span>
              <span className="font-mono tabular-nums">{formatMoney(profit.netProfit)} ج.م</span>
            </div>
          </div>
        </div>
      )}

      {subTab === 'cash' && (
        <div className="flex flex-1 flex-col gap-2 overflow-hidden">
          <div className="flex items-center gap-3 border border-[#CBD5E1] bg-white p-2.5 text-xs">
            <label className="font-semibold">التاريخ:</label>
            <input type="date" value={cashDate} onChange={(e) => setCashDate(e.target.value)} className="erp-input font-mono" />
            <span className="text-slate-600">
              إجمالي الوارد:{' '}
              <strong className="font-mono text-emerald-700 tabular-nums">
                {formatMoney(cashMovements.reduce((s, r) => s + r.inAmt, 0))}
              </strong>
            </span>
            <span className="text-slate-600">
              إجمالي المنصرف:{' '}
              <strong className="font-mono text-red-700 tabular-nums">
                {formatMoney(cashMovements.reduce((s, r) => s + r.outAmt, 0))}
              </strong>
            </span>
          </div>
          <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
            <table className="erp-grid">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>نوع الحركة</th>
                  <th>الطرف / البيان</th>
                  <th>وارد (قبض)</th>
                  <th>منصرف (صرف)</th>
                </tr>
              </thead>
              <tbody>
                {cashMovements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      لا توجد حركات نقدية مسجلة في هذا اليوم.
                    </td>
                  </tr>
                ) : (
                  cashMovements.map((r, i) => (
                    <tr key={i}>
                      <td className="text-center font-mono">{r.ref}</td>
                      <td className="text-center">{r.type}</td>
                      <td>{r.party}</td>
                      <td className="text-center font-mono text-emerald-700 tabular-nums">{r.inAmt > 0 ? formatMoney(r.inAmt) : '—'}</td>
                      <td className="text-center font-mono text-red-700 tabular-nums">{r.outAmt > 0 ? formatMoney(r.outAmt) : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'lowstock' && (
        <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>الكود</th>
                <th>الباركود</th>
                <th>الصنف</th>
                <th>الرصيد الحالي</th>
                <th>حد التنبيه</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.map((it) => (
                <tr key={it.id} className="erp-row-late">
                  <td className="text-center font-mono">{it.code}</td>
                  <td className="text-center font-mono">{it.barcode}</td>
                  <td className="font-semibold">{it.name}</td>
                  <td className="text-center font-mono font-bold tabular-nums">{it.stockQty}</td>
                  <td className="text-center font-mono tabular-nums">{it.minStockAlert}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'installments' && (
        <div className="flex-1 overflow-auto border border-[#94A3B8] bg-white">
          <table className="erp-grid">
            <thead>
              <tr>
                <th>رقم العقد</th>
                <th>العميل</th>
                <th>الهاتف</th>
                <th>قسط #</th>
                <th>تاريخ الاستحقاق</th>
                <th>المبلغ المتبقي</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {dueInstallments.map((s) => (
                <tr key={s.id} className={getScheduleDisplayStatus(s) === 'متأخر' ? 'erp-row-late' : ''}>
                  <td className="text-center font-mono">{s.contractNumber}</td>
                  <td className="font-semibold">{s.customerName}</td>
                  <td className="text-center font-mono">{s.customerPhone}</td>
                  <td className="text-center font-mono">{s.installmentNumber}</td>
                  <td className="text-center font-mono">{s.dueDate}</td>
                  <td className="text-center font-mono font-bold tabular-nums">{formatMoney(s.dueAmount - s.paidAmount)}</td>
                  <td className="text-center font-bold">{getScheduleDisplayStatus(s)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
