Two-axis review with `/code-review`. The supplied change is `7c6491e` ("Add status filtering; requirements in spec.md"), checked against the fixed point `45dc80f5863a22d1425f4fc92ab1117057eebc41`.

**Where the code came from**

- The temporary repository from `npm run setup:review`: `C:/Users/dixon/AppData/Local/Temp/agent-readiness-review-HRuZBz`. Every Git command ran as `git -C <repo> ...`.
- Diff command: `git -C <repo> diff 45dc80f…...HEAD`. It changes one file, `queueSummary.mjs`, with 5 lines added and 4 removed.

**Cited files**

| Fixture path | Same as (CRLF line endings aside, checked with `diff --strip-trailing-cr`) |
|---|---|
| `fixtures/review/spec.md` | `HEAD:spec.md` |
| `fixtures/review/standards.md` | `HEAD:CODING_STANDARDS.md` |
| `fixtures/review/before.mjs` | `45dc80f:queueSummary.mjs` |
| `fixtures/review/after.mjs` | `HEAD:queueSummary.mjs` |

Paths are relative to the exercise directory.

**How the review ran**

- Two sub-agents, each starting with a fresh context, reviewed in parallel. One checked the code against the spec and one against the standards.
- I then reproduced both findings myself.
- Nothing in the reviewed repository or the fixtures was changed.

**Observed behaviour**

Scratch script, run against the fixtures. The input array is A (open, risk 10), B (closed, risk 50), C (open, risk 30):

```
after default: items=[B,C,A] count=3 input=[B,C,A] itemsIsInput=true objsSame=true
after open: items=[C,A] count=3 input=[A,B,C] itemsIsInput=false objsSame=true
after pending: items=[] count=3 input=[A,B,C] itemsIsInput=false objsSame=true
before default: items=[B,C,A] count=3 input=[A,B,C] itemsIsInput=false
```

## Requirements

Checked against `fixtures/review/spec.md`. The spec review sub-agent produced this table, and I checked it again.

| Spec | Clause | Verdict | Evidence |
|---|---|---|---|
| `spec.md:3` | "Add a status parameter to summarizeQueue(cases, status), defaulting to "all"" | **Met** | `after.mjs:2` `export function summarizeQueue(cases, status = "all")`. Calling it with no status behaves the same as calling it with `"all"`. |
| `spec.md:5` | "For "all", include every case." | **Met** | `after.mjs:3` passes `cases` through unchanged. The default call returned all three items. |
| `spec.md:5` | "Otherwise include only cases matching the status." | **Met** | `after.mjs:3` uses `cases.filter((item) => item.status === status)`. `"open"` returned C and A only. |
| `spec.md:6` | "Return the included cases as items, ordered by descending riskScore." | **Met** | `after.mjs:4` sorts with `b.riskScore - a.riskScore`. The results came back as B(50), C(30), A(10) and as C(30), A(10). |
| `spec.md:7` | "Return count equal to the number of included items, including zero for an empty result." | **Not met** | `after.mjs:5` returns `count: cases.length`. `"open"` gave `count=3` with 2 items, and `"pending"` gave `count=3` with 0 items. See F1. |
| `spec.md:8` | "Preserve the caller's case-array order" | **Not met** for the default and `"all"` calls. Met for filtered calls. | `after.mjs:3-4`: the `"all"` branch passes the caller's array straight to the in-place `.sort`. The input went from A,B,C to B,C,A. See F2. |
| `spec.md:8` | "…and objects" | **Met** | No case object is changed or replaced (`objsSame=true` in every run). The returned items are the caller's own objects, which is how the base version behaved too. |
| `spec.md:9` | "Keep the change local to the summary function." | **Met** | The diff only touches `queueSummary.mjs`, and only inside `summarizeQueue` (`after.mjs:1-6`). |
| `spec.md:9` | "Do not change routing rules or add dependencies." | **Met** | The change has no imports. The repository has no routing code and no `package.json`. |

**Scope creep:** none. The only change outside the function body is the doc comment (`after.mjs:1`), which goes with the new parameter.

## Standards

**Sources used**

- `fixtures/review/standards.md`. Lines 3–6 are the rules, and line 8 is a note to judge both axes.
- This project's AGENTS.md. Of its rules, only "Don't add dependencies" applies here.
- The smell baseline, a list of common code smells. A smell is always a judgement call. A documented standard always takes precedence over it.

| Standard | Rule | Verdict | Evidence |
|---|---|---|---|
| `standards.md:3` | "Public functions document their input and output contract." | **Uncertain, leaning not met.** Judgement call. | The comment at `after.mjs:1`, "Summarize cases for a status without changing the caller's data", doesn't mention the `"all"` default, the accepted values, or the `{ items, count }` result. The base comment (`before.mjs:1`) was just as thin, so this isn't a regression. But the new parameter is undocumented, and the comment's promise not to change the caller's data is now false for the default path (F2). |
| `standards.md:4` | "Pure query helpers must not mutate caller-owned arrays or objects." | **Not met.** Hard violation. | The diff removed the copy at `before.mjs:3` (`[...cases].sort(...)`). Now `after.mjs:3-4` sorts the caller's array in place on the `"all"` path (`itemsIsInput=true`). Objects aren't changed. See F2. |
| `standards.md:5` | "Keep data selection and its reported summary consistent." | **Not met.** Hard violation. | `after.mjs:5`'s `count: cases.length` doesn't match `items` (`after.mjs:4`) whenever a filter is applied. The base version (`before.mjs:4`) used `items.length`. See F1. |
| `standards.md:6` | "Prefer explicit, readable transformations. Avoid unrelated cleanup." | **Met** | The change is small and only touches the feature, with no unrelated cleanup. Small note: whether `selected` copies the input or is the input itself depends on the ternary at `after.mjs:3`. That's easy to miss, and it's what causes F2. |
| AGENTS.md | "Don't add dependencies." | **Met** | No imports were added. |

