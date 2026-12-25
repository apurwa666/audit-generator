import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { Stamp } from 'lucide-react';
import { ReportPageProps } from './reportContext';

/** Trading account. */
export const TradingAccountPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, asAtDate }) => (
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
            Trading Account / Statement of Cost of Sales (व्यापार हिसाब)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">For the year ended {asAtDate} (F.Y. {currentFY})</p>
        </div>

        <table className="w-full border-collapse border border-slate-800 text-xs">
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
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Opening Stock of Goods (सुरु मौज्दात)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.trading.openingStock)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(data.trading.previousYearOpeningStock)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Add: Purchases during the year (वर्षभरिको खरिद)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.purchasesCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.purchasesPrevious)}</td>
            </tr>
            {((data.trading.localTransportation || 0) !== 0 || (data.trading.previousYearLocalTransportation || 0) !== 0) && (
              <tr>
                <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Add: Local Transportation & Freight Inwards (ढुवानी खर्च)</td>
                <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.trading.localTransportation)}</td>
                <td className="py-1.5 px-3 text-right">{formatNPR(data.trading.previousYearLocalTransportation)}</td>
              </tr>
            )}
            {((data.trading.directWages || 0) !== 0 || (data.trading.previousYearDirectWages || 0) !== 0) && (
              <tr>
                <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Add: Direct Wages & Production Labor (प्रत्यक्ष ज्याला)</td>
                <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
                <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(data.trading.directWages)}</td>
                <td className="py-1.5 px-3 text-right">{formatNPR(data.trading.previousYearDirectWages)}</td>
              </tr>
            )}
            <tr className="bg-slate-50 font-bold">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Total Cost of Goods Available for Sale</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800"></td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">{formatNPR(report.costOfGoodsAvailableCurrent)}</td>
              <td className="py-1.5 px-3 text-right">{formatNPR(report.costOfGoodsAvailablePrevious)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans text-rose-700">Less: Closing Stock of Goods (अन्तिम मौज्दात)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">6</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 text-rose-700">({formatNPR(data.trading.closingStock)})</td>
              <td className="py-1.5 px-3 text-right text-rose-700">({formatNPR(data.trading.previousYearClosingStock)})</td>
            </tr>
            <tr className="bg-slate-100 font-bold border-t border-b border-slate-800">
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans">Cost of Goods Sold / COGS (बिक्री भएको मालको कुल लागत)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.cogsCurrent)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.cogsPrevious)}</td>
            </tr>
            <tr className="h-2">
              <td colSpan={4} className="border-r border-slate-800 bg-slate-50"></td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans font-semibold">Sales Revenue from Operations (बिक्री आम्दानी)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">9</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800 font-bold">{formatNPR(report.salesCurrent)}</td>
              <td className="py-1.5 px-3 text-right font-bold">{formatNPR(report.salesPrevious)}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 border-r border-slate-800 font-sans text-slate-700">Less: Cost of Goods Sold / COGS (बिक्री लागत)</td>
              <td className="py-1.5 px-2 text-center border-r border-slate-800 font-sans">10</td>
              <td className="py-1.5 px-3 text-right border-r border-slate-800">({formatNPR(report.cogsCurrent)})</td>
              <td className="py-1.5 px-3 text-right">({formatNPR(report.cogsPrevious)})</td>
            </tr>
            <tr className="bg-slate-200 font-bold text-slate-950 border-t-2 border-b-2 border-slate-900 text-sm">
              <td className="py-2 px-3 border-r border-slate-800 font-sans">
                GROSS PROFIT TRANSFERRED TO PROFIT & LOSS ACCOUNT (कुल नाफा)
              </td>
              <td className="py-2 px-2 text-center border-r border-slate-800 font-sans"></td>
              <td className="py-2 px-3 text-right border-r border-slate-800 font-extrabold text-slate-950">
                {formatNPR(report.grossProfitCurrent)}
              </td>
              <td className="py-2 px-3 text-right font-extrabold">
                {formatNPR(report.grossProfitPrevious)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 p-3 bg-slate-50 border border-slate-300 rounded text-xs text-slate-700 flex justify-between items-center">
          <span><strong>Gross Profit Margin (कुल नाफा दर):</strong> {report.grossProfitMarginPercent.toFixed(2)}% of Turnover</span>
          <span><strong>Standard:</strong> {data.client.accountingStandard}</span>
        </div>
      </div>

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
