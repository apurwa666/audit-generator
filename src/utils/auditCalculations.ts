import { AuditData, CalculatedReport, CashFlowYear, FixedAssetItem, VatMonthRecord } from '../types/audit';

export interface FixedAssetCalculation {
  additions: number;
  depreciationBase: number;
  depreciation: number;
  netBookValue: number;
}

/**
 * Additions by the period they were made in (Income Tax Act 2058, Schedule 2): Shrawan–Poush,
 * Magh–Chaitra and Baishakh–Ashadh. An older save with only a total and no split counts it
 * as a Shrawan–Poush addition.
 */
export function getAdditionPeriods(asset: FixedAssetItem): { first: number; second: number; third: number } {
  const first = asset.additionsFirstHalf || 0;
  const second = asset.additionsSecondHalf || 0;
  const third = asset.additionsThirdHalf || 0;
  if (first || second || third) return { first, second, third };
  return { first: asset.totalAdditions || 0, second: 0, third: 0 };
}

/** Total additions for the year: the sum of the three periods. */
export function getFixedAssetAdditions(asset: AuditData['fixedAssets'][number]): number {
  const { first, second, third } = getAdditionPeriods(asset);
  return first + second + third;
}

/**
 * Last year's figures for one asset. Last year closed at this year's opening WDV, and the
 * depreciation charged last year is typed per asset, so the base was their sum.
 */
export function getPreviousYearFixedAssetAmounts(asset: FixedAssetItem) {
  const netBookValue = asset.openingBalance || 0;
  const depreciation = asset.previousYearDepreciation || 0;
  const depreciationBase = netBookValue + depreciation;
  // Last year's rate, worked out from the typed depreciation (null when there is nothing to show).
  const ratePercent = depreciationBase > 0 && depreciation > 0
    ? Math.round((depreciation / depreciationBase) * 10000) / 100
    : null;
  return { depreciationBase, depreciation, netBookValue, ratePercent };
}

export function calculateFixedAssetAmounts(
  asset: AuditData['fixedAssets'][number]
): FixedAssetCalculation {
  const additions = getFixedAssetAdditions(asset);
  const { first, second, third } = getAdditionPeriods(asset);
  const depreciationBase = Math.max(
    0,
    (asset.openingBalance || 0) + additions - (asset.disposalsDuringYear || 0)
  );
  // Income Tax Act 2058, Schedule 2: additions in Magh–Chaitra get 2/3 of the year's rate and
  // additions in Baishakh–Ashadh 1/3; the opening balance and Shrawan–Poush additions get the full rate.
  const chargeableBase = Math.max(
    0,
    (asset.openingBalance || 0) - (asset.disposalsDuringYear || 0) + first + (second * 2) / 3 + third / 3
  );
  const depreciation = (chargeableBase * (asset.ratePercent || 0)) / 100;

  return {
    additions,
    depreciationBase,
    depreciation,
    netBookValue: depreciationBase - depreciation,
  };
}

/** VAT rate in Nepal (मूल्य अभिवृद्धि कर ऐन, २०५२). VAT in the reconciliation is always this rate. */
export const VAT_RATE = 0.13;

const roundToPaisa = (n: number) => Math.round(n * 100) / 100;

/** VAT on a taxable amount, rounded to the paisa. */
export const vatOn = (taxableValue: number | undefined) => roundToPaisa((taxableValue || 0) * VAT_RATE);

/** Sales VAT of a month: always 13% of taxable sales, whatever an older save stored. */
export const getSalesVat = (m: VatMonthRecord) => vatOn(m.taxableSales);

/** Purchase VAT of a month: always 13% of taxable purchases, whatever an older save stored. */
export const getPurchaseVat = (m: VatMonthRecord) => vatOn(m.taxablePurchase);

/**
 * Payable column of the VAT reconciliation, month by month:
 *   payable = previous month's payable (with its sign) + (purchase VAT − sales VAT)
 * Purchase VAT includes Thap Ghat purchase VAT; sales VAT includes Thap Ghat sales VAT.
 * The first month (Shrawan) starts from the previous fiscal year's Ashadh closing balance
 * (`opening`), which only counts once the user has confirmed it — see getConfirmedVatOpening.
 */
export function calculateVatRunningPayable(records: VatMonthRecord[], opening = 0): number[] {
  let running = Math.round((opening || 0) * 100) / 100;
  return records.map((m) => {
    const purchaseVat = getPurchaseVat(m) + (m.thapGhatPurchaseVat || 0);
    const salesVat = getSalesVat(m) + (m.thapGhatSalesVat || 0);
    running = Math.round((running + salesVat - purchaseVat) * 100) / 100;
    return running;
  });
}

/**
 * Suggested previous-year Ashadh closing balance: the saved value if the user has touched it,
 * otherwise last year's VAT receivable from the balance sheet (same sign convention:
 * positive = credit carried forward, negative = payable).
 */
