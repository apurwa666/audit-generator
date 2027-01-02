import React from 'react';
import { FixedAssetItem } from '../../types/audit';
import { calculateFixedAssetAmounts, formatNPR, getAdditionPeriods, getPreviousYearFixedAssetAmounts } from '../../utils/auditCalculations';
import {
  D3CashFlowYear,
  D3EquityRow,
  D3Figures,
  D3Row,
  d3CashFlow,
  d3CashFlowRows,
  NFRS_DEPRECIATION_RATES,
  d3EquityRows,
  d3FinancialPositionRows,
  d3IncomeRows,
  d3Notes,
  getD3Figures,
} from '../../utils/d3Statements';
import { ReportPageProps } from './reportContext';
import { getDaysInBsMonth, parseBsDate } from '../../utils/nepaliDate';

/**
 * The NFRS (NFRS for Micro Entities) statements and notes. Lines and figures come from d3Statements.ts,
 * the same rows the Excel export writes. (Component names still say D3: this format replaced D3.)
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
/** "2081/82" → "F/Y 081/082", the sample's column heading. */
export const fyHeading = (fy: string | undefined) => {
  const [a, b] = (fy || '').split('/');
  if (!a || !b) return `F/Y ${fy || ''}`;
  return `F/Y ${a.slice(-3)}/${(a.slice(0, 2) + b.slice(-2)).slice(-3)}`;
};
/** Last day of Ashadh of a B.S. year, as "2082.03.31". */
const ashadhEnd = (year: number) => `${year}.03.${getDaysInBsMonth(year, 3) ?? 31}`;
/** Year-end and previous year-end, dotted ("2082.03.31", "2081.03.31"). */
const yearEnds = (ctx: ReportPageProps) => {
  const start = parseInt(fyStart(ctx.currentFY), 10);
  const end = parseBsDate(ctx.data.client.reportingPeriodEnd);
  return {
    current: end ? `${end.year}.${String(end.month).padStart(2, '0')}.${String(end.day).padStart(2, '0')}` : ashadhEnd(start + 1),
    previous: Number.isFinite(start) ? ashadhEnd(start) : '',
  };
};

const Page: React.FC<{ ctx: ReportPageProps; title: string; period?: 'asAt' | 'ended' | 'period' | 'none'; children: React.ReactNode; signatures?: boolean }> = ({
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
        <p className="text-sm font-semibold uppercase text-slate-800">{ctx.data.client.address}</p>
        <h3 className="text-base font-bold underline underline-offset-4 mt-2 uppercase">{title}</h3>
        {period !== 'none' && (
          <p className="text-sm font-bold underline underline-offset-4 uppercase mt-0.5">
            {period === 'asAt'
              ? `As on ${ctx.asAtDate}`
              : period === 'period'
                ? `For the period ${fyStart(ctx.currentFY)}/04/01 to ${yearEnds(ctx).current.replace(/\./g, '/')}`
                : `For the year ended on ${ctx.asAtDate}`}
          </p>
        )}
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
        <th scope="col" className="py-2 px-3 text-right border-r border-slate-800 w-36 underline">{fyHeading(ctx.currentFY)}</th>
        <th scope="col" className="py-2 px-3 text-right w-36 underline">{fyHeading(ctx.prevFY)}</th>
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
    <p className="mt-2 text-[11px] italic text-slate-600">Note: Notes 1 to 3 form an integral part of the financial statements.</p>
  </Page>
);

export const D3IncomePage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Income Statement" period="period">
    <D3Table ctx={p} rows={d3IncomeRows(p.figures, p.report)} />
  </Page>
);

