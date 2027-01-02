import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { d3CashFlow, d3CashFlowRows, d3EquityRows, d3FinancialPositionRows, d3IncomeRows, d3Notes, getD3Figures, NFRS_DEPRECIATION_RATES } from './d3Statements';
import { makeBalancedAudit } from '../test/auditFixture';
import { AuditData } from '../types/audit';

const build = (data: AuditData) => {
  const report = calculateAuditReport(data);
  const f = getD3Figures(data, report);
  return { report, f, sofp: d3FinancialPositionRows(f), income: d3IncomeRows(f, report), cf: d3CashFlow(data, report, f) };
};
const f0 = (data: AuditData) => getD3Figures(data, calculateAuditReport(data));
const row = (rows: { label: string; note?: string; current?: number; previous?: number }[], label: string) => {
  const r = rows.find((x) => x.label === label);
  if (!r) throw new Error(`no row ${label}`);
  return r;
};

/** A busier audit: every NFRS-only balance, an overdraft, interest, intangibles and an employee expense. */
function makeD3Audit(): AuditData {
  const data = makeBalancedAudit();
  data.auditTemplateType = 'NFRS';
  data.adminExpenses = [
    { id: 's', particular: 'Salary & Allowances', nepaliLabel: '', currentYear: 60_000, previousYear: 0, category: 'employee' },
    { id: 'r', particular: 'Rent', nepaliLabel: '', currentYear: 40_000, previousYear: 0 },
  ];
  data.fixedAssets.push({
    ...data.fixedAssets[0],
    id: 'sw',
    name: 'Software',
    block: 'Block E (Intangibles)',
    ratePercent: 20,
    openingBalance: 10_000,
  });
  data.capital = { ...data.capital, previousYearCapital: 510_000 }; // the software was there last year too
  data.d3 = { currentInvestments: 20_000, employeeBenefitsPayable: 5_000, currentProvisions: 3_000 };
  data.finance = { ...data.finance, interestOnLoan: 4_000, bankCharges: 1_000 };
  data.currentLiabilities = { ...data.currentLiabilities, shortTermLoan: 30_000, bankOverdraft: 12_000 };
  // Balance it: profit falls by interest + charges (5,000) and rises by software net of amortisation;
  // cash takes the difference.
  const r = calculateAuditReport(data);
  data.currentAssets = { ...data.currentAssets, cashAndBank: data.currentAssets.cashAndBank + r.balanceDifferenceCurrent * (r.totalLiabilitiesAndEquityCurrent > r.totalAssetsCurrent ? 1 : -1) };
  return data;
}

