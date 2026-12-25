import { empty, api, artifact, analyze, Inquiry } from "./inquiries";
export const same = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
export const friendly = (k: string) =>
  (
    ({
      asks_secret: "Requests sensitive credentials",
      verified: "Verified source",
      historical_median: "Historical median",
      scenario_text: "Incident narrative",
      observed: "Observed value",
    }) as any
  )[k] || k.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export const view = (x: any): string =>
  x == null
    ? "Unavailable"
    : typeof x === "boolean"
      ? x
        ? "Yes"
        : "No"
      : Array.isArray(x)
        ? x.map(view).join(" · ")
        : typeof x === "object"
          ? Object.entries(x)
              .map(([k, v]) => friendly(k) + " = " + view(v))
              .join(" · ")
          : String(x);
export const values = (f: any) =>
  f.observations ?? { scenario_text: f.scenario_text };
export const source = (q: Inquiry) =>
  q.sc?.custom
    ? "Customized Investigation"
    : q.sc?.c
      ? "Original Workbook Scenario"
      : q.sc || q.sample
        ? "Synthetic scenario"
        : "User-Provided Evidence";
export async function loadScenario(
  cases: any[],
  name: string,
  key: any,
  note: string,
): Promise<Inquiry> {
  const c = cases.find((x) => x["Test ID"] === key);
  if (c && name === "Normal high-value transactions") {
    const q = await loadScenario(cases, c.Scenario, key, note);
    return change(
      { ...q, title: name },
      {
        ...c.input,
        observations: { historical_median: 50000, observed: 55000 },
      },
    );
  }
  if (c) {
    const peers = cases
      .filter(
        (x) => x.input.pattern_id && x.input.pattern_id === c.input.pattern_id,
      )
      .map((x) => values(x.input));
    return {
      ...empty(),
      title: name,
      sc: { c, note, peers, original: c.input, input: c.input },
    };
  }
  const items =
    key === "benign"
      ? [
          artifact("SMS", "Your train ticket is confirmed"),
          artifact("Chat", "మీ రైలు టికెట్ నిర్ధారించబడింది"),
        ]
      : await api("demo").then((data) => key.map((i: number) => data[i]));
  return { ...empty(), title: name, items, sc: { note, original: items } };
}
export function change(q: Inquiry, input: any): Inquiry {
  const s = q.sc,
    custom = !same(input, s.original);
  return {
    ...q,
    ...(!s.custom && custom ? { id: empty().id } : {}),
    closed: false,
    step: 0,
    reached: 0,
    tasks: {},
    analysis: undefined,
    items: s.c ? [] : input,
    sc: {
      ...s,
      custom,
      input: s.c ? input : undefined,
      base: s.base || (!s.custom ? s.run : undefined),
      run: undefined,
    },
  };
}
export function validate(q: Inquiry): string[] {
  const s = q.sc,
    errors: string[] = [];
  if (!s?.custom) return [];
  function url(t: string, domain = false) {
    try {
      const u = new URL(domain ? "https://" + t : t);
      if (
        !/^https?:$/.test(u.protocol) ||
        !u.hostname.includes(".") ||
        /\s/.test(t) ||
        (domain && /[/?#]/.test(t))
      )
        throw Error();
    } catch {
      errors.push("Enter a complete web address or a valid domain for " + t);
    }
  }
  if (s.c) {
    const f = s.input,
      orig = s.original;
    if (
      !f ||
      typeof f !== "object" ||
      f.test_id !== orig.test_id ||
      f.pattern_id !== orig.pattern_id ||
      !!orig.observations !== !!f.observations ||
      Array.isArray(f.observations) ||
      typeof f.observations !== typeof orig.observations
    )
      return ["Preserve the original scenario ID and fixture structure."];
    const v = values(f),
      fields = [values(orig), ...s.peers];
    if (Object.keys(f).some((k) => !(k in orig)))
      errors.push("Unsupported fixture property.");
    for (const k of new Set([
      ...Object.keys(v),
      ...Object.keys(values(orig)),
    ])) {
      const x = v[k],
        old = values(orig)[k],
        examples = fields.map((y) => y[k]).filter((y) => y != null);
      if (same(x, old)) continue;
      if (!fields.some((y) => Object.hasOwn(y, k)))
        errors.push("Unsupported field " + k);
      if (x == null || String(x).trim() === "") {
        errors.push(
          friendly(k) +
            " is missing. Restore the value or reset this scenario.",
        );
        continue;
      }
      if (
        (examples.length && !examples.some((y) => typeof y === typeof x)) ||
        typeof x === "object"
      )
        errors.push("Incorrect type for " + friendly(k));
      if (
        typeof x === "number" &&
        (!Number.isFinite(x) ||
          Math.abs(x) > 1e12 ||
          x < 0 ||
          (x === 0 &&
            (/amount|median|baseline/i.test(k) ||
              (f.pattern_id === "P-068" && k === "observed"))))
      )
        errors.push(
          friendly(k) +
            " must be within the supported range. Amounts and baselines must be positive, up to 10¹².",
        );
      if (/^url\d*$|^domain$/i.test(k)) url(String(x), k === "domain");
      if (/^\d{4}-\d\d-\d\dT/.test(String(old)) && !validTime(String(x)))
        errors.push("Invalid timestamp for " + k);
      if (
        k === "edges" &&
        f.pattern_id === "P-081" &&
        !/^([^>,@]+>[^>,@]+@(?:[01]\d|2[0-3]):[0-5]\d)(,[^>,@]+>[^>,@]+@(?:[01]\d|2[0-3]):[0-5]\d)*$/.test(
          String(x),
        )
      )
        errors.push("Use a valid transfer and time for each leg.");
      if (String(x).length > (f.observations ? 2000 : 3000))
        errors.push("Shorten " + friendly(k));
    }
  } else {
    const ids = new Set();
    if (!q.items.length || q.items.length > 32)
      errors.push("Include between 1 and 32 artifacts.");
    for (const a of q.items) {
      if (
        !a ||
        typeof a.text !== "string" ||
        !a.text.trim() ||
        a.text.length > 16000
      ) {
        errors.push("Provide readable evidence up to 16,000 characters.");
        continue;
      }
      if (
        ![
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
        ].includes(a.kind) ||
        ["reference", "manual", "image"].some(
          (k) => typeof (a as any)[k] !== "string",
        )
      )
        errors.push("Preserve the artifact type and text fields.");
      if (a.name !== undefined && typeof a.name !== "string")
        errors.push("Use a plain text filename.");
      if (a.manual?.length > 600 || a.image?.length > 5500000)
        errors.push("Artifact exceeds the supported size.");
      if (a.reference && !/^[0-9a-f]{64}$/i.test(a.reference))
        errors.push("Reference must be a SHA-256 digest.");
      if (a.kind === "URL") url(a.text.trim());
      if (
        /[^\p{Script=Latin}\p{Script=Telugu}\p{Script=Common}\p{Script=Inherited}]/u.test(
          a.text,
        )
      )
        errors.push(
          "Language outside the supported English and Telugu scripts.",
        );
      for (const line of a.text.trim().split("\n")) {
        const time = line.split(/\s/)[0];
        if (/\b(?:tx|user|sender|from|to|session|device)=(?:\s|$)/.test(line))
          errors.push("Complete the identifier after each equals sign.");
        if (/^\d{4}-/.test(time) && !validTime(time))
          errors.push("Use a valid ISO timestamp with a time zone.");
        for (const match of line.matchAll(/https?:\S+/gi)) url(match[0]);
        if (
          ["Transaction", "Statement"].includes(a.kind) &&
          line.includes("tx=")
        ) {
          const id = line.match(/\btx=(\S+)/)?.[1],
            amt = Number(
              line
                .match(/(?:INR|USD|EUR|₹)\s*([\d.,-]+)/)?.[1]
                ?.replaceAll(",", ""),
            );
          if (!id || ids.has(id))
            errors.push(
              "Use distinct transaction identifiers for ledger entries. Use Receipt for a conflicting account.",
            );
          else ids.add(id);
          if (!(amt > 0 && amt <= 1e12))
            errors.push("Provide a positive transaction amount up to 10¹².");
        }
      }
    }
  }
  return [...new Set(errors)];
}
function validTime(x: string) {
  return (
    /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(x) &&
    Number.isFinite(Date.parse(x)) &&
    new Date(x.slice(0, 10)).toISOString().startsWith(x.slice(0, 10))
  );
}
export async function execute(q: Inquiry) {
  const s = q.sc;
  if (validate(q).length) throw Error(validate(q)[0]);
  async function run(f: any) {
    if (!s.c) return analyze(f);
    const res = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "case", key: s.c["Test ID"], fixture: f }),
    });
    if (!res.ok)
      throw Error(
        "Cannot evaluate this fixture. Check the input types and service availability.",
      );
    const r = (await res.json()).results[0];
    if (r.id !== s.c["Test ID"] || !Array.isArray(r.trace) || !r.analysis)
      throw Error("Incomplete execution trace.");
    if (r.edited) {
      const actual = r.actual || {},
        factors = f.observations || {};
      const checks: Record<string, boolean> = {
        "Bound to selected case": r.id === s.c["Test ID"],
        "Returned computation": r.trace.some(
          (x: any) => x.stage === "Compute" && same(x.result, actual),
        ),
      };
      if (actual.ratio != null && f.pattern_id === "P-068") {
        checks["Observed ÷ median matches ratio"] =
          Math.abs(
            actual.ratio - factors.observed / factors.historical_median,
          ) < 0.000001;
        checks["Threshold matches decision"] =
          actual.ratio >= actual.experimental_multiple ===
          (actual.decision === "Review deviation");
      }
      if (Array.isArray(actual.edges) && actual.nodes != null)
        checks["Distinct endpoints match node count"] =
          new Set(actual.edges.flat()).size === actual.nodes;
      if (f.pattern_id === "P-098" && actual.original && actual.candidate)
        checks["Digest comparison agrees with byte equality"] =
          (actual.original === actual.candidate) ===
          (factors.original_text === factors.candidate_text);
      r.invariants = checks;
      r.status = !actual.decision
        ? "Insufficient evidence"
        : !Object.values(checks).every(Boolean)
          ? "Runtime checks need review"
          : actual.abstained
            ? "Inconclusive"
            : "Runtime result";
    }
    return r;
  }
  const base = s.base || (await run(s.original));
  const result = s.custom ? await run(s.c ? s.input : q.items) : base;
  return {
    ...q,
    analysis: s.c ? undefined : result,
    reached: 1,
    sc: { ...s, base, run: result },
  };
}
