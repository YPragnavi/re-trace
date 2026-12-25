See [the six-stage workspace guide](../PRODUCT.md). Open **Settings → Technical Laboratory** for the advanced screens referenced below.

# RE:TRACE · Guided investigation and audit guide

Open **Raw Evidence Intelligence** in the sidebar for the [end-to-end synthetic investigation](RAW-GUIDE.md). Select **Counter-scenario** or the guided **Boundary tests** stage for the added targeted substitutions. See Boundary-review.md in the archive root for all 52 original cases.


## Running the demonstration

Extract the full archive. Run **RETRACE/start.cmd** on Windows. The first launch on another computer needs Python 3.12 or 3.13, the Python launcher and access to install the Python packages. Open http://127.0.0.1:8139 after startup. The compiled React interface, web fonts and Monaco assets are included. Use a trusted local desktop and only synthetic inputs. There is no bank connectivity, production authorization or secured evidence store.

Select **Run full suite** on the dashboard to populate a fresh local history. Each batch gets a UTC timestamp, an engine version and a workbook digest. The 25 most recent batches appear in the interface. A packaged report is available separately so the ZIP need not contain a live SQLite database. Select a laboratory name to isolate its test cases. Select **Run lab** to execute its original inputs. The lab and suite commands ignore the current editor contents.

## Guided Investigation

Click **Guided Investigation** in the top bar. The view fills the application. Use the expand icon for browser fullscreen. The dropdown lists every case and laboratory. Direct selection always starts at the first stage using original observations. If no original run is cached the server computes a fresh inspection without adding a batch. Exit returns to the prior workspace.

- **Next** and **Previous** move through applicable stages. The left rail jumps directly to a stage. Restart resets the stage and pauses playback.
- **Auto Play** advances on a timer. Pause keeps the current stage visible. Choose 0.5×, 1×, 2× or 4×. The standard interval is 5.5 seconds.
- The notes explain purpose, input, method, processing, output and relevance to the cause. Expand Inputs and Output to inspect values. The final note explains why the next stage matters.
- **Execution** shows the recorded steps. Select a node or connector and inspect the Python source lines. If an external debugger already owns the thread trace, detailed source collection is skipped. The source view is a bounded sample of up to 100 line events per handler.
- **Rule conditions** show Boolean predicates. A leading exclamation mark requires an explicit false value. A question mark requires presence. A plus sign tests a positive amount. A tilde compares unequal fields. Null is unknown.
- **Dependencies** show predicates or outputs responsive to input changes. These are computational links. **Observed links** shows recorded counterparties, case relations or evidence dependencies. Select vertices and edges. Drag to reposition and scroll to zoom.
- **Timeline** uses stated events or timestamps. Date-only comparisons, time-only comparisons, revision sequences and custody events have different meanings. **Backward trace** follows predecessor links from sinks or a cycle anchor. It does not identify a perpetrator. Reverse paths are bounded and show one shortest route per observed predecessor.
- **What if** reruns single-field changes. Select a field or effect for the changed keys. A rejected change can be malformed or missing. An unchanged result may reflect multiple false conditions or a field the handler ignores. For a custom experiment, exit and edit JSON in Test Case Explorer. Reset restores the original JSON. Edited runs cannot earn original fixture passes.
- **Hypotheses**, **Root cause** and **Evidence gaps** separate logical triggers, competing explanations and missing records. Recommendations are analyst guidance. They are not evidence that an intervention would have prevented an incident.
- **Decision** exposes the assertion and additional invariants. A passing disposition is limited to those checks. See the audit matrix for unmet method requirements.

## Suggested jury walkthrough

