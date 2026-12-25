import { AdminExpenseItem, AuditData, CalculatedReport, FixedAssetItem } from '../types/audit';
import { calculateFixedAssetAmounts, getFixedAssetAdditions, getPreviousYearFixedAssetAmounts } from './auditCalculations';

/**
 * D3 format (NAS for Micro Entities): the statements, notes and cash flow, built once as rows so
 * the printed report and the Excel export show the same lines. All amounts come from the audit
 * data and the calculated report; nothing here changes a total, only how lines are grouped.
 */

export type D3RowStyle = 'heading' | 'subheading' | 'line' | 'subtotal' | 'total' | 'grand';

export interface D3Row {
  label: string;
  note?: string;
  current?: number;
  previous?: number;
  style: D3RowStyle;
}

export interface D3Note {
  id: string; // e.g. "3.5"
  title: string;
  rows: D3Row[];
}

export interface D3CashFlowYear {
  profitBeforeTax: number;
  depreciation: number;
  amortisation: number;
  inventoryProvisions: number;
  interestIncome: number;
  interestExpense: number;
  securitiesLosses: number;
  saleOfPpeLosses: number;
  receivablesChange: number;
  inventoriesChange: number;
  payablesChange: number;
  provisionsChange: number;
  otherLiabilitiesChange: number;
  cashGenerated: number;
  incomeTaxPaid: number; // negative
  interestPaid: number; // negative
  operating: number;
  saleProceeds: number;
  interestDividendReceived: number;
  acquisitionOfPpe: number; // negative
  investing: number;
  equityIssued: number;
  nonCurrentBorrowings: number;
  shortTermBorrowings: number;
  governmentLoans: number;
  dividendsPaid: number; // negative (proprietor's drawings)
  financing: number;
  netIncrease: number;
  openingCash: number;
  exchangeDifference: number;
  closingCash: number;
  balanceSheetCash: number;
  difference: number;
  isReconciled: boolean;
}

const n = (v: number | undefined) => v || 0;
const isIntangible = (a: FixedAssetItem) => a.block.startsWith('Block E');

/**
 * Whether an expense row goes to 3.20 Employee Benefit Expenses. The choice made on the D3 Notes step wins;
 * until then, rows named like salary, wages, allowances, bonus or staff welfare go there.
 */
