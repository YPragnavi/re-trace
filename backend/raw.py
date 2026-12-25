"""Synthetic artifact pipeline. All records are processed in memory."""

import base64, hashlib, itertools, re
from datetime import datetime, timezone
from decimal import Decimal
from urllib.parse import urlsplit
from typing import Literal
import networkx as nx
import csv
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException
from .language import concepts, compare
from .rules import analyze

api = APIRouter(prefix="/api/raw")


class Exhibit(BaseModel):
    kind: Literal[
        "SMS",
        "Email",
        "Chat",
        "Transaction",
        "Receipt",
        "Screenshot",
        "URL",
        "Authentication",
        "Statement",
        "Text",
    ]
    text: str = Field(max_length=16000)
    image: str = Field(default="", max_length=5500000)
    reference: str = Field(default="", max_length=64)
    manual: str = Field(default="", max_length=600)


class Submission(BaseModel):
    items: list[Exhibit] = Field(min_length=1, max_length=32)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def binary(item):
    if not item.image:
        return item.text.encode("utf8")
    try:
        b = base64.b64decode(item.image, validate=True)
    except ValueError:
        raise HTTPException(422, "Invalid image encoding")
    if not b.startswith((b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff")):
        raise HTTPException(422, "Use a PNG or JPEG")
    return b


@api.get("/demo")
def demo():
    data = [
        (
            "SMS",
            "2026-12-03T09:01:00+05:30 user=U01 sender=NOTICE01 Update your KYC now or your account will be blocked. Enter OTP https://verify.example/kyc",
        ),
        (
            "Authentication",
            "2026-12-03T09:05:00+05:30 user=U01 session=S11 event=login result=success device=D9 new_device=true",
        ),
        (
            "Transaction",
            "2026-12-03T09:08:00+05:30 user=U01 session=S11 tx=TX101 from=AC01 to=AC77 INR 12,500.00 status=settled disputed=true",
        ),
        ("Receipt", "2026-12-03T09:09:00+05:30 tx=TX101 to=AC78 INR 12,500.00"),
        (
            "Chat",
            "2026-12-03T09:11:00+05:30 user=U02 sender=ALERT02 ఇప్పుడే మీ కేవైసీ నవీకరించండి లేకపోతే మీ ఖాతా నిలిపివేయబడుతుంది. ఓటీపీ పంపండి https://verify.example/kyc",
        ),
        (
            "Authentication",
            "2026-12-03T09:13:00+05:30 user=U02 session=S22 event=login result=success device=D8 new_device=true",
        ),
        (
            "Statement",
            "2026-12-03T09:16:00+05:30 user=U02 session=S22 tx=TX102 from=AC02 to=AC77 INR 7,500 status=settled disputed=true",
        ),
        (
            "Email",
            "2026-12-03T09:22:00+05:30 user=U03 From: tickets@travel.example రేపు రైలు టికెట్",
        ),
        (
            "Authentication",
            "2026-12-03T09:26:00+05:30 user=U03 session=S33 event=login result=success device=D1 new_device=false",
        ),
        (
            "Transaction",
            "2026-12-03T09:30:00+05:30 user=U03 session=S33 tx=TX103 from=AC03 to=AC99 INR 850 status=settled disputed=false",
        ),
        ("URL", "https://verify.example/kyc"),
    ]
    return [Exhibit(kind=k, text=t, reference=digest(t.encode())) for k, t in data]


fields = "user|session|device|sender|tx|from|to|status|disputed|result|event|new_device|authorized|invoice|account|recipient|payer|merchant|utr|amount|currency|timestamp"
pattern = re.compile(r"(?<![\w])(" + fields + r")\s*[:=]\s*([^\s;,]+)", re.I)
ts = re.compile(
    r"\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?"
)
money = re.compile(
    r"(?:\b(INR|USD|EUR|GBP)\b|([₹$€£]))\s*([0-9][0-9,]*(?:\.\d{1,2})?)(?![\d.])", re.I
)


def extract(item, doc):
    rows = []
    header = None
    for lineno, line in enumerate(item.text.splitlines() or [""], 1):
        if not line.strip() and not item.image:
            continue
        key = doc + "." + str(lineno)
        found = {}
        warnings = []
        if item.kind in ("Statement", "Transaction", "Authentication") and "," in line:
            cells = next(csv.reader([line], skipinitialspace=True))
            if (
                lineno == 1
                and {"tx", "session"} & set(c.lower().strip() for c in cells)
                and all(c.lower().strip() in fields.split("|") for c in cells)
            ):
                header = [c.lower().strip() for c in cells]
                continue
            if header:
                if len(cells) != len(header):
                    warnings.append("Column count mismatch")
                line = " ".join(k + "=" + v for k, v in zip(header, cells))
        for m in pattern.finditer(line):
            name = m[1].lower()
            name = {"recipient": "to", "payer": "from", "utr": "tx"}.get(name, name)
            if name in found and found[name] != m[2]:
                warnings.append("Ambiguous " + name)
            found[name] = m[2]
        for k, exp in [
            ("tx", r"\b(?:TX|UTR|REF)[-_]?\d{2,}\b"),
            ("to", r"\b(?:to|recipient|beneficiary)\s+(AC(?:C)?\d+)\b"),
            ("from", r"\bfrom\s+(AC(?:C)?\d+)\b"),
            ("session", r"\bsession\s+([A-Z]+\d+)\b"),
            ("user", r"\buser\s+([A-Z]+\d+)\b"),
        ]:
            m = re.search(exp, line, re.I)
            if m and k not in found:
                found[k] = m[m.lastindex or 0]
        if item.kind in ("Statement", "Transaction"):
            if "status" not in found:
                states = re.findall(
                    r"\b(settled|pending|failed|reversed)\b", line, re.I
                )
                if len(states) == 1 and not re.search(r"\bnot\s+settled\b", line, re.I):
                    found["status"] = states[0].lower()
            if (
                "disputed" not in found
                and re.search(r"\bdisputed\b", line, re.I)
                and not re.search(r"\bnot\s+disputed\b", line, re.I)
            ):
                found["disputed"] = "true"
        if item.kind == "Authentication":
            if re.search(r"\b(?:successful login|login succeeded)\b", line, re.I):
                found.setdefault("result", "success")
            if re.search(
                r"\b(?:new|unrecognized) device\b", line, re.I
            ) and not re.search(r"\bnot (?:a )?new device", line, re.I):
                found.setdefault("new_device", "true")
        urls = [
            u.rstrip(".,;)") for u in re.findall(r'https?://[^\s<>"\']+', line, re.I)
        ]
        domains = []
        for url in urls:
            try:
                if urlsplit(url).hostname:
                    domains.append(urlsplit(url).hostname)
            except ValueError:
                warnings.append("Malformed URL")
        amounts = []
        for m in money.finditer(line if "currency" not in found else ""):
            unit = (
                m[1] or {"₹": "INR", "$": "USD", "€": "EUR", "£": "GBP"}[m[2]]
            ).upper()
            if not re.fullmatch(
                r"(?:\d{1,14}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?",
                m[3],
            ):
                warnings.append("Ambiguous currency format")
                continue
            amounts.append([unit, m[3].replace(",", "")])
        if (
            not amounts
            and found.get("currency", "").upper() in ["INR", "USD", "GBP", "EUR"]
            and re.fullmatch(r"\d{1,14}(?:\.\d{1,2})?", found.get("amount", ""))
        ):
            amounts.append([found["currency"].upper(), found["amount"]])
        if len(amounts) > 1:
            warnings.append("Multiple amounts on a line")
        times = ts.findall(line)
        utc = None
        if len(times) == 1:
            try:
                dt = datetime.fromisoformat(times[0].replace("Z", "+00:00"))
                if dt.tzinfo:
                    utc = dt.astimezone(timezone.utc).isoformat()
                else:
                    warnings.append("Timezone absent")
            except (ValueError, OverflowError):
                warnings.append("Invalid timestamp")
        elif times:
            warnings.append("Ambiguous time")
        language = (
            concepts(line)
            if item.kind in ("Text", "SMS", "Chat", "Email", "Screenshot")
            else None
        )
        rows.append(
            dict(
                id=key,
                artifact=doc,
                line=lineno,
                kind=item.kind,
                origin="OCR derivative" if item.image else "Text extraction",
                fields=found,
                urls=urls,
                hosts=domains,
                emails=re.findall(r"[\w.+-]+@[\w.-]+\.\w+", line),
                identifiers=re.findall(
                    r"\b(?:TX|ACC?|UTR|REF|EV|UPI)[-_]?[A-Z0-9]*\d[A-Z0-9]*\b",
                    line,
                    re.I,
                ),
                amounts=amounts,
                timestamps=times,
                utc=utc,
                language=language,
                warnings=warnings,
            )
        )
    return rows


def detect(row):
    row = dict(row)
    f = row["fields"]
    tags = set((row["language"] or {}).get("matches", {}))
    alerts = []
    if "negation" not in tags:
        if {"credential", "disclosure"} <= tags:
            alerts.append("Credential request")
        if {"identity check", "suspension"} <= tags and row["hosts"]:
            alerts.append("KYC threat with link")
    if (
        row["kind"] == "Authentication"
        and f.get("result", "").lower() == "success"
        and f.get("new_device", "").lower() == "true"
    ):
        alerts.append("Reported new-device login")
    if (
        row["kind"] in ("Statement", "Transaction")
        and f.get("disputed", "").lower() == "true"
    ):
        alerts.append("Disputed transaction")
    row["signals"] = alerts
    row["rules"] = []
    # A parsed URL alone cannot establish that a host is unverified.
    if row["language"] and ("credential" in tags or "identity check" in tags):
        for n, features in [
            (
                1,
                dict(
                    domain=next(iter(row["hosts"]), None),
                    asks_secret="Credential request" in alerts,
                    verified=None,
                ),
            ),
            (46, dict(unsolicited=None, unverified_link=None)),
        ]:
            if n == 46 and "identity check" not in tags:
                continue
            if n == 1 and "credential" not in tags:
                continue
            trace = []
            value = analyze(n, features, trace)
            row["rules"].append(
                dict(pattern="P-%03d" % n, features=features, trace=trace, value=value)
            )
    return row


def correlate(rows):
    links = []
    conflicts = []
    comparisons = []

    def link(a, b, method, key):
        links.append(dict(source=a["id"], target=b["id"], method=method, key=key))

    for a, b in itertools.combinations(rows, 2):
        x, y = a["fields"], b["fields"]
        if a["language"] and b["language"]:
            comparisons.append(
                dict(
                    left=a["id"], right=b["id"], **compare(a["language"], b["language"])
                )
            )
        if a["warnings"] or b["warnings"]:
            continue
        for domain in sorted(set(a["hosts"]) & set(b["hosts"])):
            link(a, b, "Same host", domain)
        if x.get("tx") and x["tx"] == y.get("tx"):
            link(a, b, "Same transaction", x["tx"])
            for k, l, r in [
                ("recipient", x.get("to"), y.get("to")),
                ("amount", a["amounts"], b["amounts"]),
                ("status", x.get("status"), y.get("status")),
            ]:
                if k == "amount" and l and r:
                    l, r = [
                        (s[0][0], str(Decimal(s[0][1]).normalize())) for s in [l, r]
                    ]
                if l and r and l != r:
                    conflicts.append(
                        dict(
                            tx=x["tx"],
                            field=k,
                            records=[a["id"], b["id"]],
                            values=[l, r],
                        )
                    )
        if (
            x.get("tx")
            and y.get("tx")
            and x["tx"] != y["tx"]
            and x.get("to")
            and x["to"] == y.get("to")
            and a["kind"] in ("Transaction", "Statement")
            and b["kind"] in ("Transaction", "Statement")
        ):
            link(a, b, "Shared recipient", x["to"])
        if x.get("user") and x["user"] == y.get("user"):
            if x.get("session") and x["session"] == y.get("session"):
                link(a, b, "Same user and session", x["session"])
            elif a["language"] or b["language"]:
                link(a, b, "Same user", x["user"])
    return dict(rows=rows, links=links, conflicts=conflicts, comparisons=comparisons)


def chronology(bundle):
    index = {x["id"]: x for x in bundle["rows"]}
    bundle["timeline"] = sorted(
        [
            dict(id=r["id"], at=r["utc"], kind=r["kind"])
            for r in index.values()
            if r["utc"]
        ],
        key=lambda r: r["at"],
    )
    bundle["undated"] = [r["id"] for r in index.values() if not r["utc"]]
    graph = nx.DiGraph()
    for edge in bundle["links"]:
        a, b = [index[edge[k]] for k in ("source", "target")]
        if not a["utc"] or not b["utc"] or a["utc"] == b["utc"]:
            continue
        if b["utc"] < a["utc"]:
            a, b = b, a
        if (
            edge["method"] == "Same user and session"
            and a["kind"] == "Authentication"
            and a["fields"].get("result", "").lower() == "success"
            and b["kind"] in ("Statement", "Transaction")
        ) or (
            edge["method"] == "Same user"
            and a["language"]
            and b["kind"] == "Authentication"
        ):
            graph.add_edge(a["id"], b["id"], basis=edge["method"], key=edge["key"])
    bundle["ordered"] = [
        dict(source=s, target=t, **attrs) for s, t, attrs in graph.edges(data=True)
    ]
    return bundle, graph, index


def trace(bundle, graph, index):
    transactions = {}
    pending = []
    for r in index.values():
        if r["kind"] not in ("Transaction", "Statement"):
            continue
        tx = r["fields"].get("tx")
        if tx:
            transactions.setdefault(tx, []).append(r)
        else:
            pending.append(r["id"])
    cases = []
    totals = {}
    for tx, group in transactions.items():
        item = group[0]
        f = item["fields"]
        paths = (
            nx.single_source_shortest_path(graph.reverse(copy=False), item["id"])
            if item["id"] in graph
            else {}
        )
        conflict = [v for v in bundle["conflicts"] if v["tx"] == tx]
        inconsistent = any(
            any(
                r["fields"].get(k) != f.get(k)
                for k in ("user", "session", "from", "to", "status", "disputed")
            )
            or r["amounts"] != item["amounts"]
            for r in group[1:]
        )
        if inconsistent:
            conflict.append(
                dict(
                    tx=tx,
                    field="Conflicting transaction rows",
                    records=[x["id"] for x in group],
                )
            )
        eligible = (
            not inconsistent
            and not any(x["warnings"] for x in group)
            and len(item["amounts"]) == 1
            and f.get("status", "").lower() == "settled"
            and f.get("disputed", "").lower() == "true"
        )
        impact = None
        if eligible:
            unit, amount = item["amounts"][0]
            totals[unit] = totals.get(unit, Decimal(0)) + Decimal(amount)
            impact = unit + " " + amount
        cases.append(
            dict(
                tx=tx,
                record=item["id"],
                related=[x["id"] for x in group],
                observed=f,
                trigger=item["signals"],
                paths=[path for path in paths.values() if len(path) > 1],
                conflicts=conflict,
                reportedExposure=impact,
                qualification=(
                    "One stated settled dispute per ID"
                    if eligible
                    else "Excluded from disputed exposure"
                ),
                links=[
                    e
                    for e in bundle["links"]
                    if item["id"] in (e["source"], e["target"])
                ],
            )
        )
    fan = {}
    for c in cases:
        f = c["observed"]
        if c["reportedExposure"] and f.get("to") and f.get("from"):
            fan.setdefault(f["to"], []).append((f["from"], c["record"]))
    bundle["fanIn"] = []
    for account, records in fan.items():
        inputs = dict(recipient=account, payers=",".join(a for a, k in records))
        bundle["fanIn"].append(
            dict(
                pattern="P-077",
                inputs=inputs,
                records=[k for a, k in records],
                result=analyze(77, inputs, []),
            )
        )
    bundle.update(
        incidents=cases,
        unresolvedRecords=pending,
        reportedTotals={k: str(v) for k, v in totals.items()},
    )
    return bundle


def weigh(bundle):
    records = {r["id"]: r for r in bundle["rows"]}
    for case in bundle["incidents"]:
        paths = case["paths"]
        disputed = "Disputed transaction" in case["trigger"]
        same = [p[1] for p in paths if len(p) == 2]
        unusual = [
            k for k in same if "Reported new-device login" in records[k]["signals"]
        ]
        lures = sorted(
            {
                p[-1]
                for p in paths
                if len(p) == 3 and records[p[-1]]["signals"] and p[1] in unusual
            }
        )
        other = [e for e in case["links"] if e["method"] == "Shared recipient"]
        case["factors"] = dict(
            sessionRecords=same,
            newDeviceReports=unusual,
            precedingRequests=lures,
            sharedRecipientLeads=other,
        )
        case["immediate"] = (
            "A successful session precedes this disputed posting. Who initiated it is unknown."
            if same and disputed
            else "No verified initiating action"
        )
        case["mechanism"] = (
            "Credential solicitation followed by an anomalous session is plausible."
            if lures and disputed
            else "Origin unresolved"
        )
        case["hypotheses"] = [
            dict(
                name="Credential misuse",
                weight=(
                    "Corroborating sequence"
                    if lures and disputed
                    else "Limited context" if unusual or lures else "Insufficient"
                ),
                support=[*lures, *unusual],
                reason=(
                    "Earlier request and same-user login precede a disputed posting linked by session."
                    if lures and disputed
                    else "No complete request, anomalous session and dispute sequence."
                ),
                limit="Exposure does not prove a click, credential disclosure or operator identity.",
            ),
            dict(
                name="Customer-authorized payment",
                weight="Contested" if disputed else "Compatible, unconfirmed",
                support=same,
                reason=(
                    "A successful session can belong to the customer."
                    if same
                    else "No linked session resolves intent."
                ),
                limit=(
                    "A dispute challenges consent."
                    if disputed
                    else "Absence of a dispute cannot establish consent."
                ),
            ),
            dict(
                name="Record or capture error",
                weight=(
                    "Direct conflict" if case["conflicts"] else "No recorded conflict"
                ),
                support=case["conflicts"],
                reason=(
                    "Conflicting records require reconciliation."
                    if case["conflicts"]
                    else "No disagreeing paired values found."
                ),
                limit="A discrepancy alone cannot identify which record is wrong.",
            ),
            dict(
                name="Shared payment processor",
                weight="Context only" if other else "No linked recipient",
                support=other,
                reason=(
                    "A repeated destination can be a merchant or aggregator."
                    if other
                    else "No distinct transaction connected by destination."
                ),
                limit="Recipient ownership and invoices remain unverified.",
            ),
        ]
    return bundle


def recommend(bundle):
    for c in bundle["incidents"]:
        h = c["hypotheses"]
        gaps = []
        if h[2]["weight"] == "Direct conflict":
            gaps.append(
                "Reconcile the disputed fields against the authorized transaction reference for "
                + c["tx"]
                + "."
            )
        if c["trigger"]:
            gaps.append(
                "Request scoped device binding and payment approval evidence."
                if c["factors"]["sessionRecords"]
                else "Obtain the scoped session identifier and settlement time."
            )
        if h[0]["weight"] == "Corroborating sequence":
            gaps.append(
                "Check consented link-open and challenge events before attributing credential exposure."
            )
        if h[3]["support"]:
            gaps.append(
                "Verify processor ownership and merchant invoices before linking incidents."
            )
        c["next"] = gaps or [
            "No escalation on supplied facts. Retain only the scoped record."
        ]
    return bundle


@api.post("/investigate")
def investigate(s: Submission):
    if sum(len(x.image) for x in s.items) > 12000000:
        raise HTTPException(422, "Image batch exceeds local limit")
    rows = []
    integrity = []
    notes = []
    for i, item in enumerate(s.items, 1):
        doc = "E" + str(i).zfill(2)
        if not item.image and not item.text.strip():
            raise HTTPException(422, "Empty evidence " + doc)
        data = binary(item)
        integrity.append(
            dict(
                id=doc,
                sha256=digest(data),
                length=len(data),
                reference=item.reference,
                scope="Image bytes" if item.image else "UTF-8 text",
                textHash=digest(item.text.encode()),
            )
        )
        if item.manual:
            notes.append(dict(id=doc, manual=item.manual))
        rows.extend(extract(item, doc))
    if len(rows) > 100:
        raise HTTPException(422, "Limit the batch to 100 evidence lines.")
    detected = [detect(r) for r in rows]
    linked = correlate(detected)
    ordered, graph, index = chronology(linked)
    traced = trace(ordered, graph, index)
    evaluated = weigh(traced)
    result = recommend(evaluated)
    for record in integrity:
        record["usedBy"] = [
            c["tx"]
            for c in result["incidents"]
            if any(
                k.startswith(record["id"] + ".")
                for k in [
                    *c["related"],
                    *(v for path in c["paths"] for v in path),
                    *(v for x in c["conflicts"] for v in x["records"]),
                ]
            )
        ]
        record["state"] = (
            "No reference"
            if not record["reference"]
            else (
                "Match"
                if record["reference"].lower() == record["sha256"]
                else "Mismatch"
            )
        )
    result.update(
        integrity=integrity,
        manual=notes,
        extracted=rows,
        signals=[
            dict(record=r["id"], alerts=r["signals"], evaluations=r["rules"])
            for r in detected
        ],
        paths=[
            {
                k: c[k]
                for k in ["tx", "record", "paths", "reportedExposure", "qualification"]
            }
            for c in result["incidents"]
        ],
        assessment=[
            {k: c[k] for k in ["tx", "hypotheses", "immediate", "mechanism", "factors"]}
            for c in result["incidents"]
        ],
        requests=[dict(tx=c["tx"], ordered=c["next"]) for c in result["incidents"]],
    )
    result["stages"] = [
        dict(name=name, output=keys, method=method)
        for name, keys, method in [
            (
                "Extract",
                ["extracted"],
                "Identify labeled fields, ISO timestamps, identifiers, currency strings and bilingual concepts. Manual notes are excluded.",
            ),
            (
                "Detect",
                ["signals"],
                "Detect affirmative credential requests, linked KYC threats, recorded device flags and disputes.",
            ),
            (
                "Correlate",
                ["links", "comparisons", "conflicts"],
                "Join exact keys. Keep lexical overlap separate from identity.",
            ),
            (
                "Order",
                ["timeline", "ordered", "undated"],
                "Convert explicit offsets to UTC. Only earlier, linked events can precede a transfer.",
            ),
            (
                "Trace",
                ["paths", "fanIn", "reportedTotals"],
                "Traverse reversed admissible edges and deduplicate settled dispute amounts by transaction ID.",
            ),
            (
                "Evaluate",
                ["assessment"],
                "Compare support and challenges using ordinal evidence roles. No probabilities.",
            ),
            (
                "Recommend",
                ["requests"],
                "Prioritize unresolved record conflicts, then authorization and provenance gaps.",
            ),
            (
                "Verify",
                ["integrity"],
                "Bind referenced artifacts to traced transactions and compare intake hashes with supplied references.",
            ),
        ]
    ]
    for record in integrity:
        record["pendingChecks"] = [
            c["next"][0] for c in result["incidents"] if c["tx"] in record["usedBy"]
        ]
    for case in result["incidents"]:
        case["integrityExceptions"] = [
            v["id"]
            for v in integrity
            if case["tx"] in v["usedBy"] and v["state"] == "Mismatch"
        ]
    return result
