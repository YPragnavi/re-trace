import { money } from "./inquiries";
export function derive(cases: any[], ioc: any[] = []) {
  const entities = new Map<string, any[]>(),
    flows: any[] = [],
    signals: any[] = [],
    conflicts: any[] = [],
    observations: any[] = [],
    events: any[] = [],
    responses: any[] = [],
    history: any[] = [],
    routes: any[] = [];
  const ledger = new Map<string, any>(),
    totals: any = {},
    issues: string[] = [];
  for (const q of cases) {
    const a = q.analysis;
    if (!a) continue;
    const id = q.id;
    for (const row of a.rows) {
      const f = row.fields,
        ref = id + "/" + row.id,
        text =
          q.items[Number(row.artifact.slice(1)) - 1]?.text.split(/\r?\n/)[
            row.line - 1
          ] || "";
      const info = { ref, id, row, time: row.utc, text };
      events.push(info);
      function entity(type: string, value: string) {
        if (!value) return;
        const key = type + " · " + value;
        if (!entities.has(key)) entities.set(key, []);
        const group = entities.get(key)!;
        if (!group.some((x) => x.ref === ref))
          group.push({ ...info, type, value });
        if (["Domain", "URL", "Email", "Phone"].includes(type)) {
          const found = ioc.filter((x) => x.value === value);
          observations.push({
            ...info,
            type,
            value,
            source: found.length ? "Local IOC" : "Unavailable",
            found,
          });
        }
      }
      for (const k of ["to", "from", "device", "sender", "tx", "session"])
        entity(({ to: "Account", from: "Account" } as any)[k] || k, f[k]);
      for (const h of row.hosts) entity("Domain", h.toLowerCase());
      for (const url of row.urls) entity("URL", url);
      for (const email of row.emails) entity("Email", email);
      for (const n of text.match(/\+?\d{10,15}\b/g) || []) entity("Phone", n);
      for (const signal of row.signals) {
        signals.push({ ...info, signal });
        entity("Behaviour", signal);
        const payment = signal === "Disputed transaction";
        responses.push({
          ref,
          signal,
          action: payment
            ? "Request institution review of the posting"
            : signal.includes("device")
              ? "Verify the session through an authorized channel"
              : "Avoid the supplied link and independently confirm the sender",
          reason: signal,
          authorization: payment
            ? "Account holder or authorized reviewer"
            : "User review",
          state: "Suggested",
        });
      }
      if (!["Statement", "Transaction"].includes(row.kind) || !f.tx) continue;
      const [currency, amount] = row.amounts[0] || [];
      const entry: any = {
        ...info,
        ...{
          tx: f.tx,
          from: f.from,
          to: f.to,
          currency,
          amount: Number(amount),
          disputed: f.disputed?.toLowerCase() === "true",
          status: f.status?.toLowerCase(),
        },
      };
      const old = ledger.get(f.tx);
      if (old) {
        if (
          ["from", "to", "amount", "currency", "status", "disputed"].some(
            (k) => old[k] !== entry[k],
          )
        ) {
          old.conflict = true;
          issues.push(f.tx + " · inconsistent ledger copies excluded");
        }
        continue;
      }
      ledger.set(f.tx, entry);
    }
    for (const c of a.conflicts) {
      conflicts.push({ ...c, id });
      responses.push({
        ref: id,
        signal: c.tx,
        action:
          "Preserve both originals and obtain independent ledger evidence",
        reason: c.field + " conflict",
        authorization: "Authorized investigator",
        state: "Suggested",
      });
    }
    for (const v of a.integrity)
      if (v.state !== "Match")
        responses.push({
          ref: id + "/" + v.id,
          signal: v.state,
          action:
            "Preserve the artifact and obtain its original reference digest",
          reason: "Integrity unresolved",
          authorization: "Evidence custodian",
          state: "Suggested",
        });
  }
  for (const x of ledger.values()) {
    if (
      x.conflict ||
      x.status !== "settled" ||
      !x.currency ||
      !(x.amount > 0) ||
      x.row.amounts.length !== 1
    ) {
      issues.push(x.tx + " · excluded from settled flow");
      continue;
    }
    if (x.disputed)
      totals[x.currency] =
        (totals[x.currency] || 0) + Math.round(x.amount * 100);
    if (x.from && x.to) flows.push(x);
  }
  for (const k of Object.keys(totals)) totals[k] /= 100;
  flows.sort((a, b) => (a.time || "9999").localeCompare(b.time || "9999"));
  events.sort((a, b) => (a.time || "9999").localeCompare(b.time || "9999"));
  for (const x of flows) {
    const past = flows.filter(
      (y) =>
        y.from === x.from &&
        y.currency === x.currency &&
        y.time &&
        x.time &&
        y.time < x.time,
    );
    const amounts = past.map((y) => y.amount).sort((a, b) => a - b),
      n = past.length;
    const median = n
      ? (amounts[Math.floor(n / 2)] + amounts[Math.floor((n - 1) / 2)]) / 2
      : null;
    history.push({
      ...x,
      median,
      count: n,
      ratio: median ? x.amount / median : null,
      newRecipient: n ? !past.some((y) => y.to === x.to) : null,
      prior: past.map((y) => y.tx),
    });
  }
  const accounts = [...new Set(flows.flatMap((x) => [x.from, x.to]))];
  function walk(root: string, mode: string) {
    const todo = [root],
      visited = new Set<string>(),
      order: string[] = [],
      steps: any[] = [];
    while (todo.length) {
      const current = (mode === "DFS" ? todo.pop() : todo.shift())!;
      if (visited.has(current)) continue;
      visited.add(current);
      order.push(current);
      const next = flows
        .filter(
          (x) =>
            x.from === current || (mode === "Component" && x.to === current),
        )
        .map((x) => (x.from === current ? x.to : x.from));
      todo.push(...next.filter((v) => !visited.has(v)));
      steps.push({ current, next, frontier: [...todo] });
    }
    return { order, steps };
  }
  for (const root of accounts) {
    const incoming = flows.filter((x) => x.to === root),
      outgoing = flows.filter((x) => x.from === root);
    const bfs = walk(root, "BFS"),
      dfs = walk(root, "DFS");
    routes.push({
      root,
      bfs,
      dfs,
      component: walk(root, "Component").order,
      fanIn: new Set(incoming.map((x) => x.from)).size,
      fanOut: new Set(outgoing.map((x) => x.to)).size,
      cycle: incoming.some((x) => bfs.order.includes(x.from)),
      chronological: incoming.flatMap((x) =>
        outgoing
          .filter(
            (y) =>
              x.time && y.time && x.time < y.time && x.currency === y.currency,
          )
          .map((y) => [x.tx, y.tx]),
      ),
    });
  }
  const shared = [...entities].filter(
    ([k, v]) => new Set(v.map((x) => x.id)).size > 1,
  );
  return {
    shared,
    entities,
    events,
    signals,
    observations,
    conflicts,
    flows,
    history,
    routes,
    issues,
    totals,
    exposure: money(totals),
    responses,
  };
}
export async function enrich(a: any, items: any[] = []) {
  const tasks: any[] = [];
  const rows = a.rows;
  const run = async (n: string, observations: any, records: string[]) => {
    const id = n + "-P";
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "case",
          key: id,
          fixture: { test_id: id, pattern_id: n, observations },
        }),
      });
      const r = (await res.json()).results[0];
      tasks.push({
        pattern: n,
        records,
        observations,
        actual: r.actual,
        method: r.analysis.method,
        conditions: r.analysis.conditions,
        calculations: r.analysis.calculations,
        trace: r.trace,
        status: r.actual?.decision || "Insufficient evidence",
      });
    } catch {
      tasks.push({ pattern: n, records, status: "Execution error" });
    }
  };
  const data = derive([{ analysis: a, id: "local", items: [] }]);
  for (const x of data.history.slice(0, 32)) {
    if (x.median)
      await run("P-068", { historical_median: x.median, observed: x.amount }, [
        ...x.prior,
        x.tx,
      ]);
    else
      tasks.push({
        pattern: "P-068",
        records: [x.tx],
        status:
          "Insufficient evidence · no earlier settled same-currency payer history",
      });
  }
  for (const x of data.routes.filter((x) => x.fanOut > 1).slice(0, 16)) {
    const links = data.flows.filter((y) => y.from === x.root);
    await run(
      "P-078",
      { account: x.root, recipients: links.map((y) => y.to).join(",") },
      links.map((y) => y.tx),
    );
  }
  for (const [i, x] of items.entries()) {
    if (x.kind !== "Text") continue;
    const match = x.text.match(/upi:\/\/pay\?[^\s]+/i);
    if (!match) continue;
    const expected = x.text
      .match(/expected=(receive|pay)\b/i)?.[1]
      ?.toLowerCase();
    if (expected)
      await run("P-009", { qr_payload: "upi_pay", expected }, [
        "E" + String(i + 1).padStart(2, "0"),
      ]);
    else
      tasks.push({
        pattern: "P-009",
        records: ["E" + String(i + 1).padStart(2, "0")],
        status:
          "Insufficient evidence · supply expected=receive or expected=pay with the decoded QR payload",
      });
  }
  return { ...a, discovery: tasks };
}