export const isEmployeeExpense = (e: AdminExpenseItem) =>
  e.category ? e.category === 'employee' : /salary|salaries|wage|allowance|bonus|gratuity|provident|staff|employee|तलब|भत्ता|ज्याला/i.test(e.particular || '');
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Figures the D3 statements group differently from D2. */
export function getD3Figures(data: AuditData, report: CalculatedReport) {
  const d3 = data.d3 ?? {};
  const ca = data.currentAssets;
  const cl = data.currentLiabilities;
  const ncl = data.nonCurrentLiabilities;
  const tangible = data.fixedAssets.filter((a) => !isIntangible(a));
  const intangible = data.fixedAssets.filter(isIntangible);
  const sumCurrent = (assets: FixedAssetItem[], key: 'netBookValue' | 'depreciation') =>
    assets.reduce((s, a) => s + calculateFixedAssetAmounts(a)[key], 0);
  const sumPrevious = (assets: FixedAssetItem[], key: 'netBookValue' | 'depreciation') =>
    assets.reduce((s, a) => s + getPreviousYearFixedAssetAmounts(a)[key], 0);

  const employeeExpenses = data.adminExpenses.filter(isEmployeeExpense);
  const otherExpenses = data.adminExpenses.filter((e) => !isEmployeeExpense(e));

  const otherPayableLines: [string, number, number][] = [
    ['Salary TDS Payable', n(cl.salaryTdsPayable), n(cl.previousYearSalaryTdsPayable)],
    ['House Rent TDS Payable', n(cl.tdsOnHouseRentPayable), n(cl.previousYearTdsOnHouseRentPayable)],
    ['Transportation TDS Payable', n(cl.tdsOnTransportationPayable), n(cl.previousYearTdsOnTransportationPayable)],
    ['Audit Fee Payable', n(cl.auditFeePayable), n(cl.previousYearAuditFeePayable)],
    ['Audit Fee TDS Payable', n(cl.tdsOnAuditFeePayable), n(cl.previousYearTdsOnAuditFeePayable)],
    ['Interest Payable', n(cl.interestPayable), n(cl.previousYearInterestPayable)],
    ['VAT Payable', report.vatPayableCurrent, report.vatPayablePrevious],
    ['Director / Proprietor A/C & Other Payables', n(cl.otherPayables), n(cl.previousYearOtherPayables)],
  ];
  const otherPayablesCurrent = otherPayableLines.reduce((s, l) => s + l[1], 0);
  const otherPayablesPrevious = otherPayableLines.reduce((s, l) => s + l[2], 0);

  return {
    ppe: { current: sumCurrent(tangible, 'netBookValue'), previous: sumPrevious(tangible, 'netBookValue') },
    intangible: { current: sumCurrent(intangible, 'netBookValue'), previous: sumPrevious(intangible, 'netBookValue') },
    depreciation: { current: sumCurrent(tangible, 'depreciation'), previous: sumPrevious(tangible, 'depreciation') },
    amortisation: { current: sumCurrent(intangible, 'depreciation'), previous: sumPrevious(intangible, 'depreciation') },
    tangibleAssets: tangible,
    intangibleAssets: intangible,
    investmentProperty: { current: n(d3.investmentProperty), previous: n(d3.previousYearInvestmentProperty) },
    nonCurrentReceivables: { current: n(d3.nonCurrentReceivables), previous: n(d3.previousYearNonCurrentReceivables) },
    investments: { current: n(d3.currentInvestments), previous: n(d3.previousYearCurrentInvestments) },
    inventories: { current: n(data.trading.closingStock), previous: n(data.trading.previousYearClosingStock) },
    receivables: {
      current: report.totalReceivablesCurrent + n(ca.loansAndAdvances),
      previous: report.totalReceivablesPrevious + n(ca.previousYearLoansAndAdvances),
    },
    cash: { current: n(ca.cashAndBank), previous: n(ca.previousYearCashAndBank) },
    shareCapital: { current: report.totalProprietorFundCurrent, previous: report.totalProprietorFundPrevious },
    reserves: { current: report.closingReservesAndSurplusCurrent, previous: report.closingReservesAndSurplusPrevious },
    nonCurrentLoans: {
      current: n(ncl.longTermBankLoans) + n(ncl.otherLongTermBorrowings),
      previous: n(ncl.previousYearLongTermBankLoans) + n(ncl.previousYearOtherLongTermBorrowings),
    },
    employeeBenefitLiabilities: { current: n(d3.employeeBenefitLiabilities), previous: n(d3.previousYearEmployeeBenefitLiabilities) },
    nonCurrentProvisions: { current: n(d3.nonCurrentProvisions), previous: n(d3.previousYearNonCurrentProvisions) },
    tradePayables: { current: n(cl.sundryCreditors), previous: n(cl.previousYearSundryCreditors) },
    otherPayableLines,
    tradeAndOtherPayables: {
      current: n(cl.sundryCreditors) + otherPayablesCurrent,
      previous: n(cl.previousYearSundryCreditors) + otherPayablesPrevious,
    },
    otherPayables: { current: otherPayablesCurrent, previous: otherPayablesPrevious },
    shortTermLoans: { current: n(cl.bankOverdraft), previous: n(cl.previousYearBankOverdraft) },
    incomeTax: { current: report.calculatedTaxLiabilityCurrent, previous: report.calculatedTaxLiabilityPrevious },
    employeeBenefitsPayable: { current: n(d3.employeeBenefitsPayable), previous: n(d3.previousYearEmployeeBenefitsPayable) },
    currentProvisions: { current: n(d3.currentProvisions), previous: n(d3.previousYearCurrentProvisions) },
    revenue: { current: report.salesCurrent, previous: report.salesPrevious },
    interestIncome: { current: n(data.otherIncome.bankInterest), previous: n(data.otherIncome.previousYearBankInterest) },
    otherIncome: {
      current: n(data.otherIncome.miscellaneousIncome),
      previous: n(data.otherIncome.previousYearMiscellaneousIncome),
    },
    materialConsumed: { current: report.cogsCurrent, previous: report.cogsPrevious },
    employeeExpenseItems: employeeExpenses,
    otherExpenseItems: otherExpenses,
    employeeBenefitExpenses: {
      current: employeeExpenses.reduce((s, e) => s + n(e.currentYear), 0),
      previous: employeeExpenses.reduce((s, e) => s + n(e.previousYear), 0),
    },
    interestExpenses: { current: n(data.finance.interestOnLoan), previous: n(data.finance.previousYearInterestOnLoan) },
    bankCharges: { current: n(data.finance.bankCharges), previous: n(data.finance.previousYearBankCharges) },
    otherExpenditure: {
      current: otherExpenses.reduce((s, e) => s + n(e.currentYear), 0) + n(data.finance.bankCharges),
      previous: otherExpenses.reduce((s, e) => s + n(e.previousYear), 0) + n(data.finance.previousYearBankCharges),
    },
  };
}

