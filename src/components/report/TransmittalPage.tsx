import React from 'react';
import { formatBsDateLong } from '../../utils/nepaliDate';
import { ReportPageProps } from './reportContext';

/** Transmittal letter to the proprietor and table of contents. */
export const TransmittalPage: React.FC<ReportPageProps> = ({ data, currentFormat, currentFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
      <div>
        {/* Letterhead */}
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 uppercase">
              {data.auditor.firmName}
            </h1>
            <p className="text-xs text-slate-700">ICAN Regd. No. {data.auditor.icanRegdNo} • COP No: {data.auditor.copNo}</p>
            <p className="text-xs text-slate-600">{data.auditor.address} • PAN: {data.auditor.panNo}</p>
          </div>
          <div className="text-right text-xs">
            <p><strong>Date (मिति):</strong> {formatBsDateLong(data.auditor.reportDate)}</p>
            <p><strong>Place (स्थान):</strong> {data.auditor.reportPlace || 'Kathmandu, Nepal'}</p>
          </div>
        </div>

        {/* Letter of Transmittal to Proprietor */}
        <div className="mb-6 text-xs leading-relaxed text-slate-900 space-y-2.5">
          <div>
            <p className="font-semibold">To,</p>
            <p className="font-bold text-sm text-slate-950 uppercase">The Proprietor / सञ्चालक,</p>
            <p className="font-bold text-slate-900 uppercase">{data.client.entityName}</p>
            <p className="text-slate-700">{data.client.address}</p>
            <p className="text-slate-700 font-mono">PAN: {data.client.panNo}</p>
          </div>

          <div className="pt-1">
            <p className="font-bold underline uppercase tracking-wide">
              Subject: Submission of the Independent Auditor's Report for the Fiscal Year {currentFY}
            </p>
            <p className="italic text-slate-600">(विषय: आर्थिक वर्ष {currentFY} को लेखापरीक्षण प्रतिवेदन पेश गरिएको सम्बन्धमा।)</p>
          </div>

          <p className="text-justify pt-1">
            Dear Sir / Madam,
          </p>
          <p className="text-justify">
            In accordance with the terms of our engagement, we have completed the statutory audit of the accompanying financial statements of <strong>{data.client.entityName}</strong> for the fiscal year <strong>{currentFY}</strong>, which comprise the Statement of Financial Position (Balance Sheet) as at <strong>{asAtDate}</strong>, the Statement of Profit or Loss (Profit & Loss Account), the Statement of Cash Flows, Statement of Changes in Equity, together with the Accounting Policies and Schedules 1 through 7 for the period then ended.
          </p>
          <p className="text-justify">
            We have pleasure in submitting herewith one set of the audited financial statements together with our Independent Auditor's Report thereon for your kind perusal and onward transmission to the Inland Revenue Department (IRD) and other regulatory bodies.
          </p>
          <p className="text-justify">
            We take this opportunity to place on record our sincere appreciation to the proprietor, management, and staff of {data.client.entityName} for their kind cooperation and courtesy extended to our audit team during the course of the audit.
          </p>
          <p>
            Thanking you,<br />
            Yours faithfully,
          </p>

          <div className="pt-2 flex justify-between items-end">
            <div>
              <div className="w-40 border-b border-slate-900 mb-1 pb-4 italic text-[11px] text-slate-400">
                [Auditor Signature]
              </div>
              <p className="font-bold text-xs">{data.auditor.auditorName}</p>
              <p className="text-[11px] text-slate-700">{data.auditor.membershipClass}</p>
              <p className="text-[11px] text-slate-600">For: {data.auditor.firmName}</p>
            </div>
          </div>
        </div>

        {/* Table of Contents / Index */}
        <div className="mt-6 pt-4 border-t-2 border-slate-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-center underline underline-offset-4 mb-3 text-slate-950">
            TABLE OF CONTENTS / अनुक्रमणिका
          </h3>
          <table className="w-full border-collapse border border-slate-800 text-[11px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-800 font-bold">
                <th className="py-1.5 px-3 text-center border-r border-slate-800 w-12">क्र.सं.</th>
                <th className="py-1.5 px-3 text-left border-r border-slate-800">विवरण (Particulars of Statement / Schedule)</th>
                <th className="py-1.5 px-3 text-center border-r border-slate-800 w-28">मापदण्ड (Standard)</th>
                <th className="py-1.5 px-3 text-center w-20">पृष्ठ नं.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">१</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">गाता तथा पेश पत्र (Cover Page & Transmittal Letter)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">General</td>
                <td className="py-1 px-3 text-center font-mono">1 - 2</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">२</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">स्वतन्त्र लेखापरीक्षकको प्रतिवेदन (Independent Auditor's Report)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">NSA 700</td>
                <td className="py-1 px-3 text-center font-mono">3 - 4</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">३</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">वासलात / वित्तीय अवस्थाको विवरण (Statement of Financial Position - Balance Sheet)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">{currentFormat === 'NFRS' ? 'NFRS for MEs' : 'NAS'}</td>
                <td className="py-1 px-3 text-center font-mono">5</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">४</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">व्यापार हिसाब (Trading Account / Statement of Cost of Sales)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">Direct Costing</td>
                <td className="py-1 px-3 text-center font-mono">6</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">५</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">नाफा नोक्सान हिसाब (Statement of Profit or Loss / P&L Account)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">{currentFormat === 'NFRS' ? 'NFRS for MEs' : 'NAS'}</td>
                <td className="py-1 px-3 text-center font-mono">7</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">६</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">नगद प्रवाह विवरण (Statement of Cash Flows)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">Direct Method</td>
                <td className="py-1 px-3 text-center font-mono">8</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">७</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">स्वामित्व पूँजीमा परिवर्तन सम्बन्धी विवरण (Statement of Changes in Equity)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">{currentFormat === 'NFRS' ? 'NFRS for MEs' : 'NAS'}</td>
                <td className="py-1 px-3 text-center font-mono">9</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">८</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">स्थिर सम्पत्ति तथा ह्रासकट्टी विवरण (Schedule 4: Fixed Assets Schedule)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">Income Tax Act</td>
                <td className="py-1 px-3 text-center font-mono">10</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">९</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">वित्तीय विवरणका सम्बन्धित विस्तृत अनुसूचीहरू १ देखि १२ (Detailed Schedules 1 to 12)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">Disclosures</td>
                <td className="py-1 px-3 text-center font-mono">11 - 12</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">१०</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">आयकर ऐन, २०५८ बमोजिम कर योग्य आय तथा कर दायित्व गणना विवरण (Tax Computation)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">Income Tax Act</td>
                <td className="py-1 px-3 text-center font-mono">13</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">११</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">महत्वपूर्ण लेखा नीतिहरू तथा व्याख्यात्मक टिप्पणीहरू (Accounting Policies & Notes)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">{currentFormat === 'NFRS' ? 'NFRS for MEs' : 'NAS'}</td>
                <td className="py-1 px-3 text-center font-mono">14 - 15</td>
              </tr>
              <tr>
                <td className="py-1 px-3 text-center border-r border-slate-800 font-mono">१२</td>
                <td className="py-1 px-3 border-r border-slate-800 font-semibold">मासिक मूल्य अभिवृद्धि कर मिलान तालिका (12-Month VAT Reconciliation)</td>
                <td className="py-1 px-3 text-center border-r border-slate-800 text-slate-600">VAT Act 2052</td>
                <td className="py-1 px-3 text-center font-mono">16</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </>
);
