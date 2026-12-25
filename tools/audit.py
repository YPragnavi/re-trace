"""Run with python -m tools.audit from project root after browser.cjs."""

import json, collections, html, hashlib
from pathlib import Path
import networkx as nx
from copy import deepcopy
from backend.main import (
    cases,
    pattern_map,
    evaluate,
    version,
    digest,
    validate,
    legacy,
    assurance,
)
from backend.rules import rules

out = Path("..")


def read(p):
    return json.loads(p.read_text("utf8"))


batch = read(out / "Workbook-run.json")
browser = read(out / "Browser-checks.json")
assert len(browser["results"]) == 354 and not browser["errors"]
notes = Path("tools/findings.txt").read_text("utf8").splitlines()
old = Path("tools/legacy-findings.txt").read_text("utf8").splitlines()
assert (len(notes), len(old)) == (106, 36)
tables = [[], [], []]


def js(x):
    return json.dumps(x, ensure_ascii=False)


def counts(a):
    return dict(collections.Counter(a))


seen = set()
mutants = []
for c, r, screen in zip(cases, batch["results"], browser["results"], strict=True):
    tid = r["id"]
    pid = c["Pattern ID / mapping"]
    lab = c["Category"]
    assert (
        tid == c["Test ID"] == screen["id"]
        and r["version"] == version
        and r["workbook"] == digest
    )
    assert (
        c["Expected output"] == r["expected"]
        and c["row"] == r["row"]
        and tid not in seen
    )
    seen.add(tid)
    n = int(pid[2:]) if pid in pattern_map else 0
    p = pattern_map.get(pid, {})
    finding = notes[n - 1] if n else old[int(tid[-3:]) - 1]
    a = r["analysis"]
    assertion = r["assertion"]
    verdict = r["status"]
    checks = r.get("invariants", {})
    # Remove all expectation-bearing test columns and replace the type while preserving observations.
    altered = deepcopy(c)
    altered.update(
        {
            "Expected output": "REMOVED",
            "Actual / notes": None,
            "Type": "Negative" if c["Type"] != "Negative" else "Positive",
            "Scenario": "Not supplied",
        }
    )
    independent = json.loads(js(evaluate(altered)["actual"])) == r["actual"]
    assert independent
    tests = []
    survivors = []
    original = evaluate(c)["actual"]
    if verdict == "Pass" and original:
        for field in original:
            current = original[field]
            typed = (
                not current
                if type(current) == bool
                else (
                    current + 1
                    if type(current) in (float, int)
                    else (
                        []
                        if isinstance(current, list) and current
                        else (
                            [0]
                            if isinstance(current, list)
                            else (
                                {}
                                if isinstance(current, dict)
                                else (
                                    (
                                        "Review signal"
                                        if current == "No match"
                                        else "No match"
                                    )
                                    if field == "decision"
                                    else "alternate"
                                )
                            )
                        )
                    )
                )
            )
            for kind, replacement in [
                ("invalid", "INVALID_MUTANT"),
                ("substitution", typed),
            ]:
                bad = deepcopy(original)
                bad[field] = replacement
                try:
                    if n:
                        accepted = validate(n, c, bad)[0] == "Pass"
                    else:
                        check = legacy.checks.get(int(tid[-3:]))
                        accepted = bool(check) and all(
                            bad.get(k) == v for k, v in check.items()
                        )
                    accepted = accepted and all(
                        assurance.verify(
                            pid,
                            c["input"].get("observations", c["input"]),
                            bad,
                            r["trace"],
                        ).values()
                    )
                    outcome = "Survived" if accepted else "Detected"
                except (KeyError, ValueError, TypeError, IndexError, ArithmeticError, nx.NetworkXException):
                    outcome = "Exception"
                mutants.append(dict(id=tid, field=field, kind=kind, outcome=outcome))
                if outcome != "Detected":
                    survivors.append([field, outcome])
    if n:
        for sibling in cases:
            if sibling["Pattern ID / mapping"] != pid or sibling == c:
                continue
            f = {**c["input"], "observations": sibling["input"]["observations"]}
            got = json.loads(js(evaluate(c, f)["actual"]))
            tests.append(
                {
                    "donor": sibling["Test ID"],
                    "changed": got != r["actual"],
                    "result": got,
                }
            )
    effects = counts(m["effect"] for m in a["mutations"])
    stagnant = bool(effects) and set(effects) == {"Unchanged"}
    label = (
        "No output"
        if r["actual"] is None
        else (
            "All local changes unchanged"
            if stagnant
            else (
                "Partial sensitivity"
                if effects.get("Unchanged")
                else "Changes or rejections observed"
            )
        )
    )
    scope = (
        "Blocked"
        if verdict == "Blocked"
        else (
            "Keyword"
            if "request_contains" in assertion
            else (
                "Decision only"
                if list(assertion) == ["decision"]
                else (
                    "Generic signal"
                    if "signal_present" in assertion
                    else "Selected fields"
                )
            )
        )
    )
    runlines = next((t["lines"] for t in r["trace"] if "lines" in t), [])
    method = rules[n - 1] if n and n <= 66 and n not in (50, 54, 60) else a["method"]
    key = {"Test": tid, "Lab": lab, "Row": r["row"], "Scenario": c["Scenario"]}
    tables[0].append(
        {
            **key,
            "Check": verdict,
            "Assertion scope": scope,
            "Mutation finding": label,
            "Implementation limit": finding,
            "Original requirement": c["Expected output"],
            "Computed": r["actual"],
            "Assertion": assertion,
            "Extra invariants": checks,
            "Change counts": effects,
            "Sibling swaps": tests,
            "Expected text and type removed or replaced": (
                "Output stable" if independent else "Review"
            ),
            "Supplement": r.get("supplement"),
            "Source": r["source"],
            "Locator": r["locator"],
            "URL": r["url"],
            "Handler": r["handler"],
            "Inputs": a["fragments"],
            "Mutations": a["mutations"],
        }
    )
    tables[0][-1]["Output corruptions that survived or raised an exception"] = survivors
    tables[1].append(
        {
            **key,
            "Proposed": p.get(
                "Proposed detection algorithm", "Legacy English narrative"
            ),
            "Executed": method,
            "Limit": finding,
            "Algorithm": r["handler"],
            "Source lines": runlines,
            "Structured conditions": a["conditions"],
            "Calculated values": a["calculations"],
            "Browser stages": screen["seen"],
            "Input hash": r["inputHash"],
        }
    )
    tables[2].append(
        {
            **key,
            "Status": "Undetermined" if r["actual"] else "Original absent",
            "Times / events": len(a["timeline"]),
            "Links": len(a["edges"]),
            "Upstream paths": len(a["backward"]),
            "Observation": a["cause"]["observation"],
            "Trigger": a["cause"]["trigger"],
            "Evidence": a["fragments"],
            "Dependencies": a["relationships"],
            "Method": method,
            "Timeline": a["timeline"],
            "Backtracking": a["backward"],
            "Immediate finding": a["cause"]["immediate"],
            "Suspected": a["cause"]["suspected"],
            "Support": a["cause"]["support"],
            "Contradictions": a["cause"]["contradictions"],
            "Alternative": a["cause"]["alternative"],
            "Needed": a["cause"]["needed"],
            "Prevention": a["cause"]["prevention"],
        }
    )
