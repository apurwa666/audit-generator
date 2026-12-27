import { describe, expect, it } from 'vitest';
import {
  calculateAuditReport,
  calculateFixedAssetAmounts,
  getPreviousYearFixedAssetAmounts,
  calculateVatRunningPayable,
  getConfirmedVatOpening,
  getSalesVat,
  getSuggestedVatOpening,
  vatOn,
} from './auditCalculations';
import { makeBalancedAudit, withVatMonths } from '../test/auditFixture';

describe('VAT at 13%', () => {
  it('works out VAT from the taxable value and rounds to the paisa', () => {
    expect(vatOn(100_000)).toBe(13_000);
    expect(vatOn(4_355_931)).toBe(566_271.03);
    expect(vatOn(undefined)).toBe(0);
  });

  it('ignores a stale stored VAT figure', () => {
    const month = { ...makeBalancedAudit().vatReconciliation[0], taxableSales: 50_000, salesVat: 999 };
    expect(getSalesVat(month)).toBe(6_500);
  });

  it('runs the payable column: previous balance + sales VAT − purchase VAT', () => {
    const records = withVatMonths(makeBalancedAudit(), 100_000, 40_000).vatReconciliation.slice(0, 3);
    // Each month: 13,000 − 5,200 = 7,800, starting from an opening of 10,000.
    expect(calculateVatRunningPayable(records, 10_000)).toEqual([17_800, 25_600, 33_400]);
  });

  it('includes Thap Ghat adjustments', () => {
    const [month] = makeBalancedAudit().vatReconciliation;
    const records = [{ ...month, taxableSales: 10_000, thapGhatSalesVat: 200, taxablePurchase: 0, thapGhatPurchaseVat: 50 }];
    expect(calculateVatRunningPayable(records)).toEqual([1_450]); // (1,300 + 200) − (0 + 50)
  });

  it('carries the previous Ashadh balance only once confirmed', () => {
    const data = makeBalancedAudit();
    data.currentAssets.previousYearVatReceivable = 7_000;
    expect(getSuggestedVatOpening(data)).toBe(7_000);
    expect(getConfirmedVatOpening(data)).toBe(0);

    data.vatOpeningBalance = { amount: -2_500, status: 'confirmed' };
    expect(getSuggestedVatOpening(data)).toBe(-2_500);
    expect(getConfirmedVatOpening(data)).toBe(-2_500);
  });
});

describe('fixed assets', () => {
  it('depreciates opening + additions − disposals at the block rate', () => {
    const asset = { ...makeBalancedAudit().fixedAssets[0], openingBalance: 100_000, totalAdditions: 20_000, disposalsDuringYear: 10_000 };
    expect(calculateFixedAssetAmounts(asset)).toEqual({
      additions: 20_000,
      depreciationBase: 110_000,
      depreciation: 27_500,
      netBookValue: 82_500,
    });
  });

  it('adds the three half-year additions when no total is given', () => {
    const asset = {
      ...makeBalancedAudit().fixedAssets[0],
      totalAdditions: 0,
      additionsFirstHalf: 1_000,
      additionsSecondHalf: 2_000,
      additionsThirdHalf: 3_000,
    };
    expect(calculateFixedAssetAmounts(asset).additions).toBe(6_000);
  });
});

describe('calculateAuditReport on the hand-worked audit', () => {
  const report = calculateAuditReport(makeBalancedAudit());

  it('works out trading, profit and loss', () => {
    expect(report.costOfGoodsAvailableCurrent).toBe(700_000);
    expect(report.cogsCurrent).toBe(550_000);
    expect(report.grossProfitCurrent).toBe(450_000);
    expect(report.grossProfitMarginPercent).toBe(45);
    expect(report.totalDepreciationCurrent).toBe(50_000);
    expect(report.profitBeforeTaxCurrent).toBe(300_000);
    expect(report.calculatedTaxLiabilityCurrent).toBe(0);
    expect(report.netProfitAfterTaxCurrent).toBe(300_000);
  });

  it('works out equity and the balance sheet, and balances', () => {
    expect(report.closingReservesAndSurplusCurrent).toBe(250_000);
    expect(report.totalEquityCurrent).toBe(750_000);
    expect(report.totalFixedAssetsNetBlockCurrent).toBe(150_000);
    expect(report.totalCurrentAssetsCurrent).toBe(680_000);
    expect(report.totalCurrentLiabilitiesCurrent).toBe(80_000);
    expect(report.totalAssetsCurrent).toBe(750_000);
    expect(report.isBalancedCurrent).toBe(true);
    expect(report.balanceDifferenceCurrent).toBe(0);
  });

  it('reports the difference when it does not balance', () => {
    const data = makeBalancedAudit();
    data.currentAssets.cashAndBank = 400_000;
    const r = calculateAuditReport(data);
    expect(r.isBalancedCurrent).toBe(false);
    expect(r.balanceDifferenceCurrent).toBe(30_000);
  });

  it('takes sales and purchases from the VAT Rec when asked to', () => {
    const data = withVatMonths(makeBalancedAudit(), 50_000, 30_000);
    data.trading.useVatRegisterTotals = true;
    const r = calculateAuditReport(data);
    expect(r.totalTaxableSalesVatRec).toBe(600_000);
    expect(r.totalSalesVatRec).toBe(78_000);
    expect(r.totalPurchaseVatRec).toBe(46_800);
    expect(r.grossProfitCurrent).toBe(600_000 - (100_000 + 360_000 - 150_000));
  });
});

