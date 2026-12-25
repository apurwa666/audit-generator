import React from 'react';
import { FixedAssetItem } from '../../types/audit';
import { calculateFixedAssetAmounts, formatNPR, getAdditionPeriods, getPreviousYearFixedAssetAmounts } from '../../utils/auditCalculations';
import {
  D3CashFlowYear,
  D3Figures,
  D3Row,
  d3CashFlow,
  d3CashFlowRows,
  d3DepreciationRates,
  d3EquityRows,
  d3FinancialPositionRows,
  d3IncomeRows,
  d3Notes,
  getD3Figures,
} from '../../utils/d3Statements';
import { ReportPageProps } from './reportContext';

/**
 * The D3 (NAS for Micro Entities) statements and notes. Lines and figures come from d3Statements.ts,
 * the same rows the Excel export writes.
 */

export interface D3PageProps extends ReportPageProps {
  figures: D3Figures;
  cashFlow: { current: D3CashFlowYear; previous: D3CashFlowYear };
}

export const buildD3Props = (ctx: ReportPageProps): D3PageProps => {
  const figures = getD3Figures(ctx.data, ctx.report);
  return { ...ctx, figures, cashFlow: d3CashFlow(ctx.data, ctx.report, figures) };
};

const fyStart = (fy: string | undefined) => fy?.split('/')[0] ?? '';

const Page: React.FC<{ ctx: ReportPageProps; title: string; period?: 'asAt' | 'ended'; children: React.ReactNode; signatures?: boolean }> = ({
  ctx,
  title,
  period = 'ended',
  children,
  signatures = true,
}) => (
  <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
    <div>
      <div className="text-center mb-5">
        <h2 className="text-xl font-bold uppercase tracking-tight text-slate-950">{ctx.data.client.entityName}</h2>
        <p className="text-sm text-slate-700">{ctx.data.client.address}</p>
        {ctx.data.client.panNo && <p className="text-xs text-slate-600">PAN: {ctx.data.client.panNo}</p>}
        <h3 className="text-base font-bold underline underline-offset-4 mt-2 uppercase">{title}</h3>
        <p className="text-xs text-slate-600 mt-0.5">
          {period === 'asAt' ? 'As at' : 'For the year ended on'} {ctx.asAtDate} (F.Y. {ctx.currentFY})
        </p>
      </div>
      {children}
    </div>
    {signatures && <Signatures ctx={ctx} />}
  </section>
);

const Signatures: React.FC<{ ctx: ReportPageProps }> = ({ ctx }) => (
  <div className="mt-10 pt-6 border-t border-slate-300 flex justify-between items-end text-xs">
    <div className="text-center">
      <div className="w-44 border-b border-slate-800 mb-2 pb-6" />
      <p className="font-bold">{ctx.data.client.proprietorName}</p>
      <p className="text-[10px] text-slate-600">Proprietor</p>
    </div>
    <div className="text-center">
      <p className="text-[10px] text-slate-600 mb-1">As per our report of even date</p>
      <div className="w-48 border-b border-slate-800 mb-2 pb-6" />
      <p className="font-bold">{ctx.data.auditor.auditorName}</p>
      <p className="text-[10px] text-slate-600">
        {ctx.data.auditor.firmName}
        {ctx.data.auditor.icanRegdNo ? ` (ICAN: ${ctx.data.auditor.icanRegdNo})` : ''}
      </p>
    </div>
  </div>
);

const rowClass: Record<D3Row['style'], string> = {
  heading: 'bg-slate-100 font-bold uppercase text-[11px] tracking-wide',
  subheading: 'font-semibold italic',
  line: '',
  subtotal: 'font-semibold border-t border-slate-500',
  total: 'font-bold border-t border-slate-700 bg-slate-50',
  grand: 'font-extrabold border-t-2 border-b-2 border-slate-900 bg-slate-200',
};