describe('NFRS statements', () => {
  it('balances, and agrees with the report totals', () => {
    const data = makeD3Audit();
    const { report, sofp } = build(data);
    expect(report.isBalancedCurrent).toBe(true);
    expect(row(sofp, 'Total Assets').current).toBeCloseTo(row(sofp, 'Total Equity and Liabilities').current!, 2);
    expect(row(sofp, 'Total Equity').current).toBeCloseTo(report.totalEquityCurrent, 2);
    expect(row(sofp, 'Intangible Assets').current).toBe(8_000);
    expect(row(sofp, 'Investments').current).toBe(20_000);
    expect(row(sofp, 'Loans and Borrowings').note).toBe('3.9'); // non-current
    expect(row(sofp, 'Loans and Borrowings').current).toBe(0);
    expect(sofp.filter((r) => r.label === 'Loans and Borrowings')[1].current).toBe(30_000); // current: short-term loan (Note 3.10)
    expect(row(sofp, 'Trade and Other Payables').current).toBe(92_000); // includes the 12,000 bank overdraft (Note 3.11)
    expect(row(sofp, 'Employee Benefits').note).toBe('3.22'); // optional lines appear when used
    expect(sofp.some((r) => r.label === 'Investment Property')).toBe(false);
  });

  it('groups expenses as the NFRS income statement does and lands on the same profit', () => {
    const { report, income } = build(makeD3Audit());
    expect(row(income, 'Direct Expenses').current).toBe(550_000);
    expect(row(income, 'Salary').current).toBe(60_000);
    expect(row(income, 'Interest Expenses').current).toBe(4_000);
    expect(row(income, 'Depreciation and Amortisation Expenses').current).toBe(52_000);
    expect(row(income, 'Administrative Expenses').current).toBe(41_000); // rent + bank charges
    expect(row(income, 'Profit Before Tax').current).toBe(report.profitBeforeTaxCurrent);
    expect(row(income, 'Net Profit For the Year').current).toBe(report.netProfitAfterTaxCurrent);
    expect(row(income, 'Total Income').current! - row(income, 'Total Expenses').current!).toBeCloseTo(report.profitBeforeTaxCurrent, 2);
  });

  it('builds the cash flow from the balance sheet and ends at its cash, same total as the D2 layout', () => {
    const data = makeD3Audit();
    const { report, cf } = build(data);
    expect(cf.current.isReconciled).toBe(true);
    expect(cf.current.netIncrease).toBeCloseTo(report.cashFlow.current.totalCashFlow, 2);
    expect(cf.current.amortisation).toBe(2_000);
    expect(cf.current.interestExpense + cf.current.interestPaid).toBe(0);
    expect(cf.current.shortTermBorrowings).toBe(30_000);
    // As in the NFRS cash flow sheet: current investments sit in the current-assets change,
    // current loans in the current-liabilities change, and last year's tax liability is the tax paid.
    expect(cf.current.investmentsLoansDeposits).toBe(0);
    expect(cf.current.receivablesChange).toBe(f0(data).receivables.previous - f0(data).receivables.current - 20_000);
    expect(cf.current.incomeTaxPaid).toBe(-f0(data).incomeTax.previous);
    expect(cf.current.operating - cf.current.cashGenerated).toBeCloseTo(cf.current.shortTermBorrowings + cf.current.interestPaid + cf.current.incomeTaxPaid, 2);
    expect(cf.current.financing).toBe(cf.current.equityIssued + cf.current.nonCurrentBorrowings + cf.current.dividendsPaid);
    expect(cf.current.saleOfPpe).toBe(0);
    expect(cf.current.provisionsChange).toBe(8_000);
    expect(cf.current.dividendsPaid).toBe(-50_000);
  });

  it('takes the previous-year cash flow from the typed figures', () => {
    const data = makeBalancedAudit();
    data.cashFlowInputs = {
      previousYearReceivablesChange: -10_000,
      previousYearInventoriesChange: -15_000,
      previousYearPayablesChange: 4_000,
      previousYearCapitalChange: 100_000,
      previousYearOpeningCash: 121_000,
    };
    const { cf } = build(data);
    expect(cf.previous.cashGenerated).toBe(-21_000);
    expect(cf.previous.netIncrease).toBe(79_000);
    expect(cf.previous.closingCash).toBe(200_000);
    expect(cf.previous.isReconciled).toBe(true);
  });

  it('adds the cash flow sections up in the printed layout', () => {
    const data = makeD3Audit();
    const { cf } = build(data);
    const rows = d3CashFlowRows(cf);
    const val = (label: string) => row(rows, label).current!;
    // Parts 1 and 2 of operating each end in an unlabelled subtotal, as in the sample layout.
    const subtotals = rows.filter((r) => r.label === '' && r.style === 'subtotal');
    expect(subtotals).toHaveLength(2);
    const sumBetween = (from: string, to: number) => {
      const start = rows.findIndex((r) => r.label === from);
      return rows.slice(start, to).reduce((sum, r) => sum + (r.style === 'line' ? r.current ?? 0 : 0), 0);
    };
    expect(sumBetween('1. Profit/(Loss) Before Income Tax', rows.indexOf(subtotals[0]))).toBeCloseTo(subtotals[0].current!, 2);
    expect(subtotals[0].current! + subtotals[1].current!).toBeCloseTo(val('Net Cash Flow From Operational Activities (1+2)'), 2);
    expect(sumBetween('Increase / Decrease in Current Assets', rows.indexOf(subtotals[1]))).toBeCloseTo(subtotals[1].current!, 2);
    const investingLines = ['Interest Income after TDS', 'Sales of Fixed Assets', 'Purchase of Fixed Assets', 'Increase or Decrease in Loan or Deposits', 'Others'];
    expect(investingLines.reduce((sum, l) => sum + val(l), 0)).toBeCloseTo(val('Net Cash Flow From Investing Activities'), 2);
    const financingLines = ['Contribution of Capital', 'Increase / Decrease Loan', 'Dividend Paid', 'Interest Expenses'];
    expect(financingLines.reduce((sum, l) => sum + row(rows.slice(rows.findIndex((r) => r.label === 'C. Cash Flow From Financing Activities')), l).current!, 0)).toBeCloseTo(
      val('Net Cash Flow From Financing Activities'),
      2
    );
    expect(val('Less: Income Tax Paid')).toBeLessThanOrEqual(0);
    expect(val('Opening Balance of Cash & Bank Balance') + val('Increase / Decrease in Net Cash Flow (A+B+C)')).toBeCloseTo(
      val('Closing Balance of Cash & Bank Balance'),
      2
    );
    expect(val('Closing Balance of Cash & Bank Balance')).toBeCloseTo(cf.current.closingCash, 2);
  });

  it('shows the changes in equity from opening to closing, both years', () => {
    const data = makeD3Audit();
    const { report, f } = build(data);
    const current = d3EquityRows(data, report, f, 'current');
    expect(current[0].label).toBe('Opening Balance');
    expect(current[0].total).toBeCloseTo(report.totalEquityPrevious, 2);
    expect(current.at(-1)!.total).toBeCloseTo(report.totalEquityCurrent, 2);
    const restated = current.find((r) => r.label === 'Restated Balance')!;
    const movements = current.slice(3, -1).reduce((s, r) => s + r.total, 0);
    expect(restated.total + movements).toBeCloseTo(current.at(-1)!.total, 2);
    const previous = d3EquityRows(data, report, f, 'previous');
    expect(previous.at(-1)!.shareCapital).toBeCloseTo(report.totalProprietorFundPrevious, 2);
    expect(previous.at(-1)!.retainedEarnings).toBeCloseTo(report.reservesBuiltUpPrevious, 2);
  });

  it('prints optional notes only when they are used, and every note total ties to its statement line', () => {
    const data = makeD3Audit();
    const { report, f, sofp, income } = build(data);
    const notes = d3Notes(data, report, f);
    const ids = notes.map((n) => n.id);
    expect(ids.slice(0, 16)).toEqual(['3.3', '3.4', '3.5', '3.6', '3.7', '3.8', '3.9', '3.10', '3.11', '3.12', '3.13', '3.14', '3.15', '3.16', '3.17', '3.18']);
    expect(ids).toContain('3.22');
    expect(ids).not.toContain('3.19');
    const totalOf = (id: string) => notes.find((n) => n.id === id)!.rows.at(-1)!.current;
    const byNote = (rows: { note?: string; current?: number }[], id: string) => rows.find((r) => r.note === id)!.current;
    // (3.4 ends at cost of goods sold; its closing stock line is the balance sheet's inventories.)
    expect(notes.find((n) => n.id === '3.4')!.rows.find((r) => r.label === 'Less: Closing Stock')!.current).toBe(byNote(sofp, '3.4'));
    for (const id of ['3.3', '3.5', '3.6', '3.7', '3.8', '3.9', '3.10', '3.11', '3.12']) {
      if (byNote(sofp, id) !== undefined) expect(totalOf(id)).toBeCloseTo(byNote(sofp, id)!, 2);
    }
    for (const id of ['3.13', '3.14', '3.15', '3.16', '3.17', '3.18']) expect(totalOf(id)).toBeCloseTo(byNote(income, id)!, 2);
    expect(totalOf('3.4')).toBe(report.cogsCurrent);
    // Purchase On VAT is total purchase less local transportation (shown on its own line).
    const note34 = notes.find((n) => n.id === '3.4')!.rows;
    const p34 = note34.find((r) => r.label === 'Add: Purchase On VAT')!;
    expect(p34.current).toBeCloseTo(report.purchasesCurrent - (data.trading.localTransportation || 0), 2);
    expect(p34.previous).toBeCloseTo(report.purchasesPrevious - (data.trading.previousYearLocalTransportation || 0), 2);
    // Cost of goods available = opening stock + purchase on VAT + local transportation (+ wages).
    const v34 = (label: string, y: 'current' | 'previous' = 'current') => note34.find((r) => r.label === label)?.[y] ?? 0;
    for (const y of ['current', 'previous'] as const) {
      expect(v34('Opening Stock', y) + v34('Add: Purchase On VAT', y) + v34('Add: Local Transportation Charges', y) + v34('Add: Direct Wages', y)).toBeCloseTo(
        v34('Cost of Goods Available', y),
        2
      );
    }
  });
});

