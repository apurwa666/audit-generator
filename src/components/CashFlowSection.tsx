import React from 'react';
import { AlertTriangle, Banknote, CheckCircle2 } from 'lucide-react';
import { AuditData, CalculatedReport, CashFlowInputs, CashFlowYear } from '../types/audit';
import { formatNPR } from '../utils/auditCalculations';
import { D3CashFlowYear, d3CashFlow, getD3Figures } from '../utils/d3Statements';
import { FontSize, uiScale } from '../utils/uiScale';
import { NumberInput } from './NumberInput';

interface CashFlowSectionProps {
  data: AuditData;
  report: CalculatedReport;
  onChange: (inputs: CashFlowInputs) => void;
  fontSize: FontSize;
}

interface FieldDef {
  key: keyof CashFlowInputs;
  label: string;
  hint?: string;
  /** Typed as a signed cash effect (+ in, − out). Otherwise a positive amount. */
  signed?: boolean;
  placeholder?: string;
}


/**
 * Cash flow statement figures that cannot be worked out from the balance sheet: tax paid,
 * other current assets, investing movements, and every previous-year change (the app does
 * not hold the year before last). This year's working-capital changes are calculated.
 */
export const CashFlowSection: React.FC<CashFlowSectionProps> = ({ data, report, onChange, fontSize }) => {
  const { labelSize, inputSize } = uiScale(fontSize);
  const inputs = data.cashFlowInputs ?? {};
  const currentFY = data.client.currentFiscalYear || 'this year';
  const prevFY = data.client.previousFiscalYear || 'previous year';
  const isD3 = data.auditTemplateType === 'NFRS';
  // NFRS prints its own layout; this step follows whichever format the report uses.
  const shown: { current: CashFlowYear | D3CashFlowYear; previous: CashFlowYear | D3CashFlowYear } = isD3
    ? d3CashFlow(data, report, getD3Figures(data, report))
    : report.cashFlow;
  const { current, previous } = shown;

  const set = (key: keyof CashFlowInputs) => (v: number) => onChange({ ...inputs, [key]: v });

  const renderField = (f: FieldDef) => {
    const id = `cf-${f.key}`;
    return (
      <div key={f.key}>
        <label htmlFor={id} className={`block text-[#38534a] mb-1 ${labelSize}`}>
          {f.label}
        </label>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a998f]">
            रु.
          </span>
          <NumberInput
            id={id}
            value={inputs[f.key]}
            onValueChange={set(f.key)}
            allowNegative={f.signed}
            placeholder={f.placeholder ?? '0.00'}
            aria-describedby={f.hint ? `${id}-hint` : undefined}
            className={`w-full pl-9 pr-3 font-mono text-[#18352d] ${inputSize}`}
          />
        </div>
        {f.hint && (
          <span id={`${id}-hint`} className="mt-1 block text-xs text-[#7b8982]">
            {f.hint}
          </span>
        )}
      </div>
    );
  };

  const signedHint = 'Negative for cash going out';

  const currentFields: FieldDef[] = [
    { key: 'otherCurrentAssetsChange', label: 'Increase/Decrease in other current assets', signed: true, hint: 'Negative for an increase' },
    // NFRS works tax paid out itself (last year's tax liability).
    ...(isD3 ? [] : [{ key: 'taxPaid', label: 'Tax Paid (कर भुक्तानी)', hint: 'Amount paid; shown in brackets' } as FieldDef]),
    { key: 'loansChange', label: 'Increase/Decrease in Loans (investing)', signed: true, hint: signedHint },
    { key: 'depositsChange', label: 'Increase/Decrease in Deposits (investing)', signed: true, hint: signedHint },
    { key: 'investment', label: 'Investment', signed: true, hint: signedHint },
  ];

  const previousFields: FieldDef[] = [
    {
      key: 'previousYearCurrentAssetsChange',
      label: 'Increase/Decrease in Current Assets',
      signed: true,
      hint: 'Excluding cash. Negative for an increase',
    },
    {
      key: 'previousYearCurrentLiabilitiesChange',
      label: 'Increase/Decrease in Current Liabilities',
      signed: true,
      hint: 'Excluding the tax provision. Negative for a decrease',
    },
    { key: 'previousYearOtherCurrentAssetsChange', label: 'Increase/Decrease in other current assets', signed: true, hint: 'Negative for an increase' },
    { key: 'previousYearTaxPaid', label: 'Tax Paid (कर भुक्तानी)', hint: 'Amount paid; shown in brackets' },
    { key: 'previousYearPurchaseOfFixedAssets', label: 'Purchase of Fixed Assets / Investments', hint: 'Amount paid; shown in brackets' },
    { key: 'previousYearSaleOfFixedAssets', label: 'Sales of Fixed Assets' },
    { key: 'previousYearLoansChange', label: 'Increase/Decrease in Loans (investing)', signed: true, hint: signedHint },
    { key: 'previousYearDepositsChange', label: 'Increase/Decrease in Deposits (investing)', signed: true, hint: signedHint },
    { key: 'previousYearInvestment', label: 'Investment', signed: true, hint: signedHint },
    {
      key: 'previousYearCapitalChange',
      label: "Proprietor's Capital increase/(decrease)",
      signed: true,
      placeholder: formatNPR(data.capital.previousYearAdditional || 0),
      hint: 'Left empty, the previous year’s additional investment is used',
    },
    { key: 'previousYearLoanChange', label: 'Loan increase/(decrease) (financing)', signed: true, hint: 'Negative for a repayment' },
    {
      key: 'previousYearOpeningCash',
      label: `Cash and Bank Balance at the start of F.Y. ${prevFY}`,
      hint: 'The closing cash of the year before',
    },
  ];

  const d3PreviousFields: FieldDef[] = [
    { key: 'previousYearReceivablesChange', label: 'Increase/Decrease in Current Assets (receivables and investments)', signed: true, hint: 'Negative for an increase' },
    { key: 'previousYearInventoriesChange', label: 'Increase/Decrease in Stock', signed: true, hint: 'Negative for an increase' },
    { key: 'previousYearPayablesChange', label: 'Increase/Decrease in Current Liabilities (payables)', signed: true, hint: 'Excluding the tax liability. Negative for a decrease' },
    { key: 'previousYearProvisionsChange', label: 'Increase/Decrease in Provisions (part of current liabilities)', signed: true, hint: 'Negative for a decrease' },
    { key: 'previousYearOtherLiabilitiesChange', label: 'Increase/Decrease in Other Liabilities (part of current liabilities)', signed: true, hint: 'Negative for a decrease' },
    { key: 'previousYearTaxPaid', label: 'Income Tax Paid', hint: 'Amount paid; shown in brackets' },
    { key: 'previousYearSaleOfFixedAssets', label: 'Sale of Fixed Assets' },
    { key: 'previousYearInvestment', label: 'Increase/Decrease in Loans or Deposits (investing)', signed: true, hint: signedHint },
    { key: 'previousYearPurchaseOfFixedAssets', label: 'Purchase of Fixed Assets', hint: 'Amount paid; shown in brackets' },
    {
      key: 'previousYearCapitalChange',
      label: 'Contribution of Capital',
      signed: true,
      placeholder: formatNPR(data.capital.previousYearAdditional || 0),
      hint: 'Left empty, the previous year’s additional investment is used',
    },
    { key: 'previousYearLoanChange', label: 'Increase/Decrease in Long Term Loan', signed: true, hint: 'Negative for a repayment' },
    { key: 'previousYearShortTermBorrowingsChange', label: 'Increase/Decrease in Short Term Loan', signed: true, hint: 'Part of current liabilities; negative for a repayment' },
    {
      key: 'previousYearOpeningCash',
      label: `Cash & Cash Equivalents at the start of F.Y. ${prevFY}`,
      hint: 'The closing cash of the year before',
    },
  ];

  const calculatedNow: [string, number][] = isD3
    ? [
        ['Increase/Decrease in Current Assets (receivables and investments)', (current as D3CashFlowYear).receivablesChange],
        ['Increase/Decrease in Stock', (current as D3CashFlowYear).inventoriesChange],
        [
          'Increase/Decrease in Current Liabilities (payables, provisions and short-term loans)',
          (current as D3CashFlowYear).payablesChange + (current as D3CashFlowYear).provisionsChange + (current as D3CashFlowYear).shortTermBorrowings,
        ],
        ["Income Tax Paid (last year's tax liability)", (current as D3CashFlowYear).incomeTaxPaid],
      ]
    : [
        ['Increase/Decrease in Current Assets (excluding cash)', (current as CashFlowYear).currentAssetsChange],
        ['Increase/Decrease in Current Liabilities (excluding tax provision)', (current as CashFlowYear).currentLiabilitiesChange],
      ];

  const status = (label: string, y: CashFlowYear | D3CashFlowYear) => (
    <div
      className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
        y.isReconciled ? 'bg-[#eff8f1] text-[#1f6b4f]' : 'bg-amber-50 text-amber-900'
      }`}
    >
      {y.isReconciled ? <CheckCircle2 size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
      <span>
        {label}:{' '}
        {y.isReconciled
          ? 'ends at the balance-sheet cash'
          : `ends रु. ${formatNPR(Math.abs(y.difference))} ${y.difference > 0 ? 'above' : 'below'} the balance-sheet cash`}
      </span>
    </div>
  );

  const card = (title: string, subtitle: string, body: React.ReactNode) => (
    <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
      <h3 className="text-lg font-semibold text-[#18382e]">{title}</h3>
      <p className="mt-0.5 mb-5 text-sm text-[#7b8982]">{subtitle}</p>
      {body}
    </section>
  );

  const fieldGrid = (fields: FieldDef[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-4">{fields.map(renderField)}</div>
  );

  const d3SummaryRows: [string, (y: D3CashFlowYear) => number, boolean?][] = [
    ['Profit before tax', (y) => y.profitBeforeTax],
    ['Cash flow before change in working capital', (y) => y.profitBeforeTax + y.depreciation + y.amortisation + y.inventoryProvisions + y.securitiesLosses + y.interestExpense + y.interestIncome + y.saleOfPpeLosses, true],
    ['Change in working capital and interest paid', (y) => y.receivablesChange + y.payablesChange + y.provisionsChange + y.otherLiabilitiesChange + y.shortTermBorrowings + y.inventoriesChange + y.interestPaid],
    ['Less: income tax paid', (y) => y.incomeTaxPaid],
    ['Net cash flow from operating activities', (y) => y.operating, true],
    ['Net cash flow from investing activities', (y) => y.investing, true],
    ['Net cash flow from financing activities', (y) => y.financing, true],
    ['Net increase/(decrease) in cash', (y) => y.netIncrease, true],
    ['Cash at beginning', (y) => y.openingCash],
    ['Cash at ending (from the cash flow)', (y) => y.closingCash, true],
    ['Cash on the balance sheet', (y) => y.balanceSheetCash],
    ['Difference', (y) => y.difference, true],
  ];

  const summaryRows: [string, (y: CashFlowYear) => number, boolean?][] = [
    ['Cashflow before change in working capital', (y) => y.beforeWorkingCapital],
    ['Change in working capital (total)', (y) => y.workingCapitalTotal],
    ['Tax paid', (y) => y.taxPaid],
    ['Net cash flow from operating activities (A)', (y) => y.operating, true],
    ['Net cash flow from investment activities (B)', (y) => y.investing, true],
    ['Net cash flow from financial activities (C)', (y) => y.financing, true],
    ['Total cash flow (A + B + C)', (y) => y.totalCashFlow, true],
    ['Add: opening cash and bank', (y) => y.openingCash],
    ['Closing cash/bank (from the cash flow)', (y) => y.closingCash, true],
    ['Cash/bank on the balance sheet', (y) => y.balanceSheetCash],
    ['Difference', (y) => y.difference, true],
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-[#eaf4ef] p-2.5 text-[#287b60]">
            <Banknote size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#17382d]">Cash Flow Statement (नगद प्रवाह विवरण)</h2>
            <p className="mt-1 text-sm text-[#7b8982] max-w-2xl">
              Figures the statement needs that the other tabs cannot give. Profit, depreciation, fixed asset purchases,
              capital, loans and drawings come from their own tabs.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {status(`F.Y. ${currentFY}`, current)}
          {status(`F.Y. ${prevFY}`, previous)}
        </div>
      </section>

      {card(
        `This year: F.Y. ${currentFY}`,
        isD3
          ? 'The working capital changes are worked out from the balance sheet. Interest and depreciation come from the P&L.'
          : 'The changes in current assets and liabilities are worked out from the balance sheet.',
        <>
          <dl className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {calculatedNow.map(([label, value]) => (
              <div key={label as string} className="rounded-xl border border-dashed border-[#d4ddd7] bg-[#fbfcfa] px-4 py-3">
                <dt className="text-xs text-[#7b8982]">{label}, calculated</dt>
                <dd className="mt-1 font-mono text-base font-semibold text-[#19392e]">रु. {formatNPR(value as number)}</dd>
              </div>
            ))}
          </dl>
          {fieldGrid(currentFields)}
        </>
      )}

      {card(
        `Previous year: F.Y. ${prevFY}`,
        'Copy these from last year’s audited cash flow statement. "Start next fiscal year" fills them in.',
        fieldGrid(isD3 ? d3PreviousFields : previousFields)
      )}

      {card(
        'Summary',
        'How each year adds up. The closing cash should equal the cash on the balance sheet.',
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e2] text-left text-xs text-[#7b8982]">
                <th scope="col" className="py-2 pr-3 font-medium">Particulars</th>
                <th scope="col" className="py-2 px-3 text-right font-medium">F.Y. {currentFY}</th>
                <th scope="col" className="py-2 pl-3 text-right font-medium">F.Y. {prevFY}</th>
              </tr>
            </thead>
            <tbody>
              {(isD3
                ? d3SummaryRows.map(([label, pick, bold]) => [label, pick(current as D3CashFlowYear), pick(previous as D3CashFlowYear), bold] as const)
                : summaryRows.map(([label, pick, bold]) => [label, pick(current as CashFlowYear), pick(previous as CashFlowYear), bold] as const)
              ).map(([label, cur, prev, bold]) => (
                <tr key={label} className={`border-b border-[#f0f3ef] ${bold ? 'font-semibold text-[#18382e]' : 'text-[#38534a]'}`}>
                  <th scope="row" className="py-2 pr-3 text-left font-[inherit]">{label}</th>
                  <td className="py-2 px-3 text-right font-mono whitespace-nowrap">{formatNPR(cur)}</td>
                  <td className="py-2 pl-3 text-right font-mono whitespace-nowrap">{formatNPR(prev)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
