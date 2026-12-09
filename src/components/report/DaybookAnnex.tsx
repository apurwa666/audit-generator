import React from 'react';
import { DaybookLedgerTable } from '../DaybookLedgerTable';
import { ReportPageProps } from './reportContext';

/** Annex: daily transaction daybook (only months with entries). */
export const DaybookAnnex: React.FC<ReportPageProps> = ({ data, currentFY, daybookMonthsWithEntries }) => (
  <>
    {daybookMonthsWithEntries.length > 0 && (
      <>
        <div className="page-break" />
        <section className="mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
              {data.client.entityName}
            </h2>
            <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
            <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
              Daily Transaction Daybook (दैनिक कारोबार खाता)
            </h3>
            <p className="text-xs font-sans text-slate-600 mt-0.5">FY {currentFY}</p>
          </div>
          <div className="space-y-6">
            {daybookMonthsWithEntries.map(({ month, summary }) => (
              <div key={month.monthIndex} className="break-inside-avoid-page">
                <div className="text-[10px] font-bold font-sans uppercase mb-1">
                  {month.nepaliMonth} ({month.monthName})
                </div>
                <DaybookLedgerTable month={month} summary={summary} variant="print" />
              </div>
            ))}
          </div>
        </section>
      </>
    )}
  </>
);
