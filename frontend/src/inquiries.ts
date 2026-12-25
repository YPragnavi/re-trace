import { enrich } from "./intel";
export type Artifact = {
  kind: string;
  text: string;
  reference: string;
  image: string;
  manual: string;
  name?: string;
};
export type Inquiry = {
  id: string;
  title: string;
  sample: boolean;
  updated: number;
  step: number;
  reached: number;
  items: Artifact[];
  analysis?: any;
  sc?: any;
  history?: any[];
  group?: string;
  tasks: Record<string, string>;
  closed?: boolean;
};
export const stages = [
  "Submit evidence",
  "Detect patterns",
  "Connect evidence",
  "Investigate cause",
  "Verify findings",
  "Investigation summary",
];
export const steps = [
  "Evidence",
  "Patterns",
  "Connections",
  "Cause",
  "Verification",
  "Summary",
];
export const empty = (sample = false): Inquiry => ({
  id: "INV-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
  title: sample
    ? "Disputed transfers · Shared recipient"
    : "Untitled investigation",
  sample,
  updated: Date.now(),
  step: 0,
  reached: 0,
  items: [],
  tasks: {},
});
export const artifact = (kind: string, text: string): Artifact => ({
  kind,
  text,
  reference: "",
  manual: "",
  image: "",
});
export const label = (i: number) => "E" + String(i + 1).padStart(2, "0");
export const title = (q: Inquiry) => q.title.trim() || "Untitled investigation";
export const day = (n: number) =>
  new Date(n).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function money(totals: any) {
  return (
    Object.entries(totals || {})
      .map(
        ([unit, x]) =>
          unit +
          " " +
          Number(x).toLocaleString("en-IN", { maximumFractionDigits: 2 }),
      )
      .join(" · ") || "—"
  );
}
export const exposures = (all: Inquiry[]) => {
  const totals: any = {};
  for (const q of all)
    for (const [k, v] of Object.entries(q.analysis?.reportedTotals || {}))
      totals[k] = (totals[k] || 0) + Number(v);
  return money(totals);
};
export function findings(r: any) {
  return (r?.rows || []).flatMap((row: any) =>
    row.signals.map((name: string) => ({ name, row })),
  );
}
export function requests(q: Inquiry) {
  return (q.analysis?.incidents || []).flatMap((c: any) =>
    c.next
      .filter((s: string) => !s.startsWith("No escalation"))
      .map((text: string, i: number) => ({
        id: c.tx + "-" + i,
        tx: c.tx,
        text,
        reason: text.startsWith("Reconcile")
          ? "Determine which value belongs to the payment before linking recipients."
          : text.includes("binding")
            ? "Distinguish customer approval from unauthorized device use."
            : text.includes("link-open")
              ? "Establish whether the message was acted on before the login."
              : text.includes("processor")
                ? "Separate legitimate merchant activity from a shared destination of concern."
                : "Check the initiating session and order of events.",
      })),
  );
}
export const pending = (q: Inquiry) =>
  requests(q).filter((t: any) => q.tasks[t.id] === "Pending");
export const attention = (q: Inquiry) =>
  !q.closed &&
  !!(
    q.analysis?.conflicts.length ||
    q.analysis?.integrity.some((x: any) => x.state === "Mismatch") ||
    q.analysis?.rows.some((x: any) => x.warnings.length || x.signals.length) ||
    pending(q).length
  );
export async function api(path: string, items?: Artifact[]) {
  const res = await fetch(
    "/api/raw/" + path,
    items
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        }
      : {},
  );
  if (!res.ok) {
    const info = await res.json().catch(() => null);
    throw Error(
      typeof info?.detail === "string"
        ? info.detail
        : "Cannot process these records. Check the file type and size, then try again.",
    );
  }
  return res.json();
}
export const analyze = (items: Artifact[]) =>
  api("investigate", items).then((a) => enrich(a, items));
export async function importFile(file: File, kind: string): Promise<Artifact> {
  if (file.size > 4000000) throw Error("Choose a file smaller than 4 MB.");
  if (file.type.startsWith("image/")) {
    if (!["image/png", "image/jpeg"].includes(file.type))
      throw Error("Use a PNG or JPEG screenshot.");
    const { createWorker } = await import("tesseract.js");
    const path = location.origin + "/ocr/";
    const worker = await createWorker(["eng", "tel"], 1, {
      workerPath: path + "worker.min.js",
      corePath: path + "core.wasm.js",
      langPath: path,
      cacheMethod: "none",
      workerBlobURL: false,
    });
    try {
      const { data } = await worker.recognize(file);
      const image = await new Promise<string>((ok, fail) => {
        const reader = new FileReader();
        reader.onload = () => ok(String(reader.result).split(",")[1]);
        reader.onerror = fail;
        reader.readAsDataURL(file);
      });
      if (data.text.length > 16000)
        throw Error(
          "The transcript exceeds 16,000 characters. Use a smaller image.",
        );
      return { ...artifact("Screenshot", data.text), image, name: file.name };
    } finally {
      await worker.terminate();
    }
  }
  if (!/\.(txt|csv|eml|log)$/i.test(file.name))
    throw Error("Supported files are TXT, CSV, EML, LOG, PNG and JPEG.");
  const text = await file.text();
  if (!text.trim() || text.length > 16000)
    throw Error("Upload a nonempty text file with up to 16,000 characters.");
  return {
    ...artifact(
      /\.csv$/i.test(file.name)
        ? "Statement"
        : /\.eml$/i.test(file.name)
          ? "Email"
          : kind,
      text,
    ),
    name: file.name,
  };
}
let database: Promise<IDBDatabase> | undefined;
export async function store(
  action: "read" | "save" | "delete",
  q?: Inquiry,
): Promise<Inquiry[]> {
  if (!database)
    database = new Promise((ok, fail) => {
      const init = indexedDB.open("retrace-investigations", 1);
      init.onupgradeneeded = () =>
        init.result.createObjectStore("cases", { keyPath: "id" });
      init.onsuccess = () => ok(init.result);
      init.onerror = () => fail(init.error);
    });
  const db = await database;
  return new Promise((ok, fail) => {
    const tx = db.transaction(
        "cases",
        action === "read" ? "readonly" : "readwrite",
      ),
      s = tx.objectStore("cases");
    if (q && action === "save") s.put(q);
    if (q && action === "delete") s.delete(q.id);
    const get = s.getAll();
    tx.oncomplete = () => ok(get.result.sort((a, b) => b.updated - a.updated));
    tx.onabort = () => fail(tx.error);
  });
}
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function formatError(e: any) {
  return e instanceof Error
    ? e.message
    : "Processing failed. Check the evidence and try again.";
}
export const limitations =
  "Synthetic records only. Matching identifiers and event order cannot establish who acted, whether a request was followed or whether funds were lost. A matching digest establishes byte equality only.";
