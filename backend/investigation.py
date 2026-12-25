"""Execution provenance and local sensitivity. No access to workbook verdicts."""

import networkx as nx
import sys, inspect, linecache, re
from datetime import time
from . import rules, legacy
from .boundaries import probes


def instrument(fn, args, trace):
    steps = []
    prior = sys.gettrace()
    if prior is not None:
        return fn(*args)

    def record(frame, event, arg):
        if frame.f_code.co_filename != fn.__code__.co_filename:
            return None
        if event == "line":
            num = frame.f_lineno
            src = linecache.getline(frame.f_code.co_filename, num).strip()
            if src and len(steps) < 100 and src not in ("}", ")", "]"):
                steps.append(dict(line=num, operation=src))
        return record

    try:
        sys.settrace(record)
        return fn(*args)
    finally:
        sys.settrace(prior)
        trace.append(dict(stage="Executed source", module=fn.__module__, lines=steps))


policies = {
    "Fraud": (
        "Deception or misuse",
        "An authorized interaction or a reporting error",
        "Independently confirm the sender and transaction intent before acting.",
    ),
    "Case": (
        "A disputed service or posting error",
        "Delayed reconciliation or an incomplete record",
        "Reconcile the authorized journal and customer record before assigning responsibility.",
    ),
    "Control": (
        "A control exception",
        "A setting change or authorized exception",
        "Record effective settings and reconcile each attempted transaction.",
    ),
    "Feature": (
        "A change in observed activity",
        "Seasonality or a new legitimate business need",
        "Review a comparable history window and documented exceptions.",
    ),
    "Proposal": (
        "A simulated policy condition",
        "Eligibility or exemption differs",
        "Validate eligibility and preserve an explicit consent trail.",
    ),
    "Graph": (
        "A shared financial route",
        "A legitimate merchant, processor or unrelated payments",
        "Verify ownership, settlement and invoices for each hop.",
    ),
    "AFHE": (
        "Related evidence sources",
        "Shared infrastructure, copied material or a common template",
        "Check independent original captures before linking cases.",
    ),
    "NBE": (
        "An evidence gap affects the decision",
        "Another authorized source may suffice",
        "Check consent, availability and scope before requesting evidence.",
    ),
    "Integrity": (
        "A provenance or consistency issue",
        "An authorized transformation or an incomplete export",
        "Preserve originals, capture reference digests and version every derivative.",
    ),
    "Privacy": (
        "A disclosure or scope risk",
        "An explicitly authorized scoped operation",
        "Minimize data and check the grant before disclosure.",
    ),
    "Legacy": (
        "A possible relationship in the narrative",
        "Independent incidents or a reporting error",
        "Obtain the underlying scoped records before making an attribution.",
    ),
}


def variants(f):
    if isinstance(f.get("scenario_text"), str):
        text = f["scenario_text"]
        for k, v in [
            ("remove narrative", ""),
            ("unrelated", "Independent purchase by unrelated parties."),
            ("change numbers", re.sub(r"\d+", lambda m: str(int(m[0]) + 1), text)),
            (
                "withdraw authority",
                re.sub("authorized", "unauthorized", text, flags=re.I),
            ),
        ]:
            if text != v:
                yield k, v, {**f, "scenario_text": v}
    elif isinstance(f.get("observations"), dict):
        o = f["observations"]
        for k, v in list(o.items())[:50]:
            yield k, "omit", {
                **f,
                "observations": {a: b for a, b in o.items() if a != k},
            }
            change = (
                not v
                if type(v) == bool
                else (
                    0
                    if isinstance(v, (int, float)) and v
                    else (
                        1 if type(v) == int else "other" if isinstance(v, str) else None
                    )
                )
            )
            if change != v:
                yield k, change, {**f, "observations": {**o, k: change}}


