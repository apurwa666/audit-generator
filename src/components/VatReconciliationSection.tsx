import React from 'react';
import { AuditData, CalculatedReport, VatMonthRecord } from '../types/audit';
import {
  calculateVatRunningPayable,
  formatNPR,
  getConfirmedVatOpening,
  getPurchaseVat,
  getSalesVat,
  getSuggestedVatOpening,
  vatOn,
} from '../utils/auditCalculations';
import { ArrowRight, FileSpreadsheet, Percent, CheckCircle2, Scale, XCircle, ShoppingBag, ShoppingCart } from 'lucide-react';
import { NumberInput } from './NumberInput';
import { uiScale } from '../utils/uiScale';

interface VatReconciliationSectionProps {
  data: AuditData;
  report: CalculatedReport;
  onChange: (records: VatMonthRecord[]) => void;
  onOpeningChange: (opening: AuditData['vatOpeningBalance']) => void;
  /** Outstanding payable (may be negative). */
  onOutstandingChange: (amount: number) => void;
  /** Turns on "Sync from VAT Table" on the balance sheet. */
  onSyncBalanceSheet: () => void;
  fontSize: 'normal' | 'large' | 'xlarge';
}

export const VatReconciliationSection: React.FC<VatReconciliationSectionProps> = ({
  data,
  report,
  onChange,
  onOpeningChange,
  onOutstandingChange,
  onSyncBalanceSheet,
  fontSize,
}) => {
  const records = data.vatReconciliation;

  // Previous fiscal year's Ashadh closing balance: shown for the user to confirm or deny.
  // Only a confirmed figure is carried into Shrawan.
  const openingAmount = getSuggestedVatOpening(data);
  const openingStatus = data.vatOpeningBalance?.status ?? 'pending';
  const confirmedOpening = getConfirmedVatOpening(data);
  const previousFY = data.client.previousFiscalYear || 'अघिल्लो वर्ष';

  const updateRecord = (index: number, field: keyof VatMonthRecord, value: number) => {
    const updated = [...records];
    updated[index] = { ...updated[index], [field]: value };

    // VAT is always 13% of the taxable value; the stored copy is kept in step for older readers.
    if (field === 'taxableSales') {
      updated[index].salesVat = vatOn(value);
      updated[index].vatFreeSales = updated[index].discountedSales || 0; // alias
    }
    if (field === 'discountedSales') updated[index].vatFreeSales = value;
    if (field === 'taxablePurchase') {
      updated[index].purchaseVat = vatOn(value);
      updated[index].vatFreePurchase = updated[index].discountedPurchase || 0; // alias
    }
    if (field === 'discountedPurchase') updated[index].vatFreePurchase = value;

    onChange(updated);
  };

  const { inputSize } = uiScale(fontSize, 'table');

  // Format amount with accounting brackets for negative (credit) numbers e.g. (120,284.00)
  const formatAccountingNPR = (val?: number) => {
    if (val === undefined || val === null || isNaN(val) || val === 0) return '-';
    if (val < 0) {
      return `(${formatNPR(Math.abs(val))})`;
    }
    return formatNPR(val);
  };

  // Calculate annual totals
  const totalTaxableSales = report.totalTaxableSalesVatRec || 0;
  const totalDiscountedSales =
    report.totalDiscountedSalesVatRec ?? records.reduce((s, m) => s + (m.discountedSales || m.vatFreeSales || 0), 0);
  const totalSalesOverall = totalTaxableSales + totalDiscountedSales;

  const totalSalesVat = report.totalSalesVatRec || 0;
  const totalThapGhatSalesVat =
    report.totalThapGhatSalesVatRec ?? records.reduce((s, m) => s + (m.thapGhatSalesVat || 0), 0);

  const totalTaxablePurchase = report.totalTaxablePurchaseVatRec || 0;
  const totalDiscountedPurchase =
    report.totalDiscountedPurchaseVatRec ?? records.reduce((s, m) => s + (m.discountedPurchase || m.vatFreePurchase || 0), 0);
  const totalPurchaseOverall = totalTaxablePurchase + totalDiscountedPurchase;

  const totalPurchaseVat = report.totalPurchaseVatRec || 0;
  const totalThapGhatPurchaseVat =
    report.totalThapGhatPurchaseVatRec ?? records.reduce((s, m) => s + (m.thapGhatPurchaseVat || 0), 0);

  // Running balance: previous month's payable + (purchase VAT − sales VAT).
  const runningPayable = calculateVatRunningPayable(records, confirmedOpening);
  const closingPayable = runningPayable.length ? runningPayable[runningPayable.length - 1] : confirmedOpening;
  const totalPaid = records.reduce((s, m) => s + (m.vatPaidToBank || 0), 0);


  // Enter moves down the same column, Shift+Enter up, like a spreadsheet.
  const moveByEnter = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter') return;
    const target = e.target as HTMLElement;
    const row = target.dataset.gridRow;
    const col = target.dataset.gridCol;
    if (row === undefined || !col) return;
    e.preventDefault();
    const next = Number(row) + (e.shiftKey ? -1 : 1);
    const el = e.currentTarget.querySelector<HTMLInputElement>(`[data-grid-row="${next}"][data-grid-col="${col}"]`);
    if (el) {
      el.focus();
      el.select?.();
    }
  };
  return (
    <div className="space-y-6">
      {/* Top Banner and Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                VAT Reconciliation Statement (मासिक मूल्य अभिवृद्धि कर मिलान तालिका)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                आन्तरिक राजस्व विभाग (IRD) भ्याट रिटर्न ढाँचा अनुसार १२ महिनाको बिक्री, खरिद र कर मिलान विवरण — F.Y. {data.client.currentFiscalYear}
              </p>
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs sm:text-sm"
          title="VAT columns are always 13% of the taxable value"
        >
          <Percent className="w-4 h-4 text-emerald-700" />
          <span>भ्याट सधैं करयोग्य मूल्यको १३% (VAT fixed at 13%)</span>
        </div>
      </div>

      {/* Main 10-Column VAT Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-[#18352d] text-white flex flex-wrap items-center justify-between border-b border-[#22463a]">
          <div>
            <div className="text-base font-bold font-sans tracking-wide uppercase">
              {data.client.entityName ? data.client.entityName.toUpperCase() : 'ग्राहक कम्पनी / फर्मको नाम (Audited Entity Name)'}
            </div>
            <div className="text-xs text-slate-400 font-sans">
              {data.client.address || 'नेपाल'} • VAT RECONCILIATION • FY {data.client.currentFiscalYear}
            </div>
          </div>
          <span className="text-xs font-mono bg-[#22463a] text-emerald-400 px-3 py-1 rounded-md border border-[#2f5446]">
            IRD 10-Column Format
          </span>
        </div>

        <div className="max-h-[70vh] overflow-auto" onKeyDown={moveByEnter}>
          <table className="vat-grid w-full text-left border-collapse min-w-[1700px]">
            {/* Header, total row and month column stay in view while scrolling */}
            <thead className="sticky top-0 z-20">
              {/* Row 1: Group Headers */}
              <tr className="bg-[#22463a] text-white text-xs font-bold uppercase tracking-wider">
                <th rowSpan={2} className="sticky left-0 z-30 py-3 px-3 w-40 border-r border-[#2f5446] bg-[#18352d] text-center">
                  Month
                </th>
                <th colSpan={4} className="py-2.5 px-3 text-center border-r border-[#2f5446] bg-emerald-950/80">
                  Sales
                </th>
                <th colSpan={4} className="py-2.5 px-3 text-center border-r border-[#2f5446] bg-indigo-950/80">
                  Purchase
                </th>
                <th rowSpan={2} className="py-3 px-3 text-right w-32 border-r border-[#2f5446] bg-amber-950/70">
                  Payable
                </th>
                <th rowSpan={2} className="py-3 px-3 text-right w-28 bg-[#18352d]">
                  Paid
                </th>
              </tr>

              {/* Row 2: Sub-headers */}
              <tr className="bg-[#2c5245] text-slate-200 text-xs font-bold">
                {/* Sales Columns */}
                <th className="py-2 px-2.5 text-right w-32 border-r border-[#3b6152] bg-emerald-900/30">Taxable Value</th>
                <th className="py-2 px-2 text-right w-28 border-r border-[#3b6152] bg-emerald-900/40 text-emerald-300">VAT (13%)</th>
                <th className="py-2 px-2.5 text-right w-32 border-r border-[#3b6152] bg-emerald-900/30">Discounted Sales</th>
                <th className="py-2 px-2 text-right w-28 border-r border-[#2f5446] bg-emerald-900/30">Thap Ghat Sales VAT</th>

                {/* Purchase Columns */}
                <th className="py-2 px-2.5 text-right w-32 border-r border-[#3b6152] bg-indigo-900/30">Taxable Value</th>
                <th className="py-2 px-2 text-right w-28 border-r border-[#3b6152] bg-indigo-900/40 text-indigo-300">VAT (13%)</th>
                <th className="py-2 px-2.5 text-right w-32 border-r border-[#3b6152] bg-indigo-900/30">Discounted Purchase</th>
                <th className="py-2 px-2 text-right w-28 border-r border-[#2f5446] bg-indigo-900/30">Thap Ghat Purchase VAT</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm font-mono">
              {/* Opening balance: Ashadh closing of the previous fiscal year (confirm or deny) */}
              <tr
                className={
                  openingStatus === 'confirmed'
                    ? 'bg-emerald-50'
                    : openingStatus === 'denied'
                    ? 'bg-slate-100'
                    : 'bg-amber-50'
                }
              >
                <td className="sticky left-0 z-10 bg-inherit py-2 px-3 font-sans font-bold text-slate-900 border-r border-slate-200">
                  <div>Ashadh (असार)</div>
                  <div className="text-[11px] text-slate-500 font-normal">FY {previousFY} closing</div>
                </td>
                <td colSpan={8} className="py-2 px-3 font-sans border-r border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-slate-700 text-xs sm:text-sm">
                      {openingStatus === 'confirmed'
                        ? 'अघिल्लो वर्षको असार मसान्तको बाँकी साउनमा सारिएको छ (Carried into Shrawan).'
                        : openingStatus === 'denied'
                        ? 'अस्वीकार गरियो — साउन शून्यबाट सुरु हुन्छ। रकम सच्याएर फेरि पुष्टि गर्न सक्नुहुन्छ (Not carried forward).'
                        : 'अघिल्लो आर्थिक वर्षको असार मसान्तको बाँकी सही हो? पुष्टि गरेपछि मात्र साउनमा सारिन्छ (Confirm to carry into Shrawan).'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpeningChange({ amount: openingAmount, status: 'confirmed' })}
                        disabled={openingStatus === 'confirmed'}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-200 disabled:text-emerald-800 disabled:cursor-default text-white text-xs font-bold cursor-pointer transition"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{openingStatus === 'confirmed' ? 'पुष्टि भयो (Confirmed)' : 'सही छ (Confirm)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpeningChange({ amount: openingAmount, status: 'denied' })}
                        disabled={openingStatus === 'denied'}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-800 disabled:bg-slate-200 disabled:cursor-default text-slate-700 text-xs font-bold cursor-pointer transition"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{openingStatus === 'denied' ? 'अस्वीकृत (Denied)' : 'मिलेन (Deny)'}</span>
                      </button>
                    </div>
                  </div>
                </td>
                <td className="py-1 px-1.5 text-right border-r border-slate-200 bg-amber-50/40">
                  <NumberInput
                    value={openingAmount}
                    allowNegative
                    // Changing the figure needs a fresh confirmation.
                    onValueChange={(v) => onOpeningChange({ amount: v, status: 'pending' })}
                    placeholder="0.00"
                    title="धनात्मक = क्रेडिट (credit carried forward), ऋणात्मक = तिर्नुपर्ने (payable)"
                    className={`w-full text-right bg-white border border-slate-200 rounded focus:border-amber-500 text-slate-900 font-bold ${inputSize}`}
                  />
                </td>
                <td className="py-1 px-1.5 text-right text-slate-400">-</td>
              </tr>

              {records.map((m, index) => {
                const payable = runningPayable[index];
                const previousPayable = index > 0 ? runningPayable[index - 1] : confirmedOpening;

                return (
                  <tr
                    key={m.monthName}
                    className={index % 2 === 0 ? 'bg-white hover:bg-[#f1f5f2]' : 'bg-[#f8faf9] hover:bg-[#f1f5f2]'}
                  >
                    {/* Month */}
                    <th scope="row" className="sticky left-0 z-10 bg-inherit py-2 px-3 text-left font-sans font-bold text-slate-900 border-r border-slate-200">
                      <div className="flex items-center justify-between">
                        <span>{m.monthName}</span>
                        <span className="text-[11px] text-slate-500 font-normal ml-1">
                          ({m.nepaliMonth || `महिना ${index + 1}`})
                        </span>
                      </div>
                    </th>

                    {/* Sales: Taxable Value */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.taxableSales}
                        onValueChange={(v) => updateRecord(index, 'taxableSales', v)}
                        data-grid-row={index}
                        data-grid-col="taxableSales"
                        aria-label={`Taxable sales, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-emerald-500 text-slate-900 font-semibold ${inputSize}`}
                      />
                    </td>

                    {/* Sales: VAT (fixed 13% of taxable value, not editable) */}
                    <td
                      className="py-1 px-2.5 text-right border-r border-slate-200 bg-emerald-50/50 text-emerald-950 font-bold"
                      title="१३% स्वतः हिसाब हुने (Fixed 13% of taxable value)"
                    >
                      {formatAccountingNPR(getSalesVat(m))}
                    </td>

                    {/* Sales: Discounted Sales */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.discountedSales !== undefined ? (m.discountedSales || '') : (m.vatFreeSales || '')}
                        onValueChange={(v) => updateRecord(index, 'discountedSales', v)}
                        data-grid-row={index}
                        data-grid-col="discountedSales"
                        aria-label={`Discounted sales, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-emerald-500 text-slate-900 ${inputSize}`}
                      />
                    </td>

                    {/* Sales: Thap Ghat Sales VAT */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.thapGhatSalesVat}
                        onValueChange={(v) => updateRecord(index, 'thapGhatSalesVat', v)}
                        data-grid-row={index}
                        data-grid-col="thapGhatSalesVat"
                        aria-label={`Thap ghat sales VAT, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-emerald-500 text-slate-900 ${inputSize}`}
                      />
                    </td>

                    {/* Purchase: Taxable Value */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.taxablePurchase}
                        onValueChange={(v) => updateRecord(index, 'taxablePurchase', v)}
                        data-grid-row={index}
                        data-grid-col="taxablePurchase"
                        aria-label={`Taxable purchase, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-indigo-500 text-slate-900 font-semibold ${inputSize}`}
                      />
                    </td>

                    {/* Purchase: VAT (fixed 13% of taxable value, not editable) */}
                    <td
                      className="py-1 px-2.5 text-right border-r border-slate-200 bg-indigo-50/50 text-indigo-950 font-bold"
                      title="१३% स्वतः हिसाब हुने (Fixed 13% of taxable value)"
                    >
                      {formatAccountingNPR(getPurchaseVat(m))}
                    </td>

                    {/* Purchase: Discounted Purchase */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.discountedPurchase !== undefined ? (m.discountedPurchase || '') : (m.vatFreePurchase || '')}
                        onValueChange={(v) => updateRecord(index, 'discountedPurchase', v)}
                        data-grid-row={index}
                        data-grid-col="discountedPurchase"
                        aria-label={`Discounted purchase, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-indigo-500 text-slate-900 ${inputSize}`}
                      />
                    </td>

                    {/* Purchase: Thap Ghat Purchase VAT */}
                    <td className="py-1 px-1.5 text-right border-r border-slate-200">
                      <NumberInput
                        value={m.thapGhatPurchaseVat}
                        onValueChange={(v) => updateRecord(index, 'thapGhatPurchaseVat', v)}
                        data-grid-row={index}
                        data-grid-col="thapGhatPurchaseVat"
                        aria-label={`Thap ghat purchase VAT, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-indigo-500 text-slate-900 ${inputSize}`}
                      />
                    </td>

                    {/* Payable (calculated): previous month's payable + (purchase VAT − sales VAT) */}
                    <td
                      className={`py-1 px-2.5 text-right border-r border-slate-200 bg-amber-50/40 font-bold ${
                        payable < 0 ? 'text-amber-800' : 'text-slate-900'
                      }`}
                      title={`${formatAccountingNPR(previousPayable)} (previous month) + ${formatNPR(
                        getPurchaseVat(m) + (m.thapGhatPurchaseVat || 0)
                      )} (purchase VAT) − ${formatNPR(getSalesVat(m) + (m.thapGhatSalesVat || 0))} (sales VAT)`}
                    >
                      {formatAccountingNPR(payable)}
                    </td>

                    {/* Paid */}
                    <td className="py-1 px-1.5 text-right">
                      <NumberInput
                        value={m.vatPaidToBank}
                        onValueChange={(v) => updateRecord(index, 'vatPaidToBank', v)}
                        data-grid-row={index}
                        data-grid-col="vatPaidToBank"
                        aria-label={`VAT paid, ${m.monthName}`}
                        placeholder="0.00"
                        className={`w-full text-right bg-white border border-slate-200 rounded focus:border-emerald-500 text-slate-900 ${inputSize}`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Total Row matching the image */}
            <tfoot className="sticky bottom-0 z-20">
              <tr className="bg-[#18352d] text-white font-bold border-t-2 border-[#22463a] text-xs sm:text-sm font-mono">
                <td className="sticky left-0 z-30 py-3 px-3 font-sans font-bold text-center border-r border-[#2f5446] bg-[#10291f]">
                  Total (कुल)
                </td>

                {/* Sales Totals */}
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-emerald-300">
                  {formatNPR(totalTaxableSales)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-emerald-400">
                  {formatNPR(totalSalesVat)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-emerald-200">
                  {formatNPR(totalDiscountedSales)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-slate-300">
                  {formatAccountingNPR(totalThapGhatSalesVat)}
                </td>

                {/* Purchase Totals */}
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-indigo-300">
                  {formatNPR(totalTaxablePurchase)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-indigo-400">
                  {formatNPR(totalPurchaseVat)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-indigo-200">
                  {formatNPR(totalDiscountedPurchase)}
                </td>
                <td className="py-3 px-2 text-right border-r border-[#2f5446] text-slate-300">
                  {formatAccountingNPR(totalThapGhatPurchaseVat)}
                </td>

                {/* Payable & Paid Totals */}
                <td
                  className="py-3 px-2 text-right border-r border-[#2f5446] text-amber-300 font-bold"
                  title="Closing balance at the end of Ashadh (असार मसान्तको बाँकी)"
                >
                  {formatAccountingNPR(closingPayable)}
                </td>
                <td className="py-3 px-2 text-right text-slate-300">
                  {formatAccountingNPR(totalPaid)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Year-end VAT position: payable after payments + outstanding payable → balance sheet */}
      <section
        aria-labelledby="vat-year-end-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="vat-year-end-heading" className="text-base sm:text-lg font-bold text-slate-900">
              Year-end VAT Position (वर्षान्तको भ्याट स्थिति)
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Payable after payments + outstanding payable. A positive total is VAT payable, a negative total is VAT
              receivable on the balance sheet.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-600">
              VAT payable after payments (भुक्तानीपछि तिर्नुपर्ने)
            </div>
            <div
              className="mt-2 font-mono text-lg font-bold text-slate-900"
              title="Sales VAT − purchase VAT − confirmed Ashadh balance − VAT paid (+ thap/ghat)"
            >
              रु. {report.vatPayableAfterPaymentsVatRec < 0 ? `(${formatNPR(-report.vatPayableAfterPaymentsVatRec)})` : formatNPR(report.vatPayableAfterPaymentsVatRec)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Brackets = credit (receivable)</div>
          </div>

          <div className="hidden lg:flex items-center text-2xl font-bold text-slate-400" aria-hidden="true">+</div>

          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4">
            <label htmlFor="vat-outstanding-payable" className="block text-xs font-semibold text-amber-900">
              Outstanding Payable (बाँकी तिर्नुपर्ने)
            </label>
            <NumberInput
              id="vat-outstanding-payable"
              value={data.vatOutstandingPayable}
              onValueChange={onOutstandingChange}
              allowNegative
              placeholder="0.00"
              aria-describedby="vat-outstanding-hint"
              className="mt-2 w-full text-right bg-white border border-amber-300 rounded-lg font-mono font-bold text-slate-900 text-base py-2"
            />
            <div id="vat-outstanding-hint" className="mt-1 text-[11px] text-amber-900/80">
              Negative (−) reduces the payable
            </div>
          </div>

          <div className="hidden lg:flex items-center text-2xl font-bold text-slate-400" aria-hidden="true">=</div>

          {(() => {
            const net = report.netVatPayableOrReceivableVatRec;
            const isPayable = net > 0.004;
            const isReceivable = net < -0.004;
            return (
              <div
                className={`rounded-xl border-2 p-4 ${
                  isPayable ? 'border-rose-300 bg-rose-50' : isReceivable ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-700">
                  {isPayable
                    ? 'VAT Payable (भ्याट तिर्नुपर्ने)'
                    : isReceivable
                    ? 'VAT Receivable (भ्याट लिनुपर्ने)'
                    : 'Settled (बाँकी छैन)'}
                </div>
                <div className={`mt-2 font-mono text-xl font-black ${isPayable ? 'text-rose-900' : isReceivable ? 'text-emerald-900' : 'text-slate-700'}`}>
                  रु. {formatNPR(Math.abs(net))}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-600">
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  {isPayable
                    ? 'Balance sheet: current liabilities'
                    : isReceivable
                    ? 'Balance sheet: current assets'
                    : 'Nothing goes to the balance sheet'}
                </div>
              </div>
            );
          })()}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          {data.currentAssets.useVatRegisterReceivable ? (
            <span className="flex items-center gap-1.5 text-emerald-800">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              The balance sheet uses this figure ("Sync from VAT Table" is on).
            </span>
          ) : (
            <>
              <span className="text-amber-900">
                The balance sheet uses its own typed VAT receivable / payable ("Sync from VAT Table" is off).
              </span>
              <button
                type="button"
                onClick={onSyncBalanceSheet}
                className="rounded-lg bg-[#287b60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#21694f]"
              >
                Use on balance sheet
              </button>
            </>
          )}
        </div>
      </section>

      {/* Two Summary Cards Matching the Image */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Box 1: Sales During the Year */}
        <div className="bg-white rounded-2xl border-2 border-emerald-600/30 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-3 pb-3 mb-4 border-b border-slate-200">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Sales During the Year (वर्षभरिको बिक्री)
              </h3>
              <p className="text-xs text-slate-500">आन्तरिक राजस्व विभाग भ्याट विवरण अनुसार</p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-sm sm:text-base">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
              <span className="font-sans text-slate-700 font-medium">Taxable Sales (करयोग्य बिक्री):</span>
              <span className="font-bold text-slate-900">रु. {formatNPR(totalTaxableSales)}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
              <span className="font-sans text-slate-700 font-medium">VAT Free / Discounted Sales (छुट बिक्री):</span>
              <span className="font-bold text-slate-900">रु. {formatNPR(totalDiscountedSales)}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950">
              <span className="font-sans font-bold">Total Sales (कुल बिक्री):</span>
              <span className="font-black text-lg sm:text-xl text-emerald-900">
                रु. {formatNPR(totalSalesOverall)}
              </span>
            </div>
          </div>
        </div>

        {/* Box 2: Purchases During the Year */}
        <div className="bg-white rounded-2xl border-2 border-indigo-600/30 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-3 pb-3 mb-4 border-b border-slate-200">
            <div className="p-2 rounded-xl bg-indigo-100 text-indigo-800">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Purchases During the Year (वर्षभरिको खरिद)
              </h3>
              <p className="text-xs text-slate-500">आन्तरिक राजस्व विभाग भ्याट विवरण अनुसार</p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-sm sm:text-base">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
              <span className="font-sans text-slate-700 font-medium">Taxable Purchase (करयोग्य खरिद):</span>
              <span className="font-bold text-slate-900">रु. {formatNPR(totalTaxablePurchase)}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
              <span className="font-sans text-slate-700 font-medium">VAT Free / Discounted Purchase (छुट खरिद):</span>
              <span className="font-bold text-slate-900">रु. {formatNPR(totalDiscountedPurchase)}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 border border-indigo-300 text-indigo-950">
              <span className="font-sans font-bold">Total Purchase (कुल खरिद):</span>
              <span className="font-black text-lg sm:text-xl text-indigo-900">
                रु. {formatNPR(totalPurchaseOverall)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
