# RE:TRACE 2.0 · Local intelligence edition

## Start and demonstrate

Extract the archive. On Windows, launch RETRACE/start.cmd with Python 3.12 or 3.13 and open http://127.0.0.1:8139. Installation of dependencies on a new computer requires network access. Refresh an existing tab. The signed Android 10+ APK uses a local web runtime with a packaged Python worker. Its manifest requests no internet permission.

1. Choose **Run three-incident demo**. Three separate calls submit the existing messages, authentication events, receipts, URL and ledger entries in three groups. A twelfth synthetic record adds a later AC77 to AC90 posting. Travel is the unrelated comparison. No finding is supplied to the handler.
2. Select a case or shared attribute. Compare exact identifiers with weaker behavioural overlap. The scoped group contains two disputed payments and one contradictory receipt. The unrelated payment and onward payment are excluded from disputed exposure.
3. In **Financial Network**, select AC77, inspect BFS and DFS, and review the recorded incoming and outgoing amounts. INR 12,500 plus INR 7,500 yields INR 20,000 reported disputed exposure. The INR 2,000 onward transfer is an observation. The origin of those funds is unproved.
4. Drag to rotate, use Shift-drag or Pan, switch to 2D, select a node and focus its neighbours. Play walks the selected output sequence. Use the record list for small screens and dense views. Choose Timeline for time order. Only dated records have positions there.
5. In Investigations open Chat and dispute. Return to Submit evidence, edit the statement recipient from AC77 to AC98 and confirm the edit. The changed case runs again. Inspect the revised network, hash mismatch and hypotheses. Open Algorithm inspector and select Update replay or Compare previous graph. An edit is a counterfactual, not proof of origin.
6. Analyze Evidence → Submit My Own Evidence accepts synthetic records without choosing a fraud type. Use Text for complaint text or a decoded UPI QR payload with expected=receive or expected=pay from the reporting party. Screenshots use OCR. There is no camera QR decoder. For earlier examples use Choose Ready-to-Use Scenario. See Scenario-guide.md for customization instructions. The older New Investigation entry is also available as a page button.
7. To link independent submissions, explicitly include each in Authorized local cases. Only combine material within the same authorized scope. Isolate a case to remove it from the shared graph. Use Settings to find the Evidence Library, remove a local case or open the Technical Laboratory.
8. Under Threat Discovery, import a permitted local indicator list. For a synthetic test use the JSON array [{"value":"verify.example","type":"domain","comment":"Synthetic test only"}]. Inspect Threat observations. Clear indicators after the test. No external reputation request occurs.

## Architecture, feature audit and algorithm dependencies

| Area | Existing implementation | 2.0 changes and limits |
|---|---|---|
| Input | React, OCR, FastAPI raw extraction, equivalent Android Python adapter | Explicit synthetic intake, saved cases, submitted text and images, local group selection. No background monitoring |
| Detection | Message concepts, successful new device login, disputes, P-001, P-046 and P-077 | intel.ts routes decoded payment intent to P-009, settled payer history to P-068 and fan-out candidates to P-078. Authorization is not inferred. P-078 can return Access withheld. Direct fan-out counts remain descriptive |
| Pattern scope | 106 patterns, 354 original scenarios | All remain available through the library. Only a supported subset has automatic evidence adapters. Other controls require their supplied schema. No automatic 106-way classification |
| Correlation | In-case exact joins and bilingual concepts | Scoped local matches for accounts, identifiers, communications, domains and observed signals. Common behavioural matches are context. No fuzzy identity model |
| Ledger | Settlement checks and dispute aggregation | One entry per transaction ID. Inconsistent copies excluded from aggregate, issues listed. Adjacency → directed BFS/DFS → components, cycles and time-ordered adjacent hops. No fund attribution. Dashboard totals include all local synthetic cases. Use a group for scoped analysis |
| Statistics | Workbook features | Earlier same-payer same-currency settled entries → median → observed/median review rule. First 32 eligible flow rows and 16 fan-out roots per submission examined for additional workbook dispatch. No invented baseline or general anomaly model |
| Cause | UTC ordering, admissible backwards paths, competing explanations, requests | Existing ordinal evidence roles feed the branches. Missing evidence follows engine requests. A requested item may still require independent review after entry |
| Updates | Scenario reset, explicit recalculation and comparison | Editing analyzed ordinary evidence reruns the changed case. Local prior snapshots support replay. Scenario variants retain their original reference. Manual scenario recalculation remains for heavier edits. No guaranteed version archive of every keystroke |
| Response | Request tracking and export | Finding-specific protection, preservation and institution-review suggestions. No automatic financial, enforcement or reporting action |
| Platform | Local SQLite lab and IndexedDB case store | Shared TypeScript model, SVG perspective projection and optional flat projection. Android source is in android/. For builds follow Scenario-guide.md |

## Visualization mapping

