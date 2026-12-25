import { derive } from "./intel";
export const modes = [
  "Incident clusters",
  "Financial flows",
  "Threat observations",
  "Extraction",
  "Detection",
  "Timeline",
  "Hypotheses",
  "Contradictions",
  "Provenance",
  "Amount history",
  "Algorithm inspector",
  "Response",
  "Update replay",
  "Flow bands",
];
export function model(qs: any[], mode: number, ioc: any[] = []) {
  const d = derive(qs, ioc),
    nodes: any[] = [],
    links: any[] = [],
    lookup = new Map(),
    counts: any = {};
  function node(
    id: string,
    label: string,
    type: string,
    col: number,
    data: any,
    depth?: number,
  ) {
    if (!lookup.has(id)) {
      const n = {
        id,
        label,
        type,
        col,
        data,
        rank: counts[col] || 0,
        z: depth ?? ((col % 3) - 1) * 55,
      };
      counts[col] = n.rank + 1;
      nodes.push(n);
      lookup.set(id, n);
    }
    return id;
  }
  function edge(a: string, b: string, label: string, data: any, type = "Link") {
    links.push({ a, b, label, data, type, id: "link" + links.length });
  }
  const caseNode = (q: any) =>
    node(q.id, q.title, "Case", 0, {
      id: q.id,
      updated: new Date(q.updated).toISOString(),
      incidents: q.analysis?.incidents,
      workbook: q.sc?.run?.actual,
    });
  const rec = (v: any) =>
    node(v.ref, v.row.kind + " " + v.row.id, "Record", 0, v);
  if (mode === 0) {
    qs.forEach(caseNode);
    for (const [key, refs] of d.shared) {
      const target = node(
        key,
        key,
        refs[0].type === "Behaviour" ? "Context" : "Match",
        1,
        { key, refs },
      );
      for (const r of refs)
        edge(r.id, target, r.row.id, {
          method: "Exact " + r.type + " comparison within local selection",
          matched: r.value,
          record: r,
          limit:
            "Common identifiers or behaviour do not establish common control.",
        });
    }
  } else if (mode === 1 || mode === 13) {
    const account = (id: string, col: number) =>
      node(
        (mode === 13 ? col + ":" : "") + id,
        id,
        "Account",
        col,
        d.routes.find((r) => r.root === id),
      );
    for (const f of d.flows) {
      const from = account(f.from, 0),
        to = account(f.to, mode === 1 ? lookup.get(from).col + 1 : 1);
      edge(
        from,
        to,
        f.currency + " " + f.amount.toLocaleString("en-IN"),
        {
          ...f,
          method:
            "Settled ledger direction · one entry per non-conflicting transaction ID",
          disputedTotals: d.totals,
        },
        f.disputed ? "Dispute" : "Transfer",
      );
    }
  } else if (mode === 2) {
    for (const o of d.observations) {
      const n = node(o.type + o.value, o.value, "Indicator", 1, o);
      edge(rec(o), n, o.type, o);
      for (const v of o.found)
        edge(
          n,
          node(JSON.stringify(v), v.source, "Alert", 2, v),
          "Exact IOC",
          v,
        );
      if (!o.found.length)
        edge(
          n,
          node("unknown", "No local hit", "Missing", 2, {
            meaning: "No reputation established. No third-party lookup.",
          }),
          "No hit",
          o,
          "Missing",
        );
    }
  } else if (mode === 3) {
    for (const e of d.events) {
      const r = rec(e);
      for (const [k, x] of Object.entries({
        ...e.row.fields,
        URLs: e.row.urls,
        amounts: e.row.amounts,
        emails: e.row.emails,
        concepts: Object.keys(e.row.language?.matches || {}),
      })) {
        if (!x || !String(x)) continue;
        const offset = e.text.indexOf(String(x));
        const data = {
          ...e,
          field: k,
          value: x,
          offset: offset < 0 ? "Normalized or composite" : offset,
          method: "Labeled fields, literal token or lexicon match",
          warnings: e.row.warnings,
        };
        edge(r, node(e.ref + k, String(x), "Fragment", 1, data), k, data);
      }
    }
  } else if (mode === 5) {
    const events = d.events.filter((e) => e.time),
      start = Date.parse(events[0]?.time),
      end = Date.parse(events.at(-1)?.time);
    const lanes = [...new Set(events.map((x) => x.row.kind))];
    for (const e of events) {
      const id = rec(e),
        n = lookup.get(id);
      n.x =
        ((Date.parse(e.time) - start) / Math.max(1, end - start) - 0.5) * 580;
      n.y = (lanes.indexOf(e.row.kind) - (lanes.length - 1) / 2) * 65;
      n.z = qs.findIndex((q) => q.id === e.id) * 80;
      n.label = e.time.slice(11, 19) + " " + e.row.kind;
    }
    for (const q of qs)
      for (const l of q.analysis?.ordered || []) {
        const a = q.id + "/" + l.source,
          b = q.id + "/" + l.target;
        if (lookup.has(a) && lookup.has(b)) edge(a, b, l.key, l, "Sequence");
      }
  } else if (mode === 9) {
    const max = Math.max(1, ...d.history.map((x) => x.amount)),
      payers = [...new Set(d.history.map((x) => x.from))];
    d.history.forEach((x, i) => {
      const n = lookup.get(
        node(
          x.ref,
          x.currency + " " + x.amount,
          x.median ? "Account" : "Missing",
          0,
          x,
        ),
      );
      n.x = 560 * (i / Math.max(1, d.history.length - 1) - 0.5);
      n.y = 140 - (280 * x.amount) / max;
      n.z = payers.indexOf(x.from) * 90;
      if (x.median) {
        const b = lookup.get(
          node(x.ref + "m", "Median " + x.median, "Match", 1, x),
        );
        b.x = n.x;
        b.y = 140 - (280 * x.median) / max;
        b.z = n.z;
        edge(b.id, n.id, x.ratio.toFixed(2) + "×", x);
      }
    });
  } else if (mode === 11) {
    for (const [i, x] of d.responses.entries())
      edge(
        node(x.ref + x.signal, x.signal, "Alert", 0, x),
        node("action" + i, x.action, "Action", 1, x),
        "Suggested",
        x,
      );
  } else
    for (const q of qs) {
      const a = q.analysis,
        w = q.sc?.c && q.sc.run,
        p = q.id + "/";
      if (mode === 4) {
        const rules = [
          ...(a?.rows || []).flatMap((r: any) => [
            ...r.rules.map((v: any) => ({ ...v, records: [r.id] })),
            ...r.signals.map((signal: string) => ({
              pattern: signal,
              records: [r.id],
              features: r.fields,
              value: { decision: signal },
              row: r,
            })),
          ]),
          ...(a?.fanIn || []),
          ...(a?.discovery || []),
        ];
        if (w)
          rules.push({
            pattern: w.handler,
            records: [w.id],
            conditions: w.analysis.conditions,
            value: w.actual,
            status: w.status,
            trace: w.trace,
          });
        rules.forEach((r: any, i: number) => {
          const k = p + i,
            out = r.actual || r.result || r.value,
            engine = node(k, r.pattern, out ? "Engine" : "Missing", 1, r);
          for (const id of r.records)
            edge(
              node(
                p + "in" + id,
                id,
                "Record",
                0,
                a?.rows.find((x: any) => x.id === id) || r,
              ),
              engine,
              "Input",
              r,
            );
          const checks = Object.entries(
            r.conditions ||
              r.trace?.find((t: any) => t.predicates)?.predicates ||
              {},
          );
          const result = node(
            k + "o",
            out?.decision || r.status,
            out ? "Result" : "Missing",
            3,
            r,
          );
          if (!checks.length)
            edge(engine, result, out ? "Output" : "Unavailable", r);
          for (const [name, v] of checks) {
            const test = node(
              k + name,
              name + " · " + v,
              v ? "Support" : "Context",
              2,
              { name, v, r },
            );
            edge(engine, test, "Check", r);
            edge(test, result, "Condition", r);
          }
        });
      } else if (mode === 6) {
        for (const c of a?.incidents || []) {
          const root = node(p + c.tx, c.tx, "Dispute", 0, c);
          for (const [i, h] of c.hypotheses.entries()) {
            const n = node(
              p + c.tx + h.name,
              h.name,
              i ? "Alternative" : "Engine",
              1,
              h,
            );
            edge(root, n, h.weight, h, "Sequence");
            for (const id of h.support || [])
              edge(
                n,
                node(
                  p + id,
                  id,
                  "Support",
                  2,
                  a.rows.find((r: any) => r.id === id) || h,
                ),
                "Support",
                h,
              );
          }
          for (const x of c.conflicts)
            edge(
              root,
              node(p + c.tx + x.field, x.field, "Conflict", 2, x),
              "Conflict",
              x,
              "Conflict",
            );
          for (const t of c.next)
            edge(
              root,
              node(p + c.tx + t, t, "Missing", 3, { request: t, tx: c.tx }),
              "Needed",
              { tx: c.tx, t },
              "Missing",
            );
        }
        if (w) {
          const c = w.analysis.cause;
          for (const [k, v] of Object.entries({
            suspected: c.suspected,
            alternative: c.alternative,
            needed: c.needed,
          }))
            edge(
              caseNode(q),
              node(
                p + k,
                String(v),
                k === "needed" ? "Missing" : "Alternative",
                1,
                c,
              ),
              k,
              c,
            );
        }
      } else if (mode === 7) {
        for (const x of a?.conflicts || [])
          for (const id of x.records)
            edge(
              node(
                p + id,
                id,
                "Record",
                0,
                a.rows.find((r: any) => r.id === id),
              ),
              node(
                p + x.tx + x.field,
                x.tx + " · " + x.field,
                "Conflict",
                1,
                x,
              ),
              "Disagrees",
              x,
              "Conflict",
            );
      } else if (mode === 8) {
        for (const h of a?.integrity || []) {
          const n = node(p + h.id, h.id, "Record", 0, h);
          edge(
            n,
            node(
              p + h.id + "hash",
              h.state,
              h.state === "Match"
                ? "Support"
                : h.state === "Mismatch"
                  ? "Conflict"
                  : "Missing",
              1,
              h,
            ),
            "SHA-256",
            h,
          );
          for (const r of a.rows.filter((x: any) => x.artifact === h.id))
            edge(
              n,
              node(p + r.id, r.origin + " " + r.id, "Fragment", 2, r),
              "Derived",
              r,
            );
        }
      } else if (mode === 10) {
        let last = "";
        const steps = w ? w.trace : a?.stages || [];
        steps.forEach((s: any, i: number) => {
          const data = w
            ? s
            : {
                ...s,
                values: Object.fromEntries(
                  s.output.map((k: string) => [k, a[k]]),
                ),
              };
          const n = node(
            p + i,
            s.name || s.stage || "Step " + (i + 1),
            "Engine",
            i % 4,
            data,
            Math.floor(i / 4) * 75,
          );
          if (last) edge(last, n, "Next", data);
          last = n;
        });
      } else if (mode === 12) {
        const old = q.history?.at(-1)?.analysis || q.sc?.base,
          now = a || w;
        if (!old || !now) continue;
        for (const key of [
          "signals",
          "links",
          "conflicts",
          "timeline",
          "assessment",
          "requests",
          "integrity",
          "reportedTotals",
          "actual",
          "discovery",
        ]) {
          if (JSON.stringify(old[key]) === JSON.stringify(now[key])) continue;
          edge(
            node(p + key, key + " · before", "Context", 0, { value: old[key] }),
            node(p + key + "new", key + " · after", "Result", 1, {
              value: now[key],
            }),
            "Changed",
            { before: old[key], after: now[key] },
          );
        }
      }
    }
  if (mode === 1)
    for (const n of nodes) if (n.data?.fanIn && n.data?.fanOut) n.z += 65;
  const cols = [...new Set(nodes.map((n) => n.col))].sort();
  for (const n of nodes) {
    n.x ??=
      (cols.indexOf(n.col) - (cols.length - 1) / 2) *
      Math.min(310, 600 / Math.max(1, cols.length - 1));
    n.y ??=
      (n.rank - (counts[n.col] - 1) / 2) *
      Math.min(106, 420 / Math.max(1, counts[n.col] - 1));
    if (![5, 9, 10].includes(mode)) n.z += Math.sin(n.rank * 2.4 + n.col) * 95;
  }
  return { nodes, links, d };
}
