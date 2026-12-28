import React from 'react';
import { AlertTriangle, CheckCircle2, History } from 'lucide-react';
import { AuditData, CalculatedReport } from '../types/audit';
import { formatNPR } from '../utils/auditCalculations';
import { FontSize, uiScale } from '../utils/uiScale';
import { NumberInput } from './NumberInput';

interface PreviousYearSectionProps {
  data: AuditData;
  report: CalculatedReport;
  /** Merges the changed groups into the audit. */
  onChange: (patch: Partial<AuditData>) => void;
  fontSize: FontSize;
}

interface FieldDef {
  id: string;
  label: string;
  value: number | undefined;
  set: (v: number) => void;
  hint?: string;
  allowNegative?: boolean;
}

/**
 * Every previous-year (comparative) figure in one place. "Start next fiscal year" fills
 * these in; for a client's first year in the software they are typed from last year's
 * audited statements. Trading and expense comparatives can also be edited on their own tabs.
 */
export const PreviousYearSection: React.FC<PreviousYearSectionProps> = ({ data, report, onChange, fontSize }) => {
  const { labelSize, inputSize } = uiScale(fontSize);
  const prevFY = data.client.previousFiscalYear || 'previous year';
  const previousYear = data.previousYear ?? { depreciation: 0, taxProvision: 0, drawings: 0 };

  const trading = (key: keyof AuditData['trading']) => (v: number) => onChange({ trading: { ...data.trading, [key]: v } });
  const otherIncome = (key: keyof AuditData['otherIncome']) => (v: number) =>
    onChange({ otherIncome: { ...data.otherIncome, [key]: v } });
  const finance = (key: keyof AuditData['finance']) => (v: number) => onChange({ finance: { ...data.finance, [key]: v } });
  const capital = (key: keyof AuditData['capital']) => (v: number) => onChange({ capital: { ...data.capital, [key]: v } });
  const assets = (key: keyof AuditData['currentAssets']) => (v: number) =>
    onChange({ currentAssets: { ...data.currentAssets, [key]: v } });
  const liabilities = (key: keyof AuditData['currentLiabilities']) => (v: number) =>
    onChange({ currentLiabilities: { ...data.currentLiabilities, [key]: v } });
  const longTerm = (key: keyof AuditData['nonCurrentLiabilities']) => (v: number) =>
    onChange({ nonCurrentLiabilities: { ...data.nonCurrentLiabilities, [key]: v } });
  const prev = (key: keyof typeof previousYear) => (v: number) => onChange({ previousYear: { ...previousYear, [key]: v } });

  const profitAndLoss: FieldDef[] = [
    { id: 'py-sales', label: 'Sales (बिक्री)', value: data.trading.previousYearSales, set: trading('previousYearSales'), hint: 'Total sales, including non-VAT sales' },
    {
      id: 'py-non-vat-sales',
      label: 'Non-VAT Sales (भ्याट नलाग्ने बिक्री)',
      value: data.trading.previousYearVatFreeSales,
      set: trading('previousYearVatFreeSales'),
      hint: 'Part of Sales above; shown on its own line in NFRS Note 3.13',
    },
    { id: 'py-opening-stock', label: 'Opening Stock (सुरु मौज्दात)', value: data.trading.previousYearOpeningStock, set: trading('previousYearOpeningStock') },
    { id: 'py-purchases', label: 'Purchases (खरिद)', value: data.trading.previousYearPurchases, set: trading('previousYearPurchases') },
    { id: 'py-transport', label: 'Local Transportation (ढुवानी)', value: data.trading.previousYearLocalTransportation, set: trading('previousYearLocalTransportation') },
    { id: 'py-wages', label: 'Direct Wages (प्रत्यक्ष ज्याला)', value: data.trading.previousYearDirectWages, set: trading('previousYearDirectWages') },
    { id: 'py-closing-stock', label: 'Closing Stock (अन्तिम मौज्दात)', value: data.trading.previousYearClosingStock, set: trading('previousYearClosingStock'), hint: 'Also shown as an asset on the balance sheet' },
    { id: 'py-bank-interest', label: 'Bank Interest Income (बैंक ब्याज आम्दानी)', value: data.otherIncome.previousYearBankInterest, set: otherIncome('previousYearBankInterest') },
    { id: 'py-misc-income', label: 'Miscellaneous Income (अन्य आम्दानी)', value: data.otherIncome.previousYearMiscellaneousIncome, set: otherIncome('previousYearMiscellaneousIncome') },
    { id: 'py-interest', label: 'Interest on Loan (ऋणको ब्याज)', value: data.finance.previousYearInterestOnLoan, set: finance('previousYearInterestOnLoan') },
    { id: 'py-bank-charges', label: 'Bank Charges (बैंक शुल्क)', value: data.finance.previousYearBankCharges, set: finance('previousYearBankCharges') },
    {
      id: 'py-loss-adjustment',
      label: 'Loss Adjustment of Previous Year (नोक्सानी समायोजन)',
      value: data.priorYearLossAdjustment?.previousYear,
      set: (v) => onChange({ priorYearLossAdjustment: { current: data.priorYearLossAdjustment?.current || 0, previousYear: v } }),
      allowNegative: true,
      hint: 'Deducted after profit before tax',
    },
    { id: 'py-tax', label: 'Income Tax Provision (आयकर व्यवस्था)', value: previousYear.taxProvision, set: prev('taxProvision'), hint: 'Also shown under current liabilities' },
  ];

  const equity: FieldDef[] = [
    { id: 'py-capital', label: 'Opening Capital (सुरुको पूँजी)', value: data.capital.previousYearCapital, set: capital('previousYearCapital') },
    { id: 'py-additional', label: 'Additional Investment (थप लगानी)', value: data.capital.previousYearAdditional, set: capital('previousYearAdditional') },
    {
      id: 'py-opening-surplus',
      label: 'Opening Surplus (सुरुको सञ्चित नाफा)',
      value: data.reserves.previousYearOpeningSurplus,
      set: (v) => onChange({ reserves: { ...data.reserves, previousYearOpeningSurplus: v } }),
      allowNegative: true,
      hint: 'Negative for accumulated losses',
    },
    { id: 'py-drawings', label: "Proprietor's Drawings (निजी खर्च)", value: previousYear.drawings, set: prev('drawings') },
  ];

  const currentAssets: FieldDef[] = [
    { id: 'py-cash', label: 'Cash & Bank (नगद तथा बैंक)', value: data.currentAssets.previousYearCashAndBank, set: assets('previousYearCashAndBank') },
    { id: 'py-debtors', label: 'Sundry Debtors (असामी)', value: data.currentAssets.previousYearSundryDebtors, set: assets('previousYearSundryDebtors') },
    { id: 'py-advance-tax', label: 'Advance Income Tax / TDS (अग्रिम आयकर)', value: data.currentAssets.previousYearAdvanceIncomeTax, set: assets('previousYearAdvanceIncomeTax') },
    {
      id: 'py-vat',
      label: 'VAT Receivable (भ्याट लिनुपर्ने)',
      value: data.currentAssets.previousYearVatReceivable,
      set: assets('previousYearVatReceivable'),
      allowNegative: true,
      hint: 'Use VAT Payable under Liabilities for a payable',
    },
    { id: 'py-advances', label: 'Loans & Advances / Deposits (पेश्की तथा धरौटी)', value: data.currentAssets.previousYearLoansAndAdvances, set: assets('previousYearLoansAndAdvances') },
  ];

  const liabilityFields: FieldDef[] = [
    { id: 'py-creditors', label: 'Sundry Creditors (साहु)', value: data.currentLiabilities.previousYearSundryCreditors, set: liabilities('previousYearSundryCreditors') },
    { id: 'py-overdraft', label: 'Bank Overdraft (ओभरड्राफ्ट)', value: data.currentLiabilities.previousYearBankOverdraft, set: liabilities('previousYearBankOverdraft') },
    { id: 'py-short-term-loan', label: 'Short-Term Loan (अल्पकालीन ऋण)', value: data.currentLiabilities.previousYearShortTermLoan, set: liabilities('previousYearShortTermLoan') },
    { id: 'py-demand-loan', label: 'Demand Loan (माग कर्जा)', value: data.currentLiabilities.previousYearDemandLoan, set: liabilities('previousYearDemandLoan') },
    { id: 'py-audit-fee', label: 'Audit Fee Payable (लेखापरीक्षण शुल्क)', value: data.currentLiabilities.previousYearAuditFeePayable, set: liabilities('previousYearAuditFeePayable') },
    { id: 'py-tds-audit', label: 'TDS on Audit Fee', value: data.currentLiabilities.previousYearTdsOnAuditFeePayable, set: liabilities('previousYearTdsOnAuditFeePayable') },
    { id: 'py-tds-rent', label: 'TDS on House Rent', value: data.currentLiabilities.previousYearTdsOnHouseRentPayable, set: liabilities('previousYearTdsOnHouseRentPayable') },
    { id: 'py-tds-transport', label: 'TDS on Transportation', value: data.currentLiabilities.previousYearTdsOnTransportationPayable, set: liabilities('previousYearTdsOnTransportationPayable') },
    { id: 'py-tds-salary', label: 'Salary TDS', value: data.currentLiabilities.previousYearSalaryTdsPayable, set: liabilities('previousYearSalaryTdsPayable') },
    { id: 'py-interest-payable', label: 'Interest Payable (तिर्न बाँकी ब्याज)', value: data.currentLiabilities.previousYearInterestPayable, set: liabilities('previousYearInterestPayable') },
    { id: 'py-other-payables', label: 'Other Payables (अन्य दायित्व)', value: data.currentLiabilities.previousYearOtherPayables, set: liabilities('previousYearOtherPayables') },
    { id: 'py-vat-payable', label: 'VAT Payable (भ्याट तिर्नुपर्ने)', value: data.currentLiabilities.previousYearVatPayable, set: liabilities('previousYearVatPayable') },
    { id: 'py-lt-loans', label: 'Long-Term Bank Loans (दीर्घकालीन ऋण)', value: data.nonCurrentLiabilities.previousYearLongTermBankLoans, set: longTerm('previousYearLongTermBankLoans') },
    { id: 'py-lt-other', label: 'Other Long-Term Borrowings', value: data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings, set: longTerm('previousYearOtherLongTermBorrowings') },
  ];

  const renderField = (f: FieldDef) => (
    <div key={f.id}>
      <label htmlFor={f.id} className={`block text-[#38534a] mb-1 ${labelSize}`}>
        {f.label}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a998f]">
          रु.
        </span>
        <NumberInput
          id={f.id}
          value={f.value}
          onValueChange={f.set}
          allowNegative={f.allowNegative}
          placeholder="0.00"
          aria-describedby={f.hint ? `${f.id}-hint` : undefined}
          className={`w-full pl-9 pr-3 font-mono text-[#18352d] ${inputSize}`}
        />
      </div>
      {f.hint && (
        <span id={`${f.id}-hint`} className="mt-1 block text-xs text-[#7b8982]">
          {f.hint}
        </span>
      )}
    </div>
  );

  const card = (title: string, subtitle: string, fields: FieldDef[], footer?: React.ReactNode) => (
    <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
      <h3 className="text-lg font-semibold text-[#18382e]">{title}</h3>
      <p className="mt-0.5 mb-5 text-sm text-[#7b8982]">{subtitle}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">{fields.map(renderField)}</div>
      {footer}
    </section>
  );

  const total = (label: string, value: number) => (
    <div className="mt-5 flex items-center justify-between rounded-lg bg-[#f4f7f5] px-4 py-2.5 text-sm font-semibold text-[#29483b]">
      <span>{label}</span>
      <span className="font-mono">रु. {formatNPR(value)}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-[#eaf4ef] p-2.5 text-[#287b60]">
              <History size={22} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#17382d]">
                Previous Year Figures (अघिल्लो वर्षका तुलनात्मक रकम)
              </h2>
              <p className="mt-1 text-sm text-[#7b8982] max-w-2xl">
                F.Y. {prevFY}. These appear only in the previous-year column of the report. "Start next fiscal year"
                fills them in from last year's audit; for a new client, copy them from last year's audited statements.
              </p>
            </div>
          </div>
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
              report.isBalancedPrevious ? 'bg-[#eff8f1] text-[#1f6b4f]' : 'bg-amber-50 text-amber-900'
            }`}
          >
            {report.isBalancedPrevious ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
            <span>
              {report.isBalancedPrevious
                ? 'Previous-year balance sheet balances'
                : `Previous-year balance sheet is off by रु. ${formatNPR(report.balanceDifferencePrevious)}`}
            </span>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['Profit before tax', report.profitBeforeTaxPrevious],
            ['Net profit after tax', report.netProfitAfterTaxPrevious],
            ['Capital & liabilities', report.totalLiabilitiesAndEquityPrevious],
            ['Total assets', report.totalAssetsPrevious],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-xl border border-[#e7ebe6] bg-[#fbfcfa] px-4 py-3">
              <dt className="text-xs text-[#7b8982]">{label}</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#19392e]">रु. {formatNPR(value as number)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {card(
        'Profit & Loss',
        'Trading account, other income and charges. Depreciation is typed per asset on the Fixed Assets tab.',
        profitAndLoss,
        <>
          <div className="mt-5 flex items-center justify-between rounded-lg border border-dashed border-[#d4ddd7] px-4 py-2.5 text-sm text-[#4d6158]">
            <span>Depreciation (ह्रासकट्टी), from the Fixed Assets tab</span>
            <span className="font-mono">रु. {formatNPR(report.totalDepreciationPrevious)}</span>
          </div>
          {total('Profit before tax', report.profitBeforeTaxPrevious)}
        </>
      )}

      {data.adminExpenses.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-[#18382e]">Administrative Expenses (प्रशासनिक खर्च)</h3>
          <p className="mt-0.5 mb-5 text-sm text-[#7b8982]">Rows come from the P&L Expenses tab</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">
            {data.adminExpenses.map((e) =>
              renderField({
                id: `py-expense-${e.id}`,
                label: `${e.particular}${e.nepaliLabel ? ` (${e.nepaliLabel})` : ''}`,
                value: e.previousYear,
                set: (v) =>
                  onChange({ adminExpenses: data.adminExpenses.map((x) => (x.id === e.id ? { ...x, previousYear: v } : x)) }),
              })
            )}
          </div>
          {total('Total administrative expenses', report.totalAdminExpensesPrevious)}
        </section>
      )}

      {card('Capital & Reserves', 'Proprietor’s capital and retained earnings', equity, total('Total equity', report.totalEquityPrevious))}


      {card('Current Assets', 'Year-end balances', currentAssets, total('Total current assets', report.totalCurrentAssetsPrevious))}
      {card(
        'Liabilities',
        'Current liabilities and long-term borrowings',
        liabilityFields,
        total('Total current liabilities (incl. tax provision)', report.totalCurrentLiabilitiesPrevious)
      )}
    </div>
  );
};
