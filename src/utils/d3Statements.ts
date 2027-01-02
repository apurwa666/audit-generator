import { AdminExpenseItem, AuditData, CalculatedReport, FixedAssetItem } from '../types/audit';
import { calculateFixedAssetAmounts, getFixedAssetAdditions, getPreviousYearFixedAssetAmounts } from './auditCalculations';

/**
 * NFRS format (NFRS for Micro Entities): the statements, notes and cash flow, built once as rows so
 * the printed report and the Excel export show the same lines. All amounts come from the audit
 * data and the calculated report; nothing here changes a total, only how lines are grouped.
 * (Internal names still say "d3": this format replaced D3, and saved data keeps its `d3` fields.)
 *
 * Note numbers: 3.1 PPE, 3.2 Intangibles, 3.3 Investments, 3.4 Purchase, consumption & stock,
 * 3.5 Receivables, 3.6 Cash, 3.7 Equity, 3.8 Reserves, 3.9 / 3.10 Loans (non-current / current),
 * 3.11 Payables, 3.12 Income tax, 3.13 Sales, 3.14 Other income, 3.15 Direct expenses,
 * 3.16 Interest, 3.17 Administrative expenses, 3.18 Salary; 3.19–3.23 only when used.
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
  /** Change in receivables and current investments (+ = cash in). */
  receivablesChange: number;
  inventoriesChange: number;
  payablesChange: number;
  provisionsChange: number;
  otherLiabilitiesChange: number;
  cashGenerated: number;
  incomeTaxPaid: number; // negative; operating: last year's tax liability, settled this year
  interestPaid: number; // negative
  operating: number;
  /** Proceeds from fixed assets sold. */
  saleOfPpe: number;
  /** Net change in investment property, non-current receivables, loans and deposits (+ = cash in). */
  investmentsLoansDeposits: number;
  interestDividendReceived: number;
  acquisitionOfPpe: number; // negative
  investing: number;
  equityIssued: number;
  nonCurrentBorrowings: number;
  /** Change in current loans and borrowings (Note 3.10); part of the current-liabilities change. */
  shortTermBorrowings: number;
  governmentLoans: number;
  dividendsPaid: number; // negative (dividend / proprietor's drawings)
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
 * Whether an expense row goes to Note 3.18 Salary. The choice made on the NFRS Notes step wins;
 * until then, rows named like salary, wages, allowances, bonus or staff welfare go there.
 */
export const isEmployeeExpense = (e: AdminExpenseItem) =>
  e.category ? e.category === 'employee' : /salary|salaries|wage|allowance|bonus|gratuity|provident|staff|employee|तलब|भत्ता|ज्याला/i.test(e.particular || '');
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Figures the NFRS statements group differently from D2. */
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
    ['TDS on Transportation', n(cl.tdsOnTransportationPayable), n(cl.previousYearTdsOnTransportationPayable)],
    ['Proprietor A/C', n(cl.otherPayables), n(cl.previousYearOtherPayables)],
    ['House Rent TDS Payable', n(cl.tdsOnHouseRentPayable), n(cl.previousYearTdsOnHouseRentPayable)],
    ['Audit Fee Payable', n(cl.auditFeePayable), n(cl.previousYearAuditFeePayable)],
    ['Audit Fee TDS Payable', n(cl.tdsOnAuditFeePayable), n(cl.previousYearTdsOnAuditFeePayable)],
    ['Interest Payable', n(cl.interestPayable), n(cl.previousYearInterestPayable)],
    ['Bank Over Draft', n(cl.bankOverdraft), n(cl.previousYearBankOverdraft)],
    ...((report.vatPayableCurrent || report.vatPayablePrevious ? [['VAT Payable', report.vatPayableCurrent, report.vatPayablePrevious]] : []) as [string, number, number][]),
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
    // Note 3.10: bank short-term loan plus demand loan. (The overdraft is in Note 3.11.)
    bankShortTermLoan: { current: n(cl.shortTermLoan), previous: n(cl.previousYearShortTermLoan) },
    demandLoan: { current: n(cl.demandLoan), previous: n(cl.previousYearDemandLoan) },
    shortTermLoans: { current: n(cl.shortTermLoan) + n(cl.demandLoan), previous: n(cl.previousYearShortTermLoan) + n(cl.previousYearDemandLoan) },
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

