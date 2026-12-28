import React from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import { AdminExpenseItem, AuditData, AuditTab, CalculatedReport, D3Balances } from '../types/audit';
import { formatNPR } from '../utils/auditCalculations';
import { getD3Figures, isEmployeeExpense } from '../utils/d3Statements';
import { FontSize, uiScale } from '../utils/uiScale';
import { stepFor } from './layout/auditSteps';
import { NumberInput } from './NumberInput';

interface D3NotesSectionProps {
  data: AuditData;
  report: CalculatedReport;
  onD3Change: (d3: D3Balances) => void;
  onCurrentLiabilitiesChange: (currentLiabilities: AuditData['currentLiabilities']) => void;
  onAdminExpensesChange: (items: AdminExpenseItem[]) => void;
  onGoTo: (tab: AuditTab) => void;
  fontSize: FontSize;
}

type Pair = { current: number; previous: number };

/**
 * The NFRS (NFRS for Micro Entities) entry step: shows where every NFRS statement line comes from,
 * takes the few balances only NFRS has a line for, and sorts expenses into Salary (3.18) / Administrative (3.17).
 */
export const D3NotesSection: React.FC<D3NotesSectionProps> = ({
  data,
  report,
  onD3Change,
  onCurrentLiabilitiesChange,
  onAdminExpensesChange,
  onGoTo,
  fontSize,
}) => {
  const { labelSize, inputSize } = uiScale(fontSize);
  const d3 = data.d3 ?? {};
  const f = getD3Figures(data, report);
  const currentFY = data.client.currentFiscalYear || 'this year';
  const prevFY = data.client.previousFiscalYear || 'previous year';

  const set = (key: keyof D3Balances) => (v: number) => onD3Change({ ...d3, [key]: v });

  const balances: { note: string; label: string; current: keyof D3Balances; previous: keyof D3Balances; hint: string }[] = [
    { note: '3.19', label: 'Investment Property', current: 'investmentProperty', previous: 'previousYearInvestmentProperty', hint: 'Land or buildings held to earn rent' },
    { note: '3.19', label: 'Other Receivables (non-current)', current: 'nonCurrentReceivables', previous: 'previousYearNonCurrentReceivables', hint: 'Due after more than 12 months' },
    { note: '3.3', label: 'Investments (current)', current: 'currentInvestments', previous: 'previousYearCurrentInvestments', hint: 'Shares, fixed deposits held for under a year' },
    { note: '3.20', label: 'Employee Benefit Liabilities (non-current)', current: 'employeeBenefitLiabilities', previous: 'previousYearEmployeeBenefitLiabilities', hint: 'Gratuity, accumulated leave' },
    { note: '3.21', label: 'Provisions (non-current)', current: 'nonCurrentProvisions', previous: 'previousYearNonCurrentProvisions', hint: 'Settled after more than 12 months' },
    { note: '3.22', label: 'Employee Benefits (current)', current: 'employeeBenefitsPayable', previous: 'previousYearEmployeeBenefitsPayable', hint: 'Salary, bonus or benefits payable' },
    { note: '3.23', label: 'Provisions (current)', current: 'currentProvisions', previous: 'previousYearCurrentProvisions', hint: 'Settled within 12 months' },
  ];

  const sources: { label: string; note: string; value: Pair; tab: AuditTab }[] = [
    { label: 'Property, Plant & Equipment', note: '3.1', value: f.ppe, tab: 'fixedAssets' },
    { label: 'Intangible Assets (Block E assets)', note: '3.2', value: f.intangible, tab: 'fixedAssets' },
    { label: 'Inventories', note: '3.4', value: f.inventories, tab: 'trading' },
    { label: 'Trade & Other Receivables', note: '3.5', value: f.receivables, tab: 'balanceSheet' },
    { label: 'Cash & Cash Equivalents', note: '3.6', value: f.cash, tab: 'balanceSheet' },
    { label: 'Share Capital', note: '3.7', value: f.shareCapital, tab: 'balanceSheet' },
    { label: 'Reserves', note: '3.8', value: f.reserves, tab: 'balanceSheet' },
    { label: 'Loans & Borrowings (non-current)', note: '3.9', value: f.nonCurrentLoans, tab: 'balanceSheet' },
    { label: 'Trade & Other Payables', note: '3.11', value: f.tradeAndOtherPayables, tab: 'balanceSheet' },
    { label: 'Loans & Borrowings (current: short-term and demand loan)', note: '3.10', value: f.shortTermLoans, tab: 'balanceSheet' },
    { label: 'Income Tax Liabilities', note: '3.12', value: f.incomeTax, tab: 'tax' },
    { label: 'Sales (Direct Income)', note: '3.13', value: f.revenue, tab: 'trading' },
    { label: 'Other Income (interest and other)', note: '3.14', value: { current: f.interestIncome.current + f.otherIncome.current, previous: f.interestIncome.previous + f.otherIncome.previous }, tab: 'expenses' },
    { label: 'Direct Expenses (cost of goods sold)', note: '3.15', value: f.materialConsumed, tab: 'trading' },
    { label: 'Interest Expenses', note: '3.16', value: f.interestExpenses, tab: 'expenses' },
  ];

  // Notes 3.10 and 3.11, every heading with both years. Same figures as the Balance Sheet and Previous Year steps.
  type LiabilityKey = keyof AuditData['currentLiabilities'];
  const cl = data.currentLiabilities;
  const setLiability = (key: LiabilityKey) => (v: number) => onCurrentLiabilitiesChange({ ...cl, [key]: v });
  const loanAndPayableRows: { note: string; label: string; current: LiabilityKey; previous: LiabilityKey }[] = [
    { note: '3.10', label: 'Bank (Short Term Loan)', current: 'shortTermLoan', previous: 'previousYearShortTermLoan' },
    { note: '3.10', label: 'Demand Loan', current: 'demandLoan', previous: 'previousYearDemandLoan' },
    { note: '3.11', label: 'Salary TDS Payable', current: 'salaryTdsPayable', previous: 'previousYearSalaryTdsPayable' },
    { note: '3.11', label: 'TDS on Transportation', current: 'tdsOnTransportationPayable', previous: 'previousYearTdsOnTransportationPayable' },
    { note: '3.11', label: 'Proprietor A/C', current: 'otherPayables', previous: 'previousYearOtherPayables' },
    { note: '3.11', label: 'House Rent TDS Payable', current: 'tdsOnHouseRentPayable', previous: 'previousYearTdsOnHouseRentPayable' },
    { note: '3.11', label: 'Audit Fee Payable', current: 'auditFeePayable', previous: 'previousYearAuditFeePayable' },
    { note: '3.11', label: 'Audit Fee TDS Payable', current: 'tdsOnAuditFeePayable', previous: 'previousYearTdsOnAuditFeePayable' },
    { note: '3.11', label: 'Interest Payable', current: 'interestPayable', previous: 'previousYearInterestPayable' },
    { note: '3.11', label: 'Bank Over Draft', current: 'bankOverdraft', previous: 'previousYearBankOverdraft' },
    { note: '3.11', label: 'Sundry Creditor (Trade Payable)', current: 'sundryCreditors', previous: 'previousYearSundryCreditors' },
  ];

  const setCategory = (id: string, category: 'employee' | 'other') =>
    onAdminExpensesChange(data.adminExpenses.map((e) => (e.id === id ? { ...e, category } : e)));

  const card = (title: string, subtitle: string, body: React.ReactNode) => (
    <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
      <h3 className="text-lg font-semibold text-[#18382e]">{title}</h3>
      <p className="mt-0.5 mb-5 text-sm text-[#7b8982]">{subtitle}</p>
      {body}
    </section>
  );

  const amountInput = (id: string, label: string, value: number | undefined, onChange: (v: number) => void) => (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8a998f]">
        रु.
      </span>
      <NumberInput
        id={id}
        aria-label={label}
        value={value}
        onValueChange={onChange}
        placeholder="0.00"
        className={`w-full pl-9 pr-3 font-mono text-[#18352d] ${inputSize}`}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-[#e3e8e2] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-[#eaf4ef] p-2.5 text-[#287b60]">
            <FileText size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#17382d]">NFRS Notes (NFRS for Micro Entities)</h2>
            <p className="mt-1 text-sm text-[#7b8982] max-w-2xl">
              The NFRS report uses the figures from the other steps, grouped by note number. Enter here only what NFRS has its
              own line for, and sort the expenses into Salary and Administrative Expenses.
            </p>
          </div>
        </div>
      </section>

      {card(
        'NFRS-only balances',
        `Current year F.Y. ${currentFY} and previous year F.Y. ${prevFY}. Leave empty if the business has none; empty lines are left out of the notes.`,
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e2] text-left text-xs text-[#7b8982]">
                <th scope="col" className="py-2 pr-3 font-medium">Note / line</th>
                <th scope="col" className="py-2 px-2 font-medium w-56">F.Y. {currentFY}</th>
                <th scope="col" className="py-2 pl-2 font-medium w-56">F.Y. {prevFY}</th>
              </tr>
            </thead>
            <tbody>
              {balances.map((b) => (
                <tr key={b.current} className="border-b border-[#f0f3ef] align-top">
                  <th scope="row" className={`py-3 pr-3 text-left font-normal text-[#38534a] ${labelSize}`}>
                    <span className="font-semibold text-[#18382e]">{b.note && `${b.note} `}{b.label}</span>
                    <span className="block text-xs text-[#7b8982]">{b.hint}</span>
                  </th>
                  <td className="py-2 px-2">{amountInput(`d3-${b.current}`, `${b.label}, F.Y. ${currentFY}`, d3[b.current], set(b.current))}</td>
                  <td className="py-2 pl-2">{amountInput(`d3-${b.previous}`, `${b.label}, F.Y. ${prevFY}`, d3[b.previous], set(b.previous))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {card(
        'Notes 3.10 and 3.11: loans and payables',
        `Every heading of Note 3.10 (Loans and Borrowings, current) and Note 3.11 (Trade and Other Payables), F.Y. ${currentFY} and F.Y. ${prevFY}. These are the same figures as on the Balance Sheet and Previous Year steps.`,
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e2] text-left text-xs text-[#7b8982]">
                <th scope="col" className="py-2 pr-3 font-medium">Note / heading</th>
                <th scope="col" className="py-2 px-2 font-medium w-56">F.Y. {currentFY}</th>
                <th scope="col" className="py-2 pl-2 font-medium w-56">F.Y. {prevFY}</th>
              </tr>
            </thead>
            <tbody>
              {loanAndPayableRows.map((r) => (
                <tr key={r.current} className="border-b border-[#f0f3ef]">
                  <th scope="row" className={`py-2 pr-3 text-left font-normal text-[#18382e] ${labelSize}`}>
                    <span className="text-[#7b8982]">{r.note}</span> <span className="font-semibold">{r.label}</span>
                  </th>
                  <td className="py-2 px-2">
                    {amountInput(`nfrs-${r.current}`, `${r.label}, F.Y. ${currentFY}`, cl[r.current] as number | undefined, setLiability(r.current))}
                  </td>
                  <td className="py-2 pl-2">
                    {amountInput(`nfrs-${r.previous}`, `${r.label}, F.Y. ${prevFY}`, cl[r.previous] as number | undefined, setLiability(r.previous))}
                  </td>
                </tr>
              ))}
              <tr>
                <th scope="row" className={`py-2 pr-3 text-left font-normal text-[#18382e] ${labelSize}`}>
                  <span className="text-[#7b8982]">3.11</span> <span className="font-semibold">VAT Payable</span>
                  <span className="block text-xs text-[#7b8982]">From the VAT Rec step</span>
                </th>
                <td className="py-2 px-2 font-mono text-[#18352d]">रु. {formatNPR(report.vatPayableCurrent)}</td>
                <td className="py-2 pl-2 font-mono text-[#18352d]">रु. {formatNPR(report.vatPayablePrevious)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {card(
        'Expenses: 3.18 Salary or 3.17 Administrative Expenses',
        'The rows come from the P&L Expenses step. Salary, wages, allowances and bonus start under Salary; change any row here. Bank charges always go to Administrative Expenses; interest on loan is its own note (3.16).',
        <>
          {data.adminExpenses.length === 0 ? (
            <p className="text-sm text-[#7b8982]">No expense rows yet. Add them on the P&L Expenses step.</p>
          ) : (
            <ul className="divide-y divide-[#f0f3ef]">
              {data.adminExpenses.map((e) => {
                const isEmployee = isEmployeeExpense(e);
                return (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block font-medium text-[#18382e]">{e.particular || 'Untitled expense'}</span>
                      <span className="block font-mono text-xs text-[#7b8982]">रु. {formatNPR(e.currentYear)}</span>
                    </span>
                    <span role="group" aria-label={`Note for ${e.particular}`} className="inline-flex rounded-lg border border-[#d4ddd7] p-0.5 text-sm">
                      {(['employee', 'other'] as const).map((c) => {
                        const on = c === 'employee' ? isEmployee : !isEmployee;
                        return (
                          <button
                            key={c}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setCategory(e.id, c)}
                            className={`rounded-md px-3 py-1.5 font-medium ${on ? 'bg-[#287b60] text-white' : 'text-[#38534a] hover:bg-[#f2f6f3]'}`}
                          >
                            {c === 'employee' ? '3.18 Salary' : '3.17 Administrative'}
                          </button>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['Salary (3.18)', f.employeeBenefitExpenses.current],
              ['Administrative Expenses (3.17), incl. bank charges', f.otherExpenditure.current],
            ].map(([label, value]) => (
              <div key={label as string} className="flex items-center justify-between rounded-lg bg-[#f4f7f5] px-4 py-2.5 text-sm font-semibold text-[#29483b]">
                <span>{label}</span>
                <span className="font-mono">रु. {formatNPR(value as number)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {card(
        'Where the other NFRS lines come from',
        'These are entered on the other steps; the NFRS report only regroups them.',
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e2] text-left text-xs text-[#7b8982]">
                <th scope="col" className="py-2 pr-3 font-medium">Statement line</th>
                <th scope="col" className="py-2 px-3 font-medium">Note</th>
                <th scope="col" className="py-2 px-3 text-right font-medium">F.Y. {currentFY}</th>
                <th scope="col" className="py-2 px-3 text-right font-medium">F.Y. {prevFY}</th>
                <th scope="col" className="py-2 pl-3 font-medium">Entered on</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.label} className="border-b border-[#f0f3ef] text-[#38534a]">
                  <th scope="row" className="py-2 pr-3 text-left font-medium text-[#18382e]">{s.label}</th>
                  <td className="py-2 px-3">{s.note}</td>
                  <td className="py-2 px-3 text-right font-mono whitespace-nowrap">{formatNPR(s.value.current)}</td>
                  <td className="py-2 px-3 text-right font-mono whitespace-nowrap">{formatNPR(s.value.previous)}</td>
                  <td className="py-2 pl-3">
                    <button
                      type="button"
                      onClick={() => onGoTo(s.tab)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[#287b60] font-medium hover:bg-[#eaf4ef]"
                    >
                      {stepFor(s.tab).english}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
