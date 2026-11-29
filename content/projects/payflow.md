---
id: payflow
published: true
featured: true
order: 10
updated: 2026-11-29
title: PayFlow
tagline: A payment saga across three services. Reserve funds, check risk, capture.
status: "Released v1.0.0: open source (MIT), runs locally, not hosted, no real money moves"
phase: released
stack: [Java, Spring Boot, Apache Kafka, PostgreSQL, Hazelcast, Testcontainers]
repo: https://github.com/TheSiddheshFulawade/payflow
proven:
  - "Messaging library: a business row and its outbox row commit together or not at all; a relay that crashes after sending and before marking the row sent causes a redelivery that is applied once; a consumer records the message id with the effect, so a duplicate has no second effect and a failed effect leaves no inbox row."
  - "wallet-service: 50 concurrent reserves of 30 against a balance of 1,000 (minor units) give exactly 33 holds and 17 refusals for insufficient funds; opposite-direction captures neither deadlock nor lose money; a re-sent reserve, capture or release has no second effect; random duplicated and shuffled commands keep the sum of available plus held over all wallets constant."
  - "risk-service: with the velocity rule stubbed out, 50 concurrent checks of 1,000,000 minor units for one payer approve exactly 20 and stop at the daily limit of 20,000,000; with the real counter, 20 concurrent checks approve exactly 5. In a two-member Hazelcast cluster the payer's sixth payment within 60 s is refused on both members, and a payment checked again counts once. A check the cluster never answers fails after its time bound and never approves."
  - "payment-service: creation commits RECEIVED and RESERVING together; the three success replies then move it through RISK_CHECKING and CAPTURING to COMPLETED, and a refused reserve ends REJECTED; the same Idempotency-Key and body returns the original payment and creates nothing, the same key with another body is refused with 422; a late, duplicate or other-attempt reply does not change the payment, its events or its outbox (one exception while the payment is RELEASING, below); property tests check that a terminal state is reached at most once and never left."
  - "Compensation and timeouts: a risk rejection or a failed capture moves the payment to RELEASING, sends ReleaseFunds and ends REVERSED when the wallet confirms the release; a re-sent or redelivered rejection adds no second release; a reply from an older attempt changes nothing, except while the payment is RELEASING: the wallet's FundsReleased or FundsCaptured counts for any attempt, because it states the final state of the hold row; a reply after the payment ended changes nothing. A step with no reply by its deadline is re-sent up to 3 times under a new message id, then compensated with ReleaseFunds: any hold is released, and a hold the wallet already captured ends the payment COMPLETED; a release is re-sent until the wallet answers, so a payment cannot end REVERSED while money is held. A payment whose command is still unsent in the outbox is postponed, not re-sent or released."
  - "Recovery sweeper: two sweepers running at once never take the same payment; a payment that fails to sweep does not stop the others; a reply that was parked on the dead-letter topic is recovered by the re-send. A jqwik state-machine property runs 1,500 random scenarios with crashes, late and duplicate replies and sweeps, and checks the saga's safety rules after every step and that every payment reaches a terminal state once the faults stop."
  - "Security (PF-07): payment-service, wallet-service and risk-service are OAuth 2.0 resource servers. Every endpoint except the health check refuses a request with no token, an unsigned or forged token, an expired token, or a token with the wrong issuer or audience, with a 401 problem details response; the exact realm role names decide access, and a valid token without the role gets 403 (risk-service has no endpoint besides the health check, so every token is refused there). The client id of a payment is the token subject and cannot be claimed in a header. A client reads only the payments it created: another client's payment answers 404, the same as an unknown id. wallet-service checks that the requester named in the Kafka reserve command owns the payer wallet (it trusts that field; see the known limits below); any other requester gets `FundsRejected` with reason `OWNER_MISMATCH`, which ends the payment `REJECTED` and reveals nothing about the balance, and a re-sent or redelivered reserve is answered the same way. One integration test class validates tokens from a real Keycloak container."
  - "CI workflow at 4c381fe: verify on Ubuntu and Windows with JDK 21 and 25, the Testcontainers integration tests, and the system and chaos tests on Ubuntu with JDK 25."