const EquityTable: React.FC<{ rows: D3EquityRow[]; caption: string }> = ({ rows, caption }) => (
  <div className="mb-6">
    {caption && <h4 className="font-bold text-xs mb-1.5">{caption}</h4>}
    <table className="w-full border-collapse border border-slate-800 text-xs">
      <thead>
        <tr className="bg-slate-100 border-b border-slate-800 font-bold">
          {['Particular', 'Share Capital', 'Share Premium', 'Revaluation Reserves', 'Retained Earning', 'Others Reserve', 'Total'].map((h, i) => (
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
            {[r.shareCapital, r.sharePremium, r.revaluationReserves, r.retainedEarnings, r.otherReserves, r.total].map((v, i) => (
              <td key={i} className="py-1.5 px-2 text-right font-mono border-r border-slate-800 last:border-r-0">
                {formatNPR(v)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const D3EquityPage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Statement of Change in Equity">
    <EquityTable caption="" rows={d3EquityRows(p.data, p.report, p.figures, 'current')} />
  </Page>
);

export const D3CashFlowPage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Statement of Cash Flow" period="none">
    <D3Table ctx={p} rows={d3CashFlowRows(p.cashFlow)} showNote={false} />
    {!p.cashFlow.current.isReconciled && (
      <p className="mt-2 text-[11px] text-rose-700 no-print">
        The cash flow ends रु. {formatNPR(p.cashFlow.current.difference)} away from the cash on the Statement of Financial Position.
      </p>
    )}
  </Page>
);

type Policy = { id: string; title: string; text?: string; parts?: [string, string][] };

const PolicyList: React.FC<{ items: Policy[] }> = ({ items }) => (
  <div className="space-y-2.5">
    {items.map((item) => (
      <div key={item.id}>
        <h4 className="font-bold">
          {item.id} {item.title}
        </h4>
        {item.text && <p>{item.text}</p>}
        {item.parts?.map(([title, text]) => (
          <p key={title} className="mt-1">
            <span className="font-semibold italic">{title}: </span>
            {text}
          </p>
        ))}
      </div>
    ))}
  </div>
);

/** Notes 1 and 2 (to 2.2.5): general information, basis of preparation and the first policies. */
export const D3PolicyNotesPage: React.FC<D3PageProps> = (p) => {
  const { client } = p.data;
  const standard = client.accountingStandard || 'NFRS for MEs (Nepal Financial Reporting Standard for Micro Entities)';
  const rates = NFRS_DEPRECIATION_RATES;
  const basis: Policy[] = [
    { id: '2.1.1', title: 'Statement of Compliance', text: `The financial statements have been prepared in accordance with ${standard}.` },
    { id: '2.1.2', title: 'Basis of Measurement', text: 'The financial statements have been prepared on the historical cost basis, except investments held for trading, which are measured at fair value.' },
    {
      id: '2.1.3',
      title: 'Critical Accounting Estimates',
      text: 'Preparing financial statements requires management to make estimates and judgements in applying the accounting policies. They are reviewed on an ongoing basis, based on past experience and reasonable expectations about future events; actual results may differ.',
    },
    { id: '2.1.4', title: 'Functional and Presentation Currency', text: "The financial statements are presented in Nepalese Rupees (NPR), the entity's functional currency." },
  ];
  const policies: Policy[] = [
    {
      id: '2.2.1',
      title: 'Impairment of Non-Financial Assets',
      text: 'Assets are reviewed for impairment when events or changes in circumstances indicate that their carrying amount may not be recoverable. An asset whose carrying amount exceeds its recoverable amount (the higher of value in use and fair value less costs to sell) is written down to that amount, and the loss is recognised in profit or loss.',
    },
    {
      id: '2.2.2',
      title: 'Property, Plant and Equipment',
      text: 'Property, plant and equipment are recognised at cost, which includes the purchase price and the costs directly attributable to bringing the asset to working condition, and are then carried at cost less accumulated depreciation and impairment. Gains and losses on disposal are the difference between the proceeds and the carrying amount.',
    },
    {
      id: '2.2.3',
      title: 'Depreciation',
      text: 'Freehold land is not depreciated, and assets under construction are depreciated once ready for use. Other assets are depreciated on the written down value method at the rates and in the manner prescribed by the Income Tax Act, 2058: additions made in Magh–Chaitra at two-thirds of the rate and additions made in Baishakh–Ashadh at one-third.',
    },
  ];
  const later: Policy[] = [
    { id: '2.2.5', title: 'Intangible Assets', text: 'Purchased computer software and other intangible assets are capitalised at the cost of acquiring them and bringing them to use, and are amortised over their estimated useful lives.' },
  ];
  return (
    <Page ctx={p} title="Significant Accounting Policies and Notes to the Accounts" signatures={false}>
      <div className="space-y-3 text-xs leading-relaxed text-slate-800">
        <div>
          <h4 className="font-bold">1. The Company General Information</h4>
          <p>
            {client.entityName}
            {client.address ? `, ${client.address},` : ''} is {client.businessType ? `a ${client.businessType}` : 'a business entity'} registered in Nepal
            {client.regdDate ? ` on ${client.regdDate}` : ''}
            {client.panNo ? `, with PAN ${client.panNo} at the Inland Revenue Department` : ''}. Its registered office and principal place of business are at the
            same address. These financial statements are for F.Y. {p.currentFY}.
          </p>
        </div>
        <div>
          <h4 className="font-bold">2. Significant Accounting Policies</h4>
          <h4 className="font-bold mt-2">2.1 Basis of Preparation</h4>
          <PolicyList items={basis} />
        </div>
        <div>
          <h4 className="font-bold">2.2 Accounting Policies</h4>
          <p>The policies below have been applied consistently to all the years presented, unless stated otherwise.</p>
          <div className="mt-2">
            <PolicyList items={policies} />
          </div>
          <h4 className="font-bold mt-2.5">2.2.4 Rates of Depreciation</h4>
          {rates.length === 0 ? (
            <p>No depreciable assets.</p>
          ) : (
            <table className="mt-1 border-collapse text-xs">
              <thead>
                <tr className="font-semibold">
                  <th scope="col" className="pr-10 text-left">Particulars</th>
                  <th scope="col" className="text-right">Depreciation Rate (%)</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.name}>
                    <td className="pr-10">{r.name}</td>
                    <td className="text-right font-mono">{r.rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="mt-2.5">
            <PolicyList items={later} />
          </div>
        </div>
      </div>
    </Page>
  );
};

/** Policies 2.2.6 to 2.2.15. */
export const D3PolicyNotesPage2: React.FC<D3PageProps> = (p) => {
  const policies: Policy[] = [
    { id: '2.2.6', title: 'Investments', text: 'Investments are measured at cost, less any impairment.' },
    { id: '2.2.7', title: 'Trade and Other Receivables', text: 'Receivables are stated at cost less any provision for impairment; the provision is recognised in profit or loss.' },
    {
      id: '2.2.8',
      title: 'Inventories',
      text: 'Inventories are valued at the lower of cost and net realisable value. Cost is worked out on the first-in, first-out (FIFO) method and includes the costs of bringing the goods to their present location. A provision is made for obsolete stock where needed.',
    },
    {
      id: '2.2.9',
      title: 'Cash and Cash Equivalents',
      text: 'Cash and cash equivalents are cash in hand, bank balances and call deposits. Bank overdrafts repayable on demand are shown within loans and borrowings under current liabilities.',
    },
    { id: '2.2.10', title: 'Share Capital', text: "Capital introduced by the proprietor is classified as equity; the proprietor's withdrawals reduce equity." },
    {
      id: '2.2.11',
      title: 'Retirement Benefits',
      parts: [
        ['Defined contribution benefits', 'Contributions are recognised as an expense in the period the service is rendered.'],
        ['Defined benefit schemes', 'Obligations are recognised as a liability at the amount that would be payable if employees left at the reporting date, using the simplified method allowed for micro entities.'],
      ],
    },
    {
      id: '2.2.12',
      title: 'Taxation',
      parts: [
        ['Income tax', 'Income tax for the year is the current tax, recognised in profit or loss. Deferred tax is not recognised.'],
        ['Current tax', 'Current tax is the tax payable on the taxable income for the year under the Income Tax Act, 2058, at the rates in force at the reporting date, with any adjustment for earlier years.'],
        [
          'Value Added Tax (VAT)',
          'Revenue, expenses and assets are recognised net of VAT, except where the VAT is not recoverable, in which case it is included in the cost of the asset or expense. The net VAT recoverable from or payable to the tax authority is shown within receivables or payables.',
        ],
      ],
    },
    { id: '2.2.13', title: 'Trade and Other Payables', text: 'Trade and other payables are stated at cost.' },
    {
      id: '2.2.14',
      title: 'Revenue',
      text: 'Revenue is recognised when it is probable that the economic benefits will flow to the entity and the amount can be measured reliably. It is measured at the fair value of the consideration, net of VAT.',
      parts: [
        ['Sale of goods', 'Recognised when the significant risks and rewards of ownership have passed to the buyer.'],
        ['Dividend', 'Recognised when the right to receive it is established.'],
        ['Other income', 'Recognised on an accrual basis.'],
      ],
    },
    {
      id: '2.2.15',
      title: 'Expenses',
      parts: [
        ['Operating lease payments', 'Charged to profit or loss on a straight-line basis over the lease term.'],
        ['Financing costs', 'Interest on borrowings is charged to profit or loss in the period it is incurred.'],
        ['Staff bonus', 'Provided in accordance with the Bonus Act, 2030, where it applies.'],
      ],
    },
  ];
  return (
    <Page ctx={p} title="Significant Accounting Policies and Notes to the Accounts (continued)" signatures={false}>
      <div className="space-y-3 text-xs leading-relaxed text-slate-800">
        <PolicyList items={policies} />
        <h4 className="font-bold">3. Others Explanatory Notes</h4>
      </div>
    </Page>
  );
};

const blockOf = (a: FixedAssetItem) => a.block.split(' (')[0].toUpperCase();
const TANGIBLE_BLOCKS = ['BLOCK A', 'BLOCK B', 'BLOCK C', 'BLOCK D'];

const ScheduleTable: React.FC<{ note: string; title: string; assets: FixedAssetItem[]; ctx: ReportPageProps }> = ({ note, title, assets, ctx }) => {
  const ends = yearEnds(ctx);
  const valuesOf = (a: FixedAssetItem) => {
    const c = calculateFixedAssetAmounts(a);
    const prev = getPreviousYearFixedAssetAmounts(a);
    const periods = getAdditionPeriods(a);
    const upToLastYear = a.depreciationUpToLastYear || 0;
    return [
      a.openingBalance || 0,
      periods.first,
      periods.second,
      periods.third,
      a.disposalsDuringYear || 0,
      c.depreciationBase,
      null,
      upToLastYear,
      c.depreciation,
      upToLastYear + c.depreciation,
      c.netBookValue,
      prev.netBookValue,
    ] as (number | null)[];
  };
  const groups = note === '3.1' ? TANGIBLE_BLOCKS.concat([...new Set(assets.map(blockOf))].filter((b) => !TANGIBLE_BLOCKS.includes(b))) : [null];
  const all = assets.map(valuesOf);
  const totals = Array.from({ length: 12 }, (_, i) => (i === 6 ? null : all.reduce((sum, v) => sum + (v[i] || 0), 0)));
  const cell = 'py-1 px-px text-right border-r border-slate-800 whitespace-nowrap';
  return (
    <div className="mb-6">
      <div className="flex justify-between items-end mb-1">
        <h4 className="font-bold text-xs">{title}</h4>
        <span className="italic text-[11px]">Note {note}</span>
      </div>
      <table className="w-full table-fixed border-collapse border border-slate-800 text-[7px] leading-tight">
        <colgroup>
          <col className="w-[9%]" />
          {Array.from({ length: 12 }, (_, i) => (
            <col key={i} className={i === 6 ? 'w-[4.2%]' : 'w-[7.88%]'} />
          ))}
        </colgroup>
        <thead className="bg-slate-100 font-bold">
          <tr className="border-b border-slate-800">
            <th scope="col" rowSpan={2} className="py-1 px-1 text-left border-r border-slate-800">Particular</th>
            {['Opening', 'Shrawan to Poush', 'Magh to Chaitra', 'Baishakh to Asad', 'Deduction', 'Total', 'Rate'].map((h) => (
              <th key={h} scope="col" rowSpan={2} className="py-1 px-0.5 text-right border-r border-slate-800">
                {h}
              </th>
            ))}
            <th scope="colgroup" colSpan={3} className="py-1 px-0.5 text-center border-r border-b border-slate-800">Depreciation</th>
            <th scope="col" rowSpan={2} className="py-1 px-0.5 text-right border-r border-slate-800">Balance {ends.current}</th>
            <th scope="col" rowSpan={2} className="py-1 px-0.5 text-right">Balance {ends.previous}</th>
          </tr>
          <tr className="border-b border-slate-800">
            {['Up to Last Year', 'Current Year', 'Total'].map((h) => (
              <th key={h} scope="col" className="py-1 px-0.5 text-right border-r border-slate-800">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-sans tabular-nums tracking-tighter">
          {groups.map((group) => {
            const inGroup = group === null ? assets : assets.filter((a) => blockOf(a) === group);
            return (
              <React.Fragment key={group ?? 'all'}>
                {group && (
                  <tr className="bg-slate-50">
                    <td colSpan={13} className="py-0.5 px-1 font-sans font-bold">
                      {group}
                    </td>
                  </tr>
                )}
                {inGroup.map((a) => (
                  <tr key={a.id} className="border-b border-slate-200">
                    <td className="py-1 px-1 font-sans border-r border-slate-800">{a.name}</td>
                    {valuesOf(a).map((v, i) => (
                      <td key={i} className={`${cell} last:border-r-0`}>
                        {i === 6 ? `${a.ratePercent}%` : formatNPR(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </React.Fragment>
            );
          })}
          <tr className="font-bold bg-slate-100 border-t-2 border-slate-900">
            <td className="py-1 px-1 font-sans border-r border-slate-800">Total</td>
            {totals.map((v, i) => (
              <td key={i} className={`${cell} last:border-r-0`}>
                {v === null ? '' : formatNPR(v)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export const D3PpeSchedulePage: React.FC<D3PageProps> = (p) => (
  <Page ctx={p} title="Non Current Assets" period="none">
    <ScheduleTable note="3.1" title="Property, Plant and Equipment" assets={p.figures.tangibleAssets} ctx={p} />
    <ScheduleTable note="3.2" title="Intangible" assets={p.figures.intangibleAssets} ctx={p} />
  </Page>
);

/** Notes 3.3 to 3.23, as small tables. */
export const D3NoteTablesPage: React.FC<D3PageProps> = (p) => {
  const notes = d3Notes(p.data, p.report, p.figures);
  return (
    <Page ctx={p} title="Note to Financial Statement" period="none">
      <div className="space-y-4">
        {notes.map((note) => (
          <div key={note.id} className="break-inside-avoid">
            <h4 className="font-bold text-xs mb-1 flex justify-between">
              <span>{note.title}</span>
              <span className="italic font-normal">Note {note.id}</span>
            </h4>
            <D3Table ctx={p} rows={note.rows} showNote={false} />
          </div>
        ))}
      </div>
    </Page>
  );
};
