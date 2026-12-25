from datetime import date, time
from urllib.parse import urlsplit
from hashlib import sha256
from decimal import Decimal
import networkx as nx
import re

# Conjunctions, ! for explicit false, = for categories, + for positive amounts.
rules = """domain? asks_secret !verified
channel=call asks_secret
expected=receive actual=pay
source=unknown !signer_verified
disputed atm_inspection=skimmer_reported
remote_control financial_context
sim_change !customer_authorized disputed_tx
source=search_result !official_match
qr_payload=upi_pay expected=receive
claims_friend !verified_identity asks_payment
public_usb device_security_alert
prize_unexpected advance_fee+
offer=job mandatory_fee+ !employer_verified
offer=commission receive_for_other onward_transfer_requested
offer=loan advance_fee+ !lender_verified
unsolicited claims_financial_benefit asks_payment
asks_otp context=third_party_call
claimed_lender? !association_verified
guaranteed_return recruitment_required
trusted_reference issuer_ref~doc_issuer
offer=annual_fee_waiver asks_secret
claimed_account_owner~verified_owner
sender_domain? claimed_org? !domain_verified
channel=messenger new_profile payment_requested
loan_reported !owner_authorized
offer=online_betting withdrawal_disputed extra_fee_requested
offer=free_vaccine payment_requested !provider_verified
offer=medical_test !payment_link_verified unsolicited
offer=welfare_benefit registration_fee+ !agency_verified
earnings_depend_on_recruits entry_fee+
offer=remote_task pay_to_unlock_earnings
paid delivery_disputed merchant_unverified
network=public_wifi security_alert disputed_login
offer=free unexpected_charge+
offer=low_interest_loan !lender_verified fee_requested
offer=card_activation third_party asks_secret
offer=limit_increase asks_secret
offer=id_verification unverified_request asks_full_id
offer=callback number_supplied_by_message !verified
offer=discount !recipient_matches_merchant
offer=donation claimed_org? !recipient_verified
overdraft_created !consent
collection_threat !lender_verified
card_shared disputed_payment
sweep_reported !authorized
unsolicited unverified_link
claim=government_contract deposit_required !verified
claim=unexpected_remittance processing_fee !verified
claimed_org=RBI freeze_threat asks_secret
-
authenticated user_reports_deception
claim=family_emergency !identity_confirmed payment_requested
registry_status=revoked
-
issued_merchant~presented_merchant
!setting_enabled transaction_attempt
attempt_amount>configured_limit
settled_tx alert_log=missing registered
ledger=success !cash_dispense device_log_verified
-
complaint~verified_record contradiction
journal=success !cash_present_record
claim_owner~verified_owner debt_reported
card_transaction_region~verified_user_region overlap
settled_amount>available_credit !exception_record
history_activity=inactive new_activity=unusual history_available""".splitlines()


def check(expr, o):
    k, op, b = re.fullmatch(r"(!?\w+)([?+=~>]?)((?:\w+)?)", expr).groups()
    v = o.get(k.lstrip("!"))
    if v is None or v == "":
        return None
    if op == "?":
        return True
    if op == "=":
        return v == b
    if op == "+":
        return v > 0
    if op in ("~", ">"):
        if o.get(b) is None:
            return None
        return v != o[b] if op == "~" else v > o[b]
    if type(v) != bool:
        raise ValueError(k)
    return v == (not k.startswith("!"))


