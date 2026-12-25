import React, { useState, useEffect, useRef } from "react";
import {
  ScanSearch,
  Plus,
  Play,
  ArrowLeft,
  RotateCcw,
  Upload,
  Trash2,
  ArrowRight,
  ChevronRight,
  Download,
} from "lucide-react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
} from "@xyflow/react";
import "./raw.css";
type Exhibit = {
  kind: string;
  text: string;
  reference: string;
  manual: string;
  image: string;
};
const blank = (): Exhibit => ({
  kind: "Text",
  text: "",
  reference: "",
  manual: "",
  image: "",
});
const kinds = [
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
];
const display = (x: any) =>
  typeof x === "string" ? x : JSON.stringify(x, null, 2);
function Detail({ value, title, open = false }: any) {
  return (
    <details open={open}>
      <summary>{title}</summary>
      <pre>{display(value)}</pre>
    </details>
  );
}
function Tags({ items }: any) {
  return (
    <div className="rtags">
      {items.map((x: any, i: number) => (
        <span key={i}>{x}</span>
      ))}
    </div>
  );
}
function Wire({ stages, choose, current }: any) {
  return (
    <div style={{ height: 250 }}>
      <ReactFlow
        nodes={stages.map((s: any, i: number) => ({
          id: "" + i,
          position: { x: (i < 4 ? i : 7 - i) * 186, y: i < 4 ? 0 : 100 },
          targetPosition:
            i === 4 ? Position.Top : i > 4 ? Position.Right : Position.Left,
          sourcePosition:
            i === 3 ? Position.Bottom : i > 3 ? Position.Left : Position.Right,
          data: { label: i + 1 + "  " + s.name },
          style: {
            background: i === current ? "#007F86" : "white",
            color: i === current ? "white" : "#172B3D",
            borderColor: "#007F86",
            fontSize: 14,
          },
        }))}
        edges={stages.slice(1).map((_: any, i: number) => ({
          id: "e" + i,
          source: String(i),
          target: String(i + 1),
          markerEnd: { type: MarkerType.ArrowClosed, color: "#3568A8" },
          style: { stroke: "#3568A8", strokeWidth: 2 },
        }))}
        fitView
        onNodeClick={(_, n) => choose(+n.id)}
        onEdgeClick={(_, e) => choose(+e.target)}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
const code = (i: number) => "E" + String(i + 1).padStart(2, "0");
export default function Raw({ exit }: any) {
  const [items, setItems] = useState<Exhibit[]>([]),
    [idx, I] = useState(0),
    [tab, T] = useState(0),
    [r, R] = useState<any>(),
    [tx, X] = useState(0),
    [busy, B] = useState(""),
    [err, E] = useState(""),
    [node, N] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  const current = items[idx];
  async function investigate(data: Exhibit[]) {
    B("Analyzing…");
    E("");
    try {
      const response = await fetch("/api/raw/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: data }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(display(result.detail));
      R(result);
      X(0);
      N(0);
    } catch (e) {
      E(String(e));
    } finally {
      B("");
    }
  }
  async function load() {
    try {
      B("Loading…");
      const data = await (await fetch("/api/raw/demo")).json();
      setItems(data);
      I(0);
      T(0);
      await investigate(data);
    } catch (e) {
      B("");
      E(String(e));
    }
  }
  useEffect(() => {
    load();
  }, []);
  function replace(data: Exhibit[], i: number) {
    R(null);
    setItems(data);
    I(i);
    T(0);
    E("");
  }
  function edit(patch: Partial<Exhibit>) {
    replace(
      items.map((x, i) => (i === idx ? { ...x, ...patch } : x)),
      idx,
    );
  }
  async function read(f: File) {
    if (!f) return;
    B("Reading local file…");
    E("");
    try {
      if (f.size > 4000000) throw Error("Choose a file smaller than 4 MB");
      if (f.type.startsWith("image/")) {
        if (!["image/png", "image/jpeg"].includes(f.type))
          throw Error("Use a PNG or JPEG screenshot");
        B("Reading English and Telugu with local OCR…");
        const { createWorker } = await import("tesseract.js");
        const path = location.origin + "/ocr/";
        const w = await createWorker(["eng", "tel"], 1, {
          workerPath: path + "worker.min.js",
          corePath: path + "core.wasm.js",
          langPath: path,
          cacheMethod: "none",
          workerBlobURL: false,
        });
        try {
          const text = (await w.recognize(f)).data.text;
          const reader = new FileReader();
          const url = await new Promise<string>((resolve, reject) => {
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(f);
          });
          edit({
            kind: "Screenshot",
            text,
            image: url.split(",")[1],
            reference: "",
          });
        } finally {
          await w.terminate();
        }
      } else edit({ image: "", text: await f.text(), reference: "" });
    } catch (e) {
      E(String(e));
    } finally {
      B("");
      if (file.current) file.current.value = "";
    }
  }
  function exportRun() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }),
    );
    a.download = "raw-investigation.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const c = r?.incidents[tx];
  const rows = r?.rows.filter((x: any) => x.artifact === code(idx)) || [];
  const open = (id: string) => {
    I(Number(id.split(".")[0].slice(1)) - 1);
    T(0);
  };
  const refs = (ids: string[]) => (
    <span className="refs">
      {ids.map((v, i) => (
        <button key={i} onClick={() => open(v)}>
          {v}
        </button>
      ))}
    </span>
  );
  const tabs = [
    "Artifacts",
    "Pipeline",
    "Languages",
    "Relationships",
    "Timeline",
    "Root cause",
    "Integrity",
  ];
  return (
    <div className="raw">
      <div className="rawtop">
        <button onClick={exit}>
          <ArrowLeft size={16} />
          Workspace
        </button>
        <b>RE:TRACE</b>
        <span>Synthetic evidence only</span>
        <button disabled={!!busy} onClick={load}>
          <RotateCcw size={15} />
          Restore demo
        </button>
        <button disabled={!r} onClick={exportRun}>
          <Download size={15} />
          Export analysis
        </button>
      </div>
      <div className="rawbody">
        <div className="rhead">
          <div>
            <h1>Raw Evidence Intelligence</h1>
            <p>
              Local processing · No external URL visits · No real credentials or
              personal records
            </p>
          </div>
          <button
            disabled={!!busy || !items.length}
            className="primary"
            onClick={() => investigate(items)}
          >
            <Play size={15} />
            {busy || "Analyze artifacts"}
          </button>
        </div>
        {err && <pre role="alert">{err}</pre>}
        <div className="rtabs">
          {tabs.map((name, i) => (
            <button
              key={i}
              disabled={i > 0 && !r}
              className={tab === i ? "ron" : ""}
              onClick={() => T(i)}
            >
              {name}
            </button>
          ))}
        </div>
        {r && (
          <div className="rsummary">
            {items.length} artifacts · {r.rows.length} records ·{" "}
            {r.incidents.length} transaction IDs · {r.conflicts.length} field
            conflicts{" "}
            <b>
              Reported disputed exposure &nbsp;{" "}
              {Object.entries(r.reportedTotals)
                .map(([k, v]) => k + " " + v)
                .join(" / ") || "None counted"}
            </b>
          </div>
        )}
        {tab === 0 && (
          <div className="rcols">
            <section>
              <h2>
                Evidence{" "}
                <button
                  disabled={!!busy || items.length >= 32}
                  onClick={() => replace([...items, blank()], items.length)}
                >
                  <Plus size={14} />
                  Add
                </button>
              </h2>
              <button
                disabled={!!busy}
                className="startempty"
                onClick={() => replace([blank()], 0)}
              >
                Start empty
              </button>
              {items.map((x, i) => (
                <button
                  disabled={!!busy}
                  className={"ritem " + (idx === i ? "ron" : "")}
                  key={i}
                  onClick={() => I(i)}
                >
                  <code>{code(i)}</code> {x.kind}
                </button>
              ))}
            </section>
            {current && (
              <section>
                <h2>
                  Original · {code(idx)}{" "}
                  <button
                    disabled={!!busy || items.length === 1}
                    aria-label="Remove artifact"
                    onClick={() =>
                      replace(
                        items.filter((_, i) => i !== idx),
                        0,
                      )
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </h2>
                <fieldset disabled={!!busy}>
                  <div className="rbar">
                    <select
                      aria-label="Evidence type"
                      value={current.kind}
                      disabled={!!current.image}
                      onChange={(e) => edit({ kind: e.target.value })}
                    >
                      {kinds.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <button onClick={() => file.current?.click()}>
                      <Upload size={14} />
                      Import text or image
                    </button>
                    <input
                      hidden
                      type="file"
                      ref={file}
                      accept=".txt,.csv,.eml,.png,.jpg,.jpeg"
                      onChange={(e) => read(e.target.files![0])}
                    />
                  </div>
                  {current.image && (
                    <>
                      <img
                        alt="Original screenshot"
                        src={
                          "data:image/" +
                          (current.image.startsWith("/9j") ? "jpeg" : "png") +
                          ";base64," +
                          current.image
                        }
                      />
                      <p>OCR transcript · unverified derivative</p>
                    </>
                  )}
                  <textarea
                    aria-label="Artifact text"
                    readOnly={!!current.image}
                    placeholder="Paste English or Telugu text, a URL or a synthetic record"
                    value={current.text}
                    maxLength={16000}
                    onChange={(e) => edit({ text: e.target.value })}
                  />
                  <label>
                    Reference SHA-256 · optional
                    <input
                      aria-label="Digest"
                      value={current.reference}
                      onChange={(e) => edit({ reference: e.target.value })}
                    />
                  </label>
                  <label>
                    Manual indicators · excluded from computation
                    <input
                      aria-label="Manual notes"
                      value={current.manual}
                      onChange={(e) => edit({ manual: e.target.value })}
                    />
                  </label>
                </fieldset>
                <details>
                  <summary>Input formats and limits</summary>
                  <p>
                    One event per line. Use ISO dates with offsets, INR or USD
                    amounts, email addresses and full URLs. Examples below use
                    explicit fields. Statement CSV accepts these field names as
                    headers. PNG and JPEG are processed locally. Review the
                    transcript before relying on extracted details.
                  </p>
                  <pre>
                    {
                      "2026-12-03T10:00:00Z user=U1 session=S1 tx=TX10 from=AC01 to=AC02 INR 50 status=settled disputed=true\n\n2026-12-03T09:58:00Z user=U1 session=S1 result=success new_device=true"
                    }
                  </pre>
                  <p>
                    32 items, 100 lines, 16,000 characters per item. Editing
                    clears results. Start empty resets the batch.
                  </p>
                </details>
              </section>
            )}
            <section>
              <h2>Automatic extraction</h2>
              {!r ? (
                <p>Analyze to refresh results.</p>
              ) : !rows.length ? (
                <p>No usable lines detected.</p>
              ) : (
                rows.map((v: any) => (
                  <div className="fragment" key={v.id}>
                    <code>
                      {v.id} · {v.origin}
                    </code>
                    <Tags items={[...v.signals, ...v.warnings]} />
                    {Object.entries({
                      Fields: v.fields,
                      Amounts: v.amounts,
                      Identifiers: v.identifiers,
                      URLs: v.urls,
                      Hosts: v.hosts,
                      Emails: v.emails,
                      Times: v.timestamps,
                      Concepts: v.language?.matches,
                    }).map(([k, val]: any) =>
                      val && Object.keys(val).length ? (
                        <div className="rfield" key={k}>
                          <b>{k}</b>
                          <span>
                            {Object.entries(val)
                              .map(([a, b]: any) =>
                                k === "Concepts"
                                  ? a
                                  : k === "Fields"
                                    ? a + " = " + b
                                    : Array.isArray(b)
                                      ? b.join(" ")
                                      : b,
                              )
                              .join(" · ")}
                          </span>
                        </div>
                      ) : null,
                    )}
                    {v.rules.length > 0 && (
                      <Detail
                        title="Workbook rule evaluation"
                        value={v.rules}
                      />
                    )}
                    <Detail title="Full fragment and provenance" value={v} />
                  </div>
                ))
              )}
            </section>
          </div>
        )}
        {r && tab === 1 && (
          <section>
            <h2>Executed dependency graph</h2>
            <p>
              Choose an operation or connector to inspect its handoff. Branches
              depend on available evidence.
            </p>
            <Wire stages={r.stages} current={node} choose={N} />
            <h2>{r.stages[node].name}</h2>
            <p>{r.stages[node].method}</p>
            <p>
              Input ·{" "}
              {node
                ? r.stages[node - 1].output.join(", ")
                : "Original artifact bytes and text"}
            </p>
            {r.stages[node].output.map((k: string) => (
              <Detail key={node + k} title={"Output · " + k} value={r[k]} />
            ))}
          </section>
        )}
        {r && tab === 2 && (
          <section>
            <h2>English and Telugu concept comparison</h2>
            <p>
              Unicode normalization → approximate Roman rendering → phrase
              lookup → set intersection. A shared concept is not a common
              sender. Limited demonstration vocabulary.
            </p>
            {!r.comparisons.length && (
              <p>Provide two message or text records.</p>
            )}
            {r.comparisons.map((z: any, i: number) => (
              <div key={i} className="rpair">
                {refs([z.left, z.right])}
                <strong>{z.relation}</strong>
                <span>
                  {z.intersection} shared / {z.union} combined
                </span>
                <Tags items={z.shared} />
                <Detail
                  title="Compare normalized text, transliteration and phrase matches"
                  value={{
                    comparison: z,
                    records: r.rows
                      .filter((v: any) => [z.left, z.right].includes(v.id))
                      .map((v: any) => v.language),
                  }}
                />
              </div>
            ))}
          </section>
        )}
        {r && tab === 3 && (
          <section>
            <h2>Evidence relationships</h2>
            {r.fanIn.map((v: any, i: number) => (
              <Detail
                key={i}
                title={
                  v.inputs.recipient +
                  " · " +
                  v.result.distinct +
                  " distinct payer(s) · P-077"
                }
                value={v}
              />
            ))}
            {r.conflicts.map((v: any, i: number) => (
              <Detail
                key={i}
                open
                title={"Conflict · " + v.tx + " / " + v.field}
                value={v}
              />
            ))}
            <table>
              <thead>
                <tr>
                  <th>Records</th>
                  <th>Relationship</th>
                  <th>Shared key</th>
                </tr>
              </thead>
              <tbody>
                {r.links.map((e: any, i: number) => (
                  <tr key={i}>
                    <td>{refs([e.source, e.target])}</td>
                    <td>{e.method}</td>
                    <td>
                      <code>{e.key}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>Exact matches only. No automatic merging of incidents.</p>
          </section>
        )}
        {r && tab === 4 && (
          <section>
            <h2>Event sequence · UTC</h2>
            {r.timeline.map((e: any) => (
              <div className="event" key={e.id}>
                <code>{e.at}</code>
                {refs([e.id])}
                <b>{e.kind}</b>
                <Tags items={r.rows.find((v: any) => v.id === e.id).signals} />
              </div>
            ))}
            <p>Unordered records {refs(r.undated)}</p>
            <Detail title="Eligible predecessor links" value={r.ordered} />
          </section>
        )}
        {r && tab === 5 && (
          <section>
            <h2>Competing hypotheses</h2>
            <div className="rtabs">
              {r.incidents.map((v: any, i: number) => (
                <button
                  key={i}
                  className={i === tx ? "ron" : ""}
                  onClick={() => X(i)}
                >
                  {v.tx}
                </button>
              ))}
            </div>
            {!c ? (
              <p>No transaction identifier to trace.</p>
            ) : (
              <div className="rcase">
                <p>
                  Observation {refs(c.related)} ·{" "}
                  {c.trigger.join(", ") || "No dispute signal"} ·{" "}
                  {c.reportedExposure || c.qualification}
                </p>
                <Detail
                  title="Observed record and contributing factors"
                  value={{ observed: c.observed, factors: c.factors }}
                />
                <h3>Backward trace · later to earlier</h3>
                {c.paths.length ? (
                  c.paths.map((path: string[], i: number) => (
                    <div className="rpath" key={i}>
                      {path.map((v, j) => (
                        <React.Fragment key={v}>
                          {j > 0 && (
                            <span>
                              ←{" "}
                              {
                                r.ordered.find(
                                  (e: any) =>
                                    e.source === v && e.target === path[j - 1],
                                )?.basis
                              }
                            </span>
                          )}
                          {refs([v])}
                        </React.Fragment>
                      ))}
                    </div>
                  ))
                ) : (
                  <p>No admissible predecessor.</p>
                )}
                {c.integrityExceptions.length > 0 && (
                  <p role="alert">
                    Reference mismatch · Recheck{" "}
                    {c.integrityExceptions.join(", ")} before relying on this
                    trace.
                  </p>
                )}
                <h3>Immediate hypothesis</h3>
                {c.immediate}
                <h3>Possible origin</h3>
                {c.mechanism}
                <p>
                  Evidence roles are qualitative. Direct conflicts require
                  reconciliation first. Ordered session evidence supports a
                  sequence. Shared endpoints supply context only.
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>Explanation</th>
                      <th>Weight</th>
                      <th>Reasoning</th>
                      <th>What remains open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.hypotheses.map((h: any) => (
                      <tr key={h.name}>
                        <td>{h.name}</td>
                        <td>{h.weight}</td>
                        <td>
                          {h.reason}
                          <Detail title="Evidence" value={h.support} />
                        </td>
                        <td>{h.limit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h3>Next evidence in review order</h3>
                {c.next.map((s: string, i: number) => (
                  <p key={i}>
                    {i + 1}. {s}
                  </p>
                ))}
                <p>
                  Reported exposure is counted once per settled disputed ID. It
                  is not verified loss. No common actor or cause has been
                  established.
                </p>
              </div>
            )}
          </section>
        )}
        {r && tab === 6 && (
          <section>
            <h2>SHA-256 verification</h2>
            <p>
              Demo references were created at sample generation. Text is hashed
              as UTF-8. Images are hashed separately from OCR. Equality does not
              prove authorship.
            </p>
            {r.integrity.map((v: any) => (
              <Detail
                key={v.id}
                title={
                  v.id +
                  " · " +
                  v.scope +
                  " · " +
                  v.state +
                  " / " +
                  v.length +
                  " bytes"
                }
                value={v}
              />
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