| Case | Actions | Point to demonstrate |
| --- | --- | --- |
| P-001-P | Expand Rule conditions. Inspect Dependencies. Change asks_secret to false in the workspace. | A supplied credential-request flag drives a warning. There is no raw email classifier. |
| P-057-P | Review attempt_amount and configured_limit. Set the amount equal to the limit. | The comparison is strict. An equal amount does not exceed the configured ceiling. |
| P-067-P | Inspect Calculations and change observed from 30 to 2. | The prototype computes 30 ÷ 2 and compares the ratio with 2. This is an experimental multiple. |
| P-077-N | Compare three repeated payer tokens to P-077-P. | Three entries can represent one distinct payer. No victim count follows. |
| P-081-P | Click B and the B to C edge. Review time order and reverse traversal. Then choose P-081-N. | The reversed times defeat temporal continuity even though the topology survives. Neither ordering proves that the same funds moved. |
| TC-INV-017 | Inspect both observed paths ending at Z. Compare the two stated first-hop amounts. | Only INR 12,000 and 8,000 enter the reported sum. Subsequent links supply no additional loss. |
| TC-INV-003 | Review the merchant exception and compare with P-083-P. | Shared processors and transitive associations are insufficient to merge cases. |
| P-089-P | Expand preferred recipient, conflict and the alternative explanation. | A verified-record field outweighs OCR in this simulation. Reconcile transaction references before inferring an error. |
| P-096-P | Swap the receipt and statement scope labels while leaving equal utility. | The narrower scope breaks the tie. Unknown privacy cost stops ranking. |
| P-098-P | Compare the two hashes. Edit candidate_text and execute again. | Byte equality and origin are different questions. |
| P-102-P | Inspect the denial and confirm no record payload was returned. | This is an authorization simulation only. |
| TC-INV-030 | Open Synthetic exhibit and expand output. | A small bilingual concept dictionary supports similarity. It cannot attribute two messages to the same sender. |

## Original blockers and synthetic replay

All seven original cases remain blocked on original evidence. Their demonstrations use a separate, labeled input set in **exhibits**. The supplemental check is available in Guided Investigation and under Evidence or Trace. No result is written back to the original workbook.

| ID | Original limitation | Supplemental demonstration |
| --- | --- | --- |
| P-043-P | Threat flags are present without an original communication to preserve. | Read a synthetic demand, find a threat term, hash it and reread the bytes. The record is an in-memory teaching example. |
| TC-INV-007 | No prior assessment or revision timeline. | Join the payment token to a synthetic earlier assessment and append a new recipient lead while retaining revision 1. |
| TC-INV-013 | No original or copy bytes. | Compare a mock original and a separate identical file using SHA-256. |
| TC-INV-014 | Only reported amounts are supplied. | Compare an original and altered copy against a reference. A difference does not establish intent. |
| TC-INV-016 | EV04 bytes are absent. | Calculate a first intake digest and label authenticity unverified. |
| TC-INV-030 | Source message text is absent. | Match English and Telugu terms to five concepts and calculate intersection divided by union. No general translation or learned model is involved. |
| TC-INV-032 | Neither the original nor redacted file is supplied. | Verify two independently listed digests and inspect the declared parent edge. The manifest is synthetic and unsigned. |

## Reproduction and limits

Open **Audit.html** locally. Switch between the three matrices. Filter by lab, assertion scope or ID. Open the ID button to inspect full details, including unchanged changes, source lines and recorded limitations. Zero timeline entries means no applicable reconstructed sequence. Zero upstream paths means no traversable directed history. Neither excludes an incident.

The browser scripts require Node, Playwright and Chrome. From RETRACE, run the following with the backend already running. The browser script adds one local suite batch. Scripts write the reports in the parent directory. Preserve the supplied report before rerunning if historical evidence is needed.

```powershell
.venv\Scripts\python.exe -m pytest -q
npm install --no-save --prefix tools playwright
node tools/browser.cjs
.venv\Scripts\python.exe -m tools.audit
node tools/workspace.cjs
```

The frontend reproducible build is npm ci followed by npm run build in frontend. The Vite development proxy expects port 8000. The packaged application serves the compiled files directly from FastAPI. Do not run tools/seed.py during a review because it rebuilds the synthetic exhibits and references. Preserve a separate read-only copy for comparison.

The engine version covers backend Python modules and the synthetic exhibit files. The separate workbook hash covers the original spreadsheet. These hashes do not authenticate an author or make a local log immutable. The UI may show older executions under Logs. Use the version and workbook hash to identify the audited run. Input edits are not a production-grade replay archive. Do not enter real secrets, bank data or personal identifiers.