import * as XLSX from 'xlsx';
import { AuditData, CalculatedReport, CashFlowYear, DaybookEntry, DaybookMonthData } from '../types/audit';
import { calculateAllDaybookMonths, calculateDaybook, getDefaultDaybookData, isDaybookEntryFilled } from './daybookCalculations';
import { calculateFixedAssetAmounts, calculateVatRunningPayable, getConfirmedVatOpening, getFixedAssetAdditions, getPreviousYearFixedAssetAmounts, getSalesVat, getPurchaseVat } from './auditCalculations';
import { formatBsDateLong } from './nepaliDate';
import { assessmentYear, taxComputationRows, taxSchemeLabel } from './taxComputation';
import {
  D3Row,
  d3CashFlow,
  d3CashFlowRows,
  d3EquityRows,
  d3FinancialPositionRows,
  d3IncomeRows,
  d3Notes,
  getD3Figures,
} from './d3Statements';

export function exportAuditToExcel(data: AuditData, report: CalculatedReport) {
  const periodEnd = formatBsDateLong(data.client.reportingPeriodEnd, { withAd: true });
  const wb = XLSX.utils.book_new();
  const d3 = data.d3 ?? {};
  const optionalRow = (label: string, current: number, previous: number) =>
    current || previous ? [[label, '', current, previous]] : [];

  // 1. Balance Sheet Sheet
  const bsRows = [
    [data.client.entityName.toUpperCase()],
    [data.client.address],
    [`PAN: ${data.client.panNo || 'N/A'}`],
    ['STATEMENT OF FINANCIAL POSITION / BALANCE SHEET (वासलात)'],
    [`As at ${periodEnd}`],
    [''],
    ['Particulars (विवरण)', 'Schedule (अनुसूची)', `F.Y. ${data.client.currentFiscalYear} (रु.)`, `F.Y. ${data.client.previousFiscalYear} (रु.)`],
    ['CAPITAL & LIABILITIES (पूँजी तथा दायित्व)'],
    ["Proprietor's Capital (स्वामित्व पूँजी)", '1', data.capital.openingCapital, data.capital.previousYearCapital],
    ['Additional Investment (थप लगानी)', '', data.capital.additionalInvestment, data.capital.previousYearAdditional],
    ['Reserve and Surplus (जगेडा तथा कोष)', '2', report.closingReservesAndSurplusCurrent, report.closingReservesAndSurplusPrevious],
    ['Total Capital / Equity (कुल स्वामित्व पूँजी)', '', report.totalEquityCurrent, report.totalEquityPrevious],
    [''],
    ['NON-CURRENT LIABILITIES (दीर्घकालीन दायित्व)'],
    ['Long Term Loans & Borrowings (दीर्घकालीन बैंक ऋण)', '', data.nonCurrentLiabilities.longTermBankLoans, data.nonCurrentLiabilities.previousYearLongTermBankLoans],
    ['Other Long-Term Borrowings (अन्य दीर्घकालीन ऋण)', '', data.nonCurrentLiabilities.otherLongTermBorrowings, data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings],
    ...optionalRow(
      'Employee Benefit Liabilities & Provisions (non-current)',
      (d3.employeeBenefitLiabilities || 0) + (d3.nonCurrentProvisions || 0),
      (d3.previousYearEmployeeBenefitLiabilities || 0) + (d3.previousYearNonCurrentProvisions || 0)
    ),
    ['Total Non-Current Liabilities', '', report.totalNonCurrentLiabilitiesCurrent, report.totalNonCurrentLiabilitiesPrevious],
    [''],
    ['TOTAL CAPITAL & LIABILITIES (पूँजी तथा दीर्घकालीन दायित्व)', '', report.totalLiabilitiesAndEquityCurrent, report.totalLiabilitiesAndEquityPrevious],
    [''],
    ['ASSETS (सम्पत्ति)'],
    ['Fixed Assets (स्थिर सम्पत्ति)', '3', report.totalFixedAssetsNetBlockCurrent, report.totalFixedAssetsNetBlockPrevious],
    ['Net Block (खुद मौज्दात)', '', report.totalFixedAssetsNetBlockCurrent, report.totalFixedAssetsNetBlockPrevious],
    ...optionalRow(
      'Other Non-Current Assets',
      report.totalNonCurrentAssetsCurrent - report.totalFixedAssetsNetBlockCurrent,
      report.totalNonCurrentAssetsPrevious - report.totalFixedAssetsNetBlockPrevious
    ),
    [''],
    ['CURRENT ASSETS, ADVANCES & DEPOSITS (चालु सम्पत्ति तथा पेश्की)'],
    ['Cash/Bank Balance (नगद तथा बैंक मौज्दात)', '4', data.currentAssets.cashAndBank, data.currentAssets.previousYearCashAndBank],
    ['Inventory (अन्तिम मौज्दात)', '', data.trading.closingStock, data.trading.previousYearClosingStock],
    ['Debtors (असामी तथा पाउनुपर्ने)', '5', report.totalReceivablesCurrent, report.totalReceivablesPrevious],
    ['Loan & Advance (पेश्की तथा धरौटी)', '', data.currentAssets.loansAndAdvances, data.currentAssets.previousYearLoansAndAdvances],
    ...optionalRow('Investments (लगानी)', d3.currentInvestments || 0, d3.previousYearCurrentInvestments || 0),
    ['Total Current Assets (A)', '', report.totalCurrentAssetsCurrent, report.totalCurrentAssetsPrevious],
    [''],
    ['CURRENT LIABILITIES & PROVISIONS (चालु दायित्व तथा व्यवस्थाहरु)'],
    ['Accounts Payables & Provisions (साहु तथा तिर्नुपर्ने)', '6', report.schedule6PayablesCurrent, report.schedule6PayablesPrevious],
    ['Provision for Tax (आयकर व्यवस्था)', '', report.calculatedTaxLiabilityCurrent, report.calculatedTaxLiabilityPrevious],
    ...optionalRow(
      'Employee Benefits & Provisions',
      (d3.employeeBenefitsPayable || 0) + (d3.currentProvisions || 0),
      (d3.previousYearEmployeeBenefitsPayable || 0) + (d3.previousYearCurrentProvisions || 0)
    ),
    ['Total Current Liabilities (B)', '', report.totalCurrentLiabilitiesCurrent, report.totalCurrentLiabilitiesPrevious],
    [''],
    ['Net Current Assets (चालु सम्पत्ति - चालु दायित्व) (A - B)', '', report.netCurrentAssetsCurrent, report.netCurrentAssetsPrevious],
    [''],
    ['TOTAL ASSETS (Net Block + Net Current Assets)', '', report.totalAssetsCurrent, report.totalAssetsPrevious],
    ['Balance Discrepancy / Check', '', report.balanceDifferenceCurrent < 1 ? 'BALANCED (सन्तुलित)' : `Diff: रु. ${report.balanceDifferenceCurrent.toFixed(2)}`, '']
  ];
  const wsBS = XLSX.utils.aoa_to_sheet(bsRows);
  XLSX.utils.book_append_sheet(wb, wsBS, 'Balance Sheet (वासलात)');

  // 2. Trading Account Sheet
  const tradingRows = [
    [data.client.entityName.toUpperCase()],
    ['TRADING ACCOUNT / STATEMENT OF COST OF SALES (व्यापार हिसाब)'],
    [`For the year ended ${periodEnd}`],
    [''],
    ['Particulars (विवरण)', `F.Y. ${data.client.currentFiscalYear} (रु.)`, `F.Y. ${data.client.previousFiscalYear} (रु.)`],
    ['Opening Stock (सुरु मौज्दात)', data.trading.openingStock, data.trading.previousYearOpeningStock],
    // NFRS: purchases include transport, so the purchase line is shown net of it (as in Note 3.4).
    data.auditTemplateType === 'NFRS'
      ? [
          'Add: Purchase On VAT (वर्षको खरिद, ढुवानी बाहेक)',
          report.purchasesCurrent - (data.trading.localTransportation || 0),
          report.purchasesPrevious - (data.trading.previousYearLocalTransportation || 0),
        ]
      : ['Add: Purchases during the year (वर्षको कुल खरिद)', report.purchasesCurrent, report.purchasesPrevious],
    ['Add: Local Transportation & Freight Inwards (ढुवानी खर्च)', data.trading.localTransportation, data.trading.previousYearLocalTransportation],
    ['Add: Direct Wages & Labor (प्रत्यक्ष ज्याला)', data.trading.directWages, data.trading.previousYearDirectWages],
    ['Total Cost of Goods Available for Sale', report.costOfGoodsAvailableCurrent, report.costOfGoodsAvailablePrevious],
    ['Less: Closing Stock (अन्तिम मौज्दात)', data.trading.closingStock, data.trading.previousYearClosingStock],
    ['Cost of Goods Sold / COGS (बिक्री भएको मालको लागत)', report.cogsCurrent, report.cogsPrevious],
    [''],
    ['Sales Revenue / Turnover (बिक्री आम्दानी)', report.salesCurrent, report.salesPrevious],
    ['GROSS PROFIT (कुल नाफा - P&L मा सारिएको)', report.grossProfitCurrent, report.grossProfitPrevious],
    ['Gross Profit Margin (%)', `${report.grossProfitMarginPercent.toFixed(2)}%`, '']
  ];
  const wsTrading = XLSX.utils.aoa_to_sheet(tradingRows);
  XLSX.utils.book_append_sheet(wb, wsTrading, 'Trading Account (व्यापार)');

  // 3. Profit & Loss Account Sheet
  const plRows = [
    [data.client.entityName.toUpperCase()],
    ['STATEMENT OF PROFIT OR LOSS (नाफा नोक्सान हिसाब)'],
    [`For the year ended ${periodEnd}`],
    [''],
    ['Particulars (विवरण)', 'Schedule (अनुसूची)', `F.Y. ${data.client.currentFiscalYear} (रु.)`, `F.Y. ${data.client.previousFiscalYear} (रु.)`],
    ['Sales (बिक्री)', '6', report.salesCurrent, report.salesPrevious],
    ['Total Income (कुल आम्दानी)', '', report.salesCurrent, report.salesPrevious],
    ['Less: Cost of Sales (बिक्री लागत)', '6', report.cogsCurrent, report.cogsPrevious],
    ['GROSS PROFIT (कुल नाफा)', '', report.grossProfitCurrent, report.grossProfitPrevious],
    ['Add: Other Income (अन्य आम्दानी)', '', (data.otherIncome.bankInterest + data.otherIncome.miscellaneousIncome), (data.otherIncome.previousYearBankInterest + data.otherIncome.previousYearMiscellaneousIncome)],
    ['Less: Administrative Expenses (प्रशासनिक खर्चहरु)', '7', report.totalAdminExpensesCurrent, report.totalAdminExpensesPrevious],
    ['OPERATING PROFIT (सञ्चालन नाफा)', '', report.operatingProfitCurrent, report.operatingProfitPrevious],
    [''],
    ['Less: Depreciation (ह्रासकट्टी)', '3', report.totalDepreciationCurrent, report.totalDepreciationPrevious],
    ['Less: Interest & Charges (ऋणको ब्याज तथा शुल्क)', '', report.totalInterestAndChargesCurrent, report.totalInterestAndChargesPrevious],
    [''],
    ['PROFIT / (LOSS) BEFORE TAX (कर अघिको नाफा)', '', report.profitBeforeTaxCurrent, report.profitBeforeTaxPrevious],
    ['Loss Adjustment of Previous Year (गत वर्षको नोक्सानी समायोजन)', '', report.lossAdjustmentCurrent, report.lossAdjustmentPrevious],
    ['PROFIT / (LOSS) FOR THE YEAR (यस वर्षको नाफा)', '', report.profitForTheYearCurrent, report.profitForTheYearPrevious],
    ['Less: Provision for Tax (आयकर व्यवस्था)', '', report.calculatedTaxLiabilityCurrent, report.calculatedTaxLiabilityPrevious],
    ['NET PROFIT TRANSFER TO BALANCE SHEET', '', report.netProfitAfterTaxCurrent, report.netProfitAfterTaxPrevious]
  ];
  const wsPL = XLSX.utils.aoa_to_sheet(plRows);
  XLSX.utils.book_append_sheet(wb, wsPL, 'Profit & Loss (नाफा नोक्सान)');

  // 4. Cash Flow Statement Sheet (same lines as the report)
  const cfRows = [
    [data.client.entityName.toUpperCase()],
    ['STATEMENT OF CASH FLOWS (नगद प्रवाह विवरण)'],
    [`For the year ended ${periodEnd}`],
    [''],
    ['Particulars (विवरण)', `F.Y. ${data.client.currentFiscalYear} (रु.)`, `F.Y. ${data.client.previousFiscalYear} (रु.)`],
    ...cashFlowRows(report)
  ];
  const wsCF = XLSX.utils.aoa_to_sheet(cfRows);
  XLSX.utils.book_append_sheet(wb, wsCF, 'Cash Flow (नगद प्रवाह)');

  // 5. Statement of Changes in Equity Sheet
  const equityRows = [
    [data.client.entityName.toUpperCase()],
    ['STATEMENT OF CHANGES IN EQUITY (स्वामित्व पूँजी परिवर्तन विवरण)'],
    [`For the year ended ${periodEnd}`],
    [''],
    ['F.Y. ' + data.client.currentFiscalYear + ' Current Year:'],
    ['Particulars', 'Proprietor Capital', 'Retained Earnings / Surplus', 'Total Equity'],
    ['Beginning Balance (श्रावण १ गतेको मौज्दात)', data.capital.openingCapital, data.reserves.openingSurplus, data.capital.openingCapital + data.reserves.openingSurplus],
    ['Add: Fresh Capital Introduced (थप पूँजी)', data.capital.additionalInvestment, 0, data.capital.additionalInvestment],
    ['Add: Net Profit After Tax for the Year', 0, report.netProfitAfterTaxCurrent, report.netProfitAfterTaxCurrent],
    ['Less: Proprietor Withdrawals / Drawings', 0, -data.capital.withdrawalsDrawings, -data.capital.withdrawalsDrawings],
    ['Ending Equity Balance (असार मसान्तको मौज्दात)', report.totalProprietorFundCurrent, report.closingReservesAndSurplusCurrent, report.totalEquityCurrent],
    [''],
    ['F.Y. ' + data.client.previousFiscalYear + ' Comparative Year:'],
    ['Beginning Balance', data.capital.previousYearCapital, data.reserves.previousYearOpeningSurplus, data.capital.previousYearCapital + data.reserves.previousYearOpeningSurplus],
    ['Add: Fresh Capital Introduced', data.capital.previousYearAdditional || 0, 0, data.capital.previousYearAdditional || 0],
    ['Net Profit for Previous Year', 0, report.netProfitAfterTaxPrevious, report.netProfitAfterTaxPrevious],
    ['Less: Proprietor Drawings', 0, -(data.previousYear?.drawings || 0), -(data.previousYear?.drawings || 0)],
    ['Ending Equity Balance', report.totalProprietorFundPrevious, report.reservesBuiltUpPrevious, report.totalProprietorFundPrevious + report.reservesBuiltUpPrevious]
  ];
  const wsEquity = XLSX.utils.aoa_to_sheet(equityRows);
  XLSX.utils.book_append_sheet(wb, wsEquity, 'Equity (पूँजी परिवर्तन)');

  // 6. Fixed Assets Schedule Sheet
  const faRows = [
    [data.client.entityName.toUpperCase()],
    ['SCHEDULE 3: FIXED ASSETS & DEPRECIATION (स्थिर सम्पत्ति तथा ह्रासकट्टी विवरण)'],
    [`Under Income Tax Act, 2058 (आयकर ऐन, २०५८ बमोजिम) as at ${periodEnd}`],
    [''],
    ['Particulars (विवरण)', 'Block (वर्ग)', 'Opening Balance (सुरु मौज्दात)', 'Additions (थप)', 'Disposals (बिक्री/कट्टी)', 'Total for Depreciation', 'Rate %', 'Depreciation Amount (ह्रासकट्टी)', 'Net Block / Closing Balance (खुद मौज्दात)'],
  ];
  const faHeaderIndex = faRows.length - 1;

  data.fixedAssets.forEach(fa => {
    const figures = calculateFixedAssetAmounts(fa);
    const adds = figures.additions;
    const forDepr = figures.depreciationBase;
    const deprAmt = figures.depreciation;
    const net = figures.netBookValue;
    faRows.push([
      fa.name,
      fa.block,
      fa.openingBalance as any,
      adds as any,
      fa.disposalsDuringYear as any,
      forDepr as any,
      `${fa.ratePercent}%` as any,
      deprAmt as any,
      net as any
    ]);
  });
  faRows.push([
    'TOTAL (कुल)',
    '',
    data.fixedAssets.reduce((s, a) => s + a.openingBalance, 0) as any,
    data.fixedAssets.reduce((s, a) => s + getFixedAssetAdditions(a), 0) as any,
    data.fixedAssets.reduce((s, a) => s + a.disposalsDuringYear, 0) as any,
    '' as any,
    '' as any,
    report.totalDepreciationCurrent as any,
    report.totalFixedAssetsNetBlockCurrent as any
  ]);

  faRows.push([
    'Additions in Magh–Chaitra are depreciated at 2/3 of the rate and in Baishakh–Ashadh at 1/3 (Income Tax Act, Schedule 2).',
  ] as any);
  // Previous year: closed at this year's opening WDV; base = that + last year's depreciation.
  faRows.push([''] as any, [`F.Y. ${data.client.previousFiscalYear} (Previous Year / अघिल्लो वर्ष)`] as any, faRows[faHeaderIndex] as any);
  data.fixedAssets.forEach((fa) => {
    const prev = getPreviousYearFixedAssetAmounts(fa);
    faRows.push([
      fa.name,
      fa.block,
      prev.depreciationBase,
      0,
      0,
      prev.depreciationBase,
      prev.ratePercent === null ? '-' : `${prev.ratePercent}%`,
      prev.depreciation,
      prev.netBookValue,
    ] as any);
  });
  const prevBase = report.totalFixedAssetsNetBlockPrevious + report.totalDepreciationPrevious;
  faRows.push(['TOTAL (कुल)', '', prevBase, 0, 0, prevBase, '', report.totalDepreciationPrevious, report.totalFixedAssetsNetBlockPrevious] as any);
  const wsFA = XLSX.utils.aoa_to_sheet(faRows);
  XLSX.utils.book_append_sheet(wb, wsFA, 'Fixed Assets (स्थिर सम्पत्ति)');

  // 7. Statement of Income Tax Computation Sheet

  const taxRows = [
    [data.client.entityName.toUpperCase()],
    ['STATEMENT OF INCOME TAX COMPUTATION (आयकर गणना विवरण)'],
    [`Fiscal Year ${data.client.currentFiscalYear} (Assessment Year ${assessmentYear(data.client.currentFiscalYear)})`],
    [`PAN: ${data.client.panNo || 'N/A'}`],
    [''],
    ['Particulars (विवरण)', 'As per P&L A/C (रु.)', 'For Income Tax Purpose (रु.)', 'Remarks / Section'],
    // Deductions are shown as negative amounts so each column adds down to the taxable income.
    ...taxComputationRows(data, report).map((r) => {
      const sign = r.kind === 'less' ? -1 : 1;
      return [r.label, sign * r.accounts || 0, sign * r.tax || 0, r.section];
    }),
    [''],
    ['TAX LIABILITY COMPUTATION (आयकर दायित्व गणना):'],
    ['Assessment Method', taxSchemeLabel(data), '', ''],
    ['Total Income Tax Liability (कुल आयकर दायित्व)', report.calculatedTaxLiabilityCurrent, '', ''],
    ['Less: Advance Income Tax Paid / TDS (कट्टी भएको अग्रिम कर)', report.advanceTaxPaidCurrent, '', 'From Schedule 8 / Advance Tax'],
    ['NET TAX PAYABLE / (REFUNDABLE) TO IRD', report.netTaxPayableOrRefundableCurrent, '', report.netTaxPayableOrRefundableCurrent >= 0 ? 'Payable to Inland Revenue' : 'Refundable / Carry Forward']
  ];
  const wsTax = XLSX.utils.aoa_to_sheet(taxRows);
  XLSX.utils.book_append_sheet(wb, wsTax, 'Tax Computation (आयकर)');

  // 8. Financial Schedules Sheet (Schedules 1 to 12)
  const schedRows = [
    [data.client.entityName.toUpperCase()],
    ['FINANCIAL STATEMENT SCHEDULES (वित्तीय विवरणका सम्बन्धित अनुसूचीहरू)'],
    [`As at ${periodEnd}`],
    [''],
    ['SCHEDULE 1: PROPRIETOR CAPITAL (स्वामित्व पूँजी)'],
    ['Particulars', `F.Y. ${data.client.currentFiscalYear}`, `F.Y. ${data.client.previousFiscalYear}`],
    ['Opening Capital', data.capital.openingCapital, data.capital.previousYearCapital],
    ['Additional Investment', data.capital.additionalInvestment, data.capital.previousYearAdditional],
    ['Total Proprietor Capital', report.totalProprietorFundCurrent, report.totalProprietorFundPrevious],
    [''],
    ['SCHEDULE 2: RESERVES & SURPLUS (जगेडा तथा कोष)'],
    ['Opening Surplus', data.reserves.openingSurplus, data.reserves.previousYearOpeningSurplus],
    ['Add: Current Year Net Profit After Tax', report.netProfitAfterTaxCurrent, report.netProfitAfterTaxPrevious],
    ['Less: Proprietor Drawings', -(data.capital.withdrawalsDrawings || 0), -(data.previousYear?.drawings || 0)],
    ['Total Reserves & Surplus', report.closingReservesAndSurplusCurrent, report.reservesBuiltUpPrevious],
    [''],
    ['SCHEDULE 3: LONG TERM LIABILITIES (दीर्घकालीन ऋण दायित्व)'],
    ['Long-Term Bank Loan', data.nonCurrentLiabilities.longTermBankLoans, data.nonCurrentLiabilities.previousYearLongTermBankLoans],
    ['Other Long-Term Borrowings', data.nonCurrentLiabilities.otherLongTermBorrowings, data.nonCurrentLiabilities.previousYearOtherLongTermBorrowings],
    ...([
      ['Employee Benefit Liabilities', data.d3?.employeeBenefitLiabilities || 0, data.d3?.previousYearEmployeeBenefitLiabilities || 0],
      ['Provisions (Non Current)', data.d3?.nonCurrentProvisions || 0, data.d3?.previousYearNonCurrentProvisions || 0],
    ] as [string, number, number][]).filter((r) => r[1] || r[2]),
    ['Total Long-Term Liabilities', report.totalNonCurrentLiabilitiesCurrent, report.totalNonCurrentLiabilitiesPrevious],
    [''],
    ['SCHEDULE 5: CASH & BANK BALANCES (नगद तथा बैंक मौज्दात)'],
    ['Cash and Bank Balances', data.currentAssets.cashAndBank, data.currentAssets.previousYearCashAndBank],
    [''],
    ['SCHEDULE 6: INVENTORIES (अन्तिम मौज्दात)'],
    ['Stock in Trade / Inventories', data.trading.closingStock, data.trading.previousYearClosingStock],
    [''],
    ['SCHEDULE 7: SUNDRY DEBTORS & RECEIVABLES (असामी तथा पाउनुपर्ने)'],
    ['Sundry Debtors (ग्राहकहरु)', data.currentAssets.sundryDebtors, data.currentAssets.previousYearSundryDebtors],
    [''],
    ['SCHEDULE 8: ADVANCES & DEPOSITS (पेश्की तथा धरौटी)'],
    ['VAT Receivable', report.vatReceivableCurrent, data.currentAssets.previousYearVatReceivable],
    ['Advance Income Tax', data.currentAssets.advanceIncomeTax, data.currentAssets.previousYearAdvanceIncomeTax],
    ['Loans, Advances & Security Deposits', data.currentAssets.loansAndAdvances, data.currentAssets.previousYearLoansAndAdvances],
    [''],
    ['SCHEDULE 9: SUNDRY CREDITORS & CURRENT LIABILITIES (साहुहरु तथा चालु दायित्वहरू)'],
    ['Sundry Creditors (आपूर्तिकर्ता साहुहरु)', data.currentLiabilities.sundryCreditors, data.currentLiabilities.previousYearSundryCreditors],
    ['Bank Overdraft', data.currentLiabilities.bankOverdraft, data.currentLiabilities.previousYearBankOverdraft],
    ['Short-Term Loan', data.currentLiabilities.shortTermLoan || 0, data.currentLiabilities.previousYearShortTermLoan || 0],
    ['Demand Loan', data.currentLiabilities.demandLoan || 0, data.currentLiabilities.previousYearDemandLoan || 0],
    ['Audit Fee Payable', data.currentLiabilities.auditFeePayable, data.currentLiabilities.previousYearAuditFeePayable],
    ['TDS on Audit Fee Payable (1.5%)', data.currentLiabilities.tdsOnAuditFeePayable, data.currentLiabilities.previousYearTdsOnAuditFeePayable],
    ['TDS on House Rent Payable (10%)', data.currentLiabilities.tdsOnHouseRentPayable, data.currentLiabilities.previousYearTdsOnHouseRentPayable],
    ['TDS on Transportation Payable', data.currentLiabilities.tdsOnTransportationPayable, data.currentLiabilities.previousYearTdsOnTransportationPayable],
    ['Salary TDS Payable', data.currentLiabilities.salaryTdsPayable, data.currentLiabilities.previousYearSalaryTdsPayable],
    ['Interest Payable', data.currentLiabilities.interestPayable, data.currentLiabilities.previousYearInterestPayable],
    ['Other Payables / Proprietor Account', data.currentLiabilities.otherPayables, data.currentLiabilities.previousYearOtherPayables],
    ['VAT Payable', report.vatPayableCurrent, report.vatPayablePrevious],
    ...([
      ['Employee Benefits Payable', data.d3?.employeeBenefitsPayable || 0, data.d3?.previousYearEmployeeBenefitsPayable || 0],
      ['Provisions (Current)', data.d3?.currentProvisions || 0, data.d3?.previousYearCurrentProvisions || 0],
    ] as [string, number, number][]).filter((r) => r[1] || r[2]),
    ['Provision for Income Tax', report.calculatedTaxLiabilityCurrent, report.calculatedTaxLiabilityPrevious],
    ['Total Current Liabilities', report.totalCurrentLiabilitiesCurrent, report.totalCurrentLiabilitiesPrevious],
    [''],
    ['SCHEDULE 11: ADMINISTRATIVE EXPENSES (प्रशासनिक खर्चहरु)'],
    ['Particulars (विवरण)', `F.Y. ${data.client.currentFiscalYear}`, `F.Y. ${data.client.previousFiscalYear}`]
  ];

  data.adminExpenses.forEach(ae => {
    schedRows.push([`${ae.particular} (${ae.nepaliLabel})`, ae.currentYear as any, ae.previousYear as any]);
  });
  schedRows.push(['TOTAL ADMINISTRATIVE EXPENSES', report.totalAdminExpensesCurrent as any, report.totalAdminExpensesPrevious as any]);

  const wsSched = XLSX.utils.aoa_to_sheet(schedRows);
  XLSX.utils.book_append_sheet(wb, wsSched, 'Schedules (अनुसूचीहरु)');

  // 9. VAT Reconciliation Sheet (IRD 10-Column Format)
  const totalTaxSales = report.totalTaxableSalesVatRec;
  const totalDiscSales = report.totalDiscountedSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedSales || m.vatFreeSales || 0), 0);
  const totalSalesAll = totalTaxSales + totalDiscSales;

  const totalTaxPur = report.totalTaxablePurchaseVatRec;
  const totalDiscPur = report.totalDiscountedPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.discountedPurchase || m.vatFreePurchase || 0), 0);
  const totalPurAll = totalTaxPur + totalDiscPur;

  const vatRows = [
    [data.client.entityName.toUpperCase()],
    [`${data.client.address.toUpperCase()}`],
    ['VAT RECONCILIATION STATEMENT (मासिक मूल्य अभिवृद्धि कर मिलान तालिका)'],
    [`Fiscal Year ${data.client.currentFiscalYear}`],
    [''],
    [
      'Month',
      'Sales: Taxable Value',
      'Sales: VAT',
      'Sales: Discounted Sales',
      'Sales: Thap Ghat Sales VAT',
      'Purchase: Taxable Value',
      'Purchase: VAT',
      'Purchase: Discounted Purchase',
      'Purchase: Thap Ghat Purchase VAT',
      'Payable',
      'Paid'
    ]
  ];
  const vatOpening = getConfirmedVatOpening(data);
  const vatRunningPayable = calculateVatRunningPayable(data.vatReconciliation, vatOpening);
  if (vatOpening) {
    vatRows.push([
      `Opening: Ashadh closing of FY ${data.client.previousFiscalYear || 'previous year'} (असार मसान्त)`,
      '', '', '', '', '', '', '', '',
      vatOpening as any,
      ''
    ]);
  }
  data.vatReconciliation.forEach((m, vatIndex) => {
    const discSales = m.discountedSales !== undefined ? m.discountedSales : (m.vatFreeSales || 0);
    const discPur = m.discountedPurchase !== undefined ? m.discountedPurchase : (m.vatFreePurchase || 0);
    const payVal = vatRunningPayable[vatIndex];

    vatRows.push([
      `${m.monthName} (${m.nepaliMonth || ''})`,
      m.taxableSales as any,
      getSalesVat(m) as any,
      discSales as any,
      (m.thapGhatSalesVat || 0) as any,
      m.taxablePurchase as any,
      getPurchaseVat(m) as any,
      discPur as any,
      (m.thapGhatPurchaseVat || 0) as any,
      payVal as any,
      (m.vatPaidToBank || 0) as any
    ]);
  });
  vatRows.push([
    'Total (कुल)',
    totalTaxSales as any,
    report.totalSalesVatRec as any,
    totalDiscSales as any,
    (report.totalThapGhatSalesVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.thapGhatSalesVat || 0), 0)) as any,
    totalTaxPur as any,
    report.totalPurchaseVatRec as any,
    totalDiscPur as any,
    (report.totalThapGhatPurchaseVatRec ?? data.vatReconciliation.reduce((s, m) => s + (m.thapGhatPurchaseVat || 0), 0)) as any,
    (vatRunningPayable.length ? vatRunningPayable[vatRunningPayable.length - 1] : vatOpening) as any, // closing balance
    data.vatReconciliation.reduce((s, m) => s + (m.vatPaidToBank || 0), 0) as any
  ]);

  vatRows.push(['']);
  vatRows.push(['SALES DURING THE YEAR', '', 'PURCHASES DURING THE YEAR']);
  vatRows.push(['Taxable Sales', totalTaxSales as any, 'Taxable Purchase', totalTaxPur as any]);
  vatRows.push(['VAT Free Sales', totalDiscSales as any, 'VAT Free Purchase', totalDiscPur as any]);
  vatRows.push(['Total Sales', totalSalesAll as any, 'Total Purchase', totalPurAll as any]);

  const wsVAT = XLSX.utils.aoa_to_sheet(vatRows);
  XLSX.utils.book_append_sheet(wb, wsVAT, 'VAT Reconciliation (भ्याट मिलान)');

  // 10. Daily Transaction Daybook Sheet (Aligned with Nepal Government Framework)
  const daybookData = data.daybook || getDefaultDaybookData(data.client.currentFiscalYear);
  const { processedMonths, monthSummaries } = calculateAllDaybookMonths(daybookData);

  const daybookRows: any[][] = [
    [daybookData.title || 'DAILY TRANSACTION DAYBOOK'],
    [daybookData.subtitle || 'Aligned with Nepal Government Framework (Non-Trading Operations)'],
    [`Fiscal Year: ${data.client.currentFiscalYear}`],
    [''],
  ];

  processedMonths.forEach((month: DaybookMonthData, mIdx: number) => {
    const summary = monthSummaries[mIdx];
    daybookRows.push([`MONTH: ${month.nepaliMonth.toUpperCase()} (${month.monthName.toUpperCase()}) — ${month.totalDays} DAYS`]);
    daybookRows.push([
      'Date / Time',
      'Voucher No.',
      'Particulars',
      'Principal Amount (Rs.)',
      'VAT / TDS Rate & Action',
      'Tax Adjustment (Rs.)',
      'L.F. (LF)',
      'Receipts (Rs.)',
      'Payments (Rs.)',
      'Account Mode',
      'Bank Balance (Rs.)',
      'Cash Balance (Rs.)',
      'Remarks'
    ]);

    // Opening row plus real transactions only; blank day rows are left out.
    month.entries.filter((row, i) => i === 0 || isDaybookEntryFilled(row)).forEach((row: DaybookEntry) => {
      daybookRows.push([
        row.dateTime || row.date,
        row.voucherNo,
        row.particulars,
        (row.principalAmount ? row.principalAmount : '-') as any,
        row.vatTdsType && row.vatTdsType !== 'none' ? `${row.vatTdsAction === 'add' ? '+' : '-'} ${row.vatTdsRate}% ${row.vatTdsType.toUpperCase()}` : '-',
        (row.taxAmount ? row.taxAmount : '-') as any,
        row.lf,
        (row.receipts ? row.receipts : '-') as any,
        (row.payments ? row.payments : '-') as any,
        row.paymentMode,
        (row.bankBalance || 0) as any,
        (row.cashBalance || 0) as any,
        row.remarks
      ]);
    });

    daybookRows.push([
      `${month.nepaliMonth} End`,
      '-',
      'TOTAL (कुल महिनाको जोड)',
      '-',
      '-',
      '-',
      '-',
      summary.totalReceipts as any,
      summary.totalPayments as any,
      '-',
      summary.closingBank as any,
      summary.closingCash as any,
      'End of month balance'
    ]);
    daybookRows.push(['']); // Blank separator
  });

  const wsDaybook = XLSX.utils.aoa_to_sheet(daybookRows);
  XLSX.utils.book_append_sheet(wb, wsDaybook, 'Daily Daybook (दैनिक खाता)');

  if (data.auditTemplateType === 'NFRS') addD3Sheets(wb, data, report, periodEnd);

  // Generate file name
  const cleanName = (data.client.entityName || 'Audit_Report').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${cleanName}_Full_Audit_Report_${data.client.currentFiscalYear.replace('/', '-')}.xlsx`;

  XLSX.writeFile(wb, filename);
}

/** Cash flow statement lines, in the order the report prints them. */
function cashFlowRows(report: CalculatedReport): (string | number)[][] {
  const { current: c, previous: p } = report.cashFlow;
  const row = (label: string, pick: (y: CashFlowYear) => number) => [label, pick(c), pick(p)];
  return [
    ['Cash Flow From Operating Activities (सञ्चालन क्रियाकलापबाट नगद प्रवाह)'],
    row('1. Net Profit before Tax and Special Fee', (y) => y.profitBeforeTax),
    ['Add:'],
    row('Depreciation (ह्रासकट्टी)', (y) => y.depreciation),
    row('Cashflow Before Change in Working Capital', (y) => y.beforeWorkingCapital),
    ['2. Change in Working Capital'],
    row('Increase/Decrease in Current Assets', (y) => y.currentAssetsChange),
    row('Increase/Decrease in Current Liabilities', (y) => y.currentLiabilitiesChange),
    row('Increase/Decrease in other current assets', (y) => y.otherCurrentAssetsChange),
    row('Total', (y) => y.workingCapitalTotal),
    row('Tax Paid', (y) => y.taxPaid),
    row('Net Cash Flow From Operating Activities (A)', (y) => y.operating),
    [''],
    ['Cash Flow from Investment Activities (लगानी क्रियाकलापबाट नगद प्रवाह)'],
    row('Purchase of Fixed Assets / Investments', (y) => y.purchaseOfFixedAssets),
    row('Sales of Fixed Assets', (y) => y.saleOfFixedAssets),
    row('Increase/Decrease in Loans', (y) => y.loansChange),
    row('Increase/Decrease in Deposits', (y) => y.depositsChange),
    row('Investment', (y) => y.investment),
    row('Net Cash Flow from Investment Activities (B)', (y) => y.investing),
    [''],
    ['Cash Flow from Financial Activities (वित्तीय क्रियाकलापबाट नगद प्रवाह)'],
    row("Proprietor's Capital increase/(decrease)", (y) => y.capitalChange),
    row('Loan increase/(decrease)', (y) => y.loanChange),
    row("Proprietor's Withdrawal", (y) => y.withdrawals),
    row('Net Cash Flow from Financial Activities (C)', (y) => y.financing),
    [''],
    row('Total Cash Flow (A + B + C)', (y) => y.totalCashFlow),
    ['Add:'],
    row('Cash and Bank Balance', (y) => y.openingCash),
    row('Closing Cash/Bank Balance', (y) => y.closingCash),
  ];
}

/**
 * NFRS format: the NFRS for MEs statements and notes take the place of the D2 statements. The fixed asset,
 * tax, VAT and daybook sheets stay.
 */
function addD3Sheets(wb: XLSX.WorkBook, data: AuditData, report: CalculatedReport, periodEnd: string) {
  const f = getD3Figures(data, report);
  const cy = `F.Y. ${data.client.currentFiscalYear} (रु.)`;
  const py = `F.Y. ${data.client.previousFiscalYear} (रु.)`;
  const header = (title: string, asAt = false) => [
    [data.client.entityName.toUpperCase()],
    [data.client.address],
    [`PAN: ${data.client.panNo || 'N/A'}`],
    [title],
    [`${asAt ? 'As at' : 'For the year ended on'} ${periodEnd}`],
    [''],
  ];
  const isLabel = (r: D3Row) => r.style === 'heading' || r.style === 'subheading';
  const body = (rows: D3Row[], withNote = true) => [
    withNote ? ['Particulars', 'Note', cy, py] : ['Particulars', cy, py],
    ...rows.map((r) =>
      isLabel(r)
        ? [r.label]
        : withNote
          ? [r.label, r.note ?? '', r.current ?? 0, r.previous ?? 0]
          : [r.label, r.current ?? 0, r.previous ?? 0]
    ),
  ];
  const sheet = (rows: (string | number)[][], widths: number[]) => {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = widths.map((wch) => ({ wch }));
    return ws;
  };

  const equityTable = (caption: string, rows: ReturnType<typeof d3EquityRows>) => [
    [caption],
    ['Particulars', 'Share Capital', 'Share Premium', 'Revaluation Reserves', 'Retained Earnings', 'Other Reserves', 'Total'],
    ...rows.map((r) => [r.label, r.shareCapital, r.sharePremium, r.revaluationReserves, r.retainedEarnings, r.otherReserves, r.total]),
    [''],
  ];
  const noteRows: (string | number)[][] = [];
  // Note 3.1 / 3.2 (the asset schedules) are on the fixed asset sheet.
  d3Notes(data, report, f).forEach((note) => {
    noteRows.push([`Note ${note.id}: ${note.title}`], ...body(note.rows, false), ['']);
  });

  const d3Sheets: [string, XLSX.WorkSheet][] = [
    ['NFRS Financial Position', sheet([...header('STATEMENT OF FINANCIAL POSITION', true), ...body(d3FinancialPositionRows(f))], [48, 10, 20, 20])],
    ['NFRS Income Statement', sheet([...header('INCOME STATEMENT'), ...body(d3IncomeRows(f, report))], [48, 10, 20, 20])],
    ['NFRS Cash Flow', sheet([...header('STATEMENT OF CASH FLOW'), ...body(d3CashFlowRows(d3CashFlow(data, report, f)), false)], [56, 20, 20])],
    [
      'NFRS Changes in Equity',
      sheet(
        [
          ...header('STATEMENT OF CHANGES IN EQUITY'),
          ...equityTable(`F.Y. ${data.client.currentFiscalYear}`, d3EquityRows(data, report, f, 'current')),
          ...equityTable(`F.Y. ${data.client.previousFiscalYear}`, d3EquityRows(data, report, f, 'previous')),
        ],
        [44, 16, 14, 16, 18, 14, 18]
      ),
    ],
    ['NFRS Notes', sheet([...header('NOTES TO THE FINANCIAL STATEMENTS'), ...noteRows], [48, 20, 20])],
  ];

  // Drop the D2 statements and put the NFRS ones first.
  const replaced = ['Balance Sheet', 'Trading Account', 'Profit & Loss', 'Cash Flow', 'Equity', 'Schedules'];
  wb.SheetNames.filter((name) => replaced.some((r) => name.startsWith(r))).forEach((name) => {
    delete wb.Sheets[name];
  });
  const kept = wb.SheetNames.filter((name) => !replaced.some((r) => name.startsWith(r)));
  d3Sheets.forEach(([name, ws]) => {
    wb.Sheets[name] = ws;
  });
  wb.SheetNames = [...d3Sheets.map(([name]) => name), ...kept];
}