/** Statement of Financial Position, NFRS layout. Lines marked optional print only when used. */
export function d3FinancialPositionRows(f: D3Figures): D3Row[] {
  const nonCurrentAssets = sum(f.ppe, f.intangible, f.investmentProperty, f.nonCurrentReceivables);
  const currentAssets = sum(f.investments, f.inventories, f.receivables, f.cash);
  const equity = sum(f.shareCapital, f.reserves);
  const nonCurrentLiabilities = sum(f.nonCurrentLoans, f.employeeBenefitLiabilities, f.nonCurrentProvisions);
  const currentLiabilities = sum(f.shortTermLoans, f.tradeAndOtherPayables, f.incomeTax, f.employeeBenefitsPayable, f.currentProvisions);
  const liabilities = sum(nonCurrentLiabilities, currentLiabilities);
  const optional = (label: string, note: string, p: Pair): D3Row[] => (p.current || p.previous ? [line(label, note, p)] : []);
  return [
    heading('Assets'),
    heading('Non-Current Assets', 'subheading'),
    line('Property, Plant and Equipment', '3.1', f.ppe),
    line('Intangible Assets', '3.2', f.intangible),
    ...optional('Investment Property', '3.19', f.investmentProperty),
    ...optional('Other Receivables (Non-Current)', '3.19', f.nonCurrentReceivables),
    line('Total Non-Current Assets', undefined, nonCurrentAssets, 'subtotal'),
    heading('Current Assets', 'subheading'),
    line('Investments', '3.3', f.investments),
    line('Inventories (Stock)', '3.4', f.inventories),
    line('Trade and Other Receivables', '3.5', f.receivables),
    line('Cash and Cash Equivalents', '3.6', f.cash),
    line('Total Current Assets', undefined, currentAssets, 'subtotal'),
    line('Total Assets', undefined, sum(nonCurrentAssets, currentAssets), 'total'),
    heading('Equity and Liabilities'),
    heading('Equity', 'subheading'),
    line('Share Capital', '3.7', f.shareCapital),
    line('Reserves', '3.8', f.reserves),
    line('Total Equity', undefined, equity, 'subtotal'),
    heading('Non-Current Liabilities', 'subheading'),
    line('Loans and Borrowings', '3.9', f.nonCurrentLoans),
    ...optional('Employee Benefit Liabilities', '3.20', f.employeeBenefitLiabilities),
    ...optional('Provisions', '3.21', f.nonCurrentProvisions),
    line('Total Non-Current Liabilities', undefined, nonCurrentLiabilities, 'subtotal'),
    heading('Current Liabilities', 'subheading'),
    line('Loans and Borrowings', '3.10', f.shortTermLoans),
    line('Trade and Other Payables', '3.11', f.tradeAndOtherPayables),
    line('Income Tax Liabilities', '3.12', f.incomeTax),
    ...optional('Employee Benefits', '3.22', f.employeeBenefitsPayable),
    ...optional('Provisions', '3.23', f.currentProvisions),
    line('Total Current Liabilities', undefined, currentLiabilities, 'subtotal'),
    line('Total Liabilities', undefined, liabilities, 'subtotal'),
    line('Total Equity and Liabilities', undefined, sum(equity, liabilities), 'grand'),
  ];
}