describe('NFRS roll-forward', () => {
  it("rebuilds last year's NFRS cash flow from the carried-forward figures", async () => {
    const { rollForwardToNextYear } = await import('./rollForward');
    const data = makeD3Audit();
    const { cf } = build(data);
    const next = rollForwardToNextYear(data, calculateAuditReport(data));
    expect(next.d3?.previousYearCurrentInvestments).toBe(20_000);
    expect(next.d3?.currentInvestments).toBe(0);
    const { cf: nextCf } = build(next);
    expect(nextCf.previous.operating).toBeCloseTo(cf.current.operating, 2);
    expect(nextCf.previous.investing).toBeCloseTo(cf.current.investing, 2);
    expect(nextCf.previous.financing).toBeCloseTo(cf.current.financing, 2);
    expect(nextCf.previous.isReconciled).toBe(true);
  });
});

describe('NFRS sample audit', () => {
  it('balances in both years and both cash flows end at the balance-sheet cash', async () => {
    const { SAMPLE_D3_MICRO_ENTITY } = await import('../data/sampleAudits');
    const { runAuditChecks } = await import('./auditChecks');
    const data = SAMPLE_D3_MICRO_ENTITY;
    const { report, sofp, cf } = build(data);
    expect(report.isBalancedCurrent).toBe(true);
    expect(report.isBalancedPrevious).toBe(true);
    expect(row(sofp, 'Total Assets').current).toBeCloseTo(row(sofp, 'Total Equity and Liabilities').current!, 2);
    expect(row(sofp, 'Total Assets').previous).toBeCloseTo(row(sofp, 'Total Equity and Liabilities').previous!, 2);
    expect(cf.current.isReconciled && cf.previous.isReconciled).toBe(true);
    expect(report.cashFlow.current.isReconciled && report.cashFlow.previous.isReconciled).toBe(true);
    const failing = runAuditChecks(data, report).filter((c) => !c.ok).map((c) => c.id);
    expect(failing).toEqual([]);
  });
});

