import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { failedChecks, runAuditChecks } from './auditChecks';
import { nextFiscalYear, rollForwardToNextYear } from './rollForward';
import { makeBalancedAudit, withVatMonths } from '../test/auditFixture';
import { AuditData } from '../types/audit';

describe('nextFiscalYear', () => {
  it('keeps the way the year is written', () => {
    expect(nextFiscalYear('2081/82')).toBe('2082/83');
    expect(nextFiscalYear('2081/082')).toBe('2082/083');
    expect(nextFiscalYear('२०८१/८२')).toBe('2082/83');
    expect(nextFiscalYear('2098/99')).toBe('2099/00');
  });

  it('returns empty text for something that is not a fiscal year', () => {
    expect(nextFiscalYear('')).toBe('');
    expect(nextFiscalYear('next year')).toBe('');
  });
});

describe('rollForwardToNextYear', () => {
  /** A year with tax, drawings, extra capital, a fixed-asset addition and a loan, all balanced. */
  const closingYear = (): AuditData => {
    const data = makeBalancedAudit();
    data.taxSettings.taxRateType = 'corporate_25'; // tax 75,000 → a liability, still balanced
    data.capital.additionalInvestment = 40_000;
    data.nonCurrentLiabilities.longTermBankLoans = 100_000;
    data.currentAssets.cashAndBank += 140_000; // the extra capital and the loan sit in the bank
    data.otherIncome.bankInterest = 5_000;
    data.currentAssets.cashAndBank += 5_000;
    return data;
  };

  const old = closingYear();
  const oldReport = calculateAuditReport(old);
  const next = rollForwardToNextYear(old, oldReport);
  const nextReport = calculateAuditReport(next);

  it('starts from a balanced year', () => {
    expect(oldReport.isBalancedCurrent).toBe(true);
    expect(oldReport.calculatedTaxLiabilityCurrent).toBe(76_250);
  });

  it('moves to the next fiscal year', () => {
    expect(next.client.currentFiscalYear).toBe('2082/83');
    expect(next.client.previousFiscalYear).toBe('2081/82');
    expect(next.client.reportingPeriodEnd.startsWith('2083-03-')).toBe(true);
    expect(next.auditor.udinNumber).toBe('');
  });

  it('carries closing figures into next year’s openings', () => {
    expect(next.capital.openingCapital).toBe(oldReport.totalProprietorFundCurrent);
    expect(next.reserves.openingSurplus).toBe(oldReport.closingReservesAndSurplusCurrent);
    expect(next.trading.openingStock).toBe(150_000);
    expect(next.fixedAssets[0].openingBalance).toBe(150_000);
  });

  it('reproduces this year in the previous-year column, so it balances', () => {
    expect(nextReport.profitBeforeTaxPrevious).toBeCloseTo(oldReport.profitBeforeTaxCurrent, 6);
    expect(nextReport.netProfitAfterTaxPrevious).toBeCloseTo(oldReport.netProfitAfterTaxCurrent, 6);
    expect(nextReport.closingReservesAndSurplusPrevious).toBeCloseTo(oldReport.closingReservesAndSurplusCurrent, 6);
    expect(nextReport.totalAssetsPrevious).toBeCloseTo(oldReport.totalAssetsCurrent, 6);
    expect(nextReport.totalLiabilitiesAndEquityPrevious).toBeCloseTo(oldReport.totalLiabilitiesAndEquityCurrent, 6);
    expect(nextReport.isBalancedPrevious).toBe(true);
  });

  it('clears the figures that belong to one year only', () => {
    expect(next.trading.sales).toBe(0);
    expect(next.trading.closingStock).toBe(0);
    expect(next.adminExpenses[0].currentYear).toBe(0);
    expect(next.adminExpenses[0].previousYear).toBe(100_000);
    expect(next.capital.withdrawalsDrawings).toBe(0);
    expect(next.currentAssets.cashAndBank).toBe(0);
    expect(next.vatReconciliation.every((m) => m.taxableSales === 0)).toBe(true);
  });

  it('leaves no opening-balance check failing', () => {
    const failing = failedChecks(runAuditChecks(next, nextReport)).map((c) => c.id);
    for (const id of ['bs-previous', 'opening-stock', 'opening-capital', 'opening-surplus', 'fixed-asset-opening']) {
      expect(failing).not.toContain(id);
    }
  });

  it('carries the VAT left after payments as the Ashadh balance, waiting to be confirmed', () => {
    // Each month 3,900 payable, 3,000 paid → 10,800 still payable at year end.
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_000);
    const rolled = rollForwardToNextYear(data, calculateAuditReport(data));
    expect(rolled.vatOpeningBalance).toEqual({ amount: -10_800, status: 'pending' });
  });

  it('carries a VAT payable on the balance sheet into the previous-year VAT payable', () => {
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_000);
    data.currentAssets.useVatRegisterReceivable = true;
    data.currentAssets.cashAndBank += 10_800; // keep it balanced: the unpaid VAT is now a liability
    const report = calculateAuditReport(data);
    expect(report.isBalancedCurrent).toBe(true);
    const rolled = rollForwardToNextYear(data, report);
    expect(rolled.currentAssets.previousYearVatReceivable).toBe(0);
    expect(rolled.currentLiabilities.previousYearVatPayable).toBe(10_800);
    expect(calculateAuditReport(rolled).isBalancedPrevious).toBe(true);
  });

  it('opens the daybook with last year’s closing bank and cash', () => {
    const data = makeBalancedAudit();
    data.daybook!.initialFiscalYearOpeningBank = 1_000;
    data.daybook!.months[0].entries.push({
      id: 'e1',
      day: 1,
      date: '2081/04/01',
      voucherNo: 'RV-1',
      particulars: 'Sales',
      lf: '-',
      receipts: 2_500,
      payments: 0,
      paymentMode: 'bank',
      remarks: '',
    });
    const rolled = rollForwardToNextYear(data, calculateAuditReport(data));
    expect(rolled.daybook?.initialFiscalYearOpeningBank).toBe(3_500);
    expect(rolled.daybook?.months.every((m) => m.entries.every((e) => !e.receipts && !e.payments))).toBe(true);
  });

  it('includes the outstanding payable in the carried VAT balance and resets it', () => {
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_000); // 10,800 payable after payments
    data.vatOutstandingPayable = -15_000; // turns it into a 4,200 receivable
    data.currentAssets.useVatRegisterReceivable = true;
    const rolled = rollForwardToNextYear(data, calculateAuditReport(data));
    expect(rolled.vatOpeningBalance).toEqual({ amount: 4_200, status: 'pending' });
    expect(rolled.currentAssets.previousYearVatReceivable).toBe(4_200);
    expect(rolled.vatOutstandingPayable).toBe(0);
  });

  it('carries each asset’s depreciation into last year’s depreciation', () => {
    const data = makeBalancedAudit();
    const rolled = rollForwardToNextYear(data, calculateAuditReport(data));
    expect(rolled.fixedAssets[0].previousYearDepreciation).toBe(50_000); // 200,000 @ 25%
    const r = calculateAuditReport(rolled);
    expect(r.totalDepreciationPrevious).toBe(50_000);
    expect(r.totalFixedAssetsNetBlockPrevious).toBe(150_000); // = new opening WDV
  });
});
