import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { CashFlowYear } from '../../types/audit';
import { ReportPageProps } from './reportContext';

type LineStyle = 'plain' | 'indent' | 'subtotal' | 'total' | 'grand';

const ROW_CLASS: Record<LineStyle, string> = {
  plain: '',
  indent: '',
  subtotal: 'bg-slate-50 font-bold',
  total: 'bg-slate-100 font-bold border-t border-b border-slate-800',
  grand: 'bg-slate-300 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm',
};

/** Cash flow statement. */
export const CashFlowPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => {
  const { current, previous } = report.cashFlow;

  const line = (label: string, pick: (y: CashFlowYear) => number, style: LineStyle = 'plain') => (
    <tr className={ROW_CLASS[style]}>
      <td className={`py-1 ${style === 'indent' ? 'pl-6' : 'px-3'} pr-3 border-r border-slate-800 font-sans`}>{label}</td>
      <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(pick(current))}</td>
      <td className="py-1 px-3 text-right">{formatNPR(pick(previous))}</td>
    </tr>
  );

  const heading = (label: string) => (
    <tr>
      <td colSpan={3} className="py-1 px-3 font-sans font-semibold">{label}</td>
    </tr>
  );

  return (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            Cash Flow Statement (नगद प्रवाह विवरण)
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">For the year ended {asAtDate}</p>
        </div>

        <table className="w-full border-collapse border border-slate-800 text-xs font-sans">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-800 font-bold">
              <th className="py-2 px-3 text-left border-r border-slate-800">Particulars (विवरण)</th>
              <th className="py-2 px-3 text-right border-r border-slate-800 w-36">F.Y. {currentFY} (रु.)</th>
              <th className="py-2 px-3 text-right w-36">F.Y. {prevFY} (रु.)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono">
            <tr className="bg-slate-50 font-sans font-bold">
              <td colSpan={3} className="py-1.5 px-3">Cash Flow From Operating Activities (सञ्चालन क्रियाकलापबाट नगद प्रवाह)</td>
            </tr>
            {line('1. Net Profit before Tax and Special Fee', (y) => y.profitBeforeTax)}
            {heading('Add:')}
            {line('Depreciation (ह्रासकट्टी)', (y) => y.depreciation, 'indent')}
            {line('Cashflow Before Change in Working Capital', (y) => y.beforeWorkingCapital, 'subtotal')}
            {heading('2. Change in Working Capital')}
            {line('Increase/Decrease in Current Assets', (y) => y.currentAssetsChange, 'indent')}
            {line('Increase/Decrease in Current Liabilities', (y) => y.currentLiabilitiesChange, 'indent')}
            {line('Increase/Decrease in other current assets', (y) => y.otherCurrentAssetsChange, 'indent')}
            {line('Total', (y) => y.workingCapitalTotal, 'subtotal')}
            {line('Tax Paid', (y) => y.taxPaid, 'subtotal')}
            {line('Net Cash Flow From Operating Activities (A)', (y) => y.operating, 'total')}

            <tr className="bg-slate-50 font-sans font-bold">
              <td colSpan={3} className="py-1.5 px-3">Cash Flow from Investment Activities (लगानी क्रियाकलापबाट नगद प्रवाह)</td>
            </tr>
            {line('Purchase of Fixed Assets / Investments', (y) => y.purchaseOfFixedAssets, 'indent')}
            {line('Sales of Fixed Assets', (y) => y.saleOfFixedAssets, 'indent')}
            {line('Increase/Decrease in Loans', (y) => y.loansChange, 'indent')}
            {line('Increase/Decrease in Deposits', (y) => y.depositsChange, 'indent')}
            {line('Investment', (y) => y.investment, 'indent')}
            {line('Net Cash Flow from Investment Activities (B)', (y) => y.investing, 'total')}

            <tr className="bg-slate-50 font-sans font-bold">
              <td colSpan={3} className="py-1.5 px-3">Cash Flow from Financial Activities (वित्तीय क्रियाकलापबाट नगद प्रवाह)</td>
            </tr>
            {line("Proprietor's Capital increase/(decrease)", (y) => y.capitalChange, 'indent')}
            {line('Loan increase/(decrease)', (y) => y.loanChange, 'indent')}
            {line("Proprietor's Withdrawal", (y) => y.withdrawals, 'indent')}
            {line('Net Cash Flow from Financial Activities (C)', (y) => y.financing, 'total')}

            {line('Total Cash Flow (A + B + C)', (y) => y.totalCashFlow, 'subtotal')}
            {heading('Add:')}
            {line('Cash and Bank Balance (सुरुको मौज्दात)', (y) => y.openingCash, 'indent')}
            {line('Closing Cash/Bank Balance (अन्तिम मौज्दात)', (y) => y.closingCash, 'grand')}
          </tbody>
        </table>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature]
          </div>
          <p className="font-bold text-xs">{data.client.proprietorName}</p>
        </div>
        <div className="text-center">
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
        </div>
      </div>
    </section>
  </>
);
};
