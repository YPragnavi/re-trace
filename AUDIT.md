# RE:TRACE · Technical audit and jury assessment

**Verdict — suitable for a bounded technical demonstration.** The app demonstrates structured fixture execution, evidence inspection, graph operations and forensic checks. I would accept it for a laboratory walkthrough and reject a claim that it independently investigates raw incidents end to end. The workbook supplies many judgments as inputs. Passing a handler cannot establish whether those judgments were correct.

## Refinement results

Boundary-review.md and Boundary-results.json in the archive root compare all 52 original single-field-insensitive tests. The identical 131 targeted probes were run before and after the changes. All 52 already distinguished a meaningful boundary before remediation. Nineteen cases now handle at least one conflict or invalid value differently, and six changed behavior on the original probe. The remaining 46 continue to be invariant to the original single-field probe. Forty-nine targeted pairs differ in their decision label. P-077-E, P-093-E and P-094-E differ in graph or ranking output instead.

The separate [raw evidence walkthrough](RAW-GUIDE.md) covers the 11-artifact demonstration, an English and Telugu language comparison, manual indicator separation and local OCR. Raw-browser.json records the browser assertions. The screenshot exercise used a single clean English receipt. Neither the OCR example nor the bilingual concepts are a representative evaluation.

## Evidence and scope

The source copy and supplied workbook had identical SHA-256 digests. Both produced `7295e309aab9df72e01d2eba4c4eb8d197586bfb1615c1509bc0b683dedfb806`. The workbook was read without saving edits. The run and audit match the workbook by ID, physical row, expected text and version. There are 106 pattern records and 354 unique test records. Legacy 36 is a supplemental view of 36 of those records. The 11 laboratories use the All Tests category column. The three phases and UI stages are application conventions.

The old report and reviewed run both produced 347 scoped passes and seven original-evidence blocks. The original actual values were unchanged on those particular workbook inputs. The revised application changes behavior on contradictory inputs, authorization and orientation mismatches, incomplete records and reversed privacy rankings. It also adds separate simulations, recorded source execution, local sensitivity checks and additional validation. A stable count is insufficient evidence of equivalent processing.

This is a source and behavior audit of the supplied application. The review and remediation were conducted in the same development session. No external independent examiner, regulatory validation, raw bank data or held-out fraud labels were involved. The original HTML demo was unavailable.

## Findings that affect interpretation

| Priority | Finding | Action and residual scope |
| --- | --- | --- |
| High | Weak original acceptance criteria | The original primary checks were 154 decision-only, 63 keyword, 22 generic-signal, 108 selected-field and seven blocked. Added 830 invariant evaluations across the suite. These enforce field consistency and exclusions. They do not interpret every sentence of a requirement. |
| High | Structured inputs already contain conclusions | Fraud and control rules often consume flags such as a verification result, a dispute or a claimed threat. They demonstrate conditional logic. The separate raw workspace extracts selected fields locally. No authenticated directory, cross-bank registry or document verification is implied. |
| High | Escalation of an alert into a cause | Findings separate triggers, conflicting observations, possible alternatives and evidence gaps. No case establishes an independently verified originating actor or root cause. Category-based hypotheses and prevention suggestions are analyst prompts. |
| High | Fragile legacy parsing | The English parser recognizes selected words, regular expressions and supplied scenario conventions. Several control decisions depend on a literal phrase. The updated parser excludes the word unauthorized from the authorized-ledger route. It remains unsuitable for unrestricted narratives or arbitrary languages. |
| High | Incomplete and contradictory observations | Removed the original-only guard from the missing-evidence fallback. Added explicit checks for conflicting delivery, reassignment, capture independence, purchase and graph-support flags. These are selected conflicts, not a general consistency solver. |
| Medium | Hardcoded rules and parameters | P-067 through P-069 use a 2× comparison. P-073 uses the proposal boundary. P-083 checks a named pair. P-085 maps a few characters. P-087 consumes an image-similarity label. P-093 uses supplied discrimination. P-106 seeds a local registry from replay flags. The matrix lists each implementation separately. |
| Medium | Timing and causality | P-060 and P-081 have bare clock strings. The app cannot establish dates, daylight changes or a common UTC basis for them. TC-INV-022 includes explicit offsets. A time-consistent path still does not prove continuity of funds. |
| Medium | Custody and authorization simulation | The SQLite history is mutable. The synthetic references and their manifest share a trust boundary. No independent timestamp, signed custody chain, forensic acquisition or real access-control enforcement is claimed. |
| Medium | Evidence completeness | Seven synthetic replays are distinct from the workbook. See the demonstration guide for the ID, missing dependency, generated exhibit and method for each. |
| Medium | Browser presentation | Conditional stages depend on actual trace data. The UI does not manufacture charts or missing incidents. Some stages show structured values or Python lines rather than a bespoke visualization. The workflow connections indicate execution order. |