def review(f, r, p, lab, probe):
    a = r["actual"] or {}
    o = f.get("observations") or {}
    if not isinstance(o, dict):
        o = {}
    restricted = (
        a.get("decision") in ("Access withheld", "Denied", "Quarantine")
        or lab == "Privacy"
    )
    safe = (
        {
            k: (
                "[withheld]"
                if restricted
                or k in ("secret_placeholder", "original_text", "candidate_text")
                else v
            )
            for k, v in o.items()
        }
        if a
        else {}
    )
    if lab == "Legacy" and not restricted:
        safe = (
            {"scenario_text": f.get("scenario_text")}
            if isinstance(f.get("scenario_text"), str)
            else {}
        )
    pred = next((t["predicates"] for t in r["trace"] if "predicates" in t), {})
    mutations = []
    if a and not r["edited"]:
        for key, change, fixture in variants(f):
            b = probe(fixture)
            mutations.append(
                dict(
                    field=key,
                    change=change,
                    effect=(
                        "Rejected / missing"
                        if b is None
                        else (
                            "Decision changed"
                            if b.get("decision") != a.get("decision")
                            else "Output changed" if b != a else "Unchanged"
                        )
                    ),
                    decision=(b or {}).get("decision"),
                    fields=(
                        sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
                        if b
                        else []
                    ),
                )
            )
    affected = sorted(
        set(
            m["field"]
            for m in mutations
            if m["effect"] in ("Decision changed", "Output changed")
        )
    )
    label = a.get("decision", "No determination")
    gaps = [k for k, v in o.items() if v is None] + [
        k for k, v in pred.items() if v is None
    ]
    if a.get("request"):
        gaps.append(a["request"])
    if not a:
        gaps.append("Obtain the missing original or correct the input format.")
    edges = a.get("edges", [])
    directed = r["id"][:5] not in ("P-080", "P-083")
    g = nx.DiGraph(edges) if directed else nx.Graph(edges)
    routes = []
    if directed and len(g):
        ends = [x for x in g if g.out_degree(x) == 0] or list(g)[:1]
        for end in ends[:20]:
            for node, path in nx.single_source_shortest_path(g.reverse(), end).items():
                if len(path) > 1 and len(routes) < 80:
                    routes.append(
                        dict(
                            from_effect=end,
                            path=path,
                            source_candidate=g.in_degree(node) == 0,
                            interpretation="Observed predecessor only",
                        )
                    )
    timeline = a.get("timeline", [])
    if "chronological" in a:
        timeline = sorted(
            [dict(at=t, edge=edge) for t, edge in zip(timeline, edges)],
            key=lambda x: x["at"],
        )
    if not timeline and not restricted:
        timeline = sorted(
            [
                dict(at=v, field=k)
                for k, v in safe.items()
                if k.endswith(("_time", "_date"))
                or k in ("account_opened", "as_of", "consent_end")
                if isinstance(v, str)
            ],
            key=lambda x: x["at"],
        )
    if "screenshot" in a:
        timeline = [dict(field=k, at=a[k]) for k in ["ledger", "screenshot"]]
    math = []
    for key, formula in {
        "ratio": "observed or new distinct ÷ comparison baseline",
        "delta": "closing balance − opening balance",
        "days": "as-of date − opening date",
        "distinct": "count unique trimmed identifiers",
        "totals": "sum decimal amounts per supported currency",
        "net": "gross − refund",
        "minutes": "receipt UTC − call UTC in minutes",
        "settled": "sum settled records only",
        "inr": "sum unique reported payment amounts",
        "bridges": "remove each articulation vertex conceptually and test connectivity",
        "chronological": "compare parsed times and consecutive destinations",
        "original": "SHA-256 of original UTF-8 bytes",
        "candidate": "SHA-256 of candidate UTF-8 bytes",
    }.items():
        if key in a:
            math.append(dict(operation=formula, result=a[key], inputs=safe))
    if "ratio" in a:
        math.append(
            dict(
                operation="ratio ≥ experimental multiple",
                left=a["ratio"],
                right=a["experimental_multiple"],
                result=a["ratio"] >= a["experimental_multiple"],
            )
        )
    support = [k for k, v in pred.items() if v is True]
    oppose = [k for k, v in pred.items() if v is False]
    if (
        a.get("conflict")
        or label in ("Conflict", "Conflicting observations")
        or a.get("chronological") is False
    ):
        oppose.append(label + " • incompatible evidence or ordering")
    if a.get("verified") is False:
        oppose.append("Source is unverified")
    if a.get("distinct") == 1:
        oppose.append("Only one distinct counterparty")
    if lab == "Legacy" and (
        "merchant" in str(safe).lower() or "shared hosting" in str(safe).lower()
    ):
        oppose.append("Shared service is a benign explanation")
    hypothesis, alternative, prevent = policies[lab]
    topic = p.get("Pattern / control") or label
    if r["id"].startswith(("P-001", "P-002", "P-017", "P-021", "P-037", "P-049")):
        prevent = "Use an independently verified contact path and never disclose authentication secrets."
    if (
        lab in ("Proposal", "Privacy", "NBE", "Integrity")
        or label in ("No match", "Denied", "Access withheld")
        or a.get("abstained")
        or not a
    ):
        suspected = "No incident cause inferred from this control or evidence state."
    else:
        suspected = hypothesis + " • investigate " + topic + ". Unverified."
    dependencies = [
        (k, "Test " + condition)
        for condition in pred
        for k in safe
        if k in re.findall(r"\w+", condition)
    ]
    evidence_edges = (
        dependencies + [("Test " + k, "Rule evaluation") for k in pred]
        if pred
        else [(k, "Output sensitivity") for k in affected if k in safe]
    )
    if evidence_edges:
        evidence_edges.append(
            ("Rule evaluation" if pred else "Output sensitivity", label)
        )
    cause = dict(
        observation=label,
        trigger=pred or {"computed": a},
        immediate="Observed calculation or rule only. Incident cause undetermined.",
        suspected=suspected,
        support=support,
        contradictions=oppose,
        alternative=alternative,
        needed=gaps or [prevent],
        prevention=prevent,
        origin=routes or "No verified upstream sequence",
        attribution="Unestablished",
    )
    if pred:
        cause["immediate"] = (
            "Rule fired on " + ", ".join(support)
            if label == "Review signal"
            else (
                "Counterevidence: " + ", ".join(oppose)
                if oppose
                else "Incomplete predicate evidence"
            )
        )
    elif edges:
        cause["immediate"] = (
            str(len(edges)) + " observed connections. No initiation event established."
        )
        if a.get("verified") is not False:
            cause["support"] = [
                str(x) + " to " + str(y) if directed else str(x) + " with " + str(y)
                for x, y in edges
            ]
    elif math:
        cause["immediate"] = math[0]["operation"] + " = " + str(math[0]["result"])
    elif affected:
        cause["immediate"] = (
            "Output sensitive to " + ", ".join(affected) + ". Upstream cause unknown."
        )
    if a.get("preferred") and a.get("ocr") and a["preferred"] != a["ocr"]:
        cause.update(
            suspected="Possible OCR transcription error",
            support=["Bank recipient differs from OCR"],
            contradictions=["OCR recipient " + a["ocr"]],
            alternative="Different source records or mismatched transaction reference",
            needed=["Verify both transaction identifiers and inspect original receipt"],
            prevention="Reconcile OCR against the bank reference before associating recipients.",
        )
    if a.get("chronological") is False:
        cause.update(
            suspected="The transfer order is inconsistent with a forward chain.",
            alternative="Unrelated transfers or unsynchronized source clocks",
            needed=["Obtain time zones, clock provenance and settlement identifiers."],
        )
    if a.get("distinct") == 1 or a.get("merge") is False or a.get("verified") is False:
        cause["suspected"] = (
            "Insufficient evidence for common control or a causal link."
        )
    if (
        label
        in (
            "No match",
            "Below experimental threshold",
            "Aligned",
            "Domain aligned",
            "No confirmed breach",
            "Merchant overlap only",
        )
        or a.get("abstained")
        or not a
    ):
        cause["suspected"] = "No incident cause established."
    impact = {
        k: a[k]
        for k in (
            "inr",
            "gross",
            "net",
            "refund",
            "settled",
            "totals",
            "amount",
            "delta",
        )
        if a.get(k) is not None
    }
    cause["financialImpact"] = dict(
        observed=impact,
        meaning=(
            "Reported or computed values only. No verified loss."
            if impact
            else "Insufficient settlement evidence to quantify loss."
        ),
    )
    cause["contributingFactors"] = {
        "sensitiveFields": affected,
        "observedPredicates": support,
        "evidenceStatus": "Input sensitivity does not establish incident causality.",
    }
    cause["evidenceReview"] = [
        dict(
            hypothesis=cause["suspected"],
            role=(
                "Contested"
                if oppose
                else "Conditional signal" if support else "Insufficient"
            ),
            basis=support,
            counterevidence=oppose,
        ),
        dict(
            hypothesis=cause["alternative"],
            role="Remains open",
            basis=oppose,
            reason="A matching rule cannot exclude an alternative without independent evidence.",
            needed=cause["needed"],
        ),
    ]
    return dict(
        fragments=safe,
        boundaries=(
            [
                dict(experiment=label, changes=delta, computed=probe(variant))
                for label, delta, variant in probes(f)
            ]
            if not r["edited"] and f.get("observations")
            else []
        ),
        conditions=pred,
        calculations=math,
        mutations=mutations,
        affected=affected,
        relationships=evidence_edges,
        edges=edges,
        directed=directed,
        timeline=timeline,
        backward=routes,
        cause=cause,
        method=(
            "Boolean conjunction with unknown values"
            if pred
            else "Narrative parsing" if lab == "Legacy" else "Typed observation handler"
        ),
        limitations="Local changes measure output sensitivity only. A connection does not establish common ownership or causation.",
    )
