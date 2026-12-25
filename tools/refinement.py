from pathlib import Path
import json
from collections import Counter
from backend.main import index, execute, evaluate, version
from backend.boundaries import probes
from backend.raw import demo, investigate, Submission

old = json.loads(Path("tools/prior-52.json").read_text("utf8"))
reasons = {
    1: "Removing one negative guard leaves another. A malformed domain formerly counted as present.",
    4: "The source and signer tests masked each other. A store label cannot settle an explicit signer failure.",
    5: "A clear inspection and no dispute both prevent a lead. Changing the card token tests no inspection boundary.",
    6: "Both permission and financial context are absent. A support label supplies neither.",
    7: "Authorization and absence of a dispute independently block the combined signal.",
    8: "An identifier change cannot supply a directory result. An explicit mismatch now challenges the claimed official channel.",
    10: "A verified profile and absent payment request mask a missing identity claim.",
    12: "A zero fee cannot trigger the rule. The unexpected-prize flag must also change.",
    13: "The fee has to cross zero while employer verification is absent.",
    14: "A salary label and no third-party receipt do not exercise onward transfer intent.",
    16: "An unsolicited message alone lacks both financial inducement and a payment request.",
    17: "A self-entry flow originally masked an explicit disclosure request. Context inconsistency now requires review.",
    18: "A different app ID cannot supply the missing association check.",
    19: "The guarantee and recruitment flags are both required. Disclosure is not a substitute for either.",
    20: "Issuer mismatch needs both a trusted reference and an issuer ID.",
    22: "The verified owner is absent. Mutating the claimant alone cannot establish a discrepancy.",
    23: "Both sender domain and verification result must be supplied. Changing the claimed name is irrelevant.",
    26: "The supplied game type and absent fee mask withdrawal evidence. The comparison supplies a dispute and varies the extra fee.",
    27: "A verified provider and no payment request independently defeat the conjunction.",
    29: "The registration amount must be positive while the agency is unverified.",
    30: "Entry fee alone does not establish recruitment dependence.",
    33: "A public network without both an alert and disputed login does not satisfy this rule.",
    43: "Missing threat content cannot be restored by changing metadata. Previously a verified lender suppressed an explicit threat.",
    44: "Neither a reported exposure nor a disputed charge alone establishes the joint signal.",
    46: "No actual link evidence or sender context. A missing and simultaneously classified link now causes review.",
    47: "No deposit and affirmative verification mask each other.",
    48: "The original probe could not turn expected remittance into the exact unexpected category while changing the fee and verification.",
    55: "The token alone supplies neither merchant. Compare aligned and mismatched merchant pairs.",
    57: "No ceiling was supplied. The old probe never filled it. Test equality, both sides and a negative ceiling.",
    61: "The prior rule required a supplied contradiction label alongside record inequality. A disagreement between them now forces review.",
    62: "Neither journal nor terminal reading is present. Supplying only one cannot resolve both.",
    63: "A claimed debtor cannot substitute for a verified owner and a reported debt.",
    64: "The second region is absent. Region inequality alone is insufficient without overlap.",
    66: "Activity labels must transition jointly. Arbitrary text is not a dormancy state.",
    74: "Eligibility, opt-in and a pending approval are separate gates. Approval and lack of consent now conflict.",
    77: "No payer list existed. Distinct counterparties change the graph, not its review disposition. Empty token lists now abstain.",
    86: "A phone token cannot prove continuity. Restore verified same-period ownership or reassignment.",
    91: "Both support labels are missing. The prior ranking ignored an explicit material contradiction.",
    93: "Utility labels and eligibility are absent. A utility tie previously inherited list order.",
    94: "Availability and authorization are separate gates. Only an eligible available record can be recommended.",
    101: "Image inputs are deliberately quarantined by this control. A message changes the representation. The separate OCR workspace does not certify redaction.",
    102: "Changing assignment or grant alone cannot authorize a cross-case read. Both are necessary.",
    103: "A grant alone cannot override tenant mismatch. Missing tenant context fails closed.",
    104: "A missing reference cannot be validated. An existence claim with no reference is now challenged.",
    105: "Publication stays disabled. Explicitly unknown roles previously allowed an internal lead when other fields were favorable.",
}


def verdict(a):
    if not a:
        return "Rejected"
    extra = (
        " / " + str(a["distinct"]) + " peers"
        if "distinct" in a
        else " / " + ",".join(a["ranked"]) if "ranked" in a else ""
    )
    return a["decision"] + extra