## Output independence

The audit inspected the handler dispatch, rule predicates, comparison and graph branches, narrative parser, acceptance routines, edited-input path and synthetic replay code. The workbook expected text, actual notes, scenario title and test type were replaced or cleared in memory while retaining the input observations. All 354 computed actual values stayed identical. No complete expected string occurred in a serialized actual output. The four missing-artifact originals have no computed actual, so their equality is not positive evidence of analytical capability.

The structured handlers use the pattern ID to choose logic. They use observations for decisions. The display signal can use the pattern title. They use fixed recommendation text and rule outcomes, including a per-pattern list of missing-evidence requests. The legacy parser uses literal narrative conditions and predefined labels. Supplemental file selection uses a test-ID registry. The expected result is presented separately and does not enter the handler. The check routines intentionally encode acceptance behavior by pattern and test type.

These observations found no runtime copy of the expected column into the actual field. They cannot establish the historical origin of every string or exclude developer adaptation to known examples. In particular, some validation strings closely mirror handler labels. The correct claim is that the inspected runtime paths are separated. Independent generalization remains unproven.

## Mutation and adversarial checks

- **1,670 local input changes** yielded 587 changed decisions, 78 changed nondecision outputs, 712 unchanged outputs and 293 missing or rejected alternatives. Four cases without actual results were excluded from this local experiment. The legacy probes include narrative removal, replacement, authorization withdrawal and numeric changes where applicable.
- **46 cases** were unchanged for all local changes attempted on that case. Use the test-wise matrix filter “All local changes unchanged” to inspect them. A conjunctive rule can remain false after changing just one of several false conditions. A missing required field can dominate the result. Some fields are simply unused.
- **636 structured sibling substitutions** kept the test ID and supplied the observations from one of the two other rows of its pattern. There were 626 changed outputs and 10 unchanged outputs. No structured test returned an identical output under both sibling substitutions. This does not rule out fixture-specific code.
- **1,686 output corruptions** were injected at the acceptance boundary of the 347 initially passing results. Each top-level returned field was changed to an invalid marker and to a substitute such as a changed number, Boolean, collection or alternate label. The final checks detected all 1,686, including 694 decisions. No exception was counted as a detection. This is targeted output mutation testing, not exhaustive source-operator mutation or testing of all nested fields. These probes informed remediation, so they are not a blind holdout.
- **446 pytest checks** passed. The parametrized audit test runs once per workbook row. Other tests cover access exclusions, unsupported originals, contradictions, malformed values, unrelated entities, tampering, reversals and arithmetic. A Starlette test-client deprecation warning was present.
- **Browser coverage** includes 3,156 guided stage selections across 354 cases and the 16 workspace tabs for each case. The scripts check selected state, expected headings, stage containers, visible controls or editor presence and browser errors. These checks do not manually verify every pixel, every nested graph interaction or every narrative claim. Captured screenshots cover all 11 labs, the dashboard, guided mode and a synthetic supplement.

## Root cause coverage

The original results expose 188 predicate traces, 32 calculation sets, 18 observed graph sets, 18 event sequences or temporal comparisons and 12 nonempty upstream traversals. Some event sequences are custody histories and some links are evidence dependencies. They must not all be described as payment flows. The matrices identify the row-level scope.

A reverse graph walk supplies candidate predecessors. A predicate shows why a handler fired. Neither is a verified initiating event. Where there is no chronology or traversable graph, the appropriate conclusion is undetermined. The root cause matrix records competing explanations, evidence gaps and suggested preventive controls. The UI's support lists and hypotheses are limited by the supplied observations. Empty supporting evidence must not be interpreted as support for a negative verdict.

## How to use the evidence pack

Open Audit.html locally. All three matrices are searchable. Select a test ID for the exact requirement, source, handler, trace details or causal review. The machine-readable results are Workbook-run.json, Output-mutations.json, Audit-summary.json, Browser-checks.json and Workspace-checks.json. The guide documents reproducible execution and synthetic file handling. For a jury demonstration, start with P-081-P and its negative counterpart, then show P-089-P and TC-INV-030. End by showing a blocked original alongside its clearly labeled supplemental replay.
