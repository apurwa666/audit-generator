import React from 'react';
import { ReportPageProps } from './reportContext';

/** Significant accounting policies and notes. */
export const NotesPage: React.FC<ReportPageProps> = ({ data, currentFormat, currentFY, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0 font-sans">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold underline underline-offset-4 mt-2 uppercase">
            {currentFormat === 'NFRS'
              ? 'Significant Accounting Policies & Explanatory Notes (NAS for MEs Disclosures)'
              : 'Significant Accounting Policies & Notes to the Financial Statements (NAS)'}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">F.Y. {currentFY} (Ended on {asAtDate})</p>
        </div>

        <div className="space-y-4 text-xs leading-relaxed text-slate-800 text-justify">
          <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg">
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              १. संस्थाको पृष्ठभूमि तथा कानूनी स्थिति (1. Reporting Entity & Status)
            </h4>
            <p>
              <strong>{data.client.entityName}</strong> नेपालको प्रचलित कानून अनुसार दर्ता भएको {data.client.businessType} हो। यसको स्थायी लेखा नम्बर <strong>{data.client.panNo}</strong> रहेको छ र यो संस्था {data.client.address} मा अवस्थित रही मुख्यतया {currentFormat === 'NFRS' ? 'निर्माण सामग्री खरिद-बिक्री तथा सप्लायर्स' : 'व्यापारिक तथा उत्पादन'} कारोबार सञ्चालन गर्दै आएको छ।
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              २. वित्तीय विवरण तयार गर्ने आधार (2. Basis of Preparation & Compliance)
            </h4>
            <p>
              यस संस्थाका वित्तीय विवरणहरू नेपाल चार्टर्ड एकाउन्टेन्ट्स संस्था (ICAN) द्वारा जारी गरिएको{' '}
              <strong>{data.client.accountingStandard}</strong> अनुसार ऐतिहासिक लागत पद्धति (Historical Cost Convention) र प्रोदभावी आधार (Accrual Basis of Accounting) मा तयार गरिएका छन्।
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              ३. स्थिर सम्पत्ति तथा ह्रासकट्टी (3. Property, Plant & Equipment & Depreciation)
            </h4>
            <p>
              स्थिर सम्पत्तिहरूलाई खरिद लागत मूल्यबाट घट्दो मौज्दात विधि (Diminishing Balance Method) अनुसार ह्रासकट्टी कट्टा गरी खुद मौज्दातमा देखाइएको छ। ह्रासकट्टी आयकर ऐन, २०५८ को अनुसूची २ मा तोकिएका दरहरू बमोजिम (ब्लक अनुसार) गणना गरिएको छ।
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              ४. मौज्दातको मूल्याङ्कन (4. Inventories Valuation)
            </h4>
            <p>
              अन्तिम मौज्दातको मूल्याङ्कन लागत मूल्य वा खुद बिक्री योग्य मूल्य (Lower of Cost and Net Realizable Value) मध्ये जुन कम हुन्छ सोही आधारमा पहिलो आउने पहिले जाने (FIFO Method) सिद्धान्त बमोजिम व्यवस्थापनद्वारा गरिएको छ।
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              ५. आम्दानी तथा राजस्वको लेखाङ्कन (5. Revenue Recognition)
            </h4>
            <p>
              बिक्री आम्दानी ग्राहकलाई सामान हस्तान्तरण भई जोखिम र प्रतिफल सरेपछि प्रोदभावी आधारमा मूल्य अभिवृद्धि कर (VAT) बाहेकको रकममा लेखाङ्कन गरिएको छ।
            </p>
          </div>

          {currentFormat === 'NFRS' && (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
              <h4 className="font-bold text-amber-950 text-sm mb-1">
                ६. आयकर ऐनको दफा १४ अनुसार अस्वीकृत ब्याज (6. Section 14 Disallowed Interest Note)
              </h4>
              <p className="text-amber-900">
                आयकर ऐन, २०५८ को दफा १४ को उपदफा (२) बमोजिम ब्याज खर्चको सीमा सम्बन्धमा परीक्षण गरिएको छ। नियन्त्रित व्यक्ति वा संस्थाबाट लिइएको ऋणमा तोकिएको सीमा भन्दा बढी भएको ब्याज कर प्रयोजनका लागि आगामी वर्षहरूमा सार्न सकिने गरी मिलान गरिएको छ।
              </p>
            </div>
          )}

          <div>
            <h4 className="font-bold text-slate-950 text-sm mb-1">
              {currentFormat === 'NFRS' ? '७' : '६'}. आयकर तथा कर दायित्व व्यवस्था (Taxation & Provisions)
            </h4>
            <p>
              चालु वर्षको करयोग्य आयमा नेपाल सरकारको आयकर ऐन, २०५८ तथा प्रचलित आर्थिक ऐनका स्ल्याब तथा दर अनुसार आयकर व्यवस्था गरिएको छ र स्रोतमा कट्टा भएको कर (TDS) तथा अग्रिम करलाई समायोजन गरिएको छ।
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature]
          </div>
          <p className="font-bold text-xs">{data.client.proprietorName}</p>
          <p className="text-[10px] text-slate-600">सञ्चालक / Proprietor</p>
        </div>
        <div className="text-center">
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
          <p className="text-[10px] text-slate-600">लेखापरीक्षक (ICAN: {data.auditor.icanRegdNo})</p>
        </div>
      </div>
    </section>
  </>
);
