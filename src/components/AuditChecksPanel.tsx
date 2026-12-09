import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, XCircle } from 'lucide-react';
import { AuditTab } from '../types/audit';
import { AuditCheck, failedChecks } from '../utils/auditChecks';

interface AuditChecksPanelProps {
  checks: AuditCheck[];
  /** Opens the section where the figures behind a check are entered. */
  onGoTo: (tab: AuditTab) => void;
}

/** Lists failing cross-checks with a link to fix each one; passed checks can be expanded. */
export const AuditChecksPanel: React.FC<AuditChecksPanelProps> = ({ checks, onGoTo }) => {
  const [showPassed, setShowPassed] = useState(false);
  const failed = failedChecks(checks);
  const passed = checks.filter((c) => c.ok);
  const errorCount = failed.filter((c) => c.severity === 'error').length;

  const tone =
    errorCount > 0
      ? 'border-rose-300 bg-rose-50'
      : failed.length > 0
      ? 'border-amber-300 bg-amber-50'
      : 'border-emerald-300 bg-emerald-50';

  return (
    <section className={`rounded-xl border-2 p-4 sm:p-5 no-print ${tone}`} aria-label="Audit cross-checks">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {failed.length === 0 ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-700" />
          ) : errorCount > 0 ? (
            <XCircle className="h-6 w-6 text-rose-700" />
          ) : (
            <AlertTriangle className="h-6 w-6 text-amber-700" />
          )}
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {failed.length === 0
                ? 'सबै जाँच मिले (All cross-checks pass)'
                : `${failed.length} जाँच नमिलेको (${failed.length} of ${checks.length} cross-checks need review)`}
            </h3>
            <p className="text-xs text-slate-600">
              Figures that should agree across sections. These don't block the report.
            </p>
          </div>
        </div>
        {passed.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPassed((v) => !v)}
            className="flex items-center gap-1 text-xs font-semibold text-slate-700 hover:underline"
          >
            {showPassed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {showPassed ? 'Hide' : 'Show'} {passed.length} passed
          </button>
        )}
      </div>

      {failed.length > 0 && (
        <ul className="mt-4 space-y-2">
          {failed.map((check) => (
            <CheckRow key={check.id} check={check} onGoTo={onGoTo} />
          ))}
        </ul>
      )}

      {showPassed && (
        <ul className="mt-3 space-y-2">
          {passed.map((check) => (
            <CheckRow key={check.id} check={check} onGoTo={onGoTo} />
          ))}
        </ul>
      )}
    </section>
  );
};

const CheckRow: React.FC<{ check: AuditCheck; onGoTo: (tab: AuditTab) => void }> = ({ check, onGoTo }) => {
  const icon = check.ok ? (
    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
  ) : check.severity === 'error' ? (
    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
  ) : (
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
  );

  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex min-w-0 flex-1 items-start gap-2">
        {icon}
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">{check.title}</div>
          <div className="text-xs text-slate-600">{check.detail}</div>
        </div>
      </div>
      {!check.ok && (
        <button
          type="button"
          onClick={() => onGoTo(check.tab)}
          className="flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Fix <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </li>
  );
};
