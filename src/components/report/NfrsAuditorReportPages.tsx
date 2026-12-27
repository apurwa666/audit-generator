import React from 'react';
import { formatBsDate, parseBsDate } from '../../utils/nepaliDate';
import { ReportPageProps } from './reportContext';

/**
 * Independent auditor's report for the NFRS format, laid out like the NFRS sample report:
 * letterhead, addressee, Opinion, Basis for Opinion, responsibilities, the other legal and
 * regulatory requirements, then date, place, signature and UDIN. (The D2 report keeps its own page.)
 */

const sectionClass =
  'min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-serif text-[13px] leading-relaxed text-slate-900';

const Letterhead: React.FC<{ ctx: ReportPageProps }> = ({ ctx }) => {
  const a = ctx.data.auditor;
  return (
    <div className="mb-6">
      <div className="flex justify-between items-start">
        <div className="italic leading-snug">
          <p className="text-xl font-bold">{a.firmName || '[Audit Firm Name]'}</p>
          <p className="text-sm">ICAN Regd. No. {a.icanRegdNo || '—'}</p>
          <p className="text-sm">COP No: {a.copNo || '—'}</p>
          <p className="text-sm">PAN No. {a.panNo || '—'}</p>
          <p className="text-sm">{a.membershipClass || 'Registered Auditor'}</p>
          <p className="text-sm">{a.address || '—'}</p>
        </div>
        <div className="w-24 h-24 rounded-full border-2 border-slate-500 flex items-center justify-center text-center text-[9px] italic text-slate-500 p-2">
          Regd. Auditor seal
        </div>
      </div>
      <div className="mt-3 border-t-2 border-b border-slate-800 h-1" />
    </div>
  );
};