/** Income Statement, NFRS layout. */
export function d3IncomeRows(f: D3Figures, report: CalculatedReport): D3Row[] {
  const otherIncome = sum(f.interestIncome, f.otherIncome);
  const income = sum(f.revenue, otherIncome);
  const depreciation = sum(f.depreciation, f.amortisation);
  const expenses = sum(f.materialConsumed, f.interestExpenses, depreciation, f.otherExpenditure, f.employeeBenefitExpenses);
  const rows: D3Row[] = [
    heading('Income'),
    line('Sales (Direct Income)', '3.13', f.revenue),
    line('Other Income', '3.14', otherIncome),
    line('Total Income', undefined, income, 'subtotal'),
    heading('Expenses'),
    line('Direct Expenses', '3.15', f.materialConsumed),
    line('Interest Expenses', '3.16', f.interestExpenses),
    line('Depreciation and Amortisation Expenses', '3.1 & 3.2', depreciation),
    line('Administrative Expenses', '3.17', f.otherExpenditure),
    line('Salary', '3.18', f.employeeBenefitExpenses),
    line('Total Expenses', undefined, expenses, 'subtotal'),
    line('Profit Before Tax', undefined, { current: report.profitBeforeTaxCurrent, previous: report.profitBeforeTaxPrevious }, 'total'),
  ];
  if (report.lossAdjustmentCurrent || report.lossAdjustmentPrevious) {
    rows.push(line('Less: Loss Adjustment of Previous Year', undefined, { current: report.lossAdjustmentCurrent, previous: report.lossAdjustmentPrevious }));
  }
  const net = { current: report.netProfitAfterTaxCurrent, previous: report.netProfitAfterTaxPrevious };
  rows.push(
    line('Income Tax Expenses', '3.12', f.incomeTax),
    line('Net Profit For the Year', undefined, net, 'total'),
    line('Balance Carried to Reserve & Surplus', '3.8', net, 'grand')
  );
  return rows;
}

/** Statement of Changes in Equity, NFRS layout: one row per movement, one column per component. */
export interface D3EquityRow {
  label: string;
  shareCapital: number;
  sharePremium: number;
  revaluationReserves: number;
  retainedEarnings: number;
  otherReserves: number;
  total: number;
  bold?: boolean;
}

/** The changes in equity for one year (`year` = 'current' or 'previous'). */
export function d3EquityRows(data: AuditData, report: CalculatedReport, f: D3Figures, year: 'current' | 'previous' = 'current'): D3EquityRow[] {
  const row = (label: string, shareCapital: number, retainedEarnings: number, bold = false): D3EquityRow => ({
    label,
    shareCapital,
    sharePremium: 0,
    revaluationReserves: 0,
    retainedEarnings,
    otherReserves: 0,
    total: shareCapital + retainedEarnings,
    bold,
  });
  const current = year === 'current';
  const openingCapital = current ? f.shareCapital.previous : n(data.capital.previousYearCapital);
  const openingReserves = current ? f.reserves.previous : n(data.reserves.previousYearOpeningSurplus);
  const profit = current ? report.netProfitAfterTaxCurrent : report.netProfitAfterTaxPrevious;
  const drawings = current ? n(data.capital.withdrawalsDrawings) : n(data.previousYear?.drawings);
  const issued = current ? f.shareCapital.current - f.shareCapital.previous : n(data.capital.previousYearAdditional);
  return [
    row('Opening Balance', openingCapital, openingReserves),
    row('Change in Accounting Policy', 0, 0),
    row('Restated Balance', openingCapital, openingReserves, true),
    row('Profit for the year', 0, profit),
    row('Transferred to General Reserves', 0, 0),
    row('Dividend to Shareholders', 0, -drawings),
    row('Share Issued', issued, 0),
    row('Total', openingCapital + issued, openingReserves + profit - drawings, true),
  ];
}

