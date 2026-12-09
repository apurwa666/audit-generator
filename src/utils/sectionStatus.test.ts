import { describe, expect, it } from 'vitest';
import { calculateAuditReport } from './auditCalculations';
import { runAuditChecks } from './auditChecks';
import { getSectionStatuses } from './sectionStatus';
import { makeBalancedAudit } from '../test/auditFixture';
import { BLANK_AUDIT_TEMPLATE } from '../data/sampleAudits';
import { AUDIT_TAB_ORDER } from '../components/layout/auditSteps';
import { AuditData } from '../types/audit';

const statuses = (data: AuditData) => {
  const report = calculateAuditReport(data);
  return getSectionStatuses(AUDIT_TAB_ORDER, data, report, runAuditChecks(data, report));
};

describe('getSectionStatuses', () => {
  it('gives every step a status', () => {
    const s = statuses(makeBalancedAudit());
    expect(Object.keys(s).sort()).toEqual([...AUDIT_TAB_ORDER].sort());
  });

  it('marks entered, consistent sections as done', () => {
    const s = statuses(makeBalancedAudit());
    expect(s.trading.state).toBe('done');
    expect(s.balanceSheet.state).toBe('done');
  });

  it('shows untouched sections as not started, optional ones as optional', () => {
    const s = statuses(structuredClone(BLANK_AUDIT_TEMPLATE));
    expect(s.trading.state).toBe('todo');
    expect(s.daybook.state).toBe('optional');
  });

  it('counts missing profile details as warnings on the profile step', () => {
    const data = makeBalancedAudit();
    data.client.panNo = '';
    const s = statuses(data);
    expect(s.profile.state).toBe('warning');
    expect(s.profile.count).toBeGreaterThan(0);
  });

  it('puts a failing check on its own step and on the report', () => {
    const data = makeBalancedAudit();
    data.currentAssets.cashAndBank = 400_000;
    const s = statuses(data);
    expect(s.balanceSheet).toMatchObject({ state: 'error', count: 1 });
    expect(s.report.state).toBe('error');
    expect(s.trading.state).toBe('done');
  });
});
