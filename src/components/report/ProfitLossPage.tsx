import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { Stamp } from 'lucide-react';
import { ReportPageProps } from './reportContext';

/** Profit & loss account. */
export const ProfitLossPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <p className="text-xs text-slate-600 font-mono">PAN: {data.client.panNo}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            Statement of Profit or Loss / P&L Account (नाफा नोक्सान हिसाब)
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">For the year ended {asAtDate}</p>
        </div>

        <table className="w-full border-collapse border border-slate-800 text-xs font-sans">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-800 font-bold">
              <th className="py-2 px-3 text-left border-r border-slate-800">Particulars (विवरण)</th>
              <th className="py-2 px-2 text-center border-r border-slate-800 w-20">Schedule</th>
              <th className="py-2 px-3 text-right border-r border-slate-800 w-36">F.Y. {currentFY} (रु.)</th>
              <th className="py-2 px-3 text-right w-36">F.Y. {prevFY} (रु.)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono">
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Sales (बिक्री)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">6</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.salesCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.salesPrevious)}</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Total Income (कुल आम्दानी)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.salesCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.salesPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Cost of Sales / COGS (बिक्री लागत)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">6</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.cogsCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.cogsPrevious)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-2 px-3 border-r border-slate-800 font-sans text-sm">GROSS PROFIT (कुल नाफा)</td>
              <td className="py-2 px-2 text-center border-r border-slate-800"></td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-bold text-sm text-slate-950">
                {formatNPR(report.grossProfitCurrent)}
              </td>
              <td className="py-2 px-3 text-right font-bold text-sm">
                {formatNPR(report.grossProfitPrevious)}
              </td>
            </tr>

            {/* Other income */}
            {((data.otherIncome.bankInterest || 0) + (data.otherIncome.miscellaneousIncome || 0) !== 0 ||
              (data.otherIncome.previousYearBankInterest || 0) + (data.otherIncome.previousYearMiscellaneousIncome || 0) !== 0) && (
              <tr>
                <td className="py-1 px-3 border-r border-slate-800 font-sans">Add: Other Income (अन्य आम्दानी)</td>
                <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
                <td className="py-1 px-3 text-right border-r border-slate-800">
                  {formatNPR(data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome)}
                </td>
                <td className="py-1 px-3 text-right">
                  {formatNPR(data.otherIncome.previousYearBankInterest + data.otherIncome.previousYearMiscellaneousIncome)}
                </td>
              </tr>
            )}

            {/* Expenses */}
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Administrative Expenses (प्रशासनिक खर्चहरु)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">7</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalAdminExpensesCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.totalAdminExpensesPrevious)}</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Operating Profit (सञ्चालन नाफा)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.operatingProfitCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.operatingProfitPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Depreciation (ह्रासकट्टी)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">3</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalDepreciationCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.totalDepreciationPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Interest & Financial Charges (ऋणको ब्याज तथा शुल्क)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalInterestAndChargesCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.totalInterestAndChargesPrevious)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Profit / (Loss) Before Tax (कर अघिको नाफा)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.profitBeforeTaxCurrent)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.profitBeforeTaxPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Loss Adjustment of Previous Year (गत वर्षको नोक्सानी समायोजन)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.lossAdjustmentCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.lossAdjustmentPrevious)}</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Profit / (Loss) for the Year (यस वर्षको नाफा)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.profitForTheYearCurrent)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.profitForTheYearPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Less: Provision for Income Tax (आयकर व्यवस्था)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.calculatedTaxLiabilityCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.calculatedTaxLiabilityPrevious)}</td>
            </tr>
            <tr className="bg-slate-200 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm">
              <td className="py-2 px-3 border-r border-slate-800 font-sans">
                NET PROFIT / (LOSS) TRANSFERRED TO BALANCE SHEET
              </td>
              <td className="py-2 px-2 text-center border-r border-slate-800"></td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-bold">
                {formatNPR(report.netProfitAfterTaxCurrent)}
              </td>
              <td className="py-2 px-3 text-right font-bold">
                {formatNPR(report.netProfitAfterTaxPrevious)}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="text-[11px] font-sans text-slate-600 mt-2">
          Schedules 6 and 7 are attached to and form an integral part of this Profit and Loss Account.
        </p>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature & Stamp]
          </div>
          <p className="font-bold text-xs uppercase">{data.client.proprietorName}</p>
          <p className="text-[11px] text-slate-600">Proprietor</p>
        </div>

        <div className="text-center">
          <p className="text-xs text-slate-500 mb-6 italic">As per our report of even date</p>
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature & ICAN Seal]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
          <p className="text-[11px] text-slate-600">Registered Auditor</p>
        </div>
      </div>
    </section>
  </>
);