describe('demand loan', () => {
  it('shows on its own line in Note 3.10 and is part of current loans, the balance and the cash flow', () => {
    const data = makeD3Audit();
    const before = build(data);
    // Borrowed this year as a demand loan and paid into the bank; last year's demand loan is typed too.
    data.currentLiabilities = { ...data.currentLiabilities, demandLoan: 50_000, previousYearDemandLoan: 20_000 };
    data.currentAssets = { ...data.currentAssets, cashAndBank: (data.currentAssets.cashAndBank || 0) + 50_000, previousYearCashAndBank: (data.currentAssets.previousYearCashAndBank || 0) + 20_000 };
    const { report, f, sofp, cf } = build(data);
    const notes = d3Notes(data, report, f);
    const n310 = notes.find((n) => n.id === '3.10')!.rows;
    const at = (label: string) => n310.find((r) => r.label === label)!;
    expect(at('Demand Loan').current).toBe(50_000);
    expect(at('Demand Loan').previous).toBe(20_000);
    expect(at('Bank (Short Term Loan)').current).toBe(data.currentLiabilities.shortTermLoan);
    expect(n310.at(-1)!.current).toBe((data.currentLiabilities.shortTermLoan || 0) + 50_000);
    expect(sofp.find((r) => r.note === '3.10')!.current).toBe(n310.at(-1)!.current);
    expect(report.totalCurrentLiabilitiesCurrent - before.report.totalCurrentLiabilitiesCurrent).toBeCloseTo(50_000, 2);
    expect(report.isBalancedCurrent).toBe(before.report.isBalancedCurrent);
    expect(report.isBalancedPrevious).toBe(before.report.isBalancedPrevious);
    expect(cf.current.shortTermBorrowings - before.cf.current.shortTermBorrowings).toBeCloseTo(30_000, 2);
    expect(cf.current.isReconciled).toBe(before.cf.current.isReconciled);
  });
});