def analyze(n, o, trace):
    def out(decision, **values):
        return dict(decision=decision, **values)

    def need(*keys):
        if any(o.get(k) in (None, "") for k in keys):
            raise ValueError(", ".join(keys))
        return [o[k] for k in keys]

    def graph(edges, **data):
        g = nx.DiGraph(edges)
        return out(
            "Observed links • analyst review", edges=list(g.edges), nodes=len(g), **data
        )

    def hold(reason):
        trace.append(dict(stage="Consistency gate", reason=reason))
        return out("Review conflicting evidence", abstained=True, reason=reason)

    if n == 1 and o.get("domain"):
        host = o["domain"].lower().rstrip(".")
        if not re.fullmatch(r"(?:[a-z0-9-]+\.)+[a-z]{2,}", host):
            return hold("Malformed or unsupported host. Verify the original message.")
    if (
        n == 4
        and o.get("source") == "verified_store"
        and o.get("signer_verified") is False
    ):
        return hold("Store provenance cannot override an unverified signer.")
    if (
        n == 8
        and o.get("source") == "official_app"
        and o.get("official_match") is False
    ):
        return hold("Claimed official channel conflicts with directory comparison.")
    if (
        n == 17
        and o.get("asks_otp")
        and o.get("context") == "official_self_entered_flow"
    ):
        return hold("Reconcile a disclosure request with an asserted self-entry flow.")
    if n == 43 and o.get("collection_threat") and o.get("lender_verified"):
        return hold("A verified lender does not exclude a collection threat.")
    if n == 46 and o.get("link_missing") and o.get("unverified_link"):
        return hold("A missing link cannot be inspected.")
    if n == 57 and any(
        o.get(k) is not None and o[k] < 0
        for k in ("configured_limit", "attempt_amount")
    ):
        return hold("Amounts and ceilings must be nonnegative.")
    if n == 61 and all(
        o.get(k) is not None for k in ("complaint", "verified_record", "contradiction")
    ):
        if (o["complaint"] != o["verified_record"]) != o["contradiction"]:
            return hold("Derived record comparison contradicts supplied flag.")
    if n == 74 and o.get("approval") == "approved" and o.get("opted_in") is False:
        return hold("Approval without opt-in requires verification.")
    if n == 91 and o.get("contradictions") not in (None, "none"):
        return hold("Resolve the reported contradiction before ranking.")
    if n == 104 and o.get("exists") and not o.get("reference"):
        return hold("No reference supplied for the existence claim.")

    if n in (53, 72, 78, 81):
        key = {
            53: "lookup_authorized",
            72: "authorized",
            78: "ledger_authorized",
            81: "authorized",
        }[n]
        if o.get(key) is not True:
            return out("Access withheld")
    if n == 50:
        d = o["domain"].lower().rstrip(".")
        if d != "rbi.org.in" and not d.endswith(".rbi.org.in"):
            return out("Domain mismatch", action="Warning")
        return out(
            (
                "Domain aligned"
                if o.get("authenticated") is True
                else "Authentication unresolved"
            ),
            action=(
                "Verify independently"
                if o.get("authenticated") is True
                else "Inspect headers"
            ),
        )
    if n == 54:
        a, b, c, d = need(
            "submitted_payee", "confirmed_payee", "confirmed_amount", "presented_amount"
        )
        return out("Mismatch" if a != b or c != d else "Aligned")
    if n == 60:
        a, b, c = need("transaction_time", "block_time", "block_confirmed")
        return out(
            "Post-block activity"
            if c and time.fromisoformat(a) > time.fromisoformat(b)
            else "No confirmed breach"
        )
    if n <= 66:
        checks = {k: check(k, o) for k in rules[n - 1].split()}
        trace.append(dict(predicates=checks))
        if o.get("context") == "truncated_message" or o.get("fee_unknown") is True:
            return out("Insufficient evidence")
        if n == 1 and o.get("asks_secret") and not o.get("domain"):
            return out("Secret warning • unknown host")
        if n == 32 and o.get("delivered"):
            return out("No match")
        return out(
            "No match"
            if False in checks.values()
            else "Insufficient evidence" if None in checks.values() else "Review signal"
        )
    if n in (67, 68, 69):
        a, b = need(
            ["baseline", "historical_median", "historical_distinct"][n - 67],
            "new_distinct" if n == 69 else "observed",
        )
        if a <= 0:
            raise ValueError("baseline")
        return out(
            "Review deviation" if b / a >= 2 else "Below experimental threshold",
            ratio=b / a,
            experimental_multiple=2,
        )
    if n == 70:
        days = (
            date.fromisoformat(o["as_of"]) - date.fromisoformat(o["account_opened"])
        ).days
        if days < 0:
            raise ValueError("dates")
        return out("Tenure only", days=days)
    if n == 71:
        a, b, v = need("balance_before", "balance_after", "verified")
        return out("Balance change", delta=b - a) if v else out("Unverified")
    if n == 72:
        return out(
            "Registry lead" if o["registry_match"] else "No match",
            source="Synthetic registry observation",
            account=o["account_token"],
            clearance=False,
        )
    if n == 73:
        kind, a, e = need("payment_kind", "amount", "exempt")
        w = o.get("whitelisted")
        if not e and kind == "APP" and a > 10000 and w is None:
            raise ValueError("whitelist")
        return out(
            "Simulation exempt"
            if e or w or kind != "APP"
            else (
                "Boundary unresolved"
                if a == 10000
                else (
                    "Simulated pause • cancellation available"
                    if a > 10000
                    else "Below proposal"
                )
            )
        )
    if n == 74:
        return out(
            "Simulate approval request"
            if all(need("eligible", "high_value", "opted_in"))
            and o.get("approval") == "pending"
            else "No request"
        )
    if n == 75:
        return out(
            "Simulated exception"
            if all(need("annual_credit_exceeds_config", "account_eligible"))
            else "No exception"
        )
    if n == 76:
        return out(
            "No request"
            if not o["kill_switch_requested"]
            else (
                "Simulate provider request"
                if need("provider_control_available")[0]
                else "Contact provider • status unchanged"
            )
        )
    if n in (77, 78):
        center, links = need(
            *(("recipient", "payers") if n == 77 else ("account", "recipients"))
        )
        peers = sorted(set(s.strip() for s in links.split(",") if s.strip()))
        if not peers:
            return hold("No usable counterparties.")
        return graph(
            [(p, center) if n == 77 else (center, p) for p in peers],
            distinct=len(peers),
        )
    if n == 79:
        a, b = need("from", "to")
        if o.get("direction") not in ("debit", "credit_to_" + b):
            raise ValueError("direction")
        return graph([(a, b)], amount=o["amount"])
    if n in (80, 83):
        edges = [
            s.split("-") for s in o["edges" if n == 80 else "case_edges"].split(",")
        ]
        if any(len(e) != 2 or not all(e) for e in edges):
            raise ValueError("edge")
        g = nx.Graph(edges)
        if (
            n == 83
            and o.get("direct_A_C_support") is not None
            and g.has_edge("A", "C") != o["direct_A_C_support"]
        ):
            return out("Conflicting observations", abstained=True)
        if n == 80:
            return graph(
                edges,
                verified=o["source_verified"],
                bridges=(
                    sorted(nx.articulation_points(g)) if o["source_verified"] else []
                ),
            )
        return graph(
            edges,
            direct_support=o.get("direct_A_C_support"),
            unlinked=sorted(tuple(sorted(pair)) for pair in nx.non_edges(g)),
            automatic_merge=False,
        )
    if n == 81:
        path = [x.split("@") for x in o["edges"].split(",")]
        edges = [x.split(">") for x, t in path]
        times = [time.fromisoformat(t) for x, t in path]
        return graph(
            edges,
            timeline=[t for x, t in path],
            chronological=times == sorted(times)
            and all(a[1] == b[0] for a, b in zip(edges, edges[1:])),
            same_funds="Unproven",
        )
    if n == 82:
        totals = {}
        excluded = []
        for k, s in o.items():
            currency, a = s.split(":")
            if currency not in ("INR", "USD"):
                excluded.append(k)
                continue
            if not re.fullmatch(r"\d{1,14}(?:\.\d{1,2})?", a):
                raise ValueError("amount")
            totals[currency] = totals.get(currency, Decimal(0)) + Decimal(a)
        return out(
            "Currency ledger",
            totals={k: str(v) for k, v in totals.items()},
            excluded=excluded,
        )
    if n == 84:
        a, b = [urlsplit(v) for v in need("url1", "url2")]
        if not a.hostname or not b.hostname:
            raise ValueError("URL")
        return out(
            "Same URL"
            if a._replace(netloc=a.netloc.lower())
            == b._replace(netloc=b.netloc.lower())
            else "Host only" if a.hostname == b.hostname else "Different hosts"
        )
    if n == 85:
        a, b = [v.lower() for v in need("domain1", "domain2")]
        if any(" " in d for d in (a, b)):
            return out("Invalid host")
        return out(
            (
                "Same host"
                if a == b
                else (
                    "Possible confusable"
                    if a == b.translate(str.maketrans("аое", "aoe"))
                    else "Distinct"
                )
            ),
            idna=[d.encode("idna").decode() for d in (a, b)],
        )
    if n == 86:
        return out(
            "Reassigned"
            if o.get("ownership_changed")
            else (
                "Verified period"
                if o.get("ownership_verified_same") and o["period1"] == o["period2"]
                else "Verify ownership period"
            )
        )
    if n == 87:
        a, b, s = need("recipient1", "recipient2", "image_similarity")
        return out(
            (
                "Possible shared template"
                if a != b and s == "high"
                else "No divergent template lead"
            ),
            merge=False,
        )
    if n == 88:
        return out(
            "Weak signal"
            if need("brand_prevalence")[0] == "high" or not o["other_match"]
            else "Review corroboration"
        )
    if n == 89:
        a, b = need("ocr_recipient", "verified_bank_recipient")
        return out("Conflict" if a != b else "Aligned", preferred=b, ocr=a)
    if n == 90:
        if o.get("parent2") == o["artifact1"]:
            return graph([(o["artifact1"], o["artifact2"])], independent=False)
        return out("Independent" if o.get("independent_capture") else "Unresolved")
    if n == 91:
        a, b = need("support_same", "support_toolkit")
        return out(
            "Tie • abstain"
            if a == b
            else (
                "Review lead"
                if a == "dominant" and o.get("independent_corroboration")
                else "Abstain"
            )
        )
    if n == 92:
        s, w = need("support_source", "withdrawn_for_error")
        return out("Recomputed support", before=[s], after=[] if w else [s])
    if n == 93:
        if not o.get("both_eligible"):
            return out("Eligibility unresolved", ranked=[])
        candidates = [v.strip() for v in o["candidates"].split(",")]
        useful = [k for k in candidates if o.get(k + "_discriminates") is True]
        if len(useful) > 1:
            return out("Unresolved utility tie", ranked=[], tied=sorted(useful))
        return out(
            "Discriminating evidence",
            ranked=[
                k for k in o["candidates"].split(",") if o.get(k + "_discriminates")
            ],
        )
    if n == 94:
        return out(
            "Eligible options",
            ranked=[
                k
                for k in ("receipt", "url")
                if o.get(k + "_available") and o.get(k + "_eligible")
            ],
        )
    if n == 95:
        return out(
            "Suppress duplicate"
            if o["already_received"] and o.get("new_version_needed") is False
            else (
                "Request"
                if not o["already_received"] and o.get("eligible")
                else "Review version"
            )
        )
    if n == 96:
        if o.get("privacy_cost_unknown") or o.get("both_eligible") is False:
            return out("Hold")
        values = {"higher": 2, "equal": 1, "lower": 0}
        scopes = {"narrow": 1, "broad": 0}
        scores = {
            k: (values[o[k + "_utility"]], scopes.get(o.get(k + "_scope"), -1))
            for k in ("receipt", "statement")
        }
        trace.append(dict(stage="Rank", utility_then_minimization=scores))
        if scores["receipt"] == scores["statement"]:
            return out("Review")
        if scores["receipt"][0] == scores["statement"][0] and any(
            v[1] < 0 for v in scores.values()
        ):
            return out("Hold")
        return out(max(scores, key=scores.get).title())
    if n == 97:
        return out(
            "Expired"
            if date.fromisoformat(o["request_date"])
            > date.fromisoformat(o["consent_end"])
            else "Time valid • check scope"
        )
    if n == 98:
        a, b = [
            sha256(v.encode()).hexdigest()
            for v in need("original_text", "candidate_text")
        ]
        trace.append(dict(algorithm="SHA-256 UTF-8", original=a, candidate=b))
        return out(
            "Equal bytes" if a == b else "Different bytes", original=a, candidate=b
        )
    if n == 99:
        events = o["events"].split(",")
        return out(
            (
                "Transfer gap"
                if "transferred" in events
                and o.get("actor_for_transfer") in (None, "missing")
                else "Observed custody only"
            ),
            timeline=events,
        )
    if n == 100:
        a, b = need("manifest_hash", "exported_hash")
        return out("Reference equal" if a == b else "Reference mismatch")
    if n == 101:
        if o.get("input_type") != "message":
            return out("Quarantine", action="Review before release")
        safe = {k: v for k, v in o.items() if k in ("input_type", "contains_test_otp")}
        if o["contains_test_otp"]:
            safe["placeholder"] = "[REDACTED]"
        return out("Masked" if o["contains_test_otp"] else "Clear", display=safe)
    if n in (102, 103):
        a, b = (
            ("assigned_case", "requested_case")
            if n == 102
            else ("tenant", "query_matches")
        )
        return out(
            "Scoped access"
            if o.get(a) and o[a] == o.get(b) and o.get("grant") is True
            else "Denied"
        )
    if n == 104:
        return (
            out(
                "Review citation",
                reference=o["reference"],
                claim=o["report_claim"],
                certainty="Unassessed",
            )
            if o.get("exists") and o.get("reference")
            else out("Block claim", review=True)
        )
    if n == 105:
        return out(
            (
                "Internal lead"
                if o.get("reviewer_decision") == "approved_for_internal_lead"
                and o.get("publish_requested") is False
                and ("reviewer_role" not in o or o["reviewer_role"] == "reviewer")
                else "Publication blocked"
            ),
            published=False,
        )
    if n == 106:
        key, replay = need("event_id", "replayed")
        # Isolated event registry. Replay fixtures stipulate a prior registration.
        registry = {key: "case/" + key} if replay else {}
        trace.append(dict(registry_before=len(registry), event=key))
        if key in registry and not need("payload_same")[0]:
            return out("Conflict", writes=0)
        before = len(registry)
        ref = registry.setdefault(key, "case/" + key)
        return out(
            "Reuse" if before else "Create",
            simulation_key=ref,
            writes=len(registry) - before,
        )
    raise NotImplementedError
