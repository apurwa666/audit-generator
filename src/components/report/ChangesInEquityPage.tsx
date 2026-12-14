import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { ReportPageProps } from './reportContext';

/** Statement of changes in equity, current and previous year. */
export const ChangesInEquityPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold underline underline-offset-4 mt-2 uppercase">
            Statement of Changes in Equity (स्वामित्व पूँजीमा परिवर्तन सम्बन्धी विवरण)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            For the period ended on {asAtDate} (F.Y. {currentFY})
          </p>
        </div>

        {/* Current Year Table */}
        <div className="mb-6">
          <h4 className="font-bold text-xs uppercase tracking-wide text-slate-900 mb-2">
            १. चालु आर्थिक वर्ष {currentFY} को पूँजी परिवर्तन विवरण (Current Year {currentFY})
          </h4>
          <table className="w-full border-collapse border border-slate-800 text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-800 font-bold">
                <th className="py-2 px-3 text-left border-r border-slate-800">Particulars (विवरण)</th>
                <th className="py-2 px-3 text-right border-r border-slate-800 w-36">Proprietor Capital (पूँजी)</th>
                <th className="py-2 px-3 text-right border-r border-slate-800 w-36">Retained Earnings (सञ्चित नाफा)</th>
                <th className="py-2 px-3 text-right w-36">Total Equity (कुल पूँजी रु.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 font-mono">
              <tr>
                <td className="py-1.5 px-3 border-r border-slate-800 font-sans">
                  Balance as at 1st Shrawan {currentFY?.split('/')[0]} (सुरु मौज्दात)
                </td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.capital.openingCapital)}</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.reserves.openingSurplus)}</td>
                <td className="py-1.5 px-3 text-right font-semibold">
                  {formatNPR(data.capital.openingCapital + data.reserves.openingSurplus)}
                </td>
              </tr>

              {data.capital.additionalInvestment > 0 && (
                <tr>
                  <td className="py-1.5 px-3 border-r border-slate-800 font-sans">
                    Add: Fresh Capital Introduced during the year (थप पूँजी लगानी)
                  </td>
                  <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.capital.additionalInvestment)}</td>
                  <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(0)}</td>
                  <td className="py-1.5 px-3 text-right">{formatNPR(data.capital.additionalInvestment)}</td>
                </tr>
              )}

              <tr>
                <td className="py-1.5 px-3 border-r border-slate-800 font-sans">
                  Add: Net Profit / (Loss) for the year transferred from P&L (चालु वर्षको खुद नाफा)
                </td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(0)}</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.netProfitAfterTaxCurrent)}</td>
                <td className="py-1.5 px-3 text-right font-semibold">{formatNPR(report.netProfitAfterTaxCurrent)}</td>
              </tr>

              {data.capital.withdrawalsDrawings > 0 && (
                <tr>
                  <td className="py-1.5 px-3 border-r border-slate-800 font-sans">
                    Less: Proprietor Drawings / Withdrawals (व्यक्तिगत निकासी)
                  </td>
                  <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(0)}</td>
                  <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">
                    ({formatNPR(data.capital.withdrawalsDrawings)})
                  </td>
                  <td className="py-1.5 px-3 text-right text-rose-700 font-semibold">
                    ({formatNPR(data.capital.withdrawalsDrawings)})
                  </td>
                </tr>
              )}

              <tr className="bg-slate-200 font-bold border-t-2 border-b-2 border-slate-900 text-slate-950">
                <td className="py-2 px-3 border-r border-slate-800 font-sans">
                  Balance as at {asAtDate} (अन्तिम पूँजी मौज्दात)
                </td>
                <td className="py-2 px-3 text-right border-r border-slate-800">
                  {formatNPR(report.totalProprietorFundCurrent)}
                </td>
                <td className="py-2 px-3 text-right border-r border-slate-800">
                  {formatNPR(report.closingReservesAndSurplusCurrent)}
                </td>
                <td className="py-2 px-3 text-right font-extrabold">
                  {formatNPR(report.totalEquityCurrent)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Previous Year Comparison Table */}
        <div>
          <h4 className="font-bold text-xs uppercase tracking-wide text-slate-700 mb-2">
            २. अघिल्लो आर्थिक वर्ष {prevFY} को तुलनात्मक विवरण (Previous Year {prevFY})
          </h4>
          <table className="w-full border-collapse border border-slate-600 text-xs text-slate-700">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-600 font-bold">
                <th className="py-1.5 px-3 text-left border-r border-slate-600">Particulars (विवरण)</th>
                <th className="py-1.5 px-3 text-right border-r border-slate-600 w-36">Capital (पूँजी)</th>
                <th className="py-1.5 px-3 text-right border-r border-slate-600 w-36">Retained Earnings (सञ्चित नाफा)</th>
                <th className="py-1.5 px-3 text-right w-36">Total Equity (रु.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 font-mono">
              <tr>
                <td className="py-1 px-3 border-r border-slate-600 font-sans">Beginning Balance</td>
                <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(data.capital.previousYearCapital)}</td>
                <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(data.reserves.previousYearOpeningSurplus)}</td>
                <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearCapital + data.reserves.previousYearOpeningSurplus)}</td>
              </tr>
              <tr>
                <td className="py-1 px-3 border-r border-slate-600 font-sans">Net Profit for the Year</td>
                <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(0)}</td>
                <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(report.netProfitAfterTaxPrevious)}</td>
                <td className="py-1 px-3 text-right">{formatNPR(report.netProfitAfterTaxPrevious)}</td>
              </tr>
              {(data.capital.previousYearAdditional || 0) > 0 && (
                <tr>
                  <td className="py-1 px-3 border-r border-slate-600 font-sans">Add: Fresh Capital Introduced</td>
                  <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(data.capital.previousYearAdditional)}</td>
                  <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(0)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearAdditional)}</td>
                </tr>
              )}
              {(data.previousYear?.drawings || 0) > 0 && (
                <tr>
                  <td className="py-1 px-3 border-r border-slate-600 font-sans">Less: Proprietor Drawings</td>
                  <td className="py-1 px-3 text-right border-r border-slate-600">{formatNPR(0)}</td>
                  <td className="py-1 px-3 text-right border-r border-slate-600">({formatNPR(data.previousYear?.drawings)})</td>
                  <td className="py-1 px-3 text-right">({formatNPR(data.previousYear?.drawings)})</td>
                </tr>
              )}
              <tr className="bg-slate-100 font-bold border-t border-b border-slate-700">
                <td className="py-1.5 px-3 border-r border-slate-600 font-sans">Ending Equity Balance</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-600">{formatNPR(report.totalProprietorFundPrevious)}</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-600">
                  {formatNPR(report.reservesBuiltUpPrevious)}
                </td>
                <td className="py-1.5 px-3 text-right font-bold">
                  {formatNPR(report.totalProprietorFundPrevious + report.reservesBuiltUpPrevious)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 leading-normal">
          <strong>नोट (Note):</strong> प्रस्तुत पूँजी परिवर्तन विवरण नेपाल लेखामान (NAS / NAS for MEs) अनुसार तयार गरिएको छ र यस विवरणको अन्तिम मौज्दात वासलात (Balance Sheet) को पूँजी तथा कोष (Proprietor's Capital & Fund) सँग पूर्ण मेल खान्छ।
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature]
          </div>
          <p className="font-bold text-xs">{data.client.proprietorName}</p>
          <p className="text-[10px] text-slate-600">सञ्चालक / Proprietor</p>
        </div>
        <div className="text-center">
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
          <p className="text-[10px] text-slate-600">लेखापरीक्षक (ICAN: {data.auditor.icanRegdNo})</p>
        </div>
      </div>
    </section>
  </>
);