simulation: saga
---

> Original work, open source (MIT), built in public. It uses no employer design, naming, code or data. State described here: release v1.0.0, tag commit `4c381fe`.

## The problem

A payment that touches several services can fail halfway: a service crashes, the broker restarts, a message
arrives twice or is never answered. PayFlow is a design for keeping money safe in those cases: no money lost,
nothing charged twice, and every payment ending in one terminal state. Release v1.0.0 runs the three
services together and checks that after every system and chaos run. This page gives the design, the results with
their conditions, and what was not checked.

## The saga

Three Spring Boot services talk to each other only through Kafka and each owns its PostgreSQL database. payment-service is the
orchestrator and holds the state of every payment. wallet-service keeps available and held balances.
risk-service applies payment, daily and velocity limits. Money is held first, then checked, then captured, modelled on
card authorisation and capture. In cards a capture submits the payment for clearing and money moves at settlement;
here capture moves the balance at once.

1. `ReserveFunds` to wallet. `FundsReserved` moves the saga on; `FundsRejected` (insufficient funds, an unknown, frozen or closed payer wallet, or a requester who does not own the payer wallet) ends the payment `REJECTED`.
2. `CheckRisk` to risk. `RiskApproved` moves the saga on; `RiskRejected` leads to `ReleaseFunds`, then `REVERSED`.
3. `CaptureFunds` to wallet. `FundsCaptured` completes the payment; `CaptureFailed` leads to `ReleaseFunds`, then `REVERSED`.

A payment ends in one of three states: `COMPLETED`, `REVERSED` or `REJECTED`. Per wallet, reserve moves an
amount from available to held, release moves it back, and capture takes it from the payer's held and adds it to
the payee's available in one local transaction. The sum of available plus held over all wallets does not change, apart from operator seeding.

## What `REVERSED` means here

`REVERSED` means any hold was released and nothing was captured (an authorisation reversal). It is reachable in the released code: compensation and the sweeper are tested.
The name is not "refunded" because no captured money returns. No money leaves the payer before capture, so ending a
payment after a risk rejection or a failed capture means releasing the hold, and the payer's available balance is
restored. The same state is reached when a release arrives and no hold was ever recorded, in which case the
release leaves a tombstone so that a late reserve cannot hold money for a payment that already ended. A refund of
captured money would be a new transaction, which this saga does not make. One more exit exists: if the wallet had
already captured the hold when the release arrives, it answers with the capture and the payment ends `COMPLETED`,
never `REVERSED`.

## Guarantees by design

- **No message without its state change, no second effect.** Outgoing messages are written to an outbox in the
  transaction of the state change. Consumers record the message id in an inbox with the effect. Delivery is at
  least once, so the effect is what happens once.
- **A re-sent command and a redelivered message are different cases.** A redelivery has the same message id and
  the inbox stops it. The sweeper re-sends a command with a new message id, so the hold row in
  wallet-service and the decision row in risk-service stop that case.
- **Every step is repeatable and every step before capture can be compensated.** Capture is the point after which
  a payment is complete; this saga does not undo it.

## What is checked

After every chaos run and every end-to-end system test, six invariants are checked over the run's payments and wallets:

1. Money is conserved: available plus held equals what was seeded.
2. Nothing stays held.
3. Every payment ends in a terminal state.
4. A completed payment has exactly one capture: one debit of the payer's held balance and one credit of the payee's available balance, each of the payment amount.
5. A reversed or rejected payment moved no money.
6. One payment is created per client and `Idempotency-Key`.

