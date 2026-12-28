import React from 'react';
import { formatNPR } from '../../utils/auditCalculations';
import { ReportPageProps } from './reportContext';

/** Schedules 1 to 8 in detail. */
export const SchedulesPage: React.FC<ReportPageProps> = ({ data, report, asAtDate }) => (
  <>
    <section className="min-h-[1050px] flex flex-col justify-between mb-12 border-b border-dashed border-slate-300 pb-12 print:border-0 print:mb-0 print:pb-0">
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold font-sans uppercase tracking-tight text-slate-950">
            {data.client.entityName}
          </h2>
          <p className="text-sm font-sans text-slate-700">{data.client.address}</p>
          <h3 className="text-base font-bold font-sans underline underline-offset-4 mt-2 uppercase">
            Schedules forming part of the Financial Statements
          </h3>
          <p className="text-xs font-sans text-slate-600 mt-0.5">As at {asAtDate}</p>
        </div>

        <div className="space-y-6 text-xs font-sans">
          {/* Schedule 1: Proprietor's Capital */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 1: Proprietor's Capital (स्वामित्व पूँजी)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Opening Proprietor's Capital</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.capital.openingCapital)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.capital.previousYearCapital)}</td>
                </tr>
                {((data.capital.additionalInvestment || 0) !== 0 || (data.capital.previousYearAdditional || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Additional Investment</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.capital.additionalInvestment)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.capital.previousYearAdditional)}</td>
                  </tr>
                )}
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Proprietor's Capital</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.totalProprietorFundCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.totalProprietorFundPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 2: Reserve and Surplus */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 2: Reserve and Surplus (जगेडा तथा कोष)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Opening Surplus</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.reserves.openingSurplus)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.reserves.previousYearOpeningSurplus)}</td>
                </tr>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Add: Current Year Profit / (Loss)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.netProfitAfterTaxCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.netProfitAfterTaxPrevious)}</td>
                </tr>
                {((data.capital.withdrawalsDrawings || 0) > 0 || (data.previousYear?.drawings || 0) > 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Less: Proprietor Drawings</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">({formatNPR(data.capital.withdrawalsDrawings)})</td>
                    <td className="py-1 px-3 text-right">({formatNPR(data.previousYear?.drawings || 0)})</td>
                  </tr>
                )}
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Reserve and Surplus</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.closingReservesAndSurplusCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.reservesBuiltUpPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 4: Cash and Bank Balance */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 4: Cash and Bank Balance (नगद तथा बैंक मौज्दात)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Cash in Hand / Bank Balance</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.currentAssets.cashAndBank)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Cash and Bank Balance</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentAssets.cashAndBank)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearCashAndBank)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 5: Sundry Debtors & Receivables */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 5: Sundry Debtors and Receivables (असामी तथा अन्य पाउनुपर्ने)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Sundry Debtors (ग्राहकहरु)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.currentAssets.sundryDebtors)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.currentAssets.previousYearSundryDebtors)}</td>
                </tr>
                {(report.vatReceivableCurrent !== 0 || (data.currentAssets.previousYearVatReceivable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">VAT Receivable</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.vatReceivableCurrent)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearVatReceivable)}</td>
                  </tr>
                )}
                {((data.currentAssets.advanceIncomeTax || 0) !== 0 || (data.currentAssets.previousYearAdvanceIncomeTax || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Advance Income Tax</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentAssets.advanceIncomeTax)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentAssets.previousYearAdvanceIncomeTax)}</td>
                  </tr>
                )}
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Debtors & Receivables</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">
                    {formatNPR(report.totalReceivablesCurrent)}
                  </td>
                  <td className="py-1 px-3 text-right">
                    {formatNPR(report.totalReceivablesPrevious)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 6: Sundry Creditors & Other Payable */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 6: Sundry Creditors & Other Payables (साहुहरु तथा अन्य दायित्वहरू)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Sundry Creditors (आपूर्तिकर्ता साहुहरु)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.currentLiabilities.sundryCreditors)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.currentLiabilities.previousYearSundryCreditors)}</td>
                </tr>
                {((data.currentLiabilities.bankOverdraft || 0) !== 0 || (data.currentLiabilities.previousYearBankOverdraft || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Bank Overdraft</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.bankOverdraft)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearBankOverdraft)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.shortTermLoan || 0) !== 0 || (data.currentLiabilities.previousYearShortTermLoan || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Short-Term Loan (अल्पकालीन ऋण)</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.shortTermLoan)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearShortTermLoan)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.demandLoan || 0) !== 0 || (data.currentLiabilities.previousYearDemandLoan || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Demand Loan (माग कर्जा)</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.demandLoan)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearDemandLoan)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.auditFeePayable || 0) !== 0 || (data.currentLiabilities.previousYearAuditFeePayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Audit Fee Payable</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.auditFeePayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearAuditFeePayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.tdsOnAuditFeePayable || 0) !== 0 || (data.currentLiabilities.previousYearTdsOnAuditFeePayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">TDS on Audit Fee Payable (1.5%)</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.tdsOnAuditFeePayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearTdsOnAuditFeePayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.tdsOnHouseRentPayable || 0) !== 0 || (data.currentLiabilities.previousYearTdsOnHouseRentPayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">TDS on House Rent Payable (10%)</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.tdsOnHouseRentPayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearTdsOnHouseRentPayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.tdsOnTransportationPayable || 0) !== 0 || (data.currentLiabilities.previousYearTdsOnTransportationPayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">TDS on Transportation Payable</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.tdsOnTransportationPayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearTdsOnTransportationPayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.salaryTdsPayable || 0) !== 0 || (data.currentLiabilities.previousYearSalaryTdsPayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Salary TDS Payable</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.salaryTdsPayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearSalaryTdsPayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.interestPayable || 0) !== 0 || (data.currentLiabilities.previousYearInterestPayable || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Interest Payable on Loan</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.interestPayable)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearInterestPayable)}</td>
                  </tr>
                )}
                {((data.currentLiabilities.otherPayables || 0) !== 0 || (data.currentLiabilities.previousYearOtherPayables || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Other Payables / Proprietor Account</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.currentLiabilities.otherPayables)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.currentLiabilities.previousYearOtherPayables)}</td>
                  </tr>
                )}
                {(report.vatPayableCurrent !== 0 || report.vatPayablePrevious !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">VAT Payable (भ्याट तिर्नुपर्ने)</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.vatPayableCurrent)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(report.vatPayablePrevious)}</td>
                  </tr>
                )}
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Accounts Payables & Provisions</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.schedule6PayablesCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.schedule6PayablesPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 6 (P&L): Sales */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">Schedule 6: Sales (बिक्री)</h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Sales (बिक्री आम्दानी)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(report.salesCurrent)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(report.salesPrevious)}</td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.salesCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.salesPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {/* Schedule 6 (P&L): Direct Expenses / Trading Account */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 6: Direct Expenses (खरिद तथा प्रत्यक्ष खर्च विवरण)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Opening Stock (सुरु मौज्दात)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(data.trading.openingStock)}</td>
                  <td className="py-1 px-3 text-right w-36">{formatNPR(data.trading.previousYearOpeningStock)}</td>
                </tr>
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Add: Purchases during the year (कुल खरिद)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.purchasesCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.purchasesPrevious)}</td>
                </tr>
                {((data.trading.localTransportation || 0) !== 0 || (data.trading.previousYearLocalTransportation || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Add: Local Transportation & Freight</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.trading.localTransportation)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.trading.previousYearLocalTransportation)}</td>
                  </tr>
                )}
                {((data.trading.directWages || 0) !== 0 || (data.trading.previousYearDirectWages || 0) !== 0) && (
                  <tr>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">Add: Direct Wages & Production Labor</td>
                    <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(data.trading.directWages)}</td>
                    <td className="py-1 px-3 text-right">{formatNPR(data.trading.previousYearDirectWages)}</td>
                  </tr>
                )}
                <tr>
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Less: Closing Stock (अन्तिम मौज्दात)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">({formatNPR(data.trading.closingStock)})</td>
                  <td className="py-1 px-3 text-right">({formatNPR(data.trading.previousYearClosingStock)})</td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Cost of Sales (COGS)</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.cogsCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.cogsPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Schedule 7: Administrative Expenses */}
          <div>
            <h4 className="font-bold text-slate-900 border-b border-slate-700 pb-1 mb-1">
              Schedule 7: Administrative Expenses (प्रशासनिक खर्चहरु)
            </h4>
            <table className="w-full border border-slate-700 font-mono">
              <tbody>
                {data.adminExpenses.map((ae) => (
                  <tr key={ae.id}>
                    <td className="py-1 px-3 border-r border-slate-700 font-sans">
                      {ae.particular} ({ae.nepaliLabel})
                    </td>
                    <td className="py-1 px-3 text-right border-r border-slate-700 w-36">{formatNPR(ae.currentYear)}</td>
                    <td className="py-1 px-3 text-right w-36">{formatNPR(ae.previousYear)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td className="py-1 px-3 border-r border-slate-700 font-sans">Total Administrative Expenses</td>
                  <td className="py-1 px-3 text-right border-r border-slate-700">{formatNPR(report.totalAdminExpensesCurrent)}</td>
                  <td className="py-1 px-3 text-right">{formatNPR(report.totalAdminExpensesPrevious)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-slate-300 flex justify-between items-end font-sans">
        <div className="text-center">
          <div className="w-44 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Proprietor Signature]
          </div>
          <p className="font-bold text-xs">{data.client.proprietorName}</p>
        </div>
        <div className="text-center">
          <div className="w-48 border-b border-slate-800 mb-2 pb-6 italic text-xs text-slate-400">
            [Auditor Signature]
          </div>
          <p className="font-bold text-xs">{data.auditor.auditorName}</p>
        </div>
      </div>
    </section>
  </>
);