stats = dict(
    records=len(seen),
    original=counts(x["Check"] for x in tables[0]),
    supplements=sum(
        bool(r.get("supplement", {}).get("verified")) for r in batch["results"]
    ),
    assertions=counts(x["Assertion scope"] for x in tables[0]),
    extra_invariants=sum(len(x["Extra invariants"]) for x in tables[0]),
    mutations=counts(
        m["effect"] for r in batch["results"] for m in r["analysis"]["mutations"]
    ),
    all_unchanged=sum(x["Mutation finding"].startswith("All local") for x in tables[0]),
    swaps=counts(t["changed"] for x in tables[0] for t in x["Sibling swaps"]),
    constant_across_both=[
        x["Test"]
        for x in tables[0]
        if x["Sibling swaps"] and not any(t["changed"] for t in x["Sibling swaps"])
    ],
    stage_checks=sum(len(x["seen"]) for x in browser["results"]),
    workbook=digest,
    engine=version,
)
stats["output_mutants"] = counts(x["outcome"] for x in mutants)
stats["decision_mutants"] = counts(
    x["outcome"] for x in mutants if x["field"] == "decision"
)
(out / "Output-mutations.json").write_text(js(mutants), "utf8")
stats["by_kind"] = {
    k: counts(x["outcome"] for x in mutants if x["kind"] == k)
    for k in ["invalid", "substitution"]
}
print(stats)
(out / "Audit-summary.json").write_text(js(stats), "utf8")
template = Path("tools/matrix.html").read_text("utf8")
(out / "Audit.html").write_text(
    template.replace("MATRIX_DATA", js(tables).replace("<", r"\u003c")).replace(
        "SUMMARY_DATA", js(stats)
    ),
    "utf8",
)

