import React, { useId } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  MoreHorizontal,
  PenLine,
  Settings,
} from 'lucide-react';
import { AuditData, AuditTab, CalculatedReport } from '../../types/audit';
import { AppUser } from '../../utils/authService';
import { formatNPR } from '../../utils/auditCalculations';
import { SectionStatus } from '../../utils/sectionStatus';
import { FontSize } from '../../utils/uiScale';
import { MenuButton, MenuItem } from '../ui/MenuButton';
import { AppSidebar, Brand, SIDEBAR_OFFSET, SidebarLink } from './AppSidebar';
import { stepFor, stepsFor } from './auditSteps';
import { StatusBadge } from './StatusBadge';

interface WorkspaceShellProps {
  currentUser: AppUser;
  onLogout: () => void;
  onOpenDashboard: () => void;
  onOpenAdmin: () => void;
  data: AuditData;
  report: CalculatedReport;
  activeTab: AuditTab;
  onSelectTab: (tab: AuditTab) => void;
  statuses: Record<AuditTab, SectionStatus>;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  isDataComplete: boolean;
  onExportExcel: () => void;
  /** Less frequent actions (next fiscal year, samples, reset), shown under "More". */
  menuGroups: MenuItem[][];
  /** Notice shown under the top bar (e.g. undo after starting a new year). */
  banner?: React.ReactNode;
  children: React.ReactNode;
}

const FONT_SIZES: { id: FontSize; label: string; title: string }[] = [
  { id: 'normal', label: 'सामान्य', title: 'Normal text' },
  { id: 'large', label: 'ठूलो', title: 'Large text' },
  { id: 'xlarge', label: 'XL', title: 'Extra large text' },
];

const FontSizeSwitch: React.FC<{ value: FontSize; onChange: (v: FontSize) => void }> = ({ value, onChange }) => (
  <div role="group" aria-label="Text size (अक्षरको साइज)" className="flex items-center rounded-lg border border-[#dfe5df] bg-white p-0.5">
    <span className="px-2 text-xs font-medium text-[#66766e]" aria-hidden="true">
      अक्षर
    </span>
    {FONT_SIZES.map((s) => (
      <button
        key={s.id}
        type="button"
        title={s.title}
        aria-pressed={value === s.id}
        onClick={() => onChange(s.id)}
        className={`flex-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
          value === s.id ? 'bg-[#287b60] text-white' : 'text-[#38534a] hover:bg-[#f2f5f2]'
        }`}
      >
        {s.label}
      </button>
    ))}
  </div>
);

/**
 * Layout of the audit workspace, matching the dashboard: sidebar with every step and its
 * status, a top bar with the client, year, balance status and actions, then the section.
 */
