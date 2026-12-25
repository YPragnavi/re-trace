import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  Scan,
  ChevronRight,
  Mail,
  KeyRound,
  ArrowLeftRight,
  Landmark,
  Globe,
  Smartphone,
  FileText,
  UserRound,
} from "lucide-react";
import { Drawer, Originals, Tech, Tag, NoData } from "./ui";
import { money, Inquiry } from "./inquiries";
type Vertex = {
  id: string;
  title: string;
  description: string;
  kind: string;
  ids: string[];
  col: number;
  row: number;
};
type Link = {
  a: string;
  b: string;
  kind: string;
  reason: string;
  basis: string;
  ids: string[];
  method: string;
};
const icons: any = {
  Message: Mail,
  Session: KeyRound,
  Transaction: ArrowLeftRight,
  Account: Landmark,
  Host: Globe,
  Device: Smartphone,
  Record: FileText,
  User: UserRound,
};
function network(r: any, expanded: boolean) {
  const nodes = new Map<string, Vertex>(),
    links: Link[] = [];
  const records = new Map<string, any>(r.rows.map((x: any) => [x.id, x]));
  const disputed = r.incidents.filter(
    (x: any) => x.trigger.length || x.conflicts.length,
  );
  const main = disputed.length ? disputed : r.incidents;
  const shown = expanded ? main : main.slice(0, 3);
  function add(
    id: string,
    title: string,
    description: string,
    kind: string,
    ids: string[],
    col: number,
    row: number,
  ) {
    if (nodes.has(id)) {
      const n = nodes.get(id)!;
      n.ids = Array.from(new Set([...n.ids, ...ids]));
      return id;
    }
    while (
      [...nodes.values()].some(
        (v) => v.col === col && Math.abs(v.row - row) < 0.66,
      )
    )
      row += 0.7;
    nodes.set(id, { id, title, description, kind, ids, col, row });
    return id;
  }
  function edge(
    a: string,
    b: string,
    kind: string,
    reason: string,
    basis: string,
    ids: string[],
    method = "Exact field comparison",
  ) {
    if (
      a !== b &&
      !links.some((e) => e.a === a && e.b === b && e.kind === kind)
    )
      links.push({ a, b, kind, reason, basis, ids, method });
  }
  const incident = (c: any, i: number) => {
    const row = i * 1.7 + 0.35,
      t = records.get(c.record),
      key = add(
        c.record,
        c.tx,
        c.reportedExposure || t.kind,
        "Transaction",
        [c.record],
        2,
        row,
      );
    const target = c.observed.to;
    if (target) {
      const others = shown.filter((v: any) => v.observed.to === target);
      const shared = others.length > 1;
      const account = add(
        "account:" + target,
        target,
        shared ? "Shared recipient" : "Recipient",
        "Account",
        [c.record],
        3,
        shared
          ? (shown.indexOf(others[0]) +
              shown.indexOf(others[others.length - 1])) *
              0.85 +
              0.35
          : row,
      );
      edge(
        key,
        account,
        "Observed",
        "The transaction records this destination. " +
          (shared
            ? "Other transactions name the same account. Ownership remains unknown."
            : ""),
        "Recipient = " + target,
        others.map((v: any) => v.record),
        "Transaction field extraction and exact recipient join",
      );
    }
    for (const fc of c.conflicts) {
      const partner =
          fc.records.find((v: string) => v !== c.record) || fc.records[1],
        peer = records.get(partner);
      const title =
        fc.field === "recipient" && peer?.fields.to ? peer.fields.to : partner;
      const id = add(
        partner,
        title,
        "Conflicting " + (peer?.kind || "record").toLowerCase(),
        fc.field === "recipient" ? "Account" : "Record",
        fc.records,
        3,
        row,
      );
      edge(
        key,
        id,
        "Disputed",
        "Records for this transaction disagree on " +
          fc.field +
          ". Reconcile with the original record.",
        fc.values
          ?.map((v: any) => (Array.isArray(v) ? v.join(" ") : v))
          .join(" versus ") || c.tx,
        fc.records,
        "Transaction ID join and field comparison",
      );
    }
    for (const path of c.paths) {
      for (let j = 1; j < path.length; j++) {
        const a = records.get(path[j]),
          b = path[j - 1],
          auth = a.kind === "Authentication";
        const id = add(
          a.id,
          auth ? a.fields.session || a.id : a.kind,
          auth
            ? "Login · " + (a.fields.user || a.id)
            : a.id + " · " + (a.fields.user || "Message"),
          auth ? "Session" : "Message",
          [a.id],
          auth ? 1 : 0,
          row,
        );
        const order = r.ordered.find(
          (l: any) => l.source === a.id && l.target === b,
        );
        if (order)
          edge(
            id,
            b,
            "Inferred",
            "The first record predates the second and shares an identifier. This supports a possible sequence, not a proven cause.",
            order.basis + " · " + order.key,
            [a.id, b],
            "UTC ordering and exact identifier match",
          );
        if (expanded) {
          const extra = auth ? a.fields.device : a.hosts[0];
          if (extra)
            edge(
              id,
              add(
                (auth ? "device:" : "host:") + extra,
                extra,
                auth ? "Device" : "URL host",
                auth ? "Device" : "Host",
                [a.id],
                auth ? 1 : 0,
                row + 0.78,
              ),
              "Observed",
              "This value appears in the source record.",
              extra,
              [a.id],
              "Field and URL extraction",
            );
        }
      }
    }
    if (expanded && c.observed.from)
      edge(
        add(
          "origin:" + c.observed.from,
          c.observed.from,
          "Payer",
          "Account",
          [c.record],
          2,
          row + 0.78,
        ),
        key,
        "Observed",
        "The source account is identified by the transaction.",
        c.observed.from,
        [c.record],
        "Source field extraction",
      );
  };
  shown.forEach(incident);
  if (!shown.length)
    for (const [i, v] of (expanded ? r.rows : r.rows.slice(0, 4)).entries()) {
      add(v.id, v.kind, v.id, v.language ? "Message" : "Record", [v.id], 0, i);
      if (v.hosts.length)
        edge(
          v.id,
          add("host:" + v.hosts[0], v.hosts[0], "Host", "Host", [v.id], 1, i),
          "Observed",
          "URL host in this record",
          v.hosts[0],
          [v.id],
          "URL parsing",
        );
    }
  for (const l of r.links) {
    if (!expanded && shown.length) continue;
    if (!nodes.has(l.source) && !nodes.has(l.target)) continue;
    if (l.method === "Same host" || !shown.length) {
      for (const k of [l.source, l.target])
        if (!nodes.has(k))
          add(k, records.get(k).kind, k, "Record", [k], 1, nodes.size * 0.4);
      if (!shown.length)
        edge(
          l.source,
          l.target,
          "Observed",
          "Matching values in two records.",
          l.method + " · " + l.key,
          [l.source, l.target],
        );
      else if (nodes.has("host:" + l.key))
        for (const k of [l.source, l.target])
          edge(
            k,
            "host:" + l.key,
            "Observed",
            "This URL uses the same host.",
            l.key,
            [k],
            "URL host comparison",
          );
    }
  }
  return {
    nodes: [...nodes.values()],
    links,
    other: r.incidents.filter((x: any) => !main.includes(x)),
    hidden: main.length - shown.length,
  };
}
export default function Connections({ q }: { q: Inquiry }) {
  const r = q.analysis,
    [expanded, E] = useState(false),
    [filter, F] = useState("All"),
    [zoom, Z] = useState(1),
    [full, U] = useState(false),
    [picked, P] = useState<any>(),
    [width, W] = useState(800);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => W(e.contentRect.width));
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !picked) U(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [picked]);
  const data = useMemo(() => network(r, expanded), [r, expanded]);
  const visible = data.links.filter(
    (l) => filter === "All" || l.kind === filter,
  );
  const nodes = data.nodes.filter(
    (n) =>
      filter === "All" || visible.some((v) => v.a === n.id || v.b === n.id),
  );
  const mobile = width < 650;
  const columns = [...new Set(nodes.map((n) => n.col))].sort();
  const x = (n: Vertex) =>
    mobile
      ? 93 + nodes.filter((o) => o.col === n.col && o.row < n.row).length * 185
      : 104 + columns.indexOf(n.col) * 248;
  const y = (n: Vertex) =>
    mobile ? 46 + columns.indexOf(n.col) * 126 : 60 + n.row * 139;
  const w = Math.max(...nodes.map((n) => x(n) + (mobile ? 93 : 104)), 200),
    h = Math.max(...nodes.map((n) => y(n) + 62), 135);
  const fit =
    Math.min(1.35, width / w, full ? (window.innerHeight - 180) / h : 550 / h) *
    1;
  const scale = zoom === 0 ? fit : Math.max(0.9, fit) * zoom;
  const activity = (it: any) => ({
    tabIndex: 0,
    role: "button",
    onClick: () => P(it),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        P(it);
      }
    },
  });
  return (
    <div className={full ? "graph-full" : ""}>
      <div className="bar graphTools">
        <div className="actions">
          <select
            aria-label="Relationship filter"
            value={filter}
            onChange={(e) => F(e.target.value)}
          >
            {["All", "Observed", "Inferred", "Disputed"].map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "All relationships" : t}
              </option>
            ))}
          </select>
          <button
            className="light"
            onClick={() => {
              E(!expanded);
              Z(1);
            }}
          >
            {expanded ? "Focus graph" : "Expand connections"}
          </button>
        </div>
        <div className="actions">
          {[
            [ZoomOut, () => Z(Math.max(0.6, zoom - 0.25)), "Zoom out"],
            [ZoomIn, () => Z(Math.min(4, (zoom || fit) + 0.25)), "Zoom in"],
            [Scan, () => Z(0), "Fit graph"],
            [full ? Minimize : Maximize, () => U(!full), "Fullscreen"],
          ].map(([Icon, fn, name]: any) => (
            <button
              className="square"
              key={name}
              title={name}
              aria-label={name}
              onClick={fn}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      <div className="net" ref={panel}>
        {nodes.length ? (
          <svg
            width={w * scale}
            height={h * scale}
            viewBox={"0 0 " + w + " " + h}
            aria-label="Interactive evidence relationships"
          >
            {visible.map((l, i) => {
              const a = nodes.find((v) => v.id === l.a)!,
                b = nodes.find((v) => v.id === l.b)!;
              const mid = (x(a) + x(b)) / 2,
                center = (y(a) + y(b)) / 2;
              const path = "M" + x(a) + " " + y(a) + " L" + x(b) + " " + y(b);
              return (
                <g
                  {...activity(l)}
                  aria-label={a.title + " to " + b.title + " " + l.kind}
                  key={i}
                  className={"connector " + l.kind}
                >
                  <title>{l.basis}</title>
                  <path d={path} stroke="transparent" strokeWidth={26} />
                  <path
                    d={path}
                    stroke="currentColor"
                    strokeWidth={2.4}
                    strokeDasharray={l.kind === "Inferred" ? "6 5" : ""}
                  />
                  <circle
                    cx={mid}
                    cy={center}
                    r={11}
                    fill="white"
                    stroke="currentColor"
                  />
                  <text
                    x={mid}
                    y={center + 5}
                    fill="currentColor"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {l.kind === "Disputed" ? "!" : "i"}
                  </text>
                </g>
              );
            })}
            {nodes.map((n) => {
              const Icon = icons[n.kind],
                red = visible.some(
                  (e) => e.kind === "Disputed" && e.b === n.id,
                );
              return (
                <g
                  {...activity(n)}
                  key={n.id}
                  transform={"translate(" + x(n) + " " + y(n) + ")"}
                  aria-label={"Inspect " + n.title}
                  className={
                    "vertex " +
                    (red ? "red" : n.kind === "Transaction" ? "txnode" : "")
                  }
                >
                  <rect x="-85" y="-33" width="170" height="66" rx="8" />
                  <Icon x="-74" y="-11" width={21} height={21} />
                  <text x="-42" y="-3" fontSize={15} fontWeight={600}>
                    {n.title.length > 14 ? n.title.slice(0, 13) + "…" : n.title}
                  </text>
                  <text x="-42" y="16" fontSize={14}>
                    {n.description.slice(0, 20)}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : (
          <p>No relationships match this filter.</p>
        )}
      </div>
      <div className="legend">
        <span>━ Observed</span>
        <span>┄ Inferred</span>
        <span>━ Disputed</span>
        <span>Select a record or line to inspect it.</span>
      </div>
      {data.hidden > 0 && (
        <p>{data.hidden} additional incidents available in expanded view.</p>
      )}
      {!full && (
        <>
          <details>
            <summary>Relationship list · {visible.length}</summary>
            {visible.map((l, i) => (
              <button key={i} className="row" onClick={() => P(l)}>
                {l.basis} · {l.kind}
                <ChevronRight />
              </button>
            ))}
          </details>
          {data.other.length > 0 && (
            <details>
              <summary>Other transactions · {data.other.length}</summary>
              {data.other.map((c: any) => (
                <div key={c.tx}>
                  <p>
                    {c.tx} ·{" "}
                    {r.rows
                      .find((x: any) => x.id === c.record)
                      ?.amounts.map((a: any) => a.join(" "))
                      .join(", ")}{" "}
                    · No dispute or conflicting record flagged.{" "}
                    {c.links.some((l: any) => l.method === "Shared recipient")
                      ? "Recipient overlap alone does not establish a common incident."
                      : "No shared recipient detected."}
                  </p>
                  <Originals q={q} ids={c.related} />
                </div>
              ))}
            </details>
          )}
        </>
      )}
      {picked && (
        <Drawer
          title={picked.title || picked.kind + " relationship"}
          close={() => P(null)}
        >
          {picked.reason ? (
            <>
              <Tag tone={picked.kind === "Disputed" ? "danger" : "neutral"}>
                {picked.kind}
              </Tag>
              <p>{picked.reason}</p>
              <h3>Compared attributes</h3>
              {picked.basis}
              <h3>Method</h3>
              {picked.method}
            </>
          ) : (
            <>
              <p>{picked.description}</p>
              {data.links
                .filter((l) => [l.a, l.b].includes(picked.id))
                .map((l, i) => (
                  <button className="row" key={i} onClick={() => P(l)}>
                    {l.basis}
                    <ChevronRight />
                  </button>
                ))}
            </>
          )}
          <h3>Supporting evidence</h3>
          <Originals q={q} ids={picked.ids} />
          <Tech value={picked} />
        </Drawer>
      )}
    </div>
  );
}
