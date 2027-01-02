import { AuditData, CalculatedReport } from '../types/audit';
import { BLANK_AUDIT_TEMPLATE } from '../data/sampleAudits';
import { calculateAllDaybookMonths, getDefaultDaybookData, isDaybookEntryFilled } from './daybookCalculations';
import { calculateFixedAssetAmounts, transportAddedToCogs } from './auditCalculations';
import { d3CashFlow, getD3Figures } from './d3Statements';
import { fiscalYearEndBs, toAsciiDigits, todayBs } from './nepaliDate';

/**
 * The fiscal year after `fy`, keeping its style: `2081/82` → `2082/83`, `2081/082` → `2082/083`.
 * Returns '' when `fy` isn't a year pair.
 */
export function nextFiscalYear(fy: string): string {
  const match = toAsciiDigits(fy || '').trim().match(/^(\d{4})\s*\/\s*(\d{2,4})$/);
  if (!match) return '';
  const start = parseInt(match[1], 10) + 1;
  const endDigits = match[2].length;
  const end = String((start + 1) % 10 ** endDigits).padStart(endDigits, '0');
  return `${start}/${end}`;
}

const round2 = (n: number) => Math.round((n || 0) * 100) / 100;

/**
 * Starts the next fiscal year from a finished one ("Start next fiscal year").
 *
 * - This year's closing figures become next year's openings: opening capital, opening surplus,
 *   opening stock, each fixed asset's opening WDV, the Ashadh VAT balance, and the daybook's
 *   opening bank and cash.
 * - This year's figures move into the previous-year columns, including depreciation, tax
 *   provision and drawings, so the comparative balance sheet balances whenever this year's did.
 * - Figures that belong to one year only (sales, purchases, expenses, VAT months, daybook
 *   entries, year-end balances, UDIN) start empty.
 */
