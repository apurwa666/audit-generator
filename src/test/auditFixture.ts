import { AuditData } from '../types/audit';
import { BLANK_AUDIT_TEMPLATE } from '../data/sampleAudits';

/**
 * A small audit worked out by hand, so tests can check every figure:
 *
 *   Sales 1,000,000 − COGS 550,000 (opening stock 100,000 + purchases 600,000 − closing 150,000)
 *     = gross profit 450,000
 *   − admin expenses 100,000 − depreciation 50,000 (furniture 200,000 @ 25%)
 *     = profit before tax 300,000 (tax 0 under the individual slab: below 500,000)
 *   Reserves: 0 + 300,000 − drawings 50,000 = 250,000; equity = capital 500,000 + 250,000 = 750,000
 *   Assets: net block 150,000 + cash 430,000 + stock 150,000 + debtors 100,000 − creditors 80,000
 *     = 750,000  → balanced
 *
 * Previous year (closing = this year's openings): capital 500,000 = net block 200,000 (this
 * year's opening WDV) + stock 100,000 + cash 200,000; no trading, so no profit → balanced.
 */
export function makeBalancedAudit(): AuditData {
  const data: AuditData = structuredClone(BLANK_AUDIT_TEMPLATE);
  data.client = {
    ...data.client,
    entityName: 'Test Traders',
    proprietorName: 'Test Proprietor',
    panNo: '123456789',
    address: 'Kathmandu',
    currentFiscalYear: '2081/82',
    previousFiscalYear: '2080/81',
  };
  data.capital = { ...data.capital, openingCapital: 500_000, withdrawalsDrawings: 50_000, previousYearCapital: 500_000 };
  data.trading = {
    ...data.trading,
    sales: 1_000_000,
    purchases: 600_000,
    openingStock: 100_000,
    closingStock: 150_000,
    previousYearOpeningStock: 100_000,
    previousYearClosingStock: 100_000,
    useVatRegisterTotals: false,
  };
  data.adminExpenses = [{ id: 'x', particular: 'Rent', nepaliLabel: 'भाडा', currentYear: 100_000, previousYear: 0 }];
  data.fixedAssets = [
    {
      ...data.fixedAssets[0],
      openingBalance: 200_000,
      ratePercent: 25,
      totalAdditions: 0,
      additionsFirstHalf: 0,
      additionsSecondHalf: 0,
      additionsThirdHalf: 0,
      disposalsDuringYear: 0,
      previousYearNetValue: 0,
    },
  ];
  data.currentAssets = { ...data.currentAssets, cashAndBank: 430_000, sundryDebtors: 100_000, previousYearCashAndBank: 200_000 };
  data.currentLiabilities = { ...data.currentLiabilities, sundryCreditors: 80_000 };
  return data;
}

/** Twelve VAT months with the same taxable sales and purchases each month. */
export function withVatMonths(data: AuditData, monthlySales: number, monthlyPurchases: number, monthlyPaid = 0): AuditData {
  return {
    ...data,
    vatReconciliation: data.vatReconciliation.map((m) => ({
      ...m,
      taxableSales: monthlySales,
      salesVat: 0, // stale on purpose: VAT is always worked out from the taxable value
      taxablePurchase: monthlyPurchases,
      purchaseVat: 0,
      vatPaidToBank: monthlyPaid,
    })),
  };
}