/**
 * Cash flow statement in the NFRS layout, both years. The current year is worked out from the balance sheet,
 * following the NFRS cash flow working sheet:
 * - change in current assets = receivables + current investments (previous − current);
 * - change in current liabilities = trade and other payables + current loans and borrowings (current − previous),
 *   leaving out the income tax liability;
 * - income tax paid = last year's income tax liability, in operating;
 * - financing = capital contributed + change in non-current loans − dividends / drawings.
 */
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
    // Interest paid, current loans and income tax paid are all in operating.
    const operating = cashGenerated + y.shortTermBorrowings + y.interestPaid + y.incomeTaxPaid;
    const investing = y.saleOfPpe + y.investmentsLoansDeposits + y.interestDividendReceived + y.acquisitionOfPpe;
    const financing = y.equityIssued + y.nonCurrentBorrowings + y.governmentLoans + y.dividendsPaid;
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
    interestIncome: 0, // interest received stays in operating (inside profit)
    interestExpense: f.interestExpenses.current,
    securitiesLosses: 0,
    saleOfPpeLosses: 0,
    receivablesChange:
      f.receivables.previous - f.receivables.current + (f.investments.previous - f.investments.current) + n(cf.otherCurrentAssetsChange),
    inventoriesChange: f.inventories.previous - f.inventories.current,
    payablesChange: f.tradeAndOtherPayables.current - f.tradeAndOtherPayables.previous,
    provisionsChange: provisions('current') - provisions('previous'),
    otherLiabilitiesChange: 0,
    // Last year's tax liability is paid this year.
    incomeTaxPaid: -f.incomeTax.previous,
    interestPaid: -f.interestExpenses.current,
    saleOfPpe: disposals,
    investmentsLoansDeposits:
      -(f.investmentProperty.current - f.investmentProperty.previous) -
      (f.nonCurrentReceivables.current - f.nonCurrentReceivables.previous) +
      n(cf.loansChange) +
      n(cf.depositsChange) +
      n(cf.investment),
    interestDividendReceived: 0,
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
    interestIncome: 0,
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
    saleOfPpe: Math.abs(n(cf.previousYearSaleOfFixedAssets)),
    investmentsLoansDeposits:
      n(cf.previousYearLoansChange) +
      n(cf.previousYearDepositsChange) +
      n(cf.previousYearInvestment),
    interestDividendReceived: 0,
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

/** The cash flow statement as rows (both years), in the NFRS sample's layout. */
export function d3CashFlowRows(cf: { current: D3CashFlowYear; previous: D3CashFlowYear }): D3Row[] {
  const v = (pick: (y: D3CashFlowYear) => number): Pair => ({ current: pick(cf.current), previous: pick(cf.previous) });
  const r = (label: string, pick: (y: D3CashFlowYear) => number, style: D3RowStyle = 'line'): D3Row => line(label, undefined, v(pick), style);
  const part1 = (y: D3CashFlowYear) =>
    y.profitBeforeTax + y.depreciation + y.amortisation + y.inventoryProvisions + y.securitiesLosses + y.interestExpense + y.interestIncome + y.saleOfPpeLosses;
  const part2 = (y: D3CashFlowYear) =>
    y.receivablesChange + y.payablesChange + y.provisionsChange + y.otherLiabilitiesChange + y.shortTermBorrowings + y.interestPaid + y.inventoriesChange + y.incomeTaxPaid;
  return [
    heading('A. Cash From Operating Activities'),
    r('1. Profit/(Loss) Before Income Tax', (y) => y.profitBeforeTax),
    r('Depreciation', (y) => y.depreciation + y.amortisation),
    r('Write Off', (y) => y.inventoryProvisions + y.securitiesLosses),
    r('Interest Expenditure', (y) => y.interestExpense),
    r('Deferred Expenses W/O', () => 0),
    r('Loss on Sale of Fixed Assets', (y) => y.saleOfPpeLosses),
    r('Other Cash Payment', () => 0),
    line('', undefined, v(part1), 'subtotal'),
    heading('2. Cash Flow Before Change in Changeable Capital', 'subheading'),
    r('Increase / Decrease in Current Assets', (y) => y.receivablesChange),
    r('Increase / Decrease in Current Liabilities', (y) => y.payablesChange + y.provisionsChange + y.otherLiabilitiesChange + y.shortTermBorrowings),
    r('Interest Payment', (y) => y.interestPaid),
    r('Stock', (y) => y.inventoriesChange),
    r('Profit & Loss Sale of Fixed Assets', () => 0),
    r('Less: Income Tax Paid', (y) => y.incomeTaxPaid),
    line('', undefined, v(part2), 'subtotal'),
    r('Net Cash Flow From Operational Activities (1+2)', (y) => y.operating, 'total'),
    heading('B. Cash Flow From Investing Activities'),
    r('Interest Income after TDS', (y) => y.interestDividendReceived),
    r('Sales of Fixed Assets', (y) => y.saleOfPpe),
    r('Purchase of Fixed Assets', (y) => y.acquisitionOfPpe),
    r('Increase or Decrease in Loan or Deposits', (y) => y.investmentsLoansDeposits),
    r('Others', () => 0),
    r('Net Cash Flow From Investing Activities', (y) => y.investing, 'total'),
    heading('C. Cash Flow From Financing Activities'),
    r('Contribution of Capital', (y) => y.equityIssued),
    r('Increase / Decrease Loan', (y) => y.nonCurrentBorrowings + y.governmentLoans),
    r('Dividend Paid', (y) => y.dividendsPaid),
    r('Interest Expenses', () => 0),
    r('Net Cash Flow From Financing Activities', (y) => y.financing, 'total'),
    r('Increase / Decrease in Net Cash Flow (A+B+C)', (y) => y.netIncrease, 'subtotal'),
    r('Opening Balance of Cash & Bank Balance', (y) => y.openingCash + y.exchangeDifference),
    r('Closing Balance of Cash & Bank Balance', (y) => y.closingCash, 'grand'),
  ];
}

