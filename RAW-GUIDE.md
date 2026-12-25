See [the six-stage workspace guide](../PRODUCT.md). Open **Settings → Technical Laboratory** for the advanced screens referenced below.

# RE:TRACE · Raw evidence walkthrough

Open **Raw Evidence Intelligence** in the sidebar. The workspace loads a synthetic batch with 11 exhibits. Choose **Restore demo** to reset the batch or **Start empty** to replace it. Analysis runs locally. Only synthetic information belongs in this tool. Exiting discards the working batch. Export analysis saves the results, including manual annotations and potentially sensitive text fragments, but does not archive original files.

## Demonstration order

1. **Artifacts** — E01 is an English SMS and E05 is a Telugu chat. Compare each original with its extracted host, time and request concepts. Expand the workbook rule evaluation. A message can contain a suspicious request without proof that its host is fraudulent. Absent verification inputs remain unknown. The device anomaly in E02 and E06 comes from an explicit new-device field. No hidden device-history service is involved.
2. **Pipeline** — The eight operations show their inputs and computed outputs. Select a connector to inspect the receiving operation. The records accumulate information as they move through the pipeline. An earlier artifact remains available to downstream operations. Hash verification uses the original bytes, references and transaction links.
3. **Languages** — Compare E01.1 with E05.1, then E08.1. The first pair shares seven concepts in this small vocabulary. Neither shares concepts with the travel message. Expand the matching logic to see normalized text, approximate Roman rendering, matched phrases and unmatched concepts. This is a controlled semantic comparison using a bilingual dictionary, not a translation model. A polarity difference prevents an equivalence label. Negation is handled at line level and can suppress unrelated clauses.
4. **Relationships** — E03 and E07 have different transaction IDs and two distinct payer accounts, both pointing to AC77. The receipt E04 gives AC78 for TX101. The demonstration keeps the disagreement and does not count the receipt as a second payment. The P-077 graph routine receives parsed payer and recipient identifiers. A shared destination could be a legitimate processor.
5. **Timeline** — ISO timestamps with offsets are normalized to UTC. E11 has no time and stays outside the sequence. Equal times do not establish order. A message-to-login step needs the same user. A login-to-payment step requires a successful authentication, matching user and session, and an earlier timestamp. This is a constrained predecessor search, not proof of disclosure or device compromise.
6. **Root cause** — Select TX101 and follow E03.1 back to E02.1 and E01.1. TX102 has a separate sequence. The legitimate-payment explanation remains possible because a new device can belong to the customer. The receipt discrepancy is direct evidence of disagreement only. Review the conflicting record first, then seek authorized session and consent evidence. Select TX103 to see the unrelated payment. An ordinary preceding message can still appear in the chronological trace without supporting the credential hypothesis.
7. **Integrity** — At demonstration creation, each text body received a SHA-256 reference. Alter E01 and run again. The original reference stays in place and the mismatch appears under Integrity and in the associated incident when the evidence remains linked. The demo manifest is not signed. For imported evidence supply a separately obtained reference to make a comparison. Text import hashes re-encoded UTF-8 text. Image import hashes original PNG or JPEG bytes and records a separate hash for the OCR transcript. A hash does not authenticate a source.
8. **Counterfactual** — Change the session on E02 from S11 to S99, then analyze. The login no longer supplies a path to TX101. Restore the demo and replace E01 with a warning that says never to share an OTP, retaining the user and timestamp. The event can still be earlier without being evidence of credential solicitation. A manual note cannot restore that support.

## Financial impact and weighting

The two settled, disputed records report INR 12,500 and INR 7,500. The INR 850 payment is not disputed. The displayed INR 20,000 is reported exposure, not a verified loss, net recovery amount or proof of fraud. The aggregator groups by transaction ID and currency. It omits ambiguous or inconsistent transaction rows and retains disagreements with separate receipts for reconciliation. Check all warnings manually. No currency conversion or offsetting refunds are inferred.

The review uses evidence roles rather than probabilities. Direct field conflicts take priority for reconciliation. An earlier credential request, a reported anomalous login and a linked disputed payment jointly support a plausible sequence. A successful login by itself does not prove authorization. A shared destination is contextual only. No graph traversal establishes a common actor. The first recommended evidence item is selected by review priority, not a trained expected-utility model.

## Importing your own synthetic batch

Use **Add** for each artifact and select its type. Paste English or Telugu text, or import a UTF-8 text, email, CSV or screenshot file. For a screenshot use PNG or JPEG. The first recognition loads the bundled English and Telugu Tesseract data locally. Review OCR against the image before relying on a number. Empty or unreadable images may yield no usable fragments. Manual indicators never enter the automatic evidence chain.

Use a single event per line. Statements and authentication records accept simple CSV. For example,

```
timestamp,user,session,tx,from,to,currency,amount,status,disputed
2026-12-03T09:08:00+05:30,U01,S11,TX101,AC01,AC77,INR,12500,settled,true
```

Labeled text can use user=U01, session=S11, tx=TX101, from=AC01, to=AC77, result=success and new_device=true. Plain text recovery is limited to selected phrases and formats. Use separate records for independent events. Use simple unsigned positive decimal amounts and explicit currency codes. The parser does not ingest PDF statements, resolve arbitrary email attachments, authenticate headers, visit URLs or normalize every bank's statement format. It assumes identifiers are consistent across the batch. A user-provided field is an observation, not an independently corroborated fact.

The workspace handles up to 32 items and 100 lines. Text has a 16,000-character per-item limit. Images are limited to 4 MB each with an overall encoded payload cap. Local OCR, transliteration and dictionary examples demonstrate feasibility. No general multilingual performance, fraud accuracy or evidentiary admissibility is claimed.

## Reproduction

Run the packaged app using start.cmd. For development, run npm ci and npm run build under frontend. The production build copies local OCR resources to dist/ocr. Use the compiled app on the FastAPI port for OCR. The Vite-only development server does not copy those resources. The browser tests require Chrome and Playwright. From the RETRACE folder, run node tools/raw-browser.cjs. Run python -m tools.refinement to rebuild the case comparison and synthetic investigation export. The frozen pre-change boundary observations live in tools/prior-52.json. Running the standard suite also refreshes the independent audit and guided views when following DEMONSTRATION.md.
