import React, { useMemo } from 'react';
import { AuditData, AuditTab, CalculatedReport } from '../types/audit';
import { checkAuditDataCompleteness } from '../utils/auditCalculations';
import { AuditCheck } from '../utils/auditChecks';
import { AuditChecksPanel } from './AuditChecksPanel';
import { Printer, Download, ArrowLeft, AlertTriangle, Lock } from 'lucide-react';
import { buildReportContext } from './report/reportContext';
import { CoverPage } from './report/CoverPage';
import { TransmittalPage } from './report/TransmittalPage';
import { AuditorReportPages } from './report/AuditorReportPages';
import { BalanceSheetPage } from './report/BalanceSheetPage';
import { TradingAccountPage } from './report/TradingAccountPage';
import { ProfitLossPage } from './report/ProfitLossPage';
import { CashFlowPage } from './report/CashFlowPage';
import { ChangesInEquityPage } from './report/ChangesInEquityPage';
import { FixedAssetSchedulePage } from './report/FixedAssetSchedulePage';
import { SchedulesPage } from './report/SchedulesPage';
import { TaxComputationPage } from './report/TaxComputationPage';
import { NotesPage } from './report/NotesPage';
import { VatReconciliationPage } from './report/VatReconciliationPage';
import { DaybookAnnex } from './report/DaybookAnnex';
import { NfrsAuditorReportPages } from './report/NfrsAuditorReportPages';
import { NfrsTaxComputationPage } from './report/NfrsTaxComputationPage';
import {
  buildD3Props,
  D3CashFlowPage,
  D3EquityPage,
  D3FinancialPositionPage,
  D3IncomePage,
  D3NoteTablesPage,
  D3PolicyNotesPage,
  D3PolicyNotesPage2,
  D3PpeSchedulePage,
} from './report/D3Pages';

interface AuditReportPreviewProps {
  data: AuditData;
  report: CalculatedReport;
  /** Cross-checks shown above the report (not printed). */
  checks: AuditCheck[];
  /** Opens the section where a failing check's figures are entered. */
  onGoTo: (tab: AuditTab) => void;
  onBackToEdit: () => void;
  onExportExcel: () => void;
}

/**
 * Report preview: action bar and the printable report. Each printed page lives in
 * ./report/ and receives the same context (see reportContext.ts).
 */
