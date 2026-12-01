import { groupOfRow } from "../../../../Analytics/analyticsUtils";

export const buildScopeInsight = (analytics, scope, rows = []) => {
  const attention = analytics.byGroup.attention || 0;
  const oldestAge = analytics.oldestOpen[0]?.age;

  if (scope === "company") {
    const blocked = attention;
    const open = analytics.open || 0;
    const byType = new Map();
    rows.forEach((row) => {
      const group = groupOfRow(row);
      if (!group || group === "draft" || group === "resolved") return;
      const type = row.requestType || "Other";
      byType.set(type, (byType.get(type) || 0) + 1);
    });
    const top = [...byType.entries()].sort((a, b) => b[1] - a[1])[0];
    const topLabel = top?.[0];
    const topCount = top?.[1] || 0;
    const topPct = open > 0 ? Math.round((topCount / open) * 100) : 0;

    if (blocked > 0 && topLabel && topPct > 0) {
      return `Team has ${blocked} blocked case${blocked === 1 ? "" : "s"} — ${topLabel} make up ${topPct}% of open work`;
    }
    return `Team has ${open} open cases across ${analytics.total} loaded`;
  }

  const attentionVerb = attention === 1 ? "needs" : "need";
  if (attention > 0 && oldestAge != null) {
    return `${attention} case${attention === 1 ? "" : "s"} ${attentionVerb} your attention · oldest waiting ${oldestAge} day${oldestAge === 1 ? "" : "s"}`;
  }
  if (attention > 0) {
    return `${attention} case${attention === 1 ? "" : "s"} ${attentionVerb} your attention`;
  }
  const progress = analytics.byGroup.progress || 0;
  if (progress > 0) {
    return `${progress} case${progress === 1 ? "" : "s"} in progress on your desk`;
  }
  return "You're caught up on open work";
};