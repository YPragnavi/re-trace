import { Hub, Inspector } from "./Hub";
import { derive } from "./intel";
import ScenarioLibrary from "./Library";
import { ScenarioBar, Editor, WorkbookStage } from "./Scenario";
import { execute, validate, source } from "./scenarios";
import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  FolderOpen,
  Library,
  Files,
  Settings,
  Plus,
  Menu,
  X,
  ScanSearch,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Save,
  HardDrive,
  FlaskConical,
  Check,
  Orbit,
  Compass,
} from "lucide-react";
import {
  Inquiry,
  empty,
  store,
  analyze,
  api,
  attention,
  exposures,
  title,
  day,
  pending,
  money,
  stages,
  steps,
  formatError,
  label,
} from "./inquiries";
import { NoData, Tag, Drawer, Evidence } from "./ui";
import Connections from "./Connections";
import Submit from "./Submit";
import { Patterns, Cause, Verify, Report } from "./Findings";
import "./product.css";
const nav = [
  "Intelligence Overview",
  "Analyze Evidence",
  "Investigations",
  "Evidence Library",
  "Reports",
  "Settings",
  "Threat Discovery",
  "Financial Network",
];
const icons = [
  LayoutDashboard,
  Plus,
  FolderOpen,
  Library,
  Files,
  Settings,
  ScanSearch,
  Orbit,
];
const help = [
  "Check the source records. Analyze the evidence, then select a record to compare it with the extracted fields.",
  "Select View analysis to see which conditions were met. A detection is a reason to investigate.",
  "Select a line to see what links two records. Compare recorded destinations with receipts.",
  "Trace a payment backward. Remove a message in a temporary comparison to test whether the explanation changes.",
  "Check for conflicting records and track a request that could resolve the uncertainty.",
  "Review the disputed amount and open questions before exporting. The appendix contains the execution details.",
];
export default function Product() {
  const [entry, refresh] = useState(0);
  const [all, A] = useState<Inquiry[]>([]),
    [q, Q] = useState<Inquiry>(),
    [page, P] = useState(0),
    [menu, M] = useState(false),
    [tour, T] = useState(false),
    [busy, B] = useState("Opening workspace…"),
    [err, E] = useState(""),
    [saved, S] = useState(""),
    [inspect, I] = useState<any>(),
    [search, F] = useState("");
  useEffect(() => {
    store("read")
      .then(A)
      .catch((e) => E(formatError(e)))
      .finally(() => B(""));
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>(".product h1")?.focus();
  }, [page, q?.step, q?.id]);
  function go(i: number) {
    if (i === 1) refresh((k) => k + 1);
    P(i);
    M(false);
    I(null);
    T(false);
    Q(undefined);
    F("");
    S("");
    E("");
  }
  async function update(n: Inquiry) {
    const next = { ...n, updated: Date.now() };
    if (q?.analysis && !n.analysis && q.id === n.id)
      next.history = [
        ...(q.history || []),
        { items: q.items, analysis: q.analysis, updated: q.updated },
      ];
    if (
      q?.analysis &&
      !n.analysis &&
      q.id === n.id &&
      !n.sc &&
      n.items.length &&
      q.items !== n.items
    ) {
      B("Updating affected investigation…");
      try {
        next.analysis = await analyze(n.items);
        next.reached = 1;
      } catch (e) {
        E(formatError(e));
      } finally {
        B("");
      }
    }
    Q(next);
    S("Saving…");
    try {
      A(await store("save", next));
      S("Saved locally");
    } catch {
      S("Save failed");
      E("Unable to save on this device. Check browser storage and retry.");
    }
  }
  function open(n: Inquiry, step = n.step) {
    go(2);
    Q({ ...n, step });
  }
  async function sample(t = false) {
    B("Opening sample…");
    E("");
    try {
      const items = await api("demo");
      go(2);
      T(t);
      await update({ ...empty(true), items });
    } catch (e) {
      E(formatError(e));
    } finally {
      B("");
    }
  }
  const i = q?.step || 0;
  function stage(step: number) {
    if (q) {
      E("");
      update({ ...q, step, reached: Math.max(step, q.reached) });
    }
  }
  const running = React.useRef(false);
  async function run(advance = true) {
    if (!q || running.current) return;
    running.current = true;
    B("Running investigation…");
    E("");
    try {
      const n = await execute(q);
      await update({ ...n, step: advance ? 1 : 0 });
    } catch (e) {
      E(formatError(e));
    } finally {
      running.current = false;
      B("");
    }
  }
  async function next() {
    if (!q) return;
    if (q.analysis || q.sc?.run) return stage(i + 1);
    if (q.sc) return run();
    B("Analyzing evidence…");
    E("");
    try {
      const analysis = await analyze(q.items);
      await update({ ...q, analysis, reached: 1 });
    } catch (e) {
      E(formatError(e));
    } finally {
      B("");
    }
  }
  async function launch() {
    B("Analyzing three synthetic submissions…");
    E("");
    try {
      const items = await api("demo"),
        group = "Synthetic · " + empty().id;
      for (const [title, ids] of [
        ["Support message", [0, 1, 2, 3, 10]],
        ["Chat and dispute", [4, 5, 6]],
        ["Travel booking", [7, 8, 9]],
      ] as [string, number[]][]) {
        const input = ids.map((i) => items[i]);
        if (title === "Support message")
          for (const [i, value] of [2100, 2300, 2200].entries())
            input.push({
              kind: "Transaction",
              text:
                "2026-12-0" +
                (i + 1) +
                "T08:0" +
                i +
                ":00+05:30 tx=TX90" +
                i +
                " from=AC01 to=AC40 INR " +
                value +
                " status=settled disputed=false",
              manual: "Synthetic prior posting",
              reference: "",
              image: "",
            });
        if (title === "Chat and dispute")
          input.push({
            kind: "Transaction",
            text: "2026-12-03T09:20:00+05:30 tx=TX104 from=AC77 to=AC90 INR 2000 status=settled disputed=false",
            reference: "",
            manual: "",
            image: "",
          });
        const analysis = await analyze(input);
        A(
          await store("save", {
            ...empty(true),
            title,
            group,
            analysis,
            items: input,
            reached: 1,
            step: 1,
          }),
        );
      }
      go(6);
    } catch (e) {
      E(formatError(e));
    } finally {
      B("");
    }
  }
  const track = all.flatMap((n) => pending(n).map((v: any) => ({ v, n })));
  const matches = all.filter((n) =>
    (title(n) + n.id).toLowerCase().includes(search.toLowerCase()),
  );
  const list =
    page === 0
      ? all.slice(0, 5)
      : page === 4
        ? matches.filter((n) => n.reached === 5)
        : matches;
  const links = (
    <>
      {[0, 1, 6, 2, 7, 4, 5].map((j) => {
        const t = nav[j];
        const Icon = icons[j];
        return (
          <button
            key={t}
            aria-current={page === j ? "page" : undefined}
            onClick={() => go(j)}
          >
            <Icon />
            {t}
          </button>
        );
      })}
    </>
  );
  const add = (
    <button className="mainbtn" onClick={() => go(1)}>
      <Plus />
      New Investigation
    </button>
  );
  const samples = (
    <div className="actions">
      <button className="light" onClick={() => sample(true)}>
        <Compass />
        Start guided tour
      </button>
      <button onClick={() => sample()}>Open synthetic sample</button>
    </div>
  );
  return (
    <div className="product">
      <div className="rail" role="navigation" aria-label="Main">
        <div className="word">
          <ScanSearch />
          RE:TRACE
        </div>
        {links}
        <div className="foot">
          Financial intelligence
          <br />
          Synthetic workspace
        </div>
      </div>
      {menu && (
        <Drawer title="Navigation" close={() => M(false)}>
          <div className="mobileLinks">{links}</div>
        </Drawer>
      )}
      <div className="desk">
        <div className="top">
          <button aria-label="Open navigation" onClick={() => M(true)}>
            <Menu />
          </button>
          <b>RE:TRACE</b>
          <ChevronRight />
          {q ? "Investigation" : nav[page]}
          <span>
            <HardDrive />
            Local workspace
          </span>
        </div>
        <div className="canvas" role="main" inert={busy ? true : undefined}>
          <div className="bar pageTitle">
            <div>
              <div className="byline">
                {q ? (
                  <>
                    {q.id} · {title(q)}{" "}
                    {q.sample ? (
                      <Tag>Synthetic sample</Tag>
                    ) : (
                      !q.sc && <Tag>User-Provided Evidence</Tag>
                    )}
                  </>
                ) : (
                  "Financial intelligence"
                )}
              </div>
              <h1 tabIndex={-1}>{q ? stages[i] : nav[page]}</h1>
            </div>
            {q ? (
              <div className="actions">
                <p aria-live="polite">{saved}</p>
                <button className="light" onClick={() => update(q)}>
                  <Save />
                  Save investigation
                </button>
              </div>
            ) : (
              page !== 5 && page !== 1 && add
            )}
          </div>
          {err && <p role="alert">{err}</p>}
          {q ? (
            <>
              <div className="stepper">
                {steps.map((s, j) => (
                  <button
                    key={s}
                    aria-label={"Step " + (j + 1) + " · " + stages[j]}
                    aria-current={i === j ? "step" : undefined}
                    disabled={j > q.reached}
                    onClick={() => stage(j)}
                  >
                    <span>{j < i ? <Check /> : j + 1}</span>
                    <b>{s}</b>
                  </button>
                ))}
              </div>
              {tour && (
                <div className="tour">
                  <Compass />
                  <div>
                    <b>Guided tour · {i + 1} of 6</b>
                    <div>{help[i]}</div>
                  </div>
                  <button aria-label="End tour" onClick={() => T(false)}>
                    <X />
                  </button>
                </div>
              )}
              <div className="sheet" key={i}>
                {q.sc && <ScenarioBar q={q} update={update} />}
                {q.sc && i === 0 ? (
                  <Editor q={q} update={update} run={run} />
                ) : q.sc?.c ? (
                  <WorkbookStage q={q} />
                ) : i === 0 ? (
                  <Submit q={q} sample={() => sample()} update={update} />
                ) : i === 1 ? (
                  <>
                    {q.sc &&
                      q.analysis.comparisons.map((v: any, j: number) => (
                        <details key={j}>
                          <summary>
                            {v.left} / {v.right} · {v.relation}
                          </summary>
                          <p>
                            Shared concepts · {v.shared.join(", ") || "None"} ·{" "}
                            {v.intersection} of {v.union} distinct concepts
                          </p>
                          <p>
                            Left only · {v.leftOnly.join(", ")} · Right only ·{" "}
                            {v.rightOnly.join(", ")}
                          </p>
                        </details>
                      ))}
                    {q.analysis.discovery?.map((v: any, j: number) => (
                      <details key={j}>
                        <summary>
                          {v.pattern} · {v.status}
                        </summary>
                        <p>
                          {v.method} · {v.records.join(", ")}
                        </p>
                        <pre>{JSON.stringify(v, null, 2)}</pre>
                      </details>
                    ))}
                    <Patterns q={q} />
                  </>
                ) : i === 2 ? (
                  <Connections q={q} />
                ) : i === 3 ? (
                  <Cause q={q} />
                ) : i === 4 ? (
                  <Verify q={q} update={update} />
                ) : (
                  <Report q={q} />
                )}
              </div>
              {(q.analysis || q.sc?.run) && <Inspector q={q} update={update} />}
              <div className="bar bottom">
                <button onClick={() => (i ? stage(i - 1) : go(0))}>
                  <ArrowLeft />
                  Back
                </button>
                {i < 5 ? (
                  <button
                    disabled={q.sc ? !!validate(q).length : !q.items.length}
                    className="mainbtn"
                    onClick={next}
                  >
                    {
                      [
                        q.sc
                          ? q.sc.run
                            ? "Continue"
                            : q.sc.custom
                              ? "Recalculate Investigation"
                              : "Run Investigation"
                          : q.analysis
                            ? "Continue"
                            : "Analyze evidence",
                        "Connect evidence",
                        "Investigate cause",
                        "Verify findings",
                        "Generate investigation summary",
                      ][i]
                    }
                    <ArrowRight />
                  </button>
                ) : (
                  <button
                    className="light"
                    onClick={() => {
                      update({ ...q, closed: !q.closed });
                      go(4);
                    }}
                  >
                    {q.closed ? "Reopen investigation" : "Close investigation"}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {[0, 1, 6, 7].includes(page) && (
                <button className="light" onClick={launch}>
                  Run three-incident demo
                </button>
              )}
              {page === 1 && (
                <ScenarioLibrary
                  key={entry}
                  own={() => Q(empty())}
                  resume={() => go(2)}
                  choose={(n: Inquiry) => {
                    go(2);
                    update(n);
                  }}
                />
              )}
              {page === 0 && (
                <div className="stats">
                  {[
                    [
                      "Active investigations",
                      all.filter((n) => !n.closed).length,
                    ],
                    ["Requiring attention", all.filter(attention).length],
                    ["Reported disputed exposure", derive(all).exposure],
                    ["Pending requests", track.length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      {k}
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
              )}
              {page === 0 && all.some((x) => x.group) && (
                <Hub all={all} start={0} compact open={open} />
              )}
              {page === 6 || page === 7 ? (
                <Hub all={all} start={page === 7 ? 1 : 0} open={open} />
              ) : page === 1 ? null : page === 5 ? (
                <div className="sheet">
                  <h2>Workspace storage</h2>
                  <p>
                    Investigations and original files are saved in this browser.
                    Clearing site data removes them. Use synthetic records only.
                    Overview totals include synthetic submissions, counting
                    settled ledger IDs once. Ambiguous copies are excluded.
                  </p>
                  <button onClick={() => go(3)}>Evidence Library</button>
                  <details>
                    <summary>
                      Local retention · remove a case and its saved versions
                    </summary>
                    {all.map((n) => (
                      <button
                        key={n.id}
                        className="row"
                        onClick={async () => {
                          if (
                            confirm(
                              "Delete this local case and its history? Laboratory logs remain separate.",
                            )
                          )
                            A(await store("delete", n));
                        }}
                      >
                        Delete {n.title} · {n.id}
                      </button>
                    ))}
                  </details>
                  <h3>Learn the workflow</h3>
                  {samples}
                  <h3>Advanced tools</h3>
                  <p>
                    Explore workbook cases, execute validation checks or inspect
                    audit matrices.
                  </p>
                  <a className="mainbtn" href="#lab">
                    <FlaskConical />
                    Technical Laboratory
                  </a>
                </div>
              ) : (
                <>
                  <div className="sheet">
                    {page === 0 ? (
                      <div className="bar">
                        <h2>Recent investigations</h2>
                        {!!all.length && (
                          <button onClick={() => go(2)}>
                            View all
                            <ChevronRight />
                          </button>
                        )}
                      </div>
                    ) : (
                      <input
                        type="search"
                        placeholder="Search by investigation name or ID"
                        aria-label="Find investigation"
                        value={search}
                        onChange={(e) => F(e.target.value)}
                      />
                    )}
                    {page === 3 ? (
                      list.some((n) => n.items.length) ? (
                        list.map((n) =>
                          n.items.map((v, j) => (
                            <button
                              className="row"
                              key={n.id + j}
                              onClick={() => I({ n, j })}
                            >
                              <Library />
                              <div>
                                <b>
                                  {label(j)} · {v.name || v.kind}
                                </b>
                                <p>
                                  {title(n)} · {n.id}
                                </p>
                              </div>
                              <ChevronRight />
                            </button>
                          )),
                        )
                      ) : (
                        <NoData heading="No matching evidence">
                          Add evidence to an investigation to see it here.
                        </NoData>
                      )
                    ) : !list.length ? (
                      <NoData
                        heading={
                          page === 4
                            ? "No matching reports"
                            : search
                              ? "No matching investigations"
                              : "Start your first investigation"
                        }
                      >
                        {page === 4
                          ? "Generate a summary in Verify findings to save a report."
                          : search
                            ? "Try a different investigation name."
                            : "Add a message, receipt or payment record, or follow a guided sample."}
                      </NoData>
                    ) : (
                      list.map((n) => (
                        <button
                          key={n.id}
                          className="row"
                          onClick={() => open(n, page === 4 ? 5 : n.step)}
                        >
                          <FolderOpen />
                          <div>
                            <b>{title(n)}</b>
                            <p>
                              {source(n)} ·{n.id} · {day(n.updated)} ·{" "}
                              {n.items.length} artifacts
                            </p>
                          </div>
                          <b>{money(n.analysis?.reportedTotals)}</b>
                          <Tag
                            tone={
                              attention(n)
                                ? "warn"
                                : n.closed
                                  ? "good"
                                  : "neutral"
                            }
                          >
                            {n.closed
                              ? "Closed"
                              : attention(n)
                                ? "Needs review"
                                : steps[n.step]}
                          </Tag>
                          <ChevronRight />
                        </button>
                      ))
                    )}
                    {page === 0 && samples}
                  </div>
                  {page === 0 && (
                    <div className="sheet">
                      <h2>Pending evidence requests</h2>
                      {!track.length ? (
                        <p>
                          No tracked requests. Flag missing records during
                          verification to follow up here.
                        </p>
                      ) : (
                        track.map(({ v, n }) => (
                          <button
                            className="row"
                            key={n.id + v.id}
                            onClick={() => open(n, 4)}
                          >
                            <div>
                              {v.tx} · {v.text}
                              <p>{title(n)}</p>
                            </div>
                            <ChevronRight />
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
              {inspect && (
                <Drawer title={title(inspect.n)} close={() => I(null)}>
                  <Evidence q={inspect.n} idx={inspect.j} />
                  <button
                    className="mainbtn"
                    onClick={() => open(inspect.n, 0)}
                  >
                    Open investigation
                  </button>
                </Drawer>
              )}
            </>
          )}
        </div>
      </div>
      {busy && (
        <div className="waiting" role="status">
          {busy}
        </div>
      )}
    </div>
  );
}
