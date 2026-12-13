import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { Stamp } from 'lucide-react';
import { ReportPageProps } from './reportContext';

/** Statement of financial position (balance sheet). */
export const BalanceSheetPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            Statement of Financial Position (Balance Sheet / वासलात)
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">As at {asAtDate}</p>
        </div>

        {/* Table */}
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
            {/* Capital & Liabilities */}
            <tr className="bg-slate-50 font-sans font-bold text-slate-950">
              <td colSpan={4} className="py-1.5 px-3 border-r border-slate-800">
                Capital & Liabilities (पूँजी तथा दायित्व)
              </td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Proprietor's Fund (स्वामित्व पूँजी)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">1</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.capital.openingCapital)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearCapital)}</td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Additional Investment (थप लगानी)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.capital.additionalInvestment)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearAdditional)}</td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Reserve and Surplus (जगेडा तथा कोष)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">2</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.closingReservesAndSurplusCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.closingReservesAndSurplusPrevious)}</td>
            </tr>
            {/* Opening surplus, part of the reserve above; the previous-year figure is highlighted */}
            <tr className="text-[11px] italic text-slate-700">
              <td className="py-0.5 pl-6 pr-3 border-r border-slate-800 font-sans">
                of which Opening Surplus (सुरुको सञ्चित नाफा), included above
              </td>
              <td className="py-0.5 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-0.5 px-3 text-right border-r border-slate-800">{formatNPR(data.reserves.openingSurplus)}</td>
              <td className="py-0.5 px-3 text-right not-italic font-bold text-slate-950 bg-amber-100 outline outline-1 outline-amber-500 [print-color-adjust:exact]">
                {formatNPR(data.reserves.previousYearOpeningSurplus)}
              </td>
            </tr>
            {data.nonCurrentLiabilities.longTermBankLoans > 0 && (
              <tr>
                <td className="py-1 px-3 border-r border-slate-800 font-sans">Long Term Loans & Borrowings</td>
                <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
                <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.nonCurrentLiabilities.longTermBankLoans)}</td>
                <td className="py-1 px-3 text-right">{formatNPR(data.nonCurrentLiabilities.previousYearLongTermBankLoans)}</td>
              </tr>
            )}
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">
                Total Capital & Long-Term Liabilities
              </td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">
                {formatNPR(report.totalLiabilitiesAndEquityCurrent)}
              </td>
              <td className="py-1.5 px-3 text-right font-bold">
                {formatNPR(report.totalLiabilitiesAndEquityPrevious)}
              </td>
            </tr>

            {/* Assets */}
            <tr className="bg-slate-50 font-sans font-bold text-slate-950">
              <td colSpan={4} className="py-1.5 px-3 border-r border-slate-800">
                Assets (सम्पत्ति)
              </td>
            </tr>
            <tr>
              <td className="py-1 px-3 border-r border-slate-800 font-sans">
                Fixed Assets Net Block (स्थिर सम्पत्ति खुद मौज्दात)
              </td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">3</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalFixedAssetsNetBlockCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.totalFixedAssetsNetBlockPrevious)}</td>
            </tr>

            {/* Current Assets */}
            <tr className="font-sans font-semibold text-slate-800">
              <td colSpan={4} className="py-1 px-3 bg-slate-50 border-r border-slate-800 text-[11px]">
                Current Assets, Advance & Deposits (चालु सम्पत्ति तथा पेश्की)
              </td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Cash/Bank Balance (नगद/बैंक मौज्दात)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">4</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.currentAssets.cashAndBank)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Inventory (अन्तिम मौज्दात)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.trading.closingStock)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.trading.previousYearClosingStock)}</td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Debtors & Receivables (असामीहरु)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">5</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.currentAssets.sundryDebtors)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearSundryDebtors)}</td>
            </tr>
            {(report.vatReceivableCurrent > 0 || (data.currentAssets.previousYearVatReceivable || 0) !== 0) && (
              <tr>
                <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">VAT Receivable (लिनुपर्ने भ्याट)</td>
                <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
                <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.vatReceivableCurrent)}</td>
                <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearVatReceivable)}</td>
              </tr>
            )}
            {data.currentAssets.advanceIncomeTax > 0 && (
              <tr>
                <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Advance Income Tax (अग्रिम आयकर)</td>
                <td className="py-1 px-2 text-center border-r border-slate-800 font-sans"></td>
                <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(data.currentAssets.advanceIncomeTax)}</td>
                <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearAdvanceIncomeTax)}</td>
              </tr>
            )}
            <tr className="bg-slate-50 font-bold">
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Total Current Assets (A)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalCurrentAssetsCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.totalCurrentAssetsPrevious)}</td>
            </tr>

            {/* Current Liabilities */}
            <tr className="font-sans font-semibold text-slate-800">
              <td colSpan={4} className="py-1 px-3 bg-slate-50 border-r border-slate-800 text-[11px]">
                Current Liabilities & Provisions (चालु दायित्व तथा व्यवस्थाहरु)
              </td>
            </tr>
            <tr>
              <td className="py-1 pl-6 pr-3 border-r border-slate-800 font-sans">Accounts Payable & Provisions</td>
              <td className="py-1 px-2 text-center border-r border-slate-800 font-sans">6</td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalCurrentLiabilitiesCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.totalCurrentLiabilitiesPrevious)}</td>
            </tr>
            <tr className="bg-slate-50 font-bold">
              <td className="py-1 px-3 border-r border-slate-800 font-sans">Total Current Liabilities (B)</td>
              <td className="py-1 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1 px-3 text-right border-r border-slate-800">{formatNPR(report.totalCurrentLiabilitiesCurrent)}</td>
              <td className="py-1 px-3 text-right">{formatNPR(report.totalCurrentLiabilitiesPrevious)}</td>
            </tr>

            {/* Net Current Assets */}
            <tr className="bg-slate-100 font-bold">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Net Current Assets (A - B)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.netCurrentAssetsCurrent)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.netCurrentAssetsPrevious)}</td>
            </tr>

            {/* Total Assets */}
            <tr className="bg-slate-200 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm">
              <td className="py-2 px-3 border-r border-slate-800 font-sans">
                TOTAL ASSETS (Net Block + Net Current Assets)
              </td>
              <td className="py-2 px-2 text-center border-r border-slate-800"></td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-bold">
                {formatNPR(report.totalAssetsCurrent)}
              </td>
              <td className="py-2 px-3 text-right font-bold">
                {formatNPR(report.totalAssetsPrevious)}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="text-[11px] font-sans text-slate-600 mt-2">
          Schedule 1 to 6 are attached to and form an integral part of this Financial Statement.
        </p>
      </div>

      {/* Standard Two-party Signatures */}
      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature & Stamp]
          </div>
          <p className="font-bold text-xs uppercase">{data.client.proprietorName}</p>
          <p className="text-[11px] text-slate-600">Proprietor / सञ्चालक</p>
          <p className="text-[10px] text-slate-500">{data.client.entityName}</p>
        </div>

        <div className="text-center">
          <p className="text-xs text-slate-500 mb-6 italic">As per our report of even date</p>
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature & ICAN Seal]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
          <p className="text-[11px] text-slate-600">Registered Auditor (ICAN: {data.auditor.icanRegdNo})</p>
          <p className="text-[10px] text-slate-500">(For: {data.auditor.firmName})</p>
        </div>
      </div>
    </section>
  </>
);