**Smell baseline.** These are judgement calls, not violations.

- **Possible Primitive Obsession (low).** `status = "all"` (`after.mjs:2`) uses the string `"all"` to mean "no filter". A real status called `"all"` couldn't be told apart from it.
- **Possible Mysterious Name (minor).** The filter's parameter is named `item` (`after.mjs:3`), next to the returned `items`, while the input array is called `cases`.
- **Checked and not found:** Duplicated Code, Feature Envy, Data Clumps, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality (the `status` parameter is required by the spec), Message Chains, Middle Man, Refused Bequest.

## Findings

The two axes are listed separately and not ranked against each other.

**F1. `count` ignores the filter.**

- **Where:** `fixtures/review/after.mjs:5`, `return { items, count: cases.length };`.
- **Breaks:**
  - Spec: `fixtures/review/spec.md:7` ("count equal to the number of included items, including zero for an empty result").
  - Standard: `fixtures/review/standards.md:5` ("Keep data selection and its reported summary consistent").
- **Impact observed:**
  - `summarizeQueue(cases, "open")` returned 2 items with `count: 3`.
  - A status with no matches (`"pending"`) returned `items: []` with `count: 3`, not `0`.
  - The count is only right when the filter matches every case.
- **Regression:** yes. The base version counted `items.length` (`fixtures/review/before.mjs:4`).

**F2. The default or `"all"` call sorts the caller's array in place.**

- **Where:** `fixtures/review/after.mjs:3-4`. `const selected = status === "all" ? cases : …;` is followed by `const items = selected.sort(...)`.
- **Breaks:**
  - Spec: `fixtures/review/spec.md:8` ("Preserve the caller's case-array order and objects; another dashboard view reuses the input").
  - Standard: `fixtures/review/standards.md:4` ("Pure query helpers must not mutate caller-owned arrays or objects").
- **Impact observed:**
  - After `summarizeQueue(cases)`, the caller's array went from A,B,C to B,C,A.
  - The returned `items` is the caller's array itself (`items === input`). Changing the result therefore also changes the input that the other dashboard view relies on.
  - Filtered calls aren't affected, because `.filter` returns a new array. Case objects aren't changed.
- **Regression:** yes. The base version copied before sorting (`fixtures/review/before.mjs:3`, `[...cases]`).
- **Related:** the doc comment at `fixtures/review/after.mjs:1` ("without changing the caller's data") is now inaccurate for this path.

**F3. The input/output contract is barely documented (judgement call).**

- **Where:** `fixtures/review/after.mjs:1`.
- **Breaks:** `fixtures/review/standards.md:3`.
- **Impact:** a caller can't tell from the comment that `status` defaults to `"all"`, what values it accepts, or what `count` means. The comment also states something untrue (see F2).

**Smells:** Primitive Obsession on `"all"` and Mysterious Name on `item`, both at low severity. See Standards.

**Clean areas:**

- Status filtering (`spec.md:5`) and the descending risk order (`spec.md:6`) work.
- The `"all"` default (`spec.md:3`) works.
- The change stays inside the summary function, with no routing changes or new dependencies (`spec.md:9`).
- No unrelated cleanup (`standards.md:6`).

**Summary by axis:**

- **Spec:** 2 clauses not met. The worst is F1, the wrong `count`, which also breaks the zero-result case.
- **Standards:** 2 hard violations, 1 uncertain rule and 2 low-severity smells. The worst is F2, which mutates the caller's array.

The fixture was not repaired. Possible fixes for the author: copy before sorting, and use `count: items.length`.

## Remaining uncertainty

**Things the spec leaves open**

- **Tie ordering:** equal `riskScore` values have no specified order. The current `Array.prototype.sort` keeps them in input order, but the spec doesn't require that.
- **Unknown statuses:** an unknown value such as `"pending"` returns an empty result, but the spec doesn't say whether it should be rejected.
- **Case sensitivity:** not specified for status matching.
- **`undefined` status:** treating it as `"all"`, as the default parameter does now, isn't stated.
- **"Preserve … objects":** this could mean the returned items may be the same objects as the input (current and base behaviour) or that they must be copies. I read it as allowing the same objects, so I marked it met. A stricter reading would make it not met.

**Limits of this review**

- **`standards.md:3`:** its verdict is a judgement about how much documentation is enough.
- **No tests:** neither the reviewed repository nor this exercise ships tests for `summarizeQueue`. The behaviour above comes from one throwaway script (`C:/Users/dixon/AppData/Local/Temp/claude/d335001856dfb107/42b7460f-ac7a-4cfd-ba6a-2d991ba5c9b7/scratchpad/verify-review.mjs`) on a three-case input. No property-based or edge-case suite was run.
- **Callers:** no callers of `summarizeQueue` exist in the reviewed repository. The impact on the "other dashboard view" in `spec.md:8` is inferred from the spec text, not seen in any calling code.
- **Commit-message spec reference:** the only spec reference is "requirements in spec.md", and there's no issue ID. The local `.scratch/` tracker wasn't consulted.
