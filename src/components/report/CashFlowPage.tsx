import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { ReportPageProps } from './reportContext';

/** Cash flow statement. */
export const CashFlowPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => (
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
              <td colSpan={3} className="py-1.5 px-3 border-r border-slate-800">
                Cash Flow From Operating Activities (सञ्चालन क्रियाकलापबाट नगद प्रवाह)
              </td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Net Profit before Tax (कर अघिको खुद नाफा)</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.profitBeforeTaxCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.profitBeforeTaxPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Add: Depreciation (ह्रासकट्टी समायोजन)</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalDepreciationCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.totalDepreciationPrevious)}</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Cashflow Before Change in Working Capital</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.profitBeforeTaxCurrent + report.totalDepreciationCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.profitBeforeTaxPrevious + report.totalDepreciationPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">(Increase)/Decrease in Current Assets</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalCurrentAssetsPrevious - report.totalCurrentAssetsCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(0)}</td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Increase/(Decrease) in Current Liabilities</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalCurrentLiabilitiesCurrent - report.totalCurrentLiabilitiesPrevious)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(0)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Net Cash Flow From Operating Activities (A)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.cashFlow.cashFromOperations)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.profitBeforeTaxPrevious)}</td>
            </tr>

            <tr className="bg-slate-50 font-sans font-bold">
              <td colSpan={3} className="py-1.5 px-3 border-r border-slate-800">
                Cash Flow from Investment Activities (लगानी क्रियाकलापबाट नगद प्रवाह)
              </td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Purchase of Fixed Assets</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.cashFlow.cashFromInvesting)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(0)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Net Cash Flow from Investment Activities (B)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.cashFlow.cashFromInvesting)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(0)}</td>
            </tr>

            <tr className="bg-slate-50 font-sans font-bold">
              <td colSpan={3} className="py-1.5 px-3 border-r border-slate-800">
                Cash Flow from Financial Activities (वित्तीय क्रियाकलापबाट नगद प्रवाह)
              </td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Proprietor's Capital / Loan Changes</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.cashFlow.cashFromFinancing)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearAdditional)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Net Cash Flow from Financial Activities (C)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.cashFlow.cashFromFinancing)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(data.capital.previousYearAdditional)}</td>
            </tr>

            <tr className="bg-slate-200 font-bold border-t-2 border-b-2 border-slate-800 text-slate-950">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Total Net Cash Flow (A + B + C)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.cashFlow.netChangeInCash)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(data.currentAssets.cashAndBank - data.currentAssets.previousYearCashAndBank)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Add: Opening Cash and Bank Balance (सुरुको मौज्दात)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
            </tr>
            <tr className="bg-slate-300 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm">
              <td className="py-2 px-3 border-r border-slate-800 font-sans">CLOSING CASH & BANK BALANCE (अन्तिम मौज्दात)</td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(data.currentAssets.cashAndBank)}</td>
              <td className="py-2 px-3 text-right font-bold">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
            </tr>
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
