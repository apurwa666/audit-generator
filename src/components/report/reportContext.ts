import { AuditData, CalculatedReport } from '../../types/audit';
import { calculateVatRunningPayable, getConfirmedVatOpening } from '../../utils/auditCalculations';
import {
  calculateAllDaybookMonths,
  DaybookMonthSummary,
  isDaybookEntryFilled,
} from '../../utils/daybookCalculations';
import { formatBsDateLong } from '../../utils/nepaliDate';
import { DaybookMonthData } from '../../types/audit';

/** Everything a page of the printed report needs, worked out once for the whole report. */
export interface ReportContext {
  data: AuditData;
  report: CalculatedReport;
  currentFormat: 'D2' | 'NFRS';
  currentFY: string;
  prevFY: string;
  /** Previous year's Ashadh VAT balance, only once confirmed. */
  vatOpening: number;
  /** VAT Rec payable column, month by month. */
  vatRunningPayable: number[];
  /** Daybook months that have at least one transaction, for the annex. */
  daybookMonthsWithEntries: { month: DaybookMonthData; summary: DaybookMonthSummary }[];
  /** Year-end date for headings, e.g. `31st Ashadh 2082 B.S. (July 16, 2025)`. */
  asAtDate: string;
}

export type ReportPageProps = ReportContext;

export function buildReportContext(data: AuditData, report: CalculatedReport): ReportContext {
  const vatOpening = getConfirmedVatOpening(data);
  const daybookCalc = data.daybook?.months?.length === 12 ? calculateAllDaybookMonths(data.daybook) : null;

  return {
    data,
    report,
    currentFormat: data.auditTemplateType || 'D2',
    currentFY: data.client.currentFiscalYear,
    prevFY: data.client.previousFiscalYear,
    vatOpening,
    vatRunningPayable: calculateVatRunningPayable(data.vatReconciliation, vatOpening),
    daybookMonthsWithEntries: daybookCalc
      ? daybookCalc.processedMonths
          .map((month, i) => ({ month, summary: daybookCalc.monthSummaries[i] }))
          .filter(({ month }) => month.entries.some(isDaybookEntryFilled))
      : [],
    asAtDate: formatBsDateLong(data.client.reportingPeriodEnd, { withAd: true }),
  };
}