/** Notes 3.3 to 3.18 in the NFRS layout, then 3.19–3.23 when used. (3.1 and 3.2 are the asset schedules.) */
export function d3Notes(data: AuditData, report: CalculatedReport, f: D3Figures): D3Note[] {
  const t = data.trading;
  const ca = data.currentAssets;
  const p = (current: number, previous: number): Pair => ({ current, previous });
  const total = (pair: Pair, label = 'Total') => line(label, undefined, pair, 'total');
  const costAvailable = p(report.costOfGoodsAvailableCurrent, report.costOfGoodsAvailablePrevious);
  const fromVatRec = t.useVatRegisterTotals && report.salesCurrent !== n(t.sales);
  const nonVatSales = fromVatRec ? report.totalVatFreeSalesVatRec : 0;
  // Last year's non-VAT sales are typed (Previous Year step) and are part of last year's sales.
  const previousNonVatSales = n(t.previousYearVatFreeSales);
  const otherReceivables = p(
    n(ca.advanceIncomeTax) + n(ca.loansAndAdvances) + report.vatReceivableCurrent,
    n(ca.previousYearAdvanceIncomeTax) + n(ca.previousYearLoansAndAdvances) + n(ca.previousYearVatReceivable)
  );
  const tradeReceivables = p(n(ca.sundryDebtors), n(ca.previousYearSundryDebtors));
  const notes: D3Note[] = [
    {
      id: '3.3',
      title: 'Investment',
      rows: [
        line('Previous Year', undefined, p(f.investments.previous, 0)),
        line('Addition', undefined, p(f.investments.current - f.investments.previous, f.investments.previous)),
        total(f.investments),
      ],
    },
    {
      id: '3.4',
      title: 'Goods Purchase, Consumption and Stock',
      rows: [
        line('Opening Stock', undefined, p(n(t.openingStock), n(t.previousYearOpeningStock))),
        // Purchase on VAT is total purchase less the local transportation charges shown on the next line.
        line(
          'Add: Purchase On VAT',
          undefined,
          p(report.purchasesCurrent - n(t.localTransportation), report.purchasesPrevious - n(t.previousYearLocalTransportation))
        ),
        line('Add: Local Transportation Charges', undefined, p(n(t.localTransportation), n(t.previousYearLocalTransportation))),
        ...(n(t.directWages) || n(t.previousYearDirectWages)
          ? [line('Add: Direct Wages', undefined, p(n(t.directWages), n(t.previousYearDirectWages)))]
          : []),
        line('Cost of Goods Available', undefined, costAvailable, 'subtotal'),
        line('Less: Closing Stock', undefined, f.inventories),
        total(f.materialConsumed, 'Cost of Goods Sold'),
      ],
    },
    {
      id: '3.5',
      title: 'Trade and Other Receivables',
      rows: [
        line('Other Receivable', undefined, otherReceivables, 'subtotal'),
        line('Advance Income Tax', undefined, p(n(ca.advanceIncomeTax), n(ca.previousYearAdvanceIncomeTax))),
        line('Deposit', undefined, p(n(ca.loansAndAdvances), n(ca.previousYearLoansAndAdvances))),
        line('Advance to Proprietor', undefined, p(0, 0)),
        line('VAT Receivable', undefined, p(report.vatReceivableCurrent, n(ca.previousYearVatReceivable))),
        line('Trade Receivable', undefined, tradeReceivables, 'subtotal'),
        line('Sundry Debtor', undefined, tradeReceivables),
        total(f.receivables),
      ],
    },
    { id: '3.6', title: 'Cash and Cash Equivalents', rows: [line('Cash in Bank / Hand', undefined, f.cash), total(f.cash)] },
    {
      id: '3.7',
      title: 'Equity',
      rows: [
        heading('Fund Equity', 'subheading'),
        line("Proprietor's Fund", undefined, p(n(data.capital.openingCapital), n(data.capital.previousYearCapital))),
        line("Proprietor's Investment", undefined, p(n(data.capital.additionalInvestment), n(data.capital.previousYearAdditional))),
        total(f.shareCapital),
      ],
    },
    {
      id: '3.8',
      title: 'Reserve & Surplus',
      rows: [
        line('Profit up to Last Year', undefined, p(n(data.reserves.openingSurplus), n(data.reserves.previousYearOpeningSurplus))),
        line('Add: Profit During The Year', undefined, p(report.netProfitAfterTaxCurrent, report.netProfitAfterTaxPrevious)),
        line('Total', undefined, p(n(data.reserves.openingSurplus) + report.netProfitAfterTaxCurrent, n(data.reserves.previousYearOpeningSurplus) + report.netProfitAfterTaxPrevious), 'subtotal'),
        line('Less: Drawing', undefined, p(n(data.capital.withdrawalsDrawings), n(data.previousYear?.drawings))),
        line('Balance Carried To Balance Sheet', undefined, p(report.closingReservesAndSurplusCurrent, report.reservesBuiltUpPrevious), 'total'),
      ],
    },
    {
      id: '3.9',
      title: 'Non-Current Liabilities: Loans and Borrowings',
      rows: [
        line('Long Term Loan', undefined, f.nonCurrentLoans),
        line('Addition', undefined, p(0, 0)),
        total(f.nonCurrentLoans),
      ],
    },
    {
      id: '3.10',
      title: 'Current Liabilities: Loans and Borrowings',
      rows: [line('Bank (Short Term Loan)', undefined, f.bankShortTermLoan), line('Demand Loan', undefined, f.demandLoan), total(f.shortTermLoans)],
    },
    {
      id: '3.11',
      title: 'Trade and Other Payables',
      rows: [
        line('Others Payable', undefined, f.otherPayables, 'subtotal'),
        ...f.otherPayableLines.map(([label, c, pr]) => line(label, undefined, p(c, pr))),
        line('Trade Payable', undefined, f.tradePayables, 'subtotal'),
        line('Sundry Creditor', undefined, f.tradePayables),
        total(f.tradeAndOtherPayables),
      ],
    },
    { id: '3.12', title: 'Income Tax Liabilities', rows: [line('Provision for Tax', undefined, f.incomeTax), total(f.incomeTax)] },
    {
      id: '3.13',
      title: 'Sales',
      rows: [
        line('Sales', undefined, p(f.revenue.current - nonVatSales, f.revenue.previous - previousNonVatSales)),
        line('Non VAT Sales', undefined, p(nonVatSales, previousNonVatSales)),
        total(f.revenue),
      ],
    },
    {
      id: '3.14',
      title: 'Others Income',
      rows: [
        line('Interest Income', undefined, f.interestIncome),
        line('Others Income', undefined, f.otherIncome),
        total(sum(f.interestIncome, f.otherIncome)),
      ],
    },
    {
      id: '3.15',
      title: 'Direct Expenses',
      rows: [
        line('Consumption — Note 3.4 (COGS)', undefined, f.materialConsumed),
        line('Consumables', undefined, p(0, 0)),
        line('Wages', undefined, p(0, 0)),
        total(f.materialConsumed),
      ],
    },
    {
      id: '3.16',
      title: 'Interest On Loan',
      rows: [line('Interest on Loan', undefined, f.interestExpenses), line('Interest on Others', undefined, p(0, 0)), total(f.interestExpenses)],
    },
    {
      id: '3.17',
      title: 'Administrative Expenses',
      rows: [
        ...f.otherExpenseItems.map((e) => line(e.particular, undefined, p(n(e.currentYear), n(e.previousYear)))),
        ...(f.bankCharges.current || f.bankCharges.previous ? [line('Bank Charges', undefined, f.bankCharges)] : []),
        total(f.otherExpenditure),
      ],
    },
    {
      id: '3.18',
      title: 'Salary',
      rows: [
        ...f.employeeExpenseItems.map((e) => line(e.particular, undefined, p(n(e.currentYear), n(e.previousYear)))),
        total(f.employeeBenefitExpenses),
      ],
    },
    {
      id: '3.19',
      title: 'Investment Property and Other Receivables (Non-Current)',
      rows: [
        line('Investment Property', undefined, f.investmentProperty),
        line('Other Receivables', undefined, f.nonCurrentReceivables),
        total(sum(f.investmentProperty, f.nonCurrentReceivables)),
      ],
    },
    { id: '3.20', title: 'Employee Benefit Liabilities (Non-Current)', rows: [line('Gratuity, Leave and Other Benefits', undefined, f.employeeBenefitLiabilities), total(f.employeeBenefitLiabilities)] },
    { id: '3.21', title: 'Provisions (Non-Current)', rows: [line('Provisions', undefined, f.nonCurrentProvisions), total(f.nonCurrentProvisions)] },
    { id: '3.22', title: 'Employee Benefits (Current)', rows: [line('Salary and Benefits Payable', undefined, f.employeeBenefitsPayable), total(f.employeeBenefitsPayable)] },
    { id: '3.23', title: 'Provisions (Current)', rows: [line('Provisions', undefined, f.currentProvisions), total(f.currentProvisions)] },
  ];
  // Notes 3.19–3.23 print only when they have something in them.
  const optional = new Set(['3.19', '3.20', '3.21', '3.22', '3.23']);
  return notes.filter((note) => !optional.has(note.id) || note.rows.some((r) => r.current || r.previous));
}

/**
 * Policy 2.2.4, the rates of depreciation: the full list, printed on every NFRS report whatever
 * assets the client holds. Rates follow the Income Tax Act, 2058, Schedule 2 blocks
 * (A 5%, B 25%, C 20%, D 15%).
 */
export const NFRS_DEPRECIATION_RATES: { name: string; rate: number }[] = [
  { name: 'Building', rate: 5 },
  { name: 'Plant and Machinery', rate: 15 },
  { name: 'Furniture and Fixtures', rate: 25 },
  { name: 'Office Equipment', rate: 25 },
  { name: 'Motor Vehicles', rate: 20 },
  { name: 'Computer Accessories', rate: 25 },
  { name: 'Other Assets', rate: 15 },
];
