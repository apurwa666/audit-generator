import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { runAuditChecks } from './auditChecks';
import { rollForwardToNextYear } from './rollForward';
import { makeBalancedAudit } from '../test/auditFixture';
import { AuditData } from '../types/audit';

const check = (data: AuditData, id: string) => runAuditChecks(data, calculateAuditReport(data)).find((c) => c.id === id);

describe('cash flow statement, this year', () => {
  it('works the hand-worked audit out from the balance sheet and ends at its cash', () => {
    const cf = calculateAuditReport(makeBalancedAudit()).cashFlow.current;
    expect(cf.profitBeforeTax).toBe(300_000);
    expect(cf.depreciation).toBe(50_000);
    expect(cf.beforeWorkingCapital).toBe(350_000);
    // Current assets without cash: stock 100,000 → stock 150,000 + debtors 100,000
    expect(cf.currentAssetsChange).toBe(-150_000);
    expect(cf.currentLiabilitiesChange).toBe(80_000);
    expect(cf.workingCapitalTotal).toBe(-70_000);
    expect(cf.taxPaid).toBe(-0);
    expect(cf.operating).toBe(280_000);
    expect(cf.investing).toBe(0);
    expect(cf.withdrawals).toBe(-50_000);
    expect(cf.financing).toBe(-50_000);
    expect(cf.totalCashFlow).toBe(230_000);
    expect(cf.openingCash).toBe(200_000);
    expect(cf.closingCash).toBe(430_000);
    expect(cf.isReconciled).toBe(true);
  });

  it('leaves the tax provision out of the liabilities change and shows tax paid in brackets', () => {
    const data = makeBalancedAudit();
    data.taxSettings = { ...data.taxSettings, taxRateType: 'manual', manualTaxProvision: 30_000 };
    data.cashFlowInputs = { taxPaid: 12_000 };
    const r = calculateAuditReport(data);
    expect(r.totalPayablesCurrent).toBe(80_000);
    expect(r.cashFlow.current.currentLiabilitiesChange).toBe(80_000);
    expect(r.cashFlow.current.taxPaid).toBe(-12_000);
    expect(r.cashFlow.current.operating).toBe(268_000);
  });

  it('counts the overdraft as a liability change, not again as a loan', () => {
    const data = makeBalancedAudit();
    data.currentLiabilities = { ...data.currentLiabilities, bankOverdraft: 40_000 };
    data.currentAssets = { ...data.currentAssets, cashAndBank: 470_000 };
    const cf = calculateAuditReport(data).cashFlow.current;
    expect(cf.currentLiabilitiesChange).toBe(120_000);
    expect(cf.loanChange).toBe(0);
    expect(cf.isReconciled).toBe(true);
  });

  it('flags a cash flow that does not end at the balance-sheet cash', () => {
    expect(check(makeBalancedAudit(), 'cash-flow-current')?.ok).toBe(true);
    const data = makeBalancedAudit();
    data.cashFlowInputs = { taxPaid: 5_000 };
    const c = check(data, 'cash-flow-current');
    expect(c?.ok).toBe(false);
    expect(c?.tab).toBe('cashFlow');
  });
});

describe('cash flow statement, previous year', () => {
  it('uses the typed figures and the previous year’s profit', () => {
    const data = makeBalancedAudit();
    data.cashFlowInputs = {
      previousYearCurrentAssetsChange: -20_000,
      previousYearCurrentLiabilitiesChange: 5_000,
      previousYearTaxPaid: 1_000,
      previousYearPurchaseOfFixedAssets: 10_000,
      previousYearCapitalChange: 100_000,
      previousYearOpeningCash: 126_000,
    };
    const r = calculateAuditReport(data);
    const cf = r.cashFlow.previous;
    expect(cf.workingCapitalTotal).toBe(-15_000);
    expect(cf.taxPaid).toBe(-1_000);
    expect(cf.operating).toBe(-16_000);
    expect(cf.purchaseOfFixedAssets).toBe(-10_000);
    expect(cf.financing).toBe(100_000);
    expect(cf.totalCashFlow).toBe(74_000);
    expect(cf.closingCash).toBe(200_000);
    expect(cf.isReconciled).toBe(true);
    expect(check(data, 'cash-flow-previous')?.ok).toBe(true);
  });

  it('falls back to the previous year’s additional investment for the capital line', () => {
    const data = makeBalancedAudit();
    data.capital = { ...data.capital, previousYearAdditional: 75_000 };
    expect(calculateAuditReport(data).cashFlow.previous.capitalChange).toBe(75_000);
  });

  it('does not check the previous year until something is typed for it', () => {
    expect(check(makeBalancedAudit(), 'cash-flow-previous')).toBeUndefined();
  });
});

describe('loss adjustment of previous year', () => {
  it('comes off profit before tax, and tax is worked out on what is left', () => {
    const data = makeBalancedAudit();
    data.taxSettings = { ...data.taxSettings, taxRateType: 'corporate_25' };
    data.priorYearLossAdjustment = { current: 100_000, previousYear: 4_000 };
    const r = calculateAuditReport(data);
    expect(r.profitBeforeTaxCurrent).toBe(300_000);
    expect(r.profitForTheYearCurrent).toBe(200_000);
    expect(r.calculatedTaxLiabilityCurrent).toBe(50_000);
    expect(r.netProfitAfterTaxCurrent).toBe(150_000);
    expect(r.profitForTheYearPrevious).toBe(-4_000);
    // The cash flow still starts from profit before tax.
    expect(r.cashFlow.current.profitBeforeTax).toBe(300_000);
  });
});

describe('Start next fiscal year carries the cash flow', () => {
  it('moves this year’s figures into the previous-year column, which then ends at last year’s cash', () => {
    const data = makeBalancedAudit();
    data.cashFlowInputs = { investment: -1_000, taxPaid: 0 };
    data.currentAssets = { ...data.currentAssets, cashAndBank: 429_000 };
    data.priorYearLossAdjustment = { current: 0, previousYear: 0 };
    const report = calculateAuditReport(data);
    const next = rollForwardToNextYear(data, report);

    expect(next.cashFlowInputs?.taxPaid).toBeUndefined();
    expect(next.cashFlowInputs?.investment).toBeUndefined();
    expect(next.cashFlowInputs?.previousYearInvestment).toBe(-1_000);
    expect(next.cashFlowInputs?.previousYearCurrentAssetsChange).toBe(-150_000);
    expect(next.cashFlowInputs?.previousYearOpeningCash).toBe(200_000);
    expect(next.priorYearLossAdjustment).toEqual({ current: 0, previousYear: 0 });

    const previous = calculateAuditReport(next).cashFlow.previous;
    expect(previous.totalCashFlow).toBe(report.cashFlow.current.totalCashFlow);
    expect(previous.closingCash).toBe(429_000);
    expect(previous.isReconciled).toBe(true);
  });
});

describe('balance sheet groupings', () => {
  it('puts VAT receivable and advance tax in Debtors (Schedule 5), and keeps loans & advances separate', () => {
    const data = makeBalancedAudit();
    data.currentAssets = { ...data.currentAssets, advanceIncomeTax: 5_000, vatReceivable: 2_000, loansAndAdvances: 9_000 };
    const r = calculateAuditReport(data);
    expect(r.totalReceivablesCurrent).toBe(107_000);
    expect(r.totalCurrentAssetsCurrent).toBe(430_000 + 150_000 + 107_000 + 9_000);
  });
});