export function rollForwardToNextYear(data: AuditData, report: CalculatedReport): AuditData {
  const d3Figures = getD3Figures(data, report);
  const d3Current = d3CashFlow(data, report, d3Figures).current;
  const d3 = data.d3 ?? {};
  const isD3 = data.auditTemplateType === 'NFRS';

  const nextFY = nextFiscalYear(data.client.currentFiscalYear);
  const blank = BLANK_AUDIT_TEMPLATE;

  // Effective figures exactly as the calculation used them, so last year's profit is reproduced.
  const otherIncome = (data.otherIncome.bankInterest || 0) + (data.otherIncome.miscellaneousIncome || 0);
  const salesUsed = report.totalIncomeCurrent - otherIncome;
  const purchasesUsed =
    report.costOfGoodsAvailableCurrent -
    (data.trading.openingStock || 0) -
    transportAddedToCogs(data, 'current') -
    (data.trading.directWages || 0);

  // Year-end VAT position incl. the outstanding payable (+ payable, − receivable), and the
  // receivable / payable the balance sheet actually used.
  const netVat = report.netVatPayableOrReceivableVatRec;
  const vatReceivableUsed = report.vatReceivableCurrent;
  const vatPayableUsed = report.vatPayableCurrent;

  // Daybook: next year opens with this year's closing bank and cash, when the daybook was kept.
  const daybookKept =
    data.daybook?.months?.length === 12 && data.daybook.months.some((m) => m.entries.some(isDaybookEntryFilled));
  const daybookTotals = daybookKept && data.daybook ? calculateAllDaybookMonths(data.daybook).fiscalYearTotals : null;
  const daybook = getDefaultDaybookData(nextFY || undefined);
  if (daybookTotals) {
    daybook.initialFiscalYearOpeningBank = round2(daybookTotals.finalClosingBank);
    daybook.initialFiscalYearOpeningCash = round2(daybookTotals.finalClosingCash);
  }

  return {
    ...data,
    client: {
      ...data.client,
      previousFiscalYear: data.client.currentFiscalYear,
      currentFiscalYear: nextFY || data.client.currentFiscalYear,
      reportingPeriodEnd: nextFY ? fiscalYearEndBs(nextFY) : data.client.reportingPeriodEnd,
    },
    auditor: { ...data.auditor, reportDate: todayBs(), udinNumber: '' },

    capital: {
      openingCapital: round2(report.totalProprietorFundCurrent),
      additionalInvestment: 0,
      withdrawalsDrawings: 0,
      previousYearCapital: data.capital.openingCapital || 0,
      previousYearAdditional: data.capital.additionalInvestment || 0,
    },
    reserves: {
      openingSurplus: round2(report.closingReservesAndSurplusCurrent),
      previousYearOpeningSurplus: data.reserves.openingSurplus || 0,
    },
    previousYear: {
      depreciation: round2(report.totalDepreciationCurrent),
      taxProvision: round2(report.calculatedTaxLiabilityCurrent),
      drawings: data.capital.withdrawalsDrawings || 0,
    },

    trading: {
      ...data.trading,
      sales: 0,
      previousYearSales: round2(salesUsed),
      // Non-VAT sales as Note 3.13 showed them this year (from the VAT Rec when its totals were used).
      previousYearVatFreeSales: round2(
        data.trading.useVatRegisterTotals && report.salesCurrent !== (data.trading.sales || 0) ? report.totalVatFreeSalesVatRec : 0
      ),
      vatFreeSales: 0,
      openingStock: data.trading.closingStock || 0,
      previousYearOpeningStock: data.trading.openingStock || 0,
      purchases: 0,
      previousYearPurchases: round2(purchasesUsed),
      localTransportation: 0,
      previousYearLocalTransportation: data.trading.localTransportation || 0,
      directWages: 0,
      previousYearDirectWages: data.trading.directWages || 0,
      closingStock: 0,
      previousYearClosingStock: data.trading.closingStock || 0,
    },
    otherIncome: {
      bankInterest: 0,
      miscellaneousIncome: 0,
      previousYearBankInterest: data.otherIncome.bankInterest || 0,
      previousYearMiscellaneousIncome: data.otherIncome.miscellaneousIncome || 0,
    },
    adminExpenses: data.adminExpenses.map((e) => ({ ...e, previousYear: e.currentYear || 0, currentYear: 0 })),
    finance: {
      interestOnLoan: 0,
      previousYearInterestOnLoan: data.finance.interestOnLoan || 0,
      bankCharges: 0,
      previousYearBankCharges: data.finance.bankCharges || 0,
      disallowedInterestSec14: 0,
    },

    fixedAssets: data.fixedAssets.map((asset) => {
      const closing = round2(calculateFixedAssetAmounts(asset).netBookValue);
      return {
        ...asset,
        openingBalance: closing,
        previousYearNetValue: closing,
        previousYearDepreciation: round2(calculateFixedAssetAmounts(asset).depreciation),
        depreciationUpToLastYear: round2((asset.depreciationUpToLastYear || 0) + calculateFixedAssetAmounts(asset).depreciation),
        additionsFirstHalf: 0,
        additionsSecondHalf: 0,
        additionsThirdHalf: 0,
        totalAdditions: 0,
        disposalsDuringYear: 0,
      };
    }),

    currentAssets: {
      cashAndBank: 0,
      previousYearCashAndBank: data.currentAssets.cashAndBank || 0,
      sundryDebtors: 0,
      previousYearSundryDebtors: data.currentAssets.sundryDebtors || 0,
      advanceIncomeTax: 0,
      previousYearAdvanceIncomeTax: data.currentAssets.advanceIncomeTax || 0,
      vatReceivable: 0,
      // A VAT payable is carried as a negative receivable (same sign as the VAT Rec opening).
      previousYearVatReceivable: round2(vatReceivableUsed),
      loansAndAdvances: 0,
      previousYearLoansAndAdvances: data.currentAssets.loansAndAdvances || 0,
      useVatRegisterReceivable: data.currentAssets.useVatRegisterReceivable,
    },
    currentLiabilities: {
      sundryCreditors: 0,
      previousYearSundryCreditors: data.currentLiabilities.sundryCreditors || 0,
      bankOverdraft: 0,
      previousYearBankOverdraft: data.currentLiabilities.bankOverdraft || 0,
      demandLoan: 0,
      previousYearDemandLoan: data.currentLiabilities.demandLoan || 0,
      shortTermLoan: 0,
      previousYearShortTermLoan: data.currentLiabilities.shortTermLoan || 0,
      auditFeePayable: 0,
      previousYearAuditFeePayable: data.currentLiabilities.auditFeePayable || 0,
      tdsOnAuditFeePayable: 0,
      previousYearTdsOnAuditFeePayable: data.currentLiabilities.tdsOnAuditFeePayable || 0,
      tdsOnHouseRentPayable: 0,
      previousYearTdsOnHouseRentPayable: data.currentLiabilities.tdsOnHouseRentPayable || 0,
      tdsOnTransportationPayable: 0,
      previousYearTdsOnTransportationPayable: data.currentLiabilities.tdsOnTransportationPayable || 0,
      salaryTdsPayable: 0,
      previousYearSalaryTdsPayable: data.currentLiabilities.salaryTdsPayable || 0,
      interestPayable: 0,
      previousYearInterestPayable: data.currentLiabilities.interestPayable || 0,
      otherPayables: 0,
      previousYearOtherPayables: data.currentLiabilities.otherPayables || 0,
      vatPayable: 0,
      previousYearVatPayable: round2(vatPayableUsed),
    },
    nonCurrentLiabilities: {
      longTermBankLoans: 0,
      previousYearLongTermBankLoans: data.nonCurrentLiabilities.longTermBankLoans || 0,
      otherLongTermBorrowings: 0,
      previousYearOtherLongTermBorrowings: data.nonCurrentLiabilities.otherLongTermBorrowings || 0,
    },

    // New VAT months; last year's Ashadh balance (after payments) waits to be confirmed.
    vatReconciliation: blank.vatReconciliation.map((m) => ({ ...m })),
    vatOpeningBalance: { amount: round2(-netVat), status: 'pending' },
    vatOutstandingPayable: 0,

    // This year's loss adjustment and cash flow become the previous-year column.
    priorYearLossAdjustment: { current: 0, previousYear: data.priorYearLossAdjustment?.current || 0 },
    cashFlowInputs: {
      previousYearCurrentAssetsChange: round2(report.cashFlow.current.currentAssetsChange),
      previousYearCurrentLiabilitiesChange: round2(report.cashFlow.current.currentLiabilitiesChange),
      previousYearOtherCurrentAssetsChange: round2(report.cashFlow.current.otherCurrentAssetsChange),
      previousYearTaxPaid: round2(-(isD3 ? d3Current.incomeTaxPaid : report.cashFlow.current.taxPaid)),
      previousYearPurchaseOfFixedAssets: round2(-report.cashFlow.current.purchaseOfFixedAssets),
      previousYearSaleOfFixedAssets: round2(report.cashFlow.current.saleOfFixedAssets),
      previousYearLoansChange: round2(report.cashFlow.current.loansChange),
      previousYearDepositsChange: round2(report.cashFlow.current.depositsChange),
      // NFRS: the investing "loans or deposits" line also carries investment property and non-current receivables.
      previousYearInvestment: round2(
        isD3
          ? d3Current.investmentsLoansDeposits - report.cashFlow.current.loansChange - report.cashFlow.current.depositsChange
          : report.cashFlow.current.investment
      ),
      previousYearCapitalChange: round2(report.cashFlow.current.capitalChange),
      previousYearLoanChange: round2(report.cashFlow.current.loanChange),
      previousYearOpeningCash: round2(report.cashFlow.current.openingCash),
      // The same year in the NFRS layout.
      previousYearReceivablesChange: round2(d3Current.receivablesChange),
      previousYearInventoriesChange: round2(d3Current.inventoriesChange),
      previousYearPayablesChange: round2(d3Current.payablesChange),
      previousYearProvisionsChange: round2(d3Current.provisionsChange),
      previousYearOtherLiabilitiesChange: round2(d3Current.otherLiabilitiesChange),
      previousYearShortTermBorrowingsChange: round2(d3Current.shortTermBorrowings),
    },
    // Balances start empty; last year's move to the previous-year column (as with the other balances).
    d3: {
      investmentProperty: 0,
      previousYearInvestmentProperty: d3.investmentProperty || 0,
      nonCurrentReceivables: 0,
      previousYearNonCurrentReceivables: d3.nonCurrentReceivables || 0,
      currentInvestments: 0,
      previousYearCurrentInvestments: d3.currentInvestments || 0,
      employeeBenefitLiabilities: 0,
      previousYearEmployeeBenefitLiabilities: d3.employeeBenefitLiabilities || 0,
      nonCurrentProvisions: 0,
      previousYearNonCurrentProvisions: d3.nonCurrentProvisions || 0,
      employeeBenefitsPayable: 0,
      previousYearEmployeeBenefitsPayable: d3.employeeBenefitsPayable || 0,
      currentProvisions: 0,
      previousYearCurrentProvisions: d3.currentProvisions || 0,
    },

    daybook,
    taxSettings: { ...data.taxSettings, manualTaxProvision: 0, donationSec12: 0 },
  };
}
