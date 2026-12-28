import { migrateLegacyDate } from './utils/nepaliDate';
import React, { useState, useMemo, useEffect } from 'react';
import { AuditData, AuditTab } from './types/audit';
import { calculateAuditReport, checkAuditDataCompleteness } from './utils/auditCalculations';
import { exportAuditToExcel } from './utils/excelExporter';
import { SAMPLE_D2_NS_STEEL, SAMPLE_D3_MICRO_ENTITY, BLANK_AUDIT_TEMPLATE } from './data/sampleAudits';
import { getCurrentUser, logoutUser, AppUser } from './utils/authService';
import { runAuditChecks } from './utils/auditChecks';
import { nextFiscalYear, rollForwardToNextYear } from './utils/rollForward';

import { getSectionStatuses } from './utils/sectionStatus';
import { FontSize } from './utils/uiScale';

import { AuditDashboard } from './components/AuditDashboard';
import { WorkspaceShell } from './components/layout/WorkspaceShell';
import { AUDIT_TAB_ORDER, stepFor, stepsFor } from './components/layout/auditSteps';
import { useDialog } from './components/ui/DialogProvider';
import { PreviousYearSection } from './components/PreviousYearSection';
import { FirmClientProfile } from './components/FirmClientProfile';
import { TradingCogsSection } from './components/TradingCogsSection';
import { DailyTransactionDaybook } from './components/DailyTransactionDaybook';
import { ExpensesSection } from './components/ExpensesSection';
import { FixedAssetsSection } from './components/FixedAssetsSection';
import { BalanceSheetInputs } from './components/BalanceSheetInputs';
import { VatReconciliationSection } from './components/VatReconciliationSection';
import { TaxComputationSection } from './components/TaxComputationSection';
import { CashFlowSection } from './components/CashFlowSection';
import { D3NotesSection } from './components/D3NotesSection';
import { AuditReportPreview } from './components/AuditReportPreview';
import { LoginScreen } from './components/LoginScreen';
import { AdminPage } from './components/AdminPage';

import { ArrowLeft, ArrowRight, CalendarPlus, Files, RotateCcw, Undo2, X } from 'lucide-react';

const STORAGE_KEY = 'nepal_audit_app_current_data_v2';

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => getCurrentUser());
  const [showAdminPage, setShowAdminPage] = useState<boolean>(false);
  const [showDashboard, setShowDashboard] = useState<boolean>(true);

  // Font size setting (default: large for senior auditing practitioners)
  const [fontSize, setFontSize] = useState<FontSize>('large');
  const dialog = useDialog();
  const [activeTab, setActiveTab] = useState<AuditTab>('profile');

  // Default to clean empty template as required by user; load saved only if custom-entered
  const [data, setData] = useState<AuditData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // If it was the old hardcoded sample, ignore so user starts with clean empty fields
        if (parsed && parsed.client?.entityName && parsed.client.entityName !== 'N.S. Steel Furniture Center') {
          // Older saves held free-text or A.D. dates; convert them to B.S. YYYY-MM-DD where possible.
          return {
            ...parsed,
            // The D3 format became the NFRS format; older saves open in it.
            auditTemplateType: parsed.auditTemplateType === 'D3' ? 'NFRS' : parsed.auditTemplateType,
            client: {
              ...parsed.client,
              regdDate: migrateLegacyDate(parsed.client.regdDate),
              reportingPeriodEnd: migrateLegacyDate(parsed.client.reportingPeriodEnd),
            },
            auditor: parsed.auditor
              ? { ...parsed.auditor, reportDate: migrateLegacyDate(parsed.auditor.reportDate) }
              : parsed.auditor,
          };
        }
      }
    } catch (err) {
      console.error('Failed to parse saved audit data', err);
    }
    return BLANK_AUDIT_TEMPLATE;
  });

  // Handle browser Back button when moving from dashboard to workspace
