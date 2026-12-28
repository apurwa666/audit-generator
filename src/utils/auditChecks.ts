import { AuditData, AuditTab, CalculatedReport } from '../types/audit';
import { calculateAllDaybookMonths, isDaybookEntryFilled } from './daybookCalculations';
import { formatNPR, getFixedAssetAdditions, getSuggestedVatOpening } from './auditCalculations';
import { d3CashFlow, getD3Figures } from './d3Statements';

/**
 * Cross-checks between figures that should agree. They catch data-entry mistakes before a
 * report goes to a client; none of them blocks the report.
 */

export type AuditCheckSeverity = 'error' | 'warning';

export interface AuditCheck {
  id: string;
  ok: boolean;
  severity: AuditCheckSeverity;
  title: string;
  /** What is wrong and by how much; also shown when the check passes. */
  detail: string;
  /** Section where the figures are entered, for a "go to" link. */
  tab: AuditTab;
}

/** Differences under one rupee are rounding. */
const TOLERANCE = 1;
const differs = (a: number, b: number) => Math.abs((a || 0) - (b || 0)) >= TOLERANCE;
const rs = (n: number) => `रु. ${formatNPR(n)}`;

export function runAuditChecks(data: AuditData, report: CalculatedReport): AuditCheck[] {
  const checks: AuditCheck[] = [];
  const add = (check: AuditCheck) => checks.push(check);

  // 1. Balance sheet, current year
  add({
    id: 'bs-current',
    ok: report.isBalancedCurrent,
    severity: 'error',
    title: 'वासलात मिलेको (Balance sheet balances)',
    detail: report.isBalancedCurrent
      ? `Capital & liabilities equal assets: ${rs(report.totalAssetsCurrent)}.`
      : `Capital & liabilities ${rs(report.totalLiabilitiesAndEquityCurrent)} vs assets ${rs(
          report.totalAssetsCurrent
        )}: difference ${rs(report.balanceDifferenceCurrent)}.`,
    tab: 'balanceSheet',
  });

  // 2. Balance sheet, previous-year comparatives (only once comparatives exist)
  const hasComparatives = report.totalAssetsPrevious !== 0 || report.totalLiabilitiesAndEquityPrevious !== 0;
  if (hasComparatives) {
    add({
      id: 'bs-previous',
      ok: report.isBalancedPrevious,
      severity: 'warning',
      title: 'अघिल्लो वर्षको वासलात मिलेको (Previous-year comparatives balance)',
      detail: report.isBalancedPrevious
        ? `Previous-year column balances at ${rs(report.totalAssetsPrevious)}.`
        : `Previous-year capital & liabilities ${rs(report.totalLiabilitiesAndEquityPrevious)} vs assets ${rs(
            report.totalAssetsPrevious
          )}: difference ${rs(report.balanceDifferencePrevious)}. Check the previous-year figures, including depreciation, tax provision and drawings.`,
      tab: 'previousYear',
    });
  }

  // 3–4. VAT reconciliation vs trading account (when the trading figures are typed separately)
  const vatSales = (report.totalTaxableSalesVatRec || 0) + (report.totalDiscountedSalesVatRec || 0);
  const vatPurchases = (report.totalTaxablePurchaseVatRec || 0) + (report.totalDiscountedPurchaseVatRec || 0);
  if (!data.trading.useVatRegisterTotals && vatSales > 0) {
    const sales = data.trading.sales || 0;
    add({
      id: 'vat-sales-vs-trading',
      ok: !differs(sales, vatSales),
      severity: 'warning',
      title: 'बिक्री: भ्याट तालिका र ट्रेडिङ खाता (Sales: VAT Rec vs trading account)',
      detail: !differs(sales, vatSales)
        ? `Both show ${rs(sales)}.`
        : `Trading account ${rs(sales)} vs VAT Rec ${rs(vatSales)}: difference ${rs(Math.abs(sales - vatSales))}.`,
      tab: 'trading',
    });
  }
  if (!data.trading.useVatRegisterTotals && vatPurchases > 0) {
    const purchases = data.trading.purchases || 0;
    add({
      id: 'vat-purchases-vs-trading',
      ok: !differs(purchases, vatPurchases),
      severity: 'warning',
      title: 'खरिद: भ्याट तालिका र ट्रेडिङ खाता (Purchases: VAT Rec vs trading account)',
      detail: !differs(purchases, vatPurchases)
        ? `Both show ${rs(purchases)}.`
        : `Trading account ${rs(purchases)} vs VAT Rec ${rs(vatPurchases)}: difference ${rs(
            Math.abs(purchases - vatPurchases)
          )}.`,
      tab: 'trading',
    });
  }

  // 5. VAT position on the balance sheet vs what the VAT Rec leaves unpaid / receivable
  const hasVatActivity = vatSales > 0 || vatPurchases > 0;
  if (hasVatActivity && !data.currentAssets.useVatRegisterReceivable) {
    // Year-end position incl. the outstanding payable: + payable, − receivable
    const net = report.netVatPayableOrReceivableVatRec;
    const expectedReceivable = Math.max(0, -net);
    const expectedPayable = Math.max(0, net);
    const receivableOnBs = report.vatReceivableCurrent;
    const payableOnBs = report.vatPayableCurrent;
    const ok = !differs(receivableOnBs, expectedReceivable) && !differs(payableOnBs, expectedPayable);
    const vatRecSays =
      net >= TOLERANCE
        ? `VAT Rec leaves VAT payable of ${rs(net)}`
        : net <= -TOLERANCE
        ? `VAT Rec leaves VAT receivable of ${rs(-net)}`
        : 'VAT Rec is fully settled';
    const detail = ok
      ? `${vatRecSays}, and the balance sheet agrees.`
      : `${vatRecSays} (incl. outstanding payable), but the balance sheet shows VAT receivable ${rs(receivableOnBs)} and VAT payable ${rs(
          payableOnBs
        )}. Correct the figures or tick "Sync from VAT Table".`;
    add({
      id: 'vat-vs-balance-sheet',
      ok,
      severity: 'warning',
      title: 'भ्याट भुक्तानी र वासलात (VAT paid vs payable on the balance sheet)',
      detail,
      tab: 'vat',
    });
  }

  // 6. Previous year's Ashadh VAT balance confirmed
  const suggestedVatOpening = getSuggestedVatOpening(data);
  if (suggestedVatOpening !== 0) {
    const status = data.vatOpeningBalance?.status ?? 'pending';
    add({
      id: 'vat-opening-confirmed',
      ok: status !== 'pending',
      severity: 'warning',
      title: 'अघिल्लो वर्षको असार मसान्तको भ्याट बाँकी (Previous Ashadh VAT balance reviewed)',
      detail:
        status === 'pending'
          ? `${rs(suggestedVatOpening)} is waiting to be confirmed or denied, so Shrawan starts from zero.`
          : status === 'confirmed'
          ? `${rs(suggestedVatOpening)} confirmed and carried into Shrawan.`
          : 'Denied: Shrawan starts from zero.',
      tab: 'vat',
    });
  }

  // 7. Opening stock = last year's closing stock
  const prevClosingStock = data.trading.previousYearClosingStock || 0;
  if (prevClosingStock !== 0) {
    const openingStock = data.trading.openingStock || 0;
    add({
      id: 'opening-stock',
      ok: !differs(openingStock, prevClosingStock),
      severity: 'warning',
      title: 'सुरु मौज्दात = गत वर्षको अन्तिम मौज्दात (Opening stock = last year closing stock)',
      detail: !differs(openingStock, prevClosingStock)
        ? `Both are ${rs(openingStock)}.`
        : `Opening stock ${rs(openingStock)} vs last year's closing stock ${rs(prevClosingStock)}.`,
      tab: 'trading',
    });
  }

  // 8. Opening capital = last year's closing proprietor's fund. With additional investment
  // this year the two can legitimately differ, so no warning then.
  if (report.totalProprietorFundPrevious !== 0) {
    const openingCapital = data.capital.openingCapital || 0;
    const additional = data.capital.additionalInvestment || 0;
    const equal = !differs(openingCapital, report.totalProprietorFundPrevious);
    add({
      id: 'opening-capital',
      ok: equal || additional !== 0,
      severity: 'warning',
      title: 'सुरुको पूँजी = गत वर्षको अन्तिम पूँजी (Opening capital = last year closing capital)',
      detail: equal
        ? `Both are ${rs(openingCapital)}.`
        : additional !== 0
        ? `Opening capital ${rs(openingCapital)} differs from last year's closing capital ${rs(
            report.totalProprietorFundPrevious
          )}; accepted because of additional investment of ${rs(additional)}.`
        : `Opening capital ${rs(openingCapital)} vs last year's closing capital ${rs(report.totalProprietorFundPrevious)}.`,
      tab: 'balanceSheet',
    });
  }

  // 9. Opening surplus = last year's closing reserves
  if (hasComparatives) {
    const openingSurplus = data.reserves.openingSurplus || 0;
    const prevClosingReserves = report.reservesBuiltUpPrevious;
    add({
      id: 'opening-surplus',
      ok: !differs(openingSurplus, prevClosingReserves),
      severity: 'warning',
      title: 'सुरुको सञ्चित नाफा = गत वर्षको अन्तिम जगेडा (Opening surplus = last year closing reserves)',
      detail: !differs(openingSurplus, prevClosingReserves)
        ? `Both are ${rs(openingSurplus)}.`
        : `Opening surplus ${rs(openingSurplus)} vs last year's closing reserves ${rs(prevClosingReserves)}.`,
      tab: 'balanceSheet',
    });
  }

  // (10. Opening WDV = last year's net block: now true by construction, since last year's
  // net block is taken from this year's opening WDV.)

  // 11–12. Daybook vs balance-sheet cash
  const daybookHasEntries =
    data.daybook?.months?.length === 12 && data.daybook.months.some((m) => m.entries.some(isDaybookEntryFilled));
  if (daybookHasEntries && data.daybook) {
    const { fiscalYearTotals } = calculateAllDaybookMonths(data.daybook);
    const daybookClosing = fiscalYearTotals.finalClosingTotal;
    const cashOnBs = data.currentAssets.cashAndBank || 0;
    add({
      id: 'daybook-closing-cash',
      ok: !differs(daybookClosing, cashOnBs),
      severity: 'warning',
      title: 'दैनिक खाताको अन्तिम बाँकी = वासलातको नगद तथा बैंक (Daybook closing = balance-sheet cash & bank)',
      detail: !differs(daybookClosing, cashOnBs)
        ? `Both are ${rs(cashOnBs)}.`
        : `Daybook closes at ${rs(daybookClosing)} (bank ${rs(fiscalYearTotals.finalClosingBank)}, cash ${rs(
            fiscalYearTotals.finalClosingCash
          )}) vs ${rs(cashOnBs)} on the balance sheet.`,
      tab: 'daybook',
    });

    const prevCash = data.currentAssets.previousYearCashAndBank || 0;
    if (prevCash !== 0) {
      const daybookOpening = fiscalYearTotals.initialOpeningTotal;
      add({
        id: 'daybook-opening-cash',
        ok: !differs(daybookOpening, prevCash),
        severity: 'warning',
        title: 'दैनिक खाताको सुरु बाँकी = गत वर्षको नगद तथा बैंक (Daybook opening = last year cash & bank)',
        detail: !differs(daybookOpening, prevCash)
          ? `Both are ${rs(prevCash)}.`
          : `Daybook opens at ${rs(daybookOpening)} vs last year's cash & bank ${rs(prevCash)}.`,
        tab: 'daybook',
      });
    }
  }

  // 14. Cash flow statement ends at the balance-sheet cash (only once the balance sheet itself balances)
  type CashFlowEnd = { isReconciled: boolean; closingCash: number; balanceSheetCash: number; difference: number };
  const cashFlowCheck = (id: string, label: string, y: CashFlowEnd) =>
    add({
      id,
      ok: y.isReconciled,
      severity: 'warning',
      title: `नगद प्रवाह मिलेको (Cash flow, ${label}, ends at the balance-sheet cash)`,
      detail: y.isReconciled
        ? `Closing cash ${rs(y.closingCash)} equals the cash on the balance sheet.`
        : `The cash flow ends at ${rs(y.closingCash)} but the balance sheet shows ${rs(y.balanceSheetCash)}: difference ${rs(
            y.difference
          )}. Check tax paid and the other figures on the Cash Flow tab.`,
      tab: 'cashFlow',
    });
  // The NFRS format prints its own cash flow layout, so check that one.
  const shown = data.auditTemplateType === 'NFRS' ? d3CashFlow(data, report, getD3Figures(data, report)) : report.cashFlow;
  if (report.isBalancedCurrent) cashFlowCheck('cash-flow-current', 'this year', shown.current);
  const cf = data.cashFlowInputs ?? {};
  const hasPreviousCashFlow = (Object.keys(cf) as (keyof typeof cf)[]).some((k) => k.startsWith('previousYear') && (cf[k] || 0) !== 0);
  if (hasPreviousCashFlow) cashFlowCheck('cash-flow-previous', 'previous year', shown.previous);

  // 13. Cost of goods sold can't be negative
  if (report.cogsCurrent < 0) {
    add({
      id: 'negative-cogs',
      ok: false,
      severity: 'error',
      title: 'बिक्री लागत ऋणात्मक (Cost of goods sold is negative)',
      detail: `Closing stock is more than opening stock + purchases + direct costs by ${rs(-report.cogsCurrent)}.`,
      tab: 'trading',
    });
  }

  // 14. A disposal can't be more than the asset's opening value plus additions. (Under Schedule 2 the
  // excess sale price is income of the year; the schedule here would just stop at zero and the
  // balance sheet would no longer agree.)
  data.fixedAssets.forEach((asset) => {
    const available = (asset.openingBalance || 0) + getFixedAssetAdditions(asset);
    const excess = (asset.disposalsDuringYear || 0) - available;
    if (excess >= TOLERANCE) {
      add({
        id: `disposal-exceeds-asset-${asset.id}`,
        ok: false,
        severity: 'error',
        title: `बिक्री रकम सम्पत्तिभन्दा बढी (Disposal more than the asset: ${asset.name})`,
        detail: `Disposals ${rs(asset.disposalsDuringYear)} exceed opening value plus additions ${rs(available)} by ${rs(excess)}. Under the Income Tax Act the excess is a gain to include in income; enter it as other income and limit the disposal to ${rs(available)}.`,
        tab: 'fixedAssets',
      });
    }
  });

  // Last year's non-VAT sales are part of last year's sales, so they cannot be more than them.
  const previousNonVat = data.trading.previousYearVatFreeSales || 0;
  if (previousNonVat - (data.trading.previousYearSales || 0) >= TOLERANCE) {
    add({
      id: 'previous-non-vat-exceeds-sales',
      ok: false,
      severity: 'error',
      title: 'गत वर्षको भ्याट नलाग्ने बिक्री कुल बिक्रीभन्दा बढी (Previous year non-VAT sales more than sales)',
      detail: `Non-VAT sales ${rs(previousNonVat)} are more than last year's total sales ${rs(data.trading.previousYearSales)}. Non-VAT sales are part of total sales; check both figures.`,
      tab: 'previousYear',
    });
  }

  return checks;
}

/** Failing checks, errors first. */
export function failedChecks(checks: AuditCheck[]): AuditCheck[] {
  return checks
    .filter((c) => !c.ok)
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
}
