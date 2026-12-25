import React from 'react';
import { calculateFixedAssetAmounts, formatNPR, getFixedAssetAdditions, getPreviousYearFixedAssetAmounts } from '../../utils/auditCalculations';
import { ReportPageProps } from './reportContext';

/** Schedule 3: fixed assets and depreciation. */
export const FixedAssetSchedulePage: React.FC<ReportPageProps> = ({ data, report, asAtDate, currentFY, prevFY }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            Schedule 3: Fixed Assets Schedule (स्थिर सम्पत्ति तथा ह्रासकट्टी विवरण)
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">
            Under Income Tax Act, 2058 (आयकर ऐन, २०५८ अनुसार) as at {asAtDate}
          </p>
        </div>

        <h4 className="text-xs font-bold font-sans text-slate-900 mb-1">F.Y. {currentFY}</h4>
        <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-800 font-bold">
              <th className="py-2 px-2 text-left border-r border-slate-800">Particulars (सम्पत्ति विवरण)</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Opening Balance</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Additions</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Disposal</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">For Depreciation</th>
              <th className="py-2 px-1 text-center border-r border-slate-800 w-12">Rate %</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Depreciation</th>
              <th className="py-2 px-2 text-right">Net Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono">
            {data.fixedAssets.map((asset) => {
              const figures = calculateFixedAssetAmounts(asset);
              const adds = figures.additions;
              const forDepr = figures.depreciationBase;
              const depr = figures.depreciation;
              const net = figures.netBookValue;

              return (
                <tr key={asset.id}>
                  <td className="py-1.5 px-2 border-r border-slate-800 font-sans">
                    <div className="font-bold text-slate-900">{asset.name}</div>
                    <div className="text-[10px] text-slate-500">{asset.nepaliName}</div>
                  </td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(asset.openingBalance)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(adds)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(asset.disposalsDuringYear)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800 font-semibold">{formatNPR(forDepr)}</td>
                  <td className="py-1.5 px-1 text-center border-r border-slate-800">{asset.ratePercent}%</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800 font-semibold text-slate-950">{formatNPR(depr)}</td>
                  <td className="py-1.5 px-2 text-right font-bold text-slate-950">{formatNPR(net)}</td>
                </tr>
              );
            })}
            <tr className="bg-slate-200 font-bold border-t-2 border-b-2 border-slate-900 text-slate-950">
              <td className="py-2 px-2 border-r border-slate-800 font-sans">TOTAL FIXED ASSETS (कुल)</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(data.fixedAssets.reduce((s, a) => s + (a.openingBalance || 0), 0))}
              </td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(data.fixedAssets.reduce((s, a) => s + getFixedAssetAdditions(a), 0))}
              </td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(data.fixedAssets.reduce((s, a) => s + (a.disposalsDuringYear || 0), 0))}
              </td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(
                  data.fixedAssets.reduce(
                    (s, a) => s + calculateFixedAssetAmounts(a).depreciationBase,
                    0
                  )
                )}
              </td>
              <td className="py-2 px-1 text-center border-r border-slate-800">-</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(report.totalDepreciationCurrent)}
              </td>
              <td className="py-2 px-2 text-right font-bold">
                {formatNPR(report.totalFixedAssetsNetBlockCurrent)}
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-1 text-[10px] font-sans text-slate-600">
          Additions made in Magh–Chaitra are depreciated at 2/3 of the rate and in Baishakh–Ashadh at 1/3 (Income Tax Act, 2058, Schedule 2).
        </p>

        {/* Previous year: closed at this year's opening WDV; base = that + last year's depreciation */}
        <h4 className="text-xs font-bold font-sans text-slate-900 mt-6 mb-1">F.Y. {prevFY} (Previous Year / अघिल्लो वर्ष)</h4>
        <table className="w-full border-collapse border border-slate-800 text-[11px] font-sans">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-800 font-bold">
              <th className="py-2 px-2 text-left border-r border-slate-800">Particulars (सम्पत्ति विवरण)</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Opening Balance</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Additions</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Disposal</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">For Depreciation</th>
              <th className="py-2 px-1 text-center border-r border-slate-800 w-12">Rate %</th>
              <th className="py-2 px-2 text-right border-r border-slate-800">Depreciation</th>
              <th className="py-2 px-2 text-right">Net Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 font-mono">
            {data.fixedAssets.map((asset) => {
              const prev = getPreviousYearFixedAssetAmounts(asset);
              return (
                <tr key={asset.id}>
                  <td className="py-1.5 px-2 border-r border-slate-800 font-sans">
                    <div className="font-bold text-slate-900">{asset.name}</div>
                    <div className="text-[10px] text-slate-500">{asset.nepaliName}</div>
                  </td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(prev.depreciationBase)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(0)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800">{formatNPR(0)}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800 font-semibold">{formatNPR(prev.depreciationBase)}</td>
                  <td className="py-1.5 px-1 text-center border-r border-slate-800">{prev.ratePercent === null ? '-' : `${prev.ratePercent}%`}</td>
                  <td className="py-1.5 px-2 text-right border-r border-slate-800 font-semibold text-slate-950">{formatNPR(prev.depreciation)}</td>
                  <td className="py-1.5 px-2 text-right font-bold text-slate-950">{formatNPR(prev.netBookValue)}</td>
                </tr>
              );
            })}
            <tr className="bg-slate-200 font-bold border-t-2 border-b-2 border-slate-900 text-slate-950">
              <td className="py-2 px-2 border-r border-slate-800 font-sans">TOTAL FIXED ASSETS (कुल)</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(report.totalFixedAssetsNetBlockPrevious + report.totalDepreciationPrevious)}
              </td>
              <td className="py-2 px-2 text-right border-r border-slate-800">{formatNPR(0)}</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">{formatNPR(0)}</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">
                {formatNPR(report.totalFixedAssetsNetBlockPrevious + report.totalDepreciationPrevious)}
              </td>
              <td className="py-2 px-1 text-center border-r border-slate-800">-</td>
              <td className="py-2 px-2 text-right border-r border-slate-800">{formatNPR(report.totalDepreciationPrevious)}</td>
              <td className="py-2 px-2 text-right font-bold">{formatNPR(report.totalFixedAssetsNetBlockPrevious)}</td>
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
