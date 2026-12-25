import React, { useState } from "react";
import { UploadCloud, Plus, FileText, ChevronRight } from "lucide-react";
import {
  artifact,
  Artifact,
  Inquiry,
  importFile,
  label,
  formatError,
} from "./inquiries";
import { Tag, Evidence, Drawer } from "./ui";
export default function Submit({
  q,
  update,
  sample,
}: {
  q: Inquiry;
  update: (q: Inquiry) => void;
  sample: () => void;
}) {
  const [mode, M] = useState(0),
    [kind, K] = useState("SMS"),
    [edit, D] = useState(-1),
    [x, X] = useState(artifact("SMS", "")),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [idx, I] = useState(0);
  function change(items: Artifact[]) {
    if (items.length > 32) {
      E("Use up to 32 artifacts.");
      return;
    }
    if (
      q.analysis &&
      !confirm(
        "Changing evidence clears the current analysis, tracked requests and report. Continue?",
      )
    )
      return;
    update({
      ...q,
      items,
      analysis: undefined,
      reached: 0,
      tasks: {},
      closed: false,
    });
    M(0);
    D(-1);
    E("");
    I(0);
  }
  async function upload(files: File[]) {
    B(true);
    E("");
    try {
      const added = [];
      for (const file of files) added.push(await importFile(file, kind));
      if (added.length) change(q.items.concat(added));
    } catch (e) {
      E(formatError(e));
    } finally {
      B(false);
    }
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    let a = x;
    if (mode === 2) {
      const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<
        string,
        string
      >;
      const { date, amount, unit, ...rest } = data;
      a = artifact(
        "Transaction",
        [
          date && new Date(date).toISOString(),
          ...Object.entries(rest)
            .filter(([k, v]) => v)
            .map(([k, v]) => k + "=" + v),
          unit,
          amount,
        ]
          .filter(Boolean)
          .join(" "),
      );
    }
    change(
      edit < 0 ? [...q.items, a] : q.items.map((v, i) => (i === edit ? a : v)),
    );
  }
  const types = [
    "SMS",
    "Email",
    "Chat",
    "URL",
    "Authentication",
    "Transaction",
    "Statement",
    "Receipt",
    "Text",
    "Screenshot",
  ].map((k) => (
    <option key={k} value={k}>
      {k === "Text" ? "Text · complaint or decoded QR" : k}
    </option>
  ));
  return (
    <>
      <label>
        Investigation name
        <input
          value={q.title}
          maxLength={100}
          onFocus={(e) => e.target.select()}
          onChange={(e) => update({ ...q, title: e.target.value })}
        />
      </label>
      <div className="actions">
        <button
          className="light"
          onClick={() => {
            X(artifact(kind, ""));
            M(1);
          }}
        >
          <Plus />
          Paste text
        </button>
        <button className="light" onClick={() => M(2)}>
          <Plus />
          Enter transaction
        </button>
        <button className="light" onClick={() => M(3)}>
          <UploadCloud />
          Upload files
        </button>
        {!q.items.length && (
          <button onClick={sample}>Open synthetic sample</button>
        )}
      </div>
      {!q.items.length && (
        <label
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            M(3);
            upload([...e.dataTransfer.files]);
          }}
        >
          <UploadCloud />
          Drop files here or <button onClick={() => M(3)}>browse files</button>
          <p>
            TXT, CSV, EML, LOG, PNG or JPEG · 4 MB each · Synthetic evidence
            only
          </p>
        </label>
      )}
      {q.items.length > 0 && (
        <>
          <h3>Submitted evidence · {q.items.length} / 32</h3>
          <div className="artlist">
            {q.items.map((v, i) => (
              <button
                key={i}
                aria-pressed={idx === i}
                className="row"
                onClick={() => I(i)}
              >
                <FileText />
                <div>
                  <b>
                    {label(i)} · {v.kind}
                  </b>
                  <p>{v.name || v.text.slice(0, 72)}</p>
                </div>
                <Tag
                  tone={
                    !q.analysis
                      ? "neutral"
                      : q.analysis.rows.some(
                            (r: any) => r.artifact === label(i),
                          )
                        ? "good"
                        : "warn"
                  }
                >
                  {!q.analysis
                    ? "Ready"
                    : q.analysis.rows.some((r: any) => r.artifact === label(i))
                      ? "Extracted"
                      : "Review"}
                </Tag>
                <ChevronRight />
              </button>
            ))}
          </div>
          <div className="bar">
            <h3>{label(idx)} · Evidence details</h3>
            <button
              onClick={() => {
                D(idx);
                X(q.items[idx]);
                M(1);
              }}
            >
              Edit evidence
            </button>
          </div>
          <Evidence q={q} idx={idx} />
        </>
      )}
      {mode !== 0 && (
        <Drawer
          title={
            mode === 3
              ? "Upload files"
              : mode === 2
                ? "Enter transaction"
                : edit < 0
                  ? "Paste text"
                  : "Edit evidence"
          }
          close={() => {
            if (!busy) {
              M(0);
              D(-1);
              E("");
            }
          }}
        >
          {mode === 3 ? (
            <>
              <label>
                Record type for text and log files
                <select value={kind} onChange={(e) => K(e.target.value)}>
                  {types}
                </select>
              </label>
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!busy) upload([...e.dataTransfer.files]);
                }}
              >
                Drop files or choose files
                <input
                  disabled={busy}
                  type="file"
                  multiple
                  accept=".txt,.csv,.eml,.log,.jpg,.jpeg,.png"
                  onChange={(e) => upload(Array.from(e.target.files || []))}
                />
              </label>
              <p role="status">
                {busy
                  ? "Reading files…"
                  : "CSV imports as statements, EML as email. Check screenshot transcripts before analysis."}
              </p>
            </>
          ) : (
            <form onSubmit={save}>
              {mode === 2 ? (
                <>
                  <div className="extracted">
                    {Object.entries({
                      tx: "Transaction ID",
                      from: "Sender",
                      to: "Recipient",
                      user: "User ID (optional)",
                      session: "Session (optional)",
                    }).map(([key, name]) => (
                      <label key={key}>
                        {name}
                        <input
                          name={key}
                          required={!name.includes("optional")}
                          pattern="[a-zA-Z0-9_]+"
                          maxLength={32}
                        />
                      </label>
                    ))}
                    <label>
                      Local date and time
                      <input type="datetime-local" name="date" />
                    </label>
                    <label>
                      Amount
                      <input
                        name="amount"
                        required
                        type="number"
                        min=".01"
                        step=".01"
                      />
                    </label>
                    <label>
                      Currency
                      <select name="unit">
                        <option>INR</option>
                        <option>USD</option>
                      </select>
                    </label>
                    <label>
                      Status
                      <select name="status">
                        <option>settled</option>
                        <option>pending</option>
                        <option>failed</option>
                      </select>
                    </label>
                    <label>
                      Disputed
                      <select name="disputed" required>
                        <option value="">Choose</option>
                        <option value="false">No</option>
                        <option value="true">Yes</option>
                      </select>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <label>
                    Evidence type
                    <select
                      value={x.kind}
                      disabled={!!x.image}
                      onChange={(e) => X({ ...x, kind: e.target.value })}
                    >
                      {types}
                    </select>
                  </label>
                  <label>
                    {x.image ? "Screenshot transcript" : "Evidence text"}
                    <textarea
                      required
                      rows={7}
                      maxLength={16000}
                      value={x.text}
                      onChange={(e) => X({ ...x, text: e.target.value })}
                    />
                  </label>
                  <details>
                    <summary>Optional provenance</summary>
                    <label>
                      Reference SHA-256
                      <input
                        pattern="[a-fA-F0-9]{64}"
                        value={x.reference}
                        onChange={(e) => X({ ...x, reference: e.target.value })}
                      />
                    </label>
                    <label>
                      Manual note
                      <input
                        maxLength={600}
                        value={x.manual}
                        onChange={(e) => X({ ...x, manual: e.target.value })}
                      />
                    </label>
                  </details>
                </>
              )}
              <div className="bar">
                <button className="mainbtn">
                  {edit < 0 ? "Add evidence" : "Save changes"}
                </button>
                {edit >= 0 && (
                  <button
                    type="button"
                    onClick={() => change(q.items.filter((_, i) => i !== edit))}
                  >
                    Remove evidence
                  </button>
                )}
              </div>
            </form>
          )}
          {err && <p role="alert">{err}</p>}
        </Drawer>
      )}
    </>
  );
}