The terminal states are `COMPLETED`, `REVERSED` (any hold released before capture, so the amount is back in the
payer's available balance; nothing captured) and `REJECTED` (the wallet refused the hold, nothing held). These are checked by tests, not formally proven: passing tests show
that no violation was found in those runs.

## Results

These are two committed sets of results from the [v1.0.0 release](https://github.com/TheSiddheshFulawade/payflow/releases/tag/v1.0.0),
not the browser model above. Every figure is one run, on the machine named with it.

**Chaos scenarios C1 to C5.** Each sends a batch of 40 payments from 10 payers (C3 adds 7 from an eleventh payer after
the kill) with a known mix of outcomes and injects its fault once 20 requests are accepted. Every payment must end
within 3 minutes after the last request is answered, and all six invariants must hold. They held in every run below.
Each time is the whole scenario in whole seconds, rounded down: from the start of the test (just before its wallets
are seeded) until every payment is in a terminal state and the six invariants have passed, read every 2 s. It includes sending the
batch and the injected outage or pause. It is not a recovery time or a latency.

| Scenario | Fault                                                           | Laptop | GitHub runner |
| -------- | --------------------------------------------------------------- | -----: | ------------: |
| C1       | wallet-service killed, restarted after 5 s                      |   49 s |          49 s |
| C2       | Kafka broker restarted                                          |   11 s |          10 s |
| C3       | one risk-service instance killed, the other carries on          |   50 s |          50 s |
| C4       | payment-service paused for 45 s, past every step deadline       |   51 s |          50 s |
| C5       | every request sent 3 times at once with the same `Idempotency-Key`, plus C1's kill |  116 s |          49 s |

One run of each scenario on each machine; not a benchmark. Laptop: AMD Ryzen 7 5800H, 15.4 GB RAM, Windows 11, Docker Desktop 28.1.1,
2026-11-28. Runner: the `system` job on GitHub's `ubuntu-24.04`, JDK 25, the CI run on commit 9698c6d, 2026-11-28
(the code under test is unchanged at 4c381fe, whose own CI run printed the same times). The laptop's C5 took
longer than the runner's and the cause was not investigated.

**Reconciliation (Spring Batch).** 10,000 payments took 2.4 s and 100,000 took 19.3 s of job time, and every pair
matched. The rows were seeded on a closed business date (two or more days old, UTC; the job reconciles only such
dates), not sent through the saga, as a consistent mix with no breaks. This measures speed, not break detection. One
run each on the laptop above, 2026-11-28: the job on the host with JDK 25.0.1, the services in containers, warm stack.

**Demo.** `demo.ps1` on the laptop (2026-11-28, before a later fix to how the risk image is built) sends four payments and
ended with 2 `COMPLETED`, 1 `REVERSED` and 1 `REJECTED`; `demo.sh` was only syntax-checked.

## Not checked, and known limits

- C6, two payment-service instances running at once, was cut. The optimistic version guard is checked by integration
  tests in which two handlers race for one payment, not by two running instances.
- Velocity limits (5 payments per payer in 60 s) are approximate under failure: during a Hazelcast split or after
  both members restart, a payer may pass more than 5 in a window. Money rules and the daily total are in PostgreSQL
  and stay exact.
- The chaos runs do not run reconciliation, and every result is one run on one laptop or one GitHub runner.
- In the demo stack Kafka (its host port on 127.0.0.1) and Hazelcast (on an internal Compose network that only
  the two risk members join) are unauthenticated and plaintext, inside the trust boundary; real use needs SASL or mTLS
  and topic ACLs. The wallet's owner check trusts the requester named in the Kafka command, so it holds only while
  nothing untrusted can write to Kafka.

## Status

Released as v1.0.0 (tag commit `4c381fe`), open source under the MIT licence. It runs locally with Docker Compose.
It is not hosted, nothing on this site calls it, and no real money moves: a capture is a transfer between two demo
wallet rows in one database. To run it, follow "How to run" in the notes of the
[v1.0.0 release](https://github.com/TheSiddheshFulawade/payflow/releases/tag/v1.0.0).