rows = []
detail = []
for tid, prior in old.items():
    c = index[tid]
    f = c["input"]
    n = int(tid[2:5])
    r = execute(c)
    assert prior["original"] == r["actual"]
    m = r["analysis"]["mutations"]
    changed = [v for v in m if v["effect"] in ("Decision changed", "Output changed")]
    trials = []
    for (label, delta, x), before in zip(probes(f), prior["probes"], strict=True):
        after = json.loads(json.dumps(evaluate(c, x)["actual"]))
        trials.append(
            dict(
                name=label,
                inputs=delta,
                before=before,
                after=after,
                difference=before != after,
            )
        )
    assert trials[0]["after"] != trials[1]["after"]
    fix = any(v["difference"] for v in trials)
    tags = []
    if tid.endswith("-E"):
        tags.append("Missing input representation")
    elif n in (102, 103, 105):
        tags.append("Legitimate access gate")
    else:
        tags.append("Masked conjunction")
    if n in (5, 8, 18, 23, 55, 77, 86):
        tags.append("Irrelevant identifier edit")
    if n in (12, 13, 29, 30, 57):
        tags.append("Numeric boundary missed")
    if n in (
        4,
        6,
        7,
        8,
        10,
        16,
        17,
        18,
        19,
        20,
        23,
        33,
        43,
        46,
        61,
        64,
        66,
        74,
        86,
        91,
        93,
        94,
        104,
        105,
    ):
        tags.append("Supplied indicators")
    if n == 101:
        tags.append("Fixed quarantine policy")
    if fix:
        tags.append("Incomplete logic corrected")
    delta = (
        " / ".join(
            verdict(t["before"]) + " → " + verdict(t["after"])
            for t in trials
            if t["difference"]
        )
        or "Probe improvement only"
    )
    rows.append(
        "| "
        + " | ".join(
            [
                tid,
                ", ".join(tags),
                "0/"
                + str(len(prior["local"]))
                + " → "
                + str(len(changed))
                + "/"
                + str(len(m)),
                verdict(trials[0]["after"]) + " → " + verdict(trials[1]["after"]),
                delta,
                reasons[n],
            ]
        )
        + " |"
    )
    detail.append(
        dict(
            id=tid,
            row=c["row"],
            classification=tags,
            reason=reasons[n],
            original=f["observations"],
            originalResult=r["actual"],
            baselineLocal=prior["local"],
            currentLocal=m,
            priorVersion=prior["version"],
            version=version,
            comparisons=trials,
        )
    )
counts = dict(
    affected=len(detail),
    localNowSensitive=sum(
        any(
            t["effect"] in ("Decision changed", "Output changed")
            for t in x["currentLocal"]
        )
        for x in detail
    ),
    boundaryBefore=sum(
        x["comparisons"][0]["before"] != x["comparisons"][1]["before"] for x in detail
    ),
    boundaryAfter=sum(
        x["comparisons"][0]["after"] != x["comparisons"][1]["after"] for x in detail
    ),
    correctedCases=sum(any(t["difference"] for t in x["comparisons"]) for x in detail),
    trials=sum(len(x["comparisons"]) for x in detail),
)
print(counts)
Path("../Boundary-results.json").write_text(
    json.dumps(dict(summary=counts, rows=detail), indent=2, ensure_ascii=False), "utf8"
)
Path("../Boundary-review.md").write_text(
    f"""# Mutation review · {len(detail)} previously insensitive cases

Each row compares the same input probes against the pre-refinement handler and the current handler. Fixture decisions and workbook expectations were preserved. The exact changed fields, intermediate comparison outcomes and engine versions are in Boundary-results.json. Open Counter-scenario or Boundary tests in Guided Investigation for the live substitutions.

- The original local probe changed one supplied field at a time or removed it. It never supplied an absent value. The local column shows changed decisions or outputs divided by attempts. Rejections are not counted as evidence of sensitivity.
- Of the original 52, {counts['localNowSensitive']} now respond to this narrow probe. A targeted boundary pair gave different computed outputs for {counts['boundaryBefore']} cases before and {counts['boundaryAfter']} after. The earlier all-unchanged finding was insufficient to conclude hardcoding.
- {counts['correctedCases']} cases produced a different result on at least one identical targeted trial after correction. The other cases gained a more discriminating test. No handler is credited for a change caused solely by replacing the probe.
- The {counts['trials']} targeted trials include numeric thresholds, evidence restoration, joint substitutions, access gates, conflicts and malformed evidence. A fixed safety policy is not a learned classifier. The P-101 image gate remains deliberately fixed. No comparison establishes generalized fraud detection.
- A negative row can have several false predicates. In an edge row one or more inputs are absent. Partial information should often leave the disposition unchanged.

| Test | Diagnosis | Local before → after | Current boundary A → B | Corrected counterexample before → after | Reason |
|---|---|---|---|---|---|
""" + "\n".join(rows),
    "utf8",
)
d = demo()
Path("../Synthetic-investigation.json").write_text(
    json.dumps(
        dict(
            classification="Synthetic demonstration",
            inputs=[a.model_dump() for a in d],
            analysis=investigate(Submission(items=d)),
        ),
        indent=2,
        ensure_ascii=False,
    ),
    "utf8",
)