export function getSuggestedVatOpening(data: AuditData): number {
  if (data.vatOpeningBalance) return data.vatOpeningBalance.amount || 0;
  return data.currentAssets.previousYearVatReceivable || 0;
}

/** Opening balance that actually feeds Shrawan: only a confirmed figure is carried forward. */
export function getConfirmedVatOpening(data: AuditData): number {
  return data.vatOpeningBalance?.status === 'confirmed' ? data.vatOpeningBalance.amount || 0 : 0;
}

export function calculateAuditReport(data: AuditData): CalculatedReport {
  // 1. VAT Reconciliation Totals
  const totalTaxableSalesVatRec = data.vatReconciliation.reduce((sum, m) => sum + (m.taxableSales || 0), 0);
  const totalDiscountedSalesVatRec = data.vatReconciliation.reduce(
    (sum, m) => sum + (m.discountedSales !== undefined ? m.discountedSales : (m.vatFreeSales || 0)),
    0
  );
  const totalVatFreeSalesVatRec = totalDiscountedSalesVatRec;
  const totalSalesVatRec = data.vatReconciliation.reduce((sum, m) => sum + getSalesVat(m), 0);
  const totalThapGhatSalesVatRec = data.vatReconciliation.reduce((sum, m) => sum + (m.thapGhatSalesVat || 0), 0);

  const totalTaxablePurchaseVatRec = data.vatReconciliation.reduce((sum, m) => sum + (m.taxablePurchase || 0), 0);
  const totalDiscountedPurchaseVatRec = data.vatReconciliation.reduce(
    (sum, m) => sum + (m.discountedPurchase !== undefined ? m.discountedPurchase : (m.vatFreePurchase || 0)),
    0
  );
  const totalVatFreePurchaseVatRec = totalDiscountedPurchaseVatRec;
  const totalPurchaseVatRec = data.vatReconciliation.reduce((sum, m) => sum + getPurchaseVat(m), 0);
  const totalThapGhatPurchaseVatRec = data.vatReconciliation.reduce((sum, m) => sum + (m.thapGhatPurchaseVat || 0), 0);
  const totalVatPaidVatRec = data.vatReconciliation.reduce((sum, m) => sum + (m.vatPaidToBank || 0), 0);
  // Closing balance of the running Payable column (Ashadh), not a sum of the running balances.
  const vatOpening = getConfirmedVatOpening(data);
  const vatRunningPayable = calculateVatRunningPayable(data.vatReconciliation, vatOpening);
  const totalPayableVatRec = vatRunningPayable.length ? vatRunningPayable[vatRunningPayable.length - 1] : vatOpening;
  const totalThapGhatVat = data.vatReconciliation.reduce((sum, m) => sum + (m.thapGhatVat || 0), 0);

  const vatPayableAfterPaymentsVatRec =
    (totalSalesVatRec + totalThapGhatSalesVatRec) -
    (totalPurchaseVatRec + totalThapGhatPurchaseVatRec) -
    vatOpening -
    totalVatPaidVatRec +
    totalThapGhatVat;
  // Year-end position: payable after payments plus the outstanding payable typed in the VAT Rec.
  const netVatPayableOrReceivableVatRec =
    Math.round((vatPayableAfterPaymentsVatRec + (data.vatOutstandingPayable || 0)) * 100) / 100;

  // Effective Sales and Purchases (auto-pull from VAT register if configured)
  const currentSales = data.trading.useVatRegisterTotals && totalTaxableSalesVatRec + totalVatFreeSalesVatRec > 0
    ? totalTaxableSalesVatRec + totalVatFreeSalesVatRec
    : (data.trading.sales || 0);

  const currentPurchases = data.trading.useVatRegisterTotals && totalTaxablePurchaseVatRec + totalVatFreePurchaseVatRec > 0
    ? totalTaxablePurchaseVatRec + totalVatFreePurchaseVatRec
    : (data.trading.purchases || 0);

  const previousSales = data.trading.previousYearSales || 0;
  const previousPurchases = data.trading.previousYearPurchases || 0;

  // 2. Fixed Assets & Depreciation (Schedule 3)
  let totalDepreciationCurrent = 0;
  let totalFixedAssetsNetBlockCurrent = 0;
  let totalDepreciationPrevious = 0;
  let totalFixedAssetsNetBlockPrevious = 0;

  data.fixedAssets.forEach((asset) => {
    const figures = calculateFixedAssetAmounts(asset);
    totalDepreciationCurrent += figures.depreciation;
    totalFixedAssetsNetBlockCurrent += figures.netBookValue;

    // Last year closed at this year's opening WDV; its depreciation is typed per asset.
    const previous = getPreviousYearFixedAssetAmounts(asset);
    totalFixedAssetsNetBlockPrevious += previous.netBookValue;
    totalDepreciationPrevious += previous.depreciation;
  });

  // 3. Trading & Cost of Goods Sold. Mirrors workbook: opening stock + purchases + direct costs - closing stock.\n  // Do not clamp COGS at zero: that hides inconsistent/negative stock movements which should be reviewed.
  const costOfGoodsAvailableCurrent =
    (data.trading.openingStock || 0) +
    currentPurchases +
    (data.trading.localTransportation || 0) +
    (data.trading.directWages || 0);

  const cogsCurrent = costOfGoodsAvailableCurrent - (data.trading.closingStock || 0);
  const grossProfitCurrent = currentSales - cogsCurrent;
  const grossProfitMarginPercent = currentSales > 0 ? (grossProfitCurrent / currentSales) * 100 : 0;

  const costOfGoodsAvailablePrevious =
    (data.trading.previousYearOpeningStock || 0) +
    previousPurchases +
    (data.trading.previousYearLocalTransportation || 0) +
    (data.trading.previousYearDirectWages || 0);

  const cogsPrevious = costOfGoodsAvailablePrevious - (data.trading.previousYearClosingStock || 0);
  const grossProfitPrevious = previousSales - cogsPrevious;

  // 4. Other Income & Administrative Expenses (Schedule 7)
  const totalOtherIncomeCurrent = (data.otherIncome.bankInterest || 0) + (data.otherIncome.miscellaneousIncome || 0);
  const totalOtherIncomePrevious = (data.otherIncome.previousYearBankInterest || 0) + (data.otherIncome.previousYearMiscellaneousIncome || 0);

  const totalIncomeCurrent = currentSales + totalOtherIncomeCurrent;
  const totalIncomePrevious = previousSales + totalOtherIncomePrevious;

  const totalAdminExpensesCurrent = data.adminExpenses.reduce((sum, item) => sum + (item.currentYear || 0), 0);
  const totalAdminExpensesPrevious = data.adminExpenses.reduce((sum, item) => sum + (item.previousYear || 0), 0);

  const operatingProfitCurrent = grossProfitCurrent + totalOtherIncomeCurrent - totalAdminExpensesCurrent;
  const operatingProfitPrevious = grossProfitPrevious + totalOtherIncomePrevious - totalAdminExpensesPrevious;

  const totalInterestAndChargesCurrent = (data.finance.interestOnLoan || 0) + (data.finance.bankCharges || 0);
  const totalInterestAndChargesPrevious = (data.finance.previousYearInterestOnLoan || 0) + (data.finance.previousYearBankCharges || 0);

  const profitBeforeTaxCurrent = operatingProfitCurrent - totalDepreciationCurrent - totalInterestAndChargesCurrent;
  const profitBeforeTaxPrevious = operatingProfitPrevious - totalDepreciationPrevious - totalInterestAndChargesPrevious;

  // Loss Adjustment of Previous Year, then profit for the year (tax is worked out on this).
  const lossAdjustmentCurrent = data.priorYearLossAdjustment?.current || 0;
  const lossAdjustmentPrevious = data.priorYearLossAdjustment?.previousYear || 0;
  const profitForTheYearCurrent = profitBeforeTaxCurrent - lossAdjustmentCurrent;
  const profitForTheYearPrevious = profitBeforeTaxPrevious - lossAdjustmentPrevious;

  // 5. Income Tax Calculation (Schedule 8 / Nepal Income Tax Act 2058)
  let calculatedTaxLiabilityCurrent = 0;
  // Last year's tax was computed under last year's rules; use the provision actually made.
  const calculatedTaxLiabilityPrevious = data.previousYear?.taxProvision || 0;

  // Taxable business income: add back interest disallowed under Section 14, then deduct donations.
  // Section 12: a donation is deductible up to the lower of Rs. 1,00,000 and 5% of adjusted taxable income.
  // (The disallowed amount cannot be more than the interest charged.)
  const adjustedTaxableIncomeCurrent =
    profitForTheYearCurrent + Math.min(data.finance.disallowedInterestSec14 || 0, data.finance.interestOnLoan || 0);
  const donationAllowedCurrent = Math.max(
    0,
    Math.min(data.taxSettings.donationSec12 || 0, 100000, Math.max(0, adjustedTaxableIncomeCurrent) * 0.05)
  );
  const taxableBusinessIncome = Math.max(0, adjustedTaxableIncomeCurrent - donationAllowedCurrent);

  if (data.taxSettings.taxRateType === 'manual') {
    calculatedTaxLiabilityCurrent = data.taxSettings.manualTaxProvision || 0;
  } else if (data.taxSettings.taxRateType === 'corporate_25') {
    calculatedTaxLiabilityCurrent = taxableBusinessIncome > 0 ? taxableBusinessIncome * 0.25 : 0;
  } else if (data.taxSettings.taxRateType === 'corporate_20') {
    calculatedTaxLiabilityCurrent = taxableBusinessIncome > 0 ? taxableBusinessIncome * 0.20 : 0;
  } else {
    // Standard Nepal Income Tax Slabs for Proprietorship / Natural Person (As reflected in sample D3):
    // Couple slab: 0 to 600,000: 0%
    // 600,000 to 800,000: 10% (Rs. 20,000)
    // 800,000 to 1,100,000: 20% (Rs. 60,000)
    // 1,100,000 to 2,000,000: 30% (Rs. 270,000)
    // 2,000,000 to 5,000,000: 36%
    // Above 5,000,000: 39%
    const isCouple = data.taxSettings.maritalStatus === 'couple';
    const firstThreshold = isCouple ? 600000 : 500000;
    const secondThreshold = isCouple ? 800000 : 700000;
    const thirdThreshold = isCouple ? 1100000 : 1000000;
    const fourthThreshold = 2000000;
    const fifthThreshold = 5000000;

    let income = taxableBusinessIncome;
    let tax = 0;

    if (income > 0) {
      if (income <= firstThreshold) {
        tax = 0; // Sole proprietorship business income exemption under basic slab
      } else {
        // First tier is 0
        income -= firstThreshold;

        // Second tier (e.g. 200k @ 10%)
        const tier2Range = secondThreshold - firstThreshold;
        const tier2Taxable = Math.min(income, tier2Range);
        tax += tier2Taxable * 0.10;
        income -= tier2Taxable;

        if (income > 0) {
          // Third tier (e.g. 300k @ 20%)
          const tier3Range = thirdThreshold - secondThreshold;
          const tier3Taxable = Math.min(income, tier3Range);
          tax += tier3Taxable * 0.20;
          income -= tier3Taxable;
        }

        if (income > 0) {
          // Fourth tier (up to 2M @ 30%)
          const tier4Range = fourthThreshold - thirdThreshold;
          const tier4Taxable = Math.min(income, tier4Range);
          tax += tier4Taxable * 0.30;
          income -= tier4Taxable;
        }

        if (income > 0) {
          // Fifth tier (2M to 5M @ 36%)
          const tier5Range = fifthThreshold - fourthThreshold;
          const tier5Taxable = Math.min(income, tier5Range);
          tax += tier5Taxable * 0.36;
          income -= tier5Taxable;
        }

        if (income > 0) {
          // Above 5M @ 39%
          tax += income * 0.39;
        }
      }
    }
    calculatedTaxLiabilityCurrent = tax;
  }

  const advanceTaxPaidCurrent = data.currentAssets.advanceIncomeTax || 0;
  const netTaxPayableOrRefundableCurrent = calculatedTaxLiabilityCurrent - advanceTaxPaidCurrent;

  // 6. Net Profit After Tax
  const netProfitAfterTaxCurrent = profitForTheYearCurrent - calculatedTaxLiabilityCurrent;
  const netProfitAfterTaxPrevious = profitForTheYearPrevious - calculatedTaxLiabilityPrevious;

  // 7. Reserves & Surplus (Schedule 2)
  const closingReservesAndSurplusCurrent =
    (data.reserves.openingSurplus || 0) +
    netProfitAfterTaxCurrent -
    (data.capital.withdrawalsDrawings || 0);

  // Last year's closing reserve on the balance sheet is this year's opening surplus.
  const closingReservesAndSurplusPrevious = data.reserves.openingSurplus || 0;
  // The same figure built up from last year's figures, for Schedule 2 and the cross-check.
  const reservesBuiltUpPrevious =
    (data.reserves.previousYearOpeningSurplus || 0) +
    netProfitAfterTaxPrevious -
    (data.previousYear?.drawings || 0);

  // 8. Capital & Equity (Schedule 1)
  const totalProprietorFundCurrent =
    (data.capital.openingCapital || 0) + (data.capital.additionalInvestment || 0);

  const totalProprietorFundPrevious =
    (data.capital.previousYearCapital || 0) + (data.capital.previousYearAdditional || 0);

  const totalEquityCurrent = totalProprietorFundCurrent + closingReservesAndSurplusCurrent;
  const totalEquityPrevious = totalProprietorFundPrevious + closingReservesAndSurplusPrevious;

  // Balances only the D3 statements have their own lines for (0 unless entered).
  const d3 = data.d3 ?? {};

  // 9. Current Assets (Schedule 4, 5, etc.)
  // Synced with the VAT Rec: a negative position is a receivable, a positive one a payable.
  const vatSynced = data.currentAssets.useVatRegisterReceivable;
  const effectiveVatReceivable = vatSynced
    ? Math.max(0, -netVatPayableOrReceivableVatRec)
    : (data.currentAssets.vatReceivable || 0);

  const totalCurrentAssetsCurrent =
    (data.currentAssets.cashAndBank || 0) +
    (data.trading.closingStock || 0) +
    (data.currentAssets.sundryDebtors || 0) +
    effectiveVatReceivable +
    (data.currentAssets.advanceIncomeTax || 0) +
    (data.currentAssets.loansAndAdvances || 0) +
    (d3.currentInvestments || 0);

  const totalCurrentAssetsPrevious =
    (data.currentAssets.previousYearCashAndBank || 0) +
    (data.trading.previousYearClosingStock || 0) +
    (data.currentAssets.previousYearSundryDebtors || 0) +
    (data.currentAssets.previousYearVatReceivable || 0) +
    (data.currentAssets.previousYearAdvanceIncomeTax || 0) +
    (data.currentAssets.previousYearLoansAndAdvances || 0) +
    (d3.previousYearCurrentInvestments || 0);

  // 10. Current Liabilities & Provisions (Schedule 6)
  const effectiveVatPayable = vatSynced
    ? Math.max(0, netVatPayableOrReceivableVatRec)
    : (data.currentLiabilities.vatPayable || 0);
  const vatPayablePrevious = data.currentLiabilities.previousYearVatPayable || 0;

  const totalCurrentLiabilitiesCurrent =
    (data.currentLiabilities.sundryCreditors || 0) +
    (data.currentLiabilities.bankOverdraft || 0) +
    (data.currentLiabilities.auditFeePayable || 0) +
    (data.currentLiabilities.tdsOnAuditFeePayable || 0) +
    (data.currentLiabilities.tdsOnHouseRentPayable || 0) +
    (data.currentLiabilities.tdsOnTransportationPayable || 0) +
    (data.currentLiabilities.salaryTdsPayable || 0) +
    (data.currentLiabilities.interestPayable || 0) +
    (data.currentLiabilities.otherPayables || 0) +
    effectiveVatPayable +
    (d3.employeeBenefitsPayable || 0) +
    (d3.currentProvisions || 0) +
    calculatedTaxLiabilityCurrent;

  const totalCurrentLiabilitiesPrevious =
    (data.currentLiabilities.previousYearSundryCreditors || 0) +
    (data.currentLiabilities.previousYearBankOverdraft || 0) +
    (data.currentLiabilities.previousYearAuditFeePayable || 0) +
    (data.currentLiabilities.previousYearTdsOnAuditFeePayable || 0) +
    (data.currentLiabilities.previousYearTdsOnHouseRentPayable || 0) +
    (data.currentLiabilities.previousYearTdsOnTransportationPayable || 0) +
    (data.currentLiabilities.previousYearSalaryTdsPayable || 0) +
    (data.currentLiabilities.previousYearInterestPayable || 0) +
    (data.currentLiabilities.previousYearOtherPayables || 0) +
    vatPayablePrevious +
    (d3.previousYearEmployeeBenefitsPayable || 0) +
    (d3.previousYearCurrentProvisions || 0) +
    calculatedTaxLiabilityPrevious;

  // Schedule 5 (Debtors on the balance sheet) and Schedule 6 (payables, without the tax provision).
  const totalReceivablesCurrent =
    (data.currentAssets.sundryDebtors || 0) + effectiveVatReceivable + (data.currentAssets.advanceIncomeTax || 0);
  const totalReceivablesPrevious =
    (data.currentAssets.previousYearSundryDebtors || 0) +
    (data.currentAssets.previousYearVatReceivable || 0) +
    (data.currentAssets.previousYearAdvanceIncomeTax || 0);
  const totalPayablesCurrent = totalCurrentLiabilitiesCurrent - calculatedTaxLiabilityCurrent;
  const totalPayablesPrevious = totalCurrentLiabilitiesPrevious - calculatedTaxLiabilityPrevious;
  // Schedule 6 itself: the payables without employee benefits and current provisions, which the
  // balance sheet prints on a line of their own.
  const schedule6PayablesCurrent = totalPayablesCurrent - (d3.employeeBenefitsPayable || 0) - (d3.currentProvisions || 0);
  const schedule6PayablesPrevious =
    totalPayablesPrevious - (d3.previousYearEmployeeBenefitsPayable || 0) - (d3.previousYearCurrentProvisions || 0);

  const netCurrentAssetsCurrent = totalCurrentAssetsCurrent - totalCurrentLiabilitiesCurrent;
  const netCurrentAssetsPrevious = totalCurrentAssetsPrevious - totalCurrentLiabilitiesPrevious;

  // 11. Non-Current Liabilities
  const totalNonCurrentLiabilitiesCurrent =
    (data.nonCurrentLiabilities.longTermBankLoans || 0) +
    (data.nonCurrentLiabilities.otherLongTermBorrowings || 0) +
    (d3.employeeBenefitLiabilities || 0) +
    (d3.nonCurrentProvisions || 0);

  const totalNonCurrentLiabilitiesPrevious =
    (data.nonCurrentLiabilities.previousYearLongTermBankLoans || 0) +
    (data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings || 0) +
    (d3.previousYearEmployeeBenefitLiabilities || 0) +
    (d3.previousYearNonCurrentProvisions || 0);

  // 12. Balance Sheet Totals & Verification
  // In Nepal Format (D2 & D3):
  // Capital & Liabilities = Total Equity + Non-Current Liabilities + (Current Liabilities if gross format)
  // or Net Assets Presentation: Total Capital & Liabilities = Total Equity + Non-Current Liabilities
  // Total Assets = Net Block + Net Current Assets
  // We compute both gross and net representations:
  const totalLiabilitiesAndEquityCurrent = totalEquityCurrent + totalNonCurrentLiabilitiesCurrent;
  const totalNonCurrentAssetsCurrent =
    totalFixedAssetsNetBlockCurrent + (d3.investmentProperty || 0) + (d3.nonCurrentReceivables || 0);
  const totalNonCurrentAssetsPrevious =
    totalFixedAssetsNetBlockPrevious + (d3.previousYearInvestmentProperty || 0) + (d3.previousYearNonCurrentReceivables || 0);
  const totalAssetsCurrent = totalNonCurrentAssetsCurrent + netCurrentAssetsCurrent;

  const totalLiabilitiesAndEquityPrevious = totalEquityPrevious + totalNonCurrentLiabilitiesPrevious;
  const totalAssetsPrevious = totalNonCurrentAssetsPrevious + netCurrentAssetsPrevious;

  const diffCurrent = Math.abs(totalLiabilitiesAndEquityCurrent - totalAssetsCurrent);
  const diffPrevious = Math.abs(totalLiabilitiesAndEquityPrevious - totalAssetsPrevious);

  const isBalancedCurrent = diffCurrent < 1.0; // within 1 rupee rounding
  const isBalancedPrevious = diffPrevious < 1.0;

  // 13. Cash Flow Statement Calculation (indirect method)
  // This year comes from the balance sheet; the previous year's changes are typed on the Cash Flow tab.
  // Cash is left out of the current-assets change, and the tax provision out of the liabilities change
  // (tax is shown as "Tax Paid"). The bank overdraft stays in the liabilities change.
  const cf = data.cashFlowInputs ?? {};
  const totalFixedAssetAdditions = data.fixedAssets.reduce((sum, asset) => sum + getFixedAssetAdditions(asset), 0);
  const totalFixedAssetDisposals = data.fixedAssets.reduce((sum, a) => sum + (a.disposalsDuringYear || 0), 0);

  const cashCurrent = data.currentAssets.cashAndBank || 0;
  const cashPrevious = data.currentAssets.previousYearCashAndBank || 0;

  const buildCashFlowYear = (y: {
    profitBeforeTax: number;
    depreciation: number;
    currentAssetsChange: number;
    currentLiabilitiesChange: number;
    otherCurrentAssetsChange: number;
    taxPaid: number;
    purchaseOfFixedAssets: number;
    saleOfFixedAssets: number;
    loansChange: number;
    depositsChange: number;
    investment: number;
    capitalChange: number;
    loanChange: number;
    withdrawals: number;
    openingCash: number;
    balanceSheetCash: number;
  }): CashFlowYear => {
    const beforeWorkingCapital = y.profitBeforeTax + y.depreciation;
    const workingCapitalTotal = y.currentAssetsChange + y.currentLiabilitiesChange + y.otherCurrentAssetsChange;
    const taxPaid = -Math.abs(y.taxPaid);
    const operating = beforeWorkingCapital + workingCapitalTotal + taxPaid;
    const purchaseOfFixedAssets = -Math.abs(y.purchaseOfFixedAssets);
    const saleOfFixedAssets = Math.abs(y.saleOfFixedAssets);
    const investing = purchaseOfFixedAssets + saleOfFixedAssets + y.loansChange + y.depositsChange + y.investment;
    const withdrawals = -Math.abs(y.withdrawals);
    const financing = y.capitalChange + y.loanChange + withdrawals;
    const totalCashFlow = operating + investing + financing;
    const closingCash = y.openingCash + totalCashFlow;
    const difference = Math.round((closingCash - y.balanceSheetCash) * 100) / 100;
    return {
      profitBeforeTax: y.profitBeforeTax,
      depreciation: y.depreciation,
      beforeWorkingCapital,
      currentAssetsChange: y.currentAssetsChange,
      currentLiabilitiesChange: y.currentLiabilitiesChange,
      otherCurrentAssetsChange: y.otherCurrentAssetsChange,
      workingCapitalTotal,
      taxPaid,
      operating,
      purchaseOfFixedAssets,
      saleOfFixedAssets,
      loansChange: y.loansChange,
      depositsChange: y.depositsChange,
      investment: y.investment,
      investing,
      capitalChange: y.capitalChange,
      loanChange: y.loanChange,
      withdrawals,
      financing,
      totalCashFlow,
      openingCash: y.openingCash,
      closingCash,
      balanceSheetCash: y.balanceSheetCash,
      difference,
      isReconciled: Math.abs(difference) < 2.0,
    };
  };

  const cashFlowCurrent = buildCashFlowYear({
    profitBeforeTax: profitBeforeTaxCurrent,
    depreciation: totalDepreciationCurrent,
    currentAssetsChange: (totalCurrentAssetsPrevious - cashPrevious) - (totalCurrentAssetsCurrent - cashCurrent),
    currentLiabilitiesChange: totalPayablesCurrent - totalPayablesPrevious,
    otherCurrentAssetsChange: cf.otherCurrentAssetsChange || 0,
    taxPaid: cf.taxPaid || 0,
    purchaseOfFixedAssets: totalFixedAssetAdditions,
    saleOfFixedAssets: totalFixedAssetDisposals,
    loansChange: cf.loansChange || 0,
    depositsChange: cf.depositsChange || 0,
    // Typed investments, plus any change in investment property and non-current receivables.
    investment:
      (cf.investment || 0) -
      ((d3.investmentProperty || 0) - (d3.previousYearInvestmentProperty || 0)) -
      ((d3.nonCurrentReceivables || 0) - (d3.previousYearNonCurrentReceivables || 0)),
    capitalChange: totalProprietorFundCurrent - totalProprietorFundPrevious,
    loanChange:
      ((data.nonCurrentLiabilities.longTermBankLoans || 0) + (data.nonCurrentLiabilities.otherLongTermBorrowings || 0)) -
      ((data.nonCurrentLiabilities.previousYearLongTermBankLoans || 0) + (data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings || 0)),
    withdrawals: data.capital.withdrawalsDrawings || 0,
    openingCash: cashPrevious,
    balanceSheetCash: cashCurrent,
  });

  const cashFlowPrevious = buildCashFlowYear({
    profitBeforeTax: profitBeforeTaxPrevious,
    depreciation: totalDepreciationPrevious,
    currentAssetsChange: cf.previousYearCurrentAssetsChange || 0,
    currentLiabilitiesChange: cf.previousYearCurrentLiabilitiesChange || 0,
    otherCurrentAssetsChange: cf.previousYearOtherCurrentAssetsChange || 0,
    taxPaid: cf.previousYearTaxPaid || 0,
    purchaseOfFixedAssets: cf.previousYearPurchaseOfFixedAssets || 0,
    saleOfFixedAssets: cf.previousYearSaleOfFixedAssets || 0,
    loansChange: cf.previousYearLoansChange || 0,
    depositsChange: cf.previousYearDepositsChange || 0,
    investment: cf.previousYearInvestment || 0,
    capitalChange: cf.previousYearCapitalChange ?? (data.capital.previousYearAdditional || 0),
    loanChange: cf.previousYearLoanChange || 0,
    withdrawals: data.previousYear?.drawings || 0,
    openingCash: cf.previousYearOpeningCash || 0,
    balanceSheetCash: cashPrevious,
  });

  return {
    cogsCurrent,
    cogsPrevious,
    costOfGoodsAvailableCurrent,
    costOfGoodsAvailablePrevious,
    grossProfitCurrent,
    grossProfitPrevious,
    grossProfitMarginPercent,

    salesCurrent: currentSales,
    salesPrevious: previousSales,
    purchasesCurrent: currentPurchases,
    purchasesPrevious: previousPurchases,
    totalIncomeCurrent,
    totalIncomePrevious,
    totalAdminExpensesCurrent,
    totalAdminExpensesPrevious,
    totalDepreciationCurrent,
    totalDepreciationPrevious,
    operatingProfitCurrent,
    operatingProfitPrevious,
    totalInterestAndChargesCurrent,
    totalInterestAndChargesPrevious,
    profitBeforeTaxCurrent,
    profitBeforeTaxPrevious,
    lossAdjustmentCurrent,
    lossAdjustmentPrevious,
    profitForTheYearCurrent,
    profitForTheYearPrevious,

    adjustedTaxableIncomeCurrent,
    donationAllowedCurrent,
    taxableIncomeCurrent: taxableBusinessIncome,
    calculatedTaxLiabilityCurrent,
    calculatedTaxLiabilityPrevious,
    advanceTaxPaidCurrent,
    netTaxPayableOrRefundableCurrent,

    netProfitAfterTaxCurrent,
    netProfitAfterTaxPrevious,

    totalProprietorFundCurrent,
    totalProprietorFundPrevious,
    closingReservesAndSurplusCurrent,
    closingReservesAndSurplusPrevious,
    reservesBuiltUpPrevious,
    totalEquityCurrent,
    totalEquityPrevious,

    totalFixedAssetsNetBlockCurrent,
    totalFixedAssetsNetBlockPrevious,

    totalCurrentAssetsCurrent,
    totalCurrentAssetsPrevious,
    totalCurrentLiabilitiesCurrent,
    totalCurrentLiabilitiesPrevious,
    netCurrentAssetsCurrent,
    netCurrentAssetsPrevious,
    totalNonCurrentAssetsCurrent,
    totalNonCurrentAssetsPrevious,
    totalReceivablesCurrent,
    totalReceivablesPrevious,
    totalPayablesCurrent,
    totalPayablesPrevious,
    schedule6PayablesCurrent,
    schedule6PayablesPrevious,

    totalNonCurrentLiabilitiesCurrent,
    totalNonCurrentLiabilitiesPrevious,

    totalLiabilitiesAndEquityCurrent,
    totalLiabilitiesAndEquityPrevious,
    totalAssetsCurrent,
    totalAssetsPrevious,
    isBalancedCurrent,
    isBalancedPrevious,
    balanceDifferenceCurrent: diffCurrent,
    balanceDifferencePrevious: diffPrevious,

    totalTaxableSalesVatRec,
    totalVatFreeSalesVatRec,
    totalDiscountedSalesVatRec,
    totalSalesVatRec,
    totalThapGhatSalesVatRec,
    totalTaxablePurchaseVatRec,
    totalVatFreePurchaseVatRec,
    totalDiscountedPurchaseVatRec,
    totalPurchaseVatRec,
    totalThapGhatPurchaseVatRec,
    totalVatPaidVatRec,
    totalPayableVatRec,
    vatPayableAfterPaymentsVatRec,
    netVatPayableOrReceivableVatRec,
    vatReceivableCurrent: effectiveVatReceivable,
    vatPayableCurrent: effectiveVatPayable,
    vatPayablePrevious,

    cashFlow: {
      cashFromOperations: cashFlowCurrent.operating,
      cashFromInvesting: cashFlowCurrent.investing,
      cashFromFinancing: cashFlowCurrent.financing,
      netChangeInCash: cashFlowCurrent.totalCashFlow,
      openingCash: cashFlowCurrent.openingCash,
      closingCash: cashFlowCurrent.balanceSheetCash,
      current: cashFlowCurrent,
      previous: cashFlowPrevious,
      isCashReconciled: cashFlowCurrent.isReconciled,
    }
  };
}