describe('previous year non-VAT sales', () => {
  it('splits last year sales in Note 3.13 without changing the total', () => {
    const data = makeD3Audit();
    const before = build(data);
    data.trading = { ...data.trading, previousYearVatFreeSales: 40_000 };
    const { report, f } = build(data);
    const n313 = d3Notes(data, report, f).find((n) => n.id === '3.13')!.rows;
    const at = (label: string) => n313.find((r) => r.label === label)!;
    expect(at('Non VAT Sales').previous).toBe(40_000);
    expect(at('Sales').previous).toBeCloseTo(f.revenue.previous - 40_000, 2);
    expect(n313.at(-1)!.previous).toBeCloseTo(before.f.revenue.previous, 2);
    expect(report.profitBeforeTaxPrevious).toBeCloseTo(before.report.profitBeforeTaxPrevious, 2);
  });

  it('flags non-VAT sales above total sales', async () => {
    const { runAuditChecks } = await import('./auditChecks');
    const data = makeD3Audit();
    data.trading = { ...data.trading, previousYearVatFreeSales: (data.trading.previousYearSales || 0) + 1_000 };
    const failing = runAuditChecks(data, calculateAuditReport(data)).filter((c) => !c.ok).map((c) => c.id);
    expect(failing).toContain('previous-non-vat-exceeds-sales');
  });
});

describe('bank overdraft and short-term loan', () => {
  it('puts the overdraft in Note 3.11 and the short-term loan in Note 3.10', () => {
    const data = makeD3Audit();
    const { report, f, sofp } = build(data);
    const notes = d3Notes(data, report, f);
    const n310 = notes.find((n) => n.id === '3.10')!.rows;
    const n311 = notes.find((n) => n.id === '3.11')!.rows;
    expect(n310.find((r) => r.label === 'Bank (Short Term Loan)')!.current).toBe(30_000);
    expect(n311.find((r) => r.label === 'Bank Over Draft')!.current).toBe(12_000);
    expect(n311.at(-1)!.current).toBeCloseTo(sofp.find((r) => r.note === '3.11')!.current!, 2);
    expect(report.isBalancedCurrent).toBe(true);
  });

  it('enters current-year Salary, Transportation and House Rent TDS in Note 3.11', () => {
    const data = makeD3Audit();
    data.currentLiabilities = { ...data.currentLiabilities, salaryTdsPayable: 1_100, tdsOnTransportationPayable: 220, tdsOnHouseRentPayable: 330 };
    const { report, f } = build(data);
    const n311 = d3Notes(data, report, f).find((n) => n.id === '3.11')!.rows;
    const at = (label: string) => n311.find((r) => r.label === label)!.current;
    expect([at('Salary TDS Payable'), at('TDS on Transportation'), at('House Rent TDS Payable')]).toEqual([1_100, 220, 330]);
  });
});

describe('policy 2.2.4 rates of depreciation', () => {
  it('lists every asset type at the Income Tax Act block rate, whatever assets the client has', () => {
    expect(NFRS_DEPRECIATION_RATES.map((r) => `${r.name} ${r.rate}`)).toEqual([
      'Building 5',
      'Plant and Machinery 15',
      'Furniture and Fixtures 25',
      'Office Equipment 25',
      'Motor Vehicles 20',
      'Computer Accessories 25',
      'Other Assets 15',
    ]);
  });
});