Spatial.tsx projects data from models.ts. Rotation applies two independent camera angles to three coordinates before perspective division. Flat mode removes depth. Most views use depth for layout separation only. Time uses investigation depth and event-type lanes. Amount history uses payer depth. The renderer is software SVG, without WebGL. The default cap is 50 visible nodes, expandable in increments. Large views can overlap or clip. Use search, zoom and focus. Playback traverses stored output, not live monitoring.

| View | Analytical input and inspection |
|---|---|
| Incident clusters / threat observations | Grouped entity keys, involved cases, provenance, local matches or missing reputation |
| Financial flows / flow bands | Unique settled ledger edges, chronological sequence, amounts and dispute flags. Bands are a source-to-destination diagram, not a balanced multi-stage Sankey |
| Extraction / provenance | Artifact lines, literal offsets when recoverable, normalized fragments, SHA-256 references and derivative rows |
| Detection / algorithm inspector | Actual emitted conditions, decisions, traces and ordered pipeline stages. Missing or withheld inputs do not count as successful detections |
| Timeline / amount history | UTC timestamps and lanes, ordered postings and prior medians. Plot amounts are nominal. Filter the evidence to one currency before interpreting relative heights |
| Hypotheses / contradictions | Engine support records, competing explanations, conflicts and evidence requests |
| Response / update replay | Review suggestions and changed snapshot fields. Side-by-side financial graphs are available for saved raw revisions |

## Security and integration matrix

| Integration or control | Actual status |
|---|---|
| Local IOC / MISP | Import of a limited attribute JSON subset. Local storage. Exact equality. Only source metadata supplied by the list is available |
| VirusTotal, URLhaus, AbuseIPDB, remote MISP | Unavailable. No API keys, uploads, live responses, caching, rate limit handling or reputation assurance |
| Isolation | Single trusted browser profile or Android app sandbox, explicit group inclusion. No multi-user authentication, server tenancy or role enforcement. Dashboard counts span local cases |
| Untrusted evidence | Rendered as text. No navigation to extracted evidence URLs. Type, size and schema checks apply to supported imports. Long digit runs masked in spatial labels. Technical details, original evidence, logs and exports may contain clear values |
| Retention | Manual case deletion and separate indicator clearing. Lab logs and exports are independent. Local storage is not an encrypted evidence vault |
| Assurance | Hash equality confirms bytes against the submitted reference. It cannot establish authenticity, lawful access or legal custody |

Use synthetic records only. This is a demonstration build. There is no accuracy estimate or production security certification. Advanced features remain partial, including field-level transformation animation, fuzzy matching, full statistical clustering, animated graph differences, dedicated response tracking, temporal frequency baselines and universal visual trace coverage.

## Validation record

All 354 workbook records matched the 1.1 saved reference, including expected values, outputs, traces and supplements. Original assertions yielded 347 passes and seven evidence blockers with seven separate verified synthetic demonstrations. All 446 existing pytest checks passed with one deprecation warning. The 12 targeted scenario comparisons passed. See Baseline-comparison.json, Regression-log.txt, Scenario-mutations.json and Scenario-browser.json.

The node model checks in tools/intel.cjs exercised empty input, one-case isolation, duplicate and conflicting ledger copies, a shared recipient, unavailable reputation, UTC ordering, provenance, update replay, valid link endpoints across 14 modes and 250 synthetic postings with cycles. Browser automation checked the six stages, scenario controls, responsive widths 390, 768, 1024, 1440 and 1920, plus 13 populated group views. It checked financial direction, six account nodes, four flows, eleven timed events, two conflict links, local indicator import, rotation, 2D toggle, fullscreen and account inspection. Update replay was checked at model level. Not every rendered position, field, authorization boundary or interaction has independent validation.

Spatial-validation.json contains one local run on Intel Core i7-1250U, Chrome 159.0.8154.113 with GPU disabled. Navigation to visible launch control took 878 ms. Three submissions to visible network took 289 ms. Eight automated pointer steps took 205 ms including browser automation overhead. Mode counts are visible items after the cap. These are not benchmark guarantees or a measured frame rate.

Android 15 API 35 Pixel 8 Pro emulator, x86_64, 1344 × 2992, software graphics. APK signature verified using v3. Cold activity launch took 4,514 ms as reported by Android. This excludes full WebView readiness. The installed 2.0 app successfully analyzed the three submissions and rotated the graph by touch. See Intelligence/Android-Clusters.png and Android-Rotated.png. No physical handset tested. A separate Chrome run of the packaged offline worker reproduced 354 desktop decisions and statuses, the edited phishing transition and INR 20,000 exposure. It logged one unidentified HTTP 404 without interrupting execution. The full suite was not manually executed on Android.

Files for the earlier product and scenario phases are included as historical references. This guide supersedes previous descriptions of navigation, aggregate totals and testing scope.