useEffect(() => {
  if (!currentUser || showDashboard || showAdminPage) return;

  // Add a browser history entry for the audit workspace
  window.history.pushState(
    { page: 'audit-workspace' },
    '',
    window.location.href
  );

  const handlePopState = () => {
    setShowDashboard(true);
    setShowAdminPage(false);
  };

  window.addEventListener('popstate', handlePopState);

  return () => {
    window.removeEventListener('popstate', handlePopState);
  };
}, [currentUser, showDashboard, showAdminPage]);

  // Auto-save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to save to localStorage', err);
    }
  }, [data]);

  // Instant reactive financial calculation engine
  const report = useMemo(() => calculateAuditReport(data), [data]);

  // Strict completeness check across mandatory audit entity & auditor fields
  const completenessStatus = useMemo(() => checkAuditDataCompleteness(data), [data]);
  const isDataComplete = completenessStatus.isComplete;

  // Cross-checks between sections (balance sheet, VAT Rec vs trading, openings vs last year…)
  const auditChecks = useMemo(() => runAuditChecks(data, report), [data, report]);

  // Status badge of each step (problems from the cross-checks, or whether anything is entered)
  const sectionStatuses = useMemo(
    () => getSectionStatuses(AUDIT_TAB_ORDER, data, report, auditChecks),
    [data, report, auditChecks]
  );

  // The finished year kept after "Start next fiscal year", so the step can be undone.
  const [rolledFrom, setRolledFrom] = useState<AuditData | null>(null);

  // Handlers
 const handleLogout = () => {
  logoutUser();
  setCurrentUser(null);
  setShowAdminPage(false);
  setShowDashboard(true);
};

  const handleTemplateTypeChange = (type: 'D2' | 'NFRS') => {
    setData((prev) => ({
      ...prev,
      auditTemplateType: type,
      client: {
        ...prev.client,
        accountingStandard:
          type === 'D2'
            ? 'Nepal Accounting Standards (NAS)'
            : 'NFRS for MEs (Nepal Financial Reporting Standard for Micro Entities)',
      },
    }));
  };

  const handleAuditorChange = (auditor: AuditData['auditor']) => {
    setData((prev) => ({ ...prev, auditor }));
  };

  const handleClientChange = (client: AuditData['client']) => {
    setData((prev) => ({ ...prev, client }));
  };

  const handleTradingChange = (trading: AuditData['trading']) => {
    setData((prev) => ({ ...prev, trading }));
  };

  const handleAdminExpensesChange = (adminExpenses: AuditData['adminExpenses']) => {
    setData((prev) => ({ ...prev, adminExpenses }));
  };

  const handleOtherIncomeChange = (otherIncome: AuditData['otherIncome']) => {
    setData((prev) => ({ ...prev, otherIncome }));
  };

  const handleFinanceChange = (finance: AuditData['finance']) => {
    setData((prev) => ({ ...prev, finance }));
  };

  const handleFixedAssetsChange = (fixedAssets: AuditData['fixedAssets']) => {
    setData((prev) => ({ ...prev, fixedAssets }));
  };

  const handleCapitalChange = (capital: AuditData['capital']) => {
    setData((prev) => ({ ...prev, capital }));
  };

  const handleReservesChange = (reserves: AuditData['reserves']) => {
    setData((prev) => ({ ...prev, reserves }));
  };

  const handleCurrentAssetsChange = (currentAssets: AuditData['currentAssets']) => {
    setData((prev) => ({ ...prev, currentAssets }));
  };

  const handleCurrentLiabilitiesChange = (currentLiabilities: AuditData['currentLiabilities']) => {
    setData((prev) => ({ ...prev, currentLiabilities }));
  };

  const handleNonCurrentLiabilitiesChange = (nonCurrentLiabilities: AuditData['nonCurrentLiabilities']) => {
    setData((prev) => ({ ...prev, nonCurrentLiabilities }));
  };

  const handleVatChange = (vatReconciliation: AuditData['vatReconciliation']) => {
    setData((prev) => ({ ...prev, vatReconciliation }));
  };

  const handleVatOpeningChange = (vatOpeningBalance: AuditData['vatOpeningBalance']) => {
    setData((prev) => ({ ...prev, vatOpeningBalance }));
  };

  const handleDaybookChange = (daybook: AuditData['daybook']) => {
    setData((prev) => ({ ...prev, daybook }));
  };

  const handleTaxSettingsChange = (taxSettings: AuditData['taxSettings']) => {
    setData((prev) => ({ ...prev, taxSettings }));
  };

  /** Merges changed groups from the Previous Year tab. */
  const handlePreviousYearFiguresChange = (patch: Partial<AuditData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  // The NFRS Notes step exists only in the NFRS format; leave it if the format changes to D2.
  useEffect(() => {
    if (activeTab === 'd3Notes' && data.auditTemplateType !== 'NFRS') setActiveTab('profile');
  }, [activeTab, data.auditTemplateType]);

  const openTab = (tab: AuditTab) => {
    setActiveTab(tab);
    setShowDashboard(false);
    window.scrollTo({ top: 0 });
  };

  const startNextFiscalYear = async () => {
    const fy = data.client.currentFiscalYear;
    const nextFY = nextFiscalYear(fy);
    if (!nextFY) {
      await dialog.notify({
        title: 'Fiscal year needed (आर्थिक वर्ष चाहिन्छ)',
        message: 'Enter the current fiscal year on the Firm & Client step first, e.g. 2081/82.',
        tone: 'warning',
      });
      return;
    }
    const confirmed = await dialog.confirm({
      title: `Start fiscal year ${nextFY}? (अर्को आर्थिक वर्ष सुरु गर्ने?)`,
      items: [
        <>Closing figures of {fy} become the openings of {nextFY}: capital, surplus, stock, fixed assets, VAT balance, daybook bank and cash.</>,
        <>{fy} figures move to the previous-year column.</>,
        <>Sales, purchases, expenses, VAT months, daybook entries and year-end balances start empty.</>,
      ],
      note: report.isBalancedCurrent ? (
        <>This replaces {fy} in this browser. Download it to Excel first if you need a copy; you can undo until you leave this page.</>
      ) : (
        <>
          {fy}'s balance sheet is off by रु. {report.balanceDifferenceCurrent.toFixed(2)}; the previous-year column of {nextFY} will
          carry the same difference. This replaces {fy} in this browser; you can undo until you leave this page.
        </>
      ),
      tone: 'warning',
      confirmLabel: `Start ${nextFY}`,
    });
    if (!confirmed) return;
    setRolledFrom(data);
    setData(rollForwardToNextYear(data, report));
    setActiveTab('profile');
  };

  const undoNextFiscalYear = async () => {
    if (!rolledFrom) return;
    const ok = await dialog.confirm({
      title: `Go back to ${rolledFrom.client.currentFiscalYear}?`,
      message: `Anything entered in ${data.client.currentFiscalYear} since starting it will be lost.`,
      tone: 'warning',
      confirmLabel: `Back to ${rolledFrom.client.currentFiscalYear}`,
    });
    if (ok) {
      setData(rolledFrom);
      setRolledFrom(null);
    }
  };

  const loadSample = async (sample: AuditData, name: string) => {
    const ok = await dialog.confirm({
      title: `Load the ${name} sample?`,
      message: 'The sample replaces the audit currently in this browser.',
      tone: 'warning',
      confirmLabel: 'Load sample',
    });
    if (ok) {
      setData(sample);
      setRolledFrom(null);
      setActiveTab('profile');
    }
  };

  const resetToBlank = async () => {
    const ok = await dialog.confirm({
      title: 'Clear the whole audit? (सबै विवरण मेटाउने?)',
      message: `Every entry for ${data.client.entityName || 'this client'} is deleted and a blank form starts.`,
      note: 'This cannot be undone. Download to Excel first if you need a copy.',
      tone: 'danger',
      requireText: 'RESET',
      confirmLabel: 'Clear everything',
    });
    if (ok) {
      setData(BLANK_AUDIT_TEMPLATE);
      setRolledFrom(null);
      setActiveTab('profile');
    }
  };

  const handleExportExcel = async () => {
    if (!isDataComplete) {
      const go = await dialog.confirm({
        title: 'Required details missing (आवश्यक विवरण बाँकी)',
        message: 'Fill these in before downloading Excel:',
        items: completenessStatus.missingFields,
        confirmLabel: 'Go to Firm & Client',
        cancelLabel: 'Close',
      });
      if (go) openTab('profile');
      return;
    }
    exportAuditToExcel(data, report);
  };

  const visibleTabs = stepsFor(data.auditTemplateType).map((s) => s.id);
  const currentTabIndex = visibleTabs.indexOf(activeTab);
  const prevTab = currentTabIndex > 0 ? visibleTabs[currentTabIndex - 1] : null;
  const nextTab = currentTabIndex >= 0 && currentTabIndex < visibleTabs.length - 1 ? visibleTabs[currentTabIndex + 1] : null;

  // 1. Not logged in: login screen
  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setShowDashboard(true);
          setShowAdminPage(false);
        }}
        fontSize={fontSize}
      />
    );
  }

  // 2. Admin page
  if (showAdminPage) {
    return (
      <AdminPage
        currentUser={currentUser}
        onBackToAudit={() => {
          setShowAdminPage(false);
          setShowDashboard(true);
        }}
        onLogout={handleLogout}
        currentAuditData={data}
        onLoadAuditRecord={(loaded) => setData(loaded)}
      />
    );
  }

  // 3. Dashboard after login
  if (showDashboard) {
    return (
      <AuditDashboard
        currentUser={currentUser}
        data={data}
        report={report}
        missingFields={completenessStatus.missingFields}
        checks={auditChecks}
        onOpenTab={openTab}
        onOpenAudit={() => openTab('profile')}
        onOpenAdmin={() => setShowAdminPage(true)}
        onLogout={handleLogout}
      />
    );
  }

  const rolloverBanner = rolledFrom && (
    <div className="border-b border-[#cfe5d6] bg-[#eff8f1] px-4 py-2.5 sm:px-8 no-print" role="status">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 text-sm text-[#1f4d3c]">
        <span>
          Fiscal year <strong>{data.client.currentFiscalYear}</strong> started from{' '}
          <strong>{rolledFrom.client.currentFiscalYear}</strong>. Confirm the Ashadh VAT balance on the VAT Rec step.
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undoNextFiscalYear}
            className="flex items-center gap-1.5 rounded-lg border border-[#b9d8c4] bg-white px-3 py-1 text-xs font-semibold text-[#1f4d3c] hover:bg-[#f6fbf7]"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Undo
          </button>
          <button
            type="button"
            onClick={() => setRolledFrom(null)}
            className="rounded p-1 text-[#1f4d3c] hover:bg-white"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  // 4. Audit workspace
  return (
    <WorkspaceShell
      currentUser={currentUser}
      onLogout={handleLogout}
      onOpenDashboard={() => setShowDashboard(true)}
      onOpenAdmin={() => setShowAdminPage(true)}
      data={data}
      report={report}
      activeTab={activeTab}
      onSelectTab={openTab}
      statuses={sectionStatuses}
      fontSize={fontSize}
      setFontSize={setFontSize}
      isDataComplete={isDataComplete}
      onExportExcel={handleExportExcel}
      banner={rolloverBanner}
      menuGroups={[
        [
          {
            icon: <CalendarPlus size={18} />,
            label: 'Start next fiscal year (अर्को आर्थिक वर्ष)',
            description: 'Carry closing figures into next year’s openings',
            onSelect: startNextFiscalYear,
          },
        ],
        [
          {
            icon: <Files size={18} />,
            label: 'Load D2 sample',
            description: 'N.S. Steel Furniture Center',
            onSelect: () => loadSample(SAMPLE_D2_NS_STEEL, 'D2'),
          },
          {
            icon: <Files size={18} />,
            label: 'Load NFRS sample',
            description: 'M/S Example Construction Suppliers (made-up)',
            onSelect: () => loadSample(SAMPLE_D3_MICRO_ENTITY, 'NFRS'),
          },
        ],
        [
          {
            icon: <RotateCcw size={18} />,
            label: 'Clear audit (खाली फारम)',
            description: 'Delete every entry and start a blank form',
            onSelect: resetToBlank,
            danger: true,
          },
        ],
      ]}
    >
      {activeTab === 'profile' && (
        <FirmClientProfile
          auditor={data.auditor}
          client={data.client}
          onAuditorChange={handleAuditorChange}
          onClientChange={handleClientChange}
          fontSize={fontSize}
          auditTemplateType={data.auditTemplateType || 'D2'}
          onTemplateTypeChange={handleTemplateTypeChange}
        />
      )}

      {activeTab === 'trading' && (
        <TradingCogsSection data={data} report={report} onChange={handleTradingChange} fontSize={fontSize} />
      )}

      {activeTab === 'daybook' && <DailyTransactionDaybook data={data} onChange={handleDaybookChange} fontSize={fontSize} />}

      {activeTab === 'expenses' && (
        <ExpensesSection
          data={data}
          report={report}
          onAdminExpensesChange={handleAdminExpensesChange}
          onOtherIncomeChange={handleOtherIncomeChange}
          onFinanceChange={handleFinanceChange}
          fontSize={fontSize}
        />
      )}

      {activeTab === 'fixedAssets' && (
        <FixedAssetsSection data={data} report={report} onChange={handleFixedAssetsChange} fontSize={fontSize} />
      )}

      {activeTab === 'balanceSheet' && (
        <BalanceSheetInputs
          data={data}
          report={report}
          onCapitalChange={handleCapitalChange}
          onReservesChange={handleReservesChange}
          onCurrentAssetsChange={handleCurrentAssetsChange}
          onCurrentLiabilitiesChange={handleCurrentLiabilitiesChange}
          onNonCurrentLiabilitiesChange={handleNonCurrentLiabilitiesChange}
          fontSize={fontSize}
        />
      )}

      {activeTab === 'previousYear' && (
        <PreviousYearSection data={data} report={report} onChange={handlePreviousYearFiguresChange} fontSize={fontSize} />
      )}

      {activeTab === 'd3Notes' && (
        <D3NotesSection
          data={data}
          report={report}
          onD3Change={(d3) => setData((prev) => ({ ...prev, d3 }))}
          onCurrentLiabilitiesChange={handleCurrentLiabilitiesChange}
          onAdminExpensesChange={handleAdminExpensesChange}
          onGoTo={openTab}
          fontSize={fontSize}
        />
      )}

      {activeTab === 'vat' && (
        <VatReconciliationSection
          data={data}
          report={report}
          onChange={handleVatChange}
          onOpeningChange={handleVatOpeningChange}
          onOutstandingChange={(vatOutstandingPayable) => setData((prev) => ({ ...prev, vatOutstandingPayable }))}
          onSyncBalanceSheet={() =>
            setData((prev) => ({ ...prev, currentAssets: { ...prev.currentAssets, useVatRegisterReceivable: true } }))
          }
          fontSize={fontSize}
        />
      )}

      {activeTab === 'tax' && (
        <TaxComputationSection
          data={data}
          report={report}
          onTaxSettingsChange={handleTaxSettingsChange}
          onFinanceChange={handleFinanceChange}
          onLossAdjustmentChange={(current) =>
            setData((prev) => ({
              ...prev,
              priorYearLossAdjustment: { previousYear: prev.priorYearLossAdjustment?.previousYear || 0, current },
            }))
          }
          fontSize={fontSize}
        />
      )}

      {activeTab === 'cashFlow' && (
        <CashFlowSection
          data={data}
          report={report}
          onChange={(cashFlowInputs) => setData((prev) => ({ ...prev, cashFlowInputs }))}
          fontSize={fontSize}
        />
      )}

      {activeTab === 'report' && (
        <AuditReportPreview
          data={data}
          report={report}
          checks={auditChecks}
          onGoTo={openTab}
          onBackToEdit={() => setActiveTab('profile')}
          onExportExcel={handleExportExcel}
        />
      )}

      {/* Previous / Next step */}
      {activeTab !== 'report' && (
        <nav aria-label="Step navigation" className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#dfe5df] pt-6 no-print">
          <div>
            {prevTab && (
              <button
                type="button"
                onClick={() => openTab(prevTab)}
                className="flex items-center gap-2 rounded-xl border border-[#d4ddd7] bg-white px-5 py-2.5 text-sm font-semibold text-[#38534a] hover:bg-[#f4f7f5]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous: {stepFor(prevTab).english}</span>
              </button>
            )}
          </div>
          {nextTab && (
            <button
              type="button"
              onClick={() => openTab(nextTab)}
              className="flex items-center gap-2 rounded-xl bg-[#287b60] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#21694f]"
            >
              <span>Next: {stepFor(nextTab).english}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </nav>
      )}
    </WorkspaceShell>
  );
}