export type D3Figures = ReturnType<typeof getD3Figures>;

type Pair = { current: number; previous: number };
const line = (label: string, note: string | undefined, p: Pair, style: D3RowStyle = 'line'): D3Row => ({
  label,
  note,
  current: p.current,
  previous: p.previous,
  style,
});
const sum = (...pairs: Pair[]): Pair => ({
  current: pairs.reduce((s, p) => s + p.current, 0),
  previous: pairs.reduce((s, p) => s + p.previous, 0),
});
const heading = (label: string, style: D3RowStyle = 'heading'): D3Row => ({ label, style });

/** Statement of Financial Position, D3 layout. */
export function d3FinancialPositionRows(f: D3Figures): D3Row[] {
  const nonCurrentAssets = sum(f.ppe, f.intangible, f.investmentProperty, f.nonCurrentReceivables);
  const currentAssets = sum(f.investments, f.inventories, f.receivables, f.cash);
  const equity = sum(f.shareCapital, f.reserves);
  const nonCurrentLiabilities = sum(f.nonCurrentLoans, f.employeeBenefitLiabilities, f.nonCurrentProvisions);
  const currentLiabilities = sum(f.tradeAndOtherPayables, f.shortTermLoans, f.incomeTax, f.employeeBenefitsPayable, f.currentProvisions);
  const liabilities = sum(nonCurrentLiabilities, currentLiabilities);
  return [
    heading('Assets'),
    heading('Non Current Assets', 'subheading'),
    line('Property, Plant & Equipment', '3.1.1', f.ppe),
    line('Intangible Assets', '3.1.2', f.intangible),
    line('Investment Property', '3.2', f.investmentProperty),
    line('Other Receivables', '', f.nonCurrentReceivables),
    line('Total Non Current Assets', undefined, nonCurrentAssets, 'subtotal'),
    heading('Current Assets', 'subheading'),
    line('Investments', '3.3', f.investments),
    line('Inventories', '3.4', f.inventories),
    line('Trade & Other Receivables', '3.5', f.receivables),
    line('Cash & Cash Equivalents', '3.6', f.cash),
    line('Total Current Assets', undefined, currentAssets, 'subtotal'),
    line('Total Assets', undefined, sum(nonCurrentAssets, currentAssets), 'total'),
    heading('Equity & Liabilities'),
    heading('Equity', 'subheading'),
    line('Share Capital', '3.7', f.shareCapital),
    line('Reserves', '3.8', f.reserves),
    line('Total Equity', undefined, equity, 'subtotal'),
    heading('Non Current Liabilities', 'subheading'),
    line('Loans & Borrowings', '3.9', f.nonCurrentLoans),
    line('Employee Benefit Liabilities', '3.10', f.employeeBenefitLiabilities),
    line('Provisions', '3.11', f.nonCurrentProvisions),
    line('Total Non Current Liabilities', undefined, nonCurrentLiabilities, 'subtotal'),
    heading('Current Liabilities', 'subheading'),
    line('Trade & Other Payables', '3.12', f.tradeAndOtherPayables),
    line('Loans & Borrowings', '3.13', f.shortTermLoans),
    line('Income Tax Liabilities', '3.14', f.incomeTax),
    line('Employee Benefits', '3.15', f.employeeBenefitsPayable),
    line('Provisions', '3.16', f.currentProvisions),
    line('Total Current Liabilities', undefined, currentLiabilities, 'subtotal'),
    line('Total Liabilities', undefined, liabilities, 'subtotal'),
    line('Total Equity & Liabilities', undefined, sum(equity, liabilities), 'grand'),
  ].filter((r) => r.note !== '' || r.current || r.previous); // 'Other Receivables' only when used
}

