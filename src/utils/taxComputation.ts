import { AuditData, CalculatedReport } from '../types/audit';

/**
 * The income tax computation as rows, used by the Tax Calc screen, the printed page and the Excel
 * export so all three show the same lines and add up to the same taxable income.
 */
export interface TaxComputationRow {
  label: string;
  /** As per the P&L account. */
  accounts: number;
  /** For income tax purposes. */
  tax: number;
  section: string;
  /** 'less' rows are deductions (printed in brackets); totals are bold. */
  kind: 'add' | 'less' | 'subtotal' | 'total';
}

export function taxComputationRows(data: AuditData, report: CalculatedReport): TaxComputationRow[] {
  const otherIncome = (data.otherIncome.bankInterest || 0) + (data.otherIncome.miscellaneousIncome || 0);
  const interest = data.finance.interestOnLoan || 0;
  const disallowed = data.finance.disallowedInterestSec14 || 0;
  const bankCharges = data.finance.bankCharges || 0;
  const rows: TaxComputationRow[] = [
    { label: 'Sales / Turnover (बिक्री आम्दानी)', accounts: report.salesCurrent, tax: report.salesCurrent, section: 'Sec 7', kind: 'add' },
  ];
  if (otherIncome) {
    rows.push({ label: 'Other Income: Interest & Miscellaneous (अन्य आम्दानी)', accounts: otherIncome, tax: otherIncome, section: 'Sec 7', kind: 'add' });
  }
  rows.push(
    { label: 'Gross Income (कुल आम्दानी)', accounts: report.totalIncomeCurrent, tax: report.totalIncomeCurrent, section: '', kind: 'subtotal' },
    { label: 'Less: Cost of Goods Sold (बिक्री भएको मालको लागत)', accounts: report.cogsCurrent, tax: report.cogsCurrent, section: 'Sec 15', kind: 'less' },
    { label: 'Less: Depreciation (ह्रासकट्टी)', accounts: report.totalDepreciationCurrent, tax: report.totalDepreciationCurrent, section: 'Sec 19 & Sched 2', kind: 'less' },
    { label: 'Less: Administrative Expenses (प्रशासनिक खर्च)', accounts: report.totalAdminExpensesCurrent, tax: report.totalAdminExpensesCurrent, section: 'Sec 13', kind: 'less' },
    {
      label: 'Less: Interest on Loan (ऋणको ब्याज)',
      accounts: interest,
      tax: Math.max(0, interest - disallowed),
      section: disallowed > 0 ? `Sec 14: रु. ${disallowed.toLocaleString('en-IN', { minimumFractionDigits: 2 })} disallowed` : 'Sec 14',
      kind: 'less',
    }
  );
  if (bankCharges) {
    rows.push({ label: 'Less: Bank Charges (बैंक शुल्क)', accounts: bankCharges, tax: bankCharges, section: 'Sec 13', kind: 'less' });
  }
  rows.push({
    label: 'Profit Before Tax (करअघिको नाफा)',
    accounts: report.profitBeforeTaxCurrent,
    tax: report.profitBeforeTaxCurrent + Math.min(disallowed, interest),
    section: '',
    kind: 'subtotal',
  });
  if (report.lossAdjustmentCurrent) {
    rows.push({
      label: 'Less: Loss Adjustment of Previous Year (गत वर्षको नोक्सान)',
      accounts: report.lossAdjustmentCurrent,
      tax: report.lossAdjustmentCurrent,
      section: 'Sec 20',
      kind: 'less',
    });
  }
  if (report.donationAllowedCurrent) {
    rows.push({
      label: 'Less: Donation (चन्दा)',
      accounts: 0,
      tax: report.donationAllowedCurrent,
      section: 'Sec 12 (lower of रु. 1,00,000 and 5%)',
      kind: 'less',
    });
  }
  rows.push({
    label: 'Taxable Income from Business (करयोग्य व्यवसाय आय)',
    accounts: report.profitForTheYearCurrent,
    tax: report.taxableIncomeCurrent,
    section: 'Assessable income',
    kind: 'total',
  });
  return rows;
}

/** How this year's tax is worked out, for headings. */
export function taxSchemeLabel(data: AuditData): string {
  const { taxRateType, maritalStatus } = data.taxSettings;
  if (taxRateType === 'proprietorship_slab') {
    return `Proprietorship Slab (${maritalStatus === 'couple' ? 'Couple / दम्पती' : 'Individual / व्यक्तिगत'})`;
  }
  if (taxRateType === 'corporate_25') return 'Flat Rate 25%';
  if (taxRateType === 'corporate_20') return 'Flat Rate 20%';
  return 'Tax Provision Entered Manually';
}

/** The assessment year of an income year: "2081/82" → "2082/83". */
export function assessmentYear(fiscalYear: string | undefined): string {
  const match = /^(\d{4})\s*[/-]\s*(\d{2,4})$/.exec((fiscalYear || '').trim());
  if (!match) return '';
  const start = parseInt(match[1], 10) + 1;
  const end = (start + 1) % 100;
  return `${start}/${String(end).padStart(2, '0')}`;
}
