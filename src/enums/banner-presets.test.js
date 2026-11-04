import { describe, it, expect, vi, afterEach } from "vitest";
import { resolveBanner, BANNER_PRESETS } from "./banner-presets";

describe("BANNER_PRESETS", () => {
  it("maps ScheduledMaintenance to warning variant", () => {
    expect(BANNER_PRESETS.ScheduledMaintenance).toEqual({ variant: "warning", icon: "alert" });
  });

  it("maps NewRelease to info variant", () => {
    expect(BANNER_PRESETS.NewRelease).toEqual({ variant: "info", icon: "info" });
  });

  it("maps DegradedPerformance to error variant", () => {
    expect(BANNER_PRESETS.DegradedPerformance).toEqual({
      variant: "error",
      icon: "warning",
      dismissible: false,
    });
  });

  it("maps GeneralNotice to neutral variant", () => {
    expect(BANNER_PRESETS.GeneralNotice).toEqual({ variant: "neutral", icon: "info" });
  });
});

describe("resolveBanner", () => {
  let dateSpy;

  afterEach(() => {
    dateSpy?.mockRestore();
  });

  it("returns null when bannerItem is null", () => {
    expect(resolveBanner(null)).toBeNull();
  });

  it("returns null when bannerItem has no type", () => {
    expect(resolveBanner({ id: "test" })).toBeNull();
  });

  it("returns null for an unknown type", () => {
    expect(resolveBanner({ id: "test", type: "UnknownType" })).toBeNull();
  });

  it("resolves a ScheduledMaintenance banner with link as string URL", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-20T01:00:00Z").getTime());

    const input = {
      id: "maint-001",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-20T02:00:00Z",
      endsAt: "2026-07-20T04:00:00Z",
      details: {
        description: "Database migration in progress",
        link: "https://status.example.com",
      },
    };

    const result = resolveBanner(input);

    expect(result).toEqual({
      id: "maint-001",
      phase: "pre",
      variant: "warning",
      icon: "alert",
      description: "Database migration in progress",
      linkHref: "https://status.example.com",
      dismissible: true,
    });
  });

  it("uses preDisplayText and warning chrome when now is between displayStartsAt and startsAt", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T01:30:00Z").getTime());

    const input = {
      id: "maint-002",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: {
        description: "Scheduled database migration",
        preDisplayText: "Maintenance begins in less than an hour - please save your work",
        postDisplayText: "Maintenance completed successfully",
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe(
      "Maintenance begins in less than an hour - please save your work"
    );
    expect(result.variant).toBe("warning");
    expect(result.icon).toBe("alert");
  });

  it("uses postDisplayText and success chrome when now is between endsAt and displayEndsAt", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T04:10:00Z").getTime());

    const input = {
      id: "maint-003",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      phase: "Upcoming",
      details: {
        description: "Scheduled database migration",
        preDisplayText: "Maintenance begins soon",
        postDisplayText: "Maintenance completed successfully",
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe("Maintenance completed successfully");
    expect(result.variant).toBe("success");
    expect(result.icon).toBe("check_circle");
  });

  it("returns null for ScheduledMaintenance during active period (now between startsAt and endsAt)", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T03:00:00Z").getTime());

    const input = {
      id: "maint-004",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: {
        description: "Maintenance in progress",
        preDisplayText: "Upcoming message",
        postDisplayText: "Post message",
      },
    };

    expect(resolveBanner(input)).toBeNull();
  });

  it("does not apply success chrome to non-ScheduledMaintenance types after endsAt", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T04:10:00Z").getTime());

    const input = {
      id: "release-001",
      type: "NewRelease",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: {
        description: "Release notes",
        postDisplayText: "Release window closed",
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe("Release window closed");
    expect(result.variant).toBe("info");
    expect(result.icon).toBe("info");
  });

  it("falls back to description when preDisplayText is null during pre-display period", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T01:30:00Z").getTime());

    const input = {
      id: "maint-005",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: {
        description: "Default maintenance message",
        preDisplayText: null,
        postDisplayText: null,
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe("Default maintenance message");
  });

  it("falls back to description when postDisplayText is null during post-display period", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T04:10:00Z").getTime());

    const input = {
      id: "maint-006",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: {
        description: "Default maintenance message",
        preDisplayText: null,
        postDisplayText: null,
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe("Default maintenance message");
  });

  it("uses description when startsAt/endsAt are absent", () => {
    const input = {
      id: "rel-001",
      type: "NewRelease",
      details: {
        description: "Version 2.5 is live",
        preDisplayText: null,
        postDisplayText: null,
      },
    };

    const result = resolveBanner(input);

    expect(result.description).toBe("Version 2.5 is live");
    expect(result.variant).toBe("info");
  });

  it("returns empty linkHref when link is null", () => {
    const input = {
      id: "gen-001",
      type: "GeneralNotice",
      details: { description: "No link banner", link: null },
    };

    const result = resolveBanner(input);

    expect(result.linkHref).toBe("");
  });

  it("returns empty description when details is missing", () => {
    const input = { id: "gen-002", type: "GeneralNotice" };

    const result = resolveBanner(input);

    expect(result.description).toBe("");
  });

  it("returns null when current time is before displayStartsAt", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-06-01T00:00:00Z").getTime());

    const input = {
      id: "maint-007",
      type: "ScheduledMaintenance",
      displayStartsAt: "2026-07-10T01:00:00Z",
      details: { description: "Too early" },
    };

    expect(resolveBanner(input)).toBeNull();
  });

  it("returns null when current time is after displayEndsAt", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-08-01T00:00:00Z").getTime());

    const input = {
      id: "maint-008",
      type: "ScheduledMaintenance",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: { description: "Too late" },
    };

    expect(resolveBanner(input)).toBeNull();
  });

  it("resolves banner within display window", () => {
    dateSpy = vi.spyOn(Date, "now").mockReturnValue(new Date("2026-07-10T01:30:00Z").getTime());

    const input = {
      id: "maint-009",
      type: "ScheduledMaintenance",
      startsAt: "2026-07-10T02:00:00Z",
      endsAt: "2026-07-10T04:00:00Z",
      displayStartsAt: "2026-07-10T01:00:00Z",
      displayEndsAt: "2026-07-10T04:15:00Z",
      details: { description: "Within window" },
    };

    const result = resolveBanner(input);

    expect(result).not.toBeNull();
    expect(result.id).toBe("maint-009");
  });

  it("resolves banner when display window fields are absent", () => {
    const input = {
      id: "gen-003",
      type: "GeneralNotice",
      details: { description: "No time constraints" },
    };

    const result = resolveBanner(input);

    expect(result).not.toBeNull();
  });
});
