RE:TRACE 2.0.1 · [Visualization guide and validation matrix](VISUALIZATION-MATRIX.md) · [Original renderer audit](VISUAL-AUDIT.md)

Start with [RE:TRACE 2.0](INTELLIGENCE.md) for launch, demonstration, architecture and limitations.

Start with the [1.2 scenario guide](../Scenario-guide.md).

See [the six-stage workspace guide](../PRODUCT.md). Open **Settings → Technical Laboratory** for the advanced screens referenced below.

# RE:TRACE — Financial Intelligence & Root Cause Investigation Laboratory

Open **Raw Evidence Intelligence** in the sidebar for the [end-to-end synthetic investigation](RAW-GUIDE.md). Select **Counter-scenario** or the guided **Boundary tests** stage for the added targeted substitutions. See Boundary-review.md in the archive root for all 52 original cases.


Local research software for synthetic test cases. The workbook supplies the fixtures and acceptance language. No banking connections, live registry calls or automatic accusations are made. No RBI or RBIH endorsement is implied.

## Start on Windows

Extract the ZIP first. With Python 3.12 or 3.13 and the Python launcher installed, double-click start.cmd. On first use outside the original workspace it creates a virtual environment and installs the Python dependencies. Open http://127.0.0.1:8139 after startup. Close the server with Ctrl+C. The prebuilt UI includes fonts, Monaco and workers.

For a manual start from the extracted project directory, run these PowerShell commands.

```powershell
py -3 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8139
```

For UI development use Node 24 and npm ci in frontend. Run npm run build for production. The Vite development proxy expects the API on port 8000. The UI uses a local shadcn-style Button built with Radix Slot, CVA and Tailwind.

## Guided audit edition

See [DEMONSTRATION.md](DEMONSTRATION.md) for a jury walkthrough, limitations, separate supplemental demonstrations and instructions for reproducing the review. Open the offline Audit.html one directory above this project for test-wise, method and root cause matrices. The packaged browser UI includes all guided stages. The dashboard and workspace use only runs matching the current engine version.

## Explore

1. Open Graph from the dashboard. Run P-077-P, select Evidence and click a payer. Compare P-077-N to see deduplication. Move either divider to adjust panel widths.
2. Find P-098-P in Test Case Explorer. Compare both SHA-256 digests in the trace. Change candidate_text and run again. An edited run never counts as a workbook pass. Reset restores the workbook JSON. The inspector displays the last run until another run completes.
3. Run a lab or the full suite using source inputs. Review the execution logs and export a JSON report. SQLite stores batches locally in runs.sqlite. The UI limits history to the most recent 25 batches. The current dashboard uses the current workbook and engine hashes. Raw edited fixtures are not preserved for replay. Use synthetic placeholders exclusively.
4. Source Registry contains the supplementary sheets, including access caveats. Summary formulas are displayed as source text. The master count comes from enumerating rows. The separate Legacy 36 sheet does not add another 36 tests.

## Scope and limitations

The workbook has 106 unique patterns and 354 unique tests across 11 test categories. The 36 legacy scenarios are included within the 116 positive, 119 negative and 119 edge cases. The test categories serve as labs. The phase assignments and the 16 analysis tabs are application design choices. RETRACE_Demo.html was unavailable.

The backend reads the workbook at startup with OpenPyXL, summarizes test categories with Pandas and uses NetworkX for graph operations. Rule predicates, simple contextual comparisons, graph routines and policy simulations operate on observed fields. These are engineering interpretations of the proposed methods. They do not perform full OCR, multilingual inference, trained classification, live lookups or general-purpose forensic analysis. The deviation multiple of 2 is an experimental setting in backend/rules.py. Currency aggregation covers the supported INR and USD fixtures. The domain confusable check handles a limited character set. SHA-256 verifies equality with a reference only. The SQLite log is local and editable.

Expected text appears alongside independent structured assertions. A pass means the coded checks succeeded on that fixture. Narrative interpretation and clinical or regulatory validity are outside these checks. The regression suite verifies trace structure, independence from expected text, edited inputs, evidence gaps and selected invariants. Its count differs from the workbook pass count. Neither is a fraud detection accuracy measure.

The delivered workbook run has 347 scoped assertion passes and seven blocked cases. Each blocked case also has a separate synthetic demonstration. These supplements do not replace original evidence.

| Case | Remaining requirement |
| --- | --- |
| P-043-P | Preserve the original communication. Only a structured signal is present. |
| TC-INV-007 | Supply a prior assessment and timeline for versioning. |
| TC-INV-013, 014, 016, 032 | Supply original artifact bytes and appropriate digest references or derivative files. |
| TC-INV-030 | Supply both original messages and a multilingual comparison method. |

Legacy parsing is constrained to explicit narrative formats. No absent artifact has been manufactured or replaced with the scenario text. Unsupported formats are marked Not Implemented. Use only on a trusted local desktop. No authentication or production access controls are supplied.