/** Statement of Income & Expenditure, D3 layout. */
export function d3IncomeRows(f: D3Figures, report: CalculatedReport): D3Row[] {
  const income = sum(f.revenue, f.interestIncome, f.otherIncome);
  const depreciation = sum(f.depreciation, f.amortisation);
  const expenses = sum(f.materialConsumed, f.employeeBenefitExpenses, f.interestExpenses, depreciation, f.otherExpenditure);
  const rows: D3Row[] = [
    heading('Income'),
    line('Revenue From Operation', '3.17', f.revenue),
    line('Interest Income', '3.18', f.interestIncome),
    line('Other Income', '3.19', f.otherIncome),
    line('Total Income', undefined, income, 'subtotal'),
    heading('Expenses'),
    line('Material Consumed Expenses', '3.4', f.materialConsumed),
    line('Employee Benefit Expenses', '3.20', f.employeeBenefitExpenses),
    line('Interest Expenses', '3.21', f.interestExpenses),
    line('Depreciation & Amortisation Expenses', '3.1', depreciation),
    line('Other Expenditure', '3.22', f.otherExpenditure),
    line('Total Expenses', undefined, expenses, 'subtotal'),
    line('Net Profit/(Losses) Before Taxation', undefined, { current: report.profitBeforeTaxCurrent, previous: report.profitBeforeTaxPrevious }, 'total'),
  ];
  if (report.lossAdjustmentCurrent || report.lossAdjustmentPrevious) {
    rows.push(line('Loss Adjustment of Previous Year', undefined, { current: report.lossAdjustmentCurrent, previous: report.lossAdjustmentPrevious }));
  }
  rows.push(
    line('Income Tax Expenses', '3.14', f.incomeTax),
    line('Profit/(Losses) For The Year', undefined, { current: report.netProfitAfterTaxCurrent, previous: report.netProfitAfterTaxPrevious }, 'grand')
  );
  return rows;
}

/** Statement of Changes in Equity, D3 layout: one row per movement, one column per component. */
export interface D3EquityRow {
  label: string;
  shareCapital: number;
  sharePremium: number;
  retainedEarnings: number;
  otherReserves: number;
  total: number;
  bold?: boolean;
}

export function d3EquityRows(data: AuditData, report: CalculatedReport, f: D3Figures, prevFYEnd: string, fyEnd: string): D3EquityRow[] {
  const row = (label: string, shareCapital: number, retainedEarnings: number, bold = false): D3EquityRow => ({
    label,
    shareCapital,
    sharePremium: 0,
    retainedEarnings,
    otherReserves: 0,
    total: shareCapital + retainedEarnings,
    bold,
  });
  const issued = f.shareCapital.current - f.shareCapital.previous;
  return [
    row(`Balance as at ${prevFYEnd}`, f.shareCapital.previous, f.reserves.previous, true),
    row('Profit For The Year', 0, report.netProfitAfterTaxCurrent),
    row('Issue Of Share Capital / Capital Introduced', issued, 0),
    row("Dividends To Shareholders / Proprietor's Drawings", 0, -n(data.capital.withdrawalsDrawings)),
    row('Other Changes', 0, 0),
    row(`Balance as at ${fyEnd}`, f.shareCapital.current, f.reserves.current, true),
  ];
}

