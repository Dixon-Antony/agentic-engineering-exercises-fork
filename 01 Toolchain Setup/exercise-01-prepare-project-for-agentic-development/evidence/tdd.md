This report shows TDD readiness with `/tdd`, and it isn't a red/green cycle. No test or application code was written or changed. Paths are relative to `agent-setup-app/` unless they start with `evidence/`.

## Interface

**How the seams were agreed**

1. The agent read `tests/routing.test.mjs`, `src/services/caseRouter.ts`, `src/App.tsx` and `package.json`, and ran `npm run test:behavior`. All 5 tests passed.
2. The agent proposed four seams, each with a note on what it catches and what it misses.
3. The learner, acting as the engineer, agreed to all four as proposed. The learner also said the next behavioural test should target S1.

**Agreed seams**

| Seam | Status | Catches | Misses |
|---|---|---|---|
| **S1** `getRoutingHint(item, policy) → RoutingHint` (`src/services/caseRouter.ts:10-37`) | **Primary.** Agreed. | Owner and action rules, `riskScore`, and policy boundaries. Also any future pure per-case rule shaped `(item, policy)`. The policy is a parameter, so a test controls every input. | Ordering, how `App` wires the filter and count, and rendering. |
| **S2** `sortCasesForTriage(items) → SupportCase[]` (`src/services/caseRouter.ts:39-45`) | **Secondary, for ordering only.** Agreed with its limits recorded. | Relative order by risk, and that the caller's array isn't mutated. | It takes no policy and always ranks with the private `defaultPolicyMirror` (`:41-42`, `:51-56`), so a test can't vary thresholds or detect drift from `queuePolicy`. Tie order isn't specified. |
| **S3** the `App` component (`src/App.tsx`) | **Rejected for now.** Recorded as a coverage gap. | It would catch the wiring between the status filter, the cases shown, the count and the cards. | There is no DOM harness in `package.json`, and adding dependencies is forbidden. At most, a test could render the initial view to a string. A test there would also be coupled to markup. |
| **S4** a future pure router function for Needs Attention, shaped like S1 | **Deferred** until D1 and D2 in `evidence/requirements.md` are resolved. | The qualifying rule, once it is defined. | Today, nothing: it has no name, no output and no acceptance criteria. |

Tests use the public router functions through Vite SSR (`tests/routing.test.mjs:7-10`), not component internals. That matches the testing rule in AGENTS.md.

## Existing assertion

`tests/routing.test.mjs:19-23` checks the stale boundary for a restricted case at S1:

```js
test("stale restricted cases require owner approval at the time boundary", () => {
  const item = makeCase({ tags: ["vip-contract"], lastActivityHours: 18 });
  assert.equal(getRoutingHint(item, queuePolicy).action, "Escalate with owner approval");
  assert.equal(getRoutingHint({ ...item, lastActivityHours: 17 }, queuePolicy).action, "Keep with named owner");
});
```

It pins `lastActivityHours >= staleAfterHours` (`src/services/caseRouter.ts:12`) on both sides of the boundary, at 18 h and 17 h. The expected values are literal action strings, not values recomputed from the code.

## Next test

This is a proposal only. Nothing has been written.

**Proposed test name:** "an ordinary stale case asks to refresh customer contact, using the policy it is given".

**Why this test:** the default branch's stale action, "Refresh customer contact" (`src/services/caseRouter.ts:34`), is not asserted by any existing test. This test also checks that `getRoutingHint` honours the `policy` argument and doesn't use a fixed value. That is the property implementation decision I1 in `evidence/requirements.md` relies on.

**Setup:**

- `makeCase({ lastActivityHours: 12 })`.
- `makeCase` starts from `sampleCases[1]`, CASE-1847: mid-market, medium severity, owner `support-platform`, $12,000 at risk. It sets `tags: []`.
- The case is checked under two policies: `queuePolicy` (18 h) and `{ ...queuePolicy, staleAfterHours: 12 }`.

**Expected outcome:**

| Policy | `owner` | `action` | `riskScore` |
|---|---|---|---|
| `{ ...queuePolicy, staleAfterHours: 12 }` | `support-platform` | `"Refresh customer contact"` | `4` |
| `queuePolicy` | `support-platform` | `"Continue standard triage"` | `2` |

`riskScore` is checked against a worked example from the documented weights (`:3-8`, `:14`), not against a recomputation. For the stale case: medium is worth 2, stale adds 2, and the case is not revenue-critical, so the score is 4.

**It passes on current code:** this is a characterisation test of existing behaviour, not a red step. The new behaviour, Needs Attention, has no acceptance criteria yet.

**What would make it fail:**

- `getRoutingHint` ignores `policy.staleAfterHours`, for example by reading a fixed or mirrored policy.
- The comparison changes from `>=` to `>`.
- The branch order changes so that an ordinary case reaches a different branch.
- The stale bonus or the severity weights change.
- The action text changes.

## Baseline

**Captured file:** [evidence/commands/baseline.txt](commands/baseline.txt).

**How it was captured:** `node tools/capture-command.mjs --output ../evidence/commands/baseline.txt -- npm run test:behavior`.

**Run details:**

- Commit: `c5e2b23e275a62ee35b4aefac015770810fd6a4e`.
- Started: 2026-11-29T18:37:13.941Z.
- Duration: 3051 ms.
- Exit code: 0. The tool reported "Captured npm run test:behavior ... with exit code 0".

**Observed result** (TAP from `node --test`): `tests 5`, `pass 5`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`. STDERR was empty. The five passing tests:

1. Revenue risk at the configured boundary retains the named owner.
2. Stale restricted cases require owner approval at the time boundary.
3. Ordinary cases without an owner use the configured default.
4. Low severity self-serve cases use the lifecycle queue.
5. Triage ordering preserves the caller's array.

## Limits

The existing suite (`tests/routing.test.mjs:13-40`) does not prove the following.

**At S1, `getRoutingHint`:**

- `riskScore` is never asserted.
- The default branch's stale action, "Refresh customer contact", is never asserted.
- No test checks that the `policy` argument is honoured with values different from `queuePolicy`.
- The restricted path is only exercised with `vip-contract`, not `billing-export`. The revenue boundary is only checked at exactly the floor, not just below it.

**At S2, `sortCasesForTriage`:**

- Only one two-case ordering is checked: critical before low.
- Tie order isn't covered.
- Ordering under a policy other than `defaultPolicyMirror` isn't covered.
- Drift between the mirror and `queuePolicy` is a suspected defect (`src/services/caseRouter.ts:41-42, 51-56`). No test can detect it, because S2 has no policy parameter.

**Other gaps:**

- `describePolicy` (`src/services/caseRouter.ts:47-49`) has no test.
- Under S3, the `App` component has no tests: status filtering, the visible-case count, card contents, and the use of `queuePolicy` for hints but the mirror for order (`src/App.tsx:12-14`).
- The suite says nothing about Needs Attention (S4). It is blocked on product decisions D1–D4.

**A note on how far a pass goes:** a passing baseline only shows that the code still behaves as these five assertions describe. It doesn't show that the behaviour matches product intent.