export function formatNPR(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return '0.00';
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  
  // Format to 2 decimal places
  const formatted = absAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  return isNegative ? `(${formatted})` : formatted;
}

export function checkAuditDataCompleteness(data: AuditData): {
  isComplete: boolean;
  missingFields: string[];
} {
  const missing: string[] = [];

  if (!data.client.entityName?.trim()) {
    missing.push('संस्था / फर्मको नाम (Client Enterprise Name)');
  }
  if (!data.client.proprietorName?.trim()) {
    missing.push('प्रोप्राइटर / सञ्चालकको नाम (Proprietor Name)');
  }
  if (!data.client.panNo?.trim()) {
    missing.push('प्यान वा भ्याट नम्बर (PAN/VAT No.)');
  }
  if (!data.client.address?.trim()) {
    missing.push('फर्मको ठेगाना (Client Enterprise Address)');
  }
  if (!data.client.currentFiscalYear?.trim()) {
    missing.push('चालु आर्थिक वर्ष (Current Fiscal Year)');
  }

  // Auditor information is mandatory ONLY for D3 reports; in D2 reports, auditor info is optional
  const isD3 = (data.auditTemplateType || 'D2') === 'D3';
  if (isD3) {
    if (!data.auditor.firmName?.trim()) {
      missing.push('लेखापरीक्षक फर्मको नाम (Auditor Firm Name)');
    }
    if (!data.auditor.auditorName?.trim()) {
      missing.push('लेखापरीक्षकको नाम (Auditor Full Name)');
    }
    if (!data.auditor.icanRegdNo?.trim()) {
      missing.push('आईक्यान दर्ता नम्बर (ICAN Regd. No.)');
    }
    if (!data.auditor.copNo?.trim()) {
      missing.push('सीओपी प्रमाणपत्र नम्बर (COP No.)');
    }
    if (!data.auditor.address?.trim()) {
      missing.push('लेखापरीक्षक फर्मको ठेगाना (Auditor Firm Address)');
    }
  }
  // Note: ICAN UDIN is typically generated after draft finalization, so it is recommended but doesn't hard-block draft view
  if (!data.auditor.udinNumber?.trim()) {
    // Keep as advisory or prompt in preview rather than blocking report access
  }

  return {
    isComplete: missing.length === 0,
    missingFields: missing,
  };
}

export const computeAuditReport = calculateAuditReport;
