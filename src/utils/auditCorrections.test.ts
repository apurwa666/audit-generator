import { describe, expect, it } from 'vitest';
import { calculateAuditReport, calculateFixedAssetAmounts, getAdditionPeriods, getFixedAssetAdditions } from './auditCalculations';
import { assessmentYear, taxComputationRows } from './taxComputation';
import { runAuditChecks } from './auditChecks';
import { makeBalancedAudit, withVatMonths } from '../test/auditFixture';
import { FixedAssetItem } from '../types/audit';

const asset = (over: Partial<FixedAssetItem>): FixedAssetItem => ({
  id: 'a',
  name: 'Computer',
  nepaliName: '',
  block: 'Block B (25% - Furniture, Computers)',
  ratePercent: 25,
  openingBalance: 0,
  additionsFirstHalf: 0,
  additionsSecondHalf: 0,
  additionsThirdHalf: 0,
  totalAdditions: 0,
  disposalsDuringYear: 0,
  previousYearNetValue: 0,
  ...over,
});

describe('depreciation by addition period (Income Tax Act, Schedule 2)', () => {
  it('charges the full rate up to Poush, 2/3 in Magh–Chaitra and 1/3 in Baishakh–Ashadh', () => {
    const a = asset({ openingBalance: 100_000, additionsFirstHalf: 30_000, additionsSecondHalf: 30_000, additionsThirdHalf: 30_000, totalAdditions: 90_000 });
    const c = calculateFixedAssetAmounts(a);
    // 25% of (100,000 + 30,000 + 20,000 + 10,000) = 40,000
    expect(c.depreciation).toBeCloseTo(40_000, 2);
    expect(c.depreciationBase).toBe(190_000);
    expect(c.netBookValue).toBeCloseTo(150_000, 2);
  });

  it('treats an older total-only addition as a Shrawan–Poush addition', () => {
    const a = asset({ openingBalance: 100_000, totalAdditions: 20_000 });
    expect(getAdditionPeriods(a)).toEqual({ first: 20_000, second: 0, third: 0 });
    expect(getFixedAssetAdditions(a)).toBe(20_000);
    expect(calculateFixedAssetAmounts(a).depreciation).toBe(30_000);
  });

  it('takes disposals off the full-rate part', () => {
    const a = asset({ openingBalance: 100_000, additionsThirdHalf: 30_000, totalAdditions: 30_000, disposalsDuringYear: 40_000 });
    // 25% of (100,000 − 40,000 + 10,000) = 17,500
    expect(calculateFixedAssetAmounts(a).depreciation).toBeCloseTo(17_500, 2);
  });
});

describe('tax computation rows', () => {
  it('count other income once and add down to the taxable income in both columns', () => {
    const data = makeBalancedAudit();
    data.otherIncome = { ...data.otherIncome, bankInterest: 12_000, miscellaneousIncome: 8_000 };
    data.finance = { ...data.finance, interestOnLoan: 50_000, disallowedInterestSec14: 20_000, bankCharges: 3_000 };
    data.priorYearLossAdjustment = { current: 10_000, previousYear: 0 };
    data.taxSettings.donationSec12 = 5_000;
    const report = calculateAuditReport(data);
    const rows = taxComputationRows(data, report);
    const gross = rows.find((r) => r.kind === 'subtotal')!;
    expect(gross.accounts).toBe(report.salesCurrent + 20_000);
    const sumTo = (col: 'accounts' | 'tax', untilLabel: string) => {
      let total = 0;
      for (const r of rows) {
        if (r.label === untilLabel) return total;
        if (r.kind === 'add') total += r[col];
        if (r.kind === 'less') total -= r[col];
      }
      return total;
    };
    const taxable = rows.at(-1)!;
    expect(sumTo('accounts', taxable.label) + 0).toBeCloseTo(report.profitForTheYearCurrent, 2);
    expect(sumTo('tax', taxable.label)).toBeCloseTo(report.taxableIncomeCurrent, 2);
    expect(taxable.tax).toBe(report.taxableIncomeCurrent);
  });
});

describe('assessment year', () => {
  it('is the year after the income year', () => {
    expect(assessmentYear('2081/82')).toBe('2082/83');
    expect(assessmentYear('2099/00')).toBe('2100/01');
    expect(assessmentYear('')).toBe('');
  });
});

describe('purchases on the trading account', () => {
  it('are the purchases used in cost of goods sold, from the VAT Rec when that is switched on', () => {
    const data = withVatMonths(makeBalancedAudit(), 100_000, 40_000);
    data.trading.useVatRegisterTotals = true;
    data.trading.purchases = 0;
    const r = calculateAuditReport(data);
    expect(r.purchasesCurrent).toBe(r.totalTaxablePurchaseVatRec + r.totalVatFreePurchaseVatRec);
    expect(r.cogsCurrent).toBeCloseTo(
      (data.trading.openingStock || 0) + r.purchasesCurrent + (data.trading.localTransportation || 0) + (data.trading.directWages || 0) - (data.trading.closingStock || 0),
      2
    );
  });
});

describe('Schedule 6 payables', () => {
  it('leave out employee benefits and current provisions, which the balance sheet prints on their own line', () => {
    const data = makeBalancedAudit();
    data.d3 = { ...(data.d3 ?? {}), employeeBenefitsPayable: 7_000, currentProvisions: 3_000 };
    const r = calculateAuditReport(data);
    expect(r.schedule6PayablesCurrent).toBe(r.totalPayablesCurrent - 10_000);
    // The printed lines add up to the total current liabilities.
    expect(r.schedule6PayablesCurrent + 10_000 + r.calculatedTaxLiabilityCurrent).toBeCloseTo(r.totalCurrentLiabilitiesCurrent, 2);
  });
});

describe('sales from the VAT Rec', () => {
  it('are used even when every sale is VAT-free', () => {
    const data = makeBalancedAudit();
    data.trading.useVatRegisterTotals = true;
    data.vatReconciliation = data.vatReconciliation.map((m) => ({ ...m, taxableSales: 0, discountedSales: 10_000 }));
    expect(calculateAuditReport(data).salesCurrent).toBe(120_000);
  });
});

describe('disposal check', () => {
  it('flags a disposal larger than the asset', () => {
    const data = makeBalancedAudit();
    data.fixedAssets = [asset({ id: 'x', openingBalance: 50_000, disposalsDuringYear: 80_000 })];
    const failed = runAuditChecks(data, calculateAuditReport(data)).filter((c) => !c.ok).map((c) => c.id);
    expect(failed).toContain('disposal-exceeds-asset-x');
  });
});
