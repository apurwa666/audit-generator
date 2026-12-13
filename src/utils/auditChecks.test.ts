import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { failedChecks, runAuditChecks } from './auditChecks';
import { makeBalancedAudit, withVatMonths } from '../test/auditFixture';
import { AuditData } from '../types/audit';

const check = (data: AuditData, id: string) => runAuditChecks(data, calculateAuditReport(data)).find((c) => c.id === id);
const failingIds = (data: AuditData) => failedChecks(runAuditChecks(data, calculateAuditReport(data))).map((c) => c.id);

describe('runAuditChecks', () => {
  it('passes a consistent audit', () => {
    expect(failingIds(makeBalancedAudit())).toEqual([]);
  });

  it('flags a balance sheet that does not balance, with the difference', () => {
    const data = makeBalancedAudit();
    data.currentAssets.cashAndBank = 400_000;
    const c = check(data, 'bs-current');
    expect(c?.ok).toBe(false);
    expect(c?.severity).toBe('error');
    expect(c?.detail).toContain('30,000.00');
  });

  it('compares VAT Rec sales and purchases with the trading account', () => {
    // VAT Rec: 12 × 80,000 = 960,000 sales and 12 × 50,000 = 600,000 purchases; trading says 1,000,000 / 600,000.
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000);
    expect(check(data, 'vat-sales-vs-trading')?.ok).toBe(false);
    expect(check(data, 'vat-sales-vs-trading')?.detail).toContain('40,000.00');
    expect(check(data, 'vat-purchases-vs-trading')?.ok).toBe(true);
  });

  it('skips the VAT Rec vs trading check when trading takes its totals from the VAT Rec', () => {
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000);
    data.trading.useVatRegisterTotals = true;
    expect(check(data, 'vat-sales-vs-trading')).toBeUndefined();
  });

  it('flags VAT left payable after payments that is not on the balance sheet', () => {
    // Each month: sales VAT 10,400 − purchase VAT 6,500 = 3,900 payable; only 3,000 paid.
    const unpaid = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_000);
    expect(check(unpaid, 'vat-vs-balance-sheet')?.ok).toBe(false);
    expect(check(unpaid, 'vat-vs-balance-sheet')?.detail).toContain('10,800.00');

    const paid = withVatMonths(makeBalancedAudit(), 80_000, 50_000, 3_900);
    expect(check(paid, 'vat-vs-balance-sheet')?.ok).toBe(true);
  });

  it('compares a VAT credit with the VAT receivable on the balance sheet', () => {
    // Each month: purchase VAT 6,500 − sales VAT 2,600 = 3,900 credit → 46,800 receivable.
    const data = withVatMonths(makeBalancedAudit(), 20_000, 50_000);
    expect(check(data, 'vat-vs-balance-sheet')?.ok).toBe(false);
    data.currentAssets.vatReceivable = 46_800;
    expect(check(data, 'vat-vs-balance-sheet')?.ok).toBe(true);
  });

  it('asks for the previous Ashadh VAT balance to be confirmed or denied', () => {
    const data = makeBalancedAudit();
    data.vatOpeningBalance = { amount: 5_000, status: 'pending' };
    expect(check(data, 'vat-opening-confirmed')?.ok).toBe(false);
    data.vatOpeningBalance.status = 'denied';
    expect(check(data, 'vat-opening-confirmed')?.ok).toBe(true);
  });

  it('checks openings against last year’s closing figures', () => {
    const data = makeBalancedAudit();
    data.trading.previousYearClosingStock = 90_000; // opening stock is 100,000
    data.capital.previousYearCapital = 450_000; // opening capital is 500,000
    data.fixedAssets[0].previousYearNetValue = 180_000; // opening WDV is 200,000
    expect(failingIds(data)).toEqual(expect.arrayContaining(['opening-stock', 'opening-capital', 'fixed-asset-opening']));
    expect(check(data, 'fixed-asset-opening')?.detail).toContain('Furniture & Fixtures');
  });

  it('flags negative cost of goods sold', () => {
    const data = makeBalancedAudit();
    data.trading.closingStock = 900_000;
    expect(check(data, 'negative-cogs')?.ok).toBe(false);
  });

  it('lists errors before warnings', () => {
    const data = withVatMonths(makeBalancedAudit(), 80_000, 50_000);
    data.currentAssets.cashAndBank = 0;
    const failed = failedChecks(runAuditChecks(data, calculateAuditReport(data)));
    expect(failed[0].severity).toBe('error');
    expect(failed.at(-1)?.severity).toBe('warning');
  });
});

describe('opening capital check', () => {
  const withPreviousCapital = () => {
    const d = makeBalancedAudit();
    d.capital.previousYearCapital = 400_000; // last year closed at 400,000; opening is 500,000
    return d;
  };

  it('warns when opening capital differs and there is no additional investment', () => {
    expect(check(withPreviousCapital(), 'opening-capital')?.ok).toBe(false);
  });

  it('does not warn when there is additional investment', () => {
    const d = withPreviousCapital();
    d.capital.additionalInvestment = 100_000;
    const c = check(d, 'opening-capital');
    expect(c?.ok).toBe(true);
    expect(c?.detail).toContain('additional investment');
  });
});
