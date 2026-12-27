import React from 'react';
import { formatNPR, taxSlabBands } from '../../utils/auditCalculations';
import { D3PageProps } from './D3Pages';

/**
 * Schedule-8, computation of tax, in the NFRS sample layout: income and expenses with their
 * sections, P&L amount against the amount for income tax, the slab, then Note 1 (interest under
 * Section 14), Note 2 (general deductions) and the salary note. Figures come from the report.
 */

const n = (v: number | undefined) => v || 0;
const amount = (v: number | null | undefined) => (v === null || v === undefined ? '' : v === 0 ? '-' : formatNPR(v));
const lakhs = (v: number) => String(v);

type Line = { label: string; tag?: string; pl?: number | null; tax?: number | null; remark?: string; bold?: boolean; gapBefore?: boolean };

export const NfrsTaxComputationPage: React.FC<D3PageProps> = (p) => {
  const { data, report, figures: f } = p;
  const interest = n(data.finance.interestOnLoan);
  const disallowed = Math.min(n(data.finance.disallowedInterestSec14), interest);
  const salary = f.employeeBenefitExpenses.current;
  const general = f.otherExpenditure.current;
  const plExpenses = interest + report.cogsCurrent + salary + report.totalDepreciationCurrent + general;
  const taxExpenses = plExpenses - disallowed;
  const slab = data.taxSettings.taxRateType === 'proprietorship_slab';

  const lines: Line[] = [
    { label: 'Sales U/S 7.2 Kha', pl: report.salesCurrent, tax: report.salesCurrent },
    { label: 'Bank Interest', pl: n(data.otherIncome.bankInterest), tax: n(data.otherIncome.bankInterest) },
    { label: 'Other Income', pl: n(data.otherIncome.miscellaneousIncome), tax: n(data.otherIncome.miscellaneousIncome) },
    { label: 'Gross Income', pl: report.totalIncomeCurrent, tax: report.totalIncomeCurrent, bold: true },
    { label: 'Interest on Loan U/S 14', pl: interest, tax: interest - disallowed, remark: 'Note 1', gapBefore: true },
    { label: 'Cost of Goods Sold U/S 15', pl: report.cogsCurrent, tax: report.cogsCurrent },
    { label: 'Salary U/S 16 (2)', pl: salary, tax: salary },
    { label: 'Depreciation U/S 19', pl: report.totalDepreciationCurrent, tax: report.totalDepreciationCurrent },
    { label: 'General Deduction U/S 13', pl: general, tax: general, remark: 'Note 2' },
    { label: 'Total Expenses', pl: plExpenses, tax: taxExpenses, bold: true },
    { label: 'Income from Business', pl: report.profitBeforeTaxCurrent, tax: report.profitBeforeTaxCurrent + disallowed, gapBefore: true },
    { label: 'Less: Loss up to Last Year U/S 20.1 Kha', pl: report.lossAdjustmentCurrent, tax: report.lossAdjustmentCurrent },
    { label: 'Assessable Income', tag: '(A)', pl: report.profitForTheYearCurrent, tax: report.adjustedTaxableIncomeCurrent, bold: true, gapBefore: true },
    { label: 'Donation U/S 12', tag: '(B)', pl: 0, tax: report.donationAllowedCurrent },
    { label: 'Taxable Income (Loss)', tag: '(A-B)', pl: report.profitForTheYearCurrent, tax: report.taxableIncomeCurrent, bold: true },
  ];

  const bandLines: Line[] = slab
    ? taxSlabBands(report.taxableIncomeCurrent, data.taxSettings.maritalStatus).map((b, i) => ({
        label: b.to === null ? `Above ${lakhs(b.from)}` : i === 0 ? `Up To ${lakhs(b.to)}` : `${lakhs(b.from)} to ${lakhs(b.to)}`,
        tag: i === 0 ? '' : String(b.rate),
        pl: null,
        tax: b.tax,
      }))
    : data.taxSettings.taxRateType === 'manual'
      ? [{ label: 'Tax Provision (entered)', pl: null, tax: report.calculatedTaxLiabilityCurrent }]
      : [
          {
            label: `Tax @ ${data.taxSettings.taxRateType === 'corporate_20' ? '20' : '25'}%`,
            pl: null,
            tax: report.calculatedTaxLiabilityCurrent,
          },
        ];
  const closing: Line[] = [
    { label: 'Total Tax Liability', pl: null, tax: report.calculatedTaxLiabilityCurrent, bold: true },
    { label: 'Less: Advance Tax', pl: null, tax: report.advanceTaxPaidCurrent },
    { label: 'Net Tax Liability', pl: null, tax: report.netTaxPayableOrRefundableCurrent, bold: true },
  ];

  const cell = 'py-1 px-2 border-r border-slate-700';
  const renderLine = (l: Line, i: number) => (
    <tr key={`${l.label}-${i}`} className={`${l.bold ? 'font-bold' : ''} ${l.gapBefore ? 'border-t-[10px] border-t-white' : ''}`}>
      <td className={`${cell} uppercase`}>
        <span className="flex justify-between gap-2">
          <span>{l.label}</span>
          <span>{l.tag}</span>
        </span>
      </td>
      <td className={`${cell} text-right font-mono`}>{amount(l.pl)}</td>
      <td className={`${cell} text-right font-mono`}>{amount(l.tax)}</td>
      <td className="py-1 px-2">{l.remark}</td>
    </tr>
  );

  return (
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans text-[11px]">
      <div>
        <div className="text-center mb-2 uppercase">
          <p className="font-bold">{data.client.entityName}</p>
          <p>{data.client.address}</p>
          <p className="font-bold underline underline-offset-2">Computation of Tax for F.Y {p.currentFY}</p>
        </div>
        <p className="mb-1">Schedule-8</p>
        <table className="w-full border-collapse border border-slate-700">
          <thead>
            <tr className="border-b border-slate-700 font-bold uppercase">
              <th scope="col" className={`${cell} text-left`}>Particulars</th>
              <th scope="col" className={`${cell} text-right w-36`}>P &amp; L A/C Amount</th>
              <th scope="col" className={`${cell} text-right w-36`}>For Income Tax Amount</th>
              <th scope="col" className="py-1 px-2 text-left w-20">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {lines.map(renderLine)}
            {bandLines.map(renderLine)}
            {closing.map((l, i) => renderLine({ ...l, gapBefore: i === 0 }, i))}
          </tbody>
        </table>

        <p className="mt-5 font-bold">Note - 1</p>
        <p className="uppercase">Interest on Loan U/S 14</p>
        <table className="w-full border-collapse border border-slate-700 mt-1">
          <thead>
            <tr className="border-b border-slate-700 font-bold uppercase">
              <th scope="col" className={`${cell} text-left`}>Particulars</th>
              <th scope="col" className={`${cell} text-right w-32`}>Disallowed</th>
              <th scope="col" className={`${cell} text-right w-32`}>P &amp; L A/C</th>
              <th scope="col" className="py-1 px-2 text-right w-32">For Income Tax</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={cell}>Interest</td>
              <td className={`${cell} text-right font-mono`}>{amount(disallowed)}</td>
              <td className={`${cell} text-right font-mono`}>{amount(interest)}</td>
              <td className="py-1 px-2 text-right font-mono">{amount(interest - disallowed)}</td>
            </tr>
          </tbody>
        </table>

        <p className="mt-5 font-bold">Note - 2</p>
        <table className="w-full border-collapse border border-slate-700 mt-1">
          <thead>
            <tr className="border-b border-slate-700 font-bold uppercase">
              <th scope="col" className={`${cell} text-left`}>Particulars</th>
              <th scope="col" className={`${cell} text-right w-36`}>P &amp; L A/C Amount</th>
              <th scope="col" className="py-1 px-2 text-right w-36">For Income Tax Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={3} className="py-1 px-2 font-semibold">Administrative Expenses</td>
            </tr>
            {f.otherExpenseItems.map((e) => (
              <tr key={e.id}>
                <td className={cell}>{e.particular}</td>
                <td className={`${cell} text-right font-mono`}>{amount(n(e.currentYear))}</td>
                <td className="py-1 px-2 text-right font-mono">{amount(n(e.currentYear))}</td>
              </tr>
            ))}
            <tr>
              <td className={cell}>Bank Charge</td>
              <td className={`${cell} text-right font-mono`}>{amount(f.bankCharges.current)}</td>
              <td className="py-1 px-2 text-right font-mono">{amount(f.bankCharges.current)}</td>
            </tr>
            <tr className="font-bold border-t border-slate-700">
              <td className={cell}>Total</td>
              <td className={`${cell} text-right font-mono`}>{amount(general)}</td>
              <td className="py-1 px-2 text-right font-mono">{amount(general)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-5 flex justify-between items-end">
          <p className="font-bold">Salary</p>
          <p className="italic">Note 3.18</p>
        </div>
        <table className="w-full border-collapse border border-slate-700 mt-1">
          <tbody>
            {f.employeeExpenseItems.map((e) => (
              <tr key={e.id}>
                <td className={cell}>{e.particular}</td>
                <td className={`${cell} text-right font-mono w-36`}>{amount(n(e.currentYear))}</td>
                <td className="py-1 px-2 text-right font-mono w-36">{amount(n(e.currentYear))}</td>
              </tr>
            ))}
            <tr className="font-bold border-t border-slate-700">
              <td className={cell}>Total</td>
              <td className={`${cell} text-right font-mono`}>{amount(salary)}</td>
              <td className="py-1 px-2 text-right font-mono">{amount(salary)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-8 flex justify-between items-end text-xs">
        <div className="text-center">
          <div className="w-40 border-b border-slate-800 mb-1 pb-6" />
          <p>Proprietor</p>
        </div>
        <div className="text-center">
          <div className="w-40 border-b border-slate-800 mb-1 pb-6" />
          <p>Reg. Auditor</p>
        </div>
      </div>
    </section>
  );
};