describe('income tax', () => {
  const taxFor = (pbtExtra: number, settings: Partial<ReturnType<typeof makeBalancedAudit>['taxSettings']>) => {
    const data = makeBalancedAudit();
    // Raise profit before tax from 300,000 by adding sales; stock and expenses stay the same.
    data.trading.sales += pbtExtra;
    data.taxSettings = { ...data.taxSettings, ...settings };
    return calculateAuditReport(data).calculatedTaxLiabilityCurrent;
  };

  it('applies the individual slab: 0 / 10% / 20% / 30%', () => {
    // 1,200,000: 500k @0 + 200k @10% + 300k @20% + 200k @30% = 20,000 + 60,000 + 60,000
    expect(taxFor(900_000, { taxRateType: 'proprietorship_slab', maritalStatus: 'individual' })).toBeCloseTo(140_000, 6);
  });

  it('applies the couple slab', () => {
    // 1,200,000: 600k @0 + 200k @10% + 300k @20% + 100k @30% = 20,000 + 60,000 + 30,000
    expect(taxFor(900_000, { taxRateType: 'proprietorship_slab', maritalStatus: 'couple' })).toBeCloseTo(110_000, 6);
  });

  it('applies 36% and 39% at the top of the slab', () => {
    // 6,000,000 individual: 20,000 + 60,000 + 300,000 (1M–2M @30%) + 1,080,000 (2M–5M @36%) + 390,000 (above 5M @39%)
    expect(taxFor(5_700_000, { taxRateType: 'proprietorship_slab', maritalStatus: 'individual' })).toBeCloseTo(1_850_000, 6);
  });

  it('applies flat corporate rates and a manual provision', () => {
    expect(taxFor(0, { taxRateType: 'corporate_25' })).toBe(75_000);
    expect(taxFor(0, { taxRateType: 'corporate_20' })).toBe(60_000);
    expect(taxFor(0, { taxRateType: 'manual', manualTaxProvision: 12_345 })).toBe(12_345);
  });

  it('adds back Section 14 disallowed interest and deducts Section 12 donations', () => {
    const data = makeBalancedAudit();
    data.taxSettings.taxRateType = 'corporate_25';
    data.finance.interestOnLoan = 50_000; // profit before tax falls to 250,000
    data.finance.disallowedInterestSec14 = 40_000;
    data.taxSettings.donationSec12 = 20_000;
    const r = calculateAuditReport(data);
    // Adjusted taxable income 290,000; the donation is limited to 5% of it (14,500).
    expect(r.adjustedTaxableIncomeCurrent).toBe(290_000);
    expect(r.donationAllowedCurrent).toBe(14_500);
    expect(r.taxableIncomeCurrent).toBe(275_500);
    expect(r.calculatedTaxLiabilityCurrent).toBe(275_500 * 0.25);
  });

  it('limits the Section 14 add-back to the interest charged and the donation to Rs. 1,00,000', () => {
    const data = makeBalancedAudit();
    data.taxSettings.taxRateType = 'corporate_25';
    data.trading.sales = (data.trading.sales || 0) + 5_000_000; // a large profit, so 5% is above 1,00,000
    data.finance.interestOnLoan = 10_000;
    data.finance.disallowedInterestSec14 = 40_000; // more than was charged
    data.taxSettings.donationSec12 = 500_000;
    const r = calculateAuditReport(data);
    expect(r.adjustedTaxableIncomeCurrent).toBe(r.profitForTheYearCurrent + 10_000);
    expect(r.donationAllowedCurrent).toBe(100_000);
  });

  it('keeps the balance sheet balanced when tax is provided', () => {
    const data = makeBalancedAudit();
    data.taxSettings.taxRateType = 'corporate_25';
    const r = calculateAuditReport(data);
    expect(r.calculatedTaxLiabilityCurrent).toBe(75_000);
    expect(r.isBalancedCurrent).toBe(true);
  });
});

