import { renderHook, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

const mockGetUserAccountId = vi.fn();
vi.mock("../../utils/PermissionUtils/perm-utils", () => ({
  getUserAccountId: (...args) => mockGetUserAccountId(...args),
}));

const mockResolveBanner = vi.fn();
vi.mock("../../enums/banner-presets", () => ({
  MAX_BANNERS_DISPLAYED: 2,
  BANNER_REFRESH_INTERVAL_MS: 2 * 60 * 1000,
  BANNER_REQUEST_FALLBACK_MIN_MS: 3000,
  BANNER_REQUEST_FALLBACK_JITTER_MS: 2000,
  resolveBanner: (...args) => mockResolveBanner(...args),
}));

const mockFetchBanners = vi.fn();
vi.mock("../../services/AccountManagementServices/bannersService", () => ({
  BannersService: {
    fetchBanners: (...args) => mockFetchBanners(...args),
  },
}));

const mockBroadcast = vi.fn();
const messageHandlers = new Map();
const mockOnMessage = vi.fn((type, handler) => {
  messageHandlers.set(type, handler);
});
const mockGetIsLeader = vi.fn(() => true);
let onBecomeLeaderCallback = null;
const mockSetOnBecomeLeader = vi.fn((callback) => {
  onBecomeLeaderCallback = callback;
});

vi.mock("../../services/LeaderElectionService/leaderElectionService", () => ({
  default: {
    broadcast: (...args) => mockBroadcast(...args),
    onMessage: (...args) => mockOnMessage(...args),
    getIsLeader: (...args) => mockGetIsLeader(...args),
    setOnBecomeLeader: (...args) => mockSetOnBecomeLeader(...args),
  },
}));

import useBanner, { isDismissed, markDismissed } from "./useBanner";

const MOCK_BANNERS = [
  {
    id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21",
    type: "ScheduledMaintenance",
    accountId: null,
    startsAt: "2026-07-25T02:00:00Z",
    endsAt: "2026-08-20T04:00:00Z",
    displayStartsAt: "2026-07-01T00:00:00Z",
    displayEndsAt: "2026-08-22T04:15:00Z",
    phase: "Upcoming",
    details: {
      description: "Scheduled database migration",
      preDisplayText:
        "Scheduled Maintenance: The system will be offline on July 20th from 02:00 AM to 04:00 AM UTC",
      postDisplayText:
        "Maintenance completed successfully. If you still see issues, contact support",
      link: "https://status.trimble.com/incidents/1234",
    },
  },
  {
    id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22",
    type: "NewRelease",
    accountId: null,
    startsAt: "2026-07-15T00:00:00Z",
    endsAt: "2026-07-25T00:00:00Z",
    displayStartsAt: "2026-07-01T00:00:00Z",
    displayEndsAt: "2026-07-25T23:59:59Z",
    phase: "Active",
    details: {
      description: "Version 2.5 is now live with improved performance and new features",
      preDisplayText: null,
      postDisplayText: null,
      link: null,
    },
  },
];

describe("isDismissed", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns false when bannerId is falsy", () => {
    expect(isDismissed(null)).toBe(false);
    expect(isDismissed("")).toBe(false);
  });

  it("returns false when banner has not been dismissed", () => {
    expect(isDismissed("banner-1")).toBe(false);
  });

  it("returns true when banner has been dismissed", () => {
    localStorage.setItem("banner_dismissed_banner-1_default", String(Date.now()));
    expect(isDismissed("banner-1")).toBe(true);
  });

  it("returns false and removes dismissed key after 24 hours", () => {
    const now = 1000000000;
    const dateSpy = vi.spyOn(Date, "now").mockReturnValue(now);
    localStorage.setItem("banner_dismissed_banner-1_default", String(now - 24 * 60 * 60 * 1000));

    expect(isDismissed("banner-1")).toBe(false);
    expect(localStorage.getItem("banner_dismissed_banner-1_default")).toBeNull();

    dateSpy.mockRestore();
  });

  it("returns true when dismissed key is still within 24 hours", () => {
    const now = 1000000000;
    const dateSpy = vi.spyOn(Date, "now").mockReturnValue(now);
    localStorage.setItem("banner_dismissed_banner-1_default", String(now - 23 * 60 * 60 * 1000));

    expect(isDismissed("banner-1")).toBe(true);

    dateSpy.mockRestore();
  });
});

