import React, { useState, useEffect } from "react";
import { ChevronRight, Layers, Files, FolderOpen } from "lucide-react";
import choices from "./choices.json";
import { loadScenario } from "./scenarios";
import { Tag } from "./ui";
import { formatError } from "./inquiries";
export default function Library({ own, resume, choose }: any) {
  const [mode, M] = useState(0),
    [cat, C] = useState(Object.keys(choices)[0]),
    [cases, A] = useState<any[]>([]),
    [filter, F] = useState(""),
    [text, T] = useState(""),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [limit, L] = useState(18);
  useEffect(() => {
    if (mode && !cases.length)
      fetch("/api/catalog")
        .then((x) => x.json())
        .then((d) => A(d.cases))
        .catch(() =>
          E(
            "Scenario catalogue unavailable. Reopen New Investigation after the local engine starts.",
          ),
        );
  }, [mode]);
  async function pick([name, key, note]: any) {
    B(true);
    E("");
    try {
      choose(await loadScenario(cases, name, key, note));
    } catch (e) {
      E(formatError(e));
    } finally {
      B(false);
    }
  }
  const rows =
    mode === 2
      ? cases
          .filter((c) => !filter || c.Type === filter)
          .map((c) => [
            c.Scenario,
            c["Test ID"],
            c.Category + " · " + c.Type + " · " + c.Endpoint,
            c.Type,
          ])
      : text
        ? Object.values(choices).flat()
        : (choices as any)[cat];
  const shown = rows.filter((x: any) =>
    x.join(" ").toLowerCase().includes(text.toLowerCase()),
  );
  return (
    <div className="sheet">
      {!mode ? (
        <>
          <h2>How would you like to begin?</h2>
          {[
            [
              Layers,
              "Choose Ready-to-Use Scenario",
              "Start from a prepared example or explore the workbook.",
              () => M(1),
            ],
            [
              Files,
              "Submit My Own Evidence",
              "Paste messages, upload records or enter a payment.",
              own,
            ],
            [
              FolderOpen,
              "Continue Existing Investigation",
              "Return to a saved case on this device.",
              resume,
            ],
          ].map(([Icon, t, n, fn]: any) => (
            <button key={t} className="row" onClick={fn}>
              <Icon />
              <div>
                <b>{t}</b>
                <p>{n}</p>
              </div>
              <ChevronRight />
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="bar">
            <h2>Scenario library</h2>
            <button
              className="light"
              onClick={() => {
                M(mode === 1 ? 2 : 1);
                T("");
                L(18);
              }}
            >
              {mode === 1
                ? "Advanced workbook library"
                : "Ready-to-use scenarios"}
            </button>
          </div>
          <label>
            Search scenarios
            <input
              type="search"
              placeholder="Name, keyword or test ID"
              value={text}
              onChange={(e) => {
                T(e.target.value);
                L(18);
              }}
            />
          </label>
          {mode === 1 && !text ? (
            <div className="actions">
              {Object.keys(choices).map((t) => (
                <button
                  key={t}
                  className={cat === t ? "mainbtn" : "light"}
                  onClick={() => C(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          ) : mode === 2 ? (
            <select
              aria-label="Scenario type"
              value={filter}
              onChange={(e) => F(e.target.value)}
            >
              <option value="">All scenario types</option>
              {["Positive", "Negative", "Edge"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : null}
          {error ? (
            <p role="alert">{error}</p>
          ) : !cases.length || busy ? (
            <p role="status">Loading scenarios…</p>
          ) : (
            <>
              <p>{shown.length} scenarios · Synthetic evidence</p>
              {shown.slice(0, limit).map((x: any) => (
                <button
                  className="row"
                  key={x[0] + x[1]}
                  onClick={() => pick(x)}
                >
                  <div>
                    <b>{x[0]}</b>
                    <p>{x[2]}</p>
                  </div>
                  <Tag>
                    {x[3] ||
                      (Array.isArray(x[1]) || x[1] === "benign"
                        ? "Evidence"
                        : "Workbook")}
                  </Tag>
                  <ChevronRight />
                </button>
              ))}
              {limit < shown.length && (
                <button onClick={() => L(limit + 30)}>Show more</button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