describe('previous-year comparatives', () => {
  it('uses last year’s depreciation, tax provision and drawings', () => {
    const data = makeBalancedAudit();
    data.fixedAssets[0].previousYearDepreciation = 30_000;
    data.trading.previousYearSales = 800_000;
    data.trading.previousYearPurchases = 500_000;
    data.reserves.previousYearOpeningSurplus = 10_000;
    data.previousYear = { depreciation: 0, taxProvision: 20_000, drawings: 15_000 };

    const r = calculateAuditReport(data);
    expect(r.totalDepreciationPrevious).toBe(30_000);
    expect(r.profitBeforeTaxPrevious).toBe(800_000 - 500_000 - 30_000);
    expect(r.calculatedTaxLiabilityPrevious).toBe(20_000);
    expect(r.netProfitAfterTaxPrevious).toBe(250_000);
    expect(r.reservesBuiltUpPrevious).toBe(10_000 + 250_000 - 15_000);
    // On the balance sheet, last year's reserve is this year's opening surplus.
    expect(r.closingReservesAndSurplusPrevious).toBe(data.reserves.openingSurplus);
    // Last year's tax provision is a liability in the comparative balance sheet.
    expect(r.totalCurrentLiabilitiesPrevious).toBe(20_000);
  });

  it('takes last year’s net block from this year’s opening WDV, and adds its depreciation for the base', () => {
    const data = makeBalancedAudit(); // furniture opens at 200,000
    data.fixedAssets[0].previousYearDepreciation = 50_000;
    const r = calculateAuditReport(data);
    expect(r.totalFixedAssetsNetBlockPrevious).toBe(200_000);
    expect(getPreviousYearFixedAssetAmounts(data.fixedAssets[0])).toEqual({ depreciationBase: 250_000, depreciation: 50_000, netBookValue: 200_000, ratePercent: 20 });
  });

  it('treats a missing previousYear block (older saves) as zero', () => {
    const data = makeBalancedAudit();
    delete data.previousYear;
    const r = calculateAuditReport(data);
    expect(r.totalDepreciationPrevious).toBe(0);
    expect(r.calculatedTaxLiabilityPrevious).toBe(0);
  });
});

describe('VAT year-end position with the outstanding payable', () => {
  // Each month 3,900 payable, 3,000 paid → 10,800 payable after payments.
  const base = () => {
    const d = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_000);
    d.currentAssets.useVatRegisterReceivable = true;
    return d;
  };

  it('adds the outstanding payable; a positive total is VAT payable', () => {
    const d = base();
    d.vatOutstandingPayable = 1_200;
    const r = calculateAuditReport(d);
    expect(r.vatPayableAfterPaymentsVatRec).toBeCloseTo(10_800, 2);
    expect(r.netVatPayableOrReceivableVatRec).toBeCloseTo(12_000, 2);
    expect(r.vatPayableCurrent).toBeCloseTo(12_000, 2);
    expect(r.vatReceivableCurrent).toBe(0);
  });

  it('a negative outstanding payable can turn it into a VAT receivable', () => {
    const d = base();
    d.vatOutstandingPayable = -15_000;
    const r = calculateAuditReport(d);
    expect(r.vatReceivableCurrent).toBeCloseTo(4_200, 2);
    expect(r.vatPayableCurrent).toBe(0);
  });

  it('uses the typed VAT payable when not synced, and counts last year’s payable', () => {
    const d = makeBalancedAudit();
    const before = calculateAuditReport(d);
    d.currentLiabilities.vatPayable = 5_000;
    d.currentLiabilities.previousYearVatPayable = 2_000;
    const r = calculateAuditReport(d);
    expect(r.totalCurrentLiabilitiesCurrent - before.totalCurrentLiabilitiesCurrent).toBeCloseTo(5_000, 2);
    expect(r.totalCurrentLiabilitiesPrevious - before.totalCurrentLiabilitiesPrevious).toBeCloseTo(2_000, 2);
  });
});
