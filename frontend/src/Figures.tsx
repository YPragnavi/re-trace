import React, { useState } from "react";
import { Stage3D, palette } from "./Stage3D";
import {
  Landmark,
  ArrowRightLeft,
  Mail,
  Globe,
  KeyRound,
  FileText,
  Cpu,
  GitBranch,
  TriangleAlert,
  Search,
  CheckCircle,
  ArrowRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { view } from "./scenarios";
import { conditions } from "./Findings";
const icons: any = {
  account: Landmark,
  transfer: ArrowRightLeft,
  SMS: Mail,
  Chat: Mail,
  Email: Mail,
  URL: Globe,
  Authentication: KeyRound,
  algorithm: Cpu,
  hypothesis: GitBranch,
  signal: TriangleAlert,
  unknown: Search,
  support: CheckCircle,
  time: Clock,
  hash: ShieldCheck,
};
export const cash = (x: any) =>
  x.currency +
  " " +
  x.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const node = (
  id: string,
  label: string,
  t: string,
  x: number,
  y: number,
  z: number,
  data: any,
) => ({ id, label, t, x, y, z, data });
const line = (
  from: string,
  to: string,
  id: string,
  t: string,
  data: any,
  label = "",
  arrow = false,
) => ({ from, to, id, t, data, label, arrow });
const position = (i: number, n: number, span = 420) =>
  n === 1 ? 0 : span * (0.5 - i / (n - 1));
export function Tile({
  title,
  sub,
  t = "artifact",
  icon,
  data,
  ctx,
  id,
  action,
}: any) {
  const Icon = icons[icon || t] || FileText;
  return (
    <button
      className={"tile " + (id === ctx.active ? "hot" : "")}
      style={{ "--tone": palette[t] } as any}
      onClick={action || (() => ctx.select({ label: title, data, id, t }))}
    >
      <Icon />
      <span>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
    </button>
  );
}
function Tabs({ items, chosen, set }: any) {
  return (
    <div className="tabs">
      {items.map((n: any, i: number) => (
        <button key={i} aria-pressed={i === chosen} onClick={() => set(i)}>
          {n}
        </button>
      ))}
    </div>
  );
}
export function FinancialFlowGraph3D(c: any) {
  const { d } = c,
    levels = new Map<string, number>();
  for (const f of d.flows) {
    if (!levels.has(f.from)) levels.set(f.from, 0);
    if (!levels.has(f.to)) levels.set(f.to, levels.get(f.from)! + 1);
  }
  const columns = [...new Set(levels.values())],
    mobile = c.mobile;
  const nodes = d.routes.map((r: any) => {
    const col = levels.get(r.root)!,
      peers = d.routes.filter((a: any) => levels.get(a.root) === col);
    const x = -position(col, columns.length, mobile ? 650 : 596),
      y = position(peers.indexOf(r), peers.length, mobile ? 380 : 440);
    return node(
      r.root,
      r.root,
      "account",
      mobile ? y : x,
      mobile ? -x : y,
      (r.fanIn - r.fanOut) * 43,
      r,
    );
  });
  const lines = d.flows.map((f: any) =>
    line(
      f.from,
      f.to,
      f.ref,
      f.disputed
        ? "signal"
        : f.from && d.routes.some((r: any) => r.root === f.from && r.fanIn)
          ? "link"
          : "other",
      f,
      cash(f),
      true,
    ),
  );
  return (
    <>
      <Exposure {...c} />
      <div className="keyLine">
        <span>◆ Disputed</span> · Grey settled · Teal onward · Arrow points to
        recipient
      </div>
      <Stage3D {...c} nodes={nodes} lines={lines} />
    </>
  );
}
function Exposure(c: any) {
  const d = c.d;
  return (
    <button
      className="readout"
      onClick={() =>
        c.select({
          label: "Reported exposure",
          data: {
            sum: d.totals,
            method:
              "One settled dispute per transaction ID. Conflicting ledger copies excluded.",
            records: d.flows.filter((x: any) => x.disputed),
            excluded: d.issues,
          },
        })
      }
    >
      {d.exposure} disputed ·{" "}
      {d.flows
        .filter((f: any) => f.disputed)
        .map(cash)
        .join(" + ") || "No disputed flows"}{" "}
      · {d.flows.length} postings
    </button>
  );
}
export function FinancialSankeyDiagram(c: any) {
  const units = [...new Set<string>(c.d.flows.map((x: any) => x.currency))],
    [u, U] = useState(0);
  const rows = c.d.flows.filter((x: any) => x.currency === units[u]);
  const keys = ["from", "to"].map((k) => [
    ...new Set<string>(rows.map((x: any) => x[k])),
  ]);
  const total = rows.reduce((a: number, b: any) => a + b.amount, 0),
    H = Math.max(440, Math.max(...keys.map((k) => k.length)) * 84),
    scale = (H - 50 - 40 * Math.max(...keys.map((k) => k.length))) / total;
  const bars = keys.map((list, i) => {
    let y = 30;
    return list.map((id) => {
      const links = rows.filter((x: any) => x[i ? "to" : "from"] === id),
        amount = links.reduce((a: number, b: any) => a + b.amount, 0),
        h = amount * scale;
      const bar = { id, y, h, amount, links, next: y };
      y += h + 40;
      return bar;
    });
  });
  return (
    <>
      <Exposure {...c} />
      <Tabs items={units} set={U} chosen={u} />
      <div className="wide">
        <svg className="bands" viewBox={"0 0 900 " + H}>
          {rows.map((r: any) => {
            const a = bars[0].find((v) => v.id === r.from)!,
              b = bars[1].find((v) => v.id === r.to)!,
              h = r.amount * scale,
              y = a.next,
              z = b.next;
            a.next += h;
            b.next += h;
            return (
              <path
                key={r.ref}
                data-band={r.amount}
                onClick={() => c.select({ label: r.tx, data: r })}
                d={`M170 ${y} C420 ${y} 480 ${z} 730 ${z} v${h} C480 ${z + h} 420 ${y + h} 170 ${y + h}Z`}
                fill={r.disputed ? palette.signal : palette.account}
                opacity={c.active === r.ref ? 1 : 0.48}
                stroke={c.active === r.ref ? "white" : "none"}
              />
            );
          })}
          {bars.map((list, i) =>
            list.map((b) => (
              <g
                key={i + b.id}
                onClick={() => c.select({ label: b.id, data: b.links })}
              >
                <rect
                  x={i ? 730 : 152}
                  y={b.y}
                  width={18}
                  height={b.h}
                  fill="#22d3ee"
                />
                <text
                  x={i ? 760 : 140}
                  y={b.y + b.h / 2}
                  textAnchor={i ? "start" : "end"}
                  fill="white"
                  fontSize="19"
                >
                  {b.id}
                  <tspan x={i ? 760 : 140} dy={21} fontSize={16}>
                    {units[u]} {b.amount.toLocaleString("en-IN")}
                  </tspan>
                </text>
              </g>
            )),
          )}
        </svg>
      </div>
    </>
  );
}
export function BehaviouralScatterPlot3D(c: any) {
  const units = [...new Set<string>(c.d.history.map((x: any) => x.currency))],
    [u, U] = useState(0);
  const rows = c.d.history.filter(
    (x: any) => x.currency === units[u] && x.time,
  );
  const times = rows.map((x: any) => Date.parse(x.time)),
    lo = Math.min(...times),
    hi = Math.max(...times);
  const max = Math.max(
    1,
    ...rows.map((x: any) => x.amount),
    ...rows.map((x: any) => x.median || 0),
    ...c.cases.flatMap((q: any) =>
      (q.analysis?.discovery || [])
        .filter(
          (v: any) =>
            v.pattern === "P-068" &&
            v.actual?.experimental_multiple &&
            rows.some((x: any) => x.tx === v.records.at(-1)),
        )
        .map(
          (v: any) =>
            v.actual.experimental_multiple * v.observations.historical_median,
        ),
    ),
  );
  const nodes: any[] = [],
    lines: any[] = [];
  const compare = c.cases.flatMap((q: any) => q.analysis?.discovery || []);
  const y = (a: number) => -192 + (a / max) * 350;
  for (const [i, r] of rows.entries()) {
    const x = -255 + (510 * (times[i] - lo)) / Math.max(1, hi - lo),
      z = -130 + (260 * (r.median || 0)) / max;
    const test = compare.find(
      (v: any) =>
        v.pattern === "P-068" &&
        v.records.at(-1) === r.tx &&
        v.actual?.ratio != null &&
        v.observations?.historical_median === r.median &&
        v.observations?.observed === r.amount,
    );
    const boundary = test?.actual.experimental_multiple * r.median;
    nodes.push(
      node(
        r.ref,
        r.tx + " · " + r.amount,
        !test ? "other" : r.amount >= boundary ? "signal" : "support",
        x,
        y(r.amount),
        z,
        { ...r, test, decision: test?.status || "Unassessed" },
      ),
    );
    if (test) {
      nodes.push(
        node(
          r.ref + "b",
          "Median " + r.median,
          "artifact",
          x,
          y(r.median),
          z,
          r,
        ),
        node(r.ref + "t", "≥ " + boundary, "unknown", x, y(boundary), z, test),
      );
      lines.push(
        {
          ...line(r.ref + "b", r.ref + "t", "boundary" + i, "unknown", test),
          dash: true,
        },
        line(r.ref + "t", r.ref, "ratio" + i, "signal", test),
      );
    }
  }
  const axes = [
    [-255, -192, -130, "0"],
    [277, -192, -130, "UTC →"],
    [-255, 195, -130, units[u] + " " + max],
    [-255, -192, 168, "Median " + units[u]],
  ];
  axes.forEach(([x, y, z, label]: any, i) => {
    nodes.push({
      ...node("axis" + i, label, "other", x, y, z, {}),
      guide: true,
    });
    if (i)
      lines.push({
        ...line("axis0", "axis" + i, "l" + i, "other", {}),
        guide: true,
      });
  });
  return (
    <>
      <Tabs items={units} chosen={u} set={U} />
      <div className="caption">
        X · UTC time / Y · payment ({units[u]}) / Z · prior payer median (
        {units[u]}) · Grey = unassessed · Amber = rule boundary · Green = below
        · Red = review
      </div>
      <Stage3D {...c} nodes={nodes} lines={lines} />
    </>
  );
}
export function IncidentTimeline3D(c: any) {
  const events = c.d.events.filter((v: any) => v.time),
    kinds = [...new Set(events.map((e: any) => e.row.kind))],
    times = events.map((x: any) => Date.parse(x.time));
  const lo = Math.min(...times),
    hi = Math.max(...times);
  const nodes = events.map((e: any, i: number) =>
    node(
      e.ref,
      e.time.slice(11, 19) + " " + (e.row.fields.tx || e.row.kind),
      e.row.signals.length ? "signal" : "artifact",
      -290 + (580 * (times[i] - lo)) / Math.max(1, hi - lo),
      position(kinds.indexOf(e.row.kind), kinds.length),
      position(
        c.cases.findIndex((q: any) => q.id === e.id),
        c.cases.length,
        250,
      ),
      e,
    ),
  );
  const lines = c.cases.flatMap((q: any) =>
    q.analysis.ordered.map((l: any, i: number) => ({
      ...line(
        q.id + "/" + l.source,
        q.id + "/" + l.target,
        q.id + i,
        "link",
        l,
        "",
        true,
      ),
      dash: true,
    })),
  );
  return (
    <>
      <div className="caption">
        UTC → · Lanes {kinds.join(" / ")} · Depth by case ·{" "}
        {c.d.events.length - events.length} undated excluded
      </div>
      <Stage3D {...c} nodes={nodes} lines={lines} />
    </>
  );
}
export function CrossIncidentNetwork3D(c: any) {
  const nodes: any[] = [],
    lines: any[] = [];
  const refs = c.d.shared;
  c.cases.forEach((q: any, i: number) => {
    const angle = (2 * Math.PI * i) / c.cases.length;
    nodes.push(
      node(
        q.id,
        q.title,
        "case",
        266 * Math.cos(angle),
        224 * Math.sin(angle),
        i * 38,
        {
          id: q.id,
          incidents: q.analysis.incidents,
          signals: q.analysis.signals,
        },
      ),
    );
  });
  refs.forEach(([k, v]: any, i: number) => {
    const angle = (2 * Math.PI * i) / refs.length;
    nodes.push(
      node(
        k,
        k,
        v[0].type === "Behaviour" ? "other" : "link",
        116 * Math.cos(angle),
        118 * Math.sin(angle),
        -84,
        v,
      ),
    );
    for (const id of new Set<string>(v.map((r: any) => r.id)))
      lines.push(
        line(id, k, id + k, "link", {
          method: "Exact " + v[0].type + " comparison",
          key: k,
          records: v.filter((r: any) => r.id === id),
        }),
      );
  });
  return <Stage3D {...c} nodes={nodes} lines={lines} />;
}
export function ThreatIntelligenceConstellation(c: any) {
  const keys = [...new Set<string>(c.d.observations.map((o: any) => o.value))],
    nodes: any[] = [],
    lines: any[] = [];
  keys.forEach((k, i) => {
    const v = c.d.observations.filter((o: any) => o.value === k),
      a = (2 * Math.PI * i) / keys.length,
      n = v[0],
      found = n.found.length;
    nodes.push(
      node(k, k, "artifact", 150 * Math.cos(a), 135 * Math.sin(a), 0, v),
      node(
        "s" + k,
        found ? "Local · " + n.found[0].source : "No observation",
        "unknown",
        310 * Math.cos(a),
        246 * Math.sin(a),
        98,
        n,
      ),
    );
    lines.push(line(k, "s" + k, "lookup" + i, found ? "signal" : "unknown", n));
    v.forEach((o: any, j: number) => {
      const id = o.ref + k + j;
      nodes.push(
        node(
          id,
          o.row.kind + " " + o.row.id,
          "case",
          70 * Math.cos(a + 0.4 * j),
          70 * Math.sin(a + 0.4 * j),
          -120 - j * 42,
          o,
        ),
      );
      lines.push(line(id, k, "match" + id, "link", o));
    });
  });
  return (
    <>
      <div className="caption">
        Local exact matches only · Live and cached reputation unavailable · No
        hit does not establish safety
      </div>
      <Stage3D {...c} nodes={nodes} lines={lines} />
    </>
  );
}
export function EvidenceFragmentVisualizer(c: any) {
  const events = c.d.events,
    e = events.find((x: any) => x.ref === c.active) || events[0];
  if (!e) return null;
  const item = c.cases.find((q: any) => q.id === e.id).items[
    Number(e.row.artifact.slice(1)) - 1
  ];
  const ranges: any[] = [];
  for (const [k, v] of Object.entries({
    ...e.row.fields,
    ...Object.fromEntries(
      e.row.urls.map((x: any, i: number) => ["URL " + (i + 1), x]),
    ),
    ...Object.fromEntries(
      e.row.amounts.map((x: any, i: number) => [
        "Amount " + (i + 1),
        x.join(" "),
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(e.row.language?.matches || {}).map(([k, m]: any) => [
        k,
        m.token,
      ]),
    ),
  })) {
    if (!v) continue;
    const offset = e.text.toLowerCase().indexOf(String(v).toLowerCase());
    ranges.push({
      field: k,
      value: v,
      offset,
      record: e.ref,
      line: e.row.line,
      method: e.row.fields[k]
        ? "Labeled field"
        : k.startsWith("Amount")
          ? "Currency normalization"
          : k.startsWith("URL")
            ? "URL parsing"
            : "Lexicon match",
      signals: e.row.signals,
      links: c.cases
        .find((q: any) => q.id === e.id)
        .analysis.links.filter((x: any) =>
          [x.source, x.target].includes(e.row.id),
        ),
    });
  }
  let cur = 0;
  const chunks: any[] = [];
  function show(x: any) {
    c.select({ label: x.field, data: x });
  }
  for (const x of ranges
    .filter((x) => x.offset >= 0)
    .sort((a, b) => a.offset - b.offset)) {
    if (x.offset < cur) continue;
    chunks.push(e.text.slice(cur, x.offset));
    cur = x.offset + String(x.value).length;
    chunks.push(
      <mark
        key={cur}
        style={{
          background: x.method === "Lexicon match" ? "#f5bf54" : "#67e7ff",
        }}
        onClick={(ev) => {
          const b = ev.currentTarget.getBoundingClientRect(),
            target = document.getElementById("frag" + ranges.indexOf(x))!;
          const t = target.getBoundingClientRect();
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            target.animate(
              [
                {
                  transform:
                    "translate(" +
                    (b.left - t.left) +
                    "px," +
                    (b.top - t.top) +
                    "px) scale(.5)",
                },
                { transform: "none" },
              ],
              { duration: 650 },
            );
          setTimeout(() => show(x), 650);
        }}
      >
        {e.text.slice(x.offset, cur)}
      </mark>,
    );
  }
  return (
    <div className="splitFig">
      <div>
        <h3>
          {e.row.kind} · {e.row.id} · Line {e.row.line}
        </h3>
        {item.image && (
          <img
            alt="Source"
            src={
              "data:image/" +
              (item.image.startsWith("/9j") ? "jpeg" : "png") +
              ";base64," +
              item.image
            }
          />
        )}
        <div className="sourceText">
          {chunks}
          {e.text.slice(cur)}
        </div>
        <p>Select highlighted text to trace the extracted value.</p>
        {item.manual && <p>Manual note · {item.manual}</p>}
        <h3>Detected signals</h3>
        {e.row.signals.map((s: string) => (
          <Tile
            key={s}
            title={s}
            icon="algorithm"
            t="signal"
            data={e.row}
            ctx={c}
          />
        ))}
      </div>
      <div>
        <h3>Structured evidence</h3>
        {ranges.map((x, i) => (
          <div id={"frag" + i} key={i}>
            <Tile
              title={x.field + " · " + x.value}
              sub={
                x.method +
                " / " +
                (x.offset < 0 ? "Normalized" : "Offset " + x.offset)
              }
              ctx={c}
              data={x}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
export function rules(cases: any[]) {
  return cases.flatMap((q) => {
    if (q.sc?.c) {
      const r = q.sc.run;
      return [
        {
          name: q.title,
          checks: Object.entries(r.analysis.conditions).map(([k, v]) => [
            k,
            view(v),
            v,
          ]),
          result: r.actual?.decision || r.status,
          method: r.analysis.method,
          data: r,
        },
      ];
    }
    return [
      ...q.analysis.rows.flatMap((r: any) => [
        ...r.signals.map((name: string) => ({
          name,
          checks: conditions(name, r),
          result: name,
          method: "All required conditions · " + r.id,
          data: r,
        })),
        ...r.rules.map((t: any) => ({
          name: t.pattern,
          checks: Object.entries(
            t.trace.find((v: any) => v.predicates)?.predicates || {},
          ).map(([k, v]) => [k, view(v), v]),
          method: "Workbook adapter · " + r.id,
          result: t.value.decision,
          data: t,
        })),
      ]),
      ...(q.analysis.discovery || [])
        .filter((x: any) => x.actual)
        .map((x: any) => ({
          name: x.pattern,
          method: x.method,
          checks: x.calculations.map((v: any) => [
            v.operation,
            view(v.result),
            v.result,
          ]),
          result: x.status,
          data: x,
        })),
    ];
  });
}
export function PatternDecisionTree(c: any) {
  const r = c.rules[c.index] || c.rules[0];
  if (!r) return null;
  return (
    <div className="branch">
      <Tile
        title={r.name}
        icon="algorithm"
        sub={r.method}
        ctx={c}
        data={r.data}
      />
      <div className="fork">
        {r.checks.map(([k, v, ok]: any, i: number) => (
          <Tile
            key={i}
            ctx={c}
            title={k}
            sub={
              String(v) +
              " · " +
              (typeof ok === "boolean" ? (ok ? "Met" : "Unmet") : "Calculated")
            }
            data={{ condition: k, value: v, ok, trace: r.data }}
            t={
              typeof ok === "boolean" ? (ok ? "support" : "unknown") : "account"
            }
          />
        ))}
      </div>
      <Tile
        ctx={c}
        title={r.result}
        t="hypothesis"
        sub="Returned decision"
        data={r.data}
      />
    </div>
  );
}
export function RootCauseHypothesisTree(c: any) {
  const [branch, B] = useState<number | null>(null),
    [isolate, I] = useState(false);
  const x = c.incidents[c.index] || c.incidents[0];
  if (!x) return null;
  return (
    <div className="branch">
      <Tile
        title={
          x.tx +
          " · " +
          (x.reportedExposure || x.trigger.join(", ") || "No dispute signal")
        }
        icon="transfer"
        t="account"
        sub={x.immediate}
        ctx={c}
        data={x}
      />
      <div className="fork">
        {x.hypotheses.map((h: any, i: number) =>
          isolate && branch !== i ? null : (
            <div key={i}>
              <Tile
                ctx={c}
                title={h.name}
                sub={h.weight || h.role}
                t={i ? "hypothesis" : "link"}
                icon="hypothesis"
                action={() => {
                  B(branch === i ? null : i);
                  I(false);
                }}
              />
              {(branch === i || (branch === null && i === 0)) && (
                <div className="stem">
                  <p>{h.reason}</p>
                  <button
                    onClick={() => {
                      B(i);
                      I(!isolate);
                    }}
                  >
                    {isolate ? "Show all explanations" : "Focus branch"}
                  </button>
                  {(h.support || h.basis || []).map((id: any, j: number) => (
                    <Tile
                      ctx={c}
                      key={j}
                      title={view(id)}
                      sub="Supports explanation"
                      t="support"
                      data={x.rows?.find((v: any) => v.id === id) || h}
                    />
                  ))}
                  <Tile
                    title="Limits and factors"
                    sub={h.limit || x.mechanism}
                    ctx={c}
                    data={{ hypothesis: h, factors: x.factors }}
                  />
                </div>
              )}
            </div>
          ),
        )}
      </div>
      <div className="fork">
        {x.conflicts.map((v: any, i: number) => (
          <Tile
            key={i}
            t="signal"
            title={"Conflicting " + v.field}
            sub={view(v.values)}
            ctx={c}
            data={v}
          />
        ))}
        {x.next.map((n: any, i: number) => (
          <Tile
            key={"n" + i}
            t="unknown"
            title={n}
            sub="Open verification request"
            ctx={c}
            data={x}
          />
        ))}
      </div>
    </div>
  );
}
export function ContradictionComparison(c: any) {
  const x = c.d.conflicts[c.index];
  if (!x) return null;
  const q = c.cases.find((q: any) => q.id === x.id);
  return (
    <div className="branch">
      <Tile
        title={x.tx + " · " + x.field + " conflict"}
        t="signal"
        data={x}
        ctx={c}
      />
      <div className="fork">
        {x.records.map((id: string, i: number) => {
          const r = q.analysis.rows.find((r: any) => r.id === id);
          return (
            <div key={id}>
              <Tile ctx={c} title={r.kind + " · " + id} sub={r.utc} data={r} />
              <div className="sourceText">
                {q.items[+r.artifact.slice(1) - 1].text}
              </div>
              <Tile
                title={view(x.values?.[i] || r.fields)}
                t="signal"
                ctx={c}
                data={x}
              />
            </div>
          );
        })}
      </div>
      <p>Reconcile the two sources before attributing the payment.</p>
    </div>
  );
}
export function ForensicProvenanceTree(c: any) {
  const x = c.hashes[c.index];
  if (!x) return null;
  return (
    <div className="branch">
      <Tile
        title={x.kind + " · " + x.id}
        sub={x.scope + " · " + x.length + " bytes"}
        ctx={c}
        data={x}
      />
      <div className="fork">
        <Tile
          title="SHA-256 · intake"
          sub={x.sha256}
          ctx={c}
          icon="hash"
          data={x}
        />
        <Tile
          title="Submitted reference"
          sub={x.reference || "No reference"}
          ctx={c}
          t={x.reference ? "artifact" : "unknown"}
          data={x}
        />
      </div>
      <Tile
        ctx={c}
        title={x.state}
        t={
          x.state === "Match"
            ? "support"
            : x.state === "Mismatch"
              ? "signal"
              : "unknown"
        }
        sub="Byte integrity only · authenticity unestablished"
        data={x}
      />
      <div className="fork">
        {x.rows.map((r: any) => (
          <Tile
            ctx={c}
            key={r.id}
            icon={r.kind}
            title={r.id + " · " + r.origin}
            sub={view(r.fields)}
            data={r}
          />
        ))}
      </div>
    </div>
  );
}
export function AlgorithmExecutionVisualizer(c: any) {
  const step = c.sequence[c.index];
  if (!step) return null;
  return (
    <div className="traceGrid">
      {step.data?.current && (
        <div className="pathReplay">
          {c.sequence.map((s: any, i: number) => (
            <button
              key={i}
              aria-pressed={i === c.index}
              onClick={() => c.jump(i)}
              style={{ opacity: i > c.index ? 0.5 : 1 }}
            >
              <Landmark />
              {s.data.current} · {i + 1}
            </button>
          ))}
        </div>
      )}
      <div>
        {c.sequence.map((s: any, i: number) => (
          <Tile
            key={i}
            title={i + 1 + " · " + s.label}
            sub={
              i < c.index
                ? "Visited"
                : i === c.index
                  ? "Current"
                  : "Later in trace"
            }
            ctx={c}
            id={s.id}
            t={i < c.index ? "support" : i === c.index ? "artifact" : "other"}
            action={() => c.jump(i)}
            icon="algorithm"
          />
        ))}
      </div>
      <div className="stem">
        <h3>{step.label}</h3>
        {Object.entries(step.data || {}).map(([k, v]: any, i: number) => (
          <Tile
            ctx={c}
            key={k}
            title={k}
            sub={view(v).slice(0, 240) || "Empty"}
            data={v}
            t={i % 2 ? "link" : "account"}
          />
        ))}
      </div>
    </div>
  );
}
export function ThreatResponseMap(c: any) {
  return (
    <div className="laneList">
      {c.d.responses.map((r: any, i: number) => (
        <div key={i} className={c.index === i ? "selectedLane" : ""}>
          <Tile ctx={c} title={r.signal} sub={r.ref} t="signal" data={r} />
          <ArrowRight />
          <Tile
            ctx={c}
            title={r.action}
            sub={r.authorization + " · " + r.state}
            t="link"
            data={r}
          />
        </div>
      ))}
    </div>
  );
}
export function MissingEvidenceVisualizer(c: any) {
  return (
    <div className="laneList">
      {c.gaps.map((r: any, i: number) => (
        <div className={c.index === i ? "selectedLane" : ""} key={i}>
          <Tile title={r.tx} sub={r.reason} ctx={c} t="hypothesis" data={r} />
          <Search />
          <Tile
            title={r.text}
            sub="Evidence requested · not collected"
            data={r}
            t="unknown"
            ctx={c}
          />
        </div>
      ))}
    </div>
  );
}
export function CounterfactualComparison(c: any) {
  if (!c.changes.length) return null;
  return (
    <div className="splitFig">
      {["Before", "After"].map((k, i) => (
        <div key={k}>
          <h3>{k}</h3>
          {c.changes
            .filter((x: any) => x.label === "Exposure")
            .map((x: any) => (
              <div className="bigNumber" key={k}>
                {x.data[i ? "after" : "before"]} disputed
              </div>
            ))}
          {c.changes
            .filter((x: any) => x.label === "Payments")
            .flatMap((x: any) =>
              x.data[i ? "after" : "before"]
                .filter(
                  (row: any) =>
                    !x.data[i ? "before" : "after"].some(
                      (r: any) => JSON.stringify(r) === JSON.stringify(row),
                    ),
                )
                .map((row: any) => (
                  <div className="flowDiff" key={row[0]}>
                    <Landmark />
                    {row[1]}
                    <ArrowRight />
                    {row[2]} · {row[0]} · {row[3]}
                  </div>
                )),
            )}
          {!c.changes.some((x: any) => x.label === "Signals") && (
            <p>
              Signals unchanged · no recorded rule changed its triggering
              result.
            </p>
          )}
          {c.changes.map((x: any, j: number) => (
            <Tile
              key={j}
              ctx={c}
              id={x.id}
              title={x.label}
              sub={view(x.data[i ? "after" : "before"]).slice(0, 250) || "None"}
              t={i ? "link" : "other"}
              data={x.data}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
export function IntelligenceUpdateReplay(c: any) {
  const v = c.changes[c.index];
  return v ? (
    <div className="branch">
      <div className="tabs">
        {c.changes.map((x: any, i: number) => (
          <button
            aria-pressed={i === c.index}
            key={i}
            onClick={() => c.jump(i)}
          >
            {i + 1} · {x.label}
          </button>
        ))}
      </div>
      <Tile
        title={v.label + " · prior"}
        sub={view(v.data.before).slice(0, 450) || "None"}
        data={v.data.before}
        ctx={c}
        t="other"
      />
      <ArrowRight />
      <Tile
        key={v.id}
        title={v.label + " · updated"}
        sub={view(v.data.after).slice(0, 450) || "None"}
        data={v.data.after}
        ctx={c}
        t="support"
      />
    </div>
  ) : null;
}
