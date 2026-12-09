import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { SectionStatus } from '../../utils/sectionStatus';

/**
 * Small badge for a section's status. Every state has an icon or text as well as a colour,
 * and the reason is available to screen readers.
 */
export const StatusBadge: React.FC<{ status: SectionStatus; inverted?: boolean }> = ({ status, inverted = false }) => {
  const sr = <span className="sr-only">{status.label}</span>;

  switch (status.state) {
    case 'error':
      return (
        <span title={status.label} className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[11px] font-bold text-rose-800">
          <XCircle size={12} aria-hidden="true" />
          <span aria-hidden="true">{status.count}</span>
          {sr}
        </span>
      );
    case 'warning':
      return (
        <span title={status.label} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
          <AlertTriangle size={12} aria-hidden="true" />
          <span aria-hidden="true">{status.count}</span>
          {sr}
        </span>
      );
    case 'done':
      return (
        <span title={status.label} className={inverted ? 'text-white' : 'text-[#28815f]'}>
          <CheckCircle2 size={16} aria-hidden="true" />
          {sr}
        </span>
      );
    case 'optional':
      return (
        <span title={status.label} className={`text-[10px] font-medium uppercase tracking-wide ${inverted ? 'text-white/75' : 'text-[#98a59d]'}`}>
          optional
          <span className="sr-only">: {status.label}</span>
        </span>
      );
    default:
      return <span className="sr-only">{status.label}</span>;
  }
};