describe("markDismissed", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("does nothing when bannerId is falsy", () => {
    markDismissed(null);
    expect(localStorage.length).toBe(0);
  });

  it("stores dismissed state in localStorage", () => {
    markDismissed("banner-1");
    expect(localStorage.getItem("banner_dismissed_banner-1_default")).toBeTruthy();
  });
});

describe("useBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    messageHandlers.clear();
    onBecomeLeaderCallback = null;
    mockGetIsLeader.mockReturnValue(true);
    mockGetUserAccountId.mockReturnValue("acc-123");
    mockFetchBanners.mockResolvedValue(MOCK_BANNERS);
    mockResolveBanner.mockImplementation((item) => ({
      id: item.id,
      phase: item.type === "ScheduledMaintenance" ? "pre" : "default",
      variant: item.type === "NewRelease" ? "info" : "warning",
      icon: item.type === "NewRelease" ? "info" : "alert",
      description: item.details?.preDisplayText || item.details?.description || "",
      linkHref: item.details?.link || "",
    }));
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  // ─── Fetch behaviour ───────────────────────────────────────────────────────

  it("fetches banners on cache miss", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    expect(mockFetchBanners).toHaveBeenCalledWith("acc-123");
  });

  it("broadcasts BANNERS_UPDATED after fetching to sync other open tabs", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    expect(mockBroadcast).toHaveBeenCalledWith({
      type: "BANNERS_UPDATED",
      banners: MOCK_BANNERS,
    });
  });

  it("refreshes banners on the polling interval", async () => {
    vi.useFakeTimers();

    renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockFetchBanners).toHaveBeenCalledTimes(1);
    });

    mockFetchBanners.mockClear();

    await act(async () => {
      vi.advanceTimersByTime(2 * 60 * 1000);
      await Promise.resolve();
    });

    expect(mockFetchBanners).toHaveBeenCalledTimes(1);
  });

  it("refreshes banners when the tab becomes visible", async () => {
    renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockFetchBanners).toHaveBeenCalledTimes(1);
    });

    mockFetchBanners.mockClear();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });

    expect(mockFetchBanners).toHaveBeenCalledTimes(1);
  });

  it("does not fetch banners when tab is not the leader", async () => {
    mockGetIsLeader.mockReturnValue(false);

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockGetIsLeader).toHaveBeenCalled();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();
    expect(mockBroadcast).toHaveBeenCalledWith({ type: "BANNERS_REQUEST" });
    expect(result.current.bannersData).toEqual([]);
  });

  it("does not fetch on polling interval or visibility change when tab is not the leader", async () => {
    vi.useFakeTimers();
    mockGetIsLeader.mockReturnValue(false);

    renderHook(() => useBanner());

    act(() => {
      messageHandlers.get("BANNERS_UPDATED")?.({ banners: MOCK_BANNERS });
    });

    mockBroadcast.mockClear();

    await act(async () => {
      vi.advanceTimersByTime(2 * 60 * 1000);
      await Promise.resolve();
    });

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();
    expect(mockBroadcast).toHaveBeenCalledWith({ type: "BANNERS_REQUEST" });
  });

  it("leader fetches banners when BANNERS_REQUEST is received", async () => {
    renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockFetchBanners).toHaveBeenCalledTimes(1);
    });

    mockFetchBanners.mockClear();

    await act(async () => {
      messageHandlers.get("BANNERS_REQUEST")?.({});
      await Promise.resolve();
    });

    expect(mockFetchBanners).toHaveBeenCalledTimes(1);
  });

  it("follower does not fetch when BANNERS_REQUEST is received", async () => {
    mockGetIsLeader.mockReturnValue(false);

    renderHook(() => useBanner());

    await act(async () => {
      messageHandlers.get("BANNERS_REQUEST")?.({});
      await Promise.resolve();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();
  });

  it("follower fetches once after jittered fallback when no BANNERS_UPDATED arrives", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    mockGetIsLeader.mockReturnValue(false);

    const { result } = renderHook(() => useBanner());

    await act(async () => {
      vi.advanceTimersByTime(3999);
      await Promise.resolve();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
    });

    await vi.waitFor(() => {
      expect(mockFetchBanners).toHaveBeenCalledTimes(1);
    });

    expect(result.current.bannersData.length).toBe(2);
    expect(mockBroadcast).toHaveBeenCalledWith({
      type: "BANNERS_UPDATED",
      banners: MOCK_BANNERS,
    });
  });

  it("cancels follower fallback fetch when BANNERS_UPDATED is received", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    mockGetIsLeader.mockReturnValue(false);

    const { result } = renderHook(() => useBanner());

    act(() => {
      messageHandlers.get("BANNERS_UPDATED")?.({ banners: MOCK_BANNERS });
    });

    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();
    expect(result.current.bannersData.length).toBe(2);
  });

  it("fetches banners when tab becomes leader via onBecomeLeader callback", async () => {
    mockGetIsLeader.mockReturnValue(false);

    renderHook(() => useBanner());

    expect(mockFetchBanners).not.toHaveBeenCalled();
    expect(onBecomeLeaderCallback).toBeTypeOf("function");

    mockGetIsLeader.mockReturnValue(true);

    await act(async () => {
      await onBecomeLeaderCallback?.();
    });

    expect(mockFetchBanners).toHaveBeenCalledWith("acc-123");
  });

  it("clears onBecomeLeader callback on unmount", () => {
    const { unmount } = renderHook(() => useBanner());

    unmount();

    expect(mockSetOnBecomeLeader).toHaveBeenCalledWith(null);
  });

  // ─── Cross-tab BANNERS_UPDATED listener ────────────────────────────────────

  it("registers BANNERS_UPDATED listener on mount", () => {
    renderHook(() => useBanner());

    expect(mockOnMessage).toHaveBeenCalledWith("BANNERS_UPDATED", expect.any(Function));
  });

  it("populates state when BANNERS_UPDATED is received from another tab", async () => {
    mockGetIsLeader.mockReturnValue(false);
    mockFetchBanners.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockOnMessage).toHaveBeenCalledWith("BANNERS_UPDATED", expect.any(Function));
    });

    act(() => {
      messageHandlers.get("BANNERS_UPDATED")?.({ banners: MOCK_BANNERS });
    });

    expect(result.current.bannersData.length).toBe(2);
  });

  // ─── Resolved banner shape ─────────────────────────────────────────────────

  it("returns resolved banners from the API response", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    expect(result.current.bannersData[0]).toMatchObject({
      id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21",
      variant: "warning",
      icon: "alert",
      linkHref: "https://status.trimble.com/incidents/1234",
    });
    expect(result.current.bannersData[1]).toMatchObject({
      id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22",
      variant: "info",
      icon: "info",
      linkHref: "",
    });
  });

  it("calls resolveBanner for each item in the data array", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    expect(mockResolveBanner).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21",
        type: "ScheduledMaintenance",
      })
    );
    expect(mockResolveBanner).toHaveBeenCalledWith(
      expect.objectContaining({ id: "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22", type: "NewRelease" })
    );
  });

  it("filters out banners where resolveBanner returns null", async () => {
    mockResolveBanner.mockReturnValue(null);

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockResolveBanner).toHaveBeenCalled();
    });

    expect(result.current.bannersData).toEqual([]);
  });

  // ─── Dismiss filtering ─────────────────────────────────────────────────────

  it("filters out banners already dismissed in localStorage on load", async () => {
    localStorage.setItem(
      "banner_dismissed_b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21_pre",
      String(Date.now())
    );
    localStorage.setItem(
      "banner_dismissed_b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22_default",
      String(Date.now())
    );

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockResolveBanner).toHaveBeenCalled();
    });

    expect(result.current.bannersData).toEqual([]);
  });

  it("keeps non-dismissed banners when only some are dismissed", async () => {
    localStorage.setItem(
      "banner_dismissed_b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21_pre",
      String(Date.now())
    );

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(1);
    });

    expect(result.current.bannersData[0].id).toBe("b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22");
  });

  // ─── dismissBanner ─────────────────────────────────────────────────────────

  it("dismissBanner removes the banner from state", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    const bannerId = result.current.bannersData[0].id;

    act(() => {
      result.current.dismissBanner(bannerId);
    });

    expect(result.current.bannersData.length).toBe(1);
    expect(result.current.bannersData[0].id).toBe("b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22");
  });

  it("dismissBanner writes to localStorage", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    const banner = result.current.bannersData[0];

    act(() => {
      result.current.dismissBanner(banner.id);
    });

    expect(localStorage.getItem(`banner_dismissed_${banner.id}_${banner.phase}`)).toBeTruthy();
  });

  it("dismissBanner broadcasts BANNER_DISMISSED to other tabs", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    const bannerId = result.current.bannersData[0].id;
    const phase = result.current.bannersData[0].phase;

    act(() => {
      result.current.dismissBanner(bannerId);
    });

    expect(mockBroadcast).toHaveBeenCalledWith({ type: "BANNER_DISMISSED", bannerId, phase });
  });

  it("dismissBanner is a no-op when called with a falsy id", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBeGreaterThan(0);
    });

    const countBefore = result.current.bannersData.length;

    act(() => {
      result.current.dismissBanner(null);
    });

    expect(result.current.bannersData.length).toBe(countBefore);
    expect(mockBroadcast).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "BANNER_DISMISSED" })
    );
  });

  // ─── Cross-tab BANNER_DISMISSED listener ───────────────────────────────────

  it("removes banner from state when BANNER_DISMISSED is received from another tab", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    const bannerId = "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21";
    const phase = "pre";

    act(() => {
      messageHandlers.get("BANNER_DISMISSED")?.({ bannerId, phase });
    });

    expect(result.current.bannersData.length).toBe(1);
    expect(result.current.bannersData[0].id).toBe("b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e22");
  });

  it("marks banner as dismissed in localStorage when BANNER_DISMISSED is received", async () => {
    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(result.current.bannersData.length).toBe(2);
    });

    const bannerId = "b3f1c2a4-9e3d-4a7b-8c2e-1f6a9d0b7e21";
    const phase = "pre";

    act(() => {
      messageHandlers.get("BANNER_DISMISSED")?.({ bannerId, phase });
    });

    expect(localStorage.getItem(`banner_dismissed_${bannerId}_${phase}`)).toBeTruthy();
  });

  // ─── Guard conditions ──────────────────────────────────────────────────────

  it("returns empty array when getUserAccountId returns null", async () => {
    mockGetUserAccountId.mockReturnValue(null);

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockGetUserAccountId).toHaveBeenCalled();
    });

    expect(mockFetchBanners).not.toHaveBeenCalled();
    expect(result.current.bannersData).toEqual([]);
  });

  it("returns empty array when BannersService.fetchBanners throws", async () => {
    mockFetchBanners.mockRejectedValue(new Error("Authentication required."));

    const { result } = renderHook(() => useBanner());

    await vi.waitFor(() => {
      expect(mockFetchBanners).toHaveBeenCalled();
    });

    expect(result.current.bannersData).toEqual([]);
  });
});
