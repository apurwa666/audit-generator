import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { Stamp } from 'lucide-react';
import { ReportPageProps } from './reportContext';

/** Statement of income tax computation. */
export const TaxComputationPage: React.FC<ReportPageProps> = ({ data, report, currentFY }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm text-slate-700">{data.client.address}</p>
          <p className="text-xs text-slate-600 font-mono">PAN: {data.client.panNo}</p>
          <h3 className="text-base font-bold underline underline-offset-4 mt-2 uppercase">
            Statement of Income Tax Computation (आयकर गणना विवरण)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Income Year {currentFY} (Assessment Year {parseInt(currentFY?.slice(0, 2) || '80') + 1}/{parseInt(currentFY?.slice(5) || '81') + 1}) • Income Tax Act, 2058
          </p>
        </div>

        <table className="w-full border-collapse border border-slate-800 text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-800 font-bold">
              <th className="py-2 px-3 text-left border-r border-slate-800">Particulars (विवरण)</th>
              <th className="py-2 px-3 text-right border-r border-slate-800 w-36">As per P&L (रु.)</th>
              <th className="py-2 px-3 text-right border-r border-slate-800 w-36">Tax Purpose (रु.)</th>
              <th className="py-2 px-3 text-left w-48">Section / Provisions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono">
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Turnover from Operations (बिक्री आम्दानी)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalIncomeCurrent)}</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalIncomeCurrent)}</td>
              <td className="py-1.5 px-3 text-left font-sans text-slate-600">Sec 7(2)(Kha)</td>
            </tr>
            {(data.otherIncome.bankInterest > 0 || data.otherIncome.miscellaneousIncome > 0) && (
              <tr>
                <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Other Incomes (ब्याज तथा अन्य आम्दानी)</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome)}</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome)}</td>
                <td className="py-1.5 px-3 text-left font-sans text-slate-600">Sec 7(2)(Ga)</td>
              </tr>
            )}
            <tr className="bg-slate-50 font-bold">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Gross Assessable Inflow (कुल आम्दानी)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalIncomeCurrent + data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome)}</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.totalIncomeCurrent + data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome)}</td>
              <td className="py-1.5 px-3 text-left font-sans"></td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Cost of Goods Sold (बिक्री भएको मालको लागत)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.cogsCurrent)})</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.cogsCurrent)})</td>
              <td className="py-1.5 px-3 text-left font-sans text-slate-600">Sec 15 Deduction</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Allowable Depreciation (ह्रासकट्टी कट्टी)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.totalDepreciationCurrent)})</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.totalDepreciationCurrent)})</td>
              <td className="py-1.5 px-3 text-left font-sans text-slate-600">Sec 19 & Sched 2</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: General Administrative Expenses (प्रशासनिक खर्च)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.totalAdminExpensesCurrent)})</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(report.totalAdminExpensesCurrent)})</td>
              <td className="py-1.5 px-3 text-left font-sans text-slate-600">Sec 13 Deduction</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Less: Interest on Loan / Financial Costs (ऋणको ब्याज)</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(data.finance.interestOnLoan)})</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(Math.max(0, data.finance.interestOnLoan - (data.finance.disallowedInterestSec14 || 0)))})</td>
              <td className="py-1.5 px-3 text-left font-sans text-slate-600">
                {data.finance.disallowedInterestSec14 > 0 ? `Sec 14 Disallowed: रु. ${formatNPR(data.finance.disallowedInterestSec14)}` : 'Sec 14 Admissible'}
              </td>
            </tr>
            <tr className="bg-slate-200 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm">
              <td className="py-2 px-3 border-r border-slate-800 font-sans">
                TAXABLE INCOME FROM BUSINESS (करयोग्य व्यवसाय आय)
              </td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-bold">
                {formatNPR(report.profitForTheYearCurrent)}
              </td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-extrabold text-slate-950">
                {formatNPR(Math.max(0, report.profitForTheYearCurrent + (data.finance.disallowedInterestSec14 || 0) - (data.taxSettings.donationSec12 || 0)))}
              </td>
              <td className="py-2 px-3 text-left font-sans font-semibold">Assessable Profit</td>
            </tr>
          </tbody>
        </table>

        {/* Tax Computation Breakdown Box */}
        <div className="mt-6 border border-slate-800 rounded p-4 bg-slate-50">
          <h4 className="font-bold text-xs uppercase tracking-wide text-slate-900 border-b border-slate-700 pb-1 mb-3">
            कर दायित्व हिसाब (Tax Liability Computation)
          </h4>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-600">Assessment Scheme / Type:</p>
              <p className="font-bold font-mono">
                {data.taxSettings.taxRateType === 'proprietorship_slab'
                  ? `Proprietorship Slab (${data.taxSettings.maritalStatus === 'couple' ? 'Couple/दम्पती' : 'Individual/व्यक्तिगत'})`
                  : 'Corporate Flat Rate (25%)'}
              </p>
              <p className="text-slate-600 mt-2">Gross Assessed Tax Liability (कुल आयकर दायित्व):</p>
              <p className="font-bold font-mono text-base text-slate-900">
                रु. {formatNPR(report.calculatedTaxLiabilityCurrent)}
              </p>
            </div>
            <div>
              <p className="text-slate-600">Less: Advance Income Tax Paid / TDS (कट्टी भएको अग्रिम कर):</p>
              <p className="font-bold font-mono text-rose-700">
                (रु. {formatNPR(report.advanceTaxPaidCurrent)})
              </p>
              <div className="mt-2 pt-2 border-t border-slate-300">
                <p className="text-slate-700 font-semibold">
                  {report.netTaxPayableOrRefundableCurrent >= 0
                    ? 'Net Tax Payable to IRD (आन्तरिक राजस्व कार्यालयमा बुझाउनुपर्ने बाँकी कर):'
                    : 'Refundable / Carry Forward to Next Year (फिर्ता पाउने / आगामी वर्षमा सार्ने):'}
                </p>
                <p className={`font-extrabold font-mono text-base ${report.netTaxPayableOrRefundableCurrent >= 0 ? 'text-emerald-700' : 'text-blue-700'}`}>
                  रु. {formatNPR(Math.abs(report.netTaxPayableOrRefundableCurrent))}
                </p>
              </div>
            </div>
          </div>
          {data.finance.disallowedInterestSec14 > 0 && (
            <div className="mt-3 p-2 bg-amber-100/70 border border-amber-300 rounded text-[11px] text-amber-900">
              <strong>दफा १४(२) बमोजिम कैफियत:</strong> ऋणको ब्याज रु. {formatNPR(data.finance.disallowedInterestSec14)} आयकर ऐन, २०५८ को दफा १४(२) को सीमा भित्र नपरेकोले चालु वर्षमा अस्वीकृत गरी आगामी वर्षहरूमा आयकर ऐन बमोजिम मिलान गर्न सारिएको छ।
            </div>
          )}
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature & Stamp]
          </div>
          <p className="font-bold text-xs uppercase">{data.client.proprietorName}</p>
          <p className="text-[11px] text-slate-600">Proprietor / सञ्चालक</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-slate-500 mb-6 italic">As per our report of even date</p>
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature & ICAN Seal]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
          <p className="text-[11px] text-slate-600">Registered Auditor (ICAN: {data.auditor.icanRegdNo})</p>
        </div>
      </div>
    </section>
  </>
);
