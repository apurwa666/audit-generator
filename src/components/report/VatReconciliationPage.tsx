import React from 'react';
import { formatNPR, getSalesVat, getPurchaseVat } from '../../utils/auditCalculations';
import { ReportPageProps } from './reportContext';

/** VAT reconciliation statement. */
export const VatReconciliationPage: React.FC<ReportPageProps> = ({ data, report, currentFY, prevFY, vatOpening, vatRunningPayable }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            VAT Reconciliation (मूल्य अभिवृद्धि कर मिलान तालिका)
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">FY {currentFY}</p>
        </div>

        {/* 10-Column VAT Table matching IRD Format */}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-collapse border border-slate-800 text-[8.5px] font-sans">
            {/* Fixed widths so all eleven columns, Paid included, fit the printed page */}
            <colgroup>
              <col className="w-[9%]" />
              {[12, 10, 6, 6.5, 12, 10, 6, 6.5].map((w, i) => (
                <col key={i} style={{ width: w + '%' }} />
              ))}
              <col className="w-[11%]" />
              <col className="w-[11%]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-100 border-b border-slate-800 font-bold text-center">
                <th rowSpan={2} className="py-2 px-1 border-r border-slate-800">Month</th>
                <th colSpan={4} className="py-1 px-1 border-r border-slate-800 bg-slate-200">Sales</th>
                <th colSpan={4} className="py-1 px-1 border-r border-slate-800 bg-slate-200">Purchase</th>
                <th rowSpan={2} className="py-2 px-1 border-r border-slate-800 text-right">Payable</th>
                <th rowSpan={2} className="py-2 px-1 text-right">Paid</th>
              </tr>
              <tr className="bg-slate-50 border-b border-slate-800 font-bold text-right text-[8.5px]">
                <th className="py-1 px-1 border-r border-slate-800">Taxable Value</th>
                <th className="py-1 px-1 border-r border-slate-800">VAT</th>
                <th className="py-1 px-1 border-r border-slate-800">Discounted Sales</th>
                <th className="py-1 px-1 border-r border-slate-800">Thap Ghat Sales VAT</th>
                <th className="py-1 px-1 border-r border-slate-800">Taxable Value</th>
                <th className="py-1 px-1 border-r border-slate-800">VAT</th>
                <th className="py-1 px-1 border-r border-slate-800">Discounted Purchase</th>
                <th className="py-1 px-1 border-r border-slate-800">Thap Ghat Purchase VAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 font-mono text-[8.5px]">
              {vatOpening !== 0 && (
                <tr className="bg-slate-50 italic">
                  <td colSpan={9} className="py-1 px-1 border-r border-slate-800 font-sans">
                    Opening balance — Ashadh closing of FY {prevFY || 'previous year'} (असार मसान्त)
                  </td>
                  <td className="py-1 px-1 text-right border-r border-slate-800 font-semibold">
                    {vatOpening < 0 ? `(${formatNPR(Math.abs(vatOpening))})` : formatNPR(vatOpening)}
                  </td>
                  <td className="py-1 px-1 text-right">-</td>
                </tr>
              )}
              {data.vatReconciliation.map((m, vatIndex) => {
                const discountSales = m.discountedSales !== undefined ? m.discountedSales : (m.vatFreeSales || 0);
                const discountPur = m.discountedPurchase !== undefined ? m.discountedPurchase : (m.vatFreePurchase || 0);
                const payVal = vatRunningPayable[vatIndex];

                return (
                  <tr key={m.monthName}>
                    <td className="py-1 px-1 border-r border-slate-800 font-sans font-medium">
                      {m.monthName} ({m.nepaliMonth || ''})
                    </td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(m.taxableSales)}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(getSalesVat(m))}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(discountSales)}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">
                      {m.thapGhatSalesVat ? formatNPR(m.thapGhatSalesVat) : '-'}
                    </td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(m.taxablePurchase)}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(getPurchaseVat(m))}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">{formatNPR(discountPur)}</td>
                    <td className="py-1 px-1 text-right border-r border-slate-800">
                      {m.thapGhatPurchaseVat ? formatNPR(m.thapGhatPurchaseVat) : '-'}
                    </td>
                    <td className="py-1 px-1 text-right border-r border-slate-800 font-semibold">
                      {payVal < 0 ? `(${formatNPR(Math.abs(payVal))})` : (payVal > 0 ? formatNPR(payVal) : '-')}
                    </td>
                    <td className="py-1 px-1 text-right">
                      {m.vatPaidToBank ? formatNPR(m.vatPaidToBank) : '-'}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-slate-200 font-bold border-t-2 border-b-2 border-slate-900 text-slate-950 text-[9px]">
                <td className="py-1.5 px-1 border-r border-slate-800 font-sans">Total (कुल)</td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">{formatNPR(report.totalTaxableSalesVatRec)}</td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">{formatNPR(report.totalSalesVatRec)}</td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">
                  {formatNPR(report.totalDiscountedSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedSales || m.vatFreeSales || 0), 0))}
                </td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">
                  {formatNPR(report.totalThapGhatSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.thapGhatSalesVat || 0), 0)) || '-'}
                </td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">{formatNPR(report.totalTaxablePurchaseVatRec)}</td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">{formatNPR(report.totalPurchaseVatRec)}</td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">
                  {formatNPR(report.totalDiscountedPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedPurchase || m.vatFreePurchase || 0), 0))}
                </td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800">
                  {formatNPR(report.totalThapGhatPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.thapGhatPurchaseVat || 0), 0)) || '-'}
                </td>
                <td className="py-1.5 px-1 text-right border-r border-slate-800 font-bold">
                  {(() => {
                    const totPay = vatRunningPayable.length ? vatRunningPayable[vatRunningPayable.length - 1] : vatOpening;
                    return totPay < 0 ? `(${formatNPR(Math.abs(totPay))})` : (totPay > 0 ? formatNPR(totPay) : '-');
                  })()}
                </td>
                <td className="py-1.5 px-1 text-right font-bold">
                  {formatNPR(data.vatReconciliation.reduce((s, m) => s + (m.vatPaidToBank || 0), 0)) || '-'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Summary Cards Matching Image */}
        <div className="grid grid-cols-2 gap-4 mt-6">
          {/* Box 1: Sales During the Year */}
          <div className="border border-slate-800 rounded p-3 text-[10px] font-sans">
            <div className="font-bold border-b border-slate-400 pb-1 mb-2 uppercase">
              Sales During the Year
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="font-sans">Taxable Sales:</span>
                <span className="font-semibold">{formatNPR(report.totalTaxableSalesVatRec)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans">VAT Free Sales:</span>
                <span className="font-semibold">
                  {formatNPR(report.totalDiscountedSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedSales || m.vatFreeSales || 0), 0))}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-1 font-bold">
                <span className="font-sans">Total Sales:</span>
                <span>
                  {formatNPR(
                    report.totalTaxableSalesVatRec +
                    (report.totalDiscountedSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedSales || m.vatFreeSales || 0), 0))
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Box 2: Purchases During the Year */}
          <div className="border border-slate-800 rounded p-3 text-[10px] font-sans">
            <div className="font-bold border-b border-slate-400 pb-1 mb-2 uppercase">
              Purchases During the Year
            </div>
            <div className="space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="font-sans">Taxable Purchase:</span>
                <span className="font-semibold">{formatNPR(report.totalTaxablePurchaseVatRec)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-sans">VAT Free Purchase:</span>
                <span className="font-semibold">
                  {formatNPR(report.totalDiscountedPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedPurchase || m.vatFreePurchase || 0), 0))}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-1 font-bold">
                <span className="font-sans">Total Purchase:</span>
                <span>
                  {formatNPR(
                    report.totalTaxablePurchaseVatRec +
                    (report.totalDiscountedPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedPurchase || m.vatFreePurchase || 0), 0))
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-4 border-t border-slate-300 flex justify-between items-end font-sans">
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
