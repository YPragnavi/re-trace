"""Independent observation changes. No scenario type, expected text or verdict is consumed."""

# Each pair defines a comparison just outside and inside a condition.
pairs = {
    1: ({"verified": False}, {"asks_secret": True, "verified": False}),
    4: (
        {"source": "unknown", "signer_verified": True},
        {"source": "unknown", "signer_verified": False},
    ),
    5: (
        {"disputed": True, "atm_inspection": "clear"},
        {"disputed": True, "atm_inspection": "skimmer_reported"},
    ),
    6: (
        {"remote_control": True, "financial_context": False},
        {"remote_control": True, "financial_context": True},
    ),
    7: (
        {"customer_authorized": False, "disputed_tx": False},
        {"customer_authorized": False, "disputed_tx": True},
    ),
    8: (
        {"source": "search_result", "official_match": True},
        {"source": "search_result", "official_match": False},
    ),
    10: (
        {"claims_friend": True, "verified_identity": False, "asks_payment": False},
        {"claims_friend": True, "verified_identity": False, "asks_payment": True},
    ),
    12: (
        {"prize_unexpected": True, "advance_fee": 0, "verified": False},
        {"prize_unexpected": True, "advance_fee": 1, "verified": False},
    ),
    13: (
        {"employer_verified": False, "mandatory_fee": 0},
        {"employer_verified": False, "mandatory_fee": 1},
    ),
    14: (
        {
            "offer": "commission",
            "receive_for_other": True,
            "onward_transfer_requested": False,
        },
        {
            "offer": "commission",
            "receive_for_other": True,
            "onward_transfer_requested": True,
        },
    ),
    16: (
        {"claims_financial_benefit": True, "asks_payment": False},
        {"claims_financial_benefit": True, "asks_payment": True},
    ),
    17: (
        {"asks_otp": False, "context": "third_party_call"},
        {"asks_otp": True, "context": "third_party_call"},
    ),
    18: ({"association_verified": True}, {"association_verified": False}),
    19: (
        {"guaranteed_return": True, "recruitment_required": False},
        {"guaranteed_return": True, "recruitment_required": True},
    ),
    20: (
        {"issuer_ref": "I2", "trusted_reference": True},
        {"issuer_ref": "I9", "trusted_reference": True},
    ),
    22: ({"verified_owner": "A"}, {"verified_owner": "U3"}),
    23: (
        {"sender_domain": "notice.example", "domain_verified": True},
        {"sender_domain": "notice.example", "domain_verified": False},
    ),
    26: (
        {
            "offer": "online_betting",
            "withdrawal_disputed": True,
            "extra_fee_requested": False,
        },
        {
            "offer": "online_betting",
            "withdrawal_disputed": True,
            "extra_fee_requested": True,
        },
    ),
    27: (
        {"payment_requested": True, "provider_verified": True},
        {"payment_requested": True, "provider_verified": False},
    ),
    29: (
        {"agency_verified": False, "registration_fee": 0},
        {"agency_verified": False, "registration_fee": 1},
    ),
    30: (
        {"earnings_depend_on_recruits": True, "entry_fee": 0},
        {"earnings_depend_on_recruits": True, "entry_fee": 1},
    ),
    33: (
        {"security_alert": True, "disputed_login": False},
        {"security_alert": True, "disputed_login": True},
    ),
    43: (
        {"collection_threat": False, "lender_verified": False},
        {"collection_threat": True, "lender_verified": False},
    ),
    44: (
        {"card_shared": True, "disputed_payment": False},
        {"card_shared": True, "disputed_payment": True},
    ),
    46: (
        {"unsolicited": True, "unverified_link": False, "link_missing": False},
        {"unsolicited": True, "unverified_link": True, "link_missing": False},
    ),
    47: (
        {"verified": False, "deposit_required": False},
        {"verified": False, "deposit_required": True},
    ),
    48: (
        {"claim": "unexpected_remittance", "verified": False, "processing_fee": False},
        {"claim": "unexpected_remittance", "verified": False, "processing_fee": True},
    ),
    55: (
        {"issued_merchant": "M9", "presented_merchant": "M9"},
        {"issued_merchant": "M9", "presented_merchant": "M8"},
    ),
    57: ({"configured_limit": 6000}, {"configured_limit": 5999}),
    61: (
        {"verified_record": "unknown_user", "contradiction": False},
        {"verified_record": "confirmed_user", "contradiction": True},
    ),
    62: (
        {"journal": "success", "cash_present_record": True},
        {"journal": "success", "cash_present_record": False},
    ),
    63: (
        {"verified_owner": "U1", "debt_reported": True},
        {"verified_owner": "U9", "debt_reported": True},
    ),
    64: (
        {"verified_user_region": "R2", "overlap": True},
        {"verified_user_region": "R8", "overlap": True},
    ),
    66: (
        {"history_activity": "inactive", "new_activity": "typical"},
        {"history_activity": "inactive", "new_activity": "unusual"},
    ),
    74: (
        {"eligible": True, "opted_in": False, "approval": "pending"},
        {"eligible": True, "opted_in": True, "approval": "pending"},
    ),
    77: (
        {"payers": "X,X", "independent_reports": True},
        {"payers": "X,Y", "independent_reports": True},
    ),
    86: (
        {
            "ownership_changed": False,
            "period1": "2025",
            "period2": "2025",
            "ownership_verified_same": True,
        },
        {
            "ownership_changed": True,
            "period1": "2025",
            "period2": "2026",
            "ownership_verified_same": False,
        },
    ),
    91: (
        {"support_same": "equal", "support_toolkit": "equal"},
        {
            "support_same": "dominant",
            "support_toolkit": "weak",
            "independent_corroboration": True,
        },
    ),
    93: (
        {
            "both_eligible": True,
            "receipt_discriminates": False,
            "url_discriminates": True,
        },
        {
            "both_eligible": True,
            "receipt_discriminates": True,
            "url_discriminates": False,
        },
    ),
    94: (
        {"url_available": True, "url_eligible": False},
        {"url_available": True, "url_eligible": True},
    ),
    101: (
        {"input_type": "message", "contains_test_otp": False},
        {"input_type": "message", "contains_test_otp": True},
    ),
    102: (
        {"assigned_case": "C", "requested_case": "D", "grant": True},
        {"assigned_case": "C", "requested_case": "C", "grant": True},
    ),
    103: (
        {"tenant": "T3", "query_matches": "T4", "grant": True},
        {"tenant": "T3", "query_matches": "T3", "grant": True},
    ),
    104: ({"reference": "EV8", "exists": False}, {"reference": "EV8", "exists": True}),
    105: (
        {
            "reviewer_decision": "approved_for_internal_lead",
            "publish_requested": True,
            "reviewer_role": "reviewer",
        },
        {
            "reviewer_decision": "approved_for_internal_lead",
            "publish_requested": False,
            "reviewer_role": "reviewer",
        },
    ),
}
conflicts = {
    1: {"domain": "bad host", "asks_secret": True, "verified": False},
    4: {"source": "verified_store", "signer_verified": False},
    8: {"source": "official_app", "official_match": False},
    17: {"context": "official_self_entered_flow", "asks_otp": True},
    43: {"collection_threat": True, "lender_verified": True},
    46: {"link_missing": True, "unverified_link": True, "unsolicited": True},
    57: {"configured_limit": -1},
    61: {"verified_record": "confirmed_user", "contradiction": False},
    74: {"eligible": True, "approval": "approved", "opted_in": False},
    77: {"payers": ", ,"},
    86: {"ownership_changed": True, "ownership_verified_same": True},
    91: {
        "support_same": "dominant",
        "support_toolkit": "weak",
        "independent_corroboration": True,
        "contradictions": "material",
    },
    93: {
        "both_eligible": True,
        "url_discriminates": True,
        "receipt_discriminates": True,
    },
    94: {
        "receipt_available": True,
        "receipt_eligible": False,
        "receipt_highest_value": True,
        "url_available": True,
        "url_eligible": True,
    },
    101: {"input_type": "image", "ocr_secret_confidence": "high"},
    102: {"requested_case": "B", "assigned_case": "A", "grant": True},
    103: {"query_matches": "T2", "tenant": "T1", "grant": True},
    104: {"reference": None, "exists": True},
    105: {
        "reviewer_role": "unknown",
        "reviewer_decision": "approved_for_internal_lead",
        "publish_requested": False,
    },
}


def probes(f):
    pid = f.get("pattern_id", "")
    if not pid.startswith("P-"):
        return
    n = int(pid[2:])
    if n not in pairs:
        return
    a, b = pairs[n]
    changes = [("Boundary A", a), ("Boundary B", b)]
    if n in conflicts:
        changes.append(("Conflict or invalid evidence", conflicts[n]))
    if n == 57:
        changes.append(("Below limit", {"configured_limit": 6001}))
    for name, delta in changes:
        yield name, delta, {**f, "observations": {**f["observations"], **delta}}