export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  currentUser,
  onLogout,
  onOpenDashboard,
  onOpenAdmin,
  data,
  report,
  activeTab,
  onSelectTab,
  statuses,
  fontSize,
  setFontSize,
  isDataComplete,
  onExportExcel,
  menuGroups,
  banner,
  children,
}) => {
  const stepSelectId = useId();
  const step = stepFor(activeTab);
  const clientName = data.client.entityName?.trim() || 'New client (नयाँ ग्राहक)';
  const meta = [
    data.client.panNo && `PAN ${data.client.panNo}`,
    data.client.currentFiscalYear && `FY ${data.client.currentFiscalYear}`,
    `${data.auditTemplateType || 'D2'} format`,
  ].filter(Boolean);

  const textSize = fontSize === 'xlarge' ? 'text-lg' : fontSize === 'large' ? 'text-base' : 'text-sm';

  return (
    <div className={`audit-app-shell min-h-screen bg-[#f6f7f5] text-[#18352d] ${textSize}`}>
      <AppSidebar
        currentUser={currentUser}
        onLogout={onLogout}
        footerExtra={
          <div className="mb-4">
            <FontSizeSwitch value={fontSize} onChange={setFontSize} />
          </div>
        }
      >
        <SidebarLink icon={<LayoutDashboard size={18} />} label="Dashboard" onClick={onOpenDashboard} />
        {currentUser.role === 'admin' && (
          <SidebarLink icon={<Settings size={18} />} label="Administration" onClick={onOpenAdmin} />
        )}

        <div className="mt-5 mb-2 px-4 text-[11px] font-semibold uppercase tracking-wider text-[#8b9890]">
          Audit steps (चरणहरू)
        </div>
        <ol className="space-y-0.5">
          {stepsFor(data.auditTemplateType).map((s, i) => {
            const active = s.id === activeTab;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSelectTab(s.id)}
                  aria-current={active ? 'step' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                    active ? 'bg-[#287b60] text-white shadow-sm' : 'text-[#38534a] hover:bg-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      active ? 'bg-white text-[#287b60]' : 'bg-[#dfe7e1] text-[#38534a]'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-sm font-semibold">{s.english}</span>
                    <span className={`block truncate text-[11px] ${active ? 'text-white/80' : 'text-[#7b8982]'}`}>{s.nepali}</span>
                  </span>
                  <StatusBadge status={statuses[s.id]} inverted={active} />
                </button>
              </li>
            );
          })}
        </ol>
      </AppSidebar>

      <div className={SIDEBAR_OFFSET}>
        <header className="sticky top-0 z-30 border-b border-[#e5e8e3] bg-white/95 backdrop-blur no-print">
          {/* Small screens: brand, dashboard and sign-out, since the sidebar is hidden */}
          <div className="flex items-center justify-between gap-3 border-b border-[#eef1ed] px-4 py-2.5 lg:hidden">
            <Brand />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="rounded-lg p-2 text-[#38534a] hover:bg-[#f2f5f2]"
                aria-label="Dashboard"
                title="Dashboard"
              >
                <LayoutDashboard size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg p-2 text-[#38534a] hover:bg-[#f2f5f2]"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-8">
            <div className="min-w-0">
              <div className="text-xs text-[#77847d]">
                Audit workspace <span className="px-1.5 text-[#c0c8c2]">/</span>
                <span className="font-medium text-[#24473a]">{step.english}</span>
              </div>
              <h1 className="truncate text-lg font-semibold tracking-tight text-[#17382d] sm:text-xl">{clientName}</h1>
              <div className="text-xs text-[#7b8982]">{meta.join(' · ')}</div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectTab('balanceSheet')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  report.isBalancedCurrent ? 'bg-[#eff8f1] text-[#1f6b4f]' : 'bg-rose-50 text-rose-800'
                }`}
                title="Open the balance sheet"
              >
                {report.isBalancedCurrent ? <CheckCircle2 size={14} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />}
                {report.isBalancedCurrent
                  ? 'Balanced (वासलात मिलेको)'
                  : `Off by रु. ${formatNPR(report.balanceDifferenceCurrent)}`}
              </button>
              <span className="hidden rounded-full bg-[#f2f5f2] px-3 py-1.5 text-xs text-[#4d6158] xl:inline">
                Net profit <strong className="font-mono text-[#19392e]">रु. {formatNPR(report.netProfitAfterTaxCurrent)}</strong>
              </span>

              <button
                type="button"
                onClick={onExportExcel}
                className="flex items-center gap-1.5 rounded-lg border border-[#cbded1] bg-white px-3 py-2 text-xs font-semibold text-[#287b60] hover:bg-[#f2f8f3] sm:text-sm"
                title={isDataComplete ? 'Download the audit as Excel (.xlsx)' : 'Fill in the required details to download'}
              >
                {isDataComplete ? <Download size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
                Excel
              </button>
              {activeTab === 'report' ? (
                <button
                  type="button"
                  onClick={() => onSelectTab('profile')}
                  className="flex items-center gap-1.5 rounded-lg bg-[#287b60] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#21694f] sm:text-sm"
                >
                  <PenLine size={16} aria-hidden="true" /> Back to entries
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectTab('report')}
                  className="flex items-center gap-1.5 rounded-lg bg-[#287b60] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#21694f] sm:text-sm"
                >
                  <FileText size={16} aria-hidden="true" /> View report
                </button>
              )}
              <MenuButton
                ariaLabel="More actions"
                label={<MoreHorizontal size={18} aria-hidden="true" />}
                groups={menuGroups}
                className="rounded-lg border border-[#dfe5df] bg-white p-2 text-[#38534a] hover:bg-[#f2f5f2]"
              />
            </div>
          </div>

          {/* Small screens: step picker and text size instead of the sidebar */}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#eef1ed] px-4 py-2.5 lg:hidden">
            <label htmlFor={stepSelectId} className="sr-only">
              Audit step
            </label>
            <select
              id={stepSelectId}
              value={activeTab}
              onChange={(e) => onSelectTab(e.target.value as AuditTab)}
              className="min-w-0 flex-1 rounded-lg border border-[#cbd8d3] bg-white px-3 py-2 text-sm font-semibold text-[#18352d]"
            >
              {stepsFor(data.auditTemplateType).map((s, i) => (
                <option key={s.id} value={s.id}>
                  {i + 1}. {s.english} ({s.nepali}) — {statuses[s.id].label}
                </option>
              ))}
            </select>
            <FontSizeSwitch value={fontSize} onChange={setFontSize} />
          </div>
        </header>

        {banner}

        <main className="audit-workspace mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-8 md:py-9">{children}</main>

        <footer className="border-t border-[#e4e9e3] px-4 py-5 text-xs text-[#89958e] sm:px-8 no-print">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <span>नेपाल अडिट प्रतिवेदन प्रणाली · ICAN र NAS / NFRS for MEs अनुरुप</span>
            <span>आयकर ऐन, २०५८ · मूल्य अभिवृद्धि कर ऐन, २०५२</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
