# RE:TRACE 2.0.1 · Immersive workspace

## Start here

Extract the archive, launch RETRACE/start.cmd on a Windows machine with Python 3.12 or 3.13, and open http://127.0.0.1:8139. First-time dependency installation needs internet. Refresh any previous tab. Alternatively install the separately signed Android APK on Android 10+ with current WebView.

Select **Run three-incident demo → Explore financial flow**. Use **Views** for the four context groups. A finding's **View analysis** opens a full-window decision view. **Rule details** retains the original explanatory drawer. The advanced Laboratory remains in Settings. This correction supersedes earlier screen descriptions in INTELLIGENCE.md. The old renderer remains as historical source only. VISUAL-AUDIT.md records the pre-change inspection.

## Implementation and validation

Numbers match the PNG screenshots in Visuals and MP4 captures in Recordings. All 16 opened in Chrome 159 and were captured with their actual loaded data. The interaction column describes what the recording exercised. Some recordings cover a representative action rather than every option. The five Three.js scenes share Stage3D for meshes, projection, input handling and label placement. Each view in Figures.tsx supplies its own layout. WebGL uses the local Three.js bundle and a perspective camera. The flat option projects the same records without depth. Other views deliberately use structured HTML or SVG.

| # | Component | Technology and analytical source | Interaction captured |
|---|---|---|---|
| 01 | CrossIncidentNetwork3D | WebGL case and attribute rings. Local group exact-match sets and source rows | Rotate and step between cases |
| 02 | FinancialFlowGraph3D | WebGL account cylinders and directed SVG paths. Unique settled postings, disputed totals and ordered linked accounts | Rotate and play dated transfers |
| 03 | ThreatIntelligenceConstellation | WebGL radial observation layers. Extracted hosts, URLs, email, phone candidates and local IOC joins | Rotate and step, unavailable observations |
| 04 | EvidenceFragmentVisualizer | DOM source offsets, marked token spans and structured extraction. Raw line, fields, language tokens and linked records | Select a token, move its field into position and inspect |
| 05 | PatternDecisionTree | HTML branching conditions built from signal predicates, workbook checks and returned decisions | Open rule evidence |
| 06 | IncidentTimeline3D | WebGL UTC coordinate, record-kind lane and case depth. Only dated rows, plus ordered joins | Rotate and replay |
| 07 | RootCauseHypothesisTree | Hierarchical HTML incident, hypotheses, ordinal evidence roles, support, conflicts and requests | Expand an alternative and focus |
| 08 | ContradictionComparison | Parallel HTML source columns. Engine conflict records and differing recipient values | Inspect conflict |
| 09 | ForensicProvenanceTree | HTML artifact, computed digest, submitted reference, comparison and derivatives | Open source metadata |
| 10 | BehaviouralScatterPlot3D | WebGL UTC, payment amount and preceding same-payer same-currency median. Returned P-068 multiple, decision and boundary | Rotate and step through observations |
| 11 | AlgorithmExecutionVisualizer | HTML traversal path and step details. Actual BFS/DFS queues or stacks, matching keys, chronology, hypotheses, digest comparisons and trace stages | Advance BFS and select DFS |
| 12 | ThreatResponseMap | HTML paired lanes. Derived recommendation, finding, authority and suggested state | Inspect a recommendation |
| 13 | IntelligenceUpdateReplay | HTML ordered comparison of changed output sections, from saved snapshot or temporary rerun | Replay differences |
| 14 | FinancialSankeyDiagram | SVG stacked ribbons with exact currency-specific thickness and debit/credit totals, role-separated accounts | Step and inspect a band |
| 15 | MissingEvidenceVisualizer | HTML uncertainty and request lanes. Next evidence returned by engine plus interpretation | Inspect a gap |
| 16 | CounterfactualComparison | HTML before and after exposure, changed transfer path and output differences | Step through changed sections |

## Suggested verification sequence

1. Inspect TX101 and TX102, the two disputed payments. INR 12,500 + INR 7,500 = INR 20,000. AC77 also pays AC90. Order and recipient identity do not prove these are the same funds.
2. Three synthetic prior AC01 payments of INR 2,100, 2,300 and 2,200 supply history. They are undisputed. The sorted median is INR 2,200. P-068 returns a review multiple of 2, producing INR 4,400. Select the plotted point or the Deviation trace for the calculation. Unassessed points are not classified as normal.
3. Open Hypothesis tree. Select a branch, focus, and inspect the support and alternative explanations. Compare the receipt identifying AC78 against the transaction identifying AC77. Check Missing evidence before attributing the recipient.
4. Use Edit evidence → Chat and dispute → Record 3. Change AC77 to AC98 and INR 7,500 to 7,400. Recalculate. Inspect the counterfactual, then flow and update replay. The disputed total becomes INR 19,900. The destination changes while the explicit dispute flags remain true. Restore original to discard temporary changes.
5. Edit the Support message submission. Uncheck its first message or change the authentication timestamp. Recalculate and revisit hypotheses, integrity and recommended responses. Add a receipt with a matching transaction identifier to test a conflict. The viewer works on temporary copies. Use the six-stage case editor for persistent edits.

## Boundaries

Raw submissions invoke the supported extraction, rule, join, ordering, tracing, hypothesis, request and integrity pipeline. A limited subset of workbook algorithms has raw adapters. The 354 selectable fixtures remain separate from automatic raw analysis. Exact local correlations run only over the selected group. Live and cached third-party intelligence are unavailable. MISP-compatible imports use local exact comparisons. Synthetic records and imported observations are not independent proof. No external report, blocking or money movement occurs.

Camera rotation and zoom affect geometry. Collision placement can hide or truncate labels in crowded projections. Rotate, zoom or use the step control to inspect details. Repeated transfers may share the same projected route. The Sankey splits source and destination roles to avoid implying conservation across unknown intermediate balances. Timeline position does not imply causation. Missing historical medians have no baseline marker. Original text highlights apply to literal matches. Normalized composite values may not have a literal offset. Replay shows returned results and derived traversal states, not an instrumented CPU trace. The current comparisons are section-level, not proof of causal attribution when several inputs change.

Browser automation and capture evidence are in Visual-validation.json and tools/visual.cjs. The contact sheets and clips are demonstrations of actual rendered states, not fraud-accuracy estimates. Use the application for full-resolution text inspection. Earlier 2.0 measurement files refer to the earlier renderer. The newer openMs field includes browser automation and a fixed settling delay and is not a standalone performance benchmark.

## Android and final checks

The API 35 emulator at 720 × 1600 ran the three-incident demo, opened financial flow and switched from WebGL to 2D. Android-WebGL.png documents a high-density offset in that build. The final CSS explicitly sizes the canvas to its container. Mobile-density.png and tools/density.cjs document matching canvas and overlay dimensions in Chrome at 1.8× after correction. The repackaged APK passed v3 signature verification. That CSS rebuild has not been reinstalled on Android. No physical phone was tested.

The offline browser harness matched 354 results and exercised a phishing edit. It also logged an unidentified HTTP 404. The 446 regression checks, workbook comparison and 16 desktop recordings preceded the CSS-only correction. The recordings were captured across two sessions and all 16 decoded successfully. Frame counters in the final browser log describe the last session only.
