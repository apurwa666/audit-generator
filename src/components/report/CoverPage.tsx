import React from 'react';
import { formatBsDateLong } from '../../utils/nepaliDate';
import { ReportPageProps } from './reportContext';

/** Page 1: official cover page (शीर्ष गाता पृष्ठ). */
export const CoverPage: React.FC<ReportPageProps> = ({ data, currentFormat, currentFY }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
      <div className="h-full border-4 border-double border-slate-900 p-8 md:p-12 flex flex-col justify-between min-h-[980px]">
        {/* Top Seal / Emblem Header */}
        <div className="text-center pt-4">
          <div className="inline-block border-2 border-slate-900 rounded-full px-6 py-1.5 font-bold tracking-widest uppercase text-xs text-slate-900 mb-6">
            नेपाल सरकार • आन्तरिक राजस्व विभाग प्रयोजनार्थ
          </div>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-wider text-slate-950 font-serif">
            AUDIT REPORT
          </h1>
          <p className="text-base font-semibold text-slate-700 uppercase tracking-widest mt-1">
            (लेखापरीक्षण प्रतिवेदन)
          </p>
          <div className="w-24 h-1 bg-slate-900 mx-auto my-4" />
          <p className="text-xs uppercase tracking-widest text-slate-600 font-medium">
            On the Audit of Financial Statements of
          </p>
        </div>

        {/* Client Entity Main Display Box */}
        <div className="text-center my-6 py-6 px-4 bg-slate-50 border-2 border-slate-800 rounded-xl">
          <h2 className="text-2xl md:text-3xl font-extrabold uppercase text-slate-950 font-serif tracking-tight">
            {data.client.entityName || '[ENTERPRISE / FIRM NAME]'}
          </h2>
          <p className="text-sm font-semibold text-slate-800 mt-2">
            {data.client.address || '[Firm Registered Address]'}
          </p>
          <div className="mt-4 inline-flex items-center gap-4 text-xs font-mono font-bold bg-white px-4 py-2 border border-slate-400 rounded-lg shadow-2xs">
            <span>स्थायी लेखा नं. (PAN): <strong>{data.client.panNo || 'N/A'}</strong></span>
            {data.client.regdNo && (
              <>
                <span>•</span>
                <span>दर्ता नं. (Regd): <strong>{data.client.regdNo}</strong>{data.client.regdDate && <> ({formatBsDateLong(data.client.regdDate)})</>}</span>
              </>
            )}
          </div>
        </div>

        {/* Fiscal Year & Standard */}
        <div className="text-center space-y-2">
          <div className="inline-block bg-slate-900 text-white px-6 py-2 rounded-lg font-bold text-sm tracking-wide">
            FOR THE FISCAL YEAR : {currentFY}
          </div>
          <p className="text-xs text-slate-700 font-medium">
            आर्थिक वर्ष: <strong>{currentFY}</strong> (कर निर्धारण वर्ष: <strong>{currentFY ? `20${parseInt(currentFY.slice(0, 2)) + 1}/${parseInt(currentFY.slice(5)) + 1}` : '2082/083'}</strong>)
          </p>
          <p className="text-[11px] text-slate-500 italic">
            Prepared in accordance with {data.client.accountingStandard}
          </p>
        </div>

        {/* Bottom Auditor Seal Box or Management / Proprietor Submission Box (if D2 without auditor) */}
        {data.auditor.firmName || currentFormat === 'D3' ? (
          <div className="mt-8 pt-6 border-t-2 border-slate-900 flex flex-wrap justify-between items-end gap-4">
            <div>
              <p className="text-xs font-bold uppercase text-slate-600 tracking-wider">AUDITOR (लेखापरीक्षक):</p>
              <h3 className="text-lg font-black uppercase text-slate-950 tracking-tight mt-1">
                {data.auditor.firmName || '[Auditor Firm Name]'}
              </h3>
              <p className="text-xs text-slate-800 font-semibold">{data.auditor.membershipClass}</p>
              <p className="text-xs text-slate-700">ICAN Regd. No: {data.auditor.icanRegdNo} • COP No: {data.auditor.copNo}</p>
              <p className="text-xs text-slate-700">PAN No: {data.auditor.panNo}</p>
              <p className="text-xs text-slate-600">{data.auditor.address}</p>
            </div>

            <div className="border-2 border-slate-800 rounded-full w-28 h-28 flex flex-col items-center justify-center text-center p-1 text-[9px] font-sans font-bold text-slate-800 rotate-[-5deg]">
              <div className="text-[7px] uppercase tracking-tighter">ICAN REGISTERED</div>
              <div className="text-[11px] font-extrabold my-0.5">{data.auditor.icanRegdNo || 'RA5613'}</div>
              <div className="text-[7px] uppercase tracking-tighter">AUDITOR</div>
              <div className="text-[6px] text-slate-500 mt-0.5">NEPAL</div>
            </div>
          </div>
        ) : (
          <div className="mt-8 pt-6 border-t-2 border-slate-900 flex flex-wrap justify-between items-end gap-4">
            <div>
              <p className="text-xs font-bold uppercase text-slate-600 tracking-wider">व्यवस्थापन तथा प्रोप्राइटर (MANAGEMENT / PROPRIETOR):</p>
              <h3 className="text-lg font-black uppercase text-slate-950 tracking-tight mt-1">
                {data.client.entityName}
              </h3>
              <p className="text-xs text-slate-800 font-semibold">{data.client.proprietorName} (Proprietor)</p>
              <p className="text-xs text-slate-700">स्थायी लेखा नम्बर (PAN): {data.client.panNo}</p>
              <p className="text-xs text-slate-600">{data.client.address}</p>
            </div>

            <div className="border-2 border-slate-800 rounded-xl p-3 text-center min-w-36">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">ढाँचा D-2</div>
              <div className="text-[10px] text-slate-600 font-semibold">व्यवस्थापन प्रतिवेदन</div>
              <div className="text-[9px] text-emerald-800 font-bold mt-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                आन्तरिक राजस्व विभाग
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  </>
);
