import { EXTERNAL_STATUS_BADGE_CLASS } from "../TicketView/utils/StatusBadgeUtils";

const DAY = 86400000;

export const STATUS_GROUPS = [
  { key: "draft", label: "Draft", color: "#fbad26" },
  { key: "new", label: "New", color: "#a3a6b1" },
  { key: "progress", label: "In progress", color: "#0063a3" },
  { key: "attention", label: "Needs attention", color: "#dc362e" },
  { key: "resolved", label: "Resolved", color: "#1e8a44" },
];

const CLASS_TO_GROUP = {
  "status-badge-new": "new",
  "status-badge-waiting": "draft",
  "status-badge-closed": "resolved",
  "status-badge-approved": "resolved",
  "status-badge-rejected": "attention",
  "status-badge-in-progress": "progress",
};

export const groupOfRow = (row) => {
  if (row.draftId || row.requestType === "Draft" || row.requestType === "Submitting...")
    return "draft";
  return CLASS_TO_GROUP[EXTERNAL_STATUS_BADGE_CLASS[row.status]] || "progress";
};

const countBy = (rows, fn) => {
  const m = new Map();
  rows.forEach((r) => {
    const k = fn(r);
    if (k && k !== "--") m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Derive every analytic from table rows. Pure; safe on empty input. */
export const computeAnalytics = (rows, now = Date.now()) => {
  const total = rows.length;
  const withGroup = rows.map((r) => ({ ...r, _g: groupOfRow(r) }));
  const byGroup = Object.fromEntries(STATUS_GROUPS.map((g) => [g.key, 0]));
  withGroup.forEach((r) => (byGroup[r._g] += 1));

  const submitted = withGroup.filter((r) => r.submittedAt && !isNaN(new Date(r.submittedAt)));
  const open = submitted.filter((r) => ["new", "progress", "attention"].includes(r._g));
  const ages = open.map((r) => Math.max(0, (now - new Date(r.submittedAt).getTime()) / DAY));
  const avgOpenAge = ages.length ? ages.reduce((a, b) => a + b, 0) / ages.length : 0;

  const aging = [
    { label: "0–7 d", min: 0, max: 7 },
    { label: "8–30 d", min: 7, max: 30 },
    { label: "31–60 d", min: 30, max: 60 },
    { label: "60+ d", min: 60, max: Infinity },
  ].map((b) => ({ label: b.label, value: ages.filter((a) => a >= b.min && a < b.max).length }));

  // Daily volume for the last 84 days (12 weeks) -> heatmap + trend
  const today = startOfDay(new Date(now));
  const days = Array.from({ length: 84 }, (_, i) => ({ t: today - (83 - i) * DAY, value: 0 }));
  submitted.forEach((r) => {
    const idx = 83 - Math.round((today - startOfDay(new Date(r.submittedAt))) / DAY);
    if (idx >= 0 && idx < 84) days[idx].value += 1;
  });
  const weekly = Array.from({ length: 12 }, (_, w) => ({
    label: new Date(days[w * 7].t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    value: days.slice(w * 7, w * 7 + 7).reduce((s, d) => s + d.value, 0),
  }));
  const last4 = weekly.slice(-4).reduce((s, w) => s + w.value, 0);
  const prev4 = weekly.slice(-8, -4).reduce((s, w) => s + w.value, 0);
  const trendPct = prev4 ? Math.round(((last4 - prev4) / prev4) * 100) : null;

  // Stacked status per request type
  const types = countBy(rows, (r) => (groupOfRow(r) === "draft" ? null : r.requestType)).slice(0, 6);
  const typeStack = types.map((t) => ({
    label: t.label,
    value: t.value,
    parts: STATUS_GROUPS.map((g) => ({
      ...g,
      value: withGroup.filter((r) => r.requestType === t.label && r._g === g.key).length,
    })),
  }));

  return {
    total,
    byGroup,
    open: byGroup.new + byGroup.progress + byGroup.attention,
    resolutionRate: total - byGroup.draft ? Math.round((byGroup.resolved / (total - byGroup.draft)) * 100) : 0,
    avgOpenAge,
    aging,
    days,
    weekly,
    trendPct,
    typeStack,
    topParts: countBy(rows, (r) => r.partNumber).slice(0, 6),
    topRequesters: countBy(rows, (r) => r.contactEmail).slice(0, 5),
    oldestOpen: open
      .map((r) => ({ ...r, age: Math.floor((now - new Date(r.submittedAt).getTime()) / DAY) }))
      .sort((a, b) => b.age - a.age)
      .slice(0, 5),
  };
};

/** Deterministic demo data so the analytics always look good with a thin/empty table. */
export const buildSampleRows = (now = Date.now()) => {
  let s = 42;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = (arr, weights) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    let x = rnd() * sum;
    for (let i = 0; i < arr.length; i++) if ((x -= weights[i]) < 0) return arr[i];
    return arr[0];
  };
  const types = ["Dealer Warranty Claim", "Support Ticket", "RMA Repair", "Service Support Case", "RMA Replacement"];
  const statuses = ["New", "In Progress", "Pending Parts", "Waiting On Customer", "Need Info", "Resolved", "Closed", "Approved"];
  const parts = ["R12i GNSS", "SPS986", "TSC7 Controller", "S7 Total Station", "DA2 Receiver", "R780"];
  const users = ["a.kumar@dealer.com", "m.rossi@geo.eu", "j.smith@survey.com", "l.chen@build.cn", "p.nair@terra.in"];
  return Array.from({ length: 140 }, (_, i) => {
    const ageDays = Math.floor(Math.pow(rnd(), 1.4) * 84);
    return {
      caseNumber: `0${3000000 + i}`,
      requestType: pick(types, [5, 4, 3, 3, 1]),
      status: pick(statuses, [3, 5, 3, 2, 2, 5, 4, 2]),
      partNumber: pick(parts, [5, 4, 3, 3, 2, 1]),
      contactEmail: pick(users, [4, 3, 3, 2, 1]),
      subject: `Sample case ${i + 1}`,
      submittedAt: new Date(now - ageDays * DAY - rnd() * DAY).toISOString(),
    };
  }).concat(
    Array.from({ length: 6 }, (_, i) => ({
      draftId: `d${i}`, requestType: "Draft", status: "--", partNumber: "--", contactEmail: "--",
    }))
  );
};

export const MIN_REAL_ROWS = 8;
