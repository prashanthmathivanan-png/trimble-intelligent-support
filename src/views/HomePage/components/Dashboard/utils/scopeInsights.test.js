import { describe, expect, it } from "vitest";
import { buildScopeInsight } from "./scopeInsights";

const baseAnalytics = {
  total: 10,
  open: 5,
  byGroup: { attention: 0, progress: 0, new: 0, resolved: 0, draft: 0 },
  oldestOpen: [],
};

describe("buildScopeInsight", () => {
  it("uses singular verb for one case needing attention", () => {
    const analytics = {
      ...baseAnalytics,
      byGroup: { ...baseAnalytics.byGroup, attention: 1 },
    };
    expect(buildScopeInsight(analytics, "me")).toBe("1 case needs your attention");
  });

  it("uses plural verb for multiple cases needing attention", () => {
    const analytics = {
      ...baseAnalytics,
      byGroup: { ...baseAnalytics.byGroup, attention: 2 },
    };
    expect(buildScopeInsight(analytics, "me")).toBe("2 cases need your attention");
  });

  it("includes oldest waiting days with correct grammar", () => {
    const analytics = {
      ...baseAnalytics,
      byGroup: { ...baseAnalytics.byGroup, attention: 1 },
      oldestOpen: [{ age: 1 }],
    };
    expect(buildScopeInsight(analytics, "me")).toBe(
      "1 case needs your attention · oldest waiting 1 day"
    );

    const plural = {
      ...analytics,
      byGroup: { ...baseAnalytics.byGroup, attention: 3 },
      oldestOpen: [{ age: 4 }],
    };
    expect(buildScopeInsight(plural, "me")).toBe(
      "3 cases need your attention · oldest waiting 4 days"
    );
  });
});