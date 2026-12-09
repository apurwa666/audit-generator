import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { Stamp } from 'lucide-react';
import { formatBsDateLong } from '../../utils/nepaliDate';
import { ReportPageProps } from './reportContext';

/** Independent auditor's report, both pages. */
export const AuditorReportPages: React.FC<ReportPageProps> = ({ data, report, currentFormat, currentFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        {/* Auditor Letterhead Header */}
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 font-sans uppercase">
              {data.auditor.firmName || 'Narayan Sedhai Associates'}
            </h1>
            <p className="text-xs text-slate-700 font-sans mt-0.5">
              ICAN Regd. No. {data.auditor.icanRegdNo || 'RA5613'} • COP No: {data.auditor.copNo || '858 "C"'}
            </p>
            <p className="text-xs text-slate-700 font-sans">
              PAN No. {data.auditor.panNo || '300732063'} • {data.auditor.membershipClass || 'Registered Auditor'}
            </p>
            <p className="text-xs text-slate-600 font-sans">{data.auditor.address || 'Kathmandu, Nepal'}</p>
          </div>

          {/* Official Seal / ICAN Registered Stamp */}
          <div className="border-2 border-slate-800 rounded-full w-24 h-24 flex flex-col items-center justify-center text-center p-1 text-[9px] font-sans font-bold text-slate-800 rotate-[-8deg] opacity-85">
            <div className="text-[7px] uppercase tracking-tighter">ICAN REGISTERED</div>
            <div className="text-[10px] font-extrabold my-0.5">{data.auditor.icanRegdNo}</div>
            <div className="text-[7px] uppercase tracking-tighter">AUDITOR</div>
          </div>
        </div>

        {/* Document Title */}
        <div className="text-center my-4">
          <h2 className="text-lg font-bold tracking-wider uppercase underline underline-offset-4 font-sans text-slate-950">
            INDEPENDENT AUDITOR'S REPORT
          </h2>
          <p className="text-xs font-sans text-slate-600 mt-1">
            To the Proprietor of <strong>{data.client.entityName}</strong>
          </p>
        </div>

        {/* Opinion Paragraph */}
        <div className="space-y-3.5 text-justify text-xs leading-relaxed">
          <div>
            <h3 className="font-bold font-sans text-slate-950 text-sm mb-1 uppercase tracking-wide">
              Opinion (लेखापरीक्षण राय)
            </h3>
            <p>
              We have audited the accompanying financial statements of <strong>{data.client.entityName}</strong> (PAN: {data.client.panNo}), which comprise the Statement of Financial Position as at <strong>{asAtDate}</strong>, the Statement of Profit or Loss, the Statement of Cash Flows, Statement of Changes in Equity, related schedules and explanatory notes for the year then ended.
            </p>
            <p className="mt-2 font-medium bg-slate-50 p-2.5 rounded border border-slate-200">
              {data.auditorReportOptions.customOpinionText ||
                (currentFormat === 'D3'
                  ? `In our opinion, the accompanying financial statements present fairly, in all material respects, the financial position of ${data.client.entityName} as at ${asAtDate}, and of its financial performance and its cash flows for the year then ended in accordance with Nepal Accounting Standard for Micro Entities (NAS for MEs).`
                  : `In our opinion, the accompanying financial statements give a true and fair view of the financial position of ${data.client.entityName} as at ${asAtDate}, and of its financial performance and its cash flows for the year then ended in accordance with Nepal Accounting Standards (NAS).`)}
            </p>
          </div>

          <div>
            <h3 className="font-bold font-sans text-slate-950 text-sm mb-1 uppercase tracking-wide">
              Basis for Opinion (रायको आधार)
            </h3>
            <p>
              We conducted our audit in accordance with <strong>Nepal Standards on Auditing (NSAs)</strong>. Our responsibilities under those standards are further described in the <em>Auditor's Responsibilities for the Audit of the Financial Statements</em> section of our report. We are independent of the entity in accordance with the <strong>Code of Ethics for Professional Accountants</strong> issued by the Institute of Chartered Accountants of Nepal (ICAN), and we have fulfilled our other ethical responsibilities in accordance with these requirements. We believe that the audit evidence we have obtained is sufficient and appropriate to provide a basis for our audit opinion.
            </p>
          </div>

          {/* Emphasis of Matter (Crucial for D3 Audits - Section 14 Interest limitation) */}
          {currentFormat === 'D3' && (
            <div className="p-3 bg-amber-50/70 border border-amber-300 rounded-lg">
              <h3 className="font-bold font-sans text-amber-950 text-sm mb-1 uppercase tracking-wide">
                Emphasis of Matter (ब्याज तथा दफा १४ सम्बन्धी विशेष ध्यानाकर्षण)
              </h3>
              <p className="text-amber-950">
                We draw attention to Note 6 of the financial statements, which explains that loan interest amounting to रु. {formatNPR(data.finance.disallowedInterestSec14 || 1734759.91)} has been disallowed for current year tax assessment under Section 14(2) of the Income Tax Act, 2058, and has been carried forward in accordance with the provisions of the Act. Our opinion is not modified in respect of this matter.
              </p>
            </div>
          )}

          <div>
            <h3 className="font-bold font-sans text-slate-950 text-sm mb-1 uppercase tracking-wide">
              Responsibilities of Management for the Financial Statements (व्यवस्थापनको जिम्मेवारी)
            </h3>
            <p>
              Management is responsible for the preparation and fair presentation of the financial statements in accordance with <strong>{data.client.accountingStandard}</strong>, and for such internal control as management determines is necessary to enable the preparation of financial statements that are free from material misstatement, whether due to fraud or error. In preparing the financial statements, management is responsible for assessing the entity's ability to continue as a going concern, disclosing, as applicable, matters related to going concern and using the going concern basis of accounting.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-[10px] font-sans text-slate-500">
        <span>{data.client.entityName} • F.Y. {currentFY}</span>
        <span>Page 3 of Audit Report</span>
      </div>
    </section>

    <div className="page-break" />

    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        {/* Header Mini Letterhead */}
        <div className="border-b border-slate-400 pb-2 mb-6 flex justify-between items-center text-xs font-sans">
          <span className="font-bold uppercase text-slate-950">{data.auditor.firmName}</span>
          <span className="text-slate-600">INDEPENDENT AUDITOR'S REPORT (CONTD.)</span>
        </div>

        <div className="space-y-4 text-justify text-xs leading-relaxed">
          <div>
            <h3 className="font-bold font-sans text-slate-950 text-sm mb-1 uppercase tracking-wide">
              Auditor's Responsibilities for the Audit of the Financial Statements (लेखापरीक्षकको उत्तरदायित्व)
            </h3>
            <p>
              Our objectives are to obtain reasonable assurance about whether the financial statements as a whole are free from material misstatement, whether due to fraud or error, and to issue an auditor's report that includes our opinion. Reasonable assurance is a high level of assurance, but is not a guarantee that an audit conducted in accordance with NSAs will always detect a material misstatement when it exists. Misstatements can arise from fraud or error and are considered material if, individually or in the aggregate, they could reasonably be expected to influence the economic decisions of users taken on the basis of these financial statements.
            </p>
            <p className="mt-2">
              As part of an audit in accordance with NSAs, we exercise professional judgment and maintain professional skepticism throughout the audit. We also:
            </p>
            <ul className="list-disc pl-5 mt-1.5 space-y-1 text-slate-800">
              <li>Identify and assess the risks of material misstatement of the financial statements, whether due to fraud or error, design and perform audit procedures responsive to those risks, and obtain audit evidence that is sufficient and appropriate.</li>
              <li>Obtain an understanding of internal control relevant to the audit in order to design audit procedures that are appropriate in the circumstances.</li>
              <li>Evaluate the appropriateness of accounting policies used and the reasonableness of accounting estimates and related disclosures made by management.</li>
              <li>Conclude on the appropriateness of management's use of the going concern basis of accounting.</li>
            </ul>
          </div>

          {/* Legal and Regulatory Requirements */}
          <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg">
            <h3 className="font-bold font-sans text-slate-950 text-sm mb-1.5 uppercase tracking-wide">
              Report on Other Legal and Regulatory Requirements (अन्य कानूनी तथा नियमनकारी व्यवस्थाहरु)
            </h3>
            <p className="mb-2">
              As required by the prevailing laws of Nepal, including the <strong>Income Tax Act, 2058</strong>, the <strong>Value Added Tax Act, 2052</strong>, and relevant guidelines of ICAN, we report that:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-slate-800">
              <li>We have obtained all the information and explanations which, to the best of our knowledge and belief, were necessary for the purpose of our audit.</li>
              <li>In our opinion, proper books of accounts as required by law have been kept by the firm so far as appears from our examination of those books.</li>
              <li>The Statement of Financial Position, Statement of Profit or Loss, Statement of Cash Flows, and Statement of Changes in Equity dealt with by this report are in agreement with the books of account.</li>
              <li>In our opinion and to the best of our information and according to explanations given to us, the operations of the firm were conducted within its jurisdiction and we have not come across cases where the firm has acted contrary to legal provisions relating to accounts or committed any misappropriation or caused loss or damage to the enterprise.</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Date, Place, UDIN and Signature Footer */}
      <div className="mt-8 pt-6 border-t-2 border-slate-900 flex justify-between items-end font-sans">
        <div>
          <p className="text-xs">
            <strong>Date (मिति):</strong> {formatBsDateLong(data.auditor.reportDate)}
          </p>
          <p className="text-xs">
            <strong>Place (स्थान):</strong> {data.auditor.reportPlace || 'Kathmandu, Nepal'}
          </p>
          <div className="mt-3 p-2 bg-slate-100 rounded border border-slate-300 font-mono text-xs font-bold text-slate-900">
            UDIN Number: {data.auditor.udinNumber || '260424RA05613ePvas'}
          </div>
        </div>

        <div className="text-center">
          <div className="w-52 border-b-2 border-slate-900 mb-2 pb-8 italic text-xs text-slate-400">
            [Authorized Auditor Signature & Seal]
          </div>
          <p className="font-bold text-sm text-slate-950">{data.auditor.auditorName}</p>
          <p className="text-xs text-slate-800 font-semibold">{data.auditor.membershipClass}</p>
          <p className="text-xs text-slate-700">ICAN Regd. No: {data.auditor.icanRegdNo} • COP: {data.auditor.copNo}</p>
          <p className="text-xs text-slate-700 font-medium">For: {data.auditor.firmName}</p>
        </div>
      </div>
    </section>
  </>
);
