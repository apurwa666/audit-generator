import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { d3CashFlow, d3EquityRows, d3FinancialPositionRows, d3IncomeRows, d3Notes, getD3Figures } from './d3Statements';
import { makeBalancedAudit } from '../test/auditFixture';
import { AuditData } from '../types/audit';

const build = (data: AuditData) => {
  const report = calculateAuditReport(data);
  const f = getD3Figures(data, report);
  return { report, f, sofp: d3FinancialPositionRows(f), income: d3IncomeRows(f, report), cf: d3CashFlow(data, report, f) };
};
const row = (rows: { label: string; current?: number; previous?: number }[], label: string) => {
  const r = rows.find((x) => x.label === label);
  if (!r) throw new Error(`no row ${label}`);
  return r;
};

/** A busier audit: every D3-only balance, an overdraft, interest, intangibles and an employee expense. */
function makeD3Audit(): AuditData {
  const data = makeBalancedAudit();
  data.auditTemplateType = 'D3';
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
  data.d3 = { currentInvestments: 20_000, employeeBenefitsPayable: 5_000, nonCurrentProvisions: 3_000 };
  data.finance = { ...data.finance, interestOnLoan: 4_000, bankCharges: 1_000 };
  data.currentLiabilities = { ...data.currentLiabilities, bankOverdraft: 30_000 };
  // Balance it: profit falls by interest + charges (5,000) and rises by software net of amortisation;
  // cash takes the difference.
  const r = calculateAuditReport(data);
  data.currentAssets = { ...data.currentAssets, cashAndBank: data.currentAssets.cashAndBank + r.balanceDifferenceCurrent * (r.totalLiabilitiesAndEquityCurrent > r.totalAssetsCurrent ? 1 : -1) };
  return data;
}

describe('D3 statements', () => {
  it('balances, and agrees with the report totals', () => {
    const data = makeD3Audit();
    const { report, sofp } = build(data);
    expect(report.isBalancedCurrent).toBe(true);
    expect(row(sofp, 'Total Assets').current).toBeCloseTo(row(sofp, 'Total Equity & Liabilities').current!, 2);
    expect(row(sofp, 'Total Equity').current).toBeCloseTo(report.totalEquityCurrent, 2);
    expect(row(sofp, 'Intangible Assets').current).toBe(8_000);
    expect(row(sofp, 'Investments').current).toBe(20_000);
    expect(row(sofp, 'Loans & Borrowings').current).toBe(0); // non-current
    expect(sofp.filter((r) => r.label === 'Loans & Borrowings')[1].current).toBe(30_000); // current: overdraft
    expect(row(sofp, 'Trade & Other Payables').current).toBe(80_000);
  });

  it('groups expenses by nature and lands on the same profit', () => {
    const { report, income } = build(makeD3Audit());
    expect(row(income, 'Material Consumed Expenses').current).toBe(550_000);
    expect(row(income, 'Employee Benefit Expenses').current).toBe(60_000);
    expect(row(income, 'Interest Expenses').current).toBe(4_000);
    expect(row(income, 'Depreciation & Amortisation Expenses').current).toBe(52_000);
    expect(row(income, 'Other Expenditure').current).toBe(41_000); // rent + bank charges
    expect(row(income, 'Net Profit/(Losses) Before Taxation').current).toBe(report.profitBeforeTaxCurrent);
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
    expect(cf.current.saleProceeds).toBe(-20_000); // investments bought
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

  it('shows the changes in equity from opening to closing', () => {
    const data = makeD3Audit();
    const { report, f } = build(data);
    const rows = d3EquityRows(data, report, f, 'start', 'end');
    expect(rows[0].total).toBeCloseTo(report.totalEquityPrevious, 2);
    expect(rows[rows.length - 1].total).toBeCloseTo(report.totalEquityCurrent, 2);
    const movements = rows.slice(1, -1).reduce((s, r) => s + r.total, 0);
    expect(rows[0].total + movements).toBeCloseTo(rows[rows.length - 1].total, 2);
  });

  it('prints optional notes only when they are used, and every note total ties to its statement line', () => {
    const data = makeD3Audit();
    const { report, f, sofp } = build(data);
    const notes = d3Notes(data, report, f);
    const ids = notes.map((n) => n.id);
    expect(ids).toContain('3.3');
    expect(ids).not.toContain('3.10');
    const totalOf = (id: string) => notes.find((n) => n.id === id)!.rows.at(-1)!.current;
    expect(totalOf('3.5')).toBe(row(sofp, 'Trade & Other Receivables').current);
    expect(totalOf('3.12')).toBe(row(sofp, 'Trade & Other Payables').current);
    expect(totalOf('3.4')).toBe(report.cogsCurrent);
  });
});

describe('D3 roll-forward', () => {
  it("rebuilds last year's D3 cash flow from the carried-forward figures", async () => {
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

describe('D3 sample audit', () => {
  it('balances in both years and both cash flows end at the balance-sheet cash', async () => {
    const { SAMPLE_D3_MICRO_ENTITY } = await import('../data/sampleAudits');
    const { runAuditChecks } = await import('./auditChecks');
    const data = SAMPLE_D3_MICRO_ENTITY;
    const { report, sofp, cf } = build(data);
    expect(report.isBalancedCurrent).toBe(true);
    expect(report.isBalancedPrevious).toBe(true);
    expect(row(sofp, 'Total Assets').current).toBeCloseTo(row(sofp, 'Total Equity & Liabilities').current!, 2);
    expect(row(sofp, 'Total Assets').previous).toBeCloseTo(row(sofp, 'Total Equity & Liabilities').previous!, 2);
    expect(cf.current.isReconciled && cf.previous.isReconciled).toBe(true);
    expect(report.cashFlow.current.isReconciled && report.cashFlow.previous.isReconciled).toBe(true);
    const failing = runAuditChecks(data, report).filter((c) => !c.ok).map((c) => c.id);
    expect(failing).toEqual([]);
  });
});
