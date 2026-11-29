/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCENARIO_LABELS } from './saga.model';

/*
 * RD-08 REQ-ACC-005: the model names the payflow commit it was read at, and each scenario says how much of it is built.
 *
 * Pin: payflow 4c381fe = tag v1.0.0 (PF-01 to PF-12 done; SagaStateMachine, WalletCommandHandler and SPEC section 4
 * are unchanged since 5f371dd; the model still does not list "owner mismatch" among the FundsRejected reasons).
 *
 * Why these labels (PayFlow SPEC section 8 ticks and the test classes at 4c381fe):
 *   - completes: ReplyHappyPathTest, wallet CaptureFundsTest, RiskRulesTest cover each step per service, and the
 *     system tests (EndToEndSystemTest, the demo) run it on the running stack.
 *   - duplicate-delivery: IdempotentConsumerTest, ConsumerOffsetAndPoisonTest, wallet redelivered-reserve tests.
 *   - insufficient-funds: wallet ReserveFundsTest (sticky rejection) and ReplyHappyPathTest.rejectedEndsTheSaga.
 *   - risk-rejection: RiskRulesTest, CompensationFlowTest (RiskRejected -> release -> REVERSED), wallet ReleaseFundsTest.
 *   - wallet-crash: chaos C1 (ChaosSystemTest, wallet-service killed and restarted), one run each on a laptop and
 *     a GitHub runner.
 *   - broker-outage: chaos C2 (ChaosSystemTest, Kafka broker restarted), one run each on a laptop and a runner.
 *   All are "checked by tests, not formally proven"; C6 was cut.
 */
describe('REQ-ACC-005 PayFlow model pin and scenario labels', () => {
  it('REQ-ACC-005 the model header names payflow 4c381fe and no longer 5f371dd or 8566bf4', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/shared/sim/saga.model.ts'), 'utf8');

    expect(src).toContain('4c381fe');
    expect(src).not.toContain('5f371dd');
    expect(src).not.toContain('8566bf4');
  });

  it('REQ-ACC-005 each scenario carries the label derived from what checks it at 4c381fe', () => {
    expect(SCENARIO_LABELS).toEqual({
      completes: 'checked by tests',
      'duplicate-delivery': 'checked by tests',
      'insufficient-funds': 'checked by tests',
      'risk-rejection': 'checked by tests',
      'wallet-crash': 'checked by tests, including chaos run C1',
      'broker-outage': 'checked by tests, including chaos run C2',
    });
  });

  it('REQ-ACC-005 no scenario is labelled "specified, not built yet" or "partly merged" at v1.0.0', () => {
    expect(Object.values(SCENARIO_LABELS)).not.toContain('specified, not built yet');
    expect(Object.values(SCENARIO_LABELS)).not.toContain('partly merged');
    for (const l of Object.values(SCENARIO_LABELS)) expect(l).not.toMatch(/proof|proven/i);
  });
});
