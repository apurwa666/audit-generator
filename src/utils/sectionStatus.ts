import { AuditData, AuditTab, CalculatedReport } from '../types/audit';
import { AuditCheck } from './auditChecks';
import { checkAuditDataCompleteness } from './auditCalculations';
import { isDaybookEntryFilled } from './daybookCalculations';

/**
 * Status of each workspace section, for the badges in the step list:
 * - `error` / `warning`: a cross-check about this section fails (count = how many)
 * - `done`: figures have been entered and nothing is flagged
 * - `todo`: nothing entered yet
 * - `optional`: nothing entered, and the report does not need it
 */
export type SectionState = 'error' | 'warning' | 'done' | 'todo' | 'optional';

export interface SectionStatus {
  state: SectionState;
  /** Number of failing checks (for error / warning). */
  count: number;
  /** Short reason, used as the badge's tooltip and screen-reader text. */
  label: string;
}

const any = (...values: (number | undefined)[]) => values.some((v) => (v || 0) !== 0);

/** Whether the user has entered anything in a section. */
function hasEntries(tab: AuditTab, data: AuditData, report: CalculatedReport): boolean {
  switch (tab) {
    case 'profile':
      return checkAuditDataCompleteness(data).isComplete;
    case 'trading':
      return any(data.trading.sales, data.trading.purchases, data.trading.openingStock, data.trading.closingStock) ||
        (data.trading.useVatRegisterTotals && report.totalTaxableSalesVatRec > 0);
    case 'daybook':
      return !!data.daybook?.months?.some((m) => m.entries.some(isDaybookEntryFilled));
    case 'expenses':
      return data.adminExpenses.some((e) => any(e.currentYear)) ||
        any(data.otherIncome.bankInterest, data.otherIncome.miscellaneousIncome, data.finance.interestOnLoan, data.finance.bankCharges);
    case 'fixedAssets':
      return data.fixedAssets.some((a) => any(a.openingBalance, a.totalAdditions, a.additionsFirstHalf, a.disposalsDuringYear));
    case 'balanceSheet':
      return any(data.capital.openingCapital, data.currentAssets.cashAndBank, data.currentAssets.sundryDebtors, data.currentLiabilities.sundryCreditors);
    case 'previousYear':
      return report.totalAssetsPrevious !== 0 || report.totalLiabilitiesAndEquityPrevious !== 0 || any(data.trading.previousYearSales);
    case 'vat':
      return data.vatReconciliation.some((m) => any(m.taxableSales, m.taxablePurchase, m.discountedSales, m.discountedPurchase));
    case 'cashFlow':
      return Object.values(data.cashFlowInputs ?? {}).some((v) => (v || 0) !== 0);
    case 'd3Notes':
      return Object.values(data.d3 ?? {}).some((v) => (v || 0) !== 0) || data.adminExpenses.some((e) => e.category === 'employee');
    case 'tax':
    case 'report':
      return report.totalIncomeCurrent !== 0;
  }
}

const OPTIONAL: AuditTab[] = ['daybook', 'previousYear', 'cashFlow', 'd3Notes'];

export function getSectionStatuses(
  tabs: AuditTab[],
  data: AuditData,
  report: CalculatedReport,
  checks: AuditCheck[]
): Record<AuditTab, SectionStatus> {
  const missingProfile = checkAuditDataCompleteness(data).missingFields.length;
  const result = {} as Record<AuditTab, SectionStatus>;

  for (const tab of tabs) {
    // The report collects every failing check; each other section only its own.
    const failing = checks.filter((c) => !c.ok && (tab === 'report' || c.tab === tab));
    const errors = failing.filter((c) => c.severity === 'error').length;
    const profileGaps = tab === 'profile' || tab === 'report' ? missingProfile : 0;

    if (errors > 0) {
      result[tab] = { state: 'error', count: failing.length, label: `${failing.length} check(s) failing` };
    } else if (failing.length > 0 || profileGaps > 0) {
      const count = failing.length + profileGaps;
      result[tab] = {
        state: 'warning',
        count,
        label: profileGaps > 0 && failing.length === 0 ? `${profileGaps} required detail(s) missing` : `${count} item(s) to review`,
      };
    } else if (hasEntries(tab, data, report)) {
      result[tab] = { state: 'done', count: 0, label: 'Entered, no problems found' };
    } else if (OPTIONAL.includes(tab)) {
      result[tab] = { state: 'optional', count: 0, label: 'Optional, nothing entered' };
    } else {
      result[tab] = { state: 'todo', count: 0, label: 'Not started' };
    }
  }
  return result;
}