/** Cash flow statement in the D3 layout, both years. The current year is worked out from the balance sheet. */
export function d3CashFlow(data: AuditData, report: CalculatedReport, f: D3Figures): { current: D3CashFlowYear; previous: D3CashFlowYear } {
  const cf = data.cashFlowInputs ?? {};
  const d3 = data.d3 ?? {};
  const additions = data.fixedAssets.reduce((s, a) => s + getFixedAssetAdditions(a), 0);
  const disposals = data.fixedAssets.reduce((s, a) => s + n(a.disposalsDuringYear), 0);
  const provisions = (y: 'current' | 'previous') =>
    y === 'current'
      ? n(d3.employeeBenefitsPayable) + n(d3.currentProvisions) + n(d3.employeeBenefitLiabilities) + n(d3.nonCurrentProvisions)
      : n(d3.previousYearEmployeeBenefitsPayable) +
        n(d3.previousYearCurrentProvisions) +
        n(d3.previousYearEmployeeBenefitLiabilities) +
        n(d3.previousYearNonCurrentProvisions);

  const build = (y: Omit<D3CashFlowYear, 'cashGenerated' | 'operating' | 'investing' | 'financing' | 'netIncrease' | 'closingCash' | 'difference' | 'isReconciled'>): D3CashFlowYear => {
    const cashGenerated =
      y.profitBeforeTax + y.depreciation + y.amortisation + y.inventoryProvisions + y.interestIncome + y.interestExpense +
      y.securitiesLosses + y.saleOfPpeLosses + y.receivablesChange + y.inventoriesChange + y.payablesChange +
      y.provisionsChange + y.otherLiabilitiesChange;
    const operating = cashGenerated + y.incomeTaxPaid + y.interestPaid;
    const investing = y.saleProceeds + y.interestDividendReceived + y.acquisitionOfPpe;
    const financing = y.equityIssued + y.nonCurrentBorrowings + y.shortTermBorrowings + y.governmentLoans + y.dividendsPaid;
    const netIncrease = operating + investing + financing;
    const closingCash = y.openingCash + netIncrease + y.exchangeDifference;
    const difference = round2(closingCash - y.balanceSheetCash);
    return { ...y, cashGenerated, operating, investing, financing, netIncrease, closingCash, difference, isReconciled: Math.abs(difference) < 2 };
  };

  const current = build({
    profitBeforeTax: report.profitBeforeTaxCurrent,
    depreciation: f.depreciation.current,
    amortisation: f.amortisation.current,
    inventoryProvisions: 0,
    interestIncome: -f.interestIncome.current,
    interestExpense: f.interestExpenses.current,
    securitiesLosses: 0,
    saleOfPpeLosses: 0,
    receivablesChange: f.receivables.previous - f.receivables.current + n(cf.otherCurrentAssetsChange),
    inventoriesChange: f.inventories.previous - f.inventories.current,
    payablesChange: f.tradeAndOtherPayables.current - f.tradeAndOtherPayables.previous,
    provisionsChange: provisions('current') - provisions('previous'),
    otherLiabilitiesChange: 0,
    incomeTaxPaid: -Math.abs(n(cf.taxPaid)),
    interestPaid: -f.interestExpenses.current,
    saleProceeds:
      disposals +
      (f.investments.previous - f.investments.current) -
      (f.investmentProperty.current - f.investmentProperty.previous) -
      (f.nonCurrentReceivables.current - f.nonCurrentReceivables.previous) +
      n(cf.loansChange) +
      n(cf.depositsChange) +
      n(cf.investment),
    interestDividendReceived: f.interestIncome.current,
    acquisitionOfPpe: -additions,
    equityIssued: f.shareCapital.current - f.shareCapital.previous,
    nonCurrentBorrowings: f.nonCurrentLoans.current - f.nonCurrentLoans.previous,
    shortTermBorrowings: f.shortTermLoans.current - f.shortTermLoans.previous,
    governmentLoans: 0,
    dividendsPaid: -Math.abs(n(data.capital.withdrawalsDrawings)),
    openingCash: f.cash.previous,
    exchangeDifference: 0,
    balanceSheetCash: f.cash.current,
  });

  const previous = build({
    profitBeforeTax: report.profitBeforeTaxPrevious,
    depreciation: f.depreciation.previous,
    amortisation: f.amortisation.previous,
    inventoryProvisions: 0,
    interestIncome: -f.interestIncome.previous,
    interestExpense: f.interestExpenses.previous,
    securitiesLosses: 0,
    saleOfPpeLosses: 0,
    receivablesChange: n(cf.previousYearReceivablesChange),
    inventoriesChange: n(cf.previousYearInventoriesChange),
    payablesChange: n(cf.previousYearPayablesChange),
    provisionsChange: n(cf.previousYearProvisionsChange),
    otherLiabilitiesChange: n(cf.previousYearOtherLiabilitiesChange),
    incomeTaxPaid: -Math.abs(n(cf.previousYearTaxPaid)),
    interestPaid: -f.interestExpenses.previous,
    saleProceeds:
      Math.abs(n(cf.previousYearSaleOfFixedAssets)) +
      n(cf.previousYearLoansChange) +
      n(cf.previousYearDepositsChange) +
      n(cf.previousYearInvestment),
    interestDividendReceived: f.interestIncome.previous,
    acquisitionOfPpe: -Math.abs(n(cf.previousYearPurchaseOfFixedAssets)),
    equityIssued: cf.previousYearCapitalChange ?? n(data.capital.previousYearAdditional),
    nonCurrentBorrowings: n(cf.previousYearLoanChange),
    shortTermBorrowings: n(cf.previousYearShortTermBorrowingsChange),
    governmentLoans: 0,
    dividendsPaid: -Math.abs(n(data.previousYear?.drawings)),
    openingCash: n(cf.previousYearOpeningCash),
    exchangeDifference: 0,
    balanceSheetCash: f.cash.previous,
  });

  return { current, previous };
}

