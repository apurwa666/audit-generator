import React from 'react';
import { DaybookEntry, DaybookMonthData } from '../types/audit';
import { DaybookMonthSummary, isDaybookEntryFilled } from '../utils/daybookCalculations';
import { formatNPR } from '../utils/auditCalculations';
import { Pencil, Trash2 } from 'lucide-react';

interface DaybookLedgerTableProps {
  month: DaybookMonthData; // processed month (running balances filled in)
  summary: DaybookMonthSummary;
  /** 'screen' = roomy table on the daybook page; 'print' = compact table for the final report. */
  variant?: 'screen' | 'print';
  editingId?: string | null;
  onEdit?: (entry: DaybookEntry) => void;
  onDelete?: (entry: DaybookEntry) => void;
}

const MODE_LABEL: Record<DaybookEntry['paymentMode'], string> = {
  bank: 'Bank',
  cash: 'Cash',
  contra_deposit: 'Cash → Bank',
  contra_withdrawal: 'Bank → Cash',
  opening: 'Opening',
};

const amt = (v?: number) => (v ? formatNPR(v) : '-');

/** Read-only, properly formatted daybook ledger for one month: opening row, filled entries, totals. */
export const DaybookLedgerTable: React.FC<DaybookLedgerTableProps> = ({
  month,
  summary,
  variant = 'screen',
  editingId,
  onEdit,
  onDelete,
}) => {
  const isPrint = variant === 'print';
  const showActions = !isPrint && (onEdit || onDelete);
  const rows = month.entries.filter((e, i) => i > 0 && isDaybookEntryFilled(e));
  const opening = month.entries[0];

  const cell = isPrint ? 'py-1 px-1.5 border border-[#22463a]' : 'py-2.5 px-3 border-b border-slate-200';
  const head = isPrint
    ? 'py-1.5 px-1.5 border border-[#22463a] bg-slate-100 font-bold'
    : 'py-2.5 px-3 bg-[#0e3b60] text-white font-bold border-b border-[#0b3152]';
  const num = 'text-right font-mono whitespace-nowrap';

  return (
    <table className={`w-full border-collapse ${isPrint ? 'text-[8.5px] font-sans' : 'text-sm min-w-[1000px]'}`}>
      <thead>
        <tr>
          <th className={`${head} text-left w-24`}>Date</th>
          <th className={`${head} text-left w-20`}>Voucher</th>
          <th className={`${head} text-left`}>Particulars</th>
          <th className={`${head} text-center w-12`}>L.F.</th>
          <th className={`${head} text-right w-24`}>Receipts</th>
          <th className={`${head} text-right w-24`}>Payments</th>
          <th className={`${head} text-center w-20`}>Mode</th>
          <th className={`${head} text-right w-28`}>Bank Balance</th>
          <th className={`${head} text-right w-28`}>Cash Balance</th>
          <th className={`${head} text-left w-32`}>Remarks</th>
          {showActions && <th className={`${head} w-20 no-print`} />}
        </tr>
      </thead>
      <tbody>
        <tr className={isPrint ? 'bg-slate-50 font-semibold' : 'bg-amber-50/70 font-semibold'}>
          <td className={`${cell} font-mono`}>{opening?.date}</td>
          <td className={cell}>-</td>
          <td className={cell}>Opening Balance (B/D)</td>
          <td className={`${cell} text-center`}>-</td>
          <td className={`${cell} ${num}`}>-</td>
          <td className={`${cell} ${num}`}>-</td>
          <td className={`${cell} text-center`}>-</td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.openingBank)}</td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.openingCash)}</td>
          <td className={cell}>{opening?.remarks}</td>
          {showActions && <td className={`${cell} no-print`} />}
        </tr>

        {rows.length === 0 && (
          <tr>
            <td colSpan={showActions ? 11 : 10} className={`${cell} text-center text-slate-500 italic`}>
              यो महिनामा कुनै कारोबार छैन (No transactions this month)
            </td>
          </tr>
        )}

        {rows.map((r) => {
          const hasTax = r.vatTdsType && r.vatTdsType !== 'none' && (r.taxAmount || 0) > 0;
          const isEditing = editingId === r.id;
          return (
            <tr
              key={r.id}
              className={isPrint ? '' : isEditing ? 'bg-sky-100' : 'hover:bg-sky-50/50'}
            >
              <td className={`${cell} font-mono whitespace-nowrap align-top`}>
                {r.date}
                {!isPrint && r.time && <div className="text-[11px] text-slate-500">{r.time}</div>}
              </td>
              <td className={`${cell} font-mono align-top`}>{r.voucherNo || '-'}</td>
              <td className={`${cell} align-top`}>
                <div className={isPrint ? '' : 'font-semibold text-slate-900'}>{r.particulars || '-'}</div>
                {hasTax && (
                  <div className={`${isPrint ? 'text-[7.5px]' : 'text-xs'} text-slate-600`}>
                    Gross {formatNPR(r.principalAmount || 0)} {r.vatTdsAction === 'add' ? '+' : '−'}{' '}
                    {r.vatTdsType?.toUpperCase()} {r.vatTdsRate}% ({formatNPR(r.taxAmount || 0)})
                  </div>
                )}
              </td>
              <td className={`${cell} text-center font-mono align-top`}>{r.lf || '-'}</td>
              <td className={`${cell} ${num} align-top ${isPrint ? '' : 'text-emerald-800 font-semibold'}`}>
                {amt(r.receipts)}
              </td>
              <td className={`${cell} ${num} align-top ${isPrint ? '' : 'text-rose-800 font-semibold'}`}>
                {amt(r.payments)}
              </td>
              <td className={`${cell} text-center align-top whitespace-nowrap`}>{MODE_LABEL[r.paymentMode]}</td>
              <td className={`${cell} ${num} align-top`}>{formatNPR(r.bankBalance || 0)}</td>
              <td className={`${cell} ${num} align-top`}>{formatNPR(r.cashBalance || 0)}</td>
              <td className={`${cell} align-top ${isPrint ? '' : 'text-slate-600'}`}>{r.remarks || ''}</td>
              {showActions && (
                <td className={`${cell} no-print align-top`}>
                  <div className="flex items-center justify-end gap-1">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(r)}
                        className="p-1.5 rounded-md text-sky-700 hover:bg-sky-100 cursor-pointer"
                        title="सम्पादन गर्नुहोस् (Edit)"
                        aria-label={`Edit entry ${r.particulars || r.voucherNo || r.date || ''}`.trim()}
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(r)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="मेटाउनुहोस् (Delete)"
                        aria-label={`Delete entry ${r.particulars || r.voucherNo || r.date || ''}`.trim()}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr className={isPrint ? 'bg-slate-200 font-bold' : 'bg-slate-100 font-bold'}>
          <td colSpan={4} className={`${cell} text-right uppercase`}>
            Total — {month.nepaliMonth} ({month.monthName})
          </td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.totalReceipts)}</td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.totalPayments)}</td>
          <td className={`${cell} text-center`}>Closing</td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.closingBank)}</td>
          <td className={`${cell} ${num}`}>{formatNPR(summary.closingCash)}</td>
          <td className={cell}>Balance C/D</td>
          {showActions && <td className={`${cell} no-print`} />}
        </tr>
      </tfoot>
    </table>
  );
};