/** Particular / Note / Current year / Previous year table. */
export const D3Table: React.FC<{ rows: D3Row[]; ctx: ReportPageProps; showNote?: boolean }> = ({ rows, ctx, showNote = true }) => (
  <table className="w-full border-collapse border border-slate-800 text-xs">
    <thead>
      <tr className="bg-slate-100 border-b border-slate-800 font-bold">
        <th scope="col" className="py-2 px-3 text-left border-r border-slate-800">Particulars</th>
        {showNote && <th scope="col" className="py-2 px-2 text-center border-r border-slate-800 w-16">Note</th>}
        <th scope="col" className="py-2 px-3 text-right border-r border-slate-800 w-36">F.Y. {ctx.currentFY}</th>
        <th scope="col" className="py-2 px-3 text-right w-36">F.Y. {ctx.prevFY}</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((r, i) => {
        const isLabelOnly = r.style === 'heading' || r.style === 'subheading';
        return (
          <tr key={i} className={`border-b border-slate-200 ${rowClass[r.style]}`}>
            <td className={`py-1.5 px-3 border-r border-slate-800 ${r.style === 'line' ? 'pl-6' : ''}`}>{r.label}</td>
            {showNote && <td className="py-1.5 px-2 text-center border-r border-slate-800">{r.note}</td>}
            <td className="py-1.5 px-3 text-right font-mono border-r border-slate-800">{isLabelOnly ? '' : formatNPR(r.current)}</td>
            <td className="py-1.5 px-3 text-right font-mono">{isLabelOnly ? '' : formatNPR(r.previous)}</td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export const D3FinancialPositionPage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Statement of Financial Position" period="asAt">
    <D3Table ctx={p} rows={d3FinancialPositionRows(p.figures)} />
    <p className="mt-2 text-[11px] text-slate-600">The accompanying notes form an integral part of the financial statements.</p>
  </Page>
);

export const D3IncomePage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Statement of Income & Expenditure">
    <D3Table ctx={p} rows={d3IncomeRows(p.figures, p.report)} />
  </Page>
);

export const D3EquityPage: React.FC<D3PageProps> = (p) => {
  const rows = d3EquityRows(p.data, p.report, p.figures, `1st Shrawan ${fyStart(p.currentFY)}`, p.asAtDate);
  return (
    <Page ctx={p} title="Statement of Changes in Equity">
      <table className="w-full border-collapse border border-slate-800 text-xs">
        <thead>
          <tr className="bg-slate-100 border-b border-slate-800 font-bold">
            {['Particulars', 'Share Capital', 'Share Premium', 'Retained Earnings', 'Other Reserves', 'Total'].map((h, i) => (
              <th key={h} scope="col" className={`py-2 px-2 border-r border-slate-800 last:border-r-0 ${i === 0 ? 'text-left' : 'text-right w-24'}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={`border-b border-slate-200 ${r.bold ? 'font-bold bg-slate-50' : ''}`}>
              <td className="py-1.5 px-2 border-r border-slate-800">{r.label}</td>
              {[r.shareCapital, r.sharePremium, r.retainedEarnings, r.otherReserves, r.total].map((v, i) => (
                <td key={i} className="py-1.5 px-2 text-right font-mono border-r border-slate-800 last:border-r-0">
                  {formatNPR(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
};

export const D3CashFlowPage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Statement of Cash Flows">
    <D3Table ctx={p} rows={d3CashFlowRows(p.cashFlow)} showNote={false} />
    {!p.cashFlow.current.isReconciled && (
      <p className="mt-2 text-[11px] text-rose-700 no-print">
        The cash flow ends रु. {formatNPR(p.cashFlow.current.difference)} away from the cash on the Statement of Financial Position.
      </p>
    )}
  </Page>
);

/** Notes 1 and 2: general information and accounting policies (generic wording for a micro entity). */
export const D3PolicyNotesPage: React.FC<D3PageProps> = (p) => {
  const { client } = p.data;
  const rates = d3DepreciationRates(p.data);
  const policies: [string, string][] = [
    ['Impairment', 'At each reporting date the entity reviews its assets for signs of impairment. Where the recoverable amount of an asset is lower than its carrying amount, the difference is recognised as an expense.'],
    ['Foreign Currency', 'Transactions in foreign currency are recorded at the rate on the date of the transaction. Monetary balances in foreign currency are translated at the closing rate and differences are taken to income or expenditure.'],
    ['Property, Plant & Equipment', 'Property, plant and equipment are stated at cost less accumulated depreciation and impairment. Cost includes the purchase price and the costs of bringing the asset to working condition.'],
    [
      'Depreciation',
      `Depreciation is charged on the written down value of each block of assets, as allowed by the Income Tax Act, 2058. Additions made in Magh–Chaitra are depreciated at two-thirds of the rate and those made in Baishakh–Ashadh at one-third.${rates.length ? ` Rates used: ${rates.join('; ')}.` : ''}`,
    ],
    ['Leased Assets', 'Lease payments under operating leases are charged as an expense over the lease term.'],
    ['Investments', 'Investments are stated at cost less any impairment in value.'],
    ['Trade & Other Receivables', 'Receivables are stated at the amount due less any allowance for amounts that are not expected to be recovered.'],
    ['Inventories', 'Inventories are valued at the lower of cost and net realisable value. Cost is determined on a first-in, first-out or weighted average basis.'],
    ['Cash & Cash Equivalents', 'Cash and cash equivalents are cash in hand and balances with banks and financial institutions.'],
    ['Share Capital', "Capital introduced by the proprietor is shown as share capital; the proprietor's drawings are shown as a reduction of equity."],
    ['Borrowing Costs', 'Borrowing costs are recognised as an expense in the period in which they are incurred.'],
    ['Retirement Benefits', 'Contributions and provisions for employee retirement benefits are charged as an expense in the year the service is rendered.'],
    ['Taxation', 'Income tax is provided on the taxable income for the year as per the Income Tax Act, 2058. Deferred tax is not recognised.'],
    ['Government Grant', 'Grants are recognised when there is reasonable assurance that the conditions will be met and the grant received.'],
    ['Trade & Other Payables', 'Payables are stated at the amount payable.'],
    ['Provisions', 'A provision is recognised when there is a present obligation from a past event, payment is probable and the amount can be estimated reliably.'],
    ['Revenue', 'Revenue from the sale of goods is recognised when the goods are delivered and is shown net of VAT and discounts. Interest income is recognised as it accrues.'],
    ['Expenses', 'Expenses are recognised on an accrual basis.'],
  ];
  return (
    <Page ctx={p} title="Notes to the Financial Statements" signatures={false}>
      <div className="space-y-3 text-xs leading-relaxed text-slate-800">
        <div>
          <h4 className="font-bold">1. General Information</h4>
          <p>
            {client.entityName}
            {client.address ? `, ${client.address},` : ''} is registered as {client.businessType || 'a business entity'} in Nepal
            {client.panNo ? ` with PAN ${client.panNo}` : ''}. These financial statements are for F.Y. {p.currentFY} and
            were approved by the proprietor.
          </p>
        </div>
        <div>
          <h4 className="font-bold">2.1 Basis of Preparation</h4>
          <p>
            The financial statements are prepared in accordance with the Nepal Accounting Standards for Micro Entities (NAS for MEs)
            on the historical cost basis and the accrual concept. Preparing them requires estimates and judgements, which are reviewed
            on an ongoing basis. The functional and presentation currency is the Nepalese Rupee (NPR).
          </p>
        </div>
        <div>
          <h4 className="font-bold">2.2 Significant Accounting Policies</h4>
          <ol className="mt-1 space-y-1.5">
            {policies.map(([title, text], i) => (
              <li key={title}>
                <span className="font-semibold">
                  2.2.{i + 1} {title}:
                </span>{' '}
                {text}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Page>
  );
};

const ScheduleTable: React.FC<{ title: string; assets: FixedAssetItem[]; ctx: ReportPageProps }> = ({ title, assets, ctx }) => {
  const cells = assets.map((a) => {
    const c = calculateFixedAssetAmounts(a);
    return {
      a,
      values: [
        a.openingBalance || 0,
        getAdditionPeriods(a).first,
        getAdditionPeriods(a).second,
        getAdditionPeriods(a).third,
        a.disposalsDuringYear || 0,
        c.depreciationBase,
        null,
        c.depreciation,
        c.netBookValue,
      ] as (number | null)[],
      previousNet: getPreviousYearFixedAssetAmounts(a).netBookValue,
    };
  });
  const totals = cells[0]?.values.map((_, i) => (i === 6 ? null : cells.reduce((s, c) => s + (c.values[i] || 0), 0))) ?? [];
  const previousTotal = cells.reduce((s, c) => s + c.previousNet, 0);
  const headers = ['Opening', 'Add: Up To Poush', 'Add: Magh To Chaitra', 'Add: Baishakh To Ashadh', 'Disposal', 'Total For Dep.', '%', 'Dep. Amount', `Net Value ${ctx.currentFY}`, `Net Value ${ctx.prevFY}`];
  return (
    <div className="mb-6">
      <h4 className="font-bold text-xs mb-2">{title}</h4>
      <table className="w-full table-fixed border-collapse border border-slate-800 text-[8px] leading-tight">
        <colgroup>
          <col className="w-[9.5%]" />
          {headers.map((h, i) => (
            <col key={h} className={i === 6 ? 'w-[4.5%]' : 'w-[8.6%]'} />
          ))}
        </colgroup>
        <thead>
          <tr className="bg-slate-100 border-b border-slate-800 font-bold">
            <th scope="col" className="py-1 px-1 text-left border-r border-slate-800">Particulars</th>
            {headers.map((h) => (
              <th key={h} scope="col" className="py-1 px-0.5 text-right border-r border-slate-800 last:border-r-0 break-words">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono">
          {cells.length === 0 && (
            <tr>
              <td colSpan={11} className="py-2 px-2 text-center font-sans text-slate-500">
                None
              </td>
            </tr>
          )}
          {cells.map(({ a, values, previousNet }) => (
            <tr key={a.id} className="border-b border-slate-200">
              <td className="py-1 px-1 font-sans border-r border-slate-800">{a.name}</td>
              {values.map((v, i) => (
                <td key={i} className="py-1 px-0.5 text-right border-r border-slate-800">
                  {i === 6 ? `${a.ratePercent}%` : formatNPR(v)}
                </td>
              ))}
              <td className="py-1 px-0.5 text-right">{formatNPR(previousNet)}</td>
            </tr>
          ))}
          {cells.length > 0 && (
            <tr className="font-bold bg-slate-100 border-t-2 border-slate-900">
              <td className="py-1 px-1 font-sans border-r border-slate-800">Total</td>
              {totals.map((v, i) => (
                <td key={i} className="py-1 px-0.5 text-right border-r border-slate-800">
                  {v === null ? '' : formatNPR(v)}
                </td>
              ))}
              <td className="py-1 px-0.5 text-right">{formatNPR(previousTotal)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export const D3PpeSchedulePage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Note 3.1: Property, Plant & Equipment and Intangible Assets">
    <ScheduleTable title="3.1.1 Property, Plant & Equipment" assets={p.figures.tangibleAssets} ctx={p} />
    {p.figures.intangibleAssets.length > 0 && <ScheduleTable title="3.1.2 Intangible Assets" assets={p.figures.intangibleAssets} ctx={p} />}
    <p className="text-[11px] text-slate-600">Depreciation is charged at the block rate on the written down value: the opening balance (less disposals) and Shrawan–Poush additions at the full rate, Magh–Chaitra additions at 2/3 and Baishakh–Ashadh additions at 1/3 of the rate.</p>
  </Page>
);

/** Notes 3.2 to 3.22, two columns of small tables. */
export const D3NoteTablesPage: React.FC<D3PageProps> = (p) => {
  const notes = d3Notes(p.data, p.report, p.figures);
  return (
    <Page ctx={p} title="Notes to the Financial Statements (continued)" signatures={false}>
      <div className="space-y-4">
        {notes.map((note) => (
          <div key={note.id} className="break-inside-avoid">
            <h4 className="font-bold text-xs mb-1">
              {note.id} {note.title}
            </h4>
            <D3Table ctx={p} rows={note.rows} showNote={false} />
          </div>
        ))}
      </div>
    </Page>
  );
};

/** Notes 3.24 to 3.28: the standard disclosures. */
export const D3DisclosuresPage: React.FC<D3PageProps> = (p) => {
  const items: [string, string][] = [
    ['3.23 Income Tax', `Income tax for the year is रु. ${formatNPR(p.report.calculatedTaxLiabilityCurrent)}, worked out in the tax computation annexed to this report.`],
    ['3.24 Changes in Accounting Policies', 'There were no changes in accounting policies during the year.'],
    ['3.25 Contingencies', 'There were no contingent liabilities or commitments at the reporting date, other than those stated in these financial statements.'],
    ['3.26 Related Party Transactions', "Transactions with the proprietor are limited to capital introduced and drawings, shown in the Statement of Changes in Equity."],
    ['3.27 Current / Non-current Classification', 'Assets and liabilities expected to be realised or settled within twelve months of the reporting date are classified as current; all others as non-current.'],
    ['3.28 Prior Period Errors', p.report.lossAdjustmentCurrent ? `An adjustment of रु. ${formatNPR(p.report.lossAdjustmentCurrent)} relating to earlier years is shown in the Statement of Income & Expenditure.` : 'No prior period errors were identified during the year.'],
    ['3.29 Figures', 'Previous year figures have been regrouped or rearranged where necessary. Figures are rounded to the nearest paisa.'],
  ];
  return (
    <Page ctx={p} title="Notes to the Financial Statements (continued)">
      <div className="space-y-3 text-xs leading-relaxed text-slate-800">
        {items.map(([title, text]) => (
          <div key={title}>
            <h4 className="font-bold">{title}</h4>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </Page>
  );
};