/** The D3 cash flow statement as rows (both years). */
export function d3CashFlowRows(cf: { current: D3CashFlowYear; previous: D3CashFlowYear }): D3Row[] {
  const r = (label: string, key: keyof D3CashFlowYear, style: D3RowStyle = 'line'): D3Row => ({
    label,
    current: cf.current[key] as number,
    previous: cf.previous[key] as number,
    style,
  });
  return [
    heading('Cash Flow From Operating Activities'),
    r('Profit/(Losses) For The Year (Before Tax)', 'profitBeforeTax'),
    heading('Adjustments To Reconcile Surplus/(Deficit) To Net Cash Flows:', 'subheading'),
    heading('Non Cash Items:', 'subheading'),
    r('Depreciation & Impairment Of PPE', 'depreciation'),
    r('Amortization & Impairment Of Intangible Assets', 'amortisation'),
    r('Provision & Losses On Inventories', 'inventoryProvisions'),
    r('Interest Income', 'interestIncome'),
    r('Interest Expense', 'interestExpense'),
    r('Losses/(Gains) On Securities', 'securitiesLosses'),
    r('Loss/(Gain) From Sale Of PPE', 'saleOfPpeLosses'),
    heading('Working Capital Adjustments:', 'subheading'),
    r('Increase/Decrease In Accounts Receivable', 'receivablesChange'),
    r('Increase/Decrease In Inventories', 'inventoriesChange'),
    r('Increase/Decrease In Accounts Payable', 'payablesChange'),
    r('Increase/Decrease In Provisions', 'provisionsChange'),
    r('Increase/Decrease In Other Liabilities', 'otherLiabilitiesChange'),
    r('Cash Generated From Operation', 'cashGenerated', 'subtotal'),
    heading('Less:', 'subheading'),
    r('Income Tax Paid', 'incomeTaxPaid'),
    r('Interest Paid', 'interestPaid'),
    r('Net Cash Flow From Operating Activities', 'operating', 'total'),
    heading('Cash Flow From Investing Activities'),
    r('Proceeds From Sale Of PPE, Investments/Financial Assets', 'saleProceeds'),
    r('Interest/Dividend Received', 'interestDividendReceived'),
    r('Acquisition Of PPE', 'acquisitionOfPpe'),
    r('Net Cash Flow From Investing Activities', 'investing', 'total'),
    heading('Cash Flow From Financing Activities'),
    r('Proceeds From The Issue Of Equity & Preference Share', 'equityIssued'),
    r('Proceeds From Other Non Current Borrowings', 'nonCurrentBorrowings'),
    r('Proceeds/(Repayment) Of Short Term Borrowings', 'shortTermBorrowings'),
    r('Repayments Of Government Loans', 'governmentLoans'),
    r("Dividend Paid / Proprietor's Drawings", 'dividendsPaid'),
    r('Net Cash Flow From Financing Activities', 'financing', 'total'),
    r('Net Increase/(Decrease) In Cash & Cash Equivalents', 'netIncrease', 'subtotal'),
    r('Cash & Cash Equivalents At Beginning', 'openingCash'),
    r('Exchange (Losses)/Gains On Cash & Cash Equivalents', 'exchangeDifference'),
    r('Cash & Cash Equivalents At Ending', 'closingCash', 'grand'),
  ];
}