export const AuditReportPreview: React.FC<AuditReportPreviewProps> = ({
  data,
  report,
  checks,
  onGoTo,
  onBackToEdit,
  onExportExcel,
}) => {
  const completeness = checkAuditDataCompleteness(data);
  const isDataComplete = completeness.isComplete;
  const ctx = useMemo(() => buildReportContext(data, report), [data, report]);
  const { currentFormat } = ctx;
  const d3 = useMemo(() => (currentFormat === 'NFRS' ? buildD3Props(ctx) : null), [ctx, currentFormat]);

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    onExportExcel();
  };

  return (
    <div className="space-y-6">
      {/* Missing Data Warning Alert (if incomplete) */}
      {!isDataComplete && (
        <div className="bg-amber-50 border-2 border-amber-500 rounded-xl p-5 text-amber-900 shadow-sm no-print">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-lg bg-amber-100 text-amber-800 mt-1">
                <AlertTriangle className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <h4 className="font-bold text-base">
                  आवश्यक विवरण प्रविष्टि बाँकी छ (Complete Required Entries First)
                </h4>
                <p className="text-xs text-amber-800 mt-1">
                  अडिट प्रतिवेदन पूर्ण र आधिकारिक बनाउनका लागि तथा PDF/एक्सेल डाउनलोड गर्न निम्न विवरणहरू अनिवार्य रुपमा भरिनुपर्छ:
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {completeness.missingFields.map((field, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-amber-200/90 text-amber-950 text-xs font-semibold rounded-md border border-amber-300"
                    >
                      • {field}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={onBackToEdit}
              className="px-5 py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs transition cursor-pointer shadow-sm"
            >
              चरण १ मा विवरण भर्न जानुहोस् ➡️
            </button>
          </div>
        </div>
      )}

      {/* Floating Action Bar (hidden when printing) */}
      <div className="bg-slate-900 text-white p-4 rounded-xl shadow-lg flex flex-wrap items-center justify-between gap-4 no-print sticky top-16 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToEdit}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>इन्ट्रि फारममा फर्कनुहोस् (Back to Editor)</span>
          </button>
          <div>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <span>आधिकारिक नेपाल अडिट प्रतिवेदन (Official Nepal Audit Report)</span>
              <span className={`text-[11px] px-2 py-0.5 rounded-md font-bold ${
                currentFormat === 'D2' ? 'bg-emerald-800 text-emerald-200' : 'bg-amber-800 text-amber-200'
              }`}>
                ढाँचा {currentFormat} ({currentFormat === 'D2' ? 'व्यापारिक / NAS' : 'NFRS for MEs'})
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              गाता, पेश पत्र, अनुक्रमणिका, विस्तृत लेखापरीक्षक प्रतिवेदन, वासलात तथा अनुसूचीहरू
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center flex-wrap gap-3">
          {isDataComplete ? (
            <>
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition shadow-xs bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                title="Download full audit report & entries as Excel (.xlsx)"
              >
                <Download className="w-4 h-4" />
                <span>Excel फाइल डाउनलोड (.xlsx)</span>
              </button>

              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition shadow-md cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>अन्तिम रिपोर्ट प्रिन्ट / PDF सेभ गर्नुहोस्</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-950/90 border border-amber-700 text-amber-300 text-xs font-semibold">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>विवरण अपूर्ण (Export & PDF locked until entries are filled)</span>
            </div>
          )}
        </div>
      </div>

      {/* Cross-checks between sections (not printed) */}
      <AuditChecksPanel checks={checks} onGoTo={onGoTo} />

      {/* THE PRINTABLE AUDIT REPORT DOCUMENT: one component per printed page */}
      <div className="bg-white text-slate-900 shadow-xl border border-slate-300 mx-auto max-w-[850px] p-8 md:p-12 font-serif text-[13px] leading-relaxed">
        {d3 ? (
          <>
            {/* NFRS, in the sample's order: auditor's report, policies, statements, notes, VAT Rec, tax */}
            <NfrsAuditorReportPages {...ctx} />
            <div className="page-break" />
            <D3PolicyNotesPage {...d3} />
            <div className="page-break" />
            <D3PolicyNotesPage2 {...d3} />
            <div className="page-break" />
            <D3FinancialPositionPage {...d3} />
            <div className="page-break" />
            <D3IncomePage {...d3} />
            <div className="page-break" />
            <D3CashFlowPage {...d3} />
            <div className="page-break" />
            <D3EquityPage {...d3} />
            <div className="page-break" />
            <D3PpeSchedulePage {...d3} />
            <div className="page-break" />
            <D3NoteTablesPage {...d3} />
            <div className="page-break" />
            <VatReconciliationPage {...ctx} />
            <div className="page-break" />
            <NfrsTaxComputationPage {...d3} />
          </>
        ) : (
          <>
            <CoverPage {...ctx} />
            <div className="page-break" />
            <TransmittalPage {...ctx} />
            <div className="page-break" />
            <AuditorReportPages {...ctx} />
            <div className="page-break" />
            <BalanceSheetPage {...ctx} />
            <div className="page-break" />
            <TradingAccountPage {...ctx} />
            <div className="page-break" />
            <ProfitLossPage {...ctx} />
            <div className="page-break" />
            <CashFlowPage {...ctx} />
            <div className="page-break" />
            <ChangesInEquityPage {...ctx} />
            <div className="page-break" />
            <FixedAssetSchedulePage {...ctx} />
            <div className="page-break" />
            <SchedulesPage {...ctx} />
            <div className="page-break" />
            <TaxComputationPage {...ctx} />
            <div className="page-break" />
            <NotesPage {...ctx} />
            <div className="page-break" />
            <VatReconciliationPage {...ctx} />
          </>
        )}
        {/* The annex adds its own page break, and only when the daybook has entries. */}
        <DaybookAnnex {...ctx} />
      </div>
    </div>
  );
};