/** Page 1: opinion, basis, management's and the auditor's responsibilities. */
export const NfrsAuditorReportPages: React.FC<ReportPageProps> = (ctx) => {
  const { data, asAtDate } = ctx;
  const { client, auditor } = data;
  const standard = client.accountingStandard || 'NFRS for MEs (Nepal Financial Reporting Standard for Micro Entities)';
  const reportDate = parseBsDate(auditor.reportDate);
  return (
    <>
      <section className={sectionClass}>
        <div>
          <Letterhead ctx={ctx} />
          <h2 className="text-center text-lg font-bold uppercase my-4">Independent Auditor's Report</h2>
          <div className="font-bold uppercase text-sm leading-snug mb-4">
            <p>To,</p>
            <p>The Proprietor,</p>
            <p>{client.entityName}</p>
            <p>{client.address}</p>
          </div>

          <h3 className="font-bold uppercase text-sm">Opinion</h3>
          <p className="text-justify mb-3">
            We have audited the accompanying financial statements of <strong>{/^M\/S\b/i.test(client.entityName.trim()) ? client.entityName : `M/S ${client.entityName}`}</strong>
            {client.address ? `, ${client.address}` : ''}, which comprise the statement of financial position as on {asAtDate}, and the income
            statement, statement of cash flow and statement of changes in equity for the year then ended, and the notes to the financial
            statements, including a summary of significant accounting policies. In our opinion, the accompanying financial statements present
            fairly, in all material respects, the financial position of the firm as on {asAtDate}, and its financial performance and its cash
            flows for the year then ended, in accordance with {standard}.
          </p>

          <h3 className="font-bold text-sm">Basis for Opinion</h3>
          <p className="text-justify mb-3">
            We conducted our audit in accordance with Nepal Standards on Auditing (NSAs). Our responsibilities under those standards are further
            described in the Auditor's Responsibilities for the Audit of the Financial Statements section of our report. We are independent of
            the firm in accordance with the ICAN Handbook of Code of Ethics for Professional Accountants, together with the ethical requirements
            that are relevant to our audit of the financial statements, and we have fulfilled our other ethical responsibilities in accordance
            with these requirements. We believe that the audit evidence we have obtained is sufficient and appropriate to provide a basis for
            our opinion.
          </p>

          <h3 className="font-bold uppercase text-sm">Responsibilities of Management and Those Charged with Governance for the Financial Statements</h3>
          <p className="text-justify mb-3">
            Management is responsible for the preparation and fair presentation of these financial statements in accordance with {standard},
            and for such internal control as management determines is necessary to enable the preparation of financial statements that are free
            from material misstatement, whether due to fraud or error. In preparing the financial statements, management is responsible for
            assessing the firm's ability to continue as a going concern, disclosing, as applicable, matters related to going concern and using
            the going concern basis of accounting unless management either intends to liquidate the firm or to cease operations, or has no
            realistic alternative but to do so. Those charged with governance are responsible for overseeing the firm's financial reporting
            process.
          </p>

          <h3 className="font-bold text-sm">Auditor's Responsibilities for the Audit of the Financial Statements</h3>
          <p className="text-justify mb-2">
            Our objectives are to obtain reasonable assurance about whether the financial statements as a whole are free from material
            misstatement, whether due to fraud or error, and to issue an auditor's report that includes our opinion. Reasonable assurance is a
            high level of assurance, but is not a guarantee that an audit conducted in accordance with NSAs will always detect a material
            misstatement when it exists. Misstatements can arise from fraud or error and are considered material if, individually or in the
            aggregate, they could reasonably be expected to influence the economic decisions of users taken on the basis of these financial
            statements.
          </p>
          <p className="text-justify">
            As part of an audit in accordance with NSAs, we exercise professional judgement and maintain professional scepticism throughout the
            audit.
          </p>
        </div>
      </section>
      <div className="page-break" />
      <section className={sectionClass}>
        <div>
          <ul className="list-disc pl-8 space-y-2 text-justify mb-4">
            <li>
              Obtain an understanding of internal control relevant to the audit in order to design audit procedures that are appropriate in
              the circumstances, but not for the purpose of expressing an opinion on the effectiveness of the firm's internal control.
            </li>
            <li>Obtain sufficient appropriate audit evidence regarding the financial information of the business to express an opinion on the financial statements.</li>
            <li>Evaluate the appropriateness of accounting policies used and the reasonableness of accounting estimates and related disclosures made by management.</li>
          </ul>
          <p className="text-justify mb-4">
            An audit involves performing procedures to obtain audit evidence about the amounts and disclosures in the financial statements,
            including evaluating the appropriateness of the accounting policies used and the reasonableness of the accounting estimates made by
            management, as well as evaluating the overall presentation of the financial statements.
          </p>

          <h3 className="font-bold uppercase text-sm">Report on Other Legal and Regulatory Requirements</h3>
          <p className="text-justify">
            We have obtained all the information and explanations which, to the best of our knowledge and belief, were necessary for the
            purpose of our audit. In our opinion, the statement of financial position, income statement, statement of cash flow and statement
            of changes in equity have been prepared in accordance with the relevant provisions and agree with the books of account of the firm,
            and proper books of account have been kept as required by the prevailing laws. During the course of our audit we did not come across
            any case where a representative or employee of the firm has acted deliberately contrary to the provisions of law, caused loss or
            damage to the firm or misappropriated its funds, nor have we been informed of any such case by management.
          </p>

          <div className="mt-16 flex justify-between items-end">
            <div className="text-sm">
              <p>Date: {reportDate ? formatBsDate(reportDate) : auditor.reportDate || '—'}</p>
              <p>Place: {auditor.reportPlace || client.address || '—'}</p>
            </div>
            <div className="text-center text-sm">
              <div className="w-56 border-b border-slate-800 mb-1 pb-10" />
              <p>{auditor.auditorName}</p>
              <p>{auditor.membershipClass || 'Registered Auditor'}</p>
              <p className="italic">(For: {auditor.firmName})</p>
            </div>
          </div>
        </div>
        <p className="text-center text-sm font-sans">UDIN Number: {auditor.udinNumber || '—'}</p>
      </section>
    </>
  );
};