/** Notes 3.3 to 3.22 (3.1 is the fixed asset schedule, printed on its own page). */
export function d3Notes(data: AuditData, report: CalculatedReport, f: D3Figures): D3Note[] {
  const t = data.trading;
  const ca = data.currentAssets;
  const p = (current: number, previous: number): Pair => ({ current, previous });
  const total = (pair: Pair, label = 'Total') => line(label, undefined, pair, 'total');
  const costAvailable = p(report.costOfGoodsAvailableCurrent, report.costOfGoodsAvailablePrevious);
  const notes: D3Note[] = [
    {
      id: '3.2',
      title: 'Investment Property & Other Receivables (Non Current)',
      rows: [line('Investment Property', undefined, f.investmentProperty), line('Other Receivables', undefined, f.nonCurrentReceivables), total(sum(f.investmentProperty, f.nonCurrentReceivables))],
    },
    { id: '3.3', title: 'Investments (Current)', rows: [line('Investments', undefined, f.investments), total(f.investments)] },
    {
      id: '3.4',
      title: 'Inventories / Material Consumed',
      rows: [
        line('Opening Stock', undefined, p(n(t.openingStock), n(t.previousYearOpeningStock))),
        line('Add: Purchase', undefined, p(report.purchasesCurrent, report.purchasesPrevious)),
        line('Loading & Unloading / Transportation', undefined, p(n(t.localTransportation), n(t.previousYearLocalTransportation))),
        line('Direct Wages', undefined, p(n(t.directWages), n(t.previousYearDirectWages))),
        line('Cost Of Goods Available', undefined, costAvailable, 'subtotal'),
        line('Less: Closing Stock', undefined, f.inventories),
        total(f.materialConsumed, 'Material Consumed'),
      ],
    },
    {
      id: '3.5',
      title: 'Trade & Other Receivables',
      rows: [
        line('Advance Income Tax', undefined, p(n(ca.advanceIncomeTax), n(ca.previousYearAdvanceIncomeTax))),
        line('VAT Receivable', undefined, p(report.vatReceivableCurrent, n(ca.previousYearVatReceivable))),
        line('Trade Receivable', undefined, p(n(ca.sundryDebtors), n(ca.previousYearSundryDebtors))),
        line('Loans, Advances & Deposits', undefined, p(n(ca.loansAndAdvances), n(ca.previousYearLoansAndAdvances))),
        total(f.receivables),
      ],
    },
    { id: '3.6', title: 'Cash & Cash Equivalents', rows: [line('Cash & Bank', undefined, f.cash), total(f.cash)] },
    {
      id: '3.7',
      title: 'Share Capital',
      rows: [
        line('Proprietor Fund', undefined, p(n(data.capital.openingCapital), n(data.capital.previousYearCapital))),
        line('Proprietor Investment', undefined, p(n(data.capital.additionalInvestment), n(data.capital.previousYearAdditional))),
        total(f.shareCapital),
      ],
    },
    {
      id: '3.8',
      title: 'Reserves & Surplus',
      rows: [
        line('Profit Upto Last Year', undefined, p(n(data.reserves.openingSurplus), n(data.reserves.previousYearOpeningSurplus))),
        line('Add: Profit During The Year', undefined, p(report.netProfitAfterTaxCurrent, report.netProfitAfterTaxPrevious)),
        line('Total', undefined, p(n(data.reserves.openingSurplus) + report.netProfitAfterTaxCurrent, n(data.reserves.previousYearOpeningSurplus) + report.netProfitAfterTaxPrevious), 'subtotal'),
        line('Less: Withdrawal', undefined, p(n(data.capital.withdrawalsDrawings), n(data.previousYear?.drawings))),
        line('Balance Carried To Balance Sheet', undefined, p(report.closingReservesAndSurplusCurrent, report.reservesBuiltUpPrevious), 'total'),
      ],
    },
    {
      id: '3.9',
      title: 'Loans & Borrowings (Non Current)',
      rows: [
        line('Long Term Bank Loan / Hire Purchase Loan', undefined, p(n(data.nonCurrentLiabilities.longTermBankLoans), n(data.nonCurrentLiabilities.previousYearLongTermBankLoans))),
        line('Other Long Term Borrowings', undefined, p(n(data.nonCurrentLiabilities.otherLongTermBorrowings), n(data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings))),
        total(f.nonCurrentLoans, 'Balance Carried To Balance Sheet'),
      ],
    },
    { id: '3.10', title: 'Employee Benefit Liabilities (Non Current)', rows: [line('Gratuity, Leave & Other Benefits', undefined, f.employeeBenefitLiabilities), total(f.employeeBenefitLiabilities)] },
    { id: '3.11', title: 'Provisions (Non Current)', rows: [line('Provisions', undefined, f.nonCurrentProvisions), total(f.nonCurrentProvisions)] },
    {
      id: '3.12',
      title: 'Trade & Other Payables',
      rows: [
        line('Other Payable', undefined, f.otherPayables, 'subtotal'),
        ...f.otherPayableLines.map(([label, c, pr]) => line(label, undefined, p(c, pr))),
        line('Trade Payable', undefined, f.tradePayables, 'subtotal'),
        line('Sundry Creditors', undefined, f.tradePayables),
        total(f.tradeAndOtherPayables),
      ],
    },
    { id: '3.13', title: 'Loans & Borrowings (Current)', rows: [line('Short Term Loan / Bank Overdraft', undefined, f.shortTermLoans), total(f.shortTermLoans, 'Balance Carried To Balance Sheet')] },
    { id: '3.14', title: 'Income Tax Liabilities', rows: [line('Provision For Tax', undefined, f.incomeTax), total(f.incomeTax)] },
    { id: '3.15', title: 'Employee Benefits (Current)', rows: [line('Salary & Benefits Payable', undefined, f.employeeBenefitsPayable), total(f.employeeBenefitsPayable)] },
    { id: '3.16', title: 'Provisions (Current)', rows: [line('Provisions', undefined, f.currentProvisions), total(f.currentProvisions)] },
    { id: '3.17', title: 'Revenue From Operation', rows: [line('Sales', undefined, f.revenue), total(f.revenue)] },
    { id: '3.18', title: 'Interest Income', rows: [line('Interest From Bank', undefined, f.interestIncome), total(f.interestIncome)] },
    { id: '3.19', title: 'Other Income', rows: [line('Other Income', undefined, f.otherIncome), total(f.otherIncome)] },
    {
      id: '3.20',
      title: 'Employee Benefit Expenses',
      rows: [
        ...f.employeeExpenseItems.map((e) => line(e.particular, undefined, p(n(e.currentYear), n(e.previousYear)))),
        total(f.employeeBenefitExpenses),
      ],
    },
    { id: '3.21', title: 'Interest Expenses', rows: [line('Interest On Loan', undefined, f.interestExpenses), total(f.interestExpenses)] },
    {
      id: '3.22',
      title: 'Other Expenses',
      rows: [
        ...f.otherExpenseItems.map((e) => line(e.particular, undefined, p(n(e.currentYear), n(e.previousYear)))),
        line('Bank Charges', undefined, f.bankCharges),
        total(f.otherExpenditure),
      ],
    },
  ];
  // Optional notes are printed only when they have something in them.
  const optional = new Set(['3.2', '3.3', '3.10', '3.11', '3.15', '3.16', '3.18', '3.19', '3.21']);
  return notes.filter((note) => !optional.has(note.id) || note.rows.some((r) => r.current || r.previous));
}

/** Depreciation rates in use, for the accounting policy note (e.g. "Furniture & Fixtures: 25%"). */
export function d3DepreciationRates(data: AuditData): string[] {
  const seen = new Map<string, number>();
  data.fixedAssets.forEach((a) => {
    if (a.name && !seen.has(a.name)) seen.set(a.name, a.ratePercent);
  });
  return [...seen].map(([name, rate]) => `${name}: ${rate}%`);
}
